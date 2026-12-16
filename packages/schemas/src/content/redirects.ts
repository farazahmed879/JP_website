import { z } from "zod";
import { safeHref } from "./common";

/**
 * An old URL that should send visitors (and search engines) somewhere else. Checked only when no
 * page exists at the path, so a redirect can never hide a real page.
 */
export const redirectFromSchema = z
  .string()
  .trim()
  .max(500)
  .regex(/^\/(?!\/)[^\s?#]*$/, "Must be a site path starting with / (no query string)")
  .transform(normalizePath);

export const redirectSchema = z
  .object({
    from: redirectFromSchema,
    to: safeHref,
    /** 308 (permanent, search engines move the ranking) or 307 (temporary). */
    permanent: z.boolean().default(true),
  })
  .refine((r) => r.to.replace(/\/+$/, "") !== r.from, {
    message: "A redirect cannot point to itself",
    path: ["to"],
  });

export type Redirect = z.output<typeof redirectSchema>;

/** "/Old-Page/" -> "/old-page" so lookups do not depend on case or a trailing slash. */
export function normalizePath(path: string) {
  const p = path.toLowerCase().replace(/\/+$/, "");
  return p === "" ? "/" : p;
}
