"use client";

import { useMemo, useState } from "react";
import { cx } from "@/lib/cx";
import { api, errorMessage, useApi } from "./api";
import { Button, Empty, Loading, Modal, Notice, Pagination } from "./ui";

export type PickedImage = { src: string; width: number; height: number; alt?: string };

export type MediaItem = PickedImage & {
  id: string;
  originalName: string;
  mime: string;
  size: number;
  alt: string;
  createdAt: string;
};

const LIMIT = 24;

/** Choose an image: one you uploaded (or upload one now), or one that ships with the site. */
export function MediaPicker({
  open,
  onClose,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (img: PickedImage) => void;
}) {
  const [tab, setTab] = useState<"library" | "site">("library");
  return (
    <Modal open={open} onClose={onClose} title="Choose an image" wide>
      <div className="adm-tabs" role="tablist">
        <button role="tab" aria-selected={tab === "library"} onClick={() => setTab("library")}>
          Uploaded images
        </button>
        <button role="tab" aria-selected={tab === "site"} onClick={() => setTab("site")}>
          Site images
        </button>
      </div>
      {open && (tab === "library" ? <Library onPick={onPick} /> : <SiteImages onPick={onPick} />)}
    </Modal>
  );
}

function Library({ onPick }: { onPick: (img: PickedImage) => void }) {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<{ items: MediaItem[]; total: number }>(
    `/admin/media?page=${page}&limit=${LIMIT}`,
  );
  return (
    <>
      <UploadButton
        onUploaded={(item) => {
          void reload();
          onPick(item);
        }}
      />
      {error && <Notice tone="error">{error}</Notice>}
      {loading && !data ? (
        <Loading shape="grid" rows={8} />
      ) : data && data.items.length === 0 ? (
        <Empty>No uploaded images yet. Upload one above.</Empty>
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

function SiteImages({ onPick }: { onPick: (img: PickedImage) => void }) {
  const { data, error } = useApi<{ items: PickedImage[] }>("/admin/media/site-images");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(60);
  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.items ?? []).filter((i) => !q || i.src.toLowerCase().includes(q));
  }, [data, query]);

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data) return <Loading shape="grid" rows={8} />;
  return (
    <>
      <input
        className="adm-input"
        type="search"
        placeholder="Filter by file name…"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setShown(60);
        }}
        aria-label="Filter images"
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

/** File input that uploads straight to the media library. */
export function UploadButton({
  onUploaded,
  className,
}: {
  onUploaded: (item: MediaItem) => void;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        {busy ? "Uploading…" : "Upload image"}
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
