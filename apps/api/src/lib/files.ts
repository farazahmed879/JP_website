/**
 * File type detection from the first bytes ("magic numbers"), never from the name or the
 * Content-Type the browser sent: both are chosen by the uploader.
 */
export type DetectedType = { ext: string; mime: string };

const startsWith = (buf: Buffer, bytes: number[], offset = 0) =>
  bytes.every((b, i) => buf[offset + i] === b);

export function detectImage(buf: Buffer): DetectedType | null {
  if (startsWith(buf, [0xff, 0xd8, 0xff])) return { ext: "jpg", mime: "image/jpeg" };
  if (startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return { ext: "png", mime: "image/png" };
  if (startsWith(buf, [0x52, 0x49, 0x46, 0x46]) && startsWith(buf, [0x57, 0x45, 0x42, 0x50], 8))
    return { ext: "webp", mime: "image/webp" };
  if (startsWith(buf, [0x47, 0x49, 0x46, 0x38])) return { ext: "gif", mime: "image/gif" };
  // ISO BMFF "ftyp" box with an AVIF brand
  if (startsWith(buf, [0x66, 0x74, 0x79, 0x70], 4)) {
    const brand = buf.subarray(8, 12).toString("latin1");
    if (brand === "avif" || brand === "avis") return { ext: "avif", mime: "image/avif" };
  }
  // SVG is refused on purpose: it can carry scripts.
  return null;
}

export function detectDocument(buf: Buffer): DetectedType | null {
  if (startsWith(buf, [0x25, 0x50, 0x44, 0x46, 0x2d]))
    return { ext: "pdf", mime: "application/pdf" }; // %PDF-
  if (startsWith(buf, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))
    return { ext: "doc", mime: "application/msword" }; // OLE2 (legacy Word)
  if (startsWith(buf, [0x50, 0x4b, 0x03, 0x04]) && buf.includes("word/", 0, "latin1"))
    return {
      ext: "docx",
      mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };
  return null;
}
