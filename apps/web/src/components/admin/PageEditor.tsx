"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { cx } from "@/lib/cx";
import { ApiError, api, ensureSession, errorMessage, useApi } from "./api";
import { LivePreview } from "./LivePreview";
import { CollectionManager } from "./screens/CollectionManager";
import {
  type JsonSchema,
  ObjectFields,
  SchemaFormProvider,
  defaultFor,
  humanize,
  summarize,
} from "./SchemaForm";
import {
  Badge,
  Button,
  Empty,
  Loading,
  Modal,
  Notice,
  formatDate,
  useToast,
  useUnsavedWarning,
} from "./ui";

type Section = { id: string; type: string; hidden?: boolean } & Record<string, unknown>;
type Content = { seo: Record<string, unknown>; wrapperClass?: string; sections: Section[] };
type PageDoc = {
  slug: string;
  title: string;
  version: number;
  published: Content;
  draft: Content | null;
  publishedAt: string;
  draftUpdatedAt: string | null;
};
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

const pathOf = (slug: string) => `/${slug}`;

const LIVE_PREVIEW_KEY = "jp-admin-live-preview";
/** Live preview pane on by default on wide screens; the choice is remembered. */
function readLivePreview() {
  if (typeof window === "undefined") return false;
  try {
    const v = localStorage.getItem(LIVE_PREVIEW_KEY);
    if (v !== null) return v === "1";
  } catch {
    // ignore
  }
  return window.matchMedia("(min-width: 1280px)").matches;
}
const q = (slug: string) => `slug=${encodeURIComponent(slug)}`;

/** Sections whose wording is easy to recognise in the list. */
const sectionName = (type: string) => humanize(type).replace(/^Cta$/, "Call to action");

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
  const toast = useToast();
  const { data, error, reload } = useApi<{ page: PageDoc }>(`/admin/pages/item?${q(slug)}`);
  const page = data?.page;

  const [content, setContent] = useState<Content | null>(null);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<"settings" | number>("settings");
  const [busy, setBusy] = useState<null | "save" | "publish" | "discard" | "preview">(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [livePreview, setLivePreview] = useState(readLivePreview);
  const toggleLivePreview = (on: boolean) => {
    setLivePreview(on);
    try {
      localStorage.setItem(LIVE_PREVIEW_KEY, on ? "1" : "0");
    } catch {
      // private mode: just not remembered
    }
  };

  // (Re)load the editable copy whenever a new page document arrives (adjusting state while
  // rendering, as React recommends, instead of an effect).
  const [loaded, setLoaded] = useState<PageDoc | undefined>(undefined);
  if (page && page !== loaded) {
    setLoaded(page);
    setContent(structuredClone(page.draft ?? page.published));
    setDirty(false);
    setErrors({});
  }

  useUnsavedWarning(dirty);

  const sectionSchemas = useMemo(() => schema.properties!.sections!.items!.oneOf ?? [], [schema]);
  const schemaFor = (type: string) =>
    sectionSchemas.find((s) => s.properties?.type?.const === type);

  const change = (next: Content) => {
    setContent(next);
    setDirty(true);
  };
  const setSections = (sections: Section[]) => content && change({ ...content, sections });

  const save = useCallback(
    async (quiet = false) => {
      if (!content) return false;
      setBusy("save");
      try {
        await api(`/admin/pages/draft?${q(slug)}`, { method: "PUT", body: content });
        setDirty(false);
        setErrors({});
        await reload();
        if (!quiet) toast("success", "Draft saved. It is not on the site until you publish.");
        return true;
      } catch (err) {
        if (err instanceof ApiError && err.status === 400) {
          setErrors(err.details);
          toast("error", `Please fix ${Object.keys(err.details).length} field(s) marked in red.`);
          const first = Object.keys(err.details)[0] ?? "";
          const m = /^sections\.(\d+)/.exec(first);
          setSelected(m ? Number(m[1]) : "settings");
        } else toast("error", errorMessage(err));
        return false;
      } finally {
        setBusy(null);
      }
    },
    [content, slug, toast, reload],
  );

  // Ctrl/Cmd+S saves the draft.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty) void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, save]);

  async function preview() {
    if (dirty && !(await save(true))) return;
    setBusy("preview");
    try {
      await ensureSession(); // fresh cookie for the preview tab
      window.open(`/admin/preview${slug ? "/" + slug : ""}`, "_blank", "noopener");
    } finally {
      setBusy(null);
    }
  }

  async function publish() {
    if (dirty && !(await save(true))) return;
    if (
      !window.confirm(
        `Publish these changes to ${pathOf(slug)}? Visitors will see them right away.`,
      )
    )
      return;
    setBusy("publish");
    try {
      const r = await api<{ version: number; revalidated: boolean }>(
        `/admin/pages/publish?${q(slug)}`,
        { method: "POST" },
      );
      await reload();
      toast(
        r.revalidated ? "success" : "error",
        r.revalidated
          ? `Published (version ${r.version}). The site is updated.`
          : `Published (version ${r.version}), but the site could not be refreshed. It will update on the next publish or deploy.`,
      );
    } catch (err) {
      toast("error", errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function discard() {
    if (!window.confirm("Throw away the draft and go back to the published version?")) return;
    setBusy("discard");
    try {
      if (page?.draft) await api(`/admin/pages/draft?${q(slug)}`, { method: "DELETE" });
      await reload(); // resets the editor to the published content
      toast("success", "Draft discarded.");
    } catch (err) {
      toast("error", errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!page || !content) return <Loading shape="editor" label="Loading the page…" />;

  const sections = content.sections;
  const hasDraft = page.draft !== null || dirty;
  const errorCount = (prefix: string) =>
    Object.keys(errors).filter((k) => k === prefix || k.startsWith(prefix + ".")).length;

  const moveSection = (i: number, by: number) => {
    const j = i + by;
    if (j < 0 || j >= sections.length) return;
    const next = [...sections];
    [next[i], next[j]] = [next[j]!, next[i]!];
    setSections(next);
    if (selected === i) setSelected(j);
    setErrors({});
  };
  const addSection = (type: string) => {
    const s = schemaFor(type);
    if (!s) return;
    const fresh = { ...(defaultFor(s) as Section), id: `${type}-${Date.now().toString(36)}` };
    const at = typeof selected === "number" ? selected + 1 : sections.length;
    setSections([...sections.slice(0, at), fresh, ...sections.slice(at)]);
    setSelected(at);
    setErrors({});
  };
  const removeSection = (i: number) => {
    if (!window.confirm(`Remove the "${sectionName(sections[i]!.type)}" section from this page?`))
      return;
    setSections(sections.filter((_, k) => k !== i));
    setSelected("settings");
    setErrors({});
  };
  const duplicateSection = (i: number) => {
    const copy = {
      ...structuredClone(sections[i]!),
      id: `${sections[i]!.type}-${Date.now().toString(36)}`,
    };
    setSections([...sections.slice(0, i + 1), copy, ...sections.slice(i + 1)]);
    setSelected(i + 1);
    setErrors({});
  };
  const current = typeof selected === "number" ? sections[selected] : undefined;
  const currentSchema = current ? schemaFor(current.type) : undefined;

  return (
    <SchemaFormProvider errors={errors}>
      <div className="adm-editor">
        <div className="adm-editor__bar">
          <div>
            <Link href="/admin/pages" className="adm-back">
              ← Pages
            </Link>
            <h1>{page.title}</h1>
            <p className="adm-editor__status">
              <a href={pathOf(slug)} target="_blank" rel="noopener">
                {pathOf(slug)} ↗
              </a>
              <span>
                Published version {page.version} · {formatDate(page.publishedAt)}
              </span>
              {dirty ? (
                <Badge tone="amber">Unsaved changes</Badge>
              ) : page.draft ? (
                <Badge tone="blue">
                  Draft saved {formatDate(page.draftUpdatedAt)}, not published
                </Badge>
              ) : (
                <Badge tone="green">Live version</Badge>
              )}
            </p>
          </div>
          <div className="adm-actions">
            <Button
              variant={livePreview ? "secondary" : "ghost"}
              onClick={() => toggleLivePreview(!livePreview)}
              aria-pressed={livePreview}
            >
              {livePreview ? "Hide live preview" : "Live preview"}
            </Button>
            <Button variant="ghost" onClick={() => setHistoryOpen(true)}>
              History
            </Button>
            {hasDraft && (
              <Button variant="ghost" onClick={discard} busy={busy === "discard"}>
                Discard draft
              </Button>
            )}
            <Button onClick={() => save()} busy={busy === "save"} disabled={!dirty}>
              Save draft
            </Button>
            <Button onClick={preview} busy={busy === "preview"} disabled={!hasDraft}>
              Preview
            </Button>
            <Button
              variant="primary"
              onClick={publish}
              busy={busy === "publish"}
              disabled={!hasDraft}
            >
              Publish
            </Button>
          </div>
        </div>

        <div className={cx("adm-editor__body", livePreview && "adm-editor__body--preview")}>
          <nav className="adm-outline" aria-label="Page sections">
            <button
              type="button"
              className={cx("adm-outline__item", selected === "settings" && "is-active")}
              onClick={() => setSelected("settings")}
            >
              <span className="adm-outline__title">Page settings</span>
              <span className="adm-outline__sub">Search title, description, sharing image</span>
              {errorCount("seo") + errorCount("wrapperClass") > 0 && <Badge tone="red">Fix</Badge>}
            </button>
            <p className="adm-outline__label">Sections (top to bottom)</p>
            <ol>
              {sections.map((s, i) => (
                <li key={s.id + i}>
                  <button
                    type="button"
                    className={cx(
                      "adm-outline__item",
                      selected === i && "is-active",
                      s.hidden && "is-hidden",
                    )}
                    onClick={() => setSelected(i)}
                  >
                    <span className="adm-outline__title">
                      {sectionName(s.type)}
                      {s.hidden && <Badge>Hidden</Badge>}
                      {errorCount(`sections.${i}`) > 0 && (
                        <Badge tone="red">{errorCount(`sections.${i}`)} to fix</Badge>
                      )}
                    </span>
                    <span className="adm-outline__sub">{summarize(s) || "—"}</span>
                  </button>
                </li>
              ))}
            </ol>
            <AddSection types={sectionSchemas} onAdd={addSection} />
          </nav>

          <fieldset
            className="adm-panel adm-lock"
            disabled={busy === "save" || busy === "publish" || busy === "discard"}
          >
            {selected === "settings" ? (
              <>
                <h2>Page settings</h2>
                <p className="adm-hint">
                  The title and description appear in Google results and when the page is shared.
                  Keep the description around 150 characters.
                </p>
                <ObjectFields
                  schema={schema}
                  value={content}
                  onChange={(v) => change(v as Content)}
                  path=""
                  skip={["sections"]}
                />
              </>
            ) : current && currentSchema ? (
              <>
                <div className="adm-panel__head">
                  <h2>{sectionName(current.type)}</h2>
                  <div className="adm-itemtools adm-itemtools--labeled">
                    <button
                      type="button"
                      onClick={() => moveSection(selected as number, -1)}
                      disabled={selected === 0}
                    >
                      ↑ Up
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(selected as number, 1)}
                      disabled={selected === sections.length - 1}
                    >
                      ↓ Down
                    </button>
                    <button type="button" onClick={() => duplicateSection(selected as number)}>
                      Duplicate
                    </button>
                    <button type="button" onClick={() => removeSection(selected as number)}>
                      Remove
                    </button>
                  </div>
                </div>
                <label className="adm-check adm-hidetoggle">
                  <input
                    type="checkbox"
                    checked={!!current.hidden}
                    onChange={(e) =>
                      setSections(
                        sections.map((s, k) =>
                          k === selected ? { ...s, hidden: e.target.checked || undefined } : s,
                        ),
                      )
                    }
                  />{" "}
                  Hide this section on the site (keeps its content)
                </label>
                <ObjectFields
                  schema={currentSchema}
                  value={current}
                  onChange={(v) =>
                    setSections(sections.map((s, k) => (k === selected ? (v as Section) : s)))
                  }
                  path={`sections.${selected}`}
                  skip={["type", "hidden"]}
                />
                {collections[current.type] && (
                  <div className="adm-embed">
                    <CollectionManager
                      key={current.type}
                      embedded
                      {...collections[current.type]!}
                    />
                  </div>
                )}
              </>
            ) : (
              <Empty>Choose a section on the left.</Empty>
            )}
          </fieldset>

          {livePreview && (
            <LivePreview
              slug={slug}
              content={content}
              selected={typeof selected === "number" ? selected : null}
              selectedHidden={!!current?.hidden}
              onPick={setSelected}
              onClose={() => toggleLivePreview(false)}
            />
          )}
        </div>
      </div>

      <HistoryModal
        open={historyOpen}
        slug={slug}
        current={page.version}
        dirty={dirty}
        onClose={() => setHistoryOpen(false)}
        onRestored={async () => {
          setHistoryOpen(false);
          await reload();
          toast("success", "Old version copied into the draft. Check it, then publish.");
        }}
      />
    </SchemaFormProvider>
  );
}

function AddSection({ types, onAdd }: { types: JsonSchema[]; onAdd: (type: string) => void }) {
  const names = types
    .map((t) => String(t.properties?.type?.const ?? ""))
    .filter(Boolean)
    .sort((a, b) => sectionName(a).localeCompare(sectionName(b)));
  return (
    <div className="adm-addsection">
      <select
        className="adm-input"
        value=""
        aria-label="Add a section"
        onChange={(e) => e.target.value && onAdd(e.target.value)}
      >
        <option value="">+ Add a section…</option>
        {names.map((n) => (
          <option key={n} value={n}>
            {sectionName(n)}
          </option>
        ))}
      </select>
      <small className="adm-hint">Added below the selected section.</small>
    </div>
  );
}

function HistoryModal({
  open,
  slug,
  current,
  dirty,
  onClose,
  onRestored,
}: {
  open: boolean;
  slug: string;
  current: number;
  dirty: boolean;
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
    if (!window.confirm(`Copy version ${version} into the draft?${warn}`)) return;
    setBusy(version);
    try {
      await api(`/admin/pages/restore?${q(slug)}&version=${version}`, { method: "POST" });
      onRestored();
    } catch (err) {
      toast("error", errorMessage(err));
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
