"use client";

import {
  CATEGORY_GRADIENT_PRESETS,
  type CategoryGradientPresetKey,
} from "@/components/sections/ServiceCategory";
import { cx } from "@/lib/cx";
import { FigmaColorControl } from "./FigmaColorControl";

export type GradientValue = {
  gradientTheme?: CategoryGradientPresetKey;
  gradientStart?: string;
  gradientEnd?: string;
  gradientAngle?: number;
};

const PRESET_ENTRIES = Object.entries(CATEGORY_GRADIENT_PRESETS) as Array<
  [
    Exclude<CategoryGradientPresetKey, "custom">,
    (typeof CATEGORY_GRADIENT_PRESETS)[Exclude<CategoryGradientPresetKey, "custom">],
  ]
>;

/**
 * Editable Service Category Gradient Theme control:
 * - 1-click brand presets (Software Blue, Platform Green, Augmentation Indigo, Charcoal, Amber)
 * - Custom start/end colors via FigmaColorControl (Libraries + Custom tabs) + angle slider
 */
export function CategoryGradientControl({
  value,
  pageColors,
  disabled,
  onChange,
}: {
  value: GradientValue;
  pageColors: readonly string[];
  disabled?: boolean;
  onChange: (next: GradientValue, coalesce?: boolean) => void;
}) {
  const theme: CategoryGradientPresetKey = value.gradientTheme ?? "software-blue";
  const basePreset =
    theme !== "custom"
      ? CATEGORY_GRADIENT_PRESETS[theme]
      : CATEGORY_GRADIENT_PRESETS["software-blue"];

  const start = theme === "custom" ? (value.gradientStart ?? basePreset.start) : basePreset.start;
  const end = theme === "custom" ? (value.gradientEnd ?? basePreset.end) : basePreset.end;
  const angle =
    typeof value.gradientAngle === "number" && Number.isFinite(value.gradientAngle)
      ? value.gradientAngle
      : basePreset.angle;

  const isCustom = theme === "custom";
  const isDefault =
    theme === "software-blue" &&
    !value.gradientStart &&
    !value.gradientEnd &&
    (value.gradientAngle === undefined || value.gradientAngle === 135);

  const selectPreset = (presetKey: Exclude<CategoryGradientPresetKey, "custom">) => {
    const p = CATEGORY_GRADIENT_PRESETS[presetKey];
    onChange({
      gradientTheme: presetKey,
      gradientStart: undefined,
      gradientEnd: undefined,
      gradientAngle: p.angle,
    });
  };

  return (
    <section className="adm-ri__card" aria-label="Category Gradient Theme">
      <div className="adm-ri__cardhead">
        <span className="adm-ri__cardtitle">Category Gradient Theme</span>
        {!isDefault && (
          <button
            type="button"
            className="adm-ri__clearbtn"
            disabled={disabled}
            onClick={() =>
              onChange({
                gradientTheme: "software-blue",
                gradientStart: undefined,
                gradientEnd: undefined,
                gradientAngle: undefined,
              })
            }
          >
            Reset
          </button>
        )}
      </div>

      <div className="adm-ri__cardbody">
        <div
          className="adm-ri__gradpreview"
          style={{
            backgroundImage: `linear-gradient(${angle}deg, ${start} 0%, ${end} 100%)`,
          }}
        >
          <span>{isCustom ? "Custom Gradient" : CATEGORY_GRADIENT_PRESETS[theme].label}</span>
          <code>{angle}°</code>
        </div>

        <div className="adm-ri__ctrl">
          <div className="adm-ri__ctrlhead">
            <span className="adm-ri__ctrllabel">Service Category Presets</span>
          </div>
          <div className="adm-ri__gradgrid" role="radiogroup" aria-label="Service category themes">
            {PRESET_ENTRIES.map(([key, preset]) => {
              const active = theme === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={disabled}
                  className={cx("adm-ri__gradbtn", active && "is-active")}
                  onClick={() => selectPreset(key)}
                  title={preset.label}
                >
                  <span
                    className="adm-ri__gradswatch"
                    style={{
                      backgroundImage: `linear-gradient(${preset.angle}deg, ${preset.start}, ${preset.end})`,
                    }}
                  />
                  <span className="adm-ri__gradlabel">{preset.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              role="radio"
              aria-checked={isCustom}
              disabled={disabled}
              className={cx("adm-ri__gradbtn", isCustom && "is-active")}
              onClick={() =>
                onChange({
                  gradientTheme: "custom",
                  gradientStart: start,
                  gradientEnd: end,
                  gradientAngle: angle,
                })
              }
            >
              <span
                className="adm-ri__gradswatch adm-ri__gradswatch--custom"
                style={{
                  backgroundImage: `linear-gradient(${angle}deg, ${start}, ${end})`,
                }}
              />
              <span className="adm-ri__gradlabel">Custom Brand Colors</span>
            </button>
          </div>
        </div>

        <FigmaColorControl
          label="Start Color"
          value={start}
          pageColors={pageColors}
          disabled={Boolean(disabled)}
          onChange={(nextStart, coalesce) =>
            onChange(
              {
                gradientTheme: "custom",
                gradientStart: nextStart || basePreset.start,
                gradientEnd: end,
                gradientAngle: angle,
              },
              coalesce,
            )
          }
        />

        <FigmaColorControl
          label="End Color"
          value={end}
          pageColors={pageColors}
          disabled={Boolean(disabled)}
          onChange={(nextEnd, coalesce) =>
            onChange(
              {
                gradientTheme: "custom",
                gradientStart: start,
                gradientEnd: nextEnd || basePreset.end,
                gradientAngle: angle,
              },
              coalesce,
            )
          }
        />

        <div className="adm-ri__ctrl">
          <div className="adm-ri__ctrlhead">
            <span className="adm-ri__ctrllabel">Gradient Angle</span>
            <span className="adm-ri__hex">{angle}°</span>
          </div>
          <div className="adm-ri__sliderrow">
            <input
              type="range"
              min={0}
              max={360}
              step={5}
              disabled={disabled}
              value={angle}
              aria-label="Gradient angle in degrees"
              onChange={(e) =>
                onChange(
                  {
                    gradientTheme: theme,
                    gradientStart: isCustom ? start : undefined,
                    gradientEnd: isCustom ? end : undefined,
                    gradientAngle: Number(e.target.value),
                  },
                  true,
                )
              }
            />
          </div>
        </div>
      </div>
    </section>
  );
}
