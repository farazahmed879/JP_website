import { z } from "zod";
import { linkSchema, safeHref } from "./common";

/** A services column (mega-menu and footer list the same groups with slightly different labels). */
export const serviceGroupSchema = z.object({
  title: z.string(),
  href: safeHref,
  items: z.array(z.string()),
});

export const productMenuItemSchema = z.object({
  title: z.string(),
  summary: z.string(),
  /** No href: shown as "coming soon" (hidden on the live site). */
  href: safeHref.optional(),
  hidden: z.boolean().default(false),
});

export const mainNavItemSchema = z.object({
  label: z.string(),
  href: safeHref.optional(),
  /** Opens a mega-menu on hover. */
  megaMenu: z.enum(["services", "products"]).optional(),
  /** Opens a popup form instead of navigating. */
  popup: z.enum(["generalForm", "partnerForm", "JoinOurTeamForm"]).optional(),
});

export const navigationSchema = z.object({
  mainNav: z.array(mainNavItemSchema),
  servicesMenu: z.array(serviceGroupSchema),
  /** Three columns; each holds a visible product and an optional hidden one. */
  productsMenu: z.array(z.array(productMenuItemSchema)),
  footer: z.object({
    serviceGroups: z.array(serviceGroupSchema),
    productLists: z.array(z.array(linkSchema)),
    companyLists: z.array(z.array(linkSchema)),
    copyrightName: z.string(),
    phone: z.string(),
    email: z.string(),
  }),
});

export type ServiceGroup = z.infer<typeof serviceGroupSchema>;
export type ProductMenuItem = z.input<typeof productMenuItemSchema>;
export type MainNavItem = z.infer<typeof mainNavItemSchema>;
export type Navigation = z.input<typeof navigationSchema>;
