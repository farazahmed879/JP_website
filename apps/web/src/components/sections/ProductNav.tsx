"use client";

import type { SectionOf } from "@jp/schemas";
import { useEffect, useRef, useState } from "react";
import { spaced } from "@/lib/spaced";
import { inspectable } from "./componentStyle";

const swing = (p: number) => 0.5 - Math.cos(p * Math.PI) / 2; // jQuery's default easing

/** Animated scroll like jQuery's `$('html, body').animate({ scrollTop }, 1000)`. */
function scrollToY(y: number, duration = 700) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.scrollTo(0, y);
    return;
  }
  const from = window.scrollY;
  const start = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / duration);
    window.scrollTo(0, from + (y - from) * swing(p));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Product / Service page sub-navigation: sticky anchor bar that scrolls to each section. */
export function ProductNav({
  section,
  preview = false,
}: {
  section: SectionOf<"productNav">;
  preview?: boolean;
}) {
  const [active, setActive] = useState(0);
  const barRef = useRef<HTMLElement>(null);
  const isService = section.variant === "service";

  // Keep the active tab in sync as visitors scroll down a service page.
  useEffect(() => {
    if (!isService || section.items.length === 0) return;
    const targets = section.items
      .map((item, idx) => ({ idx, id: item.target }))
      .filter((t) => Boolean(t.id));

    const onScroll = () => {
      const offset = (barRef.current?.offsetHeight ?? 56) + 28;
      let current = 0;
      for (const t of targets) {
        const el = document.getElementById(t.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (top <= offset) current = t.idx;
      }
      setActive(current);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [isService, section.items]);

  const nav = inspectable(section.componentStyles, "nav", "Section Navigation", preview);
  if (nav.omit) return null;

  const renderedItems = section.items.flatMap((item, i) => {
    const isCurrent = i === active;
    const binding = inspectable(
      section.componentStyles,
      `item-${i}`,
      `Nav Item ${i + 1}`,
      preview,
      {
        className: isService
          ? isCurrent
            ? "jp-svc-nav__item active"
            : "jp-svc-nav__item"
          : isCurrent
            ? "smoothClick active"
            : "smoothClick",
      },
    );
    if (binding.omit) return [];
    return [
      <li
        key={`${item.target}-${i}`}
        data-target={`#${item.target}`}
        role="link"
        tabIndex={0}
        onClick={() => {
          setActive(i);
          const el = document.getElementById(item.target);
          if (!el) return;
          const barOffset = isService ? (barRef.current?.offsetHeight ?? 56) : 20;
          scrollToY(Math.max(0, el.getBoundingClientRect().top + window.scrollY - barOffset));
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.currentTarget.click();
          }
        }}
        {...binding.props}
      >
        <span>{item.label}</span>
      </li>,
    ];
  });

  if (isService) {
    return (
      <section ref={barRef} className="jp-svc-nav">
        <div className="jp-svc-nav__inner">
          <nav aria-label="On this page" {...nav.props}>
            <ul className="jp-svc-nav__list">{renderedItems}</ul>
          </nav>
        </div>
      </section>
    );
  }

  return (
    <section className="pmsBanBotTab">
      <div className="container">
        <div className="row">
          <div className="col-sm-12">
            <nav aria-label="On this page" {...nav.props}>
              <ul>{spaced(renderedItems)}</ul>
            </nav>
          </div>
        </div>
      </div>
    </section>
  );
}
