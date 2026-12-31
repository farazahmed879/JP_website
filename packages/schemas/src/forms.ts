import { z } from "zod";

export const FORM_CATEGORIES = [
  "general_enquiry",
  "project_pitch",
  "strategy_call",
  "partnership",
  "careers",
] as const;

export const formCategorySchema = z.enum(FORM_CATEGORIES);
export type FormCategory = z.infer<typeof formCategorySchema>;

export type FormDestinationInbox = "enquiries" | "careers";

export type FormCategoryInfo = {
  id: FormCategory;
  label: string;
  shortLabel: string;
  description: string;
  inbox: FormDestinationInbox;
};

export const FORM_CATEGORY_META: Record<FormCategory, FormCategoryInfo> = {
  general_enquiry: {
    id: "general_enquiry",
    label: "General Enquiry",
    shortLabel: "General Enquiry",
    description: "Main CTA sections across pages, Contact Us page, and Header Get in Touch modal.",
    inbox: "enquiries",
  },
  project_pitch: {
    id: "project_pitch",
    label: "Project Pitch & Tech Challenge",
    shortLabel: "Project Pitch",
    description: "Hero slider pitch, Tech Challenges CTA strip, and Service page cover CTA.",
    inbox: "enquiries",
  },
  strategy_call: {
    id: "strategy_call",
    label: "Strategy Call Booking",
    shortLabel: "Strategy Call",
    description: "Schedule a Strategy Call banners on Service pages and Clients & Partners.",
    inbox: "enquiries",
  },
  partnership: {
    id: "partnership",
    label: "Partnership Application",
    shortLabel: "Partnership",
    description: "Become a Partner popup forms on Home and Clients & Partners.",
    inbox: "enquiries",
  },
  careers: {
    id: "careers",
    label: "Careers / Job Application",
    shortLabel: "Careers",
    description: "Join the Team career & resume upload popup.",
    inbox: "careers",
  },
};

export type WebsiteFormPlacement = {
  id: string;
  formName: string;
  formCategory: FormCategory;
  locationLabel: string;
  defaultPath: string | null;
  inbox: FormDestinationInbox;
};

/**
 * Canonical read-only directory of all 17 website form placements across 5 categories.
 * Shared between the public form triggers, API aggregation, and `/admin/marketing/forms`.
 */
export const WEBSITE_FORMS_REGISTRY: readonly WebsiteFormPlacement[] = [
  // 1. General Enquiry (9 placements)
  {
    id: "home-main-cta",
    formName: "Home Page (Main CTA)",
    formCategory: "general_enquiry",
    locationLabel: "Home (/)",
    defaultPath: "/",
    inbox: "enquiries",
  },
  {
    id: "service-main-cta",
    formName: "Service Page (Main CTA)",
    formCategory: "general_enquiry",
    locationLabel: "Services (/services)",
    defaultPath: "/services",
    inbox: "enquiries",
  },
  {
    id: "product-biometric-main-cta",
    formName: "Product Page - Biometric Suite (Main CTA)",
    formCategory: "general_enquiry",
    locationLabel: "Biometric Suite (/products/biometric-suite)",
    defaultPath: "/products/biometric-suite",
    inbox: "enquiries",
  },
  {
    id: "product-pms-main-cta",
    formName: "Product Page - PMS (Main CTA)",
    formCategory: "general_enquiry",
    locationLabel: "Pool Management System (/products/pool-management-system)",
    defaultPath: "/products/pool-management-system",
    inbox: "enquiries",
  },
  {
    id: "product-idc-main-cta",
    formName: "Product Page - IDC Adapter (Main CTA)",
    formCategory: "general_enquiry",
    locationLabel: "IDC Adapter (/products/idc-adaptor)",
    defaultPath: "/products/idc-adaptor",
    inbox: "enquiries",
  },
  {
    id: "clients-main-cta",
    formName: "Clients & Partners (Main CTA)",
    formCategory: "general_enquiry",
    locationLabel: "Clients & Partners (/clients-and-partners)",
    defaultPath: "/clients-and-partners",
    inbox: "enquiries",
  },
  {
    id: "company-main-cta",
    formName: "Our Company (Main CTA)",
    formCategory: "general_enquiry",
    locationLabel: "Our Company (/our-company)",
    defaultPath: "/our-company",
    inbox: "enquiries",
  },
  {
    id: "contact-main-cta",
    formName: "Contact Us Form (Main CTA)",
    formCategory: "general_enquiry",
    locationLabel: "Contact Us (/contact-us)",
    defaultPath: "/contact-us",
    inbox: "enquiries",
  },
  {
    id: "header-get-in-touch",
    formName: "Header (Get in Touch Form)",
    formCategory: "general_enquiry",
    locationLabel: "Site Header (All Pages)",
    defaultPath: null,
    inbox: "enquiries",
  },

  // 2. Project Pitch & Tech Challenge (3 placements)
  {
    id: "home-slider-pitch",
    formName: "Home Page (Slider - Let's build together)",
    formCategory: "project_pitch",
    locationLabel: "Home (/)",
    defaultPath: "/",
    inbox: "enquiries",
  },
  {
    id: "home-tech-challenges",
    formName: "Home Page (Tech challenges)",
    formCategory: "project_pitch",
    locationLabel: "Home (/)",
    defaultPath: "/",
    inbox: "enquiries",
  },
  {
    id: "service-cover-pitch",
    formName: "Service Page (Cover - Let's build future together)",
    formCategory: "project_pitch",
    locationLabel: "Services (/services)",
    defaultPath: "/services",
    inbox: "enquiries",
  },

  // 3. Strategy Call Booking (2 placements)
  {
    id: "service-strategy-call",
    formName: "Service Page (Strategy Call)",
    formCategory: "strategy_call",
    locationLabel: "Services (/services)",
    defaultPath: "/services",
    inbox: "enquiries",
  },
  {
    id: "clients-strategy-call",
    formName: "Clients & Partners (Strategy Call)",
    formCategory: "strategy_call",
    locationLabel: "Clients & Partners (/clients-and-partners)",
    defaultPath: "/clients-and-partners",
    inbox: "enquiries",
  },

  // 4. Partnership Application (2 placements)
  {
    id: "home-become-partner",
    formName: "Home Page (Become a partner)",
    formCategory: "partnership",
    locationLabel: "Home (/)",
    defaultPath: "/",
    inbox: "enquiries",
  },
  {
    id: "clients-become-partner",
    formName: "Clients & Partners (Become a partner)",
    formCategory: "partnership",
    locationLabel: "Clients & Partners (/clients-and-partners)",
    defaultPath: "/clients-and-partners",
    inbox: "enquiries",
  },

  // 5. Careers / Job Application (1 placement)
  {
    id: "home-join-team",
    formName: "Home Page (Join the team)",
    formCategory: "careers",
    locationLabel: "Home (/)",
    defaultPath: "/",
    inbox: "careers",
  },
] as const;

export function getFormCategoryLabel(category?: string | null): string {
  if (!category) return "";
  if (category in FORM_CATEGORY_META) {
    return FORM_CATEGORY_META[category as FormCategory].label;
  }
  return category;
}

/** Normalize a URL or pathname into a clean leading-slash path (e.g. `"/"`, `"/services"`). */
export function normalizeSourcePage(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  let value = raw.trim();
  if (!value) return undefined;
  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]+/i, "");
  value = value.split(/[?#]/, 1)[0] ?? "";
  value = value.replace(/\/+$/, "");
  if (!value) return "/";
  return value.startsWith("/") ? value : `/${value}`;
}

/** Resolve the exact registry form name for an inline Main CTA ContactBlock on the given route. */
export function resolveMainCtaFormName(pathname: string): string {
  const path = normalizeSourcePage(pathname) ?? "/";
  if (path === "/") return "Home Page (Main CTA)";
  if (path === "/services" || path.startsWith("/services/")) return "Service Page (Main CTA)";
  if (path === "/products/biometric-suite") return "Product Page - Biometric Suite (Main CTA)";
  if (path === "/products/pool-management-system" || path === "/products/pms") {
    return "Product Page - PMS (Main CTA)";
  }
  if (path === "/products/idc-adaptor" || path === "/products/idc-adapter") {
    return "Product Page - IDC Adapter (Main CTA)";
  }
  if (path === "/clients-and-partners") return "Clients & Partners (Main CTA)";
  if (path === "/our-company") return "Our Company (Main CTA)";
  if (path === "/contact-us") return "Contact Us Form (Main CTA)";
  return `${path} (Main CTA)`;
}

const optionalMetaString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v ? v : undefined))
    .optional();

/**
 * Strictly additive, optional form-source tracking fields appended to lead & career schemas.
 * Empty strings are normalized to undefined so existing form submissions remain 100% compatible.
 */
export const formSourceFields = {
  formCategory: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    formCategorySchema.optional(),
  ),
  formName: optionalMetaString(180),
  sourcePage: optionalMetaString(300).transform((v) => (v ? normalizeSourcePage(v) : undefined)),
};

export type FormSourceMeta = {
  formCategory?: FormCategory;
  formName?: string;
  sourcePage?: string;
};

export const FORM_FIELD_TYPES = [
  "text",
  "email",
  "tel",
  "textarea",
  "select",
  "radio",
  "checkbox",
  "number",
  "url",
  "date",
  "file",
] as const;
export const formFieldTypeSchema = z.enum(FORM_FIELD_TYPES);
export type FormFieldType = z.infer<typeof formFieldTypeSchema>;

export const FORM_UPLOAD_ACCEPT_DEFAULT = ".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp";
export const FORM_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

export const formFieldConfigSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, "Field key is required")
    .max(60)
    .regex(/^[a-zA-Z0-9_-]+$/, "Use letters, numbers, underscores or hyphens"),
  label: z.string().trim().min(1, "Enter a field label").max(120),
  type: formFieldTypeSchema,
  placeholder: z.string().trim().max(200).optional(),
  required: z.boolean().default(false),
  builtIn: z.boolean().optional(),
  /** Options list when `type === "select"` or `type === "radio"`. */
  options: z.array(z.string().trim().min(1).max(120)).max(100).optional(),
  /** When `type === "select"`: false = single selection, true = multiple selections. */
  multiple: z.boolean().optional(),
  /** Accepted file extensions when `type === "file"` (e.g. `.pdf,.doc,.docx,.png,.jpg`). */
  accept: z.string().trim().max(120).optional(),
});

export type FormFieldConfig = z.infer<typeof formFieldConfigSchema>;

export const formConfigSchema = z.object({
  formId: z.string().trim().min(1).max(80),
  recipientEmails: z.array(z.email("Enter valid email addresses")).max(20).default([]),
  heading: z.string().trim().max(240).optional(),
  subheading: z.string().trim().max(500).optional(),
  insigniaUrl: z.string().trim().max(500).optional(),
  submitLabel: z.string().trim().min(1).max(80).optional(),
  fields: z.array(formFieldConfigSchema).min(1, "A form must have at least one field").max(40),
});

export type FormConfig = z.infer<typeof formConfigSchema>;

/** Public-safe form config (strictly omits internal recipient email addresses). */
export type PublicFormConfig = Omit<FormConfig, "recipientEmails">;

export const customFieldValueSchema = z.union([
  z.string().trim().max(2000),
  z.array(z.string().trim().max(200)).max(50),
]);

export const customFieldsSchema = z.record(z.string().max(60), customFieldValueSchema).optional();
export type CustomFieldValues = Record<string, string | string[]>;

export const DEFAULT_CAREER_EXPERTISE_OPTIONS = [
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

export const DEFAULT_CAREER_ROLE_OPTIONS = [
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

/** Build the default field definition for any of the 17 registered website form placements. */
export function getDefaultFormConfig(formId: string): FormConfig {
  const placement = WEBSITE_FORMS_REGISTRY.find((f) => f.id === formId);
  if (placement?.formCategory === "careers") {
    return {
      formId,
      recipientEmails: [],
      heading: "We Are Excited That You\nWant to Join Our Team",
      submitLabel: "Send Resume",
      fields: [
        {
          key: "fullName",
          label: "Your Full Name",
          type: "text",
          placeholder: "Enter your name",
          required: true,
          builtIn: true,
        },
        {
          key: "email",
          label: "Email Address",
          type: "email",
          placeholder: "Enter your email",
          required: true,
          builtIn: true,
        },
        {
          key: "phone",
          label: "Phone Number",
          type: "tel",
          placeholder: "Enter your phone number",
          required: true,
          builtIn: true,
        },
        {
          key: "location",
          label: "Current Location (City, Country)",
          type: "text",
          placeholder: "Enter your area and city",
          required: true,
          builtIn: true,
        },
        {
          key: "expertise",
          label: "Area of Expertise",
          type: "select",
          placeholder: "Select your expertise",
          required: true,
          builtIn: true,
          options: [...DEFAULT_CAREER_EXPERTISE_OPTIONS],
          multiple: false,
        },
        {
          key: "lastRole",
          label: "Last Role",
          type: "select",
          placeholder: "Select your last role",
          required: true,
          builtIn: true,
          options: [...DEFAULT_CAREER_ROLE_OPTIONS],
          multiple: false,
        },
        {
          key: "experience",
          label: "Years of Experience",
          type: "text",
          placeholder: "Enter your years of experience",
          required: true,
          builtIn: true,
        },
      ],
    };
  }

  if (placement?.formCategory === "partnership") {
    return {
      formId,
      recipientEmails: [],
      heading: "Partnerships Strengthening Our Offerings",
      submitLabel: "Become a Partner",
      fields: [
        {
          key: "fullName",
          label: "Your Full Name",
          type: "text",
          placeholder: "Enter your name",
          required: true,
          builtIn: true,
        },
        {
          key: "companyName",
          label: "Company Name",
          type: "text",
          placeholder: "Enter your company name",
          required: false,
          builtIn: true,
        },
        {
          key: "email",
          label: "Email Address",
          type: "email",
          placeholder: "Enter your work email",
          required: true,
          builtIn: true,
        },
        {
          key: "phone",
          label: "Phone Number",
          type: "tel",
          placeholder: "Enter your phone number",
          required: true,
          builtIn: true,
        },
      ],
    };
  }

  const isContactPage = formId === "contact-main-cta";
  const isMainCta = formId.endsWith("-main-cta");
  return {
    formId,
    recipientEmails: [],
    heading: isContactPage
      ? "Get in Touch"
      : isMainCta
        ? "Partner with Us for\nYour Next Big Move"
        : "No Challenge Is Too Complex, No Vision Too Ambitious.",
    ...(isContactPage
      ? {
          subheading:
            "Share your project goals, technical challenges, or partnership enquiries and our team will respond promptly.",
        }
      : isMainCta
        ? {
            subheading:
              "We believe in turning ideas into reality and we're ready to join your journey. Reach out to us and let's start discussing your project.",
            insigniaUrl: "/assets/images/form-logo.png",
          }
        : {}),
    submitLabel: isContactPage ? "Send Message" : isMainCta ? "Send Request" : "Let's collaborate",
    fields: [
      {
        key: "fullName",
        label: "Your Full Name",
        type: "text",
        placeholder: "Enter your name",
        required: true,
        builtIn: true,
      },
      {
        key: "companyName",
        label: isContactPage ? "Company Name" : "Company Name (Optional)",
        type: "text",
        placeholder: "Enter your company name",
        required: isContactPage,
        builtIn: true,
      },
      {
        key: "email",
        label: "Email Address",
        type: "email",
        placeholder: "Enter your work email",
        required: true,
        builtIn: true,
      },
      {
        key: "phone",
        label: "Phone Number",
        type: "tel",
        placeholder: "Enter your phone number",
        required: true,
        builtIn: true,
      },
      {
        key: "message",
        label: "Tell Us About the Project (Optional)",
        type: "textarea",
        placeholder: "Briefly describe your project with us..",
        required: false,
        builtIn: true,
      },
    ],
  };
}

/** Find a placement ID by its exact `formName`, falling back to `fallbackId`. */
export function resolveFormIdByName(formName?: string | null, fallbackId?: string): string {
  if (formName) {
    const exact = WEBSITE_FORMS_REGISTRY.find((f) => f.formName === formName);
    if (exact) return exact.id;
  }
  return fallbackId ?? "header-get-in-touch";
}

export type MailRoutingStatus = {
  configured: boolean;
  missing: string[];
  defaultRecipients: string[];
  careersRecipients: string[];
};

export type MarketingFormsDirectoryResponse = {
  categories: Array<
    FormCategoryInfo & {
      placementCount: number;
      submissions: number;
    }
  >;
  forms: Array<
    WebsiteFormPlacement & {
      submissions: number;
      customized: boolean;
      config: FormConfig;
      effectiveRecipients: string[];
      updatedAt: string | null;
    }
  >;
  bySourcePage: Array<{
    sourcePage: string;
    submissions: number;
  }>;
  mailStatus: MailRoutingStatus;
  totals: {
    totalSubmissions: number;
    trackedSubmissions: number;
    legacySubmissions: number;
  };
};
