import { pageContentSchema, slugSchema } from "@jp/schemas";
import { randomBytes } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { HttpError } from "../../middleware/errors";
import { parseOr400 } from "../../middleware/validate";

/**
 * Live preview: the page editor sends its unsaved content here while the editor types; the preview
 * pane (/admin/live-preview/<token>) renders it with the real site layout. Kept in memory for a
 * short time, per user, never in the database: nothing reaches the site until Save + Publish.
 */
export const livePreviewRouter = Router();

const TTL_MS = 30 * 60 * 1000;
const MAX_ENTRIES = 300;

type Entry = { user: string; slug: string; content: unknown; expires: number };
const store = new Map<string, Entry>();

function sweep(now: number) {
  for (const [token, e] of store) if (e.expires < now) store.delete(token);
  // Map keeps insertion order: drop the oldest when full.
  while (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value!);
}

const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{32}$/, "Invalid preview token");

/** Body: { content, token? }. Same token again = update that preview. Returns { token }. */
livePreviewRouter.post("/", (req, res) => {
  const slug = parseOr400(slugSchema, typeof req.query.slug === "string" ? req.query.slug : "");
  const body = parseOr400(
    z.object({ content: z.unknown(), token: tokenSchema.optional() }),
    req.body,
  );
  // Same validation as saving a draft, so the preview never shows what can't be saved.
  const content = parseOr400(pageContentSchema, body.content);
  const user = String(req.user!.id);
  const now = Date.now();
  sweep(now);

  let token = body.token;
  const existing = token ? store.get(token) : undefined;
  if (!token || !existing || existing.user !== user) token = randomBytes(24).toString("base64url");
  store.delete(token); // re-insert as newest
  store.set(token, { user, slug, content, expires: now + TTL_MS });
  res.json({ token });
});

livePreviewRouter.get("/:token", (req, res) => {
  const token = parseOr400(tokenSchema, req.params.token);
  const entry = store.get(token);
  if (!entry || entry.expires < Date.now() || entry.user !== String(req.user!.id))
    throw new HttpError(404, "Preview expired");
  res.json({ slug: entry.slug, content: entry.content });
});
