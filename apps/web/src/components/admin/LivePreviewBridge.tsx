"use client";

import { type CSSProperties, useEffect, useRef } from "react";

/**
 * Runs inside the live preview frame. Talks to the page editor (same origin only):
 * - editor → preview: { type: "jp-pv-select", index, scroll } outlines that section (and scrolls
 *   to it);
 * - preview → editor: { type: "jp-pv-pick", index } when a section is clicked, so the editor opens
 *   it; { type: "jp-pv-ready" } once loaded.
 * Hovering a section outlines it with its name. Links don't navigate inside the preview.
 */

export type PreviewMessage =
  | { type: "jp-pv-select"; index: number; scroll: boolean }
  | { type: "jp-pv-pick"; index: number }
  | { type: "jp-pv-ready" };

const label = (type: string) =>
  type
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase())
    .replace(/^Cta$/, "Call to action");

/** The section element a marker stands for: everything up to the next marker. */
function sectionBox(marker: Element) {
  const els: Element[] = [];
  let el = marker.nextElementSibling;
  while (el && !el.matches("[data-pv-section]")) {
    els.push(el);
    el = el.nextElementSibling;
  }
  if (!els.length) return null;
  const rects = els.map((e) => e.getBoundingClientRect()).filter((r) => r.height > 0);
  if (!rects.length) return null;
  const top = Math.min(...rects.map((r) => r.top));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  return { top, height: bottom - top, els };
}

/** Outline drawn over a section (rendered by React below, moved here). Viewport-fixed. */
function overlay(el: HTMLDivElement | null, tag: HTMLSpanElement | null) {
  return {
    show(marker: Element | null) {
      if (!el || !tag) return;
      const box = marker && sectionBox(marker);
      if (!box) {
        el.style.display = "none";
        return;
      }
      el.style.display = "block";
      el.style.top = `${box.top}px`;
      el.style.height = `${box.height}px`;
      tag.textContent = label(marker.getAttribute("data-pv-type") ?? "");
    },
  };
}

const boxStyle = (color: string, width: number): CSSProperties => ({
  position: "fixed",
  left: 0,
  right: 0,
  pointerEvents: "none",
  zIndex: 99999,
  boxShadow: `inset 0 0 0 ${width}px ${color}`,
  display: "none",
});
const tagStyle = (color: string): CSSProperties => ({
  position: "absolute",
  left: 8,
  top: 8,
  padding: "3px 8px",
  borderRadius: 4,
  background: color,
  color: "#fff",
  // The desktop preview is shown scaled down: size the label to the frame so it stays readable.
  font: "600 max(12px, 1.9vw)/1.3 system-ui, sans-serif",
});
const HOVER = "#3b82f6";
const PICK = "#0ca539";

export function LivePreviewBridge() {
  const selected = useRef<number | null>(null);
  const hoverBox = useRef<HTMLDivElement>(null);
  const hoverTag = useRef<HTMLSpanElement>(null);
  const pickBox = useRef<HTMLDivElement>(null);
  const pickTag = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.parent === window) return; // opened on its own: nothing to talk to
    const send = (msg: PreviewMessage) => window.parent.postMessage(msg, window.location.origin);
    const markers = () => [...document.querySelectorAll("[data-pv-section]")];
    const markerFor = (index: number | null) =>
      index === null
        ? null
        : (markers().find((m) => m.getAttribute("data-pv-section") === String(index)) ?? null);
    /** The marker of the section that contains `target`. */
    const markerOf = (target: EventTarget | null) => {
      if (!(target instanceof Node)) return null;
      return markers().find((m) => sectionBox(m)?.els.some((el) => el.contains(target))) ?? null;
    };

    const hover = overlay(hoverBox.current, hoverTag.current);
    const pick = overlay(pickBox.current, pickTag.current);
    let hovered: Element | null = null;
    const redraw = () => {
      pick.show(markerFor(selected.current));
      hover.show(hovered && hovered !== markerFor(selected.current) ? hovered : null);
    };

    const onMessage = (e: MessageEvent<PreviewMessage>) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      if (e.data?.type !== "jp-pv-select") return;
      selected.current = e.data.index;
      const marker = markerFor(e.data.index);
      redraw();
      if (marker && e.data.scroll) {
        const box = sectionBox(marker);
        if (box)
          window.scrollTo({ top: Math.max(0, box.top + window.scrollY - 90), behavior: "smooth" });
      }
    };
    const onOver = (e: MouseEvent) => {
      const m = markerOf(e.target);
      if (m === hovered) return;
      hovered = m;
      redraw();
    };
    const onLeave = () => {
      hovered = null;
      redraw();
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest?.("a")) {
        // stay on this page: links would leave the preview
        e.preventDefault();
        e.stopPropagation();
      }
      const m = markerOf(e.target);
      if (m) send({ type: "jp-pv-pick", index: Number(m.getAttribute("data-pv-section")) });
    };

    window.addEventListener("message", onMessage);
    document.addEventListener("mouseover", onOver);
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.addEventListener("click", onClick, true);
    window.addEventListener("resize", redraw);
    window.addEventListener("scroll", redraw, { passive: true });
    // Sliders, images and fonts change section heights after load.
    const timer = window.setInterval(redraw, 1000);
    send({ type: "jp-pv-ready" });

    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("mouseover", onOver);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("resize", redraw);
      window.removeEventListener("scroll", redraw);
      window.clearInterval(timer);
    };
  }, []);

  // Rendered by React (not added to the page by hand), so hydration never sees foreign nodes.
  return (
    <>
      <div ref={hoverBox} aria-hidden="true" style={boxStyle(HOVER, 2)}>
        <span ref={hoverTag} style={tagStyle(HOVER)} />
      </div>
      <div ref={pickBox} aria-hidden="true" style={boxStyle(PICK, 3)}>
        <span ref={pickTag} style={tagStyle(PICK)} />
      </div>
    </>
  );
}
