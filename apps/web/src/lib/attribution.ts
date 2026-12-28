import type { LeadAttribution } from "@jp/schemas";

const STORAGE_KEY = "jp_lead_attribution_v1";

type StoredAttribution = Partial<Omit<LeadAttribution, "conversionPage">>;

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

function trimCap(value: string | null | undefined, max: number): string | undefined {
  const cleaned = value?.trim();
  if (!cleaned) return undefined;
  return cleaned.length > max ? cleaned.slice(0, max) : cleaned;
}

function readExternalReferrer(): string | undefined {
  if (typeof document === "undefined" || typeof window === "undefined") return undefined;
  const raw = document.referrer?.trim();
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    if (parsed.origin === window.location.origin) return undefined;
    return trimCap(raw, 500);
  } catch {
    return undefined;
  }
}

function readStored(): StoredAttribution | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as StoredAttribution;
  } catch {
    return null;
  }
}

function writeStored(value: StoredAttribution): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    /* sessionStorage may be unavailable in restricted/private contexts */
  }
}

function parseUtms(search: string): Partial<StoredAttribution> {
  const params = new URLSearchParams(search);
  return {
    utmSource: trimCap(params.get("utm_source"), 150),
    utmMedium: trimCap(params.get("utm_medium"), 150),
    utmCampaign: trimCap(params.get("utm_campaign"), 200),
    utmTerm: trimCap(params.get("utm_term"), 200),
    utmContent: trimCap(params.get("utm_content"), 200),
  };
}

function stripUndefined<T extends Record<string, string | undefined>>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value) out[key as keyof T] = value as T[keyof T];
  }
  return out;
}

/**
 * Capture first-touch attribution (UTMs, external referrer, initial landing page) into
 * sessionStorage. Preserves first-touch values across internal Next.js route navigations
 * and never runs on /admin/* routes.
 */
export function captureAttribution(): void {
  if (typeof window === "undefined") return;
  const pathname = window.location.pathname;
  if (isAdminPath(pathname)) return;

  const existing = readStored();
  if (existing?.firstLandingPage) return;

  const utms = parseUtms(window.location.search);
  const referrer = readExternalReferrer();
  const initial: StoredAttribution = stripUndefined({
    ...utms,
    referrer,
    firstLandingPage: trimCap(pathname, 300),
  });

  writeStored(initial);
}

/**
 * Build the attribution payload attached to a public lead submission:
 * stored first-touch fields plus the current pathname as `conversionPage`.
 */
export function getSubmissionAttribution(): LeadAttribution | undefined {
  if (typeof window === "undefined") return undefined;
  const pathname = window.location.pathname;
  if (isAdminPath(pathname)) return undefined;

  const stored = readStored();
  const base: StoredAttribution =
    stored && stored.firstLandingPage
      ? stored
      : stripUndefined({
          ...parseUtms(window.location.search),
          referrer: readExternalReferrer(),
          firstLandingPage: trimCap(pathname, 300),
        });

  const payload = stripUndefined({
    ...base,
    conversionPage: trimCap(pathname, 300),
  });
  return Object.keys(payload).length > 0 ? payload : undefined;
}

/** Push a clean conversion event to GTM/GA4 dataLayer when available. */
export function pushLeadDataLayerEvent(attribution?: LeadAttribution): void {
  if (typeof window === "undefined") return;
  if (isAdminPath(window.location.pathname)) return;
  if (!Array.isArray(window.dataLayer)) return;

  window.dataLayer.push({
    event: "lead_form_submitted",
    conversion_page: attribution?.conversionPage ?? window.location.pathname,
    utm_source: attribution?.utmSource ?? "",
    utm_campaign: attribution?.utmCampaign ?? "",
  });
}
