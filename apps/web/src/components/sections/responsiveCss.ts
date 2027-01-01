import type {
  ComponentLayout,
  ComponentStyleOverride,
  ComponentStylesMap,
  DeviceMarginBucket,
  DeviceMargins,
} from "@jp/schemas";

/**
 * Isolated per-screen size, frame layout, alignment, position & image framing overrides -> real
 * mutually exclusive CSS `@media` queries.
 *
 * Every breakpoint below is strictly disjoint (non-overlapping), so edits saved for one screen
 * (Desktop, Small Laptop, Tablet Landscape, Tablet Portrait, Mobile Landscape, Mobile Portrait,
 * or Small Mobile) remain scoped ONLY to that screen and never leak into any other screen.
 *
 * Pure module: shared by SSR (`SectionRenderer`) and instant live patching (`LivePreviewBridge`).
 */

// Upper limits end in .98: with display scaling a window can be 1366.4px wide, and would fall
// between "up to 1366px" and "from 1367px", losing the page's settings.
export const MEDIA_DESKTOP = "(min-width: 1681px)";
export const MEDIA_MEDIUM = "(min-width: 1481px) and (max-width: 1680.98px)";
export const MEDIA_MACBOOK =
  "(min-width: 1441px) and (max-width: 1480.98px), (min-width: 1367px) and (max-width: 1440.98px) and (min-aspect-ratio: 156/100)";
export const MEDIA_LAPTOP =
  "(min-width: 1025px) and (max-width: 1366.98px) and (min-aspect-ratio: 156/100)";
export const MEDIA_TABLET_LANDSCAPE =
  "(min-width: 744px) and (max-width: 1440.98px) and (orientation: landscape) and (min-height: 501px) and (max-aspect-ratio: 15599/10000)";
export const MEDIA_TABLET =
  "(min-width: 744px) and (max-width: 1050.98px) and (orientation: portrait)";
export const MEDIA_MOBILE_LANDSCAPE =
  "(max-width: 1024.98px) and (orientation: landscape) and (max-height: 500.98px)";
export const MEDIA_MOBILE =
  "(min-width: 381px) and (max-width: 743.98px) and (orientation: portrait)";
export const MEDIA_MOBILE_SM = "(max-width: 380.98px) and (orientation: portrait)";

type LayoutBucketKey =
  | "layout"
  | "medium"
  | "macbook"
  | "laptop"
  | "tabletLandscape"
  | "tablet"
  | "mobileLandscape"
  | "mobile"
  | "mobileSm";

const BREAKPOINT_BUCKETS: readonly { key: LayoutBucketKey; media: string }[] = [
  { key: "layout", media: MEDIA_DESKTOP },
  { key: "medium", media: MEDIA_MEDIUM },
  { key: "macbook", media: MEDIA_MACBOOK },
  { key: "laptop", media: MEDIA_LAPTOP },
  { key: "tabletLandscape", media: MEDIA_TABLET_LANDSCAPE },
  { key: "tablet", media: MEDIA_TABLET },
  { key: "mobileLandscape", media: MEDIA_MOBILE_LANDSCAPE },
  { key: "mobile", media: MEDIA_MOBILE },
  { key: "mobileSm", media: MEDIA_MOBILE_SM },
];

/**
 * The values one screen uses. "Desktop" (`layout`) used to cover every screen from 1367px, so Medium
 * and MacBook start from it: pages saved before those two existed keep their look there. A value set
 * for Medium or MacBook itself wins.
 */
export function bucketLayout(
  o: ComponentStyleOverride,
  key: LayoutBucketKey,
): ComponentLayout | undefined {
  const own = o[key];
  if ((key !== "medium" && key !== "macbook") || !o.layout) return own;
  const set = Object.entries(own ?? {}).filter(([, v]) => v !== undefined);
  return { ...o.layout, ...Object.fromEntries(set) };
}

const SIZE = /^\d{1,4}(?:\.\d{1,2})?(?:px|%|vw|vh|rem)$/;
const SAFE_COLOR = /^(?:#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s%/]+\)|transparent)$/;
const SAFE_FIT = new Set(["cover", "contain", "fill"]);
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
const JUSTIFY_MAP: Record<string, string> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  between: "space-between",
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
  return Boolean(
    o.hidden || o.bgColor || o.borderColor || o.radius || finite(o.borderRadius) || o.align,
  );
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
    selector = `${root} [data-pv-group="row"],${root} .row:first-of-type,${root} .head,${root} .inner,${root} > section > .container > :first-child`;
  } else if (groupKey === "col") {
    selector = `${root} [data-pv-group="col"],${root} .content,${root} .col-lg-6:first-child,${root} .col-lg-7:first-child,${root} .col-md-6:first-child,${root} .left,${root} .copy,${root} .jp-flex-col`;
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
  if (finite(o.borderRadius)) {
    visual.push(`border-radius:${clamp(o.borderRadius, 0, 999)}px!important`);
  } else if (o.radius && RADIUS_MAP[o.radius]) {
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

  // For Text Group, `gap` controls vertical spacing between text elements per isolated screen.
  if (groupKey === "txt") {
    for (const { key, media } of BREAKPOINT_BUCKETS) {
      const l = bucketLayout(o, key);
      if (!l || !finite(l.gap)) continue;
      const g = clamp(l.gap, 0, 200);
      const body = `${root} [data-pv-object="eyebrow"],${root} [data-pv-object="heading"],${root} [data-pv-object="subheading"]{margin-bottom:${g}px!important}`;
      parts.push(`@media ${media}{${body}}`);
    }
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
  if (!o) return false;
  return BREAKPOINT_BUCKETS.some(({ key }) => hasLayoutValues(o[key]));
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
  if (l.widthMode === "fill" || (l.fullWidth && l.widthMode !== "hug" && l.widthMode !== "fixed")) {
    out.push(
      "width:100%!important",
      "max-width:100%!important",
      "flex:1 1 100%!important",
      "margin-left:0!important",
      "margin-right:0!important",
      "box-sizing:border-box!important",
    );
  } else if (l.widthMode === "hug") {
    out.push("width:fit-content!important", "max-width:100%!important", "flex:0 0 auto!important");
  } else if (typeof l.width === "string" && SIZE.test(l.width)) {
    out.push(
      `width:${l.width}!important`,
      "max-width:none!important",
      "flex:0 0 auto!important",
      "box-sizing:border-box!important",
    );
  }
  if (l.heightMode === "fill") {
    out.push(
      "height:100%!important",
      "align-self:stretch!important",
      "box-sizing:border-box!important",
    );
  } else if (l.heightMode === "hug") {
    out.push("height:auto!important", "min-height:0!important");
  } else if (typeof l.height === "string" && SIZE.test(l.height)) {
    out.push(
      `height:${l.height}!important`,
      "min-height:0!important",
      "max-height:none!important",
      "box-sizing:border-box!important",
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
  if (finite(l.marginLeft)) out.push(`margin-left:${clamp(l.marginLeft, -400, 400)}px!important`);
  if (finite(l.marginRight)) {
    out.push(`margin-right:${clamp(l.marginRight, -400, 400)}px!important`);
  }
  const padTop = finite(l.paddingTop) ? l.paddingTop : finite(l.paddingY) ? l.paddingY : undefined;
  const padBottom = finite(l.paddingBottom)
    ? l.paddingBottom
    : finite(l.paddingY)
      ? l.paddingY
      : undefined;
  const padLeft = finite(l.paddingLeft)
    ? l.paddingLeft
    : finite(l.paddingX)
      ? l.paddingX
      : undefined;
  const padRight = finite(l.paddingRight)
    ? l.paddingRight
    : finite(l.paddingX)
      ? l.paddingX
      : undefined;
  if (padTop !== undefined) out.push(`padding-top:${clamp(padTop, 0, 400)}px!important`);
  if (padRight !== undefined) out.push(`padding-right:${clamp(padRight, 0, 400)}px!important`);
  if (padBottom !== undefined) out.push(`padding-bottom:${clamp(padBottom, 0, 400)}px!important`);
  if (padLeft !== undefined) out.push(`padding-left:${clamp(padLeft, 0, 400)}px!important`);
  if (finite(l.gap)) {
    const g = clamp(l.gap, 0, 200);
    out.push(`gap:${g}px!important`);
  }
  if (finite(l.borderRadius)) {
    const r = clamp(l.borderRadius, 0, 999);
    out.push(`border-radius:${r}px!important`);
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

/** Per-screen image fit, focal position & zoom rules (both `<img>` and CSS background layers). */
function imageFrameRules(selector: string, l: ComponentLayout | undefined): string {
  if (!l) return "";
  const hasFit = typeof l.imageFit === "string" && SAFE_FIT.has(l.imageFit);
  const hasPos = finite(l.imagePosX) || finite(l.imagePosY);
  const hasScale = finite(l.imageScale) && l.imageScale !== 100;
  if (!hasFit && !hasPos && !hasScale) return "";

  const posX = finite(l.imagePosX) ? clamp(l.imagePosX, 0, 100) : 50;
  const posY = finite(l.imagePosY) ? clamp(l.imagePosY, 0, 100) : 50;
  const imgDecls: string[] = [];
  if (hasFit && l.imageFit) {
    imgDecls.push(`object-fit:${l.imageFit}!important`);
  } else if (hasPos || hasScale) {
    imgDecls.push("object-fit:cover!important");
  }
  if (hasPos || hasScale) {
    imgDecls.push(
      `object-position:${posX}% ${posY}%!important`,
      `transform-origin:${posX}% ${posY}%!important`,
    );
  }
  if (hasScale && finite(l.imageScale)) {
    const sc = clamp(l.imageScale, 50, 250) / 100;
    imgDecls.push(`transform:scale(${sc})!important`);
  }

  const out: string[] = [];
  if (imgDecls.length) {
    out.push(`${scoped(selector, ":is(img)")}{${imgDecls.join(";")}}`);
  }
  if (hasPos || hasScale) {
    const bgDecls: string[] = [];
    if (hasPos) bgDecls.push(`background-position:${posX}% ${posY}%!important`);
    if (hasScale && finite(l.imageScale)) {
      bgDecls.push(`background-size:${clamp(l.imageScale, 50, 250)}%!important`);
    }
    if (bgDecls.length) {
      out.push(`${scoped(selector, ":not(img)")}{${bgDecls.join(";")}}`);
    }
  }
  return out.join("");
}

/**
 * Extra descendant rules needed for frame-level layout controls (Full Width, Stack/Row/Columns,
 * Horizontal & Vertical Content Alignment, and Bootstrap row gaps) so they work reliably across
 * Bootstrap `.row`/`.col-*`, CSS Grids, Flexboxes, Forms, CTA strips, and Slick Sliders.
 */
function frameRules(selector: string, l: ComponentLayout | undefined): string {
  if (!l) return "";
  const out: string[] = [];

  if (l.fullWidth || l.widthMode === "fill" || l.width === "100%") {
    out.push(
      `${scoped(selector, " .post-single-list")},${scoped(selector, " .botForm")},${scoped(selector, " .container")},${scoped(selector, " .buildTogetherInfo p")}{max-width:100%!important;width:100%!important;margin-left:0!important;margin-right:0!important}`,
    );
  }

  if (typeof l.height === "string" && SIZE.test(l.height) && l.heightMode !== "hug") {
    out.push(
      `${scoped(selector, " > img")},${scoped(selector, " .featuredServImg > img")}{height:100%!important;width:100%!important;object-fit:cover!important}`,
    );
  }

  if (l.layoutMode === "stack") {
    out.push(
      `${selector}{display:flex!important;flex-direction:column!important;grid-template-columns:minmax(0,1fr)!important}`,
      `${scoped(selector, " .row")},${scoped(selector, " .jp-cta-content")},${scoped(selector, " .jp-contact-grid")},${scoped(selector, " .jp-botform-grid")}{display:flex!important;flex-direction:column!important;flex-wrap:nowrap!important}`,
      `${scoped(selector, ' .row > [class*="col-"]')},${scoped(selector, ' > [class*="col-"]')}{flex:0 0 100%!important;max-width:100%!important;width:100%!important;margin-left:0!important;margin-right:0!important}`,
      `${scoped(selector, " .pl-0")}{padding-left:15px!important}`,
      `${scoped(selector, " .botForm")}{margin-left:0!important;margin-top:20px!important}`,
      `${scoped(selector, ' [class*="__grid"]')},${scoped(selector, ' [class*="__cards"]')},${scoped(selector, ' [class*="__top"]')},${scoped(selector, " .jp-svc-benefits")},${scoped(selector, " .jp-cb-layout")}{grid-template-columns:minmax(0,1fr)!important}`,
      `${scoped(selector, " .slick-slider")},${selector}.slick-slider{--sts:1!important}`,
    );
  } else if (l.layoutMode === "row") {
    out.push(
      `${selector}{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important}`,
      `${scoped(selector, " .row")},${scoped(selector, " .jp-cta-content")},${scoped(selector, " .jp-contact-grid")},${scoped(selector, " .jp-botform-grid")}{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important}`,
    );
  } else if (l.layoutMode === "cols-2" || l.layoutMode === "cols-3" || l.layoutMode === "cols-4") {
    const n = l.layoutMode === "cols-2" ? 2 : l.layoutMode === "cols-3" ? 3 : 4;
    const pct = (100 / n).toFixed(4);
    out.push(
      `${selector}{display:grid!important;grid-template-columns:repeat(${n},minmax(0,1fr))!important}`,
      `${scoped(selector, " .row")}{display:flex!important;flex-direction:row!important;flex-wrap:wrap!important}`,
      `${scoped(selector, ' .row > [class*="col-"]')},${scoped(selector, ' > [class*="col-"]')}{flex:0 0 ${pct}%!important;max-width:${pct}%!important;width:${pct}%!important}`,
      `${scoped(selector, " .jp-contact-grid")},${scoped(selector, " .jp-botform-grid")},${scoped(selector, ' [class*="__grid"]')},${scoped(selector, ' [class*="__cards"]')},${scoped(selector, " .jp-svc-benefits")},${scoped(selector, " .jp-cb-layout")}{display:grid!important;grid-template-columns:repeat(${n},minmax(0,1fr))!important}`,
      `${scoped(selector, " .slick-slider")},${selector}.slick-slider{--sts:${n}!important}`,
    );
  }

  if (l.align && ALIGN_MAP[l.align]) {
    out.push(alignRules(selector, l.align));
  }

  if (l.vAlign && VALIGN_MAP[l.vAlign]) {
    const v = VALIGN_MAP[l.vAlign];
    out.push(
      `${selector},${scoped(selector, " > .row")},${scoped(selector, " .align-items-center")},${scoped(selector, " .jp-cta-content")}{align-items:${v}!important;align-content:${v}!important;align-self:${v}!important}`,
    );
  }

  if (l.justify && JUSTIFY_MAP[l.justify]) {
    const j = JUSTIFY_MAP[l.justify];
    out.push(
      `${selector},${scoped(selector, " > .row")},${scoped(selector, " .jp-cta-content")},${scoped(selector, " .jp-botform-submit")},${scoped(selector, " .submit")}{justify-content:${j}!important}`,
    );
  }

  if (finite(l.gap)) {
    const g = clamp(l.gap, 0, 200);
    out.push(
      `${selector},${scoped(selector, " .row")},${scoped(selector, " .jp-cta-content")},${scoped(selector, " .jp-contact-grid")},${scoped(selector, " .jp-botform-grid")},${scoped(selector, " .jp-flex-col")}{gap:${g}px!important;column-gap:${g}px!important;row-gap:${g}px!important}`,
    );
  }

  if (finite(l.borderRadius)) {
    // Let cards with child .boxImg / .boxImg img clip cleanly to the card's custom corner radius
    // (including 0px square corners overriding legacy 10px top-corner radii).
    out.push(
      `${scoped(selector, " > .boxImg")},${scoped(selector, " > .boxImg img")}{border-radius:0!important}`,
    );
  }

  return out.join("");
}

/** Text blocks the theme keeps narrower than the screen (e.g. .globelInfo: 310px on phones). */
const NARROW_TEXT_BLOCKS =
  ".globelInfo,.servBanInfo,.focusedInfo,.focusedInfo h2,.formInfo,.challengeInfo,.jp-svc-hero__copy,.jp-cat-hero__copy";
const PHONE_MEDIA = new Set([MEDIA_MOBILE_LANDSCAPE, MEDIA_MOBILE, MEDIA_MOBILE_SM]);

/**
 * "Full width" on phones: 100% of a narrow text block is still narrow, so the block around the
 * component opens up too. Phones only: on wide screens the limit keeps lines readable.
 */
function openTextBlockRule(selector: string, l: ComponentLayout | undefined, media: string) {
  if (!l || !PHONE_MEDIA.has(media)) return "";
  const isFull = l.widthMode ? l.widthMode === "fill" : l.fullWidth || l.width === "100%";
  if (!isFull) return "";
  return `:is(${NARROW_TEXT_BLOCKS}):has(${selector}){max-width:none!important;width:100%!important}`;
}

/** Per-screen image overlay controls (solid tint, directional gradient, radial vignette, or none). */
function overlayRules(selector: string, l: ComponentLayout | undefined): string {
  if (!l) return "";
  const hasOverlay = Boolean(
    l.overlayType ||
    l.overlayColor ||
    l.overlayColor2 ||
    finite(l.overlayOpacity) ||
    finite(l.overlayAngle) ||
    finite(l.overlayCoverage),
  );
  if (!hasOverlay) return "";

  if (l.overlayType === "none") {
    return `${selector}{background:none!important;opacity:0!important}`;
  }

  const mode = l.overlayType ?? "gradient";
  const c1 = l.overlayColor && SAFE_COLOR.test(l.overlayColor) ? l.overlayColor : "#000000";
  const c2 = l.overlayColor2 && SAFE_COLOR.test(l.overlayColor2) ? l.overlayColor2 : "transparent";
  const op = finite(l.overlayOpacity)
    ? (clamp(l.overlayOpacity, 0, 100) / 100).toFixed(2)
    : mode === "solid"
      ? "0.55"
      : "0.85";

  if (mode === "solid") {
    return `${selector}{background:${c1}!important;opacity:${op}!important}`;
  }

  const cov = finite(l.overlayCoverage) ? clamp(l.overlayCoverage, 10, 100) : 70;
  if (mode === "radial") {
    const innerStop = Math.max(0, 100 - cov);
    return `${selector}{background:radial-gradient(circle at center,${c2} ${innerStop}%,${c1} 100%)!important;opacity:${op}!important}`;
  }

  const angle = finite(l.overlayAngle) ? clamp(l.overlayAngle, 0, 360) : 90;
  const solidEnd = Math.round(cov * 0.25);
  const bg =
    l.overlayColor2 && SAFE_COLOR.test(l.overlayColor2)
      ? `linear-gradient(${angle}deg,${c1} 0%,${c2} ${cov}%)`
      : `linear-gradient(${angle}deg,${c1} 0%,${c1} ${solidEnd}%,transparent ${cov}%)`;
  return `${selector}{background:${bg}!important;opacity:${op}!important}`;
}

function breakpointBlock(
  selector: string,
  l: ComponentLayout | undefined,
  preview: boolean,
  media: string,
): string {
  const decls = declarations(l, preview);
  const extra = frameRules(selector, l);
  const imgCss = imageFrameRules(selector, l);
  const ovCss = overlayRules(selector, l);
  const inlineBlock =
    l?.width || l?.height || l?.fullWidth || l?.widthMode || l?.heightMode || l?.align || l?.vAlign
      ? `a${selector},span${selector}{display:inline-flex;align-items:center;justify-content:center}`
      : "";
  const openCss = openTextBlockRule(selector, l, media);
  const inner = `${openCss}${inlineBlock}${decls.length ? `${selector}{${decls.join(";")}}` : ""}${extra}${imgCss}${ovCss}`;
  if (!inner) return "";
  return `@media ${media}{${inner}}`;
}

/**
 * Global visual rules + isolated CSS across all 9 mutually exclusive breakpoints for one component,
 * or "" when nothing is set. Zero cascading between screens for layout/size/position.
 */
export function layoutCss(
  selector: string,
  o: ComponentStyleOverride | undefined,
  preview: boolean,
): string {
  if (!o) return "";
  const parts: string[] = [];
  if (finite(o.borderRadius)) {
    const r = clamp(o.borderRadius, 0, 999);
    parts.push(
      `${selector}{border-radius:${r}px!important}`,
      `${scoped(selector, " > .boxImg")},${scoped(selector, " > .boxImg img")}{border-radius:0!important}`,
    );
  }
  for (const { key, media } of BREAKPOINT_BUCKETS) {
    const block = breakpointBlock(selector, bucketLayout(o, key), preview, media);
    if (block) parts.push(block);
  }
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
  const bgSel = `${root} > section,${root} > .bannerSlider .bannerSec,${root} > section.ctaSec .align-items-center`;
  const parts: string[] = [];

  // Legacy base background-image framing (falls underneath any per-breakpoint override).
  const hasLegacyPos = override.imagePosX !== undefined || override.imagePosY !== undefined;
  const hasLegacyScale = override.imageScale !== undefined && override.imageScale !== 100;
  if (hasLegacyPos || hasLegacyScale) {
    const bgDecls: string[] = [];
    if (hasLegacyPos) {
      bgDecls.push(
        `background-position:${clamp(override.imagePosX ?? 50, 0, 100)}% ${clamp(override.imagePosY ?? 50, 0, 100)}%!important`,
      );
    }
    if (hasLegacyScale && override.imageScale) {
      bgDecls.push(`background-size:${clamp(override.imageScale, 50, 250)}%!important`);
    }
    if (bgDecls.length) parts.push(`${bgSel}{${bgDecls.join(";")}}`);
  }

  const css = layoutCss(secSel, override, preview);
  if (css) parts.push(css);

  for (const { key, media } of BREAKPOINT_BUCKETS) {
    const l = bucketLayout(override, key);
    if (!l) continue;
    const inner: string[] = [];
    if (finite(l.gap)) {
      const g = clamp(l.gap, 0, 200);
      inner.push(
        `${root} .jp-flex-col,${root} .row{row-gap:${g}px!important}`,
        `${root} .jp-extra-slot,${root} .list{margin-top:${g}px!important}`,
      );
    }
    const hasPos = finite(l.imagePosX) || finite(l.imagePosY);
    const hasScale = finite(l.imageScale) && l.imageScale !== 100;
    if (hasPos || hasScale) {
      const bgDecls: string[] = [];
      if (hasPos) {
        bgDecls.push(
          `background-position:${clamp(l.imagePosX ?? 50, 0, 100)}% ${clamp(l.imagePosY ?? 50, 0, 100)}%!important`,
        );
      }
      if (hasScale && finite(l.imageScale)) {
        bgDecls.push(`background-size:${clamp(l.imageScale, 50, 250)}%!important`);
      }
      if (bgDecls.length) inner.push(`${bgSel}{${bgDecls.join(";")}}`);
    }
    if (inner.length) parts.push(`@media ${media}{${inner.join("")}}`);
  }

  return parts.join("\n");
}

function hasBackgroundFraming(o: ComponentStyleOverride | undefined): boolean {
  if (!o) return false;
  return (
    finite(o.borderRadius) ||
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
    const css = layoutCss(selector, override, preview);
    if (css) rules.push(css);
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

type MarginBucketKey = keyof DeviceMargins;

const MARGIN_BUCKETS: readonly { key: MarginBucketKey; media: string }[] = [
  { key: "desktop", media: MEDIA_DESKTOP },
  { key: "medium", media: MEDIA_MEDIUM },
  { key: "macbook", media: MEDIA_MACBOOK },
  { key: "laptop", media: MEDIA_LAPTOP },
  { key: "tabletLandscape", media: MEDIA_TABLET_LANDSCAPE },
  { key: "tablet", media: MEDIA_TABLET },
  { key: "mobileLandscape", media: MEDIA_MOBILE_LANDSCAPE },
  { key: "mobile", media: MEDIA_MOBILE },
  { key: "mobileSm", media: MEDIA_MOBILE_SM },
];

function marginBucketDecls(bucket: DeviceMarginBucket | undefined): string[] {
  if (!bucket) return [];
  const marginX = finite(bucket.marginX) ? bucket.marginX : undefined;
  const marginLeft = finite(bucket.marginLeft) ? bucket.marginLeft : marginX;
  const marginRight = finite(bucket.marginRight) ? bucket.marginRight : marginX;
  const maxWidth = finite(bucket.maxWidth) ? bucket.maxWidth : undefined;
  if (marginLeft === undefined && marginRight === undefined && maxWidth === undefined) return [];

  const decls: string[] = [];
  if (marginLeft !== undefined || marginRight !== undefined) {
    const ml = marginLeft !== undefined ? clamp(marginLeft, 0, 320) : undefined;
    const mr = marginRight !== undefined ? clamp(marginRight, 0, 320) : undefined;
    if (ml !== undefined) decls.push(`padding-left:${ml}px!important`);
    if (mr !== undefined) decls.push(`padding-right:${mr}px!important`);
    decls.push("width:100%!important");
    if (maxWidth !== undefined) {
      const mw = clamp(maxWidth, 320, 3840);
      // `.container` uses border-box sizing, so outer max-width = inner content maxWidth + left + right margins.
      decls.push(`max-width:${mw + (ml ?? 0) + (mr ?? 0)}px!important`);
    } else {
      decls.push("max-width:100%!important");
    }
  } else if (maxWidth !== undefined) {
    const mw = clamp(maxWidth, 320, 3840);
    decls.push(`max-width:${mw}px!important`, "width:100%!important");
  }
  return decls;
}

/**
 * Emits mutually exclusive per-screen CSS rules for overall container margins & max content width.
 * Applies cleanly to Header, Footer, and page `<main>` containers so the entire page aligns
 * edge-to-edge for that specific screen bucket only.
 */
export function deviceMarginsCss(
  margins: DeviceMargins | undefined,
  _scope: "site" | "page",
): string {
  if (!margins) return "";
  const selector =
    "header .container,footer .container,main .container,.borAccordianSec .container,.aboutGallerySec .container";

  const blocks: string[] = [];
  for (const { key, media } of MARGIN_BUCKETS) {
    const decls = marginBucketDecls(margins[key]);
    if (decls.length > 0) {
      blocks.push(`@media ${media}{${selector}{${decls.join(";")}}}`);
    }
  }
  return blocks.join("\n");
}
