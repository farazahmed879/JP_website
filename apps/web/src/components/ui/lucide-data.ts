import json from "./lucide-data.json";

export type LucideDrawing = {
  /** SVG elements on a 24px grid: [tag, attributes]. */
  shapes: [string, Record<string, string>][];
  /** Older names of the icon. */
  aliases?: string[];
};

/**
 * Every lucide-react icon by name (written by scripts/lucide-data.mjs). About 100 KB compressed:
 * import it on the server, or with import() in the admin, never in the site's own components.
 */
export const LUCIDE_DATA = json as unknown as Record<string, LucideDrawing>;
