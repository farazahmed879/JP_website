"use client";

import {
  getFormCategoryLabel,
  type FormCategory,
  type FormConfig,
  type FormFieldConfig,
  type FormFieldType,
  type MarketingFormsDirectoryResponse,
} from "@jp/schemas";
import Link from "next/link";
import { useMemo, useState } from "react";
import { cx } from "@/lib/cx";
import { api, errorMessage, useApi } from "../api";
import {
  Badge,
  Button,
  Empty,
  Loading,
  Modal,
  Notice,
  PageHeader,
  confirmDialog,
  useToast,
} from "../ui";

type DirectoryFormItem = MarketingFormsDirectoryResponse["forms"][number];

const FIELD_TYPE_LABELS: Record<FormFieldType, string> = {
  text: "Text",
  email: "Email",
  tel: "Phone",
  textarea: "Paragraph",
  select: "Dropdown",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function categoryBadgeTone(category: FormCategory): "green" | "blue" | "amber" | "neutral" {
  switch (category) {
    case "general_enquiry":
      return "blue";
    case "project_pitch":
      return "amber";
    case "strategy_call":
      return "green";
    case "partnership":
      return "neutral";
    case "careers":
      return "green";
  }
}

/** Core fields required by the database model cannot be deleted (their labels/options remain editable). */
function isCoreLockedField(form: DirectoryFormItem, field: FormFieldConfig): boolean {
  if (!field.builtIn) return false;
  if (field.key === "fullName" || field.key === "email" || field.key === "phone") return true;
  if (form.id === "contact-main-cta" && field.key === "companyName") return true;
  if (
    form.formCategory === "careers" &&
    (field.key === "location" ||
      field.key === "expertise" ||
      field.key === "lastRole" ||
      field.key === "experience")
  ) {
    return true;
  }
  return false;
}

function makeFieldKey(label: string, existing: FormFieldConfig[]): string {
  const base =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 32) || "custom_field";
  const used = new Set(existing.map((f) => f.key));
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}_${n}`)) n += 1;
  return `${base}_${n}`;
}

function cloneConfig(cfg: FormConfig): FormConfig {
  return {
    formId: cfg.formId,
    recipientEmails: [...cfg.recipientEmails],
    submitLabel: cfg.submitLabel ?? "",
    fields: cfg.fields.map((f) => ({
      ...f,
      options: f.options ? [...f.options] : undefined,
    })),
  };
}

export function MarketingForms() {
  const toast = useToast();
  const { data, error, reload } = useApi<MarketingFormsDirectoryResponse>("/admin/marketing/forms");
  const [selectedCategory, setSelectedCategory] = useState<FormCategory | "all">("all");
  const [query, setQuery] = useState("");

  // Modal / editor state
  const [editingForm, setEditingForm] = useState<DirectoryFormItem | null>(null);
  const [draft, setDraft] = useState<FormConfig | null>(null);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [newEmailInput, setNewEmailInput] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [optionInputs, setOptionInputs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const filteredForms = useMemo(() => {
    const list = data?.forms ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((f) => {
      if (selectedCategory !== "all" && f.formCategory !== selectedCategory) return false;
      if (!q) return true;
      return (
        f.formName.toLowerCase().includes(q) ||
        f.locationLabel.toLowerCase().includes(q) ||
        getFormCategoryLabel(f.formCategory).toLowerCase().includes(q) ||
        (f.defaultPath?.toLowerCase().includes(q) ?? false) ||
        f.effectiveRecipients.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [data?.forms, selectedCategory, query]);

  function openEditor(item: DirectoryFormItem) {
    setEditingForm(item);
    setDraft(cloneConfig(item.config));
    setExpandedKey(null);
    setNewEmailInput("");
    setEmailError(null);
    setOptionInputs({});
  }

  function closeEditor() {
    if (saving || resetting) return;
    setEditingForm(null);
    setDraft(null);
    setExpandedKey(null);
    setEmailError(null);
  }

  function addRecipientEmail() {
    if (!draft) return;
    const raw = newEmailInput
      .split(/[,;\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (raw.length === 0) return;

    const invalid = raw.find((addr) => !EMAIL_RE.test(addr));
    if (invalid) {
      setEmailError(`"${invalid}" is not a valid email address.`);
      return;
    }

    const next = [...draft.recipientEmails];
    for (const addr of raw) {
      if (!next.some((e) => e.toLowerCase() === addr.toLowerCase())) next.push(addr);
    }
    setDraft({ ...draft, recipientEmails: next });
    setNewEmailInput("");
    setEmailError(null);
  }

  function removeRecipientEmail(addr: string) {
    if (!draft) return;
    setDraft({
      ...draft,
      recipientEmails: draft.recipientEmails.filter((e) => e !== addr),
    });
  }

  function updateField(index: number, patch: Partial<FormFieldConfig>) {
    if (!draft) return;
    const fields = draft.fields.map((f, i) => {
      if (i !== index) return f;
      const merged: FormFieldConfig = { ...f, ...patch };
      if (merged.type === "select") {
        if (!merged.options || merged.options.length === 0) {
          merged.options = ["Option 1", "Option 2"];
        }
        if (typeof merged.multiple !== "boolean") merged.multiple = false;
      } else {
        delete merged.options;
        delete merged.multiple;
      }
      return merged;
    });
    setDraft({ ...draft, fields });
  }

  function moveField(index: number, delta: -1 | 1) {
    if (!draft) return;
    const target = index + delta;
    if (target < 0 || target >= draft.fields.length) return;
    const fields = [...draft.fields];
    const [item] = fields.splice(index, 1);
    if (!item) return;
    fields.splice(target, 0, item);
    setDraft({ ...draft, fields });
  }

  function removeField(index: number) {
    if (!draft || !editingForm) return;
    const field = draft.fields[index];
    if (!field || isCoreLockedField(editingForm, field)) return;
    const fields = draft.fields.filter((_, i) => i !== index);
    setDraft({ ...draft, fields });
    if (expandedKey === field.key) setExpandedKey(null);
  }

  function addNewField(preset: "text" | "textarea" | "select-single" | "select-multi") {
    if (!draft) return;
    const labelMap = {
      text: "New Text Field",
      textarea: "Additional Details",
      "select-single": "Select Option",
      "select-multi": "Services Interested In",
    } as const;
    const label = labelMap[preset];
    const key = makeFieldKey(label, draft.fields);
    const newField: FormFieldConfig =
      preset === "select-single"
        ? {
            key,
            label,
            type: "select",
            placeholder: "Choose an option",
            required: false,
            builtIn: false,
            options: ["Option 1", "Option 2", "Option 3"],
            multiple: false,
          }
        : preset === "select-multi"
          ? {
              key,
              label,
              type: "select",
              placeholder: "Select one or more",
              required: false,
              builtIn: false,
              options: ["Option 1", "Option 2", "Option 3"],
              multiple: true,
            }
          : {
              key,
              label,
              type: preset,
              placeholder: preset === "textarea" ? "Enter details…" : "Enter value…",
              required: false,
              builtIn: false,
            };

    setDraft({ ...draft, fields: [...draft.fields, newField] });
    setExpandedKey(key);
  }

  function addDropdownOption(fieldIndex: number, fieldKey: string) {
    if (!draft) return;
    const raw = (optionInputs[fieldKey] ?? "").trim();
    if (!raw) return;
    const field = draft.fields[fieldIndex];
    if (!field) return;
    const current = field.options ?? [];
    if (current.some((o) => o.toLowerCase() === raw.toLowerCase())) {
      setOptionInputs((prev) => ({ ...prev, [fieldKey]: "" }));
      return;
    }
    updateField(fieldIndex, { options: [...current, raw] });
    setOptionInputs((prev) => ({ ...prev, [fieldKey]: "" }));
  }

  function updateDropdownOption(fieldIndex: number, optIndex: number, nextValue: string) {
    if (!draft) return;
    const field = draft.fields[fieldIndex];
    if (!field?.options) return;
    const next = field.options.map((o, i) => (i === optIndex ? nextValue : o));
    updateField(fieldIndex, { options: next });
  }

  function moveDropdownOption(fieldIndex: number, optIndex: number, delta: -1 | 1) {
    if (!draft) return;
    const field = draft.fields[fieldIndex];
    if (!field?.options) return;
    const target = optIndex + delta;
    if (target < 0 || target >= field.options.length) return;
    const next = [...field.options];
    const [moved] = next.splice(optIndex, 1);
    if (moved === undefined) return;
    next.splice(target, 0, moved);
    updateField(fieldIndex, { options: next });
  }

  function removeDropdownOption(fieldIndex: number, optIndex: number) {
    if (!draft) return;
    const field = draft.fields[fieldIndex];
    if (!field?.options) return;
    const next = field.options.filter((_, i) => i !== optIndex);
    updateField(fieldIndex, { options: next });
  }

  async function saveForm() {
    if (!editingForm || !draft) return;

    // Validate before posting
    if (newEmailInput.trim()) {
      setEmailError("Click “Add” to include this email address or clear the input first.");
      return;
    }
    for (const f of draft.fields) {
      if (!f.label.trim()) {
        toast("error", "Every field must have a label.");
        setExpandedKey(f.key);
        return;
      }
      if (f.type === "select") {
        const cleanOpts = (f.options ?? []).map((o) => o.trim()).filter(Boolean);
        if (cleanOpts.length === 0) {
          toast("error", `Dropdown "${f.label}" needs at least one option.`);
          setExpandedKey(f.key);
          return;
        }
      }
    }

    const payload: FormConfig = {
      formId: editingForm.id,
      recipientEmails: draft.recipientEmails,
      submitLabel: draft.submitLabel?.trim() || undefined,
      fields: draft.fields.map((f) => ({
        ...f,
        label: f.label.trim(),
        placeholder: f.placeholder?.trim() || undefined,
        ...(f.type === "select"
          ? {
              options: (f.options ?? []).map((o) => o.trim()).filter(Boolean),
              multiple: Boolean(f.multiple),
            }
          : { options: undefined, multiple: undefined }),
      })),
    };

    setSaving(true);
    try {
      await api(`/admin/marketing/forms/${encodeURIComponent(editingForm.id)}`, {
        method: "PUT",
        body: payload,
      });
      toast("success", `Saved changes to "${editingForm.formName}".`);
      setEditingForm(null);
      setDraft(null);
      void reload();
    } catch (err) {
      toast("error", errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function resetFormToDefault() {
    if (!editingForm) return;
    if (
      !(await confirmDialog({
        title: `Reset "${editingForm.formName}" to defaults?`,
        message:
          "Any custom fields, dropdown edits, and per-form notification email overrides will be cleared. Past submissions remain intact.",
        confirmLabel: "Reset to Default",
        tone: "danger",
      }))
    ) {
      return;
    }

    setResetting(true);
    try {
      await api(`/admin/marketing/forms/${encodeURIComponent(editingForm.id)}/reset`, {
        method: "POST",
      });
      toast("success", `Reset "${editingForm.formName}" to defaults.`);
      setEditingForm(null);
      setDraft(null);
      void reload();
    } catch (err) {
      toast("error", errorMessage(err));
    } finally {
      setResetting(false);
    }
  }

  const envFallbackRecipients = editingForm
    ? editingForm.inbox === "careers"
      ? (data?.mailStatus.careersRecipients ?? [])
      : (data?.mailStatus.defaultRecipients ?? [])
    : [];

  return (
    <>
      <PageHeader
        title="Website Forms"
        description="Inspect, customize fields & dropdowns, and configure notification email routing for all 17 website form placements."
        actions={
          <Link href="/admin/leads" className="adm-btn adm-btn--secondary">
            Open Enquiries Inbox →
          </Link>
        }
      />

      {error && <Notice tone="error">{error}</Notice>}

      {!data ? (
        <Loading shape="stats" />
      ) : (
        <>
          <div className="adm-forms-cats" role="region" aria-label="Form categories summary">
            {data.categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={cx("adm-stat", "adm-stat--btn", active && "is-selected")}
                  onClick={() => setSelectedCategory(active ? "all" : cat.id)}
                >
                  <div className="adm-forms-cat__top">
                    <Badge tone={categoryBadgeTone(cat.id)}>{cat.shortLabel}</Badge>
                    <span className="adm-forms-cat__places">
                      {cat.placementCount} {cat.placementCount === 1 ? "form" : "forms"}
                    </span>
                  </div>
                  <strong>{cat.submissions}</strong>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="adm-forms-mailbar">
            <div className="adm-forms-mailbar__left">
              <Badge tone={data.mailStatus.configured ? "green" : "amber"}>
                {data.mailStatus.configured ? "SMTP Email Active" : "SMTP Not Configured"}
              </Badge>
              <span className="adm-forms-mailbar__text">
                <strong>Default Enquiries Email:</strong>{" "}
                {data.mailStatus.defaultRecipients.length > 0 ? (
                  <code>{data.mailStatus.defaultRecipients.join(", ")}</code>
                ) : (
                  <span className="adm-muted">Not set (MAIL_TO)</span>
                )}
                {" · "}
                <strong>Careers Email:</strong>{" "}
                {data.mailStatus.careersRecipients.length > 0 ? (
                  <code>{data.mailStatus.careersRecipients.join(", ")}</code>
                ) : (
                  <span className="adm-muted">Not set (MAIL_TO_CAREERS)</span>
                )}
              </span>
            </div>
            {!data.mailStatus.configured && data.mailStatus.missing.length > 0 && (
              <span className="adm-forms-mailbar__hint">
                Missing in server <code>.env</code>: {data.mailStatus.missing.join(", ")}
              </span>
            )}
          </div>

          {data.totals.legacySubmissions > 0 && (
            <Notice tone="info">
              <strong>{data.totals.legacySubmissions}</strong> older submission
              {data.totals.legacySubmissions === 1 ? "" : "s"} were received before form-source
              tracking was enabled and appear as <em>Legacy / Unspecified</em> in the inbox.
            </Notice>
          )}

          <div className="adm-mkt-toolbar">
            <div className="adm-mkt-pills" role="tablist" aria-label="Filter by form category">
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === "all"}
                className={cx("adm-mkt-pill", selectedCategory === "all" && "is-active")}
                onClick={() => setSelectedCategory("all")}
              >
                All ({data.forms.length})
              </button>
              {data.categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat.id}
                  className={cx("adm-mkt-pill", selectedCategory === cat.id && "is-active")}
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  {cat.shortLabel} ({cat.placementCount})
                </button>
              ))}
            </div>
            <input
              type="search"
              className="adm-input adm-mkt-search"
              placeholder="Search form name, page, or email…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Filter forms"
            />
          </div>

          {filteredForms.length === 0 ? (
            <Empty>No form placements match that filter.</Empty>
          ) : (
            <div className="adm-card adm-card--flush adm-mkt-tablewrap">
              <table className="adm-table adm-table--rows adm-table--click">
                <thead>
                  <tr>
                    <th>Form Name</th>
                    <th>Category</th>
                    <th>Location / Page</th>
                    <th>Fields</th>
                    <th>Notification Email(s)</th>
                    <th className="adm-num">Submissions</th>
                    <th className="adm-num">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredForms.map((item) => {
                    const inboxHref =
                      item.inbox === "careers"
                        ? "/admin/careers"
                        : `/admin/leads?formCategory=${encodeURIComponent(item.formCategory)}`;
                    const dropdownCount = item.config.fields.filter(
                      (f) => f.type === "select",
                    ).length;
                    const customCount = item.config.fields.filter((f) => !f.builtIn).length;
                    const hasCustomRecipients = item.config.recipientEmails.length > 0;
                    return (
                      <tr key={item.id} onClick={() => openEditor(item)}>
                        <td>
                          <div className="adm-forms-namecell">
                            <strong>{item.formName}</strong>
                            {item.customized && <Badge tone="green">Customized</Badge>}
                          </div>
                        </td>
                        <td>
                          <Badge tone={categoryBadgeTone(item.formCategory)}>
                            {getFormCategoryLabel(item.formCategory)}
                          </Badge>
                        </td>
                        <td>
                          <div className="adm-forms-loc">
                            <span>{item.locationLabel}</span>
                            {item.defaultPath && (
                              <code className="adm-attr-code">{item.defaultPath}</code>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="adm-forms-fieldsum">
                            <span>
                              {item.config.fields.length}{" "}
                              {item.config.fields.length === 1 ? "field" : "fields"}
                            </span>
                            {(dropdownCount > 0 || customCount > 0) && (
                              <span className="adm-forms-fieldsum__meta">
                                {[
                                  dropdownCount > 0
                                    ? `${dropdownCount} dropdown${dropdownCount === 1 ? "" : "s"}`
                                    : null,
                                  customCount > 0 ? `+${customCount} custom` : null,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          {item.effectiveRecipients.length > 0 ? (
                            <div className="adm-forms-recip">
                              <span
                                className="adm-forms-recip__addr"
                                title={item.effectiveRecipients.join(", ")}
                              >
                                {item.effectiveRecipients[0]}
                                {item.effectiveRecipients.length > 1
                                  ? ` +${item.effectiveRecipients.length - 1}`
                                  : ""}
                              </span>
                              <span className="adm-forms-recip__tag">
                                {hasCustomRecipients ? "Custom" : "Default"}
                              </span>
                            </div>
                          ) : (
                            <span className="adm-muted">Not set (Inbox only)</span>
                          )}
                        </td>
                        <td className="adm-num" onClick={(e) => e.stopPropagation()}>
                          {item.submissions > 0 ? (
                            <Link href={inboxHref} className="adm-mkt-enqlink">
                              <Badge tone="green">{item.submissions}</Badge>
                            </Link>
                          ) : (
                            <span className="adm-muted">0</span>
                          )}
                        </td>
                        <td className="adm-num" onClick={(e) => e.stopPropagation()}>
                          <Button size="sm" onClick={() => openEditor(item)}>
                            View / Edit
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <Modal
        open={editingForm !== null && draft !== null}
        onClose={closeEditor}
        title={editingForm ? editingForm.formName : "Form Settings"}
        wide
        footer={
          editingForm &&
          draft && (
            <div className="adm-fedit__footer">
              <div>
                {editingForm.customized && (
                  <Button
                    variant="danger"
                    size="sm"
                    busy={resetting}
                    disabled={saving}
                    onClick={resetFormToDefault}
                  >
                    Reset to Default
                  </Button>
                )}
              </div>
              <div className="adm-actions">
                <Button variant="secondary" onClick={closeEditor} disabled={saving || resetting}>
                  Cancel
                </Button>
                <Button variant="primary" busy={saving} disabled={resetting} onClick={saveForm}>
                  Save Form Changes
                </Button>
              </div>
            </div>
          )
        }
      >
        {editingForm && draft && (
          <div className="adm-fedit">
            {/* Overview strip */}
            <div className="adm-fedit__meta">
              <div className="adm-fedit__metaitem">
                <span className="adm-fedit__metalabel">Category</span>
                <Badge tone={categoryBadgeTone(editingForm.formCategory)}>
                  {getFormCategoryLabel(editingForm.formCategory)}
                </Badge>
              </div>
              <div className="adm-fedit__metaitem">
                <span className="adm-fedit__metalabel">Placement</span>
                <span>{editingForm.locationLabel}</span>
              </div>
              <div className="adm-fedit__metaitem">
                <span className="adm-fedit__metalabel">Inbox</span>
                <Link
                  href={
                    editingForm.inbox === "careers"
                      ? "/admin/careers"
                      : `/admin/leads?formCategory=${encodeURIComponent(editingForm.formCategory)}`
                  }
                  className="adm-rowlink"
                >
                  {editingForm.inbox === "careers" ? "Job applications" : "Enquiries"} (
                  {editingForm.submissions})
                </Link>
              </div>
            </div>

            {/* Email routing & Submit Label */}
            <section className="adm-fedit__sec">
              <div className="adm-fedit__sechead">
                <div>
                  <h3>Email Routing &amp; Button</h3>
                  <p>
                    Control which email address(es) receive notifications when visitors submit this
                    form.
                  </p>
                </div>
              </div>

              <div className="adm-fedit__routing">
                <label className="adm-fedit__label" htmlFor="fedit-email-input">
                  Send enquiries to (Email IDs)
                </label>

                {draft.recipientEmails.length > 0 ? (
                  <div className="adm-fedit__chips">
                    {draft.recipientEmails.map((addr) => (
                      <span key={addr} className="adm-fedit__chip">
                        <span>{addr}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${addr}`}
                          onClick={() => removeRecipientEmail(addr)}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="adm-fedit__fallback">
                    {envFallbackRecipients.length > 0 ? (
                      <>
                        Using default server recipient:{" "}
                        <code>{envFallbackRecipients.join(", ")}</code>
                      </>
                    ) : (
                      <>
                        No default recipient set in server <code>.env</code> yet. Submissions are
                        always saved to the Admin Inbox; add an email below to route alerts once
                        SMTP is configured.
                      </>
                    )}
                  </div>
                )}

                <div className="adm-fedit__emailrow">
                  <input
                    id="fedit-email-input"
                    type="email"
                    className="adm-input"
                    placeholder="Add email address (e.g. sales@jamipartners.com)…"
                    value={newEmailInput}
                    onChange={(e) => {
                      setNewEmailInput(e.target.value);
                      if (emailError) setEmailError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addRecipientEmail();
                      }
                    }}
                  />
                  <Button size="sm" onClick={addRecipientEmail}>
                    + Add Email
                  </Button>
                </div>
                {emailError && <small className="adm-error">{emailError}</small>}
              </div>

              <div className="adm-fedit__submitrow">
                <label className="adm-fedit__label" htmlFor="fedit-submit-label">
                  Submit Button Label
                </label>
                <input
                  id="fedit-submit-label"
                  type="text"
                  className="adm-input"
                  maxLength={80}
                  value={draft.submitLabel ?? ""}
                  placeholder="Send Request"
                  onChange={(e) => setDraft({ ...draft, submitLabel: e.target.value })}
                />
              </div>
            </section>

            {/* Fields Builder */}
            <section className="adm-fedit__sec">
              <div className="adm-fedit__sechead">
                <div>
                  <h3>Form Fields ({draft.fields.length})</h3>
                  <p>
                    Click any field to edit its label, placeholder, dropdown options, or single /
                    multi-select mode.
                  </p>
                </div>
                <div className="adm-fedit__addbar">
                  <Button size="sm" onClick={() => addNewField("text")}>
                    + Text
                  </Button>
                  <Button size="sm" onClick={() => addNewField("textarea")}>
                    + Paragraph
                  </Button>
                  <Button size="sm" onClick={() => addNewField("select-single")}>
                    + Dropdown (Single)
                  </Button>
                  <Button size="sm" onClick={() => addNewField("select-multi")}>
                    + Dropdown (Multi)
                  </Button>
                </div>
              </div>

              <div className="adm-fedit__fields">
                {draft.fields.map((field, index) => {
                  const locked = isCoreLockedField(editingForm, field);
                  const isOpen = expandedKey === field.key;
                  const typeSummary =
                    field.type === "select"
                      ? field.multiple
                        ? `Dropdown · Multi (${field.options?.length ?? 0})`
                        : `Dropdown · Single (${field.options?.length ?? 0})`
                      : FIELD_TYPE_LABELS[field.type];

                  return (
                    <div key={field.key} className={cx("adm-fedit__field", isOpen && "is-open")}>
                      <div className="adm-fedit__fieldhead">
                        <button
                          type="button"
                          className="adm-fedit__fieldtoggle"
                          onClick={() => setExpandedKey(isOpen ? null : field.key)}
                          aria-expanded={isOpen}
                        >
                          <span className="adm-fedit__idx">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="adm-fedit__fname">{field.label || "(Untitled)"}</span>
                          <span className="adm-fedit__badges">
                            <Badge tone={field.type === "select" ? "blue" : "neutral"}>
                              {typeSummary}
                            </Badge>
                            {field.required && <Badge tone="amber">Required</Badge>}
                            {locked && <Badge tone="neutral">Core</Badge>}
                            {!field.builtIn && <Badge tone="green">Custom</Badge>}
                          </span>
                          <span className="adm-fedit__chev" aria-hidden="true">
                            {isOpen ? "▾" : "▸"}
                          </span>
                        </button>

                        <div className="adm-fedit__fieldacts">
                          <button
                            type="button"
                            className="adm-navitem__iconbtn"
                            title="Move up"
                            aria-label={`Move ${field.label} up`}
                            disabled={index === 0}
                            onClick={() => moveField(index, -1)}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="adm-navitem__iconbtn"
                            title="Move down"
                            aria-label={`Move ${field.label} down`}
                            disabled={index === draft.fields.length - 1}
                            onClick={() => moveField(index, 1)}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="adm-navitem__iconbtn is-danger"
                            title={
                              locked
                                ? "Core field required by inbox records (label & options are editable)"
                                : "Remove field"
                            }
                            aria-label={`Remove ${field.label}`}
                            disabled={locked}
                            onClick={() => removeField(index)}
                          >
                            ×
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <div className="adm-fedit__fieldbody">
                          <div className="adm-fedit__grid2">
                            <label className="adm-navfield">
                              <span>Field Label</span>
                              <input
                                type="text"
                                className="adm-input"
                                maxLength={120}
                                value={field.label}
                                onChange={(e) => updateField(index, { label: e.target.value })}
                              />
                            </label>

                            <label className="adm-navfield">
                              <span>Field Type</span>
                              <select
                                className="adm-input"
                                value={field.type}
                                disabled={Boolean(field.builtIn)}
                                onChange={(e) =>
                                  updateField(index, { type: e.target.value as FormFieldType })
                                }
                              >
                                <option value="text">Text</option>
                                <option value="email">Email</option>
                                <option value="tel">Phone</option>
                                <option value="textarea">Paragraph / Textarea</option>
                                <option value="select">Dropdown Menu</option>
                              </select>
                            </label>

                            <label className="adm-navfield">
                              <span>Placeholder</span>
                              <input
                                type="text"
                                className="adm-input"
                                maxLength={200}
                                value={field.placeholder ?? ""}
                                placeholder="Helper text shown inside input…"
                                onChange={(e) =>
                                  updateField(index, { placeholder: e.target.value })
                                }
                              />
                            </label>

                            <div className="adm-navfield adm-fedit__reqwrap">
                              <span>Validation</span>
                              <label className="adm-navcheck">
                                <input
                                  type="checkbox"
                                  checked={field.required}
                                  disabled={locked}
                                  onChange={(e) =>
                                    updateField(index, { required: e.target.checked })
                                  }
                                />
                                <span>
                                  Required field{locked ? " (always required for core field)" : ""}
                                </span>
                              </label>
                            </div>
                          </div>

                          {field.type === "select" && (
                            <div className="adm-fedit__ddbox">
                              <div className="adm-fedit__ddtop">
                                <div>
                                  <span className="adm-fedit__ddtitle">
                                    Dropdown Selection Mode
                                  </span>
                                  <p className="adm-fedit__ddhint">
                                    {field.multiple
                                      ? "Visitors can check multiple items from this dropdown."
                                      : "Visitors can pick a single item from this dropdown."}
                                  </p>
                                </div>
                                <div className="adm-fedit__seg" role="radiogroup">
                                  <button
                                    type="button"
                                    role="radio"
                                    aria-checked={!field.multiple}
                                    className={cx(
                                      "adm-fedit__segbtn",
                                      !field.multiple && "is-active",
                                    )}
                                    onClick={() => updateField(index, { multiple: false })}
                                  >
                                    Single Item
                                  </button>
                                  <button
                                    type="button"
                                    role="radio"
                                    aria-checked={Boolean(field.multiple)}
                                    className={cx(
                                      "adm-fedit__segbtn",
                                      Boolean(field.multiple) && "is-active",
                                    )}
                                    onClick={() => updateField(index, { multiple: true })}
                                  >
                                    Multiple Items
                                  </button>
                                </div>
                              </div>

                              <div className="adm-fedit__optlist">
                                <span className="adm-fedit__ddtitle">
                                  Dropdown List Items ({field.options?.length ?? 0})
                                </span>
                                {(field.options ?? []).map((opt, optIdx) => (
                                  <div
                                    key={`${field.key}-opt-${optIdx}`}
                                    className="adm-fedit__optrow"
                                  >
                                    <span className="adm-fedit__optnum">{optIdx + 1}</span>
                                    <input
                                      type="text"
                                      className="adm-input"
                                      maxLength={120}
                                      value={opt}
                                      onChange={(e) =>
                                        updateDropdownOption(index, optIdx, e.target.value)
                                      }
                                    />
                                    <button
                                      type="button"
                                      className="adm-navitem__iconbtn"
                                      title="Move option up"
                                      disabled={optIdx === 0}
                                      onClick={() => moveDropdownOption(index, optIdx, -1)}
                                    >
                                      ↑
                                    </button>
                                    <button
                                      type="button"
                                      className="adm-navitem__iconbtn"
                                      title="Move option down"
                                      disabled={optIdx === (field.options?.length ?? 0) - 1}
                                      onClick={() => moveDropdownOption(index, optIdx, 1)}
                                    >
                                      ↓
                                    </button>
                                    <button
                                      type="button"
                                      className="adm-navitem__iconbtn is-danger"
                                      title="Remove option"
                                      disabled={(field.options?.length ?? 0) <= 1}
                                      onClick={() => removeDropdownOption(index, optIdx)}
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}

                                <div className="adm-fedit__optadd">
                                  <input
                                    type="text"
                                    className="adm-input"
                                    maxLength={120}
                                    placeholder="Add a new dropdown option…"
                                    value={optionInputs[field.key] ?? ""}
                                    onChange={(e) =>
                                      setOptionInputs((prev) => ({
                                        ...prev,
                                        [field.key]: e.target.value,
                                      }))
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        addDropdownOption(index, field.key);
                                      }
                                    }}
                                  />
                                  <Button
                                    size="sm"
                                    onClick={() => addDropdownOption(index, field.key)}
                                  >
                                    + Add Item
                                  </Button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {editingForm.formCategory === "careers" && (
                <p className="adm-fedit__note">
                  Note: The <strong>Upload Resume (PDF/DOC/DOCX)</strong> file attachment field is
                  always included automatically on career applications.
                </p>
              )}
            </section>
          </div>
        )}
      </Modal>
    </>
  );
}
