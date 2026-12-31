import {
  HONEYPOT_FIELD,
  REQUIRED_MESSAGE,
  RESUME_MAX_BYTES,
  careerApplicationSchema,
  contactLeadSchema,
  contactPageLeadSchema,
  getLeadSourceLabel,
  normalizeLeadAttribution,
  normalizeSourcePage,
  partnerLeadSchema,
  resolveFormIdByName,
  type CustomFieldValues,
  type FormSourceMeta,
  type LeadAttribution,
} from "@jp/schemas";
import { Router, type Request } from "express";
import multer from "multer";
import { env } from "../env";
import { detectDocument } from "../lib/files";
import { notifyTeam } from "../lib/mail";
import { PRIVATE_DIR, removeFile, saveFile } from "../lib/storage";
import { logger } from "../logger";
import { sameOrigin } from "../middleware/auth";
import { HttpError } from "../middleware/errors";
import { formLimiter } from "../middleware/rateLimit";
import { parseOr400 } from "../middleware/validate";
import { FormConfigModel } from "../models/form-config";
import { CareerApplication, Lead } from "../models/lead";

/** The site's public forms. Same-origin only, rate limited, validated with the shared schemas. */
export const leadsRouter = Router();
leadsRouter.use(sameOrigin);

const meta = (req: Request) => ({
  ip: req.ip,
  userAgent: req.get("user-agent")?.slice(0, 300),
  page: req.get("referer")?.slice(0, 300),
});

/** Bots fill the hidden field: answer "sent" so they learn nothing, but store nothing. */
const isBot = (body: unknown) =>
  typeof body === "object" &&
  body !== null &&
  Boolean((body as Record<string, unknown>)[HONEYPOT_FIELD]);

const empty = (v?: string) => (v ? v : undefined);

const buildAttribution = (raw?: LeadAttribution) => {
  const normalized = normalizeLeadAttribution(raw);
  if (!normalized) return undefined;
  return { ...normalized, sourceLabel: getLeadSourceLabel(normalized) };
};

const buildFormSource = (raw: FormSourceMeta) => {
  const sourcePage = normalizeSourcePage(raw.sourcePage);
  return {
    ...(raw.formCategory ? { formCategory: raw.formCategory } : {}),
    ...(raw.formName ? { formName: raw.formName } : {}),
    ...(sourcePage ? { sourcePage } : {}),
  };
};

const BUILT_IN_KEYS = new Set([
  "fullName",
  "companyName",
  "email",
  "phone",
  "message",
  "location",
  "expertise",
  "lastRole",
  "experience",
]);

async function resolveFormDelivery(
  formName: string | undefined,
  fallbackId: string,
  submittedCustom: CustomFieldValues | undefined,
) {
  const formId = resolveFormIdByName(formName, fallbackId);
  const saved = await FormConfigModel.findOne({ formId }).lean();
  const errors: Record<string, string> = {};
  const cleanedCustom: CustomFieldValues = {};
  const emailExtraFields: [label: string, value: string | undefined][] = [];

  if (submittedCustom) {
    for (const [k, v] of Object.entries(submittedCustom)) {
      if (Array.isArray(v)) {
        const vals = v.map((s) => s.trim()).filter(Boolean);
        if (vals.length > 0) cleanedCustom[k] = vals;
      } else if (typeof v === "string" && v.trim()) {
        cleanedCustom[k] = v.trim();
      }
    }
  }

  if (saved?.fields) {
    for (const field of saved.fields) {
      if (BUILT_IN_KEYS.has(field.key)) continue;
      const val = cleanedCustom[field.key];
      const hasVal = Array.isArray(val) ? val.length > 0 : Boolean(val);
      if (field.required && !hasVal) {
        errors[`custom:${field.key}`] = REQUIRED_MESSAGE;
      }
      if (hasVal) {
        emailExtraFields.push([field.label, Array.isArray(val) ? val.join(", ") : val]);
      }
    }
  } else {
    for (const [k, v] of Object.entries(cleanedCustom)) {
      emailExtraFields.push([k, Array.isArray(v) ? v.join(", ") : v]);
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new HttpError(400, "Invalid data", errors);
  }

  const recipientOverride =
    saved && Array.isArray(saved.recipientEmails) && saved.recipientEmails.length > 0
      ? saved.recipientEmails
      : undefined;

  return {
    customFields: Object.keys(cleanedCustom).length > 0 ? cleanedCustom : undefined,
    emailExtraFields,
    recipientOverride,
  };
}

leadsRouter.post("/leads/contact", formLimiter, async (req, res) => {
  if (isBot(req.body)) return void res.status(201).json({ ok: true });
  // The Contact Us page's form has its own rules (?form=page).
  const isPage = req.query.form === "page";
  const schema = isPage ? contactPageLeadSchema : contactLeadSchema;
  const data = parseOr400(schema, req.body);
  const attribution = buildAttribution(data.attribution);
  const delivery = await resolveFormDelivery(
    data.formName,
    isPage ? "contact-main-cta" : "header-get-in-touch",
    data.customFields,
  );
  await Lead.create({
    kind: "contact",
    fullName: data.fullName,
    companyName: empty(data.companyName),
    email: data.email,
    phone: data.phone,
    message: empty(data.message),
    meta: meta(req),
    ...buildFormSource(data),
    ...(delivery.customFields ? { customFields: delivery.customFields } : {}),
    ...(attribution ? { attribution } : {}),
  });
  notifyTeam({
    subject: `New enquiry from ${data.fullName}`,
    fields: [
      ["Form", data.formName],
      ["Name", data.fullName],
      ["Company", data.companyName],
      ["Email", data.email],
      ["Phone", data.phone],
      ["Message", data.message],
      ...delivery.emailExtraFields,
    ],
    replyTo: data.email,
    adminPath: "/admin/leads",
    ...(delivery.recipientOverride ? { to: delivery.recipientOverride } : {}),
  });
  res.status(201).json({ ok: true });
});

leadsRouter.post("/leads/partner", formLimiter, async (req, res) => {
  if (isBot(req.body)) return void res.status(201).json({ ok: true });
  const data = parseOr400(partnerLeadSchema, req.body);
  const attribution = buildAttribution(data.attribution);
  const delivery = await resolveFormDelivery(
    data.formName,
    "home-become-partner",
    data.customFields,
  );
  await Lead.create({
    kind: "partner",
    fullName: data.fullName,
    companyName: empty(data.companyName),
    email: data.email,
    phone: data.phone,
    meta: meta(req),
    ...buildFormSource(data),
    ...(delivery.customFields ? { customFields: delivery.customFields } : {}),
    ...(attribution ? { attribution } : {}),
  });
  notifyTeam({
    subject: `New partner request from ${data.fullName}`,
    fields: [
      ["Form", data.formName],
      ["Name", data.fullName],
      ["Company", data.companyName],
      ["Email", data.email],
      ["Phone", data.phone],
      ...delivery.emailExtraFields,
    ],
    replyTo: data.email,
    adminPath: "/admin/leads",
    ...(delivery.recipientOverride ? { to: delivery.recipientOverride } : {}),
  });
  res.status(201).json({ ok: true });
});

// The CV is held in memory (max 5 MB), its real type checked, then written to private storage.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: RESUME_MAX_BYTES, files: 1, fields: 40, fieldSize: 20_000 },
});

leadsRouter.post("/careers/apply", formLimiter, upload.single("resume"), async (req, res) => {
  if (isBot(req.body)) return void res.status(201).json({ ok: true });
  const data = parseOr400(careerApplicationSchema, req.body);
  const file = req.file;
  if (!file) throw new HttpError(400, "Invalid data", { resume: "Please fill out this field." });
  const type = detectDocument(file.buffer);
  if (!type) {
    const message = "Please upload a PDF, DOC or DOCX file.";
    throw new HttpError(400, "Invalid data", { resume: message });
  }
  const delivery = await resolveFormDelivery(data.formName, "home-join-team", data.customFields);
  const {
    [HONEYPOT_FIELD]: _honeypot,
    formCategory,
    formName,
    sourcePage,
    customFields: _cf,
    ...fields
  } = data;
  const name = await saveFile(PRIVATE_DIR, type.ext, file.buffer);
  try {
    await CareerApplication.create({
      ...fields,
      ...buildFormSource({ formCategory, formName, sourcePage }),
      ...(delivery.customFields ? { customFields: delivery.customFields } : {}),
      resume: {
        file: name,
        originalName: file.originalname.slice(0, 200),
        mime: type.mime,
        size: file.size,
      },
      meta: meta(req),
    });
  } catch (err) {
    logger.error({ err }, "career application save failed");
    await removeFile(PRIVATE_DIR, name); // no orphaned CVs
    throw err;
  }
  notifyTeam({
    subject: `New job application from ${data.fullName}`,
    fields: [
      ["Form", formName],
      ["Name", data.fullName],
      ["Email", data.email],
      ["Phone", data.phone],
      ["Location", data.location],
      ["Area of expertise", data.expertise],
      ["Last role", data.lastRole],
      ["Years of experience", data.experience],
      ...delivery.emailExtraFields,
      ["CV", "stored privately, download it in the admin"],
    ],
    replyTo: data.email,
    adminPath: "/admin/careers",
    to: delivery.recipientOverride ?? env.MAIL_TO_CAREERS,
  });
  res.status(201).json({ ok: true });
});
