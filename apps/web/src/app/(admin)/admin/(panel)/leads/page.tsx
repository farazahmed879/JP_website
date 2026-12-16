import type { Metadata } from "next";
import { Suspense } from "react";
import { Inbox } from "@/components/admin/screens/Inbox";

export const metadata: Metadata = { title: "Enquiries" };

export default function LeadsPage() {
  return (
    <Suspense>
      <Inbox kind="leads" />
    </Suspense>
  );
}
