"use client";

import { cx } from "@/lib/cx";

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
 * Reusable Scale (Zoom) & Focal Position (X / Y) control for any image or background-image frame
 * across all native sections and Custom Section components.
 */
export function ImageFrameControl({
  value,
  disabled,
  onChange,
}: {
  value: ImageFrameValue;
  disabled?: boolean;
  onChange: (next: ImageFrameValue, coalesce?: boolean) => void;
}) {
  const scale = value.imageScale ?? 100;
  const posX = value.imagePosX ?? 50;
  const posY = value.imagePosY ?? 50;
  const isModified = scale !== 100 || posX !== 50 || posY !== 50;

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

  return (
    <div className="adm-ri__framebox">
      <div className="adm-ri__ctrlhead">
        <span className="adm-ri__ctrllabel">Scale &amp; Position in Frame</span>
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
            step={5}
            disabled={disabled}
            value={scale}
            aria-label="Image scale percentage"
            onChange={(e) => patch({ imageScale: clamp(Number(e.target.value), 50, 250) }, true)}
          />
          <div className="adm-ri__numbox adm-ri__numbox--sm">
            <input
              type="number"
              min={50}
              max={250}
              disabled={disabled}
              value={scale}
              aria-label="Image scale numeric value"
              onChange={(e) =>
                patch({ imageScale: clamp(Number(e.target.value) || 100, 50, 250) }, true)
              }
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
                title={`Align ${pt.label} (${pt.x}%, ${pt.y}%)`}
                aria-label={`Align ${pt.label}`}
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
