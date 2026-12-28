import type { Metadata } from "next";
import { MarketingAnalytics } from "@/components/admin/screens/MarketingAnalytics";

export const metadata: Metadata = { title: "Analytics & Heatmaps" };

export default function MarketingAnalyticsPage() {
  return <MarketingAnalytics />;
}
