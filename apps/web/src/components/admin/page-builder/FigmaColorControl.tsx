"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Select } from "@/components/ui/Select";
import { cx } from "@/lib/cx";
import { NumericInput } from "./NumericInput";

const COLOR_FORMATS = [
  { value: "hex", label: "Hex" },
  { value: "rgb", label: "RGB" },
] as const;

export type LibraryColorToken = {
  id: string;
  name: string;
  value: string;
  group: "Brand" | "Neutrals" | "Semantic" | "Special";
};

export const LIBRARY_COLOR_GROUPS: readonly {
  id: LibraryColorToken["group"];
  label: string;
}[] = [
  { id: "Brand", label: "Jami Partners Brand" },
  { id: "Neutrals", label: "Neutrals & Surfaces" },
  { id: "Semantic", label: "UI & Accents" },
  { id: "Special", label: "Special" },
];

export const LIBRARY_COLORS: readonly LibraryColorToken[] = [
  { id: "jp-green", name: "JP Green", value: "#0ca539", group: "Brand" },
  { id: "deep-green", name: "Deep Green", value: "#08812c", group: "Brand" },
  { id: "forest-dark", name: "Forest Dark", value: "#064e1b", group: "Brand" },
  { id: "lime-accent", name: "Lime Accent", value: "#7dba28", group: "Brand" },
  { id: "mint-soft", name: "Mint Tint", value: "#e8f7ed", group: "Brand" },

  { id: "white", name: "Pure White", value: "#ffffff", group: "Neutrals" },
  { id: "canvas", name: "Canvas Mist", value: "#f4f5f3", group: "Neutrals" },
  { id: "light-gray", name: "Soft Border", value: "#e2e5e0", group: "Neutrals" },
  { id: "muted", name: "Slate Muted", value: "#646a63", group: "Neutrals" },
  { id: "graphite", name: "Graphite", value: "#2e332e", group: "Neutrals" },
  { id: "charcoal", name: "Charcoal", value: "#161816", group: "Neutrals" },
  { id: "black", name: "Ink Black", value: "#000000", group: "Neutrals" },

  { id: "blue", name: "Ocean Blue", value: "#2563eb", group: "Semantic" },
  { id: "sky", name: "Sky Tint", value: "#dbeafe", group: "Semantic" },
  { id: "teal", name: "Teal", value: "#0d9488", group: "Semantic" },
  { id: "amber", name: "Amber Gold", value: "#d97706", group: "Semantic" },
  { id: "crimson", name: "Crimson Red", value: "#c42b1c", group: "Semantic" },

  { id: "transparent", name: "Transparent", value: "transparent", group: "Special" },
];

type RgbColor = { r: number; g: number; b: number; a: number };
type HsvColor = { h: number; s: number; v: number };

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function toHexByte(n: number): string {
  return clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0").toUpperCase();
}

function rgbToHex(r: number, g: number, b: number): string {
  return `${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
}

function parseColorValue(raw: string): RgbColor | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  if (s === "transparent") return { r: 255, g: 255, b: 255, a: 0 };

  if (s.startsWith("#")) {
    const hex = s.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt((hex[0] ?? "0").repeat(2), 16);
      const g = parseInt((hex[1] ?? "0").repeat(2), 16);
      const b = parseInt((hex[2] ?? "0").repeat(2), 16);
      const a = hex.length === 4 ? parseInt((hex[3] ?? "f").repeat(2), 16) / 255 : 1;
      if ([r, g, b, a].some(Number.isNaN)) return null;
      return { r, g, b, a };
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if ([r, g, b, a].some(Number.isNaN)) return null;
      return { r, g, b, a };
    }
    return null;
  }

  const m =
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0|1|0?\.\d+))?\s*\)$/.exec(s);
  if (m) {
    const r = clamp(Number(m[1]), 0, 255);
    const g = clamp(Number(m[2]), 0, 255);
    const b = clamp(Number(m[3]), 0, 255);
    const a = m[4] !== undefined ? clamp(Number(m[4]), 0, 1) : 1;
    return { r, g, b, a };
  }
  return null;
}

function rgbToHsv(r: number, g: number, b: number): HsvColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;

  let h = 0;
  if (d > 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  return { h, s, v };
}

function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
  const sn = clamp(s, 0, 100) / 100;
  const vn = clamp(v, 0, 100) / 100;
  const c = vn * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = vn - c;

  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (h < 60) {
    rp = c;
    gp = x;
  } else if (h < 120) {
    rp = x;
    gp = c;
  } else if (h < 180) {
    gp = c;
    bp = x;
  } else if (h < 240) {
    gp = x;
    bp = c;
  } else if (h < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }

  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

/** Emits a `safeColor`-compliant CSS string (`#rrggbb` or `rgba(r, g, b, a)`). */
function formatSafeColor(r: number, g: number, b: number, alphaPct: number): string {
  const pct = clamp(Math.round(alphaPct), 0, 100);
  if (pct >= 100) {
    return `#${rgbToHex(r, g, b).toLowerCase()}`;
  }
  const alpha = pct === 0 ? "0" : (pct / 100).toFixed(2).replace(/0$/, "");
  return `rgba(${clamp(Math.round(r), 0, 255)}, ${clamp(Math.round(g), 0, 255)}, ${clamp(Math.round(b), 0, 255)}, ${alpha})`;
}

/** Extracts unique colors currently set across the active page's sections ("On this page"). */
export function extractPageColors(pageContent: Record<string, unknown> | undefined): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  const add = (candidate: unknown) => {
    if (typeof candidate !== "string") return;
    const trimmed = candidate.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    found.push(trimmed);
  };

  const scanForIconColors = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) scanForIconColors(item);
      return;
    }
    const obj = node as Record<string, unknown>;
    if ("iconColor" in obj) add(obj.iconColor);
    if ("iconBgColor" in obj) add(obj.iconBgColor);
    for (const [k, v] of Object.entries(obj)) {
      if (k === "componentStyles") continue;
      if (v && typeof v === "object") scanForIconColors(v);
    }
  };

  const sections = Array.isArray(pageContent?.sections) ? pageContent.sections : [];
  for (const sec of sections) {
    if (!sec || typeof sec !== "object") continue;
    const rec = sec as Record<string, unknown>;
    scanForIconColors(rec);
    const compStyles =
      rec.componentStyles && typeof rec.componentStyles === "object"
        ? (rec.componentStyles as Record<string, Record<string, unknown> | undefined>)
        : undefined;
    if (!compStyles) continue;
    for (const style of Object.values(compStyles)) {
      if (!style) continue;
      add(style.textColor);
      add(style.highlightColor);
      add(style.bgColor);
      add(style.borderColor);
    }
  }
  return found.slice(0, 16);
}

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };

function getEyeDropper(): EyeDropperCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { EyeDropper?: EyeDropperCtor };
  return typeof w.EyeDropper === "function" ? w.EyeDropper : undefined;
}

export function FigmaColorControl({
  label,
  value,
  computedColor,
  allowTransparent = false,
  pageColors = [],
  disabled = false,
  onChange,
}: {
  label: string;
  value: string;
  /** Live rendered CSS color of the selected element when no custom override is saved. */
  computedColor?: string;
  allowTransparent?: boolean;
  pageColors?: readonly string[];
  disabled?: boolean;
  onChange: (nextColor: string | undefined, coalesce?: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"libraries" | "custom">("libraries");
  const [query, setQuery] = useState("");
  const [formatMode, setFormatMode] = useState<"hex" | "rgb">("hex");
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 120, left: 0 });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const svCanvasRef = useRef<HTMLDivElement | null>(null);
  const hueSliderRef = useRef<HTMLDivElement | null>(null);
  const alphaSliderRef = useRef<HTMLDivElement | null>(null);

  const effectiveValue = value.trim() || computedColor?.trim() || "";
  const parsed = useMemo(() => parseColorValue(effectiveValue), [effectiveValue]);
  const [stickyHue, setStickyHue] = useState<number>(138);
  const [hexEditing, setHexEditing] = useState<string | null>(null);

  const hsv: HsvColor = useMemo(() => {
    const rgb = parsed ?? { r: 12, g: 165, b: 57, a: 1 };
    const next = rgbToHsv(rgb.r, rgb.g, rgb.b);
    return {
      h: next.s > 0.5 && next.v > 0.5 ? next.h : stickyHue,
      s: next.s,
      v: next.v,
    };
  }, [parsed, stickyHue]);

  const alphaPct = parsed ? Math.round(parsed.a * 100) : 100;

  const currentRgb = useMemo(() => hsvToRgb(hsv.h, hsv.s, hsv.v), [hsv.h, hsv.s, hsv.v]);
  const currentHex = useMemo(
    () => rgbToHex(currentRgb.r, currentRgb.g, currentRgb.b),
    [currentRgb.r, currentRgb.g, currentRgb.b],
  );
  const hexDisplay = hexEditing ?? currentHex;

  // Close on outside click or Escape key.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        (triggerRef.current?.contains(target) || popoverRef.current?.contains(target))
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Anchor floating popover cleanly to the left of the Right Inspector panel.
  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const popWidth = 256;
      const popHeight = popoverRef.current?.offsetHeight ?? 440;
      const left =
        rect.left >= popWidth + 24
          ? rect.left - popWidth - 14
          : Math.max(12, window.innerWidth - popWidth - 12);
      const top = clamp(rect.top - 48, 12, Math.max(12, window.innerHeight - popHeight - 12));
      setPos({ top, left });
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, tab]);

  const matchedLibrary = useMemo(() => {
    const norm = effectiveValue.trim().toLowerCase();
    if (!norm) return undefined;
    return LIBRARY_COLORS.find(
      (c) => c.value.toLowerCase() === norm && (allowTransparent || c.value !== "transparent"),
    );
  }, [effectiveValue, allowTransparent]);

  const filteredLibraries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LIBRARY_COLORS.filter((c) => {
      if (!allowTransparent && c.value === "transparent") return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.value.toLowerCase().includes(q);
    });
  }, [query, allowTransparent]);

  const togglePopover = () => {
    if (disabled) return;
    if (!open) {
      // Always land on Libraries first when opening a color control.
      setTab("libraries");
      setQuery("");
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  const commitHsvAlpha = (nextHsv: HsvColor, nextAlpha: number, coalesce: boolean) => {
    setStickyHue(nextHsv.h);
    const { r, g, b } = hsvToRgb(nextHsv.h, nextHsv.s, nextHsv.v);
    onChange(formatSafeColor(r, g, b, nextAlpha), coalesce);
  };

  const startDrag = (
    el: HTMLDivElement | null,
    onPoint: (rx: number, ry: number, isEnd: boolean) => void,
    e: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (!el) return;
    e.preventDefault();
    const compute = (clientX: number, clientY: number, isEnd: boolean) => {
      const rect = el.getBoundingClientRect();
      const rx = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      const ry = clamp((clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      onPoint(rx, ry, isEnd);
    };
    compute(e.clientX, e.clientY, false);

    const onMove = (ev: PointerEvent) => compute(ev.clientX, ev.clientY, false);
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      compute(ev.clientX, ev.clientY, true);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleEyeDropper = async () => {
    const EyeDropper = getEyeDropper();
    if (!EyeDropper) return;
    try {
      const result = await new EyeDropper().open();
      if (result.sRGBHex) {
        onChange(result.sRGBHex.toLowerCase());
      }
    } catch {
      // User pressed Esc or canceled eyedropper — ignore cleanly.
    }
  };

  const commitHexInput = (rawHex: string) => {
    setHexEditing(null);
    const clean = rawHex.trim().replace(/^#/, "");
    if (/^[0-9a-f]{6}$/i.test(clean) || /^[0-9a-f]{3}$/i.test(clean)) {
      const parsedHex = parseColorValue(`#${clean}`);
      if (parsedHex) {
        const nextHsv = rgbToHsv(parsedHex.r, parsedHex.g, parsedHex.b);
        commitHsvAlpha(nextHsv, alphaPct, false);
      }
    }
  };

  const normalized = value.trim().toLowerCase();
  const computedNorm = (computedColor ?? "").trim().toLowerCase();
  const activeNorm = normalized || computedNorm;
  const isTransparent = activeNorm === "transparent" || (!normalized && !computedNorm);
  const hasValue = normalized.length > 0;
  const hasComputed = !hasValue && computedNorm.length > 0;
  const displayLabel = !activeNorm
    ? "None (0)"
    : matchedLibrary
      ? matchedLibrary.name
      : activeNorm === "transparent"
        ? "Transparent"
        : parsed && parsed.a < 1
          ? `#${rgbToHex(parsed.r, parsed.g, parsed.b)}`
          : activeNorm.toUpperCase();

  const displayAlpha = !activeNorm
    ? "0%"
    : activeNorm === "transparent"
      ? "0%"
      : `${Math.round((parsed?.a ?? 1) * 100)}%`;

  const headerValueTag = hasValue
    ? parsed
      ? `#${rgbToHex(parsed.r, parsed.g, parsed.b)}`
      : normalized.toUpperCase()
    : hasComputed
      ? parsed
        ? `#${rgbToHex(parsed.r, parsed.g, parsed.b)}`
        : computedNorm.toUpperCase()
      : "0";

  const eyeDropperAvailable = Boolean(getEyeDropper());

  const popover =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={popoverRef}
            className="adm-fcp"
            style={{ top: pos.top, left: pos.left }}
            role="dialog"
            aria-label={`${label} picker`}
          >
            {/* Popover Header: Libraries (first) | Custom (second) + Reset + Close */}
            <div className="adm-fcp__head">
              <div className="adm-fcp__tabs" role="tablist" aria-label="Color mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "libraries"}
                  className={cx("adm-fcp__tab", tab === "libraries" && "is-active")}
                  onClick={() => setTab("libraries")}
                >
                  Libraries
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "custom"}
                  className={cx("adm-fcp__tab", tab === "custom" && "is-active")}
                  onClick={() => setTab("custom")}
                >
                  Custom
                </button>
              </div>
              <div className="adm-fcp__head-actions">
                {hasValue && (
                  <button
                    type="button"
                    className="adm-fcp__iconbtn"
                    onClick={() => onChange(undefined)}
                    title={`Reset ${label} to theme default`}
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  className="adm-fcp__close"
                  onClick={() => setOpen(false)}
                  aria-label="Close color picker"
                  title="Close (Esc)"
                >
                  ×
                </button>
              </div>
            </div>

            {tab === "libraries" ? (
              <div className="adm-fcp__body">
                <div className="adm-fcp__searchwrap">
                  <input
                    type="search"
                    className="adm-fcp__search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search library colors…"
                    aria-label="Search library colors"
                    autoFocus
                  />
                </div>

                <div className="adm-fcp__libscroll">
                  {LIBRARY_COLOR_GROUPS.map((grp) => {
                    const items = filteredLibraries.filter((item) => item.group === grp.id);
                    if (items.length === 0) return null;
                    return (
                      <div key={grp.id} className="adm-fcp__group">
                        <div className="adm-fcp__grouptitle">{grp.label}</div>
                        <div className="adm-fcp__liblist">
                          {items.map((item) => {
                            const active = normalized === item.value.toLowerCase();
                            const itemIsTransparent = item.value === "transparent";
                            return (
                              <button
                                key={item.id}
                                type="button"
                                className={cx("adm-fcp__libitem", active && "is-active")}
                                onClick={() => onChange(active ? undefined : item.value)}
                              >
                                <span
                                  className={cx(
                                    "adm-fcp__libswatch",
                                    itemIsTransparent && "is-transparent",
                                    item.value === "#ffffff" && "is-light",
                                  )}
                                  style={
                                    itemIsTransparent ? undefined : { backgroundColor: item.value }
                                  }
                                />
                                <span className="adm-fcp__libname">{item.name}</span>
                                <span className="adm-fcp__libhex">
                                  {itemIsTransparent ? "None" : item.value.toUpperCase()}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {filteredLibraries.length === 0 && (
                    <div className="adm-fcp__empty">
                      No matching library color.{" "}
                      <button
                        type="button"
                        className="adm-fcp__link"
                        onClick={() => setTab("custom")}
                      >
                        Switch to Custom →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="adm-fcp__body">
                {/* 2D Saturation / Brightness Canvas */}
                <div
                  ref={svCanvasRef}
                  className="adm-fcp__sv"
                  style={{ backgroundColor: `hsl(${Math.round(hsv.h)}, 100%, 50%)` }}
                  onPointerDown={(e) =>
                    startDrag(
                      svCanvasRef.current,
                      (rx, ry, isEnd) => {
                        commitHsvAlpha(
                          { h: hsv.h, s: rx * 100, v: (1 - ry) * 100 },
                          alphaPct,
                          !isEnd,
                        );
                      },
                      e,
                    )
                  }
                  role="slider"
                  aria-label="Saturation and brightness"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(hsv.s)}
                  aria-valuetext={`Saturation ${Math.round(hsv.s)}%, Brightness ${Math.round(hsv.v)}%`}
                  tabIndex={0}
                >
                  <div className="adm-fcp__sv-white" />
                  <div className="adm-fcp__sv-black" />
                  <div
                    className="adm-fcp__sv-thumb"
                    style={{
                      left: `${clamp(hsv.s, 0, 100)}%`,
                      top: `${clamp(100 - hsv.v, 0, 100)}%`,
                      backgroundColor: `#${currentHex}`,
                    }}
                  />
                </div>

                {/* Sliders Row: EyeDropper + Hue Bar + Alpha Bar */}
                <div className="adm-fcp__slidersrow">
                  {eyeDropperAvailable && (
                    <button
                      type="button"
                      className="adm-fcp__eyedropper"
                      onClick={handleEyeDropper}
                      title="Pick color from screen"
                      aria-label="Eyedropper"
                    >
                      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                        <path
                          d="m10.7 2.3 3 3-1.2 1.2-.8-.8-5.4 5.4a1.5 1.5 0 0 1-.8.4l-2 .4-.9.9-.7-.7.9-.9.4-2a1.5 1.5 0 0 1 .4-.8l5.4-5.4-.8-.8 1.2-1.2z"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.3"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  )}

                  <div className="adm-fcp__bars">
                    {/* Hue Rainbow Bar */}
                    <div
                      ref={hueSliderRef}
                      className="adm-fcp__bar adm-fcp__bar--hue"
                      onPointerDown={(e) =>
                        startDrag(
                          hueSliderRef.current,
                          (rx, _ry, isEnd) => {
                            commitHsvAlpha({ h: rx * 360, s: hsv.s, v: hsv.v }, alphaPct, !isEnd);
                          },
                          e,
                        )
                      }
                      role="slider"
                      aria-label="Hue"
                      aria-valuemin={0}
                      aria-valuemax={360}
                      aria-valuenow={Math.round(hsv.h)}
                    >
                      <div
                        className="adm-fcp__barthumb"
                        style={{
                          left: `${clamp((hsv.h / 360) * 100, 0, 100)}%`,
                          backgroundColor: `hsl(${Math.round(hsv.h)}, 100%, 50%)`,
                        }}
                      />
                    </div>

                    {/* Opacity / Alpha Bar */}
                    <div
                      ref={alphaSliderRef}
                      className="adm-fcp__bar adm-fcp__bar--alpha"
                      onPointerDown={(e) =>
                        startDrag(
                          alphaSliderRef.current,
                          (rx, _ry, isEnd) => {
                            commitHsvAlpha(hsv, Math.round(rx * 100), !isEnd);
                          },
                          e,
                        )
                      }
                      role="slider"
                      aria-label="Opacity"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={alphaPct}
                    >
                      <div
                        className="adm-fcp__bar-alphagrad"
                        style={{
                          background: `linear-gradient(to right, rgba(${currentRgb.r}, ${currentRgb.g}, ${currentRgb.b}, 0), rgb(${currentRgb.r}, ${currentRgb.g}, ${currentRgb.b}))`,
                        }}
                      />
                      <div
                        className="adm-fcp__barthumb"
                        style={{
                          left: `${clamp(alphaPct, 0, 100)}%`,
                          backgroundColor: `rgba(${currentRgb.r}, ${currentRgb.g}, ${currentRgb.b}, ${alphaPct / 100})`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Format + Hex / RGB + Opacity % */}
                <div className="adm-fcp__inputs">
                  <Select
                    className="adm-fcp__fmt"
                    aria-label="Color value format"
                    value={formatMode}
                    onChange={setFormatMode}
                    wide
                    options={COLOR_FORMATS}
                  />

                  {formatMode === "hex" ? (
                    <input
                      type="text"
                      className="adm-fcp__valinput"
                      value={hexDisplay}
                      onChange={(e) => {
                        const raw = e.target.value.toUpperCase();
                        setHexEditing(raw);
                        const stripped = raw.replace(/^#/, "");
                        if (/^[0-9A-F]{6}$/.test(stripped)) {
                          const p = parseColorValue(`#${stripped}`);
                          if (p) {
                            const nh = rgbToHsv(p.r, p.g, p.b);
                            commitHsvAlpha(nh, alphaPct, true);
                          }
                        }
                      }}
                      onBlur={() => commitHexInput(hexDisplay)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitHexInput(hexDisplay);
                      }}
                      maxLength={7}
                      aria-label="Hex color code"
                    />
                  ) : (
                    <div className="adm-fcp__rgbgroup">
                      {(["r", "g", "b"] as const).map((ch) => (
                        <NumericInput
                          key={ch}
                          min={0}
                          max={255}
                          className="adm-fcp__rgbnum"
                          value={currentRgb[ch]}
                          fallback={0}
                          allowEmpty={false}
                          aria-label={ch.toUpperCase()}
                          onChange={(num) => {
                            if (num === undefined) return;
                            const nextRgb = { ...currentRgb, [ch]: num };
                            commitHsvAlpha(
                              rgbToHsv(nextRgb.r, nextRgb.g, nextRgb.b),
                              alphaPct,
                              true,
                            );
                          }}
                        />
                      ))}
                    </div>
                  )}

                  <div className="adm-fcp__pctwrap">
                    <NumericInput
                      min={0}
                      max={100}
                      className="adm-fcp__pctinput"
                      value={alphaPct}
                      fallback={100}
                      allowEmpty={false}
                      onChange={(pct) => {
                        if (pct === undefined) return;
                        commitHsvAlpha(hsv, pct, true);
                      }}
                      aria-label="Opacity percentage"
                    />
                    <span>%</span>
                  </div>
                </div>
              </div>
            )}

            {/* Document Colors ("On this page") */}
            {pageColors.length > 0 && (
              <div className="adm-fcp__footer">
                <div className="adm-fcp__footlabel">On this page</div>
                <div className="adm-fcp__pageswatches">
                  {pageColors.map((col) => {
                    const active = normalized === col.toLowerCase();
                    const isTrans = col.toLowerCase() === "transparent";
                    return (
                      <button
                        key={col}
                        type="button"
                        title={col}
                        aria-label={`Page color ${col}`}
                        className={cx(
                          "adm-fcp__pageswatch",
                          isTrans && "is-transparent",
                          col.toLowerCase() === "#ffffff" && "is-light",
                          active && "is-active",
                        )}
                        style={isTrans ? undefined : { backgroundColor: col }}
                        onClick={() => onChange(col)}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="adm-fcp-row">
      <div className="adm-ri__ctrlhead">
        <span className="adm-ri__ctrllabel">{label}</span>
        <span className="adm-ri__hex">{headerValueTag}</span>
      </div>

      <div
        className={cx("adm-fcp-pill", open && "is-open", !hasValue && !hasComputed && "is-unset")}
      >
        <button
          ref={triggerRef}
          type="button"
          className="adm-fcp-pill__trigger"
          onClick={togglePopover}
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="dialog"
          title={`Choose ${label.toLowerCase()} (Libraries or Custom)`}
        >
          <span
            className={cx(
              "adm-fcp-pill__swatch",
              isTransparent && "is-transparent",
              activeNorm === "#ffffff" && "is-light",
            )}
            style={!isTransparent && activeNorm ? { backgroundColor: effectiveValue } : undefined}
          />
          <span className="adm-fcp-pill__label">{displayLabel}</span>
          <span className="adm-fcp-pill__alpha">{displayAlpha}</span>
        </button>

        {hasValue ? (
          <button
            type="button"
            className="adm-fcp-pill__clear"
            onClick={() => {
              onChange(undefined);
              setOpen(false);
            }}
            disabled={disabled}
            title={`Remove ${label.toLowerCase()} override`}
            aria-label={`Clear ${label}`}
          >
            −
          </button>
        ) : (
          <button
            type="button"
            className="adm-fcp-pill__clear is-add"
            onClick={togglePopover}
            disabled={disabled}
            title={`Pick ${label.toLowerCase()}`}
            aria-label={`Pick ${label}`}
          >
            +
          </button>
        )}
      </div>

      {popover}
    </div>
  );
}
