import { Schema, Types, model } from "mongoose";

/**
 * Singleton MongoDB document storing Marketing & SEO configuration (tracking IDs, site
 * verification tokens, master tracking toggle, and future analytics integrations).
 */
const marketingSettingsModelSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "singleton" },
    gtmId: { type: String, default: undefined },
    ga4MeasurementId: { type: String, default: undefined },
    clarityProjectId: { type: String, default: undefined },
    clarityProjectUrl: { type: String, default: undefined },
    googleSiteVerification: { type: String, default: undefined },
    bingSiteVerification: { type: String, default: undefined },
    trackingEnabled: { type: Boolean, default: true },
    robotsTxt: { type: String, default: undefined },
    organizationSchema: { type: Schema.Types.Mixed, default: undefined },
    updatedBy: { type: Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true, minimize: false },
);

export const MarketingSettingsModel = model("MarketingSettings", marketingSettingsModelSchema);
