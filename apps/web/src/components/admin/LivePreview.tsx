"use client";

import type { ComponentStyleOverride, DeviceMargins } from "@jp/schemas";
import { useEffect, useRef, useState } from "react";
import { Select } from "@/components/ui/Select";
import { cx } from "@/lib/cx";
import { ApiError, api, errorMessage } from "./api";
import {
  breakpointForViewport,
  DEFAULT_PRESET_ID,
  DEVICE_LABELS,
  DEVICE_PRESETS,
  type DeviceClass,
  findPreset,
  type ResponsiveBreakpoint,
} from "./devicePresets";
import type { ComputedMetrics, PreviewMessage } from "./LivePreviewBridge";

/** Wait this long after the last change before refreshing the SSR preview. */
const DEBOUNCE_MS = 500;
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 1.5;
const ZOOM_STEP = 0.1;
const ZOOM_PRESETS = [0.25, 0.5, 0.75, 0.9, 1, 1.25] as const;

const DEVICE_ORDER: readonly DeviceClass[] = ["desktop", "tablet", "mobile"];

type Device = DeviceClass;
type ZoomMode = "auto" | "manual";

export type LiveStylePatch = {
  seq: number;
  index: number;
  objectId: string;
  style: ComponentStyleOverride;
  patches?: Array<{ objectId: string; style: ComponentStyleOverride }>;
};

function DeviceIcon({ device }: { device: Device }) {
  if (device === "desktop") {
    return (
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <rect
          x="1.5"
          y="2.5"
          width="13"
          height="9"
          rx="1.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path
          d="M5.5 13.5h5M8 11.5v2"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (device === "tablet") {
    return (
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <rect
          x="3"
          y="1.75"
          width="10"
          height="12.5"
          rx="1.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <circle cx="8" cy="12.1" r="0.65" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <rect
        x="4.5"
        y="1.75"
        width="7"
        height="12.5"
        rx="1.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <circle cx="8" cy="12.1" r="0.65" fill="currentColor" />
    </svg>
  );
}

/**
 * Interactive responsive canvas of the page builder: renders the real site (Header + sections +
 * Footer with site.css and IBM Plex Sans) inside a double-buffered iframe beneath a clean centered
 * Desktop/Tablet/Mobile viewport & Auto/Manual zoom toolbar.
 */
export function LivePreview({
  slug,
  content,
  selected,
  selectedObjectId = null,
  extraSelectedObjectIds = [],
  selectedHidden = false,
  stylePatch = null,
  siteMargins,
  pageMargins,
  draggingComponent = null,
  onPick,
  onDropComponent,
  onDeviceChange,
  onBreakpointChange,
  onComputedMetrics,
  onClose,
}: {
  slug: string;
  content: unknown;
  /** Index of the section being edited (null: page settings). */
  selected: number | null;
  /** Inner `[data-pv-object]` being inspected, if any. */
  selectedObjectId?: string | null;
  /** Additional objectIds selected in the same section via Shift+Click. */
  extraSelectedObjectIds?: readonly string[];
  selectedHidden?: boolean;
  /** Latest instant style override to patch live in the DOM before SSR reload finishes. */
  stylePatch?: LiveStylePatch | null;
  /** Live site-wide device margins (including unsaved edits) patched instantaneously in the canvas. */
  siteMargins?: DeviceMargins;
  /** Live per-page device margin overrides patched instantaneously in the canvas. */
  pageMargins?: DeviceMargins;
  /** Active component being dragged from the Blocks -> Components drawer. */
  draggingComponent?: { id: string; label: string } | null;
  onPick: (index: number, objectId?: string, shiftKey?: boolean) => void;
  /** Fired when a component dragged from Blocks is dropped onto the preview canvas. */
  onDropComponent?: (drop: {
    presetId: string;
    index: number;
    targetObjectId?: string;
    position: "before" | "after";
  }) => void;
  /** Tells the editor which device class is previewed (the inspector edits that class's values). */
  onDeviceChange?: (device: DeviceClass) => void;
  /** Tells the editor which 5-tier responsive breakpoint matches the active viewport width. */
  onBreakpointChange?: (bp: ResponsiveBreakpoint) => void;
  /** Reports live computed CSS metrics of the selected element/group/section. */
  onComputedMetrics?: (metrics: ComputedMetrics | null) => void;
  /** Optional close button handler (omitted when canvas is always-on in 3-pane layout). */
  onClose?: () => void;
}) {
  const [device, setDevice] = useState<Device>("desktop");
  const [presetIds, setPresetIds] = useState<Record<DeviceClass, string>>({
    ...DEFAULT_PRESET_ID,
  });
  const [rotatedByDevice, setRotatedByDevice] = useState<Record<"tablet" | "mobile", boolean>>({
    tablet: false,
    mobile: false,
  });
  const [showFoldGuides, setShowFoldGuides] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [zoomMode, setZoomMode] = useState<ZoomMode>("auto");
  const [manualZoom, setManualZoom] = useState(1);
  const [srcs, setSrcs] = useState<[string | null, string | null]>([null, null]);
  const [active, setActive] = useState<0 | 1>(0);
  const [status, setStatus] = useState<{ tone: "busy" | "ok" | "warn"; text: string }>({
    tone: "busy",
    text: "Loading…",
  });
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [openToken, setOpenToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const frames = [useRef<HTMLIFrameElement>(null), useRef<HTMLIFrameElement>(null)] as const;
  const stage = useRef<HTMLDivElement>(null);
  const token = useRef<string | undefined>(undefined);
  const version = useRef(0);
  const activeRef = useRef<0 | 1>(0);
  const loadedOnce = useRef(false);
  const scrolledOnce = useRef(false);
  const selectedRef = useRef(selected);
  const selectedObjectRef = useRef(selectedObjectId);
  const extraSelectedRef = useRef<readonly string[]>(extraSelectedObjectIds);
  const siteMarginsRef = useRef(siteMargins);
  const pageMarginsRef = useRef(pageMargins);
  const foldGuideRef = useRef<{ height: number; label: string }>({ height: 0, label: "" });

  const post = (frame: HTMLIFrameElement | null, msg: PreviewMessage) =>
    frame?.contentWindow?.postMessage(msg, window.location.origin);
  const select = (frame: HTMLIFrameElement | null, scroll: boolean) =>
    post(frame, {
      type: "jp-pv-select",
      index: selectedRef.current ?? -1,
      objectId: selectedObjectRef.current ?? null,
      extraObjectIds: [...extraSelectedRef.current],
      scroll,
    });

  // Close the preset menu on outside click, Escape, or when focus moves into the preview frame.
  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", close);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", close);
    };
  }, [menuOpen]);

  const activePreset = findPreset(device, presetIds[device]);
  const isLandscape = device !== "desktop" && rotatedByDevice[device];
  const viewportWidth = isLandscape ? activePreset.height : activePreset.width;
  const viewportHeight = isLandscape ? activePreset.width : activePreset.height;

  useEffect(() => {
    onDeviceChange?.(device);
  }, [device, onDeviceChange]);

  useEffect(() => {
    onBreakpointChange?.(breakpointForViewport(viewportWidth, viewportHeight));
  }, [viewportWidth, viewportHeight, onBreakpointChange]);

  // Sync Tablet & Mobile vertical fold-height breaker lines inside the live preview frame.
  useEffect(() => {
    const height = device !== "desktop" && showFoldGuides ? viewportHeight : 0;
    const label = `${activePreset.label} ${isLandscape ? "Landscape" : "Portrait"}`;
    foldGuideRef.current = { height, label };
    if (!loadedOnce.current) return;
    post(frames[activeRef.current].current, { type: "jp-pv-fold-guide", height, label });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [device, viewportHeight, isLandscape, activePreset.label, showFoldGuides]);

  // Send the content (debounced), then load it into the inactive double-buffered frame.
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setStatus({ tone: "busy", text: "Syncing…" });
      try {
        const r = await api<{ token: string }>(
          `/admin/pages/live-preview?slug=${encodeURIComponent(slug)}`,
          { method: "POST", body: { content, token: token.current } },
        );
        if (cancelled) return;
        token.current = r.token;
        setOpenToken(r.token);
        const next = (activeRef.current === 0 ? 1 : 0) as 0 | 1;
        const src = `/admin/live-preview/${r.token}?v=${++version.current}`;
        setSrcs((s) => (next === 0 ? [src, s[1]] : [s[0], src]));
      } catch (err) {
        if (cancelled) return;
        setStatus(
          err instanceof ApiError && err.status === 400
            ? {
                tone: "warn",
                text: `${Object.keys(err.details).length} field(s) need fixing`,
              }
            : { tone: "warn", text: errorMessage(err) },
        );
      }
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [content, slug]);

  // Apply style/visibility edits instantly (<16ms) in the currently visible iframe.
  useEffect(() => {
    if (!stylePatch) return;
    post(frames[activeRef.current].current, {
      type: "jp-pv-patch-style",
      index: stylePatch.index,
      objectId: stylePatch.objectId,
      style: stylePatch.style,
      ...(stylePatch.patches ? { patches: stylePatch.patches } : {}),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stylePatch]);

  // Apply site-wide and per-page device margin edits instantly (<16ms) in the visible iframe.
  useEffect(() => {
    siteMarginsRef.current = siteMargins;
    pageMarginsRef.current = pageMargins;
    if (!loadedOnce.current) return;
    post(frames[activeRef.current].current, {
      type: "jp-pv-patch-margins",
      siteMargins: siteMargins ?? {},
      pageMargins: pageMargins ?? {},
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteMargins, pageMargins]);

  function onFrameLoad(i: 0 | 1) {
    const frame = frames[i].current;
    if (!frame || !srcs[i] || (i === activeRef.current && loadedOnce.current)) return;
    const old = frames[activeRef.current].current;
    const y = loadedOnce.current ? (old?.contentWindow?.scrollY ?? 0) : 0;
    frame.contentWindow?.scrollTo(0, y);
    activeRef.current = i;
    setActive(i);
    if (siteMarginsRef.current || pageMarginsRef.current) {
      post(frame, {
        type: "jp-pv-patch-margins",
        ...(siteMarginsRef.current ? { siteMargins: siteMarginsRef.current } : {}),
        ...(pageMarginsRef.current ? { pageMargins: pageMarginsRef.current } : {}),
      });
    }
    post(frame, {
      type: "jp-pv-fold-guide",
      height: foldGuideRef.current.height,
      label: foldGuideRef.current.label,
    });
    select(frame, !loadedOnce.current);
    loadedOnce.current = true;
    setReady(true);
    setStatus({ tone: "ok", text: "Synced" });
  }

  // Outline & smoothly scroll whenever selection changes from Left Panel or Right Inspector.
  useEffect(() => {
    selectedRef.current = selected;
    selectedObjectRef.current = selectedObjectId;
    extraSelectedRef.current = extraSelectedObjectIds;
    select(frames[activeRef.current].current, extraSelectedObjectIds.length === 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, selectedObjectId, extraSelectedObjectIds]);

  // Receive click-to-inspect events from the active preview frame.
  useEffect(() => {
    const onMessage = (e: MessageEvent<PreviewMessage>) => {
      if (e.origin !== window.location.origin) return;
      const from = frames.findIndex((f) => f.current?.contentWindow === e.source);
      if (from < 0) return;
      if (e.data?.type === "jp-pv-ready") {
        post(frames[from]!.current, {
          type: "jp-pv-fold-guide",
          height: foldGuideRef.current.height,
          label: foldGuideRef.current.label,
        });
        select(frames[from]!.current, !scrolledOnce.current);
        scrolledOnce.current = true;
      } else if (e.data?.type === "jp-pv-pick" && from === activeRef.current) {
        onPick(e.data.index, e.data.objectId, e.data.shiftKey);
      } else if (e.data?.type === "jp-pv-computed" && from === activeRef.current) {
        onComputedMetrics?.(Object.keys(e.data.metrics).length > 0 ? e.data.metrics : null);
      } else if (e.data?.type === "jp-pv-drop-component" && from === activeRef.current) {
        onDropComponent?.({
          presetId: e.data.presetId,
          index: e.data.index,
          targetObjectId: e.data.targetObjectId,
          position: e.data.position,
        });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onPick, onDropComponent, onComputedMetrics]);

  // Measure available canvas area so Auto fit computes an exact scale.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const r = entry.contentRect;
      setBox({ width: r.width, height: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const preset = activePreset;
  const width = viewportWidth;
  // ResizeObserver's contentRect already excludes `.adm-livepv__stage`'s 12px padding on all sides.
  const availableWidth = Math.max(240, Math.floor(box.width));
  const availableHeight = Math.max(320, Math.floor(box.height));
  // Keep true device width × height aspect ratio on Tablet, Mobile (portrait & landscape),
  // Small Laptop (1280×720), and MacBook (1440×900) so aspect-ratio media queries match 1:1
  // (without this, stretching a 1440px iframe taller than 923px drops below 1.56 and misses MEDIA_DESKTOP).
  const useDeviceHeight = device !== "desktop" || width <= 1440;
  const autoScale =
    box.width > 0
      ? Math.min(
          1,
          Math.max(
            0.1,
            useDeviceHeight
              ? Math.min(availableWidth / width, availableHeight / viewportHeight)
              : availableWidth / width,
          ),
        )
      : 1;
  const scale = zoomMode === "auto" ? autoScale : manualZoom;
  const zoomPercent = Math.round(scale * 100);

  const stepZoom = (delta: number) => {
    const base = zoomMode === "auto" ? Math.round(autoScale * 10) / 10 : manualZoom;
    const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round((base + delta) * 100) / 100));
    setZoomMode("manual");
    setManualZoom(next);
  };

  const scaledWidth = Math.round(width * scale);
  const frameHeight = useDeviceHeight ? viewportHeight : Math.ceil(availableHeight / scale);
  const scaledHeight = useDeviceHeight ? Math.round(viewportHeight * scale) : availableHeight;
  const artboardStyle = {
    width: `${scaledWidth}px`,
    height: `${scaledHeight}px`,
  };
  const frameStyle = {
    width: `${width}px`,
    height: `${frameHeight}px`,
    transform: `scale(${scale})`,
  };

  return (
    <aside className="adm-livepv" aria-label="Interactive page canvas">
      <div className="adm-livepv__bar adm-livepv__bar--clean">
        <div className="adm-livepv__center">
          <div className="adm-livepv__devices" role="tablist" aria-label="Viewport size">
            {DEVICE_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={device === id}
                title={`${DEVICE_LABELS[id]} (${findPreset(id, presetIds[id]).width}px)`}
                className={cx("adm-livepv__device", device === id && "is-active")}
                onClick={() => {
                  setDevice(id);
                  setMenuOpen(false);
                }}
              >
                <DeviceIcon device={id} />
              </button>
            ))}
          </div>

          <div className="adm-livepv__presetwrap" ref={menuRef}>
            <button
              type="button"
              className={cx("adm-livepv__preset", menuOpen && "is-open")}
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              title={`${preset.label}: ${viewportWidth} × ${viewportHeight}${isLandscape ? " (Landscape)" : ""}`}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <span className="adm-livepv__preset-name">{preset.label}</span>
              <span className="adm-livepv__preset-dims">
                {viewportWidth}×{viewportHeight}
              </span>
              <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
                <path
                  d="m2.5 4.5 3.5 3.5 3.5-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {menuOpen && (
              <ul
                className="adm-livepv__presetmenu"
                role="listbox"
                aria-label={`${DEVICE_LABELS[device]} screen sizes`}
              >
                <li className="adm-livepv__presethead" role="presentation">
                  {DEVICE_LABELS[device]} screen sizes
                </li>
                {DEVICE_PRESETS[device].map((p) => {
                  const active = p.id === preset.id;
                  return (
                    <li key={p.id} role="presentation">
                      <button
                        type="button"
                        role="option"
                        aria-selected={active}
                        className={cx("adm-livepv__presetitem", active && "is-active")}
                        onClick={() => {
                          setPresetIds((prev) => ({ ...prev, [device]: p.id }));
                          setMenuOpen(false);
                        }}
                      >
                        <span className="adm-livepv__presetitem-check" aria-hidden="true">
                          {active ? "✓" : ""}
                        </span>
                        <span className="adm-livepv__presetitem-name">{p.label}</span>
                        <span className="adm-livepv__presetitem-dims">
                          {p.width} × {p.height}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <button
            type="button"
            className={cx("adm-livepv__rotate", isLandscape && "is-active")}
            disabled={device === "desktop"}
            aria-pressed={isLandscape}
            aria-label={
              device === "desktop"
                ? "Rotate viewport (disabled on Desktop)"
                : isLandscape
                  ? "Rotate to portrait"
                  : "Rotate to landscape"
            }
            title={
              device === "desktop"
                ? "Rotate is available on Tablet and Mobile"
                : isLandscape
                  ? `Rotate to portrait (${preset.width}×${preset.height})`
                  : `Rotate to landscape (${preset.height}×${preset.width})`
            }
            onClick={() => {
              if (device === "desktop") return;
              setRotatedByDevice((prev) => ({ ...prev, [device]: !prev[device] }));
            }}
          >
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <rect
                x="2.2"
                y="5"
                width="6.6"
                height="9"
                rx="1.2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
              />
              <path
                d="M11.4 3.2A4.4 4.4 0 0 1 13.8 7.5M10.4 1.6l.8 2 2-.8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M10.8 10.6h2.6a1.1 1.1 0 0 1 1.1 1.1v1.2a1.1 1.1 0 0 1-1.1 1.1h-2.6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </svg>
          </button>

          <span className="adm-livepv__divider" aria-hidden="true" />

          <div className="adm-livepv__zoom" role="group" aria-label="Canvas zoom">
            <button
              type="button"
              className="adm-livepv__zoom-step"
              onClick={() => stepZoom(-ZOOM_STEP)}
              disabled={zoomMode === "manual" && manualZoom <= MIN_ZOOM}
              aria-label="Zoom out"
              title="Zoom out"
            >
              −
            </button>
            <button
              type="button"
              className="adm-livepv__zoom-step"
              onClick={() => stepZoom(ZOOM_STEP)}
              disabled={zoomMode === "manual" && manualZoom >= MAX_ZOOM}
              aria-label="Zoom in"
              title="Zoom in"
            >
              +
            </button>
            <Select
              className="adm-livepv__zoom-select"
              aria-label="Zoom level"
              wide
              value={zoomMode === "auto" ? "auto" : String(manualZoom)}
              onChange={(v) => {
                if (v === "auto") {
                  setZoomMode("auto");
                } else {
                  setZoomMode("manual");
                  setManualZoom(Number(v));
                }
              }}
              options={[
                { value: "auto", label: zoomMode === "auto" ? `${zoomPercent}% (Auto)` : "Auto" },
                ...(zoomMode === "manual" &&
                !ZOOM_PRESETS.includes(manualZoom as (typeof ZOOM_PRESETS)[number])
                  ? [{ value: String(manualZoom), label: `${zoomPercent}%` }]
                  : []),
                ...ZOOM_PRESETS.map((z) => ({
                  value: String(z),
                  label: `${Math.round(z * 100)}%`,
                })),
              ]}
            />
          </div>

          <span className="adm-livepv__divider" aria-hidden="true" />

          <button
            type="button"
            role="switch"
            aria-checked={device !== "desktop" && showFoldGuides}
            disabled={device === "desktop"}
            className={cx(
              "adm-livepv__guidebtn",
              device !== "desktop" && showFoldGuides && "is-on",
            )}
            title={
              device === "desktop"
                ? "Screen height ruler & fold guide is available on Tablet and Mobile"
                : showFoldGuides
                  ? `Hide ${viewportHeight}px height ruler & fold guide`
                  : `Show ${viewportHeight}px height ruler & fold guide`
            }
            onClick={() => setShowFoldGuides((v) => !v)}
          >
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path
                d="M2 8h2.5M6.75 8h2.5M11.5 8H14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M8 2.2v3M6.2 3.8 8 2l1.8 1.8M8 13.8v-3M6.2 12.2 8 14l1.8-1.8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="adm-livepv__guidebtn-label">Ruler</span>
            <span className="adm-livepv__switch" aria-hidden="true">
              <span className="adm-livepv__switch-thumb" />
            </span>
          </button>
        </div>

        <div className="adm-livepv__actions">
          <span
            className={cx("adm-livepv__status", `is-${status.tone}`)}
            role="status"
            title={status.text}
          >
            <span className="adm-livepv__status-text">{status.text}</span>
          </span>
          {openToken && (
            <a
              href={`/admin/live-preview/${openToken}`}
              target="_blank"
              rel="noopener"
              className="adm-livepv__open"
              title="Open preview frame in a new tab"
            >
              <span aria-hidden="true">↗</span>
              <span className="adm-livepv__open-text">Open in new tab</span>
            </a>
          )}
          {onClose && (
            <button
              type="button"
              className="adm-iconbtn"
              onClick={onClose}
              aria-label="Close live preview"
              title="Close live preview"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {selectedHidden && (
        <p className="adm-livepv__note">This section is hidden on the public site.</p>
      )}

      <div
        className={cx("adm-livepv__stage", zoomMode === "manual" && "is-scrollable")}
        ref={stage}
      >
        <div className="adm-livepv__artwrap">
          <div className="adm-livepv__artboard" style={artboardStyle}>
            {draggingComponent && (
              <div
                className="adm-livepv__dropshield"
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "copy";
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = (e.clientX - rect.left) / scale;
                  const y = (e.clientY - rect.top) / scale;
                  frames[activeRef.current].current?.contentWindow?.postMessage(
                    { type: "jp-pv-drag-over", x, y, label: draggingComponent.label },
                    window.location.origin,
                  );
                }}
                onDragLeave={() => {
                  frames[activeRef.current].current?.contentWindow?.postMessage(
                    { type: "jp-pv-drag-leave" },
                    window.location.origin,
                  );
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = (e.clientX - rect.left) / scale;
                  const y = (e.clientY - rect.top) / scale;
                  const presetId =
                    e.dataTransfer.getData("application/x-jp-component") || draggingComponent.id;
                  frames[activeRef.current].current?.contentWindow?.postMessage(
                    { type: "jp-pv-drag-drop", x, y, presetId },
                    window.location.origin,
                  );
                }}
              />
            )}
            {([0, 1] as const).map((i) =>
              srcs[i] ? (
                <iframe
                  key={i}
                  ref={frames[i]}
                  src={srcs[i]!}
                  title={i === active ? "Live preview of the page" : "Preview (loading)"}
                  className={cx("adm-livepv__frame", i === active && ready && "is-active")}
                  style={frameStyle}
                  onLoad={() => onFrameLoad(i)}
                  tabIndex={i === active ? 0 : -1}
                  aria-hidden={i === active ? undefined : true}
                />
              ) : null,
            )}
          </div>
          {device !== "desktop" && showFoldGuides && (
            <div
              className="adm-livepv__hruler"
              style={{ height: `${scaledHeight}px` }}
              aria-hidden="true"
              title={`Device viewport height: ${viewportHeight}px (${preset.label} ${isLandscape ? "Landscape" : "Portrait"})`}
            >
              <span className="adm-livepv__hruler-cap adm-livepv__hruler-cap--top" />
              <span className="adm-livepv__hruler-line" />
              <span className="adm-livepv__hruler-label">{viewportHeight}px</span>
              <span className="adm-livepv__hruler-line" />
              <span className="adm-livepv__hruler-cap adm-livepv__hruler-cap--bot" />
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
