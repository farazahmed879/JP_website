import type { MetadataRoute } from "next";
import { getPageList } from "@/content";
import { absoluteUrl, siteConfig } from "@/lib/site";

// Rendered per request, not at build time: a Docker image is built without the API, and a
// sitemap baked in then would stay empty. The page list itself is still cached ("pages" tag).
export const dynamic = "force-dynamic";

/**
 * /sitemap.xml from all published MongoDB pages where `seo.noIndex !== true`,
 * using `updatedAt` (falling back to `publishedAt`) for `lastModified`.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!siteConfig.indexable) return [];
  const pages = await getPageList().catch(() => []);
  return pages
    .filter((p) => !p.noIndex)
    .map((p) => {
      const mod = p.updatedAt ?? p.publishedAt;
      return {
        url: absoluteUrl(`/${p.slug}`),
        ...(mod ? { lastModified: new Date(mod) } : {}),
        changeFrequency: "monthly",
        priority: p.slug === "" ? 1 : p.slug.includes("/") ? 0.7 : 0.8,
      };
    });
}
