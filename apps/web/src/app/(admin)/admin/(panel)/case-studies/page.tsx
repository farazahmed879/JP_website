import type { Metadata } from "next";
import { CollectionManager } from "@/components/admin/screens/CollectionManager";
import { adminSchemas } from "@/lib/admin-schemas";

export const metadata: Metadata = { title: "Case studies" };

export default function CaseStudiesPage() {
  return (
    <CollectionManager
      endpoint="/admin/case-studies"
      schema={adminSchemas.caseStudy()}
      title="Case studies"
      description="The “Success stories” cards, shown on several pages in this order. Changes go live when you save."
      noun="case study"
    />
  );
}
