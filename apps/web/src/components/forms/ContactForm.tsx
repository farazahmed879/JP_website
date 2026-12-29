"use client";

import {
  FORM_LIMITS,
  contactLeadSchema,
  contactPageLeadSchema,
  type ContactFormSource,
} from "@jp/schemas";
import { Fragment } from "react";
import { usePopups } from "@/components/site/Popups";
import { SubmitButton } from "./SubmitButton";
import { Cf7Form, Field, controlProps, useCf7Form } from "./useCf7Form";

type ContactFormProps = {
  submitLabel: string;
  /**
   * "block": inside a .row (the "Partner With Us" section). "page": the Contact Us page variant
   * (same, but the message column has .pl-0, the phone field keeps its margin and the company name
   * is required). "popup": columns
   * directly in the form, as on the live popup.
   */
  layout: "block" | "page" | "popup";
};

const TEXT = "wpcf7-form-control wpcf7-text";
const REQUIRED_TEXT = `${TEXT} wpcf7-validates-as-required`;

/** Project enquiry form: the "Partner With Us" block and the "Get In Touch" popup. */
export function ContactForm({ submitLabel, layout }: ContactFormProps) {
  const isPage = layout === "page";
  const { email } = usePopups();
  // The popup already has an email when it was opened from the strategy banner's email box.
  const source: ContactFormSource = layout === "popup" && email ? "banner" : layout;
  const form = useCf7Form(isPage ? contactPageLeadSchema : contactLeadSchema, {
    endpoint: `/api/leads/contact?form=${source}`,
  });
  const companyLabel = isPage ? "Company Name" : "Company Name (Optional)";
  const { errors } = form;
  const inRow = layout !== "popup";
  const Wrap = inRow ? "div" : Fragment;
  const wrapProps = inRow ? { className: "row" } : {};
  const emailClasses = inRow
    ? "wpcf7-form-control wpcf7-email wpcf7-validates-as-required wpcf7-text wpcf7-validates-as-email"
    : REQUIRED_TEXT;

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
            label="Tell Us About The Project (Optional)"
            name="message"
            error={errors.message}
            className="textarea"
          >
            <textarea
              {...controlProps(
                "message",
                "Tell Us About The Project (Optional)",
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
