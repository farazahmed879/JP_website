import { pickPublicMarketingSettings } from "@jp/schemas";
import { Router } from "express";
import { MarketingSettingsModel } from "../models/marketing-settings";

/**
 * Public Marketing & SEO settings read by the Next.js public site layout.
 * Strictly whitelists only public tracking IDs & verification tokens (never secrets).
 */
export const publicMarketingRouter = Router();

publicMarketingRouter.use((_req, res, next) => {
  res.set("Cache-Control", "no-cache");
  next();
});

publicMarketingRouter.get("/settings", async (_req, res) => {
  const doc = await MarketingSettingsModel.findOne({ key: "singleton" }).lean();
  res.json({ settings: pickPublicMarketingSettings(doc) });
});
