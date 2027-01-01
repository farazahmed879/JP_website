import {
  DEFAULT_SITE_LAYOUT,
  navigationSchema,
  siteLayoutSchema,
  type SiteLayout,
} from "@jp/schemas";
import { Router } from "express";
import { audit } from "../../lib/audit";
import { revalidate, tags } from "../../lib/revalidate";
import { HttpError } from "../../middleware/errors";
import { parseOr400 } from "../../middleware/validate";
import { Setting } from "../../models/setting";

/** Menus and footer (shown on every page). */
export const settingsRouter = Router();

settingsRouter.get("/navigation", async (_req, res) => {
  const doc = await Setting.findOne({ key: "navigation" }).lean();
  if (!doc) throw new HttpError(404, "Navigation not found");
  res.json({ navigation: doc.value, updatedAt: doc.updatedAt });
});

settingsRouter.put("/navigation", async (req, res) => {
  const value = parseOr400(navigationSchema, req.body);
  await Setting.findOneAndUpdate(
    { key: "navigation" },
    { value, updatedBy: req.user!.id },
    { upsert: true },
  );
  await audit(req, "navigation.update", "setting:navigation");
  const revalidated = await revalidate(tags.navigation);
  res.json({ ok: true, revalidated });
});

settingsRouter.get("/site-layout", async (_req, res) => {
  const doc = await Setting.findOne({ key: "site-layout" }).lean();
  res.json({
    layout: (doc?.value as SiteLayout | undefined) ?? DEFAULT_SITE_LAYOUT,
    updatedAt: doc?.updatedAt ?? null,
  });
});

settingsRouter.put("/site-layout", async (req, res) => {
  const value = parseOr400(siteLayoutSchema, req.body);
  await Setting.findOneAndUpdate(
    { key: "site-layout" },
    { value, updatedBy: req.user!.id },
    { upsert: true },
  );
  await audit(req, "site_layout.update", "setting:site-layout");
  const revalidated = await revalidate(tags.siteLayout);
  res.json({ ok: true, layout: value, revalidated });
});
