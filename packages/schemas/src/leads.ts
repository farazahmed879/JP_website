import { z } from "zod";

/**
 * Form schemas, shared by the site (instant validation) and the API (authoritative validation).
 * Required fields and limits mirror the live site's Contact Form 7 forms.
 */

export const REQUIRED_MESSAGE = "Please fill out this field.";

const required = (max = 400) =>
  z.string().trim().min(1, REQUIRED_MESSAGE).max(max, "This field has a too long input.");
const optional = (max = 400) =>
  z.string().trim().max(max, "This field has a too long input.").optional().or(z.literal(""));
const email = z
  .string()
  .trim()
  .min(1, REQUIRED_MESSAGE)
  .max(254)
  .pipe(z.email("Please enter an email address."));
const phone = required(40).regex(/^\+?[0-9\s().-]{7,}$/, "Please enter a telephone number.");

/** Hidden field that people never see; bots fill it in. Must stay empty. */
export const HONEYPOT_FIELD = "website";
const honeypot = { [HONEYPOT_FIELD]: z.string().max(0).optional() };

/** "Partner With Us For Your Next Big Move" (project enquiry; home block + "Get In Touch" popup). */
export const contactLeadSchema = z.object({
  fullName: required(),
  companyName: optional(),
  email,
  phone,
  message: optional(2000),
  ...honeypot,
});

/** "Partnerships strengthening our offerings". */
export const partnerLeadSchema = z.object({
  fullName: required(),
  companyName: optional(),
  email,
  phone,
  ...honeypot,
});

export const EXPERTISE_OPTIONS = [
  "Software Engineering",
  "Web Development",
  "Mobile Development",
  "AI & Machine Learning",
  "Data Engineering & Analytics",
  "UI/UX & Product Design",
  "Quality Assurance",
  "DevOps & Cloud",
  "Cybersecurity",
  "Infrastructure & System Administration",
  "Business & ERP Consultant",
  "Technical Consulting",
  "Project & Product Management",
  "Business Analysis",
  "Database Administration",
  "Technical Support",
  "Digital Marketing",
  "Sales & Business Development",
  "Customer Success",
  "Content & Technical Writing",
  "Finance, HR & Operations",
] as const;

export const ROLE_OPTIONS = [
  "Architect",
  "Consultant",
  "Specialist",
  "Analyst",
  "Engineer",
  "Developer",
  "Designer",
  "Administrator",
  "Coordinator",
  "Executive",
  "Officer",
  "Manager",
  "Team Lead",
  "Technical Lead",
  "Project Lead",
  "Practice Lead",
  "Director",
  "Principal",
  "Associate",
  "Senior",
  "Mid-Level",
  "Junior",
  "Trainee / Intern",
  "Freelancer",
  "Contractor",
  "Product Owner",
  "Software Developer",
  "Game Developer",
  "Embedded Software Engineer",
  "CRM Developer",
  "ERP Developer",
  "Cloud Architect",
  "Application Architect",
  "Big Data Engineer",
  "Database Developer",
  "Cloud Security Engineer",
  "Cloud Consultant",
  "Technical Project Manager",
  "Agile Coach",
  "Engineering Manager",
] as const;

export const RESUME_ACCEPT = ".pdf,.doc,.docx";
export const RESUME_MAX_BYTES = 5 * 1024 * 1024;
export const RESUME_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

/** "We are Excited that you want to join our team" (the resume file is validated separately). */
export const careerApplicationSchema = z.object({
  fullName: required(),
  email,
  phone,
  location: required(),
  expertise: z.enum(EXPERTISE_OPTIONS, REQUIRED_MESSAGE),
  lastRole: z.enum(ROLE_OPTIONS, REQUIRED_MESSAGE),
  experience: required(40),
  ...honeypot,
});

export type ContactLead = z.infer<typeof contactLeadSchema>;
export type PartnerLead = z.infer<typeof partnerLeadSchema>;
export type CareerApplication = z.infer<typeof careerApplicationSchema>;
