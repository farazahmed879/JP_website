"use client";

import { FORM_LIMITS, partnerLeadSchema } from "@jp/schemas";
import { SubmitButton } from "./SubmitButton";
import { Cf7Form, Field, controlProps, useCf7Form } from "./useCf7Form";

const TEXT = "wpcf7-form-control wpcf7-text";
const REQUIRED_TEXT = `${TEXT} wpcf7-validates-as-required`;

/** "Become A Partner" popup. */
export function PartnerForm() {
  const form = useCf7Form(partnerLeadSchema, { endpoint: "/api/leads/partner" });
  const { errors } = form;

  return (
    <Cf7Form form={form}>
      <div className="row">
        <div className="col-sm-8">
          <h4>Partnerships strengthening our offerings</h4>
        </div>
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
          <Field label="Company Name" name="companyName" error={errors.companyName}>
            <input
              {...controlProps("companyName", "Company Name", errors, TEXT)}
              size={40}
              maxLength={FORM_LIMITS.companyName}
              autoComplete="organization"
              placeholder="Enter your company name"
              type="text"
            />
          </Field>
        </div>
        <div className="col-sm-6">
          <Field label="Email Address" name="email" error={errors.email}>
            <input
              {...controlProps(
                "email",
                "Email Address",
                errors,
                "wpcf7-form-control wpcf7-email wpcf7-validates-as-required wpcf7-text wpcf7-validates-as-email",
                true,
              )}
              size={40}
              maxLength={FORM_LIMITS.email}
              autoComplete="email"
              placeholder="Enter your work email"
              type="email"
            />
          </Field>
          <Field label="Phone Number" name="phone" error={errors.phone}>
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
        <SubmitButton label="Become A Partner" />
      </div>
    </Cf7Form>
  );
}
