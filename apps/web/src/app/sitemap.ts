import type { MetadataRoute } from "next";
import { getPageList } from "@/content";
import { absoluteUrl, siteConfig } from "@/lib/site";

// Rendered per request, not at build time: a Docker image is built without the API, and a
// sitemap baked in then would stay empty. The page list itself is still cached ("pages" tag).
export const dynamic = "force-dynamic";

/**
 * /sitemap.xml from the published pages. Cached with the "pages" tag, so it is rebuilt whenever a
 * page is published.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!siteConfig.indexable) return [];
  const pages = await getPageList().catch(() => []);
  return pages.map((p) => ({
    url: absoluteUrl(`/${p.slug}`),
    ...(p.publishedAt ? { lastModified: new Date(p.publishedAt) } : {}),
    changeFrequency: "monthly",
    priority: p.slug === "" ? 1 : p.slug.includes("/") ? 0.7 : 0.8,
  }));
}
