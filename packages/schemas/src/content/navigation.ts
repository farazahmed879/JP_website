import { z } from "zod";
import { linkSchema, safeHref } from "./common";

/** A services column (mega-menu and footer list the same groups with slightly different labels). */
export const serviceGroupSchema = z.object({
  title: z.string(),
  href: safeHref,
  items: z.array(z.string()),
  /** Pages listed under the group as links, after the plain-text items. */
  links: z.array(linkSchema).optional(),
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

/**
 * Where a new page's link goes in the menus. Chosen when the page is created; added to the
 * navigation when the page is first published (so no menu links to a page that isn't live yet).
 * Indexes refer to the navigation as it was when chosen and are clamped when applied.
 */
const placementLabel = z.string().trim().min(1, "Enter the link text").max(80);
const placementIndex = z.number().int().min(0).max(50);

export const navPlacementSchema = z.discriminatedUnion("area", [
  /** Top bar of the header; `index` is the position among the menu items. */
  z.object({ area: z.literal("mainNav"), label: placementLabel, index: placementIndex }),
  /** Under a column (`group`) of the Services mega-menu. */
  z.object({ area: z.literal("servicesMenu"), label: placementLabel, group: placementIndex }),
  /** A card in a column of the Products mega-menu. */
  z.object({
    area: z.literal("productsMenu"),
    label: placementLabel,
    column: placementIndex,
    summary: z.string().trim().max(300),
  }),
  /** Under a services column in the footer. */
  z.object({ area: z.literal("footerServices"), label: placementLabel, group: placementIndex }),
  /** One of the footer "Products" lists. */
  z.object({ area: z.literal("footerProducts"), label: placementLabel, list: placementIndex }),
  /** One of the footer "Our Company" lists. */
  z.object({ area: z.literal("footerCompany"), label: placementLabel, list: placementIndex }),
]);

export const navPlacementsSchema = z.array(navPlacementSchema).max(6);

export type NavPlacement = z.infer<typeof navPlacementSchema>;

const clamp = (i: number, length: number) => Math.max(0, Math.min(i, length));

/** The item at `i`, or the last one when the list got shorter. */
function lastOf<T>(list: T[], i: number): T | undefined {
  return list[Math.min(i, list.length - 1)];
}

/**
 * Add links to `href` to a copy of the navigation. A spot that already links to `href` is left
 * alone; a group or list that no longer exists falls back to the last one (or a new list).
 */
export function applyNavPlacements(
  nav: Navigation,
  href: string,
  placements: readonly NavPlacement[],
): Navigation {
  const next = JSON.parse(JSON.stringify(nav)) as Navigation; // plain data: a deep copy

  for (const p of placements) {
    switch (p.area) {
      case "mainNav": {
        if (next.mainNav.some((m) => m.href === href)) break;
        next.mainNav.splice(clamp(p.index, next.mainNav.length), 0, { label: p.label, href });
        break;
      }
      case "servicesMenu":
      case "footerServices": {
        const groups = p.area === "servicesMenu" ? next.servicesMenu : next.footer.serviceGroups;
        const group = lastOf(groups, p.group);
        if (!group) break;
        group.links ??= [];
        if (!group.links.some((l) => l.href === href)) group.links.push({ label: p.label, href });
        break;
      }
      case "productsMenu": {
        if (next.productsMenu.flat().some((m) => m.href === href)) break;
        if (next.productsMenu.length === 0) next.productsMenu.push([]);
        const column = lastOf(next.productsMenu, p.column)!;
        // Before the column's hidden ("coming soon") entries, after its visible ones.
        const at = column.findIndex((m) => m.hidden);
        const item = { title: p.label, summary: p.summary, href, hidden: false };
        if (at < 0) column.push(item);
        else column.splice(at, 0, item);
        break;
      }
      case "footerProducts":
      case "footerCompany": {
        const lists =
          p.area === "footerProducts" ? next.footer.productLists : next.footer.companyLists;
        if (lists.flat().some((l) => l.href === href)) break;
        if (lists.length === 0) lists.push([]);
        lastOf(lists, p.list)!.push({ label: p.label, href });
        break;
      }
    }
  }
  return next;
}

/**
 * Remove every menu link to `href` (a deleted page): main menu items, service group links,
 * product cards and footer links. Plain-text service items have no link and are kept.
 * Returns the new navigation and how many links were removed.
 */
export function removeNavLinks(
  nav: Navigation,
  href: string,
): { nav: Navigation; removed: number } {
  const next = JSON.parse(JSON.stringify(nav)) as Navigation;
  let removed = 0;
  const keep = <T extends { href?: string }>(list: T[]) =>
    list.filter((item) => {
      if (item.href !== href) return true;
      removed++;
      return false;
    });

  next.mainNav = keep(next.mainNav);
  for (const group of [...next.servicesMenu, ...next.footer.serviceGroups]) {
    if (group.links) group.links = keep(group.links);
  }
  next.productsMenu = next.productsMenu.map(keep);
  next.footer.productLists = next.footer.productLists.map(keep);
  next.footer.companyLists = next.footer.companyLists.map(keep);
  return { nav: next, removed };
}

/** The site path an href points to ("/a/b/?x#y" -> "/a/b"), or null for other sites, mailto: etc. */
export function sitePathOf(href: string | undefined): string | null {
  if (!href || !href.startsWith("/") || href.startsWith("//")) return null;
  const path = href.split(/[?#]/)[0] ?? "";
  return path.length > 1 ? path.replace(/\/+$/, "") : "/";
}

/**
 * A copy of the navigation for the public site without links to pages that aren't on it (hidden
 * pages). Nothing is stored: showing the page again brings its links back. A services column
 * heading that points to such a page keeps its title but loses its link (`href: ""`), and a
 * main-menu item that opens a mega-menu or popup stays, without its link.
 */
export function withoutHiddenLinks(nav: Navigation, hiddenPaths: ReadonlySet<string>): Navigation {
  if (hiddenPaths.size === 0) return nav;
  const isHidden = (href: string | undefined) => {
    const path = sitePathOf(href);
    return path !== null && hiddenPaths.has(path);
  };
  const keep = <T extends { href?: string }>(list: T[]) => list.filter((l) => !isHidden(l.href));
  const next = JSON.parse(JSON.stringify(nav)) as Navigation;

  next.mainNav = next.mainNav.flatMap((item) => {
    if (!isHidden(item.href)) return [item];
    if (!item.megaMenu && !item.popup) return [];
    const { href: _href, ...rest } = item;
    return [rest];
  });
  for (const group of [...next.servicesMenu, ...next.footer.serviceGroups]) {
    if (isHidden(group.href)) group.href = "";
    if (group.links) group.links = keep(group.links);
  }
  next.productsMenu = next.productsMenu.map(keep);
  next.footer.productLists = next.footer.productLists.map(keep);
  next.footer.companyLists = next.footer.companyLists.map(keep);
  return next;
}
