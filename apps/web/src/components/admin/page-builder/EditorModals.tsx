"use client";

import { seoSchema, slugSchema, type PageSchemaType, type Seo } from "@jp/schemas";
import { useId, useState } from "react";
import { Select, type SelectOption } from "@/components/ui/Select";
import { cx } from "@/lib/cx";
import { ApiError, api, errorMessage } from "../api";
import { ImageThumb } from "../ImageThumb";
import { MediaPicker } from "../MediaPicker";
import { Button, Modal, Notice } from "../ui";
import { BlueprintGallery } from "./BlueprintGallery";
import {
  MenuPlacementPicker,
  type PlacementState,
  initialPlacements,
  toPlacements,
  useNavigation,
} from "./MenuPlacement";
import { BLUEPRINT_LIST, type BlueprintId, buildBlueprintContent } from "./blueprints";

export const SCHEMA_TYPES: SelectOption<PageSchemaType>[] = [
  { value: "WebPage", label: "WebPage (default)" },
  { value: "Service", label: "Service" },
  { value: "SoftwareApplication", label: "SoftwareApplication" },
  { value: "Article", label: "Article" },
  { value: "None", label: "None (disable page schema)" },
];

export type PageSummary = {
  slug: string;
  title: string;
  version: number;
  publishedAt: string;
  hasDraft: boolean;
  draftUpdatedAt: string | null;
  hidden: boolean;
  /** Created in the admin and not published yet (hidden until the first publish). */
  pendingFirstPublish?: boolean;
};

function slugifyTitle(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9/\s-]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/\/{2,}/g, "/")
    .replace(/^\/+|\/+$/g, "");
}

/* -------------------------------------------------------------------------- */
/* SEO & Open Graph Modal                                                     */
/* -------------------------------------------------------------------------- */

export function SeoModal({
  open,
  slug,
  seo,
  onClose,
  onApply,
}: {
  open: boolean;
  slug: string;
  seo: Record<string, unknown>;
  onClose: () => void;
  onApply: (nextSeo: Seo) => void;
}) {
  if (!open) return null;
  return <SeoModalInner slug={slug} seo={seo} onClose={onClose} onApply={onApply} />;
}

function SeoModalInner({
  slug,
  seo,
  onClose,
  onApply,
}: {
  slug: string;
  seo: Record<string, unknown>;
  onClose: () => void;
  onApply: (nextSeo: Seo) => void;
}) {
  const titleId = useId();
  const descId = useId();
  const ogId = useId();
  const canonicalId = useId();
  const keywordId = useId();
  const schemaId = useId();

  const [title, setTitle] = useState(typeof seo.title === "string" ? seo.title : "");
  const [description, setDescription] = useState(
    typeof seo.description === "string" ? seo.description : "",
  );
  const [ogImage, setOgImage] = useState(typeof seo.ogImage === "string" ? seo.ogImage : "");
  const [canonicalUrl, setCanonicalUrl] = useState(
    typeof seo.canonicalUrl === "string" ? seo.canonicalUrl : "",
  );
  const [focusKeyword, setFocusKeyword] = useState(
    typeof seo.focusKeyword === "string" ? seo.focusKeyword : "",
  );
  const [schemaType, setSchemaType] = useState<PageSchemaType>(
    (typeof seo.schemaType === "string" ? seo.schemaType : "WebPage") as PageSchemaType,
  );
  const [noIndex, setNoIndex] = useState(seo.noIndex === true);
  const [noFollow, setNoFollow] = useState(seo.noFollow === true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const titleLen = title.length;
  const descLen = description.length;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedOg = ogImage.trim();
    const trimmedCanonical = canonicalUrl.trim();
    const trimmedKeyword = focusKeyword.trim();
    const candidate = {
      title: title.trim(),
      description: description.trim(),
      ...(trimmedOg ? { ogImage: trimmedOg } : {}),
      ...(trimmedCanonical ? { canonicalUrl: trimmedCanonical } : {}),
      ...(trimmedKeyword ? { focusKeyword: trimmedKeyword } : {}),
      ...(schemaType !== "WebPage" ? { schemaType } : {}),
      ...(noIndex ? { noIndex: true } : {}),
      ...(noFollow ? { noFollow: true } : {}),
    };
    const parsed = seoSchema.safeParse(candidate);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(
        issue?.path[0] === "ogImage"
          ? "Open Graph image must start with / (site upload) or https://."
          : (issue?.message ?? "Please check the SEO fields."),
      );
      return;
    }
    onApply(parsed.data);
    onClose();
  }

  return (
    <>
      <Modal
        open
        title="SEO & Open Graph"
        onClose={onClose}
        footer={
          <>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="adm-seo-form">
              Apply SEO Settings
            </Button>
          </>
        }
      >
        <form id="adm-seo-form" className="adm-pbmodal" onSubmit={submit}>
          {error && <Notice tone="error">{error}</Notice>}

          <div className="adm-field">
            <div className="adm-pbmodal__labelrow">
              <label htmlFor={titleId}>Search Title</label>
              <span
                className={cx(
                  "adm-pbmodal__counter",
                  titleLen > 60 ? "is-over" : titleLen >= 35 ? "is-good" : undefined,
                )}
              >
                {titleLen} / 60
              </span>
            </div>
            <input
              id={titleId}
              className="adm-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Compelling search & browser tab title (≤ 60 chars)"
            />
          </div>

          <div className="adm-field">
            <div className="adm-pbmodal__labelrow">
              <label htmlFor={descId}>Meta Description</label>
              <span
                className={cx(
                  "adm-pbmodal__counter",
                  descLen > 160 ? "is-over" : descLen >= 90 ? "is-good" : undefined,
                )}
              >
                {descLen} / 160
              </span>
            </div>
            <textarea
              id={descId}
              className="adm-input"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Concise summary shown in Google search snippets and social shares (≤ 160 chars)"
            />
          </div>

          <div className="adm-field">
            <label htmlFor={ogId}>
              Open Graph Sharing Image <span className="adm-optional">(optional)</span>
            </label>
            <div className="adm-pbmodal__og">
              <div className="adm-pbmodal__og-thumb">
                {ogImage.trim() ? (
                  <ImageThumb src={ogImage.trim()} title="Open Graph preview" />
                ) : (
                  <span>Default site OG</span>
                )}
              </div>
              <div className="adm-pbmodal__og-controls">
                <input
                  id={ogId}
                  className="adm-input"
                  value={ogImage}
                  onChange={(e) => setOgImage(e.target.value)}
                  placeholder="/uploads/... or https://..."
                />
                <div className="adm-inline">
                  <Button size="sm" onClick={() => setPickerOpen(true)}>
                    {ogImage.trim() ? "Change image…" : "Choose from Media…"}
                  </Button>
                  {ogImage.trim() && (
                    <Button size="sm" variant="ghost" onClick={() => setOgImage("")}>
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="adm-grid2">
            <div className="adm-field">
              <label htmlFor={keywordId}>
                Focus Keyword <span className="adm-optional">(optional)</span>
              </label>
              <input
                id={keywordId}
                className="adm-input"
                value={focusKeyword}
                onChange={(e) => setFocusKeyword(e.target.value)}
                placeholder="e.g. cloud engineering services"
              />
            </div>

            <div className="adm-field">
              <label htmlFor={schemaId}>Schema.org Type</label>
              <Select
                id={schemaId}
                className="adm-input"
                value={schemaType}
                onChange={setSchemaType}
                options={SCHEMA_TYPES}
              />
            </div>
          </div>

          <div className="adm-field">
            <label htmlFor={canonicalId}>
              Canonical URL <span className="adm-optional">(optional)</span>
            </label>
            <input
              id={canonicalId}
              className="adm-input adm-mono"
              value={canonicalUrl}
              onChange={(e) => setCanonicalUrl(e.target.value)}
              placeholder={`/${slug} or https://jamipartners.com/${slug}`}
            />
          </div>

          <div className="adm-inline">
            <label className="adm-check">
              <input
                type="checkbox"
                checked={noIndex}
                onChange={(e) => setNoIndex(e.target.checked)}
              />{" "}
              NoIndex (exclude from search &amp; sitemap)
            </label>
            <label className="adm-check">
              <input
                type="checkbox"
                checked={noFollow}
                onChange={(e) => setNoFollow(e.target.checked)}
              />{" "}
              NoFollow
            </label>
          </div>

          <div className="adm-pbmodal__serp" aria-label="Google search result preview">
            <span className="adm-pbmodal__serp-eyebrow">Search Snippet Preview</span>
            <span className="adm-pbmodal__serp-url">
              {canonicalUrl.trim() || `https://jamipartners.com/${slug}`}
            </span>
            <strong className="adm-pbmodal__serp-title">
              {title.trim() || "Untitled Page — Jami Partners"}
            </strong>
            <p className="adm-pbmodal__serp-desc">
              {description.trim() ||
                "Add a concise meta description up to 160 characters to control how this page appears in Google and social previews."}
            </p>
            {noIndex && <span className="adm-ri__serp-badge">Excluded from search (noindex)</span>}
          </div>
        </form>
      </Modal>

      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={(img) => {
          setOgImage(img.src);
          setPickerOpen(false);
        }}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* + New Page Modal (POST /api/admin/pages)                                   */
/* -------------------------------------------------------------------------- */

export function NewPageModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (page: PageSummary) => void;
}) {
  if (!open) return null;
  return <NewPageModalInner onClose={onClose} onCreated={onCreated} />;
}

function NewPageModalInner({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (page: PageSummary) => void;
}) {
  const titleId = useId();
  const slugId = useId();

  // Step 1: title and address. Step 2: pick a template from the visual gallery.
  // Step 3: where the page is linked in the menus, or "No menu link".
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [linkLabel, setLinkLabel] = useState("");
  /** The menu choices once the editor changed one; until then, what the menus suggest. */
  const [ownPlacements, setOwnPlacements] = useState<PlacementState | null>(null);
  const [noLinks, setNoLinks] = useState(false);
  const { data: navData, error: navError } = useNavigation();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [blueprintId, setBlueprintId] = useState<BlueprintId>("service-page");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const selectedBlueprint = BLUEPRINT_LIST.find((b) => b.id === blueprintId) ?? BLUEPRINT_LIST[0]!;
  const cleanTitle = title.trim();
  const cleanSlug = slug.trim().replace(/^\/+|\/+$/g, "");

  function onTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    // The menu choices were made for the old title.
    setLinkLabel("");
    setOwnPlacements(null);
    setNoLinks(false);
    if (!slugTouched) setSlug(slugifyTitle(nextTitle));
  }

  /** Check the details, and that the address is free, before showing the gallery. */
  async function goToTemplates(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    if (!cleanTitle) {
      setFieldErrors({ title: "Enter a page title." });
      return;
    }
    if (!cleanSlug) {
      setFieldErrors({ slug: "Enter a URL path (e.g. services/cloud-engineering)." });
      return;
    }
    if (!slugSchema.safeParse(cleanSlug).success) {
      setFieldErrors({
        slug: "Use lowercase letters, numbers, hyphens, and slashes (e.g. services/odoo-erp).",
      });
      return;
    }
    setBusy(true);
    try {
      const { pages } = await api<{ pages: PageSummary[] }>("/admin/pages");
      if (pages.some((p) => p.slug === cleanSlug)) {
        setFieldErrors({ slug: "A page with this path already exists." });
        return;
      }
      setSlug(cleanSlug);
      setStep(2);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  /** The menu choices to start from: entries already named like the page are ticked. */
  function suggestedPlacements() {
    const { description } = buildBlueprintContent(blueprintId, {
      title: cleanTitle,
      slug: cleanSlug,
    }).seo;
    return initialPlacements(description.slice(0, 300), cleanTitle, navData?.navigation);
  }

  /** On to the menus step, with the link text filled in from the page. */
  function goToMenus(id: BlueprintId = blueprintId) {
    setBlueprintId(id);
    if (!linkLabel.trim()) setLinkLabel(cleanTitle);
    setError(null);
    setStep(3);
  }

  async function create(placements: PlacementState) {
    setError(null);
    const navPlacements = noLinks
      ? []
      : toPlacements(placements, linkLabel.trim() || cleanTitle.slice(0, 80), navData?.navigation);
    setBusy(true);
    try {
      const content = buildBlueprintContent(blueprintId, { title: cleanTitle, slug: cleanSlug });
      const res = await api<{ page: PageSummary }>("/admin/pages", {
        method: "POST",
        body: { slug: cleanSlug, title: cleanTitle, content, navPlacements },
      });
      onCreated(res.page);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.details).length > 0) {
        setFieldErrors(err.details);
        // A problem with the title or address is fixed on the first step.
        if (err.details.slug || err.details.title) setStep(1);
        else if (Object.keys(err.details).some((k) => k.startsWith("navPlacements"))) {
          setError("Check the menu choices: every link needs text.");
          return;
        }
      }
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (step === 3) {
    const placements = ownPlacements ?? suggestedPlacements();
    const chosen = Object.values(placements).filter((p) => p.on);
    const needsText = chosen.some((p) => p.existing === undefined) && !linkLabel.trim();
    const ready = noLinks || (chosen.length > 0 && !needsText);
    return (
      <Modal
        open
        size="wide"
        title={`Add “${cleanTitle}” to the menus`}
        onClose={onClose}
        footer={
          <>
            <span className="adm-bpg__footnote">
              /{cleanSlug} · {selectedBlueprint.name}
            </span>
            <Button variant="ghost" onClick={() => setStep(2)} disabled={busy}>
              ← Back
            </Button>
            <Button
              variant="primary"
              busy={busy}
              disabled={!ready}
              onClick={() => void create(placements)}
            >
              Create page
            </Button>
          </>
        }
      >
        {error && <Notice tone="error">{error}</Notice>}
        <MenuPlacementPicker
          label={linkLabel}
          onLabelChange={setLinkLabel}
          value={placements}
          onChange={(next) => {
            setOwnPlacements(next);
            setNoLinks(false);
          }}
          noLinks={noLinks}
          onNoLinksChange={(on) => {
            setNoLinks(on);
            // Either no link, or the menus ticked: never both.
            const off = { ...placements };
            for (const area of Object.keys(off) as (keyof PlacementState)[]) {
              off[area] = { ...off[area], on: false };
            }
            setOwnPlacements(off);
          }}
          nav={navData?.navigation}
          error={navError}
        />
      </Modal>
    );
  }

  if (step === 2) {
    return (
      <Modal
        open
        size="xl"
        title={`Choose a template for “${cleanTitle}”`}
        onClose={onClose}
        footer={
          <>
            <span className="adm-bpg__footnote">
              /{cleanSlug} · {selectedBlueprint.name}
            </span>
            <Button variant="ghost" onClick={() => setStep(1)} disabled={busy}>
              ← Back
            </Button>
            <Button variant="primary" onClick={() => goToMenus()}>
              Next: add to menus →
            </Button>
          </>
        }
      >
        {error && <Notice tone="error">{error}</Notice>}
        <BlueprintGallery
          title={cleanTitle}
          slug={cleanSlug}
          value={blueprintId}
          onChange={setBlueprintId}
          onChoose={(id) => goToMenus(id)}
        />
      </Modal>
    );
  }

  return (
    <Modal
      open
      title="Create New Page"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="adm-newpage-form" busy={busy}>
            Next: choose a template →
          </Button>
        </>
      }
    >
      <form id="adm-newpage-form" className="adm-pbmodal" onSubmit={goToTemplates}>
        {error && <Notice tone="error">{error}</Notice>}

        <div className={cx("adm-field", fieldErrors.title && "adm-field--error")}>
          <label htmlFor={titleId}>Page Title</label>
          <input
            id={titleId}
            className="adm-input"
            autoFocus
            required
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="e.g. Odoo ERP Implementation"
          />
          {fieldErrors.title && <small className="adm-error">{fieldErrors.title}</small>}
        </div>

        <div className={cx("adm-field", fieldErrors.slug && "adm-field--error")}>
          <label htmlFor={slugId}>URL Path</label>
          <div className="adm-pbmodal__slugbox">
            <span className="adm-pbmodal__slugprefix">/</span>
            <input
              id={slugId}
              className="adm-pbmodal__sluginput"
              required
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              placeholder="services/odoo-erp-implementation"
            />
          </div>
          {fieldErrors.slug ? (
            <small className="adm-error">{fieldErrors.slug}</small>
          ) : (
            <small className="adm-hint">
              Lowercase words separated by hyphens (`services/ai-development`,
              `case-studies/fintech`). You choose the page layout on the next step.
            </small>
          )}
        </div>
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Delete Page Modal (DELETE /api/admin/pages)                                */
/* -------------------------------------------------------------------------- */

export type DeletablePage = {
  slug: string;
  title: string;
  hidden?: boolean;
  pendingFirstPublish?: boolean;
};

/**
 * Delete a page (never the home page). A page visitors can see is confirmed by typing its
 * address; a new or hidden page by one click. Menu links to it are removed by the server.
 */
export function DeletePageModal({
  page,
  onClose,
  onDeleted,
}: {
  page: DeletablePage | null;
  onClose: () => void;
  onDeleted: (page: DeletablePage, result: { menuLinksRemoved: number }) => void;
}) {
  if (!page) return null;
  return (
    <DeletePageModalInner key={page.slug} page={page} onClose={onClose} onDeleted={onDeleted} />
  );
}

function DeletePageModalInner({
  page,
  onClose,
  onDeleted,
}: {
  page: DeletablePage;
  onClose: () => void;
  onDeleted: (page: DeletablePage, result: { menuLinksRemoved: number }) => void;
}) {
  const inputId = useId();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const path = `/${page.slug}`;
  const isNew = page.pendingFirstPublish === true;
  const isLive = !page.hidden;
  const matches = typed.trim().replace(/\/+$/, "") === path;

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ menuLinksRemoved: number }>(
        `/admin/pages?slug=${encodeURIComponent(page.slug)}`,
        { method: "DELETE" },
      );
      onDeleted(page, r);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      title={`Delete “${page.title}”?`}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="danger"
            className="adm-dialog__confirm"
            busy={busy}
            disabled={isLive && !matches}
            onClick={() => void remove()}
          >
            Delete page
          </Button>
        </>
      }
    >
      {error && <Notice tone="error">{error}</Notice>}
      <p className="adm-dialog__message">
        {isNew
          ? `This new page has never been published. Deleting it removes ${path} and everything in it.`
          : isLive
            ? `${path} is live. After deleting it, visitors and search engines get “page not found”.`
            : `${path} is hidden from the site. Deleting it removes it for good.`}
      </p>
      <ul className="adm-delpage__list">
        <li>
          The page, its draft and its whole version history are deleted. This can&apos;t be undone.
        </li>
        <li>Links to it in the header menu and footer are removed.</li>
        {!isNew && (
          <li>
            Links to it inside other pages are not changed. Add a redirect under Redirects to send
            old links somewhere useful.
          </li>
        )}
      </ul>
      {isLive && (
        <div className="adm-field">
          <label htmlFor={inputId}>
            Type <strong>{path}</strong> to confirm
          </label>
          <input
            id={inputId}
            className="adm-input"
            autoFocus
            autoComplete="off"
            value={typed}
            placeholder={path}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches && !busy) void remove();
            }}
          />
        </div>
      )}
    </Modal>
  );
}
