"use client";

import {
  EXPERTISE_OPTIONS,
  FORM_LIMITS,
  RESUME_ACCEPT,
  RESUME_MAX_BYTES,
  RESUME_MIME_TYPES,
  REQUIRED_MESSAGE,
  ROLE_OPTIONS,
  careerApplicationSchema,
  resolveFormIdByName,
  type CustomFieldValues,
  type PublicFormConfig,
} from "@jp/schemas";
import { useState, type SelectHTMLAttributes } from "react";
import { usePopups } from "@/components/site/Popups";
import { SubmitButton } from "./SubmitButton";
import { Cf7Form, Field, controlProps, useCf7Form } from "./useCf7Form";
import {
  CustomFormFields,
  MultiSelectDropdown,
  useFormConfig,
  validateCustomFields,
} from "./useFormConfig";

const REQUIRED_TEXT = "wpcf7-form-control wpcf7-text wpcf7-validates-as-required";
const SELECT = "wpcf7-form-control wpcf7-select wpcf7-validates-as-required";

function checkResume(form: HTMLFormElement): Record<string, string> {
  const input = form.elements.namedItem("resume") as HTMLInputElement | null;
  const file = input?.files?.[0];
  if (!file) return { resume: REQUIRED_MESSAGE };
  // Some systems don't report a type; the API checks the file's real contents.
  const okType =
    /\.(pdf|docx?)$/i.test(file.name) &&
    (!file.type || (RESUME_MIME_TYPES as readonly string[]).includes(file.type));
  if (!okType) return { resume: "Please upload a PDF, DOC or DOCX file." };
  if (file.size === 0) return { resume: "This file is empty. Please choose another one." };
  if (file.size > RESUME_MAX_BYTES) return { resume: "This file is too large (5 MB at most)." };
  return {};
}

/** Select that greys its placeholder until a value is chosen (the live site's inline script). */
function PlaceholderSelect({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  const [chosen, setChosen] = useState(false);
  return (
    <select
      {...props}
      className={chosen ? `${className} wpcf7-select-selected` : className}
      onChange={(e) => setChosen(e.target.value !== "")}
      // form.reset() after a successful send clears the value; reset the colour with it.
      ref={(el) => {
        const form = el?.form;
        if (!form) return;
        const onReset = () => setChosen(false);
        form.addEventListener("reset", onReset);
        return () => form.removeEventListener("reset", onReset);
      }}
    />
  );
}

/** "Join the Team" popup with resume upload. */
export function CareerForm({ overrideConfig }: { overrideConfig?: PublicFormConfig } = {}) {
  const { formSource } = usePopups();
  const [customValues, setCustomValues] = useState<CustomFieldValues>({});
  const [expertiseMulti, setExpertiseMulti] = useState<string[]>([]);
  const [lastRoleMulti, setLastRoleMulti] = useState<string[]>([]);

  const formId = resolveFormIdByName(formSource?.formName, "home-join-team");
  const config = useFormConfig(formId, overrideConfig);

  const fieldByKey = new Map(config.fields.map((f) => [f.key, f]));
  const fullNameCfg = fieldByKey.get("fullName");
  const emailCfg = fieldByKey.get("email");
  const phoneCfg = fieldByKey.get("phone");
  const locationCfg = fieldByKey.get("location");
  const expertiseCfg = fieldByKey.get("expertise");
  const lastRoleCfg = fieldByKey.get("lastRole");
  const experienceCfg = fieldByKey.get("experience");
  const customFieldsList = config.fields.filter((f) => !f.builtIn);

  const expertiseOptions =
    expertiseCfg?.options && expertiseCfg.options.length > 0
      ? expertiseCfg.options
      : [...EXPERTISE_OPTIONS];
  const lastRoleOptions =
    lastRoleCfg?.options && lastRoleCfg.options.length > 0
      ? lastRoleCfg.options
      : [...ROLE_OPTIONS];

  const form = useCf7Form(careerApplicationSchema, {
    endpoint: "/api/careers/apply",
    multipart: true,
    extraValidate: (el) => ({
      ...checkResume(el),
      ...validateCustomFields(config.fields, customValues),
    }),
    getCustomFields: () => customValues,
    onReset: () => {
      setCustomValues({});
      setExpertiseMulti([]);
      setLastRoleMulti([]);
    },
    getFormSource: () => ({
      formCategory: "careers",
      formName: formSource?.formName ?? "Home Page (Join the team)",
    }),
  });

  const handleCustomChange = (key: string, value: string | string[]) => {
    setCustomValues((prev) => ({ ...prev, [key]: value }));
    form.clearError(`custom:${key}`);
  };

  const { errors } = form;
  const fullNameLabel = fullNameCfg?.label || "Your Full Name";
  const emailLabel = emailCfg?.label || "Email Address";
  const phoneLabel = phoneCfg?.label || "Phone Number";
  const locationLabel = locationCfg?.label || "Current Location (City, Country)";
  const expertiseLabel = expertiseCfg?.label || "Area of Expertise";
  const lastRoleLabel = lastRoleCfg?.label || "Last Role";
  const experienceLabel = experienceCfg?.label || "Years of Experience";

  return (
    <Cf7Form form={form} multipart>
      <div className="col-sm-6">
        <Field label={fullNameLabel} name="fullName" error={errors.fullName}>
          <input
            {...controlProps("fullName", fullNameLabel, errors, REQUIRED_TEXT, true)}
            size={40}
            maxLength={FORM_LIMITS.fullName}
            autoComplete="name"
            placeholder={fullNameCfg?.placeholder || "Enter your name"}
            type="text"
          />
        </Field>
        <Field label={emailLabel} name="email" error={errors.email}>
          <input
            {...controlProps(
              "email",
              emailLabel,
              errors,
              "wpcf7-form-control wpcf7-email wpcf7-validates-as-required wpcf7-text wpcf7-validates-as-email",
              true,
            )}
            size={40}
            maxLength={FORM_LIMITS.email}
            autoComplete="email"
            placeholder={emailCfg?.placeholder || "Enter your email"}
            type="email"
          />
        </Field>
        <Field label={phoneLabel} name="phone" error={errors.phone}>
          <input
            {...controlProps("phone", phoneLabel, errors, REQUIRED_TEXT, true)}
            size={40}
            maxLength={FORM_LIMITS.phone}
            autoComplete="tel"
            inputMode="tel"
            placeholder={phoneCfg?.placeholder || "Enter your phone number"}
            type="text"
          />
        </Field>
        <Field label={locationLabel} name="location" error={errors.location}>
          <input
            {...controlProps("location", locationLabel, errors, REQUIRED_TEXT, true)}
            size={40}
            maxLength={FORM_LIMITS.location}
            autoComplete="address-level2"
            placeholder={locationCfg?.placeholder || "Enter your area and city"}
            type="text"
          />
        </Field>
      </div>
      <div className="col-sm-6">
        <Field label={expertiseLabel} name="expertise" error={errors.expertise}>
          {expertiseCfg?.multiple ? (
            <MultiSelectDropdown
              name="expertise"
              label={expertiseLabel}
              placeholder={expertiseCfg.placeholder || "Select your expertise"}
              options={expertiseOptions}
              value={expertiseMulti}
              onChange={(next) => {
                setExpertiseMulti(next);
                form.clearError("expertise");
              }}
              invalid={Boolean(errors.expertise)}
              required
              emitHiddenInput
            />
          ) : (
            <PlaceholderSelect
              {...controlProps("expertise", expertiseLabel, errors, SELECT, true)}
              defaultValue=""
            >
              <option value="">{expertiseCfg?.placeholder || "Select your expertise"}</option>
              {expertiseOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </PlaceholderSelect>
          )}
        </Field>
        <Field label={lastRoleLabel} name="lastRole" error={errors.lastRole}>
          {lastRoleCfg?.multiple ? (
            <MultiSelectDropdown
              name="lastRole"
              label={lastRoleLabel}
              placeholder={lastRoleCfg.placeholder || "Select your Last Roles"}
              options={lastRoleOptions}
              value={lastRoleMulti}
              onChange={(next) => {
                setLastRoleMulti(next);
                form.clearError("lastRole");
              }}
              invalid={Boolean(errors.lastRole)}
              required
              emitHiddenInput
            />
          ) : (
            <PlaceholderSelect
              {...controlProps("lastRole", lastRoleLabel, errors, SELECT, true)}
              defaultValue=""
            >
              <option value="">{lastRoleCfg?.placeholder || "Select your Last Roles"}</option>
              {lastRoleOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </PlaceholderSelect>
          )}
        </Field>
        <Field label={experienceLabel} name="experience" error={errors.experience}>
          <input
            {...controlProps("experience", experienceLabel, errors, REQUIRED_TEXT, true)}
            size={40}
            maxLength={FORM_LIMITS.experience}
            placeholder={experienceCfg?.placeholder || "Enter your years of experience"}
            type="text"
          />
        </Field>
        <Field label="Upload Resume" name="resume" error={errors.resume}>
          <input
            {...controlProps(
              "resume",
              "Upload Resume",
              errors,
              "wpcf7-form-control wpcf7-file wpcf7-validates-as-required",
              true,
            )}
            size={40}
            accept={RESUME_ACCEPT}
            type="file"
          />
        </Field>
      </div>
      {customFieldsList.length > 0 && (
        <div className="col-sm-12">
          <div className="jp-custom-fields-grid">
            <CustomFormFields
              fields={config.fields}
              values={customValues}
              onChange={handleCustomChange}
              errors={errors}
            />
          </div>
        </div>
      )}
      <SubmitButton label={config.submitLabel || "Send Resume"} />
    </Cf7Form>
  );
}
