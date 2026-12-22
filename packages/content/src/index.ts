import type { Page } from "@jp/schemas";
import { biometricPage } from "./pages/biometric";
import { clientsPage } from "./pages/clients";
import { companyPage } from "./pages/company";
import { contactPage } from "./pages/contact";
import { homePage } from "./pages/home";
import { idcPage } from "./pages/idc";
import { pmsPage } from "./pages/pms";
import { productPlatformDevPage } from "./pages/product-platform-dev";
import { servicesPage } from "./pages/services";
import { softwareDevelopmentPage } from "./pages/software-development";

/**
 * Initial content, copied from the live site. Used once to seed the database
 * (`pnpm --filter @jp/api seed`); the admin panel edits the database afterwards.
 */
export const seedPages: Page[] = [
  homePage,
  servicesPage,
  softwareDevelopmentPage,
  productPlatformDevPage,
  companyPage,
  clientsPage,
  contactPage,
  biometricPage,
  pmsPage,
  idcPage,
];

export { caseStudies as seedCaseStudies, clientLogos as seedClientLogos } from "./collections";
export { navigation as seedNavigation } from "./navigation";
export { legacyRedirects, routes } from "./routes";
export { sizes as siteImages } from "./media";
