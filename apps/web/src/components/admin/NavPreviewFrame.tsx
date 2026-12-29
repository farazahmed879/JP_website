"use client";

import type { Navigation } from "@jp/schemas";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";

export type NavPreviewArea = "both" | "header" | "footer";
export type NavPreviewMegaMenu = "services" | "products" | null;

export type NavPreviewMessage = {
  type: "jp-nav-preview:update";
  area: NavPreviewArea;
  navigation: Navigation;
  megaMenu?: NavPreviewMegaMenu;
};

/**
 * Client canvas inside `/admin/live-preview/navigation`: renders the real site Header, Footer,
 * or both together, expanding the Header downward from the bottom and anchoring the Footer at the
 * bottom so it expands upward as items are added.
 */
export function NavPreviewFrame({
  initialArea,
  initialNavigation,
  year,
}: {
  initialArea: NavPreviewArea;
  initialNavigation: Navigation;
  year: number;
}) {
  const [area, setArea] = useState<NavPreviewArea>(initialArea);
  const [navigation, setNavigation] = useState<Navigation>(initialNavigation);
  const [megaMenu, setMegaMenu] = useState<NavPreviewMegaMenu>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin) return;
      const msg = event.data as Partial<NavPreviewMessage> | null;
      if (!msg || msg.type !== "jp-nav-preview:update") return;
      if (msg.area === "both" || msg.area === "header" || msg.area === "footer") setArea(msg.area);
      if (msg.navigation) setNavigation(msg.navigation);
      if (msg.megaMenu !== undefined) setMegaMenu(msg.megaMenu);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "jp-nav-preview:ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Measure real rendered height (including any pinned absolute mega-menu) so parent iframe grows seamlessly.
  useEffect(() => {
    const report = () => {
      const root = rootRef.current;
      if (!root) return;
      let h = root.scrollHeight;
      const openSub = root.querySelector<HTMLElement>(".subMenu.active");
      if (openSub) {
        const rect = openSub.getBoundingClientRect();
        h = Math.max(h, Math.ceil(rect.bottom + 36));
      }
      window.parent.postMessage(
        { type: "jp-nav-preview:height", height: Math.max(480, h) },
        window.location.origin,
      );
    };
    report();
    const ro = new ResizeObserver(report);
    if (rootRef.current) ro.observe(rootRef.current);
    const id = window.setTimeout(report, 80);
    return () => {
      ro.disconnect();
      window.clearTimeout(id);
    };
  }, [area, navigation, megaMenu]);

  // Keep clicks inside the preview canvas from navigating the iframe away.
  const preventNav = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element | null;
    if (target?.closest("a")) e.preventDefault();
  };

  if (area === "footer") {
    return (
      <div
        ref={rootRef}
        onClickCapture={preventNav}
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          background: "#f2f4f0",
        }}
      >
        <div
          style={{
            flex: "1 1 auto",
            minHeight: 80,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#6b7268",
            fontFamily: "var(--font-plex), sans-serif",
            fontSize: 12.5,
            padding: "20px 24px",
          }}
        >
          Footer expands upward from the top edge while keeping bottom padding fixed.
        </div>
        <Footer footer={navigation.footer} year={year} />
      </div>
    );
  }

  if (area === "header") {
    return (
      <div
        ref={rootRef}
        onClickCapture={preventNav}
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          background: "linear-gradient(180deg, #0b1420 0%, #152536 100%)",
        }}
      >
        <div style={{ position: "relative" }}>
          <Header navigation={navigation} previewMegaMenu={megaMenu} />
        </div>
        <div
          style={{
            flex: "1 1 auto",
            minHeight: megaMenu ? 340 : 180,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            padding: "32px 24px",
            color: "rgba(255,255,255,0.64)",
            fontFamily: "var(--font-plex), sans-serif",
            fontSize: 12.5,
          }}
        >
          Header &amp; dropdowns expand downward while keeping bottom padding fixed.
        </div>
      </div>
    );
  }

  // Combined "both" mode: Header at top (grows downward) + live page spacer + Footer at bottom (grows upward)
  return (
    <div
      ref={rootRef}
      onClickCapture={preventNav}
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "#f4f6f2",
      }}
    >
      <div style={{ position: "relative" }}>
        <Header navigation={navigation} previewMegaMenu={megaMenu} />
      </div>

      <div
        style={{
          flex: "1 1 auto",
          minHeight: megaMenu ? 340 : 150,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          padding: "32px 24px",
          background: "linear-gradient(180deg, #0e1a28 0%, #172738 100%)",
          color: "rgba(255,255,255,0.72)",
          fontFamily: "var(--font-plex), sans-serif",
          fontSize: 12.5,
          textAlign: "center",
        }}
      >
        <strong style={{ color: "#ffffff", fontSize: 13.5, fontWeight: 600 }}>
          Live Header &amp; Footer Preview
        </strong>
        <span>
          Shared menu edits update both Header (top) and Footer (bottom) together in real time.
        </span>
      </div>

      <Footer footer={navigation.footer} year={year} />
    </div>
  );
}
