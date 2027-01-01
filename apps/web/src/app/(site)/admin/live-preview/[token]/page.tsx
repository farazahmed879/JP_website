import type { Page } from "@jp/schemas";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { LivePreviewBridge } from "@/components/admin/LivePreviewBridge";
import { deviceMarginsCss } from "@/components/sections/responsiveCss";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import "@/styles/site/live-preview.css";

/**
 * Live preview shown inside the page editor: renders the editor's unsaved content (kept briefly by
 * the API under a per-user token) with the real site layout. Under /admin, so the proxy requires a
 * session; the API checks the forwarded cookie and that the token belongs to this user.
 * `?static=1` renders the page only, without the editor's selection outlines and click handling:
 * used for the template thumbnails in the "New page" gallery.
 */
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Live preview",
  robots: { index: false, follow: false },
};

const API = process.env.API_INTERNAL_URL ?? "http://localhost:4100";

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function LivePreviewPage({ params, searchParams }: Props) {
  const { token } = await params;
  const isStatic = (await searchParams).static === "1";
  if (!/^[A-Za-z0-9_-]{32}$/.test(token)) notFound();

  const res = await fetch(`${API}/api/admin/pages/live-preview/${token}`, {
    headers: { cookie: (await cookies()).toString() },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    return (
      <main style={{ padding: "160px 20px", textAlign: "center" }}>
        <h1>Preview unavailable</h1>
        <p>
          {res.status === 404
            ? "This preview has expired. Make any change in the editor to refresh it."
            : "Your admin session has ended. Sign in again in the admin panel."}
        </p>
      </main>
    );
  }
  const { slug, content } = (await res.json()) as { slug: string; content: Omit<Page, "slug"> };
  const pageMarginsCss = deviceMarginsCss(content.margins, "page");

  return (
    <>
      <main className={content.wrapperClass}>
        {pageMarginsCss ? (
          <style data-jp-page-margins="" dangerouslySetInnerHTML={{ __html: pageMarginsCss }} />
        ) : null}
        <SectionRenderer sections={content.sections} path={`/${slug}`} markers={!isStatic} />
      </main>
      {!isStatic && <LivePreviewBridge />}
    </>
  );
}
