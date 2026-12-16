/**
 * Public URLs. Clean paths replace the WordPress ones; next.config.ts 301-redirects the old URLs
 * (/service-main-page/, /biometric-suite/, ...) here so search rankings carry over.
 */
export const routes = {
  home: "/",
  services: "/services",
  company: "/our-company",
  clients: "/clients-and-partners",
  contact: "/contact-us",
  biometric: "/products/biometric-suite",
  pms: "/products/pool-management-system",
  idc: "/products/idc-adaptor",
} as const;

/** Old WordPress URL -> new URL (permanent redirects). */
export const legacyRedirects: Array<[string, string]> = [
  ["/service-main-page", routes.services],
  ["/biometric-suite", routes.biometric],
  ["/pool-management-systemspms", routes.pms],
  ["/idc-adaptor", routes.idc],
  ["/finalNew/clients-and-partners", routes.clients],
];
