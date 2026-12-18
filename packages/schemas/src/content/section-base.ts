import { z } from "zod";

/**
 * Validated CSS color value for per-component style overrides. Accepts empty string (cleared),
 * `transparent`, hex (#RGB, #RGBA, #RRGGBB, #RRGGBBAA), or rgb()/rgba() — blocking arbitrary
 * CSS payloads (quotes, semicolons, url(), etc.).
 */
export const safeColor = z
  .string()
  .max(64)
  .regex(
    /^(?:|transparent|#[0-9a-f]{3,4}|#[0-9a-f]{6}|#[0-9a-f]{8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\))$/i,
    "Must be a hex, rgb/rgba, or transparent color",
  );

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

export const componentVariantSchema = z.enum(["Default", "Soft", "Solid", "Outline"]);

/** A CSS length the editor can produce: a number with px, %, vw or rem (no free-form CSS). */
export const componentSize = z
  .string()
  .regex(/^\d{1,4}(?:\.\d{1,2})?(?:px|%|vw|rem)$/, "Use a number with px, %, vw or rem");

/**
 * Size & position of one component on one device class. Every value is numeric (or a validated
 * length), so the website can turn it into real CSS without ever emitting free-form text.
 */
export const componentLayoutSchema = z.object({
  width: componentSize.optional(),
  fontSize: z.number().min(8).max(200).optional(),
  /** Shift right (+) or left (-) in px, without changing the layout around it. */
  offsetX: z.number().min(-1200).max(1200).optional(),
  /** Shift down (+) or up (-) in px. */
  offsetY: z.number().min(-1200).max(1200).optional(),
  marginTop: z.number().min(-400).max(400).optional(),
  marginBottom: z.number().min(-400).max(400).optional(),
  paddingX: z.number().min(0).max(400).optional(),
  paddingY: z.number().min(0).max(400).optional(),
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
  /** Size & position: applies at every width unless tablet / mobile override it. */
  layout: componentLayoutSchema.optional(),
  /** Overrides `layout` on tablets (viewport up to 1024px wide). */
  tablet: componentLayoutSchema.optional(),
  /** Overrides `layout` and `tablet` on phones (viewport up to 767px wide). */
  mobile: componentLayoutSchema.optional(),
});

export const componentStylesSchema = z.record(z.string(), componentStyleOverrideSchema);

/** Shared base fields inherited by every page section (home and inner pages). */
export const sectionBase = {
  id: z.string(),
  hidden: z.boolean().optional(),
  componentStyles: componentStylesSchema.optional(),
};

export type ComponentTypography = z.infer<typeof componentTypographySchema>;
export type ComponentFontWeight = z.infer<typeof componentFontWeightSchema>;
export type ComponentRadius = z.infer<typeof componentRadiusSchema>;
export type ComponentAlign = z.infer<typeof componentAlignSchema>;
export type ComponentVariant = z.infer<typeof componentVariantSchema>;
export type ComponentLayout = z.infer<typeof componentLayoutSchema>;
export type ComponentStyleOverride = z.infer<typeof componentStyleOverrideSchema>;
export type ComponentStylesMap = z.infer<typeof componentStylesSchema>;
