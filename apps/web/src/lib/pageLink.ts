import type { MouseEvent } from "react";

/**
 * The page link this click follows in the current tab, if any. Null for "#" buttons, tel: and
 * mailto: links, and clicks that open a new tab (the page behind stays as it is).
 */
export function followedPageLink(e: MouseEvent): HTMLAnchorElement | null {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const link = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
  if (!link || link.target === "_blank" || link.getAttribute("href")!.startsWith("#")) return null;
  return link.protocol.startsWith("http") ? link : null;
}
