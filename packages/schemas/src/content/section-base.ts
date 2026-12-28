import { z } from "zod";
import { safeColor } from "./common";
import {
  customBlockItemSchema,
  customImageFitSchema,
  customImageHeightModeSchema,
  customImageWidthModeSchema,
  customShadowSchema,
} from "./custom-block";

export { safeColor };

export const componentTypographySchema = z.enum([
  "Display",
  "H1",
  "H2",
  "H3",
  "B1",
  "B2",
  "Caption",
]);

export const componentFontWeightSchema = z.enum(["Normal", "Medium", "Semibold", "Bold"]);

export const componentRadiusSchema = z.enum(["None", "MD", "XL", "Full"]);

export const componentAlignSchema = z.enum(["Left", "Center", "Right"]);

export const componentVAlignSchema = z.enum(["Top", "Middle", "Bottom"]);

export const componentLayoutModeSchema = z.enum(["stack", "row", "cols-2", "cols-3", "cols-4"]);

export const componentVariantSchema = z.enum(["Default", "Soft", "Solid", "Outline"]);

/** A CSS length the editor can produce: a number with px, %, vw, vh or rem (no free-form CSS). */
export const componentSize = z
  .string()
  .regex(/^\d{1,4}(?:\.\d{1,2})?(?:px|%|vw|vh|rem)$/, "Use a number with px, %, vw, vh or rem");

/**
 * Size & position of one component on one device class. Every value is numeric (or a validated
 * length), so the website can turn it into real CSS without ever emitting free-form text.
 */
export const componentLayoutSchema = z.object({
  width: componentSize.optional(),
  height: componentSize.optional(),
  /** Stretch component/frame to 100% width on this device (overrides legacy max-width bounds). */
  fullWidth: z.boolean().optional(),
  /** Stack columns into 1 column, keep a single row, or arrange into 2/3/4 columns on this device. */
  layoutMode: componentLayoutModeSchema.optional(),
  /** Per-device horizontal content & text alignment (Left | Center | Right). */
  align: componentAlignSchema.optional(),
  /** Per-device vertical content alignment inside flex/grid frames (Top | Middle | Bottom). */
  vAlign: componentVAlignSchema.optional(),
  fontSize: z.number().min(8).max(200).optional(),
  /** Shift right (+) or left (-) in px, without changing the layout around it. */
  offsetX: z.number().min(-1200).max(1200).optional(),
  /** Shift down (+) or up (-) in px. */
  offsetY: z.number().min(-1200).max(1200).optional(),
  marginTop: z.number().min(-400).max(400).optional(),
  marginBottom: z.number().min(-400).max(400).optional(),
  paddingX: z.number().min(0).max(400).optional(),
  paddingY: z.number().min(0).max(400).optional(),
  /** Vertical/flex gap between child components inside a section or group (px). */
  gap: z.number().min(0).max(200).optional(),
  /** Hide the component on this device class only. */
  hidden: z.boolean().optional(),
});

/** Per-component visual & visibility overrides keyed by component objectId inside a section. */
export const componentStyleOverrideSchema = z.object({
  hidden: z.boolean().optional(),
  typography: componentTypographySchema.optional(),
  fontWeight: componentFontWeightSchema.optional(),
  variant: componentVariantSchema.optional(),
  textColor: safeColor.optional(),
  highlightColor: safeColor.optional(),
  bgColor: safeColor.optional(),
  borderColor: safeColor.optional(),
  radius: componentRadiusSchema.optional(),
  align: componentAlignSchema.optional(),
  /** Image box fit, framing (scale/position) & visual effects for any IMG or background image. */
  imageWidthMode: customImageWidthModeSchema.optional(),
  imageHeightMode: customImageHeightModeSchema.optional(),
  imageHeight: z.number().int().min(24).max(2000).optional(),
  imageFit: customImageFitSchema.optional(),
  imageScale: z.number().int().min(50).max(250).optional(),
  imagePosX: z.number().int().min(0).max(100).optional(),
  imagePosY: z.number().int().min(0).max(100).optional(),
  shadow: customShadowSchema.optional(),
  opacity: z.number().int().min(0).max(100).optional(),
  /** Size & position: applies at every width unless smaller breakpoints override it. */
  layout: componentLayoutSchema.optional(),
  /** Overrides `layout` on small laptops (viewport up to 1280px wide). */
  laptop: componentLayoutSchema.optional(),
  /** Overrides `layout`/`laptop` on tablets (viewport up to 1024px wide). */
  tablet: componentLayoutSchema.optional(),
  /** Overrides larger breakpoints on standard phones (viewport up to 767px wide). */
  mobile: componentLayoutSchema.optional(),
  /** Overrides larger breakpoints on compact phones like iPhone SE (viewport up to 380px wide). */
  mobileSm: componentLayoutSchema.optional(),
});

export const componentStylesSchema = z.record(z.string(), componentStyleOverrideSchema);

/** Shared base fields inherited by every page section (home and inner pages). */
export const sectionBase = {
  id: z.string(),
  hidden: z.boolean().optional(),
  /** Custom versioned template name (e.g. "Impact & ROI Stats v2") when modified from default. */
  templateName: z.string().max(120).optional(),
  componentStyles: componentStylesSchema.optional(),
  /** Additional individual components inserted into this section from the Components drawer. */
  extraItems: z.array(customBlockItemSchema).optional(),
  /** Custom visual order of top-level layers within this section (objectIds / group keys). */
  layerOrder: z.array(z.string()).optional(),
};

export type ComponentTypography = z.infer<typeof componentTypographySchema>;
export type ComponentFontWeight = z.infer<typeof componentFontWeightSchema>;
export type ComponentRadius = z.infer<typeof componentRadiusSchema>;
export type ComponentAlign = z.infer<typeof componentAlignSchema>;
export type ComponentVAlign = z.infer<typeof componentVAlignSchema>;
export type ComponentLayoutMode = z.infer<typeof componentLayoutModeSchema>;
export type ComponentVariant = z.infer<typeof componentVariantSchema>;
export type ComponentLayout = z.infer<typeof componentLayoutSchema>;
export type ComponentStyleOverride = z.infer<typeof componentStyleOverrideSchema>;
export type ComponentStylesMap = z.infer<typeof componentStylesSchema>;
