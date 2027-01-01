"use client";

import { getUserRoleLabel } from "@jp/schemas";
import { useState } from "react";
import { useApi } from "../api";
import { Badge, Loading, Notice, PageHeader, Pagination, formatDate } from "../ui";

export type AuditItem = {
  _id: string;
  at: string;
  user: { _id: string; email: string; name: string; role?: string } | null;
  actorName?: string;
  actorRole?: string;
  email?: string;
  action: string;
  target?: string;
  ip?: string;
  meta?: Record<string, unknown>;
};

export function formatAuditActor(a: AuditItem): string {
  const name = a.actorName?.trim() || a.user?.name?.trim() || a.email?.trim() || "Someone";
  const roleLabel = getUserRoleLabel(a.actorRole ?? a.user?.role);
  return roleLabel ? `${name} (${roleLabel})` : name;
}

const ACTIONS: Record<string, string> = {
  "auth.login": "Signed in",
  "auth.login_failed": "Failed sign-in",
  "auth.login_blocked": "Sign-in blocked (locked or disabled account)",
  "auth.logout": "Signed out",
  "auth.password_changed": "Changed their password",
  "auth.refresh_reuse": "Session ended: an old sign-in token was reused",
  "page.draft_saved": "Saved a draft of",
  "page.draft_discarded": "Discarded the draft of",
  "page.publish": "Published",
  "page.restore_to_draft": "Restored an old version of",
  "page.hide": "Hid from the site",
  "page.show": "Made visible again",
  "navigation.update": "Updated the menus & footer",
  "site_layout.update": "Updated site-wide device margins",
  "media.upload": "Uploaded an image",
  "media.delete": "Deleted an image",
  "lead.delete": "Deleted an enquiry",
  "career.delete": "Deleted a job application",
  "career.resume_download": "Downloaded a CV",
  "user.create": "Added a user",
  "user.update": "Changed a user",
  "user.password_reset": "Set a new password for a user",
  "user.delete": "Deleted a user",
  "redirect.create": "Added a redirect",
  "redirect.update": "Changed a redirect",
  "redirect.delete": "Deleted a redirect",
  "marketing.settings_update": "Updated Marketing & SEO tracking settings",
  "marketing.analytics_sync": "Synced GA4 & Search Console analytics",
  "marketing.form_update": "Updated website form configuration",
  "marketing.form_reset": "Reset website form to defaults",
};

const COLLECTIONS: Record<string, string> = {
  case_study: "case study",
  client_logo: "client logo",
};
const VERBS: Record<string, string> = {
  create: "Added a",
  update: "Changed a",
  delete: "Deleted a",
  reorder: "Reordered the",
};

/** "page.publish" + "page:services" -> "Published /services" */
export function describeAction(a: AuditItem) {
  const [kind, verb] = a.action.split(".");
  if (kind && verb && COLLECTIONS[kind]) {
    return `${VERBS[verb] ?? verb} ${COLLECTIONS[kind]}${verb === "reorder" ? "s" : ""}`;
  }
  let text = ACTIONS[a.action] ?? a.action;
  if (a.target?.startsWith("page:")) text += ` /${a.target.slice(5)}`;
  if (a.action === "page.publish" && a.meta?.version)
    text += ` (version ${String(a.meta.version)})`;
  if (a.action.startsWith("redirect.") && a.meta?.from) text += ` ${String(a.meta.from)}`;
  if (
    (a.action === "marketing.form_update" || a.action === "marketing.form_reset") &&
    a.meta?.formName
  ) {
    text += ` (${String(a.meta.formName)})`;
  }
  return text;
}

const LIMIT = 50;

export function Activity() {
  const [page, setPage] = useState(1);
  const { data, error } = useApi<{ items: AuditItem[]; total: number }>(
    `/admin/audit?page=${page}&limit=${LIMIT}`,
  );
  return (
    <>
      <PageHeader
        title="Activity log"
        description="Who changed what, and every sign-in. Entries are kept for one year."
      />
      {error && <Notice tone="error">{error}</Notice>}
      {!data ? (
        <Loading shape="table" />
      ) : (
        <div className="adm-card adm-card--flush">
          <table className="adm-table adm-table--rows">
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>What</th>
                <th>IP address</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((a) => (
                <tr key={a._id}>
                  <td className="adm-nowrap">{formatDate(a.at)}</td>
                  <td>{formatAuditActor(a)}</td>
                  <td>
                    {describeAction(a)}{" "}
                    {/failed|blocked|reuse/.test(a.action) && <Badge tone="red">Security</Badge>}
                  </td>
                  <td className="adm-muted adm-mono">{a.ip ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={page} limit={LIMIT} total={data.total} onPage={setPage} />}
    </>
  );
}
