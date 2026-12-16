"use client";

import { useState, type ReactNode } from "react";
import { Collapse } from "@/components/ui/Collapse";
import { cx } from "@/lib/cx";
import { spaced } from "@/lib/spaced";

type AccordionProps = {
  items: { head: ReactNode; body: ReactNode }[];
};

/**
 * The theme's `.borAccor` accordion: clicking an item opens it and closes the others (400 ms
 * slide), clicking it again closes it; the box gets `.bg` while any item is open.
 */
export function Accordion({ items }: AccordionProps) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className={cx("borAccor", open !== null && "bg")}>
      <ul className="list">
        {spaced(
          items.map((item, i) => {
            const toggle = () => setOpen((cur) => (cur === i ? null : i));
            return (
              <li
                key={i}
                className={cx("accorClick", open === i && "active")}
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
              >
                {item.head}
                <Collapse open={open === i} className="accorAnswer">
                  {item.body}
                </Collapse>
              </li>
            );
          }),
        )}
      </ul>
    </div>
  );
}
