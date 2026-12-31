import { z } from "zod";
import { customFieldsSchema, formSourceFields } from "./forms";

/**
 * Form schemas, shared by the site (instant validation) and the API (authoritative validation).
 * Each field shows one message: the first rule it breaks. The rules turn away junk, not unusual
 * but real answers: names and places may be in any alphabet, phones local or international.
 */

export const REQUIRED_MESSAGE = "Please fill out this field.";

/** Longest accepted answers, also used as the inputs' maxLength. */
export const FORM_LIMITS = {
  fullName: 100,
  companyName: 150,
  email: 254,
  phone: 25,
  message: 2000,
  location: 120,
  experience: 15,
} as const;

type Rule = [ok: (value: string) => boolean, message: string];

/** A trimmed text field. Left empty it is only an error when required. */
const text = (rules: Rule[], isRequired = true) =>
  z
    .string(REQUIRED_MESSAGE)
    .trim()
    .superRefine((value, ctx) => {
      const message = value
        ? rules.find(([ok]) => !ok(value))?.[1]
        : isRequired
          ? REQUIRED_MESSAGE
          : undefined;
      if (message) ctx.addIssue({ code: "custom", message });
    });

const maxLength = (max: number): Rule => [
  (v) => v.length <= max,
  `Please use ${max} characters or fewer.`,
];
const count = (v: string, pattern: RegExp) => v.match(pattern)?.length ?? 0;
const letters = (v: string) => count(v, /\p{L}/gu);
const NO_LINKS: Rule = [
  (v) => !/https?:|www\.|:\/\//i.test(v),
  "Please remove the web address from this field.",
];
/** "aaaa", "....": the same character four or more times in a row. */
const NOT_REPEATED = (message: string): Rule => [(v) => !/(\S)\1{3,}/iu.test(v), message];

const fullName = text([
  maxLength(FORM_LIMITS.fullName),
  NO_LINKS,
  [(v) => !/\p{N}/u.test(v), "A name can't contain numbers."],
  [
    (v) => /^[\p{L}\p{M}\s.,'’\u200c\u200d-]+$/u.test(v),
    "Please use only letters, spaces, hyphens and apostrophes.",
  ],
  [(v) => letters(v) >= 2, "Please enter your full name."],
  NOT_REPEATED("Please enter your real name."),
]);

const COMPANY_RULES: Rule[] = [
  maxLength(FORM_LIMITS.companyName),
  NO_LINKS,
  [(v) => !/[<>{}[\]\\^~|`]/.test(v), "Please remove the special characters from this field."],
  [(v) => count(v, /[\p{L}\p{N}]/gu) >= 2, "Please enter a valid company name."],
  NOT_REPEATED("Please enter a valid company name."),
];
const companyName = text(COMPANY_RULES, false).optional();

const EMAIL_MESSAGE = "Please enter a valid email address, like name@company.com.";
const email = text([
  maxLength(FORM_LIMITS.email),
  [(v) => !/\s/.test(v), "An email address can't contain spaces."],
  [(v) => v.includes("@"), "The email address is missing an “@”."],
  [(v) => z.email().safeParse(v).success && v.indexOf("@") <= 64, EMAIL_MESSAGE],
  // Endings that don't exist: a slip of the fingers for ".com".
  [
    (v) => !/\.(con|cmo|ocm|comm|coom|cpm|vom|xom)$/i.test(v),
    "Please check the end of the email address. Did you mean “.com”?",
  ],
]);

const PHONE_MESSAGE = "Please enter a valid phone number, like +971 50 123 4567.";
const digits = (v: string) => count(v, /\d/g);
const phone = text([
  [(v) => !/\p{L}/u.test(v), "A phone number can't contain letters."],
  [(v) => /^\+?[\d\s().-]+$/.test(v), PHONE_MESSAGE],
  [(v) => digits(v) >= 7, "This phone number is too short (at least 7 digits)."],
  [(v) => digits(v) <= 15, "This phone number is too long (15 digits at most)."],
  maxLength(FORM_LIMITS.phone),
  [(v) => new Set(v.replace(/\D/g, "")).size > 1, PHONE_MESSAGE], // 0000000
]);

const message = text(
  [
    maxLength(FORM_LIMITS.message),
    [(v) => v.length >= 10, "Please tell us a little more (at least 10 characters)."],
    [(v) => letters(v) >= 5, "Please describe your project in words."],
    [(v) => !/(\p{L})\1{5,}/iu.test(v), "Please describe your project in words."],
    [(v) => count(v, /https?:\/\//gi) <= 3, "Please include 3 links at most."],
  ],
  false,
).optional();

const location = text([
  maxLength(FORM_LIMITS.location),
  NO_LINKS,
  [
    (v) => /^[\p{L}\p{M}\p{N}\s.,،'’()/&\u200c\u200d-]+$/u.test(v),
    "Please remove the special characters from this field.",
  ],
  [(v) => letters(v) >= 2, "Please enter your city and country, like Dubai, UAE."],
  NOT_REPEATED("Please enter your city and country, like Dubai, UAE."),
]);

const experience = text([
  maxLength(FORM_LIMITS.experience),
  [
    (v) => /^\d+(\.\d+)?\s*\+?\s*(years?|yrs?)?\.?$/i.test(v),
    "Please enter a number of years, like 5 (or 0 if you are just starting).",
  ],
  [(v) => parseFloat(v) <= 50, "Please enter 50 years or fewer."],
]);

/** A choice from a list: empty, or a value that isn't on it. */
const oneOf = <const T extends readonly [string, ...string[]]>(options: T) =>
  z.enum(options, {
    error: (issue) => (issue.input ? "Please choose an option from the list." : REQUIRED_MESSAGE),
  });

/** Hidden field that people never see; bots fill it in. Must stay empty. */
export const HONEYPOT_FIELD = "website";
const honeypot = { [HONEYPOT_FIELD]: z.string().max(0).optional() };

const optionalAttr = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v ? v : undefined))
    .optional();

/** First-party marketing attribution attached to public lead submissions. */
export const leadAttributionSchema = z.object({
  utmSource: optionalAttr(150),
  utmMedium: optionalAttr(150),
  utmCampaign: optionalAttr(200),
  utmTerm: optionalAttr(200),
  utmContent: optionalAttr(200),
  referrer: optionalAttr(500),
  firstLandingPage: optionalAttr(300),
  conversionPage: optionalAttr(300),
});

export type LeadAttribution = z.infer<typeof leadAttributionSchema>;

export type LeadAttributionLike = {
  [K in keyof LeadAttribution]?: string | null | undefined;
} & {
  sourceLabel?: string | null | undefined;
};

const KNOWN_SOURCES: Record<string, string> = {
  google: "Google",
  bing: "Bing",
  yahoo: "Yahoo",
  duckduckgo: "DuckDuckGo",
  ecosia: "Ecosia",
  yandex: "Yandex",
  linkedin: "LinkedIn",
  facebook: "Facebook",
  fb: "Facebook",
  instagram: "Instagram",
  ig: "Instagram",
  twitter: "X / Twitter",
  x: "X / Twitter",
  youtube: "YouTube",
  yt: "YouTube",
  reddit: "Reddit",
  newsletter: "Newsletter",
  email: "Email",
  direct: "Direct",
};

const SEARCH_SOURCES = new Set(["google", "bing", "yahoo", "duckduckgo", "ecosia", "yandex"]);

function referrerHostname(referrer: string): string | null {
  const stripped = referrer
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, "")
    .replace(/^\/\//, "");
  const authority = stripped.split(/[/?#]/, 1)[0] ?? "";
  const hostPort = authority.includes("@")
    ? authority.slice(authority.lastIndexOf("@") + 1)
    : authority;
  const host = hostPort
    .replace(/:\d+$/, "")
    .toLowerCase()
    .replace(/^www\./, "");
  return host && /^[a-z0-9.-]+$/.test(host) ? host : null;
}

/**
 * Derive a human-readable acquisition source label from UTM parameters or document referrer.
 * Shared between the API (stored on new leads + filter queries) and Admin UI badges.
 */
export function getLeadSourceLabel(attribution?: LeadAttributionLike | null): string {
  if (!attribution) return "Direct";
  const rawSource = attribution.utmSource?.trim();
  const rawMedium = attribution.utmMedium?.trim().toLowerCase() ?? "";

  if (rawSource) {
    const lower = rawSource.toLowerCase();
    const friendly = KNOWN_SOURCES[lower] ?? rawSource;
    if (SEARCH_SOURCES.has(lower)) {
      if (rawMedium === "organic") return `Organic / ${friendly}`;
      if (/^(cpc|ppc|paid|sem|ads?)/.test(rawMedium)) return `Paid / ${friendly}`;
    }
    return friendly;
  }

  const rawRef = attribution.referrer?.trim();
  if (rawRef) {
    const host = referrerHostname(rawRef);
    if (host) {
      if (host === "google.com" || host.startsWith("google.") || host.endsWith(".google.com")) {
        return "Organic / Google";
      }
      if (host === "bing.com" || host.endsWith(".bing.com")) return "Organic / Bing";
      if (host === "duckduckgo.com" || host.endsWith(".duckduckgo.com")) {
        return "Organic / DuckDuckGo";
      }
      if (host === "yahoo.com" || host.endsWith(".yahoo.com")) return "Organic / Yahoo";
      if (host === "ecosia.org" || host.endsWith(".ecosia.org")) return "Organic / Ecosia";
      if (host === "yandex.com" || host === "yandex.ru" || host.startsWith("yandex.")) {
        return "Organic / Yandex";
      }
      if (host === "linkedin.com" || host.endsWith(".linkedin.com") || host === "lnkd.in") {
        return "LinkedIn";
      }
      if (
        host === "facebook.com" ||
        host.endsWith(".facebook.com") ||
        host === "fb.com" ||
        host === "fb.me"
      ) {
        return "Facebook";
      }
      if (host === "instagram.com" || host.endsWith(".instagram.com")) return "Instagram";
      if (
        host === "t.co" ||
        host === "twitter.com" ||
        host.endsWith(".twitter.com") ||
        host === "x.com"
      ) {
        return "X / Twitter";
      }
      if (host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtu.be") {
        return "YouTube";
      }
      if (host === "reddit.com" || host.endsWith(".reddit.com")) return "Reddit";
      return `Referral / ${host}`;
    }
  }

  return "Direct";
}

/** Strip empty strings and return undefined when no attribution fields are populated. */
export function normalizeLeadAttribution(
  attribution?: LeadAttributionLike | null,
): LeadAttribution | undefined {
  if (!attribution) return undefined;
  const clean = (v?: string | null) => {
    const trimmed = v?.trim();
    return trimmed ? trimmed : undefined;
  };
  const out: LeadAttribution = {
    utmSource: clean(attribution.utmSource),
    utmMedium: clean(attribution.utmMedium),
    utmCampaign: clean(attribution.utmCampaign),
    utmTerm: clean(attribution.utmTerm),
    utmContent: clean(attribution.utmContent),
    referrer: clean(attribution.referrer),
    firstLandingPage: clean(attribution.firstLandingPage),
    conversionPage: clean(attribution.conversionPage),
  };
  return Object.values(out).some(Boolean) ? out : undefined;
}

const parseJsonString = (v: unknown) => {
  if (typeof v !== "string") return v;
  const trimmed = v.trim();
  if (!trimmed) return undefined;
  try {
    return JSON.parse(trimmed);
  } catch {
    return undefined;
  }
};

/** "Partner with Us for Your Next Big Move" (project enquiry; home block + "Get in Touch" popup). */
export const contactLeadSchema = z.object({
  fullName,
  companyName,
  email,
  phone,
  message,
  attribution: z.preprocess(parseJsonString, leadAttributionSchema.optional()),
  customFields: z.preprocess(parseJsonString, customFieldsSchema),
  ...formSourceFields,
  ...honeypot,
});

/** The same form on the Contact Us page, where the company name is required. */
export const contactPageLeadSchema = contactLeadSchema.extend({ companyName: text(COMPANY_RULES) });

/** An email on its own (the strategy banner's "enter your email" box). */
export const emailOnlySchema = z.object({ email });

/** "Partnerships Strengthening Our Offerings". */
export const partnerLeadSchema = z.object({
  fullName,
  companyName,
  email,
  phone,
  attribution: z.preprocess(parseJsonString, leadAttributionSchema.optional()),
  customFields: z.preprocess(parseJsonString, customFieldsSchema),
  ...formSourceFields,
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

/** "We Are Excited That You Want to Join Our Team" (the resume file is validated separately). */
export const careerApplicationSchema = z.object({
  fullName,
  email,
  phone,
  location,
  expertise: text([maxLength(400)]),
  lastRole: text([maxLength(400)]),
  experience,
  customFields: z.preprocess((v) => {
    if (typeof v !== "string") return v;
    const trimmed = v.trim();
    if (!trimmed) return undefined;
    try {
      return JSON.parse(trimmed);
    } catch {
      return undefined;
    }
  }, customFieldsSchema),
  ...formSourceFields,
  ...honeypot,
});

export type ContactLead = z.infer<typeof contactLeadSchema>;
export type PartnerLead = z.infer<typeof partnerLeadSchema>;
export type CareerApplication = z.infer<typeof careerApplicationSchema>;
