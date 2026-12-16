# Legacy import (one-off)

How the live WordPress theme was brought into `apps/web`. You only need this to re-import.

1. Download the live pages and theme CSS into a folder (`<liveDir>`):
   - `html/*.html`: the 8 pages
   - `css/child.css` (jamipartner-child/style.css) and `css/parent.css` (jamipartner/style.css)
   - `vendor/bootstrap.css` (4.0.0), `vendor/slick.css`, `vendor/slick-theme.css` (1.8.1)
2. Reduce Bootstrap to the selectors the pages use: replace `<liveDir>` in
   `purge-bootstrap.config.cjs`, then run `npx purgecss --config purge-bootstrap.config.cjs`.
3. Port the CSS: `node port-css.mjs <liveDir> ../../apps/web/src/styles`

`port-css.mjs` strips comments, points image URLs to `/assets/`, swaps the font name for the
self-hosted `var(--font-plex)`, replaces the 3 Font Awesome chevrons with an SVG mask, and splits the
child theme into 3 files **in the original rule order**, so the cascade is unchanged. The output was
checked to be identical to the original apart from those 3 icon rules.

Images: `wp-content/themes/jamipartner-child/assets/images` → `apps/web/public/assets/images`,
`wp-content/uploads` → `apps/web/public/uploads`.
