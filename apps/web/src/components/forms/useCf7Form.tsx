"use client";

import {
  HONEYPOT_FIELD,
  REQUIRED_MESSAGE,
  normalizeSourcePage,
  type CustomFieldValues,
  type FormSourceMeta,
} from "@jp/schemas";
import { useRef, useState, type FocusEvent, type FormEvent, type ReactNode } from "react";
import type { z } from "zod";
import { getSubmissionAttribution, pushLeadDataLayerEvent } from "@/lib/attribution";

/** Form states, named like Contact Form 7's form classes (the theme CSS may target them). */
export type FormStatus = "init" | "submitting" | "invalid" | "sent" | "failed";

const MESSAGES: Record<Exclude<FormStatus, "init" | "submitting">, string> = {
  sent: "Thank you for your message. It has been sent.",
  invalid: "One or more fields have an error. Please check and try again.",
  failed: "There was an error trying to send your message. Please try again later.",
};

type Options = {
  /** API endpoint (forwarded to Express by Next.js). */
  endpoint: string;
  /** Send as multipart/form-data (file uploads) instead of JSON. */
  multipart?: boolean;
  /** Extra client-side checks that the schema cannot express (e.g. file type/size, custom fields). */
  extraValidate?: (form: HTMLFormElement) => Record<string, string>;
  /** Additive form-source metadata (`formCategory`, `formName`) captured at submit time. */
  getFormSource?: () => FormSourceMeta;
  /** Admin-added custom field values to send alongside the core fields. */
  getCustomFields?: () => CustomFieldValues;
  /** Called after a successful submission so controlled custom/multi-select inputs reset cleanly. */
  onReset?: () => void;
};

/**
 * Contact Form 7 behaviour without WordPress: validates with the shared Zod schema, shows the
 * same error tips, posts to the API, and resets on success.
 */
export function useCf7Form(
  schema: z.ZodType,
  { endpoint, multipart, extraValidate, getFormSource, getCustomFields, onReset }: Options,
) {
  const [status, setStatus] = useState<FormStatus>("init");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const attempted = useRef(false);
  /** Fields edited since they were last checked. */
  const edited = useRef(new Set<string>());

  const validate = (form: HTMLFormElement) => {
    const data = new FormData(form);
    const values: Record<string, string> = {};
    for (const [key, value] of data.entries()) {
      if (typeof value === "string" && !key.startsWith("custom:")) values[key] = value;
    }

    const found: Record<string, string> = {};
    const result = schema.safeParse(values);
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (!key || found[key]) continue;
        found[key] = (values[key] ?? "").trim() === "" ? REQUIRED_MESSAGE : issue.message;
      }
    }
    Object.assign(found, extraValidate?.(form));
    return { values, found, data };
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "submitting") return; // no double submits
    const form = e.currentTarget;
    attempted.current = true;
    const { values, found, data } = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setStatus("invalid");
      form.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }

    setStatus("submitting");
    const isCareer = endpoint.includes("/careers/");
    const attribution = isCareer ? undefined : getSubmissionAttribution();
    const rawPath =
      typeof window !== "undefined" && !window.location.pathname.startsWith("/admin")
        ? normalizeSourcePage(window.location.pathname)
        : undefined;
    const sourceMeta = getFormSource?.();
    const formMeta: FormSourceMeta = {
      ...(sourceMeta?.formCategory ? { formCategory: sourceMeta.formCategory } : {}),
      ...(sourceMeta?.formName ? { formName: sourceMeta.formName } : {}),
      ...(rawPath ? { sourcePage: rawPath } : {}),
    };
    const customFields = getCustomFields?.();
    const hasCustomFields = Boolean(customFields && Object.keys(customFields).length > 0);
    if (multipart) {
      // Remove raw custom:* text controls so FormData only sends clean structured customFields JSON + customFile:* files
      for (const k of [...data.keys()]) {
        if (k.startsWith("custom:")) data.delete(k);
      }
      if (hasCustomFields) data.set("customFields", JSON.stringify(customFields));
      if (attribution) data.set("attribution", JSON.stringify(attribution));
      if (formMeta.formCategory) data.set("formCategory", formMeta.formCategory);
      if (formMeta.formName) data.set("formName", formMeta.formName);
      if (formMeta.sourcePage) data.set("sourcePage", formMeta.sourcePage);
    }
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        ...(multipart
          ? { body: data }
          : {
              body: JSON.stringify({
                ...values,
                ...formMeta,
                ...(attribution ? { attribution } : {}),
                ...(hasCustomFields ? { customFields } : {}),
              }),
              headers: { "Content-Type": "application/json" },
            }),
      });
      if (res.ok) {
        if (!isCareer) pushLeadDataLayerEvent(attribution);
        form.reset();
        onReset?.();
        attempted.current = false;
        edited.current.clear();
        setErrors({});
        setStatus("sent");
        return;
      }
      // The API returns field errors in the same shape when its own validation fails.
      const body = (await res.json().catch(() => null)) as {
        error?: { details?: Record<string, string> };
      } | null;
      if (res.status === 400 && body?.error?.details) {
        setErrors(body.error.details);
        setStatus("invalid");
        return;
      }
      setStatus("failed");
    } catch {
      setStatus("failed");
    }
  };

  /** Check one field and leave the others' messages as they are. */
  const checkField = (form: HTMLFormElement, name: string) => {
    edited.current.delete(name);
    const error = validate(form).found[name];
    setErrors(({ [name]: _old, ...others }) => (error ? { ...others, [name]: error } : others));
  };

  /**
   * Like CF7, a field is checked as soon as the user is done with it: on leaving a text field,
   * at once for a list or file. A field showing an error, and every field after the first submit
   * attempt, is re-checked while typing.
   */
  const onChange = (e: FormEvent<HTMLFormElement>) => {
    const field = e.target as HTMLInputElement;
    if (!field.name || field.name === HONEYPOT_FIELD) return;
    if (attempted.current) return setErrors(validate(e.currentTarget).found);
    edited.current.add(field.name);
    if (field.tagName === "SELECT" || field.type === "file" || errors[field.name]) {
      checkField(e.currentTarget, field.name);
    }
  };
  const onBlur = (e: FocusEvent<HTMLFormElement>) => {
    const { name } = e.target as unknown as HTMLInputElement;
    if (name && edited.current.has(name)) checkField(e.currentTarget, name);
  };

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const message = status === "init" || status === "submitting" ? "" : MESSAGES[status];
  return { status, errors, message, onSubmit, onChange, onBlur, clearError };
}

type Cf7FormProps = {
  form: ReturnType<typeof useCf7Form>;
  ariaLabel?: string;
  multipart?: boolean;
  children: ReactNode;
};

/** The wrapper markup Contact Form 7 produced, so the theme's form CSS applies unchanged. */
export function Cf7Form({ form, ariaLabel = "Contact form", multipart, children }: Cf7FormProps) {
  const errorList = Object.values(form.errors);
  return (
    <div className="wpcf7 js" lang="en-US" dir="ltr">
      <div className="screen-reader-response">
        <p role="status" aria-live="polite" aria-atomic="true">
          {form.message}
        </p>
        <ul>
          {errorList.map((msg, i) => (
            <li key={i}>{msg}</li>
          ))}
        </ul>
      </div>
      <form
        className={`wpcf7-form ${form.status}`}
        aria-label={ariaLabel}
        noValidate
        data-status={form.status}
        encType={multipart ? "multipart/form-data" : undefined}
        onSubmit={form.onSubmit}
        onChange={form.onChange}
        onBlur={form.onBlur}
      >
        <fieldset className="hidden-fields-container">
          {/* Honeypot: hidden from people, filled in by bots; the API rejects it. */}
          <input
            type="text"
            name={HONEYPOT_FIELD}
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </fieldset>
        {children}
        <div className="wpcf7-response-output" aria-hidden="true">
          {form.message}
        </div>
      </form>
    </div>
  );
}

type FieldProps = {
  label: string;
  name: string;
  error?: string;
  className?: string;
  children: ReactNode;
};

/** One labelled field: `.field > p (label) + p > span.wpcf7-form-control-wrap > control`. */
export function Field({ label, name, error, className, children }: FieldProps) {
  return (
    <div className={className ? `field ${className}` : "field"}>
      <p>{label}</p>
      <p>
        <span className="wpcf7-form-control-wrap" data-name={name}>
          {children}
          {error && (
            <span className="wpcf7-not-valid-tip" aria-hidden="true">
              {error}
            </span>
          )}
        </span>
      </p>
    </div>
  );
}

/** Classes + ARIA for a control, adding CF7's invalid state. */
export function controlProps(
  name: string,
  label: string,
  errors: Record<string, string>,
  classes: string,
  required = false,
) {
  const invalid = Boolean(errors[name]);
  return {
    name,
    "aria-label": label,
    "aria-required": required || undefined,
    "aria-invalid": invalid,
    className: invalid ? `${classes} wpcf7-not-valid` : classes,
  };
}
