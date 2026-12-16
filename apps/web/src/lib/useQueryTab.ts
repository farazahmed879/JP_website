"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getSearch = () => window.location.search;
const getServerSearch = () => "";

/**
 * Tabs that can be opened from a link, e.g. /services?tab=tab2 (the mega-menu links work this way).
 * Server render uses `fallback`; after hydration the ?tab= value is applied, then user clicks win.
 * Optionally scrolls to `scrollToId` when the page was opened with a valid ?tab=.
 */
export function useQueryTab<T extends string>(
  tabs: readonly T[],
  fallback: T,
  scrollToId?: string,
) {
  const search = useSyncExternalStore(subscribe, getSearch, getServerSearch);
  const fromUrl = new URLSearchParams(search).get("tab");
  const urlTab = fromUrl && (tabs as readonly string[]).includes(fromUrl) ? (fromUrl as T) : null;
  const [picked, setPicked] = useState<T | null>(null);

  useEffect(() => {
    if (!urlTab || !scrollToId) return;
    const id = window.setTimeout(() => {
      const el = document.getElementById(scrollToId);
      if (el) window.scrollTo({ top: el.offsetTop, behavior: "smooth" });
    }, 100);
    return () => window.clearTimeout(id);
  }, [urlTab, scrollToId]);

  return [picked ?? urlTab ?? fallback, setPicked] as const;
}
