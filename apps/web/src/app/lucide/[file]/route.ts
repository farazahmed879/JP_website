import { LUCIDE_DATA } from "@/components/ui/lucide-data";

/**
 * /lucide/<name>.svg: one icon of the Lucide library. LucideIconView draws it with <use href="#i">,
 * so the page's colour and line width apply, and pages load only the icons they show.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const name = file.endsWith(".svg") ? file.slice(0, -4) : "";
  const icon = Object.hasOwn(LUCIDE_DATA, name) ? LUCIDE_DATA[name] : undefined;
  if (!icon) return new Response("Not found", { status: 404 });

  const shapes = icon.shapes
    .map(([tag, attrs]) => {
      const list = Object.entries(attrs).map(([k, v]) => ` ${k}="${v}"`);
      return `<${tag}${list.join("")}/>`;
    })
    .join("");
  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><g id="i">${shapes}</g></svg>`,
    {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=604800, stale-while-revalidate=86400",
      },
    },
  );
}
