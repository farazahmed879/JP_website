import "server-only";
import type { CaseStudy, ClientLogo, Navigation, Page } from "@jp/schemas";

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

/**
 * Page paths to pre-render at build time. When the API is not reachable during the build (e.g. a
 * Docker image built in CI), nothing is pre-rendered and each page is built on its first request.
 */
export async function getAllPageSlugs(): Promise<string[][]> {
  try {
    const { pages } = await api<{ pages: { slug: string }[] }>("/pages", [contentTags.pages]);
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
