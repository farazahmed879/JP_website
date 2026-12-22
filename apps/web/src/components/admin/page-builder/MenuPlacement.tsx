"use client";

import type { NavPlacement, Navigation } from "@jp/schemas";
import { useId } from "react";
import { cx } from "@/lib/cx";
import { useApi } from "../api";
import { Loading, Notice } from "../ui";

/**
 * "Add to menus" step of the New page flow: pick where the page is linked (header menu, Services
 * or Products mega-menu, footer lists) and where in each. Every choice shows a small picture of
 * that menu with the new link in place. The links are added when the page is first published.
 */

export type PlacementArea = NavPlacement["area"];

/** The form state: one entry per area, kept even when unticked so choices survive toggling. */
export type PlacementState = Record<PlacementArea, { on: boolean; at: number; summary: string }>;

export function initialPlacements(summary: string): PlacementState {
  const off = { on: false, at: 0, summary: "" };
  return {
    mainNav: { ...off, at: -1 }, // -1 = default: before the last item (the "Get In Touch" button)
    servicesMenu: off,
    productsMenu: { ...off, summary },
    footerServices: off,
    footerProducts: off,
    footerCompany: off,
  };
}

/** The chosen placements, ready for the API (needs the menus to resolve default positions). */
export function toPlacements(
  state: PlacementState,
  label: string,
  nav: Navigation | undefined,
): NavPlacement[] {
  const out: NavPlacement[] = [];
  const mainDefault = Math.max(0, (nav?.mainNav.length ?? 1) - 1);
  for (const area of Object.keys(state) as PlacementArea[]) {
    const s = state[area];
    if (!s.on) continue;
    switch (area) {
      case "mainNav":
        out.push({ area, label, index: s.at < 0 ? mainDefault : s.at });
        break;
      case "servicesMenu":
      case "footerServices":
        out.push({ area, label, group: s.at });
        break;
      case "productsMenu":
        out.push({ area, label, column: s.at, summary: s.summary.trim() });
        break;
      case "footerProducts":
      case "footerCompany":
        out.push({ area, label, list: s.at });
        break;
    }
  }
  return out;
}

/** Shared by the modal: the menus, loaded once. */
export function useNavigation() {
  return useApi<{ navigation: Navigation }>("/admin/settings/navigation");
}

type Option = {
  area: PlacementArea;
  title: string;
  hint: string;
  /** Choices for "where in it", as [value, label]. */
  positions: (nav: Navigation) => [number, string][];
  positionLabel: string;
};

const listName = (links: { label: string }[], i: number) =>
  `List ${i + 1}${links.length ? ` (${links.map((l) => l.label).join(", ")})` : " (empty)"}`;

const HEADER_OPTIONS: Option[] = [
  {
    area: "mainNav",
    title: "Main menu",
    hint: "A link in the top bar of every page.",
    positionLabel: "Position",
    positions: (nav) => [
      ...nav.mainNav.map((m, i): [number, string] => [i, `Before “${m.label}”`]),
      [nav.mainNav.length, "At the end"],
    ],
  },
  {
    area: "servicesMenu",
    title: "Services menu",
    hint: "Listed under a column of the Services drop-down.",
    positionLabel: "Column",
    positions: (nav) => nav.servicesMenu.map((g, i): [number, string] => [i, g.title]),
  },
  {
    area: "productsMenu",
    title: "Products menu",
    hint: "A card with a short summary in the Products drop-down.",
    positionLabel: "Column",
    positions: (nav) =>
      nav.productsMenu.map((col, i): [number, string] => {
        const shown = col.filter((p) => !p.hidden).map((p) => p.title);
        return [i, `Column ${i + 1}${shown.length ? ` (${shown.join(", ")})` : ""}`];
      }),
  },
];

const FOOTER_OPTIONS: Option[] = [
  {
    area: "footerServices",
    title: "Footer: services",
    hint: "Under one of the services columns.",
    positionLabel: "Column",
    positions: (nav) => nav.footer.serviceGroups.map((g, i): [number, string] => [i, g.title]),
  },
  {
    area: "footerProducts",
    title: "Footer: Products",
    hint: "In the Products links.",
    positionLabel: "List",
    positions: (nav) =>
      nav.footer.productLists.map((l, i): [number, string] => [i, listName(l, i)]),
  },
  {
    area: "footerCompany",
    title: "Footer: Our Company",
    hint: "In the Our Company links.",
    positionLabel: "List",
    positions: (nav) =>
      nav.footer.companyLists.map((l, i): [number, string] => [i, listName(l, i)]),
  },
];

/** The menu as it will look, the new link highlighted. */
function Preview({
  area,
  at,
  label,
  nav,
}: {
  area: PlacementArea;
  at: number;
  label: string;
  nav: Navigation;
}) {
  const fresh = (
    <span className="adm-mp__new" key="new">
      {label || "New page"}
    </span>
  );
  switch (area) {
    case "mainNav": {
      const items = nav.mainNav.map((m) => (
        <span key={m.label} className={cx("adm-mp__navitem", m.popup && "is-button")}>
          {m.label}
          {m.megaMenu && " ▾"}
        </span>
      ));
      items.splice(at < 0 ? Math.max(0, items.length - 1) : at, 0, fresh);
      return (
        <div className="adm-mp__bar">
          <span className="adm-mp__logo">JP</span>
          {items}
        </div>
      );
    }
    case "servicesMenu":
    case "footerServices": {
      const groups = area === "servicesMenu" ? nav.servicesMenu : nav.footer.serviceGroups;
      return (
        <div className={cx("adm-mp__cols", area === "footerServices" && "is-dark")}>
          {groups.map((g, i) => (
            <div key={g.title} className={cx("adm-mp__col", i === at && "is-target")}>
              <strong>{g.title}</strong>
              {g.items.slice(0, 3).map((t) => (
                <span key={t}>{t}</span>
              ))}
              {g.items.length > 3 && (
                <span className="adm-mp__more">+{g.items.length - 3} more</span>
              )}
              {g.links?.map((l) => (
                <span key={l.href}>{l.label}</span>
              ))}
              {i === at && fresh}
            </div>
          ))}
        </div>
      );
    }
    case "productsMenu":
      return (
        <div className="adm-mp__cols">
          {nav.productsMenu.map((col, i) => (
            <div key={i} className={cx("adm-mp__col", i === at && "is-target")}>
              {col
                .filter((p) => !p.hidden)
                .map((p) => (
                  <span key={p.title} className="adm-mp__card">
                    <strong>{p.title}</strong>
                  </span>
                ))}
              {i === at && fresh}
            </div>
          ))}
        </div>
      );
    case "footerProducts":
    case "footerCompany": {
      const lists = area === "footerProducts" ? nav.footer.productLists : nav.footer.companyLists;
      return (
        <div className="adm-mp__cols is-dark">
          {lists.map((list, i) => (
            <div key={i} className={cx("adm-mp__col", i === at && "is-target")}>
              {list.map((l) => (
                <span key={l.href}>{l.label}</span>
              ))}
              {i === at && fresh}
            </div>
          ))}
        </div>
      );
    }
  }
}

function OptionCard({
  option,
  nav,
  value,
  label,
  onChange,
}: {
  option: Option;
  nav: Navigation;
  value: PlacementState[PlacementArea];
  label: string;
  onChange: (next: PlacementState[PlacementArea]) => void;
}) {
  const selectId = useId();
  const summaryId = useId();
  const positions = option.positions(nav);
  const unavailable = positions.length === 0;
  const at =
    option.area === "mainNav" && value.at < 0 ? Math.max(0, nav.mainNav.length - 1) : value.at;

  return (
    <div className={cx("adm-mp__opt", value.on && "is-on", unavailable && "is-disabled")}>
      <label className="adm-mp__head">
        <input
          type="checkbox"
          checked={value.on}
          disabled={unavailable}
          onChange={(e) => onChange({ ...value, on: e.target.checked })}
        />
        <span>
          <strong>{option.title}</strong>
          <small>{unavailable ? "Not available: this menu is empty." : option.hint}</small>
        </span>
      </label>
      {value.on && (
        <div className="adm-mp__body">
          <div className="adm-mp__field">
            <label htmlFor={selectId}>{option.positionLabel}</label>
            <select
              id={selectId}
              className="adm-input"
              value={at}
              onChange={(e) => onChange({ ...value, at: Number(e.target.value) })}
            >
              {positions.map(([v, text]) => (
                <option key={v} value={v}>
                  {text}
                </option>
              ))}
            </select>
          </div>
          {option.area === "productsMenu" && (
            <div className="adm-mp__field">
              <label htmlFor={summaryId}>Card summary</label>
              <textarea
                id={summaryId}
                className="adm-input"
                rows={2}
                maxLength={300}
                value={value.summary}
                onChange={(e) => onChange({ ...value, summary: e.target.value })}
              />
            </div>
          )}
          <Preview area={option.area} at={at} label={label} nav={nav} />
        </div>
      )}
    </div>
  );
}

export function MenuPlacementPicker({
  label,
  onLabelChange,
  value,
  onChange,
}: {
  label: string;
  onLabelChange: (label: string) => void;
  value: PlacementState;
  onChange: (next: PlacementState) => void;
}) {
  const labelId = useId();
  const { data, error } = useNavigation();
  const nav = data?.navigation;
  const chosen = Object.values(value).filter((v) => v.on).length;

  const card = (option: Option) =>
    nav && (
      <OptionCard
        key={option.area}
        option={option}
        nav={nav}
        value={value[option.area]}
        label={label}
        onChange={(next) => onChange({ ...value, [option.area]: next })}
      />
    );

  return (
    <div className="adm-mp">
      <div className="adm-field adm-mp__label">
        <label htmlFor={labelId}>Link text</label>
        <input
          id={labelId}
          className="adm-input"
          value={label}
          maxLength={80}
          onChange={(e) => onLabelChange(e.target.value)}
        />
        <small className="adm-hint">
          {chosen === 0
            ? "Optional: tick where the page should be linked, or skip and link it later."
            : `Linked in ${chosen} place${chosen > 1 ? "s" : ""}.`}{" "}
          Links appear when you first publish the page; change them any time under Menus &amp;
          footer.
        </small>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      {!nav ? (
        !error && <Loading shape="form" />
      ) : (
        <div className="adm-mp__groups">
          <section>
            <h3>Header</h3>
            {HEADER_OPTIONS.map(card)}
          </section>
          <section>
            <h3>Footer</h3>
            {FOOTER_OPTIONS.map(card)}
          </section>
        </div>
      )}
    </div>
  );
}
