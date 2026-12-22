import {
  type NavPlacement,
  applyNavPlacements,
  navPlacementsSchema,
  navigationSchema,
  pageContentSchema,
  removeNavLinks,
  slugSchema,
} from "@jp/schemas";
import { Router } from "express";
import { z } from "zod";
import { audit } from "../../lib/audit";
import { revalidate, tags } from "../../lib/revalidate";
import { HttpError } from "../../middleware/errors";
import { parseOr400 } from "../../middleware/validate";
import { logger } from "../../logger";
import { PageModel, PageVersion } from "../../models/page";
import { Setting } from "../../models/setting";
import { User } from "../../models/user";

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
  /** Where to link the page in the menus once it is published. */
  navPlacements: navPlacementsSchema.optional(),
});

/**
 * Add the menu links chosen when the page was created (on its first publish, or when it is shown).
 * Returns what the menus became, or null when there was nothing to add. A failure is logged and
 * reported, never blocking the publish: the links can still be added under Menus & footer.
 */
async function applyPendingNav(
  page: { slug: string; pendingNav?: unknown },
  userId: string,
): Promise<{ added: number; revalidated: boolean } | { error: string } | null> {
  const parsed = navPlacementsSchema.safeParse(page.pendingNav ?? []);
  const placements: NavPlacement[] = parsed.success ? parsed.data : [];
  if (placements.length === 0) return null;
  try {
    const doc = await Setting.findOne({ key: "navigation" });
    if (!doc) return { error: "Menus not found" };
    const current = navigationSchema.parse(doc.value);
    const value = navigationSchema.parse(applyNavPlacements(current, `/${page.slug}`, placements));
    doc.value = value;
    doc.updatedBy = userId as never;
    doc.markModified("value");
    await doc.save();
    return { added: placements.length, revalidated: await revalidate(tags.navigation) };
  } catch (err) {
    logger.error({ err, slug: page.slug }, "adding the new page to the menus failed");
    return { error: "The page could not be added to the menus" };
  }
}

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

type PageDocument = Awaited<ReturnType<typeof findPage>>;

/**
 * The page's revision: published version plus the time the draft last changed. The editor sends
 * the revision it loaded as `?base=`; a different one means someone else changed the page since.
 */
function revisionOf(page: { version: number; draftUpdatedAt?: Date | null }) {
  return `${page.version}.${page.draftUpdatedAt ? page.draftUpdatedAt.getTime() : 0}`;
}

/**
 * Refuse a change made from an out-of-date copy of the page (409), so one editor can't silently
 * overwrite another's work. `?force=1` overwrites on purpose; a request without `base` is not
 * checked.
 */
async function assertBase(query: Record<string, unknown>, page: PageDocument) {
  const base = typeof query.base === "string" ? query.base : undefined;
  if (base === undefined || query.force === "1" || base === revisionOf(page)) return;
  const draftNewer = (page.draftUpdatedAt?.getTime() ?? 0) > page.publishedAt.getTime();
  const byId = draftNewer ? page.draftUpdatedBy : page.publishedBy;
  const by = byId ? await User.findById(byId, { name: 1 }).lean() : null;
  const at = draftNewer && page.draftUpdatedAt ? page.draftUpdatedAt : page.publishedAt;
  const who = by?.name ?? "Someone else";
  throw new HttpError(
    409,
    `${who} ${draftNewer ? "saved a draft of" : "published"} this page after you opened it.`,
    { conflict: "page_changed", by: who, at: at.toISOString() },
  );
}

pagesRouter.get("/", async (_req, res) => {
  const pages = await PageModel.find(
    {},
    {
      slug: 1,
      title: 1,
      version: 1,
      publishedAt: 1,
      draftUpdatedAt: 1,
      draft: 1,
      hidden: 1,
      pendingFirstPublish: 1,
    },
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
      pendingFirstPublish: p.pendingFirstPublish === true,
    })),
  });
});

/**
 * Create a page from the admin. It starts hidden, with its starting content as both version 1 and
 * the draft: the editor opens it ready to edit, and the first publish puts it on the site.
 */
pagesRouter.post("/", async (req, res) => {
  const { slug, title, content, navPlacements } = parseOr400(createPageSchema, req.body);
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
      draft: content,
      version: 1,
      publishedAt: now,
      publishedBy: req.user!.id as never,
      draftUpdatedAt: now,
      draftUpdatedBy: req.user!.id as never,
      hidden: true,
      pendingFirstPublish: true,
      pendingNav: navPlacements?.length ? navPlacements : null,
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
  await audit(req, "page.create", `page:${slug}`, {
    meta: { title, version: 1, menus: navPlacements?.map((p) => p.area) ?? [] },
  });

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
      pendingFirstPublish: true,
    },
    revalidated,
  });
});

pagesRouter.get("/item", async (req, res) => {
  const page = await PageModel.findOne({ slug: slugOf(req.query) }).lean();
  if (!page) throw new HttpError(404, "Page not found");
  res.json({ page: { ...page, revision: revisionOf(page) } });
});

/** Save the draft. Validated against the section schemas, so the site can always render it. */
pagesRouter.put("/draft", async (req, res) => {
  const slug = slugOf(req.query);
  const content = parseOr400(pageContentSchema, req.body);
  const page = await findPage(slug);
  await assertBase(req.query, page);
  page.draft = content;
  page.draftUpdatedAt = new Date();
  page.draftUpdatedBy = req.user!.id as never;
  await page.save();
  await audit(req, "page.draft_saved", `page:${slug}`);
  res.json({ ok: true, draftUpdatedAt: page.draftUpdatedAt, revision: revisionOf(page) });
});

pagesRouter.delete("/draft", async (req, res) => {
  const slug = slugOf(req.query);
  const page = await findPage(slug);
  await assertBase(req.query, page);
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
  await assertBase(req.query, page);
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
  const firstPublish = page.pendingFirstPublish === true;
  const pendingNav = page.pendingNav;
  if (firstPublish) {
    page.hidden = false; // a new page goes on the site with its first publish
    page.pendingFirstPublish = false;
    page.pendingNav = null;
  }
  await page.save();
  // ...and its menu links with it.
  const menus = firstPublish ? await applyPendingNav({ slug, pendingNav }, req.user!.id) : null;
  await audit(req, "page.publish", `page:${slug}`, { meta: { version, firstPublish, menus } });

  // A first publish shows the page, so menu links to it (in the menus already) appear too.
  const revalidated = await revalidate(
    tags.page(slug),
    tags.pages,
    ...(firstPublish ? [tags.navigation] : []),
  );
  res.json({ ok: true, version, revalidated, revision: revisionOf(page), firstPublish, menus });
});

/** Hide a page from the site or show it again. Its content and history are kept. */
pagesRouter.post("/visibility", async (req, res) => {
  const slug = slugOf(req.query);
  const { hidden } = parseOr400(z.object({ hidden: z.boolean() }), req.body);
  if (slug === "" && hidden) throw new HttpError(409, "The home page can't be hidden");
  const page = await findPage(slug);
  // Showing a new page before its first publish puts it on the site, so its menu links go too.
  const pendingNav = !hidden && page.pendingFirstPublish ? page.pendingNav : null;
  page.hidden = hidden;
  page.pendingFirstPublish = false; // shown or hidden on purpose: publishing no longer changes it
  page.pendingNav = null;
  await page.save();
  if (pendingNav) await applyPendingNav({ slug, pendingNav }, req.user!.id);
  await audit(req, hidden ? "page.hide" : "page.show", `page:${slug}`);
  // The site's menus leave out links to hidden pages, so they change too.
  const revalidated = await revalidate(tags.page(slug), tags.pages, tags.navigation);
  res.json({ ok: true, hidden, revalidated });
});

/**
 * Delete a page with its draft and history, and take its links out of the menus so nothing
 * points to a missing page. Never the home page. The admin confirms first (a live page by typing
 * its address); links inside other pages' content are not changed.
 */
pagesRouter.delete("/", async (req, res) => {
  const slug = slugOf(req.query);
  if (slug === "") throw new HttpError(409, "The home page can't be deleted");
  const page = await findPage(slug);
  await PageModel.deleteOne({ _id: page._id });
  await PageVersion.deleteMany({ slug });

  let menuLinksRemoved = 0;
  try {
    const doc = await Setting.findOne({ key: "navigation" });
    if (doc) {
      const { nav, removed } = removeNavLinks(navigationSchema.parse(doc.value), `/${slug}`);
      if (removed > 0) {
        doc.value = navigationSchema.parse(nav);
        doc.updatedBy = req.user!.id as never;
        doc.markModified("value");
        await doc.save();
        menuLinksRemoved = removed;
      }
    }
  } catch (err) {
    logger.error({ err, slug }, "removing a deleted page from the menus failed");
  }

  await audit(req, "page.delete", `page:${slug}`, {
    meta: { title: page.title, wasLive: !page.hidden, menuLinksRemoved },
  });
  const revalidated = await revalidate(
    tags.page(slug),
    tags.pages,
    ...(menuLinksRemoved > 0 ? [tags.navigation] : []),
  );
  res.json({ ok: true, revalidated, menuLinksRemoved });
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
  await assertBase(req.query, page);
  page.draft = old.content;
  page.draftUpdatedAt = new Date();
  page.draftUpdatedBy = req.user!.id as never;
  await page.save();
  await audit(req, "page.restore_to_draft", `page:${slug}`, { meta: { version } });
  res.json({ ok: true, revision: revisionOf(page) });
});
