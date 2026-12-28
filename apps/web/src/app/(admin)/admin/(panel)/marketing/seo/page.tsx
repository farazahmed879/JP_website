import type { Metadata } from "next";
import { MarketingSeo } from "@/components/admin/screens/MarketingSeo";

export const metadata: Metadata = { title: "SEO & Indexing" };

export default function MarketingSeoPage() {
  return <MarketingSeo />;
}
