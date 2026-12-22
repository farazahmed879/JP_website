"use client";

import type { SectionOf } from "@jp/schemas";
import { useState } from "react";
import { spaced } from "@/lib/spaced";
import { inspectable } from "./componentStyle";

const swing = (p: number) => 0.5 - Math.cos(p * Math.PI) / 2; // jQuery's default easing

/** Animated scroll like jQuery's `$('html, body').animate({ scrollTop }, 1000)`. */
function scrollToY(y: number, duration = 1000) {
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

/** Product page sub-navigation (.pmsBanBotTab): scrolls to the section, marks the clicked item. */
export function ProductNav({
  section,
  preview = false,
}: {
  section: SectionOf<"productNav">;
  preview?: boolean;
}) {
  const [active, setActive] = useState(0);
  const nav = inspectable(section.componentStyles, "nav", "Section Navigation", preview);
  if (nav.omit) return null;
  const renderedItems = section.items.flatMap((item, i) => {
    const binding = inspectable(
      section.componentStyles,
      `item-${i}`,
      `Nav Item ${i + 1}`,
      preview,
      {
        className: i === active ? "smoothClick active" : "smoothClick",
      },
    );
    if (binding.omit) return [];
    return [
      <li
        key={item.target}
        data-target={`#${item.target}`}
        role="link"
        tabIndex={0}
        onClick={() => {
          setActive(i);
          const el = document.getElementById(item.target);
          if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY - 20);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.click();
        }}
        {...binding.props}
      >
        <span>{item.label}</span>
      </li>,
    ];
  });
  return (
    <section className={section.variant === "service" ? "pmsBanBotTab jp-svc-nav" : "pmsBanBotTab"}>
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
