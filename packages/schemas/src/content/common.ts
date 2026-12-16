import { z } from "zod";

/**
 * Text that may span lines. A "\n" renders as <br> (the theme breaks headings with <br>).
 * No HTML is ever rendered from content: this keeps CMS content XSS-safe.
 */
export const multiline = z.string();

/** An image file with its intrinsic size (needed for responsive srcsets without layout shift). */
export const imageSchema = z.object({
  src: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  alt: z.string().optional(),
});

export const linkSchema = z.object({
  label: z.string(),
  href: z.string(),
});

export type ImageAsset = z.infer<typeof imageSchema>;
export type Link = z.infer<typeof linkSchema>;
