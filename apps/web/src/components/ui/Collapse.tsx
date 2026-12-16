"use client";

import { useLayoutEffect, useRef, type HTMLAttributes } from "react";

/** jQuery's default "swing" easing (sinusoidal in-out). */
const SWING = "cubic-bezier(0.37, 0, 0.63, 1)";

type CollapseProps = HTMLAttributes<HTMLDivElement> & {
  open: boolean;
  /** Milliseconds; jQuery slideToggle() defaults to 400. */
  duration?: number;
};

/**
 * Animated show/hide that matches jQuery slideUp/slideDown (height + vertical padding).
 * Closed content stays in the HTML (display: none), so search engines still read FAQ answers.
 */
export function Collapse({ open, duration = 400, style, children, ...rest }: CollapseProps) {
  const ref = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    el.style.display = "block";
    const cs = getComputedStyle(el);
    const full = {
      height: `${el.scrollHeight}px`,
      paddingTop: cs.paddingTop,
      paddingBottom: cs.paddingBottom,
    };
    const zero = { height: "0px", paddingTop: "0px", paddingBottom: "0px" };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    el.style.overflow = "hidden";
    const anim = el.animate(open ? [zero, full] : [full, zero], {
      duration: reduce ? 0 : duration,
      easing: SWING,
    });
    const finish = () => {
      el.style.overflow = "";
      el.style.display = open ? "" : "none";
    };
    anim.onfinish = finish;
    return () => {
      anim.onfinish = null;
      anim.cancel();
      finish();
    };
  }, [open, duration]);

  return (
    <div ref={ref} style={open ? style : { ...style, display: "none" }} {...rest}>
      {children}
    </div>
  );
}
