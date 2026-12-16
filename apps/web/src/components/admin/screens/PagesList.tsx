"use client";

import Link from "next/link";
import { useApi } from "../api";
import { Badge, Loading, Notice, PageHeader, formatDate } from "../ui";

type PageRow = {
  slug: string;
  title: string;
  version: number;
  publishedAt: string;
  hasDraft: boolean;
  draftUpdatedAt: string | null;
};

export function PagesList() {
  const { data, error } = useApi<{ pages: PageRow[] }>("/admin/pages");
  return (
    <>
      <PageHeader
        title="Pages"
        description="Choose a page to edit its text, images and sections. Changes are saved as a draft until you publish."
      />
      {error && <Notice tone="error">{error}</Notice>}
      {!data ? (
        <Loading />
      ) : (
        <div className="adm-card adm-card--flush">
          <table className="adm-table adm-table--rows">
            <thead>
              <tr>
                <th>Page</th>
                <th>Address</th>
                <th>Status</th>
                <th>Last published</th>
              </tr>
            </thead>
            <tbody>
              {data.pages.map((p) => (
                <tr key={p.slug}>
                  <td>
                    <Link
                      href={`/admin/pages/edit?slug=${encodeURIComponent(p.slug)}`}
                      className="adm-rowlink"
                    >
                      {p.title}
                    </Link>
                  </td>
                  <td>
                    <a href={`/${p.slug}`} target="_blank" rel="noopener" className="adm-muted">
                      /{p.slug} ↗
                    </a>
                  </td>
                  <td>
                    {p.hasDraft ? (
                      <Badge tone="blue">Draft · {formatDate(p.draftUpdatedAt)}</Badge>
                    ) : (
                      <Badge tone="green">Published</Badge>
                    )}
                  </td>
                  <td className="adm-muted">
                    v{p.version} · {formatDate(p.publishedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
