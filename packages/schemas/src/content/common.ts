import { z } from "zod";

/**
 * Text that may span lines. A "\n" renders as <br> (the theme breaks headings with <br>).
 * No HTML is ever rendered from content: this keeps CMS content XSS-safe.
 */
export const multiline = z.string().meta({ multiline: true }); // the admin shows a textarea

/**
 * A link target: site path, in-page anchor, http(s), mailto: or tel:. Anything else (javascript:,
 * data:, ...) is refused, so an editor account cannot be used to plant script links.
 */
export const safeHref = z
  .string()
  .max(2000)
  .regex(
    /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i,
    "Must start with /, #, https://, mailto: or tel:",
  );

/** An image or file URL: a site path ("/uploads/...", "/media/...") or https. */
export const safeSrc = z
  .string()
  .min(1)
  .max(2000)
  .regex(/^(\/(?!\/)|https:\/\/)[^\s"()\\<>]*$/i, "Must be a site path or https:// URL");

/**
 * Validated CSS color value for per-component style overrides and library icons. Accepts empty
 * string (cleared), `transparent`, hex (#RGB, #RGBA, #RRGGBB, #RRGGBBAA), or rgb()/rgba() —
 * blocking arbitrary CSS payloads (quotes, semicolons, url(), etc.).
 */
export const safeColor = z
  .string()
  .max(64)
  .regex(
    /^(?:|transparent|#[0-9a-f]{3,4}|#[0-9a-f]{6}|#[0-9a-f]{8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\))$/i,
    "Must be a hex, rgb/rgba, or transparent color",
  );

/** An image file with its intrinsic size (needed for responsive srcsets without layout shift). */
export const imageSchema = z.object({
  src: safeSrc,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  alt: z.string().optional(),
  /** Outline/stroke color for Lucide React library icons (`/lucide/*.svg`). */
  iconColor: safeColor.optional(),
  /** Background color for Lucide React library icons (`/lucide/*.svg`). */
  iconBgColor: safeColor.optional(),
});

export const linkSchema = z.object({
  label: z.string(),
  href: safeHref,
});

export type ImageAsset = z.infer<typeof imageSchema>;
export type Link = z.infer<typeof linkSchema>;
