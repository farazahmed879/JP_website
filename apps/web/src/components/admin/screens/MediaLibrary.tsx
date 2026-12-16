"use client";

import { useState } from "react";
import { api, errorMessage, useApi } from "../api";
import { type MediaItem, UploadButton } from "../MediaPicker";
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
} from "../ui";

const LIMIT = 36;

export function MediaLibrary() {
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
    if (!window.confirm("Delete this image? Any page still using it will show a broken image."))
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
      <PageHeader
        title="Media library"
        description="Images you upload here can be used on any page. Images that came with the site are available in the image picker too."
        actions={<UploadButton onUploaded={() => (page === 1 ? void reload() : setPage(1))} />}
      />
      {error && <Notice tone="error">{error}</Notice>}
      {!data ? (
        <Loading />
      ) : data.items.length === 0 ? (
        <Empty>No images uploaded yet.</Empty>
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
