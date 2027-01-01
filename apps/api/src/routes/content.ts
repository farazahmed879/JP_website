import {
  DEFAULT_SITE_LAYOUT,
  slugSchema,
  withoutHiddenLinks,
  type Navigation,
  type SiteLayout,
} from "@jp/schemas";
import { Router } from "express";
import mongoose from "mongoose";
import { caseStudyOut, clientLogoOut } from "../lib/serialize";
import { HttpError } from "../middleware/errors";
import { parseOr400 } from "../middleware/validate";
import { CaseStudyModel, ClientLogoModel } from "../models/collections";
import { PageModel } from "../models/page";
import { Setting } from "../models/setting";
import { RedirectModel } from "../models/redirect";

/**
 * Published content, read by the Next.js server (which caches it until a publish revalidates it).
 * Read-only and public: it is the same content the site shows.
 */
export const contentRouter = Router();

contentRouter.use((_req, res, next) => {
  res.set("Cache-Control", "no-cache");
  next();
});

/** Every published page: path, title, description, updatedAt, and noIndex (static generation, sitemap, llms.txt). */
contentRouter.get("/pages", async (_req, res) => {
  const pages = await PageModel.find(
    { hidden: mongoose.trusted({ $ne: true }) },
    { slug: 1, title: 1, publishedAt: 1, updatedAt: 1, "published.seo": 1 },
  )
    .sort({ slug: 1 })
    .lean();
  res.json({
    pages: pages.map((p) => {
      const seo = (
        p.published as { seo?: { title?: string; description?: string; noIndex?: boolean } }
      ).seo;
      return {
        slug: p.slug,
        title: seo?.title ?? p.title,
        description: seo?.description ?? "",
        publishedAt: p.publishedAt,
        updatedAt: p.updatedAt ?? p.publishedAt,
        noIndex: Boolean(seo?.noIndex),
      };
    }),
  });
});

/** GET /api/content/page?slug=products/idc-adaptor ("" or no slug = home). */
contentRouter.get("/page", async (req, res) => {
  const slug = parseOr400(slugSchema, typeof req.query.slug === "string" ? req.query.slug : "");
  const page = await PageModel.findOne({ slug }, { published: 1, hidden: 1 }).lean();
  if (!page || page.hidden) throw new HttpError(404, "Page not found"); // hidden = not on the site
  res.json({ page: { slug, ...page.published } });
});

contentRouter.get("/navigation", async (_req, res) => {
  const doc = await Setting.findOne({ key: "navigation" }).lean();
  if (!doc) throw new HttpError(404, "Navigation not found");
  // Hidden pages are not on the site, so the menus must not link to them either.
  const hidden = await PageModel.find({ hidden: true }, { slug: 1, _id: 0 }).lean();
  const hiddenPaths = new Set(hidden.map((p) => `/${p.slug}`));
  res.json({ navigation: withoutHiddenLinks(doc.value as Navigation, hiddenPaths) });
});

contentRouter.get("/case-studies", async (_req, res) => {
  const items = await CaseStudyModel.find({ hidden: false }).sort({ order: 1 }).lean();
  res.json({ items: items.map(caseStudyOut) });
});

contentRouter.get("/client-logos", async (_req, res) => {
  const items = await ClientLogoModel.find({ hidden: false }).sort({ order: 1 }).lean();
  res.json({ items: items.map(clientLogoOut) });
});

/** Old URL -> new URL, checked by the site when no page exists at a path. */
contentRouter.get("/redirects", async (_req, res) => {
  const items = await RedirectModel.find({}, { from: 1, to: 1, permanent: 1, _id: 0 }).lean();
  res.json({ items });
});

/** Site-wide responsive layout defaults (container side margins & max content widths per screen). */
contentRouter.get("/site-layout", async (_req, res) => {
  const doc = await Setting.findOne({ key: "site-layout" }).lean();
  res.json({ layout: (doc?.value as SiteLayout | undefined) ?? DEFAULT_SITE_LAYOUT });
});
