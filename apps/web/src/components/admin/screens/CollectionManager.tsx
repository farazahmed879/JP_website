"use client";

import { useState } from "react";
import { ApiError, api, errorMessage, useApi } from "../api";
import {
  type JsonSchema,
  ObjectFields,
  SchemaFormProvider,
  defaultFor,
  summarize,
} from "../SchemaForm";
import { Badge, Button, Empty, Loading, Modal, Notice, PageHeader, useToast } from "../ui";

type Item = { _id: string; hidden?: boolean; image?: { src: string } } & Record<string, unknown>;

/** Keep only the fields the schema knows (drops _id, key, order, timestamps...). */
function pick(schema: JsonSchema, item: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(schema.properties ?? {}))
    if (item[key] !== undefined) out[key] = item[key];
  return out;
}

/** Ordered list shown on the site (case studies, client logos): add, edit, hide, reorder, delete. */
export function CollectionManager({
  endpoint,
  schema,
  title,
  description,
  noun,
}: {
  endpoint: string;
  schema: JsonSchema;
  title: string;
  description: string;
  noun: string;
}) {
  const toast = useToast();
  const { data, error, reload, setData } = useApi<{ items: Item[] }>(endpoint);
  const [editing, setEditing] = useState<{
    id: string | null;
    value: Record<string, unknown>;
  } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const items = data?.items ?? [];

  async function saveOrder(next: Item[]) {
    setData({ items: next });
    try {
      await api(`${endpoint}/order`, { method: "PUT", body: { ids: next.map((i) => i._id) } });
    } catch (err) {
      toast("error", errorMessage(err));
      void reload();
    }
  }
  const move = (i: number, by: number) => {
    const j = i + by;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j]!, next[i]!];
    void saveOrder(next);
  };

  async function save() {
    if (!editing) return;
    setBusy(true);
    try {
      const body = pick(schema, editing.value);
      if (editing.id) await api(`${endpoint}/${editing.id}`, { method: "PUT", body });
      else await api(endpoint, { method: "POST", body });
      toast("success", "Saved. The site is updated.");
      setEditing(null);
      setErrors({});
      await reload();
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrors(err.details);
      toast("error", errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function toggleHidden(item: Item) {
    try {
      await api(`${endpoint}/${item._id}`, {
        method: "PUT",
        body: { ...pick(schema, item), hidden: !item.hidden },
      });
      await reload();
    } catch (err) {
      toast("error", errorMessage(err));
    }
  }

  async function remove(item: Item) {
    if (!window.confirm(`Delete this ${noun}? This cannot be undone. (Hiding keeps it for later.)`))
      return;
    try {
      await api(`${endpoint}/${item._id}`, { method: "DELETE" });
      toast("success", `Deleted.`);
      await reload();
    } catch (err) {
      toast("error", errorMessage(err));
    }
  }

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setErrors({});
              setEditing({ id: null, value: defaultFor(schema) as Record<string, unknown> });
            }}
          >
            + Add {noun}
          </Button>
        }
      />
      {error && <Notice tone="error">{error}</Notice>}
      {!data ? (
        <Loading />
      ) : items.length === 0 ? (
        <Empty>Nothing here yet.</Empty>
      ) : (
        <ol className="adm-collection">
          {items.map((item, i) => (
            <li key={item._id} className={item.hidden ? "is-hidden" : undefined}>
              <div className="adm-collection__thumb">
                {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                {item.image?.src && <img src={item.image.src} alt="" loading="lazy" />}
              </div>
              <div className="adm-collection__text">
                <strong>{summarize(item) || `${noun} ${i + 1}`}</strong>
                {item.hidden && <Badge>Hidden</Badge>}
              </div>
              <div className="adm-itemtools adm-itemtools--labeled">
                <button
                  type="button"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  aria-label="Move up"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={i === items.length - 1}
                  aria-label="Move down"
                >
                  ↓
                </button>
                <button type="button" onClick={() => toggleHidden(item)}>
                  {item.hidden ? "Show" : "Hide"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setErrors({});
                    setEditing({ id: item._id, value: pick(schema, item) });
                  }}
                >
                  Edit
                </button>
                <button type="button" onClick={() => remove(item)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.id ? `Edit ${noun}` : `Add ${noun}`}
        wide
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
          <SchemaFormProvider errors={errors}>
            <ObjectFields
              schema={schema}
              value={editing.value}
              onChange={(v) => setEditing({ ...editing, value: v })}
              path=""
            />
          </SchemaFormProvider>
        )}
      </Modal>
    </>
  );
}
