import { z } from "zod";
import { safeSrc } from "./common";
import { sectionSchema } from "./sections";

export const seoSchema = z.object({
  title: z.string(),
  description: z.string(),
  ogImage: safeSrc.optional(),
});

export const pageSchema = z.object({
  /** URL path without leading slash; "" is the home page. */
  slug: z.string(),
  seo: seoSchema,
  /** Classes the theme expects on an ancestor (WordPress put these on <body>). */
  wrapperClass: z.string().optional(),
  sections: z.array(sectionSchema),
});

/** "" (home) or lowercase path segments: "services", "products/idc-adaptor". */
export const slugSchema = z
  .string()
  .max(200)
  .regex(/^$|^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/, "Invalid page path");

/** What the admin edits: a page without its slug (the slug is the page identity). */
export const pageContentSchema = pageSchema.omit({ slug: true });

export type PageContent = z.infer<typeof pageContentSchema>;
export type Page = z.infer<typeof pageSchema>;
export type Seo = z.infer<typeof seoSchema>;
