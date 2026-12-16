/** Site-wide constants. Most of these move to the admin "Site settings" module in Phase 3/4. */
export const siteConfig = {
  name: "Jami Partners",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  email: "info@jamipartners.com",
  phone: "+971 501 472 614",
} as const;
