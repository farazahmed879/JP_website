import type {
  ComponentAlign,
  ComponentFontWeight,
  ComponentRadius,
  ComponentStyleOverride,
  ComponentStylesMap,
  ComponentTypography,
  ComponentVariant,
} from "@jp/schemas";
import type { CSSProperties } from "react";
import { cx } from "@/lib/cx";
import type { KeyedOverride } from "./responsiveCss";

type CustomPropStyle = CSSProperties & Record<`--${string}`, string>;

export type ResolvedComponentStyle = {
  hidden: boolean;
  style: CSSProperties;
  className: string;
  /** Set when the component has per-device size/position values (matches the `<style>` rules). */
  responsiveKey?: string;
};

export type InspectableElementProps = {
  className?: string;
  style?: CSSProperties;
  /** Editor-only (live preview): which object a click selects. Absent on the public site. */
  "data-pv-object"?: string;
  "data-pv-label"?: string;
  "data-pv-hidden"?: "true";
  "data-jp-r"?: string;
};

export type InspectableBinding = {
  /** True when the element must be omitted completely (hidden on public SSR). */
  omit: boolean;
  /** True when the element is marked hidden in section.componentStyles. */
  hidden: boolean;
  /** Props to spread onto the target element (className, style; data-pv-* only in preview). */
  props: InspectableElementProps;
};

const TYPOGRAPHY_CLASS: Record<ComponentTypography, string> = {
  Display: "jp-cs-typo-display",
  H1: "jp-cs-typo-h1",
  H2: "jp-cs-typo-h2",
  H3: "jp-cs-typo-h3",
  B1: "jp-cs-typo-b1",
  B2: "jp-cs-typo-b2",
  Caption: "jp-cs-typo-caption",
};

const FONT_WEIGHT_CLASS: Record<ComponentFontWeight, string> = {
  Normal: "jp-cs-fw-normal",
  Medium: "jp-cs-fw-medium",
  Semibold: "jp-cs-fw-semibold",
  Bold: "jp-cs-fw-bold",
};

const FONT_WEIGHT_VALUE: Record<ComponentFontWeight, number> = {
  Normal: 400,
  Medium: 500,
  Semibold: 600,
  Bold: 700,
};

const RADIUS_CLASS: Record<ComponentRadius, string> = {
  None: "jp-cs-radius-none",
  MD: "jp-cs-radius-md",
  XL: "jp-cs-radius-xl",
  Full: "jp-cs-radius-full",
};

const RADIUS_VALUE: Record<ComponentRadius, string> = {
  None: "0px",
  MD: "8px",
  XL: "16px",
  Full: "9999px",
};

const ALIGN_CLASS: Record<ComponentAlign, string> = {
  Left: "jp-cs-align-left",
  Center: "jp-cs-align-center",
  Right: "jp-cs-align-right",
};

const ALIGN_VALUE: Record<ComponentAlign, CSSProperties["textAlign"]> = {
  Left: "left",
  Center: "center",
  Right: "right",
};

const VARIANT_CLASS: Record<ComponentVariant, string> = {
  Default: "",
  Soft: "jp-cs-var-soft",
  Solid: "jp-cs-var-solid",
  Outline: "jp-cs-var-outline",
};

const EMPTY_RESULT: ResolvedComponentStyle = {
  hidden: false,
  style: {},
  className: "",
};

/**
 * Resolves per-component style and visibility overrides stored in `section.componentStyles`
 * for a given `objectId`. Combines CSP-safe React inline styles (including CSS custom properties
 * for colors) with semantic `.jp-cs-*` classes defined in `site/additions.css`.
 */
export function resolveComponentStyle(
  componentStyles: ComponentStylesMap | undefined,
  objectId: string,
): ResolvedComponentStyle {
  const override: ComponentStyleOverride | undefined = componentStyles?.[objectId];
  if (!override) return EMPTY_RESULT;

  const classes: string[] = [];
  const style: CustomPropStyle = {};

  if (override.typography) {
    classes.push(TYPOGRAPHY_CLASS[override.typography]);
  }
  if (override.fontWeight) {
    classes.push(FONT_WEIGHT_CLASS[override.fontWeight]);
    style.fontWeight = FONT_WEIGHT_VALUE[override.fontWeight];
  }
  if (typeof override.borderRadius === "number" && Number.isFinite(override.borderRadius)) {
    style.borderRadius = `${Math.min(999, Math.max(0, override.borderRadius))}px`;
  } else if (override.radius) {
    classes.push(RADIUS_CLASS[override.radius]);
    style.borderRadius = RADIUS_VALUE[override.radius];
  }
  if (override.align) {
    classes.push(ALIGN_CLASS[override.align]);
    style.textAlign = ALIGN_VALUE[override.align];
  }
  if (override.variant && VARIANT_CLASS[override.variant]) {
    classes.push(VARIANT_CLASS[override.variant]);
  }
  if (override.textColor) {
    style.color = override.textColor;
    style["--jp-cs-color"] = override.textColor;
    classes.push("jp-cs-color");
  }
  if (override.highlightColor) {
    style["--jp-cs-highlight"] = override.highlightColor;
    classes.push("jp-cs-hl");
  }
  if (override.bgColor) {
    style.backgroundColor = override.bgColor;
    style["--jp-cs-bg"] = override.bgColor;
    classes.push("jp-cs-bg");
  }
  if (override.borderColor) {
    style.borderColor = override.borderColor;
    style["--jp-cs-border"] = override.borderColor;
    classes.push("jp-cs-border");
  }
  if (override.imageWidthMode === "fill") {
    style.width = "100%";
  } else if (override.imageWidthMode === "hug") {
    style.width = "auto";
  }
  if (override.imageHeightMode === "fixed" && override.imageHeight) {
    style.height = `${override.imageHeight}px`;
  } else if (override.imageHeightMode === "hug") {
    style.height = "auto";
  }
  if (override.imageFit) {
    style.objectFit = override.imageFit;
  }
  const hasPos = override.imagePosX !== undefined || override.imagePosY !== undefined;
  const hasScale = override.imageScale !== undefined && override.imageScale !== 100;
  if (hasPos || hasScale) {
    const posX = override.imagePosX ?? 50;
    const posY = override.imagePosY ?? 50;
    if (!override.imageFit) {
      style.objectFit = "cover";
    }
    style.objectPosition = `${posX}% ${posY}%`;
    style.transformOrigin = `${posX}% ${posY}%`;
    if (hasScale && override.imageScale) {
      style.transform = `scale(${override.imageScale / 100})`;
    }
  }
  if (override.shadow && override.shadow !== "none") {
    classes.push(`jp-cb-shadow-${override.shadow}`);
  }
  if (override.opacity !== undefined && override.opacity < 100) {
    style.opacity = override.opacity / 100;
  }

  return {
    hidden: Boolean(override.hidden),
    style,
    className: cx(...classes),
    responsiveKey: (override as KeyedOverride)._sk,
  };
}

/**
 * Resolves background-image focal position & scale overrides for sections that render their
 * artwork via CSS `backgroundImage` (PageBanner, FocusBanner, ProductBanner, Cta, JoinTeam, HeroSlider).
 */
export function resolveBackgroundImageFraming(
  componentStyles: ComponentStylesMap | undefined,
  objectId = "__section__",
): CSSProperties {
  const override = componentStyles?.[objectId];
  if (!override) return {};
  const style: CSSProperties = {};
  const hasPos = override.imagePosX !== undefined || override.imagePosY !== undefined;
  const hasScale = override.imageScale !== undefined && override.imageScale !== 100;
  if (hasPos) {
    style.backgroundPosition = `${override.imagePosX ?? 50}% ${override.imagePosY ?? 50}%`;
  }
  if (hasScale && override.imageScale) {
    style.backgroundSize = `${override.imageScale}%`;
  }
  return style;
}

/** Returns CSS flex `order` when `layerOrder` specifies a custom position for `id`. */
export function layerOrderStyle(
  layerOrder: readonly string[] | undefined,
  id: string,
  fallbackIndex: number,
): CSSProperties | undefined {
  if (!layerOrder || layerOrder.length === 0) return undefined;
  const idx = layerOrder.indexOf(id);
  return { order: idx >= 0 ? idx : layerOrder.length + fallbackIndex };
}

/**
 * Convenience wrapper around `resolveComponentStyle` for section elements:
 * - On public SSR (`preview = false`), returns `omit: true` when hidden so the element is not rendered.
 * - On `/admin/live-preview/*` (`preview = true`), keeps hidden elements rendered with `jp-pv-hidden`
 *   and `data-pv-hidden="true"` so editors can still click and re-enable them.
 */
export function inspectable(
  componentStyles: ComponentStylesMap | undefined,
  objectId: string,
  label: string,
  preview = false,
  base?: { className?: string; style?: CSSProperties },
): InspectableBinding {
  const resolved = resolveComponentStyle(componentStyles, objectId);
  const omit = resolved.hidden && !preview;
  const className = cx(
    base?.className,
    resolved.className,
    preview && resolved.hidden && "jp-pv-hidden",
  );
  const hasResolvedStyle = Object.keys(resolved.style).length > 0;
  const style = base?.style || hasResolvedStyle ? { ...base?.style, ...resolved.style } : undefined;

  return {
    omit,
    hidden: resolved.hidden,
    props: {
      // Editor markers ship only to the live preview, never to visitors.
      ...(preview ? { "data-pv-object": objectId, "data-pv-label": label } : {}),
      ...(preview && resolved.hidden ? { "data-pv-hidden": "true" as const } : {}),
      ...(resolved.responsiveKey ? { "data-jp-r": resolved.responsiveKey } : {}),
      ...(className ? { className } : {}),
      ...(style ? { style } : {}),
    },
  };
}
