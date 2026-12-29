import { z } from "zod";

/**
 * Converts empty/whitespace strings to `undefined` before validating, so clearing an optional field
 * in the admin UI cleanly removes the value without triggering a format error.
 */
function optionalField<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess((v) => {
    if (typeof v !== "string") return v;
    const trimmed = v.trim();
    return trimmed === "" ? undefined : trimmed;
  }, schema.optional());
}

/** Google Tag Manager container ID (e.g. GTM-XXXXXXX). */
export const gtmIdSchema = z
  .string()
  .transform((v) => v.toUpperCase())
  .pipe(z.string().regex(/^GTM-[A-Z0-9]{4,12}$/, "Use a GTM container ID like GTM-XXXXXXX"));

/** Google Analytics 4 Measurement ID (e.g. G-XXXXXXXXXX). */
export const ga4MeasurementIdSchema = z
  .string()
  .transform((v) => v.toUpperCase())
  .pipe(z.string().regex(/^G-[A-Z0-9]{4,16}$/, "Use a GA4 Measurement ID like G-XXXXXXXXXX"));

/** Microsoft Clarity Project ID (alphanumeric project identifier). */
export const clarityProjectIdSchema = z
  .string()
  .regex(/^[a-zA-Z0-9_-]{4,40}$/, "Use a valid Clarity Project ID (letters, numbers, - or _)");

/** Base Microsoft Clarity dashboard URL used for deep-links in Analytics & Heatmaps. */
export const clarityProjectUrlSchema = z
  .string()
  .max(300, "URL is too long")
  .url("Enter a full https:// URL")
  .refine((u) => u.startsWith("https://"), "Use an https:// URL");

/** Search engine HTML verification token (the `content="..."` value only, not the full meta tag). */
export const siteVerificationTokenSchema = z
  .string()
  .regex(
    /^[a-zA-Z0-9_.-]{8,128}$/,
    "Paste only the verification token value (letters, numbers, _, -, .), not the full <meta> tag",
  );

const httpsUrlSchema = z
  .string()
  .max(300, "URL is too long")
  .url("Enter a full https:// URL")
  .refine((u) => /^https?:\/\//i.test(u), "Use an http:// or https:// URL");

const logoUrlSchema = z
  .string()
  .max(400, "Logo URL is too long")
  .refine(
    (v) => v.startsWith("/") || /^https?:\/\//i.test(v),
    "Use a site path (/assets/...) or full https:// URL",
  );

/** Editable site-wide Organization JSON-LD overrides. */
export const organizationSchemaConfigSchema = z.object({
  name: optionalField(z.string().max(160, "Organization name is too long")),
  url: optionalField(httpsUrlSchema),
  logoUrl: optionalField(logoUrlSchema),
  sameAs: z.array(httpsUrlSchema).max(20, "At most 20 social/profile links").optional(),
});

export type OrganizationSchemaConfig = z.infer<typeof organizationSchemaConfigSchema>;

export const marketingSettingsSchema = z.object({
  gtmId: optionalField(gtmIdSchema),
  ga4MeasurementId: optionalField(ga4MeasurementIdSchema),
  clarityProjectId: optionalField(clarityProjectIdSchema),
  clarityProjectUrl: optionalField(clarityProjectUrlSchema),
  googleSiteVerification: optionalField(siteVerificationTokenSchema),
  bingSiteVerification: optionalField(siteVerificationTokenSchema),
  trackingEnabled: z.boolean().default(true),
  robotsTxt: optionalField(z.string().max(8000, "robots.txt content is too long")),
  organizationSchema: organizationSchemaConfigSchema.optional(),
});

export type MarketingSettings = z.infer<typeof marketingSettingsSchema>;

/** Public subset returned to the public website layout — strictly excludes any private/API keys. */
export const publicMarketingSettingsSchema = marketingSettingsSchema.pick({
  gtmId: true,
  ga4MeasurementId: true,
  clarityProjectId: true,
  googleSiteVerification: true,
  bingSiteVerification: true,
  trackingEnabled: true,
  robotsTxt: true,
  organizationSchema: true,
});

export type PublicMarketingSettings = z.infer<typeof publicMarketingSettingsSchema>;

export const DEFAULT_MARKETING_SETTINGS: MarketingSettings = {
  trackingEnabled: true,
};

export const DEFAULT_PUBLIC_MARKETING_SETTINGS: PublicMarketingSettings = {
  trackingEnabled: true,
};

/** Input shape accepted when extracting public settings (also matches Mongoose `.lean()` nullables). */
export type MarketingSettingsLike = {
  [K in keyof MarketingSettings]?: MarketingSettings[K] | null;
};

function cleanOrgSchema(
  raw: OrganizationSchemaConfig | null | undefined,
): OrganizationSchemaConfig | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: OrganizationSchemaConfig = {};
  if (typeof raw.name === "string" && raw.name.trim()) out.name = raw.name.trim();
  if (typeof raw.url === "string" && raw.url.trim()) out.url = raw.url.trim();
  if (typeof raw.logoUrl === "string" && raw.logoUrl.trim()) out.logoUrl = raw.logoUrl.trim();
  if (Array.isArray(raw.sameAs)) {
    const links = raw.sameAs.map((u) => String(u).trim()).filter(Boolean);
    if (links.length > 0) out.sameAs = links;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** Whitelists only public tracking IDs, verification tokens, robots.txt & Organization JSON-LD. */
export function pickPublicMarketingSettings(
  raw: MarketingSettingsLike | null | undefined,
): PublicMarketingSettings {
  const out: PublicMarketingSettings = {
    trackingEnabled: raw?.trackingEnabled ?? true,
  };
  if (raw?.gtmId) out.gtmId = raw.gtmId;
  if (raw?.ga4MeasurementId) out.ga4MeasurementId = raw.ga4MeasurementId;
  if (raw?.clarityProjectId) out.clarityProjectId = raw.clarityProjectId;
  if (raw?.googleSiteVerification) out.googleSiteVerification = raw.googleSiteVerification;
  if (raw?.bingSiteVerification) out.bingSiteVerification = raw.bingSiteVerification;
  if (raw?.robotsTxt) out.robotsTxt = raw.robotsTxt;
  const org = cleanOrgSchema(raw?.organizationSchema);
  if (org) out.organizationSchema = org;
  return out;
}

export const ANALYTICS_RANGES = ["7d", "30d", "90d"] as const;
export const analyticsRangeSchema = z.enum(ANALYTICS_RANGES);
export type AnalyticsRange = z.infer<typeof analyticsRangeSchema>;

export const analyticsPageSnapshotSchema = z.object({
  slug: z.string(),
  range: analyticsRangeSchema.default("30d"),
  sessions: z.number().nonnegative().default(0),
  pageviews: z.number().nonnegative().default(0),
  avgEngagementSec: z.number().nonnegative().default(0),
  topSource: z.string().optional(),
  gscClicks: z.number().nonnegative().default(0),
  gscImpressions: z.number().nonnegative().default(0),
  gscCtr: z.number().nonnegative().default(0),
  gscPosition: z.number().nonnegative().default(0),
  syncedAt: z.string(),
});

export type AnalyticsPageSnapshot = z.infer<typeof analyticsPageSnapshotSchema>;

export type AnalyticsPageRow = {
  slug: string;
  title: string;
  sessions: number;
  pageviews: number;
  avgEngagementSec: number;
  topSource?: string;
  gscClicks: number;
  gscImpressions: number;
  gscCtr: number;
  gscPosition: number;
  enquiries: number;
  syncedAt: string | null;
};

export type AnalyticsSyncResult = {
  synced: boolean;
  ga4Synced: boolean;
  gscSynced: boolean;
  upsertedCount: number;
  syncedAt: string | null;
  warnings: string[];
};

export type AnalyticsDashboardData = {
  range: AnalyticsRange;
  connected: {
    ga4: boolean;
    gsc: boolean;
    clarity: boolean;
    ga4TagConfigured: boolean;
    trackingEnabled: boolean;
  };
  clarity: {
    projectId?: string;
    projectUrl?: string;
  };
  siteUrl: string;
  lastSyncedAt: string | null;
  totals: {
    sessions: number;
    pageviews: number;
    gscClicks: number;
    gscImpressions: number;
    enquiries: number;
  };
  pages: AnalyticsPageRow[];
  syncResult?: AnalyticsSyncResult;
};
