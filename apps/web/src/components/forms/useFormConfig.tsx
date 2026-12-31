"use client";

import {
  REQUIRED_MESSAGE,
  getDefaultFormConfig,
  resolveFormIdByName,
  resolveMainCtaFormName,
  type CustomFieldValues,
  type FormFieldConfig,
  type PublicFormConfig,
} from "@jp/schemas";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Lines } from "@/components/ui/Lines";
import { Field, controlProps } from "./useCf7Form";

const CACHE_TTL_MS = 15_000;
let cachedForms: Record<string, PublicFormConfig> | null = null;
let cachedAt = 0;
let inflight: Promise<Record<string, PublicFormConfig>> | null = null;

function toPublicDefault(formId: string): PublicFormConfig {
  const { recipientEmails: _omit, ...pub } = getDefaultFormConfig(formId);
  return pub;
}

async function fetchPublicFormConfigs(): Promise<Record<string, PublicFormConfig>> {
  const now = Date.now();
  if (cachedForms && now - cachedAt < CACHE_TTL_MS) return cachedForms;
  if (inflight) return inflight;

  inflight = fetch("/api/public/marketing/forms", { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) return cachedForms ?? {};
      const body = (await res.json()) as { forms?: Record<string, PublicFormConfig> };
      cachedForms = body.forms ?? {};
      cachedAt = Date.now();
      return cachedForms;
    })
    .catch(() => cachedForms ?? {})
    .finally(() => {
      inflight = null;
    });

  return inflight;
}

/**
 * Fetches the admin-configured fields & dropdown options for a website form placement,
 * starting synchronously with the canonical defaults so SSR/initial render never flickers.
 */
export function useFormConfig(formId: string, overrideConfig?: PublicFormConfig): PublicFormConfig {
  const [fetched, setFetched] = useState<Record<string, PublicFormConfig> | null>(
    () => cachedForms,
  );

  useEffect(() => {
    if (overrideConfig) return;
    let active = true;
    void fetchPublicFormConfigs().then((map) => {
      if (active) setFetched(map);
    });
    return () => {
      active = false;
    };
  }, [formId, overrideConfig]);

  if (overrideConfig) return overrideConfig;
  return fetched?.[formId] ?? toPublicDefault(formId);
}

/**
 * Renders the saved form heading/subheading from `/api/public/marketing/forms` when customized
 * in Forms Studio, falling back seamlessly to the Page Builder's section copy on SSR/default.
 */
export function LiveFormCopy({
  part,
  fallback,
  fixedFormId,
  multiline = false,
}: {
  part: "heading" | "subheading";
  fallback: string;
  fixedFormId?: string;
  multiline?: boolean;
}) {
  const pathname = usePathname() || "/";
  const formId =
    fixedFormId ?? resolveFormIdByName(resolveMainCtaFormName(pathname), "home-main-cta");
  const [fetched, setFetched] = useState<Record<string, PublicFormConfig> | null>(
    () => cachedForms,
  );

  useEffect(() => {
    let active = true;
    void fetchPublicFormConfigs().then((map) => {
      if (active) setFetched(map);
    });
    return () => {
      active = false;
    };
  }, [formId]);

  const saved = fetched?.[formId]?.[part];
  const text = saved !== undefined && saved.trim() !== "" ? saved : fallback;
  return multiline ? <Lines text={text} /> : <>{text}</>;
}

/** Validate any admin-added custom fields on the client before posting. */
export function validateCustomFields(
  fields: FormFieldConfig[],
  values: CustomFieldValues,
): Record<string, string> {
  const found: Record<string, string> = {};
  for (const field of fields) {
    if (field.builtIn) continue;
    const raw = values[field.key];
    const errorKey = `custom:${field.key}`;
    if (field.type === "select" && field.multiple) {
      const arr = Array.isArray(raw) ? raw.filter((v) => v.trim().length > 0) : [];
      if (field.required && arr.length === 0) found[errorKey] = REQUIRED_MESSAGE;
      continue;
    }
    const str = typeof raw === "string" ? raw.trim() : "";
    if (field.required && !str) {
      found[errorKey] = REQUIRED_MESSAGE;
      continue;
    }
    if (str && field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str)) {
      found[errorKey] = "Please enter a valid email address.";
    }
  }
  return found;
}

type MultiSelectDropdownProps = {
  name: string;
  label: string;
  placeholder?: string;
  options: string[];
  value: string[];
  onChange: (next: string[]) => void;
  invalid?: boolean;
  required?: boolean;
  /** When true, also emits a hidden `<input name={name}>` with comma-joined values for FormData. */
  emitHiddenInput?: boolean;
};

/**
 * Multi-select dropdown styled to blend seamlessly with the site's Contact Form 7 selects.
 * Lets visitors check one or multiple options, displays selected pills, and supports Escape / click-outside.
 */
export function MultiSelectDropdown({
  name,
  label,
  placeholder = "Select options",
  options,
  value,
  onChange,
  invalid = false,
  required = false,
  emitHiddenInput = false,
}: MultiSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const toggle = (opt: string) => {
    if (value.includes(opt)) onChange(value.filter((v) => v !== opt));
    else onChange([...value, opt]);
  };

  const summaryText =
    value.length === 0
      ? placeholder
      : value.length <= 2
        ? value.join(", ")
        : `${value.slice(0, 2).join(", ")} +${value.length - 2} more`;

  return (
    <span ref={rootRef} className={open ? "jp-ms is-open" : "jp-ms"}>
      {emitHiddenInput && <input type="hidden" name={name} value={value.join(", ")} />}
      <button
        type="button"
        role="combobox"
        className={`wpcf7-form-control wpcf7-select jp-ms-trigger${value.length > 0 ? " wpcf7-select-selected" : ""}${invalid ? " wpcf7-not-valid" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={label}
        aria-required={required || undefined}
        aria-invalid={invalid}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="jp-ms-trigger__text">{summaryText}</span>
        <span className="jp-ms-trigger__caret" aria-hidden="true">
          ▾
        </span>
      </button>

      {value.length > 0 && (
        <span className="jp-ms-pills" aria-label={`Selected ${label}`}>
          {value.map((item) => (
            <span key={item} className="jp-ms-pill">
              <span>{item}</span>
              <button
                type="button"
                className="jp-ms-pill__x"
                aria-label={`Remove ${item}`}
                onClick={() => toggle(item)}
              >
                ×
              </button>
            </span>
          ))}
        </span>
      )}

      {open && (
        <span id={listId} className="jp-ms-menu" role="listbox" aria-multiselectable="true">
          <span className="jp-ms-menu__head">
            <span>{value.length === 0 ? "Select one or more" : `${value.length} selected`}</span>
            {value.length > 0 && (
              <button type="button" className="jp-ms-clear" onClick={() => onChange([])}>
                Clear
              </button>
            )}
          </span>
          <span className="jp-ms-menu__list">
            {options.length === 0 ? (
              <span className="jp-ms-empty">No options configured</span>
            ) : (
              options.map((opt) => {
                const checked = value.includes(opt);
                return (
                  <label key={opt} className={checked ? "jp-ms-opt is-checked" : "jp-ms-opt"}>
                    <input type="checkbox" checked={checked} onChange={() => toggle(opt)} />
                    <span>{opt}</span>
                  </label>
                );
              })
            )}
          </span>
        </span>
      )}
    </span>
  );
}

const TEXT_CLS = "wpcf7-form-control wpcf7-text";
const SELECT_CLS = "wpcf7-form-control wpcf7-select";

type CustomFormFieldsProps = {
  fields: FormFieldConfig[];
  values: CustomFieldValues;
  onChange: (key: string, value: string | string[]) => void;
  errors: Record<string, string>;
};

/** Renders all admin-added custom fields (text, email, tel, textarea, single/multi dropdowns). */
export function CustomFormFields({ fields, values, onChange, errors }: CustomFormFieldsProps) {
  const custom = fields.filter((f) => !f.builtIn);
  if (custom.length === 0) return null;

  return (
    <>
      {custom.map((field) => {
        const name = `custom:${field.key}`;
        const err = errors[name];
        const raw = values[field.key];
        const strVal = typeof raw === "string" ? raw : "";
        const arrVal = Array.isArray(raw) ? raw : [];
        const baseCls = field.required ? `${TEXT_CLS} wpcf7-validates-as-required` : TEXT_CLS;

        if (field.type === "textarea") {
          return (
            <Field key={field.key} label={field.label} name={name} error={err}>
              <textarea
                {...controlProps(
                  name,
                  field.label,
                  errors,
                  "wpcf7-form-control wpcf7-textarea jp-custom-textarea",
                  field.required,
                )}
                rows={4}
                maxLength={2000}
                placeholder={field.placeholder || ""}
                value={strVal}
                onChange={(e) => onChange(field.key, e.target.value)}
              />
            </Field>
          );
        }

        if (field.type === "select") {
          const opts = field.options ?? [];
          if (field.multiple) {
            return (
              <Field key={field.key} label={field.label} name={name} error={err}>
                <MultiSelectDropdown
                  name={name}
                  label={field.label}
                  placeholder={field.placeholder || `Select ${field.label}`}
                  options={opts}
                  value={arrVal}
                  onChange={(next) => onChange(field.key, next)}
                  invalid={Boolean(err)}
                  required={field.required}
                />
              </Field>
            );
          }

          return (
            <Field key={field.key} label={field.label} name={name} error={err}>
              <select
                {...controlProps(
                  name,
                  field.label,
                  errors,
                  `${SELECT_CLS}${strVal ? " wpcf7-select-selected" : ""}`,
                  field.required,
                )}
                value={strVal}
                onChange={(e) => onChange(field.key, e.target.value)}
              >
                <option value="">{field.placeholder || `Select ${field.label}`}</option>
                {opts.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </Field>
          );
        }

        return (
          <Field key={field.key} label={field.label} name={name} error={err}>
            <input
              {...controlProps(name, field.label, errors, baseCls, field.required)}
              type={field.type === "tel" ? "tel" : field.type === "email" ? "email" : "text"}
              inputMode={field.type === "tel" ? "tel" : undefined}
              maxLength={2000}
              placeholder={field.placeholder || ""}
              value={strVal}
              onChange={(e) => onChange(field.key, e.target.value)}
            />
          </Field>
        );
      })}
    </>
  );
}
