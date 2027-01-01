import { z } from "zod";
import { imageSchema, multiline, safeHref, safeSrc } from "./common";
import { sectionBase as base } from "./section-base";
import { THEME_PICTURES as T, themeImage, themeImageBy, themeImageByIndex } from "./theme-pictures";

/**
 * Sections of the inner pages (services, company, clients, contact, products).
 *
 * Text conventions (rendered by <Lines>/<Rich>, never as HTML):
 * - "\n" is a line break;
 * - `rich` fields may wrap words in **double asterisks** for the emphasis the live site had
 *   (rendered as <b>, <strong> or <span>, whichever that element used).
 */

/** In-page anchor (`id` attribute) that the product pages' sub-navigation scrolls to. */
const anchor = z.string().optional();
const rich = z.string().meta({ multiline: true, rich: true });
const iconItem = z.object({ icon: imageSchema, label: multiline });

// ---------- page banners ----------

/** Banner with breadcrumb used by Services, Our Company, Clients & Partners and Contact Us. */
export const pageBannerSection = z.object({
  ...base,
  type: z.literal("pageBanner"),
  /** Theme modifier classes after `servBanner`, e.g. "whiteText righBg". */
  variant: z.string(),
  background: safeSrc,
  breadcrumb: z.object({
    label: z.string(),
    bold: z.boolean().optional(),
    /** Black home icon + `.black` (for light banners). */
    dark: z.boolean().optional(),
    className: z.string().optional(),
  }),
  /** Bootstrap column for the text, e.g. "col-sm-7". */
  column: z.string(),
  alignCenter: z.boolean().optional(),
  eyebrow: z.string().optional(),
  title: multiline,
  text: multiline.optional(),
  buttonLabel: z.string().optional(),
});

/** Product pages: breadcrumb strip + full-width banner. */
export const productBannerSection = z.object({
  ...base,
  type: z.literal("productBanner"),
  crumbs: z.array(z.string()),
  variant: z.string(),
  background: safeSrc,
  infoClass: z.string().optional(),
  logo: imageSchema.optional(),
  eyebrow: z.string(),
  title: z.string().optional(),
  byline: z.string(),
});

// ---------- services ----------

export const serviceTabsSection = z.object({
  ...base,
  type: z.literal("serviceTabs"),
  heading: z.string(),
  tabs: z.array(
    z.object({
      /** Also the ?tab= value used by the menu links (tab1, tab2, tab3). */
      key: z.string(),
      label: z.string(),
      icon: imageSchema,
      activeIcon: imageSchema,
      heading: multiline,
      text: z.string(),
      itemIcon: imageSchema,
      /** The first tab's items were <span>s, the others <a>s (they look different). */
      itemTag: z.enum(["span", "a"]),
      items: z.array(z.string()),
    }),
  ),
});

/** Full-width image band with an optional text box and button (.focusedSec). */
export const focusBannerSection = z.object({
  ...base,
  type: z.literal("focusBanner"),
  variant: z.string().optional(),
  background: safeSrc,
  /** Inline heights the live markup had (px). */
  sectionHeight: z.number().optional(),
  rowHeight: z.number().optional(),
  heading: z.string().optional(),
  text: multiline.optional(),
  button: z
    .object({
      label: z.string(),
      popup: z.enum(["general", "partner"]),
    })
    .optional(),
});

// ---------- clients & partners ----------

export const clientGridSection = z.object({
  ...base,
  type: z.literal("clientGrid"),
  variant: z.string().optional(),
  heading: z.string(),
  clients: z.array(
    z.object({
      logo: imageSchema,
      hoverLogo: imageSchema,
      /** width/height attributes printed on the logos, as on the live site. */
      size: z.object({ width: z.number(), height: z.number() }).optional(),
      name: multiline,
      text: z.string(),
    }),
  ),
});

// ---------- our company ----------

export const storyValuesSection = z.object({
  ...base,
  type: z.literal("storyValues"),
  eyebrow: z.string(),
  heading: z.string(),
  text: z.string(),
  valuesTitle: z.string(),
  values: z.array(z.object({ icon: imageSchema, title: z.string(), text: z.string() })),
});

export const beliefsSection = z.object({
  ...base,
  type: z.literal("beliefs"),
  eyebrow: z.string(),
  /** The theme names about-brown-bg.png here, but that file is missing on the live site too. */
  background: imageSchema.optional(),
  items: z.array(z.object({ title: z.string(), text: multiline })),
});

export const principlesSection = z.object({
  ...base,
  type: z.literal("principles"),
  eyebrow: z.string(),
  heading: multiline,
  /** Three columns of boxes. */
  columns: z.array(z.array(z.object({ icon: imageSchema, title: z.string(), text: z.string() }))),
});

export const whyWorkSection = z.object({
  ...base,
  type: z.literal("whyWork"),
  eyebrow: z.string(),
  /** **x** = <strong>. */
  heading: rich,
  text: z.string(),
  accordionTitle: z.string(),
  items: z.array(z.object({ title: z.string(), points: z.array(z.string()) })),
});

export const serviceAccordionSection = z.object({
  ...base,
  type: z.literal("serviceAccordion"),
  heading: z.string(),
  text: z.string(),
  items: z.array(
    z.object({
      icon: imageSchema,
      title: z.string(),
      summary: z.string(),
      points: z.array(z.string()),
    }),
  ),
});

// ---------- contact us ----------

export const contactPageFormSection = z.object({
  ...base,
  type: z.literal("contactPageForm"),
  heading: z.string(),
  text: z.string(),
  locationTitle: z.string(),
  /** Address; the last part differs on desktop/mobile. */
  address: multiline,
  addressDesktop: z.string(),
  addressMobile: z.string(),
  submitLabel: z.string(),
});

// ---------- products ----------

export const productNavSection = z.object({
  ...base,
  type: z.literal("productNav"),
  variant: z.enum(["default", "service"]).optional(),
  items: z.array(z.object({ target: z.string(), label: z.string() })),
});

/** Product intro (.touchSecurSec): heading, text, optional image, feature lists and note. */
export const productIntroSection = z.object({
  ...base,
  type: z.literal("productIntro"),
  anchor,
  variant: z.string().optional(),
  column: z.string(),
  eyebrow: z.string(),
  heading: z.string(),
  text: z.string(),
  image: imageSchema.optional(),
  background: themeImageBy("variant", T.productIntro),
  features: z
    .array(z.object({ icon: imageSchema, title: z.string(), points: z.array(z.string()) }))
    .optional(),
  /** **x** = <b>. */
  note: rich.optional(),
});

export const logoRowSection = z.object({
  ...base,
  type: z.literal("logoRow"),
  title: z.string(),
  logos: z.array(imageSchema),
});

export const moduleCardsSection = z.object({
  ...base,
  type: z.literal("moduleCards"),
  anchor,
  eyebrow: z.string(),
  heading: z.string(),
  background: themeImage(T.moduleCards),
  cards: z.array(z.object({ title: multiline, text: z.string() })),
});

export const challengeCardsSection = z.object({
  ...base,
  type: z.literal("challengeCards"),
  anchor,
  eyebrow: z.string(),
  /** text: **x** = <b>. */
  cards: z.array(
    z.object({
      icon: imageSchema,
      title: z.string(),
      text: rich,
      background: themeImageByIndex(T.challengeCards),
    }),
  ),
});

const featureGroup = z.object({ title: z.string().optional(), items: z.array(iconItem) });

/** Biometric 4-finger block (.biomatSec). */
export const fingerprintFeaturesSection = z.object({
  ...base,
  type: z.literal("fingerprintFeatures"),
  anchor,
  image: imageSchema,
  background: themeImage(T.fingerprintFeatures),
  eyebrow: z.string(),
  heading: z.string(),
  text: multiline,
  groups: z.array(featureGroup),
});

/** Biometric facial verification block (.faceSec). */
export const faceFeaturesSection = z.object({
  ...base,
  type: z.literal("faceFeatures"),
  anchor,
  image: imageSchema,
  background: themeImage(T.faceFeatures),
  eyebrow: z.string(),
  heading: z.string(),
  text: z.string(),
  listTitle: z.string(),
  items: z.array(iconItem),
});

/** Centered heading + one image (.verificationSec, .idcClientele). */
export const imageBlockSection = z.object({
  ...base,
  type: z.literal("imageBlock"),
  anchor,
  className: z.string(),
  eyebrow: z.string(),
  image: imageSchema,
  size: z.object({ width: z.number(), height: z.number() }).optional(),
});

export const ocrFeaturesSection = z.object({
  ...base,
  type: z.literal("ocrFeatures"),
  eyebrow: z.string(),
  heading: z.string(),
  text: z.string(),
  image: imageSchema,
  background: themeImage(T.ocrFeatures),
  features: featureGroup,
  technical: featureGroup,
  flowTitle: z.string(),
  flowImage: imageSchema,
});

export const productStatsSection = z.object({
  ...base,
  type: z.literal("productStats"),
  eyebrow: z.string(),
  heading: multiline,
  text: z.string(),
  image: imageSchema,
  stats: z.array(z.object({ value: z.string(), label: multiline })),
});

export const marketGapSection = z.object({
  ...base,
  type: z.literal("marketGap"),
  anchor,
  eyebrow: z.string(),
  heading: z.string(),
  background: themeImage(T.marketGap),
  bulletIcon: imageSchema,
  /** Vertical alignment of each bullet icon relative to its bullet text frame. */
  bulletIconAlign: z.enum(["top", "middle", "bottom"]).optional(),
  points: z.array(z.string()),
  quoteImage: imageSchema,
  quoteTitle: z.string(),
  /** **x** = highlighted <span>, *x* = italic, __x__ = underline, \n = line break. */
  quoteText: rich,
});

export const purposeSection = z.object({
  ...base,
  type: z.literal("purpose"),
  anchor,
  eyebrow: z.string(),
  /** **x** = <b>. */
  heading: rich,
  text: z.string(),
  image: imageSchema,
  background: themeImage(T.purpose),
  items: z.array(iconItem),
});

const pmsBox = z.object({
  /** Bootstrap column classes, e.g. "col-sm-8 offset-4". */
  column: z.string(),
  boxClass: z.string(),
  image: imageSchema,
  title: multiline.optional(),
  /** **x** = <b>. Empty = image-only box. */
  paragraphs: z.array(rich),
});

export const coreBenefitsSection = z.object({
  ...base,
  type: z.literal("coreBenefits"),
  anchor,
  eyebrow: z.string(),
  /** **x** = <b>. */
  heading: rich,
  text: z.string(),
  boxes: z.array(pmsBox),
  halfBoxes: z.array(pmsBox),
});

export const idcServicesSection = z.object({
  ...base,
  type: z.literal("idcServices"),
  anchor,
  eyebrow: z.string(),
  items: z.array(iconItem),
  image: imageSchema,
});

// ---------- individual service page ----------

export const serviceHeroSection = z.object({
  ...base,
  type: z.literal("serviceHero"),
  crumbs: z.array(z.object({ label: z.string(), href: safeHref })),
  eyebrow: z.string(),
  title: multiline,
  text: multiline,
  image: imageSchema,
});

export const serviceWhyPillarsSection = z.object({
  ...base,
  type: z.literal("serviceWhyPillars"),
  anchor,
  eyebrow: z.string(),
  heading: multiline,
  pillars: z.array(
    z.object({
      icon: imageSchema,
      title: z.string(),
      text: z.string(),
    }),
  ),
});

export const serviceCtaBannerSection = z.object({
  ...base,
  type: z.literal("serviceCtaBanner"),
  image: imageSchema,
  heading: multiline,
  buttonLabel: z.string(),
});

export const serviceChallengesSection = z.object({
  ...base,
  type: z.literal("serviceChallenges"),
  anchor,
  eyebrow: z.string(),
  heading: multiline,
  challengesTitle: z.string(),
  challenges: z.array(
    z.object({ icon: imageSchema.optional(), title: z.string(), text: z.string() }),
  ),
  solutionsTitle: z.string(),
  solutions: z.array(
    z.object({ icon: imageSchema.optional(), title: z.string(), text: z.string() }),
  ),
  benefitIcon: imageSchema.optional(),
  benefits: z.array(z.object({ title: z.string(), text: z.string() })),
});

export const serviceCategoryGradientPresetSchema = z.enum([
  "software-blue",
  "platform-green",
  "augmentation-violet",
  "enterprise-slate",
  "advisory-amber",
  "custom",
]);

export const serviceCapabilitiesSection = z.object({
  ...base,
  type: z.literal("serviceCapabilities"),
  anchor,
  gradientTheme: serviceCategoryGradientPresetSchema.optional(),
  gradientStart: z.string().max(40).optional(),
  gradientEnd: z.string().max(40).optional(),
  gradientAngle: z.number().int().min(0).max(360).optional(),
  eyebrow: z.string(),
  heading: multiline,
  tagline: multiline,
  caption: multiline,
  items: z.array(z.object({ title: z.string(), text: z.string() })),
});

export const serviceBestPracticesSection = z.object({
  ...base,
  type: z.literal("serviceBestPractices"),
  anchor,
  eyebrow: z.string(),
  heading: multiline,
  image: imageSchema,
  itemIcon: imageSchema.optional(),
  items: z.array(z.object({ title: z.string(), text: z.string() })),
});

export const serviceProcessSection = z.object({
  ...base,
  type: z.literal("serviceProcess"),
  anchor,
  eyebrow: z.string(),
  heading: multiline,
  steps: z.array(
    z.object({
      icon: imageSchema,
      title: z.string(),
      text: z.string(),
    }),
  ),
  buttonLabel: z.string(),
  image: imageSchema,
});

export const serviceFaqsSection = z.object({
  ...base,
  type: z.literal("serviceFaqs"),
  anchor,
  heading: z.string(),
  items: z.array(z.object({ question: z.string(), answer: multiline })),
});

// ---------- service category page ----------

export const serviceCategoryHeroSection = z.object({
  ...base,
  type: z.literal("serviceCategoryHero"),
  crumbs: z.array(z.object({ label: z.string(), href: safeHref })),
  eyebrow: z.string(),
  title: multiline,
  text: multiline,
  image: imageSchema,
});

export const serviceSubServicesSection = z.object({
  ...base,
  type: z.literal("serviceSubServices"),
  anchor,
  categoryIcon: imageSchema,
  categoryName: multiline,
  eyebrow: z.string(),
  heading: multiline,
  text: multiline,
  items: z.array(
    z.object({
      title: multiline,
      text: z.string(),
      linkLabel: z.string().optional(),
      href: safeHref.optional(),
    }),
  ),
});

export const serviceCategoryGradientSection = z.object({
  ...base,
  type: z.literal("serviceCategoryGradient"),
  anchor,
  gradientTheme: serviceCategoryGradientPresetSchema.optional(),
  gradientStart: z.string().max(40).optional(),
  gradientEnd: z.string().max(40).optional(),
  gradientAngle: z.number().int().min(0).max(360).optional(),
  eyebrow: z.string(),
  heading: multiline,
  highlightIcon: imageSchema.optional(),
  highlights: z.array(z.string()),
  challengesTitle: z.string(),
  challenges: z.array(
    z.object({ icon: imageSchema.optional(), title: z.string(), text: z.string() }),
  ),
  solutionsTitle: z.string(),
  solutions: z.array(
    z.object({ icon: imageSchema.optional(), title: z.string(), text: z.string() }),
  ),
});

export const serviceSplitCtaSection = z.object({
  ...base,
  type: z.literal("serviceSplitCta"),
  image: imageSchema,
  eyebrow: z.string(),
  heading: multiline,
  text: multiline,
  buttonLabel: z.string(),
});

export const serviceExecutionModelsSection = z.object({
  ...base,
  type: z.literal("serviceExecutionModels"),
  anchor,
  eyebrow: z.string(),
  heading: multiline,
  models: z.array(
    z.object({
      image: imageSchema,
      title: multiline,
      subtitle: multiline,
      intro: multiline,
      benefitsTitle: z.string(),
      benefits: z.array(z.object({ title: z.string(), text: z.string().optional() })),
      bestForTitle: z.string(),
      bestFor: z.array(z.string()),
      footerPrompt: multiline,
      buttonLabel: z.string(),
    }),
  ),
});

export const serviceStrategyBannerSection = z.object({
  ...base,
  type: z.literal("serviceStrategyBanner"),
  eyebrow: z.string(),
  heading: multiline,
  text: multiline,
  emailPlaceholder: z.string(),
  buttonLabel: z.string(),
  image: imageSchema,
});

export const innerSections = [
  pageBannerSection,
  productBannerSection,
  serviceTabsSection,
  focusBannerSection,
  clientGridSection,
  storyValuesSection,
  beliefsSection,
  principlesSection,
  whyWorkSection,
  serviceAccordionSection,
  contactPageFormSection,
  productNavSection,
  productIntroSection,
  logoRowSection,
  moduleCardsSection,
  challengeCardsSection,
  fingerprintFeaturesSection,
  faceFeaturesSection,
  imageBlockSection,
  ocrFeaturesSection,
  productStatsSection,
  marketGapSection,
  purposeSection,
  coreBenefitsSection,
  idcServicesSection,
  serviceHeroSection,
  serviceWhyPillarsSection,
  serviceCtaBannerSection,
  serviceChallengesSection,
  serviceCapabilitiesSection,
  serviceBestPracticesSection,
  serviceProcessSection,
  serviceFaqsSection,
  serviceCategoryHeroSection,
  serviceSubServicesSection,
  serviceCategoryGradientSection,
  serviceSplitCtaSection,
  serviceExecutionModelsSection,
  serviceStrategyBannerSection,
] as const;
