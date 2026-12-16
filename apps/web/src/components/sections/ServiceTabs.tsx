"use client";

import type { SectionOf } from "@jp/schemas";
import { useEffect, useMemo, useRef } from "react";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";
import { useQueryTab } from "@/lib/useQueryTab";
import { spaced } from "@/lib/spaced";

const FADE_MS = 400; // jQuery fadeIn() default

/**
 * Services tabs (#expertSolSec). Like the theme: first tab open, ?tab=tab2 opens another tab and
 * scrolls here (the mega-menu links), clicking a tab fades its panel in.
 */
export function ServiceTabs({ section }: { section: SectionOf<"serviceTabs"> }) {
  // Stable array: the ?tab= reader re-runs when it changes.
  const keys = useMemo(() => section.tabs.map((t) => t.key), [section.tabs]);
  const [active, setActive, syncTab] = useQueryTab(keys, keys[0] ?? "", "expertSolSec");
  const panels = useRef<Record<string, HTMLDivElement | null>>({});
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = panels.current[active];
    if (el && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: "ease-in-out" });
    }
  }, [active]);

  return (
    <section id="expertSolSec" className="expertSolSec">
      <div className="container">
        <h2 className="text-center">{section.heading}</h2>
        <div className="row tabBgArea">
          <div className="col-sm-3 d-flex flex-column">
            <div className="expLeftList">
              <ul id="tabs-nav" role="tablist">
                {spaced(
                  section.tabs.map((tab) => (
                    <li
                      key={tab.key}
                      role="presentation"
                      className={tab.key === active ? "active" : undefined}
                    >
                      <a
                        href={`#${tab.key}`}
                        role="tab"
                        aria-selected={tab.key === active}
                        aria-controls={tab.key}
                        onClick={(e) => {
                          e.preventDefault();
                          setActive(tab.key);
                        }}
                      >
                        <Img image={tab.icon} alt="" />{" "}
                        <Img image={tab.activeIcon} alt="" className="activeImg" /> {tab.label}
                      </a>
                    </li>
                  )),
                )}
              </ul>
            </div>
          </div>
          <div className="col-sm-9">
            <div id="tabs-content" className="expDtl">
              {section.tabs.map((tab) => {
                const Item = tab.itemTag;
                return (
                  <div
                    key={tab.key}
                    id={tab.key}
                    ref={(el) => {
                      panels.current[tab.key] = el;
                    }}
                    className="tab-content"
                    role="tabpanel"
                    style={{ display: tab.key === active ? "block" : "none" }}
                  >
                    <h2>
                      <Lines text={tab.heading} />
                    </h2>
                    {"\n"}
                    <p>{tab.text}</p>
                    {"\n"}
                    <ul>
                      {spaced(
                        tab.items.map((item) => (
                          <li key={item}>
                            <Item>
                              {item}
                              <Img image={tab.itemIcon} alt="" />
                            </Item>
                          </li>
                        )),
                      )}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      {syncTab}
    </section>
  );
}
