import type { MetadataRoute } from "next";
import { absoluteUrl, siteConfig } from "@/lib/site";

/** /robots.txt. Staging (SEARCH_INDEXING=off) blocks everything. */
export default function robots(): MetadataRoute.Robots {
  if (!siteConfig.indexable) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/internal/"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
