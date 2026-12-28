"use client";

import type { MarketingSettings, PageSchemaType } from "@jp/schemas";
import Link from "next/link";
import { useMemo, useState } from "react";
import { cx } from "@/lib/cx";
import { ApiError, api, errorMessage, useApi } from "../api";
import { MediaPicker } from "../MediaPicker";
import {
  Badge,
  Button,
  Field,
  Loading,
  Notice,
  PageHeader,
  TextInput,
  formatDate,
  useToast,
  useUnsavedWarning,
} from "../ui";

type AuditPage = {
  slug: string;
  title: string;
  status: "published" | "published_with_draft" | "draft" | "hidden";
  hidden: boolean;
  pendingFirstPublish: boolean;
  version: number;
  publishedAt: string;
  updatedAt: string;
  seo: {
    title: string;
    description: string;
    ogImage?: string;
    canonicalUrl?: string;
    noIndex: boolean;
    noFollow: boolean;
    focusKeyword?: string;
    schemaType?: PageSchemaType;
  };
};

type SeoAuditResponse = { pages: AuditPage[] };
type MarketingSettingsResponse = { settings: MarketingSettings; updatedAt: string | null };

type TechnicalForm = {
  robotsTxt: string;
  orgName: string;
  orgUrl: string;
  orgLogoUrl: string;
  orgSameAsText: string;
};

const DEFAULT_ROBOTS_PLACEHOLDER = [
  "User-agent: *",
  "Allow: /",
  "Disallow: /admin/",
  "Disallow: /api/",
  "Disallow: /internal/",
].join("\n");

function toTechnicalForm(settings: MarketingSettings): TechnicalForm {
  return {
    robotsTxt: settings.robotsTxt ?? "",
    orgName: settings.organizationSchema?.name ?? "",
    orgUrl: settings.organizationSchema?.url ?? "",
    orgLogoUrl: settings.organizationSchema?.logoUrl ?? "",
    orgSameAsText: (settings.organizationSchema?.sameAs ?? []).join("\n"),
  };
}

function pageIssueCount(p: AuditPage): number {
  let issues = 0;
  const tLen = p.seo.title.trim().length;
  const dLen = p.seo.description.trim().length;
  if (tLen === 0 || tLen > 60) issues++;
  if (dLen === 0 || dLen > 160) issues++;
  if (!p.seo.ogImage) issues++;
  return issues;
}

export function MarketingSeo() {
  const [tab, setTab] = useState<"audit" | "technical">("audit");
  const [filter, setFilter] = useState<"all" | "issues" | "noindex">("all");
  const [query, setQuery] = useState("");
  const [logoPickerOpen, setLogoPickerOpen] = useState(false);

  const auditApi = useApi<SeoAuditResponse>("/admin/marketing/seo-audit");
  const settingsApi = useApi<MarketingSettingsResponse>("/admin/marketing/settings");
  const toast = useToast();

  const [draft, setDraft] = useState<TechnicalForm | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [savedBanner, setSavedBanner] = useState<{ at: string; revalidated: boolean } | null>(null);

  const serverForm = useMemo(
    () =>
      settingsApi.data
        ? toTechnicalForm(settingsApi.data.settings)
        : { robotsTxt: "", orgName: "", orgUrl: "", orgLogoUrl: "", orgSameAsText: "" },
    [settingsApi.data],
  );
  const form = draft ?? serverForm;
  const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(serverForm);
  useUnsavedWarning(dirty);

  function setField<K extends keyof TechnicalForm>(key: K, value: TechnicalForm[K]) {
    setDraft((prev) => ({ ...(prev ?? serverForm), [key]: value }));
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    setSavedBanner(null);
  }

  async function saveTechnical(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setSavedBanner(null);
    const sameAs = form.orgSameAsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    try {
      const res = await api<{
        ok: boolean;
        updatedAt: string | null;
        revalidated: boolean;
      }>("/admin/marketing/settings", {
        method: "PUT",
        body: {
          robotsTxt: form.robotsTxt,
          organizationSchema: {
            name: form.orgName,
            url: form.orgUrl,
            logoUrl: form.orgLogoUrl,
            sameAs,
          },
        },
      });
      await settingsApi.reload();
      setDraft(null);
      setSavedBanner({
        at: res.updatedAt ?? new Date().toISOString(),
        revalidated: res.revalidated,
      });
      toast("success", "Sitemap, robots.txt & Organization schema saved.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        setErrors(err.details);
        toast("error", "Please fix the highlighted fields.");
      } else {
        toast("error", errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  }

  const allPages = useMemo(() => auditApi.data?.pages ?? [], [auditApi.data]);

  const stats = useMemo(() => {
    let healthy = 0;
    let attention = 0;
    let nonIndexable = 0;
    for (const p of allPages) {
      if (p.seo.noIndex || p.hidden || p.pendingFirstPublish) nonIndexable++;
      if (pageIssueCount(p) === 0) healthy++;
      else attention++;
    }
    return { total: allPages.length, healthy, attention, nonIndexable };
  }, [allPages]);

  const visiblePages = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allPages.filter((p) => {
      if (filter === "issues" && pageIssueCount(p) === 0) return false;
      if (filter === "noindex" && !p.seo.noIndex && !p.hidden && !p.pendingFirstPublish) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        `/${p.slug}`.toLowerCase().includes(q) ||
        p.seo.title.toLowerCase().includes(q) ||
        (p.seo.focusKeyword ?? "").toLowerCase().includes(q)
      );
    });
  }, [allPages, filter, query]);

  return (
    <>
      <PageHeader
        title="SEO & Indexing"
        description="Audit per-page metadata health, manage robots.txt, preview sitemap.xml, and configure sitewide Organization JSON-LD."
        actions={
          <>
            <a href="/sitemap.xml" target="_blank" rel="noopener" className="adm-btn adm-btn--sm">
              sitemap.xml ↗
            </a>
            <a href="/robots.txt" target="_blank" rel="noopener" className="adm-btn adm-btn--sm">
              robots.txt ↗
            </a>
          </>
        }
      />

      <div className="adm-mkt-tabs" role="tablist" aria-label="SEO & Indexing views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "audit"}
          className={cx("adm-mkt-tab", tab === "audit" && "is-active")}
          onClick={() => setTab("audit")}
        >
          Page SEO Health Audit
          {auditApi.data && <span className="adm-mkt-tab__count">{stats.total}</span>}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "technical"}
          className={cx("adm-mkt-tab", tab === "technical" && "is-active")}
          onClick={() => setTab("technical")}
        >
          Sitemap, Robots &amp; Global Schema
          {dirty && <span className="adm-mkt-tab__dot" aria-label="Unsaved changes" />}
        </button>
      </div>

      {tab === "audit" ? (
        <>
          {auditApi.error && <Notice tone="error">{auditApi.error}</Notice>}
          {!auditApi.data ? (
            <Loading shape="table" rows={8} />
          ) : (
            <>
              <div className="adm-stats">
                <button
                  type="button"
                  className={cx("adm-stat adm-stat--btn", filter === "all" && "is-selected")}
                  onClick={() => setFilter("all")}
                >
                  <strong>{stats.total}</strong>
                  <span>Total CMS pages</span>
                </button>
                <div className="adm-stat">
                  <strong>{stats.healthy}</strong>
                  <span>SEO healthy (0 warnings)</span>
                </div>
                <button
                  type="button"
                  className={cx(
                    "adm-stat adm-stat--btn",
                    stats.attention > 0 && "is-highlight",
                    filter === "issues" && "is-selected",
                  )}
                  onClick={() => setFilter(filter === "issues" ? "all" : "issues")}
                >
                  <strong>{stats.attention}</strong>
                  <span>Pages needing SEO attention</span>
                </button>
                <button
                  type="button"
                  className={cx("adm-stat adm-stat--btn", filter === "noindex" && "is-selected")}
                  onClick={() => setFilter(filter === "noindex" ? "all" : "noindex")}
                >
                  <strong>{stats.nonIndexable}</strong>
                  <span>NoIndex / Hidden / Draft</span>
                </button>
              </div>

              <div className="adm-mkt-toolbar">
                <div className="adm-mkt-pills" role="group" aria-label="Filter pages">
                  {(
                    [
                      { id: "all", label: `All (${stats.total})` },
                      { id: "issues", label: `Needs Attention (${stats.attention})` },
                      { id: "noindex", label: `NoIndex / Hidden (${stats.nonIndexable})` },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={cx("adm-mkt-pill", filter === opt.id && "is-active")}
                      onClick={() => setFilter(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  className="adm-input adm-mkt-search"
                  placeholder="Filter by title, /slug, or focus keyword…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Filter SEO audit pages"
                />
              </div>

              <div className="adm-card adm-card--flush adm-mkt-tablewrap">
                <table className="adm-table adm-table--rows">
                  <thead>
                    <tr>
                      <th>Page</th>
                      <th>Slug</th>
                      <th>Status</th>
                      <th>Meta Title</th>
                      <th>Meta Description</th>
                      <th>OG Image</th>
                      <th>Indexable</th>
                      <th aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePages.map((p) => {
                      const tLen = p.seo.title.trim().length;
                      const dLen = p.seo.description.trim().length;
                      const titleState = tLen === 0 ? "missing" : tLen > 60 ? "over" : "ok";
                      const descState = dLen === 0 ? "missing" : dLen > 160 ? "over" : "ok";
                      return (
                        <tr key={p.slug || "__home__"}>
                          <td>
                            <strong>{p.title}</strong>
                            {p.seo.focusKeyword && (
                              <div className="adm-mkt-submeta">
                                Keyword: <span>{p.seo.focusKeyword}</span>
                              </div>
                            )}
                            {p.seo.schemaType && p.seo.schemaType !== "WebPage" && (
                              <div className="adm-mkt-submeta">Schema: {p.seo.schemaType}</div>
                            )}
                          </td>
                          <td className="adm-mono adm-nowrap">
                            {!p.hidden && !p.pendingFirstPublish ? (
                              <a href={`/${p.slug}`} target="_blank" rel="noopener">
                                /{p.slug}
                              </a>
                            ) : (
                              <span className="adm-muted">/{p.slug}</span>
                            )}
                          </td>
                          <td className="adm-nowrap">
                            {p.status === "published" && <Badge tone="green">Published</Badge>}
                            {p.status === "published_with_draft" && (
                              <Badge tone="blue">Live + Draft</Badge>
                            )}
                            {p.status === "draft" && <Badge tone="amber">Draft</Badge>}
                            {p.status === "hidden" && <Badge tone="neutral">Hidden</Badge>}
                          </td>
                          <td className="adm-nowrap">
                            {titleState === "missing" ? (
                              <Badge tone="red">Missing</Badge>
                            ) : titleState === "over" ? (
                              <Badge tone="amber">{tLen} / 60 (Too long)</Badge>
                            ) : (
                              <Badge tone="green">{tLen} / 60</Badge>
                            )}
                          </td>
                          <td className="adm-nowrap">
                            {descState === "missing" ? (
                              <Badge tone="red">Missing</Badge>
                            ) : descState === "over" ? (
                              <Badge tone="amber">{dLen} / 160 (Too long)</Badge>
                            ) : (
                              <Badge tone="green">{dLen} / 160</Badge>
                            )}
                          </td>
                          <td className="adm-nowrap">
                            {p.seo.ogImage ? (
                              <Badge tone="green">Set</Badge>
                            ) : (
                              <Badge tone="amber">Missing</Badge>
                            )}
                          </td>
                          <td className="adm-nowrap">
                            {p.pendingFirstPublish ? (
                              <Badge tone="neutral">Unpublished</Badge>
                            ) : p.hidden ? (
                              <Badge tone="neutral">Hidden</Badge>
                            ) : p.seo.noIndex ? (
                              <Badge tone="red">NoIndex</Badge>
                            ) : (
                              <Badge tone="green">Indexable</Badge>
                            )}
                            {p.seo.noFollow && (
                              <>
                                {" "}
                                <Badge tone="amber">NoFollow</Badge>
                              </>
                            )}
                          </td>
                          <td className="adm-nowrap">
                            <Link
                              href={`/admin/pages/edit?slug=${encodeURIComponent(p.slug)}`}
                              className="adm-btn adm-btn--sm"
                            >
                              Edit
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                    {visiblePages.length === 0 && (
                      <tr>
                        <td colSpan={8} className="adm-muted">
                          No pages match this filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      ) : (
        <>
          {settingsApi.error && <Notice tone="error">{settingsApi.error}</Notice>}
          {savedBanner && (
            <Notice tone="success">
              <strong>Technical SEO settings saved.</strong>{" "}
              {savedBanner.revalidated
                ? "Public robots.txt and Organization JSON-LD revalidated immediately."
                : "Saved to database (public cache will refresh on next build)."}{" "}
              <span className="adm-muted">({formatDate(savedBanner.at)})</span>
            </Notice>
          )}
          {!settingsApi.data ? (
            <Loading shape="form" rows={6} />
          ) : (
            <form onSubmit={saveTechnical} noValidate>
              {/* Live Technical Endpoints Card */}
              <section className="adm-card adm-mkt-master">
                <div className="adm-mkt-master__row">
                  <div>
                    <h2>Dynamic Technical SEO Endpoints</h2>
                    <p className="adm-muted">
                      <code>/sitemap.xml</code> is generated dynamically from all published pages
                      excluding <code>noindex</code> and hidden pages. <code>/robots.txt</code>{" "}
                      automatically enforces <code>Disallow: /admin/</code> and links to your
                      sitemap.
                    </p>
                  </div>
                  <div className="adm-inline">
                    <a href="/sitemap.xml" target="_blank" rel="noopener" className="adm-btn">
                      Preview /sitemap.xml ↗
                    </a>
                    <a href="/robots.txt" target="_blank" rel="noopener" className="adm-btn">
                      Preview /robots.txt ↗
                    </a>
                  </div>
                </div>
              </section>

              <div className="adm-grid2">
                {/* Custom robots.txt Editor */}
                <section className="adm-card">
                  <h2>Custom robots.txt Rules</h2>
                  <Field
                    label="robots.txt Content"
                    htmlFor="mkt-robots-txt"
                    error={errors.robotsTxt}
                    hint="Leave blank to use the default rules. Disallow: /admin/ and the Sitemap URL are always appended automatically if omitted."
                  >
                    <textarea
                      id="mkt-robots-txt"
                      className="adm-input adm-mono"
                      rows={10}
                      value={form.robotsTxt}
                      onChange={(e) => setField("robotsTxt", e.target.value)}
                      placeholder={DEFAULT_ROBOTS_PLACEHOLDER}
                      spellCheck={false}
                    />
                  </Field>
                  {form.robotsTxt.trim() && (
                    <Button size="sm" variant="ghost" onClick={() => setField("robotsTxt", "")}>
                      Reset to default robots.txt
                    </Button>
                  )}
                </section>

                {/* Global Organization JSON-LD */}
                <section className="adm-card">
                  <h2>Organization JSON-LD Schema</h2>
                  <TextInput
                    label="Organization Name"
                    placeholder="Jami Partners"
                    hint="Overrides the sitewide schema.org Organization name."
                    value={form.orgName}
                    error={errors["organizationSchema.name"]}
                    onValue={(v) => setField("orgName", v)}
                  />
                  <TextInput
                    label="Organization Website URL"
                    type="url"
                    placeholder="https://jamipartners.com"
                    hint="Canonical homepage URL for schema.org Organization & WebSite."
                    value={form.orgUrl}
                    error={errors["organizationSchema.url"]}
                    onValue={(v) => setField("orgUrl", v)}
                  />
                  <div className="adm-field">
                    <label htmlFor="mkt-org-logo">Organization Logo URL</label>
                    <div className="adm-inline">
                      <input
                        id="mkt-org-logo"
                        className="adm-input"
                        value={form.orgLogoUrl}
                        placeholder="/assets/images/logo.png or https://..."
                        onChange={(e) => setField("orgLogoUrl", e.target.value)}
                      />
                      <Button size="sm" onClick={() => setLogoPickerOpen(true)}>
                        Media…
                      </Button>
                    </div>
                    {errors["organizationSchema.logoUrl"] ? (
                      <small className="adm-error" role="alert">
                        {errors["organizationSchema.logoUrl"]}
                      </small>
                    ) : (
                      <small className="adm-hint">
                        Site path or https:// URL rendered in schema.org{" "}
                        <code>Organization.logo</code>.
                      </small>
                    )}
                  </div>
                  <Field
                    label="Social & Profile Links (sameAs)"
                    htmlFor="mkt-org-sameas"
                    error={errors["organizationSchema.sameAs"]}
                    hint="One full https:// URL per line (LinkedIn, X/Twitter, GitHub, Crunchbase, etc.)."
                  >
                    <textarea
                      id="mkt-org-sameas"
                      className="adm-input adm-mono"
                      rows={4}
                      value={form.orgSameAsText}
                      onChange={(e) => setField("orgSameAsText", e.target.value)}
                      placeholder={
                        "https://www.linkedin.com/company/jamipartners\nhttps://x.com/jamipartners"
                      }
                      spellCheck={false}
                    />
                  </Field>
                </section>
              </div>

              <div className="adm-mkt-actions">
                <Button type="submit" variant="primary" busy={busy} disabled={!dirty && !busy}>
                  Save technical SEO settings
                </Button>
                {dirty && (
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onClick={() => {
                      setDraft(null);
                      setErrors({});
                      setSavedBanner(null);
                    }}
                  >
                    Discard unsaved changes
                  </Button>
                )}
              </div>
            </form>
          )}

          <MediaPicker
            open={logoPickerOpen}
            onClose={() => setLogoPickerOpen(false)}
            onPick={(img) => {
              setField("orgLogoUrl", img.src);
              setLogoPickerOpen(false);
            }}
          />
        </>
      )}
    </>
  );
}
