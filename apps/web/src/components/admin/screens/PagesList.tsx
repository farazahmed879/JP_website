"use client";

import Link from "next/link";
import { useState } from "react";
import { api, errorMessage, useApi } from "../api";
import { Icon } from "../icons";
import { Badge, Button, Loading, Modal, Notice, PageHeader, formatDate, useToast } from "../ui";

type PageRow = {
  slug: string;
  title: string;
  version: number;
  publishedAt: string;
  hasDraft: boolean;
  draftUpdatedAt: string | null;
  hidden: boolean;
};

export function PagesList() {
  const { data, error, setData } = useApi<{ pages: PageRow[] }>("/admin/pages");
  const toast = useToast();
  const [confirmHide, setConfirmHide] = useState<PageRow | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);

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

  return (
    <>
      <PageHeader
        title="Pages"
        description="Choose a page to edit its text, images and sections. Changes are saved as a draft until you publish."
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
                const isHome = p.slug === "";
                return (
                  <tr key={p.slug} className={p.hidden ? "is-hidden" : undefined}>
                    <td>
                      <Link href={editHref} className="adm-rowlink">
                        {p.title}
                      </Link>
                    </td>
                    <td>
                      <a href={`/${p.slug}`} target="_blank" rel="noopener" className="adm-muted">
                        /{p.slug} ↗
                      </a>
                    </td>
                    <td className="adm-status-col">
                      <span className="adm-badges">
                        {p.hidden && <Badge tone="amber">Hidden</Badge>}
                        {p.hasDraft ? (
                          <Badge tone="blue">Draft · {formatDate(p.draftUpdatedAt)}</Badge>
                        ) : (
                          <Badge tone="green">Published</Badge>
                        )}
                      </span>
                    </td>
                    <td className="adm-muted">
                      v{p.version} · {formatDate(p.publishedAt)}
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
                          onClick={() => (p.hidden ? void setHidden(p, false) : setConfirmHide(p))}
                        >
                          <Icon name={p.hidden ? "eyeOff" : "eye"} />
                        </button>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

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
