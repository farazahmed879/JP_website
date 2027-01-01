"use client";

import type { ComponentLayout, ComponentOverlayType, ComponentStyleOverride } from "@jp/schemas";
import { cx } from "@/lib/cx";
import { BREAKPOINT_LABELS, type ResponsiveBreakpoint } from "../devicePresets";
import { FigmaColorControl } from "./FigmaColorControl";

type LayoutBucketKey =
  | "layout"
  | "medium"
  | "macbook"
  | "laptop"
  | "tabletLandscape"
  | "tablet"
  | "mobileLandscape"
  | "mobile"
  | "mobileSm";

const LAYOUT_KEY: Record<ResponsiveBreakpoint, LayoutBucketKey> = {
  desktop: "layout",
  medium: "medium",
  macbook: "macbook",
  laptop: "laptop",
  tabletLandscape: "tabletLandscape",
  tablet: "tablet",
  mobileLandscape: "mobileLandscape",
  mobile: "mobile",
  mobileSm: "mobileSm",
};

const OVERLAY_MODES: readonly {
  value: "default" | ComponentOverlayType;
  label: string;
  title: string;
}[] = [
  { value: "default", label: "Default", title: "Use the theme default overlay" },
  { value: "none", label: "None", title: "Remove overlay on this screen" },
  { value: "solid", label: "Solid", title: "Uniform translucent color tint" },
  { value: "gradient", label: "Gradient", title: "Directional fade behind text" },
  { value: "radial", label: "Vignette", title: "Soft radial edge/vignette overlay" },
];

const DIRECTION_PRESETS: readonly { label: string; angle: number; title: string }[] = [
  { label: "→", angle: 90, title: "Left to Right (90°)" },
  { label: "←", angle: 270, title: "Right to Left (270°)" },
  { label: "↓", angle: 180, title: "Top to Bottom (180°)" },
  { label: "↑", angle: 0, title: "Bottom to Top (0°)" },
  { label: "↘", angle: 135, title: "Diagonal (135°)" },
];

const QUICK_PRESETS: readonly {
  label: string;
  title: string;
  patch: Partial<ComponentLayout>;
}[] = [
  {
    label: "Dark Left",
    title: "Strong dark fade on the left for light text",
    patch: {
      overlayType: "gradient",
      overlayColor: "#000000",
      overlayColor2: undefined,
      overlayAngle: 90,
      overlayOpacity: 85,
      overlayCoverage: 70,
    },
  },
  {
    label: "Full Dark",
    title: "Even dark scrim over the entire image",
    patch: {
      overlayType: "solid",
      overlayColor: "#000000",
      overlayColor2: undefined,
      overlayOpacity: 55,
      overlayCoverage: undefined,
      overlayAngle: undefined,
    },
  },
  {
    label: "Bottom Fade",
    title: "Dark bottom gradient for captions & card titles",
    patch: {
      overlayType: "gradient",
      overlayColor: "#000000",
      overlayColor2: undefined,
      overlayAngle: 0,
      overlayOpacity: 85,
      overlayCoverage: 65,
    },
  },
  {
    label: "Full Fade",
    title: "Full-width dark left fade (ideal for mobile text readability)",
    patch: {
      overlayType: "gradient",
      overlayColor: "#000000",
      overlayColor2: undefined,
      overlayAngle: 90,
      overlayOpacity: 85,
      overlayCoverage: 100,
    },
  },
];

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)));

function previewBackground(layout: ComponentLayout): { background: string; opacity: number } {
  const mode = layout.overlayType;
  if (mode === "none") return { background: "transparent", opacity: 0 };
  const c1 = layout.overlayColor ?? "#000000";
  const c2 = layout.overlayColor2 ?? "transparent";
  const op =
    layout.overlayOpacity !== undefined
      ? clamp(layout.overlayOpacity, 0, 100) / 100
      : mode === "solid"
        ? 0.55
        : 0.85;
  if (mode === "solid") return { background: c1, opacity: op };
  const cov = layout.overlayCoverage ?? 70;
  if (mode === "radial") {
    const inner = Math.max(0, 100 - cov);
    return {
      background: `radial-gradient(circle at center, ${c2} ${inner}%, ${c1} 100%)`,
      opacity: op,
    };
  }
  const angle = layout.overlayAngle ?? 90;
  const solidEnd = Math.round(cov * 0.25);
  const bg = layout.overlayColor2
    ? `linear-gradient(${angle}deg, ${c1} 0%, ${c2} ${cov}%)`
    : `linear-gradient(${angle}deg, ${c1} 0%, ${c1} ${solidEnd}%, transparent ${cov}%)`;
  return { background: bg, opacity: op };
}

/**
 * Dedicated Figma-style Inspector panel for editable Image Overlay (`OVL`) layers.
 * Saves overlay color, gradient direction, spread/coverage, opacity, and visibility strictly to
 * the active isolated screen breakpoint so mobile/tablet/desktop overlays never overwrite each other.
 */
export function ImageOverlayPanel({
  device,
  value,
  pageColors,
  disabled,
  onChange,
}: {
  device: ResponsiveBreakpoint;
  value: ComponentStyleOverride;
  pageColors: readonly string[];
  disabled?: boolean;
  onChange: (next: ComponentStyleOverride, coalesce?: boolean) => void;
}) {
  const bpKey = LAYOUT_KEY[device];
  const layout: ComponentLayout = value[bpKey] ?? {};

  const hasCustom = Boolean(
    layout.overlayType ||
    layout.overlayColor ||
    layout.overlayColor2 ||
    layout.overlayOpacity !== undefined ||
    layout.overlayAngle !== undefined ||
    layout.overlayCoverage !== undefined ||
    layout.hidden,
  );

  const activeMode: "default" | ComponentOverlayType =
    layout.overlayType ??
    (layout.overlayColor ||
    layout.overlayColor2 ||
    layout.overlayOpacity !== undefined ||
    layout.overlayAngle !== undefined ||
    layout.overlayCoverage !== undefined
      ? "gradient"
      : "default");

  const patchBp = (partial: Partial<ComponentLayout>, coalesce = false) => {
    const nextBp: ComponentLayout = { ...layout, ...partial };
    onChange({ ...value, [bpKey]: nextBp }, coalesce);
  };

  const resetScreenOverlay = () => {
    const nextBp: ComponentLayout = {
      ...layout,
      overlayType: undefined,
      overlayColor: undefined,
      overlayColor2: undefined,
      overlayOpacity: undefined,
      overlayAngle: undefined,
      overlayCoverage: undefined,
      hidden: undefined,
    };
    onChange({ ...value, [bpKey]: nextBp });
  };

  const isCustomColorMode = activeMode !== "default" && activeMode !== "none";
  const showDirection = activeMode === "gradient";
  const showSpread = activeMode === "gradient" || activeMode === "radial";
  const currentOpacity = layout.overlayOpacity ?? (activeMode === "solid" ? 55 : 85);
  const currentAngle = layout.overlayAngle ?? 90;
  const currentCoverage = layout.overlayCoverage ?? 70;
  const swatch = hasCustom
    ? previewBackground(layout)
    : {
        background: "linear-gradient(90deg, #000000 0%, rgba(0,0,0,0.6) 45%, transparent 85%)",
        opacity: 0.75,
      };

  return (
    <section className="adm-ri__card" aria-label="Image Overlay Controls">
      <div className="adm-ri__cardhead">
        <span className="adm-ri__cardtitle">Image Overlay</span>
        <span className={cx("adm-ri__devbadge", hasCustom && "is-dirty")}>
          {BREAKPOINT_LABELS[device]}
        </span>
      </div>

      <div className="adm-ri__cardbody">
        <p className="adm-hint adm-ri__bgcrop-hint">
          Saved for <strong>{BREAKPOINT_LABELS[device]}</strong> only. Adjusts the overlay layer
          between the image and foreground text.
        </p>

        {/* Live Overlay Swatch Strip */}
        <div className="adm-ri__ovswatch" aria-hidden="true">
          <span
            className="adm-ri__ovswatch-fill"
            style={{ background: swatch.background, opacity: swatch.opacity }}
          />
          <span className="adm-ri__ovswatch-sample">Sample Text Contrast</span>
        </div>

        {/* Global Layer Visibility (matches Left Layers Eye toggle) */}
        <div className="adm-ri__visrow">
          <div>
            <strong>Overlay Visibility</strong>
            <span>{value.hidden ? "Hidden on all screens" : "Visible on page"}</span>
          </div>
          <button
            type="button"
            disabled={disabled}
            className={cx("adm-ri__visbtn", value.hidden && "is-hidden")}
            onClick={() => onChange({ ...value, hidden: value.hidden ? undefined : true })}
          >
            <span>{value.hidden ? "Show Layer" : "Hide Layer"}</span>
          </button>
        </div>

        {/* Quick 1-click readability presets */}
        <div className="adm-ri__ctrl">
          <div className="adm-ri__ctrlhead">
            <span className="adm-ri__ctrllabel">Quick Presets</span>
          </div>
          <div className="adm-ri__ovpresets">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={disabled}
                className="adm-ri__ovpreset"
                title={preset.title}
                onClick={() => patchBp(preset.patch)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Overlay Type */}
        <div className="adm-ri__ctrl">
          <div className="adm-ri__ctrlhead">
            <span className="adm-ri__ctrllabel">Overlay Style</span>
          </div>
          <div className="adm-ri__segrow adm-ri__segrow--5">
            {OVERLAY_MODES.map((opt) => {
              const active = activeMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={disabled}
                  title={opt.title}
                  aria-pressed={active}
                  className={cx("adm-ri__segbtn", active && "is-active")}
                  onClick={() => {
                    if (opt.value === "default") {
                      resetScreenOverlay();
                    } else if (opt.value === "none") {
                      patchBp({
                        overlayType: "none",
                        overlayColor: undefined,
                        overlayColor2: undefined,
                        overlayOpacity: undefined,
                        overlayAngle: undefined,
                        overlayCoverage: undefined,
                      });
                    } else {
                      patchBp({
                        overlayType: opt.value,
                        overlayColor: layout.overlayColor ?? "#000000",
                        overlayOpacity: layout.overlayOpacity ?? (opt.value === "solid" ? 55 : 85),
                        overlayAngle:
                          opt.value === "gradient" ? (layout.overlayAngle ?? 90) : undefined,
                        overlayCoverage:
                          opt.value === "gradient" || opt.value === "radial"
                            ? (layout.overlayCoverage ?? 70)
                            : undefined,
                      });
                    }
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {isCustomColorMode && (
          <>
            {/* Primary Color */}
            <FigmaColorControl
              label={activeMode === "solid" ? "Overlay Color" : "Primary Color"}
              value={layout.overlayColor ?? "#000000"}
              pageColors={pageColors}
              disabled={disabled}
              onChange={(hex, coalesce) =>
                patchBp({ overlayType: activeMode, overlayColor: hex ?? "#000000" }, coalesce)
              }
            />

            {/* Optional Secondary Color for Gradient / Vignette */}
            {showSpread && (
              <FigmaColorControl
                label="End Color (blank = transparent)"
                value={layout.overlayColor2 ?? ""}
                pageColors={pageColors}
                disabled={disabled}
                onChange={(hex, coalesce) =>
                  patchBp({ overlayType: activeMode, overlayColor2: hex }, coalesce)
                }
              />
            )}

            {/* Gradient Direction + Custom Angle */}
            {showDirection && (
              <div className="adm-ri__ctrl">
                <div className="adm-ri__ctrlhead">
                  <span className="adm-ri__ctrllabel">Direction</span>
                  <span className="adm-ri__hex">{currentAngle}°</span>
                </div>
                <div className="adm-ri__segrow adm-ri__segrow--5">
                  {DIRECTION_PRESETS.map((dir) => {
                    const active = currentAngle === dir.angle;
                    return (
                      <button
                        key={dir.angle}
                        type="button"
                        disabled={disabled}
                        title={dir.title}
                        aria-pressed={active}
                        className={cx("adm-ri__segbtn", active && "is-active")}
                        onClick={() =>
                          patchBp({ overlayType: "gradient", overlayAngle: dir.angle })
                        }
                      >
                        {dir.label}
                      </button>
                    );
                  })}
                </div>
                <div className="adm-ri__sliderrow">
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={5}
                    disabled={disabled}
                    value={currentAngle}
                    aria-label="Overlay gradient angle"
                    onChange={(e) =>
                      patchBp(
                        {
                          overlayType: "gradient",
                          overlayAngle: clamp(Number(e.target.value), 0, 360),
                        },
                        true,
                      )
                    }
                  />
                  <div className="adm-ri__numbox adm-ri__numbox--sm">
                    <input
                      type="number"
                      min={0}
                      max={360}
                      disabled={disabled}
                      value={currentAngle}
                      aria-label="Overlay angle degrees"
                      onChange={(e) =>
                        patchBp(
                          {
                            overlayType: "gradient",
                            overlayAngle: clamp(Number(e.target.value) || 0, 0, 360),
                          },
                          true,
                        )
                      }
                    />
                    <em>°</em>
                  </div>
                </div>
              </div>
            )}

            {/* Opacity */}
            <div className="adm-ri__ctrl">
              <div className="adm-ri__ctrlhead">
                <span className="adm-ri__ctrllabel">Opacity</span>
                <span className="adm-ri__hex">{currentOpacity}%</span>
              </div>
              <div className="adm-ri__sliderrow">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  disabled={disabled}
                  value={currentOpacity}
                  aria-label="Overlay opacity percentage"
                  onChange={(e) =>
                    patchBp(
                      {
                        overlayType: activeMode,
                        overlayOpacity: clamp(Number(e.target.value), 0, 100),
                      },
                      true,
                    )
                  }
                />
                <div className="adm-ri__numbox adm-ri__numbox--sm">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    disabled={disabled}
                    value={currentOpacity}
                    aria-label="Overlay opacity numeric value"
                    onChange={(e) =>
                      patchBp(
                        {
                          overlayType: activeMode,
                          overlayOpacity: clamp(Number(e.target.value) || 0, 0, 100),
                        },
                        true,
                      )
                    }
                  />
                  <em>%</em>
                </div>
              </div>
            </div>

            {/* Spread / Coverage */}
            {showSpread && (
              <div className="adm-ri__ctrl">
                <div className="adm-ri__ctrlhead">
                  <span className="adm-ri__ctrllabel">Coverage / Spread</span>
                  <span className="adm-ri__hex">{currentCoverage}%</span>
                </div>
                <div className="adm-ri__sliderrow">
                  <input
                    type="range"
                    min={10}
                    max={100}
                    step={1}
                    disabled={disabled}
                    value={currentCoverage}
                    aria-label="Overlay coverage percentage"
                    onChange={(e) =>
                      patchBp(
                        {
                          overlayType: activeMode,
                          overlayCoverage: clamp(Number(e.target.value), 10, 100),
                        },
                        true,
                      )
                    }
                  />
                  <div className="adm-ri__numbox adm-ri__numbox--sm">
                    <input
                      type="number"
                      min={10}
                      max={100}
                      disabled={disabled}
                      value={currentCoverage}
                      aria-label="Overlay coverage numeric value"
                      onChange={(e) =>
                        patchBp(
                          {
                            overlayType: activeMode,
                            overlayCoverage: clamp(Number(e.target.value) || 10, 10, 100),
                          },
                          true,
                        )
                      }
                    />
                    <em>%</em>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Per-screen hide checkbox */}
        <label className="adm-check adm-ri__hideon">
          <input
            type="checkbox"
            disabled={disabled}
            checked={!!layout.hidden}
            onChange={(e) => patchBp({ hidden: e.target.checked || undefined })}
          />{" "}
          Hide overlay on {BREAKPOINT_LABELS[device].toLowerCase()} only
        </label>

        {hasCustom && (
          <button
            type="button"
            disabled={disabled}
            className="adm-ri__resetfull"
            onClick={resetScreenOverlay}
          >
            <span>Reset {BREAKPOINT_LABELS[device]} overlay</span>
          </button>
        )}
      </div>
    </section>
  );
}
