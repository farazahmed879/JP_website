"use client";

import { useRef, useState } from "react";
import { isLucideSrc } from "@/components/ui/LucideIcon";
import { cx } from "@/lib/cx";
import { NumericInput } from "./NumericInput";

export type ImageFrameValue = {
  imageScale?: number;
  imagePosX?: number;
  imagePosY?: number;
};

const FOCAL_POINTS: readonly { label: string; x: number; y: number }[] = [
  { label: "Top Left", x: 0, y: 0 },
  { label: "Top Center", x: 50, y: 0 },
  { label: "Top Right", x: 100, y: 0 },
  { label: "Center Left", x: 0, y: 50 },
  { label: "Center", x: 50, y: 50 },
  { label: "Center Right", x: 100, y: 50 },
  { label: "Bottom Left", x: 0, y: 100 },
  { label: "Bottom Center", x: 50, y: 100 },
  { label: "Bottom Right", x: 100, y: 100 },
];

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)));

/**
 * Reusable interactive Drag-to-Pan Focal Pad, Scale (Zoom) & Position (X / Y) control for any
 * image, card photo, or background-image frame across all native sections and Custom Sections.
 */
export function ImageFrameControl({
  value,
  previewSrc,
  imageFit = "cover",
  disabled,
  onChange,
}: {
  value: ImageFrameValue;
  /** Optional image URL to display an interactive drag-to-pan focal stage right in the inspector. */
  previewSrc?: string;
  imageFit?: "cover" | "contain" | "fill";
  disabled?: boolean;
  onChange: (next: ImageFrameValue, coalesce?: boolean) => void;
}) {
  const scale = value.imageScale ?? 100;
  const posX = value.imagePosX ?? 50;
  const posY = value.imagePosY ?? 50;
  const isModified = scale !== 100 || posX !== 50 || posY !== 50;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const patch = (partial: Partial<ImageFrameValue>, coalesce = false) => {
    const nextScale = partial.imageScale !== undefined ? partial.imageScale : value.imageScale;
    const nextX = partial.imagePosX !== undefined ? partial.imagePosX : value.imagePosX;
    const nextY = partial.imagePosY !== undefined ? partial.imagePosY : value.imagePosY;
    onChange(
      {
        imageScale: nextScale === 100 ? undefined : nextScale,
        imagePosX: nextX === 50 && nextY === 50 ? undefined : nextX,
        imagePosY: nextX === 50 && nextY === 50 ? undefined : nextY,
      },
      coalesce,
    );
  };

  const applyPointer = (clientX: number, clientY: number, isEnd: boolean) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clamp(((clientX - rect.left) / Math.max(1, rect.width)) * 100, 0, 100);
    const y = clamp(((clientY - rect.top) / Math.max(1, rect.height)) * 100, 0, 100);
    patch({ imagePosX: x, imagePosY: y }, !isEnd);
  };

  const startPan = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    setDragging(true);
    applyPointer(e.clientX, e.clientY, false);

    const onMove = (ev: PointerEvent) => applyPointer(ev.clientX, ev.clientY, false);
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setDragging(false);
      applyPointer(ev.clientX, ev.clientY, true);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const showVisualStage = Boolean(previewSrc && !isLucideSrc(previewSrc));

  return (
    <div className="adm-ri__framebox">
      <div className="adm-ri__ctrlhead">
        <span className="adm-ri__ctrllabel">Scale &amp; Focal Position</span>
        {isModified && (
          <button
            type="button"
            className="adm-ri__clearbtn"
            disabled={disabled}
            onClick={() =>
              onChange({
                imageScale: undefined,
                imagePosX: undefined,
                imagePosY: undefined,
              })
            }
          >
            Reset
          </button>
        )}
      </div>

      {/* Interactive Drag-to-Focus Visual Pad */}
      {showVisualStage && (
        <div className="adm-ri__panwrap">
          <div
            ref={stageRef}
            className={cx("adm-ri__panstage", dragging && "is-dragging", disabled && "is-disabled")}
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-label="Drag to set image focal point"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={posX}
            aria-valuetext={`Focal point X ${posX}%, Y ${posY}%, Scale ${scale}%`}
            title="Click or drag anywhere to keep that area centered in the frame"
            onPointerDown={startPan}
            onKeyDown={(e) => {
              if (disabled) return;
              const step = e.shiftKey ? 10 : 2;
              if (e.key === "ArrowLeft") {
                e.preventDefault();
                patch({ imagePosX: clamp(posX - step, 0, 100), imagePosY: posY });
              } else if (e.key === "ArrowRight") {
                e.preventDefault();
                patch({ imagePosX: clamp(posX + step, 0, 100), imagePosY: posY });
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                patch({ imagePosX: posX, imagePosY: clamp(posY - step, 0, 100) });
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                patch({ imagePosX: posX, imagePosY: clamp(posY + step, 0, 100) });
              }
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- interactive focal point preview */}
            <img
              src={previewSrc}
              alt=""
              draggable={false}
              className="adm-ri__panimg"
              style={{
                objectFit: imageFit,
                objectPosition: `${posX}% ${posY}%`,
                transformOrigin: `${posX}% ${posY}%`,
                transform: scale !== 100 ? `scale(${scale / 100})` : undefined,
              }}
            />
            <span className="adm-ri__pangrid" aria-hidden="true" />
            <span
              className="adm-ri__pandot"
              style={{ left: `${posX}%`, top: `${posY}%` }}
              aria-hidden="true"
            />
            <span className="adm-ri__panpill" aria-hidden="true">
              {posX}%, {posY}% · {scale}%
            </span>
          </div>
          <small className="adm-ri__panhint">
            Click or drag on the preview to set the focus area.
          </small>
        </div>
      )}

      {/* Scale / Zoom */}
      <div className="adm-ri__ctrl">
        <div className="adm-ri__ctrlhead">
          <span className="adm-ri__ctrllabel">Scale (Zoom)</span>
          <span className="adm-ri__hex">{scale}%</span>
        </div>
        <div className="adm-ri__sliderrow">
          <input
            type="range"
            min={50}
            max={250}
            step={1}
            disabled={disabled}
            value={scale}
            aria-label="Image scale percentage"
            onChange={(e) => patch({ imageScale: clamp(Number(e.target.value), 50, 250) }, true)}
          />
          <div className="adm-ri__numbox adm-ri__numbox--sm">
            <NumericInput
              min={50}
              max={250}
              disabled={disabled}
              value={scale}
              fallback={100}
              allowEmpty={false}
              aria-label="Image scale numeric value"
              onChange={(n) => n !== undefined && patch({ imageScale: n }, true)}
            />
            <em>%</em>
          </div>
        </div>
      </div>

      {/* 3x3 Focal Alignment Matrix + X/Y Sliders */}
      <div className="adm-ri__focalrow">
        <div className="adm-ri__focalgrid" role="group" aria-label="Focal point presets">
          {FOCAL_POINTS.map((pt) => {
            const active = posX === pt.x && posY === pt.y;
            return (
              <button
                key={pt.label}
                type="button"
                disabled={disabled}
                className={cx("adm-ri__focaldot", active && "is-active")}
                title={`Focus ${pt.label} (${pt.x}%, ${pt.y}%)`}
                aria-label={`Focus ${pt.label}`}
                aria-pressed={active}
                onClick={() =>
                  onChange({
                    imageScale: scale === 100 ? undefined : scale,
                    imagePosX: pt.x === 50 && pt.y === 50 ? undefined : pt.x,
                    imagePosY: pt.x === 50 && pt.y === 50 ? undefined : pt.y,
                  })
                }
              >
                <span />
              </button>
            );
          })}
        </div>

        <div className="adm-ri__focalaxes">
          <div className="adm-ri__ctrl">
            <div className="adm-ri__ctrlhead">
              <span className="adm-ri__ctrllabel">Position X</span>
              <span className="adm-ri__hex">{posX}%</span>
            </div>
            <div className="adm-ri__sliderrow">
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                disabled={disabled}
                value={posX}
                aria-label="Horizontal focal position"
                onChange={(e) =>
                  patch({ imagePosX: clamp(Number(e.target.value), 0, 100), imagePosY: posY }, true)
                }
              />
            </div>
          </div>

          <div className="adm-ri__ctrl">
            <div className="adm-ri__ctrlhead">
              <span className="adm-ri__ctrllabel">Position Y</span>
              <span className="adm-ri__hex">{posY}%</span>
            </div>
            <div className="adm-ri__sliderrow">
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                disabled={disabled}
                value={posY}
                aria-label="Vertical focal position"
                onChange={(e) =>
                  patch({ imagePosX: posX, imagePosY: clamp(Number(e.target.value), 0, 100) }, true)
                }
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
