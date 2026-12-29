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

const isDev = process.env.NODE_ENV !== "production";

const TRACKING_SCRIPT_SRC =
  "https://www.googletagmanager.com https://www.google-analytics.com https://www.clarity.ms https://scripts.clarity.ms";
const TRACKING_CONNECT_SRC =
  "https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.clarity.ms https://*.clarity.ms";
const TRACKING_FRAME_SRC = "https://www.googletagmanager.com";

/**
 * Content-Security-Policy. Everything is served from this origin (fonts are self-hosted, images and
 * uploads are local), so other sites can neither run scripts nor be framed or posted to.
 * 'unsafe-inline' scripts remain allowed because pages are pre-rendered and cached: per-request
 * nonces would make every page dynamic. The risk is kept low by design: content is plain text and
 * no HTML from the database is ever rendered.
 * Public pages allow GTM, GA4, and Microsoft Clarity when configured; /admin/* and
 * /admin/live-preview/* strictly exclude third-party tracking domains.
 */
const csp = ({
  frameSrc = "'none'",
  frameAncestors = "'none'",
  allowTracking = false,
}: {
  frameSrc?: string;
  frameAncestors?: string;
  allowTracking?: boolean;
} = {}) =>
  [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${allowTracking ? ` ${TRACKING_SCRIPT_SRC}` : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:", // content & tracking pixels may point to https:// origins
    "font-src 'self' data:",
    `connect-src 'self'${isDev ? " ws: wss:" : ""}${allowTracking ? ` ${TRACKING_CONNECT_SRC}` : ""}`,
    "media-src 'self'",
    "object-src 'none'",
    `frame-src ${allowTracking && frameSrc === "'none'" ? TRACKING_FRAME_SRC : frameSrc}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${frameAncestors}`,
    // No upgrade-insecure-requests: everything is loaded from this origin with relative URLs, and the
    // same image must also work over plain http (e.g. tested by IP before the domain is connected).
  ].join("; ");

/** Security headers for every response. */
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp({ allowTracking: true }) },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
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
      // admin must never be indexed; it may frame its own live preview (same origin only)
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Content-Security-Policy", value: csp({ frameSrc: "'self'" }) },
        ],
      },
      // The live preview is shown inside the page editor: framable by this origin only.
      {
        source: "/admin/live-preview/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: csp({ frameSrc: "'self'", frameAncestors: "'self'" }),
          },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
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
