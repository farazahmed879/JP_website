# Jami Partners website

Pixel-perfect rebuild of jamipartners.com (previously WordPress) with an admin panel.

| Part                              | Tech                              | Folder             |
| --------------------------------- | --------------------------------- | ------------------ |
| Public site + admin UI (`/admin`) | Next.js 16 (App Router), React 19 | `apps/web`         |
| API, auth, uploads                | Express 5, MongoDB Atlas          | `apps/api`         |
| Shared validation                 | Zod 4                             | `packages/schemas` |
| Seed content (the current site)   | TypeScript data                   | `packages/content` |

The browser only talks to the Next.js origin; Next.js forwards `/api/*` to Express, so auth
cookies are first-party and no CORS is needed.

## Getting started

Requirements: Node 24.7+ (see `.nvmrc`), pnpm 10, a MongoDB Atlas database.

```bash
pnpm install
cp .env.example .env    # then set DATABASE_URL and the secrets
pnpm --filter @jp/api seed   # load the site content into MongoDB (safe to re-run)
pnpm dev                # site on :3000, API on :4100
```

The site reads every page from the API, so the API must be running (and seeded) for `pnpm dev`
and `pnpm build`.

### First admin account

The seed creates the first admin only when the database has no users yet:

```bash
SEED_ADMIN_EMAIL=admin SEED_ADMIN_PASSWORD='starter-password' pnpm --filter @jp/api seed
```

The sign-in ID can be an email address or a plain username such as `admin`. The seeded
password (8+ characters) counts as a default password: a blinking warning stays at the top of
the admin panel until the admin sets their own (12+ characters) under My account. Users an
admin creates, or whose password an admin resets, get the same warning.

Further users are added by an admin in the admin panel. `seed --force` overwrites the page
content with the seed data again (users are never touched).

## Commands

| Command                                    | What it does                             |
| ------------------------------------------ | ---------------------------------------- |
| `pnpm dev`                                 | Run the site and API in watch mode       |
| `pnpm build`                               | Production build of every package        |
| `pnpm check`                               | Type-check, lint and formatting check    |
| `pnpm format`                              | Format the code with Prettier            |
| `pnpm --filter @jp/api seed`               | Load seed content and the first admin    |
| `pnpm --filter @jp/content media:manifest` | Re-scan image sizes in `apps/web/public` |

Component preview (development only): http://localhost:3000/dev/components

## How the styling works

To stay pixel-identical, the original theme CSS is ported as-is (see `tools/legacy-import`) and
loaded in the same order as on WordPress: `apps/web/src/styles/site.css`. Components render the
same HTML structure and class names as the old theme.

- Do not reformat or reorder `styles/legacy/*`. Put new rules in `styles/site/additions.css`.
- jQuery, Slick, AOS and Font Awesome are replaced by small components in
  `apps/web/src/components` that keep the same class names (`slick-*`, `data-aos`, `fas fa-*`).

## Admin panel (`/admin`)

Sign in at `/admin/login` (create the first admin with the seed command above).

| Screen           | What it does                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| Pages            | Edit text, images and sections; save a draft, preview it with the real layout, publish, history |
| Menus & footer   | Header menu, mega-menus and footer links (saving publishes)                                     |
| Case studies     | "Success stories" cards: add, edit, hide, reorder                                               |
| Client logos     | The logo strip: add, edit, hide, reorder                                                        |
| Media library    | Upload images (JPEG, PNG, WebP, GIF, AVIF; 10 MB) and set their alt text                        |
| Enquiries / Jobs | Contact, partner and career form submissions; notes, archive, CV download                       |
| Redirects        | Send an old address to a new one (only used when no page exists at the old address)             |
| Users, Activity  | Admins only: accounts and roles, and the log of every change and sign-in                        |

The editing forms are generated from the Zod schemas in `packages/schemas` (converted to JSON
Schema on the server), so a field added to a section schema appears in the admin automatically.
Fields that only control layout are grouped under "Advanced".

## How content and publishing work

- Pages are stored in MongoDB as an ordered list of typed sections, validated with the Zod
  schemas in `packages/schemas`. Content is plain text: no HTML from the database is ever rendered.
- Each page has a published version (what the site shows) and an optional draft. Publishing saves
  a numbered version (for history and restore) and tells Next.js to refresh that page through
  `POST /internal/revalidate`, protected by `REVALIDATE_SECRET`. Pages are otherwise served
  from cache, so the site stays fast and keeps working if the API is briefly down.
- Uploaded images are stored in `STORAGE_DIR/media` and served at `/media/<file>`. CVs from the
  career form go to `STORAGE_DIR/private` and can only be downloaded by a signed-in user.
  Keep `STORAGE_DIR` on a persistent volume and back it up.

## SEO and AI answer engines

- Every page has its title, description, canonical URL, Open Graph and Twitter tags (pages without
  their own sharing image use the generated `/og-default.png`).
- Structured data (JSON-LD): Organization and WebSite on every page; WebPage (or AboutPage /
  ContactPage) and breadcrumbs per page.
- `/sitemap.xml`, `/robots.txt`, `/llms.txt` and `/llms-full.txt` are generated from the
  published content and refresh automatically when something is published.
- `NEXT_PUBLIC_SITE_URL` must be the real address (e.g. `https://jamipartners.com`) **when the site
  is built**: it is used for canonical URLs, the sitemap and the security policy.
- On a staging server set `SEARCH_INDEXING=off` so it is never indexed.

## Docker (production)

**Production runs as a Portainer stack:** `docker-compose.yml`, read from GitHub. It uses
images from Docker Hub (pushed with `deploy/build-images.ps1`) and Caddy in front for HTTPS. The
steps are in [DEPLOY.md](DEPLOY.md).

Two images, built from the repo root. `docker-compose.build.yml` builds and runs them on any Docker
host:

| Service  | Image              | Dockerfile            | Port                         |
| -------- | ------------------ | --------------------- | ---------------------------- |
| `jp-web` | `jamipartners/web` | `apps/web/Dockerfile` | 3000, published on 127.0.0.1 |
| `jp-api` | `jamipartners/api` | `apps/api/Dockerfile` | 4100, internal only          |

```bash
cp .env.example .env   # then fill in production values (see below)
docker compose -f docker-compose.build.yml build
docker compose -f docker-compose.build.yml up -d
docker compose -f docker-compose.build.yml logs -f
```

- **.env on the server:** `NEXT_PUBLIC_SITE_URL=https://jamipartners.com`, `DATABASE_URL`,
  `JWT_ACCESS_SECRET`, `REVALIDATE_SECRET` (both random, 32+ characters). The compose file sets
  `NODE_ENV`, ports and internal URLs itself. Secrets are read when the containers start and are
  never copied into an image.
- **No address in the image:** the web container reads the site address (`SITE_URL`, set from
  `NEXT_PUBLIC_SITE_URL`) and `SEARCH_INDEXING` when it starts, so one image runs on any address.
  Auth cookies are Secure (`__Host-` prefix) whenever that address is https.
- The site is built without the API. Each page is rendered on its first request, then cached until
  it is published again.
- **First admin** (only on an empty database):
  `docker compose -f docker-compose.build.yml run --rm -e SEED_ADMIN_EMAIL=admin -e SEED_ADMIN_PASSWORD='starter-password' jp-api node dist/seed.js`
- **Uploads** (images and CVs) are kept in the `storage` volume. Back it up together with the
  database.
- **HTTPS:** put Caddy or another reverse proxy in front of `127.0.0.1:3000`. The web container
  must only be reachable through that proxy: the API takes the visitor's IP from the
  `X-Forwarded-For` header the proxy sets (rate limits and the activity log rely on it).
- MongoDB Atlas must allow the server's IP address (Network Access).
- Both images run as the unprivileged `node` user and have health checks (`/api/health` and
  `/robots.txt`).

## Security

- Sign-in: argon2id password hashes, a 15-minute access token and a rotating refresh token in
  httpOnly, SameSite=Strict cookies. Reusing an old refresh token ends the session.
- Accounts lock for 15 minutes after 5 failed sign-ins; sign-in, refresh, forms and the admin API
  are rate-limited.
- Every request that changes data must come from the site's own origin (`NEXT_PUBLIC_SITE_URL`).
- Two roles: `admin` (everything, including users and the activity log) and `editor` (content,
  media and leads). Admin actions are recorded in the activity log.
- Uploaded files are checked by their content, not their name; SVG is refused.
- The site sends a Content-Security-Policy (only this origin may load scripts, styles, fonts and
  frames; no plugins, no framing by other sites). When adding a third-party service, add its origin
  in `apps/web/next.config.ts`.

## Notes

- Next.js uses webpack (`--webpack`) because Turbopack needs native binaries, which Windows
  Application Control blocks on the main development machine. Production builds run in Linux
  Docker images and are not affected.
