import type { Metadata } from "next";
import { Activity } from "@/components/admin/screens/Activity";

export const metadata: Metadata = { title: "Activity log" };

export default function ActivityPage() {
  return <Activity />;
}
