import type { ImageAsset } from "@jp/schemas";
import manifest from "./generated/media.json";

const sizes = manifest as unknown as Record<string, [number, number]>;

/**
 * Image reference for content files: looks up the intrinsic size recorded by
 * `pnpm --filter @jp/web media:manifest`. (Phase 3: media come from MongoDB with their size.)
 */
export function img(src: string, alt?: string): ImageAsset {
  const size = sizes[src];
  if (!size) throw new Error(`Unknown image "${src}": add it to public/ and run media:manifest`);
  return { src, width: size[0], height: size[1], ...(alt ? { alt } : {}) };
}
