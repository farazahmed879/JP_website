import "server-only";
import {
  DEFAULT_PUBLIC_MARKETING_SETTINGS,
  DEFAULT_SITE_LAYOUT,
  type CaseStudy,
  type ClientLogo,
  type Navigation,
  type Page,
  type PublicMarketingSettings,
  type SiteLayout,
  normalizePath,
  slugSchema,
} from "@jp/schemas";

/**
 * Content comes from the Express API (MongoDB). Responses are cached by Next.js with tags; when
 * something is published the API calls /internal/revalidate, which invalidates those tags and the
 * affected pages are rebuilt on their next request.
 * Keep the tag names in sync with apps/api/src/lib/revalidate.ts.
 */

const API = process.env.API_INTERNAL_URL ?? "http://localhost:4100";

export const contentTags = {
  page: (slug: string) => `page:${slug || "home"}`,
  pages: "pages",
  navigation: "navigation",
  caseStudies: "case-studies",
  clientLogos: "client-logos",
  redirects: "redirects",
  marketingSettings: "marketing-settings",
  siteLayout: "site-layout",
} as const;

export class ContentNotFound extends Error {}

async function api<T>(path: string, tags: string[]): Promise<T> {
  const res = await fetch(`${API}/api/content${path}`, {
    cache: "force-cache",
    next: { tags },
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 404) throw new ContentNotFound(path);
  if (!res.ok) throw new Error(`Content API ${path}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

/** Path segments -> page, e.g. [] -> home, ["products", "idc-adaptor"]. Undefined if no such page. */
export async function getPage(segments: string[] = []): Promise<Page | undefined> {
  const slug = segments.join("/");
  // Paths that can never be a page (e.g. /wp-login.php, /Old_Page) are a 404 without asking the API.
  if (!slugSchema.safeParse(slug).success) return undefined;
  try {
    const { page } = await api<{ page: Page }>(`/page?slug=${encodeURIComponent(slug)}`, [
      contentTags.page(slug),
    ]);
    return page;
  } catch (err) {
    if (err instanceof ContentNotFound) return undefined;
    throw err;
  }
}

export type PageSummary = {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  noIndex?: boolean;
};

/** Every published page with its title and description (sitemap, llms.txt). */
export async function getPageList(): Promise<PageSummary[]> {
  return (await api<{ pages: PageSummary[] }>("/pages", [contentTags.pages])).pages;
}

/**
 * Page paths to pre-render at build time. When the API is not reachable during the build (e.g. a
 * Docker image built in CI), nothing is pre-rendered and each page is built on its first request.
 */
export async function getAllPageSlugs(): Promise<string[][]> {
  try {
    const pages = await getPageList();
    return pages.map((p) => (p.slug ? p.slug.split("/") : []));
  } catch (err) {
    console.warn(
      `[content] page list unavailable, pages will be rendered on demand: ${String(err)}`,
    );
    return [];
  }
}

export async function getNavigation(): Promise<Navigation> {
  return (await api<{ navigation: Navigation }>("/navigation", [contentTags.navigation]))
    .navigation;
}

export async function getCaseStudies(): Promise<CaseStudy[]> {
  return (await api<{ items: CaseStudy[] }>("/case-studies", [contentTags.caseStudies])).items;
}

export async function getClientLogos(): Promise<ClientLogo[]> {
  return (await api<{ items: ClientLogo[] }>("/client-logos", [contentTags.clientLogos])).items;
}

type RedirectRule = { from: string; to: string; permanent: boolean };

/** Redirect set up in the admin for this path (only consulted when no page exists there). */
export async function getRedirect(segments: string[]): Promise<RedirectRule | undefined> {
  let path: string;
  try {
    path = normalizePath("/" + segments.map((s) => decodeURIComponent(s)).join("/"));
  } catch {
    return undefined; // malformed percent-encoding
  }
  try {
    const { items } = await api<{ items: RedirectRule[] }>("/redirects", [contentTags.redirects]);
    return items.find((r) => r.from === path);
  } catch (err) {
    console.warn(`[content] redirects unavailable: ${String(err)}`);
    return undefined;
  }
}

/**
 * Public Marketing & SEO settings (GTM, GA4, Clarity, search engine verification tags).
 * Cached with the `marketing-settings` tag and revalidated immediately on admin save.
 */
export async function getPublicMarketingSettings(): Promise<PublicMarketingSettings> {
  try {
    const res = await fetch(`${API}/api/public/marketing/settings`, {
      cache: "force-cache",
      next: { tags: [contentTags.marketingSettings] },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Public marketing settings: HTTP ${res.status}`);
    const data = (await res.json()) as { settings?: PublicMarketingSettings };
    return data.settings ?? DEFAULT_PUBLIC_MARKETING_SETTINGS;
  } catch (err) {
    console.warn(`[content] marketing settings unavailable, using defaults: ${String(err)}`);
    return DEFAULT_PUBLIC_MARKETING_SETTINGS;
  }
}

/**
 * Site-wide responsive layout defaults (per-device outer container side margins & max widths).
 * Cached with the `site-layout` tag and revalidated immediately on admin save.
 */
export async function getSiteLayout(): Promise<SiteLayout> {
  try {
    const { layout } = await api<{ layout: SiteLayout }>("/site-layout", [contentTags.siteLayout]);
    return layout ?? DEFAULT_SITE_LAYOUT;
  } catch (err) {
    console.warn(`[content] site layout unavailable, using defaults: ${String(err)}`);
    return DEFAULT_SITE_LAYOUT;
  }
}
