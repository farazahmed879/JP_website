"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { cx } from "@/lib/cx";
import { api, errorMessage, useApi } from "../api";
import { Icon } from "../icons";
import { DeletePageModal, NewPageModal } from "../page-builder/EditorModals";
import {
  Badge,
  Button,
  Empty,
  Loading,
  Modal,
  Notice,
  PageHeader,
  formatDate,
  useToast,
} from "../ui";

type PageRow = {
  slug: string;
  title: string;
  version: number;
  publishedAt: string;
  hasDraft: boolean;
  draftUpdatedAt: string | null;
  hidden: boolean;
  pendingFirstPublish?: boolean;
};

type Filter = "all" | "active" | "drafts" | "hidden";

const FILTERS: {
  id: Filter;
  label: string;
  empty: string;
  match: (p: PageRow) => boolean;
}[] = [
  { id: "all", label: "All pages", empty: "No pages yet.", match: () => true },
  {
    id: "active",
    label: "Active",
    empty: "No pages are live on the site.",
    match: (p) => !p.hidden && !p.pendingFirstPublish,
  },
  {
    id: "drafts",
    label: "Drafts",
    empty: "No drafts: everything is published.",
    match: (p) => p.hasDraft || p.pendingFirstPublish === true,
  },
  {
    id: "hidden",
    label: "Hidden",
    empty: "No hidden pages.",
    match: (p) => p.hidden && !p.pendingFirstPublish,
  },
];

export function PagesList() {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [newPageOpen, setNewPageOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<PageRow | null>(null);
  const { data, error, setData, reload } = useApi<{ pages: PageRow[] }>("/admin/pages");
  const toast = useToast();
  const [confirmHide, setConfirmHide] = useState<PageRow | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState<PageRow | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  // Draft rows start expanded under their live page row; users can collapse/expand per page.
  const [collapsedDrafts, setCollapsedDrafts] = useState<Set<string>>(() => new Set());

  const toggleDraftRow = (slug: string) => {
    setCollapsedDrafts((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  async function discardPageDraft(page: PageRow) {
    setBusySlug(page.slug);
    try {
      await api(`/admin/pages/draft?slug=${encodeURIComponent(page.slug)}`, { method: "DELETE" });
      toast("success", `Draft discarded for “${page.title}”. Live page is unchanged.`);
      setConfirmDiscard(null);
      reload();
    } catch (err) {
      toast("error", errorMessage(err));
    } finally {
      setBusySlug(null);
    }
  }

  async function setHidden(page: PageRow, hidden: boolean) {
    setBusySlug(page.slug);
    try {
      await api(`/admin/pages/visibility?slug=${encodeURIComponent(page.slug)}`, {
        method: "POST",
        body: { hidden },
      });
      setData((d) =>
        d
          ? {
              pages: d.pages.map((p) =>
                // Shown or hidden on purpose: no longer waiting for its first publish.
                p.slug === page.slug ? { ...p, hidden, pendingFirstPublish: false } : p,
              ),
            }
          : d,
      );
      toast(
        "success",
        hidden ? `“${page.title}” is hidden from the site.` : `“${page.title}” is visible again.`,
      );
      setConfirmHide(null);
    } catch (err) {
      toast("error", errorMessage(err));
    } finally {
      setBusySlug(null);
    }
  }

  const activeFilter = FILTERS.find((f) => f.id === filter)!;
  const pages = data?.pages.filter(activeFilter.match) ?? [];

  return (
    <>
      <PageHeader
        title="Pages"
        description="Choose a page to edit its text, images and sections. Changes are saved as a draft until you publish."
        actions={
          <Button variant="primary" onClick={() => setNewPageOpen(true)}>
            + New page
          </Button>
        }
      />
      {data && (
        <div className="adm-tabs" role="tablist" aria-label="Show pages">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label} ({data.pages.filter(f.match).length})
            </button>
          ))}
        </div>
      )}
      {error && <Notice tone="error">{error}</Notice>}
      {!data ? (
        <Loading shape="table" />
      ) : pages.length === 0 ? (
        <Empty>{activeFilter.empty}</Empty>
      ) : (
        <div className="adm-card adm-card--flush">
          <table className="adm-table adm-table--rows adm-pages-table">
            <thead>
              <tr>
                <th>Page</th>
                <th>Address</th>
                <th>Status</th>
                <th>Last published</th>
                <th className="adm-actions-col">
                  <span className="adm-visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => {
                const editHref = `/admin/pages/edit?slug=${encodeURIComponent(p.slug)}`;
                const previewHref = p.slug ? `/admin/preview/${p.slug}` : "/admin/preview";
                const isHome = p.slug === "";
                const draftOpen = p.hasDraft && !collapsedDrafts.has(p.slug);
                return (
                  <Fragment key={p.slug}>
                    <tr className={cx(p.hidden && "is-hidden", draftOpen && "adm-pages-hasdraft")}>
                      <td>
                        <div className="adm-pages-titlecell">
                          {p.hasDraft ? (
                            <button
                              type="button"
                              className="adm-pages-accbtn"
                              onClick={() => toggleDraftRow(p.slug)}
                              aria-expanded={draftOpen}
                              aria-label={
                                draftOpen
                                  ? `Collapse draft for ${p.title}`
                                  : `Expand draft for ${p.title}`
                              }
                              title={draftOpen ? "Hide draft row" : "Show draft row"}
                            >
                              <span className={cx("adm-lp__chev-icon", draftOpen && "is-open")}>
                                ▸
                              </span>
                            </button>
                          ) : (
                            <span className="adm-pages-accspacer" aria-hidden="true" />
                          )}
                          <Link href={editHref} className="adm-rowlink">
                            {p.title}
                          </Link>
                        </div>
                      </td>
                      <td>
                        {p.hidden ? (
                          <span className="adm-muted" title="Not on the site">
                            /{p.slug}
                          </span>
                        ) : (
                          <a
                            href={`/${p.slug}`}
                            target="_blank"
                            rel="noopener"
                            className="adm-muted"
                          >
                            /{p.slug} ↗
                          </a>
                        )}
                      </td>
                      <td className="adm-status-col">
                        <span className="adm-badges">
                          {p.pendingFirstPublish ? (
                            <Badge tone="blue">Not published yet</Badge>
                          ) : p.hidden ? (
                            <Badge tone="amber">Hidden</Badge>
                          ) : (
                            <Badge tone="green">Live</Badge>
                          )}
                          {p.hasDraft && !p.pendingFirstPublish && <Badge tone="blue">Draft</Badge>}
                        </span>
                      </td>
                      <td className="adm-muted">
                        {p.pendingFirstPublish
                          ? `Created ${formatDate(p.publishedAt)}`
                          : `v${p.version} · ${formatDate(p.publishedAt)}`}
                      </td>
                      <td className="adm-actions-col">
                        <span className="adm-rowactions">
                          <Link
                            href={editHref}
                            className="adm-actionbtn"
                            title="Edit"
                            aria-label={`Edit ${p.title}`}
                          >
                            <Icon name="edit" />
                          </Link>
                          <button
                            type="button"
                            className="adm-actionbtn"
                            disabled={isHome || busySlug === p.slug}
                            aria-busy={busySlug === p.slug || undefined}
                            title={
                              isHome
                                ? "The home page can't be hidden"
                                : p.hidden
                                  ? "Show on the site"
                                  : "Hide from the site"
                            }
                            aria-label={`${p.hidden ? "Show" : "Hide"} ${p.title}`}
                            onClick={() =>
                              p.hidden ? void setHidden(p, false) : setConfirmHide(p)
                            }
                          >
                            <Icon name={p.hidden ? "eyeOff" : "eye"} />
                          </button>
                          {!isHome && (
                            <button
                              type="button"
                              className="adm-actionbtn"
                              disabled={busySlug === p.slug}
                              title="Delete page"
                              aria-label={`Delete ${p.title}`}
                              onClick={() => setConfirmDelete(p)}
                            >
                              <Icon name="trash" />
                            </button>
                          )}
                        </span>
                      </td>
                    </tr>

                    {draftOpen && (
                      <tr className="adm-pages-draftrow">
                        <td colSpan={5}>
                          <div className="adm-pages-draftbox">
                            <div className="adm-pages-draftinfo">
                              <Icon name="edit" />
                              <strong>
                                {p.pendingFirstPublish ? "First draft" : "Unpublished changes"}
                              </strong>
                              <span className="adm-muted">
                                Saved {formatDate(p.draftUpdatedAt)}
                              </span>
                            </div>
                            <div className="adm-pages-draftacts">
                              {/* A page never published is only its draft: delete the page instead. */}
                              {!p.pendingFirstPublish && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={busySlug === p.slug}
                                  onClick={() => setConfirmDiscard(p)}
                                >
                                  Discard
                                </Button>
                              )}
                              <a
                                href={previewHref}
                                target="_blank"
                                rel="noopener"
                                className="adm-btn adm-btn--sm"
                              >
                                Preview ↗
                              </a>
                              <Link
                                href={editHref}
                                className="adm-btn adm-btn--primary adm-btn--sm"
                              >
                                Continue editing
                              </Link>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <NewPageModal
        open={newPageOpen}
        onClose={() => setNewPageOpen(false)}
        onCreated={(created) => {
          setNewPageOpen(false);
          toast("success", `Created “${created.title}”. Publish it to put it on the site.`);
          router.push(`/admin/pages/edit?slug=${encodeURIComponent(created.slug)}`);
        }}
      />

      <DeletePageModal
        page={confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onDeleted={(page, { menuLinksRemoved }) => {
          setConfirmDelete(null);
          setData((d) => (d ? { pages: d.pages.filter((x) => x.slug !== page.slug) } : d));
          toast(
            "success",
            `“${page.title}” was deleted.` +
              (menuLinksRemoved > 0
                ? ` Removed ${menuLinksRemoved} menu link${menuLinksRemoved > 1 ? "s" : ""}.`
                : ""),
          );
        }}
      />

      <Modal
        open={confirmDiscard !== null}
        onClose={() => setConfirmDiscard(null)}
        title={`Discard draft for “${confirmDiscard?.title ?? ""}”?`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDiscard(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              busy={busySlug !== null}
              onClick={() => confirmDiscard && void discardPageDraft(confirmDiscard)}
            >
              Discard Draft
            </Button>
          </>
        }
      >
        <p>
          This removes the unpublished draft for <strong>{confirmDiscard?.title}</strong>. The live
          published page at <strong>/{confirmDiscard?.slug}</strong> will remain untouched.
        </p>
      </Modal>

      <Modal
        open={confirmHide !== null}
        onClose={() => setConfirmHide(null)}
        title={`Hide “${confirmHide?.title ?? ""}”?`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmHide(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              busy={busySlug !== null}
              onClick={() => confirmHide && void setHidden(confirmHide, true)}
            >
              Hide page
            </Button>
          </>
        }
      >
        <p>
          Visitors to <strong>/{confirmHide?.slug}</strong> will get a “page not found” error, and
          the page leaves the sitemap. Its content and history are kept: show it again at any time
          with the same button.
        </p>
        <p className="adm-muted">
          Links to it in the menus or footer stay until you remove them under Menus &amp; footer.
        </p>
      </Modal>
    </>
  );
}
