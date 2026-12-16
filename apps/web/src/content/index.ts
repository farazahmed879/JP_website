import "server-only";
import type { CaseStudy, ClientLogo, Navigation, Page } from "@jp/schemas";
import { caseStudies, clientLogos } from "./collections";
import { navigation } from "./navigation";
import { biometricPage } from "./pages/biometric";
import { clientsPage } from "./pages/clients";
import { companyPage } from "./pages/company";
import { contactPage } from "./pages/contact";
import { homePage } from "./pages/home";
import { idcPage } from "./pages/idc";
import { pmsPage } from "./pages/pms";
import { servicesPage } from "./pages/services";

/**
 * Content access for the site. Today it reads the typed files in this folder; Phase 3 swaps these
 * functions for API/MongoDB reads (with ISR revalidation) without touching any component.
 */

const pages: Page[] = [
  homePage,
  servicesPage,
  companyPage,
  clientsPage,
  contactPage,
  biometricPage,
  pmsPage,
  idcPage,
];

/** Path segments -> page, e.g. [] -> home, ["products", "idc-adaptor"]. */
export async function getPage(segments: string[] = []): Promise<Page | undefined> {
  const slug = segments.join("/");
  return pages.find((p) => p.slug === slug);
}

export async function getAllPageSlugs(): Promise<string[][]> {
  return pages.map((p) => (p.slug ? p.slug.split("/") : []));
}

export async function getNavigation(): Promise<Navigation> {
  return navigation;
}

export async function getCaseStudies(): Promise<CaseStudy[]> {
  return caseStudies;
}

export async function getClientLogos(): Promise<ClientLogo[]> {
  return clientLogos;
}
