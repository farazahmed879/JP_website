import type { Metadata } from "next";
import Link from "next/link";
import { Badge, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "SEO & Indexing" };

export default function MarketingSeoPage() {
  return (
    <>
      <PageHeader
        title="SEO & Indexing"
        description="Sitewide metadata audit, sitemap health, structured data, and search indexing status."
        actions={<Badge tone="amber">Coming in Phase 3</Badge>}
      />
      <section className="adm-card">
        <h2>Module ready for Phase 3</h2>
        <p className="adm-muted">
          Add your Google Search Console and Bing Webmaster verification tokens in Tracking &amp;
          Verification now so search engines verify site ownership ahead of the SEO &amp; Indexing
          dashboard.
        </p>
        <p style={{ marginTop: 14 }}>
          <Link href="/admin/marketing/tracking" className="adm-btn adm-btn--primary">
            Open Tracking &amp; Verification →
          </Link>
        </p>
      </section>
    </>
  );
}
