import type { ImageAsset } from "@jp/schemas";
import manifest from "./generated/media.json";

/** Every image in apps/web/public with its intrinsic size (the admin's image picker lists them). */
export const sizes = manifest as unknown as Record<string, [number, number]>;

/**
 * Image reference for content files: looks up the intrinsic size recorded by
 * `pnpm --filter @jp/content media:manifest`.
 */
export function img(src: string, alt?: string): ImageAsset {
  const size = sizes[src];
  if (!size) throw new Error(`Unknown image "${src}": add it to public/ and run media:manifest`);
  return { src, width: size[0], height: size[1], ...(alt ? { alt } : {}) };
}
