"use client";

import { seoSchema, slugSchema, type Seo } from "@jp/schemas";
import { useId, useState } from "react";
import { cx } from "@/lib/cx";
import { ApiError, api, errorMessage } from "../api";
import { ImageThumb } from "../ImageThumb";
import { MediaPicker } from "../MediaPicker";
import { Button, Modal, Notice } from "../ui";
import {
  BLUEPRINT_CATEGORIES,
  BLUEPRINT_LIST,
  type BlueprintId,
  buildBlueprintContent,
} from "./blueprints";

export type PageSummary = {
  slug: string;
  title: string;
  version: number;
  publishedAt: string;
  hasDraft: boolean;
  draftUpdatedAt: string | null;
  hidden: boolean;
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

  const [title, setTitle] = useState(typeof seo.title === "string" ? seo.title : "");
  const [description, setDescription] = useState(
    typeof seo.description === "string" ? seo.description : "",
  );
  const [ogImage, setOgImage] = useState(typeof seo.ogImage === "string" ? seo.ogImage : "");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const titleLen = title.length;
  const descLen = description.length;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedOg = ogImage.trim();
    const candidate = {
      title: title.trim(),
      description: description.trim(),
      ...(trimmedOg ? { ogImage: trimmedOg } : {}),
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

          <div className="adm-pbmodal__serp" aria-label="Google search result preview">
            <span className="adm-pbmodal__serp-eyebrow">Search Snippet Preview</span>
            <span className="adm-pbmodal__serp-url">https://jamipartners.com/{slug}</span>
            <strong className="adm-pbmodal__serp-title">
              {title.trim() || "Untitled Page — Jami Partners"}
            </strong>
            <p className="adm-pbmodal__serp-desc">
              {description.trim() ||
                "Add a concise meta description up to 160 characters to control how this page appears in Google and social previews."}
            </p>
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
  const bpId = useId();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [blueprintId, setBlueprintId] = useState<BlueprintId>("service-page");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const selectedBlueprint = BLUEPRINT_LIST.find((b) => b.id === blueprintId) ?? BLUEPRINT_LIST[0]!;

  function deriveSlug(nextTitle: string, bpIdValue: BlueprintId) {
    const bp = BLUEPRINT_LIST.find((b) => b.id === bpIdValue);
    const base = slugifyTitle(nextTitle);
    if (!base) return "";
    const prefix = bp?.defaultSlugPrefix ?? "";
    return prefix && !base.startsWith(prefix) ? `${prefix}${base}` : base;
  }

  function onTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    if (!slugTouched) {
      setSlug(deriveSlug(nextTitle, blueprintId));
    }
  }

  function onBlueprintChange(nextBp: BlueprintId) {
    setBlueprintId(nextBp);
    if (!slugTouched && title.trim()) {
      setSlug(deriveSlug(title, nextBp));
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const cleanTitle = title.trim();
    const cleanSlug = (slug.trim() || deriveSlug(cleanTitle, blueprintId)).replace(
      /^\/+|\/+$/g,
      "",
    );

    if (!cleanTitle) {
      setFieldErrors({ title: "Enter a page title." });
      return;
    }
    if (!cleanSlug) {
      setFieldErrors({ slug: "Enter a URL path (e.g. services/cloud-engineering)." });
      return;
    }
    const slugCheck = slugSchema.safeParse(cleanSlug);
    if (!slugCheck.success) {
      setFieldErrors({
        slug: "Use lowercase letters, numbers, hyphens, and slashes (e.g. services/odoo-erp).",
      });
      return;
    }

    setBusy(true);
    try {
      const content = buildBlueprintContent(blueprintId, {
        title: cleanTitle,
        slug: cleanSlug,
      });
      const res = await api<{ page: PageSummary }>("/admin/pages", {
        method: "POST",
        body: { slug: cleanSlug, title: cleanTitle, content },
      });
      onCreated(res.page);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.details).length > 0) {
        setFieldErrors(err.details);
        setError(err.message);
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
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
            Create & Open Page
          </Button>
        </>
      }
    >
      <form id="adm-newpage-form" className="adm-pbmodal" onSubmit={submit}>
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
              `case-studies/fintech`).
            </small>
          )}
        </div>

        <div className="adm-field">
          <label htmlFor={bpId}>Starting Blueprint</label>
          <select
            id={bpId}
            className="adm-input"
            value={blueprintId}
            onChange={(e) => onBlueprintChange(e.target.value as BlueprintId)}
          >
            {BLUEPRINT_CATEGORIES.map((cat) => (
              <optgroup key={cat} label={cat}>
                {BLUEPRINT_LIST.filter((b) => b.category === cat).map((bp) => (
                  <option key={bp.id} value={bp.id}>
                    {bp.name} ({bp.badge})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <div className="adm-pbmodal__bpcard">
            <div className="adm-pbmodal__bpcard-head">
              <strong>{selectedBlueprint.name}</strong>
              <span className="adm-badge adm-badge--green">{selectedBlueprint.badge}</span>
            </div>
            <p>{selectedBlueprint.description}</p>
          </div>
        </div>
      </form>
    </Modal>
  );
}
