"use client";

import {
  FORM_CATEGORIES,
  normalizeSourcePage,
  type FormCategory,
  type FormSourceMeta,
} from "@jp/schemas";
import {
  Fragment,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type PopupName = "generalForm" | "partnerForm" | "JoinOurTeamForm";

/** Same trigger classes the WordPress theme used, so CMS content can open popups with plain links. */
const TRIGGERS: Record<string, PopupName> = {
  generalFormBtn: "generalForm",
  partnerFormBtn: "partnerForm",
  JoinOurTeamBtn: "JoinOurTeamForm",
};
const TRIGGER_SELECTOR = Object.keys(TRIGGERS)
  .map((c) => `.${c}`)
  .join(",");

function isFormCategory(v: string | undefined): v is FormCategory {
  return typeof v === "string" && (FORM_CATEGORIES as readonly string[]).includes(v);
}

function resolveTriggerSource(trigger: HTMLElement, popup: PopupName): FormSourceMeta {
  const path =
    typeof window !== "undefined" ? (normalizeSourcePage(window.location.pathname) ?? "/") : "/";
  const slot = trigger.dataset.formSlot;
  if (slot === "strategy-call") {
    return {
      formCategory: "strategy_call",
      formName:
        path === "/clients-and-partners"
          ? "Clients & Partners (Strategy Call)"
          : "Service Page (Strategy Call)",
    };
  }
  if (slot === "become-partner") {
    return {
      formCategory: "partnership",
      formName:
        path === "/clients-and-partners"
          ? "Clients & Partners (Become a partner)"
          : "Home Page (Become a partner)",
    };
  }

  const rawCategory = trigger.dataset.formCategory;
  const rawName = trigger.dataset.formName?.trim();
  const formCategory: FormCategory = isFormCategory(rawCategory)
    ? rawCategory
    : popup === "partnerForm"
      ? "partnership"
      : popup === "JoinOurTeamForm"
        ? "careers"
        : "general_enquiry";

  if (rawName) return { formCategory, formName: rawName };
  if (popup === "partnerForm") {
    return {
      formCategory: "partnership",
      formName:
        path === "/clients-and-partners"
          ? "Clients & Partners (Become a partner)"
          : "Home Page (Become a partner)",
    };
  }
  if (popup === "JoinOurTeamForm") {
    return { formCategory: "careers", formName: "Home Page (Join the team)" };
  }
  return { formCategory, formName: "Header (Get in Touch Form)" };
}

type PopupState = {
  active: PopupName | null;
  /** Increments on every close; use as a React key to reset form fields (the theme cleared them). */
  session: number;
  /** Email typed before opening the popup, to start its form with. */
  email: string;
  /** Form placement metadata captured from the trigger that opened the active popup. */
  formSource: FormSourceMeta | null;
  open: (name: PopupName, email?: string, source?: FormSourceMeta) => void;
  close: () => void;
};

const PopupContext = createContext<PopupState | null>(null);

export function usePopups() {
  const ctx = useContext(PopupContext);
  if (!ctx) throw new Error("usePopups must be used inside <PopupProvider>");
  return ctx;
}

export function PopupProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<PopupName | null>(null);
  const [session, setSession] = useState(0);
  const [email, setEmail] = useState("");
  const [formSource, setFormSource] = useState<FormSourceMeta | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const open = useCallback((name: PopupName, withEmail?: string, source?: FormSourceMeta) => {
    if (withEmail) {
      setEmail(withEmail);
      setSession((n) => n + 1); // a fresh form, so it starts with this email
    }
    setFormSource(source ?? null);
    opener.current = document.activeElement as HTMLElement | null;
    setActive(name);
  }, []);
  const close = useCallback(() => {
    setActive(null);
    setEmail("");
    setFormSource(null);
    setSession((n) => n + 1);
    opener.current?.focus();
  }, []);

  // Delegated click handler for trigger links anywhere on the page.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const trigger = (e.target as Element | null)?.closest<HTMLElement>(TRIGGER_SELECTOR);
      // data-popup-manual: the component opens the popup itself (after checking its own field).
      if (!trigger || "popupManual" in trigger.dataset) return;
      const name = Object.entries(TRIGGERS).find(([cls]) => trigger.classList.contains(cls))?.[1];
      if (!name) return;
      e.preventDefault();
      open(name, undefined, resolveTriggerSource(trigger, name));
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [open]);

  // Esc closes; page behind does not scroll while open.
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    document.body.classList.add("no-scroll");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("no-scroll");
    };
  }, [active, close]);

  const value = useMemo(
    () => ({ active, session, email, formSource, open, close }),
    [active, session, email, formSource, open, close],
  );
  return <PopupContext.Provider value={value}>{children}</PopupContext.Provider>;
}

export function FormOverlay() {
  const { active, close } = usePopups();
  return (
    <div className={`formOverlay${active ? " active" : ""}`} onClick={close} aria-hidden="true" />
  );
}

type FormPopupProps = { name: PopupName; label: string; children: ReactNode };

export function FormPopup({ name, label, children }: FormPopupProps) {
  const { active, session, close } = usePopups();
  const isOpen = active === name;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    // Wait for the theme's slide-in transition to start, then focus the first field. On touch screens
    // that would open the keyboard over the form, so the close button gets the focus instead.
    const target = window.matchMedia("(pointer: coarse)").matches
      ? ".formClose"
      : "input, select, textarea";
    const id = window.setTimeout(
      () => ref.current?.querySelector<HTMLElement>(target)?.focus({ preventScroll: true }),
      50,
    );
    return () => window.clearTimeout(id);
  }, [isOpen]);

  return (
    <div
      ref={ref}
      id={name}
      className={`generalPopupForm${isOpen ? " active" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      aria-hidden={!isOpen}
      inert={!isOpen}
    >
      <a
        href="#"
        role="button"
        className="formClose"
        aria-label="Close"
        // Keep the focus where it is: leaving a field can add an error message, which moves this
        // button away before the tap counts as a click.
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.preventDefault();
          close();
        }}
      >
        x
      </a>
      {/* Keyed fragment: remounts the form on each open (fields reset) without adding a DOM node. */}
      <Fragment key={session}>{children}</Fragment>
    </div>
  );
}
