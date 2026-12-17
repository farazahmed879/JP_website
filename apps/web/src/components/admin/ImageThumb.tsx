"use client";

import { useState } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./icons";
import { Modal } from "./ui";

/** The viewer shows pictures at least this tall (enlarging small ones, never more than MAX_ZOOM). */
const VIEW_HEIGHT = 240;
const MAX_ZOOM = 4;

/**
 * A thumbnail that opens the picture at full size when clicked (an eye shows on hover), so editors
 * can check a logo or photo without leaving the form. Used in image fields and collection lists.
 */
export function ImageThumb({
  src,
  title,
  width,
  height,
  className,
}: {
  src: string;
  /** Names the picture in the viewer, e.g. the logo's name or the file name. */
  title?: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  /** Small pictures are enlarged (up to MAX_ZOOM) so a 60px logo can still be checked. */
  const [view, setView] = useState({ zoom: 1, height: 0 });
  const zoom = view.zoom;
  const file = src.split("/").pop() ?? src;
  const name = title || file;
  const known = width && height && width > 1 && height > 1;

  return (
    <>
      <button
        type="button"
        className={cx("adm-thumbview", className)}
        onClick={() => setOpen(true)}
        title="View full size"
        aria-label={`View ${name} full size`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of any size/type */}
        <img src={src} alt="" loading="lazy" />
        <span className="adm-thumbview__eye" aria-hidden="true">
          <Icon name="eye" />
        </span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={name} wide>
        <div className="adm-viewer">
          {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of any size/type */}
          <img
            src={src}
            alt={name}
            style={zoom > 1 ? { height: `${Math.round(view.height * zoom)}px` } : undefined}
            onLoad={(e) => {
              const h = e.currentTarget.naturalHeight;
              setView({
                zoom: h > 0 ? Math.min(MAX_ZOOM, Math.max(1, VIEW_HEIGHT / h)) : 1,
                height: h,
              });
            }}
          />
        </div>
        <p className="adm-viewer__meta">
          <code>{file}</code>
          {known && (
            <span>
              {width} × {height} px
            </span>
          )}
          {zoom > 1 && <span>Shown {Math.round(zoom * 10) / 10}× larger</span>}
          <a href={src} target="_blank" rel="noopener">
            Open in new tab ↗
          </a>
        </p>
      </Modal>
    </>
  );
}
