import { z } from "zod";

/** Fields mirror the live site's Contact Form 7 forms (limits match its maxlength="400"). */
const fullName = z.string().trim().min(2, "Please enter your name").max(400);
const email = z.email("Please enter a valid email address").trim().max(254);
const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9\s()-]{7,20}$/, "Please enter a valid phone number");

/** "Partner With Us For Your Next Big Move" (general / project enquiry). */
export const contactLeadSchema = z.object({
  fullName,
  companyName: z.string().trim().max(400).optional().or(z.literal("")),
  email,
  phone,
  message: z.string().trim().max(4000).optional().or(z.literal("")),
});

/** "Partnerships strengthening our offerings". */
export const partnerLeadSchema = z.object({
  fullName,
  companyName: z.string().trim().min(2, "Please enter your company name").max(400),
  email,
  phone,
});

export type ContactLead = z.infer<typeof contactLeadSchema>;
export type PartnerLead = z.infer<typeof partnerLeadSchema>;
