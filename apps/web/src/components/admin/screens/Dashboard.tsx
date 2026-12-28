"use client";

import Link from "next/link";
import { useApi } from "../api";
import { useSession } from "../session";
import { Loading, Notice, PageHeader, formatDate } from "../ui";
import { type AuditItem, describeAction } from "./Activity";

type Summary = {
  pages: number;
  drafts: number;
  newLeads: number;
  newCareers: number;
  media: number;
  recent: AuditItem[];
};

export function Dashboard() {
  const { user } = useSession();
  const { data, error } = useApi<Summary>("/admin/summary");
  const firstName = user.name.split(" ")[0];

  return (
    <>
      <PageHeader title={`Hello, ${firstName}`} description="Here is what needs your attention." />
      {error && <Notice tone="error">{error}</Notice>}
      {!data ? (
        <Loading shape="stats" />
      ) : (
        <>
          <div className="adm-stats">
            <Stat
              href="/admin/leads?status=new"
              value={data.newLeads}
              label="New enquiries"
              highlight={data.newLeads > 0}
            />
            <Stat
              href="/admin/careers?status=new"
              value={data.newCareers}
              label="New job applications"
              highlight={data.newCareers > 0}
            />
            <Stat
              href="/admin/pages"
              value={data.drafts}
              label="Pages with unpublished drafts"
              highlight={data.drafts > 0}
            />
            <Stat href="/admin/media" value={data.media} label="Uploaded images" />
          </div>

          <div className="adm-grid2">
            <section className="adm-card">
              <h2>Quick links</h2>
              <ul className="adm-links">
                <li>
                  <Link href="/admin/pages">Edit a page</Link> — text, images and sections of the{" "}
                  {data.pages} pages
                </li>
                <li>
                  <Link href="/admin/navigation">Menus &amp; footer</Link> — header menu,
                  mega-menus, footer links
                </li>
                <li>
                  Case studies and client logos — edit them inside their section on a page, e.g.{" "}
                  <Link href="/admin/pages/edit?slug=">Home</Link>
                </li>
                <li>
                  <Link href="/admin/redirects">Redirects</Link> — send old links to new pages
                </li>
                <li>
                  <Link href="/admin/marketing/tracking">Tracking &amp; Verification</Link> — GTM,
                  GA4, Microsoft Clarity, and search engine verification
                </li>
              </ul>
            </section>
            {user.role === "admin" && (
              <section className="adm-card">
                <h2>
                  Recent activity{" "}
                  <Link href="/admin/activity" className="adm-small">
                    See all
                  </Link>
                </h2>
                <ul className="adm-feed">
                  {data.recent.map((a) => (
                    <li key={a._id}>
                      <span>{describeAction(a)}</span>
                      <small>
                        {a.user?.name ?? a.email ?? "Someone"} · {formatDate(a.at)}
                      </small>
                    </li>
                  ))}
                  {data.recent.length === 0 && <li>No activity yet.</li>}
                </ul>
              </section>
            )}
          </div>
        </>
      )}
    </>
  );
}

function Stat({
  href,
  value,
  label,
  highlight,
}: {
  href: string;
  value: number;
  label: string;
  highlight?: boolean;
}) {
  return (
    <Link href={href} className={`adm-stat${highlight ? " is-highlight" : ""}`}>
      <strong>{value}</strong>
      <span>{label}</span>
    </Link>
  );
}
