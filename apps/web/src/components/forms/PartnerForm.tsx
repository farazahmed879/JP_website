"use client";

import {
  FORM_LIMITS,
  normalizeSourcePage,
  partnerLeadSchema,
  resolveFormIdByName,
  type CustomFieldValues,
  type PublicFormConfig,
} from "@jp/schemas";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { usePopups } from "@/components/site/Popups";
import { Lines } from "@/components/ui/Lines";
import { SubmitButton } from "./SubmitButton";
import { Cf7Form, Field, controlProps, useCf7Form } from "./useCf7Form";
import {
  CustomFormFields,
  DynamicFieldItem,
  hasDynamicFileField,
  isDynamicFormField,
  useFormConfig,
  validateCustomFields,
} from "./useFormConfig";

const TEXT = "wpcf7-form-control wpcf7-text";
const REQUIRED_TEXT = `${TEXT} wpcf7-validates-as-required`;

/** "Become A Partner" popup. */
export function PartnerForm({ overrideConfig }: { overrideConfig?: PublicFormConfig } = {}) {
  const pathname = usePathname() || "/";
  const { formSource } = usePopups();
  const [customValues, setCustomValues] = useState<CustomFieldValues>({});

  const normalized = normalizeSourcePage(pathname) ?? "/";
  const resolvedFormName =
    formSource?.formName ??
    (normalized === "/clients-and-partners"
      ? "Clients & Partners (Become a partner)"
      : "Home Page (Become a partner)");
  const formId = resolveFormIdByName(resolvedFormName, "home-become-partner");
  const config = useFormConfig(formId, overrideConfig);

  const fieldByKey = new Map(config.fields.map((f) => [f.key, f]));
  const fullNameCfg = fieldByKey.get("fullName");
  const companyCfg = fieldByKey.get("companyName");
  const emailCfg = fieldByKey.get("email");
  const phoneCfg = fieldByKey.get("phone");
  const customFieldsList = config.fields.filter((f) => !f.builtIn);
  const multipart = hasDynamicFileField(config.fields);

  const form = useCf7Form(partnerLeadSchema, {
    endpoint: "/api/leads/partner",
    multipart,
    extraValidate: (el) => validateCustomFields(config.fields, customValues, el),
    getCustomFields: () => customValues,
    onReset: () => setCustomValues({}),
    getFormSource: () => {
      if (formSource?.formName) {
        return { formCategory: "partnership", formName: formSource.formName };
      }
      const path =
        typeof window !== "undefined"
          ? (normalizeSourcePage(window.location.pathname) ?? "/")
          : normalized;
      return {
        formCategory: "partnership",
        formName:
          path === "/clients-and-partners"
            ? "Clients & Partners (Become a partner)"
            : "Home Page (Become a partner)",
      };
    },
  });

  const handleCustomChange = (key: string, value: string | string[]) => {
    setCustomValues((prev) => ({ ...prev, [key]: value }));
    form.clearError(`custom:${key}`);
  };

  const { errors } = form;
  const fullNameLabel = fullNameCfg?.label || "Your Full Name";
  const companyLabel = companyCfg?.label || "Company Name";
  const emailLabel = emailCfg?.label || "Email Address";
  const phoneLabel = phoneCfg?.label || "Phone Number";

  return (
    <Cf7Form form={form} multipart={multipart}>
      <div className="row">
        <div className="col-sm-8" data-fpv-part="heading">
          <h4>
            <Lines text={config.heading || "Partnerships Strengthening Our Offerings"} />
          </h4>
        </div>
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
          {companyCfg &&
            (isDynamicFormField(companyCfg) ? (
              <DynamicFieldItem
                field={companyCfg}
                values={customValues}
                onChange={handleCustomChange}
                errors={errors}
              />
            ) : (
              <Field label={companyLabel} name="companyName" error={errors.companyName}>
                <input
                  {...controlProps("companyName", companyLabel, errors, TEXT)}
                  size={40}
                  maxLength={FORM_LIMITS.companyName}
                  autoComplete="organization"
                  placeholder={companyCfg.placeholder || "Enter your company name"}
                  type="text"
                />
              </Field>
            ))}
        </div>
        <div className="col-sm-6">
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
              placeholder={emailCfg?.placeholder || "Enter your work email"}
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
        <SubmitButton label={config.submitLabel || "Become A Partner"} />
      </div>
    </Cf7Form>
  );
}
