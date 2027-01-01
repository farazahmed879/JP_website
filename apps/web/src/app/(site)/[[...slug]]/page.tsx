import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { deviceMarginsCss } from "@/components/sections/responsiveCss";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { JsonLd } from "@/components/seo/JsonLd";
import { getAllPageSlugs, getPage, getRedirect } from "@/content";
import { siteConfig } from "@/lib/site";
import { pageGraph } from "@/lib/structured-data";

type Props = { params: Promise<{ slug?: string[] }> };

/**
 * Pages known at build time are pre-rendered; any other path is looked up in the API on first
 * request (so pages work even when the build had no API access). Unknown paths follow a redirect
 * set up in the admin, or are a 404.
 */
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getAllPageSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug = [] } = await params;
  const page = await getPage(slug);
  if (!page) return {};
  const path = `/${page.slug}`;
  const canonical = page.seo.canonicalUrl?.trim() || path;
  const robotsOverride =
    !siteConfig.indexable || page.seo.noIndex || page.seo.noFollow
      ? {
          index: siteConfig.indexable && !page.seo.noIndex,
          follow: siteConfig.indexable && !page.seo.noFollow,
        }
      : undefined;
  return {
    // The home page title is used as-is; other pages get "<title> – Jami Partners".
    title: page.slug ? page.seo.title : { absolute: page.seo.title },
    description: page.seo.description,
    alternates: { canonical },
    ...(robotsOverride ? { robots: robotsOverride } : {}),
    // Page metadata replaces the layout's openGraph object, so the site-wide parts are repeated.
    openGraph: {
      title: page.seo.title,
      description: page.seo.description,
      url: path,
      type: "website",
      siteName: siteConfig.name,
      locale: "en_US",
      images: page.seo.ogImage
        ? [page.seo.ogImage]
        : [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: siteConfig.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: page.seo.title,
      description: page.seo.description,
      images: [page.seo.ogImage ?? siteConfig.ogImage],
    },
  };
}

export default async function SitePage({ params }: Props) {
  const { slug = [] } = await params;
  const page = await getPage(slug);
  if (!page) {
    const rule = await getRedirect(slug);
    if (rule) (rule.permanent ? permanentRedirect : redirect)(rule.to);
    notFound();
  }

  const graph = pageGraph(page);
  const pageMarginsCss = deviceMarginsCss(page.margins, "page");

  return (
    <main className={page.wrapperClass}>
      {pageMarginsCss ? (
        <style data-jp-page-margins="" dangerouslySetInnerHTML={{ __html: pageMarginsCss }} />
      ) : null}
      <SectionRenderer sections={page.sections} path={`/${page.slug}`} />
      {graph && <JsonLd data={graph} />}
    </main>
  );
}
