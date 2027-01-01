import {
  DEFAULT_MARKETING_SETTINGS,
  FORM_CATEGORIES,
  FORM_CATEGORY_META,
  WEBSITE_FORMS_REGISTRY,
  analyticsRangeSchema,
  formConfigSchema,
  getDefaultFormConfig,
  marketingSettingsSchema,
  type AnalyticsDashboardData,
  type AnalyticsPageRow,
  type AnalyticsRange,
  type FormConfig,
  type FormFieldConfig,
  type MarketingFormsDirectoryResponse,
  type MarketingSettings,
  type MarketingSettingsLike,
  type OrganizationSchemaConfig,
  type Seo,
} from "@jp/schemas";
import { Router } from "express";
import mongoose from "mongoose";
import { env } from "../../env";
import { audit } from "../../lib/audit";
import {
  getGoogleAnalyticsConnection,
  normalizePathToSlug,
  rangeToDays,
  syncAnalyticsSnapshots,
} from "../../lib/google-analytics";
import { missingMailSettings } from "../../lib/mail";
import { revalidate, tags } from "../../lib/revalidate";
import { HttpError } from "../../middleware/errors";
import { parseOr400 } from "../../middleware/validate";
import { AnalyticsPageSnapshotModel } from "../../models/analytics-snapshot";
import { FormConfigModel } from "../../models/form-config";
import { CareerApplication, Lead } from "../../models/lead";
import { MarketingSettingsModel } from "../../models/marketing-settings";
import { PageModel } from "../../models/page";

function cleanOrg(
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
  if (doc?.robotsTxt) out.robotsTxt = doc.robotsTxt;
  const org = cleanOrg(doc?.organizationSchema);
  if (org) out.organizationSchema = org;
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
  const rawBody = (req.body && typeof req.body === "object" ? req.body : {}) as Record<
    string,
    unknown
  >;
  const existing = await MarketingSettingsModel.findOne({ key: "singleton" }).lean();
  const current = serializeSettings(existing);

  // Merge provided keys on top of existing settings so Tracking & SEO tabs never overwrite each other.
  const mergedInput: Record<string, unknown> = { ...current, ...rawBody };
  const parsed = parseOr400(marketingSettingsSchema, mergedInput);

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
    "robotsTxt",
  ] as const;

  for (const field of optionalKeys) {
    const val = parsed[field];
    if (val !== undefined) $set[field] = val;
    else $unset[field] = 1;
  }

  const org = cleanOrg(parsed.organizationSchema);
  if (org) $set.organizationSchema = org;
  else $unset.organizationSchema = 1;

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
      hasRobotsTxt: Boolean(parsed.robotsTxt),
      hasOrgSchema: Boolean(org),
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

/**
 * Page SEO Health Audit across all CMS pages (`GET /api/admin/marketing/seo-audit`).
 * Inspects published SEO metadata (falling back to draft for newly created unpublished pages).
 */
marketingAdminRouter.get("/seo-audit", async (_req, res) => {
  const docs = await PageModel.find(
    {},
    {
      slug: 1,
      title: 1,
      hidden: 1,
      pendingFirstPublish: 1,
      version: 1,
      publishedAt: 1,
      draftUpdatedAt: 1,
      updatedAt: 1,
      "published.seo": 1,
      "draft.seo": 1,
    },
  )
    .sort({ slug: 1 })
    .lean();

  const pages = docs.map((p) => {
    const pubSeo = (p.published as { seo?: Partial<Seo> } | undefined)?.seo;
    const draftSeo = (p.draft as { seo?: Partial<Seo> } | null | undefined)?.seo;
    const activeSeo = p.pendingFirstPublish && draftSeo ? draftSeo : (pubSeo ?? draftSeo ?? {});
    const status = p.pendingFirstPublish
      ? "draft"
      : p.hidden
        ? "hidden"
        : p.draft
          ? "published_with_draft"
          : "published";

    return {
      slug: p.slug,
      title: p.title,
      status,
      hidden: Boolean(p.hidden),
      pendingFirstPublish: Boolean(p.pendingFirstPublish),
      version: p.version,
      publishedAt: p.publishedAt,
      updatedAt: p.updatedAt,
      seo: {
        title: typeof activeSeo.title === "string" ? activeSeo.title : "",
        description: typeof activeSeo.description === "string" ? activeSeo.description : "",
        ogImage: typeof activeSeo.ogImage === "string" ? activeSeo.ogImage : undefined,
        canonicalUrl:
          typeof activeSeo.canonicalUrl === "string" ? activeSeo.canonicalUrl : undefined,
        noIndex: Boolean(activeSeo.noIndex),
        noFollow: Boolean(activeSeo.noFollow),
        focusKeyword:
          typeof activeSeo.focusKeyword === "string" ? activeSeo.focusKeyword : undefined,
        schemaType: activeSeo.schemaType ?? undefined,
      },
    };
  });

  res.json({ pages });
});

async function buildAnalyticsDashboard(range: AnalyticsRange): Promise<AnalyticsDashboardData> {
  const days = rangeToDays(range);
  const sinceDate = new Date(Date.now() - days * 86_400_000);
  const googleConn = getGoogleAnalyticsConnection();

  const [publishedPages, snapshots, settingsDoc, recentLeads] = await Promise.all([
    PageModel.find(
      {
        hidden: mongoose.trusted({ $ne: true }),
        pendingFirstPublish: mongoose.trusted({ $ne: true }),
      },
      { slug: 1, title: 1 },
    )
      .sort({ slug: 1 })
      .lean(),
    AnalyticsPageSnapshotModel.find({ range }).lean(),
    MarketingSettingsModel.findOne({ key: "singleton" }).lean(),
    Lead.find(
      { createdAt: mongoose.trusted({ $gte: sinceDate }) },
      { "attribution.conversionPage": 1, "meta.page": 1 },
    ).lean(),
  ]);

  const settings = serializeSettings(settingsDoc);

  const snapshotBySlug = new Map<string, (typeof snapshots)[number]>();
  let lastSyncedAtMs = 0;
  for (const snap of snapshots) {
    snapshotBySlug.set(snap.slug, snap);
    const ts = snap.syncedAt ? new Date(snap.syncedAt).getTime() : 0;
    if (ts > lastSyncedAtMs) lastSyncedAtMs = ts;
  }

  const enquiriesBySlug = new Map<string, number>();
  let totalEnquiries = 0;
  for (const lead of recentLeads) {
    totalEnquiries += 1;
    const rawPage =
      (lead.attribution as { conversionPage?: string } | null | undefined)?.conversionPage ??
      (lead.meta as { page?: string } | null | undefined)?.page;
    const slug = normalizePathToSlug(rawPage);
    if (slug !== null) {
      enquiriesBySlug.set(slug, (enquiriesBySlug.get(slug) ?? 0) + 1);
    }
  }

  let totalSessions = 0;
  let totalPageviews = 0;
  let totalGscClicks = 0;
  let totalGscImpressions = 0;

  const pages: AnalyticsPageRow[] = publishedPages.map((p) => {
    const snap = snapshotBySlug.get(p.slug);
    const sessions = snap?.sessions ?? 0;
    const pageviews = snap?.pageviews ?? 0;
    const avgEngagementSec = snap?.avgEngagementSec ?? 0;
    const gscClicks = snap?.gscClicks ?? 0;
    const gscImpressions = snap?.gscImpressions ?? 0;
    const gscCtr = snap?.gscCtr ?? 0;
    const gscPosition = snap?.gscPosition ?? 0;
    const enquiries = enquiriesBySlug.get(p.slug) ?? 0;

    totalSessions += sessions;
    totalPageviews += pageviews;
    totalGscClicks += gscClicks;
    totalGscImpressions += gscImpressions;

    return {
      slug: p.slug,
      title: p.title,
      sessions,
      pageviews,
      avgEngagementSec,
      ...(snap?.topSource ? { topSource: snap.topSource } : {}),
      gscClicks,
      gscImpressions,
      gscCtr,
      gscPosition,
      enquiries,
      syncedAt: snap?.syncedAt ? new Date(snap.syncedAt).toISOString() : null,
    };
  });

  return {
    range,
    connected: {
      ga4: googleConn.ga4,
      gsc: googleConn.gsc,
      clarity: Boolean(settings.clarityProjectId || settings.clarityProjectUrl),
      ga4TagConfigured: Boolean(settings.ga4MeasurementId),
      trackingEnabled: settings.trackingEnabled,
    },
    clarity: {
      ...(settings.clarityProjectId ? { projectId: settings.clarityProjectId } : {}),
      ...(settings.clarityProjectUrl ? { projectUrl: settings.clarityProjectUrl } : {}),
    },
    siteUrl: env.NEXT_PUBLIC_SITE_URL,
    lastSyncedAt: lastSyncedAtMs > 0 ? new Date(lastSyncedAtMs).toISOString() : null,
    totals: {
      sessions: totalSessions,
      pageviews: totalPageviews,
      gscClicks: totalGscClicks,
      gscImpressions: totalGscImpressions,
      enquiries: totalEnquiries,
    },
    pages,
  };
}

/**
 * Analytics & Heatmaps read endpoint (`GET /api/admin/marketing/analytics?range=7d|30d|90d`).
 * Always returns live first-party CRM enquiries per conversionPage even when GA4/GSC are not yet configured.
 */
marketingAdminRouter.get("/analytics", async (req, res) => {
  const rawRange = typeof req.query.range === "string" ? req.query.range : "30d";
  const range = parseOr400(analyticsRangeSchema, rawRange);
  const payload = await buildAnalyticsDashboard(range);
  res.json(payload);
});

/**
 * Triggers an on-demand sync from GA4 Data API & Google Search Console API into `analyticsPageSnapshots`
 * (`POST /api/admin/marketing/analytics/sync`).
 */
marketingAdminRouter.post("/analytics/sync", async (req, res) => {
  const bodyRange =
    req.body && typeof req.body === "object" && "range" in req.body
      ? (req.body as { range?: unknown }).range
      : undefined;
  const rawRange =
    typeof bodyRange === "string"
      ? bodyRange
      : typeof req.query.range === "string"
        ? req.query.range
        : "30d";
  const range = parseOr400(analyticsRangeSchema, rawRange);

  const syncResult = await syncAnalyticsSnapshots(range);
  if (syncResult.synced) {
    await audit(req, "marketing.analytics_sync", `marketing:analytics:${range}`, {
      meta: {
        range,
        ga4Synced: syncResult.ga4Synced,
        gscSynced: syncResult.gscSynced,
        upsertedCount: syncResult.upsertedCount,
      },
    });
  }

  const payload = await buildAnalyticsDashboard(range);
  res.json({ ...payload, syncResult });
});

/**
 * Website Forms Directory & Configuration (`GET /api/admin/marketing/forms`).
 * Returns the 5 form categories, all 17 registered website form placements (merged with editable
 * MongoDB form configs and email recipient routing), mail delivery status, and live counts.
 */
marketingAdminRouter.get("/forms", async (_req, res) => {
  const [leads, careers, savedConfigs] = await Promise.all([
    Lead.find({}, { formCategory: 1, formName: 1, sourcePage: 1 }).lean(),
    CareerApplication.find({}, { formCategory: 1, formName: 1, sourcePage: 1 }).lean(),
    FormConfigModel.find({}).lean(),
  ]);

  const byCategory = new Map<string, number>();
  const byName = new Map<string, number>();
  const byPage = new Map<string, number>();
  let trackedSubmissions = 0;
  let legacySubmissions = 0;

  const all = [...leads, ...careers];
  for (const row of all) {
    const cat = typeof row.formCategory === "string" && row.formCategory ? row.formCategory : null;
    const name = typeof row.formName === "string" && row.formName ? row.formName : null;
    const page = typeof row.sourcePage === "string" && row.sourcePage ? row.sourcePage : null;

    if (cat || name) trackedSubmissions += 1;
    else legacySubmissions += 1;

    if (cat) byCategory.set(cat, (byCategory.get(cat) ?? 0) + 1);
    if (name) byName.set(name, (byName.get(name) ?? 0) + 1);
    if (page) byPage.set(page, (byPage.get(page) ?? 0) + 1);
  }

  const configById = new Map(savedConfigs.map((c) => [c.formId, c]));
  const defaultRecipients = env.MAIL_TO ?? [];
  const careersRecipients = env.MAIL_TO_CAREERS ?? defaultRecipients;
  const missingMail = missingMailSettings();

  const categories = FORM_CATEGORIES.map((id) => {
    const meta = FORM_CATEGORY_META[id];
    const placementCount = WEBSITE_FORMS_REGISTRY.filter((f) => f.formCategory === id).length;
    return {
      ...meta,
      placementCount,
      submissions: byCategory.get(id) ?? 0,
    };
  });

  const forms = WEBSITE_FORMS_REGISTRY.map((placement) => {
    const saved = configById.get(placement.id);
    const fallback = getDefaultFormConfig(placement.id);
    const config: FormConfig = saved
      ? {
          formId: placement.id,
          recipientEmails: Array.isArray(saved.recipientEmails) ? saved.recipientEmails : [],
          heading: saved.heading ?? fallback.heading,
          ...(typeof saved.subheading === "string"
            ? { subheading: saved.subheading }
            : fallback.subheading !== undefined
              ? { subheading: fallback.subheading }
              : {}),
          ...(typeof saved.insigniaUrl === "string"
            ? { insigniaUrl: saved.insigniaUrl }
            : fallback.insigniaUrl !== undefined
              ? { insigniaUrl: fallback.insigniaUrl }
              : {}),
          submitLabel: saved.submitLabel ?? fallback.submitLabel,
          fields: (saved.fields ?? []).map((f) => ({
            key: f.key,
            label: f.label,
            type: f.type,
            ...(f.placeholder ? { placeholder: f.placeholder } : {}),
            required: Boolean(f.required),
            ...(f.builtIn ? { builtIn: true } : {}),
            ...(Array.isArray(f.options) && f.options.length > 0 ? { options: f.options } : {}),
            ...(f.multiple ? { multiple: true } : {}),
            ...(f.accept ? { accept: f.accept } : {}),
          })) as FormFieldConfig[],
        }
      : fallback;

    const effectiveRecipients =
      config.recipientEmails.length > 0
        ? config.recipientEmails
        : placement.inbox === "careers"
          ? careersRecipients
          : defaultRecipients;

    return {
      ...placement,
      submissions: byName.get(placement.formName) ?? 0,
      customized: Boolean(saved),
      config,
      effectiveRecipients,
      updatedAt: saved?.updatedAt ? new Date(saved.updatedAt).toISOString() : null,
    };
  });

  const bySourcePage = [...byPage.entries()]
    .map(([sourcePage, submissions]) => ({ sourcePage, submissions }))
    .sort((a, b) => b.submissions - a.submissions || a.sourcePage.localeCompare(b.sourcePage));

  const payload: MarketingFormsDirectoryResponse = {
    categories,
    forms,
    bySourcePage,
    mailStatus: {
      configured: missingMail.length === 0,
      missing: missingMail,
      defaultRecipients,
      careersRecipients,
    },
    totals: {
      totalSubmissions: all.length,
      trackedSubmissions,
      legacySubmissions,
    },
  };

  res.json(payload);
});

/** Save custom fields, dropdown options (single/multi), submit label & recipient emails for a form. */
marketingAdminRouter.put("/forms/:id", async (req, res) => {
  const formId = req.params.id;
  const placement = WEBSITE_FORMS_REGISTRY.find((f) => f.id === formId);
  if (!placement) throw new HttpError(404, "Form not found");

  const rawBody = (req.body && typeof req.body === "object" ? req.body : {}) as Record<
    string,
    unknown
  >;
  const parsed = parseOr400(formConfigSchema, { ...rawBody, formId });

  // Deduplicate field keys cleanly.
  const seenKeys = new Set<string>();
  const uniqueFields: FormFieldConfig[] = [];
  for (const field of parsed.fields) {
    if (seenKeys.has(field.key)) continue;
    seenKeys.add(field.key);
    uniqueFields.push({
      ...field,
      ...(field.type === "select"
        ? {
            options: (field.options ?? []).map((o) => o.trim()).filter(Boolean),
            multiple: Boolean(field.multiple),
            accept: undefined,
          }
        : field.type === "radio"
          ? {
              options: (field.options ?? []).map((o) => o.trim()).filter(Boolean),
              multiple: undefined,
              accept: undefined,
            }
          : field.type === "file"
            ? {
                options: undefined,
                multiple: undefined,
                accept: field.accept?.trim() || undefined,
              }
            : { options: undefined, multiple: undefined, accept: undefined }),
    });
  }
  if (uniqueFields.length === 0) {
    throw new HttpError(400, "Invalid data", { fields: "A form must have at least one field." });
  }

  // Only an admin decides who receives the emails (they hold visitors' details); others keep what is set.
  if (req.user!.role !== "admin") {
    const saved = await FormConfigModel.findOne({ formId }, { recipientEmails: 1 }).lean();
    parsed.recipientEmails = saved?.recipientEmails ?? [];
  }

  const updated = await FormConfigModel.findOneAndUpdate(
    { formId },
    {
      $set: {
        formId,
        recipientEmails: parsed.recipientEmails,
        heading: parsed.heading,
        subheading: parsed.subheading,
        insigniaUrl: parsed.insigniaUrl,
        submitLabel: parsed.submitLabel,
        fields: uniqueFields,
        updatedBy: req.user!.id,
      },
    },
    { upsert: true, new: true },
  ).lean();

  await audit(req, "marketing.form_update", `form:${formId}`, {
    meta: {
      formName: placement.formName,
      fieldCount: uniqueFields.length,
      recipientCount: parsed.recipientEmails.length,
    },
  });

  res.json({
    ok: true,
    config: {
      formId,
      recipientEmails: updated?.recipientEmails ?? parsed.recipientEmails,
      heading: updated?.heading ?? parsed.heading,
      subheading: updated?.subheading ?? parsed.subheading,
      insigniaUrl: updated?.insigniaUrl ?? parsed.insigniaUrl,
      submitLabel: updated?.submitLabel ?? parsed.submitLabel,
      fields: uniqueFields,
    },
    updatedAt: updated?.updatedAt ? new Date(updated.updatedAt).toISOString() : null,
  });
});

/** Reset a form configuration back to its built-in defaults. */
marketingAdminRouter.post("/forms/:id/reset", async (req, res) => {
  const formId = req.params.id;
  const placement = WEBSITE_FORMS_REGISTRY.find((f) => f.id === formId);
  if (!placement) throw new HttpError(404, "Form not found");

  // Who receives the emails is the admin's choice, so another user's reset leaves it as it is.
  const saved =
    req.user!.role === "admin"
      ? null
      : await FormConfigModel.findOne({ formId }, { recipientEmails: 1 }).lean();
  const kept = saved?.recipientEmails ?? [];
  const config: FormConfig = { ...getDefaultFormConfig(formId), recipientEmails: kept };
  if (kept.length > 0) {
    await FormConfigModel.replaceOne({ formId }, { ...config, updatedBy: req.user!.id });
  } else {
    await FormConfigModel.deleteOne({ formId });
  }
  await audit(req, "marketing.form_reset", `form:${formId}`, {
    meta: { formName: placement.formName },
  });

  res.json({ ok: true, config });
});
