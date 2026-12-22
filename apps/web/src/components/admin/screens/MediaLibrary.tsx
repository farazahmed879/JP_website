"use client";

import { useState } from "react";
import { api, errorMessage, useApi } from "../api";
import { type MediaItem, UploadButton } from "../MediaPicker";
import { SiteImages } from "./SiteImages";
import {
  Button,
  Empty,
  Loading,
  Modal,
  Notice,
  PageHeader,
  Pagination,
  formatBytes,
  formatDate,
  useToast,
  confirmDialog,
} from "../ui";

const LIMIT = 36;

/**
 * Media library: every image on the site with the pages it is on, and the images uploaded here
 * (alt text, delete).
 */
export function MediaLibrary() {
  const [tab, setTab] = useState<"all" | "uploads">("all");
  const [uploads, setUploads] = useState(0); // remounts the uploads list after an upload
  return (
    <>
      <PageHeader
        title="Media library"
        description="Every image on the site, with the page and section it appears on. Upload new images here to use them on any page."
        actions={
          <UploadButton
            onUploaded={() => {
              setUploads((n) => n + 1);
              setTab("uploads");
            }}
          />
        }
      />
      <div className="adm-tabs" role="tablist">
        <button role="tab" aria-selected={tab === "all"} onClick={() => setTab("all")}>
          All images on the site
        </button>
        <button role="tab" aria-selected={tab === "uploads"} onClick={() => setTab("uploads")}>
          Uploaded here
        </button>
      </div>
      {tab === "all" ? <SiteImages /> : <UploadedImages key={uploads} />}
    </>
  );
}

function UploadedImages() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const { data, error, reload } = useApi<{ items: MediaItem[]; total: number }>(
    `/admin/media?page=${page}&limit=${LIMIT}`,
  );
  const [open, setOpen] = useState<MediaItem | null>(null);
  const [alt, setAlt] = useState("");
  const [busy, setBusy] = useState(false);

  const show = (m: MediaItem) => {
    setOpen(m);
    setAlt(m.alt ?? "");
  };

  async function saveAlt() {
    if (!open) return;
    setBusy(true);
    try {
      await api(`/admin/media/${open.id}`, { method: "PATCH", body: { alt } });
      toast("success", "Alt text saved. (Images already placed on pages keep their own alt text.)");
      setOpen(null);
      await reload();
    } catch (err) {
      toast("error", errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!open) return;
    if (
      !(await confirmDialog({
        title: "Delete this image?",
        message: "Any page still using it will show a broken image. This cannot be undone.",
        confirmLabel: "Delete image",
        tone: "danger",
      }))
    )
      return;
    setBusy(true);
    try {
      await api(`/admin/media/${open.id}`, { method: "DELETE" });
      toast("success", "Image deleted.");
      setOpen(null);
      await reload();
    } catch (err) {
      toast("error", errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {error && <Notice tone="error">{error}</Notice>}
      {!data ? (
        <Loading shape="grid" />
      ) : data.items.length === 0 ? (
        <Empty>No images uploaded yet. Use “Upload image” above.</Empty>
      ) : (
        <div className="adm-pickgrid adm-pickgrid--library">
          {data.items.map((m) => (
            <button key={m.id} type="button" onClick={() => show(m)} title={m.originalName}>
              {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
              <img src={m.src} alt={m.alt} loading="lazy" />
              <span>{m.originalName}</span>
            </button>
          ))}
        </div>
      )}
      {data && <Pagination page={page} limit={LIMIT} total={data.total} onPage={setPage} />}

      <Modal
        open={open !== null}
        onClose={() => setOpen(null)}
        title={open?.originalName ?? "Image"}
        wide
        footer={
          <>
            <Button variant="danger" onClick={remove} busy={busy}>
              Delete
            </Button>
            <Button variant="primary" onClick={saveAlt} busy={busy}>
              Save alt text
            </Button>
          </>
        }
      >
        {open && (
          <div className="adm-mediadetail">
            {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
            <img src={open.src} alt={open.alt} />
            <dl className="adm-dl">
              <dt>Size</dt>
              <dd>
                {open.width}×{open.height} px · {formatBytes(open.size)}
              </dd>
              <dt>Uploaded</dt>
              <dd>{formatDate(open.createdAt)}</dd>
              <dt>Address</dt>
              <dd>
                <code>{open.src}</code>{" "}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    void navigator.clipboard
                      .writeText(open.src)
                      .then(() => toast("success", "Copied."))
                  }
                >
                  Copy
                </Button>
              </dd>
            </dl>
            <label className="adm-sublabel" htmlFor="media-alt">
              Default alt text (describes the image)
            </label>
            <input
              id="media-alt"
              className="adm-input"
              value={alt}
              maxLength={300}
              onChange={(e) => setAlt(e.target.value)}
            />
          </div>
        )}
      </Modal>
    </>
  );
}
