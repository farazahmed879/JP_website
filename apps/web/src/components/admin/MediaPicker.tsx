"use client";

import { createElement, useEffect, useMemo, useState } from "react";
import { LUCIDE_CATEGORIES, type LucideCategory, lucideSrc } from "@/components/ui/LucideIcon";
import { cx } from "@/lib/cx";
import { api, errorMessage, useApi } from "./api";
import type { LibraryIcon } from "./lucide-library";
import { Button, Empty, Loading, Modal, Notice, Pagination } from "./ui";

export type PickedImage = {
  src: string;
  width: number;
  height: number;
  alt?: string;
  iconColor?: string;
  iconBgColor?: string;
};

export type MediaItem = PickedImage & {
  id: string;
  originalName: string;
  mime: string;
  size: number;
  alt: string;
  createdAt: string;
};

export type MediaPickerKind = "image" | "icon";
export type MediaPickerTab = "library" | "site" | "lucide";

const LIMIT = 24;

/**
 * Choose an image or icon: one you uploaded (or upload one now), one that ships with the site,
 * or a vector icon from the Lucide React library.
 */
export function MediaPicker({
  open,
  onClose,
  onPick,
  kind = "image",
  replacing = false,
  initialTab,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (img: PickedImage) => void;
  /** Adapts titles, tabs, and upload labels between general images and icons. */
  kind?: MediaPickerKind;
  /** When true, icon modals read "Change icon" and image modals read "Change image". */
  replacing?: boolean;
  /** Optional starting tab when opened (e.g. `"lucide"` for "Add from library"). */
  initialTab?: MediaPickerTab;
}) {
  const isIcon = kind === "icon";
  const modalTitle = isIcon
    ? replacing
      ? "Change icon"
      : "Choose an icon"
    : replacing
      ? "Change image"
      : "Choose an image";

  return (
    <Modal open={open} onClose={onClose} title={modalTitle} wide>
      {open && (
        <MediaPickerBody
          key={initialTab ?? "library"}
          kind={kind}
          initialTab={initialTab ?? "library"}
          onPick={onPick}
        />
      )}
    </Modal>
  );
}

function MediaPickerBody({
  kind,
  initialTab,
  onPick,
}: {
  kind: MediaPickerKind;
  initialTab: MediaPickerTab;
  onPick: (img: PickedImage) => void;
}) {
  const [tab, setTab] = useState<MediaPickerTab>(initialTab);
  const isIcon = kind === "icon";

  return (
    <>
      <div
        className="adm-tabs"
        role="tablist"
        aria-label={isIcon ? "Icon sources" : "Media sources"}
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "library"}
          onClick={() => setTab("library")}
        >
          {isIcon ? "Uploaded icons" : "Uploaded images"}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "site"}
          onClick={() => setTab("site")}
        >
          {isIcon ? "Site icons" : "Site images"}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "lucide"}
          onClick={() => setTab("lucide")}
        >
          Add from library
        </button>
      </div>
      {tab === "library" ? (
        <Library kind={kind} onPick={onPick} />
      ) : tab === "site" ? (
        <SiteImages kind={kind} onPick={onPick} />
      ) : (
        <LucideLibrary onPick={onPick} />
      )}
    </>
  );
}

function Library({ kind, onPick }: { kind: MediaPickerKind; onPick: (img: PickedImage) => void }) {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<{ items: MediaItem[]; total: number }>(
    `/admin/media?page=${page}&limit=${LIMIT}`,
  );
  const isIcon = kind === "icon";
  return (
    <>
      <UploadButton
        kind={kind}
        onUploaded={(item) => {
          void reload();
          onPick(item);
        }}
      />
      {error && <Notice tone="error">{error}</Notice>}
      {loading && !data ? (
        <Loading shape="grid" rows={8} />
      ) : data && data.items.length === 0 ? (
        <Empty>
          {isIcon
            ? "No uploaded icons yet. Upload one above or switch to Add from library."
            : "No uploaded images yet. Upload one above."}
        </Empty>
      ) : (
        <div className="adm-pickgrid">
          {data?.items.map((m) => (
            <button key={m.id} type="button" onClick={() => onPick(m)} title={m.originalName}>
              {/* eslint-disable-next-line @next/next/no-img-element -- thumbnails of uploads */}
              <img src={m.src} alt={m.alt} loading="lazy" />
              <span>
                {m.width}×{m.height}
              </span>
            </button>
          ))}
        </div>
      )}
      {data && <Pagination page={page} limit={LIMIT} total={data.total} onPage={setPage} />}
    </>
  );
}

function SiteImages({
  kind,
  onPick,
}: {
  kind: MediaPickerKind;
  onPick: (img: PickedImage) => void;
}) {
  const { data, error } = useApi<{ items: PickedImage[] }>("/admin/media/site-images");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(60);
  const isIcon = kind === "icon";

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = (data?.items ?? []).filter((i) => !q || i.src.toLowerCase().includes(q));
    if (!isIcon) return filtered;
    // Prioritize SVG & icon files first when picking an icon.
    const score = (src: string) => {
      const low = src.toLowerCase();
      if (low.endsWith(".svg") && /icon|why-|step-|tab-icon|about\/image-/.test(low)) return 0;
      if (low.endsWith(".svg")) return 1;
      if (/icon/.test(low)) return 2;
      return 3;
    };
    return [...filtered].sort((a, b) => score(a.src) - score(b.src));
  }, [data, query, isIcon]);

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data) return <Loading shape="grid" rows={8} />;
  return (
    <>
      <input
        className="adm-input"
        type="search"
        placeholder={isIcon ? "Filter site icons by file name…" : "Filter by file name…"}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setShown(60);
        }}
        aria-label={isIcon ? "Filter site icons" : "Filter images"}
      />
      <div className="adm-pickgrid adm-pickgrid--site">
        {items.slice(0, shown).map((m) => (
          <button key={m.src} type="button" onClick={() => onPick(m)} title={m.src}>
            {/* eslint-disable-next-line @next/next/no-img-element -- thumbnails of site files */}
            <img src={m.src} alt="" loading="lazy" />
            <span>{m.src.split("/").pop()}</span>
          </button>
        ))}
      </div>
      {items.length > shown && (
        <Button size="sm" onClick={() => setShown((n) => n + 60)}>
          Show more ({items.length - shown} left)
        </Button>
      )}
    </>
  );
}

/** Icons shown at first, and added by each "Show more". */
const ICONS_STEP = 240;

function LucideLibrary({ onPick }: { onPick: (img: PickedImage) => void }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<LucideCategory>("All");
  const [shown, setShown] = useState(ICONS_STEP);
  const [library, setLibrary] = useState<LibraryIcon[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // The whole library is large, so it is only downloaded when this tab opens.
  useEffect(() => {
    let live = true;
    import("./lucide-library").then(
      (m) => live && setLibrary(m.LUCIDE_LIBRARY),
      () => live && setError("The icon library could not be loaded. Reload the page to try again."),
    );
    return () => {
      live = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return (library ?? []).filter(
      (icon) =>
        (category === "All" || icon.category === category) &&
        words.every((word) => icon.search.includes(word)),
    );
  }, [library, query, category]);

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!library) return <Loading shape="grid" rows={8} />;

  return (
    <div className="adm-lucide-lib">
      <div className="adm-lucide-lib__bar">
        <input
          className="adm-input adm-lucide-lib__search"
          type="search"
          placeholder="Search Lucide React icons (e.g. shield, cloud, rocket, chart)…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(ICONS_STEP);
          }}
          aria-label="Search Lucide React icon library"
          autoFocus
        />
        <span className="adm-lucide-lib__badge" title="Powered by lucide-react">
          Lucide React · {filtered.length.toLocaleString("en")}
        </span>
      </div>

      <div className="adm-lucide-lib__cats" role="tablist" aria-label="Icon categories">
        {LUCIDE_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              className={cx("adm-lucide-lib__cat", active && "is-active")}
              onClick={() => {
                setCategory(cat);
                setShown(ICONS_STEP);
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <p className="adm-lucide-lib__hint">
        Click any icon to insert it. Once added, customize its <strong>Outline Color</strong> and{" "}
        <strong>Background Color</strong> directly in the inspector.
      </p>

      {filtered.length === 0 ? (
        <Empty>No Lucide icons match &ldquo;{query}&rdquo;. Try another keyword or category.</Empty>
      ) : (
        <div className="adm-lucide-grid" role="list" aria-label="Lucide React icons">
          {filtered.slice(0, shown).map((entry) => {
            return (
              <button
                key={entry.slug}
                type="button"
                className="adm-lucide-tile"
                title={`${entry.label} (${entry.slug})`}
                onClick={() =>
                  onPick({
                    src: lucideSrc(entry.slug),
                    width: 40,
                    height: 40,
                    alt: `${entry.label} icon`,
                    iconColor: "#1e1e1e",
                  })
                }
              >
                <span className="adm-lucide-tile__glyph" aria-hidden="true">
                  <svg
                    width={24}
                    height={24}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {entry.shapes.map(([tag, attrs], i) =>
                      createElement(tag, { key: i, ...attrs }),
                    )}
                  </svg>
                </span>
                <span className="adm-lucide-tile__name">{entry.label}</span>
              </button>
            );
          })}
        </div>
      )}
      {filtered.length > shown && (
        <Button size="sm" onClick={() => setShown((n) => n + ICONS_STEP)}>
          Show more ({(filtered.length - shown).toLocaleString("en")} left)
        </Button>
      )}
    </div>
  );
}

/** File input that uploads straight to the media library. */
export function UploadButton({
  onUploaded,
  className,
  kind = "image",
}: {
  onUploaded: (item: MediaItem) => void;
  className?: string;
  kind?: MediaPickerKind;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isIcon = kind === "icon";

  async function upload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    if (file.size > 10 * 1024 * 1024) {
      setError("That file is larger than 10 MB.");
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const { item } = await api<{ item: MediaItem }>("/admin/media", {
        method: "POST",
        body: form,
      });
      onUploaded(item);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cx("adm-upload", className)}>
      <label className={cx("adm-btn adm-btn--primary", busy && "is-busy")}>
        {busy ? "Uploading…" : isIcon ? "Upload icon" : "Upload image"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          disabled={busy}
          onChange={(e) => {
            void upload(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      <small className="adm-hint">JPEG, PNG, WebP, GIF or AVIF, up to 10 MB.</small>
      {error && <small className="adm-error">{error}</small>}
    </div>
  );
}
