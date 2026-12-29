"use client";

import type { ContactFormSource } from "@jp/schemas";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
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
  source?: ContactFormSource;
  companyName?: string;
  message?: string;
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

const CONTACT_FORM_NAMES: Record<ContactFormSource, string> = {
  page: "Contact Us page",
  block: "Partner With Us",
  popup: "Get In Touch",
  banner: "Strategy banner",
};

const isCareer = (entry: Entry): entry is Career => "resume" in entry;

/** The form an entry was sent with. */
function formName(entry: Entry) {
  if (isCareer(entry)) return "Join Our Team";
  if (entry.kind === "partner") return "Become A Partner";
  return entry.source ? CONTACT_FORM_NAMES[entry.source] : "Contact";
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
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Entry | null>(null);
  const [note, setNote] = useState("");

  const query = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
  if (status) query.set("status", status);
  if (type && kind === "leads") query.set("kind", type);
  const { data, error, reload } = useApi<{ items: Entry[]; total: number }>(
    `/admin/${kind}?${query}`,
  );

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
              { value: "partner", label: "Become A Partner", count: unreadIn("partner") },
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

      {error && <Notice tone="error">{error}</Notice>}
      {!data ? (
        <Loading shape="table" />
      ) : data.items.length === 0 ? (
        <Empty>Nothing here.</Empty>
      ) : (
        <div className="adm-card adm-card--flush">
          <table className="adm-table adm-table--rows adm-table--click">
            <thead>
              <tr>
                <th>Name</th>
                <th>{kind === "leads" ? "Form" : "Expertise"}</th>
                <th>Email</th>
                <th>Received</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((e) => (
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
                  <td>{kind === "careers" && isCareer(e) ? e.expertise : formName(e)}</td>
                  <td className="adm-muted">{e.email}</td>
                  <td className="adm-nowrap adm-muted">{formatDate(e.createdAt)}</td>
                  <td>
                    <Badge tone={STATUS_TONE[e.status]}>
                      {e.status === "new" ? "unread" : e.status}
                    </Badge>
                  </td>
                </tr>
              ))}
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
              <dt>Form</dt>
              <dd>{formName(open)}</dd>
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
              {open.meta?.page && (
                <>
                  <dt>Sent from</dt>
                  <dd className="adm-muted">{open.meta.page}</dd>
                </>
              )}
            </dl>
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
