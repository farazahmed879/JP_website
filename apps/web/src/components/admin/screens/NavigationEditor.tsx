"use client";

import { useState } from "react";
import { ApiError, api, errorMessage, useApi } from "../api";
import { type JsonSchema, ObjectFields, SchemaFormProvider } from "../SchemaForm";
import { Badge, Button, Loading, Notice, PageHeader, useToast, useUnsavedWarning } from "../ui";

type Nav = Record<string, unknown>;

/** Header menu, mega-menus and footer: one form, saved and published in one go. */
export function NavigationEditor({ schema }: { schema: JsonSchema }) {
  const toast = useToast();
  const { data, error, reload } = useApi<{ navigation: Nav }>("/admin/settings/navigation");
  const [value, setValue] = useState<Nav | null>(null);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useUnsavedWarning(dirty);

  const [loaded, setLoaded] = useState<typeof data>(undefined);
  if (data && data !== loaded) {
    setLoaded(data);
    setValue(structuredClone(data.navigation));
    setDirty(false);
  }

  async function save() {
    if (!value) return;
    setBusy(true);
    try {
      const r = await api<{ revalidated: boolean }>("/admin/settings/navigation", {
        method: "PUT",
        body: value,
      });
      setErrors({});
      setDirty(false);
      await reload();
      toast(
        r.revalidated ? "success" : "error",
        r.revalidated
          ? "Saved. The menus are updated on every page."
          : "Saved, but the site could not be refreshed yet.",
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrors(err.details);
      toast("error", errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Menus & footer"
        description="Shown on every page. Saving publishes the change straight away."
        actions={
          <>
            {dirty && <Badge tone="amber">Unsaved changes</Badge>}
            <Button variant="ghost" disabled={!dirty || busy} onClick={() => void reload()}>
              Undo changes
            </Button>
            <Button variant="primary" onClick={save} busy={busy} disabled={!dirty}>
              Save &amp; publish
            </Button>
          </>
        }
      />
      {error && <Notice tone="error">{error}</Notice>}
      {!value ? (
        <Loading shape="form" />
      ) : (
        <SchemaFormProvider errors={errors}>
          <fieldset className="adm-card adm-form adm-lock" disabled={busy}>
            <ObjectFields
              schema={schema}
              value={value}
              onChange={(v) => {
                setValue(v);
                setDirty(true);
              }}
              path=""
            />
          </fieldset>
        </SchemaFormProvider>
      )}
    </>
  );
}
