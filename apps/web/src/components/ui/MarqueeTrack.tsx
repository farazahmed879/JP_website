"use client";

import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

type MarqueeTrackProps = {
  /** Number of logos in one copy (the track holds two copies). */
  count: number;
  secondsPerItem: number;
  mobileSecondsPerItem: number;
  reverse: boolean;
  label?: string;
  className: string;
  listPadding: string;
  children: ReactNode;
};

/** Pointer travel (px) after which a press counts as a drag, not a click. */
const DRAG_THRESHOLD = 5;
/** Arrow keys move the strip by this much. */
const KEY_STEP = 120;
const MOBILE = "(max-width: 767px)";

/**
 * Moves the logo strip. It scrolls on its own; a click (or Space/Enter) stops and restarts it;
 * pressing and dragging moves it left or right by hand. The track holds the logos twice and the
 * offset wraps at one copy's width, so the loop is seamless in both directions.
 * Starts stopped for reduced-motion users and does no work while off screen.
 */
export function MarqueeTrack({
  count,
  secondsPerItem,
  mobileSecondsPerItem,
  reverse,
  label,
  className,
  listPadding,
  children,
}: MarqueeTrackProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const state = useRef({
    offset: 0, // px, always in (-copyWidth, 0]
    copyWidth: 0,
    paused: false,
    visible: true,
    drag: null as null | { id: number; startX: number; startOffset: number; moved: boolean },
  });

  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    if (!root || !track) return;
    const s = state.current;
    const mobile = window.matchMedia(MOBILE);
    s.paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.dataset.paused = String(s.paused);

    const measure = () => {
      s.copyWidth = track.scrollWidth / 2;
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(track);

    const seen = new IntersectionObserver(([entry]) => {
      s.visible = entry?.isIntersecting ?? true;
    });
    seen.observe(root);

    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 100) / 1000; // cap so a background tab doesn't jump
      last = now;
      if (!s.paused && !s.drag && s.visible && s.copyWidth > 0) {
        const seconds = count * (mobile.matches ? mobileSecondsPerItem : secondsPerItem);
        const speed = s.copyWidth / seconds;
        s.offset += (reverse ? speed : -speed) * dt;
      }
      apply();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
    };
  }, [count, secondsPerItem, mobileSecondsPerItem, reverse]);

  /** Wrap the offset into one copy's width and move the track. */
  function apply() {
    const s = state.current;
    const w = s.copyWidth;
    if (w > 0) s.offset = ((s.offset % w) - w) % w || 0;
    if (trackRef.current) trackRef.current.style.transform = `translate3d(${s.offset}px,0,0)`;
  }

  function setPaused(paused: boolean) {
    state.current.paused = paused;
    if (rootRef.current) rootRef.current.dataset.paused = String(paused);
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const s = state.current;
    s.drag = { id: e.pointerId, startX: e.clientX, startOffset: s.offset, moved: false };
    rootRef.current?.classList.add("is-dragging");
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = state.current.drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    if (!d.moved && Math.abs(dx) >= DRAG_THRESHOLD) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (d.moved) {
      state.current.offset = d.startOffset + dx;
      apply();
    }
  }

  function endDrag(e: PointerEvent<HTMLDivElement>, cancelled: boolean) {
    const s = state.current;
    const d = s.drag;
    if (!d || d.id !== e.pointerId) return;
    s.drag = null;
    rootRef.current?.classList.remove("is-dragging");
    if (!d.moved && !cancelled) setPaused(!s.paused); // a click stops / restarts it
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const s = state.current;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      setPaused(!s.paused);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      s.offset += e.key === "ArrowLeft" ? KEY_STEP : -KEY_STEP;
      apply();
    }
  }

  return (
    <div
      ref={rootRef}
      className={`${className} slick-initialized slick-slider jp-marquee`}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      title="Click to stop or start, drag to move"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => endDrag(e, false)}
      onPointerCancel={(e) => endDrag(e, true)}
      onDragStart={(e) => e.preventDefault()}
      onKeyDown={onKeyDown}
    >
      <div className="slick-list" style={{ padding: listPadding }}>
        <div ref={trackRef} className="slick-track jp-marquee-track">
          {children}
        </div>
      </div>
    </div>
  );
}
