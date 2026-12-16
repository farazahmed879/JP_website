"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useEffectEvent, useState, type ReactNode } from "react";

type SyncProps = {
  tabs: readonly string[];
  scrollToId?: string;
  onTab: (tab: string | null) => void;
};

/** Reads ?tab= (on load and on every in-app navigation, e.g. a mega-menu link to the same page). */
function SearchParamTab({ tabs, scrollToId, onTab }: SyncProps) {
  const params = useSearchParams();
  const report = useEffectEvent(onTab);

  useEffect(() => {
    const raw = params.get("tab");
    const tab = raw && tabs.includes(raw) ? raw : null;
    report(tab);
    if (!tab || !scrollToId) return;
    // Like the theme: scroll to the section shortly after the tab opens.
    const id = window.setTimeout(() => {
      const el = document.getElementById(scrollToId);
      if (el) window.scrollTo({ top: el.offsetTop, behavior: "smooth" });
    }, 100);
    return () => window.clearTimeout(id);
    // `params` changes on every navigation, so the same link clicked again re-opens and re-scrolls.
  }, [params, tabs, scrollToId]);

  return null;
}

/**
 * Tabs that can be opened from a link, e.g. /services?tab=tab2 (the mega-menu links work this way).
 * The server HTML shows `fallback`; after hydration ?tab= is applied, then clicks win until the
 * next navigation. Render the returned `sync` element anywhere inside the component.
 */
export function useQueryTab<T extends string>(
  tabs: readonly T[],
  fallback: T,
  scrollToId?: string,
): [T, (tab: T) => void, ReactNode] {
  const [fromUrl, setFromUrl] = useState<T | null>(null);
  const [picked, setPicked] = useState<T | null>(null);

  const sync = (
    // useSearchParams needs a Suspense boundary on statically rendered pages; it renders nothing.
    <Suspense fallback={null}>
      <SearchParamTab
        tabs={tabs}
        scrollToId={scrollToId}
        onTab={(tab) => {
          setFromUrl(tab as T | null);
          setPicked(null);
        }}
      />
    </Suspense>
  );

  return [picked ?? fromUrl ?? fallback, setPicked, sync];
}
