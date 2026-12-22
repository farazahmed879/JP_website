import { sectionSchema } from "@jp/schemas";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { audit } from "../../lib/audit";
import { HttpError } from "../../middleware/errors";
import { parseOr400 } from "../../middleware/validate";
import { SectionTemplate } from "../../models/section-template";
import { objectId } from "./util";

/**
 * Custom components: sections saved from the page builder so any admin can insert them into any
 * page. Validated against the section schemas, so an inserted copy always renders.
 */
export const templatesRouter = Router();

const MAX_TEMPLATES = 200;

const createTemplateSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  baseLabel: z.string().trim().min(1).max(120),
  section: sectionSchema,
});

type TemplateDoc = {
  _id: { toString(): string };
  name: string;
  baseType: string;
  baseLabel: string;
  version: number;
  section: unknown;
  createdAt: Date;
};

const serialize = (t: TemplateDoc) => ({
  id: t._id.toString(),
  name: t.name,
  baseType: t.baseType,
  baseLabel: t.baseLabel,
  version: t.version,
  createdAt: t.createdAt,
  section: t.section,
});

templatesRouter.get("/", async (_req, res) => {
  const list = await SectionTemplate.find({}).sort({ createdAt: -1 }).limit(MAX_TEMPLATES).lean();
  res.json({ templates: list.map((t) => serialize(t as TemplateDoc)) });
});

/**
 * Save a section as a custom component. A name that already exists for the same base gets the
 * next version suffix ("Page Banner v2", "v3", ...) so nothing is overwritten.
 */
templatesRouter.post("/", async (req, res) => {
  const { name, baseLabel, section } = parseOr400(createTemplateSchema, req.body);
  if ((await SectionTemplate.countDocuments()) >= MAX_TEMPLATES) {
    throw new HttpError(409, `The library is full (${MAX_TEMPLATES}). Delete unused components.`);
  }

  const baseName = name.replace(/\s+v\d+$/i, "").trim() || baseLabel;
  const escaped = baseName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // `$regex` must be marked trusted: sanitizeFilter (db.ts) turns operators into plain values,
  // which made this query fail. The pattern is built from the escaped name, so it is safe.
  const same = await SectionTemplate.find(
    {
      baseType: section.type,
      name: mongoose.trusted({ $regex: `^${escaped}(\\s+v\\d+)?$`, $options: "i" }),
    },
    { version: 1 },
  ).lean();
  // "Banner v2" asks for at least v2 (a customized default template is v2 of the default).
  const requested = Number(/\s+v(\d+)$/i.exec(name)?.[1] ?? 1);
  const next = same.length ? Math.max(...same.map((t) => t.version ?? 1)) + 1 : 1;
  const version = Math.min(Math.max(requested, next), 9999);
  const finalName = version > 1 ? `${baseName} v${version}` : baseName;

  const created = await SectionTemplate.create({
    name: finalName,
    baseType: section.type,
    baseLabel,
    version,
    section: { ...section, templateName: finalName },
    createdBy: req.user!.id as never,
  });
  await audit(req, "template.create", `template:${created._id.toString()}`, {
    meta: { name: finalName, baseType: section.type },
  });
  res.status(201).json({ template: serialize(created.toObject() as TemplateDoc) });
});

templatesRouter.delete("/:id", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  const removed = await SectionTemplate.findByIdAndDelete(id).lean();
  if (!removed) throw new HttpError(404, "Component not found");
  await audit(req, "template.delete", `template:${id}`, { meta: { name: removed.name } });
  res.status(204).end();
});
