# Build Summary — `261231-UXChanges-v1`

**Branch:** `261231-UXChanges-v1` (branched from merged `261228-AdminUX-v3` + `development` at `36f4c00`)  
**Date:** December 31, 2026  
**Verification:** `pnpm check` (`typecheck`, `lint`, `format:check`) — **0 errors, 0 warnings**; `pnpm build` (`apps/web --webpack` + `apps/api`) — **0 errors**; 21/21 live E2E API & route checks passing.

---

## 1. Page Builder Inspector UX Improvements

### 1.1 Compact Numeric Corner Radius Input (`00362f0`)

- Added a compact numeric `Corner radius (px)` input across **all components, groups, and sections** in the Right Inspector.
- Reads the live computed `borderTopLeftRadius` from the preview iframe via `LivePreviewBridge.tsx` and displays the current pixel value (including `0` when sharp corners apply).
- Emits clean per-breakpoint CSS rules via `responsiveCss.ts` and persists cleanly in `section-base.ts`.
- **Files:** `packages/schemas/src/section-base.ts`, `apps/web/src/components/admin/editor/RightInspector.tsx`, `apps/web/src/components/admin/editor/LivePreviewBridge.tsx`, `apps/web/src/components/sections/responsiveCss.ts`

### 1.2 Live Computed Typography, Alignment & Color Values (`280e846`)

- Updated `LivePreviewBridge.tsx`, `FigmaColorControl.tsx`, and `RightInspector.tsx` so **Typography**, **Font Weight**, **Alignment**, **Text Color**, **Highlight Color**, **Background Color**, and **Border Color** display the active element's real live computed values rather than blank/unselected states.
- When a selected element or section has zero/transparent styling, displays explicit `0` / `None (0)` fallback indicators so editors always know the exact active value.
- **Files:** `apps/web/src/components/admin/editor/LivePreviewBridge.tsx`, `apps/web/src/components/admin/editor/FigmaColorControl.tsx`, `apps/web/src/components/admin/editor/RightInspector.tsx`, `apps/web/src/styles/admin.css`

### 1.3 Auto-Expand & Smooth Scroll in Left Layers Panel (`8bc8b5d`)

- Selecting any section or nested component on the canvas now automatically expands its parent section/group in the Left Layers panel and smoothly scrolls the selected row into view (`data-layer-sel-key`).
- **Files:** `apps/web/src/components/admin/editor/PageEditor.tsx`, `apps/web/src/components/admin/editor/LeftPanel.tsx`

---

## 2. Website Forms Studio, Editable Dropdowns (Single/Multi) & Email Routing

### 2.1 Schema, MongoDB Model & API (`8dfbb1e`, `60ae8a8`)

- Extended `packages/schemas/src/forms.ts` with `formFieldConfigSchema`, `formConfigSchema` (`formId`, `recipientEmails`, `heading`, `subheading`, `submitLabel`, `fields`), `PublicFormConfig`, `customFieldsSchema`, `getDefaultFormConfig()`, and `MailRoutingStatus`.
- Added `customFields` support to `contactLeadSchema`, `partnerLeadSchema`, and `careerApplicationSchema` in `packages/schemas/src/leads.ts`, and relaxed `expertise` / `lastRole` string validation so admin-customized or multi-select dropdown values validate cleanly.
- Created `FormConfigModel` (`apps/api/src/models/form-config.ts`, `formConfigs` collection) and added `customFields` to `Lead` and `CareerApplication` models (`apps/api/src/models/lead.ts`).
- Upgraded `GET /api/admin/marketing/forms` to return merged form configurations, effective recipients, and live SMTP configuration status (`MAIL_TO`, `MAIL_TO_CAREERS`, missing `.env` keys).
- Added `PUT /api/admin/marketing/forms/:id` and `POST /api/admin/marketing/forms/:id/reset` (both audit-logged as `marketing.form_update` and `marketing.form_reset`).
- Added public endpoint `GET /api/public/marketing/forms` (strictly whitelists `formId`, `heading`, `subheading`, `submitLabel`, `fields`; **never exposes `recipientEmails` or SMTP settings**).
- Upgraded `apps/api/src/routes/leads.ts` (`resolveFormDelivery`) to validate required custom fields, persist `customFields` in MongoDB, include custom answers in notification emails, and route notifications to per-form `recipientEmails` (falling back to `.env` defaults).

### 2.2 Full-Screen 3-Pane Visual Forms Studio (`/admin/marketing/forms`) (`49877ef`, `60ae8a8`)

- Replaced the table/modal workflow with a full-bleed **3-Pane Studio** (matching Page Editor & Menus Studio, auto-collapsing `AdminShell` sidebar):
  - **Left Panel:** Searchable, category-filterable list of all **17 website form placements** with field counts, active email routing summary, submission counts, and customized indicators.
  - **Center Canvas:** Isolated live preview iframe (`/admin/live-preview/form`) rendering the **actual website form** using real site CSS and exact legacy popup IDs (`#generalForm`, `#partnerForm`, `#JoinOurTeamForm`), complete with Desktop / Tablet / Mobile viewports, device presets, Rotate toggle, Fit/Zoom controls, live SMTP/recipient pill, and **click-to-select** for Top Heading, Fields, and Submit Button.
  - **Right Properties Panel:**
    - **Fields Tab:** Live-editable **Top Heading**, **Subtitle / Intro Text**, and **Submit Button Text**; quick `+ Text`, `+ Paragraph`, `+ Dropdown (Single)`, and `+ Dropdown (Multi)` field creators; reorder (`↑`/`↓`), delete (core identity fields protected), and full inline **Dropdown Selection Mode** (`Single Item` vs `Multiple Items`) + **Dropdown List Items** editor.
    - **Email & Settings Tab:** SMTP status indicator, `.env` fallback display, multi-email recipient tag editor, submit button label, and direct inbox links.

### 2.3 Public Website Forms, Multi-Select Dropdown & Admin Inbox (`8dfbb1e`, `60ae8a8`, `1459778`)

- Created `apps/web/src/components/forms/useFormConfig.tsx` providing `useFormConfig`, `LiveFormCopy`, `validateCustomFields`, `CustomFormFields`, and accessible `MultiSelectDropdown` (using valid `<span>` wrappers inside CF7 `<p>` tags, checkbox checklist, removable selection pills, Escape / click-outside).
- Wired live saved config overrides (custom fields, single/multi dropdowns, editable Top Heading, Subtitle, and Submit Button Text) into `useCf7Form.tsx`, `ContactForm.tsx`, `PartnerForm.tsx`, `CareerForm.tsx`, `FormPopups.tsx`, `ContactBlock.tsx`, and `ContactPageForm.tsx`.
- Updated `Inbox.tsx` to display submitted `customFields` (rendering multi-select arrays as badge chips) and `Activity.tsx` to format `marketing.form_update` and `marketing.form_reset` audit entries.

---

## 3. Architecture & Guardrails Preserved

- Pure CSS only (`admin.css` and `site/additions.css`) — **zero Tailwind CSS**, **`apps/web/src/styles/legacy/*` untouched**.
- Strict TypeScript 6 (`noUncheckedIndexedAccess: true`) & Zod 4 schemas.
- Strict CSP intact; zero third-party tracking scripts loaded inside `/admin/*` or `/admin/live-preview/*`.
- Public APIs never leak SMTP credentials or internal notification recipient email addresses.
