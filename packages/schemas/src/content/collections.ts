import { z } from "zod";
import { imageSchema, multiline, safeSrc } from "./common";

/** "Success stories" cards (each links to a PDF). Shown on several pages. */
export const caseStudySchema = z.object({
  id: z.string(),
  client: multiline,
  image: imageSchema,
  title: multiline,
  summary: z.string(),
  pdfUrl: safeSrc,
});

/** "Trusted By Our Prestigious Clients" logo strip. */
export const clientLogoSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  image: imageSchema,
});

export type CaseStudy = z.infer<typeof caseStudySchema>;
export type ClientLogo = z.infer<typeof clientLogoSchema>;
