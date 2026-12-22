import { z } from "zod";
import { linkSchema, safeHref } from "./common";
import { serviceGroupEntries } from "./service-group";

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
 * With `existing`, the entry of that name already in the menu is pointed at the page instead of a
 * new link being added (`label` is then only used if the entry is gone by the time it is applied).
 */
const placementLabel = z.string().trim().min(1, "Enter the link text").max(80);
const placementIndex = z.number().int().min(0).max(50);
const placementExisting = z.string().min(1).max(300).optional();

export const navPlacementSchema = z.discriminatedUnion("area", [
  /** Top bar of the header; `index` is the position among the menu items. */
  z.object({
    area: z.literal("mainNav"),
    label: placementLabel,
    existing: placementExisting,
    index: placementIndex,
  }),
  /** Under a column (`group`) of the Services mega-menu. */
  z.object({
    area: z.literal("servicesMenu"),
    label: placementLabel,
    existing: placementExisting,
    group: placementIndex,
  }),
  /** A card in a column of the Products mega-menu. */
  z.object({
    area: z.literal("productsMenu"),
    label: placementLabel,
    existing: placementExisting,
    column: placementIndex,
    summary: z.string().trim().max(300),
  }),
  /** Under a services column in the footer. */
  z.object({
    area: z.literal("footerServices"),
    label: placementLabel,
    existing: placementExisting,
    group: placementIndex,
  }),
  /** One of the footer "Products" lists. */
  z.object({
    area: z.literal("footerProducts"),
    label: placementLabel,
    existing: placementExisting,
    list: placementIndex,
  }),
  /** One of the footer "Our Company" lists. */
  z.object({
    area: z.literal("footerCompany"),
    label: placementLabel,
    existing: placementExisting,
    list: placementIndex,
  }),
]);

export const navPlacementsSchema = z.array(navPlacementSchema).max(6);

export type NavPlacement = z.infer<typeof navPlacementSchema>;

const clamp = (i: number, length: number) => Math.max(0, Math.min(i, length));

/** The item at `i`, or the last one when the list got shorter. */
function lastOf<T>(list: T[], i: number): T | undefined {
  return list[Math.min(i, list.length - 1)];
}

export type NavArea = NavPlacement["area"];

/** Something already in a menu that a page can be linked from. */
export type NavEntry = {
  label: string;
  /** Where it goes now; none for plain text. */
  href?: string;
  /** Its column or list (its position, for the main menu). */
  at: number;
  /** The heading of a services column. */
  heading?: boolean;
};

/** The entries of a menu area that can be pointed at a page (not buttons that open a popup). */
export function navEntries(nav: Navigation, area: NavArea): NavEntry[] {
  switch (area) {
    case "mainNav":
      return nav.mainNav.flatMap((m, at) =>
        m.popup ? [] : [{ label: m.label, href: m.href, at }],
      );
    case "servicesMenu":
    case "footerServices":
      return (area === "servicesMenu" ? nav.servicesMenu : nav.footer.serviceGroups).flatMap(
        (g, at) => [
          { label: g.title, href: g.href, at, heading: true },
          ...serviceGroupEntries(g).map((e) => ({ ...e, at })),
        ],
      );
    case "productsMenu":
      return nav.productsMenu.flatMap((column, at) =>
        column.map((p) => ({ label: p.title, href: p.href, at })),
      );
    case "footerProducts":
    case "footerCompany":
      return (
        area === "footerProducts" ? nav.footer.productLists : nav.footer.companyLists
      ).flatMap((list, at) => list.map((l) => ({ ...l, at })));
  }
}

/** "Platform Implementations" and "platform implementation" are the same name. */
const nameKey = (label: string) =>
  label
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/s(?= |$)/g, "");

/** The entry already in a menu area under this name, if any (an exact match first). */
export function findNavEntry(nav: Navigation, area: NavArea, label: string): NavEntry | undefined {
  const key = nameKey(label);
  if (!key) return undefined;
  const entries = navEntries(nav, area);
  return entries.find((e) => e.label === label) ?? entries.find((e) => nameKey(e.label) === key);
}

/** Point the entry named `p.existing` at `href`, in place. False when it is no longer there. */
function linkExisting(nav: Navigation, href: string, p: NavPlacement): boolean {
  const at = "index" in p ? p.index : "group" in p ? p.group : "column" in p ? p.column : p.list;
  const found = navEntries(nav, p.area).filter((e) => e.label === p.existing);
  const entry = found.find((e) => e.at === at) ?? found[0];
  if (!entry) return false;

  switch (p.area) {
    case "mainNav":
      nav.mainNav[entry.at]!.href = href;
      break;
    case "servicesMenu":
    case "footerServices": {
      const groups = p.area === "servicesMenu" ? nav.servicesMenu : nav.footer.serviceGroups;
      const group = groups[entry.at]!;
      if (entry.heading) {
        group.href = href;
        break;
      }
      group.links ??= [];
      const link = group.links.find((l) => l.label === entry.label);
      if (link) link.href = href;
      else group.links.push({ label: entry.label, href }); // shown in the text item's place
      break;
    }
    case "productsMenu": {
      const card = nav.productsMenu[entry.at]!.find((c) => c.title === entry.label)!;
      card.href = href;
      card.hidden = false; // a "coming soon" product now has its page
      break;
    }
    case "footerProducts":
    case "footerCompany": {
      const lists = p.area === "footerProducts" ? nav.footer.productLists : nav.footer.companyLists;
      lists[entry.at]!.find((l) => l.label === entry.label)!.href = href;
      break;
    }
  }
  return true;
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
    if (p.existing && linkExisting(next, href, p)) continue;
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
 * product cards and footer links. Plain-text service items have no link and are kept. A services
 * column heading goes back to the Services page, and a main-menu item that opens a mega-menu or
 * popup stays, without its link.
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

  next.mainNav = next.mainNav.flatMap((item) => {
    if (item.href !== href) return [item];
    removed++;
    if (!item.megaMenu && !item.popup) return [];
    const { href: _href, ...rest } = item;
    return [rest];
  });
  const servicesHref = next.mainNav.find((m) => m.megaMenu === "services")?.href ?? "/";
  for (const group of [...next.servicesMenu, ...next.footer.serviceGroups]) {
    if (group.href === href) {
      group.href = servicesHref;
      removed++;
    }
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
