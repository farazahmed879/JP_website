import { z } from "zod";
import { sectionSchema } from "./sections";

export const seoSchema = z.object({
  title: z.string(),
  description: z.string(),
  ogImage: z.string().optional(),
});

export const pageSchema = z.object({
  /** URL path without leading slash; "" is the home page. */
  slug: z.string(),
  seo: seoSchema,
  /** Classes the theme expects on an ancestor (WordPress put these on <body>). */
  wrapperClass: z.string().optional(),
  sections: z.array(sectionSchema),
});

export type Page = z.infer<typeof pageSchema>;
export type Seo = z.infer<typeof seoSchema>;
