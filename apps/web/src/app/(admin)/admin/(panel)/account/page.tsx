import type { Metadata } from "next";
import { Account } from "@/components/admin/screens/Account";

export const metadata: Metadata = { title: "My account" };

export default function AccountPage() {
  return <Account />;
}
