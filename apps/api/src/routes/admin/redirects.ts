import { redirectSchema } from "@jp/schemas";
import { Router } from "express";
import { audit } from "../../lib/audit";
import { revalidate, tags } from "../../lib/revalidate";
import { HttpError } from "../../middleware/errors";
import { parseOr400 } from "../../middleware/validate";
import { RedirectModel } from "../../models/redirect";
import { objectId } from "./util";

/** Redirects from old URLs. Every change refreshes the site's redirect list. */
export const redirectsRouter = Router();

const out = (r: {
  _id: unknown;
  from: string;
  to: string;
  permanent: boolean;
  updatedAt?: Date;
}) => ({
  id: String(r._id),
  from: r.from,
  to: r.to,
  permanent: r.permanent,
  updatedAt: r.updatedAt,
});

redirectsRouter.get("/", async (_req, res) => {
  const items = await RedirectModel.find().sort({ from: 1 }).lean();
  res.json({ items: items.map(out) });
});

redirectsRouter.post("/", async (req, res) => {
  const data = parseOr400(redirectSchema, req.body);
  const item = await RedirectModel.create({ ...data, updatedBy: req.user!.id });
  await audit(req, "redirect.create", `redirect:${item.id}`, { meta: { from: data.from } });
  const revalidated = await revalidate(tags.redirects);
  res.status(201).json({ item: out(item), revalidated });
});

redirectsRouter.put("/:id", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  const data = parseOr400(redirectSchema, req.body);
  const item = await RedirectModel.findByIdAndUpdate(
    id,
    { ...data, updatedBy: req.user!.id },
    { new: true },
  );
  if (!item) throw new HttpError(404, "Not found");
  await audit(req, "redirect.update", `redirect:${id}`, { meta: { from: data.from } });
  const revalidated = await revalidate(tags.redirects);
  res.json({ item: out(item), revalidated });
});

redirectsRouter.delete("/:id", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  const item = await RedirectModel.findByIdAndDelete(id);
  if (!item) throw new HttpError(404, "Not found");
  await audit(req, "redirect.delete", `redirect:${id}`, { meta: { from: item.from } });
  await revalidate(tags.redirects);
  res.status(204).end();
});
