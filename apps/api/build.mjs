// Bundles the API into dist/server.js and the seed script into dist/seed.js. Workspace packages (@jp/*) are bundled in;
// real npm dependencies stay external and are installed in the Docker image.
import { build } from "esbuild";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const external = Object.keys(pkg.dependencies ?? {}).filter((d) => !d.startsWith("@jp/"));

await build({
  entryPoints: { server: "src/server.ts", seed: "src/scripts/seed.ts" },
  outdir: "dist",
  bundle: true,
  platform: "node",
  target: "node24",
  format: "esm",
  sourcemap: true,
  external,
  logLevel: "info",
});
