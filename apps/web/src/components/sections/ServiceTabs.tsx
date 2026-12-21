"use client";

import type { SectionOf } from "@jp/schemas";
import { useEffect, useMemo, useRef } from "react";
import { Img } from "@/components/ui/Img";
import { Lines } from "@/components/ui/Lines";
import { useQueryTab } from "@/lib/useQueryTab";
import { spaced } from "@/lib/spaced";
import { inspectable } from "./componentStyle";

const FADE_MS = 400; // jQuery fadeIn() default

/**
 * Services tabs (#expertSolSec). Like the theme: first tab open, ?tab=tab2 opens another tab and
 * scrolls here (the mega-menu links), clicking a tab fades its panel in.
 */
export function ServiceTabs({
  section,
  preview = false,
}: {
  section: SectionOf<"serviceTabs">;
  preview?: boolean;
}) {
  // Stable array: the ?tab= reader re-runs when it changes.
  const keys = useMemo(() => section.tabs.map((t) => t.key), [section.tabs]);
  const [active, setActive, syncTab] = useQueryTab(keys, keys[0] ?? "", "expertSolSec");
  const panels = useRef<Record<string, HTMLDivElement | null>>({});
  const sectionRef = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    const onTabEvent = (e: Event) => {
      const idx = (e as CustomEvent<number>).detail;
      const targetKey = typeof idx === "number" ? keys[idx] : undefined;
      if (targetKey) setActive(targetKey);
    };
    root.addEventListener("jp-pv-tab", onTabEvent);
    return () => root.removeEventListener("jp-pv-tab", onTabEvent);
  }, [keys, setActive]);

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

  const heading = inspectable(section.componentStyles, "heading", "Heading", preview, {
    className: "text-center",
  });
  const tabsNav = inspectable(section.componentStyles, "tabsNav", "Tab List", preview, {
    className: "expLeftList",
  });

  return (
    <section ref={sectionRef} id="expertSolSec" className="expertSolSec">
      <div className="container">
        {!heading.omit && <h2 {...heading.props}>{section.heading}</h2>}
        <div className="row tabBgArea">
          <div className="col-sm-3 d-flex flex-column">
            {!tabsNav.omit && (
              <div {...tabsNav.props}>
                <ul id="tabs-nav" role="tablist">
                  {spaced(
                    section.tabs.map((tab, i) => (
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
                          data-pv-object={preview ? `tab-${i}-nav` : undefined}
                          data-pv-label={preview ? `${tab.label} Tab` : undefined}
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
            )}
          </div>
          <div className="col-sm-9">
            <div id="tabs-content" className="expDtl">
              {section.tabs.map((tab, i) => {
                const Item = tab.itemTag;
                const tabHeading = inspectable(
                  section.componentStyles,
                  `tab-${i}-heading`,
                  `Tab ${i + 1} Heading`,
                  preview,
                );
                const tabText = inspectable(
                  section.componentStyles,
                  `tab-${i}-text`,
                  `Tab ${i + 1} Copy`,
                  preview,
                );
                const tabItems = inspectable(
                  section.componentStyles,
                  `tab-${i}-items`,
                  `Tab ${i + 1} List`,
                  preview,
                );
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
                    {!tabHeading.omit && (
                      <h2 {...tabHeading.props}>
                        <Lines text={tab.heading} />
                      </h2>
                    )}
                    {"\n"}
                    {!tabText.omit && <p {...tabText.props}>{tab.text}</p>}
                    {"\n"}
                    {!tabItems.omit && (
                      <ul {...tabItems.props}>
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
                    )}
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
