"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { cx } from "@/lib/cx";

/** Small building blocks shared by the admin screens (styles in styles/admin.css). */

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="adm-pagehead">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="adm-actions">{actions}</div>}
    </header>
  );
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md";
  busy?: boolean;
};

export function Button({
  variant = "secondary",
  size = "md",
  busy,
  className,
  disabled,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx("adm-btn", `adm-btn--${variant}`, size === "sm" && "adm-btn--sm", className)}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
  htmlFor,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className={cx("adm-field", error && "adm-field--error")}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && !error && <small className="adm-hint">{hint}</small>}
      {error && (
        <small className="adm-error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}

/** <input> with its label; `onValue` gets the string value. */
export function TextInput({
  label,
  hint,
  error,
  value,
  onValue,
  ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  value: string;
  onValue: (value: string) => void;
}) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <input
        id={id}
        className="adm-input"
        value={value}
        onChange={(e) => onValue(e.target.value)}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
    </Field>
  );
}

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "green" | "amber" | "red" | "blue";
  children: React.ReactNode;
}) {
  return <span className={`adm-badge adm-badge--${tone}`}>{children}</span>;
}

export function Notice({
  tone = "info",
  children,
}: {
  tone?: "info" | "error" | "success" | "warning";
  children: React.ReactNode;
}) {
  return (
    <div className={`adm-notice adm-notice--${tone}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </div>
  );
}

/** Varied but fixed widths, so skeleton lines look like text without changing between renders. */
const WIDTHS = [72, 48, 86, 60, 38, 78, 54, 66, 44, 82];
const w = (i: number) => `${WIDTHS[i % WIDTHS.length]}%`;

function Bar({ width, className }: { width?: string; className?: string }) {
  return <span className={cx("adm-skel__bar", className)} style={{ width }} />;
}

export type SkeletonShape = "table" | "list" | "grid" | "stats" | "form" | "editor";

function SkeletonBody({ shape, rows }: { shape: SkeletonShape; rows: number }) {
  const n = Array.from({ length: rows }, (_, i) => i);
  switch (shape) {
    case "table":
      return (
        <div className="adm-skel__table">
          <div className="adm-skel__row adm-skel__row--head">
            {[0, 1, 2, 3].map((c) => (
              <Bar key={c} width="40%" />
            ))}
          </div>
          {n.map((r) => (
            <div key={r} className="adm-skel__row">
              {[0, 1, 2, 3].map((c) => (
                <Bar key={c} width={w(r + c * 3)} />
              ))}
            </div>
          ))}
        </div>
      );
    case "list":
      return (
        <div className="adm-skel__list">
          {n.map((r) => (
            <div key={r} className="adm-skel__item">
              <span className="adm-skel__box adm-skel__thumb" />
              <div className="adm-skel__lines">
                <Bar width={w(r)} />
                <Bar width={w(r + 4)} className="adm-skel__bar--thin" />
              </div>
            </div>
          ))}
        </div>
      );
    case "grid":
      return (
        <div className="adm-skel__grid">
          {n.map((r) => (
            <div key={r} className="adm-skel__card">
              <span className="adm-skel__box adm-skel__thumb" />
              <div className="adm-skel__lines">
                <Bar width={w(r)} />
                <Bar width={w(r + 3)} className="adm-skel__bar--thin" />
                <Bar width={w(r + 6)} className="adm-skel__bar--thin" />
              </div>
            </div>
          ))}
        </div>
      );
    case "stats":
      return (
        <>
          <div className="adm-skel__stats">
            {[0, 1, 2, 3].map((r) => (
              <div key={r} className="adm-skel__stat">
                <Bar width="30%" className="adm-skel__bar--big" />
                <Bar width={w(r + 2)} className="adm-skel__bar--thin" />
              </div>
            ))}
          </div>
          <div className="adm-skel__cols">
            {[0, 1].map((c) => (
              <div key={c} className="adm-skel__panel">
                <Bar width="35%" />
                {n.map((r) => (
                  <Bar key={r} width={w(r + c * 5)} className="adm-skel__bar--thin" />
                ))}
              </div>
            ))}
          </div>
        </>
      );
    case "form":
      return (
        <div className="adm-skel__form">
          {n.map((r) => (
            <div key={r} className="adm-skel__field">
              <Bar width={`${18 + ((r * 7) % 20)}%`} className="adm-skel__bar--thin" />
              <span className="adm-skel__box adm-skel__input" />
            </div>
          ))}
        </div>
      );
    case "editor":
      return (
        <div className="adm-skel__editor">
          <div className="adm-skel__head">
            <div className="adm-skel__lines">
              <Bar width="12%" className="adm-skel__bar--thin" />
              <Bar width="24%" className="adm-skel__bar--big" />
            </div>
            <div className="adm-skel__buttons">
              {[0, 1, 2, 3].map((b) => (
                <span key={b} className="adm-skel__box adm-skel__button" />
              ))}
            </div>
          </div>
          <div className="adm-skel__body">
            <div className="adm-skel__panel">
              {n.map((r) => (
                <div key={r} className="adm-skel__lines adm-skel__outline">
                  <Bar width={w(r)} />
                  <Bar width={w(r + 5)} className="adm-skel__bar--thin" />
                </div>
              ))}
            </div>
            <div className="adm-skel__panel">
              <SkeletonBody shape="form" rows={5} />
            </div>
          </div>
        </div>
      );
  }
}

/**
 * Placeholder shaped like the content that is loading (a table, a list, cards, a form or the page
 * editor), with a soft shimmer. Screen readers hear the label instead.
 */
export function Loading({
  shape = "list",
  rows,
  label = "Loading…",
}: {
  shape?: SkeletonShape;
  rows?: number;
  label?: string;
}) {
  const count = rows ?? { table: 6, list: 5, grid: 9, stats: 4, form: 5, editor: 8 }[shape];
  return (
    <div className="adm-skel" role="status" aria-busy="true">
      <span className="adm-visually-hidden">{label}</span>
      <div aria-hidden="true">
        <SkeletonBody shape={shape} rows={count} />
      </div>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="adm-empty">{children}</div>;
}

/** Native <dialog>: focus trap, Esc to close and backdrop for free. */
export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  wide,
  size,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
  /** "xl": nearly full screen, for galleries. `wide` is the same as size "wide". */
  size?: "wide" | "xl";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={cx(
        "adm-modal",
        (wide || size === "wide") && "adm-modal--wide",
        size === "xl" && "adm-modal--xl",
      )}
      // React passes a nested dialog's close event up the tree: react only to our own.
      onClose={(e) => e.target === ref.current && onClose()}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={title}
    >
      {open && (
        <div className="adm-modal__inner">
          <header>
            <h2>{title}</h2>
            <button type="button" className="adm-iconbtn" onClick={onClose} aria-label="Close">
              ×
            </button>
          </header>
          <div className="adm-modal__body">{children}</div>
          {footer && <footer>{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}

export function Pagination({
  page,
  limit,
  total,
  onPage,
}: {
  page: number;
  limit: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  return (
    <nav className="adm-pagination" aria-label="Pages">
      <Button size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        ← Previous
      </Button>
      <span>
        Page {page} of {pages}
      </span>
      <Button size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next →
      </Button>
    </nav>
  );
}

// ---------- toasts ----------

type Toast = { id: number; tone: "success" | "error"; text: string };
const ToastContext = createContext<(tone: Toast["tone"], text: string) => void>(() => {});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(0);
  const push = useCallback((tone: Toast["tone"], text: string) => {
    const id = ++next.current;
    setToasts((t) => [...t, { id, tone, text }]);
    setTimeout(
      () => setToasts((t) => t.filter((x) => x.id !== id)),
      tone === "error" ? 7000 : 3500,
    );
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="adm-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`adm-toast adm-toast--${t.tone}`}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// ---------- confirm & prompt dialogs ----------

/**
 * In-app replacements for window.confirm / window.prompt, shown as the admin's own modal.
 * `await confirmDialog({...})` resolves true (confirmed) or false; `await promptDialog({...})`
 * resolves the text entered, or null when cancelled. Plain functions, so they work outside
 * components too; <DialogHost /> (mounted once in the admin shell) shows them, one at a time.
 */
export type ConfirmOptions = {
  title: string;
  /** Explanation under the title. Line breaks are kept. */
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" for actions that delete or throw work away. */
  tone?: "primary" | "danger";
};

export type PromptOptions = ConfirmOptions & {
  label?: string;
  defaultValue?: string;
  placeholder?: string;
  /** Refuse an empty answer (default true). */
  required?: boolean;
};

type DialogRequest =
  | ({ id: number; kind: "confirm"; resolve: (ok: boolean) => void } & ConfirmOptions)
  | ({ id: number; kind: "prompt"; resolve: (value: string | null) => void } & PromptOptions);

let showDialog: ((request: DialogRequest) => void) | null = null;
let dialogIds = 0;

export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  if (!showDialog) {
    // No host mounted (should not happen in the admin): fall back to the browser's dialog.
    const text = options.message ? `${options.title}\n\n${options.message}` : options.title;
    return Promise.resolve(window.confirm(text));
  }
  const open = showDialog;
  return new Promise((resolve) => open({ id: ++dialogIds, kind: "confirm", resolve, ...options }));
}

export function promptDialog(options: PromptOptions): Promise<string | null> {
  if (!showDialog) {
    return Promise.resolve(window.prompt(options.title, options.defaultValue ?? ""));
  }
  const open = showDialog;
  return new Promise((resolve) => open({ id: ++dialogIds, kind: "prompt", resolve, ...options }));
}

export function DialogHost() {
  const [queue, setQueue] = useState<DialogRequest[]>([]);
  useEffect(() => {
    showDialog = (request) => setQueue((q) => [...q, request]);
    return () => {
      showDialog = null;
    };
  }, []);
  const current = queue[0];
  if (!current) return null;
  return (
    <DialogView
      key={current.id}
      request={current}
      onDone={() => setQueue((q) => q.filter((r) => r.id !== current.id))}
    />
  );
}

function DialogView({ request, onDone }: { request: DialogRequest; onDone: () => void }) {
  const inputId = useId();
  const [value, setValue] = useState(request.kind === "prompt" ? (request.defaultValue ?? "") : "");
  const settled = useRef(false);

  const finish = (confirmed: boolean) => {
    if (settled.current) return; // closing the <dialog> fires onClose again
    settled.current = true;
    if (request.kind === "confirm") request.resolve(confirmed);
    else request.resolve(confirmed ? value.trim() : null);
    onDone();
  };

  const isPrompt = request.kind === "prompt";
  const blocked = isPrompt && request.required !== false && !value.trim();
  const formId = `${inputId}-form`;

  return (
    <Modal
      open
      title={request.title}
      onClose={() => finish(false)}
      footer={
        <>
          <Button variant="ghost" onClick={() => finish(false)}>
            {request.cancelLabel ?? "Cancel"}
          </Button>
          <Button
            variant={request.tone === "danger" ? "danger" : "primary"}
            className="adm-dialog__confirm"
            type={isPrompt ? "submit" : "button"}
            form={isPrompt ? formId : undefined}
            disabled={blocked}
            autoFocus={!isPrompt}
            onClick={isPrompt ? undefined : () => finish(true)}
          >
            {request.confirmLabel ?? "OK"}
          </Button>
        </>
      }
    >
      {request.message && <p className="adm-dialog__message">{request.message}</p>}
      {isPrompt && (
        <form
          id={formId}
          onSubmit={(e) => {
            e.preventDefault();
            if (!blocked) finish(true);
          }}
        >
          <div className="adm-field">
            {request.label && <label htmlFor={inputId}>{request.label}</label>}
            <input
              id={inputId}
              className="adm-input"
              autoFocus
              value={value}
              placeholder={request.placeholder}
              onChange={(e) => setValue(e.target.value)}
              onFocus={(e) => e.currentTarget.select()}
            />
          </div>
        </form>
      )}
    </Modal>
  );
}

// ---------- formatting ----------

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  return dateFmt.format(new Date(value));
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Screens that currently have unsaved changes (see useUnsavedWarning). */
let unsavedScreens = 0;
/** Set once the user agreed to a full page load, so the browser doesn't ask a second time. */
let unloadConfirmed = false;
const LEAVE_MESSAGE = "You have unsaved changes. Leave without saving?";

const askToLeave = () =>
  confirmDialog({
    title: "Leave without saving?",
    message: LEAVE_MESSAGE,
    confirmLabel: "Leave page",
    cancelLabel: "Stay",
    tone: "danger",
  });

/**
 * Ask before leaving with unsaved changes. True when nothing is unsaved or the user agrees.
 * Call it before navigating from code (router.push, sign out); pass `fullPageLoad` when the
 * navigation reloads the page (window.location), so `beforeunload` doesn't ask again.
 */
export async function confirmLeave(opts?: { fullPageLoad?: boolean }) {
  const ok = unsavedScreens === 0 || (await askToLeave());
  if (ok && opts?.fullPageLoad) unloadConfirmed = true;
  return ok;
}

/** True for a click on a link that would take the admin to another page in this tab. */
function isLeavingClick(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
    return false;
  }
  const link = (e.target as Element | null)?.closest?.("a[href]");
  if (!(link instanceof HTMLAnchorElement)) return false;
  if (link.hasAttribute("download") || (link.target && link.target !== "_self")) return false;
  const to = new URL(link.href, window.location.href);
  if (to.origin !== window.location.origin) return true; // leaves the admin entirely
  return to.pathname !== window.location.pathname || to.search !== window.location.search;
}

/**
 * Leave the page with unsaved changes? Asks when the tab is closed or reloaded, and when a link
 * inside the admin is clicked (client-side navigation never fires `beforeunload`).
 */
export function useUnsavedWarning(dirty: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!dirty) return;
    unsavedScreens++;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!unloadConfirmed) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    // Capture phase on the document: runs before Next's <Link> handler, which skips a click
    // that is already prevented. The click is held, and followed only if the user agrees.
    const onClick = (e: MouseEvent) => {
      if (!isLeavingClick(e)) return;
      e.preventDefault();
      e.stopPropagation();
      const link = (e.target as Element).closest("a[href]") as HTMLAnchorElement;
      const to = new URL(link.href, window.location.href);
      void askToLeave().then((ok) => {
        if (!ok) return;
        if (to.origin === window.location.origin) {
          router.push(to.pathname + to.search + to.hash);
        } else {
          unloadConfirmed = true;
          window.location.assign(to.href);
        }
      });
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      unsavedScreens--;
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, router]);
}
