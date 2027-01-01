import { env } from "../env";
import { logger } from "../logger";

/** Cache tags the site uses (keep in sync with apps/web/src/content/index.ts). */
export const tags = {
  page: (slug: string) => `page:${slug || "home"}`,
  pages: "pages",
  navigation: "navigation",
  caseStudies: "case-studies",
  clientLogos: "client-logos",
  redirects: "redirects",
  marketingSettings: "marketing-settings",
  siteLayout: "site-layout",
} as const;

/**
 * Ask Next.js to rebuild the pages using these tags. Never throws: content is already saved, and a
 * failed rebuild is logged (the next publish, or a redeploy, refreshes the pages anyway).
 */
export async function revalidate(...tagList: string[]) {
  try {
    const res = await fetch(new URL("/internal/revalidate", env.WEB_INTERNAL_URL), {
      method: "POST",
      headers: { "content-type": "application/json", "x-revalidate-secret": env.REVALIDATE_SECRET },
      body: JSON.stringify({ tags: tagList }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    logger.info({ tags: tagList }, "site revalidated");
    return true;
  } catch (err) {
    logger.warn({ err, tags: tagList }, "site revalidation failed");
    return false;
  }
}
