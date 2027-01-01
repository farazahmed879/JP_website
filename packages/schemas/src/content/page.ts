import { z } from "zod";
import { safeSrc } from "./common";
import { sectionSchema } from "./sections";
import { deviceMarginsSchema } from "./site-layout";

function optionalTrimmed<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess((v) => {
    if (typeof v !== "string") return v;
    const trimmed = v.trim();
    return trimmed === "" ? undefined : trimmed;
  }, schema.optional());
}

export const pageSchemaTypeSchema = z.enum([
  "WebPage",
  "Service",
  "SoftwareApplication",
  "Article",
  "None",
]);

export const canonicalUrlSchema = z
  .string()
  .max(400, "Canonical URL is too long")
  .refine(
    (v) => v.startsWith("/") || /^https?:\/\//i.test(v),
    "Use a relative path (/services) or full https:// URL",
  );

export const seoSchema = z.object({
  title: z.string(),
  description: z.string(),
  ogImage: safeSrc.optional(),
  canonicalUrl: optionalTrimmed(canonicalUrlSchema),
  noIndex: z.boolean().optional(),
  noFollow: z.boolean().optional(),
  focusKeyword: optionalTrimmed(z.string().max(120, "Focus keyword is too long")),
  schemaType: pageSchemaTypeSchema.optional(),
});

export const pageSchema = z.object({
  /** URL path without leading slash; "" is the home page. */
  slug: z.string(),
  seo: seoSchema,
  /** Classes the theme expects on an ancestor (WordPress put these on <body>). */
  wrapperClass: z.string().optional(),
  /** Optional per-page container margin overrides by responsive screen bucket (overrides site-wide defaults). */
  margins: deviceMarginsSchema.optional(),
  sections: z.array(sectionSchema),
});

/** "" (home) or lowercase path segments: "services", "products/idc-adaptor". */
export const slugSchema = z
  .string()
  .max(200)
  .regex(/^$|^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/, "Invalid page path");

/** What the admin edits: a page without its slug (the slug is the page identity). */
export const pageContentSchema = pageSchema.omit({ slug: true });

export type PageSchemaType = z.infer<typeof pageSchemaTypeSchema>;
export type PageContent = z.infer<typeof pageContentSchema>;
export type Page = z.infer<typeof pageSchema>;
export type Seo = z.infer<typeof seoSchema>;
