import type { ServiceGroup } from "./navigation";

/**
 * The lines under a services column: a text item whose name also has a link is that link.
 * In its own file, without Zod, so the site's header and footer can use it in the browser.
 */
export function serviceGroupEntries(
  group: Pick<ServiceGroup, "items" | "links">,
): { label: string; href?: string }[] {
  const links = group.links ?? [];
  return [
    ...group.items.map((label) => links.find((l) => l.label === label) ?? { label }),
    ...links.filter((l) => !group.items.includes(l.label)),
  ];
}
