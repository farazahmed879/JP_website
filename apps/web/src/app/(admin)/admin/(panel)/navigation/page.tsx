import type { Metadata } from "next";
import { NavigationStudio } from "@/components/admin/screens/NavigationStudio";

export const metadata: Metadata = { title: "Menus & footer" };

export default function NavigationPage() {
  return <NavigationStudio initialArea="both" />;
}
