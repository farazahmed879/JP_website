import type { Metadata } from "next";
import { NavigationEditor } from "@/components/admin/screens/NavigationEditor";
import { adminSchemas } from "@/lib/admin-schemas";

export const metadata: Metadata = { title: "Menus & footer" };

export default function NavigationPage() {
  return <NavigationEditor schema={adminSchemas.navigation()} />;
}
