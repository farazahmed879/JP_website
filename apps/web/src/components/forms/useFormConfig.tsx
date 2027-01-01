"use client";

import {
  FORM_UPLOAD_ACCEPT_DEFAULT,
  FORM_UPLOAD_MAX_BYTES,
  REQUIRED_MESSAGE,
  getDefaultFormConfig,
  resolveFormIdByName,
  resolveMainCtaFormName,
  type ComponentStylesMap,
  type CustomFieldValues,
  type FormFieldConfig,
  type ImageAsset,
  type PublicFormConfig,
} from "@jp/schemas";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { InspectableImg } from "@/components/sections/InspectableImg";
import { Lines } from "@/components/ui/Lines";
import { Select } from "@/components/ui/Select";
import { Field, controlProps } from "./useCf7Form";

const CACHE_TTL_MS = 15_000;
let cachedForms: Record<string, PublicFormConfig> | null = null;
let cachedAt = 0;
let inflight: Promise<Record<string, PublicFormConfig>> | null = null;

/** The default fields only: the heading, intro and button text come from the page itself. */
function toPublicDefault(formId: string): PublicFormConfig {
  return { formId, fields: getDefaultFormConfig(formId).fields };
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

/**
 * Renders the saved Main CTA insignia image when customized in Forms Studio, falling back
 * cleanly to the Page Builder section's `image` asset on SSR/default.
 */
export function LiveFormInsignia({
  fallbackImage,
  componentStyles,
  preview = false,
}: {
  fallbackImage: ImageAsset;
  componentStyles?: ComponentStylesMap;
  preview?: boolean;
}) {
  const pathname = usePathname() || "/";
  const formId = resolveFormIdByName(resolveMainCtaFormName(pathname), "home-main-cta");
  const [fetched, setFetched] = useState<Record<string, PublicFormConfig> | null>(
    () => cachedForms,
  );

  useEffect(() => {
    if (preview) return;
    let active = true;
    void fetchPublicFormConfigs().then((map) => {
      if (active) setFetched(map);
    });
    return () => {
      active = false;
    };
  }, [formId, preview]);

  const overrideSrc = !preview ? fetched?.[formId]?.insigniaUrl?.trim() : undefined;
  const effectiveImage: ImageAsset = overrideSrc
    ? { ...fallbackImage, src: overrideSrc }
    : fallbackImage;

  return (
    <InspectableImg
      image={effectiveImage}
      alt=""
      componentStyles={componentStyles}
      objectId="image"
      label="Insignia"
      preview={preview}
    />
  );
}

const BUILT_IN_DEFAULT_TYPES: Record<string, string> = {
  fullName: "text",
  companyName: "text",
  email: "email",
  phone: "tel",
  message: "textarea",
  location: "text",
  expertise: "select",
  lastRole: "select",
  experience: "text",
};

/** Returns true if a form field is rendered as a dynamic custom field (including re-typed optional built-ins). */
export function isDynamicFormField(field: FormFieldConfig): boolean {
  if (!field.builtIn) return true;
  const defaultType = BUILT_IN_DEFAULT_TYPES[field.key];
  return Boolean(defaultType && field.type !== defaultType);
}

/** Returns true if any active field on the form uses `type === "file"` (requiring multipart/form-data). */
export function hasDynamicFileField(fields: FormFieldConfig[]): boolean {
  return fields.some((f) => f.type === "file" && isDynamicFormField(f));
}

/** Validate any admin-added custom fields (and re-typed optional built-in fields) on the client before posting. */
export function validateCustomFields(
  fields: FormFieldConfig[],
  values: CustomFieldValues,
  formEl?: HTMLFormElement,
): Record<string, string> {
  const found: Record<string, string> = {};
  for (const field of fields) {
    if (!isDynamicFormField(field)) continue;
    const raw = values[field.key];
    const errorKey = `custom:${field.key}`;

    if (field.type === "file") {
      const input = formEl?.elements.namedItem(
        `customFile:${field.key}`,
      ) as HTMLInputElement | null;
      const file = input?.files?.[0];
      if (!file) {
        if (field.required) found[errorKey] = REQUIRED_MESSAGE;
        continue;
      }
      if (file.size === 0) {
        found[errorKey] = "This file is empty. Please choose another one.";
        continue;
      }
      if (file.size > FORM_UPLOAD_MAX_BYTES) {
        found[errorKey] = "This file is too large (5 MB at most).";
        continue;
      }
      continue;
    }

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
      continue;
    }
    if (str && field.type === "url" && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#].*)?$/i.test(str)) {
      found[errorKey] = "Please enter a valid website URL.";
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

/** Our dropdown for choosing several options; the values are kept by the form. */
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
  return (
    <>
      {emitHiddenInput && <input type="hidden" name={name} value={value.join(", ")} />}
      <Select
        value={value}
        options={options.map((o) => ({ value: o, label: o }))}
        onChange={(opt) =>
          onChange(options.filter((o) => (o === opt ? !value.includes(o) : value.includes(o))))
        }
        placeholder={placeholder}
        anchor=".field"
        className={invalid ? `${SELECT_CLS} wpcf7-not-valid` : SELECT_CLS}
        aria-label={label}
        aria-required={required || undefined}
        aria-invalid={invalid}
      />
    </>
  );
}

const TEXT_CLS = "wpcf7-form-control wpcf7-text";
const SELECT_CLS = "wpcf7-form-control";

type CustomFormFieldsProps = {
  fields: FormFieldConfig[];
  values: CustomFieldValues;
  onChange: (key: string, value: string | string[]) => void;
  errors: Record<string, string>;
};

/** Renders one dynamic field of any supported form field type. */
export function DynamicFieldItem({
  field,
  values,
  onChange,
  errors,
  className,
}: {
  field: FormFieldConfig;
  values: CustomFieldValues;
  onChange: (key: string, value: string | string[]) => void;
  errors: Record<string, string>;
  className?: string;
}) {
  const name = `custom:${field.key}`;
  const err = errors[name];
  const raw = values[field.key];
  const strVal = typeof raw === "string" ? raw : "";
  const arrVal = Array.isArray(raw) ? raw : [];
  const baseCls = field.required ? `${TEXT_CLS} wpcf7-validates-as-required` : TEXT_CLS;

  if (field.type === "textarea") {
    return (
      <Field label={field.label} name={name} error={err} className={className}>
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
        <Field label={field.label} name={name} error={err} className={className}>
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
      <Field label={field.label} name={name} error={err} className={className}>
        <Select
          value={strVal}
          options={opts.map((o) => ({ value: o, label: o }))}
          onChange={(next) => onChange(field.key, next)}
          placeholder={field.placeholder || `Select ${field.label}`}
          anchor=".field"
          className={err ? `${SELECT_CLS} wpcf7-not-valid` : SELECT_CLS}
          aria-label={field.label}
          aria-required={field.required || undefined}
          aria-invalid={Boolean(err)}
        />
      </Field>
    );
  }

  if (field.type === "radio") {
    const opts = field.options ?? [];
    return (
      <Field label={field.label} name={name} error={err} className={className}>
        <span className="jp-radio-group" role="radiogroup" aria-label={field.label}>
          {opts.map((opt) => (
            <label key={opt} className="jp-radio-opt">
              <input
                type="radio"
                name={name}
                value={opt}
                checked={strVal === opt}
                onChange={() => onChange(field.key, opt)}
              />
              <span>{opt}</span>
            </label>
          ))}
        </span>
      </Field>
    );
  }

  if (field.type === "checkbox") {
    const checked = strVal === "Yes";
    return (
      <Field label={field.label} name={name} error={err} className={className}>
        <label className="jp-check-opt">
          <input
            type="checkbox"
            name={name}
            checked={checked}
            aria-invalid={Boolean(err)}
            onChange={(e) => onChange(field.key, e.target.checked ? "Yes" : "")}
          />
          <span>{field.placeholder || "Yes"}</span>
        </label>
      </Field>
    );
  }

  if (field.type === "file") {
    const fileName = `customFile:${field.key}`;
    return (
      <Field label={field.label} name={name} error={err} className={className}>
        <input
          {...controlProps(
            fileName,
            field.label,
            errors,
            `wpcf7-form-control wpcf7-file${field.required ? " wpcf7-validates-as-required" : ""}`,
            field.required,
          )}
          accept={field.accept || FORM_UPLOAD_ACCEPT_DEFAULT}
          type="file"
          onChange={(e) => onChange(field.key, e.target.files?.[0]?.name ?? "")}
        />
      </Field>
    );
  }

  const inputType =
    field.type === "tel"
      ? "tel"
      : field.type === "email"
        ? "email"
        : field.type === "number"
          ? "number"
          : field.type === "url"
            ? "url"
            : field.type === "date"
              ? "date"
              : "text";

  return (
    <Field label={field.label} name={name} error={err} className={className}>
      <input
        {...controlProps(name, field.label, errors, baseCls, field.required)}
        type={inputType}
        inputMode={field.type === "tel" ? "tel" : field.type === "number" ? "decimal" : undefined}
        maxLength={field.type === "date" || field.type === "number" ? undefined : 2000}
        placeholder={field.placeholder || ""}
        value={strVal}
        onChange={(e) => onChange(field.key, e.target.value)}
      />
    </Field>
  );
}

/** Renders all admin-added custom fields (all 11 supported form field types). */
export function CustomFormFields({ fields, values, onChange, errors }: CustomFormFieldsProps) {
  const custom = fields.filter((f) => !f.builtIn);
  if (custom.length === 0) return null;

  return (
    <>
      {custom.map((field) => (
        <DynamicFieldItem
          key={field.key}
          field={field}
          values={values}
          onChange={onChange}
          errors={errors}
        />
      ))}
    </>
  );
}
