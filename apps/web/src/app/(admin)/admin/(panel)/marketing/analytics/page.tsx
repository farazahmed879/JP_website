import type { Metadata } from "next";
import Link from "next/link";
import { Badge, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Analytics & Heatmaps" };

export default function MarketingAnalyticsPage() {
  return (
    <>
      <PageHeader
        title="Analytics & Heatmaps"
        description="Traffic performance, conversion funnels, and Microsoft Clarity session heatmaps."
        actions={<Badge tone="amber">Coming in Phase 2</Badge>}
      />
      <section className="adm-card">
        <h2>Module ready for Phase 2</h2>
        <p className="adm-muted">
          Configure your Google Tag Manager, GA4 Measurement ID, and Microsoft Clarity project first
          so live traffic and heatmap deep-links are ready once analytics widgets are enabled.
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
