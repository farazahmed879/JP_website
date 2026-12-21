import type { ComponentLayout, ComponentStyleOverride, ComponentStylesMap } from "@jp/schemas";

/**
 * Per-device size & position overrides -> real CSS media queries.
 *
 * `layout` applies at every width, `tablet` up to 1024px and `mobile` up to 767px (later rules win,
 * so mobile > tablet > desktop). Every value is a number or a validated length (see
 * `componentLayoutSchema`), and is checked again here, so no free-form text reaches the stylesheet.
 * Pure module: used by the server renderer (SectionRenderer) and by the live-preview bridge.
 */

export const TABLET_MAX = 1024;
export const MOBILE_MAX = 767;

const SIZE = /^\d{1,4}(?:\.\d{1,2})?(?:px|%|vw|rem)$/;
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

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
    !!o && (hasLayoutValues(o.layout) || hasLayoutValues(o.tablet) || hasLayoutValues(o.mobile))
  );
}

function declarations(l: ComponentLayout | undefined, preview: boolean): string[] {
  if (!l) return [];
  const out: string[] = [];
  if (typeof l.width === "string" && SIZE.test(l.width)) {
    out.push(`width:${l.width}!important`, "box-sizing:border-box");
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

/** CSS (base + tablet + mobile rules) for one component, or "" when nothing is set. */
export function layoutCss(
  selector: string,
  o: ComponentStyleOverride | undefined,
  preview: boolean,
): string {
  if (!o) return "";
  const base = declarations(o.layout, preview);
  const tablet = declarations(o.tablet, preview);
  const mobile = declarations(o.mobile, preview);
  const parts: string[] = [];
  if (base.length) parts.push(`${selector}{${base.join(";")}}`);
  // A width has no effect on plain inline links / spans: make them behave like a button.
  if ([o.layout, o.tablet, o.mobile].some((l) => l?.width)) {
    parts.push(`a${selector},span${selector}{display:inline-block}`);
  }
  if (tablet.length) {
    parts.push(`@media (max-width:${TABLET_MAX}px){${selector}{${tablet.join(";")}}}`);
  }
  if (mobile.length) {
    parts.push(`@media (max-width:${MOBILE_MAX}px){${selector}{${mobile.join(";")}}}`);
  }
  return parts.join("");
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
    if (!hasResponsive(override)) continue;
    if (objectId === "__section__") {
      const secSel = `[data-jp-sec="${safeKey(sectionId)}"] > section`;
      const css = layoutCss(secSel, override, preview);
      if (css) rules.push(css);
      const emitGap = (l: ComponentLayout | undefined, media?: string) => {
        if (!l || !finite(l.gap)) return;
        const g = clamp(l.gap, 0, 200);
        const root = `[data-jp-sec="${safeKey(sectionId)}"]`;
        const body = `${root} .jp-flex-col,${root} .row{row-gap:${g}px!important}${root} .jp-extra-slot,${root} .list{margin-top:${g}px!important}`;
        rules.push(media ? `@media (${media}){${body}}` : body);
      };
      emitGap(override.layout);
      emitGap(override.tablet, `max-width:${TABLET_MAX}px`);
      emitGap(override.mobile, `max-width:${MOBILE_MAX}px`);
      continue;
    }
    const selector = `[data-jp-r="${responsiveKey(sectionId, objectId)}"]`;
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
    if (hasResponsive(override)) {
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
