import type { Page } from "@jp/schemas";
import { slugSchema } from "@jp/schemas";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { deviceMarginsCss } from "@/components/sections/responsiveCss";
import { SectionRenderer } from "@/components/sections/SectionRenderer";

/**
 * Preview of a page's saved draft, with the real site layout. Lives under /admin (so the proxy
 * requires a session) but in the site route group (so it gets the site theme). The admin API checks
 * the forwarded session cookie; nothing here is cached.
 */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

const API = process.env.API_INTERNAL_URL ?? "http://localhost:4100";

type Props = { params: Promise<{ slug?: string[] }> };
type PageDoc = { published: Omit<Page, "slug">; draft: Omit<Page, "slug"> | null };

export default async function PreviewPage({ params }: Props) {
  const { slug: segments = [] } = await params;
  const parsed = slugSchema.safeParse(segments.join("/"));
  if (!parsed.success) notFound();
  const slug = parsed.data;

  const res = await fetch(`${API}/api/admin/pages/item?slug=${encodeURIComponent(slug)}`, {
    headers: { cookie: (await cookies()).toString() },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 404) notFound();
  if (!res.ok) {
    return (
      <main style={{ padding: "160px 20px", textAlign: "center" }}>
        <h1>Preview unavailable</h1>
        <p>Your admin session has ended. Go back to the admin panel and open the preview again.</p>
      </main>
    );
  }
  const { page } = (await res.json()) as { page: PageDoc };
  const content = page.draft ?? page.published;
  const pageMarginsCss = deviceMarginsCss(content.margins, "page");

  return (
    <>
      <div
        role="status"
        style={{
          position: "fixed",
          bottom: 16,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 100000,
          background: "#111827",
          color: "#fff",
          padding: "10px 18px",
          borderRadius: 999,
          font: "500 14px/1.4 system-ui, sans-serif",
          boxShadow: "0 6px 24px rgba(0,0,0,.3)",
        }}
      >
        {page.draft
          ? "Preview of the draft: not published yet"
          : "No draft: this is the live version"}
      </div>
      <main className={content.wrapperClass}>
        {pageMarginsCss ? (
          <style data-jp-page-margins="" dangerouslySetInnerHTML={{ __html: pageMarginsCss }} />
        ) : null}
        <SectionRenderer sections={content.sections} path={`/${slug}`} />
      </main>
    </>
  );
}
