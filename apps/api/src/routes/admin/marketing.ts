import {
  DEFAULT_MARKETING_SETTINGS,
  marketingSettingsSchema,
  type MarketingSettings,
  type MarketingSettingsLike,
} from "@jp/schemas";
import { Router } from "express";
import { audit } from "../../lib/audit";
import { revalidate, tags } from "../../lib/revalidate";
import { parseOr400 } from "../../middleware/validate";
import { MarketingSettingsModel } from "../../models/marketing-settings";

function serializeSettings(doc: MarketingSettingsLike | null | undefined): MarketingSettings {
  const out: MarketingSettings = {
    trackingEnabled: doc?.trackingEnabled ?? DEFAULT_MARKETING_SETTINGS.trackingEnabled,
  };
  if (doc?.gtmId) out.gtmId = doc.gtmId;
  if (doc?.ga4MeasurementId) out.ga4MeasurementId = doc.ga4MeasurementId;
  if (doc?.clarityProjectId) out.clarityProjectId = doc.clarityProjectId;
  if (doc?.clarityProjectUrl) out.clarityProjectUrl = doc.clarityProjectUrl;
  if (doc?.googleSiteVerification) out.googleSiteVerification = doc.googleSiteVerification;
  if (doc?.bingSiteVerification) out.bingSiteVerification = doc.bingSiteVerification;
  return out;
}

/** Admin Marketing & SEO endpoints (`/api/admin/marketing/*`). */
export const marketingAdminRouter = Router();

marketingAdminRouter.get("/settings", async (_req, res) => {
  const doc = await MarketingSettingsModel.findOne({ key: "singleton" }).lean();
  res.json({
    settings: serializeSettings(doc),
    updatedAt: doc?.updatedAt ?? null,
  });
});

marketingAdminRouter.put("/settings", async (req, res) => {
  const parsed = parseOr400(marketingSettingsSchema, req.body);

  const $set: Record<string, unknown> = {
    trackingEnabled: parsed.trackingEnabled,
    updatedBy: req.user!.id,
  };
  const $unset: Record<string, 1> = {};

  const optionalKeys = [
    "gtmId",
    "ga4MeasurementId",
    "clarityProjectId",
    "clarityProjectUrl",
    "googleSiteVerification",
    "bingSiteVerification",
  ] as const;

  for (const field of optionalKeys) {
    const val = parsed[field];
    if (val !== undefined) $set[field] = val;
    else $unset[field] = 1;
  }

  const updateOp: Record<string, unknown> = { $set };
  if (Object.keys($unset).length > 0) updateOp.$unset = $unset;

  const updated = await MarketingSettingsModel.findOneAndUpdate({ key: "singleton" }, updateOp, {
    upsert: true,
    new: true,
  }).lean();

  await audit(req, "marketing.settings_update", "marketing:settings", {
    meta: {
      trackingEnabled: parsed.trackingEnabled,
      hasGtm: Boolean(parsed.gtmId),
      hasGa4: Boolean(parsed.ga4MeasurementId),
      hasClarity: Boolean(parsed.clarityProjectId),
      hasGoogleVerify: Boolean(parsed.googleSiteVerification),
      hasBingVerify: Boolean(parsed.bingSiteVerification),
    },
  });

  const revalidated = await revalidate(tags.marketingSettings);

  res.json({
    ok: true,
    settings: serializeSettings(updated),
    updatedAt: updated?.updatedAt ?? null,
    revalidated,
  });
});
