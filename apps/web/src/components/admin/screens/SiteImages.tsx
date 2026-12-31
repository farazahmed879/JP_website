"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Select } from "@/components/ui/Select";
import { useApi } from "../api";
import { ImageThumb } from "../ImageThumb";
import { humanize } from "../SchemaForm";
import { Badge, Button, Empty, Loading, Notice } from "../ui";

type ImageUse = {
  kind: "page" | "list" | "menu";
  place: string;
  slug?: string;
  section?: string;
  title?: string;
  hidden?: boolean;
};

type ImageRecord = {
  src: string;
  width: number | null;
  height: number | null;
  alt: string;
  uses: ImageUse[];
  origin: "site" | "upload";
};

const STEP = 48;
const UNUSED = "__unused__";
const LIST_LINKS: Record<string, string> = {
  // Managed inside their section on a page (the Home page has both).
  "Client logos": "/admin/pages/edit?slug=",
  "Case studies": "/admin/pages/edit?slug=",
  "Menus & footer": "/admin/navigation",
};

const sectionLabel = (section?: string) =>
  !section
    ? ""
    : section === "seo"
      ? "Sharing image"
      : humanize(section).replace(/^Cta$/, "Call to action");

const editLink = (u: ImageUse) =>
  u.kind === "page"
    ? `/admin/pages/edit?slug=${encodeURIComponent(u.slug ?? "")}`
    : LIST_LINKS[u.place];

const textOfUse = (u: ImageUse) =>
  [u.place, sectionLabel(u.section), u.title].filter(Boolean).join(" ");

/**
 * Every image on the site, whether it came with the site or was uploaded, with the pages and
 * sections it appears in. Filter by page, search by file name, page, heading or alt text.
 */
export function SiteImages() {
  const { data, error } = useApi<{ items: ImageRecord[] }>("/admin/media/usage");
  const [query, setQuery] = useState("");
  const [where, setWhere] = useState("");
  const [shown, setShown] = useState(STEP);

  const items = data?.items;
  const places = useMemo(() => {
    const seen = new Map<string, number>();
    for (const i of items ?? [])
      for (const p of new Set(i.uses.map((u) => u.place))) seen.set(p, (seen.get(p) ?? 0) + 1);
    return [...seen.entries()];
  }, [items]);
  const unusedCount = useMemo(() => (items ?? []).filter((i) => !i.uses.length).length, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items ?? [])
      .filter((i) =>
        where === UNUSED ? i.uses.length === 0 : !where || i.uses.some((u) => u.place === where),
      )
      .filter(
        (i) =>
          !q ||
          i.src.toLowerCase().includes(q) ||
          i.alt.toLowerCase().includes(q) ||
          i.uses.some((u) => textOfUse(u).toLowerCase().includes(q)),
      )
      .sort((a, b) => Number(b.uses.length > 0) - Number(a.uses.length > 0));
  }, [items, query, where]);

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!items) return <Loading shape="grid" />;

  return (
    <>
      <div className="adm-filters">
        <input
          className="adm-input"
          type="search"
          placeholder="Search by file name, page, heading or alt text…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(STEP);
          }}
          aria-label="Search images"
        />
        <Select
          className="adm-input adm-input--auto"
          aria-label="Show images from"
          wide
          value={where}
          onChange={(v) => {
            setWhere(v);
            setShown(STEP);
          }}
          options={[
            { value: "", label: `All pages (${items.length})` },
            ...places.map(([p, n]) => ({ value: p, label: `${p} (${n})` })),
            { value: UNUSED, label: `Not placed on any page (${unusedCount})` },
          ]}
        />
      </div>
      <p className="adm-hint">
        Showing {Math.min(shown, filtered.length)} of {filtered.length} images. Click a picture to
        see it full size; click a page to open it in the editor.
      </p>

      {filtered.length === 0 ? (
        <Empty>No images match.</Empty>
      ) : (
        <ul className="adm-mediacards">
          {filtered.slice(0, shown).map((img) => (
            <MediaCard key={img.src} img={img} />
          ))}
        </ul>
      )}
      {filtered.length > shown && (
        <Button size="sm" onClick={() => setShown((n) => n + STEP)}>
          Show more ({filtered.length - shown} left)
        </Button>
      )}
    </>
  );
}

const MAX_USES = 3;

function MediaCard({ img }: { img: ImageRecord }) {
  const file = img.src.split("/").pop() ?? img.src;
  const first = img.uses[0];
  const name = first ? [first.place, first.title].filter(Boolean).join(" · ") : file;
  const [all, setAll] = useState(false);
  const uses = all ? img.uses : img.uses.slice(0, MAX_USES);

  return (
    <li className="adm-mediacard">
      <div className="adm-mediacard__thumb">
        <ImageThumb
          src={img.src}
          title={name}
          width={img.width ?? undefined}
          height={img.height ?? undefined}
        />
      </div>
      <div className="adm-mediacard__body">
        <strong className="adm-mediacard__file" title={img.src}>
          {file}
        </strong>
        <small className="adm-mediacard__meta">
          {img.width && img.height ? `${img.width}×${img.height}` : "—"} ·{" "}
          {img.origin === "upload" ? "Uploaded" : "Came with the site"}
        </small>
        {img.alt && (
          <small className="adm-mediacard__alt" title="Alt text">
            “{img.alt}”
          </small>
        )}
        {img.uses.length === 0 ? (
          <p className="adm-mediacard__none">
            {img.origin === "upload"
              ? "Not used on any page yet."
              : "Not placed on a page: a design file of the site, or an unused size."}
          </p>
        ) : (
          <ul className="adm-mediacard__uses">
            {uses.map((u, k) => {
              const href = editLink(u);
              const section = sectionLabel(u.section);
              return (
                <li key={k}>
                  {href ? <Link href={href}>{u.place}</Link> : <span>{u.place}</span>}
                  {section && <span className="adm-mediacard__section"> › {section}</span>}
                  {u.title && <span className="adm-mediacard__title"> — {u.title}</span>}
                  {u.hidden && (
                    <>
                      {" "}
                      <Badge>Hidden</Badge>
                    </>
                  )}
                </li>
              );
            })}
            {img.uses.length > MAX_USES && (
              <li>
                <button type="button" className="adm-linkbtn" onClick={() => setAll(!all)}>
                  {all ? "Show less" : `+ ${img.uses.length - MAX_USES} more`}
                </button>
              </li>
            )}
          </ul>
        )}
      </div>
    </li>
  );
}
