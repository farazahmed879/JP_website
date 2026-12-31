"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";

const GAP = 6; // between the field and its list
const EDGE = 8; // kept free at the edges of the screen
const MAX_HEIGHT = 320;
const MIN_HEIGHT = 160; // with less room than this beside the field, the list may cover it

type DropdownProps = {
  name: string;
  options: readonly string[];
  placeholder: string;
  className?: string;
  "aria-label": string;
  "aria-required"?: boolean;
  "aria-invalid"?: boolean;
};

/**
 * The site's own dropdown: a button with a list in the site's style, instead of the browser's.
 * A hidden <select> holds the value, so forms read, check and reset it like any other field.
 * The list is a popover: it is drawn above everything, so a scrolling popup can't cut it off.
 */
export function Dropdown({ name, options, placeholder, className, ...aria }: DropdownProps) {
  const id = useId();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const select = useRef<HTMLSelectElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLSpanElement>(null);
  const typed = useRef({ text: "", at: 0 });

  // form.reset() after a successful send empties the select; show that here too.
  useEffect(() => {
    const form = select.current?.form;
    if (!form) return;
    const onReset = () => {
      setValue("");
      setOpen(false);
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

  // Place the list under its field (above it when there is more room), and keep it there.
  useLayoutEffect(() => {
    const el = list.current;
    const anchor = button.current?.closest(".field") ?? button.current;
    if (!open || !el || !anchor) return;
    el.showPopover?.();
    const place = () => {
      const box = anchor.getBoundingClientRect();
      const screen = document.documentElement.clientHeight;
      const below = screen - box.bottom - GAP - EDGE;
      const above = box.top - GAP - EDGE;
      const wanted = Math.min(el.scrollHeight + 2, MAX_HEIGHT, screen - 2 * EDGE);
      const up = below < Math.min(wanted, MIN_HEIGHT) && above > below;
      const height = Math.min(wanted, Math.max(up ? above : below, MIN_HEIGHT));
      const top = up ? box.top - GAP - height : box.bottom + GAP;
      el.style.width = `${box.width}px`;
      el.style.left = `${box.left}px`;
      el.style.maxHeight = `${height}px`;
      el.style.top = `${Math.max(EDGE, Math.min(top, screen - EDGE - height))}px`;
    };
    place();
    const onScroll = (e: Event) => {
      if (e.target !== el) place();
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!el.contains(target) && !button.current?.contains(target)) setOpen(false);
    };
    window.addEventListener("resize", place);
    document.addEventListener("scroll", onScroll, true);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("resize", place);
      document.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const show = () => {
    setActive(options.indexOf(value));
    setOpen(true);
    requestAnimationFrame(() => scrollTo(options.indexOf(value)));
  };
  const scrollTo = (index: number) => {
    const el = list.current;
    const option = el?.children[index] as HTMLElement | undefined;
    if (!el || !option) return;
    const top = option.offsetTop;
    if (top < el.scrollTop) el.scrollTop = top - 6;
    else if (top + option.offsetHeight > el.scrollTop + el.clientHeight)
      el.scrollTop = top + option.offsetHeight - el.clientHeight + 6;
  };
  const move = (index: number) => {
    const next = Math.max(0, Math.min(options.length - 1, index));
    setActive(next);
    scrollTo(next);
  };
  const choose = (index: number) => {
    const el = select.current;
    const option = options[index];
    setOpen(false);
    button.current?.focus({ preventScroll: true });
    if (!el || option === undefined || option === value) return;
    el.value = option;
    el.dispatchEvent(new Event("change", { bubbles: true })); // the form checks the field
  };
  /** Typing jumps to the next option starting with those letters. */
  const typeahead = (key: string) => {
    const now = Date.now();
    const text = (now - typed.current.at > 700 ? "" : typed.current.text) + key.toLowerCase();
    typed.current = { text, at: now };
    const from = text.length === 1 ? active + 1 : Math.max(active, 0);
    const order = options.map((_, i) => (from + i) % options.length);
    const found = order.find((i) => options[i]?.toLowerCase().startsWith(text));
    if (found !== undefined) move(found);
  };

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    if (e.key === "Tab") return setOpen(false);
    if (e.key === "Escape") {
      e.nativeEvent.stopImmediatePropagation(); // closes the list only, not the popup around it
      return setOpen(false);
    }
    const typing = Date.now() - typed.current.at < 700;
    if (e.key === "ArrowDown") move(active + 1);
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
  };

  return (
    <>
      <select
        ref={select}
        name={name}
        className="jp-dropdown__value"
        defaultValue=""
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => setValue(e.target.value)}
      >
        <option value="" />
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <button
        ref={button}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
        {...aria}
        className={`jp-dropdown${value ? " is-chosen" : ""}${className ? ` ${className}` : ""}`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      >
        <span className="jp-dropdown__text">{value || placeholder}</span>
      </button>
      {open && (
        <span
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-label={aria["aria-label"]}
          className="jp-dropdown__list"
          popover="manual"
          onMouseDown={(e) => e.preventDefault()} // the button keeps the focus
        >
          {options.map((o, i) => (
            <span
              key={o}
              id={`${id}-${i}`}
              role="option"
              aria-selected={o === value}
              className={`jp-dropdown__option${i === active ? " is-active" : ""}`}
              onPointerMove={() => i !== active && setActive(i)}
              onClick={() => choose(i)}
            >
              {o}
            </span>
          ))}
        </span>
      )}
    </>
  );
}
