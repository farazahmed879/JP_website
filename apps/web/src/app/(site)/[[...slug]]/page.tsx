import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { getAllPageSlugs, getPage, getRedirect } from "@/content";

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
  return {
    // The home page title is used as-is; other pages get "<title> – Jami Partners".
    title: page.slug ? page.seo.title : { absolute: page.seo.title },
    description: page.seo.description,
    alternates: { canonical: path },
    openGraph: {
      title: page.seo.title,
      description: page.seo.description,
      url: path,
      type: "website",
      ...(page.seo.ogImage ? { images: [page.seo.ogImage] } : {}),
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

  return (
    <main className={page.wrapperClass}>
      <SectionRenderer sections={page.sections} path={`/${page.slug}`} />
    </main>
  );
}
