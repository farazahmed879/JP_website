import { z } from "zod";
import { imageSchema, multiline, safeColor, safeHref } from "./common";
import { customBlockItemSchema } from "./custom-block";
import { sectionBase } from "./section-base";
import { innerSections } from "./sections-inner";
import { THEME_PICTURES as T, themeImage, themeImageBy } from "./theme-pictures";

export * from "./custom-block";
export {
  componentAlignSchema,
  componentJustifySchema,
  componentLayoutModeSchema,
  componentLayoutSchema,
  componentOverlayTypeSchema,
  componentSizingModeSchema,
  componentSize,
  componentFontWeightSchema,
  componentRadiusSchema,
  componentStyleOverrideSchema,
  componentStylesSchema,
  componentTypographySchema,
  componentVAlignSchema,
  componentVariantSchema,
  safeColor,
  type ComponentAlign,
  type ComponentJustify,
  type ComponentLayout,
  type ComponentLayoutMode,
  type ComponentOverlayType,
  type ComponentSizingMode,
  type ComponentFontWeight,
  type ComponentRadius,
  type ComponentStyleOverride,
  type ComponentStylesMap,
  type ComponentTypography,
  type ComponentVAlign,
  type ComponentVariant,
} from "./section-base";

/**
 * Page sections. A page is an ordered list of these; the admin edits each one with a form built
 * from its schema. `type` picks the React component that renders it (apps/web/src/components/sections).
 */
const base = sectionBase;

// ---------- shared (used on several pages) ----------

/** "Success stories" heading; the cards come from the case studies collection. */
export const caseStudiesSection = z.object({
  ...base,
  type: z.literal("caseStudies"),
  heading: z.string(),
});

/** "Trusted by Our Prestigious Clients"; logos come from the client logos collection. */
export const clientLogosSection = z.object({
  ...base,
  type: z.literal("clientLogos"),
  eyebrow: z.string(),
  heading: z.string(),
  background: themeImage(T.clientLogos),
  /** How the logo strip moves and how big the logos are. Any value left out uses its default. */
  slider: z
    .object({
      secondsPerLogo: z
        .number()
        .min(1)
        .max(30)
        .default(5)
        .describe("Seconds each logo takes to scroll past on desktop. Smaller is faster."),
      mobileSecondsPerLogo: z
        .number()
        .min(1)
        .max(30)
        .default(3)
        .describe("The same on phones. Usually a bit faster, since fewer logos fit."),
      logoHeight: z
        .number()
        .int()
        .min(20)
        .max(120)
        .default(70)
        .describe(
          "Tallest a logo can be on desktop, in pixels. Wide logos are made smaller to match the rest.",
        ),
      mobileLogoHeight: z
        .number()
        .int()
        .min(16)
        .max(100)
        .default(70)
        .describe("The same on phones."),
    })
    .optional(),
});

/** "Partner with Us for Your Next Big Move" block with the contact form. */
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
  background: themeImage(T.cta),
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
      background: themeImageBy("variant", T.heroSlide),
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
  photo: themeImage(T.joinTeamPhoto),
  background: themeImage(T.joinTeamBackground),
});

export const customBlockSection = z.object({
  ...base,
  type: z.literal("customBlock"),
  title: z.string().optional(),
  container: z.enum(["standard", "narrow", "full"]).default("standard"),
  layout: z.enum(["stack", "row", "grid2", "grid3"]).default("stack"),
  align: z.enum(["left", "center", "right"]).default("left"),
  gap: z.number().int().min(0).max(120).default(20),
  paddingY: z.number().int().min(0).max(200).default(64),
  backgroundColor: safeColor.optional(),
  items: z.array(customBlockItemSchema),
});

export type CustomBlockSection = z.infer<typeof customBlockSection>;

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
  customBlockSection,
  ...innerSections,
]);

export type Section = z.infer<typeof sectionSchema>;
export type SectionType = Section["type"];
export type SectionOf<T extends SectionType> = Extract<Section, { type: T }>;
