import { siteImages } from "@jp/content";
import { themePicturesOf } from "@jp/schemas";
import { CaseStudyModel, ClientLogoModel } from "../models/collections";
import { Media } from "../models/media";
import { PageModel } from "../models/page";
import { Setting } from "../models/setting";

/**
 * Where every image on the site is used: each page section, the menus, the client logos and the
 * case studies. Lets the media library show all images with the page and section they appear in.
 */

export type ImageUse = {
  /** page = a page section; list = client logos / case studies; menu = menus & footer. */
  kind: "page" | "list" | "menu";
  /** Page title, or the list / menu name. */
  place: string;
  /** Page slug ("" = home), for links to the page and its editor. */
  slug?: string;
  /** Section type (e.g. "clientLogos"), or "seo" for the page's sharing image. */
  section?: string;
  /** Nearest heading or title around the image (section heading, slide title, logo name). */
  title?: string;
  /** Not visible on the site (hidden page, section or list item). */
  hidden?: boolean;
};

export type ImageRecord = {
  src: string;
  width: number | null;
  height: number | null;
  alt: string;
  uses: ImageUse[];
  /** Came with the site (public/) or uploaded in the admin (/media/...). */
  origin: "site" | "upload";
};

const IMAGE_PATH = /^(\/|https?:\/\/)[^\s"']+\.(png|jpe?g|webp|gif|svg|avif)(\?[^\s"']*)?$/i;
const TITLE_KEYS = ["heading", "title", "name", "label", "client", "eyebrow"];

const clean = (s: string) => s.replace(/\*\*/g, "").replace(/\s+/g, " ").trim().slice(0, 90);

function titleOf(o: Record<string, unknown>): string | undefined {
  for (const k of TITLE_KEYS) {
    const v = o[k];
    if (typeof v === "string" && v.trim()) return clean(v);
  }
  return undefined;
}

type Found = { src: string; alt?: string; width?: number; height?: number; title?: string };

/** Every image in a content value: image objects ({src, width, height, alt}) and image paths. */
function collect(value: unknown, title: string | undefined, out: Found[]) {
  if (typeof value === "string") {
    if (IMAGE_PATH.test(value)) out.push({ src: value, title });
    return;
  }
  if (Array.isArray(value)) {
    for (const v of value) collect(v, title, out);
    return;
  }
  if (!value || typeof value !== "object") return;
  const o = value as Record<string, unknown>;
  if (o.hidden === true) return; // hidden items are listed by the caller only when it wants them
  const here = titleOf(o) ?? title;
  if (typeof o.src === "string" && IMAGE_PATH.test(o.src)) {
    out.push({
      src: o.src,
      alt: typeof o.alt === "string" ? o.alt : undefined,
      width: typeof o.width === "number" ? o.width : undefined,
      height: typeof o.height === "number" ? o.height : undefined,
      title: here,
    });
    return;
  }
  for (const [k, v] of Object.entries(o)) if (k !== "src") collect(v, here, out);
}

export async function mediaUsage(): Promise<ImageRecord[]> {
  const [pages, logos, studies, nav, uploads] = await Promise.all([
    PageModel.find({}, { slug: 1, title: 1, hidden: 1, published: 1 }).sort({ slug: 1 }).lean(),
    ClientLogoModel.find().sort({ order: 1 }).lean(),
    CaseStudyModel.find().sort({ order: 1 }).lean(),
    Setting.findOne({ key: "navigation" }).lean(),
    Media.find({}, { file: 1, width: 1, height: 1, alt: 1, originalName: 1, createdAt: 1 })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const map = new Map<string, ImageRecord>();
  const uploadDims = new Map(
    uploads.map((m) => [`/media/${m.file}`, { width: m.width, height: m.height, alt: m.alt }]),
  );

  const add = (f: Found, use: ImageUse) => {
    let rec = map.get(f.src);
    if (!rec) {
      const site = siteImages[f.src];
      const up = uploadDims.get(f.src);
      const known = f.width && f.height && f.width > 1 && f.height > 1;
      rec = {
        src: f.src,
        width: known ? f.width! : (site?.[0] ?? up?.width ?? null),
        height: known ? f.height! : (site?.[1] ?? up?.height ?? null),
        alt: f.alt ?? up?.alt ?? "",
        uses: [],
        origin: f.src.startsWith("/media/") ? "upload" : "site",
      };
      map.set(f.src, rec);
    }
    if (!rec.alt && f.alt) rec.alt = f.alt;
    const title = use.title ?? f.title;
    const dupe = rec.uses.some(
      (u) =>
        u.kind === use.kind &&
        u.place === use.place &&
        u.section === use.section &&
        u.title === title,
    );
    if (!dupe) rec.uses.push({ ...use, ...(title ? { title } : {}) });
  };

  for (const page of pages) {
    const content = page.published as {
      seo?: Record<string, unknown>;
      sections?: Record<string, unknown>[];
    } | null;
    if (!content) continue;
    const base = { kind: "page" as const, place: page.title, slug: page.slug };
    const seo: Found[] = [];
    collect(content.seo, undefined, seo);
    for (const f of seo) add(f, { ...base, section: "seo", hidden: page.hidden || undefined });
    for (const section of content.sections ?? []) {
      const found: Found[] = [];
      const { hidden, ...rest } = section;
      collect(rest, undefined, found);
      found.push(...themePicturesOf(section)); // theme backgrounds the section still shows
      const hide = page.hidden || hidden === true || undefined;
      for (const f of found) add(f, { ...base, section: String(section.type), hidden: hide });
    }
  }

  for (const logo of logos) {
    const found: Found[] = [];
    collect({ ...logo, hidden: undefined }, undefined, found);
    for (const f of found)
      add(f, {
        kind: "list",
        place: "Client logos",
        title: logo.name || undefined,
        hidden: logo.hidden || undefined,
      });
  }
  for (const study of studies) {
    const found: Found[] = [];
    collect({ ...study, hidden: undefined }, undefined, found);
    for (const f of found)
      add(f, { kind: "list", place: "Case studies", hidden: study.hidden || undefined });
  }

  const navFound: Found[] = [];
  collect(nav?.value, undefined, navFound);
  for (const f of navFound) add(f, { kind: "menu", place: "Menus & footer" });

  // Files that came with the site but no content points at (design images used by the theme's
  // CSS, old WordPress sizes...): listed too, with no uses.
  for (const m of uploads) {
    const src = `/media/${m.file}`;
    if (!map.has(src))
      map.set(src, {
        src,
        width: m.width,
        height: m.height,
        alt: m.alt,
        uses: [],
        origin: "upload",
      });
  }
  for (const [src, [width, height]] of Object.entries(siteImages))
    if (!map.has(src)) map.set(src, { src, width, height, alt: "", uses: [], origin: "site" });

  return [...map.values()];
}
