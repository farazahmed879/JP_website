"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { cx } from "@/lib/cx";
import { api, errorMessage, useApi } from "../api";
import { Icon } from "../icons";
import { NewPageModal } from "../page-builder/EditorModals";
import { Badge, Button, Loading, Modal, Notice, PageHeader, formatDate, useToast } from "../ui";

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

export function PagesList() {
  const router = useRouter();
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
        d ? { pages: d.pages.map((p) => (p.slug === page.slug ? { ...p, hidden } : p)) } : d,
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

  async function deletePage(page: PageRow) {
    setBusySlug(page.slug);
    try {
      await api(`/admin/pages?slug=${encodeURIComponent(page.slug)}`, { method: "DELETE" });
      setData((d) => (d ? { pages: d.pages.filter((p) => p.slug !== page.slug) } : d));
      toast("success", `“${page.title}” was deleted.`);
      setConfirmDelete(null);
    } catch (err) {
      toast("error", errorMessage(err));
    } finally {
      setBusySlug(null);
    }
  }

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
      {error && <Notice tone="error">{error}</Notice>}
      {!data ? (
        <Loading shape="table" />
      ) : (
        <div className="adm-card adm-card--flush">
          <table className="adm-table adm-table--rows">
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
              {data.pages.map((p) => {
                const editHref = `/admin/pages/edit?slug=${encodeURIComponent(p.slug)}`;
                const previewHref = p.slug ? `/admin/preview/${p.slug}` : "/admin/preview";
                const isHome = p.slug === "";
                const draftOpen = p.hasDraft && !collapsedDrafts.has(p.slug);
                return (
                  <Fragment key={p.slug}>
                    <tr className={p.hidden ? "is-hidden" : undefined}>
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
                        <a href={`/${p.slug}`} target="_blank" rel="noopener" className="adm-muted">
                          /{p.slug} ↗
                        </a>
                      </td>
                      <td className="adm-status-col">
                        <span className="adm-badges">
                          {p.pendingFirstPublish ? (
                            <Badge tone="blue">Not published yet</Badge>
                          ) : (
                            <>
                              {p.hidden && <Badge tone="amber">Hidden</Badge>}
                              <Badge tone="green">Live</Badge>
                            </>
                          )}
                          {p.hasDraft && (
                            <button
                              type="button"
                              className="adm-pages-draftpill"
                              onClick={() => toggleDraftRow(p.slug)}
                              title="Toggle draft details"
                            >
                              1 Draft {draftOpen ? "▾" : "▸"}
                            </button>
                          )}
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
                          {!isHome && p.hidden && (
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
                              <span className="adm-pages-branch" aria-hidden="true">
                                ↳
                              </span>
                              <Badge tone="blue">Draft</Badge>
                              <strong>{p.title} (Unpublished Draft)</strong>
                              <span className="adm-muted">
                                Updated {formatDate(p.draftUpdatedAt)}
                              </span>
                            </div>
                            <div className="adm-pages-draftacts">
                              <Link
                                href={editHref}
                                className="adm-btn adm-btn--primary adm-btn--sm"
                              >
                                Continue Draft
                              </Link>
                              <a
                                href={previewHref}
                                target="_blank"
                                rel="noopener"
                                className="adm-btn adm-btn--ghost adm-btn--sm"
                              >
                                Preview ↗
                              </a>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={busySlug === p.slug}
                                onClick={() => setConfirmDiscard(p)}
                              >
                                Discard Draft
                              </Button>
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

      <Modal
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title={`Delete “${confirmDelete?.title ?? ""}”?`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              busy={busySlug !== null}
              onClick={() => confirmDelete && void deletePage(confirmDelete)}
            >
              Delete page
            </Button>
          </>
        }
      >
        <p>
          This permanently deletes <strong>/{confirmDelete?.slug}</strong>, its draft and its whole
          version history. It can&apos;t be undone.
        </p>
        <p className="adm-muted">
          Links to it in the menus or footer stay until you remove them under Menus &amp; footer.
        </p>
      </Modal>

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
