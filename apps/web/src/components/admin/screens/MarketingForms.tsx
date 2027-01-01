"use client";

import {
  FORM_UPLOAD_ACCEPT_DEFAULT,
  getFormCategoryLabel,
  type FormCategory,
  type FormConfig,
  type FormFieldConfig,
  type FormFieldType,
  type MarketingFormsDirectoryResponse,
  type PublicFormConfig,
} from "@jp/schemas";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Select, type SelectOption } from "@/components/ui/Select";
import { cx } from "@/lib/cx";
import { api, errorMessage, useApi } from "../api";
import {
  DEFAULT_PRESET_ID,
  DEVICE_LABELS,
  DEVICE_PRESETS,
  type DeviceClass,
  findPreset,
} from "../devicePresets";
import type { FormPreviewMessage, FormPreviewPart } from "../FormPreviewFrame";
import { MediaPicker } from "../MediaPicker";
import { useSession } from "../session";
import {
  Badge,
  Button,
  Empty,
  Loading,
  Notice,
  confirmDialog,
  useToast,
  useUnsavedWarning,
} from "../ui";

type DirectoryFormItem = MarketingFormsDirectoryResponse["forms"][number];
type RightSection = "fields" | "delivery";

const DEVICE_ORDER: readonly DeviceClass[] = ["desktop", "tablet", "mobile"];
const ZOOM_PRESETS = [0.25, 0.5, 0.75, 0.9, 1, 1.25] as const;

const FIELD_TYPE_OPTIONS: SelectOption<FormFieldType>[] = [
  { value: "text", label: "Text input field" },
  { value: "email", label: "Email field" },
  { value: "tel", label: "Phone number field" },
  { value: "textarea", label: "Text box field" },
  { value: "select", label: "Drop down field" },
  { value: "radio", label: "Radio buttons (Single choice)" },
  { value: "checkbox", label: "Checkbox (Yes / No)" },
  { value: "number", label: "Number field" },
  { value: "url", label: "Website / URL field" },
  { value: "date", label: "Date picker field" },
  { value: "file", label: "Upload field (File)" },
];

type NewFieldPreset = FormFieldType | "select-multi";

const NEW_FIELD_PRESET_OPTIONS: SelectOption<NewFieldPreset>[] = [
  { value: "text", label: "Text input field" },
  { value: "email", label: "Email field" },
  { value: "tel", label: "Phone number field" },
  { value: "textarea", label: "Text box field" },
  { value: "select", label: "Drop down field (Single)" },
  { value: "select-multi", label: "Drop down field (Multi-select)" },
  { value: "radio", label: "Radio buttons (Single choice)" },
  { value: "checkbox", label: "Checkbox (Yes / No)" },
  { value: "number", label: "Number field" },
  { value: "url", label: "Website / URL field" },
  { value: "date", label: "Date picker field" },
  { value: "file", label: "Upload field (File)" },
];

const FILE_ACCEPT_OPTIONS: SelectOption<string>[] = [
  {
    value: ".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp",
    label: "Documents & Images (PDF, DOC, PNG, JPG)",
  },
  { value: ".pdf,.doc,.docx", label: "Documents only (PDF, DOC, DOCX)" },
  { value: ".png,.jpg,.jpeg,.webp", label: "Images only (PNG, JPG, WebP)" },
];

const FIELD_TYPE_LABEL_MAP = new Map(FIELD_TYPE_OPTIONS.map((o) => [o.value, o.label]));

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function DeviceIcon({ device }: { device: DeviceClass }) {
  if (device === "desktop") {
    return (
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <rect
          x="1.5"
          y="2.5"
          width="13"
          height="9"
          rx="1.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path
          d="M5.5 13.5h5M8 11.5v2"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (device === "tablet") {
    return (
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <rect
          x="3"
          y="1.75"
          width="10"
          height="12.5"
          rx="1.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <circle cx="8" cy="12.1" r="0.65" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <rect
        x="4.5"
        y="1.75"
        width="7"
        height="12.5"
        rx="1.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <circle cx="8" cy="12.1" r="0.65" fill="currentColor" />
    </svg>
  );
}

function categoryBadgeTone(category: FormCategory): "green" | "blue" | "amber" | "neutral" {
  switch (category) {
    case "general_enquiry":
      return "blue";
    case "project_pitch":
      return "amber";
    case "strategy_call":
    case "careers":
      return "green";
    case "partnership":
      return "neutral";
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
    heading: cfg.heading ?? "",
    ...(cfg.subheading !== undefined ? { subheading: cfg.subheading } : {}),
    ...(cfg.insigniaUrl !== undefined ? { insigniaUrl: cfg.insigniaUrl } : {}),
    submitLabel: cfg.submitLabel ?? "",
    fields: cfg.fields.map((f) => ({
      ...f,
      options: f.options ? [...f.options] : undefined,
    })),
  };
}

/**
 * 3-Pane Website Forms Studio (mirrors Page Editor & Menus Studio):
 * - Left panel: searchable, filterable list of all 17 website forms
 * - Center canvas: live actual website form rendered in real site CSS with responsive viewports
 * - Right panel: live Field Builder (labels, types, single/multi dropdowns) + Email Routing & Settings
 */
export function MarketingForms() {
  const toast = useToast();
  // Only an admin decides who receives the emails; the API checks this too.
  const canRoute = useSession().user.role === "admin";
  const { data, error, reload } = useApi<MarketingFormsDirectoryResponse>("/admin/marketing/forms");

  const [selectedCategory, setSelectedCategory] = useState<FormCategory | "all">("all");
  const [query, setQuery] = useState("");
  const [selectedFormId, setSelectedFormId] = useState<string>("home-main-cta");

  // Draft state for the currently active form (null = clean / synced with server data)
  const [draft, setDraft] = useState<FormConfig | null>(null);
  const [openSection, setOpenSection] = useState<RightSection | null>("fields");
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [selectedPart, setSelectedPart] = useState<FormPreviewPart | null>(null);
  const [newEmailInput, setNewEmailInput] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [optionInputs, setOptionInputs] = useState<Record<string, string>>({});
  const [newFieldPreset, setNewFieldPreset] = useState<NewFieldPreset>("text");
  const [insigniaPickerOpen, setInsigniaPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const headingInputRef = useRef<HTMLTextAreaElement>(null);
  const subheadingInputRef = useRef<HTMLTextAreaElement>(null);
  const insigniaBtnRef = useRef<HTMLButtonElement>(null);
  const submitInputRef = useRef<HTMLInputElement>(null);

  // Center responsive canvas state (mirrors NavigationStudio / Page Editor)
  const [device, setDevice] = useState<DeviceClass>("desktop");
  const [presetIds, setPresetIds] = useState<Record<DeviceClass, string>>({
    ...DEFAULT_PRESET_ID,
  });
  const [rotatedByDevice, setRotatedByDevice] = useState<Record<"tablet" | "mobile", boolean>>({
    tablet: false,
    mobile: false,
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [zoomMode, setZoomMode] = useState<"auto" | "manual">("auto");
  const [manualZoom, setManualZoom] = useState(1);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [frameReady, setFrameReady] = useState(false);
  const [measuredHeight, setMeasuredHeight] = useState(640);

  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const presetMenuRef = useRef<HTMLDivElement>(null);

  const dirty = draft !== null;
  useUnsavedWarning(dirty);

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

  const activeForm: DirectoryFormItem | null = useMemo(() => {
    const list = data?.forms ?? [];
    if (list.length === 0) return null;
    return list.find((f) => f.id === selectedFormId) ?? list[0] ?? null;
  }, [data?.forms, selectedFormId]);

  const activeConfig: FormConfig | null = useMemo(() => {
    if (!activeForm) return null;
    if (draft && draft.formId === activeForm.id) return draft;
    return activeForm.config;
  }, [activeForm, draft]);

  // Measure center canvas box for auto-fit zoom
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) setBox({ width: rect.width, height: rect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [data]);

  // Close viewport preset popover on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!presetMenuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  // Listen to iframe ready, dynamic height, and click-to-select field/part messages
  useEffect(() => {
    const onMsg = (e: MessageEvent<unknown>) => {
      if (e.origin !== window.location.origin) return;
      const msg = e.data as {
        type?: string;
        height?: number;
        key?: string;
        part?: FormPreviewPart;
      } | null;
      if (msg?.type === "jp-form-preview:ready") setFrameReady(true);
      if (msg?.type === "jp-form-preview:height" && typeof msg.height === "number") {
        setMeasuredHeight(Math.max(480, Math.min(2400, Math.ceil(msg.height))));
      }
      if (msg?.type === "jp-form-preview:select-field" && typeof msg.key === "string") {
        setOpenSection("fields");
        setSelectedPart(null);
        setExpandedKey(msg.key);
      }
      if (msg?.type === "jp-form-preview:select-part" && msg.part) {
        setOpenSection("fields");
        setExpandedKey(null);
        setSelectedPart(msg.part);
        window.setTimeout(() => {
          const target =
            msg.part === "heading"
              ? headingInputRef.current
              : msg.part === "subheading"
                ? subheadingInputRef.current
                : msg.part === "insignia"
                  ? insigniaBtnRef.current
                  : submitInputRef.current;
          target?.scrollIntoView({ behavior: "smooth", block: "center" });
          target?.focus();
        }, 40);
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  // Push live active form config + selected field/part into the preview iframe immediately
  useEffect(() => {
    if (!frameReady || !activeForm || !activeConfig) return;
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    const { recipientEmails: _omit, ...publicConfig } = activeConfig;
    const msg: FormPreviewMessage = {
      type: "jp-form-preview:update",
      formId: activeForm.id,
      config: publicConfig as PublicFormConfig,
      selectedFieldKey: openSection === "fields" ? expandedKey : null,
      selectedPart: openSection === "fields" ? selectedPart : null,
    };
    win.postMessage(msg, window.location.origin);
  }, [frameReady, activeForm, activeConfig, expandedKey, selectedPart, openSection]);

  const activePreset = findPreset(device, presetIds[device]);
  const isRotated = device !== "desktop" && rotatedByDevice[device];
  const viewportWidth = isRotated ? activePreset.height : activePreset.width;
  const viewportHeight = isRotated ? activePreset.width : activePreset.height;

  const autoScale =
    box.width > 40 ? Math.min(1, Math.max(0.2, (box.width - 24) / viewportWidth)) : 0.72;
  const scale = zoomMode === "auto" ? autoScale : manualZoom;
  const frameHeight = Math.max(measuredHeight, Math.min(viewportHeight, 640));

  function mutateDraft(updater: (current: FormConfig) => FormConfig) {
    if (!activeForm) return;
    setDraft((prev) => {
      const base = prev && prev.formId === activeForm.id ? prev : cloneConfig(activeForm.config);
      return updater(cloneConfig(base));
    });
  }

  async function selectForm(item: DirectoryFormItem) {
    if (item.id === activeForm?.id) return;
    if (dirty) {
      const ok = await confirmDialog({
        title: "Discard unsaved form changes?",
        message: `You have unsaved edits on "${activeForm?.formName ?? "this form"}". Switch forms anyway?`,
        confirmLabel: "Discard & Switch",
        tone: "danger",
      });
      if (!ok) return;
    }
    setSelectedFormId(item.id);
    setDraft(null);
    setExpandedKey(null);
    setSelectedPart(null);
    setNewEmailInput("");
    setEmailError(null);
    setOptionInputs({});
  }

  function addRecipientEmail() {
    if (!activeConfig) return;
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

    mutateDraft((curr) => {
      const next = [...curr.recipientEmails];
      for (const addr of raw) {
        if (!next.some((e) => e.toLowerCase() === addr.toLowerCase())) next.push(addr);
      }
      return { ...curr, recipientEmails: next };
    });
    setNewEmailInput("");
    setEmailError(null);
  }

  function removeRecipientEmail(addr: string) {
    mutateDraft((curr) => ({
      ...curr,
      recipientEmails: curr.recipientEmails.filter((e) => e !== addr),
    }));
  }

  function updateField(index: number, patch: Partial<FormFieldConfig>) {
    mutateDraft((curr) => ({
      ...curr,
      fields: curr.fields.map((f, i) => {
        if (i !== index) return f;
        const merged: FormFieldConfig = { ...f, ...patch };
        if (merged.type === "select") {
          if (!merged.options || merged.options.length === 0) {
            merged.options = ["Option 1", "Option 2"];
          }
          if (typeof merged.multiple !== "boolean") merged.multiple = false;
          delete merged.accept;
        } else if (merged.type === "radio") {
          if (!merged.options || merged.options.length === 0) {
            merged.options = ["Option 1", "Option 2"];
          }
          delete merged.multiple;
          delete merged.accept;
        } else if (merged.type === "file") {
          if (!merged.accept) merged.accept = FORM_UPLOAD_ACCEPT_DEFAULT;
          delete merged.options;
          delete merged.multiple;
        } else {
          delete merged.options;
          delete merged.multiple;
          delete merged.accept;
        }
        return merged;
      }),
    }));
  }

  function moveField(index: number, delta: -1 | 1) {
    mutateDraft((curr) => {
      const target = index + delta;
      if (target < 0 || target >= curr.fields.length) return curr;
      const fields = [...curr.fields];
      const [item] = fields.splice(index, 1);
      if (!item) return curr;
      fields.splice(target, 0, item);
      return { ...curr, fields };
    });
  }

  function removeField(index: number) {
    if (!activeForm || !activeConfig) return;
    const field = activeConfig.fields[index];
    if (!field || isCoreLockedField(activeForm, field)) return;
    mutateDraft((curr) => ({
      ...curr,
      fields: curr.fields.filter((_, i) => i !== index),
    }));
    if (expandedKey === field.key) setExpandedKey(null);
  }

  function addNewField(preset: NewFieldPreset) {
    if (!activeConfig) return;
    const defaults: Record<NewFieldPreset, { label: string; placeholder?: string }> = {
      text: { label: "New Text Field", placeholder: "Enter value…" },
      email: { label: "Secondary Email", placeholder: "name@company.com" },
      tel: { label: "Alternate Phone", placeholder: "+1 555 000 0000" },
      textarea: { label: "Additional Details", placeholder: "Enter details…" },
      select: { label: "Select Option", placeholder: "Choose an option" },
      "select-multi": { label: "Services Interested In", placeholder: "Select one or more" },
      radio: { label: "Preferred Option" },
      checkbox: { label: "Agreement / Opt-in", placeholder: "Yes, I agree" },
      number: { label: "Estimated Budget / Size", placeholder: "Enter a number" },
      url: { label: "Website / Portfolio URL", placeholder: "https://example.com" },
      date: { label: "Preferred Date" },
      file: { label: "Attach Document" },
    };
    const meta = defaults[preset];
    const key = makeFieldKey(meta.label, activeConfig.fields);
    const newField: FormFieldConfig =
      preset === "select"
        ? {
            key,
            label: meta.label,
            type: "select",
            placeholder: meta.placeholder,
            required: false,
            builtIn: false,
            options: ["Option 1", "Option 2", "Option 3"],
            multiple: false,
          }
        : preset === "select-multi"
          ? {
              key,
              label: meta.label,
              type: "select",
              placeholder: meta.placeholder,
              required: false,
              builtIn: false,
              options: ["Option 1", "Option 2", "Option 3"],
              multiple: true,
            }
          : preset === "radio"
            ? {
                key,
                label: meta.label,
                type: "radio",
                required: false,
                builtIn: false,
                options: ["Option 1", "Option 2", "Option 3"],
              }
            : preset === "file"
              ? {
                  key,
                  label: meta.label,
                  type: "file",
                  required: false,
                  builtIn: false,
                  accept: FORM_UPLOAD_ACCEPT_DEFAULT,
                }
              : {
                  key,
                  label: meta.label,
                  type: preset,
                  placeholder: meta.placeholder,
                  required: false,
                  builtIn: false,
                };

    mutateDraft((curr) => ({ ...curr, fields: [...curr.fields, newField] }));
    setOpenSection("fields");
    setExpandedKey(key);
  }

  function addDropdownOption(fieldIndex: number, fieldKey: string) {
    if (!activeConfig) return;
    const raw = (optionInputs[fieldKey] ?? "").trim();
    if (!raw) return;
    const field = activeConfig.fields[fieldIndex];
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
    if (!activeConfig) return;
    const field = activeConfig.fields[fieldIndex];
    if (!field?.options) return;
    const next = field.options.map((o, i) => (i === optIndex ? nextValue : o));
    updateField(fieldIndex, { options: next });
  }

  function moveDropdownOption(fieldIndex: number, optIndex: number, delta: -1 | 1) {
    if (!activeConfig) return;
    const field = activeConfig.fields[fieldIndex];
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
    if (!activeConfig) return;
    const field = activeConfig.fields[fieldIndex];
    if (!field?.options) return;
    const next = field.options.filter((_, i) => i !== optIndex);
    updateField(fieldIndex, { options: next });
  }

  async function saveForm() {
    if (!activeForm || !activeConfig) return;

    if (newEmailInput.trim()) {
      setOpenSection("delivery");
      setEmailError("Click “+ Add” to include this email address or clear the input first.");
      return;
    }
    for (const f of activeConfig.fields) {
      if (!f.label.trim()) {
        toast("error", "Every field must have a label.");
        setOpenSection("fields");
        setExpandedKey(f.key);
        return;
      }
      if (f.type === "select" || f.type === "radio") {
        const cleanOpts = (f.options ?? []).map((o) => o.trim()).filter(Boolean);
        if (cleanOpts.length === 0) {
          toast("error", `"${f.label}" needs at least one option.`);
          setOpenSection("fields");
          setExpandedKey(f.key);
          return;
        }
      }
    }

    const payload: FormConfig = {
      formId: activeForm.id,
      recipientEmails: activeConfig.recipientEmails,
      heading: activeConfig.heading?.trim() || undefined,
      ...(activeConfig.subheading !== undefined
        ? { subheading: activeConfig.subheading.trim() }
        : {}),
      ...(activeConfig.insigniaUrl !== undefined
        ? { insigniaUrl: activeConfig.insigniaUrl.trim() || "/assets/images/form-logo.png" }
        : {}),
      submitLabel: activeConfig.submitLabel?.trim() || undefined,
      fields: activeConfig.fields.map((f) => ({
        ...f,
        label: f.label.trim(),
        placeholder: f.placeholder?.trim() || undefined,
        ...(f.type === "select"
          ? {
              options: (f.options ?? []).map((o) => o.trim()).filter(Boolean),
              multiple: Boolean(f.multiple),
              accept: undefined,
            }
          : f.type === "radio"
            ? {
                options: (f.options ?? []).map((o) => o.trim()).filter(Boolean),
                multiple: undefined,
                accept: undefined,
              }
            : f.type === "file"
              ? {
                  options: undefined,
                  multiple: undefined,
                  accept: f.accept?.trim() || FORM_UPLOAD_ACCEPT_DEFAULT,
                }
              : { options: undefined, multiple: undefined, accept: undefined }),
      })),
    };

    setSaving(true);
    try {
      await api(`/admin/marketing/forms/${encodeURIComponent(activeForm.id)}`, {
        method: "PUT",
        body: payload,
      });
      toast("success", `Saved changes to "${activeForm.formName}".`);
      setDraft(null);
      void reload();
    } catch (err) {
      toast("error", errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function resetFormToDefault() {
    if (!activeForm) return;
    if (
      !(await confirmDialog({
        title: `Reset "${activeForm.formName}" to defaults?`,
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
      await api(`/admin/marketing/forms/${encodeURIComponent(activeForm.id)}/reset`, {
        method: "POST",
      });
      toast("success", `Reset "${activeForm.formName}" to defaults.`);
      setDraft(null);
      setExpandedKey(null);
      void reload();
    } catch (err) {
      toast("error", errorMessage(err));
    } finally {
      setResetting(false);
    }
  }

  if (error) {
    return (
      <div className="adm-fstudio__fallback">
        <Notice tone="error">{error}</Notice>
      </div>
    );
  }

  if (!data || !activeForm || !activeConfig) {
    return (
      <div className="adm-fstudio__fallback">
        <Loading shape="editor" />
      </div>
    );
  }

  const envFallbackRecipients =
    activeForm.inbox === "careers"
      ? data.mailStatus.careersRecipients
      : data.mailStatus.defaultRecipients;

  const effectiveRecipients =
    activeConfig.recipientEmails.length > 0 ? activeConfig.recipientEmails : envFallbackRecipients;

  const inboxHref =
    activeForm.inbox === "careers"
      ? "/admin/careers"
      : `/admin/leads?formCategory=${encodeURIComponent(activeForm.formCategory)}`;

  return (
    <div className="adm-studio adm-fstudio">
      {/* Top Studio Header Bar */}
      <header className="adm-studio__bar">
        <div className="adm-tb__cluster">
          <div className="adm-fstudio__bartitle">
            <strong>Website Forms</strong>
            <span className="adm-fstudio__barsep">/</span>
            <span className="adm-fstudio__barname">{activeForm.formName}</span>
          </div>
          <Badge tone={categoryBadgeTone(activeForm.formCategory)}>
            {getFormCategoryLabel(activeForm.formCategory)}
          </Badge>
          {dirty ? (
            <Badge tone="amber">Unsaved changes</Badge>
          ) : activeForm.customized ? (
            <Badge tone="green">Customized</Badge>
          ) : (
            <Badge tone="neutral">Default</Badge>
          )}
        </div>

        <div className="adm-tb__cluster adm-tb__cluster--right">
          <Link href={inboxHref} className="adm-btn adm-btn--secondary adm-btn--sm">
            {activeForm.inbox === "careers" ? "Job applications" : "Enquiries"} (
            {activeForm.submissions}) →
          </Link>
          {activeForm.customized && (
            <Button
              variant="danger"
              size="sm"
              busy={resetting}
              disabled={saving}
              onClick={resetFormToDefault}
            >
              Reset
            </Button>
          )}
          {dirty && (
            <Button
              variant="ghost"
              size="sm"
              disabled={saving || resetting}
              onClick={() => {
                setDraft(null);
                setEmailError(null);
                setNewEmailInput("");
              }}
            >
              Discard
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            busy={saving}
            disabled={!dirty || resetting}
            onClick={saveForm}
          >
            Save Form
          </Button>
        </div>
      </header>

      {/* 3-Pane Studio Workspace: Left Forms List | Center Live Form Preview | Right Properties */}
      <div className="adm-fstudio__body">
        {/* LEFT PANEL: All 17 Website Forms */}
        <aside className="adm-fstudio__left" aria-label="Website forms list">
          <div className="adm-fstudio__lefthead">
            <div className="adm-fstudio__lefttitle">
              <strong>Forms</strong>
              <span className="adm-lp__pill">{data.forms.length}</span>
            </div>
            <span className="adm-fstudio__subcount">
              {data.totals.totalSubmissions} total enquiries
            </span>
          </div>

          <div className="adm-fstudio__leftsearch">
            <input
              type="search"
              className="adm-lp__search-input"
              placeholder="Search forms or pages…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search forms"
            />
          </div>

          <div className="adm-fstudio__catpills" role="tablist" aria-label="Filter by category">
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === "all"}
              className={cx("adm-fstudio__catpill", selectedCategory === "all" && "is-active")}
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
                className={cx("adm-fstudio__catpill", selectedCategory === cat.id && "is-active")}
                onClick={() => setSelectedCategory(cat.id)}
              >
                {cat.shortLabel} ({cat.placementCount})
              </button>
            ))}
          </div>

          <div className="adm-fstudio__list">
            {filteredForms.length === 0 ? (
              <Empty>No forms match that filter.</Empty>
            ) : (
              filteredForms.map((item) => {
                const isSelected = item.id === activeForm.id;
                const fieldCount = isSelected
                  ? activeConfig.fields.length
                  : item.config.fields.length;
                const recips = isSelected ? effectiveRecipients : item.effectiveRecipients;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={cx("adm-fstudio__formcard", isSelected && "is-active")}
                    onClick={() => void selectForm(item)}
                  >
                    <div className="adm-fstudio__formcard-top">
                      <span className="adm-fstudio__formcard-name">{item.formName}</span>
                      {item.customized && (
                        <span className="adm-fstudio__dot" title="Customized form" />
                      )}
                    </div>
                    <div className="adm-fstudio__formcard-loc">
                      <span>{item.locationLabel}</span>
                    </div>
                    <div className="adm-fstudio__formcard-meta">
                      <span>
                        {fieldCount} {fieldCount === 1 ? "field" : "fields"}
                      </span>
                      <span className="adm-fstudio__formcard-sep">·</span>
                      <span title={recips.join(", ") || "Inbox only"}>
                        {recips.length > 0 ? recips[0] : "Inbox only"}
                      </span>
                      {item.submissions > 0 && (
                        <span className="adm-fstudio__formcard-count">{item.submissions}</span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* CENTER PANEL: Live Actual Form Preview */}
        <section className="adm-fstudio__center" aria-label="Live form preview">
          <div className="adm-livepv__bar adm-livepv__bar--clean adm-navstudio__vpbar">
            <div className="adm-livepv__group" role="group" aria-label="Preview device">
              {DEVICE_ORDER.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={cx("adm-livepv__device", device === d && "is-active")}
                  aria-pressed={device === d}
                  title={DEVICE_LABELS[d]}
                  onClick={() => {
                    setDevice(d);
                    setMenuOpen(false);
                  }}
                >
                  <DeviceIcon device={d} />
                </button>
              ))}
            </div>

            <div className="adm-livepv__presetwrap" ref={presetMenuRef}>
              <button
                type="button"
                className="adm-livepv__preset"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
              >
                <span>{activePreset.label}</span>
                <span className="adm-livepv__dims">
                  {viewportWidth}×{viewportHeight}
                </span>
              </button>
              {menuOpen && (
                <div className="adm-livepv__menu" role="menu">
                  {DEVICE_PRESETS[device].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={p.id === activePreset.id}
                      className={cx(
                        "adm-livepv__menuitem",
                        p.id === activePreset.id && "is-active",
                      )}
                      onClick={() => {
                        setPresetIds((prev) => ({ ...prev, [device]: p.id }));
                        setMenuOpen(false);
                      }}
                    >
                      <span>{p.label}</span>
                      <span className="adm-livepv__menuitem-dims">
                        {p.width}×{p.height}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              className={cx("adm-livepv__rotate", isRotated && "is-active")}
              disabled={device === "desktop"}
              title={
                device === "desktop"
                  ? "Rotate is available on Tablet and Mobile"
                  : isRotated
                    ? "Switch to Portrait"
                    : "Rotate to Landscape"
              }
              aria-label="Rotate viewport"
              onClick={() => {
                if (device === "desktop") return;
                setRotatedByDevice((prev) => ({ ...prev, [device]: !prev[device] }));
              }}
            >
              ↻
            </button>

            <Select
              className="adm-livepv__zoom-select"
              aria-label="Preview zoom"
              wide
              value={zoomMode === "auto" ? "auto" : String(manualZoom)}
              options={[
                { value: "auto", label: `Fit (${Math.round(autoScale * 100)}%)` },
                ...ZOOM_PRESETS.map((z) => ({
                  value: String(z),
                  label: `${Math.round(z * 100)}%`,
                })),
              ]}
              onChange={(next) => {
                if (next === "auto") {
                  setZoomMode("auto");
                } else {
                  setZoomMode("manual");
                  setManualZoom(Number(next));
                }
              }}
            />

            <button
              type="button"
              className="adm-fstudio__mailpill"
              title="Click to edit notification email routing"
              onClick={() => setOpenSection("delivery")}
            >
              <span
                className={cx(
                  "adm-fstudio__maildot",
                  data.mailStatus.configured ? "is-ok" : "is-warn",
                )}
              />
              <span>
                {effectiveRecipients.length > 0
                  ? `To: ${effectiveRecipients[0]}${effectiveRecipients.length > 1 ? ` +${effectiveRecipients.length - 1}` : ""}`
                  : data.mailStatus.configured
                    ? "No recipient set"
                    : "SMTP not configured"}
              </span>
            </button>
          </div>

          <div className="adm-navstudio__stage" ref={stageRef}>
            <div
              className="adm-navstudio__framewrap"
              style={{
                width: Math.round(viewportWidth * scale),
                height: Math.round(frameHeight * scale),
              }}
            >
              <iframe
                ref={iframeRef}
                src="/admin/live-preview/form"
                title={`Live preview of ${activeForm.formName}`}
                className="adm-navstudio__iframe"
                style={{
                  width: viewportWidth,
                  height: frameHeight,
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                }}
              />
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Properties Inspector (2 Accordion Sections: Fields + Email & Settings) */}
        <aside className="adm-fstudio__right" aria-label="Form properties inspector">
          <div className="adm-fstudio__rightscroll">
            <div className="adm-fstudio__accordions">
              {/* Accordion 1: Fields */}
              <div className={cx("adm-fstudio__acc", openSection === "fields" && "is-open")}>
                <button
                  type="button"
                  className="adm-fstudio__acchead"
                  aria-expanded={openSection === "fields"}
                  onClick={() => setOpenSection((prev) => (prev === "fields" ? null : "fields"))}
                >
                  <span className="adm-fstudio__acctitle">
                    <span>Fields</span>
                    <span className="adm-lp__pill">{activeConfig.fields.length}</span>
                  </span>
                  <span className="adm-fstudio__accchev" aria-hidden="true">
                    {openSection === "fields" ? "▾" : "▸"}
                  </span>
                </button>
                {openSection === "fields" && (
                  <div className="adm-fstudio__accbody">
                    <div className="adm-fstudio__rbody">
                      {/* Top Heading, Intro Copy & Submit Button */}
                      <div className="adm-fstudio__card">
                        <span className="adm-fstudio__rlabel">Top Heading &amp; Button</span>
                        <label className="adm-navfield">
                          <span>Top Heading</span>
                          <textarea
                            ref={headingInputRef}
                            className="adm-input"
                            rows={2}
                            maxLength={240}
                            value={activeConfig.heading ?? ""}
                            placeholder="Enter form heading…"
                            onFocus={() => {
                              setExpandedKey(null);
                              setSelectedPart("heading");
                            }}
                            onChange={(e) =>
                              mutateDraft((curr) => ({ ...curr, heading: e.target.value }))
                            }
                          />
                        </label>
                        {activeConfig.subheading !== undefined && (
                          <label className="adm-navfield">
                            <span>Subtitle / Intro Text</span>
                            <textarea
                              ref={subheadingInputRef}
                              className="adm-input"
                              rows={2}
                              maxLength={500}
                              value={activeConfig.subheading}
                              placeholder="Enter intro text…"
                              onFocus={() => {
                                setExpandedKey(null);
                                setSelectedPart("subheading");
                              }}
                              onChange={(e) =>
                                mutateDraft((curr) => ({ ...curr, subheading: e.target.value }))
                              }
                            />
                          </label>
                        )}
                        {activeConfig.insigniaUrl !== undefined && (
                          <div
                            className={cx(
                              "adm-fstudio__insignia",
                              selectedPart === "insignia" && "is-selected",
                            )}
                          >
                            <span className="adm-fstudio__insignia-label">Insignia Image</span>
                            <div className="adm-fstudio__insignia-row">
                              <div className="adm-fstudio__insignia-thumb">
                                {/* eslint-disable-next-line @next/next/no-img-element -- editable insignia preview */}
                                <img
                                  src={activeConfig.insigniaUrl || "/assets/images/form-logo.png"}
                                  alt="Form insignia"
                                />
                              </div>
                              <div className="adm-fstudio__insignia-acts">
                                <span
                                  className="adm-fstudio__insignia-name"
                                  title={activeConfig.insigniaUrl || "/assets/images/form-logo.png"}
                                >
                                  {(activeConfig.insigniaUrl || "/assets/images/form-logo.png")
                                    .split("/")
                                    .pop()}
                                </span>
                                <div className="adm-fstudio__insignia-btns">
                                  <button
                                    ref={insigniaBtnRef}
                                    type="button"
                                    className="adm-btn adm-btn--secondary adm-btn--sm"
                                    onClick={() => {
                                      setExpandedKey(null);
                                      setSelectedPart("insignia");
                                      setInsigniaPickerOpen(true);
                                    }}
                                  >
                                    Change image…
                                  </button>
                                  {activeConfig.insigniaUrl !== "/assets/images/form-logo.png" && (
                                    <button
                                      type="button"
                                      className="adm-btn adm-btn--ghost adm-btn--sm"
                                      onClick={() =>
                                        mutateDraft((curr) => ({
                                          ...curr,
                                          insigniaUrl: "/assets/images/form-logo.png",
                                        }))
                                      }
                                    >
                                      Reset
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                        <label className="adm-navfield">
                          <span>Submit Button Text</span>
                          <input
                            ref={submitInputRef}
                            type="text"
                            className="adm-input"
                            maxLength={80}
                            value={activeConfig.submitLabel ?? ""}
                            placeholder="Send Request"
                            onFocus={() => {
                              setExpandedKey(null);
                              setSelectedPart("submit");
                            }}
                            onChange={(e) =>
                              mutateDraft((curr) => ({ ...curr, submitLabel: e.target.value }))
                            }
                          />
                        </label>
                      </div>

                      <div className="adm-fstudio__addbox">
                        <span className="adm-fstudio__rlabel">Add New Field</span>
                        <div className="adm-fstudio__addrow">
                          <Select
                            className="adm-input"
                            aria-label="New field type"
                            value={newFieldPreset}
                            options={NEW_FIELD_PRESET_OPTIONS}
                            onChange={setNewFieldPreset}
                          />
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => addNewField(newFieldPreset)}
                          >
                            + Add
                          </Button>
                        </div>
                      </div>

                      <div className="adm-fstudio__fieldhint">
                        Click any field below — or click it directly on the live form — to inspect
                        and edit its properties.
                      </div>

                      <div className="adm-fedit__fields">
                        {activeConfig.fields.map((field, index) => {
                          const locked = isCoreLockedField(activeForm, field);
                          const isOpen = expandedKey === field.key;
                          return (
                            <div
                              key={field.key}
                              className={cx("adm-fedit__field", isOpen && "is-open")}
                            >
                              <div className="adm-fedit__fieldhead">
                                <button
                                  type="button"
                                  className="adm-fedit__fieldtoggle"
                                  onClick={() => {
                                    setSelectedPart(null);
                                    setExpandedKey(isOpen ? null : field.key);
                                  }}
                                  aria-expanded={isOpen}
                                >
                                  <span className="adm-fedit__idx">
                                    {String(index + 1).padStart(2, "0")}
                                  </span>
                                  <span className="adm-fedit__fname">
                                    {field.label || "(Untitled)"}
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
                                    disabled={index === activeConfig.fields.length - 1}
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
                                  <label className="adm-navfield">
                                    <span>Field Label</span>
                                    <input
                                      type="text"
                                      className="adm-input"
                                      maxLength={120}
                                      value={field.label}
                                      onChange={(e) =>
                                        updateField(index, { label: e.target.value })
                                      }
                                    />
                                  </label>

                                  {locked ? (
                                    <div className="adm-fstudio__coretype">
                                      <span className="adm-fstudio__coretype-k">Field Type</span>
                                      <span
                                        className="adm-fstudio__coretype-v"
                                        title="Core field type is locked to keep Inbox records and email replies valid"
                                      >
                                        {FIELD_TYPE_LABEL_MAP.get(field.type) ?? field.type} (Core)
                                      </span>
                                    </div>
                                  ) : (
                                    <label className="adm-navfield">
                                      <span>Field Type</span>
                                      <Select
                                        className="adm-input"
                                        aria-label="Field Type"
                                        value={field.type}
                                        options={FIELD_TYPE_OPTIONS}
                                        onChange={(type) => updateField(index, { type })}
                                      />
                                    </label>
                                  )}

                                  {field.type !== "radio" &&
                                    field.type !== "date" &&
                                    field.type !== "file" && (
                                      <label className="adm-navfield">
                                        <span>
                                          {field.type === "checkbox"
                                            ? "Checkbox Label"
                                            : "Placeholder"}
                                        </span>
                                        <input
                                          type="text"
                                          className="adm-input"
                                          maxLength={200}
                                          value={field.placeholder ?? ""}
                                          placeholder={
                                            field.type === "checkbox"
                                              ? "e.g. Yes, I agree"
                                              : "Helper text shown inside input…"
                                          }
                                          onChange={(e) =>
                                            updateField(index, { placeholder: e.target.value })
                                          }
                                        />
                                      </label>
                                    )}

                                  {field.type === "file" && (
                                    <label className="adm-navfield">
                                      <span>Accepted File Types (max 5 MB)</span>
                                      <Select
                                        className="adm-input"
                                        aria-label="Accepted File Types"
                                        value={field.accept || FORM_UPLOAD_ACCEPT_DEFAULT}
                                        options={FILE_ACCEPT_OPTIONS}
                                        onChange={(accept) => updateField(index, { accept })}
                                      />
                                    </label>
                                  )}

                                  <label className="adm-navcheck">
                                    <input
                                      type="checkbox"
                                      checked={field.required}
                                      disabled={locked}
                                      onChange={(e) =>
                                        updateField(index, { required: e.target.checked })
                                      }
                                    />
                                    <span>Required field{locked ? " (core field)" : ""}</span>
                                  </label>

                                  {(field.type === "select" || field.type === "radio") && (
                                    <div className="adm-fedit__ddbox">
                                      {field.type === "select" && (
                                        <div className="adm-fstudio__ddmode">
                                          <span className="adm-fedit__ddtitle">Selection Mode</span>
                                          <div className="adm-fedit__seg" role="radiogroup">
                                            <button
                                              type="button"
                                              role="radio"
                                              aria-checked={!field.multiple}
                                              className={cx(
                                                "adm-fedit__segbtn",
                                                !field.multiple && "is-active",
                                              )}
                                              onClick={() =>
                                                updateField(index, { multiple: false })
                                              }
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
                                          <p className="adm-fedit__ddhint">
                                            {field.multiple
                                              ? "Visitors can check multiple options."
                                              : "Visitors pick one option from the list."}
                                          </p>
                                        </div>
                                      )}

                                      <div className="adm-fedit__optlist">
                                        <span className="adm-fedit__ddtitle">
                                          {field.type === "radio"
                                            ? "Radio Options"
                                            : "Dropdown List Items"}{" "}
                                          ({field.options?.length ?? 0})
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
                                              title="Move up"
                                              disabled={optIdx === 0}
                                              onClick={() => moveDropdownOption(index, optIdx, -1)}
                                            >
                                              ↑
                                            </button>
                                            <button
                                              type="button"
                                              className="adm-navitem__iconbtn"
                                              title="Move down"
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
                                            placeholder="New dropdown option…"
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
                                            + Add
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

                      {activeForm.formCategory === "careers" && (
                        <p className="adm-fedit__note">
                          <strong>Upload Resume (PDF/DOC/DOCX)</strong> is always included
                          automatically on career applications.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Accordion 2: Email & Settings */}
              <div className={cx("adm-fstudio__acc", openSection === "delivery" && "is-open")}>
                <button
                  type="button"
                  className="adm-fstudio__acchead"
                  aria-expanded={openSection === "delivery"}
                  onClick={() =>
                    setOpenSection((prev) => (prev === "delivery" ? null : "delivery"))
                  }
                >
                  <span className="adm-fstudio__acctitle">
                    <span>Email &amp; Settings</span>
                    <span
                      className={cx(
                        "adm-fstudio__maildot",
                        data.mailStatus.configured ? "is-ok" : "is-warn",
                      )}
                      title={data.mailStatus.configured ? "SMTP Active" : "SMTP Off"}
                    />
                  </span>
                  <span className="adm-fstudio__accchev" aria-hidden="true">
                    {openSection === "delivery" ? "▾" : "▸"}
                  </span>
                </button>
                {openSection === "delivery" && (
                  <div className="adm-fstudio__accbody">
                    <div className="adm-fstudio__rbody">
                      {/* Email Routing */}
                      <div className="adm-fstudio__card">
                        <div className="adm-fstudio__cardhead">
                          <strong>Notification Email Routing</strong>
                          <Badge tone={data.mailStatus.configured ? "green" : "amber"}>
                            {data.mailStatus.configured ? "SMTP Active" : "SMTP Off"}
                          </Badge>
                        </div>
                        <p className="adm-fstudio__carddesc">
                          {canRoute
                            ? "Choose which email address(es) receive alerts when this form is submitted."
                            : "These addresses receive alerts when this form is submitted. Only an admin can change them."}
                        </p>

                        {activeConfig.recipientEmails.length > 0 ? (
                          <div className="adm-fedit__chips">
                            {activeConfig.recipientEmails.map((addr) => (
                              <span key={addr} className="adm-fedit__chip">
                                <span>{addr}</span>
                                {canRoute && (
                                  <button
                                    type="button"
                                    aria-label={`Remove ${addr}`}
                                    onClick={() => removeRecipientEmail(addr)}
                                  >
                                    ×
                                  </button>
                                )}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div className="adm-fedit__fallback">
                            {envFallbackRecipients.length > 0 ? (
                              <>
                                Default server email:{" "}
                                <code>{envFallbackRecipients.join(", ")}</code>
                              </>
                            ) : (
                              <>
                                No default recipient set in server <code>.env</code> yet (
                                <code>
                                  {activeForm.inbox === "careers" ? "MAIL_TO_CAREERS" : "MAIL_TO"}
                                </code>
                                ). Submissions always save to the Admin Inbox.
                              </>
                            )}
                          </div>
                        )}

                        {canRoute && (
                          <div className="adm-fedit__emailrow">
                            <input
                              type="email"
                              className="adm-input"
                              placeholder="sales@jamipartners.com"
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
                              + Add
                            </Button>
                          </div>
                        )}
                        {emailError && <small className="adm-error">{emailError}</small>}

                        {!data.mailStatus.configured && data.mailStatus.missing.length > 0 && (
                          <p className="adm-fstudio__smtphint">
                            Missing in server <code>.env</code>:{" "}
                            {data.mailStatus.missing.join(", ")}
                          </p>
                        )}
                      </div>

                      {/* Placement Details */}
                      <div className="adm-fstudio__card">
                        <strong>Form Placement Details</strong>
                        <dl className="adm-fstudio__dl">
                          <dt>Form ID</dt>
                          <dd>
                            <code>{activeForm.id}</code>
                          </dd>
                          <dt>Category</dt>
                          <dd>{getFormCategoryLabel(activeForm.formCategory)}</dd>
                          <dt>Page / Location</dt>
                          <dd>{activeForm.locationLabel}</dd>
                          <dt>Destination Inbox</dt>
                          <dd>
                            <Link href={inboxHref} className="adm-rowlink">
                              {activeForm.inbox === "careers" ? "Job applications" : "Enquiries"} (
                              {activeForm.submissions})
                            </Link>
                          </dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      <MediaPicker
        open={insigniaPickerOpen}
        onClose={() => setInsigniaPickerOpen(false)}
        kind="image"
        replacing
        onPick={(img) => {
          mutateDraft((curr) => ({ ...curr, insigniaUrl: img.src }));
          setInsigniaPickerOpen(false);
        }}
      />
    </div>
  );
}
