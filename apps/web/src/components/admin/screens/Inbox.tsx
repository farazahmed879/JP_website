"use client";

import {
  FORM_CATEGORY_META,
  getFormCategoryLabel,
  getLeadSourceLabel,
  type FormCategory,
  type LeadAttribution,
} from "@jp/schemas";
import { usePathname, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useMemo, useState } from "react";
import { Select } from "@/components/ui/Select";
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
import { type Unread, refreshUnread, subscribeUnread, useUnread } from "../unread";

type Status = "new" | "read" | "archived";
type StoredAttribution = LeadAttribution & { sourceLabel?: string };
type Attachment = {
  fieldKey: string;
  label?: string;
  file: string;
  originalName?: string;
  mime?: string;
  size?: number;
};
type Base = {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  status: Status;
  note?: string;
  createdAt: string;
  meta?: { ip?: string; userAgent?: string; page?: string };
  formCategory?: FormCategory;
  formName?: string;
  sourcePage?: string;
  customFields?: Record<string, string | string[]>;
  attachments?: Attachment[];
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
const ENQUIRY_FORM_CATEGORIES: FormCategory[] = [
  "general_enquiry",
  "project_pitch",
  "strategy_call",
  "partnership",
];
const DEFAULT_SOURCE_PAGES = [
  "/",
  "/services",
  "/products/biometric-suite",
  "/products/pool-management-system",
  "/products/idc-adaptor",
  "/clients-and-partners",
  "/our-company",
  "/contact-us",
];

function formCategoryTone(category?: FormCategory): "green" | "blue" | "amber" | "neutral" {
  switch (category) {
    case "general_enquiry":
      return "blue";
    case "project_pitch":
      return "amber";
    case "strategy_call":
    case "careers":
      return "green";
    default:
      return "neutral";
  }
}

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

const isCareer = (entry: Entry): entry is Career => "resume" in entry;

/** Humanize a custom field key like `services_interested_in` -> `Services Interested In`. */
function formatCustomFieldKey(key: string): string {
  return key
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/** The form an entry was sent with; entries from before this was recorded only have a kind. */
function formName(entry: Entry) {
  if (entry.formName) return entry.formName;
  if (isCareer(entry)) return "Join Our Team";
  if (entry.kind === "partner") return "Become a Partner";
  return "Contact";
}

/** The entry's own address: the enquiries list also holds job applications. */
const entryPath = (entry: Entry) => `/admin/${isCareer(entry) ? "careers" : "leads"}/${entry._id}`;

type FilterOption = { value: string; label: string; count?: number };

/** A row of tabs; `count` is the number of unread entries behind a tab. */
function FilterTabs({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="adm-tabs" role="tablist" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {Boolean(option.count) && (
            <span className="adm-tabs__count">
              {option.count}
              {option.value !== "new" && <span className="adm-sr"> unread</span>}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Every form's entries (kind = "leads") or only job applications (kind = "careers"). */
export function Inbox({ kind }: { kind: "leads" | "careers" }) {
  const toast = useToast();
  const pathname = usePathname();
  const params = useSearchParams();
  const status = (params.get("status") as Status | null) ?? "";
  const type = params.get("kind") ?? "";
  const source = params.get("source") ?? "";
  const formCategory = params.get("formCategory") ?? "";
  const sourcePage = params.get("sourcePage") ?? "";
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Entry | null>(null);
  const [note, setNote] = useState("");

  const query = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
  if (status) query.set("status", status);
  if (type && kind === "leads") query.set("kind", type);
  if (source && kind === "leads") query.set("source", source);
  if (formCategory && kind === "leads") query.set("formCategory", formCategory);
  if (sourcePage && kind === "leads") query.set("sourcePage", sourcePage);
  const { data, error, reload } = useApi<{
    items: Entry[];
    total: number;
    unread: number;
    sources?: string[];
    sourcePages?: string[];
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

  const sourcePageOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_SOURCE_PAGES);
    for (const p of data?.sourcePages ?? []) {
      if (p.trim()) set.add(p.trim());
    }
    if (sourcePage.trim()) set.add(sourcePage.trim());
    return [...set].sort((a, b) => {
      if (a === "/") return -1;
      if (b === "/") return 1;
      return a.localeCompare(b);
    });
  }, [data?.sourcePages, sourcePage]);

  // New entries arrived (or some were read elsewhere): show them without a page refresh.
  useEffect(() => subscribeUnread(() => void reload()), [reload]);

  const unread = useUnread();
  const unreadIn = (form: string) => {
    if (!unread) return 0;
    if (kind === "careers") return unread.career;
    return form
      ? (unread[form as keyof Unread] ?? 0)
      : unread.contact + unread.partner + unread.career;
  };

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setPage(1);
    // Only the address changes (Next.js updates useSearchParams): no trip to the server for a page.
    window.history.replaceState(null, "", `${pathname}${next.size ? `?${next}` : ""}`);
  };

  async function update(entry: Entry, body: { status?: Status; note?: string }) {
    const { item } = await api<{ item: Entry }>(entryPath(entry), {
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
        void refreshUnread();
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
      void refreshUnread();
    } catch (err) {
      toast("error", errorMessage(err));
    }
  }

  async function remove() {
    if (!open) return;
    const what = isCareer(open) ? "application and its CV" : "enquiry";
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
      await api(entryPath(open), { method: "DELETE" });
      toast("success", "Deleted.");
      setOpen(null);
      void reload();
      void refreshUnread();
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

  async function downloadAttachment(entry: Entry, att: Attachment) {
    try {
      const res = await apiRaw(`${entryPath(entry)}/attachments/${encodeURIComponent(att.file)}`);
      if (!res.ok) throw new Error();
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = att.originalName || att.file;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      toast("error", "The attachment could not be downloaded.");
    }
  }

  const title = kind === "leads" ? "Enquiries" : "Job applications";

  return (
    <>
      <PageHeader
        title={title}
        description={
          kind === "leads"
            ? "Everything sent with the site’s forms, job applications included."
            : "Applications from the “Join our team” form. CVs are stored privately."
        }
      />
      <div className="adm-filters">
        {kind === "leads" && (
          <FilterTabs
            label="Form"
            value={type}
            onChange={(value) => setFilter("kind", value)}
            options={[
              { value: "", label: "All forms", count: unreadIn("") },
              { value: "contact", label: "Contact", count: unreadIn("contact") },
              { value: "partner", label: "Become a Partner", count: unreadIn("partner") },
              { value: "career", label: "Join Our Team", count: unreadIn("career") },
            ]}
          />
        )}
        <FilterTabs
          label="Status"
          value={status}
          onChange={(value) => setFilter("status", value)}
          options={[
            { value: "", label: "All" },
            { value: "new", label: "Unread", count: unreadIn(type) },
            { value: "read", label: "Read" },
            { value: "archived", label: "Archived" },
          ]}
        />
      </div>
      {kind === "leads" && (
        <div className="adm-filters">
          <div className="adm-filters__controls">
            <Select
              className="adm-input adm-input--auto"
              aria-label="Form category"
              wide
              value={formCategory}
              onChange={(v) => setFilter("formCategory", v)}
              options={[
                { value: "", label: "All form categories" },
                ...ENQUIRY_FORM_CATEGORIES.map((cat) => ({
                  value: cat,
                  label: FORM_CATEGORY_META[cat].label,
                })),
              ]}
            />
            <Select
              className="adm-input adm-input--auto"
              aria-label="Submitted from page"
              wide
              value={sourcePage}
              onChange={(v) => setFilter("sourcePage", v)}
              options={[
                { value: "", label: "All pages" },
                ...sourcePageOptions.map((opt) => ({ value: opt, label: opt })),
              ]}
            />
            <Select
              className="adm-input adm-input--auto"
              aria-label="Acquisition source"
              wide
              value={source}
              onChange={(v) => setFilter("source", v)}
              options={[
                { value: "", label: "All sources" },
                ...sourceOptions.map((opt) => ({ value: opt, label: opt })),
              ]}
            />
          </div>
        </div>
      )}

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
                {kind === "careers" && <th>Expertise</th>}
                <th>Form Submitted</th>
                <th>Submitted from Page</th>
                {kind === "leads" && <th>Channel</th>}
                <th>Email</th>
                <th>Received</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((e) => {
                const isLead = !isCareer(e);
                const src = isLead ? leadSource(e) : null;
                const submittedPage = e.sourcePage ?? (isLead ? leadConversionPage(e) : null);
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
                    {kind === "careers" && <td>{isCareer(e) && e.expertise}</td>}
                    <td>
                      <div className="adm-inbox-formcell">
                        <span className="adm-inbox-formname">{formName(e)}</span>
                        {e.formCategory && (
                          <Badge tone={formCategoryTone(e.formCategory)}>
                            {getFormCategoryLabel(e.formCategory)}
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td>
                      {submittedPage ? (
                        <span className="adm-attr-page" title={`Submitted from ${submittedPage}`}>
                          {submittedPage}
                        </span>
                      ) : (
                        <Badge tone="neutral">Legacy / Unspecified</Badge>
                      )}
                    </td>
                    {kind === "leads" && (
                      <td>
                        <div className="adm-attr-badges">
                          {src && <Badge tone={sourceTone(src)}>{src}</Badge>}
                        </div>
                      </td>
                    )}
                    <td className="adm-muted">{e.email}</td>
                    <td className="adm-nowrap adm-muted">{formatDate(e.createdAt)}</td>
                    <td>
                      <Badge tone={STATUS_TONE[e.status]}>
                        {e.status === "new" ? "unread" : e.status}
                      </Badge>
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
              <Button onClick={() => act({ status: "new" }, "Marked as unread.")}>
                Mark as unread
              </Button>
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
              {!isCareer(open) ? (
                <>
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
                  <dd>{open.location}</dd>
                  <dt>Expertise</dt>
                  <dd>{open.expertise}</dd>
                  <dt>Last role</dt>
                  <dd>{open.lastRole}</dd>
                  <dt>Experience</dt>
                  <dd>{open.experience} years</dd>
                  <dt>CV</dt>
                  <dd>
                    <Button size="sm" onClick={() => downloadCv(open)}>
                      Download {open.resume.originalName ?? "CV"}
                      {open.resume.size ? ` (${formatBytes(open.resume.size)})` : ""}
                    </Button>
                  </dd>
                </>
              )}
              <dt>Form submitted</dt>
              <dd>
                <div className="adm-attr-badges">
                  <strong>{formName(open)}</strong>
                  {open.formCategory && (
                    <Badge tone={formCategoryTone(open.formCategory)}>
                      {getFormCategoryLabel(open.formCategory)}
                    </Badge>
                  )}
                </div>
              </dd>
              <dt>Submitted from page</dt>
              <dd>
                {open.sourcePage ? (
                  <code className="adm-attr-code">{open.sourcePage}</code>
                ) : "kind" in open && leadConversionPage(open) ? (
                  <code className="adm-attr-code">{leadConversionPage(open)}</code>
                ) : (
                  <Badge tone="neutral">Legacy / Unspecified</Badge>
                )}
              </dd>
              {open.meta?.page && (
                <>
                  <dt>Sent from</dt>
                  <dd className="adm-muted">{open.meta.page}</dd>
                </>
              )}
              {open.attachments &&
                open.attachments.map((att) => (
                  <Fragment key={`${att.fieldKey}-${att.file}`}>
                    <dt>{att.label || formatCustomFieldKey(att.fieldKey)}</dt>
                    <dd>
                      <Button size="sm" onClick={() => downloadAttachment(open, att)}>
                        Download {att.originalName ?? att.file}
                        {att.size ? ` (${formatBytes(att.size)})` : ""}
                      </Button>
                    </dd>
                  </Fragment>
                ))}
              {open.customFields &&
                Object.entries(open.customFields)
                  .filter(([key]) => !(open.attachments ?? []).some((att) => att.fieldKey === key))
                  .map(([key, val]) => (
                    <Fragment key={key}>
                      <dt>{formatCustomFieldKey(key)}</dt>
                      <dd>
                        {Array.isArray(val) ? (
                          <div className="adm-attr-badges">
                            {val.map((item) => (
                              <Badge key={item} tone="blue">
                                {item}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="adm-message">{val}</span>
                        )}
                      </dd>
                    </Fragment>
                  ))}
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
