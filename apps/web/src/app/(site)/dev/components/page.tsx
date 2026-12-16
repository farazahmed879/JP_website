import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DevPreview } from "./DevPreview";

export const metadata: Metadata = {
  title: "Component preview",
  robots: { index: false, follow: false },
};

/** Development-only page to check base components against the real theme CSS. */
export default function ComponentsPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DevPreview />;
}
