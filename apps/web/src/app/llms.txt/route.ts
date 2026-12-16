import { getNavigation, getPageList } from "@/content";
import { absoluteUrl, siteConfig } from "@/lib/site";

/**
 * /llms.txt (https://llmstxt.org): a short Markdown guide to the site for AI assistants and answer
 * engines. Built from the published pages; rebuilt when a page or the menus are published.
 */
export async function GET() {
  const [pages, navigation] = await Promise.all([getPageList(), getNavigation()]);
  const line = (p: (typeof pages)[number]) =>
    `- [${p.title.replace(/\*\*/g, "")}](${absoluteUrl(`/${p.slug}`)})${p.description ? `: ${p.description}` : ""}`;
  const products = pages.filter((p) => p.slug.startsWith("products/"));
  const company = pages.filter((p) => !p.slug.startsWith("products/"));

  const body = [
    `# ${siteConfig.name}`,
    "",
    `> ${siteConfig.description}`,
    "",
    `- Headquarters: ${siteConfig.address.streetAddress}, ${siteConfig.address.addressLocality}, United Arab Emirates`,
    `- Email: ${navigation.footer.email || siteConfig.email}`,
    `- Phone: ${navigation.footer.phone || siteConfig.phone}`,
    "",
    "## Company and services",
    "",
    ...company.map(line),
    "",
    "## Products",
    "",
    ...products.map(line),
    "",
    "## Optional",
    "",
    `- [Full text of every page](${absoluteUrl("/llms-full.txt")}): the complete published content in plain text`,
    `- [Sitemap](${absoluteUrl("/sitemap.xml")})`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
