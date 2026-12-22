"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { api } from "../api";
import {
  BLUEPRINT_CATEGORIES,
  BLUEPRINT_LIST,
  type BlueprintCategory,
  type BlueprintId,
  type BlueprintMeta,
  buildBlueprintContent,
} from "./blueprints";
import { sectionDisplayName } from "./layers";

/**
 * Visual template picker for a new page. Each blueprint is rendered with the real site layout
 * (through the editor's live preview, `?static=1`) using the page's own title, so what you pick
 * is what you get. Thumbnails show the top of the page; the large preview can be scrolled.
 */

/** Width the page is laid out at inside a preview (a typical desktop). */
const PAGE_WIDTH = 1440;
/** Height of the "browser window" a thumbnail shows, at PAGE_WIDTH. */
const THUMB_VIEWPORT = 900;

type PreviewUrls = Partial<Record<BlueprintId, string>>;

/** Send every blueprint (built with the page's title) to the live preview store; get iframe URLs. */
function usePreviewUrls(title: string, slug: string) {
  const [urls, setUrls] = useState<PreviewUrls>({});
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void Promise.all(
      BLUEPRINT_LIST.filter((b) => b.id !== "blank").map(async (b) => {
        const content = buildBlueprintContent(b.id, { title, slug });
        const { token } = await api<{ token: string }>(
          `/admin/pages/live-preview?slug=${encodeURIComponent(slug)}`,
          { method: "POST", body: { content } },
        );
        return [b.id, `/admin/live-preview/${token}?static=1`] as const;
      }),
    ).then(
      (pairs) => !cancelled && setUrls(Object.fromEntries(pairs)),
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
    };
  }, [title, slug]);

  return { urls, failed };
}

/** Keeps `scale` = element width / PAGE_WIDTH, and the element's height. */
function useFit<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [box, setBox] = useState({ scale: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setBox({ scale: width / PAGE_WIDTH, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, ...box };
}

function BlankArt() {
  return (
    <div className="adm-bpg__blank" aria-hidden="true">
      <span>+</span>
      <small>Empty page</small>
    </div>
  );
}

/** The top of the page, scaled down. Not interactive: the card around it is the button. */
function Thumb({ url, label }: { url?: string; label: string }) {
  const { ref, scale } = useFit<HTMLDivElement>();
  const [loaded, setLoaded] = useState(false);
  return (
    <div ref={ref} className={cx("adm-bpg__thumb", !loaded && "is-loading")}>
      {url && scale > 0 && (
        <iframe
          src={url}
          title={`${label} preview`}
          tabIndex={-1}
          aria-hidden="true"
          loading="lazy"
          onLoad={() => setLoaded(true)}
          style={{
            width: PAGE_WIDTH,
            height: THUMB_VIEWPORT,
            transform: `scale(${scale})`,
          }}
        />
      )}
    </div>
  );
}

/**
 * The selected blueprint at a readable size. The iframe itself ignores the pointer (so no link in
 * it can be followed); the wheel over it scrolls the page inside.
 */
function LargePreview({ url, label }: { url?: string; label: string }) {
  const { ref, scale, height } = useFit<HTMLDivElement>();
  const frame = useRef<HTMLIFrameElement>(null);
  // The URL whose page has finished loading: a newly selected template shows the shimmer again.
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const loaded = url !== undefined && loadedUrl === url;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const win = frame.current?.contentWindow;
      if (!win || scale <= 0) return;
      e.preventDefault();
      win.scrollBy({ top: e.deltaY / scale, behavior: "instant" });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [ref, scale]);

  return (
    <div ref={ref} className={cx("adm-bpg__large", !loaded && "is-loading")}>
      {url && scale > 0 && height > 0 && (
        <iframe
          key={url}
          ref={frame}
          src={url}
          title={`${label} full preview`}
          tabIndex={-1}
          onLoad={() => setLoadedUrl(url)}
          style={{
            width: PAGE_WIDTH,
            height: height / scale,
            transform: `scale(${scale})`,
          }}
        />
      )}
    </div>
  );
}

export function BlueprintGallery({
  title,
  slug,
  value,
  onChange,
  onChoose,
}: {
  title: string;
  slug: string;
  value: BlueprintId;
  onChange: (id: BlueprintId) => void;
  /** Double-click on a card: pick it and go on to the next step. */
  onChoose: (id: BlueprintId) => void;
}) {
  const { urls, failed } = usePreviewUrls(title, slug);
  const [category, setCategory] = useState<BlueprintCategory | "All">("All");

  const visible = BLUEPRINT_LIST.filter((b) => category === "All" || b.category === category);
  const selected: BlueprintMeta = BLUEPRINT_LIST.find((b) => b.id === value) ?? BLUEPRINT_LIST[0]!;

  // Section names of the selected blueprint, in page order.
  const sectionNames = useMemo(
    () =>
      buildBlueprintContent(selected.id, { title, slug }).sections.map((s) =>
        sectionDisplayName(s.type),
      ),
    [selected.id, title, slug],
  );

  return (
    <div className="adm-bpg">
      <div className="adm-bpg__browse">
        <div className="adm-bpg__filters" role="tablist" aria-label="Template categories">
          {(["All", ...BLUEPRINT_CATEGORIES] as const).map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={category === c}
              className={cx("adm-bpg__chip", category === c && "is-active")}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
        {failed && (
          <p className="adm-hint">Previews couldn&apos;t load. You can still pick a template.</p>
        )}
        <div className="adm-bpg__grid" role="radiogroup" aria-label="Page templates">
          {visible.map((b) => (
            <button
              key={b.id}
              type="button"
              role="radio"
              aria-checked={b.id === value}
              className={cx("adm-bpg__card", b.id === value && "is-selected")}
              onClick={() => onChange(b.id)}
              onDoubleClick={() => onChoose(b.id)}
              title={`${b.name}: double-click to use it and continue`}
            >
              {b.id === "blank" ? <BlankArt /> : <Thumb url={urls[b.id]} label={b.name} />}
              <span className="adm-bpg__cardmeta">
                <strong>{b.name}</strong>
                <span className="adm-bpg__badge">{b.badge}</span>
              </span>
              {b.id === value && (
                <span className="adm-bpg__check" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <aside className="adm-bpg__detail" aria-label="Selected template">
        {selected.id === "blank" ? (
          <div className="adm-bpg__large adm-bpg__large--blank">
            <BlankArt />
          </div>
        ) : (
          <LargePreview url={urls[selected.id]} label={selected.name} />
        )}
        <div className="adm-bpg__info">
          <div className="adm-bpg__info-head">
            <h3>{selected.name}</h3>
            <span className="adm-bpg__badge">{selected.badge}</span>
          </div>
          <p>{selected.description}</p>
          {sectionNames.length > 0 && (
            <ol className="adm-bpg__sections" aria-label="Sections on this page">
              {sectionNames.map((name, i) => (
                <li key={i}>{name}</li>
              ))}
            </ol>
          )}
          {selected.id !== "blank" && (
            <small className="adm-hint">Scroll the preview to see the whole page.</small>
          )}
        </div>
      </aside>
    </div>
  );
}
