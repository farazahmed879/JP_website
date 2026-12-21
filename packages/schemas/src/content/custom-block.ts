import { z } from "zod";
import { imageSchema, multiline, safeHref } from "./common";
import { safeColor, sectionBase } from "./section-base";

export const customShadowSchema = z.enum(["none", "sm", "md", "lg", "xl"]);
export const customTextLevelSchema = z.enum(["h1", "h2", "h3", "body1", "body2"]);
export const customListStyleSchema = z.enum(["bullet", "number", "check"]);
export const customImageWidthModeSchema = z.enum(["fill", "fixed", "hug"]);
export const customImageHeightModeSchema = z.enum(["hug", "fixed"]);
export const customImageFitSchema = z.enum(["cover", "contain", "fill"]);
export const customButtonStyleSchema = z.enum(["primary", "solid", "outline", "ghost"]);
export const customButtonSizeSchema = z.enum(["sm", "md", "lg"]);
export const customButtonIconSchema = z.enum([
  "none",
  "chevron-right",
  "arrow-right",
  "download",
  "external",
  "mail",
  "phone",
  "plus",
  "check",
]);
export const customButtonIconPosSchema = z.enum(["left", "right"]);
export const customButtonActionSchema = z.enum([
  "page",
  "popup",
  "pdf",
  "external",
  "email",
  "phone",
  "anchor",
]);
export const customPopupFormSchema = z.enum(["general", "partner", "career"]);
export const customButtonHoverEffectSchema = z.enum(["none", "lift", "scale", "glow"]);
export const customTabStyleSchema = z.enum(["underline", "pill", "boxed"]);
export const customTabAlignSchema = z.enum(["left", "center", "stretch"]);
export const customBadgeToneSchema = z.enum(["brand", "neutral", "blue", "amber"]);

/** Safe optional URL / email / phone / anchor target validated according to button action. */
const optionalTarget = z
  .string()
  .max(2000)
  .regex(/^[^<>"'`]*$/, "Must not contain HTML quote characters");

export const customTextItemSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("text"),
  level: customTextLevelSchema.default("h2"),
  text: multiline,
});

export const customListItemSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("list"),
  style: customListStyleSchema.default("bullet"),
  items: z.array(z.string()),
});

export const customImageItemSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("image"),
  image: imageSchema,
  alt: z.string().optional(),
  caption: z.string().optional(),
  widthMode: customImageWidthModeSchema.default("fill"),
  widthPx: z.number().int().min(24).max(2400).optional(),
  heightMode: customImageHeightModeSchema.default("hug"),
  heightPx: z.number().int().min(24).max(2000).optional(),
  objectFit: customImageFitSchema.default("cover"),
  radiusPx: z.number().int().min(0).max(999).default(12),
  shadow: customShadowSchema.default("none"),
  opacity: z.number().int().min(0).max(100).default(100),
  borderWidth: z.number().int().min(0).max(12).default(0),
  borderColor: safeColor.optional(),
});

export const customButtonItemSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("button"),
  label: z.string(),
  style: customButtonStyleSchema.default("primary"),
  size: customButtonSizeSchema.default("md"),
  icon: customButtonIconSchema.default("none"),
  iconPosition: customButtonIconPosSchema.default("right"),
  action: customButtonActionSchema.default("page"),
  popupForm: customPopupFormSchema.optional(),
  href: optionalTarget.optional(),
  emailSubject: z.string().max(200).optional(),
  openInNewTab: z.boolean().optional(),
  hoverBgColor: safeColor.optional(),
  hoverTextColor: safeColor.optional(),
  hoverBorderColor: safeColor.optional(),
  hoverEffect: customButtonHoverEffectSchema.default("lift"),
});

export const customTabsItemSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("tabs"),
  tabStyle: customTabStyleSchema.default("pill"),
  tabAlign: customTabAlignSchema.default("left"),
  accentColor: safeColor.optional(),
  defaultTab: z.number().int().min(0).default(0),
  tabs: z.array(
    z.object({
      id: z.string().min(1),
      label: z.string(),
      heading: z.string(),
      body: multiline,
      ctaLabel: z.string().optional(),
      ctaHref: safeHref.optional(),
    }),
  ),
});

export const customAccordionItemSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("accordion"),
  openFirst: z.boolean().default(true),
  items: z.array(
    z.object({
      id: z.string().min(1),
      title: z.string(),
      body: multiline,
    }),
  ),
});

export const customCardItemSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("card"),
  badge: z.string().optional(),
  title: z.string(),
  body: multiline,
  image: imageSchema.optional(),
  ctaLabel: z.string().optional(),
  ctaHref: safeHref.optional(),
  radiusPx: z.number().int().min(0).max(64).default(16),
  shadow: customShadowSchema.default("sm"),
});

export const customCalloutItemSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("callout"),
  text: multiline,
  author: z.string().optional(),
  accentColor: safeColor.optional(),
});

export const customBadgeItemSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("badge"),
  label: z.string(),
  tone: customBadgeToneSchema.default("brand"),
});

export const customStatsItemSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("stats"),
  items: z.array(
    z.object({
      id: z.string().min(1),
      value: z.string(),
      label: z.string(),
    }),
  ),
});

export const customDividerItemSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("divider"),
  thickness: z.number().int().min(1).max(12).default(1),
  lineStyle: z.enum(["solid", "dashed"]).default("solid"),
  color: safeColor.optional(),
});

export const customSpacerItemSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("spacer"),
  heightPx: z.number().int().min(8).max(320).default(40),
});

export const customBlockItemSchema = z.discriminatedUnion("kind", [
  customTextItemSchema,
  customListItemSchema,
  customImageItemSchema,
  customButtonItemSchema,
  customTabsItemSchema,
  customAccordionItemSchema,
  customCardItemSchema,
  customCalloutItemSchema,
  customBadgeItemSchema,
  customStatsItemSchema,
  customDividerItemSchema,
  customSpacerItemSchema,
]);

export const customBlockSection = z.object({
  ...sectionBase,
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

export type CustomShadow = z.infer<typeof customShadowSchema>;
export type CustomTextLevel = z.infer<typeof customTextLevelSchema>;
export type CustomListStyle = z.infer<typeof customListStyleSchema>;
export type CustomButtonStyle = z.infer<typeof customButtonStyleSchema>;
export type CustomButtonSize = z.infer<typeof customButtonSizeSchema>;
export type CustomButtonIcon = z.infer<typeof customButtonIconSchema>;
export type CustomButtonAction = z.infer<typeof customButtonActionSchema>;
export type CustomButtonHoverEffect = z.infer<typeof customButtonHoverEffectSchema>;
export type CustomTabStyle = z.infer<typeof customTabStyleSchema>;
export type CustomTabAlign = z.infer<typeof customTabAlignSchema>;
export type CustomBlockItem = z.infer<typeof customBlockItemSchema>;
export type CustomBlockItemKind = CustomBlockItem["kind"];
export type CustomBlockSection = z.infer<typeof customBlockSection>;
