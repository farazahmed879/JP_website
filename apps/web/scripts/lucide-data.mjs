/**
 * Writes the drawing of every lucide-react icon to src/components/ui/lucide-data.json. The admin's
 * icon library shows them all from it, and /lucide/<name>.svg serves the ones used on the site.
 * Run again after updating lucide-react:  pnpm --filter @jp/web icons
 */
import { writeFileSync } from "node:fs";
import imports from "lucide-react/dynamicIconImports.mjs";

const TAGS = new Set(["path", "circle", "rect", "line", "polyline", "polygon", "ellipse"]);
const byName = new Map();

// Old names are listed too and load the same icon: keep them as aliases, to search by.
for (const [name, load] of Object.entries(imports)) {
  const { __iconData, default: component } = await load();
  let icon = byName.get(component);
  if (!icon) byName.set(component, (icon = { names: [] }));
  icon.names.push(name);
  if (__iconData) icon.data = __iconData;
}

const out = {};
for (const { names, data } of byName.values()) {
  // An alias module re-exports only the icon, so its data comes from the icon's own name.
  if (!data) throw new Error(`No drawing for ${names.join(", ")}`);
  const shapes = data.node.map(([tag, { key: _key, ...attrs }]) => {
    if (!TAGS.has(tag)) throw new Error(`Unexpected <${tag}> in ${data.name}`);
    for (const [k, v] of Object.entries(attrs)) {
      if (!/^[a-z0-9]+$/.test(k) || /[<>&"]/.test(String(v))) {
        throw new Error(`Unexpected attribute ${k} in ${data.name}`);
      }
    }
    return [tag, attrs];
  });
  const aliases = names.filter((n) => n !== data.name);
  out[data.name] = aliases.length ? { shapes, aliases } : { shapes };
}

const lines = Object.keys(out)
  .sort()
  .map((name) => `${JSON.stringify(name)}:${JSON.stringify(out[name])}`);
writeFileSync(
  new URL("../src/components/ui/lucide-data.json", import.meta.url),
  `{\n${lines.join(",\n")}\n}\n`,
);
console.log(`${lines.length} icons`);
