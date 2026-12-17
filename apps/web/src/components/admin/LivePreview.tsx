"use client";

import { useEffect, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { ApiError, api, errorMessage } from "./api";
import type { PreviewMessage } from "./LivePreviewBridge";

/** Wait this long after the last change before refreshing the preview. */
const DEBOUNCE_MS = 700;
const WIDTHS = { desktop: 1280, mobile: 390 } as const;
type Device = keyof typeof WIDTHS;

/**
 * Live preview pane of the page editor: shows the unsaved content with the real site layout,
 * refreshing shortly after each change. Two frames take turns, so the old view stays until the new
 * one has loaded (no flash) and the scroll position carries over. The section being edited is
 * outlined; clicking a section in the preview opens it in the editor.
 */
export function LivePreview({
  slug,
  content,
  selected,
  selectedHidden,
  onPick,
  onClose,
}: {
  slug: string;
  content: unknown;
  /** Index of the section being edited (null: page settings). */
  selected: number | null;
  selectedHidden: boolean;
  onPick: (index: number) => void;
  onClose: () => void;
}) {
  const [device, setDevice] = useState<Device>("desktop");
  const [srcs, setSrcs] = useState<[string | null, string | null]>([null, null]);
  const [active, setActive] = useState<0 | 1>(0);
  const [status, setStatus] = useState<{ tone: "busy" | "ok" | "warn"; text: string }>({
    tone: "busy",
    text: "Loading preview…",
  });
  const [box, setBox] = useState({ width: 0, height: 0 });
  /** For the "Open in a tab" link and to show frames once one has loaded. */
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

  const post = (frame: HTMLIFrameElement | null, msg: PreviewMessage) =>
    frame?.contentWindow?.postMessage(msg, window.location.origin);
  const select = (frame: HTMLIFrameElement | null, scroll: boolean) =>
    post(frame, { type: "jp-pv-select", index: selectedRef.current ?? -1, scroll });

  // Send the content (debounced), then load it into the frame that is not showing.
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setStatus({ tone: "busy", text: "Updating…" });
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
                text: `Preview paused: ${Object.keys(err.details).length} field(s) need fixing.`,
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

  function onFrameLoad(i: 0 | 1) {
    const frame = frames[i].current;
    if (!frame || !srcs[i] || (i === activeRef.current && loadedOnce.current)) return;
    const old = frames[activeRef.current].current;
    // Keep the reader where they were.
    const y = loadedOnce.current ? (old?.contentWindow?.scrollY ?? 0) : 0;
    frame.contentWindow?.scrollTo(0, y);
    activeRef.current = i;
    setActive(i);
    select(frame, !loadedOnce.current);
    loadedOnce.current = true;
    setReady(true);
    setStatus({ tone: "ok", text: "Up to date" });
  }

  // The section being edited: outline it and scroll to it.
  useEffect(() => {
    selectedRef.current = selected;
    select(frames[activeRef.current].current, true);
    // frames are refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  // A section clicked in the preview opens in the editor.
  useEffect(() => {
    const onMessage = (e: MessageEvent<PreviewMessage>) => {
      if (e.origin !== window.location.origin) return;
      const from = frames.findIndex((f) => f.current?.contentWindow === e.source);
      if (from < 0) return;
      if (e.data?.type === "jp-pv-ready") {
        // The frame's script is listening now: outline the section being edited (and scroll to
        // it the first time; later refreshes keep the reader's position).
        select(frames[from]!.current, !scrolledOnce.current);
        scrolledOnce.current = true;
      } else if (e.data?.type === "jp-pv-pick" && from === activeRef.current) onPick(e.data.index);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onPick]);

  // Fit the site's width into the pane.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const r = entry!.contentRect;
      setBox({ width: r.width, height: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const width = WIDTHS[device];
  const scale = box.width ? Math.min(1, box.width / width) : 1;
  const frameStyle = {
    width: `${width}px`,
    height: `${box.height / scale}px`,
    transform: `scale(${scale})`,
    left: `${Math.max(0, (box.width - width * scale) / 2)}px`,
  };

  return (
    <aside className="adm-livepv" aria-label="Live preview">
      <div className="adm-livepv__bar">
        <strong>Live preview</strong>
        <span className={cx("adm-livepv__status", `is-${status.tone}`)} role="status">
          {status.text}
        </span>
        <div className="adm-tabs adm-livepv__devices" role="tablist" aria-label="Screen size">
          {(["desktop", "mobile"] as const).map((d) => (
            <button key={d} role="tab" aria-selected={device === d} onClick={() => setDevice(d)}>
              {d === "desktop" ? "Desktop" : "Phone"}
            </button>
          ))}
        </div>
        {openToken && (
          <a
            href={`/admin/live-preview/${openToken}`}
            target="_blank"
            rel="noopener"
            className="adm-livepv__open"
          >
            Open ↗
          </a>
        )}
        <button
          type="button"
          className="adm-iconbtn"
          onClick={onClose}
          aria-label="Close live preview"
          title="Close live preview"
        >
          ×
        </button>
      </div>
      {selectedHidden && (
        <p className="adm-livepv__note">This section is hidden, so it isn&apos;t in the preview.</p>
      )}
      <div className="adm-livepv__stage" ref={stage}>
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
      <p className="adm-livepv__hint">
        Changes show here as you type. Nothing is on the site until you save and publish. Click a
        section in the preview to edit it.
      </p>
    </aside>
  );
}
