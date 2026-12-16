import type { MetadataRoute } from "next";
import { absoluteUrl, siteConfig } from "@/lib/site";

// Per request: the site URL and SEARCH_INDEXING come from the server's environment, not the build.
export const dynamic = "force-dynamic";

/** /robots.txt. Staging (SEARCH_INDEXING=off) blocks everything. */
export default function robots(): MetadataRoute.Robots {
  if (!siteConfig.indexable) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/internal/"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
