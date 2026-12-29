import { getPublicMarketingSettings } from "@/content";
import { absoluteUrl, siteConfig } from "@/lib/site";

// Per request: respects SEARCH_INDEXING and saved marketing settings immediately on revalidation.
export const dynamic = "force-dynamic";

const DEFAULT_ROBOTS_RULES = [
  "User-agent: *",
  "Allow: /",
  "Disallow: /admin/",
  "Disallow: /api/",
  "Disallow: /internal/",
].join("\n");

/**
 * Ensures `/admin/` is always disallowed and `/sitemap.xml` is always advertised,
 * even when custom rules are edited in `/admin/marketing/seo`.
 */
function buildRobotsText(customText: string | undefined): string {
  const sitemapUrl = absoluteUrl("/sitemap.xml");
  if (!siteConfig.indexable) {
    return "User-agent: *\nDisallow: /\n";
  }

  let body = (customText?.trim() || DEFAULT_ROBOTS_RULES).replace(/\r\n/g, "\n");

  const hasAdminDisallow = /^\s*disallow:\s*\/admin\/?\s*$/im.test(body);
  if (!hasAdminDisallow) {
    const hasWildcard = /^\s*user-agent:\s*\*\s*$/im.test(body);
    body += hasWildcard ? "\nDisallow: /admin/" : "\n\nUser-agent: *\nDisallow: /admin/";
  }

  const hasSitemap = /^\s*sitemap:\s*\S+/im.test(body);
  if (!hasSitemap) {
    body += `\n\nSitemap: ${sitemapUrl}`;
  }

  return `${body.trim()}\n`;
}

export async function GET() {
  const settings = await getPublicMarketingSettings();
  const content = buildRobotsText(settings.robotsTxt);
  return new Response(content, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
    },
  });
}
