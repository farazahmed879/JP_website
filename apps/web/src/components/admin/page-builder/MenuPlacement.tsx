"use client";

import { type NavPlacement, type Navigation, findNavEntry, navEntries } from "@jp/schemas";
import { serviceGroupEntries } from "@jp/schemas/service-group";
import { useId } from "react";
import { cx } from "@/lib/cx";
import { useApi } from "../api";
import { Loading, Notice } from "../ui";

/**
 * "Add to menus" step of the New page flow: pick where the page is linked (header menu, Services
 * or Products mega-menu, footer lists) and where in each. Every choice shows a small picture of
 * that menu with the new link in place. A menu that already has an entry with the page's name
 * starts ticked, to link that entry instead of adding a second one. "No menu link" creates the page
 * without linking it anywhere. The links are added when the page is first published.
 */

export type PlacementArea = NavPlacement["area"];

/** The form state: one entry per area, kept even when unticked so choices survive toggling. */
export type PlacementState = Record<
  PlacementArea,
  {
    on: boolean;
    at: number;
    summary: string;
    /** Link this entry, already in the menu (in column/list `at`), instead of adding a new one. */
    existing?: string;
  }
>;

/** Nothing ticked, except the menus that already have an entry called `label`. */
export function initialPlacements(
  summary: string,
  label: string,
  nav: Navigation | undefined,
): PlacementState {
  const off = { on: false, at: 0, summary: "" };
  const state: PlacementState = {
    mainNav: { ...off, at: -1 }, // -1 = default: before the last item (the "Get In Touch" button)
    servicesMenu: off,
    productsMenu: { ...off, summary },
    footerServices: off,
    footerProducts: off,
    footerCompany: off,
  };
  if (!nav) return state;
  for (const area of Object.keys(state) as PlacementArea[]) {
    const entry = findNavEntry(nav, area, label);
    if (entry) state[area] = { ...state[area], on: true, at: entry.at, existing: entry.label };
  }
  return state;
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
    const existing = s.existing;
    switch (area) {
      case "mainNav":
        out.push({ area, label, existing, index: s.at < 0 ? mainDefault : s.at });
        break;
      case "servicesMenu":
      case "footerServices":
        out.push({ area, label, existing, group: s.at });
        break;
      case "productsMenu":
        out.push({ area, label, existing, column: s.at, summary: s.summary.trim() });
        break;
      case "footerProducts":
      case "footerCompany":
        out.push({ area, label, existing, list: s.at });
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
  existing,
  label,
  nav,
}: {
  area: PlacementArea;
  at: number;
  /** The entry being linked, highlighted where it is; none = a new link is added. */
  existing?: string;
  label: string;
  nav: Navigation;
}) {
  const fresh = (
    <span className="adm-mp__new" key="new">
      {label || "New page"}
    </span>
  );
  const linked = existing && (
    <span className="adm-mp__new" key="linked">
      {existing}
    </span>
  );
  switch (area) {
    case "mainNav": {
      const items = nav.mainNav.map((m, i) =>
        linked && i === at ? (
          linked
        ) : (
          <span key={m.label} className={cx("adm-mp__navitem", m.popup && "is-button")}>
            {m.label}
            {m.megaMenu && " ▾"}
          </span>
        ),
      );
      if (!linked) items.splice(at < 0 ? Math.max(0, items.length - 1) : at, 0, fresh);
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
          {groups.map((g, i) => {
            const target = i === at;
            const onHeading = target && existing === g.title;
            const entries = serviceGroupEntries(g);
            const isLinked = (e: { label: string }) => target && !onHeading && e.label === existing;
            // The first few, and always the one being linked.
            const shown = entries.filter((e, n) => n < 3 || isLinked(e));
            return (
              <div key={g.title} className={cx("adm-mp__col", target && "is-target")}>
                {onHeading ? linked : <strong>{g.title}</strong>}
                {shown.map((e) => (isLinked(e) ? linked : <span key={e.label}>{e.label}</span>))}
                {entries.length > shown.length && (
                  <span className="adm-mp__more">+{entries.length - shown.length} more</span>
                )}
                {target && !linked && fresh}
              </div>
            );
          })}
        </div>
      );
    }
    case "productsMenu":
      return (
        <div className="adm-mp__cols">
          {nav.productsMenu.map((col, i) => (
            <div key={i} className={cx("adm-mp__col", i === at && "is-target")}>
              {col
                .filter((p) => !p.hidden || (i === at && p.title === existing))
                .map((p) =>
                  i === at && p.title === existing ? (
                    linked
                  ) : (
                    <span key={p.title} className="adm-mp__card">
                      <strong>{p.title}</strong>
                    </span>
                  ),
                )}
              {i === at && !linked && fresh}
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
              {list.map((l) =>
                i === at && l.label === existing ? linked : <span key={l.label}>{l.label}</span>,
              )}
              {i === at && !linked && fresh}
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
  const entries = navEntries(nav, option.area);
  const unavailable = positions.length === 0;
  const linkedIndex =
    value.existing === undefined
      ? -1
      : entries.findIndex((e) => e.label === value.existing && e.at === value.at);
  const linkedEntry = entries[linkedIndex];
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
              value={linkedEntry ? `existing:${linkedIndex}` : `new:${at}`}
              onChange={(e) => {
                const [kind, n] = e.target.value.split(":");
                const entry = kind === "existing" ? entries[Number(n)] : undefined;
                onChange({
                  ...value,
                  at: entry ? entry.at : Number(n),
                  existing: entry?.label,
                });
              }}
            >
              <optgroup label="Add a new link">
                {positions.map(([v, text]) => (
                  <option key={v} value={`new:${v}`}>
                    {text}
                  </option>
                ))}
              </optgroup>
              {entries.length > 0 && (
                <optgroup label="Link an entry already in this menu">
                  {entries.map((entry, i) => (
                    <option key={i} value={`existing:${i}`}>
                      {entry.label}
                      {entry.heading && " (column heading)"}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            {linkedEntry && (
              <small className="adm-hint">
                “{linkedEntry.label}” is already in this menu. It will open the new page
                {linkedEntry.href ? ` instead of ${linkedEntry.href}` : ""}.
              </small>
            )}
          </div>
          {option.area === "productsMenu" && !linkedEntry && (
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
          <Preview
            area={option.area}
            at={at}
            existing={linkedEntry?.label}
            label={label}
            nav={nav}
          />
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
  noLinks,
  onNoLinksChange,
  nav,
  error,
}: {
  label: string;
  onLabelChange: (label: string) => void;
  value: PlacementState;
  onChange: (next: PlacementState) => void;
  /** "No menu link" is ticked. */
  noLinks: boolean;
  onNoLinksChange: (noLinks: boolean) => void;
  nav: Navigation | undefined;
  error: string | null | undefined;
}) {
  const labelId = useId();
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
          disabled={noLinks}
          onChange={(e) => onLabelChange(e.target.value)}
        />
        <small className="adm-hint">
          {noLinks
            ? "The page will not be linked in any menu."
            : chosen === 0
              ? "Tick where the page should be linked, or choose “No menu link”."
              : `Linked in ${chosen} place${chosen > 1 ? "s" : ""}.`}{" "}
          {!noLinks && "Links appear when you first publish the page. "}
          You can change this any time under Menus &amp; footer.
        </small>
      </div>
      <div className={cx("adm-mp__opt", noLinks && "is-on")}>
        <label className="adm-mp__head">
          <input
            type="checkbox"
            checked={noLinks}
            onChange={(e) => onNoLinksChange(e.target.checked)}
          />
          <span>
            <strong>No menu link</strong>
            <small>
              Create the page without showing it in the header or footer. Visitors can still open it
              by its address once it is published.
            </small>
          </span>
        </label>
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
