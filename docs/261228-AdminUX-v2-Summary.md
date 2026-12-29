# Release & Handoff Summary — `261228-AdminUX-v2`

**Base Branch:** `261228-UX_Improvements-v1` (`a2b8ffd`)  
**Current Branch:** `261228-AdminUX-v2` (`bacd975`)  
**Scope:** Dedicated **Marketing & SEO** Admin Panel module (Phases 1–4) + **User Roles Audit Attribution & Website Forms Directory** (Phase 5) + post-audit hardening.

---

## Architecture & Guardrails Preserved

- **100% existing stack preserved:** `packages/schemas` (Zod 4), `apps/api` (Node.js + Express + MongoDB/Mongoose with `sanitizeFilter: true`), `apps/web` (Next.js 16 `--webpack`, pure CSS in `admin.css` / `site.css`), TypeScript 6 (`noUncheckedIndexedAccess: true`).
- **Zero Tailwind CSS** installed or introduced; **zero changes** to `apps/web/src/styles/legacy/*`.
- **Zero tracking scripts on Admin:** Third-party scripts (`GTM`, `GA4`, `Clarity`) and their CSP directives are strictly excluded from `/admin/*` and `/admin/live-preview/*`.
- **Zero breaking form changes:** No existing public form field validation rules, required/optional definitions, endpoints, or submission email triggers were altered. All new attribution and form-source fields are strictly additive and backwards-compatible with existing MongoDB records.
- **No role-based route lockouts:** All 6 team roles have full Admin Panel access; roles are recorded purely for transparent change attribution.

---

## Commit History

| Commit    | Phase       | Summary                                                                                                                                                                                                                                                                                         |
| --------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `335f2ec` | **Phase 1** | Sidebar reorganization, Tracking & Verification API + `/admin/marketing/tracking` UI, strict CSP updates, and public-only script/meta injection.                                                                                                                                                |
| `23c01a2` | **Phase 2** | Extended Page SEO schema, editable `robots.txt` & `Organization` JSON-LD, dynamic `/sitemap.xml` & `/robots.txt`, automatic `Service`/`SoftwareApplication`/`Article`/`FAQPage` JSON-LD, `/admin/marketing/seo` 2-tab dashboard, and Page Editor SEO fields + live Google SERP snippet preview. |
| `2eb0f94` | **Phase 3** | First-party lead attribution (`utm_*`, referrer, first landing page, conversion page), `sessionStorage` capture + `dataLayer` conversion event, and Enquiries inbox Source/Page badges, detail card, and Source channel filter.                                                                 |
| `b9fbff9` | **Phase 4** | `analyticsPageSnapshots` MongoDB cache, optional server-only GA4 Data API + Search Console API sync service, `/api/admin/marketing/analytics` + `/sync` endpoints, and `/admin/marketing/analytics` Analytics & Heatmaps Hub UI.                                                                |
| `2e68a4c` | **Phase 5** | 6 team user roles (`Admin`, `Manager`, `Designer`, `Developer`, `QA Engineer`, `Marketing`) with `actorName`/`actorRole` audit attribution, 17-placement Website Forms Registry, `/admin/marketing/forms` directory, and Inbox Form Submitted / Submitted From Page tracking & filters.         |
| `bacd975` | **Fix**     | Wrapped Mongoose `$in`/`$ne`/`$gte` operators in `mongoose.trusted(...)` across `admin/leads.ts` and `admin/marketing.ts` for strict `sanitizeFilter: true` compatibility.                                                                                                                      |

---

## Phase-by-Phase Breakdown

### Phase 1 — Marketing & SEO Foundation + Tracking & Verification

- **Sidebar Reorganization (`AdminShell.tsx`):** Added `MARKETING & SEO` group between `INBOX` and `SETTINGS`, moving `Redirects` out of `SETTINGS` into `MARKETING & SEO` while keeping `/admin/redirects` working.
- **Schema & API:**
  - `packages/schemas/src/marketing.ts`: `marketingSettingsSchema` (`gtmId`, `ga4MeasurementId`, `clarityProjectId`, `clarityProjectUrl`, `googleSiteVerification`, `bingSiteVerification`, `trackingEnabled`) + `pickPublicMarketingSettings()`.
  - `apps/api/src/models/marketing-settings.ts`: Singleton MongoDB document (`key: "singleton"`).
  - `GET /api/admin/marketing/settings` & `PUT /api/admin/marketing/settings` (audit logged + revalidates `marketing-settings` cache tag).
  - `GET /api/public/marketing/settings` (returns only public IDs/verification tokens, never secrets or internal dashboard URLs).
- **Admin UI (`/admin/marketing/tracking`):** Master "Enable Public Tracking" toggle, format helper text for GTM (`GTM-...`), GA4 (`G-...`), Clarity, Google & Bing verification tokens, and save confirmation banner.
- **Public Injection & CSP:**
  - Updated `apps/web/next.config.ts` CSP (`script-src`, `connect-src`, `img-src`, `frame-src`) to permit GTM, GA4, and Clarity on public routes while keeping `/admin/*` and `/admin/live-preview/*` strictly locked down.
  - `apps/web/src/components/site/MarketingScripts.tsx` + `apps/web/src/app/(site)/layout.tsx`: Injects verification `<meta>` tags and `afterInteractive` GTM/GA4/Clarity scripts on public pages only when `trackingEnabled` is true.

---

### Phase 2 — SEO & Indexing Dashboard + Structured Data

- **Extended Schemas:**
  - `packages/schemas/src/content/page.ts`: Added optional `canonicalUrl`, `noIndex`, `noFollow`, `focusKeyword`, and `schemaType` (`WebPage | Service | SoftwareApplication | Article | None`) to page `seo`.
  - `packages/schemas/src/marketing.ts`: Added `robotsTxt` and `organizationSchema` (`name`, `url`, `logoUrl`, `sameAs`) to `marketingSettingsSchema`.
- **Dynamic Technical SEO Routes:**
  - `apps/web/src/app/sitemap.ts`: Dynamic `/sitemap.xml` listing all published pages where `seo.noIndex !== true`, using `updatedAt` for `lastModified`.
  - `apps/web/src/app/robots.txt/route.ts`: Dynamic `/robots.txt` reading saved `robotsTxt`, always enforcing `Disallow: /admin/` and pointing to `/sitemap.xml`.
  - `apps/web/src/lib/structured-data.ts`: Renders JSON-LD `<script type="application/ld+json">` on public pages for site-wide `Organization`, page-level `Service` / `SoftwareApplication` / `Article`, and automatic `FAQPage` whenever a page contains an FAQ block.
- **Admin UI (`/admin/marketing/seo`):**
  - **Tab 1 — Page SEO Health Audit:** Lists every CMS page with Title, Slug, Status, Meta Title length (`>60` flagged), Meta Description length (`>160` flagged), OG Image status, Indexable badge, filters, and quick Edit link.
  - **Tab 2 — Sitemap, Robots & Global Schema:** Live preview links to `/sitemap.xml` and `/robots.txt`, custom `robots.txt` editor, and Organization JSON-LD editor (with Media Picker for logo).
- **Page Editor SEO Panel (`RightInspector.tsx` & `EditorModals.tsx`):** Exposed all 5 new SEO fields alongside a live Google SERP snippet preview.

---

### Phase 3 — First-Party Lead Attribution

- **Schema & API:**
  - `packages/schemas/src/leads.ts`: Added optional `leadAttributionSchema` (`utmSource`, `utmMedium`, `utmCampaign`, `utmTerm`, `utmContent`, `referrer`, `firstLandingPage`, `conversionPage`) and shared `getLeadSourceLabel()` channel classifier (`Organic / Google`, `LinkedIn`, `Paid / Google`, `Referral / <host>`, `Direct`, or `utm_source`).
  - `apps/api/src/models/lead.ts` & `apps/api/src/routes/leads.ts`: Persists optional `attribution` + indexed `sourceLabel` on `/api/leads/contact` and `/api/leads/partner`.
  - `apps/api/src/routes/admin/leads.ts`: Added `?source=` filter (matching legacy enquiries as `Direct`) and dynamic `sources` list.
- **Public Capture (`apps/web`):**
  - `apps/web/src/lib/attribution.ts` + `AttributionCapture.tsx`: Zero-dependency first-touch utility persisting `utm_*`, external `document.referrer`, and `firstLandingPage` in `sessionStorage` across internal Next.js navigations (explicitly skipping `/admin/*`).
  - `apps/web/src/components/forms/useCf7Form.tsx`: Automatically attaches `attribution` (including current `conversionPage`) on public lead submits and pushes `{ event: "lead_form_submitted", conversion_page, utm_source, utm_campaign }` to `window.dataLayer` when present.
- **Enquiries Inbox (`INBOX -> Enquiries`):** Added Source channel filter dropdown, compact Source & Page badges in the list, and a Lead Attribution detail card in the modal.

---

### Phase 4 — Analytics & Heatmaps Hub

- **MongoDB Snapshot Cache & Sync Service:**
  - `apps/api/src/models/analytics-snapshot.ts`: Created `analyticsPageSnapshots` collection (`slug`, `range`, `sessions`, `pageviews`, `avgEngagementSec`, `topSource`, `gscClicks`, `gscImpressions`, `gscCtr`, `gscPosition`, `syncedAt`).
  - `.env.example` & `apps/api/src/env.ts`: Added optional server-only `GA4_PROPERTY_ID`, `GSC_SITE_URL`, and `GOOGLE_SERVICE_ACCOUNT_JSON`.
  - `apps/api/src/lib/google-analytics.ts`: Zero-extra-dependency RS256 Google Service Account OAuth + GA4 Data API + Search Console API client, URL-to-slug normalizer, and bulk snapshot upserter.
  - `GET /api/admin/marketing/analytics?range=7d|30d|90d` & `POST /api/admin/marketing/analytics/sync`: Gracefully returns `{ connected: { ga4: false, gsc: false }, ... }` without errors when Google credentials are absent while always returning live first-party CRM enquiry counts per `conversionPage`.
- **Admin UI (`/admin/marketing/analytics`):**
  - **Connection Status Banner** for GA4, Google Search Console, and Microsoft Clarity (with link to `/admin/marketing/tracking`).
  - **Top KPI Row (4 cards):** `Total Sessions`, `Organic Search Clicks`, `Search Impressions`, and live `Website Enquiries` with `7d / 30d / 90d` toggle and `Sync Now` button.
  - **Per-Page Performance Table:** Merges every published CMS page with Sessions, Top Source, GSC Clicks, Avg. Position, CRM Enquiries, and a **View Heatmap ↗** deep-link opening Microsoft Clarity pre-filtered to that exact page URL.

---

### Phase 5 — User Roles for Audit Attribution + Website Forms Directory

- **6 Team User Roles & Full Audit Attribution:**
  - `packages/schemas/src/users.ts`: `USER_ROLES` and `USER_ROLE_LABELS` in exact order: `Admin`, `Manager`, `Designer`, `Developer`, `QA Engineer`, `Marketing` (backwards-compatible with legacy `editor` accounts).
  - `apps/api`: Widened auth/token verification and removed legacy `requireRole("admin")` / `isAdmin` restrictions so all 6 roles have full Admin Panel access. Updated `requireAuth`, `AuditLog`, and `audit()` to record `actorName` and `actorRole` on every logged change.
  - `apps/web`: Updated `/admin/users` Create/Edit role dropdown & table badges, sidebar user role pill (`AdminShell.tsx`), `Account.tsx`, `Activity.tsx`, and Dashboard `Recent activity` to show `Name (Role)`.
- **Website Forms Directory (5 Categories, 17 Placements):**
  - `packages/schemas/src/forms.ts`: Shared `WEBSITE_FORMS_REGISTRY` covering all 17 placements:
    1. **General Enquiry (`general_enquiry`) — 9:** Home, Service, Biometric Suite, PMS, IDC Adapter, Clients & Partners, Our Company, Contact Us (Main CTA), and Header (Get in Touch Form).
    2. **Project Pitch & Tech Challenge (`project_pitch`) — 3:** Home Slider, Home Tech Challenges, Service Page Cover.
    3. **Strategy Call Booking (`strategy_call`) — 2:** Service Page Strategy Call, Clients & Partners Strategy Call.
    4. **Partnership Application (`partnership`) — 2:** Home Become a Partner, Clients & Partners Become a Partner.
    5. **Careers / Job Application (`careers`) — 1:** Home Join the Team.
  - Added optional `formCategory`, `formName`, and `sourcePage` to both `Lead` and `CareerApplication` schemas/models/routes without changing any validation rules.
  - Wired non-invasive trigger metadata across `Popups.tsx`, `useCf7Form.tsx`, `ContactForm.tsx`, `PartnerForm.tsx`, `CareerForm.tsx`, `Header.tsx`, and all CTA/banner section components.
  - Added `GET /api/admin/marketing/forms`, sidebar link `MARKETING & SEO -> Forms` (`/admin/marketing/forms`) with 5 category cards and the filterable 17-placement table.
  - Upgraded `INBOX -> Enquiries` and `INBOX -> Job applications` with **Form Submitted** & **Submitted From Page** columns/modal rows (`Legacy / Unspecified` fallback for older submissions) plus **Form Category** and **Source Page** filters on Enquiries.

---

## Environment Variables (Optional Server-Only Additions)

Added to `.env.example` (only needed when enabling live GA4/GSC API syncing):

```env
# Numeric GA4 Property ID (e.g. 123456789)
# GA4_PROPERTY_ID=
# Google Search Console property URL (e.g. https://jamipartners.com/ or sc-domain:jamipartners.com)
# GSC_SITE_URL=
# Google Cloud Service Account JSON (raw JSON string or base64-encoded JSON) with GA4 Viewer + GSC Read roles
# GOOGLE_SERVICE_ACCOUNT_JSON=
```

No database migration scripts are required — all MongoDB schema additions (`marketingSettings`, `analyticsPageSnapshots`, `Lead.attribution`, `Lead/Career.form*`, `AuditLog.actorName/actorRole`, `Page.seo.*`) are additive and backwards-compatible.

---

## Verification Status

- `pnpm check` (`typecheck` across all 4 packages, `eslint`, `prettier --check`): **0 errors / 0 warnings**
- `pnpm build` (Next.js `--webpack` 34/34 routes + `apps/api` esbuild bundle): **0 errors**
- Live end-to-end verification suite: **67 / 67 checks passed (0 failed)** covering all 10 public pages, `/robots.txt`, `/sitemap.xml`, JSON-LD (`Organization` & `FAQPage`), CSP isolation on `/admin/*`, all 16 authenticated admin routes, non-admin role login & full access, `AuditLog` `actorName`/`actorRole` recording, form validation integrity, attribution + form-source persistence & filtering, Forms directory counts, and Analytics Hub CRM enquiry rollups.
