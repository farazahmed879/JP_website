import type { Metadata } from "next";
import { NavigationHub } from "@/components/admin/screens/NavigationHub";

export const metadata: Metadata = { title: "Menus & footer" };

export default function NavigationPage() {
  return <NavigationHub />;
}
