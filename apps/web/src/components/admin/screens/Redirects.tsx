"use client";

import { useState } from "react";
import { ApiError, api, errorMessage, useApi } from "../api";
import {
  Badge,
  Button,
  Empty,
  Loading,
  Modal,
  Notice,
  PageHeader,
  TextInput,
  formatDate,
  useToast,
  confirmDialog,
} from "../ui";

type Rule = { id: string; from: string; to: string; permanent: boolean; updatedAt: string };
type Draft = { id: string | null; from: string; to: string; permanent: boolean };

export function Redirects() {
  const toast = useToast();
  const { data, error, reload } = useApi<{ items: Rule[] }>("/admin/redirects");
  const [editing, setEditing] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const edit = (d: Draft) => {
    setErrors({});
    setEditing(d);
  };

  async function save() {
    if (!editing) return;
    setBusy(true);
    try {
      const { id, ...body } = editing;
      await api(id ? `/admin/redirects/${id}` : "/admin/redirects", {
        method: id ? "PUT" : "POST",
        body,
      });
      toast("success", "Redirect saved.");
      setEditing(null);
      await reload();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409)
        setErrors({ from: "There is already a redirect from this address." });
      else if (err instanceof ApiError && err.status === 400) setErrors(err.details);
      else toast("error", errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(rule: Rule) {
    if (
      !(await confirmDialog({
        title: "Delete redirect?",
        message: `Visitors to ${rule.from} will no longer be sent to ${rule.to}.`,
        confirmLabel: "Delete redirect",
        tone: "danger",
      }))
    )
      return;
    try {
      await api(`/admin/redirects/${rule.id}`, { method: "DELETE" });
      toast("success", "Redirect deleted.");
      await reload();
    } catch (err) {
      toast("error", errorMessage(err));
    }
  }

  return (
    <>
      <PageHeader
        title="Redirects"
        description="Send visitors and search engines from an old address to a new one. A redirect only applies when no page exists at the old address."
        actions={
          <Button
            variant="primary"
            onClick={() => edit({ id: null, from: "", to: "", permanent: true })}
          >
            + Add redirect
          </Button>
        }
      />
      {error && <Notice tone="error">{error}</Notice>}
      {!data ? (
        <Loading shape="table" />
      ) : data.items.length === 0 ? (
        <Empty>
          No redirects yet. (The old WordPress addresses are already redirected by the site itself.)
        </Empty>
      ) : (
        <div className="adm-card adm-card--flush">
          <table className="adm-table adm-table--rows">
            <thead>
              <tr>
                <th>From</th>
                <th>To</th>
                <th>Type</th>
                <th>Changed</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.items.map((r) => (
                <tr key={r.id}>
                  <td className="adm-mono">{r.from}</td>
                  <td className="adm-mono">{r.to}</td>
                  <td>
                    {r.permanent ? <Badge tone="green">Permanent</Badge> : <Badge>Temporary</Badge>}
                  </td>
                  <td className="adm-muted adm-nowrap">{formatDate(r.updatedAt)}</td>
                  <td className="adm-right adm-nowrap">
                    <Button size="sm" variant="ghost" onClick={() => edit({ ...r })}>
                      Edit
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => remove(r)}>
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit redirect" : "Add redirect"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={save} busy={busy}>
              Save
            </Button>
          </>
        }
      >
        {editing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <TextInput
              label="Old address"
              hint="The path on this site, e.g. /old-services-page"
              placeholder="/old-page"
              value={editing.from}
              error={errors.from}
              onValue={(from) => setEditing({ ...editing, from })}
            />
            <TextInput
              label="New address"
              hint="A page path like /services, or a full https:// address."
              placeholder="/services"
              value={editing.to}
              error={errors.to}
              onValue={(to) => setEditing({ ...editing, to })}
            />
            <div className="adm-field adm-check">
              <label>
                <input
                  type="checkbox"
                  checked={editing.permanent}
                  onChange={(e) => setEditing({ ...editing, permanent: e.target.checked })}
                />{" "}
                Permanent (search engines move the old page’s ranking to the new address)
              </label>
            </div>
            <button type="submit" hidden />
          </form>
        )}
      </Modal>
    </>
  );
}
