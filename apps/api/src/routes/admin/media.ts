import { siteImages } from "@jp/content";
import { Router } from "express";
import { imageSize } from "image-size";
import multer from "multer";
import { z } from "zod";
import { audit } from "../../lib/audit";
import { detectImage } from "../../lib/files";
import { MEDIA_DIR, removeFile, saveFile } from "../../lib/storage";
import { mediaUsage } from "../../lib/media-usage";
import { HttpError } from "../../middleware/errors";
import { parseOr400 } from "../../middleware/validate";
import { Media } from "../../models/media";
import { objectId, paging } from "./util";

/** Image library: upload (JPEG, PNG, WebP, GIF, AVIF; max 10 MB), list, set alt text, delete. */
export const mediaRouter = Router();

const MAX_BYTES = 10 * 1024 * 1024;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1, fields: 5 },
});

const out = (m: { id: string; file: string } & Record<string, unknown>) => ({
  id: m.id,
  src: `/media/${m.file}`,
  originalName: m.originalName,
  mime: m.mime,
  size: m.size,
  width: m.width,
  height: m.height,
  alt: m.alt,
  createdAt: m.createdAt,
});

/** Images that ship with the site (public/), for picking in content: path -> [width, height]. */
mediaRouter.get("/site-images", (_req, res) => {
  res.json({
    items: Object.entries(siteImages).map(([src, [width, height]]) => ({ src, width, height })),
  });
});

/** Every image on the site with the pages, sections and lists it is used in. */
mediaRouter.get("/usage", async (_req, res) => {
  res.json({ items: await mediaUsage() });
});

mediaRouter.get("/", async (req, res) => {
  const { page, limit, skip } = paging(req.query);
  const [items, total] = await Promise.all([
    Media.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
    Media.countDocuments(),
  ]);
  res.json({
    items: items.map((m) => out(m.toObject({ virtuals: true }) as never)),
    total,
    page,
    limit,
  });
});

mediaRouter.post("/", upload.single("file"), async (req, res) => {
  const file = req.file;
  if (!file) throw new HttpError(400, "Invalid data", { file: "Choose an image to upload" });
  const type = detectImage(file.buffer);
  if (!type)
    throw new HttpError(400, "Invalid data", { file: "Only JPEG, PNG, WebP, GIF or AVIF images" });
  let dims: { width?: number; height?: number };
  try {
    dims = imageSize(file.buffer);
  } catch {
    throw new HttpError(400, "Invalid data", { file: "The image could not be read" });
  }
  if (!dims.width || !dims.height)
    throw new HttpError(400, "Invalid data", { file: "The image could not be read" });

  const alt = typeof req.body?.alt === "string" ? req.body.alt.slice(0, 300) : "";
  const name = await saveFile(MEDIA_DIR, type.ext, file.buffer);
  try {
    const media = await Media.create({
      file: name,
      originalName: file.originalname.slice(0, 200),
      mime: type.mime,
      size: file.size,
      width: dims.width,
      height: dims.height,
      alt,
      uploadedBy: req.user!.id,
    });
    await audit(req, "media.upload", `media:${media.id}`);
    res.status(201).json({ item: out(media.toObject({ virtuals: true }) as never) });
  } catch (err) {
    await removeFile(MEDIA_DIR, name);
    throw err;
  }
});

mediaRouter.patch("/:id", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  const { alt } = parseOr400(z.object({ alt: z.string().max(300) }), req.body);
  const media = await Media.findByIdAndUpdate(id, { alt }, { new: true });
  if (!media) throw new HttpError(404, "Not found");
  res.json({ item: out(media.toObject({ virtuals: true }) as never) });
});

/** Deletes the record and the file. (Pages still referencing it will show a broken image.) */
mediaRouter.delete("/:id", async (req, res) => {
  const id = parseOr400(objectId, req.params.id);
  const media = await Media.findByIdAndDelete(id);
  if (!media) throw new HttpError(404, "Not found");
  await removeFile(MEDIA_DIR, media.file);
  await audit(req, "media.delete", `media:${id}`);
  res.status(204).end();
});
