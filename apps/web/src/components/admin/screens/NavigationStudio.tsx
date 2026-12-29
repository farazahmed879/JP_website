"use client";

import type {
  Link as NavLink,
  MainNavItem,
  Navigation,
  ProductMenuItem,
  ServiceGroup,
} from "@jp/schemas";
import { useCallback, useEffect, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { ApiError, api, errorMessage, useApi } from "../api";
import {
  DEFAULT_PRESET_ID,
  DEVICE_LABELS,
  DEVICE_PRESETS,
  type DeviceClass,
  findPreset,
} from "../devicePresets";
import { Icon } from "../icons";
import type { NavPreviewArea, NavPreviewMegaMenu, NavPreviewMessage } from "../NavPreviewFrame";
import { Badge, Button, Loading, Notice, useToast, useUnsavedWarning } from "../ui";

const DEVICE_ORDER: readonly DeviceClass[] = ["desktop", "tablet", "mobile"];
const ZOOM_PRESETS = [0.25, 0.5, 0.75, 0.9, 1, 1.25] as const;

type RightTab = "main" | "services" | "products" | "footerLists" | "footerInfo";

function DeviceIcon({ device }: { device: DeviceClass }) {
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

function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return [...list];
  const copy = [...list];
  const [moved] = copy.splice(from, 1);
  if (moved !== undefined) copy.splice(to, 0, moved);
  return copy;
}

/** Splits a flat link list evenly across up to two columns for `.fotLinks.halfLi`. */
function splitIntoTwoColumns(links: NavLink[]): NavLink[][] {
  if (links.length === 0) return [];
  if (links.length === 1) return [links];
  const mid = Math.ceil(links.length / 2);
  return [links.slice(0, mid), links.slice(mid)];
}

/**
 * Mirrors shared Header menu items into the Footer so both stay 100% in sync:
 * - `servicesMenu` -> `footer.serviceGroups`
 * - visible `productsMenu` cards -> `footer.productLists` (2 balanced columns)
 * - `mainNav` regular page links (excluding mega-menu triggers & Header-only CTA popups) -> `footer.companyLists`
 * Keeps Header-only CTA popups and Footer-only copyright/contact details untouched.
 */
function syncFooterFromHeader(nav: Navigation): Navigation {
  const next = structuredClone(nav);

  next.footer.serviceGroups = structuredClone(next.servicesMenu);

  const visibleProducts: NavLink[] = next.productsMenu
    .flat()
    .filter((p) => !p.hidden && p.title.trim())
    .map((p) => ({ label: p.title.trim(), href: p.href?.trim() || "#" }));
  next.footer.productLists = splitIntoTwoColumns(visibleProducts);

  const companyLinks: NavLink[] = next.mainNav
    .filter((m) => !m.megaMenu && !m.popup && m.label.trim())
    .map((m) => ({ label: m.label.trim(), href: m.href?.trim() || "/" }));
  next.footer.companyLists = splitIntoTwoColumns(companyLinks);

  return next;
}

function mainItemBadge(
  item: MainNavItem,
  syncEnabled: boolean,
): { label: string; tone: "blue" | "green" | "amber" | "neutral" } {
  if (item.popup) return { label: "Header CTA", tone: "amber" };
  if (item.megaMenu === "services") return { label: "Services menu", tone: "green" };
  if (item.megaMenu === "products") return { label: "Products menu", tone: "green" };
  return {
    label: syncEnabled ? "Header + Footer" : item.href || "Link",
    tone: syncEnabled ? "blue" : "neutral",
  };
}

/**
 * Unified Menus & Footer Studio: renders live Header + Footer (or either focused individually) in
 * the center responsive canvas, with one auto-synced stacked menu inspector on the far right.
 */
export function NavigationStudio({ initialArea = "both" }: { initialArea?: NavPreviewArea }) {
  const toast = useToast();
  const { data, error, reload } = useApi<{ navigation: Navigation }>("/admin/settings/navigation");

  const [area, setArea] = useState<NavPreviewArea>(initialArea);
  const [syncEnabled, setSyncEnabled] = useState(true);
  const [draft, setDraft] = useState<Navigation | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useUnsavedWarning(dirty);

  const [rightTab, setRightTab] = useState<RightTab>(
    initialArea === "footer" ? "footerInfo" : "main",
  );
  const [megaMenu, setMegaMenu] = useState<NavPreviewMegaMenu>(null);
  const [expandedKey, setExpandedKey] = useState<string | null>("main-0");
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  // Responsive viewport & zoom state (mirrors Page Builder LivePreview)
  const [device, setDevice] = useState<DeviceClass>("desktop");
  const [presetIds, setPresetIds] = useState<Record<DeviceClass, string>>({
    ...DEFAULT_PRESET_ID,
  });
  const [rotatedByDevice, setRotatedByDevice] = useState<Record<"tablet" | "mobile", boolean>>({
    tablet: false,
    mobile: false,
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [zoomMode, setZoomMode] = useState<"auto" | "manual">("auto");
  const [manualZoom, setManualZoom] = useState(1);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [frameReady, setFrameReady] = useState(false);
  const [measuredHeight, setMeasuredHeight] = useState(720);

  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const presetMenuRef = useRef<HTMLDivElement>(null);

  const nav = draft ?? data?.navigation ?? null;

  const updateNav = useCallback(
    (updater: (current: Navigation) => Navigation, options?: { sync?: boolean }) => {
      const shouldSync = options?.sync ?? syncEnabled;
      setDraft((prev) => {
        const base = prev ?? data?.navigation;
        if (!base) return prev;
        const updated = updater(structuredClone(base));
        return shouldSync ? syncFooterFromHeader(updated) : updated;
      });
      setDirty(true);
    },
    [data?.navigation, syncEnabled],
  );

  // Measure center stage box for Auto-fit zoom
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) setBox({ width: rect.width, height: rect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Close viewport preset menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!presetMenuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  // Listen for iframe ready handshake & dynamic rendered height updates
  useEffect(() => {
    const onMsg = (e: MessageEvent<unknown>) => {
      if (e.origin !== window.location.origin) return;
      const msg = e.data as { type?: string; height?: number } | null;
      if (msg?.type === "jp-nav-preview:ready") setFrameReady(true);
      if (msg?.type === "jp-nav-preview:height" && typeof msg.height === "number") {
        setMeasuredHeight(Math.max(480, Math.min(2400, Math.ceil(msg.height))));
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  // Push live navigation edits to the preview iframe instantaneously
  useEffect(() => {
    if (!frameReady || !nav) return;
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    const msg: NavPreviewMessage = {
      type: "jp-nav-preview:update",
      area,
      navigation: nav,
      megaMenu: area === "footer" ? null : megaMenu,
    };
    win.postMessage(msg, window.location.origin);
  }, [frameReady, nav, area, megaMenu]);

  const activePreset = findPreset(device, presetIds[device]);
  const isRotated = device !== "desktop" && rotatedByDevice[device];
  const viewportWidth = isRotated ? activePreset.height : activePreset.width;
  const viewportHeight = isRotated ? activePreset.width : activePreset.height;

  const autoScale =
    box.width > 40 ? Math.min(1, Math.max(0.2, (box.width - 24) / viewportWidth)) : 0.75;
  const scale = zoomMode === "auto" ? autoScale : manualZoom;
  const frameHeight = Math.max(measuredHeight, Math.min(viewportHeight, 680));

  function selectRightTab(tab: RightTab) {
    setRightTab(tab);
    if (area !== "footer") {
      if (tab === "services") setMegaMenu("services");
      else if (tab === "products") setMegaMenu("products");
      else setMegaMenu(null);
    }
  }

  function handleSyncToggle(enabled: boolean) {
    setSyncEnabled(enabled);
    if (enabled) {
      if (rightTab === "footerLists") setRightTab("main");
      updateNav((n) => n, { sync: true });
      toast("success", "Header & Footer synced from the shared menu list.");
    }
  }

  function undoChanges() {
    setDraft(null);
    setDirty(false);
    setErrors({});
    void reload();
  }

  async function save() {
    if (!nav) return;
    setBusy(true);
    try {
      const r = await api<{ revalidated: boolean }>("/admin/settings/navigation", {
        method: "PUT",
        body: nav,
      });
      setErrors({});
      setDraft(null);
      setDirty(false);
      await reload();
      toast(
        r.revalidated ? "success" : "error",
        r.revalidated
          ? "Menus & footer saved and published across every page."
          : "Saved, but the live site could not be refreshed yet.",
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrors(err.details);
      toast("error", errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const toggleExpand = (key: string) => setExpandedKey((prev) => (prev === key ? null : key));
  const errorEntries = Object.entries(errors);

  return (
    <div className="adm-studio adm-navstudio">
      <header className="adm-studio__bar">
        <div className="adm-tb__cluster">
          <strong className="adm-navstudio__brand">Menus &amp; footer</strong>
          <span className="adm-tb__divider" aria-hidden="true" />
          <div className="adm-navstudio__switch" role="tablist" aria-label="Preview view">
            {(
              [
                ["both", "Header + Footer"],
                ["header", "Header"],
                ["footer", "Footer"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                role="tab"
                aria-selected={area === val}
                className={cx("adm-navstudio__swbtn", area === val && "is-active")}
                onClick={() => setArea(val)}
              >
                {label}
              </button>
            ))}
          </div>
          {dirty && <Badge tone="amber">Unsaved</Badge>}
        </div>

        <div className="adm-tb__cluster adm-tb__cluster--right">
          <Button size="sm" variant="ghost" disabled={!dirty || busy} onClick={undoChanges}>
            Undo
          </Button>
          <Button size="sm" variant="primary" busy={busy} disabled={!dirty} onClick={save}>
            Save &amp; publish
          </Button>
        </div>
      </header>

      {error && <Notice tone="error">{error}</Notice>}
      {errorEntries.length > 0 && (
        <Notice tone="error">
          {errorEntries.map(([k, v]) => (
            <div key={k}>
              <strong>{k}:</strong> {v}
            </div>
          ))}
        </Notice>
      )}

      {!nav ? (
        <div className="adm-navstudio__loading">
          <Loading shape="editor" label="Loading navigation…" />
        </div>
      ) : (
        <div className="adm-navstudio__work adm-navstudio__work--wide">
          {/* CENTER: Live visual design canvas (Header grows downward, Footer grows upward) */}
          <section className="adm-navstudio__canvas" aria-label="Live Header and Footer preview">
            <div className="adm-livepv__bar adm-livepv__bar--clean adm-navstudio__vpbar">
              <div className="adm-livepv__group" role="group" aria-label="Preview device">
                {DEVICE_ORDER.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={cx("adm-livepv__device", device === d && "is-active")}
                    title={DEVICE_LABELS[d]}
                    aria-pressed={device === d}
                    onClick={() => {
                      setDevice(d);
                      setMenuOpen(false);
                    }}
                  >
                    <DeviceIcon device={d} />
                  </button>
                ))}
              </div>

              <div className="adm-livepv__presetwrap" ref={presetMenuRef}>
                <button
                  type="button"
                  className="adm-livepv__preset"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((o) => !o)}
                >
                  <span>{activePreset.label}</span>
                  <span className="adm-livepv__dims">
                    {viewportWidth}×{viewportHeight}
                  </span>
                </button>
                {menuOpen && (
                  <div className="adm-livepv__menu" role="menu">
                    {DEVICE_PRESETS[device].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={p.id === activePreset.id}
                        className={cx(
                          "adm-livepv__menuitem",
                          p.id === activePreset.id && "is-active",
                        )}
                        onClick={() => {
                          setPresetIds((prev) => ({ ...prev, [device]: p.id }));
                          setMenuOpen(false);
                        }}
                      >
                        <span>{p.label}</span>
                        <span className="adm-livepv__menuitem-dims">
                          {p.width}×{p.height}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                className={cx("adm-livepv__rotate", isRotated && "is-active")}
                disabled={device === "desktop"}
                title={
                  device === "desktop"
                    ? "Rotate is available on Tablet and Mobile"
                    : "Rotate viewport"
                }
                onClick={() => {
                  if (device === "desktop") return;
                  setRotatedByDevice((prev) => ({ ...prev, [device]: !prev[device] }));
                }}
              >
                ↻
              </button>

              <select
                className="adm-livepv__zoom-select"
                aria-label="Preview zoom"
                value={zoomMode === "auto" ? "auto" : String(manualZoom)}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === "auto") setZoomMode("auto");
                  else {
                    setZoomMode("manual");
                    setManualZoom(Number(v));
                  }
                }}
              >
                <option value="auto">Fit ({Math.round(autoScale * 100)}%)</option>
                {ZOOM_PRESETS.map((z) => (
                  <option key={z} value={String(z)}>
                    {Math.round(z * 100)}%
                  </option>
                ))}
              </select>

              {area !== "footer" && (
                <div className="adm-navstudio__megabar" role="group" aria-label="Preview mega-menu">
                  <span className="adm-navstudio__megalabel">Dropdown:</span>
                  {(
                    [
                      [null, "Closed"],
                      ["services", "Services"],
                      ["products", "Products"],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={label}
                      type="button"
                      className={cx("adm-navstudio__megabtn", megaMenu === val && "is-active")}
                      onClick={() => setMegaMenu(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              <span className="adm-navstudio__livepill">Live preview</span>
            </div>

            <div className="adm-navstudio__stage" ref={stageRef}>
              <div
                className="adm-navstudio__framewrap"
                style={{
                  width: Math.round(viewportWidth * scale),
                  height: Math.round(frameHeight * scale),
                }}
              >
                <iframe
                  ref={iframeRef}
                  src={`/admin/live-preview/navigation?area=${initialArea}`}
                  title="Header and Footer live preview"
                  className="adm-navstudio__iframe"
                  style={{
                    width: viewportWidth,
                    height: frameHeight,
                    transform: `scale(${scale})`,
                    transformOrigin: "top left",
                  }}
                />
              </div>
            </div>
          </section>

          {/* FAR RIGHT: Unified stacked menu items inspector */}
          <aside className="adm-navstudio__right" aria-label="Shared menu items stack">
            <div className="adm-navstudio__right-head">
              <div>
                <span className="adm-ri__kicker">SHARED MENU &amp; FOOTER</span>
                <h2 className="adm-ri__title">Menu Items (Stacked)</h2>
              </div>

              <div className="adm-navsync">
                <label className="adm-navsync__toggle">
                  <input
                    type="checkbox"
                    checked={syncEnabled}
                    onChange={(e) => handleSyncToggle(e.target.checked)}
                  />
                  <span>
                    <strong>Sync Header &amp; Footer</strong>
                    <small>
                      {syncEnabled
                        ? "Edits automatically mirror to both Header and Footer."
                        : "Custom mode: edit Footer lists independently."}
                    </small>
                  </span>
                </label>
              </div>

              <div
                className={cx(
                  "adm-navstudio__tabs",
                  syncEnabled ? "adm-navstudio__tabs--4" : "adm-navstudio__tabs--5",
                )}
                role="tablist"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === "main"}
                  className={cx("adm-ri__tab", rightTab === "main" && "is-active")}
                  onClick={() => selectRightTab("main")}
                >
                  Main ({nav.mainNav.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === "services"}
                  className={cx("adm-ri__tab", rightTab === "services" && "is-active")}
                  onClick={() => selectRightTab("services")}
                >
                  Services
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === "products"}
                  className={cx("adm-ri__tab", rightTab === "products" && "is-active")}
                  onClick={() => selectRightTab("products")}
                >
                  Products
                </button>
                {!syncEnabled && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rightTab === "footerLists"}
                    className={cx("adm-ri__tab", rightTab === "footerLists" && "is-active")}
                    onClick={() => selectRightTab("footerLists")}
                  >
                    Ftr Lists
                  </button>
                )}
                <button
                  type="button"
                  role="tab"
                  aria-selected={rightTab === "footerInfo"}
                  className={cx("adm-ri__tab", rightTab === "footerInfo" && "is-active")}
                  onClick={() => selectRightTab("footerInfo")}
                >
                  Footer
                </button>
              </div>
            </div>

            <div className="adm-navstudio__right-body">
              {rightTab === "main" && (
                <div className="adm-navstack">
                  <p className="adm-navstack__hint">
                    Drag or use arrows to reorder items. Page links mirror to Footer{" "}
                    <strong>Our Company</strong>; CTA popups stay in the Header only.
                  </p>
                  {nav.mainNav.map((item, idx) => {
                    const key = `main-${idx}`;
                    const open = expandedKey === key;
                    const badge = mainItemBadge(item, syncEnabled);
                    const actionMode = item.popup ? "popup" : item.megaMenu ? "megaMenu" : "link";

                    return (
                      <div
                        key={key}
                        className={cx(
                          "adm-navitem",
                          open && "is-open",
                          dragIdx === idx && "is-dragging",
                        )}
                        draggable
                        onDragStart={() => setDragIdx(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragIdx !== null && dragIdx !== idx) {
                            updateNav((n) => ({
                              ...n,
                              mainNav: moveItem(n.mainNav, dragIdx, idx),
                            }));
                            setExpandedKey(`main-${idx}`);
                          }
                          setDragIdx(null);
                        }}
                        onDragEnd={() => setDragIdx(null)}
                      >
                        <div className="adm-navitem__bar">
                          <span className="adm-navitem__drag" title="Drag to reorder">
                            ⋮⋮
                          </span>
                          <span className="adm-navitem__num">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <button
                            type="button"
                            className="adm-navitem__toggle"
                            aria-expanded={open}
                            onClick={() => toggleExpand(key)}
                          >
                            <span className="adm-navitem__title">
                              {item.label || "(Untitled item)"}
                            </span>
                            <Badge tone={badge.tone}>{badge.label}</Badge>
                          </button>
                          <div className="adm-navitem__ctrls">
                            <button
                              type="button"
                              className="adm-navitem__iconbtn"
                              title="Move up"
                              disabled={idx === 0}
                              onClick={() => {
                                updateNav((n) => ({
                                  ...n,
                                  mainNav: moveItem(n.mainNav, idx, idx - 1),
                                }));
                                setExpandedKey(`main-${idx - 1}`);
                              }}
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              className="adm-navitem__iconbtn"
                              title="Move down"
                              disabled={idx === nav.mainNav.length - 1}
                              onClick={() => {
                                updateNav((n) => ({
                                  ...n,
                                  mainNav: moveItem(n.mainNav, idx, idx + 1),
                                }));
                                setExpandedKey(`main-${idx + 1}`);
                              }}
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              className="adm-navitem__iconbtn is-danger"
                              title="Remove item"
                              onClick={() => {
                                updateNav((n) => ({
                                  ...n,
                                  mainNav: n.mainNav.filter((_, i) => i !== idx),
                                }));
                                if (open) setExpandedKey(null);
                              }}
                            >
                              <Icon name="trash" />
                            </button>
                          </div>
                        </div>

                        {open && (
                          <div className="adm-navitem__body">
                            <label className="adm-navfield">
                              <span>Label</span>
                              <input
                                className="adm-input"
                                value={item.label}
                                onChange={(e) =>
                                  updateNav((n) => {
                                    n.mainNav[idx]!.label = e.target.value;
                                    return n;
                                  })
                                }
                              />
                            </label>

                            <label className="adm-navfield">
                              <span>Item Type</span>
                              <select
                                className="adm-input"
                                value={actionMode}
                                onChange={(e) => {
                                  const nextType = e.target.value;
                                  updateNav((n) => {
                                    const cur = n.mainNav[idx]!;
                                    if (nextType === "link") {
                                      delete cur.megaMenu;
                                      delete cur.popup;
                                      cur.href = cur.href || "/";
                                    } else if (nextType === "megaMenu") {
                                      delete cur.popup;
                                      cur.megaMenu = cur.megaMenu ?? "services";
                                    } else {
                                      delete cur.megaMenu;
                                      delete cur.href;
                                      cur.popup = cur.popup ?? "generalForm";
                                    }
                                    return n;
                                  });
                                }}
                              >
                                <option value="link">Page link (Header + Footer)</option>
                                <option value="megaMenu">Mega-menu dropdown</option>
                                <option value="popup">CTA Popup button (Header only)</option>
                              </select>
                            </label>

                            {actionMode !== "popup" && (
                              <label className="adm-navfield">
                                <span>Link URL (optional for mega-menu)</span>
                                <input
                                  className="adm-input"
                                  placeholder="/services"
                                  value={item.href ?? ""}
                                  onChange={(e) =>
                                    updateNav((n) => {
                                      const v = e.target.value.trim();
                                      if (v) n.mainNav[idx]!.href = v;
                                      else delete n.mainNav[idx]!.href;
                                      return n;
                                    })
                                  }
                                />
                              </label>
                            )}

                            {actionMode === "megaMenu" && (
                              <label className="adm-navfield">
                                <span>Dropdown Menu</span>
                                <select
                                  className="adm-input"
                                  value={item.megaMenu ?? "services"}
                                  onChange={(e) =>
                                    updateNav((n) => {
                                      n.mainNav[idx]!.megaMenu = e.target.value as
                                        "services" | "products";
                                      return n;
                                    })
                                  }
                                >
                                  <option value="services">Services Mega-Menu</option>
                                  <option value="products">Products Mega-Menu</option>
                                </select>
                              </label>
                            )}

                            {actionMode === "popup" && (
                              <label className="adm-navfield">
                                <span>Popup Form</span>
                                <select
                                  className="adm-input"
                                  value={item.popup ?? "generalForm"}
                                  onChange={(e) =>
                                    updateNav((n) => {
                                      n.mainNav[idx]!.popup = e.target.value as
                                        "generalForm" | "partnerForm" | "JoinOurTeamForm";
                                      return n;
                                    })
                                  }
                                >
                                  <option value="generalForm">Get in Touch (Contact)</option>
                                  <option value="partnerForm">Become a Partner</option>
                                  <option value="JoinOurTeamForm">Join Our Team (Careers)</option>
                                </select>
                              </label>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <Button
                    size="sm"
                    variant="secondary"
                    className="adm-navstack__add"
                    onClick={() => {
                      const nextIdx = nav.mainNav.length;
                      updateNav((n) => ({
                        ...n,
                        mainNav: [...n.mainNav, { label: "New link", href: "/" }],
                      }));
                      setExpandedKey(`main-${nextIdx}`);
                    }}
                  >
                    + Add menu item
                  </Button>
                </div>
              )}

              {rightTab === "services" && (
                <div className="adm-navstack">
                  <p className="adm-navstack__hint">
                    {syncEnabled
                      ? "Shared Services columns: updates both the Header Services dropdown and Footer Services columns."
                      : "Editing Header Services dropdown only (Footer sync is paused)."}
                  </p>
                  <ServiceGroupsStack
                    groups={nav.servicesMenu}
                    keyPrefix="hsvc"
                    expandedKey={expandedKey}
                    onToggle={toggleExpand}
                    onChange={(nextGroups) =>
                      updateNav((n) => ({ ...n, servicesMenu: nextGroups }))
                    }
                  />
                </div>
              )}

              {rightTab === "products" && (
                <div className="adm-navstack">
                  <p className="adm-navstack__hint">
                    {syncEnabled
                      ? "Shared Products: visible products appear in both the Header dropdown cards and Footer Products links."
                      : "Editing Header Products dropdown only (Footer sync is paused)."}
                  </p>
                  <ProductsMenuStack
                    columns={nav.productsMenu}
                    expandedKey={expandedKey}
                    onToggle={toggleExpand}
                    onChange={(nextCols) => updateNav((n) => ({ ...n, productsMenu: nextCols }))}
                  />
                </div>
              )}

              {rightTab === "footerLists" && !syncEnabled && (
                <div className="adm-navstack">
                  <div className="adm-navsection">
                    <h3 className="adm-navsection__title">Footer Services Columns</h3>
                    <ServiceGroupsStack
                      groups={nav.footer.serviceGroups}
                      keyPrefix="fsvc"
                      expandedKey={expandedKey}
                      onToggle={toggleExpand}
                      onChange={(nextGroups) =>
                        updateNav(
                          (n) => ({ ...n, footer: { ...n.footer, serviceGroups: nextGroups } }),
                          { sync: false },
                        )
                      }
                    />
                  </div>
                  <div className="adm-navsection">
                    <h3 className="adm-navsection__title">Footer Products Links</h3>
                    <LinkListsStack
                      lists={nav.footer.productLists}
                      keyPrefix="fprod"
                      noun="Products list"
                      expandedKey={expandedKey}
                      onToggle={toggleExpand}
                      onChange={(nextLists) =>
                        updateNav(
                          (n) => ({ ...n, footer: { ...n.footer, productLists: nextLists } }),
                          { sync: false },
                        )
                      }
                    />
                  </div>
                  <div className="adm-navsection">
                    <h3 className="adm-navsection__title">Footer Our Company Links</h3>
                    <LinkListsStack
                      lists={nav.footer.companyLists}
                      keyPrefix="fcomp"
                      noun="Company list"
                      expandedKey={expandedKey}
                      onToggle={toggleExpand}
                      onChange={(nextLists) =>
                        updateNav(
                          (n) => ({ ...n, footer: { ...n.footer, companyLists: nextLists } }),
                          { sync: false },
                        )
                      }
                    />
                  </div>
                </div>
              )}

              {rightTab === "footerInfo" && (
                <div className="adm-navstack">
                  <p className="adm-navstack__hint">
                    Footer-only copyright &amp; contact details shown in the bottom bar across every
                    page.
                  </p>
                  <div className="adm-navitem is-open">
                    <div className="adm-navitem__body">
                      <label className="adm-navfield">
                        <span>Copyright Name</span>
                        <input
                          className="adm-input"
                          value={nav.footer.copyrightName}
                          onChange={(e) =>
                            updateNav(
                              (n) => ({
                                ...n,
                                footer: { ...n.footer, copyrightName: e.target.value },
                              }),
                              { sync: false },
                            )
                          }
                        />
                      </label>
                      <label className="adm-navfield">
                        <span>Phone Number</span>
                        <input
                          className="adm-input"
                          value={nav.footer.phone}
                          onChange={(e) =>
                            updateNav(
                              (n) => ({
                                ...n,
                                footer: { ...n.footer, phone: e.target.value },
                              }),
                              { sync: false },
                            )
                          }
                        />
                      </label>
                      <label className="adm-navfield">
                        <span>Email Address</span>
                        <input
                          className="adm-input"
                          type="email"
                          value={nav.footer.email}
                          onChange={(e) =>
                            updateNav(
                              (n) => ({
                                ...n,
                                footer: { ...n.footer, email: e.target.value },
                              }),
                              { sync: false },
                            )
                          }
                        />
                      </label>
                    </div>
                  </div>
                  <p className="adm-navstack__hint">
                    Social media icons are currently hidden on the live footer.
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function ServiceGroupsStack({
  groups,
  keyPrefix,
  expandedKey,
  onToggle,
  onChange,
}: {
  groups: ServiceGroup[];
  keyPrefix: string;
  expandedKey: string | null;
  onToggle: (key: string) => void;
  onChange: (next: ServiceGroup[]) => void;
}) {
  return (
    <div className="adm-navstack">
      {groups.map((group, gi) => {
        const key = `${keyPrefix}-${gi}`;
        const open = expandedKey === key;
        const links = group.links ?? [];

        const patchGroup = (fn: (g: ServiceGroup) => void) => {
          const copy = structuredClone(groups);
          fn(copy[gi]!);
          onChange(copy);
        };

        return (
          <div key={key} className={cx("adm-navitem", open && "is-open")}>
            <div className="adm-navitem__bar">
              <span className="adm-navitem__num">{String(gi + 1).padStart(2, "0")}</span>
              <button
                type="button"
                className="adm-navitem__toggle"
                aria-expanded={open}
                onClick={() => onToggle(key)}
              >
                <span className="adm-navitem__title">{group.title || "(Untitled column)"}</span>
                <span className="adm-navitem__count">
                  {group.items.length + links.length} items
                </span>
              </button>
              <div className="adm-navitem__ctrls">
                <button
                  type="button"
                  className="adm-navitem__iconbtn"
                  title="Move up"
                  disabled={gi === 0}
                  onClick={() => onChange(moveItem(groups, gi, gi - 1))}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="adm-navitem__iconbtn"
                  title="Move down"
                  disabled={gi === groups.length - 1}
                  onClick={() => onChange(moveItem(groups, gi, gi + 1))}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="adm-navitem__iconbtn is-danger"
                  title="Delete column"
                  onClick={() => onChange(groups.filter((_, i) => i !== gi))}
                >
                  <Icon name="trash" />
                </button>
              </div>
            </div>

            {open && (
              <div className="adm-navitem__body">
                <label className="adm-navfield">
                  <span>Column Title</span>
                  <input
                    className="adm-input"
                    value={group.title}
                    onChange={(e) => patchGroup((g) => (g.title = e.target.value))}
                  />
                </label>
                <label className="adm-navfield">
                  <span>Column Heading URL</span>
                  <input
                    className="adm-input"
                    placeholder="/services"
                    value={group.href}
                    onChange={(e) => patchGroup((g) => (g.href = e.target.value))}
                  />
                </label>

                <div className="adm-navsub">
                  <span className="adm-navsub__label">Plain-text items</span>
                  {group.items.map((text, ii) => (
                    <div key={ii} className="adm-navsub__row">
                      <input
                        className="adm-input"
                        value={text}
                        onChange={(e) => patchGroup((g) => (g.items[ii] = e.target.value))}
                      />
                      <button
                        type="button"
                        className="adm-navitem__iconbtn"
                        title="Move up"
                        disabled={ii === 0}
                        onClick={() => patchGroup((g) => (g.items = moveItem(g.items, ii, ii - 1)))}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="adm-navitem__iconbtn"
                        title="Move down"
                        disabled={ii === group.items.length - 1}
                        onClick={() => patchGroup((g) => (g.items = moveItem(g.items, ii, ii + 1)))}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="adm-navitem__iconbtn is-danger"
                        title="Remove"
                        onClick={() =>
                          patchGroup((g) => (g.items = g.items.filter((_, idx) => idx !== ii)))
                        }
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => patchGroup((g) => g.items.push("New service"))}
                  >
                    + Add text item
                  </Button>
                </div>

                <div className="adm-navsub">
                  <span className="adm-navsub__label">Linked pages</span>
                  {links.map((lnk, li) => (
                    <div key={li} className="adm-navsub__linkcard">
                      <div className="adm-navsub__row">
                        <input
                          className="adm-input"
                          placeholder="Label"
                          value={lnk.label}
                          onChange={(e) =>
                            patchGroup((g) => {
                              g.links ??= [];
                              g.links[li]!.label = e.target.value;
                            })
                          }
                        />
                        <button
                          type="button"
                          className="adm-navitem__iconbtn is-danger"
                          title="Remove link"
                          onClick={() =>
                            patchGroup((g) => {
                              g.links = (g.links ?? []).filter((_, idx) => idx !== li);
                            })
                          }
                        >
                          ×
                        </button>
                      </div>
                      <input
                        className="adm-input"
                        placeholder="/services/..."
                        value={lnk.href}
                        onChange={(e) =>
                          patchGroup((g) => {
                            g.links ??= [];
                            g.links[li]!.href = e.target.value;
                          })
                        }
                      />
                    </div>
                  ))}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      patchGroup((g) => {
                        g.links ??= [];
                        g.links.push({ label: "New page link", href: "/services" });
                      })
                    }
                  >
                    + Add linked page
                  </Button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      <Button
        size="sm"
        variant="secondary"
        className="adm-navstack__add"
        onClick={() => {
          const nextIdx = groups.length;
          onChange([...groups, { title: "New service group", href: "/services", items: [] }]);
          onToggle(`${keyPrefix}-${nextIdx}`);
        }}
      >
        + Add service column
      </Button>
    </div>
  );
}

function ProductsMenuStack({
  columns,
  expandedKey,
  onToggle,
  onChange,
}: {
  columns: ProductMenuItem[][];
  expandedKey: string | null;
  onToggle: (key: string) => void;
  onChange: (next: ProductMenuItem[][]) => void;
}) {
  return (
    <div className="adm-navstack">
      {columns.map((col, ci) => (
        <div key={ci} className="adm-navsection">
          <div className="adm-navsection__head">
            <h3 className="adm-navsection__title">Column {ci + 1}</h3>
            {columns.length > 1 && (
              <button
                type="button"
                className="adm-navitem__iconbtn is-danger"
                title="Remove column"
                onClick={() => onChange(columns.filter((_, i) => i !== ci))}
              >
                <Icon name="trash" />
              </button>
            )}
          </div>
          {col.map((prod, pi) => {
            const key = `prod-${ci}-${pi}`;
            const open = expandedKey === key;
            const patchProd = (fn: (p: ProductMenuItem) => void) => {
              const copy = structuredClone(columns);
              fn(copy[ci]![pi]!);
              onChange(copy);
            };
            return (
              <div key={key} className={cx("adm-navitem", open && "is-open")}>
                <div className="adm-navitem__bar">
                  <span className="adm-navitem__num">{String(pi + 1).padStart(2, "0")}</span>
                  <button
                    type="button"
                    className="adm-navitem__toggle"
                    aria-expanded={open}
                    onClick={() => onToggle(key)}
                  >
                    <span className="adm-navitem__title">{prod.title || "(Untitled product)"}</span>
                    {prod.hidden && <Badge tone="neutral">Hidden</Badge>}
                  </button>
                  <div className="adm-navitem__ctrls">
                    <button
                      type="button"
                      className="adm-navitem__iconbtn"
                      title="Move up"
                      disabled={pi === 0}
                      onClick={() => {
                        const copy = structuredClone(columns);
                        copy[ci] = moveItem(copy[ci]!, pi, pi - 1);
                        onChange(copy);
                      }}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="adm-navitem__iconbtn"
                      title="Move down"
                      disabled={pi === col.length - 1}
                      onClick={() => {
                        const copy = structuredClone(columns);
                        copy[ci] = moveItem(copy[ci]!, pi, pi + 1);
                        onChange(copy);
                      }}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="adm-navitem__iconbtn is-danger"
                      title="Delete product"
                      onClick={() => {
                        const copy = structuredClone(columns);
                        copy[ci] = copy[ci]!.filter((_, i) => i !== pi);
                        onChange(copy);
                      }}
                    >
                      <Icon name="trash" />
                    </button>
                  </div>
                </div>
                {open && (
                  <div className="adm-navitem__body">
                    <label className="adm-navfield">
                      <span>Product Title</span>
                      <input
                        className="adm-input"
                        value={prod.title}
                        onChange={(e) => patchProd((p) => (p.title = e.target.value))}
                      />
                    </label>
                    <label className="adm-navfield">
                      <span>Summary (Header mega-menu card)</span>
                      <textarea
                        className="adm-input"
                        rows={2}
                        value={prod.summary}
                        onChange={(e) => patchProd((p) => (p.summary = e.target.value))}
                      />
                    </label>
                    <label className="adm-navfield">
                      <span>Link URL</span>
                      <input
                        className="adm-input"
                        placeholder="/products/..."
                        value={prod.href ?? ""}
                        onChange={(e) =>
                          patchProd((p) => {
                            const v = e.target.value.trim();
                            if (v) p.href = v;
                            else delete p.href;
                          })
                        }
                      />
                    </label>
                    <label className="adm-navcheck">
                      <input
                        type="checkbox"
                        checked={Boolean(prod.hidden)}
                        onChange={(e) => patchProd((p) => (p.hidden = e.target.checked))}
                      />
                      <span>Hide in menus (coming soon)</span>
                    </label>
                  </div>
                )}
              </div>
            );
          })}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              const copy = structuredClone(columns);
              const nextPi = copy[ci]!.length;
              copy[ci]!.push({ title: "New product", summary: "", href: "/products/" });
              onChange(copy);
              onToggle(`prod-${ci}-${nextPi}`);
            }}
          >
            + Add product to Column {ci + 1}
          </Button>
        </div>
      ))}
      <Button
        size="sm"
        variant="secondary"
        className="adm-navstack__add"
        onClick={() => onChange([...columns, []])}
      >
        + Add product column
      </Button>
    </div>
  );
}

function LinkListsStack({
  lists,
  keyPrefix,
  noun,
  expandedKey,
  onToggle,
  onChange,
}: {
  lists: NavLink[][];
  keyPrefix: string;
  noun: string;
  expandedKey: string | null;
  onToggle: (key: string) => void;
  onChange: (next: NavLink[][]) => void;
}) {
  return (
    <div className="adm-navstack">
      {lists.map((list, li) => {
        const key = `${keyPrefix}-${li}`;
        const open = expandedKey === key;
        return (
          <div key={key} className={cx("adm-navitem", open && "is-open")}>
            <div className="adm-navitem__bar">
              <span className="adm-navitem__num">{String(li + 1).padStart(2, "0")}</span>
              <button
                type="button"
                className="adm-navitem__toggle"
                aria-expanded={open}
                onClick={() => onToggle(key)}
              >
                <span className="adm-navitem__title">
                  {noun} {li + 1}
                </span>
                <span className="adm-navitem__count">{list.length} links</span>
              </button>
              <div className="adm-navitem__ctrls">
                <button
                  type="button"
                  className="adm-navitem__iconbtn"
                  title="Move up"
                  disabled={li === 0}
                  onClick={() => onChange(moveItem(lists, li, li - 1))}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="adm-navitem__iconbtn"
                  title="Move down"
                  disabled={li === lists.length - 1}
                  onClick={() => onChange(moveItem(lists, li, li + 1))}
                >
                  ↓
                </button>
                {lists.length > 1 && (
                  <button
                    type="button"
                    className="adm-navitem__iconbtn is-danger"
                    title="Delete list"
                    onClick={() => onChange(lists.filter((_, i) => i !== li))}
                  >
                    <Icon name="trash" />
                  </button>
                )}
              </div>
            </div>
            {open && (
              <div className="adm-navitem__body">
                {list.map((lnk, idx) => (
                  <div key={idx} className="adm-navsub__linkcard">
                    <div className="adm-navsub__row">
                      <input
                        className="adm-input"
                        placeholder="Label"
                        value={lnk.label}
                        onChange={(e) => {
                          const copy = structuredClone(lists);
                          copy[li]![idx]!.label = e.target.value;
                          onChange(copy);
                        }}
                      />
                      <button
                        type="button"
                        className="adm-navitem__iconbtn"
                        title="Move up"
                        disabled={idx === 0}
                        onClick={() => {
                          const copy = structuredClone(lists);
                          copy[li] = moveItem(copy[li]!, idx, idx - 1);
                          onChange(copy);
                        }}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="adm-navitem__iconbtn"
                        title="Move down"
                        disabled={idx === list.length - 1}
                        onClick={() => {
                          const copy = structuredClone(lists);
                          copy[li] = moveItem(copy[li]!, idx, idx + 1);
                          onChange(copy);
                        }}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="adm-navitem__iconbtn is-danger"
                        title="Remove link"
                        onClick={() => {
                          const copy = structuredClone(lists);
                          copy[li] = copy[li]!.filter((_, i) => i !== idx);
                          onChange(copy);
                        }}
                      >
                        ×
                      </button>
                    </div>
                    <input
                      className="adm-input"
                      placeholder="/path"
                      value={lnk.href}
                      onChange={(e) => {
                        const copy = structuredClone(lists);
                        copy[li]![idx]!.href = e.target.value;
                        onChange(copy);
                      }}
                    />
                  </div>
                ))}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const copy = structuredClone(lists);
                    copy[li]!.push({ label: "New link", href: "/" });
                    onChange(copy);
                  }}
                >
                  + Add link
                </Button>
              </div>
            )}
          </div>
        );
      })}
      <Button
        size="sm"
        variant="secondary"
        className="adm-navstack__add"
        onClick={() => onChange([...lists, [{ label: "New link", href: "/" }]])}
      >
        + Add {noun.toLowerCase()}
      </Button>
    </div>
  );
}
