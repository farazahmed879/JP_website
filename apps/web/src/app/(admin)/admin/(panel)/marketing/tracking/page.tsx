import type { Metadata } from "next";
import { MarketingTracking } from "@/components/admin/screens/MarketingTracking";

export const metadata: Metadata = { title: "Tracking & Verification" };

export default function MarketingTrackingPage() {
  return <MarketingTracking />;
}
