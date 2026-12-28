import type { ComponentLayout, ComponentStyleOverride, ComponentStylesMap } from "@jp/schemas";

/**
 * Per-device size, frame layout, alignment & position overrides -> real CSS media queries.
 *
 * `layout` applies at every width, `laptop` up to 1280px, `tablet` up to 1024px, `mobile` up to
 * 767px, and `mobileSm` up to 380px (later rules win, so smaller devices override larger ones).
 * Every value is a validated enum, number, or length (see `componentLayoutSchema`), and is checked
 * again here so no free-form CSS ever reaches the stylesheet.
 * Pure module: shared by SSR (`SectionRenderer`) and instant live patching (`LivePreviewBridge`).
 */

export const LAPTOP_MAX = 1280;
export const TABLET_MAX = 1024;
export const MOBILE_MAX = 767;
export const MOBILE_SM_MAX = 380;

const SIZE = /^\d{1,4}(?:\.\d{1,2})?(?:px|%|vw|vh|rem)$/;
const SAFE_COLOR = /^(?:#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s%/]+\)|transparent)$/;
const RADIUS_MAP: Record<string, string> = {
  None: "0px",
  MD: "8px",
  XL: "16px",
  Full: "9999px",
};
const ALIGN_MAP: Record<string, { text: string; flex: string; margin: string }> = {
  Left: {
    text: "left",
    flex: "flex-start",
    margin: "margin-left:0!important;margin-right:auto!important",
  },
  Center: {
    text: "center",
    flex: "center",
    margin: "margin-left:auto!important;margin-right:auto!important",
  },
  Right: {
    text: "right",
    flex: "flex-end",
    margin: "margin-left:auto!important;margin-right:0!important",
  },
};
const VALIGN_MAP: Record<string, string> = {
  Top: "flex-start",
  Middle: "center",
  Bottom: "flex-end",
};

const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Expands a comma-separated base selector with a descendant suffix for every branch. */
function scoped(selector: string, suffix: string): string {
  return selector
    .split(",")
    .map((s) => `${s.trim()}${suffix}`)
    .join(",");
}

export function isGroupObjectId(objectId: string | null | undefined): boolean {
  return typeof objectId === "string" && objectId.startsWith("__group__:");
}

function hasVisualGroupStyle(o: ComponentStyleOverride | undefined): boolean {
  if (!o) return false;
  return Boolean(o.hidden || o.bgColor || o.borderColor || o.radius || o.align);
}

/**
 * Generates CSS rules for a group frame (`__group__:row`, `__group__:col`, `__group__:txt`,
 * or `__group__:<arrayProp>`). Shared by SSR (`SectionRenderer`) and live preview patching.
 */
export function groupStyleCss(
  secKey: string,
  objectId: string,
  o: ComponentStyleOverride | undefined,
  preview: boolean,
): string {
  if (!o || !isGroupObjectId(objectId)) return "";
  const groupKey = objectId.slice("__group__:".length);
  const root = `[data-jp-sec="${secKey}"]`;

  let selector: string;
  if (groupKey === "row") {
    selector = `${root} .row:first-of-type,${root} .head,${root} .inner,${root} > section > .container > :first-child`;
  } else if (groupKey === "col") {
    selector = `${root} .content,${root} .col-lg-6:first-child,${root} .col-lg-7:first-child,${root} .col-md-6:first-child,${root} .left,${root} .copy,${root} .jp-flex-col`;
  } else if (groupKey === "txt") {
    selector = `${root} [data-pv-object="eyebrow"],${root} [data-pv-object="heading"],${root} [data-pv-object="subheading"],${root} [data-pv-object="text"]`;
  } else {
    const safeProp = safeKey(groupKey);
    selector = `${root} [data-pv-group="${safeProp}"],${root} .${safeProp},${root} .list,${root} .grid,${root} .cards`;
  }

  const parts: string[] = [];
  const visual: string[] = [];
  if (o.bgColor && SAFE_COLOR.test(o.bgColor)) {
    visual.push(`background-color:${o.bgColor}!important`);
  }
  if (o.borderColor && SAFE_COLOR.test(o.borderColor)) {
    visual.push(`border:1px solid ${o.borderColor}!important`);
  }
  if (o.radius && RADIUS_MAP[o.radius]) {
    visual.push(`border-radius:${RADIUS_MAP[o.radius]}!important`);
  }
  if (o.hidden) {
    visual.push(
      ...(preview
        ? ["opacity:.3!important", "outline:1px dashed #b45309!important"]
        : ["display:none!important"]),
    );
  }
  if (visual.length) parts.push(`${selector}{${visual.join(";")}}`);
  if (o.align && ALIGN_MAP[o.align]) {
    parts.push(alignRules(selector, o.align));
  }

  const baseCss = layoutCss(selector, o, preview);
  if (baseCss) parts.push(baseCss);

  // For Text Group, `gap` controls vertical spacing between text elements.
  if (groupKey === "txt") {
    const emitTxtGap = (l: ComponentLayout | undefined, media?: string) => {
      if (!l || !finite(l.gap)) return;
      const g = clamp(l.gap, 0, 200);
      const body = `${root} [data-pv-object="eyebrow"],${root} [data-pv-object="heading"],${root} [data-pv-object="subheading"]{margin-bottom:${g}px!important}`;
      parts.push(media ? `@media (${media}){${body}}` : body);
    };
    emitTxtGap(o.layout);
    emitTxtGap(o.laptop, `max-width:${LAPTOP_MAX}px`);
    emitTxtGap(o.tablet, `max-width:${TABLET_MAX}px`);
    emitTxtGap(o.mobile, `max-width:${MOBILE_MAX}px`);
    emitTxtGap(o.mobileSm, `max-width:${MOBILE_SM_MAX}px`);
  }

  return parts.join("");
}

/** Section component override plus the stable key SectionRenderer adds at render time. */
export type KeyedOverride = ComponentStyleOverride & { _sk?: string };

/** Keeps an id usable inside a CSS attribute selector. */
export const safeKey = (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, "_");
export const responsiveKey = (sectionId: string, objectId: string) =>
  `${safeKey(sectionId)}__${safeKey(objectId)}`;

export function hasLayoutValues(layout: ComponentLayout | undefined): boolean {
  return !!layout && Object.values(layout).some((v) => v !== undefined && v !== false);
}

export function hasResponsive(o: ComponentStyleOverride | undefined): boolean {
  return (
    !!o &&
    (hasLayoutValues(o.layout) ||
      hasLayoutValues(o.laptop) ||
      hasLayoutValues(o.tablet) ||
      hasLayoutValues(o.mobile) ||
      hasLayoutValues(o.mobileSm))
  );
}

function alignRules(selector: string, align: string): string {
  const mapped = ALIGN_MAP[align];
  if (!mapped) return "";
  return [
    `${selector}{text-align:${mapped.text}!important;align-items:${mapped.flex}!important;justify-content:${mapped.flex}!important}`,
    `${scoped(selector, " > div")},${scoped(selector, ' .row > [class*="col-"]')},${scoped(selector, " .text-right")},${scoped(selector, " .text-left")},${scoped(selector, " .text-center")},${scoped(selector, " h1")},${scoped(selector, " h2")},${scoped(selector, " h3")},${scoped(selector, " h4")},${scoped(selector, " h5")},${scoped(selector, " h6")},${scoped(selector, " p")}{text-align:${mapped.text}!important}`,
    `${scoped(selector, " .jp-flex-col")},${scoped(selector, " .buildTogetherInfo")},${scoped(selector, " .postInfo")},${scoped(selector, " .jp-svc-why__card")}{align-items:${mapped.flex}!important;text-align:${mapped.text}!important}`,
    `${scoped(selector, " a.generalFormBtn")},${scoped(selector, " a.jp-svc-proc__btn")},${scoped(selector, " a.jp-svc-ctaban__btn")},${scoped(selector, " .submit")}{${mapped.margin}}`,
  ].join("");
}

function declarations(l: ComponentLayout | undefined, preview: boolean): string[] {
  if (!l) return [];
  const out: string[] = [];
  if (l.fullWidth) {
    out.push(
      "width:100%!important",
      "max-width:100%!important",
      "flex-basis:100%!important",
      "margin-left:0!important",
      "margin-right:0!important",
      "box-sizing:border-box!important",
    );
  } else if (typeof l.width === "string" && SIZE.test(l.width)) {
    out.push(`width:${l.width}!important`, "max-width:none!important", "box-sizing:border-box");
  }
  if (typeof l.height === "string" && SIZE.test(l.height)) {
    out.push(
      `height:${l.height}!important`,
      "min-height:0!important",
      "max-height:none!important",
      "box-sizing:border-box",
    );
  }
  if (finite(l.fontSize)) {
    out.push(`font-size:${clamp(l.fontSize, 8, 200)}px!important`, "line-height:1.35!important");
  }
  if (finite(l.offsetX) || finite(l.offsetY)) {
    const x = finite(l.offsetX) ? clamp(l.offsetX, -1200, 1200) : 0;
    const y = finite(l.offsetY) ? clamp(l.offsetY, -1200, 1200) : 0;
    // The standalone `translate` property never fights with `transform` (animations, sliders).
    out.push(`translate:${x}px ${y}px!important`);
  }
  if (finite(l.marginTop)) out.push(`margin-top:${clamp(l.marginTop, -400, 400)}px!important`);
  if (finite(l.marginBottom)) {
    out.push(`margin-bottom:${clamp(l.marginBottom, -400, 400)}px!important`);
  }
  if (finite(l.paddingX)) {
    const p = clamp(l.paddingX, 0, 400);
    out.push(`padding-left:${p}px!important`, `padding-right:${p}px!important`);
  }
  if (finite(l.paddingY)) {
    const p = clamp(l.paddingY, 0, 400);
    out.push(`padding-top:${p}px!important`, `padding-bottom:${p}px!important`);
  }
  if (finite(l.gap)) {
    const g = clamp(l.gap, 0, 200);
    out.push(`gap:${g}px!important`);
  }
  if (l.hidden) {
    // The editor keeps a dimmed, clickable ghost so the component can be switched back on.
    out.push(
      ...(preview
        ? ["opacity:.3!important", "outline:1px dashed #b45309!important"]
        : ["display:none!important"]),
    );
  }
  return out;
}

/**
 * Extra descendant rules needed for frame-level layout controls (Full Width, Stack/Row/Columns,
 * Horizontal & Vertical Content Alignment, and Bootstrap row gaps) so they work reliably across
 * Bootstrap `.row`/`.col-*`, CSS Grids, Flexboxes, Forms, CTA strips, and Slick Sliders.
 */
function frameRules(selector: string, l: ComponentLayout | undefined): string {
  if (!l) return "";
  const out: string[] = [];

  if (l.fullWidth || l.width === "100%") {
    out.push(
      `${scoped(selector, " .post-single-list")},${scoped(selector, " .botForm")},${scoped(selector, " .container")},${scoped(selector, " .buildTogetherInfo p")}{max-width:100%!important;width:100%!important;margin-left:0!important;margin-right:0!important}`,
    );
  }

  if (typeof l.height === "string" && SIZE.test(l.height)) {
    out.push(
      `${scoped(selector, " > img")},${scoped(selector, " .featuredServImg > img")}{height:100%!important;width:100%!important;object-fit:cover!important}`,
    );
  }

  if (l.layoutMode === "stack") {
    out.push(
      `${selector}{flex-direction:column!important;grid-template-columns:minmax(0,1fr)!important}`,
      `${scoped(selector, " .row")}{display:flex!important;flex-direction:column!important;flex-wrap:nowrap!important}`,
      `${scoped(selector, ' .row > [class*="col-"]')},${scoped(selector, ' > [class*="col-"]')}{flex:0 0 100%!important;max-width:100%!important;width:100%!important;margin-left:0!important;margin-right:0!important}`,
      `${scoped(selector, " .pl-0")}{padding-left:15px!important}`,
      `${scoped(selector, " .botForm")}{margin-left:0!important;margin-top:20px!important}`,
      `${scoped(selector, ' [class*="__grid"]')},${scoped(selector, ' [class*="__cards"]')},${scoped(selector, ' [class*="__top"]')},${scoped(selector, " .jp-svc-benefits")},${scoped(selector, " .jp-cb-layout")}{grid-template-columns:minmax(0,1fr)!important}`,
      `${scoped(selector, " .slick-slider")},${selector}.slick-slider{--sts:1!important}`,
    );
  } else if (l.layoutMode === "row") {
    out.push(
      `${selector}{flex-direction:row!important;flex-wrap:nowrap!important}`,
      `${scoped(selector, " .row")}{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important}`,
    );
  } else if (l.layoutMode === "cols-2" || l.layoutMode === "cols-3" || l.layoutMode === "cols-4") {
    const n = l.layoutMode === "cols-2" ? 2 : l.layoutMode === "cols-3" ? 3 : 4;
    const pct = (100 / n).toFixed(4);
    out.push(
      `${selector}{grid-template-columns:repeat(${n},minmax(0,1fr))!important}`,
      `${scoped(selector, " .row")}{display:flex!important;flex-direction:row!important;flex-wrap:wrap!important}`,
      `${scoped(selector, ' .row > [class*="col-"]')},${scoped(selector, ' > [class*="col-"]')}{flex:0 0 ${pct}%!important;max-width:${pct}%!important;width:${pct}%!important}`,
      `${scoped(selector, ' [class*="__grid"]')},${scoped(selector, ' [class*="__cards"]')},${scoped(selector, " .jp-svc-benefits")},${scoped(selector, " .jp-cb-layout")}{grid-template-columns:repeat(${n},minmax(0,1fr))!important}`,
      `${scoped(selector, " .slick-slider")},${selector}.slick-slider{--sts:${n}!important}`,
    );
  }

  if (l.align && ALIGN_MAP[l.align]) {
    out.push(alignRules(selector, l.align));
  }

  if (l.vAlign && VALIGN_MAP[l.vAlign]) {
    const v = VALIGN_MAP[l.vAlign];
    out.push(
      `${selector},${scoped(selector, " > .row")},${scoped(selector, " .align-items-center")}{align-items:${v}!important;align-content:${v}!important}`,
    );
  }

  if (finite(l.gap)) {
    const g = clamp(l.gap, 0, 200);
    out.push(`${scoped(selector, " .row")}{row-gap:${g}px!important}`);
  }

  return out.join("");
}

function breakpointBlock(
  selector: string,
  l: ComponentLayout | undefined,
  preview: boolean,
  media?: string,
): string {
  const decls = declarations(l, preview);
  const extra = frameRules(selector, l);
  const inner = `${decls.length ? `${selector}{${decls.join(";")}}` : ""}${extra}`;
  if (!inner) return "";
  return media ? `@media (${media}){${inner}}` : inner;
}

/** CSS (base + laptop + tablet + mobile + mobileSm rules) for one component, or "" when nothing is set. */
export function layoutCss(
  selector: string,
  o: ComponentStyleOverride | undefined,
  preview: boolean,
): string {
  if (!o) return "";
  const parts: string[] = [];
  const base = breakpointBlock(selector, o.layout, preview);
  if (base) parts.push(base);
  // A width or height has no effect on plain inline links / spans: make them behave like a block/button.
  if (
    [o.layout, o.laptop, o.tablet, o.mobile, o.mobileSm].some(
      (l) => l?.width || l?.height || l?.fullWidth,
    )
  ) {
    parts.push(`a${selector},span${selector}{display:inline-block}`);
  }
  const laptop = breakpointBlock(selector, o.laptop, preview, `max-width:${LAPTOP_MAX}px`);
  if (laptop) parts.push(laptop);
  const tablet = breakpointBlock(selector, o.tablet, preview, `max-width:${TABLET_MAX}px`);
  if (tablet) parts.push(tablet);
  const mobile = breakpointBlock(selector, o.mobile, preview, `max-width:${MOBILE_MAX}px`);
  if (mobile) parts.push(mobile);
  const mobileSm = breakpointBlock(selector, o.mobileSm, preview, `max-width:${MOBILE_SM_MAX}px`);
  if (mobileSm) parts.push(mobileSm);
  return parts.join("");
}

/** Shared CSS emitter for `__section__` overrides (used identically by SSR and LivePreviewBridge). */
export function sectionStyleCss(
  secKey: string,
  override: ComponentStyleOverride | undefined,
  preview: boolean,
): string {
  if (!override) return "";
  const root = `[data-jp-sec="${secKey}"]`;
  const secSel = `${root} > section`;
  const parts: string[] = [];
  const css = layoutCss(secSel, override, preview);
  if (css) parts.push(css);

  const emitGap = (l: ComponentLayout | undefined, media?: string) => {
    if (!l || !finite(l.gap)) return;
    const g = clamp(l.gap, 0, 200);
    const body = `${root} .jp-flex-col,${root} .row{row-gap:${g}px!important}${root} .jp-extra-slot,${root} .list{margin-top:${g}px!important}`;
    parts.push(media ? `@media (${media}){${body}}` : body);
  };
  emitGap(override.layout);
  emitGap(override.laptop, `max-width:${LAPTOP_MAX}px`);
  emitGap(override.tablet, `max-width:${TABLET_MAX}px`);
  emitGap(override.mobile, `max-width:${MOBILE_MAX}px`);
  emitGap(override.mobileSm, `max-width:${MOBILE_SM_MAX}px`);

  // Ensure background-image framing overrides theme responsive rules with !important.
  const hasPos = override.imagePosX !== undefined || override.imagePosY !== undefined;
  const hasScale = override.imageScale !== undefined && override.imageScale !== 100;
  if (hasPos || hasScale) {
    const bgDecls: string[] = [];
    if (hasPos) {
      bgDecls.push(
        `background-position:${clamp(override.imagePosX ?? 50, 0, 100)}% ${clamp(override.imagePosY ?? 50, 0, 100)}%!important`,
      );
    }
    if (hasScale && override.imageScale) {
      bgDecls.push(`background-size:${clamp(override.imageScale, 50, 250)}%!important`);
    }
    parts.push(
      `${root} > section,${root} > .bannerSlider .bannerSec,${root} > section.ctaSec .align-items-center{${bgDecls.join(";")}}`,
    );
  }

  return parts.join("\n");
}

function hasBackgroundFraming(o: ComponentStyleOverride | undefined): boolean {
  if (!o) return false;
  return (
    o.imagePosX !== undefined ||
    o.imagePosY !== undefined ||
    (o.imageScale !== undefined && o.imageScale !== 100)
  );
}

/** All responsive rules of one section (empty string when no component has any). */
export function sectionResponsiveCss(
  sectionId: string,
  componentStyles: ComponentStylesMap | undefined,
  preview: boolean,
): string {
  if (!componentStyles) return "";
  const rules: string[] = [];
  for (const [objectId, override] of Object.entries(componentStyles)) {
    if (isGroupObjectId(objectId)) {
      if (!hasResponsive(override) && !hasVisualGroupStyle(override)) continue;
      const css = groupStyleCss(safeKey(sectionId), objectId, override, preview);
      if (css) rules.push(css);
      continue;
    }
    if (objectId === "__section__") {
      if (!hasResponsive(override) && !hasBackgroundFraming(override)) continue;
      const css = sectionStyleCss(safeKey(sectionId), override, preview);
      if (css) rules.push(css);
      continue;
    }
    if (!hasResponsive(override) && !hasBackgroundFraming(override)) continue;
    const selector = `[data-jp-r="${responsiveKey(sectionId, objectId)}"]`;
    const css = layoutCss(selector, override, preview);
    if (css) rules.push(css);
    if (hasBackgroundFraming(override)) {
      const bgDecls: string[] = [];
      if (override.imagePosX !== undefined || override.imagePosY !== undefined) {
        bgDecls.push(
          `background-position:${clamp(override.imagePosX ?? 50, 0, 100)}% ${clamp(override.imagePosY ?? 50, 0, 100)}%!important`,
        );
      }
      if (override.imageScale !== undefined && override.imageScale !== 100) {
        bgDecls.push(`background-size:${clamp(override.imageScale, 50, 250)}%!important`);
      }
      if (bgDecls.length) rules.push(`${selector}:not(img){${bgDecls.join(";")}}`);
    }
  }
  return rules.join("\n");
}

/** Gives every component that has responsive values the key its element is tagged with. */
export function withResponsiveKeys<T extends { id: string; componentStyles?: ComponentStylesMap }>(
  section: T,
): T {
  const styles = section.componentStyles;
  if (!styles) return section;
  let changed = false;
  const next: Record<string, KeyedOverride> = {};
  for (const [objectId, override] of Object.entries(styles)) {
    if (hasResponsive(override) || hasBackgroundFraming(override)) {
      next[objectId] = { ...override, _sk: responsiveKey(section.id, objectId) };
      changed = true;
    } else {
      next[objectId] = override;
    }
  }
  return changed ? { ...section, componentStyles: next } : section;
}

/** Small stable hash so a changed stylesheet gets its own `<style href>` identity. */
export function hashCss(css: string): string {
  let h = 5381;
  for (let i = 0; i < css.length; i++) h = ((h << 5) + h + css.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
