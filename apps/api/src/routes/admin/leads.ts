import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { formCategorySchema, normalizeSourcePage } from "@jp/schemas";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { audit } from "../../lib/audit";
import { PRIVATE_DIR, isStoredName, removeFile } from "../../lib/storage";
import { HttpError } from "../../middleware/errors";
import { parseOr400 } from "../../middleware/validate";
import { CareerApplication, Lead } from "../../models/lead";
import { objectId, paging } from "./util";

const status = z.enum(["new", "read", "archived"]);
const filters = z.object({
  status: status.optional(),
  kind: z.enum(["contact", "partner", "career"]).optional(),
  source: z.string().trim().max(150).optional(),
  formCategory: formCategorySchema.optional(),
  sourcePage: z.string().trim().max(300).optional(),
});
const update = z.object({ status: status.optional(), note: z.string().max(5000).optional() });

/**
 * Contact and partner enquiries. The list also includes job applications, so that every form's
 * entries are in one place; those are opened and changed through /careers.
 */
export const leadsAdminRouter = Router();

leadsAdminRouter.get("/", async (req, res) => {
  const { page, limit, skip } = paging(req.query);
  const { status: s, kind, source, formCategory, sourcePage } = parseOr400(filters, req.query);
  const normalizedPage = sourcePage ? normalizeSourcePage(sourcePage) : undefined;
  /** Filters that enquiries and job applications share. */
  const shared: Record<string, unknown> = {
    ...(s ? { status: s } : {}),
    ...(formCategory ? { formCategory } : {}),
    ...(normalizedPage ? { sourcePage: normalizedPage } : {}),
  };
  const where: Record<string, unknown> = { ...shared, ...(kind ? { kind } : {}) }; // "career": none
  if (source) {
    if (source === "Direct") {
      // In MongoDB, matching null on a dotted path also matches missing parent/child fields (legacy leads).
      where["attribution.sourceLabel"] = mongoose.trusted({ $in: ["Direct", null, ""] });
    } else {
      where["attribution.sourceLabel"] = source;
    }
  }
  // The traffic source is not recorded for job applications, so that filter leaves them out.
  const withCareers = (!kind || kind === "career") && !source;
  const [
    items,
    leads,
    careers,
    newLeads,
    newCareers,
    rawSources,
    hasUnattributed,
    leadPages,
    careerPages,
  ] = await Promise.all([
    Lead.aggregate([
      { $match: where },
      ...(withCareers
        ? [
            {
              $unionWith: {
                coll: CareerApplication.collection.name,
                pipeline: [{ $match: shared }],
              },
            },
          ]
        : []),
      { $sort: { createdAt: -1, _id: -1 } },
      { $skip: skip },
      { $limit: limit },
    ]),
    Lead.countDocuments(where),
    withCareers ? CareerApplication.countDocuments(shared) : 0,
    Lead.countDocuments({ status: "new" }),
    CareerApplication.countDocuments({ status: "new" }),
    Lead.distinct("attribution.sourceLabel"),
    Lead.exists({ "attribution.sourceLabel": null }),
    Lead.distinct("sourcePage"),
    CareerApplication.distinct("sourcePage"),
  ]);
  const sourceSet = new Set<string>();
  for (const entry of rawSources) {
    if (typeof entry === "string" && entry.trim()) sourceSet.add(entry.trim());
  }
  if (hasUnattributed) sourceSet.add("Direct");
  const sources = [...sourceSet].sort((a, b) => a.localeCompare(b));

  const pageSet = new Set<string>();
  for (const entry of [...leadPages, ...careerPages]) {
    if (typeof entry === "string" && entry.trim()) pageSet.add(entry.trim());
  }
  const sourcePages = [...pageSet].sort((a, b) => a.localeCompare(b));

  res.json({
    items,
    total: leads + careers,
    unread: newLeads + newCareers,
    page,
    limit,
    sources,
    sourcePages,
  });
});

leadsAdminRouter.get("/:id", async (req, res) => {
  const lead = await Lead.findById(parseOr400(objectId, req.params.id)).lean();
  if (!lead) throw new HttpError(404, "Not found");
  res.json({ item: lead });
});

leadsAdminRouter.patch("/:id", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  const lead = await Lead.findByIdAndUpdate(id, parseOr400(update, req.body), { new: true }).lean();
  if (!lead) throw new HttpError(404, "Not found");
  res.json({ item: lead });
});

/** Download a privately stored attachment from an enquiry. */
leadsAdminRouter.get("/:id/attachments/:file", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  const stored = req.params.file;
  if (!stored || !isStoredName(stored)) throw new HttpError(404, "Not found");
  const lead = await Lead.findById(id).lean();
  const att = lead?.attachments?.find((a) => a.file === stored);
  if (!att) throw new HttpError(404, "Not found");
  const path = join(PRIVATE_DIR, att.file);
  const info = await stat(path).catch(() => null);
  if (!info) throw new HttpError(404, "File missing");
  const safeName =
    (att.originalName ?? att.file).replace(/[^\w.-]+/g, "_").slice(0, 80) || att.file;
  res.set({
    "Content-Type": att.mime ?? "application/octet-stream",
    "Content-Length": String(info.size),
    "Content-Disposition": `attachment; filename="${safeName}"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  createReadStream(path).pipe(res);
});

leadsAdminRouter.delete("/:id", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  const deleted = await Lead.findByIdAndDelete(id);
  if (!deleted) throw new HttpError(404, "Not found");
  for (const att of deleted.attachments ?? []) {
    if (att.file) await removeFile(PRIVATE_DIR, att.file).catch(() => {});
  }
  await audit(req, "lead.delete", `lead:${id}`);
  res.status(204).end();
});

/** "Join our team" applications. */
export const careersAdminRouter = Router();

careersAdminRouter.get("/", async (req, res) => {
  const { page, limit, skip } = paging(req.query);
  const { status: s } = parseOr400(filters, req.query);
  const where = s ? { status: s } : {};
  const [items, total, unread] = await Promise.all([
    CareerApplication.find(where).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    CareerApplication.countDocuments(where),
    CareerApplication.countDocuments({ status: "new" }),
  ]);
  res.json({ items, total, unread, page, limit });
});

careersAdminRouter.get("/:id", async (req, res) => {
  const item = await CareerApplication.findById(parseOr400(objectId, req.params.id)).lean();
  if (!item) throw new HttpError(404, "Not found");
  res.json({ item });
});

/** Download the CV. Always as an attachment, never rendered inline in the admin's browser. */
careersAdminRouter.get("/:id/resume", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  const item = await CareerApplication.findById(id).lean();
  if (!item?.resume?.file || !isStoredName(item.resume.file)) throw new HttpError(404, "Not found");
  const path = join(PRIVATE_DIR, item.resume.file);
  const info = await stat(path).catch(() => null);
  if (!info) throw new HttpError(404, "File missing");
  const ext = item.resume.file.split(".").pop();
  const safeName = `${item.fullName.replace(/[^\w.-]+/g, "_").slice(0, 60) || "resume"}.${ext}`;
  await audit(req, "career.resume_download", `career:${id}`);
  res.set({
    "Content-Type": item.resume.mime ?? "application/octet-stream",
    "Content-Length": String(info.size),
    "Content-Disposition": `attachment; filename="${safeName}"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  createReadStream(path).pipe(res);
});

careersAdminRouter.patch("/:id", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  const item = await CareerApplication.findByIdAndUpdate(id, parseOr400(update, req.body), {
    new: true,
  }).lean();
  if (!item) throw new HttpError(404, "Not found");
  res.json({ item });
});

/** Download a privately stored extra attachment from a career application. */
careersAdminRouter.get("/:id/attachments/:file", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  const stored = req.params.file;
  if (!stored || !isStoredName(stored)) throw new HttpError(404, "Not found");
  const item = await CareerApplication.findById(id).lean();
  const att = item?.attachments?.find((a) => a.file === stored);
  if (!att) throw new HttpError(404, "Not found");
  const path = join(PRIVATE_DIR, att.file);
  const info = await stat(path).catch(() => null);
  if (!info) throw new HttpError(404, "File missing");
  const safeName =
    (att.originalName ?? att.file).replace(/[^\w.-]+/g, "_").slice(0, 80) || att.file;
  res.set({
    "Content-Type": att.mime ?? "application/octet-stream",
    "Content-Length": String(info.size),
    "Content-Disposition": `attachment; filename="${safeName}"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  createReadStream(path).pipe(res);
});

careersAdminRouter.delete("/:id", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  const item = await CareerApplication.findByIdAndDelete(id);
  if (!item) throw new HttpError(404, "Not found");
  if (item.resume?.file) await removeFile(PRIVATE_DIR, item.resume.file);
  for (const att of item.attachments ?? []) {
    if (att.file) await removeFile(PRIVATE_DIR, att.file).catch(() => {});
  }
  await audit(req, "career.delete", `career:${id}`);
  res.status(204).end();
});
