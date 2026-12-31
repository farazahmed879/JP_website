"use client";

import {
  Fragment,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type Ref,
} from "react";
import { cx } from "@/lib/cx";

const GAP = 6; // between the field and its list
const EDGE = 8; // kept free at the edges of the screen
const MAX_HEIGHT = 320;
const MIN_HEIGHT = 160; // with less room than this beside the field, the list may cover it
const MAX_WIDTH = 380; // a list wider than its field stops here

export type SelectOption<T extends string = string> = {
  value: T;
  label: string;
  /** Heading above the options; options with the same one stand together. */
  group?: string;
};

type SelectProps<T extends string> = {
  /** A list of values lets the user choose several: the list then stays open while choosing. */
  value: string | readonly string[];
  options: readonly SelectOption<T>[];
  /** The option pressed; with several values, to be added or taken away. */
  onChange: (value: T) => void;
  /** Shown while no option has the value. */
  placeholder?: string;
  id?: string;
  className?: string;
  /** Added to the list, for the place's own style. */
  listClassName?: string;
  /** The list lines up with this ancestor of the button instead of the button itself. */
  anchor?: string;
  /** Let the list be wider than the field, for options longer than it. */
  wide?: boolean;
  disabled?: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
  "aria-label"?: string;
  "aria-required"?: boolean;
  "aria-invalid"?: boolean;
};

/**
 * Dropdown in our own style, instead of the browser's <select>: a button with a list.
 * Mouse, touch and keyboard (arrows, Home/End, typing to find, Enter, Esc) work as in a <select>.
 * The list is a popover: it is drawn above everything, so a scrolling panel or popup can't cut it off.
 * Styles: styles/dropdown.css.
 */
export function Select<T extends string>({
  value,
  options,
  onChange,
  placeholder = "",
  id,
  className,
  listClassName,
  anchor,
  wide = false,
  disabled,
  buttonRef,
  ...aria
}: SelectProps<T>) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLSpanElement>(null);
  const list = useRef<HTMLSpanElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const several = typeof value !== "string";
  const isChosen = (o: SelectOption<T>) => (several ? value.includes(o.value) : o.value === value);
  const chosen = options.findIndex(isChosen);
  const labels = options.filter(isChosen).map((o) => o.label);
  const text =
    labels.length > 2
      ? `${labels.slice(0, 2).join(", ")} +${labels.length - 2} more`
      : labels.join(", ");
  const button = () => root.current?.querySelector<HTMLElement>("[role=combobox]");

  const scrollTo = (index: number) => {
    const el = list.current;
    const option = el?.querySelectorAll<HTMLElement>("[role=option]")[index];
    if (!el || !option) return;
    const top = option.offsetTop;
    if (top < el.scrollTop) el.scrollTop = index === 0 ? 0 : top - 6;
    else if (top + option.offsetHeight > el.scrollTop + el.clientHeight)
      el.scrollTop = top + option.offsetHeight - el.clientHeight + 6;
  };

  // Place the list under its field (above it when there is more room), and keep it there.
  useLayoutEffect(() => {
    const el = list.current;
    const holder = root.current;
    const field = (anchor && holder?.closest(anchor)) || holder;
    if (!open || !el || !field) return;
    el.showPopover?.();
    const place = () => {
      const box = field.getBoundingClientRect();
      const { clientWidth, clientHeight } = document.documentElement;
      el.style.minWidth = `${box.width}px`;
      el.style.maxWidth = `${wide ? Math.max(box.width, Math.min(MAX_WIDTH, clientWidth - 2 * EDGE)) : box.width}px`;
      const below = clientHeight - box.bottom - GAP - EDGE;
      const above = box.top - GAP - EDGE;
      const wanted = Math.min(el.scrollHeight + 2, MAX_HEIGHT, clientHeight - 2 * EDGE);
      const up = below < Math.min(wanted, MIN_HEIGHT) && above > below;
      const height = Math.min(wanted, Math.max(up ? above : below, MIN_HEIGHT));
      const top = up ? box.top - GAP - height : box.bottom + GAP;
      const left = Math.min(box.left, clientWidth - EDGE - el.offsetWidth);
      el.style.maxHeight = `${height}px`;
      el.style.left = `${wide ? Math.max(EDGE, left) : box.left}px`;
      el.style.top = `${Math.max(EDGE, Math.min(top, clientHeight - EDGE - height))}px`;
    };
    place();
    const onScroll = (e: Event) => {
      if (e.target !== el) place();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!holder?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("resize", place);
    document.addEventListener("scroll", onScroll, true);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("resize", place);
      document.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, anchor, wide]);

  const show = () => {
    setActive(chosen);
    setOpen(true);
    requestAnimationFrame(() => scrollTo(chosen));
  };
  const move = (index: number) => {
    const next = Math.max(0, Math.min(options.length - 1, index));
    setActive(next);
    scrollTo(next);
  };
  const choose = (index: number) => {
    const option = options[index];
    button()?.focus({ preventScroll: true });
    if (several) {
      if (option) onChange(option.value);
      return;
    }
    setOpen(false);
    if (option && option.value !== value) onChange(option.value);
  };
  /** Typing jumps to the next option starting with those letters. */
  const typeahead = (key: string) => {
    const now = Date.now();
    const text = (now - typed.current.at > 700 ? "" : typed.current.text) + key.toLowerCase();
    typed.current = { text, at: now };
    const from = text.length === 1 ? active + 1 : Math.max(active, 0);
    const order = options.map((_, i) => (from + i) % options.length);
    const found = order.find((i) => options[i]?.label.toLowerCase().startsWith(text));
    if (found !== undefined) move(found);
  };

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!open) {
      if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) return;
      e.preventDefault();
      return show();
    }
    if (e.key === "Tab") return setOpen(false);
    const typing = Date.now() - typed.current.at < 700;
    if (e.key === "Escape") setOpen(false);
    else if (e.key === "ArrowDown") move(active + 1);
    else if (e.key === "ArrowUp") move(active - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(options.length - 1);
    else if (e.key === "PageDown") move(active + 6);
    else if (e.key === "PageUp") move(active - 6);
    else if (e.key === "Enter" || (e.key === " " && !typing)) {
      if (active >= 0) choose(active);
      else setOpen(false);
    } else if (e.key.length === 1) typeahead(e.key);
    else return;
    e.preventDefault();
    // The key was for the list only: Esc must not close the window around it, nor letters run shortcuts.
    e.nativeEvent.stopImmediatePropagation();
  };

  return (
    <span ref={root} className="jp-dropdown__root">
      <button
        ref={buttonRef}
        id={id}
        type="button"
        role="combobox"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        {...aria}
        className={cx("jp-dropdown", chosen >= 0 && "is-chosen", className)}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      >
        <span className="jp-dropdown__text">{chosen >= 0 ? text : placeholder}</span>
      </button>
      {open && (
        <span
          ref={list}
          id={listId}
          role="listbox"
          aria-label={aria["aria-label"] ?? "Options"}
          aria-multiselectable={several || undefined}
          className={cx("jp-dropdown__list", listClassName)}
          popover="manual"
          onMouseDown={(e) => e.preventDefault()} // the button keeps the focus
          onClick={(e) => e.preventDefault()} // inside a <label>, a click would press the button again
        >
          {options.map((o, i) => (
            <Fragment key={o.value}>
              {o.group && o.group !== options[i - 1]?.group && (
                <span role="presentation" className="jp-dropdown__group">
                  {o.group}
                </span>
              )}
              <span
                id={`${listId}-${i}`}
                role="option"
                aria-selected={isChosen(o)}
                className={cx("jp-dropdown__option", i === active && "is-active")}
                onPointerMove={() => i !== active && setActive(i)}
                onClick={() => choose(i)}
              >
                {o.label}
              </span>
            </Fragment>
          ))}
        </span>
      )}
    </span>
  );
}
