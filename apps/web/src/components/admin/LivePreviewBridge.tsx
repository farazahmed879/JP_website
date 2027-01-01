"use client";

import type {
  ComponentAlign,
  ComponentFontWeight,
  ComponentStyleOverride,
  ComponentTypography,
  DeviceMargins,
} from "@jp/schemas";
import { type CSSProperties, useEffect, useRef } from "react";
import { resolveComponentStyle } from "@/components/sections/componentStyle";
import {
  deviceMarginsCss,
  groupStyleCss,
  isGroupObjectId,
  layoutCss,
  safeKey,
  sectionStyleCss,
} from "@/components/sections/responsiveCss";

/**
 * Runs inside the live preview iframe. Talks to the page editor (same origin only):
 * - editor -> preview:
 *   - `{ type: "jp-pv-select", index, objectId?, scroll }` outlines & scrolls to the selected
 *     section or inner `[data-pv-object]` component (auto-switching Hero slides when needed).
 *   - `{ type: "jp-pv-patch-style", index, objectId, style }` applies style & visibility overrides
 *     instantly in the DOM (<16ms) before the debounced SSR preview reload finishes.
 * - preview -> editor:
 *   - `{ type: "jp-pv-pick", index, objectId? }` when any inner component, section, or page root
 *     (`index: -1`) is clicked; `{ type: "jp-pv-ready" }` once mounted.
 */

export type ComputedMetrics = {
  width?: number;
  height?: number;
  fontSize?: number;
  fontWeight?: number;
  fontWeightPreset?: ComponentFontWeight;
  typography?: ComponentTypography;
  align?: ComponentAlign;
  textColor?: string;
  highlightColor?: string;
  bgColor?: string;
  borderColor?: string;
  borderWidth?: number;
  marginTop?: number;
  marginBottom?: number;
  marginLeft?: number;
  marginRight?: number;
  paddingX?: number;
  paddingY?: number;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  gap?: number;
  borderRadius?: number;
  /** Actual visual left/right side margin (px) of the page's `.container` at the active viewport. */
  containerMarginX?: number;
  containerMarginLeft?: number;
  containerMarginRight?: number;
  /** Actual inner content width (px) of the page's `.container` at the active viewport. */
  containerMaxWidth?: number;
  /** Actual visual left/right side margin (px) of the site-wide `header .container`. */
  siteContainerMarginX?: number;
  /** Actual inner content width (px) of the site-wide `header .container`. */
  siteContainerMaxWidth?: number;
};

export type PreviewMessage =
  | {
      type: "jp-pv-select";
      index: number;
      objectId?: string | null;
      extraObjectIds?: string[];
      scroll: boolean;
    }
  | { type: "jp-pv-pick"; index: number; objectId?: string; shiftKey?: boolean }
  | {
      type: "jp-pv-patch-style";
      index: number;
      objectId: string;
      style: ComponentStyleOverride;
      patches?: Array<{ objectId: string; style: ComponentStyleOverride }>;
    }
  | {
      type: "jp-pv-patch-margins";
      siteMargins?: DeviceMargins;
      pageMargins?: DeviceMargins;
    }
  | {
      type: "jp-pv-fold-guide";
      height: number;
      label: string;
    }
  | {
      type: "jp-pv-computed";
      index: number;
      objectId: string | null;
      metrics: ComputedMetrics;
    }
  | { type: "jp-pv-drag-over"; x: number; y: number; label: string }
  | { type: "jp-pv-drag-leave" }
  | { type: "jp-pv-drag-drop"; x: number; y: number; presetId: string }
  | {
      type: "jp-pv-drop-component";
      presetId: string;
      index: number;
      targetObjectId?: string;
      position: "before" | "after";
    }
  | { type: "jp-pv-ready" };

type RectBox = {
  left: number;
  top: number;
  width: number;
  height: number;
  label: string;
  isObject: boolean;
};

type HoverTarget = {
  index: number;
  marker: Element;
  objectEl: Element | null;
  objectId: string | null;
};

type SelectedTarget = {
  index: number;
  objectId: string | null;
};

const ALL_CS_CLASSES = [
  "jp-cs-typo-display",
  "jp-cs-typo-h1",
  "jp-cs-typo-h2",
  "jp-cs-typo-h3",
  "jp-cs-typo-b1",
  "jp-cs-typo-b2",
  "jp-cs-typo-caption",
  "jp-cs-fw-normal",
  "jp-cs-fw-medium",
  "jp-cs-fw-semibold",
  "jp-cs-fw-bold",
  "jp-cs-radius-none",
  "jp-cs-radius-md",
  "jp-cs-radius-xl",
  "jp-cs-radius-full",
  "jp-cs-align-left",
  "jp-cs-align-center",
  "jp-cs-align-right",
  "jp-cs-var-soft",
  "jp-cs-var-solid",
  "jp-cs-var-outline",
  "jp-cs-color",
  "jp-cs-hl",
  "jp-cs-bg",
  "jp-cs-border",
  "jp-cb-shadow-sm",
  "jp-cb-shadow-md",
  "jp-cb-shadow-lg",
  "jp-cb-shadow-xl",
  "jp-pv-hidden",
];

const sectionLabel = (type: string) =>
  type
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase())
    .replace(/^Cta$/, "Call to action");

/** Elements belonging to a section marker: every sibling up to the next marker. */
function sectionElements(marker: Element): Element[] {
  const els: Element[] = [];
  let el = marker.nextElementSibling;
  while (el && !el.matches("[data-pv-section]")) {
    els.push(el);
    el = el.nextElementSibling;
  }
  return els;
}

/** Bounding box of a whole section. */
function sectionBox(marker: Element): (RectBox & { els: Element[] }) | null {
  const els = sectionElements(marker);
  if (!els.length) return null;
  const rects = els.map((e) => e.getBoundingClientRect()).filter((r) => r.height > 0);
  if (!rects.length) return null;
  const top = Math.min(...rects.map((r) => r.top));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  return {
    left: 0,
    top,
    width: window.innerWidth,
    height: bottom - top,
    label: sectionLabel(marker.getAttribute("data-pv-type") ?? ""),
    isObject: false,
    els,
  };
}

/** Bounding box of a specific inner `[data-pv-object]` element. */
function objectBox(el: Element): RectBox | null {
  const r = el.getBoundingClientRect();
  if (r.width <= 0 && r.height <= 0) return null;
  const baseLabel = el.getAttribute("data-pv-label") || el.getAttribute("data-pv-object") || "";
  const hidden = el.getAttribute("data-pv-hidden") === "true";
  return {
    left: r.left,
    top: r.top,
    width: r.width,
    height: r.height,
    label: hidden ? `${baseLabel} · Hidden` : baseLabel,
    isObject: true,
  };
}

/** All DOM nodes matching `data-pv-object="<objectId>"` inside a section. */
function allObjectsInSection(marker: Element, objectId: string): HTMLElement[] {
  const els = sectionElements(marker);
  const found: HTMLElement[] = [];
  for (const root of els) {
    if (root instanceof HTMLElement && root.getAttribute("data-pv-object") === objectId) {
      found.push(root);
    }
    for (const child of root.querySelectorAll("[data-pv-object]")) {
      if (child instanceof HTMLElement && child.getAttribute("data-pv-object") === objectId) {
        found.push(child);
      }
    }
  }
  return found;
}

/**
 * Locate the active visible `[data-pv-object="<objectId>"]` inside a section.
 * Explicitly skips off-screen `.slick-cloned` / `[inert]` slides so HeroSlider selection never
 * locks onto an off-screen cloned slide.
 */
function groupBox(marker: Element, groupObjectId: string): RectBox | null {
  const key = groupObjectId.slice("__group__:".length);
  const label =
    key === "row"
      ? "Header & Media Row"
      : key === "col"
        ? "Content & Actions"
        : key === "txt"
          ? "Text Group"
          : key.charAt(0).toUpperCase() + key.slice(1);

  const ids =
    key === "txt"
      ? ["eyebrow", "heading", "title", "subheading", "text"]
      : key === "col"
        ? [
            "eyebrow",
            "heading",
            "title",
            "subheading",
            "text",
            "button",
            "partnerButton",
            "learnMore",
            "cta",
            "cta2",
            "form",
          ]
        : key === "row"
          ? [
              "eyebrow",
              "heading",
              "title",
              "subheading",
              "text",
              "button",
              "cta",
              "cta2",
              "image",
              "img",
              "photo",
            ]
          : [];

  const els: Element[] = [];
  for (const root of sectionElements(marker)) {
    const explicitGroup = root.querySelector(`[data-pv-group="${safeKey(key)}"]`);
    if (explicitGroup) {
      els.push(explicitGroup);
      break;
    }
  }
  if (els.length === 0 && ids.length > 0) {
    for (const id of ids) {
      const found = findObjectInSection(marker, id);
      if (found) els.push(found);
    }
  } else if (els.length === 0) {
    for (const root of sectionElements(marker)) {
      const prefixMatches = root.querySelectorAll(`[data-pv-object^="${CSS.escape(key)}."]`);
      for (const m of prefixMatches) {
        if (!m.closest(".slick-cloned, [inert]")) els.push(m);
      }
    }
  }

  let top = Infinity;
  let left = Infinity;
  let bottom = -Infinity;
  let right = -Infinity;
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    top = Math.min(top, r.top);
    left = Math.min(left, r.left);
    bottom = Math.max(bottom, r.bottom);
    right = Math.max(right, r.right);
  }
  if (!Number.isFinite(top)) return sectionBox(marker);
  const pad = 4;
  return {
    top: top - pad,
    left: left - pad,
    width: Math.max(0, right - left + pad * 2),
    height: Math.max(0, bottom - top + pad * 2),
    label,
    isObject: true,
  };
}

function measureElement(marker: Element, objectId: string | null): ComputedMetrics | null {
  let el: Element | null = null;
  if (!objectId || objectId === "__section__") {
    const wrap = marker.nextElementSibling;
    el = wrap?.querySelector(":scope > section") ?? wrap;
  } else if (isGroupObjectId(objectId)) {
    const key = objectId.slice("__group__:".length);
    const wrap = marker.nextElementSibling;
    if (wrap) {
      if (key === "row") {
        el = wrap.querySelector(
          '[data-pv-group="row"], .row, .head, .inner, section > .container > :first-child',
        );
      } else if (key === "col") {
        el = wrap.querySelector(
          '[data-pv-group="col"], .content, .col-lg-6, .col-lg-7, .col-md-6, .left, .copy, .jp-flex-col',
        );
      } else if (key === "txt") {
        el =
          findObjectInSection(marker, "heading") ??
          findObjectInSection(marker, "text") ??
          findObjectInSection(marker, "eyebrow");
      } else {
        el = wrap.querySelector(
          `[data-pv-group="${safeKey(key)}"], .${safeKey(key)}, .list, .grid, .cards`,
        );
      }
    }
  } else {
    el = findObjectInSection(marker, objectId);
  }
  if (!(el instanceof HTMLElement)) return null;

  const cs = window.getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  const px = (v: string) => {
    const n = Number.parseFloat(v);
    return Number.isFinite(n) ? Math.round(n) : undefined;
  };
  const pl = px(cs.paddingLeft);
  const pr = px(cs.paddingRight);
  const pt = px(cs.paddingTop);
  const pb = px(cs.paddingBottom);
  const rowGap = px(cs.rowGap);
  const gapVal = rowGap && rowGap > 0 ? rowGap : px(cs.gap);
  const rawRadius = cs.borderTopLeftRadius;
  let borderRadius = px(rawRadius);
  if (rawRadius.endsWith("%")) {
    const pct = Number.parseFloat(rawRadius);
    const basis = Math.min(rect.width, rect.height);
    if (Number.isFinite(pct) && basis > 0) borderRadius = Math.round((pct / 100) * basis);
  }

  const toHex = (raw: string | undefined): string | undefined => {
    if (!raw) return undefined;
    const m =
      /^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d+(?:\.\d+)?))?\s*\)$/.exec(
        raw.trim(),
      );
    if (!m) return undefined;
    const r = Math.min(255, Math.max(0, Math.round(Number(m[1]))));
    const g = Math.min(255, Math.max(0, Math.round(Number(m[2]))));
    const b = Math.min(255, Math.max(0, Math.round(Number(m[3]))));
    const a = m[4] !== undefined ? Number(m[4]) : 1;
    if (!Number.isFinite(a) || a <= 0.005) return undefined;
    if (a >= 0.995) {
      return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
    }
    const cleanA = a.toFixed(2).replace(/0$/, "");
    return `rgba(${r}, ${g}, ${b}, ${cleanA})`;
  };

  const fontSize = px(cs.fontSize) ?? 0;
  const rawWeight = Number.parseInt(cs.fontWeight, 10);
  const fontWeight = Number.isFinite(rawWeight) ? rawWeight : 0;
  const fontWeightPreset: ComponentFontWeight | undefined =
    fontWeight <= 0
      ? undefined
      : fontWeight <= 450
        ? "Normal"
        : fontWeight <= 550
          ? "Medium"
          : fontWeight <= 650
            ? "Semibold"
            : "Bold";

  const tagUpper = el.tagName.toUpperCase();
  const hasText = Boolean(el.textContent?.trim()) && tagUpper !== "IMG";
  const typography: ComponentTypography | undefined = !hasText
    ? undefined
    : fontSize >= 50
      ? "Display"
      : tagUpper === "H1" || fontSize >= 34
        ? "H1"
        : tagUpper === "H2" || fontSize >= 26
          ? "H2"
          : tagUpper === "H3" || tagUpper === "H4" || fontSize >= 20
            ? "H3"
            : fontSize >= 15
              ? "B1"
              : fontSize >= 13
                ? "B2"
                : "Caption";

  const rawAlign = cs.textAlign.toLowerCase();
  const align: ComponentAlign =
    rawAlign === "center"
      ? "Center"
      : rawAlign === "right" || rawAlign === "end"
        ? "Right"
        : "Left";

  const textColor = hasText ? toHex(cs.color) : undefined;
  let highlightColor: string | undefined;
  if (hasText) {
    const hlEl = el.querySelector(":scope > span, :scope > b, :scope > strong");
    if (hlEl instanceof HTMLElement) {
      const hlHex = toHex(window.getComputedStyle(hlEl).color);
      if (hlHex && hlHex !== textColor) highlightColor = hlHex;
    }
  }
  const bgColor = toHex(cs.backgroundColor);
  const bw = Math.max(
    px(cs.borderTopWidth) ?? 0,
    px(cs.borderRightWidth) ?? 0,
    px(cs.borderBottomWidth) ?? 0,
    px(cs.borderLeftWidth) ?? 0,
  );
  const hasBorder =
    bw > 0 &&
    (cs.borderTopStyle !== "none" ||
      cs.borderRightStyle !== "none" ||
      cs.borderBottomStyle !== "none" ||
      cs.borderLeftStyle !== "none");
  const borderColor = hasBorder ? toHex(cs.borderTopColor) : undefined;

  return {
    width: rect.width > 0 ? Math.round(rect.width) : 0,
    height: rect.height > 0 ? Math.round(rect.height) : 0,
    fontSize: hasText ? fontSize : 0,
    fontWeight: hasText ? fontWeight : 0,
    fontWeightPreset: hasText ? fontWeightPreset : undefined,
    typography,
    align,
    textColor,
    highlightColor,
    bgColor,
    borderColor,
    borderWidth: hasBorder ? bw : 0,
    marginTop: px(cs.marginTop) ?? 0,
    marginBottom: px(cs.marginBottom) ?? 0,
    marginLeft: px(cs.marginLeft) ?? 0,
    marginRight: px(cs.marginRight) ?? 0,
    paddingX: pl !== undefined && pr !== undefined ? Math.round((pl + pr) / 2) : (pl ?? pr ?? 0),
    paddingY: pt !== undefined && pb !== undefined ? Math.round((pt + pb) / 2) : (pt ?? pb ?? 0),
    paddingTop: pt ?? 0,
    paddingRight: pr ?? 0,
    paddingBottom: pb ?? 0,
    paddingLeft: pl ?? 0,
    gap: gapVal ?? 0,
    borderRadius: borderRadius ?? 0,
  };
}

function measureContainerBox(
  selector: string,
): { marginX: number; marginLeft: number; marginRight: number; maxWidth: number } | null {
  const vw = window.innerWidth;
  if (vw <= 0) return null;
  const nodes = document.querySelectorAll<HTMLElement>(selector);
  for (const el of nodes) {
    if (el.closest(".slick-cloned, [inert]")) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 120) continue;
    const cs = window.getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    const pl = parseFloat(cs.paddingLeft) || 0;
    const pr = parseFloat(cs.paddingRight) || 0;
    const leftEdge = Math.max(0, rect.left) + pl;
    const rightEdge = Math.max(0, vw - rect.right) + pr;
    return {
      marginX: Math.max(0, Math.round((leftEdge + rightEdge) / 2)),
      marginLeft: Math.max(0, Math.round(leftEdge)),
      marginRight: Math.max(0, Math.round(rightEdge)),
      maxWidth: Math.max(0, Math.round(rect.width - pl - pr)),
    };
  }
  return null;
}

function measurePageContainers(): Pick<
  ComputedMetrics,
  | "containerMarginX"
  | "containerMarginLeft"
  | "containerMarginRight"
  | "containerMaxWidth"
  | "siteContainerMarginX"
  | "siteContainerMaxWidth"
> {
  const pageBox =
    measureContainerBox("main .container") ??
    measureContainerBox("header .container") ??
    measureContainerBox("footer .container");
  const siteBox =
    measureContainerBox("header .container") ?? measureContainerBox("footer .container") ?? pageBox;
  return {
    containerMarginX: pageBox?.marginX ?? 0,
    containerMarginLeft: pageBox?.marginLeft ?? 0,
    containerMarginRight: pageBox?.marginRight ?? 0,
    containerMaxWidth: pageBox?.maxWidth ?? 0,
    siteContainerMarginX: siteBox?.marginX ?? pageBox?.marginX ?? 0,
    siteContainerMaxWidth: siteBox?.maxWidth ?? pageBox?.maxWidth ?? 0,
  };
}

function findObjectInSection(marker: Element, objectId: string): Element | null {
  const candidates = allObjectsInSection(marker, objectId);
  if (candidates.length === 0) return null;

  const nonCloned = candidates.filter((c) => !c.closest(".slick-cloned, [inert]"));
  const pool = nonCloned.length > 0 ? nonCloned : candidates;

  // Prefer a candidate currently positioned inside the horizontal viewport.
  for (const c of pool) {
    const r = c.getBoundingClientRect();
    if ((r.width > 0 || r.height > 0) && r.right > 0 && r.left < window.innerWidth) {
      return c;
    }
  }
  for (const c of pool) {
    const r = c.getBoundingClientRect();
    if (r.width > 0 || r.height > 0) return c;
  }
  return pool[0] ?? null;
}

/** Apply per-component style & visibility overrides live in the DOM for instant visual feedback. */
function applyStylePatch(el: HTMLElement, override: ComponentStyleOverride) {
  el.classList.remove(...ALL_CS_CLASSES);
  el.style.removeProperty("font-weight");
  el.style.removeProperty("border-radius");
  el.style.removeProperty("text-align");
  el.style.removeProperty("color");
  el.style.removeProperty("background-color");
  el.style.removeProperty("border-color");
  el.style.removeProperty("width");
  el.style.removeProperty("height");
  el.style.removeProperty("object-fit");
  el.style.removeProperty("object-position");
  el.style.removeProperty("transform-origin");
  el.style.removeProperty("transform");
  el.style.removeProperty("background-position");
  el.style.removeProperty("background-size");
  el.style.removeProperty("opacity");
  el.style.removeProperty("--jp-cs-color");
  el.style.removeProperty("--jp-cs-highlight");
  el.style.removeProperty("--jp-cs-bg");
  el.style.removeProperty("--jp-cs-border");
  el.removeAttribute("data-pv-hidden");

  const resolved = resolveComponentStyle({ target: override }, "target");
  if (resolved.className) {
    for (const cls of resolved.className.split(/\s+/)) {
      if (cls) el.classList.add(cls);
    }
  }
  if (resolved.hidden) {
    el.classList.add("jp-pv-hidden");
    el.setAttribute("data-pv-hidden", "true");
  }
  const st = resolved.style as Record<string, string | number | undefined>;
  if (st.fontWeight !== undefined) el.style.fontWeight = String(st.fontWeight);
  if (st.borderRadius !== undefined) el.style.borderRadius = String(st.borderRadius);
  if (st.textAlign !== undefined) el.style.textAlign = String(st.textAlign);
  if (st.color !== undefined) el.style.color = String(st.color);
  if (st.backgroundColor !== undefined) el.style.backgroundColor = String(st.backgroundColor);
  if (st.borderColor !== undefined) el.style.borderColor = String(st.borderColor);
  if (st.width !== undefined) el.style.width = String(st.width);
  if (st.height !== undefined) el.style.height = String(st.height);
  if (st.objectFit !== undefined) el.style.objectFit = String(st.objectFit);
  if (st.objectPosition !== undefined) el.style.objectPosition = String(st.objectPosition);
  if (st.transformOrigin !== undefined) el.style.transformOrigin = String(st.transformOrigin);
  if (st.transform !== undefined) el.style.transform = String(st.transform);
  if (st.opacity !== undefined) el.style.opacity = String(st.opacity);
  if (el.tagName !== "IMG") {
    const hasPos = override.imagePosX !== undefined || override.imagePosY !== undefined;
    const hasScale = override.imageScale !== undefined && override.imageScale !== 100;
    if (hasPos) {
      el.style.backgroundPosition = `${override.imagePosX ?? 50}% ${override.imagePosY ?? 50}%`;
    }
    if (hasScale && override.imageScale) {
      el.style.backgroundSize = `${override.imageScale}%`;
    }
  }
  if (st["--jp-cs-color"]) el.style.setProperty("--jp-cs-color", String(st["--jp-cs-color"]));
  if (st["--jp-cs-highlight"])
    el.style.setProperty("--jp-cs-highlight", String(st["--jp-cs-highlight"]));
  if (st["--jp-cs-bg"]) el.style.setProperty("--jp-cs-bg", String(st["--jp-cs-bg"]));
  if (st["--jp-cs-border"]) el.style.setProperty("--jp-cs-border", String(st["--jp-cs-border"]));
}

/** If `objectId` targets a specific slide, service tab, or accordion item, reveal it first. */
function revealTargetContext(marker: Element, objectId: string | null) {
  if (!objectId) return;
  const slideMatch = /^slide-(\d+)/.exec(objectId);
  if (slideMatch) {
    const slideIdx = Number(slideMatch[1]);
    for (const root of sectionElements(marker)) {
      const slider = root.matches(".slick-slider") ? root : root.querySelector(".slick-slider");
      if (slider) {
        slider.dispatchEvent(new CustomEvent("jp-pv-goto", { detail: slideIdx }));
      }
    }
    return;
  }
  const tabMatch = /^tab-(\d+)/.exec(objectId);
  if (tabMatch) {
    const tabIdx = Number(tabMatch[1]);
    for (const root of sectionElements(marker)) {
      if (root.id === "expertSolSec") {
        root.dispatchEvent(new CustomEvent("jp-pv-tab", { detail: tabIdx }));
      }
    }
    return;
  }
  const accMatch = /^(?:whyWork|serviceAccordion)-item-(\d+)/.exec(objectId);
  if (accMatch) {
    const accIdx = Number(accMatch[1]);
    for (const root of sectionElements(marker)) {
      const acc = root.querySelector(".borAccor");
      if (acc) {
        acc.dispatchEvent(new CustomEvent("jp-pv-open-acc", { detail: accIdx }));
      }
    }
    return;
  }
  const faqMatch = /^faq-(\d+)/.exec(objectId);
  if (faqMatch) {
    const faqIdx = Number(faqMatch[1]);
    for (const root of sectionElements(marker)) {
      const list = root.querySelector(".jp-svc-faqs__list");
      if (list) {
        list.dispatchEvent(new CustomEvent("jp-pv-open-faq", { detail: faqIdx }));
      }
    }
  }
}

/** Viewport-fixed overlay box + pill tag (rendered by React below, positioned here). */
function overlay(
  el: HTMLDivElement | null,
  tag: HTMLSpanElement | null,
  colors: {
    border: string;
    tint: string;
    sectionWidth: number;
    objectWidth: number;
    dashed?: boolean;
  },
) {
  return {
    show(box: RectBox | null) {
      if (!el || !tag) return;
      if (!box) {
        el.style.display = "none";
        return;
      }
      el.style.display = "block";
      el.style.left = `${box.left}px`;
      el.style.top = `${box.top}px`;
      el.style.width = `${box.width}px`;
      el.style.height = `${box.height}px`;
      const stroke = box.isObject ? colors.objectWidth : colors.sectionWidth;
      if (colors.dashed && box.isObject) {
        el.style.boxShadow = "none";
        el.style.outline = `${stroke}px dashed ${colors.border}`;
      } else {
        el.style.outline = "none";
        el.style.boxShadow = box.isObject
          ? `0 0 0 ${stroke}px ${colors.border}`
          : `inset 0 0 0 ${stroke}px ${colors.border}`;
      }
      el.style.background = box.isObject ? colors.tint : "transparent";
      el.style.borderRadius = box.isObject ? "4px" : "0px";

      tag.textContent = box.label;
      if (box.isObject) {
        const placeInside = box.top < 26;
        tag.style.top = placeInside ? "4px" : "-22px";
        tag.style.left = placeInside ? "4px" : "0px";
      } else {
        tag.style.top = "8px";
        tag.style.left = "8px";
      }
    },
  };
}

const baseBoxStyle = (zIndex: number): CSSProperties => ({
  position: "fixed",
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  pointerEvents: "none",
  zIndex,
  display: "none",
  boxSizing: "border-box",
});

const tagStyle = (color: string): CSSProperties => ({
  position: "absolute",
  left: 8,
  top: 8,
  padding: "2px 7px",
  borderRadius: 4,
  background: color,
  color: "#fff",
  whiteSpace: "nowrap",
  boxShadow: "0 1px 4px rgba(15, 23, 42, 0.25)",
  font: "600 max(11px, 1.25vw)/1.35 ui-sans-serif, system-ui, -apple-system, sans-serif",
});

const HOVER = "#0ea5e9";
const PICK = "#2563eb";

export function LivePreviewBridge() {
  const selected = useRef<SelectedTarget | null>(null);
  const hoverBox = useRef<HTMLDivElement>(null);
  const hoverTag = useRef<HTMLSpanElement>(null);
  const pickBox = useRef<HTMLDivElement>(null);
  const pickTag = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.parent === window) return; // opened on its own: nothing to talk to
    const send = (msg: PreviewMessage) => window.parent.postMessage(msg, window.location.origin);
    const markers = () => [...document.querySelectorAll("[data-pv-section]")];
    const markerFor = (index: number | null) =>
      index === null || index < 0
        ? null
        : (markers().find((m) => m.getAttribute("data-pv-section") === String(index)) ?? null);

    /** Resolve the containing section marker and innermost `[data-pv-object]` for an event target. */
    const targetOf = (eventTarget: EventTarget | null): HoverTarget | null => {
      if (!(eventTarget instanceof Node)) return null;
      const el = eventTarget instanceof Element ? eventTarget : eventTarget.parentElement;
      if (!el) return null;

      // Let carousel dots & arrows remain interactive without hijacking them as inspectable elements.
      if (el.closest(".slick-dots, .slick-arrow")) return null;

      const marker =
        markers().find((m) => sectionElements(m).some((root) => root.contains(el))) ?? null;
      if (!marker) return null;

      const index = Number(marker.getAttribute("data-pv-section"));
      const closestObj = el.closest("[data-pv-object]");
      const inSection =
        closestObj !== null &&
        !closestObj.closest(".slick-cloned, [inert]") &&
        sectionElements(marker).some((root) => root.contains(closestObj));
      const objectEl = inSection ? closestObj : null;
      const objectId = objectEl ? objectEl.getAttribute("data-pv-object") : null;
      return { index, marker, objectEl, objectId };
    };

    const hover = overlay(hoverBox.current, hoverTag.current, {
      border: HOVER,
      tint: "rgba(14, 165, 233, 0.06)",
      sectionWidth: 2,
      objectWidth: 2,
      dashed: true,
    });
    const pick = overlay(pickBox.current, pickTag.current, {
      border: PICK,
      tint: "rgba(37, 99, 235, 0.05)",
      sectionWidth: 3,
      objectWidth: 2,
    });

    let hovered: HoverTarget | null = null;
    let rafId = 0;
    let lastComputedSig = "";

    const reportComputed = (sel: SelectedTarget | null, marker: Element | null) => {
      const containerMetrics = measurePageContainers();
      if (!sel || !marker) {
        const sig = `page|${containerMetrics.containerMarginX}|${containerMetrics.containerMarginLeft}|${containerMetrics.containerMarginRight}|${containerMetrics.containerMaxWidth}|${containerMetrics.siteContainerMarginX}|${containerMetrics.siteContainerMaxWidth}`;
        if (sig === lastComputedSig) return;
        lastComputedSig = sig;
        send({ type: "jp-pv-computed", index: -1, objectId: null, metrics: containerMetrics });
        return;
      }
      const metrics = measureElement(marker, sel.objectId);
      if (!metrics) return;
      const merged: ComputedMetrics = { ...metrics, ...containerMetrics };
      const sig = `${sel.index}|${sel.objectId ?? ""}|${merged.width}|${merged.height}|${merged.fontSize}|${merged.marginTop}|${merged.marginBottom}|${merged.marginLeft}|${merged.marginRight}|${merged.paddingTop}|${merged.paddingRight}|${merged.paddingBottom}|${merged.paddingLeft}|${merged.gap}|${merged.borderRadius}|${merged.containerMarginX}|${merged.containerMaxWidth}`;
      if (sig === lastComputedSig) return;
      lastComputedSig = sig;
      send({
        type: "jp-pv-computed",
        index: sel.index,
        objectId: sel.objectId,
        metrics: merged,
      });
    };

    // Size & position edits show instantly: the same CSS the site uses, appended after the page's own.
    const liveStyle = document.createElement("style");
    liveStyle.setAttribute("data-jp-live-rules", "");
    document.head.appendChild(liveStyle);
    const liveRules = new Map<string, string>();
    const extraSelectedIds = new Set<string>();
    const multiWrap = document.createElement("div");
    multiWrap.setAttribute("data-jp-multi-overlays", "");
    multiWrap.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483645;";
    document.body.appendChild(multiWrap);

    let foldGuideHeight = 0;
    let foldGuideLabel = "";
    let lastFoldSig = "";
    const foldWrap = document.createElement("div");
    foldWrap.setAttribute("data-jp-fold-guides", "");
    foldWrap.style.cssText =
      "position:absolute;top:0;left:0;right:0;pointer-events:none;z-index:2147483643;overflow:visible;";
    document.body.appendChild(foldWrap);

    const syncFoldGuides = () => {
      if (foldGuideHeight <= 0) {
        if (lastFoldSig !== "") {
          lastFoldSig = "";
          foldWrap.textContent = "";
        }
        return;
      }
      const docHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
      const count = Math.min(12, Math.floor((docHeight - 40) / foldGuideHeight));
      const sig = `${foldGuideHeight}|${foldGuideLabel}|${count}`;
      if (sig === lastFoldSig) return;
      lastFoldSig = sig;
      foldWrap.textContent = "";
      for (let n = 1; n <= count; n++) {
        const y = n * foldGuideHeight;
        const line = document.createElement("div");
        line.style.cssText = [
          "position:absolute",
          "left:0",
          "right:0",
          `top:${y}px`,
          "height:0",
          "border-top:2px dashed #f59e0b",
          "box-shadow:0 1px 0 rgba(255,255,255,0.85)",
          "pointer-events:none",
        ].join(";");
        const pill = document.createElement("span");
        pill.textContent =
          n === 1
            ? `Fold · ${y}px${foldGuideLabel ? ` (${foldGuideLabel})` : ""}`
            : `${n}× Screen · ${y}px`;
        pill.style.cssText = [
          "position:absolute",
          "right:8px",
          "top:-22px",
          "padding:2px 8px",
          "border-radius:4px",
          "background:#d97706",
          "color:#ffffff",
          "white-space:nowrap",
          "box-shadow:0 1px 4px rgba(15,23,42,0.28)",
          "font:600 11px/1.35 ui-sans-serif,system-ui,-apple-system,sans-serif",
        ].join(";");
        line.appendChild(pill);
        foldWrap.appendChild(line);
      }
    };

    const renderExtraBoxes = (marker: Element | null) => {
      multiWrap.textContent = "";
      if (!marker || extraSelectedIds.size === 0) return;
      for (const objId of extraSelectedIds) {
        const r = isGroupObjectId(objId)
          ? groupBox(marker, objId)
          : (() => {
              const el = findObjectInSection(marker, objId);
              return el ? objectBox(el) : null;
            })();
        if (!r || (r.width === 0 && r.height === 0)) continue;
        const box = document.createElement("div");
        box.style.cssText = [
          "position:fixed",
          `left:${r.left}px`,
          `top:${r.top}px`,
          `width:${r.width}px`,
          `height:${r.height}px`,
          "border-radius:4px",
          "box-shadow:0 0 0 2px #2563eb",
          "background:rgba(37,99,235,0.08)",
          "pointer-events:none",
          "box-sizing:border-box",
        ].join(";");
        multiWrap.appendChild(box);
      }
    };
    const patchLayout = (
      targets: HTMLElement[],
      index: number,
      objectId: string,
      style: ComponentStyleOverride,
    ) => {
      const key = `${index}__${safeKey(objectId)}`;
      for (const el of targets) el.setAttribute("data-jp-live", key);
      const css = layoutCss(`[data-jp-live="${key}"]`, style, true);
      if (css) liveRules.set(key, css);
      else liveRules.delete(key);
      liveStyle.textContent = [...liveRules.values()].join("\n");
    };

    const redraw = () => {
      rafId = 0;
      syncFoldGuides();
      const sel = selected.current;
      let pickRect: RectBox | null = null;
      let activeMarker: Element | null = null;
      if (sel && sel.index >= 0) {
        const marker = markerFor(sel.index);
        activeMarker = marker;
        if (marker) {
          if (sel.objectId) {
            if (isGroupObjectId(sel.objectId)) {
              pickRect = groupBox(marker, sel.objectId);
            } else {
              const objEl = findObjectInSection(marker, sel.objectId);
              pickRect = objEl ? objectBox(objEl) : sectionBox(marker);
            }
          } else {
            pickRect = sectionBox(marker);
          }
          if (pickRect && extraSelectedIds.size > 0) {
            pickRect = {
              ...pickRect,
              label: `${pickRect.label} (+${extraSelectedIds.size} selected)`,
            };
          }
          reportComputed(sel, marker);
        }
      } else {
        reportComputed(null, null);
      }
      pick.show(pickRect);
      renderExtraBoxes(activeMarker);

      const sameAsSelected =
        hovered !== null &&
        sel !== null &&
        hovered.index === sel.index &&
        hovered.objectId === sel.objectId;

      if (!hovered || sameAsSelected) {
        hover.show(null);
        return;
      }
      const hoverRect = hovered.objectEl ? objectBox(hovered.objectEl) : sectionBox(hovered.marker);
      hover.show(hoverRect);
    };

    const scheduleRedraw = () => {
      if (!rafId) rafId = window.requestAnimationFrame(redraw);
    };

    const onMessage = (e: MessageEvent<PreviewMessage>) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;

      if (e.data?.type === "jp-pv-fold-guide") {
        foldGuideHeight = Math.max(0, Math.round(e.data.height || 0));
        foldGuideLabel = e.data.label || "";
        syncFoldGuides();
        return;
      }

      if (e.data?.type === "jp-pv-patch-margins") {
        if (e.data.siteMargins !== undefined) {
          let el = document.querySelector<HTMLStyleElement>("style[data-jp-site-margins]");
          if (!el) {
            el = document.createElement("style");
            el.setAttribute("data-jp-site-margins", "");
            // Place before any page-margin override so page overrides always keep cascade priority.
            const pageEl = document.querySelector("style[data-jp-page-margins]");
            if (pageEl?.parentNode) pageEl.parentNode.insertBefore(el, pageEl);
            else document.head.appendChild(el);
          }
          el.textContent = deviceMarginsCss(e.data.siteMargins, "site");
        }
        if (e.data.pageMargins !== undefined) {
          let el = document.querySelector<HTMLStyleElement>("style[data-jp-page-margins]");
          if (!el) {
            el = document.createElement("style");
            el.setAttribute("data-jp-page-margins", "");
            document.head.appendChild(el);
          }
          el.textContent = deviceMarginsCss(e.data.pageMargins, "page");
        }
        scheduleRedraw();
        window.setTimeout(redraw, 60);
        return;
      }

      if (e.data?.type === "jp-pv-patch-style") {
        const marker = markerFor(e.data.index);
        if (!marker) return;
        const list =
          e.data.patches && e.data.patches.length > 0
            ? e.data.patches
            : [{ objectId: e.data.objectId, style: e.data.style }];
        for (const item of list) {
          if (item.objectId === "__section__") {
            const wrap = marker.nextElementSibling;
            const secKey = wrap?.getAttribute("data-jp-sec");
            if (wrap instanceof HTMLElement && secKey) {
              const key = `${e.data.index}____section__`;
              const combined = sectionStyleCss(secKey, item.style, true);
              if (combined) liveRules.set(key, combined);
              else liveRules.delete(key);
              liveStyle.textContent = [...liveRules.values()].join("\n");
            }
            continue;
          }
          if (isGroupObjectId(item.objectId)) {
            const wrap = marker.nextElementSibling;
            const secKey = wrap?.getAttribute("data-jp-sec");
            if (wrap instanceof HTMLElement && secKey) {
              const key = `${e.data.index}__${safeKey(item.objectId)}`;
              const css = groupStyleCss(secKey, item.objectId, item.style, true);
              if (css) liveRules.set(key, css);
              else liveRules.delete(key);
              liveStyle.textContent = [...liveRules.values()].join("\n");
            }
            continue;
          }
          const targets = allObjectsInSection(marker, item.objectId);
          for (const el of targets) applyStylePatch(el, item.style);
          patchLayout(targets, e.data.index, item.objectId, item.style);
        }
        scheduleRedraw();
        window.setTimeout(redraw, 60);
        return;
      }

      if (e.data?.type !== "jp-pv-select") return;
      lastComputedSig = "";
      extraSelectedIds.clear();
      if (Array.isArray(e.data.extraObjectIds)) {
        for (const id of e.data.extraObjectIds) {
          if (id && id !== e.data.objectId) extraSelectedIds.add(id);
        }
      }
      const next: SelectedTarget | null =
        e.data.index >= 0 ? { index: e.data.index, objectId: e.data.objectId ?? null } : null;
      selected.current = next;

      if (next) {
        const shouldScroll = e.data.scroll;
        const marker = markerFor(next.index);
        if (marker) {
          revealTargetContext(marker, next.objectId);
          window.requestAnimationFrame(() => {
            redraw();
            if (!shouldScroll) return;
            if (next.objectId && isGroupObjectId(next.objectId)) {
              const gBox = groupBox(marker, next.objectId);
              if (gBox) {
                window.scrollTo({
                  top: Math.max(0, gBox.top + window.scrollY - 120),
                  behavior: "smooth",
                });
                return;
              }
            }
            const objEl = next.objectId ? findObjectInSection(marker, next.objectId) : null;
            if (objEl) {
              const r = objEl.getBoundingClientRect();
              if (r.height > 0 || r.width > 0) {
                window.scrollTo({
                  top: Math.max(0, r.top + window.scrollY - 140),
                  behavior: "smooth",
                });
                return;
              }
            }
            const box = sectionBox(marker);
            if (box) {
              window.scrollTo({
                top: Math.max(0, box.top + window.scrollY - 90),
                behavior: "smooth",
              });
            }
          });
          // Re-measure once after any slider transition finishes.
          window.setTimeout(redraw, 340);
          return;
        }
      }
      redraw();
    };

    const onOver = (e: MouseEvent) => {
      const next = targetOf(e.target);
      if (
        next?.index === hovered?.index &&
        next?.objectId === hovered?.objectId &&
        next?.objectEl === hovered?.objectEl
      ) {
        return;
      }
      hovered = next;
      scheduleRedraw();
    };

    const onLeave = () => {
      hovered = null;
      scheduleRedraw();
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      // Keep slider pagination dots and arrows working interactively inside the canvas.
      if (target?.closest?.(".slick-dots, .slick-arrow")) {
        window.setTimeout(scheduleRedraw, 340);
        return;
      }
      const hit = targetOf(e.target);
      if (!hit) {
        // Clicking header/footer or non-section backdrop returns focus to Page root.
        if (target?.closest?.("a, button")) {
          e.preventDefault();
          e.stopPropagation();
        }
        selected.current = null;
        redraw();
        send({ type: "jp-pv-pick", index: -1 });
        return;
      }
      // Suppress navigation, form submission, and popup modals while inspecting components,
      // but allow interactive ServiceTabs (#tabs-nav) and CustomBlock tabs/accordions to toggle.
      if (target?.closest?.("#tabs-nav a, .jp-cb-tabbtn, .jp-cb-acc-head")) {
        e.preventDefault();
        window.setTimeout(scheduleRedraw, 80);
      } else if (
        target?.closest?.(
          "a, button, input, select, textarea, .generalFormBtn, .partnerFormBtn, .JoinOurTeamBtn",
        )
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (!e.shiftKey) {
        extraSelectedIds.clear();
        selected.current = { index: hit.index, objectId: hit.objectId };
      }
      redraw();
      send({
        type: "jp-pv-pick",
        index: hit.index,
        ...(hit.objectId ? { objectId: hit.objectId } : {}),
        ...(e.shiftKey ? { shiftKey: true } : {}),
      });
    };

    window.addEventListener("message", onMessage);
    document.addEventListener("mouseover", onOver);
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.addEventListener("click", onClick, true);
    window.addEventListener("resize", scheduleRedraw);
    window.addEventListener("scroll", scheduleRedraw, { passive: true });
    const timer = window.setInterval(redraw, 800);
    send({ type: "jp-pv-ready" });

    return () => {
      liveStyle.remove();
      multiWrap.remove();
      foldWrap.remove();
      window.removeEventListener("message", onMessage);
      document.removeEventListener("mouseover", onOver);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("resize", scheduleRedraw);
      window.removeEventListener("scroll", scheduleRedraw);
      window.clearInterval(timer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Rendered by React (not added to the page by hand), so hydration never sees foreign nodes.
  return (
    <>
      <div ref={hoverBox} aria-hidden="true" style={baseBoxStyle(99998)}>
        <span ref={hoverTag} style={tagStyle(HOVER)} />
      </div>
      <div ref={pickBox} aria-hidden="true" style={baseBoxStyle(99999)}>
        <span ref={pickTag} style={tagStyle(PICK)} />
      </div>
    </>
  );
}
