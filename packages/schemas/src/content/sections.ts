import { z } from "zod";
import { imageSchema, multiline, safeHref } from "./common";
import { innerSections } from "./sections-inner";

/**
 * Page sections. A page is an ordered list of these; the admin edits each one with a form built
 * from its schema. `type` picks the React component that renders it (apps/web/src/components/sections).
 */
const base = {
  id: z.string(),
  hidden: z.boolean().optional(),
};

// ---------- shared (used on several pages) ----------

/** "Success stories" heading; the cards come from the case studies collection. */
export const caseStudiesSection = z.object({
  ...base,
  type: z.literal("caseStudies"),
  heading: z.string(),
});

/** "Trusted By Our Prestigious Clients"; logos come from the client logos collection. */
export const clientLogosSection = z.object({
  ...base,
  type: z.literal("clientLogos"),
  eyebrow: z.string(),
  heading: z.string(),
});

/** "Partner With Us For Your Next Big Move" block with the contact form. */
export const contactBlockSection = z.object({
  ...base,
  type: z.literal("contactBlock"),
  heading: multiline,
  text: z.string(),
  image: imageSchema,
  submitLabel: z.string(),
});

/** Dark strip with a question and a button that opens the contact popup. */
export const ctaSection = z.object({
  ...base,
  type: z.literal("cta"),
  text: z.string(),
  buttonLabel: z.string(),
});

// ---------- home ----------

export const heroSliderSection = z.object({
  ...base,
  type: z.literal("heroSlider"),
  slides: z.array(
    z.object({
      /** Background is set by the theme per variant class. */
      variant: z.enum(["", "bannerTwo", "bannerThree"]),
      title: multiline,
      text: z.string(),
      /** The third slide's paragraph has no right padding on the live site. */
      fullWidthText: z.boolean().optional(),
      buttonLabel: z.string(),
      animate: z.boolean().optional(),
    }),
  ),
});

export const introPillarsSection = z.object({
  ...base,
  type: z.literal("introPillars"),
  heading: z.string(),
  subheading: z.string(),
  pillars: z.array(
    z.object({
      boxClass: z.string(),
      icon: imageSchema,
      hoverIcon: imageSchema,
      title: multiline,
      text: z.string(),
    }),
  ),
});

export const practicesSection = z.object({
  ...base,
  type: z.literal("practices"),
  heading: z.string(),
  /** First 4 fill the 2x2 grid (column widths 7/5/5/7), the rest stack on the right. */
  items: z.array(
    z.object({
      image: imageSchema,
      title: multiline,
      href: safeHref.optional(),
      linkLabel: z.string().optional(),
    }),
  ),
});

export const partnersNetworkSection = z.object({
  ...base,
  type: z.literal("partnersNetwork"),
  eyebrow: z.string(),
  heading: z.string(),
  text: z.string(),
  partnerButtonLabel: z.string(),
  learnMore: z.object({ label: z.string(), href: safeHref }),
  image: imageSchema,
});

export const joinTeamSection = z.object({
  ...base,
  type: z.literal("joinTeam"),
  eyebrow: z.string(),
  heading: z.string(),
  text: z.string(),
  buttonLabel: z.string(),
});

export const sectionSchema = z.discriminatedUnion("type", [
  caseStudiesSection,
  clientLogosSection,
  contactBlockSection,
  ctaSection,
  heroSliderSection,
  introPillarsSection,
  practicesSection,
  partnersNetworkSection,
  joinTeamSection,
  ...innerSections,
]);

export type Section = z.infer<typeof sectionSchema>;
export type SectionType = Section["type"];
export type SectionOf<T extends SectionType> = Extract<Section, { type: T }>;
