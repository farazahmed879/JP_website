# Jami Partners website

Pixel-perfect rebuild of jamipartners.com (previously WordPress) with an admin panel.

| Part                              | Tech                              | Folder             |
| --------------------------------- | --------------------------------- | ------------------ |
| Public site + admin UI (`/admin`) | Next.js 16 (App Router), React 19 | `apps/web`         |
| API, auth, uploads                | Express 5, MongoDB Atlas          | `apps/api`         |
| Shared validation                 | Zod 4                             | `packages/schemas` |

The browser only talks to the Next.js origin; Next.js forwards `/api/*` to Express, so auth
cookies are first-party and no CORS is needed.

## Getting started

Requirements: Node 24.7+ (see `.nvmrc`), pnpm 10, a MongoDB Atlas database.

```bash
pnpm install
cp .env.example .env    # then set DATABASE_URL and the secrets
pnpm dev                # site on :3000, API on :4100
```

## Commands

| Command       | What it does                          |
| ------------- | ------------------------------------- |
| `pnpm dev`    | Run the site and API in watch mode    |
| `pnpm build`  | Production build of every package     |
| `pnpm check`  | Type-check, lint and formatting check |
| `pnpm format` | Format the code with Prettier         |

Component preview (development only): http://localhost:3000/dev/components

## How the styling works

To stay pixel-identical, the original theme CSS is ported as-is (see `tools/legacy-import`) and
loaded in the same order as on WordPress: `apps/web/src/styles/site.css`. Components render the
same HTML structure and class names as the old theme.

- Do not reformat or reorder `styles/legacy/*`. Put new rules in `styles/site/additions.css`.
- jQuery, Slick, AOS and Font Awesome are replaced by small components in
  `apps/web/src/components` that keep the same class names (`slick-*`, `data-aos`, `fas fa-*`).

## Notes

- Next.js uses webpack (`--webpack`) because Turbopack needs native binaries, which Windows
  Application Control blocks on the main development machine. Production builds run in Linux
  Docker images and are not affected.
