import type { Metadata } from "next";
import { NavigationStudio } from "@/components/admin/screens/NavigationStudio";

export const metadata: Metadata = { title: "Header — Menus & footer" };

export default function HeaderNavigationPage() {
  return <NavigationStudio initialArea="header" />;
}
