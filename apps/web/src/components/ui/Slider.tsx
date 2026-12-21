"use client";

import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import { cx } from "@/lib/cx";

/**
 * Lightweight replacement for Slick 1.8.1 (no jQuery). It renders the same markup and class
 * names Slick produced at runtime (`slick-list`, `slick-track`, `slick-slide`, `slick-active`,
 * `slick-dots`, ...) so the ported theme CSS styles it exactly as before.
 *
 * Slide widths come from CSS (`--sts` = slides to show, set per breakpoint with media queries),
 * so the server-rendered HTML is already laid out correctly at every screen size: no layout
 * shift while JavaScript loads.
 */

export type SliderSettings = {
  slidesToShow: number;
  slidesToScroll: number;
  infinite: boolean;
  autoplay: boolean;
  autoplaySpeed: number;
  /** Transition duration in ms. */
  speed: number;
  cssEase: string;
  dots: boolean;
  arrows: boolean;
  pauseOnHover: boolean;
};

export type SliderBreakpoint = {
  /** Same meaning as Slick: these settings apply while the window is narrower than this. */
  breakpoint: number;
  settings: Partial<SliderSettings>;
};

type SliderProps = {
  className: string;
  as?: "div" | "section";
  settings?: Partial<SliderSettings>;
  responsive?: SliderBreakpoint[];
  prevArrow?: ReactNode;
  nextArrow?: ReactNode;
  /** Extra classes for the [prev, next] buttons (the theme used "pull-left" / "pull-right"). */
  arrowClasses?: [string, string];
  /** Accessible name for the carousel region. */
  label?: string;
  /** Editor live preview: lets the editor jump to a slide (never on the public site). */
  preview?: boolean;
  children: ReactNode;
};

const DEFAULTS: SliderSettings = {
  slidesToShow: 1,
  slidesToScroll: 1,
  infinite: true,
  autoplay: false,
  autoplaySpeed: 3000,
  speed: 500,
  cssEase: "ease",
  dots: false,
  arrows: true,
  pauseOnHover: true,
};

/** Slick's touchThreshold (5): a swipe must cover 1/5 of the slider width. */
const SWIPE_FRACTION = 1 / 5;

/** Each child becomes a slide; Slick's classes and width are added to the element itself. */
type SlideElement = ReactElement<{
  className?: string;
  style?: CSSProperties;
  "data-slick-index"?: number;
  "aria-hidden"?: boolean;
  inert?: boolean;
}>;

function mediaQuery(breakpoint: number) {
  // Slick applies a breakpoint while width < breakpoint.
  return `(max-width: ${breakpoint - 0.02}px)`;
}

/** Resolve the settings for the current window, like Slick (smallest matching breakpoint wins). */
function useResponsiveSettings(base: SliderSettings, responsive: SliderBreakpoint[]) {
  const sorted = useMemo(
    () => [...responsive].sort((a, b) => a.breakpoint - b.breakpoint),
    [responsive],
  );
  const subscribe = useCallback(
    (onChange: () => void) => {
      const lists = sorted.map((bp) => window.matchMedia(mediaQuery(bp.breakpoint)));
      lists.forEach((mql) => mql.addEventListener("change", onChange));
      return () => lists.forEach((mql) => mql.removeEventListener("change", onChange));
    },
    [sorted],
  );
  const getSnapshot = useCallback(
    () =>
      sorted.find((bp) => window.matchMedia(mediaQuery(bp.breakpoint)).matches)?.breakpoint ?? null,
    [sorted],
  );
  // Server render (and hydration) use the base settings; CSS already sizes slides per breakpoint.
  const active = useSyncExternalStore(subscribe, getSnapshot, () => null);

  return useMemo(() => {
    const bp = sorted.find((b) => b.breakpoint === active);
    return bp ? { ...base, ...bp.settings } : base;
  }, [base, sorted, active]);
}

export function Slider({
  className,
  as: Tag = "div",
  settings: userSettings,
  responsive = [],
  prevArrow,
  nextArrow,
  arrowClasses = ["", ""],
  label,
  preview = false,
  children,
}: SliderProps) {
  const base = useMemo(() => ({ ...DEFAULTS, ...userSettings }), [userSettings]);
  const s = useResponsiveSettings(base, responsive);

  const slides = useMemo(
    () => Children.toArray(children).filter(isValidElement) as SlideElement[],
    [children],
  );
  const count = slides.length;
  const show = Math.min(s.slidesToShow, count);
  const scroll = Math.max(1, s.slidesToScroll);
  const canSlide = count > show;

  // Same clones as Slick: the last slidesToShow slides before the originals (enough for the widest
  // layout), and a copy of every slide after them.
  const maxShow = Math.max(
    base.slidesToShow,
    ...responsive.map((r) => r.settings.slidesToShow ?? 0),
  );
  const cloneCount = base.infinite && count > 1 ? Math.min(maxShow, count) : 0;
  const infinite = s.infinite && canSlide;

  // `index` is the logical first visible slide; it may step outside 0..count-1 while looping.
  const [rawIndex, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const [dragPx, setDragPx] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startX: number; startY: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const lastIndex = infinite ? count : Math.max(0, count - show);
  // Keep the index valid when a breakpoint change shows more slides (finite sliders).
  const index = infinite ? rawIndex : Math.min(rawIndex, lastIndex);
  const normalized = ((index % count) + count) % count;

  // Like Slick, ignore new moves while a slide animation is running.
  const busy = useRef(false);
  const goTo = useCallback(
    (target: number) => {
      if (!canSlide || busy.current) return;
      const t = infinite ? target : Math.max(0, Math.min(target, lastIndex));
      if (t === index) return;
      busy.current = true;
      setAnimate(true);
      setIndex(t);
      // A timer instead of `transitionend`: that event also bubbles from hover effects inside
      // slides and is skipped in background tabs, which would leave the track stuck in the clones.
      window.setTimeout(() => {
        busy.current = false;
        if (infinite && (t >= count || t < 0)) {
          setAnimate(false); // jump from the cloned slide to the real one, invisibly
          setIndex(((t % count) + count) % count);
        }
      }, s.speed);
    },
    [canSlide, infinite, lastIndex, index, count, s.speed],
  );
  const next = useCallback(() => {
    if (!infinite && index >= lastIndex) return;
    goTo(index + scroll);
  }, [goTo, index, scroll, infinite, lastIndex]);
  const prev = useCallback(() => {
    if (!infinite && index <= 0) return;
    goTo(index - scroll);
  }, [goTo, index, scroll, infinite]);

  // Re-enable transitions two frames after an invisible jump.
  useEffect(() => {
    if (animate) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
    return () => cancelAnimationFrame(id);
  }, [animate]);

  // Allow the live preview editor bridge to jump directly to a specific logical slide index.
  useEffect(() => {
    const el = rootRef.current;
    if (!preview || !el || !canSlide) return;
    const onGoto = (e: Event) => {
      const target = (e as CustomEvent<number>).detail;
      if (typeof target !== "number" || target < 0 || target >= count) return;
      if (target === normalized) return;
      setAnimate(false);
      busy.current = false;
      setIndex(target);
    };
    el.addEventListener("jp-pv-goto", onGoto);
    return () => el.removeEventListener("jp-pv-goto", onGoto);
  }, [preview, canSlide, count, normalized]);

  // Autoplay: pauses on hover/focus, in background tabs, and for reduced-motion users.
  useEffect(() => {
    if (!s.autoplay || !canSlide || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") next();
    }, s.autoplaySpeed + s.speed);
    return () => window.clearInterval(id);
  }, [s.autoplay, s.autoplaySpeed, s.speed, canSlide, paused, next]);

  // ---- swipe / drag ----
  const onPointerDown = (e: React.PointerEvent) => {
    if (!canSlide || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { startX: e.clientX, startY: e.clientY, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    if (!d.moved && Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(e.clientY - d.startY)) {
      d.moved = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (d.moved) setDragPx(dx);
  };
  const endDrag = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    suppressClick.current = true;
    const width = listRef.current?.offsetWidth ?? 0;
    const dx = e.clientX - d.startX;
    setDragPx(0);
    if (Math.abs(dx) > width * SWIPE_FRACTION) {
      if (dx < 0) next();
      else prev();
    }
  };
  const onClickCapture = (e: React.MouseEvent) => {
    if (suppressClick.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClick.current = false;
    }
  };

  // ---- render ----
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const css = useMemo(() => {
    const sel = `[data-slider="${uid}"]`;
    const rules = [`${sel}{--sts:${Math.min(base.slidesToShow, count)}}`];
    [...responsive]
      .sort((a, b) => b.breakpoint - a.breakpoint)
      .forEach((bp) => {
        const n = Math.min(bp.settings.slidesToShow ?? base.slidesToShow, count);
        rules.push(`@media ${mediaQuery(bp.breakpoint)}{${sel}{--sts:${n}}}`);
      });
    return rules.join("");
  }, [uid, base.slidesToShow, responsive, count]);

  const position = index + cloneCount;
  const postCloneCount = cloneCount ? count : 0;
  const total = count + cloneCount + postCloneCount;
  // Like Slick: the track is as wide as all slides together and slides float left, each one
  // list-width / slidesToShow wide. (Slick uses pixels; percentages give the same result without
  // measuring, so the server HTML is already correct.)
  const trackStyle: CSSProperties = {
    opacity: 1,
    width: `calc(100% * ${total} / var(--sts))`,
    transform: `translate3d(calc(${-position} * 100% / ${total} + ${dragPx}px), 0, 0)`,
    transition: animate && dragPx === 0 ? `transform ${s.speed}ms ${s.cssEase}` : "none",
  };
  const slideWidth = `calc(100% / ${total})`;

  // Slick 1.8.1 does not wrap slides: it adds its classes and width to each original element.
  const renderSlide = (child: SlideElement, i: number, key: string, cloned: boolean) => {
    const visible = i >= position && i < position + show;
    const cls = [
      child.props.className,
      "slick-slide",
      cloned && "slick-cloned",
      i === position && "slick-current",
      visible && "slick-active",
    ]
      .filter(Boolean)
      .join(" ");
    return cloneElement(child, {
      key,
      className: cls,
      style: { ...child.props.style, width: slideWidth },
      "data-slick-index": i - cloneCount,
      "aria-hidden": !visible,
      inert: !visible,
    });
  };

  const all: ReactElement[] = [];
  if (cloneCount) {
    slides
      .slice(count - cloneCount)
      .forEach((c, k) => all.push(renderSlide(c, k, `pre-${k}`, true)));
  }
  slides.forEach((c, k) => all.push(renderSlide(c, k + cloneCount, `s-${k}`, false)));
  if (postCloneCount) {
    slides.forEach((c, k) => all.push(renderSlide(c, k + cloneCount + count, `post-${k}`, true)));
  }

  const dotCount =
    !s.dots || !canSlide
      ? 0
      : infinite
        ? Math.ceil(count / scroll)
        : Math.ceil((count - show) / scroll) + 1;
  const activeDot = Math.min(dotCount - 1, Math.floor((infinite ? normalized : index) / scroll));
  const showArrows = s.arrows && canSlide;

  return (
    <Tag
      ref={rootRef as React.RefObject<never>}
      className={`${className} slick-initialized slick-slider${dotCount ? " slick-dotted" : ""}`}
      data-slider={uid}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={s.pauseOnHover ? () => setPaused(true) : undefined}
      onMouseLeave={s.pauseOnHover ? () => setPaused(false) : undefined}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <style href={`slider-${uid}`} precedence="default">
        {css}
      </style>
      {showArrows && (
        <button
          type="button"
          className={cx("slick-prev", arrowClasses[0], "slick-arrow")}
          aria-label="Previous"
          onClick={prev}
        >
          {prevArrow ?? "Previous"}
        </button>
      )}
      <div
        ref={listRef}
        className="slick-list draggable"
        style={{ touchAction: "pan-y" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
      >
        <div className="slick-track" style={trackStyle}>
          {all}
        </div>
      </div>
      {showArrows && (
        <button
          type="button"
          className={cx("slick-next", arrowClasses[1], "slick-arrow")}
          aria-label="Next"
          onClick={next}
        >
          {nextArrow ?? "Next"}
        </button>
      )}
      {dotCount > 0 && (
        <ul className="slick-dots" role="tablist">
          {Array.from({ length: dotCount }, (_, d) => (
            <li
              key={d}
              className={d === activeDot ? "slick-active" : undefined}
              role="presentation"
            >
              <button
                type="button"
                role="tab"
                aria-selected={d === activeDot}
                aria-label={`Go to slide ${d + 1}`}
                onClick={() => goTo(infinite ? index - normalized + d * scroll : d * scroll)}
              >
                {d + 1}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Tag>
  );
}
