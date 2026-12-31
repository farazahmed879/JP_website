import {
  FORM_UPLOAD_MAX_BYTES,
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
import { Router, type NextFunction, type Request, type Response } from "express";
import multer from "multer";
import { env } from "../env";
import { detectDocument, detectImage } from "../lib/files";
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

// Attachments are held in memory (max 5 MB each), magic-byte verified, then written privately.
const uploadAny = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Math.max(RESUME_MAX_BYTES, FORM_UPLOAD_MAX_BYTES),
    files: 6,
    fields: 50,
    fieldSize: 20_000,
  },
});

/** Only parses multipart/form-data when a form includes uploaded files; JSON passes through untouched. */
function maybeMultipart(req: Request, res: Response, next: NextFunction) {
  if (req.is("multipart/form-data")) {
    uploadAny.any()(req, res, next);
    return;
  }
  next();
}

const BUILT_IN_DEFAULT_TYPES: Record<string, string> = {
  fullName: "text",
  companyName: "text",
  email: "email",
  phone: "tel",
  message: "textarea",
  location: "text",
  expertise: "select",
  lastRole: "select",
  experience: "text",
};

type SavedAttachment = {
  fieldKey: string;
  label: string;
  file: string;
  originalName: string;
  mime: string;
  size: number;
};

async function cleanupAttachments(attachments: SavedAttachment[]) {
  await Promise.all(attachments.map((a) => removeFile(PRIVATE_DIR, a.file).catch(() => {})));
}

async function resolveFormDelivery(
  formName: string | undefined,
  fallbackId: string,
  submittedCustom: CustomFieldValues | undefined,
  uploadedFiles: Express.Multer.File[] = [],
) {
  const formId = resolveFormIdByName(formName, fallbackId);
  const saved = await FormConfigModel.findOne({ formId }).lean();
  const errors: Record<string, string> = {};
  const cleanedCustom: CustomFieldValues = {};
  const emailExtraFields: [label: string, value: string | undefined][] = [];
  const savedAttachments: SavedAttachment[] = [];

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

  const fileByFieldKey = new Map<string, Express.Multer.File>();
  for (const f of uploadedFiles) {
    if (f.fieldname.startsWith("customFile:")) {
      fileByFieldKey.set(f.fieldname.slice("customFile:".length), f);
    }
  }

  const pendingSaves: Array<{
    fieldKey: string;
    label: string;
    file: Express.Multer.File;
    ext: string;
    mime: string;
  }> = [];

  if (saved?.fields) {
    for (const field of saved.fields) {
      const defaultType = BUILT_IN_DEFAULT_TYPES[field.key];
      const isStandardBuiltIn = Boolean(defaultType && field.type === defaultType);
      if (isStandardBuiltIn) continue;

      const errKey = `custom:${field.key}`;
      if (field.type === "file") {
        const up = fileByFieldKey.get(field.key);
        if (!up) {
          if (field.required) errors[errKey] = REQUIRED_MESSAGE;
          continue;
        }
        if (up.size === 0) {
          errors[errKey] = "This file is empty. Please choose another one.";
          continue;
        }
        const detected = detectDocument(up.buffer) ?? detectImage(up.buffer);
        if (!detected) {
          errors[errKey] = "Please upload a valid PDF, DOC, DOCX, PNG, JPG or WebP file.";
          continue;
        }
        pendingSaves.push({
          fieldKey: field.key,
          label: field.label,
          file: up,
          ext: detected.ext,
          mime: detected.mime,
        });
        continue;
      }

      const val = cleanedCustom[field.key];
      const hasVal = Array.isArray(val) ? val.length > 0 : Boolean(val);
      if (field.required && !hasVal) {
        errors[errKey] = REQUIRED_MESSAGE;
        continue;
      }
      if (typeof val === "string" && val) {
        if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
          errors[errKey] = "Please enter a valid email address.";
          continue;
        }
        if (field.type === "url" && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#].*)?$/i.test(val)) {
          errors[errKey] = "Please enter a valid website URL.";
          continue;
        }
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

  // Persist magic-byte-verified attachments only after all validation passes
  for (const item of pendingSaves) {
    const storedName = await saveFile(PRIVATE_DIR, item.ext, item.file.buffer);
    const originalName = item.file.originalname.slice(0, 200);
    savedAttachments.push({
      fieldKey: item.fieldKey,
      label: item.label,
      file: storedName,
      originalName,
      mime: item.mime,
      size: item.file.size,
    });
    emailExtraFields.push([item.label, `${originalName} (stored privately in Admin Inbox)`]);
  }

  const recipientOverride =
    saved && Array.isArray(saved.recipientEmails) && saved.recipientEmails.length > 0
      ? saved.recipientEmails
      : undefined;

  return {
    customFields: Object.keys(cleanedCustom).length > 0 ? cleanedCustom : undefined,
    attachments: savedAttachments,
    emailExtraFields,
    recipientOverride,
  };
}

leadsRouter.post("/leads/contact", formLimiter, maybeMultipart, async (req, res) => {
  if (isBot(req.body)) return void res.status(201).json({ ok: true });
  // The Contact Us page's form has its own rules (?form=page).
  const isPage = req.query.form === "page";
  const schema = isPage ? contactPageLeadSchema : contactLeadSchema;
  const data = parseOr400(schema, req.body);
  const attribution = buildAttribution(data.attribution);
  const files = Array.isArray(req.files) ? req.files : [];
  const delivery = await resolveFormDelivery(
    data.formName,
    isPage ? "contact-main-cta" : "header-get-in-touch",
    data.customFields,
    files,
  );
  try {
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
      ...(delivery.attachments.length > 0 ? { attachments: delivery.attachments } : {}),
      ...(attribution ? { attribution } : {}),
    });
  } catch (err) {
    await cleanupAttachments(delivery.attachments);
    throw err;
  }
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

leadsRouter.post("/leads/partner", formLimiter, maybeMultipart, async (req, res) => {
  if (isBot(req.body)) return void res.status(201).json({ ok: true });
  const data = parseOr400(partnerLeadSchema, req.body);
  const attribution = buildAttribution(data.attribution);
  const files = Array.isArray(req.files) ? req.files : [];
  const delivery = await resolveFormDelivery(
    data.formName,
    "home-become-partner",
    data.customFields,
    files,
  );
  try {
    await Lead.create({
      kind: "partner",
      fullName: data.fullName,
      companyName: empty(data.companyName),
      email: data.email,
      phone: data.phone,
      meta: meta(req),
      ...buildFormSource(data),
      ...(delivery.customFields ? { customFields: delivery.customFields } : {}),
      ...(delivery.attachments.length > 0 ? { attachments: delivery.attachments } : {}),
      ...(attribution ? { attribution } : {}),
    });
  } catch (err) {
    await cleanupAttachments(delivery.attachments);
    throw err;
  }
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

leadsRouter.post("/careers/apply", formLimiter, uploadAny.any(), async (req, res) => {
  if (isBot(req.body)) return void res.status(201).json({ ok: true });
  const data = parseOr400(careerApplicationSchema, req.body);
  const allFiles = Array.isArray(req.files) ? req.files : [];
  const file = allFiles.find((f) => f.fieldname === "resume");
  if (!file) throw new HttpError(400, "Invalid data", { resume: "Please fill out this field." });
  const type = detectDocument(file.buffer);
  if (!type) {
    const message = "Please upload a PDF, DOC or DOCX file.";
    throw new HttpError(400, "Invalid data", { resume: message });
  }
  const delivery = await resolveFormDelivery(
    data.formName,
    "home-join-team",
    data.customFields,
    allFiles,
  );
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
      ...(delivery.attachments.length > 0 ? { attachments: delivery.attachments } : {}),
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
    await cleanupAttachments(delivery.attachments);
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
