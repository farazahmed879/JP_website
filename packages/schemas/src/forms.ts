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
    }
  >;
  bySourcePage: Array<{
    sourcePage: string;
    submissions: number;
  }>;
  totals: {
    totalSubmissions: number;
    trackedSubmissions: number;
    legacySubmissions: number;
  };
};
