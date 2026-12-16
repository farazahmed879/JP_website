// Records the intrinsic size of every image in public/ so <Img> can build responsive srcsets.
// Run after adding images to apps/web/public: pnpm --filter @jp/content media:manifest
// (Images uploaded in /admin get their size stored in MongoDB instead.)
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { imageSize } from "image-size";
import { fileURLToPath } from "node:url";

const publicDir = fileURLToPath(new URL("../../../apps/web/public/", import.meta.url));
const out = new URL("../src/generated/media.json", import.meta.url);
const IMAGE = /\.(png|jpe?g|gif|webp|avif|svg)$/i;

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : IMAGE.test(name) ? [full] : [];
  });

const manifest = {};
for (const file of walk(publicDir).sort()) {
  const key = "/" + relative(publicDir, file).split(sep).join("/");
  try {
    const { width, height } = imageSize(readFileSync(file));
    if (width && height) manifest[key] = [width, height];
  } catch {
    console.warn("skipped (unreadable):", key);
  }
}
writeFileSync(out, JSON.stringify(manifest, null, 0).replace(/\],/g, "],\n") + "\n");
console.log(`media manifest: ${Object.keys(manifest).length} images`);
