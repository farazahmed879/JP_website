import { caseStudySchema, clientLogoSchema } from "@jp/schemas";
import { randomBytes } from "node:crypto";
import { Router } from "express";
import type { Model } from "mongoose";
import { z } from "zod";
import { audit } from "../../lib/audit";
import { revalidate } from "../../lib/revalidate";
import { HttpError } from "../../middleware/errors";
import { parseOr400 } from "../../middleware/validate";
import { CaseStudyModel, ClientLogoModel } from "../../models/collections";
import { objectId } from "./util";

/**
 * CRUD + ordering for an ordered collection shown on the site. Every change revalidates the
 * pages that show it.
 */
function collectionRouter(opts: {
  name: string;
  model: Model<any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- shared by two models
  input: z.ZodObject;
  tag: string;
  keyPrefix: string;
}) {
  const router = Router();
  const input = opts.input.extend({ hidden: z.boolean().optional() });

  const changed = async (req: import("express").Request, action: string, target: string) => {
    await audit(req, `${opts.name}.${action}`, target);
    return revalidate(opts.tag);
  };

  router.get("/", async (_req, res) => {
    res.json({ items: await opts.model.find().sort({ order: 1 }).lean() });
  });

  router.post("/", async (req, res) => {
    const data = parseOr400(input, req.body);
    const last = await opts.model.findOne().sort({ order: -1 }).lean<{ order?: number }>();
    const item = await opts.model.create({
      ...data,
      key: `${opts.keyPrefix}-${randomBytes(4).toString("hex")}`,
      order: (last?.order ?? 0) + 1,
    });
    const revalidated = await changed(req, "create", `${opts.name}:${item.id}`);
    res.status(201).json({ item, revalidated });
  });

  /** Body: { ids: [...] } in the new order. */
  router.put("/order", async (req, res) => {
    const { ids } = parseOr400(z.object({ ids: z.array(objectId).max(500) }), req.body);
    await opts.model.bulkWrite(
      ids.map((id, i) => ({
        updateOne: { filter: { _id: id }, update: { $set: { order: i + 1 } } },
      })),
    );
    const revalidated = await changed(req, "reorder", opts.name);
    res.json({ ok: true, revalidated });
  });

  router.put("/:id", async (req, res) => {
    const id = parseOr400(objectId, req.params.id);
    const data = parseOr400(input, req.body);
    const item = await opts.model.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!item) throw new HttpError(404, "Not found");
    const revalidated = await changed(req, "update", `${opts.name}:${id}`);
    res.json({ item, revalidated });
  });

  router.delete("/:id", async (req, res) => {
    const id = parseOr400(objectId, req.params.id);
    const item = await opts.model.findByIdAndDelete(id);
    if (!item) throw new HttpError(404, "Not found");
    await changed(req, "delete", `${opts.name}:${id}`);
    res.status(204).end();
  });

  return router;
}

export const caseStudiesRouter = collectionRouter({
  name: "case_study",
  model: CaseStudyModel,
  input: caseStudySchema.omit({ id: true }),
  tag: "case-studies",
  keyPrefix: "cs",
});

export const clientLogosRouter = collectionRouter({
  name: "client_logo",
  model: ClientLogoModel,
  input: clientLogoSchema.omit({ id: true }),
  tag: "client-logos",
  keyPrefix: "logo",
});
