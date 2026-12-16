"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** AOS default: animate when the element's top is 120px inside the viewport. */
const OFFSET_PX = 120;

/**
 * Tiny replacement for the AOS library (about 14 KB with its CSS). Finds `[data-aos]` elements
 * rendered on the server and adds `aos-animate` once they scroll into view (AOS `once: true`).
 * Styles live in styles/vendor/aos-lite.css.
 */
export function AosObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>("[data-aos]:not(.aos-animate)");
    if (elements.length === 0) return;

    const show = (el: Element) => el.classList.add("aos-animate");

    if (!("IntersectionObserver" in window)) {
      elements.forEach(show);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // Also reveal elements the user has already scrolled past (e.g. reload mid-page).
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            show(entry.target);
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: `0px 0px -${OFFSET_PX}px 0px` },
    );

    elements.forEach((el) => {
      el.classList.add("aos-init");
      observer.observe(el);
    });
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}

/** Runs before first paint so animated elements start hidden without a flash (see aos-lite.css). */
export const AOS_READY_SCRIPT = "document.documentElement.classList.add('aos-ready')";
