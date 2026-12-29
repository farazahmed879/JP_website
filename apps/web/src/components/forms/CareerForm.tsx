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
} from "@jp/schemas";
import { useState, type SelectHTMLAttributes } from "react";
import { usePopups } from "@/components/site/Popups";
import { SubmitButton } from "./SubmitButton";
import { Cf7Form, Field, controlProps, useCf7Form } from "./useCf7Form";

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

/** "Join The Team" popup with resume upload. */
export function CareerForm() {
  const { formSource } = usePopups();
  const form = useCf7Form(careerApplicationSchema, {
    endpoint: "/api/careers/apply",
    multipart: true,
    extraValidate: checkResume,
    getFormSource: () => ({
      formCategory: "careers",
      formName: formSource?.formName ?? "Home Page (Join the team)",
    }),
  });
  const { errors } = form;

  return (
    <Cf7Form form={form} multipart>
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
            placeholder="Enter your email"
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
        <Field label="Current Location (City, Country)" name="location" error={errors.location}>
          <input
            {...controlProps(
              "location",
              "Current Location (City, Country)",
              errors,
              REQUIRED_TEXT,
              true,
            )}
            size={40}
            maxLength={FORM_LIMITS.location}
            autoComplete="address-level2"
            placeholder="Enter your area and city"
            type="text"
          />
        </Field>
      </div>
      <div className="col-sm-6">
        <Field label="Area Of Expertise" name="expertise" error={errors.expertise}>
          <PlaceholderSelect
            {...controlProps("expertise", "Area Of Expertise", errors, SELECT, true)}
            defaultValue=""
          >
            <option value="">Select your expertise</option>
            {EXPERTISE_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </PlaceholderSelect>
        </Field>
        <Field label="Last Role" name="lastRole" error={errors.lastRole}>
          <PlaceholderSelect
            {...controlProps("lastRole", "Last Role", errors, SELECT, true)}
            defaultValue=""
          >
            <option value="">Select your Last Roles</option>
            {ROLE_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </PlaceholderSelect>
        </Field>
        <Field label="Years Of Experience" name="experience" error={errors.experience}>
          <input
            {...controlProps("experience", "Years Of Experience", errors, REQUIRED_TEXT, true)}
            size={40}
            maxLength={FORM_LIMITS.experience}
            placeholder="Enter your years of experience"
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
      <SubmitButton label="Send Resume" />
    </Cf7Form>
  );
}
