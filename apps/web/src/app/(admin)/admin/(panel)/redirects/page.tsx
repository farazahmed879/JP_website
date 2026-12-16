import type { Metadata } from "next";
import { Redirects } from "@/components/admin/screens/Redirects";

export const metadata: Metadata = { title: "Redirects" };

export default function RedirectsPage() {
  return <Redirects />;
}
