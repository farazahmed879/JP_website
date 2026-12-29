"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { captureAttribution } from "@/lib/attribution";

/**
 * Captures first-touch marketing attribution on initial public page hits.
 * Never runs on /admin/* or /admin/live-preview/* routes.
 */
export function AttributionCapture() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname === "/admin" || pathname.startsWith("/admin/")) return;
    captureAttribution();
  }, [pathname]);

  return null;
}
