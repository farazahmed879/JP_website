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

/** An image file with its intrinsic size (needed for responsive srcsets without layout shift). */
export const imageSchema = z.object({
  src: safeSrc,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  alt: z.string().optional(),
});

export const linkSchema = z.object({
  label: z.string(),
  href: safeHref,
});

export type ImageAsset = z.infer<typeof imageSchema>;
export type Link = z.infer<typeof linkSchema>;
