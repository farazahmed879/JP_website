"use client";

import { getLeadSourceLabel, type LeadAttribution } from "@jp/schemas";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { api, apiRaw, errorMessage, useApi } from "../api";
import {
  Badge,
  Button,
  Empty,
  Loading,
  Modal,
  Notice,
  PageHeader,
  Pagination,
  formatBytes,
  formatDate,
  useToast,
  confirmDialog,
} from "../ui";

type Status = "new" | "read" | "archived";
type StoredAttribution = LeadAttribution & { sourceLabel?: string };
type Base = {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  status: Status;
  note?: string;
  createdAt: string;
  meta?: { ip?: string; userAgent?: string; page?: string };
};
type Lead = Base & {
  kind: "contact" | "partner";
  companyName?: string;
  message?: string;
  attribution?: StoredAttribution;
};
type Career = Base & {
  location: string;
  expertise: string;
  lastRole: string;
  experience: string;
  resume: { originalName?: string; mime?: string; size?: number };
};
type Entry = Lead | Career;

const LIMIT = 25;
const STATUS_TONE = { new: "blue", read: "neutral", archived: "neutral" } as const;
const DEFAULT_SOURCES = ["Direct", "Organic / Google", "LinkedIn"];

function leadSource(lead: Lead): string {
  return lead.attribution?.sourceLabel?.trim() || getLeadSourceLabel(lead.attribution);
}

function sourceTone(label: string): "neutral" | "green" | "amber" | "blue" {
  if (label === "Direct") return "neutral";
  if (label.startsWith("Organic /")) return "green";
  if (label.startsWith("Paid /")) return "amber";
  return "blue";
}

function leadConversionPage(lead: Lead): string | null {
  const direct = lead.attribution?.conversionPage?.trim();
  if (direct) return direct;
  const fallback = lead.meta?.page?.trim();
  if (!fallback) return null;
  try {
    return new URL(fallback).pathname || "/";
  } catch {
    return fallback.startsWith("/") ? fallback : null;
  }
}

/** Enquiries (kind = "leads") or job applications (kind = "careers"). */
export function Inbox({ kind }: { kind: "leads" | "careers" }) {
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const status = (params.get("status") as Status | null) ?? "";
  const type = params.get("kind") ?? "";
  const source = params.get("source") ?? "";
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Entry | null>(null);
  const [note, setNote] = useState("");

  const query = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
  if (status) query.set("status", status);
  if (type && kind === "leads") query.set("kind", type);
  if (source && kind === "leads") query.set("source", source);
  const { data, error, reload } = useApi<{
    items: Entry[];
    total: number;
    unread: number;
    sources?: string[];
  }>(`/admin/${kind}?${query}`);

  const sourceOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_SOURCES);
    for (const s of data?.sources ?? []) {
      if (s.trim()) set.add(s.trim());
    }
    if (source.trim()) set.add(source.trim());
    return [...set].sort((a, b) => {
      if (a === "Direct") return -1;
      if (b === "Direct") return 1;
      return a.localeCompare(b);
    });
  }, [data?.sources, source]);

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setPage(1);
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`);
  };

  async function update(entry: Entry, body: { status?: Status; note?: string }) {
    const { item } = await api<{ item: Entry }>(`/admin/${kind}/${entry._id}`, {
      method: "PATCH",
      body,
    });
    return item;
  }

  async function view(entry: Entry) {
    setOpen(entry);
    setNote(entry.note ?? "");
    if (entry.status === "new") {
      try {
        setOpen(await update(entry, { status: "read" }));
        void reload();
      } catch {
        /* still readable */
      }
    }
  }

  async function act(body: { status?: Status; note?: string }, message: string) {
    if (!open) return;
    try {
      setOpen(await update(open, body));
      toast("success", message);
      void reload();
    } catch (err) {
      toast("error", errorMessage(err));
    }
  }

  async function remove() {
    if (!open) return;
    const what = kind === "careers" ? "application and its CV" : "enquiry";
    if (
      !(await confirmDialog({
        title: `Delete this ${what}?`,
        message: "It is deleted permanently. This cannot be undone.",
        confirmLabel: "Delete",
        tone: "danger",
      }))
    )
      return;
    try {
      await api(`/admin/${kind}/${open._id}`, { method: "DELETE" });
      toast("success", "Deleted.");
      setOpen(null);
      void reload();
    } catch (err) {
      toast("error", errorMessage(err));
    }
  }

  async function downloadCv(entry: Career) {
    try {
      const res = await apiRaw(`/admin/careers/${entry._id}/resume`);
      if (!res.ok) throw new Error();
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = entry.resume.originalName || `${entry.fullName}-cv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      toast("error", "The CV could not be downloaded.");
    }
  }

  const title = kind === "leads" ? "Enquiries" : "Job applications";

  return (
    <>
      <PageHeader
        title={title}
        description={
          kind === "leads"
            ? "Messages from the contact and “Become a partner” forms."
            : "Applications from the “Join our team” form. CVs are stored privately."
        }
      />
      <div className="adm-filters">
        <div className="adm-tabs" role="tablist" aria-label="Status">
          {[
            ["", "All"],
            ["new", `New${data ? ` (${data.unread})` : ""}`],
            ["read", "Read"],
            ["archived", "Archived"],
          ].map(([value, label]) => (
            <button
              key={value}
              role="tab"
              aria-selected={status === value}
              onClick={() => setFilter("status", value!)}
            >
              {label}
            </button>
          ))}
        </div>
        {kind === "leads" && (
          <div className="adm-filters__controls">
            <select
              className="adm-input adm-input--auto"
              value={type}
              onChange={(e) => setFilter("kind", e.target.value)}
              aria-label="Form"
            >
              <option value="">All forms</option>
              <option value="contact">Contact form</option>
              <option value="partner">Become a partner</option>
            </select>
            <select
              className="adm-input adm-input--auto"
              value={source}
              onChange={(e) => setFilter("source", e.target.value)}
              aria-label="Acquisition source"
            >
              <option value="">All sources</option>
              {sourceOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      {!data ? (
        <Loading shape="table" />
      ) : data.items.length === 0 ? (
        <Empty>Nothing here.</Empty>
      ) : (
        <div className="adm-card adm-card--flush adm-mkt-tablewrap">
          <table className="adm-table adm-table--rows adm-table--click">
            <thead>
              <tr>
                <th>Name</th>
                <th>{kind === "leads" ? "Form" : "Expertise"}</th>
                {kind === "leads" && <th>Source &amp; Page</th>}
                <th>Email</th>
                <th>Received</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((e) => {
                const isLead = "kind" in e;
                const src = isLead ? leadSource(e) : null;
                const convPage = isLead ? leadConversionPage(e) : null;
                return (
                  <tr
                    key={e._id}
                    className={e.status === "new" ? "is-unread" : undefined}
                    onClick={() => view(e)}
                  >
                    <td>
                      <button type="button" className="adm-rowlink" onClick={() => view(e)}>
                        {e.fullName}
                      </button>
                    </td>
                    <td>
                      {isLead
                        ? e.kind === "partner"
                          ? "Become a partner"
                          : "Contact"
                        : (e as Career).expertise}
                    </td>
                    {kind === "leads" && (
                      <td>
                        <div className="adm-attr-badges">
                          {src && <Badge tone={sourceTone(src)}>{src}</Badge>}
                          {convPage && (
                            <span className="adm-attr-page" title={`Converted on ${convPage}`}>
                              {convPage}
                            </span>
                          )}
                        </div>
                      </td>
                    )}
                    <td className="adm-muted">{e.email}</td>
                    <td className="adm-nowrap adm-muted">{formatDate(e.createdAt)}</td>
                    <td>
                      <Badge tone={STATUS_TONE[e.status]}>{e.status}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination page={page} limit={LIMIT} total={data.total} onPage={setPage} />}

      <Modal
        open={open !== null}
        onClose={() => setOpen(null)}
        title={open?.fullName ?? ""}
        wide
        footer={
          open && (
            <>
              <Button variant="danger" onClick={remove}>
                Delete
              </Button>
              {open.status === "archived" ? (
                <Button onClick={() => act({ status: "read" }, "Moved back to the inbox.")}>
                  Unarchive
                </Button>
              ) : (
                <Button onClick={() => act({ status: "archived" }, "Archived.")}>Archive</Button>
              )}
              <Button onClick={() => act({ status: "new" }, "Marked as new.")}>Mark as new</Button>
            </>
          )
        }
      >
        {open && (
          <>
            <dl className="adm-dl">
              <dt>Received</dt>
              <dd>{formatDate(open.createdAt)}</dd>
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${open.email}`}>{open.email}</a>
              </dd>
              <dt>Phone</dt>
              <dd>
                <a href={`tel:${open.phone.replace(/[^\d+]/g, "")}`}>{open.phone}</a>
              </dd>
              {"kind" in open ? (
                <>
                  <dt>Form</dt>
                  <dd>{open.kind === "partner" ? "Become a partner" : "Contact"}</dd>
                  {open.companyName && (
                    <>
                      <dt>Company</dt>
                      <dd>{open.companyName}</dd>
                    </>
                  )}
                  {open.message && (
                    <>
                      <dt>Message</dt>
                      <dd className="adm-message">{open.message}</dd>
                    </>
                  )}
                </>
              ) : (
                <>
                  <dt>Location</dt>
                  <dd>{(open as Career).location}</dd>
                  <dt>Expertise</dt>
                  <dd>{(open as Career).expertise}</dd>
                  <dt>Last role</dt>
                  <dd>{(open as Career).lastRole}</dd>
                  <dt>Experience</dt>
                  <dd>{(open as Career).experience} years</dd>
                  <dt>CV</dt>
                  <dd>
                    <Button size="sm" onClick={() => downloadCv(open as Career)}>
                      Download {(open as Career).resume.originalName ?? "CV"}
                      {(open as Career).resume.size
                        ? ` (${formatBytes((open as Career).resume.size!)})`
                        : ""}
                    </Button>
                  </dd>
                </>
              )}
              {open.meta?.page && (
                <>
                  <dt>Sent from</dt>
                  <dd className="adm-muted">{open.meta.page}</dd>
                </>
              )}
            </dl>
            {"kind" in open && (
              <div className="adm-attr-card">
                <div className="adm-attr-card__head">
                  <span className="adm-attr-card__title">Lead Attribution</span>
                  <Badge tone={sourceTone(leadSource(open))}>{leadSource(open)}</Badge>
                </div>
                <dl className="adm-dl adm-attr-dl">
                  <dt>Conversion page</dt>
                  <dd>
                    {leadConversionPage(open) ? (
                      <code className="adm-attr-code">{leadConversionPage(open)}</code>
                    ) : (
                      <span className="adm-muted">Not recorded</span>
                    )}
                  </dd>
                  <dt>First landing page</dt>
                  <dd>
                    {open.attribution?.firstLandingPage ? (
                      <code className="adm-attr-code">{open.attribution.firstLandingPage}</code>
                    ) : (
                      <span className="adm-muted">Not recorded</span>
                    )}
                  </dd>
                  <dt>Referrer</dt>
                  <dd>
                    {open.attribution?.referrer ? (
                      <span className="adm-attr-ref">{open.attribution.referrer}</span>
                    ) : (
                      <span className="adm-muted">Direct / None</span>
                    )}
                  </dd>
                  {(open.attribution?.utmSource ||
                    open.attribution?.utmMedium ||
                    open.attribution?.utmCampaign ||
                    open.attribution?.utmTerm ||
                    open.attribution?.utmContent) && (
                    <>
                      <dt>UTM tags</dt>
                      <dd>
                        <div className="adm-attr-utms">
                          {(
                            [
                              ["utm_source", open.attribution.utmSource],
                              ["utm_medium", open.attribution.utmMedium],
                              ["utm_campaign", open.attribution.utmCampaign],
                              ["utm_term", open.attribution.utmTerm],
                              ["utm_content", open.attribution.utmContent],
                            ] as const
                          )
                            .filter(([, val]) => Boolean(val))
                            .map(([k, val]) => (
                              <span key={k} className="adm-attr-utm">
                                <span className="adm-attr-utm__k">{k}</span>
                                <span className="adm-attr-utm__v">{val}</span>
                              </span>
                            ))}
                        </div>
                      </dd>
                    </>
                  )}
                </dl>
              </div>
            )}
            <label className="adm-sublabel" htmlFor="inbox-note">
              Internal note (only visible here)
            </label>
            <textarea
              id="inbox-note"
              className="adm-input"
              rows={3}
              maxLength={5000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Button
              size="sm"
              onClick={() => act({ note }, "Note saved.")}
              disabled={note === (open.note ?? "")}
            >
              Save note
            </Button>
          </>
        )}
      </Modal>
    </>
  );
}
