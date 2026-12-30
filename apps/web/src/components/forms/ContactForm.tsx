"use client";

import {
  type ComponentStylesMap,
  FORM_LIMITS,
  contactLeadSchema,
  contactPageLeadSchema,
  resolveMainCtaFormName,
} from "@jp/schemas";
import { Fragment } from "react";
import { inspectable } from "@/components/sections/componentStyle";
import { Icon } from "@/components/ui/Icon";
import { usePopups } from "@/components/site/Popups";
import { SubmitButton } from "./SubmitButton";
import { Cf7Form, Field, controlProps, useCf7Form } from "./useCf7Form";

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
};

const TEXT = "wpcf7-form-control wpcf7-text";
const REQUIRED_TEXT = `${TEXT} wpcf7-validates-as-required`;

/** Project enquiry form: the "Partner with Us" block, Contact Us page, and "Get in Touch" popup. */
export function ContactForm({
  submitLabel,
  layout,
  componentStyles,
  preview = false,
}: ContactFormProps) {
  const isPage = layout === "page";
  const { email, formSource } = usePopups();
  const form = useCf7Form(isPage ? contactPageLeadSchema : contactLeadSchema, {
    endpoint: isPage ? "/api/leads/contact?form=page" : "/api/leads/contact",
    getFormSource: () => {
      if (layout === "page") {
        return { formCategory: "general_enquiry", formName: "Contact Us Form (Main CTA)" };
      }
      if (layout === "block") {
        const path = typeof window !== "undefined" ? window.location.pathname : "/";
        return { formCategory: "general_enquiry", formName: resolveMainCtaFormName(path) };
      }
      return {
        formCategory: formSource?.formCategory ?? "general_enquiry",
        formName: formSource?.formName ?? "Header (Get in Touch Form)",
      };
    },
  });
  const companyLabel = isPage ? "Company Name" : "Company Name (Optional)";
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
      <Cf7Form form={form}>
        {!fieldsGrid.omit && (
          <div {...fieldsGrid.props}>
            <div className="jp-botform-col jp-botform-col--inputs">
              <Field label="Your Full Name" name="fullName" error={errors.fullName}>
                <input
                  {...controlProps("fullName", "Your Full Name", errors, REQUIRED_TEXT, true)}
                  size={40}
                  maxLength={FORM_LIMITS.fullName}
                  autoComplete="name"
                  placeholder="Enter your name"
                  type="text"
                />
              </Field>
              <Field label={companyLabel} name="companyName" error={errors.companyName}>
                <input
                  {...controlProps("companyName", companyLabel, errors, TEXT, false)}
                  size={40}
                  maxLength={FORM_LIMITS.companyName}
                  autoComplete="organization"
                  placeholder="Enter your company name"
                  type="text"
                />
              </Field>
              <Field label="Email Address" name="email" error={errors.email}>
                <input
                  {...controlProps("email", "Email Address", errors, emailClasses, true)}
                  size={40}
                  maxLength={FORM_LIMITS.email}
                  autoComplete="email"
                  placeholder="Enter your work email"
                  type="email"
                />
              </Field>
              <Field label="Phone Number" name="phone" error={errors.phone} className="mb-0">
                <input
                  {...controlProps("phone", "Phone Number", errors, REQUIRED_TEXT, true)}
                  size={40}
                  maxLength={FORM_LIMITS.phone}
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="Enter your phone number"
                  type="text"
                />
              </Field>
            </div>
            <div className="jp-botform-col jp-botform-col--message">
              <Field
                label="Tell Us About the Project (Optional)"
                name="message"
                error={errors.message}
                className="textarea"
              >
                <textarea
                  {...controlProps(
                    "message",
                    "Tell Us About the Project (Optional)",
                    errors,
                    "wpcf7-form-control wpcf7-textarea",
                  )}
                  cols={40}
                  rows={10}
                  maxLength={FORM_LIMITS.message}
                  placeholder="Briefly describe your project with us.."
                />
              </Field>
            </div>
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
                    value={submitLabel}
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
    <Cf7Form form={form}>
      <Wrap {...wrapProps}>
        <div className="col-sm-6">
          <Field label="Your Full Name" name="fullName" error={errors.fullName}>
            <input
              {...controlProps("fullName", "Your Full Name", errors, REQUIRED_TEXT, true)}
              size={40}
              maxLength={FORM_LIMITS.fullName}
              autoComplete="name"
              placeholder="Enter your name"
              type="text"
            />
          </Field>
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
              placeholder="Enter your company name"
              type="text"
            />
          </Field>
          <Field label="Email Address" name="email" error={errors.email}>
            <input
              {...controlProps("email", "Email Address", errors, emailClasses, true)}
              size={40}
              maxLength={FORM_LIMITS.email}
              autoComplete="email"
              placeholder="Enter your work email"
              defaultValue={layout === "popup" ? email : undefined}
              type="email"
            />
          </Field>
          <Field
            label="Phone Number"
            name="phone"
            error={errors.phone}
            className={layout === "page" ? undefined : "mb-0"}
          >
            <input
              {...controlProps("phone", "Phone Number", errors, REQUIRED_TEXT, true)}
              size={40}
              maxLength={FORM_LIMITS.phone}
              autoComplete="tel"
              inputMode="tel"
              placeholder="Enter your phone number"
              type="text"
            />
          </Field>
        </div>
        <div className={layout === "page" ? "col-sm-6 pl-0" : "col-sm-6"}>
          <Field
            label="Tell Us About the Project (Optional)"
            name="message"
            error={errors.message}
            className="textarea"
          >
            <textarea
              {...controlProps(
                "message",
                "Tell Us About the Project (Optional)",
                errors,
                "wpcf7-form-control wpcf7-textarea",
              )}
              cols={40}
              rows={10}
              maxLength={FORM_LIMITS.message}
              placeholder="Briefly describe your project with us.."
            />
          </Field>
        </div>
        <SubmitButton label={submitLabel} />
      </Wrap>
    </Cf7Form>
  );
}
