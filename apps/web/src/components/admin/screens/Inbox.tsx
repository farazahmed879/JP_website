"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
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
type Lead = Base & { kind: "contact" | "partner"; companyName?: string; message?: string };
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

/** Enquiries (kind = "leads") or job applications (kind = "careers"). */
export function Inbox({ kind }: { kind: "leads" | "careers" }) {
  const toast = useToast();
  const router = useRouter();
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
  const { data, error, reload } = useApi<{ items: Entry[]; total: number; unread: number }>(
    `/admin/${kind}?${query}`,
  );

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
        )}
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
                  <td>
                    {"kind" in e
                      ? e.kind === "partner"
                        ? "Become a partner"
                        : "Contact"
                      : (e as Career).expertise}
                  </td>
                  <td className="adm-muted">{e.email}</td>
                  <td className="adm-nowrap adm-muted">{formatDate(e.createdAt)}</td>
                  <td>
                    <Badge tone={STATUS_TONE[e.status]}>{e.status}</Badge>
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
