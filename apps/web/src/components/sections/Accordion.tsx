"use client";

import type { ComponentStylesMap } from "@jp/schemas";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Collapse } from "@/components/ui/Collapse";
import { cx } from "@/lib/cx";
import { spaced } from "@/lib/spaced";
import { inspectable } from "./componentStyle";

type AccordionProps = {
  items: { head: ReactNode; body: ReactNode }[];
  componentStyles?: ComponentStylesMap;
  itemIdPrefix?: string;
  itemLabelPrefix?: string;
  preview?: boolean;
};

/**
 * The theme's `.borAccor` accordion: clicking an item opens it and closes the others (400 ms
 * slide), clicking it again closes it; the box gets `.bg` while any item is open.
 */
export function Accordion({
  items,
  componentStyles,
  itemIdPrefix,
  itemLabelPrefix = "Item",
  preview = false,
}: AccordionProps) {
  const [open, setOpen] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!preview || !el) return; // the editor opens items in the live preview only
    const onOpen = (e: Event) => {
      const idx = (e as CustomEvent<number>).detail;
      if (typeof idx === "number" && idx >= 0) setOpen(idx);
    };
    el.addEventListener("jp-pv-open-acc", onOpen);
    return () => el.removeEventListener("jp-pv-open-acc", onOpen);
  }, [preview]);

  const rendered = items.flatMap((item, i) => {
    const toggle = () => setOpen((cur) => (cur === i ? null : i));
    const binding = itemIdPrefix
      ? inspectable(
          componentStyles,
          `${itemIdPrefix}-${i}`,
          `${itemLabelPrefix} ${i + 1}`,
          preview,
          {
            className: cx("accorClick", open === i && "active"),
          },
        )
      : null;
    if (binding?.omit) return [];
    return [
      <li
        key={i}
        className={binding ? undefined : cx("accorClick", open === i && "active")}
        role="button"
        tabIndex={0}
        aria-expanded={open === i}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        }}
        {...(binding?.props ?? {})}
      >
        {item.head}
        <Collapse open={open === i} className="accorAnswer">
          {item.body}
        </Collapse>
      </li>,
    ];
  });

  return (
    <div ref={rootRef} className={cx("borAccor", open !== null && "bg")}>
      <ul className="list">{spaced(rendered)}</ul>
    </div>
  );
}
