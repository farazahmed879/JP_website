"use client";

import {
  type ComponentStylesMap,
  type CustomFieldValues,
  type PublicFormConfig,
  FORM_LIMITS,
  contactLeadSchema,
  contactPageLeadSchema,
  resolveFormIdByName,
  resolveMainCtaFormName,
} from "@jp/schemas";
import { usePathname } from "next/navigation";
import { Fragment, useState } from "react";
import { inspectable } from "@/components/sections/componentStyle";
import { Icon } from "@/components/ui/Icon";
import { usePopups } from "@/components/site/Popups";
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

type ContactFormProps = {
  submitLabel: string;
  /**
   * "block": the 2-column "Partner with Us" section form (left inputs + right project message,
   * with the Submit button flush-left below the fields container).
   * "page": the Contact Us page variant (same fields, company name required).
   * "popup": columns directly in the form, as on the live popup.
   */
  layout: "block" | "page" | "popup";
  componentStyles?: ComponentStylesMap;
  preview?: boolean;
  /** Live draft override used inside the Admin Forms Studio preview canvas. */
  overrideConfig?: PublicFormConfig;
};

const TEXT = "wpcf7-form-control wpcf7-text";
const REQUIRED_TEXT = `${TEXT} wpcf7-validates-as-required`;

/** Project enquiry form: the "Partner with Us" block, Contact Us page, and "Get in Touch" popup. */
export function ContactForm({
  submitLabel,
  layout,
  componentStyles,
  preview = false,
  overrideConfig,
}: ContactFormProps) {
  const isPage = layout === "page";
  const pathname = usePathname() || "/";
  const { email, formSource } = usePopups();
  const [customValues, setCustomValues] = useState<CustomFieldValues>({});

  const resolvedFormName =
    layout === "page"
      ? "Contact Us Form (Main CTA)"
      : layout === "block"
        ? resolveMainCtaFormName(pathname)
        : (formSource?.formName ?? "Header (Get in Touch Form)");
  const fallbackFormId =
    layout === "page"
      ? "contact-main-cta"
      : layout === "block"
        ? "home-main-cta"
        : "header-get-in-touch";
  const formId = resolveFormIdByName(resolvedFormName, fallbackFormId);
  const config = useFormConfig(formId, overrideConfig);

  const fieldByKey = new Map(config.fields.map((f) => [f.key, f]));
  const fullNameCfg = fieldByKey.get("fullName");
  const companyCfg = fieldByKey.get("companyName");
  const emailCfg = fieldByKey.get("email");
  const phoneCfg = fieldByKey.get("phone");
  const messageCfg = fieldByKey.get("message");
  const showCompany = isPage || Boolean(companyCfg);
  const showMessage = Boolean(messageCfg);
  const customFieldsList = config.fields.filter((f) => !f.builtIn);
  const effectiveSubmitLabel = config.submitLabel || submitLabel;
  const multipart = hasDynamicFileField(config.fields);

  const form = useCf7Form(isPage ? contactPageLeadSchema : contactLeadSchema, {
    endpoint: isPage ? "/api/leads/contact?form=page" : "/api/leads/contact",
    multipart,
    extraValidate: (el) => validateCustomFields(config.fields, customValues, el),
    getCustomFields: () => customValues,
    onReset: () => setCustomValues({}),
    getFormSource: () => {
      if (layout === "page") {
        return { formCategory: "general_enquiry", formName: "Contact Us Form (Main CTA)" };
      }
      if (layout === "block") {
        const path = typeof window !== "undefined" ? window.location.pathname : pathname;
        return { formCategory: "general_enquiry", formName: resolveMainCtaFormName(path) };
      }
      return {
        formCategory: formSource?.formCategory ?? "general_enquiry",
        formName: formSource?.formName ?? "Header (Get in Touch Form)",
      };
    },
  });

  const handleCustomChange = (key: string, value: string | string[]) => {
    setCustomValues((prev) => ({ ...prev, [key]: value }));
    form.clearError(`custom:${key}`);
  };

  const fullNameLabel = fullNameCfg?.label || "Your Full Name";
  const companyLabel = companyCfg?.label || (isPage ? "Company Name" : "Company Name (Optional)");
  const emailLabel = emailCfg?.label || "Email Address";
  const phoneLabel = phoneCfg?.label || "Phone Number";
  const messageLabel = messageCfg?.label || "Tell Us About the Project (Optional)";

  const { errors } = form;
  const inRow = layout !== "popup";
  const emailClasses = inRow
    ? "wpcf7-form-control wpcf7-email wpcf7-validates-as-required wpcf7-text wpcf7-validates-as-email"
    : REQUIRED_TEXT;

  if (layout === "block") {
    const fieldsGrid = inspectable(componentStyles, "form-fields", "Form Fields (2 Col)", preview, {
      className: "jp-botform-grid",
    });
    const submitRow = inspectable(componentStyles, "form-submit", "Submit Button", preview, {
      className: "jp-botform-submit",
    });

    return (
      <Cf7Form form={form} multipart={multipart}>
        {!fieldsGrid.omit && (
          <div {...fieldsGrid.props}>
            <div className="jp-botform-col jp-botform-col--inputs">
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
              {showCompany &&
                (companyCfg && isDynamicFormField(companyCfg) ? (
                  <DynamicFieldItem
                    field={companyCfg}
                    values={customValues}
                    onChange={handleCustomChange}
                    errors={errors}
                  />
                ) : (
                  <Field label={companyLabel} name="companyName" error={errors.companyName}>
                    <input
                      {...controlProps("companyName", companyLabel, errors, TEXT, false)}
                      size={40}
                      maxLength={FORM_LIMITS.companyName}
                      autoComplete="organization"
                      placeholder={companyCfg?.placeholder || "Enter your company name"}
                      type="text"
                    />
                  </Field>
                ))}
              <Field label={emailLabel} name="email" error={errors.email}>
                <input
                  {...controlProps("email", emailLabel, errors, emailClasses, true)}
                  size={40}
                  maxLength={FORM_LIMITS.email}
                  autoComplete="email"
                  placeholder={emailCfg?.placeholder || "Enter your work email"}
                  type="email"
                />
              </Field>
              <Field
                label={phoneLabel}
                name="phone"
                error={errors.phone}
                className={customFieldsList.length === 0 ? "mb-0" : undefined}
              >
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
            {(showMessage || customFieldsList.length > 0) && (
              <div className="jp-botform-col jp-botform-col--message">
                {showMessage &&
                  (messageCfg && isDynamicFormField(messageCfg) ? (
                    <DynamicFieldItem
                      field={messageCfg}
                      values={customValues}
                      onChange={handleCustomChange}
                      errors={errors}
                    />
                  ) : (
                    <Field
                      label={messageLabel}
                      name="message"
                      error={errors.message}
                      className="textarea"
                    >
                      <textarea
                        {...controlProps(
                          "message",
                          messageLabel,
                          errors,
                          "wpcf7-form-control wpcf7-textarea",
                        )}
                        cols={40}
                        rows={10}
                        maxLength={FORM_LIMITS.message}
                        placeholder={
                          messageCfg?.placeholder || "Briefly describe your project with us.."
                        }
                      />
                    </Field>
                  ))}
                {customFieldsList.length > 0 && (
                  <div className="jp-custom-fields-stack">
                    <CustomFormFields
                      fields={config.fields}
                      values={customValues}
                      onChange={handleCustomChange}
                      errors={errors}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        {!submitRow.omit && (
          <div {...submitRow.props}>
            <div className="submit">
              <p>
                <span className="iconBtn">
                  <input
                    className="wpcf7-form-control wpcf7-submit has-spinner"
                    type="submit"
                    value={effectiveSubmitLabel}
                  />
                  <span className="wpcf7-spinner" aria-hidden="true" />
                  <Icon name="arrow-right" />
                </span>
              </p>
            </div>
          </div>
        )}
      </Cf7Form>
    );
  }

  const Wrap = inRow ? "div" : Fragment;
  const wrapProps = inRow ? { className: "row" } : {};

  return (
    <Cf7Form form={form} multipart={multipart}>
      <Wrap {...wrapProps}>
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
          {showCompany &&
            (!isPage && companyCfg && isDynamicFormField(companyCfg) ? (
              <DynamicFieldItem
                field={companyCfg}
                values={customValues}
                onChange={handleCustomChange}
                errors={errors}
              />
            ) : (
              <Field label={companyLabel} name="companyName" error={errors.companyName}>
                <input
                  {...controlProps(
                    "companyName",
                    companyLabel,
                    errors,
                    isPage ? REQUIRED_TEXT : TEXT,
                    isPage,
                  )}
                  size={40}
                  maxLength={FORM_LIMITS.companyName}
                  autoComplete="organization"
                  placeholder={companyCfg?.placeholder || "Enter your company name"}
                  type="text"
                />
              </Field>
            ))}
          <Field label={emailLabel} name="email" error={errors.email}>
            <input
              {...controlProps("email", emailLabel, errors, emailClasses, true)}
              size={40}
              maxLength={FORM_LIMITS.email}
              autoComplete="email"
              placeholder={emailCfg?.placeholder || "Enter your work email"}
              defaultValue={layout === "popup" ? email : undefined}
              type="email"
            />
          </Field>
          <Field
            label={phoneLabel}
            name="phone"
            error={errors.phone}
            className={layout === "page" ? undefined : "mb-0"}
          >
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
        <div className={layout === "page" ? "col-sm-6 pl-0" : "col-sm-6"}>
          {showMessage &&
            (messageCfg && isDynamicFormField(messageCfg) ? (
              <DynamicFieldItem
                field={messageCfg}
                values={customValues}
                onChange={handleCustomChange}
                errors={errors}
              />
            ) : (
              <Field
                label={messageLabel}
                name="message"
                error={errors.message}
                className="textarea"
              >
                <textarea
                  {...controlProps(
                    "message",
                    messageLabel,
                    errors,
                    "wpcf7-form-control wpcf7-textarea",
                  )}
                  cols={40}
                  rows={10}
                  maxLength={FORM_LIMITS.message}
                  placeholder={messageCfg?.placeholder || "Briefly describe your project with us.."}
                />
              </Field>
            ))}
          {customFieldsList.length > 0 && (
            <div className="jp-custom-fields-stack">
              <CustomFormFields
                fields={config.fields}
                values={customValues}
                onChange={handleCustomChange}
                errors={errors}
              />
            </div>
          )}
        </div>
        <SubmitButton label={effectiveSubmitLabel} />
      </Wrap>
    </Cf7Form>
  );
}
