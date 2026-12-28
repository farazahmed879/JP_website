"use client";

import type { Navigation } from "@jp/schemas";
import { useEffect, useState, type MouseEvent } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";

export type NavPreviewArea = "header" | "footer";
export type NavPreviewMegaMenu = "services" | "products" | null;

export type NavPreviewMessage = {
  type: "jp-nav-preview:update";
  area: NavPreviewArea;
  navigation: Navigation;
  megaMenu?: NavPreviewMegaMenu;
};

/**
 * Client canvas inside `/admin/live-preview/navigation`: renders the real site Header or Footer
 * and updates live via `postMessage` as the admin edits items in the right-hand stack.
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

  useEffect(() => {
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin) return;
      const msg = event.data as Partial<NavPreviewMessage> | null;
      if (!msg || msg.type !== "jp-nav-preview:update") return;
      if (msg.area === "header" || msg.area === "footer") setArea(msg.area);
      if (msg.navigation) setNavigation(msg.navigation);
      if (msg.megaMenu !== undefined) setMegaMenu(msg.megaMenu);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "jp-nav-preview:ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Keep clicks inside the preview canvas from navigating the iframe away.
  const preventNav = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element | null;
    if (target?.closest("a")) e.preventDefault();
  };

  if (area === "footer") {
    return (
      <div onClickCapture={preventNav} style={{ minHeight: "100vh", background: "#0d131a" }}>
        <Footer footer={navigation.footer} year={year} />
      </div>
    );
  }

  return (
    <div
      onClickCapture={preventNav}
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #0b1420 0%, #152536 48%, #f4f6f2 48%, #f4f6f2 100%)",
      }}
    >
      <div style={{ position: "relative" }}>
        <Header navigation={navigation} previewMegaMenu={megaMenu} />
      </div>
      {!megaMenu && (
        <div
          style={{
            padding: "96px 24px 64px",
            textAlign: "center",
            color: "rgba(255,255,255,0.68)",
            fontFamily: "var(--font-plex), sans-serif",
            fontSize: 13,
          }}
        >
          Live Header preview — edit or reorder menu items on the right to see changes immediately.
        </div>
      )}
    </div>
  );
}
