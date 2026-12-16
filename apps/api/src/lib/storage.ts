import { randomBytes } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { env } from "../env";

/** Public images (served at /media) and private files (CVs; only via authenticated download). */
export const MEDIA_DIR = join(env.STORAGE_DIR, "media");
export const PRIVATE_DIR = join(env.STORAGE_DIR, "private");

export async function ensureStorage() {
  await mkdir(MEDIA_DIR, { recursive: true });
  await mkdir(PRIVATE_DIR, { recursive: true });
}

/** Saves under a random name (never the uploader's): no path tricks, no overwrites, no guessing. */
export async function saveFile(dir: string, ext: string, data: Buffer) {
  const name = `${randomBytes(16).toString("hex")}.${ext}`;
  await writeFile(join(dir, name), data, { flag: "wx" });
  return name;
}

/** File names we generate are hex + extension; anything else is refused. */
export const isStoredName = (name: string) => /^[a-f0-9]{32}\.[a-z0-9]{2,5}$/.test(name);

export async function removeFile(dir: string, name: string) {
  if (!isStoredName(name)) return;
  await unlink(join(dir, name)).catch(() => undefined);
}
