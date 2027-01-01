"use client";

import type {
  ComponentAlign,
  ComponentFontWeight,
  ComponentJustify,
  ComponentLayout,
  ComponentLayoutMode,
  ComponentSizingMode,
  ComponentStyleOverride,
  ComponentTypography,
  ComponentVAlign,
  ComponentVariant,
  CustomBlockItem,
  DeviceMarginBucket,
  DeviceMargins,
  ImageAsset,
} from "@jp/schemas";
import { useEffect, useMemo, useRef, useState } from "react";
import { isGroupObjectId } from "@/components/sections/responsiveCss";
import { isLucideSrc, LucideIconView } from "@/components/ui/LucideIcon";
import { Select } from "@/components/ui/Select";
import { cx } from "@/lib/cx";
import { BREAKPOINT_LABELS, type ResponsiveBreakpoint } from "../devicePresets";
import { Icon } from "../icons";
import type { ComputedMetrics } from "../LivePreviewBridge";
import { ImageThumb } from "../ImageThumb";
import { MediaPicker } from "../MediaPicker";
import type { SectionCollection } from "../PageEditor";
import { CollectionManager } from "../screens/CollectionManager";
import { humanize, type JsonSchema, SchemaField } from "../SchemaForm";
import { Button, Empty, formatDate } from "../ui";
import type { CategoryGradientPresetKey } from "@/components/sections/ServiceCategory";
import { CategoryGradientControl } from "./CategoryGradientControl";
import { CustomItemInspector } from "./CustomItemInspector";
import { SCHEMA_TYPES } from "./EditorModals";
import { extractPageColors, FigmaColorControl } from "./FigmaColorControl";
import { ImageFrameControl } from "./ImageFrameControl";
import { ImageOverlayPanel } from "./ImageOverlayPanel";
import { ServiceIconPicker } from "./ServiceIconPicker";
import {
  extractSectionStructure,
  getComponentStyle,
  type LayerNode,
  type LayerTag,
  sectionDisplayName,
} from "./layers";

type SectionRecord = { id: string; type: string; hidden?: boolean } & Record<string, unknown>;
type InspectorGroup = "content" | "layout" | "style";
type InspectorTab = "all" | InspectorGroup;

const LAYOUT_FIELD_KEYS = new Set([
  "column",
  "alignCenter",
  "sectionHeight",
  "rowHeight",
  "anchor",
  "slider",
  "size",
  "itemTag",
  "fullWidthText",
  "animate",
  "wrapperClass",
]);

const STYLE_FIELD_KEYS = new Set([
  "variant",
  "className",
  "boxClass",
  "infoClass",
  "background",
  "dark",
  "bold",
]);

/** Internal section fields that are not edited as form fields in the inspector. */
const SKIP_SECTION_KEYS = new Set(["id", "type", "hidden", "componentStyles", "templateName"]);

const TYPOGRAPHY_HEADINGS: readonly { value: ComponentTypography; label: string }[] = [
  { value: "Display", label: "Display" },
  { value: "H1", label: "H1" },
  { value: "H2", label: "H2" },
  { value: "H3", label: "H3" },
];

const TYPOGRAPHY_BODY: readonly { value: ComponentTypography; label: string }[] = [
  { value: "B1", label: "B1" },
  { value: "B2", label: "B2" },
  { value: "Caption", label: "Caption" },
];

const VARIANT_OPTIONS: readonly { value: ComponentVariant; label: string }[] = [
  { value: "Default", label: "Theme" },
  { value: "Soft", label: "Soft" },
  { value: "Solid", label: "Solid" },
  { value: "Outline", label: "Outline" },
];

const WEIGHT_OPTIONS: readonly { value: ComponentFontWeight; label: string; title: string }[] = [
  { value: "Normal", label: "Normal", title: "Normal (400)" },
  { value: "Medium", label: "Med", title: "Medium (500)" },
  { value: "Semibold", label: "Semi", title: "Semibold (600)" },
  { value: "Bold", label: "Bold", title: "Bold (700)" },
];

const ALIGN_OPTIONS: readonly { value: ComponentAlign; label: string }[] = [
  { value: "Left", label: "Left" },
  { value: "Center", label: "Center" },
  { value: "Right", label: "Right" },
];

const GROUPS: readonly { id: InspectorGroup; label: string }[] = [
  { id: "content", label: "Content" },
  { id: "layout", label: "Layout" },
  { id: "style", label: "Style" },
];

function InspectorGlyph({
  kind,
}: {
  kind:
    | "page"
    | "section"
    | "component"
    | "alignLeft"
    | "alignCenter"
    | "alignRight"
    | "palette"
    | "reset";
}) {
  switch (kind) {
    case "page":
      return (
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <circle cx="8" cy="8" r="5.8" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path
            d="M2.4 8h11.2M8 2.3c1.6 1.6 2.5 3.6 2.5 5.7S9.6 12.1 8 13.7C6.4 12.1 5.5 10.1 5.5 8S6.4 3.9 8 2.3z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
          />
        </svg>
      );
    case "section":
      return (
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path
            d="M8 2 1.8 5.2 8 8.4l6.2-3.2L8 2zM1.8 8.2 8 11.4l6.2-3.2M1.8 11.1 8 14.3l6.2-3.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "component":
      return (
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <circle cx="8" cy="8" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path
            d="M8 1.5v2.2M8 12.3v2.2M1.5 8h2.2M12.3 8h2.2"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case "alignLeft":
      return (
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path
            d="M2.5 4h11M2.5 8h7.5M2.5 12h9.5"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
        </svg>
      );
    case "alignCenter":
      return (
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path
            d="M2.5 4h11M4.2 8h7.6M3.2 12h9.6"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
        </svg>
      );
    case "alignRight":
      return (
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path
            d="M2.5 4h11M6 8h7.5M4 12h9.5"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
        </svg>
      );
    case "palette":
      return (
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <path
            d="M8 2a6 6 0 1 0 0 12h.8a1.5 1.5 0 0 0 1.2-2.4 1.3 1.3 0 0 1 1-2.1H12a2 2 0 0 0 2-2A5.8 5.8 0 0 0 8 2z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <circle cx="5.5" cy="7" r="0.8" fill="currentColor" />
          <circle cx="8" cy="5.2" r="0.8" fill="currentColor" />
          <circle cx="10.6" cy="6.6" r="0.8" fill="currentColor" />
        </svg>
      );
    case "reset":
      return (
        <svg viewBox="0 0 16 16" width="11.5" height="11.5" aria-hidden="true">
          <path
            d="M3.2 6.5A5.2 5.2 0 1 1 4 11.4M3 3.2v3.4h3.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

function readImageSrc(val: unknown): string | undefined {
  if (typeof val === "string" && val.trim()) return val.trim();
  if (val && typeof val === "object" && "src" in val) {
    const s = (val as { src?: unknown }).src;
    if (typeof s === "string" && s.trim()) return s.trim();
  }
  return undefined;
}

/** Resolves the image URL bound to a layer (direct field, array item, or nested array item). */
function extractImageSrcFromLayer(
  section: SectionRecord,
  layer: LayerNode | undefined,
): string | undefined {
  const b = layer?.binding;
  if (!b) return undefined;
  if (b.fieldKeys?.length) {
    for (const k of b.fieldKeys) {
      const src = readImageSrc(section[k]);
      if (src) return src;
    }
  }
  if (b.arrayItem) {
    const list = Array.isArray(section[b.arrayItem.prop])
      ? (section[b.arrayItem.prop] as unknown[])
      : [];
    const item = list[b.arrayItem.index];
    if (item && typeof item === "object") {
      const rec = item as Record<string, unknown>;
      const keys = b.arrayItem.subKeys?.length
        ? b.arrayItem.subKeys
        : ["image", "photo", "background", "icon", "logo"];
      for (const k of keys) {
        const src = readImageSrc(rec[k]);
        if (src) return src;
      }
    }
  }
  if (b.nestedArrayItem) {
    const outer = Array.isArray(section[b.nestedArrayItem.prop])
      ? (section[b.nestedArrayItem.prop] as unknown[])
      : [];
    const inner = Array.isArray(outer[b.nestedArrayItem.outerIndex])
      ? (outer[b.nestedArrayItem.outerIndex] as unknown[])
      : [];
    const item = inner[b.nestedArrayItem.innerIndex];
    if (item && typeof item === "object") {
      const rec = item as Record<string, unknown>;
      const keys = b.nestedArrayItem.subKeys?.length
        ? b.nestedArrayItem.subKeys
        : ["image", "photo", "icon"];
      for (const k of keys) {
        const src = readImageSrc(rec[k]);
        if (src) return src;
      }
    }
  }
  return undefined;
}

function classifyField(key: string): InspectorGroup {
  if (LAYOUT_FIELD_KEYS.has(key)) return "layout";
  if (STYLE_FIELD_KEYS.has(key)) return "style";
  return "content";
}

function ComponentStylePanel({
  tag,
  value,
  computed,
  pageColors,
  disabled,
  onChange,
  onReset,
}: {
  tag: LayerTag;
  value: ComponentStyleOverride;
  computed?: ComputedMetrics | null;
  pageColors: readonly string[];
  disabled: boolean;
  onChange: (next: ComponentStyleOverride, coalesce?: boolean) => void;
  onReset: () => void;
}) {
  const hasAnyOverride = Boolean(
    value.hidden ||
    value.typography ||
    value.fontWeight ||
    (value.variant && value.variant !== "Default") ||
    value.textColor ||
    value.highlightColor ||
    value.bgColor ||
    value.borderColor ||
    value.radius ||
    value.borderRadius !== undefined ||
    value.align ||
    value.imageWidthMode ||
    value.imageHeightMode ||
    value.imageFit ||
    (value.imageScale !== undefined && value.imageScale !== 100) ||
    (value.imagePosX !== undefined && value.imagePosX !== 50) ||
    (value.imagePosY !== undefined && value.imagePosY !== 50) ||
    (value.shadow && value.shadow !== "none") ||
    (value.opacity !== undefined && value.opacity < 100) ||
    layoutHasValues(value.layout) ||
    layoutHasValues(value.medium) ||
    layoutHasValues(value.macbook) ||
    layoutHasValues(value.laptop) ||
    layoutHasValues(value.tabletLandscape) ||
    layoutHasValues(value.tablet) ||
    layoutHasValues(value.mobileLandscape) ||
    layoutHasValues(value.mobile) ||
    layoutHasValues(value.mobileSm),
  );

  const patch = (partial: Partial<ComponentStyleOverride>, coalesce = false) => {
    onChange({ ...value, ...partial }, coalesce);
  };

  /** Set global corner radius (all screens) and clear any legacy per-screen borderRadius overrides. */
  const setGlobalBorderRadius = (borderRadius: number | undefined) => {
    const next: ComponentStyleOverride = {
      ...value,
      borderRadius,
      ...(borderRadius !== undefined ? { radius: undefined } : {}),
    };
    for (const k of ALL_LAYOUT_KEYS) {
      const bucket = next[k];
      if (bucket && bucket.borderRadius !== undefined) {
        const rest: ComponentLayout = { ...bucket };
        delete rest.borderRadius;
        next[k] = layoutHasValues(rest) ? rest : undefined;
      }
    }
    onChange(next, true);
  };

  const showVariant = tag === "BTN" || tag === "PILL" || tag === "CARD" || tag === "FORM";

  return (
    <section className="adm-ri__card adm-ri__stylecard" aria-label="Component Style and Colors">
      <div className="adm-ri__cardhead">
        <span className="adm-ri__cardtitle">
          <span className="adm-ri__cardicon adm-ri__cardicon--blue">
            <InspectorGlyph kind="palette" />
          </span>
          Component Style &amp; Colors
        </span>
        <span className="adm-ri__cardhead-right">
          <span
            className="adm-ri__devbadge adm-ri__devbadge--global"
            title="Colors, typography, alignment & corner radius apply across all screen sizes and devices"
          >
            All screens
          </span>
          {hasAnyOverride && (
            <button
              type="button"
              className="adm-ri__resetbtn"
              onClick={onReset}
              title="Reset all component styles and visibility to defaults"
            >
              <InspectorGlyph kind="reset" />
              <span>Reset</span>
            </button>
          )}
        </span>
      </div>

      <div className="adm-ri__cardbody">
        {/* Layer Visibility Toggle */}
        <div className={cx("adm-ri__visrow", value.hidden && "is-hidden")}>
          <div className="adm-ri__visinfo">
            <span className="adm-ri__visicon">
              <Icon name={value.hidden ? "eyeOff" : "eye"} />
            </span>
            <div>
              <strong>Layer Visibility</strong>
              <small>
                {value.hidden ? "Hidden on site · dimmed in preview" : "Visible on page"}
              </small>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={!value.hidden}
            className={cx("adm-ri__visbtn", value.hidden && "is-hidden")}
            onClick={() => patch({ hidden: value.hidden ? undefined : true })}
          >
            {value.hidden ? "Show Layer" : "Hide Layer"}
          </button>
        </div>

        {/* Style Variant (Theme | Soft | Solid | Outline) for Buttons, Pills, Cards */}
        {showVariant && (
          <div className="adm-ri__ctrl">
            <div className="adm-ri__ctrlhead">
              <span className="adm-ri__ctrllabel">
                {tag === "BTN" ? "Button Style" : tag === "PILL" ? "Pill Style" : "Surface Style"}
              </span>
            </div>
            <div className="adm-ri__segrow adm-ri__segrow--4">
              {VARIANT_OPTIONS.map((opt) => {
                const active = (value.variant ?? "Default") === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    className={cx("adm-ri__segbtn", active && "is-active")}
                    onClick={() =>
                      patch({ variant: opt.value === "Default" ? undefined : opt.value })
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Typography Preset (Display | H1 | H2 | H3 | B1 | B2 | Caption) */}
        <div className="adm-ri__ctrl">
          <div className="adm-ri__ctrlhead">
            <span className="adm-ri__ctrllabel">Typography</span>
            <span className="adm-ri__ctrlmeta">
              <span className="adm-ri__hex">
                {value.typography
                  ? value.typography
                  : computed?.typography
                    ? `${computed.typography} · ${computed.fontSize ?? 0}px`
                    : "0"}
              </span>
              {value.typography && (
                <button
                  type="button"
                  className="adm-ri__clearbtn"
                  onClick={() => patch({ typography: undefined })}
                >
                  Clear
                </button>
              )}
            </span>
          </div>
          <div className="adm-ri__segrow adm-ri__segrow--4">
            {TYPOGRAPHY_HEADINGS.map((opt) => {
              const active = value.typography === opt.value;
              const isLive = !value.typography && computed?.typography === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active || isLive}
                  className={cx("adm-ri__segbtn", active && "is-active", isLive && "is-computed")}
                  onClick={() => patch({ typography: active ? undefined : opt.value })}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <div className="adm-ri__segrow adm-ri__segrow--3">
            {TYPOGRAPHY_BODY.map((opt) => {
              const active = value.typography === opt.value;
              const isLive = !value.typography && computed?.typography === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active || isLive}
                  className={cx("adm-ri__segbtn", active && "is-active", isLive && "is-computed")}
                  onClick={() => patch({ typography: active ? undefined : opt.value })}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Font Weight (Normal | Medium | Semibold | Bold) */}
        <div className="adm-ri__ctrl">
          <div className="adm-ri__ctrlhead">
            <span className="adm-ri__ctrllabel">Font Weight</span>
            <span className="adm-ri__ctrlmeta">
              <span className="adm-ri__hex">
                {value.fontWeight
                  ? value.fontWeight
                  : computed?.fontWeight
                    ? String(computed.fontWeight)
                    : "0"}
              </span>
              {value.fontWeight && (
                <button
                  type="button"
                  className="adm-ri__clearbtn"
                  onClick={() => patch({ fontWeight: undefined })}
                >
                  Clear
                </button>
              )}
            </span>
          </div>
          <div className="adm-ri__segrow adm-ri__segrow--4">
            {WEIGHT_OPTIONS.map((opt) => {
              const active = value.fontWeight === opt.value;
              const isLive = !value.fontWeight && computed?.fontWeightPreset === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  title={opt.title}
                  aria-pressed={active || isLive}
                  className={cx("adm-ri__segbtn", active && "is-active", isLive && "is-computed")}
                  onClick={() => patch({ fontWeight: active ? undefined : opt.value })}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Alignment (Left | Center | Right) */}
        <div className="adm-ri__ctrl">
          <div className="adm-ri__ctrlhead">
            <span className="adm-ri__ctrllabel">Alignment</span>
            <span className="adm-ri__ctrlmeta">
              <span className="adm-ri__hex">{value.align ?? computed?.align ?? "0"}</span>
              {value.align && (
                <button
                  type="button"
                  className="adm-ri__clearbtn"
                  onClick={() => patch({ align: undefined })}
                >
                  Clear
                </button>
              )}
            </span>
          </div>
          <div className="adm-ri__segrow adm-ri__segrow--3">
            {ALIGN_OPTIONS.map((opt) => {
              const active = value.align === opt.value;
              const isLive = !value.align && computed?.align === opt.value;
              const iconKind =
                opt.value === "Left"
                  ? "alignLeft"
                  : opt.value === "Center"
                    ? "alignCenter"
                    : "alignRight";
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active || isLive}
                  className={cx("adm-ri__segbtn", active && "is-active", isLive && "is-computed")}
                  onClick={() => patch({ align: active ? undefined : opt.value })}
                >
                  <InspectorGlyph kind={iconKind} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Global Corner Radius (applies across all screens & devices) */}
        <NumberRow
          label="Corner radius"
          value={value.borderRadius}
          computed={computed?.borderRadius}
          min={0}
          max={999}
          onChange={setGlobalBorderRadius}
        />

        {/* Colors: Text, Highlight, Background, Border (Figma-style Libraries + Custom popover) */}
        <FigmaColorControl
          label="Text Color"
          value={value.textColor ?? ""}
          computedColor={computed?.textColor}
          pageColors={pageColors}
          disabled={disabled}
          onChange={(textColor, coalesce) => patch({ textColor }, coalesce)}
        />
        <FigmaColorControl
          label="Highlight Color"
          value={value.highlightColor ?? ""}
          computedColor={computed?.highlightColor}
          pageColors={pageColors}
          disabled={disabled}
          onChange={(highlightColor, coalesce) => patch({ highlightColor }, coalesce)}
        />
        <FigmaColorControl
          label="Background Color"
          value={value.bgColor ?? ""}
          computedColor={computed?.bgColor}
          allowTransparent
          pageColors={pageColors}
          disabled={disabled}
          onChange={(bgColor, coalesce) => patch({ bgColor }, coalesce)}
        />
        <FigmaColorControl
          label="Border Color"
          value={value.borderColor ?? ""}
          computedColor={computed?.borderColor}
          allowTransparent
          pageColors={pageColors}
          disabled={disabled}
          onChange={(borderColor, coalesce) => patch({ borderColor }, coalesce)}
        />

        {hasAnyOverride && (
          <button type="button" className="adm-ri__resetfull" onClick={onReset}>
            <InspectorGlyph kind="reset" />
            <span>Reset to Default</span>
          </button>
        )}
      </div>
    </section>
  );
}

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

const ALL_LAYOUT_KEYS: readonly LayoutBucketKey[] = [
  "layout",
  "medium",
  "macbook",
  "laptop",
  "tabletLandscape",
  "tablet",
  "mobileLandscape",
  "mobile",
  "mobileSm",
];

function layoutHasValues(l: ComponentLayout | undefined): boolean {
  return !!l && Object.values(l).some((v) => v !== undefined && v !== false);
}

const SIZE_RE = /^(\d{1,4}(?:\.\d{1,2})?)(px|%|vw|vh|rem)$/;
const clampNum = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function NumberRow({
  label,
  value,
  computed,
  min,
  max,
  unit = "px",
  onChange,
}: {
  label: string;
  value: number | undefined;
  computed?: number;
  min: number;
  max: number;
  unit?: string;
  onChange: (next: number | undefined) => void;
}) {
  const isSet = value !== undefined;
  return (
    <label
      className={cx("adm-ri__numrow", isSet && "is-set")}
      title={
        isSet
          ? `${label}: ${value}${unit} (custom override)`
          : computed !== undefined
            ? `${label}: ${computed}${unit} (live computed at current screen size)`
            : `${label}: automatic`
      }
    >
      <span>{label}</span>
      <span className="adm-ri__numbox">
        <input
          type="number"
          inputMode="numeric"
          value={value ?? ""}
          placeholder={computed !== undefined ? String(computed) : "auto"}
          min={min}
          max={max}
          onKeyDown={(e) => {
            if (value === undefined && computed !== undefined) {
              if (e.key === "ArrowUp") {
                e.preventDefault();
                onChange(clampNum(computed + 1, min, max));
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                onChange(clampNum(computed - 1, min, max));
              }
            }
          }}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === "") return onChange(undefined);
            const n = Number(raw);
            if (Number.isFinite(n)) onChange(clampNum(n, min, max));
          }}
        />
        <em>{unit}</em>
      </span>
    </label>
  );
}

function LinkGlyph({ linked }: { linked: boolean }) {
  return linked ? (
    <svg
      viewBox="0 0 16 16"
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6.5 9.5a3 3 0 0 0 4.24 0l2-2a3 3 0 0 0-4.24-4.24l-1.1 1.1" />
      <path d="M9.5 6.5a3 3 0 0 0-4.24 0l-2 2a3 3 0 0 0 4.24 4.24l1.1-1.1" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 16 16"
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9.8 6.2l2.9-2.9a2.8 2.8 0 0 0-4-4L6.9 1.1" transform="translate(0 1.2)" />
      <path d="M6.2 9.8l-2.9 2.9a2.8 2.8 0 0 0 4 4l1.8-1.8" transform="translate(0 -1.2)" />
      <path d="M2.5 2.5l11 11" />
    </svg>
  );
}

function LinkedSpacingRow({
  firstLabel,
  secondLabel,
  firstValue,
  secondValue,
  firstComputed,
  secondComputed,
  min,
  max,
  linked,
  linkTitle,
  onToggleLink,
  onChangeFirst,
  onChangeSecond,
  onChangeBoth,
}: {
  firstLabel: string;
  secondLabel: string;
  firstValue: number | undefined;
  secondValue: number | undefined;
  firstComputed?: number;
  secondComputed?: number;
  min: number;
  max: number;
  linked: boolean;
  linkTitle: string;
  onToggleLink: () => void;
  onChangeFirst: (next: number | undefined) => void;
  onChangeSecond: (next: number | undefined) => void;
  onChangeBoth: (next: number | undefined) => void;
}) {
  return (
    <div className="adm-ri__linkpair">
      <NumberRow
        label={firstLabel}
        value={firstValue}
        computed={firstComputed}
        min={min}
        max={max}
        onChange={linked ? onChangeBoth : onChangeFirst}
      />
      <button
        type="button"
        className={cx("adm-ri__linkbtn", linked && "is-linked")}
        aria-pressed={linked}
        title={linkTitle}
        onClick={onToggleLink}
      >
        <LinkGlyph linked={linked} />
      </button>
      <NumberRow
        label={secondLabel}
        value={secondValue}
        computed={secondComputed}
        min={min}
        max={max}
        onChange={linked ? onChangeBoth : onChangeSecond}
      />
    </div>
  );
}

function SizeRow({
  label,
  value,
  computedPx,
  units = ["px", "%", "vw", "rem"],
  onChange,
}: {
  label: string;
  value: string | undefined;
  computedPx?: number;
  units?: readonly string[];
  onChange: (next: string | undefined) => void;
}) {
  const match = value ? SIZE_RE.exec(value) : null;
  const [pickedUnit, setUnit] = useState<string>(computedPx ? "px" : (units[0] ?? "px"));
  // The value's own unit wins: it can change from outside this box ("Full width" sets 100%).
  const unit = match?.[2] ?? pickedUnit;
  const amount = match?.[1] ?? "";
  const isSet = Boolean(amount);
  return (
    <label
      className={cx("adm-ri__numrow", isSet && "is-set")}
      title={
        isSet
          ? `${label}: ${value} (custom override)`
          : computedPx !== undefined
            ? `${label}: ${computedPx}px (live computed at current screen size)`
            : `${label}: automatic`
      }
    >
      <span>{label}</span>
      <span className="adm-ri__numbox">
        <input
          type="number"
          inputMode="decimal"
          value={amount}
          placeholder={computedPx !== undefined ? `${computedPx}px` : "auto"}
          min={0}
          max={9999}
          step={unit === "px" ? 1 : 0.5}
          onKeyDown={(e) => {
            if (!amount && computedPx !== undefined && unit === "px") {
              if (e.key === "ArrowUp") {
                e.preventDefault();
                onChange(`${clampNum(computedPx + 1, 0, 9999)}px`);
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                onChange(`${clampNum(computedPx - 1, 0, 9999)}px`);
              }
            }
          }}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === "") return onChange(undefined);
            const n = Number(raw);
            if (Number.isFinite(n) && n >= 0) onChange(`${clampNum(n, 0, 9999)}${unit}`);
          }}
        />
        <Select
          aria-label={`${label} unit`}
          className="adm-ri__unit"
          wide
          value={unit}
          onChange={(u) => {
            setUnit(u);
            if (amount) onChange(`${amount}${u}`);
          }}
          options={units.map((u) => ({ value: u, label: u }))}
        />
      </span>
    </label>
  );
}

const LAYOUT_MODE_OPTIONS: readonly {
  value: ComponentLayoutMode | "auto";
  label: string;
  title: string;
}[] = [
  { value: "auto", label: "Auto", title: "Theme default layout" },
  { value: "stack", label: "1 Col", title: "Stack columns/items into 1 column on this device" },
  { value: "row", label: "Row", title: "Place items side-by-side in a single row" },
  { value: "cols-2", label: "2 Col", title: "Arrange into 2 equal columns on this device" },
  { value: "cols-3", label: "3 Col", title: "Arrange into 3 equal columns on this device" },
];

const VALIGN_OPTIONS: readonly { value: ComponentVAlign; label: string }[] = [
  { value: "Top", label: "Top" },
  { value: "Middle", label: "Middle" },
  { value: "Bottom", label: "Bottom" },
];

const JUSTIFY_OPTIONS: readonly { value: ComponentJustify; label: string; title: string }[] = [
  { value: "start", label: "Start", title: "Pack items at the start of the frame" },
  { value: "center", label: "Center", title: "Center items along the frame" },
  { value: "end", label: "End", title: "Pack items at the end of the frame" },
  { value: "between", label: "Space", title: "Distribute items with equal space between them" },
];

const SIZING_MODE_OPTIONS: readonly {
  value: "auto" | ComponentSizingMode;
  label: string;
  title: string;
}[] = [
  { value: "auto", label: "Auto", title: "Revert to theme default size" },
  { value: "hug", label: "Hug", title: "Hug content size tightly" },
  { value: "fill", label: "Fill", title: "Fill available frame space (100%)" },
  { value: "fixed", label: "Fixed", title: "Use exact custom dimension below" },
];

/**
 * Size, frame layout, alignment & position of the selected section/group/component for the active
 * preview breakpoint. Saved per device (desktop / laptop / tablet / mobile / small phone) and
 * emitted as real media-query CSS on both Live Preview and the live website.
 */
function SizePositionPanel({
  device,
  value,
  computed,
  showFrameLayout = true,
  onChange,
}: {
  device: ResponsiveBreakpoint;
  value: ComponentStyleOverride;
  computed?: ComputedMetrics | null;
  showFrameLayout?: boolean;
  onChange: (next: ComponentStyleOverride, coalesce?: boolean) => void;
}) {
  const key = LAYOUT_KEY[device];
  const layout: ComponentLayout = value[key] ?? {};
  const [pulse, setPulse] = useState<string | null>(null);
  const pulseTimer = useRef<number | null>(null);
  const [linkOverrides, setLinkOverrides] = useState<{
    padY?: boolean;
    padX?: boolean;
    marY?: boolean;
    marX?: boolean;
  }>({});

  const effPadTop = layout.paddingTop ?? layout.paddingY;
  const effPadBottom = layout.paddingBottom ?? layout.paddingY;
  const effPadLeft = layout.paddingLeft ?? layout.paddingX;
  const effPadRight = layout.paddingRight ?? layout.paddingX;

  const defaultPadYLinked =
    effPadTop !== undefined || effPadBottom !== undefined
      ? effPadTop === effPadBottom
      : (computed?.paddingTop ?? computed?.paddingY ?? 0) ===
        (computed?.paddingBottom ?? computed?.paddingY ?? 0);
  const defaultPadXLinked =
    effPadLeft !== undefined || effPadRight !== undefined
      ? effPadLeft === effPadRight
      : (computed?.paddingLeft ?? computed?.paddingX ?? 0) ===
        (computed?.paddingRight ?? computed?.paddingX ?? 0);
  const defaultMarXLinked =
    layout.marginLeft !== undefined || layout.marginRight !== undefined
      ? layout.marginLeft === layout.marginRight
      : (computed?.marginLeft ?? 0) === (computed?.marginRight ?? 0);

  const padYLinked = linkOverrides.padY ?? defaultPadYLinked;
  const padXLinked = linkOverrides.padX ?? defaultPadXLinked;
  // Vertical margin starts unlinked by default since top and bottom margins are usually distinct.
  const marYLinked = linkOverrides.marY ?? false;
  // Horizontal margin starts linked by default.
  const marXLinked = linkOverrides.marX ?? defaultMarXLinked;

  useEffect(() => {
    return () => {
      if (pulseTimer.current !== null) window.clearTimeout(pulseTimer.current);
    };
  }, []);

  const flash = (msg: string) => {
    setPulse(msg);
    if (pulseTimer.current !== null) window.clearTimeout(pulseTimer.current);
    pulseTimer.current = window.setTimeout(() => setPulse(null), 1600);
  };

  const patch = (partial: Partial<ComponentLayout>, feedback?: string) => {
    const nextLayout: ComponentLayout = { ...layout, ...partial };
    onChange({ ...value, [key]: nextLayout }, true);
    flash(feedback ?? `Updated ${BREAKPOINT_LABELS[device]}`);
  };

  const dirtyHere = Boolean(
    layout.width ||
    layout.height ||
    layout.widthMode ||
    layout.heightMode ||
    layout.fullWidth ||
    layout.layoutMode ||
    layout.align ||
    layout.vAlign ||
    layout.justify ||
    layout.fontSize !== undefined ||
    layout.offsetX !== undefined ||
    layout.offsetY !== undefined ||
    layout.marginTop !== undefined ||
    layout.marginBottom !== undefined ||
    layout.marginLeft !== undefined ||
    layout.marginRight !== undefined ||
    layout.paddingX !== undefined ||
    layout.paddingY !== undefined ||
    layout.paddingTop !== undefined ||
    layout.paddingRight !== undefined ||
    layout.paddingBottom !== undefined ||
    layout.paddingLeft !== undefined ||
    layout.gap !== undefined ||
    layout.hidden,
  );
  const effectiveWidthMode: "auto" | ComponentSizingMode =
    layout.widthMode ?? (layout.fullWidth ? "fill" : layout.width ? "fixed" : "auto");
  const effectiveHeightMode: "auto" | ComponentSizingMode =
    layout.heightMode ?? (layout.height ? "fixed" : "auto");

  return (
    <section className="adm-ri__card" aria-label="Frame layout, size and position">
      <div className="adm-ri__cardhead">
        <span className="adm-ri__cardtitle">Frame &amp; Responsive Layout</span>
        <span className={cx("adm-ri__devbadge", dirtyHere && "is-dirty")}>
          {BREAKPOINT_LABELS[device]}
        </span>
      </div>
      {pulse && (
        <div className="adm-ri__liveflash" role="status" aria-live="polite">
          ✓ {pulse}
        </div>
      )}
      <div className="adm-ri__cardbody">
        {/* Per-device Frame Layout / Columns (Auto | 1 Col Stack | Row | 2 Col | 3 Col) */}
        {showFrameLayout && (
          <div className="adm-ri__ctrl">
            <div className="adm-ri__ctrlhead">
              <span className="adm-ri__ctrllabel">Columns / Direction</span>
              {layout.layoutMode && (
                <button
                  type="button"
                  className="adm-ri__clearbtn"
                  onClick={() => patch({ layoutMode: undefined }, "Reset layout to Auto")}
                >
                  Clear
                </button>
              )}
            </div>
            <div className="adm-ri__segrow adm-ri__segrow--5">
              {LAYOUT_MODE_OPTIONS.map((opt) => {
                const active = (layout.layoutMode ?? "auto") === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    title={opt.title}
                    aria-pressed={active}
                    className={cx("adm-ri__segbtn", active && "is-active")}
                    onClick={() =>
                      patch(
                        { layoutMode: opt.value === "auto" ? undefined : opt.value },
                        `${opt.label} applied on ${BREAKPOINT_LABELS[device]}`,
                      )
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Per-device Figma Width Sizing (Auto | Hug | Fill | Fixed) */}
        <div className="adm-ri__ctrl">
          <div className="adm-ri__ctrlhead">
            <span className="adm-ri__ctrllabel">Width Sizing</span>
            {effectiveWidthMode !== "auto" && (
              <button
                type="button"
                className="adm-ri__clearbtn"
                onClick={() =>
                  patch(
                    { widthMode: undefined, fullWidth: undefined, width: undefined },
                    `Width reverted to Auto on ${BREAKPOINT_LABELS[device]}`,
                  )
                }
              >
                Clear
              </button>
            )}
          </div>
          <div className="adm-ri__segrow adm-ri__segrow--width">
            {SIZING_MODE_OPTIONS.map((opt) => {
              const active = effectiveWidthMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  title={opt.title}
                  aria-pressed={active}
                  className={cx("adm-ri__segbtn", active && "is-active")}
                  onClick={() => {
                    if (opt.value === "auto") {
                      patch(
                        { widthMode: undefined, fullWidth: undefined, width: undefined },
                        `Width Auto on ${BREAKPOINT_LABELS[device]}`,
                      );
                    } else if (opt.value === "hug") {
                      patch(
                        { widthMode: "hug", fullWidth: undefined, width: undefined },
                        `Width Hug on ${BREAKPOINT_LABELS[device]}`,
                      );
                    } else if (opt.value === "fill") {
                      patch(
                        { widthMode: "fill", fullWidth: true, width: undefined },
                        `Full width on ${BREAKPOINT_LABELS[device]}`,
                      );
                    } else {
                      const nextW =
                        layout.width && layout.width !== "100%"
                          ? layout.width
                          : computed?.width
                            ? `${computed.width}px`
                            : "240px";
                      patch(
                        { widthMode: "fixed", fullWidth: undefined, width: nextW },
                        `Fixed width ${nextW} on ${BREAKPOINT_LABELS[device]}`,
                      );
                    }
                  }}
                >
                  {opt.value === "fill" ? "Full width" : opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Per-device Figma Height Sizing (Auto | Hug | Fill | Fixed) */}
        <div className="adm-ri__ctrl">
          <div className="adm-ri__ctrlhead">
            <span className="adm-ri__ctrllabel">Height Sizing</span>
            {effectiveHeightMode !== "auto" && (
              <button
                type="button"
                className="adm-ri__clearbtn"
                onClick={() =>
                  patch(
                    { heightMode: undefined, height: undefined },
                    `Height reverted to Auto on ${BREAKPOINT_LABELS[device]}`,
                  )
                }
              >
                Clear
              </button>
            )}
          </div>
          <div className="adm-ri__segrow adm-ri__segrow--4">
            {SIZING_MODE_OPTIONS.map((opt) => {
              const active = effectiveHeightMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  title={opt.title}
                  aria-pressed={active}
                  className={cx("adm-ri__segbtn", active && "is-active")}
                  onClick={() => {
                    if (opt.value === "auto") {
                      patch(
                        { heightMode: undefined, height: undefined },
                        `Height Auto on ${BREAKPOINT_LABELS[device]}`,
                      );
                    } else if (opt.value === "hug") {
                      patch(
                        { heightMode: "hug", height: undefined },
                        `Height Hug on ${BREAKPOINT_LABELS[device]}`,
                      );
                    } else if (opt.value === "fill") {
                      patch(
                        { heightMode: "fill", height: undefined },
                        `Height Fill (100%) on ${BREAKPOINT_LABELS[device]}`,
                      );
                    } else {
                      const nextH =
                        layout.height ?? (computed?.height ? `${computed.height}px` : "120px");
                      patch(
                        { heightMode: "fixed", height: nextH },
                        `Fixed height ${nextH} on ${BREAKPOINT_LABELS[device]}`,
                      );
                    }
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="adm-ri__numgrid">
          <SizeRow
            label="Width"
            value={effectiveWidthMode === "fill" ? "100%" : layout.width}
            computedPx={computed?.width}
            units={["px", "%", "vw", "rem"]}
            onChange={(width) =>
              patch(
                {
                  width,
                  widthMode: width ? "fixed" : undefined,
                  fullWidth: undefined,
                },
                width
                  ? `Fixed width ${width} on ${BREAKPOINT_LABELS[device]}`
                  : `Auto width on ${BREAKPOINT_LABELS[device]}`,
              )
            }
          />
          <SizeRow
            label="Height"
            value={effectiveHeightMode === "fill" ? "100%" : layout.height}
            computedPx={computed?.height}
            units={["px", "%", "vh", "rem"]}
            onChange={(height) =>
              patch(
                {
                  height,
                  heightMode: height ? "fixed" : undefined,
                },
                height
                  ? `Fixed height ${height} on ${BREAKPOINT_LABELS[device]}`
                  : `Auto height on ${BREAKPOINT_LABELS[device]}`,
              )
            }
          />
        </div>

        {/* Per-device Content Alignment (Horizontal: Left | Center | Right) */}
        <div className="adm-ri__ctrl">
          <div className="adm-ri__ctrlhead">
            <span className="adm-ri__ctrllabel">Horizontal Align</span>
            {layout.align && (
              <button
                type="button"
                className="adm-ri__clearbtn"
                onClick={() => patch({ align: undefined }, "Alignment reset to theme")}
              >
                Clear
              </button>
            )}
          </div>
          <div className="adm-ri__segrow adm-ri__segrow--3">
            {ALIGN_OPTIONS.map((opt) => {
              const active = layout.align === opt.value;
              const isLive = !layout.align && computed?.align === opt.value;
              const iconKind =
                opt.value === "Left"
                  ? "alignLeft"
                  : opt.value === "Center"
                    ? "alignCenter"
                    : "alignRight";
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active || isLive}
                  className={cx("adm-ri__segbtn", active && "is-active", isLive && "is-computed")}
                  onClick={() =>
                    patch(
                      { align: active ? undefined : opt.value },
                      active
                        ? `Alignment reset on ${BREAKPOINT_LABELS[device]}`
                        : `Aligned ${opt.label} on ${BREAKPOINT_LABELS[device]}`,
                    )
                  }
                >
                  <InspectorGlyph kind={iconKind} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Per-device Vertical Alignment (Top | Middle | Bottom) for any frame or element */}
        <div className="adm-ri__ctrl">
          <div className="adm-ri__ctrlhead">
            <span className="adm-ri__ctrllabel">Vertical Align</span>
            {layout.vAlign && (
              <button
                type="button"
                className="adm-ri__clearbtn"
                onClick={() => patch({ vAlign: undefined }, "Vertical align reset")}
              >
                Clear
              </button>
            )}
          </div>
          <div className="adm-ri__segrow adm-ri__segrow--3">
            {VALIGN_OPTIONS.map((opt) => {
              const active = layout.vAlign === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  className={cx("adm-ri__segbtn", active && "is-active")}
                  onClick={() =>
                    patch(
                      { vAlign: active ? undefined : opt.value },
                      active
                        ? `Vertical align reset on ${BREAKPOINT_LABELS[device]}`
                        : `Aligned ${opt.label} on ${BREAKPOINT_LABELS[device]}`,
                    )
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Per-device Distribution / Justify (Start | Center | End | Space Between) for frames/groups */}
        {showFrameLayout && (
          <div className="adm-ri__ctrl">
            <div className="adm-ri__ctrlhead">
              <span className="adm-ri__ctrllabel">Distribution (Justify)</span>
              {layout.justify && (
                <button
                  type="button"
                  className="adm-ri__clearbtn"
                  onClick={() => patch({ justify: undefined }, "Distribution reset")}
                >
                  Clear
                </button>
              )}
            </div>
            <div className="adm-ri__segrow adm-ri__segrow--4">
              {JUSTIFY_OPTIONS.map((opt) => {
                const active = layout.justify === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    title={opt.title}
                    aria-pressed={active}
                    className={cx("adm-ri__segbtn", active && "is-active")}
                    onClick={() =>
                      patch(
                        { justify: active ? undefined : opt.value },
                        active
                          ? `Distribution reset on ${BREAKPOINT_LABELS[device]}`
                          : `Distribution ${opt.label} on ${BREAKPOINT_LABELS[device]}`,
                      )
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <NumberRow
          label="Font size"
          value={layout.fontSize}
          computed={computed?.fontSize}
          min={8}
          max={200}
          onChange={(fontSize) => patch({ fontSize })}
        />

        <div className="adm-ri__numgrid">
          <NumberRow
            label="Move X"
            value={layout.offsetX}
            computed={0}
            min={-1200}
            max={1200}
            onChange={(offsetX) => patch({ offsetX })}
          />
          <NumberRow
            label="Move Y"
            value={layout.offsetY}
            computed={0}
            min={-1200}
            max={1200}
            onChange={(offsetY) => patch({ offsetY })}
          />
        </div>

        {/* 4-Side Margins (Vertical unlinked by default; Horizontal linked by default) */}
        <div className="adm-ri__ctrl">
          <div className="adm-ri__ctrlhead">
            <span className="adm-ri__ctrllabel">Margin</span>
          </div>
          <div className="adm-ri__linkstack">
            <LinkedSpacingRow
              firstLabel="Top"
              secondLabel="Bottom"
              firstValue={layout.marginTop}
              secondValue={layout.marginBottom}
              firstComputed={computed?.marginTop}
              secondComputed={computed?.marginBottom}
              min={-400}
              max={400}
              linked={marYLinked}
              linkTitle={
                marYLinked
                  ? "Vertical margins linked — click to unlink Top & Bottom"
                  : "Vertical margins unlinked — click to link Top & Bottom"
              }
              onToggleLink={() => {
                const nextLinked = !marYLinked;
                setLinkOverrides((prev) => ({ ...prev, marY: nextLinked }));
                if (
                  nextLinked &&
                  layout.marginTop !== undefined &&
                  layout.marginTop !== layout.marginBottom
                ) {
                  patch({ marginBottom: layout.marginTop });
                }
              }}
              onChangeFirst={(marginTop) => patch({ marginTop })}
              onChangeSecond={(marginBottom) => patch({ marginBottom })}
              onChangeBoth={(v) => patch({ marginTop: v, marginBottom: v })}
            />
            <LinkedSpacingRow
              firstLabel="Left"
              secondLabel="Right"
              firstValue={layout.marginLeft}
              secondValue={layout.marginRight}
              firstComputed={computed?.marginLeft}
              secondComputed={computed?.marginRight}
              min={-400}
              max={400}
              linked={marXLinked}
              linkTitle={
                marXLinked
                  ? "Horizontal margins linked — click to unlink Left & Right"
                  : "Horizontal margins unlinked — click to link Left & Right"
              }
              onToggleLink={() => {
                const nextLinked = !marXLinked;
                setLinkOverrides((prev) => ({ ...prev, marX: nextLinked }));
                if (
                  nextLinked &&
                  layout.marginLeft !== undefined &&
                  layout.marginLeft !== layout.marginRight
                ) {
                  patch({ marginRight: layout.marginLeft });
                }
              }}
              onChangeFirst={(marginLeft) => patch({ marginLeft })}
              onChangeSecond={(marginRight) => patch({ marginRight })}
              onChangeBoth={(v) => patch({ marginLeft: v, marginRight: v })}
            />
          </div>
        </div>

        {/* 4-Side Padding (Vertical & Horizontal independently linkable) */}
        <div className="adm-ri__ctrl">
          <div className="adm-ri__ctrlhead">
            <span className="adm-ri__ctrllabel">Padding</span>
          </div>
          <div className="adm-ri__linkstack">
            <LinkedSpacingRow
              firstLabel="Top"
              secondLabel="Bottom"
              firstValue={effPadTop}
              secondValue={effPadBottom}
              firstComputed={computed?.paddingTop ?? computed?.paddingY}
              secondComputed={computed?.paddingBottom ?? computed?.paddingY}
              min={0}
              max={400}
              linked={padYLinked}
              linkTitle={
                padYLinked
                  ? "Vertical padding linked — click to unlink Top & Bottom"
                  : "Vertical padding unlinked — click to link Top & Bottom"
              }
              onToggleLink={() => {
                const nextLinked = !padYLinked;
                setLinkOverrides((prev) => ({ ...prev, padY: nextLinked }));
                if (nextLinked && effPadTop !== undefined && effPadTop !== effPadBottom) {
                  patch({ paddingY: effPadTop, paddingTop: undefined, paddingBottom: undefined });
                }
              }}
              onChangeFirst={(paddingTop) =>
                patch({
                  paddingTop,
                  paddingBottom: effPadBottom,
                  paddingY: undefined,
                })
              }
              onChangeSecond={(paddingBottom) =>
                patch({
                  paddingBottom,
                  paddingTop: effPadTop,
                  paddingY: undefined,
                })
              }
              onChangeBoth={(paddingY) =>
                patch({ paddingY, paddingTop: undefined, paddingBottom: undefined })
              }
            />
            <LinkedSpacingRow
              firstLabel="Left"
              secondLabel="Right"
              firstValue={effPadLeft}
              secondValue={effPadRight}
              firstComputed={computed?.paddingLeft ?? computed?.paddingX}
              secondComputed={computed?.paddingRight ?? computed?.paddingX}
              min={0}
              max={400}
              linked={padXLinked}
              linkTitle={
                padXLinked
                  ? "Horizontal padding linked — click to unlink Left & Right"
                  : "Horizontal padding unlinked — click to link Left & Right"
              }
              onToggleLink={() => {
                const nextLinked = !padXLinked;
                setLinkOverrides((prev) => ({ ...prev, padX: nextLinked }));
                if (nextLinked && effPadLeft !== undefined && effPadLeft !== effPadRight) {
                  patch({ paddingX: effPadLeft, paddingLeft: undefined, paddingRight: undefined });
                }
              }}
              onChangeFirst={(paddingLeft) =>
                patch({
                  paddingLeft,
                  paddingRight: effPadRight,
                  paddingX: undefined,
                })
              }
              onChangeSecond={(paddingRight) =>
                patch({
                  paddingRight,
                  paddingLeft: effPadLeft,
                  paddingX: undefined,
                })
              }
              onChangeBoth={(paddingX) =>
                patch({ paddingX, paddingLeft: undefined, paddingRight: undefined })
              }
            />
          </div>
        </div>

        <NumberRow
          label="Component gap"
          value={layout.gap}
          computed={computed?.gap}
          min={0}
          max={200}
          onChange={(gap) => patch({ gap })}
        />

        <label className="adm-check adm-ri__hideon">
          <input
            type="checkbox"
            checked={!!layout.hidden}
            onChange={(e) =>
              patch(
                { hidden: e.target.checked || undefined },
                e.target.checked
                  ? `Hidden on ${BREAKPOINT_LABELS[device]}`
                  : `Shown on ${BREAKPOINT_LABELS[device]}`,
              )
            }
          />{" "}
          Hide on {BREAKPOINT_LABELS[device].toLowerCase()} only
        </label>

        {dirtyHere && (
          <button
            type="button"
            className="adm-ri__resetfull"
            onClick={() => {
              const preserved: ComponentLayout = {};
              if (layout.imageFit !== undefined) preserved.imageFit = layout.imageFit;
              if (layout.imageScale !== undefined) preserved.imageScale = layout.imageScale;
              if (layout.imagePosX !== undefined) preserved.imagePosX = layout.imagePosX;
              if (layout.imagePosY !== undefined) preserved.imagePosY = layout.imagePosY;
              onChange({
                ...value,
                [key]: layoutHasValues(preserved) ? preserved : undefined,
              });
              flash(`Reset ${BREAKPOINT_LABELS[device]} layout & spacing`);
            }}
          >
            <InspectorGlyph kind="reset" />
            <span>Reset {BREAKPOINT_LABELS[device]} layout &amp; spacing</span>
          </button>
        )}
      </div>
    </section>
  );
}

export function RightInspector({
  slug,
  pageVersion,
  publishedAt,
  pageContent,
  sectionIndex,
  section,
  sectionSchema,
  selectedObjectId,
  extraSelectedObjectIds = [],
  collection,
  locked,
  device,
  computedMetrics,
  onSelectObject,
  onToggleMultiObject,
  onClearMultiSelection,
  onClearObject,
  onOpenSeoModal,
  onChangePageContent,
  onChangeSection,
  onUpdateComponentStyle,
  onResetComponentStyle,
  onUpdateMultiComponentStyle,
  onResetMultiComponentStyle,
}: {
  slug: string;
  pageVersion: number;
  publishedAt: string;
  pageContent: Record<string, unknown>;
  sectionIndex: number | null;
  section: SectionRecord | undefined;
  sectionSchema: JsonSchema | undefined;
  selectedObjectId: string | null;
  extraSelectedObjectIds?: readonly string[];
  collection?: SectionCollection;
  locked: boolean;
  /** Responsive breakpoint currently edited (synced with canvas viewport preset). */
  device: ResponsiveBreakpoint;
  /** Live computed CSS metrics of the currently selected element/group/section at the active viewport. */
  computedMetrics?: ComputedMetrics | null;
  onSelectObject: (objectId: string) => void;
  onToggleMultiObject?: (objectId: string) => void;
  onClearMultiSelection?: () => void;
  onClearObject: () => void;
  onOpenSeoModal: () => void;
  onChangePageContent: (next: Record<string, unknown>, coalesce?: boolean) => void;
  onChangeSection: (next: SectionRecord, coalesce?: boolean) => void;
  onUpdateComponentStyle: (
    objectId: string,
    nextStyle: ComponentStyleOverride,
    coalesce?: boolean,
  ) => void;
  onResetComponentStyle: (objectId: string) => void;
  onUpdateMultiComponentStyle?: (
    objectIds: readonly string[],
    nextPrimaryStyle: ComponentStyleOverride,
    coalesce?: boolean,
  ) => void;
  onResetMultiComponentStyle?: (objectIds: readonly string[]) => void;
}) {
  const [activeTab, setActiveTab] = useState<InspectorTab>("all");
  const [pageTab, setPageTab] = useState<InspectorTab>("all");
  const [pageMarginSplit, setPageMarginSplit] = useState<boolean | null>(null);
  const [ogPickerOpen, setOgPickerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<InspectorGroup, boolean>>({
    content: false,
    layout: false,
    style: false,
  });

  const structure = useMemo(
    () => (section ? extractSectionStructure(section) : { primary: [], groups: [], allNodes: [] }),
    [section],
  );

  const pageColors = useMemo(() => extractPageColors(pageContent), [pageContent]);

  const isGroupFocused = isGroupObjectId(selectedObjectId);

  const focusedLayer: LayerNode | null = useMemo(() => {
    if (!section || !selectedObjectId) return null;
    if (isGroupObjectId(selectedObjectId)) {
      const key = selectedObjectId.slice("__group__:".length);
      const matchedGroup = structure.groups.find((g) => g.prop === key);
      const label =
        key === "row"
          ? "Header & Media Row"
          : key === "col"
            ? "Content & Actions"
            : key === "txt"
              ? "Text Group"
              : (matchedGroup?.label ?? humanize(key.replace(/[-_]+/g, " ")));
      return {
        objectId: selectedObjectId,
        tag: "CARD",
        label,
        preview: "",
      };
    }
    const found = structure.allNodes.find((l) => l.objectId === selectedObjectId);
    if (found) return found;
    return {
      objectId: selectedObjectId,
      tag: "CARD",
      label: humanize(selectedObjectId.replace(/[-_]+/g, " ")),
      preview: "",
      binding: section.type === "caseStudies" ? { showCollection: true } : undefined,
    };
  }, [section, selectedObjectId, structure.allNodes, structure.groups]);

  const groupedKeys = useMemo(() => {
    const buckets: Record<InspectorGroup, string[]> = {
      content: [],
      layout: [],
      style: [],
    };
    if (!sectionSchema?.properties) return buckets;
    for (const [key, propSchema] of Object.entries(sectionSchema.properties)) {
      if (SKIP_SECTION_KEYS.has(key) || propSchema.const !== undefined) continue;
      if (
        (section?.type === "serviceCapabilities" ||
          section?.type === "serviceFaqs" ||
          section?.type === "serviceSubServices") &&
        key === "items"
      ) {
        continue;
      }
      if (section?.type === "serviceWhyPillars" && key === "pillars") {
        continue;
      }
      if (section?.type === "serviceExecutionModels" && key === "models") {
        continue;
      }
      if (
        (section?.type === "serviceCategoryGradient" || section?.type === "serviceCapabilities") &&
        (key === "gradientTheme" ||
          key === "gradientStart" ||
          key === "gradientEnd" ||
          key === "gradientAngle")
      ) {
        continue;
      }
      buckets[classifyField(key)].push(key);
    }
    return buckets;
  }, [sectionSchema, section?.type]);

  const sectionLabel = section ? sectionDisplayName(section.type) : "Page Settings";
  const isPageRoot = sectionIndex === null || !section;
  const isComponentFocused = !isPageRoot && focusedLayer !== null;
  const multiSelectedIds = useMemo(() => {
    if (!selectedObjectId || extraSelectedObjectIds.length === 0) return [];
    const seen = new Set<string>([selectedObjectId]);
    const list = [selectedObjectId];
    for (const id of extraSelectedObjectIds) {
      if (id && !seen.has(id)) {
        seen.add(id);
        list.push(id);
      }
    }
    return list;
  }, [selectedObjectId, extraSelectedObjectIds]);
  const isMultiFocused = isComponentFocused && multiSelectedIds.length > 1;

  const hasGradientStyle =
    section?.type === "serviceCategoryGradient" || section?.type === "serviceCapabilities";
  const hasSectionBackgroundImage =
    section?.type === "pageBanner" ||
    section?.type === "focusBanner" ||
    section?.type === "productBanner" ||
    section?.type === "cta" ||
    section?.type === "joinTeam" ||
    section?.type === "heroSlider";

  const effectiveTab: InspectorTab =
    activeTab !== "all" &&
    groupedKeys[activeTab].length === 0 &&
    !(activeTab === "content" && collection) &&
    !(activeTab === "style" && (hasGradientStyle || hasSectionBackgroundImage))
      ? "all"
      : activeTab;

  const seoObj = (
    pageContent.seo && typeof pageContent.seo === "object" ? pageContent.seo : {}
  ) as Record<string, unknown>;
  const seoTitle = typeof seoObj.title === "string" ? seoObj.title : "";
  const seoDesc = typeof seoObj.description === "string" ? seoObj.description : "";
  const seoOg = typeof seoObj.ogImage === "string" ? seoObj.ogImage : "";
  const seoCanonical = typeof seoObj.canonicalUrl === "string" ? seoObj.canonicalUrl : "";
  const seoFocusKeyword = typeof seoObj.focusKeyword === "string" ? seoObj.focusKeyword : "";
  const seoSchemaType = typeof seoObj.schemaType === "string" ? seoObj.schemaType : "WebPage";
  const seoNoIndex = seoObj.noIndex === true;
  const seoNoFollow = seoObj.noFollow === true;
  const wrapperClass = typeof pageContent.wrapperClass === "string" ? pageContent.wrapperClass : "";

  const updateSeoField = (
    key:
      | "title"
      | "description"
      | "ogImage"
      | "canonicalUrl"
      | "focusKeyword"
      | "schemaType"
      | "noIndex"
      | "noFollow",
    val: string | boolean | undefined,
  ) => {
    const nextSeo: Record<string, unknown> = { ...seoObj };
    if (val === undefined || val === false || val === "") {
      if (key === "title" || key === "description") nextSeo[key] = "";
      else delete nextSeo[key];
    } else {
      nextSeo[key] = val;
    }
    onChangePageContent({ ...pageContent, seo: nextSeo }, true);
  };

  const setSectionKey = (key: string, nextVal: unknown) => {
    if (!section) return;
    const next: SectionRecord = { ...section };
    if (nextVal === undefined) delete next[key];
    else next[key] = nextVal;
    onChangeSection(next, true);
  };

  const renderSectionField = (key: string) => {
    if (!section || !sectionSchema?.properties || sectionIndex === null) return null;
    const propSchema = sectionSchema.properties[key];
    if (!propSchema) return null;
    const required = new Set(sectionSchema.required ?? []);
    return (
      <SchemaField
        key={key}
        schema={propSchema}
        value={section[key]}
        onChange={(v) => setSectionKey(key, v)}
        path={`sections.${sectionIndex}.${key}`}
        name={key}
        optional={!required.has(key)}
        parent={section}
      />
    );
  };

  const renderServiceCapabilitiesManager = () => {
    if (!section || section.type !== "serviceCapabilities") return null;
    const rawItems = Array.isArray(section.items)
      ? (section.items as Array<{ title?: string; text?: string }>)
      : [];

    const addCapability = () => {
      const nextIdx = rawItems.length;
      const nextItems = [
        ...rawItems,
        {
          title: `Capability ${nextIdx + 1}`,
          text: "Describe this core service capability and the business value it delivers.",
        },
      ];
      onChangeSection({ ...section, items: nextItems });
      onSelectObject(`capability-${nextIdx}`);
    };

    const removeCapability = (idx: number) => {
      const nextItems = rawItems.filter((_, i) => i !== idx);
      onChangeSection({ ...section, items: nextItems });
      if (selectedObjectId?.startsWith(`capability-${idx}`)) {
        if (nextItems.length > 0) {
          onSelectObject(`capability-${Math.max(0, idx - 1)}`);
        } else {
          onClearObject();
        }
      }
    };

    const moveCapability = (idx: number, delta: -1 | 1) => {
      const target = idx + delta;
      if (target < 0 || target >= rawItems.length) return;
      const nextItems = [...rawItems];
      [nextItems[idx], nextItems[target]] = [nextItems[target]!, nextItems[idx]!];
      onChangeSection({ ...section, items: nextItems });
    };

    return (
      <section className="adm-ri__card" aria-label="Core Capabilities items">
        <div className="adm-ri__cardhead">
          <span className="adm-ri__cardtitle">
            Core Capabilities <span className="adm-lp__pill">{rawItems.length}</span>
          </span>
          <button
            type="button"
            className="adm-ri__addpill"
            onClick={addCapability}
            title="Add a new core capability to this service"
          >
            + Add
          </button>
        </div>
        <div className="adm-ri__cardbody">
          {rawItems.length === 0 ? (
            <p className="adm-hint">
              No capabilities added for this service yet. Click <strong>+ Add</strong> above to
              create one.
            </p>
          ) : (
            <div className="adm-ri__itemlist">
              {rawItems.map((item, i) => {
                const isActive =
                  selectedObjectId === `capability-${i}` ||
                  selectedObjectId?.startsWith(`capability-${i}-`);
                return (
                  <div key={i} className={cx("adm-ri__itemrow", isActive && "is-active")}>
                    <button
                      type="button"
                      className="adm-ri__itempick"
                      onClick={() => onSelectObject(`capability-${i}`)}
                      title={`Edit ${item.title || `Capability ${i + 1}`}`}
                    >
                      <span className="adm-ri__itemnum">{String(i + 1).padStart(2, "0")}</span>
                      <span className="adm-ri__itemlabel">
                        {item.title?.trim() || `Capability ${i + 1}`}
                      </span>
                    </button>
                    <div className="adm-ri__itemacts">
                      <button
                        type="button"
                        className="adm-lp__tool"
                        disabled={i === 0}
                        onClick={() => moveCapability(i, -1)}
                        title="Move up"
                        aria-label={`Move capability ${i + 1} up`}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="adm-lp__tool"
                        disabled={i === rawItems.length - 1}
                        onClick={() => moveCapability(i, 1)}
                        title="Move down"
                        aria-label={`Move capability ${i + 1} down`}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="adm-lp__tool adm-lp__tool--danger"
                        onClick={() => removeCapability(i)}
                        title="Delete capability"
                        aria-label={`Delete capability ${i + 1}`}
                      >
                        <Icon name="trash" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  };

  const renderServiceFaqsManager = () => {
    if (!section || section.type !== "serviceFaqs") return null;
    const rawItems = Array.isArray(section.items)
      ? (section.items as Array<{ question?: string; answer?: string }>)
      : [];

    const addFaq = () => {
      const nextIdx = rawItems.length;
      const nextItems = [
        ...rawItems,
        {
          question: `New Frequently Asked Question ${nextIdx + 1}?`,
          answer: "Provide a clear, concise answer for prospective clients.",
        },
      ];
      onChangeSection({ ...section, items: nextItems });
      onSelectObject(`faq-${nextIdx}`);
    };

    const removeFaq = (idx: number) => {
      const nextItems = rawItems.filter((_, i) => i !== idx);
      onChangeSection({ ...section, items: nextItems });
      if (selectedObjectId?.startsWith(`faq-${idx}`)) {
        if (nextItems.length > 0) {
          onSelectObject(`faq-${Math.max(0, idx - 1)}`);
        } else {
          onClearObject();
        }
      }
    };

    const moveFaq = (idx: number, delta: -1 | 1) => {
      const target = idx + delta;
      if (target < 0 || target >= rawItems.length) return;
      const nextItems = [...rawItems];
      [nextItems[idx], nextItems[target]] = [nextItems[target]!, nextItems[idx]!];
      onChangeSection({ ...section, items: nextItems });
    };

    return (
      <section className="adm-ri__card" aria-label="FAQ Accordion items">
        <div className="adm-ri__cardhead">
          <span className="adm-ri__cardtitle">
            FAQs Accordion <span className="adm-lp__pill">{rawItems.length}</span>
          </span>
          <button
            type="button"
            className="adm-ri__addpill"
            onClick={addFaq}
            title="Add a new FAQ question and answer"
          >
            + Add FAQ
          </button>
        </div>
        <div className="adm-ri__cardbody">
          {rawItems.length === 0 ? (
            <p className="adm-hint">
              No FAQs added yet. Click <strong>+ Add FAQ</strong> above to create a question and
              answer.
            </p>
          ) : (
            <div className="adm-ri__itemlist">
              {rawItems.map((item, i) => {
                const isActive =
                  selectedObjectId === `faq-${i}` || selectedObjectId?.startsWith(`faq-${i}-`);
                return (
                  <div key={i} className={cx("adm-ri__itemrow", isActive && "is-active")}>
                    <button
                      type="button"
                      className="adm-ri__itempick"
                      onClick={() => onSelectObject(`faq-${i}`)}
                      title={`Edit ${item.question || `FAQ ${i + 1}`}`}
                    >
                      <span className="adm-ri__itemnum">{String(i + 1).padStart(2, "0")}</span>
                      <span className="adm-ri__itemlabel">
                        {item.question?.trim() || `FAQ ${i + 1}`}
                      </span>
                    </button>
                    <div className="adm-ri__itemacts">
                      <button
                        type="button"
                        className="adm-lp__tool"
                        disabled={i === 0}
                        onClick={() => moveFaq(i, -1)}
                        title="Move up"
                        aria-label={`Move FAQ ${i + 1} up`}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="adm-lp__tool"
                        disabled={i === rawItems.length - 1}
                        onClick={() => moveFaq(i, 1)}
                        title="Move down"
                        aria-label={`Move FAQ ${i + 1} down`}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="adm-lp__tool adm-lp__tool--danger"
                        onClick={() => removeFaq(i)}
                        title="Delete FAQ"
                        aria-label={`Delete FAQ ${i + 1}`}
                      >
                        <Icon name="trash" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  };

  const renderServiceWhyPillarsManager = () => {
    if (!section || section.type !== "serviceWhyPillars") return null;
    const rawPillars = Array.isArray(section.pillars)
      ? (section.pillars as Array<{ icon?: ImageAsset; title?: string; text?: string }>)
      : [];

    const addPillar = () => {
      const nextIdx = rawPillars.length;
      const nextPillars = [
        ...rawPillars,
        {
          icon: {
            src: "/images/services/product-platform/why-1-architecture.svg",
            width: 40,
            height: 40,
            alt: "Value pillar icon",
          },
          title: `Value Pillar ${nextIdx + 1}`,
          text: "Describe how Jami Partners delivers measurable value in this area.",
        },
      ];
      onChangeSection({ ...section, pillars: nextPillars });
      onSelectObject(`pillar-${nextIdx}`);
    };

    const removePillar = (idx: number) => {
      const nextPillars = rawPillars.filter((_, i) => i !== idx);
      onChangeSection({ ...section, pillars: nextPillars });
      if (selectedObjectId?.startsWith(`pillar-${idx}`)) {
        if (nextPillars.length > 0) {
          onSelectObject(`pillar-${Math.max(0, idx - 1)}`);
        } else {
          onClearObject();
        }
      }
    };

    const movePillar = (idx: number, delta: -1 | 1) => {
      const target = idx + delta;
      if (target < 0 || target >= rawPillars.length) return;
      const nextPillars = [...rawPillars];
      [nextPillars[idx], nextPillars[target]] = [nextPillars[target]!, nextPillars[idx]!];
      onChangeSection({ ...section, pillars: nextPillars });
    };

    return (
      <section className="adm-ri__card" aria-label="Why Jami Partners pillars">
        <div className="adm-ri__cardhead">
          <span className="adm-ri__cardtitle">
            Why Jami Pillars <span className="adm-lp__pill">{rawPillars.length}</span>
          </span>
          <button
            type="button"
            className="adm-ri__addpill"
            onClick={addPillar}
            title="Add a new value pillar"
          >
            + Add Pillar
          </button>
        </div>
        <div className="adm-ri__cardbody">
          {rawPillars.length === 0 ? (
            <p className="adm-hint">
              No pillars added yet. Click <strong>+ Add Pillar</strong> above to create one.
            </p>
          ) : (
            <div className="adm-ri__itemlist">
              {rawPillars.map((pillar, i) => {
                const isActive =
                  selectedObjectId === `pillar-${i}` ||
                  selectedObjectId?.startsWith(`pillar-${i}-`);
                return (
                  <div key={i} className={cx("adm-ri__itemrow", isActive && "is-active")}>
                    <button
                      type="button"
                      className="adm-ri__itemthumb"
                      onClick={() => onSelectObject(`pillar-${i}-icon`)}
                      title={`Change icon for ${pillar.title || `Pillar ${i + 1}`}`}
                      aria-label={`Change icon for pillar ${i + 1}`}
                    >
                      {pillar.icon?.src ? (
                        isLucideSrc(pillar.icon.src) ? (
                          <LucideIconView
                            src={pillar.icon.src}
                            color={pillar.icon.iconColor || "#1e1e1e"}
                            bgColor={pillar.icon.iconBgColor}
                            size={20}
                          />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element -- local pillar icon thumbnail
                          <img src={pillar.icon.src} alt="" />
                        )
                      ) : (
                        <span>+</span>
                      )}
                    </button>
                    <button
                      type="button"
                      className="adm-ri__itempick"
                      onClick={() => onSelectObject(`pillar-${i}`)}
                      title={`Edit ${pillar.title || `Pillar ${i + 1}`}`}
                    >
                      <span className="adm-ri__itemlabel">
                        {pillar.title?.trim() || `Pillar ${i + 1}`}
                      </span>
                    </button>
                    <div className="adm-ri__itemacts">
                      <button
                        type="button"
                        className="adm-lp__tool"
                        disabled={i === 0}
                        onClick={() => movePillar(i, -1)}
                        title="Move up"
                        aria-label={`Move pillar ${i + 1} up`}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="adm-lp__tool"
                        disabled={i === rawPillars.length - 1}
                        onClick={() => movePillar(i, 1)}
                        title="Move down"
                        aria-label={`Move pillar ${i + 1} down`}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="adm-lp__tool adm-lp__tool--danger"
                        onClick={() => removePillar(i)}
                        title="Delete pillar"
                        aria-label={`Delete pillar ${i + 1}`}
                      >
                        <Icon name="trash" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <small className="adm-hint">
            Click any pillar&apos;s icon thumbnail to swap its icon from the library or upload a
            custom one.
          </small>
        </div>
      </section>
    );
  };

  const renderServiceSubServicesManager = () => {
    if (!section || section.type !== "serviceSubServices") return null;
    const rawItems = Array.isArray(section.items)
      ? (section.items as Array<{
          title?: string;
          text?: string;
          linkLabel?: string;
          href?: string;
        }>)
      : [];

    const addSubService = () => {
      const nextIdx = rawItems.length;
      const nextItems = [
        ...rawItems,
        {
          title: `Sub-Service ${nextIdx + 1}`,
          text: "Short description explaining the value and scope of this sub-service.",
          linkLabel: "Learn More",
          href: "/services",
        },
      ];
      onChangeSection({ ...section, items: nextItems });
      onSelectObject(`subservice-${nextIdx}`);
    };

    const removeSubService = (idx: number) => {
      const nextItems = rawItems.filter((_, i) => i !== idx);
      onChangeSection({ ...section, items: nextItems });
      if (selectedObjectId?.startsWith(`subservice-${idx}`)) {
        if (nextItems.length > 0) {
          onSelectObject(`subservice-${Math.max(0, idx - 1)}`);
        } else {
          onClearObject();
        }
      }
    };

    const moveSubService = (idx: number, delta: -1 | 1) => {
      const target = idx + delta;
      if (target < 0 || target >= rawItems.length) return;
      const nextItems = [...rawItems];
      [nextItems[idx], nextItems[target]] = [nextItems[target]!, nextItems[idx]!];
      onChangeSection({ ...section, items: nextItems });
    };

    return (
      <section className="adm-ri__card" aria-label="Sub-Services Grid items">
        <div className="adm-ri__cardhead">
          <span className="adm-ri__cardtitle">
            Sub-Services <span className="adm-lp__pill">{rawItems.length}</span>
          </span>
          <button
            type="button"
            className="adm-ri__addpill"
            onClick={addSubService}
            title="Add a new sub-service (title + short description)"
          >
            + Add Sub-Service
          </button>
        </div>
        <div className="adm-ri__cardbody">
          {rawItems.length === 0 ? (
            <p className="adm-hint">
              No sub-services added yet. Click <strong>+ Add Sub-Service</strong> above to create a
              title &amp; short description group.
            </p>
          ) : (
            <div className="adm-ri__itemlist">
              {rawItems.map((item, i) => {
                const isActive =
                  selectedObjectId === `subservice-${i}` ||
                  selectedObjectId?.startsWith(`subservice-${i}-`);
                const titleText = item.title?.replace(/\s+/g, " ").trim() || `Sub-Service ${i + 1}`;
                return (
                  <div key={i} className={cx("adm-ri__itemrow", isActive && "is-active")}>
                    <button
                      type="button"
                      className="adm-ri__itempick"
                      onClick={() => onSelectObject(`subservice-${i}`)}
                      title={`Edit ${titleText}`}
                    >
                      <span className="adm-ri__itemnum">{String(i + 1).padStart(2, "0")}</span>
                      <span className="adm-ri__itemlabel">{titleText}</span>
                    </button>
                    <div className="adm-ri__itemacts">
                      <button
                        type="button"
                        className="adm-lp__tool"
                        disabled={i === 0}
                        onClick={() => moveSubService(i, -1)}
                        title="Move up"
                        aria-label={`Move sub-service ${i + 1} up`}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="adm-lp__tool"
                        disabled={i === rawItems.length - 1}
                        onClick={() => moveSubService(i, 1)}
                        title="Move down"
                        aria-label={`Move sub-service ${i + 1} down`}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="adm-lp__tool adm-lp__tool--danger"
                        onClick={() => removeSubService(i)}
                        title="Remove sub-service"
                        aria-label={`Remove sub-service ${i + 1}`}
                      >
                        <Icon name="trash" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    );
  };

  const renderServiceExecutionModelsManager = () => {
    if (!section || section.type !== "serviceExecutionModels") return null;
    const rawModels = Array.isArray(section.models)
      ? (section.models as Array<{ image?: ImageAsset; title?: string; subtitle?: string }>)
      : [];

    return (
      <section className="adm-ri__card" aria-label="Execution Models cards">
        <div className="adm-ri__cardhead">
          <span className="adm-ri__cardtitle">
            Execution Models <span className="adm-lp__pill">{rawModels.length}</span>
          </span>
        </div>
        <div className="adm-ri__cardbody">
          <div className="adm-ri__itemlist">
            {rawModels.map((model, i) => {
              const titleText = model.title?.replace(/\s+/g, " ").trim() || `Model ${i + 1}`;
              const isActive =
                selectedObjectId === `model-${i}` || selectedObjectId?.startsWith(`model-${i}-`);
              return (
                <div key={i} className={cx("adm-ri__itemrow", isActive && "is-active")}>
                  <button
                    type="button"
                    className="adm-ri__modelthumb"
                    onClick={() => onSelectObject(`model-${i}-image`)}
                    title={`Change header image for ${titleText}`}
                    aria-label={`Change header image for ${titleText}`}
                  >
                    {model.image?.src ? (
                      // eslint-disable-next-line @next/next/no-img-element -- model header photo preview
                      <img src={model.image.src} alt="" />
                    ) : (
                      <span>+</span>
                    )}
                    <span className="adm-ri__modelthumb-scrim" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="adm-ri__itempick"
                    onClick={() => onSelectObject(`model-${i}`)}
                    title={`Edit ${titleText}`}
                  >
                    <span className="adm-ri__itemlabel">{titleText}</span>
                  </button>
                  <button
                    type="button"
                    className="adm-ri__crumb-btn"
                    onClick={() => onSelectObject(`model-${i}-image`)}
                    title={`Replace header photo for ${titleText}`}
                  >
                    Photo
                  </button>
                </div>
              );
            })}
          </div>
          <small className="adm-hint">
            Click any model&apos;s photo thumbnail (or the photo on the canvas) to swap the header
            image. The dark overlay is applied automatically in CSS for contrast.
          </small>
        </div>
      </section>
    );
  };

  const renderFocusedContent = () => {
    if (!section || !sectionSchema || !focusedLayer || sectionIndex === null) return null;

    // Dedicated Figma-style inspector for individual components inside a Custom Section
    // OR extra components inserted directly into any template section (`section.extraItems`).
    if (section.type === "customBlock" && Array.isArray(section.items)) {
      const items = section.items as CustomBlockItem[];
      const itemIdx = items.findIndex((it) => it.id === focusedLayer.objectId);
      const found = itemIdx >= 0 ? items[itemIdx] : undefined;
      if (found) {
        return (
          <CustomItemInspector
            item={found}
            pageColors={pageColors}
            disabled={locked}
            onChange={(nextItem, coalesce) => {
              const nextItems = items.map((entry, idx) => (idx === itemIdx ? nextItem : entry));
              onChangeSection({ ...section, items: nextItems }, coalesce);
            }}
          />
        );
      }
    }

    if (Array.isArray(section.extraItems)) {
      const extras = section.extraItems as CustomBlockItem[];
      const extraIdx = extras.findIndex((it) => it.id === focusedLayer.objectId);
      const foundExtra = extraIdx >= 0 ? extras[extraIdx] : undefined;
      if (foundExtra) {
        return (
          <CustomItemInspector
            item={foundExtra}
            pageColors={pageColors}
            disabled={locked}
            onChange={(nextItem, coalesce) => {
              const nextExtras = extras.map((entry, idx) => (idx === extraIdx ? nextItem : entry));
              onChangeSection({ ...section, extraItems: nextExtras }, coalesce);
            }}
          />
        );
      }
    }

    const binding = focusedLayer.binding;
    const nodes: React.ReactNode[] = [];

    // 1. Direct top-level field keys
    if (binding?.fieldKeys?.length) {
      for (const key of binding.fieldKeys) {
        const rendered = renderSectionField(key);
        if (rendered) nodes.push(rendered);
      }
    }

    // 2. Scoped 1D array item (e.g. slides[0].title, pillars[1], cards[2].text)
    if (binding?.arrayItem) {
      const { prop, index, subKeys } = binding.arrayItem;
      const list = Array.isArray(section[prop]) ? (section[prop] as unknown[]) : [];
      const itemVal = list[index];
      const itemSchema = sectionSchema.properties?.[prop]?.items;
      if (itemVal && typeof itemVal === "object" && itemSchema?.properties) {
        const itemObj = itemVal as Record<string, unknown>;
        const required = new Set(itemSchema.required ?? []);
        const keysToRender = (
          subKeys?.length ? subKeys : Object.keys(itemSchema.properties)
        ).filter(
          (k) => k in itemSchema.properties! && itemSchema.properties![k]!.const === undefined,
        );

        const updateSubKey = (subKey: string, nextVal: unknown) => {
          const nextItem: Record<string, unknown> = { ...itemObj };
          if (nextVal === undefined) delete nextItem[subKey];
          else nextItem[subKey] = nextVal;
          const nextList = list.map((entry, idx) => (idx === index ? nextItem : entry));
          onChangeSection({ ...section, [prop]: nextList }, true);
        };

        for (const subKey of keysToRender) {
          const subSchema = itemSchema.properties[subKey];
          if (!subSchema) continue;
          nodes.push(
            <SchemaField
              key={`${prop}.${index}.${subKey}`}
              schema={subSchema}
              value={itemObj[subKey]}
              onChange={(v) => updateSubKey(subKey, v)}
              path={`sections.${sectionIndex}.${prop}.${index}.${subKey}`}
              name={subKey}
              optional={!required.has(subKey)}
              parent={itemObj}
            />,
          );
        }
      } else if (typeof itemVal === "string" && itemSchema) {
        nodes.push(
          <SchemaField
            key={`${prop}.${index}`}
            schema={itemSchema}
            value={itemVal}
            onChange={(v) => {
              const nextList = list.map((entry, idx) => (idx === index ? v : entry));
              onChangeSection({ ...section, [prop]: nextList }, true);
            }}
            path={`sections.${sectionIndex}.${prop}.${index}`}
            name={prop}
            label={focusedLayer.label}
          />,
        );
      }
    }

    // 3. Scoped 2D nested array item (e.g. principles.columns[c][i])
    if (binding?.nestedArrayItem) {
      const { prop, outerIndex, innerIndex, subKeys } = binding.nestedArrayItem;
      const outerList = Array.isArray(section[prop]) ? (section[prop] as unknown[]) : [];
      const innerList = Array.isArray(outerList[outerIndex])
        ? (outerList[outerIndex] as unknown[])
        : [];
      const itemVal = innerList[innerIndex];
      const itemSchema = sectionSchema.properties?.[prop]?.items?.items;
      if (itemVal && typeof itemVal === "object" && itemSchema?.properties) {
        const itemObj = itemVal as Record<string, unknown>;
        const required = new Set(itemSchema.required ?? []);
        const keysToRender = (
          subKeys?.length ? subKeys : Object.keys(itemSchema.properties)
        ).filter(
          (k) => k in itemSchema.properties! && itemSchema.properties![k]!.const === undefined,
        );

        const updateNestedKey = (subKey: string, nextVal: unknown) => {
          const nextItem: Record<string, unknown> = { ...itemObj };
          if (nextVal === undefined) delete nextItem[subKey];
          else nextItem[subKey] = nextVal;
          const nextInner = innerList.map((entry, idx) => (idx === innerIndex ? nextItem : entry));
          const nextOuter = outerList.map((col, cIdx) => (cIdx === outerIndex ? nextInner : col));
          onChangeSection({ ...section, [prop]: nextOuter }, true);
        };

        for (const subKey of keysToRender) {
          const subSchema = itemSchema.properties[subKey];
          if (!subSchema) continue;
          nodes.push(
            <SchemaField
              key={`${prop}.${outerIndex}.${innerIndex}.${subKey}`}
              schema={subSchema}
              value={itemObj[subKey]}
              onChange={(v) => updateNestedKey(subKey, v)}
              path={`sections.${sectionIndex}.${prop}.${outerIndex}.${innerIndex}.${subKey}`}
              name={subKey}
              optional={!required.has(subKey)}
              parent={itemObj}
            />,
          );
        }
      }
    }

    const showCol = Boolean(binding?.showCollection && collection);
    const isCapItem =
      section.type === "serviceCapabilities" && binding?.arrayItem?.prop === "items";
    const capIndex = isCapItem ? binding.arrayItem!.index : -1;
    const capList =
      isCapItem && Array.isArray(section.items)
        ? (section.items as Array<{ title?: string; text?: string }>)
        : [];
    const isFaqItem = section.type === "serviceFaqs" && binding?.arrayItem?.prop === "items";
    const faqIndex = isFaqItem ? binding.arrayItem!.index : -1;
    const faqList =
      isFaqItem && Array.isArray(section.items)
        ? (section.items as Array<{ question?: string; answer?: string }>)
        : [];
    const isWhyPillarItem =
      section.type === "serviceWhyPillars" && binding?.arrayItem?.prop === "pillars";
    const whyPillarIndex = isWhyPillarItem ? binding.arrayItem!.index : -1;
    const whyPillarList =
      isWhyPillarItem && Array.isArray(section.pillars)
        ? (section.pillars as Array<{ icon?: ImageAsset; title?: string; text?: string }>)
        : [];
    const isSubServiceItem =
      section.type === "serviceSubServices" && binding?.arrayItem?.prop === "items";
    const subServiceIndex = isSubServiceItem ? binding.arrayItem!.index : -1;
    const subServiceList =
      isSubServiceItem && Array.isArray(section.items)
        ? (section.items as Array<{
            title?: string;
            text?: string;
            linkLabel?: string;
            href?: string;
          }>)
        : [];
    const showWhyIconPicker =
      isWhyPillarItem &&
      whyPillarIndex >= 0 &&
      (!binding?.arrayItem?.subKeys?.length || binding.arrayItem.subKeys.includes("icon"));

    if (nodes.length === 0 && !showCol) return null;

    return (
      <section className="adm-ri__card" aria-label="Component Content">
        <div className="adm-ri__cardhead">
          <span className="adm-ri__cardtitle">Content</span>
        </div>
        <div className="adm-ri__cardbody">
          {showWhyIconPicker && whyPillarList[whyPillarIndex] && (
            <ServiceIconPicker
              value={whyPillarList[whyPillarIndex]?.icon}
              disabled={locked}
              onChange={(nextIcon) => {
                const nextPillars = whyPillarList.map((entry, idx) =>
                  idx === whyPillarIndex ? { ...entry, icon: nextIcon } : entry,
                );
                onChangeSection({ ...section, pillars: nextPillars });
              }}
            />
          )}
          {nodes}
          {isCapItem && capIndex >= 0 && (
            <div className="adm-ri__footacts">
              <button
                type="button"
                className="adm-ri__addpill"
                onClick={() => {
                  const nextIdx = capList.length;
                  const nextItems = [
                    ...capList,
                    {
                      title: `Capability ${nextIdx + 1}`,
                      text: "Describe this core service capability and the business value it delivers.",
                    },
                  ];
                  onChangeSection({ ...section, items: nextItems });
                  onSelectObject(`capability-${nextIdx}`);
                }}
              >
                + Add Capability
              </button>
              <button
                type="button"
                className="adm-ri__delbtn"
                onClick={() => {
                  const nextItems = capList.filter((_, i) => i !== capIndex);
                  onChangeSection({ ...section, items: nextItems });
                  if (nextItems.length > 0) {
                    onSelectObject(`capability-${Math.max(0, capIndex - 1)}`);
                  } else {
                    onClearObject();
                  }
                }}
                title="Delete this capability from Core Capabilities"
              >
                <Icon name="trash" />
                <span>Delete</span>
              </button>
            </div>
          )}
          {isFaqItem && faqIndex >= 0 && (
            <div className="adm-ri__footacts">
              <button
                type="button"
                className="adm-ri__addpill"
                onClick={() => {
                  const nextIdx = faqList.length;
                  const nextItems = [
                    ...faqList,
                    {
                      question: `New Frequently Asked Question ${nextIdx + 1}?`,
                      answer: "Provide a clear, concise answer for prospective clients.",
                    },
                  ];
                  onChangeSection({ ...section, items: nextItems });
                  onSelectObject(`faq-${nextIdx}`);
                }}
              >
                + Add FAQ
              </button>
              <button
                type="button"
                className="adm-ri__delbtn"
                onClick={() => {
                  const nextItems = faqList.filter((_, i) => i !== faqIndex);
                  onChangeSection({ ...section, items: nextItems });
                  if (nextItems.length > 0) {
                    onSelectObject(`faq-${Math.max(0, faqIndex - 1)}`);
                  } else {
                    onClearObject();
                  }
                }}
                title="Delete this FAQ item"
              >
                <Icon name="trash" />
                <span>Delete</span>
              </button>
            </div>
          )}
          {isSubServiceItem && subServiceIndex >= 0 && (
            <div className="adm-ri__footacts">
              <button
                type="button"
                className="adm-ri__addpill"
                onClick={() => {
                  const nextIdx = subServiceList.length;
                  const nextItems = [
                    ...subServiceList,
                    {
                      title: `Sub-Service ${nextIdx + 1}`,
                      text: "Short description explaining the value and scope of this sub-service.",
                      linkLabel: "Learn More",
                      href: "/services",
                    },
                  ];
                  onChangeSection({ ...section, items: nextItems });
                  onSelectObject(`subservice-${nextIdx}`);
                }}
              >
                + Add Sub-Service
              </button>
              <button
                type="button"
                className="adm-ri__delbtn"
                onClick={() => {
                  const nextItems = subServiceList.filter((_, i) => i !== subServiceIndex);
                  onChangeSection({ ...section, items: nextItems });
                  if (nextItems.length > 0) {
                    onSelectObject(`subservice-${Math.max(0, subServiceIndex - 1)}`);
                  } else {
                    onClearObject();
                  }
                }}
                title="Remove this sub-service"
              >
                <Icon name="trash" />
                <span>Remove</span>
              </button>
            </div>
          )}
          {showCol && collection && (
            <div className="adm-embed">
              <CollectionManager key={section.type} embedded {...collection} />
            </div>
          )}
        </div>
      </section>
    );
  };

  return (
    <aside className="adm-studio__right adm-ri" aria-label="Properties inspector">
      {/* Two-Line Stacked Selection Header */}
      <div className="adm-ri__head">
        <div className="adm-ri__head-row1">
          <div className="adm-ri__kickerwrap">
            <span className={cx("adm-ri__badgeicon", isComponentFocused ? "is-blue" : "is-green")}>
              <InspectorGlyph
                kind={isPageRoot ? "page" : isComponentFocused ? "component" : "section"}
              />
            </span>
            <span className="adm-ri__kicker">
              {isPageRoot
                ? "SELECTED PAGE"
                : isGroupFocused
                  ? "SELECTED GROUP"
                  : "SELECTED COMPONENT"}
            </span>
          </div>
        </div>

        <div className="adm-ri__head-row2">
          <h2
            className="adm-ri__title"
            title={
              isMultiFocused
                ? `${multiSelectedIds.length} components selected`
                : isComponentFocused
                  ? focusedLayer.label
                  : sectionLabel
            }
          >
            {isPageRoot
              ? "Page Settings"
              : isMultiFocused
                ? `${multiSelectedIds.length} Components Selected`
                : isComponentFocused
                  ? focusedLayer.label
                  : sectionLabel}
          </h2>
          {isMultiFocused ? (
            <span className="adm-lp__tag adm-lp__tag--pill">MULTI</span>
          ) : (
            isComponentFocused && (
              <span
                className={cx(
                  "adm-lp__tag",
                  isGroupFocused
                    ? "adm-lp__tag--pill"
                    : `adm-lp__tag--${focusedLayer.tag.toLowerCase()}`,
                )}
              >
                {isGroupFocused ? "GROUP" : focusedLayer.tag}
              </span>
            )
          )}
        </div>

        {/* Focused Component Breadcrumb OR Page/Section Segmented Tabs */}
        {isMultiFocused ? (
          <div className="adm-ri__crumb">
            <span className="adm-ri__crumb-text">
              Shift+Click to add/remove · Edits apply to all {multiSelectedIds.length}
            </span>
            <button
              type="button"
              className="adm-ri__crumb-btn"
              onClick={onClearMultiSelection ?? onClearObject}
              title="Exit multi-selection"
            >
              Done
            </button>
          </div>
        ) : isComponentFocused ? (
          <div className="adm-ri__crumb">
            <span className="adm-ri__crumb-text" title={`${sectionLabel} › ${focusedLayer.label}`}>
              {sectionLabel} › <strong>{focusedLayer.label}</strong>
            </span>
            <button
              type="button"
              className="adm-ri__crumb-btn"
              onClick={onClearObject}
              title={`Back to ${sectionLabel} section settings`}
            >
              ← Section
            </button>
          </div>
        ) : isPageRoot ? (
          <div className="adm-ri__tabs" role="tablist" aria-label="Page setting groups">
            {(
              [
                { id: "all", label: "All", disabled: false },
                { id: "content", label: "Content", disabled: false },
                { id: "layout", label: "Layout", disabled: false },
                { id: "style", label: "Style", disabled: false },
              ] as const
            ).map((tab) => {
              const active = pageTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  disabled={tab.disabled}
                  className={cx("adm-ri__tab", active && "is-active")}
                  onClick={() => setPageTab(tab.id)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="adm-ri__tabs" role="tablist" aria-label="Section property groups">
            {(
              [
                { id: "all", label: "All" },
                { id: "content", label: "Content" },
                { id: "layout", label: "Layout" },
                { id: "style", label: "Style" },
              ] as const
            ).map((tab) => {
              const count =
                tab.id === "all"
                  ? groupedKeys.content.length +
                    groupedKeys.layout.length +
                    groupedKeys.style.length +
                    (collection ? 1 : 0) +
                    (hasGradientStyle ? 1 : 0) +
                    (hasSectionBackgroundImage ? 1 : 0)
                  : groupedKeys[tab.id].length +
                    (tab.id === "content" && collection ? 1 : 0) +
                    (tab.id === "style" && (hasGradientStyle || hasSectionBackgroundImage) ? 1 : 0);
              const disabled = tab.id !== "all" && count === 0;
              const active = effectiveTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  disabled={disabled}
                  className={cx("adm-ri__tab", active && "is-active")}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Scrollable Inspector Body */}
      <fieldset className="adm-studio__right-body adm-ri__body adm-lock" disabled={locked}>
        {isPageRoot ? (
          <div className="adm-ri__stack">
            {(pageTab === "all" || pageTab === "layout") &&
              (() => {
                const rawPageMargins = (
                  pageContent.margins && typeof pageContent.margins === "object"
                    ? pageContent.margins
                    : {}
                ) as DeviceMargins;
                const pageBucket: DeviceMarginBucket = rawPageMargins[device] ?? {};
                const hasAsymmetric =
                  pageBucket.marginLeft !== undefined || pageBucket.marginRight !== undefined;
                const isSideSplit = pageMarginSplit ?? hasAsymmetric;
                const effLeft = pageBucket.marginLeft ?? pageBucket.marginX;
                const effRight = pageBucket.marginRight ?? pageBucket.marginX;
                const hasPageHere =
                  pageBucket.marginX !== undefined ||
                  pageBucket.marginLeft !== undefined ||
                  pageBucket.marginRight !== undefined ||
                  pageBucket.maxWidth !== undefined;

                const cleanMargins = (next: DeviceMargins): DeviceMargins => {
                  const out: DeviceMargins = {};
                  for (const [k, b] of Object.entries(next) as [
                    keyof DeviceMargins,
                    DeviceMarginBucket | undefined,
                  ][]) {
                    if (!b) continue;
                    const entry: DeviceMarginBucket = {};
                    if (b.marginX !== undefined) entry.marginX = b.marginX;
                    if (b.marginLeft !== undefined) entry.marginLeft = b.marginLeft;
                    if (b.marginRight !== undefined) entry.marginRight = b.marginRight;
                    if (b.maxWidth !== undefined) entry.maxWidth = b.maxWidth;
                    if (
                      entry.marginX !== undefined ||
                      entry.marginLeft !== undefined ||
                      entry.marginRight !== undefined ||
                      entry.maxWidth !== undefined
                    ) {
                      out[k] = entry;
                    }
                  }
                  return out;
                };

                const patchMargins = (partial: Partial<DeviceMarginBucket>) => {
                  const next = cleanMargins({
                    ...rawPageMargins,
                    [device]: { ...pageBucket, ...partial },
                  });
                  const nextContent = { ...pageContent };
                  if (Object.keys(next).length > 0) nextContent.margins = next;
                  else delete nextContent.margins;
                  onChangePageContent(nextContent, true);
                };

                const resetCurrentBucket = () => {
                  setPageMarginSplit(false);
                  patchMargins({
                    marginX: undefined,
                    marginLeft: undefined,
                    marginRight: undefined,
                    maxWidth: undefined,
                  });
                };

                const toggleSideLink = () => {
                  if (isSideSplit) {
                    const merged = effLeft ?? effRight;
                    setPageMarginSplit(false);
                    patchMargins({
                      marginX: merged,
                      marginLeft: undefined,
                      marginRight: undefined,
                    });
                  } else {
                    setPageMarginSplit(true);
                  }
                };

                const SIDE_PRESETS = [0, 16, 24, 32, 48, 64] as const;

                return (
                  <section
                    className="adm-ri__card"
                    aria-label="Overall Device Margins and Container Width"
                  >
                    <div className="adm-ri__cardhead">
                      <span className="adm-ri__cardtitle">Overall Device Margins</span>
                      <span className={cx("adm-ri__devbadge", hasPageHere && "is-dirty")}>
                        {BREAKPOINT_LABELS[device]}
                      </span>
                    </div>
                    <div className="adm-ri__cardbody">
                      <div className="adm-ri__infonote" role="note">
                        <svg
                          className="adm-ri__infoicon"
                          viewBox="0 0 16 16"
                          width="14"
                          height="14"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          aria-hidden="true"
                        >
                          <circle cx="8" cy="8" r="6.5" />
                          <path d="M8 7.2v3.6" strokeLinecap="round" />
                          <circle cx="8" cy="4.8" r="0.65" fill="currentColor" stroke="none" />
                        </svg>
                        <span>
                          Applies to this page on <strong>{BREAKPOINT_LABELS[device]}</strong> only.
                        </span>
                      </div>

                      {isSideSplit ? (
                        <>
                          <LinkedSpacingRow
                            firstLabel="Left margin"
                            secondLabel="Right margin"
                            firstValue={effLeft}
                            secondValue={effRight}
                            firstComputed={
                              computedMetrics?.containerMarginLeft ??
                              computedMetrics?.containerMarginX
                            }
                            secondComputed={
                              computedMetrics?.containerMarginRight ??
                              computedMetrics?.containerMarginX
                            }
                            min={0}
                            max={320}
                            linked={false}
                            linkTitle="Left & Right unlinked — click to re-link symmetric Side margin"
                            onToggleLink={toggleSideLink}
                            onChangeFirst={(marginLeft) =>
                              patchMargins({
                                marginLeft,
                                marginRight: effRight,
                                marginX: undefined,
                              })
                            }
                            onChangeSecond={(marginRight) =>
                              patchMargins({
                                marginRight,
                                marginLeft: effLeft,
                                marginX: undefined,
                              })
                            }
                            onChangeBoth={(marginX) =>
                              patchMargins({
                                marginX,
                                marginLeft: undefined,
                                marginRight: undefined,
                              })
                            }
                          />
                          <NumberRow
                            label="Max content width"
                            value={pageBucket.maxWidth}
                            computed={computedMetrics?.containerMaxWidth}
                            min={320}
                            max={3840}
                            onChange={(maxWidth) => patchMargins({ maxWidth })}
                          />
                        </>
                      ) : (
                        <div className="adm-ri__numgrid">
                          <div className="adm-ri__sidewrap">
                            <NumberRow
                              label="Side margin (L / R)"
                              value={pageBucket.marginX}
                              computed={computedMetrics?.containerMarginX}
                              min={0}
                              max={320}
                              onChange={(marginX) =>
                                patchMargins({
                                  marginX,
                                  marginLeft: undefined,
                                  marginRight: undefined,
                                })
                              }
                            />
                            <button
                              type="button"
                              className="adm-ri__sidelink is-linked"
                              aria-pressed
                              title="Left & Right linked — click to set Left and Right margins separately"
                              onClick={toggleSideLink}
                            >
                              <LinkGlyph linked />
                            </button>
                          </div>
                          <NumberRow
                            label="Max content width"
                            value={pageBucket.maxWidth}
                            computed={computedMetrics?.containerMaxWidth}
                            min={320}
                            max={3840}
                            onChange={(maxWidth) => patchMargins({ maxWidth })}
                          />
                        </div>
                      )}

                      {/* Quick 1-click side margin presets */}
                      <div className="adm-ri__ctrl">
                        <div className="adm-ri__ctrlhead">
                          <span className="adm-ri__ctrllabel">Quick side margin</span>
                          {(pageBucket.marginX !== undefined || hasAsymmetric) && (
                            <button
                              type="button"
                              className="adm-ri__clearbtn"
                              onClick={() => {
                                setPageMarginSplit(false);
                                patchMargins({
                                  marginX: undefined,
                                  marginLeft: undefined,
                                  marginRight: undefined,
                                });
                              }}
                            >
                              Reset
                            </button>
                          )}
                        </div>
                        <div className="adm-ri__segrow adm-ri__segrow--6">
                          {SIDE_PRESETS.map((pxVal) => {
                            const active = !hasAsymmetric && pageBucket.marginX === pxVal;
                            return (
                              <button
                                key={pxVal}
                                type="button"
                                aria-pressed={active}
                                className={cx("adm-ri__segbtn", active && "is-active")}
                                onClick={() => {
                                  setPageMarginSplit(false);
                                  patchMargins({
                                    marginX: pxVal,
                                    marginLeft: undefined,
                                    marginRight: undefined,
                                  });
                                }}
                              >
                                {pxVal}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {hasPageHere && (
                        <button
                          type="button"
                          className="adm-ri__resetfull"
                          onClick={resetCurrentBucket}
                        >
                          <InspectorGlyph kind="reset" />
                          <span>Reset {BREAKPOINT_LABELS[device]} margins</span>
                        </button>
                      )}
                    </div>
                  </section>
                );
              })()}

            {(pageTab === "all" || pageTab === "content") && (
              <section className="adm-ri__card">
                <div className="adm-ri__cardhead">
                  <span className="adm-ri__cardtitle">Content</span>
                  <span className="adm-lp__pill">3</span>
                </div>
                <div className="adm-ri__cardbody">
                  <div className="adm-field">
                    <div className="adm-ri__ctrlhead">
                      <label htmlFor="ri-seo-title">Page Title</label>
                      <span className={cx("adm-ri__hex", seoTitle.length > 60 && "is-over")}>
                        {seoTitle.length}/60
                      </span>
                    </div>
                    <input
                      id="ri-seo-title"
                      className="adm-input"
                      value={seoTitle}
                      onChange={(e) => updateSeoField("title", e.target.value)}
                      placeholder="Jami Partners – Page Title"
                    />
                  </div>

                  <div className="adm-field">
                    <label>URL Slug</label>
                    <div className="adm-ri__slugpill">
                      <code>/{slug || "home"}</code>
                      <a href={`/${slug}`} target="_blank" rel="noopener" title="Open live page">
                        Live v{pageVersion} ↗
                      </a>
                    </div>
                  </div>

                  <div className="adm-field">
                    <div className="adm-ri__ctrlhead">
                      <label htmlFor="ri-seo-desc">Meta Description</label>
                      <span className={cx("adm-ri__hex", seoDesc.length > 160 && "is-over")}>
                        {seoDesc.length}/160
                      </span>
                    </div>
                    <textarea
                      id="ri-seo-desc"
                      className="adm-input"
                      rows={4}
                      value={seoDesc}
                      onChange={(e) => updateSeoField("description", e.target.value)}
                      placeholder="Concise summary shown in Google results and social cards…"
                    />
                  </div>

                  <div className="adm-field">
                    <label>Social Sharing Image (OG)</label>
                    <div className="adm-ri__ogbox">
                      {seoOg ? (
                        <div className="adm-ri__ogthumb">
                          <ImageThumb src={seoOg} title="Open Graph image" />
                        </div>
                      ) : null}
                      <div className="adm-inline">
                        <Button size="sm" onClick={() => setOgPickerOpen(true)}>
                          {seoOg ? "Change image…" : "Choose image…"}
                        </Button>
                        {seoOg && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => updateSeoField("ogImage", undefined)}
                          >
                            Clear
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Live Google SERP Snippet Preview */}
                  <div className="adm-ri__serp" aria-label="Google SERP preview">
                    <span className="adm-ri__serp-eyebrow">Google SERP Preview</span>
                    <span className="adm-ri__serp-url">
                      {seoCanonical.trim() || `https://jamipartners.com/${slug}`}
                    </span>
                    <strong className="adm-ri__serp-title">
                      {seoTitle.trim() || "Untitled Page – Jami Partners"}
                    </strong>
                    <p className="adm-ri__serp-desc">
                      {seoDesc.trim() ||
                        "Add a concise meta description (≤ 160 chars) to control how this page appears in Google results."}
                    </p>
                    {seoNoIndex && (
                      <span className="adm-ri__serp-badge">Excluded from search (noindex)</span>
                    )}
                  </div>
                </div>
              </section>
            )}

            {(pageTab === "all" || pageTab === "content") && (
              <section className="adm-ri__card">
                <div className="adm-ri__cardhead">
                  <span className="adm-ri__cardtitle">Indexing &amp; Structured Data</span>
                  <span className="adm-lp__pill">5</span>
                </div>
                <div className="adm-ri__cardbody">
                  <div className="adm-field">
                    <label htmlFor="ri-seo-keyword">
                      Focus Keyword <span className="adm-optional">(optional)</span>
                    </label>
                    <input
                      id="ri-seo-keyword"
                      className="adm-input"
                      value={seoFocusKeyword}
                      onChange={(e) => updateSeoField("focusKeyword", e.target.value)}
                      placeholder="e.g. enterprise software development"
                    />
                  </div>

                  <div className="adm-field">
                    <label htmlFor="ri-seo-canonical">
                      Canonical URL <span className="adm-optional">(optional)</span>
                    </label>
                    <input
                      id="ri-seo-canonical"
                      className="adm-input adm-mono"
                      value={seoCanonical}
                      onChange={(e) => updateSeoField("canonicalUrl", e.target.value)}
                      placeholder={`/${slug} or https://jamipartners.com/${slug}`}
                    />
                  </div>

                  <div className="adm-field">
                    <label htmlFor="ri-seo-schema">Schema.org Type</label>
                    <Select
                      id="ri-seo-schema"
                      className="adm-input"
                      wide
                      value={seoSchemaType}
                      onChange={(v) =>
                        updateSeoField("schemaType", v === "WebPage" ? undefined : v)
                      }
                      options={SCHEMA_TYPES}
                    />
                  </div>

                  <label className="adm-check">
                    <input
                      type="checkbox"
                      checked={seoNoIndex}
                      onChange={(e) => updateSeoField("noIndex", e.target.checked)}
                    />{" "}
                    NoIndex (exclude from Google &amp; sitemap.xml)
                  </label>

                  <label className="adm-check">
                    <input
                      type="checkbox"
                      checked={seoNoFollow}
                      onChange={(e) => updateSeoField("noFollow", e.target.checked)}
                    />{" "}
                    NoFollow (do not follow outbound links)
                  </label>
                </div>
              </section>
            )}

            {(pageTab === "all" || pageTab === "style") && (
              <section className="adm-ri__card">
                <div className="adm-ri__cardhead">
                  <span className="adm-ri__cardtitle">Style &amp; Metadata</span>
                  <span className="adm-lp__pill">1</span>
                </div>
                <div className="adm-ri__cardbody">
                  <div className="adm-field">
                    <label htmlFor="ri-wrapper-class">
                      Page Wrapper Class <span className="adm-optional">(optional)</span>
                    </label>
                    <input
                      id="ri-wrapper-class"
                      className="adm-input adm-mono"
                      value={wrapperClass}
                      onChange={(e) => {
                        const next = { ...pageContent };
                        if (e.target.value.trim()) next.wrapperClass = e.target.value;
                        else delete next.wrapperClass;
                        onChangePageContent(next, true);
                      }}
                      placeholder="Default theme wrapper"
                    />
                  </div>
                  <div className="adm-studio__meta">
                    <span>Published {formatDate(publishedAt)}</span>
                  </div>
                  <Button size="sm" onClick={onOpenSeoModal}>
                    Open Full SEO &amp; Snippet Preview…
                  </Button>
                </div>
              </section>
            )}
          </div>
        ) : section && sectionSchema ? (
          isMultiFocused && focusedLayer ? (
            <div className="adm-ri__stack">
              <section className="adm-ri__card" aria-label="Selected components">
                <div className="adm-ri__cardhead">
                  <span className="adm-ri__cardtitle">Selected Components</span>
                  <span className="adm-lp__pill">{multiSelectedIds.length}</span>
                </div>
                <div className="adm-ri__chips">
                  {multiSelectedIds.map((id) => {
                    const node = structure.allNodes.find((n) => n.objectId === id);
                    const lbl = node?.label ?? humanize(id.replace(/[-_]+/g, " "));
                    const tag = node?.tag ?? "CARD";
                    return (
                      <button
                        key={id}
                        type="button"
                        className="adm-ri__chip adm-ri__chip--multi"
                        onClick={() => onToggleMultiObject?.(id)}
                        title={`Remove ${lbl} from selection`}
                      >
                        <span className={cx("adm-lp__tag", `adm-lp__tag--${tag.toLowerCase()}`)}>
                          {tag}
                        </span>
                        <span>{lbl}</span>
                        <span className="adm-ri__chip-x" aria-hidden="true">
                          ×
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <SizePositionPanel
                device={device}
                value={getComponentStyle(section, focusedLayer.objectId)}
                computed={computedMetrics}
                showFrameLayout
                onChange={(nextStyle, coalesce) =>
                  onUpdateMultiComponentStyle?.(multiSelectedIds, nextStyle, coalesce)
                }
              />

              <ComponentStylePanel
                tag={focusedLayer.tag}
                value={getComponentStyle(section, focusedLayer.objectId)}
                computed={computedMetrics}
                pageColors={pageColors}
                disabled={locked}
                onChange={(nextStyle, coalesce) =>
                  onUpdateMultiComponentStyle?.(multiSelectedIds, nextStyle, coalesce)
                }
                onReset={() => onResetMultiComponentStyle?.(multiSelectedIds)}
              />
            </div>
          ) : isComponentFocused && focusedLayer ? (
            <div className="adm-ri__stack">
              {/* Sub-component drill-down pills when inspecting a composite Slide or Card */}
              {focusedLayer.children && focusedLayer.children.length > 0 && (
                <section className="adm-ri__card">
                  <div className="adm-ri__cardhead">
                    <span className="adm-ri__cardtitle">Inner Elements</span>
                    <span className="adm-lp__pill">{focusedLayer.children.length}</span>
                  </div>
                  <div className="adm-ri__chips">
                    {focusedLayer.children.map((sub) => (
                      <button
                        key={sub.objectId}
                        type="button"
                        className="adm-ri__chip"
                        onClick={() => onSelectObject(sub.objectId)}
                      >
                        <span
                          className={cx("adm-lp__tag", `adm-lp__tag--${sub.tag.toLowerCase()}`)}
                        >
                          {sub.tag}
                        </span>
                        <span>{sub.label}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {renderFocusedContent()}

              {section.type === "marketGap" &&
                (selectedObjectId === "__group__:points" ||
                  selectedObjectId === "points" ||
                  /^point-\d+$/.test(selectedObjectId ?? "")) &&
                (() => {
                  const iconAlign =
                    section.bulletIconAlign === "top" ||
                    section.bulletIconAlign === "middle" ||
                    section.bulletIconAlign === "bottom"
                      ? section.bulletIconAlign
                      : "middle";
                  const ALIGN_CHOICES = [
                    { value: "top" as const, label: "Top" },
                    { value: "middle" as const, label: "Middle" },
                    { value: "bottom" as const, label: "Bottom" },
                  ];
                  return (
                    <section className="adm-ri__card" aria-label="Bullet icon and list settings">
                      <div className="adm-ri__cardhead">
                        <span className="adm-ri__cardtitle">Bullet Icon &amp; Alignment</span>
                      </div>
                      <div className="adm-ri__cardbody">
                        {renderSectionField("bulletIcon")}
                        <div className="adm-ri__ctrl">
                          <div className="adm-ri__ctrlhead">
                            <span className="adm-ri__ctrllabel">Icon Vertical Position</span>
                          </div>
                          <div className="adm-ri__segrow adm-ri__segrow--3">
                            {ALIGN_CHOICES.map((opt) => {
                              const active = iconAlign === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  aria-pressed={active}
                                  className={cx("adm-ri__segbtn", active && "is-active")}
                                  onClick={() =>
                                    onChangeSection(
                                      { ...section, bulletIconAlign: opt.value },
                                      true,
                                    )
                                  }
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        {(selectedObjectId === "__group__:points" ||
                          selectedObjectId === "points") &&
                          renderSectionField("points")}
                      </div>
                    </section>
                  );
                })()}

              {isGroupFocused &&
                selectedObjectId === "__group__:items" &&
                section.type === "serviceCapabilities" &&
                renderServiceCapabilitiesManager()}

              {isGroupFocused &&
                selectedObjectId === "__group__:items" &&
                section.type === "serviceFaqs" &&
                renderServiceFaqsManager()}

              {isGroupFocused &&
                selectedObjectId === "__group__:items" &&
                section.type === "serviceSubServices" &&
                renderServiceSubServicesManager()}

              {isGroupFocused &&
                selectedObjectId === "__group__:pillars" &&
                section.type === "serviceWhyPillars" &&
                renderServiceWhyPillarsManager()}

              {isGroupFocused &&
                selectedObjectId === "__group__:models" &&
                section.type === "serviceExecutionModels" &&
                renderServiceExecutionModelsManager()}

              {/* Image Scale, Drag-to-Pan Focal Position, Fit, Shadow & Opacity for ANY IMG, Card-with-Image, or background layer */}
              {!focusedLayer.isExtraItem &&
                section.type !== "customBlock" &&
                (() => {
                  const isDirectImg = focusedLayer.tag === "IMG";
                  const isBgLayer =
                    (section.type === "cta" && focusedLayer.objectId === "banner") ||
                    (section.type === "heroSlider" && /^slide-\d+$/.test(focusedLayer.objectId));
                  const nestedImgChild =
                    !isDirectImg && !isBgLayer
                      ? (focusedLayer.children?.find((c) => c.tag === "IMG") ??
                        structure.allNodes.find(
                          (n) =>
                            n.tag === "IMG" && n.objectId.startsWith(`${focusedLayer.objectId}-`),
                        ))
                      : undefined;

                  if (!isDirectImg && !isBgLayer && !nestedImgChild) return null;

                  const targetObjectId = nestedImgChild
                    ? nestedImgChild.objectId
                    : focusedLayer.objectId;
                  const targetLayer = nestedImgChild ?? focusedLayer;
                  const previewSrc =
                    extractImageSrcFromLayer(section, targetLayer) ??
                    (isBgLayer ? readImageSrc(section.background) : undefined);

                  const st = getComponentStyle(section, targetObjectId);
                  const bpKey = LAYOUT_KEY[device];
                  const bpLayout: ComponentLayout = st[bpKey] ?? {};
                  const bpImageScale = bpLayout.imageScale ?? st.imageScale;
                  const bpImagePosX = bpLayout.imagePosX ?? st.imagePosX;
                  const bpImagePosY = bpLayout.imagePosY ?? st.imagePosY;
                  const bpImageFit = bpLayout.imageFit ?? st.imageFit;
                  const imgDirtyHere = Boolean(
                    bpLayout.imageFit ||
                    (bpLayout.imageScale !== undefined && bpLayout.imageScale !== 100) ||
                    bpLayout.imagePosX !== undefined ||
                    bpLayout.imagePosY !== undefined,
                  );
                  const patchImg = (partial: Partial<ComponentStyleOverride>, coalesce = false) =>
                    onUpdateComponentStyle(targetObjectId, { ...st, ...partial }, coalesce);
                  const patchBpImg = (partial: Partial<ComponentLayout>, coalesce = false) =>
                    onUpdateComponentStyle(
                      targetObjectId,
                      { ...st, [bpKey]: { ...bpLayout, ...partial } },
                      coalesce,
                    );

                  const pairedOverlay =
                    structure.allNodes.find(
                      (n) =>
                        n.tag === "OVL" &&
                        (n.objectId === `${focusedLayer.objectId}-overlay` ||
                          n.objectId === `${targetObjectId}-overlay` ||
                          (targetObjectId.endsWith("-image") &&
                            n.objectId === targetObjectId.replace(/-image$/, "-overlay"))),
                    ) ?? undefined;

                  return (
                    <section className="adm-ri__card" aria-label="Image Box and Framing">
                      <div className="adm-ri__cardhead">
                        <span className="adm-ri__cardtitle">
                          {isBgLayer
                            ? "Background Photo Zoom & Crop"
                            : nestedImgChild
                              ? "Card Image Focus & Zoom"
                              : "Image Box & Framing"}
                        </span>
                        <span className={cx("adm-ri__devbadge", imgDirtyHere && "is-dirty")}>
                          {BREAKPOINT_LABELS[device]}
                        </span>
                      </div>
                      <div className="adm-ri__cardbody">
                        {pairedOverlay && (
                          <button
                            type="button"
                            className="adm-ri__ovjump"
                            onClick={() => onSelectObject(pairedOverlay.objectId)}
                          >
                            <span className="adm-lp__tag adm-lp__tag--ovl">OVL</span>
                            <span>Edit {pairedOverlay.label} →</span>
                          </button>
                        )}
                        {isBgLayer && (
                          <p className="adm-hint adm-ri__bgcrop-hint">
                            Saved for <strong>{BREAKPOINT_LABELS[device]}</strong> only. Use{" "}
                            <strong>Content Align</strong> below to align text &amp; buttons.
                          </p>
                        )}
                        <ImageFrameControl
                          value={{
                            imageScale: bpImageScale,
                            imagePosX: bpImagePosX,
                            imagePosY: bpImagePosY,
                          }}
                          previewSrc={previewSrc}
                          imageFit={bpImageFit ?? "cover"}
                          disabled={locked}
                          onChange={(nextFrame, coalesce) => patchBpImg(nextFrame, coalesce)}
                        />

                        {!isBgLayer && (
                          <>
                            <div className="adm-ri__ctrl">
                              <div className="adm-ri__ctrlhead">
                                <span className="adm-ri__ctrllabel">Width Sizing</span>
                              </div>
                              <div className="adm-ri__segrow adm-ri__segrow--3">
                                {(
                                  [
                                    { value: "fill", label: "Fill" },
                                    { value: "fixed", label: "Fixed" },
                                    { value: "hug", label: "Hug" },
                                  ] as const
                                ).map((opt) => {
                                  const active = st.imageWidthMode === opt.value;
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      className={cx("adm-ri__segbtn", active && "is-active")}
                                      onClick={() =>
                                        patchImg({
                                          imageWidthMode: active ? undefined : opt.value,
                                        })
                                      }
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="adm-ri__ctrl">
                              <div className="adm-ri__ctrlhead">
                                <span className="adm-ri__ctrllabel">Height Sizing</span>
                              </div>
                              <div className="adm-ri__segrow adm-ri__segrow--2">
                                {(
                                  [
                                    { value: "hug", label: "Auto (Hug)" },
                                    { value: "fixed", label: "Fixed Height" },
                                  ] as const
                                ).map((opt) => {
                                  const active = (st.imageHeightMode ?? "hug") === opt.value;
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      className={cx("adm-ri__segbtn", active && "is-active")}
                                      onClick={() =>
                                        patchImg({
                                          imageHeightMode:
                                            opt.value === "hug" ? undefined : "fixed",
                                          imageHeight:
                                            opt.value === "fixed"
                                              ? (st.imageHeight ?? 260)
                                              : undefined,
                                        })
                                      }
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>
                              {st.imageHeightMode === "fixed" && (
                                <div className="adm-ri__numbox">
                                  <input
                                    type="number"
                                    min={24}
                                    max={2000}
                                    value={st.imageHeight ?? 260}
                                    onChange={(e) =>
                                      patchImg(
                                        {
                                          imageHeight: Math.max(24, Number(e.target.value) || 24),
                                        },
                                        true,
                                      )
                                    }
                                  />
                                  <em>px</em>
                                </div>
                              )}
                            </div>

                            <div className="adm-ri__ctrl">
                              <div className="adm-ri__ctrlhead">
                                <span className="adm-ri__ctrllabel">Image Fit</span>
                              </div>
                              <div className="adm-ri__segrow adm-ri__segrow--3">
                                {(["cover", "contain", "fill"] as const).map((fit) => {
                                  const active = bpImageFit === fit;
                                  return (
                                    <button
                                      key={fit}
                                      type="button"
                                      className={cx("adm-ri__segbtn", active && "is-active")}
                                      onClick={() =>
                                        patchBpImg({ imageFit: active ? undefined : fit })
                                      }
                                    >
                                      {fit.charAt(0).toUpperCase() + fit.slice(1)}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="adm-ri__ctrl">
                              <div className="adm-ri__ctrlhead">
                                <span className="adm-ri__ctrllabel">Drop Shadow</span>
                              </div>
                              <div className="adm-ri__segrow adm-ri__segrow--5">
                                {(["none", "sm", "md", "lg", "xl"] as const).map((sh) => {
                                  const active = (st.shadow ?? "none") === sh;
                                  return (
                                    <button
                                      key={sh}
                                      type="button"
                                      className={cx("adm-ri__segbtn", active && "is-active")}
                                      onClick={() =>
                                        patchImg({ shadow: sh === "none" ? undefined : sh })
                                      }
                                    >
                                      {sh === "none" ? "None" : sh.toUpperCase()}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="adm-ri__num">
                              <span>Opacity</span>
                              <div className="adm-ri__numbox">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={st.opacity ?? 100}
                                  onChange={(e) => {
                                    const val = Math.min(
                                      100,
                                      Math.max(0, Number(e.target.value) || 0),
                                    );
                                    patchImg({ opacity: val === 100 ? undefined : val }, true);
                                  }}
                                />
                                <em>%</em>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </section>
                  );
                })()}

              {focusedLayer.tag === "OVL" ? (
                <ImageOverlayPanel
                  device={device}
                  value={getComponentStyle(section, focusedLayer.objectId)}
                  pageColors={pageColors}
                  disabled={locked}
                  onChange={(nextStyle, coalesce) =>
                    onUpdateComponentStyle(focusedLayer.objectId, nextStyle, coalesce)
                  }
                />
              ) : (
                <>
                  <SizePositionPanel
                    device={device}
                    value={getComponentStyle(section, focusedLayer.objectId)}
                    computed={computedMetrics}
                    showFrameLayout={
                      isGroupFocused || focusedLayer.tag === "CARD" || focusedLayer.tag === "FORM"
                    }
                    onChange={(nextStyle, coalesce) =>
                      onUpdateComponentStyle(focusedLayer.objectId, nextStyle, coalesce)
                    }
                  />

                  <ComponentStylePanel
                    tag={focusedLayer.tag}
                    value={getComponentStyle(section, focusedLayer.objectId)}
                    computed={computedMetrics}
                    pageColors={pageColors}
                    disabled={locked}
                    onChange={(nextStyle, coalesce) =>
                      onUpdateComponentStyle(focusedLayer.objectId, nextStyle, coalesce)
                    }
                    onReset={() => onResetComponentStyle(focusedLayer.objectId)}
                  />
                </>
              )}
            </div>
          ) : (
            <div className="adm-ri__stack">
              {/* Section-Level Margin, Padding & Component Gap (per device) */}
              {(effectiveTab === "all" || effectiveTab === "layout") && (
                <SizePositionPanel
                  device={device}
                  value={getComponentStyle(section, "__section__")}
                  computed={computedMetrics}
                  onChange={(nextStyle, coalesce) =>
                    onUpdateComponentStyle("__section__", nextStyle, coalesce)
                  }
                />
              )}

              {/* Quick Component Style Jump Pills */}
              {structure.primary.length > 0 && effectiveTab === "all" && (
                <section className="adm-ri__card">
                  <div className="adm-ri__cardhead">
                    <span className="adm-ri__cardtitle">Styleable Components</span>
                    <span className="adm-lp__pill">{structure.primary.length}</span>
                  </div>
                  <div className="adm-ri__chips">
                    {structure.primary.map((node) => (
                      <button
                        key={node.objectId}
                        type="button"
                        className="adm-ri__chip"
                        onClick={() => onSelectObject(node.objectId)}
                        title={`Edit text, color, font & style for ${node.label}`}
                      >
                        <span
                          className={cx("adm-lp__tag", `adm-lp__tag--${node.tag.toLowerCase()}`)}
                        >
                          {node.tag}
                        </span>
                        <span>{node.label}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Background Image Scale & Position Framing for banner/background-image sections */}
              {(effectiveTab === "all" || effectiveTab === "style") &&
                hasSectionBackgroundImage &&
                (() => {
                  const secStyle = getComponentStyle(section, "__section__");
                  const bpKey = LAYOUT_KEY[device];
                  const bpLayout: ComponentLayout = secStyle[bpKey] ?? {};
                  const bgDirtyHere = Boolean(
                    (bpLayout.imageScale !== undefined && bpLayout.imageScale !== 100) ||
                    bpLayout.imagePosX !== undefined ||
                    bpLayout.imagePosY !== undefined,
                  );
                  return (
                    <section className="adm-ri__card" aria-label="Background Photo Zoom and Crop">
                      <div className="adm-ri__cardhead">
                        <span className="adm-ri__cardtitle">Background Photo Zoom &amp; Crop</span>
                        <span className={cx("adm-ri__devbadge", bgDirtyHere && "is-dirty")}>
                          {BREAKPOINT_LABELS[device]}
                        </span>
                      </div>
                      <div className="adm-ri__cardbody">
                        <p className="adm-hint adm-ri__bgcrop-hint">
                          Saved for <strong>{BREAKPOINT_LABELS[device]}</strong> only. Use{" "}
                          <strong>Content Align</strong> above to align text &amp; buttons.
                        </p>
                        <ImageFrameControl
                          value={{
                            imageScale: bpLayout.imageScale ?? secStyle.imageScale,
                            imagePosX: bpLayout.imagePosX ?? secStyle.imagePosX,
                            imagePosY: bpLayout.imagePosY ?? secStyle.imagePosY,
                          }}
                          previewSrc={
                            readImageSrc(section.background) ?? readImageSrc(section.image)
                          }
                          disabled={locked}
                          onChange={(nextFrame, coalesce) =>
                            onUpdateComponentStyle(
                              "__section__",
                              { ...secStyle, [bpKey]: { ...bpLayout, ...nextFrame } },
                              coalesce,
                            )
                          }
                        />
                      </div>
                    </section>
                  );
                })()}

              {/* Editable Category Gradient Theme (Service Category & Core Capabilities) */}
              {(effectiveTab === "all" || effectiveTab === "style") &&
                (section.type === "serviceCategoryGradient" ||
                  section.type === "serviceCapabilities") && (
                  <CategoryGradientControl
                    value={{
                      gradientTheme: section.gradientTheme as CategoryGradientPresetKey | undefined,
                      gradientStart:
                        typeof section.gradientStart === "string"
                          ? section.gradientStart
                          : undefined,
                      gradientEnd:
                        typeof section.gradientEnd === "string" ? section.gradientEnd : undefined,
                      gradientAngle:
                        typeof section.gradientAngle === "number"
                          ? section.gradientAngle
                          : undefined,
                    }}
                    pageColors={pageColors}
                    disabled={locked}
                    onChange={(nextGrad, coalesce) => {
                      const nextSec: SectionRecord = { ...section };
                      for (const k of [
                        "gradientTheme",
                        "gradientStart",
                        "gradientEnd",
                        "gradientAngle",
                      ] as const) {
                        if (nextGrad[k] === undefined) delete nextSec[k];
                        else nextSec[k] = nextGrad[k];
                      }
                      onChangeSection(nextSec, coalesce);
                    }}
                  />
                )}

              {/* Core Capabilities, FAQs, Sub-Services & Why Jami Pillars Managers */}
              {(effectiveTab === "all" || effectiveTab === "content") &&
                renderServiceSubServicesManager()}
              {(effectiveTab === "all" || effectiveTab === "content") &&
                renderServiceCapabilitiesManager()}
              {(effectiveTab === "all" || effectiveTab === "content") && renderServiceFaqsManager()}
              {(effectiveTab === "all" || effectiveTab === "content") &&
                renderServiceWhyPillarsManager()}
              {(effectiveTab === "all" || effectiveTab === "content") &&
                renderServiceExecutionModelsManager()}

              {/* Grouped Fields: Content | Layout | Style */}
              {GROUPS.map((group) => {
                const keys = groupedKeys[group.id];
                const includeCollection = group.id === "content" && Boolean(collection);
                const total = keys.length + (includeCollection ? 1 : 0);
                if (total === 0) return null;
                if (effectiveTab !== "all" && effectiveTab !== group.id) return null;

                const isCollapsed = effectiveTab === "all" && collapsed[group.id];
                return (
                  <section key={group.id} className="adm-ri__card">
                    <button
                      type="button"
                      className="adm-ri__groupbtn"
                      onClick={() =>
                        setCollapsed((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                      }
                      aria-expanded={!isCollapsed}
                    >
                      <span className="adm-ri__groupleft">
                        <span className={cx("adm-lp__chev-icon", !isCollapsed && "is-open")}>
                          ▸
                        </span>
                        <span>{group.label}</span>
                      </span>
                      <span className="adm-lp__pill">{total}</span>
                    </button>

                    {!isCollapsed && (
                      <div className="adm-ri__cardbody">
                        {keys.map(renderSectionField)}
                        {includeCollection && collection && (
                          <div className="adm-embed">
                            <CollectionManager key={section.type} embedded {...collection} />
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )
        ) : (
          <div className="adm-ri__pad">
            <Empty>Select a section or component in Layers or the canvas to inspect it.</Empty>
          </div>
        )}
      </fieldset>

      <MediaPicker
        open={ogPickerOpen}
        replacing={Boolean(seoOg)}
        onClose={() => setOgPickerOpen(false)}
        onPick={(img) => {
          updateSeoField("ogImage", img.src);
          setOgPickerOpen(false);
        }}
      />
    </aside>
  );
}
