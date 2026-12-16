import type { NextConfig } from "next";

// Local dev: use the repo-root .env shared with the API (Next.js itself only reads apps/web/.env*).
// In Docker the variables come from the environment.
if (process.env.NODE_ENV !== "production" || !process.env.REVALIDATE_SECRET) {
  try {
    process.loadEnvFile(new URL("../../.env", import.meta.url));
  } catch {
    // no root .env
  }
}

/** Old WordPress URLs -> clean URLs (permanent). Phase 4 makes redirects editable in /admin. */
const legacyRedirects: Array<[string, string]> = [
  ["/service-main-page", "/services"],
  ["/biometric-suite", "/products/biometric-suite"],
  ["/pool-management-systemspms", "/products/pool-management-system"],
  ["/idc-adaptor", "/products/idc-adaptor"],
  ["/finalNew/clients-and-partners", "/clients-and-partners"],
];

const apiInternalUrl = process.env.API_INTERNAL_URL ?? "http://localhost:4100";

/**
 * Baseline security headers for every response.
 * The full Content-Security-Policy is added in Phase 5 once all third-party
 * origins (reCAPTCHA/Turnstile, analytics) are final.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  output: "standalone", // small self-contained server for the Docker image
  poweredByHeader: false,
  reactStrictMode: true,
  transpilePackages: ["@jp/schemas"],
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [85],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // admin must never be indexed or framed
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      {
        source: "/assets/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" },
        ],
      },
    ];
  },
  async redirects() {
    // Old WordPress URLs (with or without the trailing slash) -> clean URLs, 301.
    return legacyRedirects.map(([source, destination]) => ({
      source: `${source}{/}?`,
      destination,
      statusCode: 301,
    }));
  },
  async rewrites() {
    // Browser only ever talks to this origin: first-party cookies, no CORS.
    return [
      { source: "/api/:path*", destination: `${apiInternalUrl}/api/:path*` },
      // Images uploaded in /admin (served by the API from the storage volume).
      { source: "/media/:path*", destination: `${apiInternalUrl}/media/:path*` },
      // Same icon as the live site, also at the path browsers and crawlers try by default.
      { source: "/favicon.ico", destination: "/assets/images/favicon.png" },
    ];
  },
};

export default nextConfig;
