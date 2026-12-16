import type { Metadata } from "next";
import { Suspense } from "react";
import { Inbox } from "@/components/admin/screens/Inbox";

export const metadata: Metadata = { title: "Job applications" };

export default function CareersPage() {
  return (
    <Suspense>
      <Inbox kind="careers" />
    </Suspense>
  );
}
