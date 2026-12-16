import { getCaseStudies, getPage, getPageList } from "@/content";
import { cleanText, pageText } from "@/lib/page-text";
import { absoluteUrl, siteConfig } from "@/lib/site";

/** /llms-full.txt: the full published text of every page, for AI assistants and answer engines. */
export async function GET() {
  const list = await getPageList();
  const [pages, caseStudies] = await Promise.all([
    Promise.all(list.map((p) => getPage(p.slug ? p.slug.split("/") : []))),
    getCaseStudies(),
  ]);

  const parts = [`# ${siteConfig.name}`, "", `> ${siteConfig.description}`, ""];
  for (const page of pages) {
    if (!page) continue;
    parts.push(
      `## ${cleanText(page.seo.title)}`,
      "",
      `URL: ${absoluteUrl(`/${page.slug}`)}`,
      "",
      page.seo.description,
      "",
      ...pageText(page).map((t) => `- ${t}`),
      "",
    );
  }
  if (caseStudies.length) {
    parts.push("## Case studies", "");
    for (const c of caseStudies) {
      parts.push(
        `### ${cleanText(c.title)} (${cleanText(c.client)})`,
        "",
        c.summary,
        "",
        `Case study PDF: ${absoluteUrl(c.pdfUrl)}`,
        "",
      );
    }
  }
  return new Response(parts.join("\n"), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
