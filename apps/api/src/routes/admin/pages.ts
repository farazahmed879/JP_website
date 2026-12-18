import { pageContentSchema, slugSchema } from "@jp/schemas";
import { Router } from "express";
import { z } from "zod";
import { audit } from "../../lib/audit";
import { revalidate, tags } from "../../lib/revalidate";
import { HttpError } from "../../middleware/errors";
import { parseOr400 } from "../../middleware/validate";
import { PageModel, PageVersion } from "../../models/page";

/**
 * Page editing: save a draft (as often as you like), publish it (the site updates), see the
 * history of published versions and restore one into the draft. `?slug=` identifies the page.
 */
export const pagesRouter = Router();

const slugOf = (query: Record<string, unknown>) =>
  parseOr400(slugSchema, typeof query.slug === "string" ? query.slug : "");

const RESERVED_SLUGS = new Set(["admin", "api", "media", "internal", "assets"]);

const createPageSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1, "Title is required").max(200),
  content: pageContentSchema,
});

function duplicateSlugError(slug: string) {
  return new HttpError(409, `A page at "/${slug}" already exists`, {
    slug: "A page with this path already exists.",
  });
}

async function findPage(slug: string) {
  const page = await PageModel.findOne({ slug });
  if (!page) throw new HttpError(404, "Page not found");
  return page;
}

pagesRouter.get("/", async (_req, res) => {
  const pages = await PageModel.find(
    {},
    { slug: 1, title: 1, version: 1, publishedAt: 1, draftUpdatedAt: 1, draft: 1, hidden: 1 },
  )
    .sort({ slug: 1 })
    .lean();
  res.json({
    pages: pages.map((p) => ({
      slug: p.slug,
      title: p.title,
      version: p.version,
      publishedAt: p.publishedAt,
      hasDraft: p.draft !== null,
      draftUpdatedAt: p.draftUpdatedAt,
      hidden: p.hidden === true,
    })),
  });
});

/** Create a new page in MongoDB, record version 1, audit log, and revalidate the page list. */
pagesRouter.post("/", async (req, res) => {
  const { slug, title, content } = parseOr400(createPageSchema, req.body);
  const firstSegment = slug.split("/")[0];
  if (firstSegment && RESERVED_SLUGS.has(firstSegment)) {
    throw new HttpError(400, "Invalid data", { slug: "This URL prefix is reserved." });
  }
  if (await PageModel.exists({ slug })) throw duplicateSlugError(slug);

  const now = new Date();
  let page;
  try {
    page = await PageModel.create({
      slug,
      title,
      published: content,
      draft: null,
      version: 1,
      publishedAt: now,
      publishedBy: req.user!.id as never,
      draftUpdatedAt: null,
      draftUpdatedBy: null,
      hidden: false,
    });
  } catch (err) {
    if (typeof err === "object" && err && (err as { code?: number }).code === 11000) {
      throw duplicateSlugError(slug);
    }
    throw err;
  }

  await PageVersion.create({
    slug,
    version: 1,
    content,
    publishedAt: now,
    publishedBy: req.user!.id,
  });
  await audit(req, "page.create", `page:${slug}`, { meta: { title, version: 1 } });

  const revalidated = await revalidate(tags.page(slug), tags.pages);
  res.status(201).json({
    page: {
      slug: page.slug,
      title: page.title,
      version: page.version,
      publishedAt: page.publishedAt,
      hasDraft: page.draft !== null,
      draftUpdatedAt: page.draftUpdatedAt,
      hidden: page.hidden === true,
    },
    revalidated,
  });
});

pagesRouter.get("/item", async (req, res) => {
  const page = await PageModel.findOne({ slug: slugOf(req.query) }).lean();
  if (!page) throw new HttpError(404, "Page not found");
  res.json({ page });
});

/** Save the draft. Validated against the section schemas, so the site can always render it. */
pagesRouter.put("/draft", async (req, res) => {
  const slug = slugOf(req.query);
  const content = parseOr400(pageContentSchema, req.body);
  const page = await findPage(slug);
  page.draft = content;
  page.draftUpdatedAt = new Date();
  page.draftUpdatedBy = req.user!.id as never;
  await page.save();
  await audit(req, "page.draft_saved", `page:${slug}`);
  res.json({ ok: true, draftUpdatedAt: page.draftUpdatedAt });
});

pagesRouter.delete("/draft", async (req, res) => {
  const slug = slugOf(req.query);
  const page = await findPage(slug);
  page.draft = null;
  page.draftUpdatedAt = null;
  await page.save();
  await audit(req, "page.draft_discarded", `page:${slug}`);
  res.status(204).end();
});

/** Publish the draft: it becomes the live content, the old version goes to history. */
pagesRouter.post("/publish", async (req, res) => {
  const slug = slugOf(req.query);
  const page = await findPage(slug);
  if (!page.draft) throw new HttpError(409, "Nothing to publish: save a draft first");
  const content = parseOr400(pageContentSchema, page.draft); // re-check: schemas may have changed

  const version = page.version + 1;
  const now = new Date();
  await PageVersion.create({ slug, version, content, publishedAt: now, publishedBy: req.user!.id });
  page.published = content;
  page.version = version;
  page.publishedAt = now;
  page.publishedBy = req.user!.id as never;
  page.draft = null;
  page.draftUpdatedAt = null;
  await page.save();
  await audit(req, "page.publish", `page:${slug}`, { meta: { version } });

  const revalidated = await revalidate(tags.page(slug), tags.pages);
  res.json({ ok: true, version, revalidated });
});

/** Hide a page from the site or show it again. Its content and history are kept. */
pagesRouter.post("/visibility", async (req, res) => {
  const slug = slugOf(req.query);
  const { hidden } = parseOr400(z.object({ hidden: z.boolean() }), req.body);
  if (slug === "" && hidden) throw new HttpError(409, "The home page can't be hidden");
  const page = await findPage(slug);
  page.hidden = hidden;
  await page.save();
  await audit(req, hidden ? "page.hide" : "page.show", `page:${slug}`);
  const revalidated = await revalidate(tags.page(slug), tags.pages);
  res.json({ ok: true, hidden, revalidated });
});

pagesRouter.get("/versions", async (req, res) => {
  const slug = slugOf(req.query);
  const versions = await PageVersion.find({ slug }, { content: 0 })
    .sort({ version: -1 })
    .limit(50)
    .lean();
  res.json({ versions });
});

/** Copy an old version into the draft (review it, then publish). */
pagesRouter.post("/restore", async (req, res) => {
  const slug = slugOf(req.query);
  const { version } = parseOr400(z.object({ version: z.coerce.number().int().min(1) }), req.query);
  const old = await PageVersion.findOne({ slug, version }).lean();
  if (!old) throw new HttpError(404, "Version not found");
  const page = await findPage(slug);
  page.draft = old.content;
  page.draftUpdatedAt = new Date();
  page.draftUpdatedBy = req.user!.id as never;
  await page.save();
  await audit(req, "page.restore_to_draft", `page:${slug}`, { meta: { version } });
  res.json({ ok: true });
});
