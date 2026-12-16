"use client";

import { slide } from "@/lib/slide";
import { useLayoutEffect, useRef, useState, type HTMLAttributes } from "react";

type CollapseProps = HTMLAttributes<HTMLDivElement> & {
  open: boolean;
  /** Milliseconds; jQuery slideToggle() defaults to 400. */
  duration?: number;
};

/**
 * Animated show/hide that matches jQuery slideUp/slideDown.
 * Closed content stays in the HTML (display: none), so search engines still read FAQ answers.
 */
export function Collapse({ open, duration = 400, style, children, ...rest }: CollapseProps) {
  const ref = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  // Only the first render sets display; afterwards slide() owns it (React must not hide the
  // element before the closing animation has run).
  const [initialStyle] = useState(() => (open ? style : { ...style, display: "none" }));

  useLayoutEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (ref.current) slide(ref.current, open, duration);
  }, [open, duration]);

  return (
    <div ref={ref} style={initialStyle} {...rest}>
      {children}
    </div>
  );
}
