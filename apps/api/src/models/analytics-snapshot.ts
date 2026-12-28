import { ANALYTICS_RANGES } from "@jp/schemas";
import { Schema, model } from "mongoose";

/**
 * Cached per-slug analytics snapshots fetched from Google Analytics 4 Data API and
 * Google Search Console API (`analyticsPageSnapshots` collection).
 */
const analyticsPageSnapshotSchema = new Schema(
  {
    slug: { type: String, required: true, trim: true },
    range: { type: String, enum: ANALYTICS_RANGES, required: true, default: "30d" },
    sessions: { type: Number, default: 0 },
    pageviews: { type: Number, default: 0 },
    avgEngagementSec: { type: Number, default: 0 },
    topSource: { type: String },
    gscClicks: { type: Number, default: 0 },
    gscImpressions: { type: Number, default: 0 },
    gscCtr: { type: Number, default: 0 },
    gscPosition: { type: Number, default: 0 },
    syncedAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "analyticsPageSnapshots" },
);

analyticsPageSnapshotSchema.index({ slug: 1, range: 1 }, { unique: true });
analyticsPageSnapshotSchema.index({ range: 1, syncedAt: -1 });

export const AnalyticsPageSnapshotModel = model(
  "AnalyticsPageSnapshot",
  analyticsPageSnapshotSchema,
);
