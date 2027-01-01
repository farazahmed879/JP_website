"use client";

import {
  type ComponentStyleOverride,
  type DeviceMargins,
  pageContentSchema,
  type Seo,
} from "@jp/schemas";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cx } from "@/lib/cx";
import { ApiError, api, ensureSession, errorMessage, useApi } from "./api";
import { LivePreview, type LiveStylePatch } from "./LivePreview";
import type { ComputedMetrics } from "./LivePreviewBridge";
import type { DeviceClass, ResponsiveBreakpoint } from "./devicePresets";
import {
  BLUEPRINT_CATEGORIES,
  BLUEPRINT_LIST,
  type BlueprintId,
  buildBlueprintContent,
} from "./page-builder/blueprints";
import {
  DeletePageModal,
  NewPageModal,
  type PageSummary,
  SeoModal,
} from "./page-builder/EditorModals";
import { COMPONENT_CATALOG, createCustomBlockSection } from "./page-builder/componentCatalog";
import {
  type CustomTemplateEntry,
  deleteCustomTemplate,
  fetchCustomTemplates,
  instantiateCustomTemplate,
  migrateLocalTemplates,
  saveCustomTemplate,
  saveVersionedTemplate,
} from "./page-builder/customTemplates";
import {
  createStarterSection,
  getComponentStyle,
  makeSectionId,
  resetComponentStyle,
  sectionDisplayName,
  toggleLayerHidden,
  updateComponentStyle,
} from "./page-builder/layers";
import { LeftPanel, type LeftPanelTab } from "./page-builder/LeftPanel";
import { extractPageColors } from "./page-builder/FigmaColorControl";
import { RightInspector } from "./page-builder/RightInspector";
import { type JsonSchema, SchemaFormProvider } from "./SchemaForm";
import {
  Badge,
  Button,
  Loading,
  Modal,
  Notice,
  formatDate,
  useToast,
  confirmDialog,
  confirmLeave,
  promptDialog,
  useUnsavedWarning,
} from "./ui";

type Section = { id: string; type: string; hidden?: boolean } & Record<string, unknown>;
type Content = {
  seo: Record<string, unknown>;
  wrapperClass?: string;
  margins?: DeviceMargins;
  sections: Section[];
};
type PageDoc = {
  slug: string;
  title: string;
  version: number;
  published: Content;
  draft: Content | null;
  publishedAt: string;
  draftUpdatedAt: string | null;
  /** Server revision this copy was loaded at; sent back so the server can refuse stale writes. */
  revision: string;
  /** Hidden from the site (404). */
  hidden?: boolean;
  /** Created in the admin and never published: the first publish puts it on the site. */
  pendingFirstPublish?: boolean;
  /** Menu links (NavPlacement[]) added with the first publish. */
  pendingNav?: { area: string; label: string }[] | null;
};

const MENU_AREA_NAMES: Record<string, string> = {
  mainNav: "the main menu",
  servicesMenu: "the Services menu",
  productsMenu: "the Products menu",
  footerServices: "the footer services",
  footerProducts: "the footer Products list",
  footerCompany: "the footer Our Company list",
};

/** The server's answer when someone else changed the page since this editor loaded it. */
const isConflict = (err: unknown): err is ApiError =>
  err instanceof ApiError && err.status === 409 && err.details.conflict === "page_changed";

/** "Asha saved a draft of this page after you opened it (17 Dec, 12:29)." */
function conflictText(err: ApiError) {
  const at = err.details.at ? new Date(err.details.at).toLocaleString() : "";
  return at ? `${err.message.replace(/\.$/, "")} (${at}).` : err.message;
}

/**
 * A list that a section shows from a shared collection (client logos, case studies). The editor
 * shows it inside that section, so the pictures are managed where they appear.
 */
export type SectionCollection = {
  endpoint: string;
  schema: JsonSchema;
  title: string;
  description: string;
  noun: string;
};

type Version = { version: number; publishedAt: string; publishedBy: string | null };
type OpenMenu = "pages" | "blueprints" | "settings" | null;
type DraftHistory = { past: Content[]; future: Content[]; lastAt: number };

const HISTORY_LIMIT = 50;
/** Keep in step with the studio media queries in admin.css. */
const STUDIO_DRAWERS = "(max-width: 1279px)";
const STUDIO_PHONE = "(max-width: 720px)";

function matchesMedia(query: string) {
  return typeof window !== "undefined" && window.matchMedia(query).matches;
}
const COALESCE_MS = 450;

const pathOf = (slug: string) => `/${slug}`;
const q = (slug: string) => `slug=${encodeURIComponent(slug)}`;

function StudioIcon({
  kind,
}: {
  kind:
    | "panelLeft"
    | "panelRight"
    | "layers"
    | "blocks"
    | "undo"
    | "redo"
    | "blueprints"
    | "settings"
    | "history"
    | "save"
    | "check"
    | "focus"
    | "unfocus"
    | "chevron"
    | "plus"
    | "download"
    | "upload"
    | "globe";
}) {
  switch (kind) {
    case "panelLeft":
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <rect
            x="1.75"
            y="2.25"
            width="12.5"
            height="11.5"
            rx="1.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
          />
          <path d="M6 2.5v11" stroke="currentColor" strokeWidth="1.35" />
        </svg>
      );
    case "panelRight":
      return (
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <rect
            x="1.75"
            y="2.25"
            width="12.5"
            height="11.5"
            rx="1.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
          />
          <path d="M10 2.5v11" stroke="currentColor" strokeWidth="1.35" />
        </svg>
      );
    case "layers":
      return (
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <path
            d="M8 2 1.8 5.2 8 8.4l6.2-3.2L8 2zM1.8 8.2 8 11.4l6.2-3.2M1.8 11.1 8 14.3l6.2-3.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "blocks":
      return (
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <rect
            x="2"
            y="2"
            width="5"
            height="5"
            rx="1"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
          />
          <rect
            x="9"
            y="2"
            width="5"
            height="5"
            rx="1"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
          />
          <rect
            x="2"
            y="9"
            width="5"
            height="5"
            rx="1"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
          />
          <path
            d="M11.5 9.2v4.6M9.2 11.5h4.6"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case "undo":
      return (
        <svg viewBox="0 0 16 16" width="13.5" height="13.5" aria-hidden="true">
          <path
            d="M5.5 4 2.5 7l3 3M3 7h6.2a3.8 3.8 0 1 1 0 7.6H7.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "redo":
      return (
        <svg viewBox="0 0 16 16" width="13.5" height="13.5" aria-hidden="true">
          <path
            d="m10.5 4 3 3-3 3M13 7H6.8a3.8 3.8 0 1 0 0 7.6h1.7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "blueprints":
      return (
        <svg viewBox="0 0 16 16" width="13.5" height="13.5" aria-hidden="true">
          <rect
            x="1.75"
            y="2.25"
            width="12.5"
            height="11.5"
            rx="1.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
          />
          <path d="M1.75 6h12.5M6.5 6v7.75" stroke="currentColor" strokeWidth="1.35" />
        </svg>
      );
    case "settings":
      return (
        <svg viewBox="0 0 16 16" width="13.5" height="13.5" aria-hidden="true">
          <path
            d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <circle
            cx="5.5"
            cy="4.5"
            r="1.5"
            fill="var(--adm-surface)"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <circle
            cx="10.5"
            cy="8"
            r="1.5"
            fill="var(--adm-surface)"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <circle
            cx="6.5"
            cy="11.5"
            r="1.5"
            fill="var(--adm-surface)"
            stroke="currentColor"
            strokeWidth="1.3"
          />
        </svg>
      );
    case "history":
      return (
        <svg viewBox="0 0 16 16" width="13.5" height="13.5" aria-hidden="true">
          <path
            d="M2.4 8a5.6 5.6 0 1 0 1.5-3.8L2.2 5.8M2.2 2.8v3h3M8 5v3.2l2.2 1.3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "save":
      return (
        <svg viewBox="0 0 16 16" width="13.5" height="13.5" aria-hidden="true">
          <path
            d="M3 2.25h8.2l2.55 2.55V13a.75.75 0 0 1-.75.75H3A.75.75 0 0 1 2.25 13V3A.75.75 0 0 1 3 2.25z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path
            d="M5.25 2.5v3.25h5V2.5M4.75 13.5V9.25h6.5v4.25"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
          />
        </svg>
      );
    case "check":
      return (
        <svg viewBox="0 0 16 16" width="13.5" height="13.5" aria-hidden="true">
          <path
            d="m3.2 8.3 3.1 3.1 6.5-6.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "focus":
      return (
        <svg viewBox="0 0 16 16" width="13.5" height="13.5" aria-hidden="true">
          <path
            d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "unfocus":
      return (
        <svg viewBox="0 0 16 16" width="13.5" height="13.5" aria-hidden="true">
          <path
            d="M6 2.5V6H2.5M13.5 6H10V2.5M10 13.5V10h3.5M2.5 10H6v3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "chevron":
      return (
        <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
          <path
            d="m2.5 4.5 3.5 3.5 3.5-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "plus":
      return (
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
          <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "download":
      return (
        <svg viewBox="0 0 16 16" width="13.5" height="13.5" aria-hidden="true">
          <path
            d="M8 2.5v7.5M5 7.2 8 10.2l3-3M2.8 12.8h10.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "upload":
      return (
        <svg viewBox="0 0 16 16" width="13.5" height="13.5" aria-hidden="true">
          <path
            d="M8 10.2V2.7M5 5.5 8 2.5l3 3M2.8 12.8h10.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "globe":
      return (
        <svg viewBox="0 0 16 16" width="13.5" height="13.5" aria-hidden="true">
          <circle cx="8" cy="8" r="5.8" fill="none" stroke="currentColor" strokeWidth="1.35" />
          <path
            d="M2.4 8h11.2M8 2.3c1.6 1.6 2.5 3.6 2.5 5.7S9.6 12.1 8 13.7C6.4 12.1 5.5 10.1 5.5 8S6.4 3.9 8 2.3z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        </svg>
      );
  }
}

export function PageEditor({
  slug,
  schema,
  collections = {},
}: {
  slug: string;
  schema: JsonSchema;
  /** Keyed by section type. */
  collections?: Record<string, SectionCollection>;
}) {
  const router = useRouter();
  const toast = useToast();
  const { data, error, reload } = useApi<{ page: PageDoc }>(`/admin/pages/item?${q(slug)}`);
  const { data: pagesData, reload: reloadPages } = useApi<{ pages: PageSummary[] }>("/admin/pages");
  const page = data?.page;

  const [content, setContent] = useState<Content | null>(null);
  const [baselineJson, setBaselineJson] = useState("");
  const [dirty, setDirty] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [history, setHistory] = useState<DraftHistory>({ past: [], future: [], lastAt: 0 });

  // Selection state: sectionIndex === null represents the Page root node.
  const [selectedSection, setSelectedSection] = useState<number | null>(null);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [extraSelectedIds, setExtraSelectedIds] = useState<string[]>([]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [stylePatch, setStylePatch] = useState<LiveStylePatch | null>(null);
  // Responsive breakpoint synced with the canvas viewport preset (9 isolated screen buckets).
  const [, setDevice] = useState<DeviceClass>("desktop");
  const [breakpoint, setBreakpoint] = useState<ResponsiveBreakpoint>("macbook");

  // 3-pane studio drawer state
  // On narrower screens the side panels open over the canvas, so there they start closed.
  const [leftOpen, setLeftOpen] = useState(() => !matchesMedia(STUDIO_DRAWERS));
  const [leftTab, setLeftTab] = useState<LeftPanelTab>("layers");
  const [rightOpen, setRightOpen] = useState(() => !matchesMedia(STUDIO_DRAWERS));
  // On a phone only one panel fits: opening one closes the other (the one just opened stays).
  const prevPanels = useRef({ left: leftOpen, right: rightOpen });
  useEffect(() => {
    const prev = prevPanels.current;
    prevPanels.current = { left: leftOpen, right: rightOpen };
    if (!leftOpen || !rightOpen || !matchesMedia(STUDIO_PHONE)) return;
    if (!prev.right) setLeftOpen(false);
    else setRightOpen(false);
  }, [leftOpen, rightOpen]);

  // Toolbar menus & modals
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [pageQuery, setPageQuery] = useState("");
  const [seoOpen, setSeoOpen] = useState(false);
  const [newPageOpen, setNewPageOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  // Shared component library (MongoDB). Templates an older build kept in this browser are
  // uploaded once, then the list is loaded.
  const [customTemplates, setCustomTemplates] = useState<CustomTemplateEntry[]>([]);
  // Sections already auto-saved as a new template version in this session (saved once, not on
  // every component added to them).
  const autoVersionedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const moved = await migrateLocalTemplates();
        const list = await fetchCustomTemplates();
        if (cancelled) return;
        setCustomTemplates(list);
        if (moved > 0) {
          toast(
            "success",
            `Moved ${moved} saved template(s) from this browser to the shared library.`,
          );
        }
      } catch (err) {
        if (!cancelled) toast("error", `Couldn't load custom components: ${errorMessage(err)}`);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per editor
  }, []);
  const [draggingComponent, setDraggingComponent] = useState<{ id: string; label: string } | null>(
    null,
  );
  const [computedMetrics, setComputedMetrics] = useState<ComputedMetrics | null>(null);
  const [busy, setBusy] = useState<null | "save" | "publish" | "discard" | "preview">(null);

  const barRef = useRef<HTMLElement>(null);
  const leftPanelRef = useRef<HTMLDivElement>(null);
  const pagesBtnRef = useRef<HTMLButtonElement>(null);
  const pagesMenuRef = useRef<HTMLDivElement>(null);
  const [pagesMenuPos, setPagesMenuPos] = useState<{
    top: number;
    left: number;
    maxHeight: number;
  }>({
    top: 60,
    left: 248,
    maxHeight: 460,
  });
  const importInputRef = useRef<HTMLInputElement>(null);
  const savedTimerRef = useRef<number | null>(null);

  // Latest values for async handlers: after an `await`, their closure holds the old render's.
  const contentRef = useRef<Content | null>(null);
  const revisionRef = useRef("");
  useEffect(() => {
    contentRef.current = content;
  }, [content]);
  useEffect(() => {
    if (page) revisionRef.current = page.revision;
  }, [page]);

  // Set before reloading after our own save/publish: the server now has what we sent, so the
  // reload must not replace edits made while the request was running.
  const [keepEdits, setKeepEdits] = useState(false);

  // (Re)load the editable copy whenever a new page document arrives.
  const [loaded, setLoaded] = useState<PageDoc | undefined>(undefined);
  if (page && page !== loaded && keepEdits && loaded) {
    setLoaded(page);
    setKeepEdits(false);
  } else if (page && page !== loaded) {
    const initial = structuredClone(page.draft ?? page.published);
    setLoaded(page);
    setKeepEdits(false);
    setContent(initial);
    setBaselineJson(JSON.stringify(initial));
    setDirty(false);
    setErrors({});
    if (!loaded) {
      setHistory({ past: [], future: [], lastAt: 0 });
      setSelectedSection(null);
      setSelectedObjectId(null);
      setExpandedIds(new Set(initial.sections.map((s) => s.id)));
    }
  }

  useUnsavedWarning(dirty);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  // Close open toolbar dropdowns on outside click, iframe focus (blur), or Escape.
  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        !barRef.current?.contains(target) &&
        !leftPanelRef.current?.contains(target) &&
        !pagesMenuRef.current?.contains(target)
      ) {
        setOpenMenu(null);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    const onBlur = () => setOpenMenu(null);
    const onResize = () => {
      if (openMenu !== "pages") return;
      const anchor =
        leftPanelRef.current?.getBoundingClientRect() ??
        pagesBtnRef.current?.getBoundingClientRect();
      const btn = pagesBtnRef.current?.getBoundingClientRect();
      if (!anchor || !btn) return;
      const top = Math.max(8, Math.min(btn.top, window.innerHeight - 240));
      const left = Math.min(anchor.right + 8, window.innerWidth - 316);
      setPagesMenuPos({ top, left, maxHeight: Math.max(220, window.innerHeight - top - 16) });
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onEsc);
    window.addEventListener("blur", onBlur);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onEsc);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("resize", onResize);
    };
  }, [openMenu]);

  const sectionSchemas = useMemo(() => schema.properties!.sections!.items!.oneOf ?? [], [schema]);
  const schemaFor = useCallback(
    (type: string) => sectionSchemas.find((s) => s.properties?.type?.const === type),
    [sectionSchemas],
  );

  const commitChange = useCallback(
    (next: Content, opts?: { coalesce?: boolean }) => {
      const now = Date.now();
      const coalesce = opts?.coalesce === true;
      if (content) {
        const snapshot = structuredClone(content);
        setHistory((h) => {
          if (coalesce && h.past.length > 0 && now - h.lastAt < COALESCE_MS) {
            return { past: h.past, future: [], lastAt: now };
          }
          return {
            past: [...h.past, snapshot].slice(-HISTORY_LIMIT),
            future: [],
            lastAt: coalesce ? now : 0,
          };
        });
      }
      setContent(next);
      setDirty(JSON.stringify(next) !== baselineJson);
      setJustSaved(false);
    },
    [content, baselineJson],
  );

  const undo = useCallback(() => {
    if (!content || history.past.length === 0) return;
    const prev = history.past[history.past.length - 1];
    if (!prev) return;
    const restored = structuredClone(prev);
    const currentSnap = structuredClone(content);
    setHistory((h) => ({
      past: h.past.slice(0, -1),
      future: [currentSnap, ...h.future].slice(0, HISTORY_LIMIT),
      lastAt: 0,
    }));
    setContent(restored);
    setDirty(JSON.stringify(restored) !== baselineJson);
    setErrors({});
    setSelectedSection((sel) =>
      sel !== null && sel >= restored.sections.length
        ? restored.sections.length > 0
          ? restored.sections.length - 1
          : null
        : sel,
    );
  }, [content, history.past, baselineJson]);

  const redo = useCallback(() => {
    if (!content || history.future.length === 0) return;
    const next = history.future[0];
    if (!next) return;
    const restored = structuredClone(next);
    const currentSnap = structuredClone(content);
    setHistory((h) => ({
      past: [...h.past, currentSnap].slice(-HISTORY_LIMIT),
      future: h.future.slice(1),
      lastAt: 0,
    }));
    setContent(restored);
    setDirty(JSON.stringify(restored) !== baselineJson);
    setErrors({});
    setSelectedSection((sel) =>
      sel !== null && sel >= restored.sections.length
        ? restored.sections.length > 0
          ? restored.sections.length - 1
          : null
        : sel,
    );
  }, [content, history.future, baselineJson]);

  const save = useCallback(
    async (quiet = false) => {
      if (!content) return false;
      const sent = content;
      const sentJson = JSON.stringify(sent);
      const put = (force: boolean) =>
        api<{ revision: string }>(
          `/admin/pages/draft?${q(slug)}&base=${encodeURIComponent(revisionRef.current)}${force ? "&force=1" : ""}`,
          { method: "PUT", body: sent },
        );
      setBusy("save");
      try {
        let saved: { revision: string };
        try {
          saved = await put(false);
        } catch (err) {
          if (!isConflict(err)) throw err;
          const overwrite = await confirmDialog({
            title: "This page was changed by someone else",
            message:
              `${conflictText(err)}\n\nSave anyway: your version replaces their changes.\n` +
              "Don't save: reload the page to see their changes (your unsaved changes would be lost).",
            confirmLabel: "Save anyway",
            cancelLabel: "Don't save",
            tone: "danger",
          });
          if (!overwrite) {
            toast(
              "error",
              "Not saved. Someone else changed this page; reload to see their version.",
            );
            return false;
          }
          saved = await put(true);
        }
        revisionRef.current = saved.revision;
        setBaselineJson(sentJson);
        // Edits made while the request was running stay, and still count as unsaved.
        setDirty(JSON.stringify(contentRef.current) !== sentJson);
        setKeepEdits(true);
        setErrors({});
        setJustSaved(true);
        if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
        savedTimerRef.current = window.setTimeout(() => setJustSaved(false), 2200);
        await Promise.all([reload(), reloadPages()]);
        if (!quiet) toast("success", "Draft saved. Publish when ready to go live.");
        return true;
      } catch (err) {
        if (err instanceof ApiError && err.status === 400) {
          setErrors(err.details);
          toast("error", `Please fix ${Object.keys(err.details).length} field(s) marked in red.`);
          const first = Object.keys(err.details)[0] ?? "";
          const m = /^sections\.(\d+)/.exec(first);
          setSelectedSection(m ? Number(m[1]) : null);
          setSelectedObjectId(null);
          setRightOpen(true);
        } else {
          toast("error", errorMessage(err));
        }
        return false;
      } finally {
        setBusy(null);
      }
    },
    [content, slug, toast, reload, reloadPages],
  );

  // Global keyboard shortcuts: Ctrl/Cmd+S (Save), Ctrl/Cmd+Z (Undo), Ctrl/Cmd+Shift+Z / Ctrl+Y (Redo).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const key = e.key.toLowerCase();

      if (key === "s" && !e.shiftKey) {
        e.preventDefault();
        if (dirty && !busy) void save();
        return;
      }

      const target = e.target as HTMLElement | null;
      const inTextInput = !!target?.closest(
        "textarea, [contenteditable='true'], input:not([type='checkbox']):not([type='radio']):not([type='button'])",
      );
      if (inTextInput) return;

      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((key === "z" && e.shiftKey) || (key === "y" && !e.shiftKey)) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, busy, save, undo, redo]);

  const filteredPages = useMemo(() => {
    const list = pagesData?.pages ?? [];
    const query = pageQuery.trim().toLowerCase();
    if (!query) return list;
    return list.filter(
      (p) => p.title.toLowerCase().includes(query) || `/${p.slug}`.toLowerCase().includes(query),
    );
  }, [pagesData?.pages, pageQuery]);

  async function openPreviewTab(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    if (dirty && !(await save(true))) return;
    setBusy("preview");
    try {
      await ensureSession();
      window.open(`/admin/preview${slug ? "/" + slug : ""}`, "_blank", "noopener");
    } finally {
      setBusy(null);
    }
  }

  async function publish() {
    if (dirty && !(await save(true))) return;
    const first = page?.pendingFirstPublish === true;
    const menus = first
      ? (page?.pendingNav ?? []).map((p) => MENU_AREA_NAMES[p.area] ?? p.area)
      : [];
    if (
      !(await confirmDialog({
        title: first ? "Publish this new page?" : "Publish changes?",
        message: first
          ? `${pathOf(slug)} goes live on the site and visitors can open it right away.` +
            (menus.length ? `\n\nIt will also be linked in ${menus.join(", ")}.` : "")
          : `Publish these changes to ${pathOf(slug)}? Visitors will see them right away.`,
        confirmLabel: first ? "Publish page" : "Publish",
      }))
    )
      return;
    setBusy("publish");
    try {
      const r = await api<{
        version: number;
        revalidated: boolean;
        revision: string;
        menus?: { added: number } | { error: string } | null;
      }>(`/admin/pages/publish?${q(slug)}&base=${encodeURIComponent(revisionRef.current)}`, {
        method: "POST",
      });
      revisionRef.current = r.revision;
      setKeepEdits(true); // what was published is what we have: keep edits made meanwhile
      await Promise.all([reload(), reloadPages()]);
      toast(
        r.revalidated ? "success" : "error",
        r.revalidated
          ? `Published (version ${r.version}). The site is updated.`
          : `Published (version ${r.version}), but the site cache could not be refreshed immediately.`,
      );
      if (r.menus && "error" in r.menus) {
        toast("error", `${r.menus.error}. Add the links under Menus & footer.`);
      } else if (r.menus) {
        toast(
          "success",
          `Added to the menus (${r.menus.added} link${r.menus.added > 1 ? "s" : ""}).`,
        );
      }
    } catch (err) {
      toast(
        "error",
        isConflict(err)
          ? `Not published. ${conflictText(err)} Reload the page to see the latest version.`
          : errorMessage(err),
      );
    } finally {
      setBusy(null);
    }
  }

  async function discard() {
    setOpenMenu(null);
    if (
      !(await confirmDialog({
        title: "Discard draft?",
        message: "Throw away the draft and revert to the published version?",
        confirmLabel: "Discard draft",
        tone: "danger",
      }))
    )
      return;
    setBusy("discard");
    try {
      if (page?.draft) {
        await api(`/admin/pages/draft?${q(slug)}&base=${encodeURIComponent(revisionRef.current)}`, {
          method: "DELETE",
        });
      }
      setHistory({ past: [], future: [], lastAt: 0 });
      setKeepEdits(false);
      await Promise.all([reload(), reloadPages()]);
      toast("success", "Draft discarded.");
    } catch (err) {
      toast(
        "error",
        isConflict(err)
          ? `Not discarded. ${conflictText(err)} Reload the page to see their version.`
          : errorMessage(err),
      );
    } finally {
      setBusy(null);
    }
  }

  async function navigateToSlug(nextSlug: string) {
    setOpenMenu(null);
    if (nextSlug === slug) return;
    if (
      dirty &&
      !(await confirmDialog({
        title: "Switch pages without saving?",
        message: "You have unsaved changes on this page. They will be lost.",
        confirmLabel: "Switch without saving",
        cancelLabel: "Stay",
        tone: "danger",
      }))
    ) {
      return;
    }
    router.push(
      nextSlug ? `/admin/pages/edit?slug=${encodeURIComponent(nextSlug)}` : "/admin/pages/edit",
    );
  }

  async function loadBlueprint(blueprintId: BlueprintId, name: string) {
    if (!content) return;
    setOpenMenu(null);
    if (
      content.sections.length > 0 &&
      !(await confirmDialog({
        title: `Use the “${name}” blueprint?`,
        message: "It replaces the current sections. You can press Ctrl+Z to undo.",
        confirmLabel: "Replace sections",
      }))
    ) {
      return;
    }
    const existingTitle = typeof content.seo.title === "string" ? content.seo.title.trim() : "";
    const bp = buildBlueprintContent(blueprintId, {
      title: blueprintId === "jp-homepage" ? undefined : existingTitle || page?.title,
      slug,
    });
    const nextContent: Content = {
      seo:
        existingTitle && blueprintId !== "jp-homepage"
          ? { ...bp.seo, ...content.seo, title: existingTitle }
          : (bp.seo as Record<string, unknown>),
      ...(content.wrapperClass ? { wrapperClass: content.wrapperClass } : {}),
      sections: bp.sections as unknown as Section[],
    };
    commitChange(nextContent);
    setErrors({});
    setSelectedSection(nextContent.sections.length > 0 ? 0 : null);
    setSelectedObjectId(null);
    setExpandedIds(new Set(nextContent.sections.map((s) => s.id)));
    toast("success", `Loaded "${name}" blueprint.`);
  }

  function exportJson() {
    if (!content) return;
    setOpenMenu(null);
    const fileBase = (slug || "home").replace(/\//g, "-");
    const blob = new Blob([JSON.stringify(content, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileBase}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast("success", `Exported ${fileBase}.json`);
  }

  async function importJsonFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setOpenMenu(null);
    if (!file) return;
    try {
      const rawText = await file.text();
      const parsedJson = JSON.parse(rawText) as unknown;
      const candidate =
        parsedJson &&
        typeof parsedJson === "object" &&
        "content" in parsedJson &&
        (parsedJson as { content?: unknown }).content &&
        typeof (parsedJson as { content?: unknown }).content === "object"
          ? (parsedJson as { content: unknown }).content
          : parsedJson;

      const validated = pageContentSchema.safeParse(candidate);
      if (!validated.success) {
        const first = validated.error.issues[0];
        const where = first?.path.length ? `${first.path.join(".")}: ` : "";
        toast("error", `Invalid page JSON (${where}${first?.message ?? "schema mismatch"}).`);
        return;
      }

      const nextContent = validated.data as unknown as Content;
      commitChange(nextContent);
      setErrors({});
      setSelectedSection(nextContent.sections.length > 0 ? 0 : null);
      setSelectedObjectId(null);
      setExpandedIds(new Set(nextContent.sections.map((s) => s.id)));
      toast("success", `Imported ${file.name} into draft.`);
    } catch {
      toast("error", "Could not parse JSON file.");
    } finally {
      if (importInputRef.current) importInputRef.current.value = "";
    }
  }

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!page || !content) return <Loading shape="editor" label="Loading the page…" />;

  const sections = content.sections;
  const hasDraft = page.draft !== null || dirty;
  const isFocusMode = !leftOpen && !rightOpen;

  const errorCount = (prefix: string) =>
    Object.keys(errors).filter((k) => k === prefix || k.startsWith(prefix + ".")).length;
  const pageErrorCount = errorCount("seo") + errorCount("wrapperClass");

  const setSections = (nextSections: Section[], coalesce = false) =>
    commitChange({ ...content, sections: nextSections }, { coalesce });

  const moveSection = (i: number, by: -1 | 1) => {
    const j = i + by;
    if (j < 0 || j >= sections.length) return;
    const next = [...sections];
    [next[i], next[j]] = [next[j]!, next[i]!];
    setSections(next);
    if (selectedSection === i) setSelectedSection(j);
    else if (selectedSection === j) setSelectedSection(i);
    setErrors({});
  };

  const reorderSection = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || from >= sections.length || to >= sections.length)
      return;
    const next = [...sections];
    const [moved] = next.splice(from, 1);
    if (!moved) return;
    next.splice(to, 0, moved);
    setSections(next);
    if (selectedSection === from) {
      setSelectedSection(to);
    } else if (selectedSection !== null) {
      if (from < selectedSection && to >= selectedSection) setSelectedSection(selectedSection - 1);
      else if (from > selectedSection && to <= selectedSection)
        setSelectedSection(selectedSection + 1);
    }
    setErrors({});
  };

  const addSection = (type: string, atIndex?: number) => {
    const fresh = createStarterSection(type, schemaFor(type)) as Section;
    const at =
      atIndex !== undefined
        ? Math.min(Math.max(0, atIndex), sections.length)
        : selectedSection !== null
          ? selectedSection + 1
          : sections.length;
    setSections([...sections.slice(0, at), fresh, ...sections.slice(at)]);
    setSelectedSection(at);
    setSelectedObjectId(null);
    setExpandedIds((prev) => new Set(prev).add(fresh.id));
    setErrors({});
  };

  const insertComponentIntoSection = (
    presetId: string,
    targetSectionIndex: number | null,
    targetObjectId?: string,
    position: "before" | "after" = "after",
  ) => {
    const preset = COMPONENT_CATALOG.find((c) => c.id === presetId);
    if (!preset) return;
    const item = preset.createItem();
    const activeSec =
      targetSectionIndex !== null && targetSectionIndex >= 0
        ? sections[targetSectionIndex]
        : undefined;

    if (activeSec && targetSectionIndex !== null && targetSectionIndex >= 0) {
      if (activeSec.type === "customBlock") {
        const existing = Array.isArray(activeSec.items) ? [...activeSec.items] : [];
        let insertAt = existing.length;
        if (targetObjectId) {
          const foundIdx = existing.findIndex((x) => (x as { id?: string }).id === targetObjectId);
          if (foundIdx >= 0) insertAt = position === "before" ? foundIdx : foundIdx + 1;
        }
        existing.splice(insertAt, 0, item);
        const updated: Section = { ...activeSec, items: existing };
        setSections(sections.map((s, idx) => (idx === targetSectionIndex ? updated : s)));
      } else {
        const existing = Array.isArray(activeSec.extraItems) ? activeSec.extraItems : [];
        const nextExtras = [...existing, item];
        const prevOrder = Array.isArray(activeSec.layerOrder)
          ? [...(activeSec.layerOrder as string[])]
          : [];
        const baseIds =
          prevOrder.length > 0
            ? prevOrder
            : ["eyebrow", "heading", "subheading", "text", "image", "stats"];
        const anchorId = targetObjectId ?? "text";
        const anchorIdx = baseIds.indexOf(anchorId);
        const nextOrder =
          anchorIdx >= 0
            ? [
                ...baseIds.slice(0, position === "before" ? anchorIdx : anchorIdx + 1),
                item.id,
                ...baseIds.slice(position === "before" ? anchorIdx : anchorIdx + 1),
              ]
            : [...baseIds, item.id];

        const draftSection: Section = {
          ...activeSec,
          extraItems: nextExtras,
          layerOrder: nextOrder,
        };
        setSections(sections.map((s, idx) => (idx === targetSectionIndex ? draftSection : s)));
        // The first customization of a default template is kept in the library as its next
        // version; further edits to the same section don't add more entries.
        const isDefault =
          typeof activeSec.templateName !== "string" || !activeSec.templateName.trim();
        if (isDefault && !autoVersionedRef.current.has(activeSec.id)) {
          autoVersionedRef.current.add(activeSec.id);
          saveVersionedTemplate(draftSection).then(
            (entry) => {
              setCustomTemplates((list) => [entry, ...list]);
              toast("success", `Saved customized template as “${entry.name}” in Templates.`);
            },
            (err) => {
              autoVersionedRef.current.delete(activeSec.id);
              toast("error", `Couldn't save the template version: ${errorMessage(err)}`);
            },
          );
        }
      }
      setSelectedSection(targetSectionIndex);
      setSelectedObjectId(item.id);
      setExpandedIds((prev) => new Set(prev).add(activeSec.id));
      setRightOpen(true);
      setErrors({});
      return;
    }

    const fresh = createCustomBlockSection(item) as unknown as Section;
    const at = sections.length;
    setSections([...sections, fresh]);
    setSelectedSection(at);
    setSelectedObjectId(item.id);
    setExpandedIds((prev) => new Set(prev).add(fresh.id));
    setRightOpen(true);
    setErrors({});
  };

  const addComponent = (presetId: string) => insertComponentIntoSection(presetId, selectedSection);

  const handleDropComponentOnCanvas = (drop: {
    presetId: string;
    index: number;
    targetObjectId?: string;
    position: "before" | "after";
  }) => {
    setDraggingComponent(null);
    insertComponentIntoSection(
      drop.presetId,
      drop.index >= 0 ? drop.index : selectedSection,
      drop.targetObjectId,
      drop.position,
    );
  };

  const handleInsertCustomTemplate = (entry: CustomTemplateEntry, atIndex?: number) => {
    const fresh = instantiateCustomTemplate(entry) as Section;
    const at =
      atIndex !== undefined
        ? Math.min(Math.max(0, atIndex), sections.length)
        : selectedSection !== null
          ? selectedSection + 1
          : sections.length;
    setSections([...sections.slice(0, at), fresh, ...sections.slice(at)]);
    setSelectedSection(at);
    setSelectedObjectId(null);
    setExpandedIds((prev) => new Set(prev).add(fresh.id));
    setErrors({});
  };

  const handleDeleteCustomTemplate = async (id: string) => {
    const entry = customTemplates.find((t) => t.id === id);
    if (
      !(await confirmDialog({
        title: `Delete “${entry?.name ?? "this component"}”?`,
        message:
          "It is removed from the library for every admin. Pages already using it are unchanged.",
        confirmLabel: "Delete component",
        tone: "danger",
      }))
    )
      return;
    try {
      await deleteCustomTemplate(id);
      setCustomTemplates((list) => list.filter((t) => t.id !== id));
      toast("success", `Deleted “${entry?.name ?? "component"}”. Pages using it are unchanged.`);
    } catch (err) {
      toast("error", errorMessage(err));
    }
  };

  /** Save a section of this page to the shared library as a reusable custom component. */
  const saveSectionAsComponent = async (i: number) => {
    const source = sections[i];
    if (!source) return;
    const suggested =
      typeof source.templateName === "string" && source.templateName.trim()
        ? source.templateName.trim()
        : sectionDisplayName(source.type);
    const name = await promptDialog({
      title: "Save as component",
      message: "Every admin can then add it to any page from Blocks → Templates.",
      label: "Component name",
      defaultValue: suggested,
      confirmLabel: "Save component",
    });
    if (name === null) return;
    try {
      const entry = await saveCustomTemplate(source, name);
      setCustomTemplates((list) => [entry, ...list]);
      toast("success", `Saved “${entry.name}”. Every admin can now add it to any page.`);
    } catch (err) {
      toast("error", errorMessage(err));
    }
  };

  const handleReorderSectionLayers = (sectionIndex: number, nextOrder: string[]) => {
    const sec = sections[sectionIndex];
    if (!sec) return;
    setSections(
      sections.map((s, idx) => (idx === sectionIndex ? { ...s, layerOrder: nextOrder } : s)),
    );
  };

  const handleRemoveExtraItem = (sectionIndex: number, itemId: string) => {
    const sec = sections[sectionIndex];
    if (!sec) return;
    const prevExtras = Array.isArray(sec.extraItems) ? (sec.extraItems as { id: string }[]) : [];
    const nextExtras = prevExtras.filter((it) => it.id !== itemId);
    const prevOrder = Array.isArray(sec.layerOrder)
      ? (sec.layerOrder as string[]).filter((id) => id !== itemId)
      : undefined;
    const nextSec: Section = { ...sec };
    if (nextExtras.length > 0) nextSec.extraItems = nextExtras;
    else delete nextSec.extraItems;
    if (prevOrder && prevOrder.length > 0) nextSec.layerOrder = prevOrder;
    else delete nextSec.layerOrder;
    setSections(sections.map((s, idx) => (idx === sectionIndex ? nextSec : s)));
    if (selectedSection === sectionIndex && selectedObjectId === itemId) {
      setSelectedObjectId(null);
    }
  };

  const handleReorderArrayItem = (
    sectionIndex: number,
    prop: string,
    fromIndex: number,
    toIndex: number,
  ) => {
    const sec = sections[sectionIndex];
    if (!sec || fromIndex === toIndex) return;
    const list = Array.isArray(sec[prop]) ? [...(sec[prop] as unknown[])] : [];
    if (fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) return;
    const [moved] = list.splice(fromIndex, 1);
    if (moved === undefined) return;
    list.splice(toIndex, 0, moved);
    setSections(sections.map((s, idx) => (idx === sectionIndex ? { ...s, [prop]: list } : s)));
  };

  const removeSection = async (i: number) => {
    const target = sections[i];
    if (!target) return;
    if (
      !(await confirmDialog({
        title: "Remove section?",
        message: `Remove the “${sectionDisplayName(target.type)}” section from this page? You can press Ctrl+Z to undo.`,
        confirmLabel: "Remove section",
        tone: "danger",
      }))
    )
      return;
    const next = sections.filter((_, k) => k !== i);
    setSections(next);
    if (selectedSection === i) {
      setSelectedSection(next.length > 0 ? Math.min(i, next.length - 1) : null);
      setSelectedObjectId(null);
    } else if (selectedSection !== null && selectedSection > i) {
      setSelectedSection(selectedSection - 1);
    }
    setErrors({});
  };

  const duplicateSection = (i: number) => {
    const source = sections[i];
    if (!source) return;
    const copy: Section = {
      ...structuredClone(source),
      id: makeSectionId(source.type),
    };
    setSections([...sections.slice(0, i + 1), copy, ...sections.slice(i + 1)]);
    setSelectedSection(i + 1);
    setSelectedObjectId(null);
    setExpandedIds((prev) => new Set(prev).add(copy.id));
    setErrors({});
  };

  const toggleSectionHidden = (i: number) => {
    setSections(sections.map((s, k) => (k === i ? { ...s, hidden: !s.hidden || undefined } : s)));
  };

  const toggleComponentHidden = (sectionIndex: number, objectId: string) => {
    const target = sections[sectionIndex];
    if (!target) return;
    const updated = toggleLayerHidden(target, objectId);
    setSections(sections.map((s, k) => (k === sectionIndex ? updated : s)));
    setStylePatch((prev) => ({
      seq: (prev?.seq ?? 0) + 1,
      index: sectionIndex,
      objectId,
      style: getComponentStyle(updated, objectId),
    }));
  };

  const handleUpdateComponentStyle = (
    sectionIndex: number,
    objectId: string,
    nextStyle: ComponentStyleOverride,
    coalesce = false,
  ) => {
    const target = sections[sectionIndex];
    if (!target) return;
    const updated = updateComponentStyle(target, objectId, nextStyle);
    setSections(
      sections.map((s, k) => (k === sectionIndex ? updated : s)),
      coalesce,
    );
    setStylePatch((prev) => ({
      seq: (prev?.seq ?? 0) + 1,
      index: sectionIndex,
      objectId,
      style: getComponentStyle(updated, objectId),
    }));
  };

  const handleUpdateMultiComponentStyle = (
    sectionIndex: number,
    objectIds: readonly string[],
    nextPrimaryStyle: ComponentStyleOverride,
    coalesce = false,
  ) => {
    const target = sections[sectionIndex];
    const primaryId = objectIds[0];
    if (!target || !primaryId) return;
    const prevPrimary = getComponentStyle(target, primaryId);
    const bpKeys = new Set([
      "layout",
      "medium",
      "macbook",
      "laptop",
      "tabletLandscape",
      "tablet",
      "mobileLandscape",
      "mobile",
      "mobileSm",
    ]);
    const diffMerge = (base: ComponentStyleOverride): ComponentStyleOverride => {
      const out: ComponentStyleOverride = { ...base };
      const topKeys = new Set([
        ...Object.keys(prevPrimary),
        ...Object.keys(nextPrimaryStyle),
      ]) as Set<keyof ComponentStyleOverride>;
      for (const k of topKeys) {
        if (bpKeys.has(k)) {
          const prevB = (prevPrimary[k] ?? {}) as Record<string, unknown>;
          const nextB = (nextPrimaryStyle[k] ?? {}) as Record<string, unknown>;
          const bKeys = new Set([...Object.keys(prevB), ...Object.keys(nextB)]);
          let changed = false;
          const mergedB: Record<string, unknown> = {
            ...((out[k] ?? {}) as Record<string, unknown>),
          };
          for (const bk of bKeys) {
            if (prevB[bk] !== nextB[bk]) {
              changed = true;
              if (nextB[bk] === undefined) delete mergedB[bk];
              else mergedB[bk] = nextB[bk];
            }
          }
          if (changed) {
            (out as Record<string, unknown>)[k] =
              Object.keys(mergedB).length > 0 ? mergedB : undefined;
          }
        } else if (prevPrimary[k] !== nextPrimaryStyle[k]) {
          (out as Record<string, unknown>)[k] = nextPrimaryStyle[k];
        }
      }
      return out;
    };

    let updated = target;
    const patches: Array<{ objectId: string; style: ComponentStyleOverride }> = [];
    for (const objId of objectIds) {
      const base = getComponentStyle(updated, objId);
      const merged = objId === primaryId ? nextPrimaryStyle : diffMerge(base);
      updated = updateComponentStyle(updated, objId, merged);
      patches.push({ objectId: objId, style: getComponentStyle(updated, objId) });
    }
    setSections(
      sections.map((s, k) => (k === sectionIndex ? updated : s)),
      coalesce,
    );
    setStylePatch((prev) => ({
      seq: (prev?.seq ?? 0) + 1,
      index: sectionIndex,
      objectId: primaryId,
      style: patches[0]?.style ?? {},
      patches,
    }));
  };

  const handleResetMultiComponentStyle = (sectionIndex: number, objectIds: readonly string[]) => {
    const target = sections[sectionIndex];
    if (!target || objectIds.length === 0) return;
    let updated = target;
    for (const objId of objectIds) updated = resetComponentStyle(updated, objId);
    setSections(sections.map((s, k) => (k === sectionIndex ? updated : s)));
    setStylePatch((prev) => ({
      seq: (prev?.seq ?? 0) + 1,
      index: sectionIndex,
      objectId: objectIds[0]!,
      style: {},
      patches: objectIds.map((objectId) => ({ objectId, style: {} })),
    }));
  };

  const handleResetComponentStyle = (sectionIndex: number, objectId: string) => {
    setSections(
      sections.map((s, k) => (k === sectionIndex ? resetComponentStyle(s, objectId) : s)),
    );
    setStylePatch((prev) => ({
      seq: (prev?.seq ?? 0) + 1,
      index: sectionIndex,
      objectId,
      style: {},
    }));
  };

  const handleAddArrayItem = (
    sectionIndex: number,
    prop: string,
    newItem: Record<string, unknown>,
    newObjectId: string,
  ) => {
    const sec = sections[sectionIndex];
    if (!sec) return;
    const list = Array.isArray(sec[prop]) ? (sec[prop] as unknown[]) : [];
    const updated: Section = { ...sec, [prop]: [...list, newItem] };
    setSections(sections.map((s, k) => (k === sectionIndex ? updated : s)));
    setSelectedSection(sectionIndex);
    setSelectedObjectId(newObjectId);
    setExpandedIds((prev) => new Set(prev).add(sec.id));
  };

  const handleMoveArrayItem = (
    sectionIndex: number,
    prop: string,
    fromIndex: number,
    delta: -1 | 1,
  ) => {
    const sec = sections[sectionIndex];
    if (!sec) return;
    const list = Array.isArray(sec[prop]) ? [...(sec[prop] as unknown[])] : [];
    const toIndex = fromIndex + delta;
    if (toIndex < 0 || toIndex >= list.length) return;
    [list[fromIndex], list[toIndex]] = [list[toIndex], list[fromIndex]];
    const updated: Section = { ...sec, [prop]: list };
    setSections(sections.map((s, k) => (k === sectionIndex ? updated : s)));
  };

  const handleRemoveArrayItem = async (sectionIndex: number, prop: string, itemIndex: number) => {
    const sec = sections[sectionIndex];
    if (!sec) return;
    const list = Array.isArray(sec[prop]) ? (sec[prop] as unknown[]) : [];
    if (itemIndex < 0 || itemIndex >= list.length) return;
    if (
      !(await confirmDialog({
        title: "Remove this item?",
        confirmLabel: "Remove",
        tone: "danger",
      }))
    )
      return;
    const updated: Section = { ...sec, [prop]: list.filter((_, idx) => idx !== itemIndex) };
    setSections(sections.map((s, k) => (k === sectionIndex ? updated : s)));
    if (selectedSection === sectionIndex) {
      setSelectedObjectId(null);
    }
  };

  const toggleExpand = (sectionId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) next.delete(sectionId);
      else next.add(sectionId);
      return next;
    });
  };

  const expandAll = (expand: boolean) => {
    setExpandedIds(expand ? new Set(sections.map((s) => s.id)) : new Set());
  };

  const selectLeftTab = (tab: LeftPanelTab) => {
    setLeftTab(tab);
    setLeftOpen(true);
  };

  const toggleFocusCanvas = () => {
    if (isFocusMode) {
      setLeftOpen(true);
      setRightOpen(true);
    } else {
      setLeftOpen(false);
      setRightOpen(false);
    }
  };

  const handleSelectLayer = (index: number, objectId: string, shiftKey = false) => {
    if (shiftKey && selectedSection === index && selectedObjectId) {
      if (objectId === selectedObjectId) {
        if (extraSelectedIds.length > 0) {
          const [nextPrimary, ...rest] = extraSelectedIds;
          setSelectedObjectId(nextPrimary ?? null);
          setExtraSelectedIds(rest);
        }
      } else if (extraSelectedIds.includes(objectId)) {
        setExtraSelectedIds((prev) => prev.filter((id) => id !== objectId));
      } else {
        setExtraSelectedIds((prev) => [...prev, objectId]);
      }
      return;
    }
    setSelectedSection(index);
    setSelectedObjectId(objectId);
    setExtraSelectedIds([]);
  };

  const handleCanvasPick = (index: number, objectId?: string, shiftKey = false) => {
    if (index < 0) {
      setSelectedSection(null);
      setSelectedObjectId(null);
      setExtraSelectedIds([]);
      return;
    }
    if (shiftKey && objectId && selectedSection === index && selectedObjectId) {
      handleSelectLayer(index, objectId, true);
      return;
    }
    setSelectedSection(index);
    setSelectedObjectId(objectId ?? null);
    setExtraSelectedIds([]);
    setLeftTab("layers");
    const sec = sections[index];
    if (sec) {
      setExpandedIds((prev) => (prev.has(sec.id) ? prev : new Set(prev).add(sec.id)));
    }
  };

  const current = selectedSection !== null ? sections[selectedSection] : undefined;
  const currentSchema = current ? schemaFor(current.type) : undefined;
  const pageColors = extractPageColors(content);

  return (
    <SchemaFormProvider errors={errors} pageColors={pageColors}>
      <div className="adm-studio">
        <input
          ref={importInputRef}
          type="file"
          accept=".json,application/json"
          className="adm-visually-hidden"
          tabIndex={-1}
          onChange={importJsonFile}
        />

        {/* Compact 52px Single-Row Top Toolbar */}
        <header ref={barRef} className="adm-studio__bar">
          {/* Left Cluster */}
          <div className="adm-tb__cluster adm-tb__cluster--left">
            <Link href="/admin/pages" className="adm-tb__btn adm-tb__back" title="Back to Pages">
              <span aria-hidden="true">←</span>
              <span className="adm-tb__label--md">Pages</span>
            </Link>

            <button
              type="button"
              className={cx("adm-tb__iconbtn adm-tb__panelbtn", leftOpen && "is-active")}
              onClick={() => setLeftOpen((o) => !o)}
              aria-pressed={leftOpen}
              aria-label={leftOpen ? "Hide left panel" : "Show left panel"}
              title={leftOpen ? "Hide left panel" : "Show left panel"}
            >
              <StudioIcon kind="panelLeft" />
            </button>

            {/* Undo / Redo */}
            <div className="adm-tb__pair" role="group" aria-label="Draft history">
              <button
                type="button"
                className="adm-tb__pair-btn"
                disabled={history.past.length === 0}
                onClick={undo}
                aria-label="Undo"
                title="Undo (Ctrl+Z)"
              >
                <StudioIcon kind="undo" />
              </button>
              <button
                type="button"
                className="adm-tb__pair-btn"
                disabled={history.future.length === 0}
                onClick={redo}
                aria-label="Redo"
                title="Redo (Ctrl+Shift+Z)"
              >
                <StudioIcon kind="redo" />
              </button>
            </div>
          </div>

          {/* Right Cluster */}
          <div className="adm-tb__cluster adm-tb__cluster--right">
            {/* Blueprints ▾ */}
            <div className="adm-tb__menuwrap">
              <button
                type="button"
                className={cx("adm-tb__btn", openMenu === "blueprints" && "is-open")}
                onClick={() => setOpenMenu((m) => (m === "blueprints" ? null : "blueprints"))}
                aria-expanded={openMenu === "blueprints"}
                title="Load a multi-section page blueprint"
              >
                <span className="adm-tb__brandicon">
                  <StudioIcon kind="blueprints" />
                </span>
                <span className="adm-tb__label--lg">Blueprints</span>
                <StudioIcon kind="chevron" />
              </button>

              {openMenu === "blueprints" && (
                <div
                  className="adm-tb__dropdown adm-tb__dropdown--right adm-tb__dropdown--blueprints"
                  role="menu"
                >
                  <div className="adm-tb__drop-head">
                    <strong>Page Blueprints</strong>
                    <span>Populate the draft with a schema-ready multi-section layout.</span>
                  </div>
                  <div className="adm-tb__drop-scroll">
                    {BLUEPRINT_CATEGORIES.map((category) => {
                      const items = BLUEPRINT_LIST.filter((b) => b.category === category);
                      if (!items.length) return null;
                      return (
                        <div key={category} className="adm-tb__bpgroup">
                          <p className="adm-tb__bpgroup-label">{category}</p>
                          {items.map((bp) => (
                            <button
                              key={bp.id}
                              type="button"
                              role="menuitem"
                              className="adm-tb__bpitem"
                              onClick={() => loadBlueprint(bp.id, bp.name)}
                            >
                              <div className="adm-tb__bpitem-top">
                                <strong>{bp.name}</strong>
                                <span>{bp.badge}</span>
                              </div>
                              <p>{bp.description}</p>
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Settings ▾ */}
            <div className="adm-tb__menuwrap">
              <button
                type="button"
                className={cx("adm-tb__btn", openMenu === "settings" && "is-open")}
                onClick={() => setOpenMenu((m) => (m === "settings" ? null : "settings"))}
                aria-expanded={openMenu === "settings"}
                title="SEO & Open Graph, Export/Import JSON"
              >
                <StudioIcon kind="settings" />
                <span className="adm-tb__label--xl">Settings</span>
                {pageErrorCount > 0 && <span className="adm-tb__errdot" aria-hidden="true" />}
                <StudioIcon kind="chevron" />
              </button>

              {openMenu === "settings" && (
                <div
                  className="adm-tb__dropdown adm-tb__dropdown--right adm-tb__dropdown--settings"
                  role="menu"
                >
                  <button
                    type="button"
                    role="menuitem"
                    className="adm-tb__menuitem"
                    onClick={() => {
                      setOpenMenu(null);
                      setSeoOpen(true);
                    }}
                  >
                    <span className="adm-tb__brandicon">
                      <StudioIcon kind="globe" />
                    </span>
                    <span>SEO &amp; Open Graph…</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="adm-tb__menuitem"
                    onClick={exportJson}
                  >
                    <StudioIcon kind="download" />
                    <span>Export Page JSON</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="adm-tb__menuitem"
                    onClick={() => importInputRef.current?.click()}
                  >
                    <StudioIcon kind="upload" />
                    <span>Import Page JSON…</span>
                  </button>
                  {(hasDraft || slug !== "") && <div className="adm-tb__sep" />}
                  {hasDraft && (
                    <button
                      type="button"
                      role="menuitem"
                      className="adm-tb__menuitem adm-tb__menuitem--danger"
                      onClick={discard}
                      disabled={busy !== null}
                    >
                      <span>Discard Draft</span>
                    </button>
                  )}
                  {slug !== "" && (
                    <button
                      type="button"
                      role="menuitem"
                      className="adm-tb__menuitem adm-tb__menuitem--danger"
                      onClick={() => {
                        setOpenMenu(null);
                        setDeleteOpen(true);
                      }}
                      disabled={busy !== null || !page}
                    >
                      <span>Delete Page…</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* History */}
            <button
              type="button"
              className="adm-tb__btn"
              onClick={() => setHistoryOpen(true)}
              title={`Published version history (v${page.version})`}
            >
              <StudioIcon kind="history" />
              <span className="adm-tb__label--xl">History</span>
            </button>

            {/* Save Draft */}
            <button
              type="button"
              className={cx("adm-tb__btn", justSaved && "is-saved")}
              disabled={(!dirty && !justSaved) || busy !== null}
              onClick={() => void save()}
              title="Save draft (Ctrl+S)"
            >
              {justSaved ? (
                <span className="adm-tb__brandicon">
                  <StudioIcon kind="check" />
                </span>
              ) : (
                <StudioIcon kind="save" />
              )}
              <span>{busy === "save" ? "Saving…" : justSaved ? "Saved" : "Save"}</span>
            </button>

            {/* Preview ↗ */}
            <a
              href={`/admin/preview${slug ? "/" + slug : ""}`}
              target="_blank"
              rel="noopener"
              onClick={openPreviewTab}
              className={cx("adm-tb__btn", busy === "preview" && "is-busy")}
              title="Open live draft preview in a new tab"
            >
              <span className="adm-tb__label--lg">Preview</span>
              <span aria-hidden="true">↗</span>
            </a>

            {/* Publish (#0ca539) */}
            <button
              type="button"
              className="adm-tb__publish"
              disabled={!hasDraft || busy !== null}
              onClick={publish}
              title={
                hasDraft
                  ? `Publish changes to ${pathOf(slug)}`
                  : "All changes are already published"
              }
            >
              {busy === "publish" ? "Publishing…" : "Publish"}
            </button>

            {/* Focus Canvas & Right Inspector Toggles */}
            <button
              type="button"
              className={cx("adm-tb__iconbtn adm-tb__panelbtn", isFocusMode && "is-active")}
              onClick={toggleFocusCanvas}
              aria-pressed={isFocusMode}
              aria-label={isFocusMode ? "Exit Focus Canvas" : "Focus Canvas"}
              title={
                isFocusMode
                  ? "Exit Focus Canvas (restore panels)"
                  : "Focus Canvas (collapse Left & Right panels)"
              }
            >
              <StudioIcon kind={isFocusMode ? "unfocus" : "focus"} />
            </button>

            <button
              type="button"
              className={cx("adm-tb__iconbtn adm-tb__panelbtn", rightOpen && "is-active")}
              onClick={() => setRightOpen((o) => !o)}
              aria-pressed={rightOpen}
              aria-label={rightOpen ? "Hide right inspector" : "Show right inspector"}
              title={rightOpen ? "Hide right inspector" : "Show right inspector"}
            >
              <StudioIcon kind="panelRight" />
            </button>
          </div>
        </header>

        {/* Phones: one pane at a time */}
        <div className="adm-studio__mtabs">
          <div className="adm-studio__mtabs-row" role="group" aria-label="Editor pane">
            {(
              [
                ["layers", "Layers", leftOpen],
                ["preview", "Preview", !leftOpen && !rightOpen],
                ["properties", "Properties", rightOpen],
              ] as const
            ).map(([id, label, active]) => (
              <button
                key={id}
                type="button"
                className={cx("adm-studio__mtab", active && "is-active")}
                aria-pressed={active}
                onClick={() => {
                  setLeftOpen(id === "layers");
                  setRightOpen(id === "properties");
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="adm-studio__mnote">The editor works best on a larger screen.</p>
        </div>

        {/* 3-Pane Studio Workspace */}
        <div
          className={cx(
            "adm-studio__work",
            leftOpen && rightOpen && "is-both",
            leftOpen && !rightOpen && "is-left",
            !leftOpen && rightOpen && "is-right",
            !leftOpen && !rightOpen && "is-focus",
          )}
        >
          {leftOpen && (
            <div ref={leftPanelRef} className="adm-studio__left">
              <LeftPanel
                tab={leftTab}
                onTabChange={setLeftTab}
                topControls={
                  <>
                    {/* Page Switcher Dropdown */}
                    <div className="adm-tb__menuwrap adm-lp__switcher">
                      <button
                        ref={pagesBtnRef}
                        type="button"
                        className={cx(
                          "adm-tb__btn adm-tb__pagebtn adm-lp__pagebtn",
                          openMenu === "pages" && "is-open",
                        )}
                        onClick={() => {
                          if (openMenu === "pages") {
                            setOpenMenu(null);
                            return;
                          }
                          const panel = leftPanelRef.current?.getBoundingClientRect();
                          const btn = pagesBtnRef.current?.getBoundingClientRect();
                          if (btn) {
                            const top = Math.max(8, Math.min(btn.top, window.innerHeight - 240));
                            const rightEdge = panel ? panel.right : btn.right;
                            const left = Math.min(rightEdge + 8, window.innerWidth - 316);
                            setPagesMenuPos({
                              top,
                              left,
                              maxHeight: Math.max(220, window.innerHeight - top - 16),
                            });
                          }
                          setPageQuery("");
                          setOpenMenu("pages");
                        }}
                        aria-expanded={openMenu === "pages"}
                        title={`${page.title} (${pathOf(slug)}) — ${dirty ? "Unsaved changes" : page.draft ? "Draft saved" : "Published"}`}
                      >
                        <span
                          className={cx(
                            "adm-tb__dot",
                            dirty || page.draft ? "is-amber" : "is-green",
                          )}
                          aria-hidden="true"
                        />
                        <span className="adm-tb__pagetitle">{page.title}</span>
                        <span className="adm-tb__pageslug">{pathOf(slug)}</span>
                        <StudioIcon kind="chevron" />
                      </button>

                      {openMenu === "pages" &&
                        createPortal(
                          <div
                            ref={pagesMenuRef}
                            className="adm-tb__dropdown adm-tb__dropdown--pages adm-tb__dropdown--overlay"
                            role="menu"
                            style={{
                              top: `${pagesMenuPos.top}px`,
                              left: `${pagesMenuPos.left}px`,
                              maxHeight: `${pagesMenuPos.maxHeight}px`,
                            }}
                          >
                            <div className="adm-tb__drop-search">
                              <input
                                type="search"
                                className="adm-tb__search"
                                autoFocus
                                value={pageQuery}
                                onChange={(e) => setPageQuery(e.target.value)}
                                placeholder="Filter pages by title or path…"
                                aria-label="Filter pages"
                              />
                            </div>
                            <div className="adm-tb__drop-scroll">
                              {filteredPages.map((p) => {
                                const isCurrent = p.slug === slug;
                                const isDraft = isCurrent ? hasDraft : p.hasDraft;
                                return (
                                  <button
                                    key={p.slug}
                                    type="button"
                                    role="menuitem"
                                    className={cx("adm-tb__pageitem", isCurrent && "is-current")}
                                    onClick={() => navigateToSlug(p.slug)}
                                  >
                                    <div className="adm-tb__pageitem-main">
                                      <span className="adm-tb__pageitem-title">
                                        {p.title}
                                        {p.hidden && (
                                          <span className="adm-tb__microtag">Hidden</span>
                                        )}
                                      </span>
                                      <span className="adm-tb__pageitem-slug">
                                        {pathOf(p.slug)}
                                      </span>
                                    </div>
                                    <div className="adm-tb__pageitem-meta">
                                      <span
                                        className={cx(
                                          "adm-tb__dot",
                                          p.hidden ? "is-muted" : isDraft ? "is-amber" : "is-green",
                                        )}
                                        title={
                                          p.hidden
                                            ? "Hidden from site"
                                            : isDraft
                                              ? "Unpublished draft"
                                              : "Published"
                                        }
                                      />
                                      {isCurrent && (
                                        <span className="adm-tb__check" aria-hidden="true">
                                          <StudioIcon kind="check" />
                                        </span>
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                              {filteredPages.length === 0 && (
                                <p className="adm-tb__drop-empty">
                                  No pages match &ldquo;{pageQuery}&rdquo;.
                                </p>
                              )}
                            </div>
                            <div className="adm-tb__drop-foot">
                              <button
                                type="button"
                                className="adm-tb__newpage"
                                onClick={() => {
                                  setOpenMenu(null);
                                  setNewPageOpen(true);
                                }}
                              >
                                <StudioIcon kind="plus" />
                                <span>New Page</span>
                              </button>
                            </div>
                          </div>,
                          document.body,
                        )}
                    </div>

                    {/* Compact Layers | Blocks segmented pill switch */}
                    <div
                      className="adm-tb__seg adm-lp__seg"
                      role="tablist"
                      aria-label="Left panel mode"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={leftTab === "layers"}
                        className={cx("adm-tb__seg-btn", leftTab === "layers" && "is-active")}
                        onClick={() => selectLeftTab("layers")}
                        title="Page Layers & Inner Components"
                      >
                        <StudioIcon kind="layers" />
                        <span>Layers</span>
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={leftTab === "blocks"}
                        className={cx("adm-tb__seg-btn", leftTab === "blocks" && "is-active")}
                        onClick={() => selectLeftTab("blocks")}
                        title="Insert Section Blocks"
                      >
                        <StudioIcon kind="blocks" />
                        <span>Blocks</span>
                      </button>
                    </div>
                  </>
                }
                sections={sections}
                selectedSection={selectedSection}
                selectedObjectId={selectedObjectId}
                extraSelectedObjectIds={extraSelectedIds}
                expandedIds={expandedIds}
                onToggleExpand={toggleExpand}
                onExpandAll={expandAll}
                onSelectSection={(i) => {
                  setSelectedSection(i);
                  setSelectedObjectId(null);
                  setExtraSelectedIds([]);
                }}
                onSelectLayer={handleSelectLayer}
                onMoveSection={moveSection}
                onReorderSection={reorderSection}
                onDuplicateSection={duplicateSection}
                onSaveSectionAsComponent={(i) => void saveSectionAsComponent(i)}
                onRemoveSection={removeSection}
                onToggleSectionHidden={toggleSectionHidden}
                onToggleLayerHidden={toggleComponentHidden}
                onAddArrayItem={handleAddArrayItem}
                onMoveArrayItem={handleMoveArrayItem}
                onReorderArrayItem={handleReorderArrayItem}
                onRemoveArrayItem={handleRemoveArrayItem}
                onReorderSectionLayers={handleReorderSectionLayers}
                onRemoveExtraItem={handleRemoveExtraItem}
                onInsertBlock={addSection}
                onInsertComponent={addComponent}
                customTemplates={customTemplates}
                onInsertCustomTemplate={handleInsertCustomTemplate}
                onDeleteCustomTemplate={handleDeleteCustomTemplate}
                onComponentDragState={setDraggingComponent}
                sectionErrorCount={(i) => errorCount(`sections.${i}`)}
              />
            </div>
          )}

          <div className="adm-studio__canvas">
            <LivePreview
              slug={slug}
              content={content}
              selected={selectedSection}
              selectedObjectId={selectedObjectId}
              extraSelectedObjectIds={extraSelectedIds}
              selectedHidden={!!current?.hidden}
              stylePatch={stylePatch}
              pageMargins={content.margins as DeviceMargins | undefined}
              onPick={handleCanvasPick}
              onDeviceChange={setDevice}
              onBreakpointChange={setBreakpoint}
              draggingComponent={draggingComponent}
              onDropComponent={handleDropComponentOnCanvas}
              onComputedMetrics={setComputedMetrics}
            />
          </div>

          {rightOpen && (
            <RightInspector
              slug={slug}
              pageVersion={page.version}
              publishedAt={page.publishedAt}
              pageContent={content}
              sectionIndex={selectedSection}
              section={current}
              sectionSchema={currentSchema}
              selectedObjectId={selectedObjectId}
              extraSelectedObjectIds={extraSelectedIds}
              collection={current ? collections[current.type] : undefined}
              locked={busy === "save" || busy === "publish" || busy === "discard"}
              device={breakpoint}
              computedMetrics={computedMetrics}
              onSelectObject={(objId) => {
                setSelectedObjectId(objId);
                setExtraSelectedIds([]);
              }}
              onToggleMultiObject={(objId) => {
                if (selectedSection !== null) handleSelectLayer(selectedSection, objId, true);
              }}
              onClearMultiSelection={() => setExtraSelectedIds([])}
              onClearObject={() => {
                setSelectedObjectId(null);
                setExtraSelectedIds([]);
              }}
              onOpenSeoModal={() => setSeoOpen(true)}
              onChangePageContent={(next, coalesce) => commitChange(next as Content, { coalesce })}
              onChangeSection={(nextSec, coalesce) => {
                if (selectedSection === null) return;
                setSections(
                  sections.map((s, k) => (k === selectedSection ? nextSec : s)),
                  coalesce,
                );
              }}
              onUpdateComponentStyle={(objId, nextStyle, coalesce) => {
                if (selectedSection !== null) {
                  handleUpdateComponentStyle(selectedSection, objId, nextStyle, coalesce);
                }
              }}
              onResetComponentStyle={(objId) => {
                if (selectedSection !== null) handleResetComponentStyle(selectedSection, objId);
              }}
              onUpdateMultiComponentStyle={(objIds, nextPrimaryStyle, coalesce) => {
                if (selectedSection !== null) {
                  handleUpdateMultiComponentStyle(
                    selectedSection,
                    objIds,
                    nextPrimaryStyle,
                    coalesce,
                  );
                }
              }}
              onResetMultiComponentStyle={(objIds) => {
                if (selectedSection !== null) {
                  handleResetMultiComponentStyle(selectedSection, objIds);
                }
              }}
            />
          )}
        </div>
      </div>

      <SeoModal
        open={seoOpen}
        slug={slug}
        seo={content.seo}
        onClose={() => setSeoOpen(false)}
        onApply={(nextSeo: Seo) => {
          commitChange({ ...content, seo: nextSeo as unknown as Record<string, unknown> });
          toast("success", "SEO & Open Graph updated in draft.");
        }}
      />

      <DeletePageModal
        page={deleteOpen && page ? page : null}
        onClose={() => setDeleteOpen(false)}
        onDeleted={(deleted, { menuLinksRemoved }) => {
          setDeleteOpen(false);
          toast(
            "success",
            `“${deleted.title}” was deleted.` +
              (menuLinksRemoved > 0
                ? ` Removed ${menuLinksRemoved} menu link${menuLinksRemoved > 1 ? "s" : ""}.`
                : ""),
          );
          // Its unsaved edits are gone with it: no "leave without saving?" question.
          router.push("/admin/pages");
        }}
      />

      <NewPageModal
        open={newPageOpen}
        onClose={() => setNewPageOpen(false)}
        onCreated={async (created) => {
          setNewPageOpen(false);
          await reloadPages();
          toast("success", `Created "${created.title}" (/${created.slug}).`);
          if (!(await confirmLeave())) return; // stay on this page to save first
          router.push(`/admin/pages/edit?slug=${encodeURIComponent(created.slug)}`);
        }}
      />

      <HistoryModal
        open={historyOpen}
        slug={slug}
        current={page.version}
        dirty={dirty}
        baseRevision={() => revisionRef.current}
        onClose={() => setHistoryOpen(false)}
        onRestored={async () => {
          setHistoryOpen(false);
          setHistory({ past: [], future: [], lastAt: 0 });
          setKeepEdits(false);
          await Promise.all([reload(), reloadPages()]);
          toast("success", "Old version copied into the draft. Review it, then publish.");
        }}
      />
    </SchemaFormProvider>
  );
}

function HistoryModal({
  open,
  slug,
  current,
  dirty,
  baseRevision,
  onClose,
  onRestored,
}: {
  open: boolean;
  slug: string;
  current: number;
  dirty: boolean;
  /** The revision the editor holds now (read at click time, not render time). */
  baseRevision: () => string;
  onClose: () => void;
  onRestored: () => void;
}) {
  const { data, error } = useApi<{ versions: Version[] }>(
    open ? `/admin/pages/versions?${q(slug)}` : null,
  );
  const toast = useToast();
  const [busy, setBusy] = useState<number | null>(null);

  async function restore(version: number) {
    const warn = dirty ? " Your unsaved changes will be lost." : "";
    if (
      !(await confirmDialog({
        title: `Restore version ${version}?`,
        message: `Copy version ${version} into the draft. Nothing goes live until you publish.${warn}`,
        confirmLabel: "Restore to draft",
        tone: dirty ? "danger" : "primary",
      }))
    )
      return;
    setBusy(version);
    try {
      await api(
        `/admin/pages/restore?${q(slug)}&version=${version}&base=${encodeURIComponent(baseRevision())}`,
        { method: "POST" },
      );
      onRestored();
    } catch (err) {
      toast(
        "error",
        isConflict(err)
          ? `Not restored. ${conflictText(err)} Reload the page to see their version.`
          : errorMessage(err),
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Published versions">
      <p className="adm-hint">
        Restoring copies an old version into the draft. Nothing changes on the site until you
        publish.
      </p>
      {error && <Notice tone="error">{error}</Notice>}
      {!data ? (
        <Loading shape="table" rows={4} />
      ) : (
        <table className="adm-table">
          <thead>
            <tr>
              <th>Version</th>
              <th>Published</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.versions.map((v) => (
              <tr key={v.version}>
                <td>
                  {v.version} {v.version === current && <Badge tone="green">Live</Badge>}
                </td>
                <td>{formatDate(v.publishedAt)}</td>
                <td className="adm-right">
                  <Button size="sm" onClick={() => restore(v.version)} busy={busy === v.version}>
                    Restore to draft
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Modal>
  );
}
