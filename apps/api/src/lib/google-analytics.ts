import { createSign } from "node:crypto";
import type { AnalyticsRange, AnalyticsSyncResult } from "@jp/schemas";
import { env } from "../env";
import { logger } from "../logger";
import { AnalyticsPageSnapshotModel } from "../models/analytics-snapshot";

type ServiceAccountCredentials = {
  client_email: string;
  private_key: string;
  token_uri?: string;
};

type Ga4Accumulator = {
  sessions: number;
  pageviews: number;
  engagementDurationSec: number;
  topSource?: string;
  topSourceSessions: number;
};

type GscAccumulator = {
  clicks: number;
  impressions: number;
  weightedPositionSum: number;
};

const RANGE_DAYS: Record<AnalyticsRange, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
};

const GA4_SCOPE = "https://www.googleapis.com/auth/analytics.readonly";
const GSC_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const DEFAULT_TOKEN_URI = "https://oauth2.googleapis.com/token";

export function rangeToDays(range: AnalyticsRange): number {
  return RANGE_DAYS[range];
}

/**
 * Normalize a full URL or path (e.g. `https://example.com/services/?utm=x`) into a CMS slug
 * (`""` for homepage, `"services"`, `"services/software-development"`).
 */
export function normalizePathToSlug(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let pathname = raw.trim();
  if (!pathname) return null;
  if (/^https?:\/\//i.test(pathname)) {
    try {
      pathname = new URL(pathname).pathname;
    } catch {
      return null;
    }
  }
  pathname = pathname.split(/[?#]/, 1)[0] ?? "";
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    /* keep raw pathname if percent-encoding is malformed */
  }
  const clean = pathname.replace(/^\/+|\/+$/g, "");
  if (clean === "admin" || clean.startsWith("admin/") || clean.startsWith("api/")) {
    return null;
  }
  return clean;
}

function parseServiceAccount(): ServiceAccountCredentials | null {
  const raw = env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;

  const candidates = [raw];
  if (!raw.startsWith("{")) {
    try {
      candidates.push(Buffer.from(raw, "base64").toString("utf8"));
    } catch {
      /* ignore invalid base64 */
    }
  }

  for (const text of candidates) {
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const clientEmail = typeof parsed.client_email === "string" ? parsed.client_email.trim() : "";
      const privateKeyRaw =
        typeof parsed.private_key === "string" ? parsed.private_key.replace(/\\n/g, "\n") : "";
      const tokenUri = typeof parsed.token_uri === "string" ? parsed.token_uri.trim() : undefined;
      if (clientEmail && privateKeyRaw.includes("BEGIN") && privateKeyRaw.includes("PRIVATE KEY")) {
        return { client_email: clientEmail, private_key: privateKeyRaw, token_uri: tokenUri };
      }
    } catch {
      /* try next candidate */
    }
  }
  return null;
}

export function getGoogleAnalyticsConnection() {
  const serviceAccount = parseServiceAccount();
  const ga4PropertyId = env.GA4_PROPERTY_ID?.replace(/^properties\//i, "").trim();
  const gscSiteUrl = env.GSC_SITE_URL?.trim();
  return {
    hasServiceAccount: Boolean(serviceAccount),
    ga4: Boolean(serviceAccount && ga4PropertyId),
    gsc: Boolean(serviceAccount && gscSiteUrl),
    ga4PropertyId: ga4PropertyId || undefined,
    gscSiteUrl: gscSiteUrl || undefined,
    serviceAccount,
  };
}

function base64Url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

async function fetchGoogleAccessToken(
  sa: ServiceAccountCredentials,
  scopes: string[],
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const tokenUri = sa.token_uri || DEFAULT_TOKEN_URI;
  const payload = base64Url(
    JSON.stringify({
      iss: sa.client_email,
      scope: scopes.join(" "),
      aud: tokenUri,
      iat: now,
      exp: now + 3600,
    }),
  );
  const signingInput = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(sa.private_key).toString("base64url");
  const assertion = `${signingInput}.${signature}`;

  const body = new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion,
  });

  const res = await fetch(tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    signal: AbortSignal.timeout(15_000),
  });

  if (!res.ok) {
    const errText = (await res.text().catch(() => "")).slice(0, 200);
    throw new Error(`Google OAuth token exchange failed (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) throw new Error("Google OAuth response missing access_token");
  return data.access_token;
}

type Ga4RunReportResponse = {
  rows?: Array<{
    dimensionValues?: Array<{ value?: string }>;
    metricValues?: Array<{ value?: string }>;
  }>;
};

async function fetchGa4PageMetrics(
  accessToken: string,
  propertyId: string,
  range: AnalyticsRange,
): Promise<Map<string, Ga4Accumulator>> {
  const days = rangeToDays(range);
  const endpoint = `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:runReport`;
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  const [totalsRes, sourcesRes] = await Promise.all([
    fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
        dimensions: [{ name: "pagePath" }],
        metrics: [
          { name: "sessions" },
          { name: "screenPageViews" },
          { name: "userEngagementDuration" },
        ],
        limit: 500,
      }),
      signal: AbortSignal.timeout(20_000),
    }),
    fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
        dimensions: [{ name: "pagePath" }, { name: "sessionSourceMedium" }],
        metrics: [{ name: "sessions" }],
        orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
        limit: 1000,
      }),
      signal: AbortSignal.timeout(20_000),
    }),
  ]);

  if (!totalsRes.ok) {
    const errText = (await totalsRes.text().catch(() => "")).slice(0, 220);
    throw new Error(`GA4 Data API failed (${totalsRes.status}): ${errText}`);
  }

  const totalsJson = (await totalsRes.json()) as Ga4RunReportResponse;
  const map = new Map<string, Ga4Accumulator>();

  for (const row of totalsJson.rows ?? []) {
    const slug = normalizePathToSlug(row.dimensionValues?.[0]?.value);
    if (slug === null) continue;
    const sessions = Number(row.metricValues?.[0]?.value ?? 0) || 0;
    const pageviews = Number(row.metricValues?.[1]?.value ?? 0) || 0;
    const engagement = Number(row.metricValues?.[2]?.value ?? 0) || 0;
    const current = map.get(slug) ?? {
      sessions: 0,
      pageviews: 0,
      engagementDurationSec: 0,
      topSourceSessions: 0,
    };
    current.sessions += sessions;
    current.pageviews += pageviews;
    current.engagementDurationSec += engagement;
    map.set(slug, current);
  }

  if (sourcesRes.ok) {
    const sourcesJson = (await sourcesRes.json()) as Ga4RunReportResponse;
    for (const row of sourcesJson.rows ?? []) {
      const slug = normalizePathToSlug(row.dimensionValues?.[0]?.value);
      const sourceMedium = row.dimensionValues?.[1]?.value?.trim();
      const sessions = Number(row.metricValues?.[0]?.value ?? 0) || 0;
      if (slug === null || !sourceMedium || sourceMedium === "(not set)") continue;
      const current = map.get(slug);
      if (!current) continue;
      if (sessions > current.topSourceSessions) {
        current.topSourceSessions = sessions;
        current.topSource = sourceMedium;
      }
    }
  }

  return map;
}

type GscQueryResponse = {
  rows?: Array<{
    keys?: string[];
    clicks?: number;
    impressions?: number;
    ctr?: number;
    position?: number;
  }>;
};

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function fetchGscPageMetrics(
  accessToken: string,
  siteUrl: string,
  range: AnalyticsRange,
): Promise<Map<string, GscAccumulator>> {
  const days = rangeToDays(range);
  const end = new Date();
  const start = new Date(end.getTime() - days * 86_400_000);
  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      startDate: formatIsoDate(start),
      endDate: formatIsoDate(end),
      dimensions: ["page"],
      rowLimit: 500,
    }),
    signal: AbortSignal.timeout(20_000),
  });

  if (!res.ok) {
    const errText = (await res.text().catch(() => "")).slice(0, 220);
    throw new Error(`Google Search Console API failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as GscQueryResponse;
  const map = new Map<string, GscAccumulator>();

  for (const row of data.rows ?? []) {
    const slug = normalizePathToSlug(row.keys?.[0]);
    if (slug === null) continue;
    const clicks = Number(row.clicks ?? 0) || 0;
    const impressions = Number(row.impressions ?? 0) || 0;
    const position = Number(row.position ?? 0) || 0;
    const current = map.get(slug) ?? { clicks: 0, impressions: 0, weightedPositionSum: 0 };
    current.clicks += clicks;
    current.impressions += impressions;
    current.weightedPositionSum += position * Math.max(impressions, 1);
    map.set(slug, current);
  }

  return map;
}

/**
 * Fetches page-level metrics from GA4 Data API and Google Search Console API (when configured),
 * normalizes URLs to CMS slugs, and upserts snapshots into `analyticsPageSnapshots`.
 * Never throws when credentials are absent; returns clean status + warnings.
 */
export async function syncAnalyticsSnapshots(range: AnalyticsRange): Promise<AnalyticsSyncResult> {
  const conn = getGoogleAnalyticsConnection();
  const warnings: string[] = [];

  if (!conn.serviceAccount || (!conn.ga4 && !conn.gsc)) {
    return {
      synced: false,
      ga4Synced: false,
      gscSynced: false,
      upsertedCount: 0,
      syncedAt: null,
      warnings: [
        "Google API credentials are not configured yet. Add GA4_PROPERTY_ID, GSC_SITE_URL, and GOOGLE_SERVICE_ACCOUNT_JSON on the API server to enable live sync.",
      ],
    };
  }

  const scopes: string[] = [];
  if (conn.ga4) scopes.push(GA4_SCOPE);
  if (conn.gsc) scopes.push(GSC_SCOPE);

  let accessToken: string;
  try {
    accessToken = await fetchGoogleAccessToken(conn.serviceAccount, scopes);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Google OAuth authentication failed";
    logger.warn({ err }, "marketing analytics oauth failed");
    return {
      synced: false,
      ga4Synced: false,
      gscSynced: false,
      upsertedCount: 0,
      syncedAt: null,
      warnings: [msg],
    };
  }

  let ga4Map = new Map<string, Ga4Accumulator>();
  let gscMap = new Map<string, GscAccumulator>();
  let ga4Synced = false;
  let gscSynced = false;

  if (conn.ga4 && conn.ga4PropertyId) {
    try {
      ga4Map = await fetchGa4PageMetrics(accessToken, conn.ga4PropertyId, range);
      ga4Synced = true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "GA4 sync failed";
      logger.warn({ err }, "ga4 analytics sync failed");
      warnings.push(msg);
    }
  }

  if (conn.gsc && conn.gscSiteUrl) {
    try {
      gscMap = await fetchGscPageMetrics(accessToken, conn.gscSiteUrl, range);
      gscSynced = true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Search Console sync failed";
      logger.warn({ err }, "gsc analytics sync failed");
      warnings.push(msg);
    }
  }

  if (!ga4Synced && !gscSynced) {
    return {
      synced: false,
      ga4Synced: false,
      gscSynced: false,
      upsertedCount: 0,
      syncedAt: null,
      warnings,
    };
  }

  const now = new Date();
  const slugs = new Set<string>([...ga4Map.keys(), ...gscMap.keys()]);
  const ops = [...slugs].map((slug) => {
    const ga4 = ga4Map.get(slug);
    const gsc = gscMap.get(slug);
    const $set: Record<string, unknown> = { slug, range, syncedAt: now };

    if (ga4Synced) {
      const sessions = Math.round(ga4?.sessions ?? 0);
      const pageviews = Math.round(ga4?.pageviews ?? 0);
      const avgEngagementSec =
        sessions > 0 ? Math.round((ga4?.engagementDurationSec ?? 0) / sessions) : 0;
      $set.sessions = sessions;
      $set.pageviews = pageviews;
      $set.avgEngagementSec = avgEngagementSec;
      if (ga4?.topSource) $set.topSource = ga4.topSource;
    }

    if (gscSynced) {
      const clicks = Math.round(gsc?.clicks ?? 0);
      const impressions = Math.round(gsc?.impressions ?? 0);
      const ctr = impressions > 0 ? Number((clicks / impressions).toFixed(4)) : 0;
      const position =
        impressions > 0 ? Number(((gsc?.weightedPositionSum ?? 0) / impressions).toFixed(1)) : 0;
      $set.gscClicks = clicks;
      $set.gscImpressions = impressions;
      $set.gscCtr = ctr;
      $set.gscPosition = position;
    }

    return {
      updateOne: {
        filter: { slug, range },
        update: { $set },
        upsert: true,
      },
    };
  });

  if (ops.length > 0) {
    await AnalyticsPageSnapshotModel.bulkWrite(ops, { ordered: false });
  }

  return {
    synced: true,
    ga4Synced,
    gscSynced,
    upsertedCount: ops.length,
    syncedAt: now.toISOString(),
    warnings,
  };
}
