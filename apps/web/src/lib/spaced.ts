import type { ReactNode } from "react";

/**
 * Puts a space between rendered list items, like the newlines between tags in the original HTML.
 * The theme lays many lists out with `display: inline-block`, where that whitespace takes ~4px and
 * decides how many items fit on a row; JSX's `.map()` would drop it. Harmless in flex/grid/block
 * containers, where whitespace between elements is not rendered.
 */
export function spaced(nodes: ReactNode[]): ReactNode[] {
  return nodes.flatMap((node, i) => (i === 0 ? [node] : [" ", node]));
}
