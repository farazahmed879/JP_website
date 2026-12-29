import type { Metadata } from "next";
import { MarketingForms } from "@/components/admin/screens/MarketingForms";

export const metadata: Metadata = { title: "Website Forms" };

export default function MarketingFormsPage() {
  return <MarketingForms />;
}
