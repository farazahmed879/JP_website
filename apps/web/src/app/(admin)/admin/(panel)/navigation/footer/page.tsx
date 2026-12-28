import type { Metadata } from "next";
import { NavigationStudio } from "@/components/admin/screens/NavigationStudio";

export const metadata: Metadata = { title: "Footer — Menus & footer" };

export default function FooterNavigationPage() {
  return <NavigationStudio initialArea="footer" />;
}
