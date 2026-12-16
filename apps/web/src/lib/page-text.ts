import type { Page } from "@jp/schemas";

/**
 * The readable text of a page, for llms-full.txt: every visible string in its sections, without
 * layout fields, links, image paths or button labels. Hidden sections are left out.
 */
const SKIP = new Set([
  "id",
  "type",
  "hidden",
  "variant",
  "className",
  "boxClass",
  "infoClass",
  "size",
  "column",
  "sectionHeight",
  "rowHeight",
  "itemTag",
  "src",
  "width",
  "height",
  "href",
  "pdfUrl",
  "background",
  "buttonLabel",
  "submitLabel",
  "linkLabel",
  "learnMore",
  "partnerButtonLabel",
  "popup",
  "megaMenu",
]);

const clean = (s: string) =>
  s
    .replace(/\*\*/g, "")
    .replace(/\s*\n\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const looksLikePath = (s: string) => /^(\/|https?:|#|mailto:|tel:)/.test(s);

function collect(value: unknown, out: string[]) {
  if (typeof value === "string") {
    const text = clean(value);
    if (text && !looksLikePath(text) && out[out.length - 1] !== text) out.push(text);
  } else if (Array.isArray(value)) {
    for (const v of value) collect(v, out);
  } else if (value && typeof value === "object") {
    for (const [key, v] of Object.entries(value)) if (!SKIP.has(key)) collect(v, out);
  }
}

export function pageText(page: Page): string[] {
  const out: string[] = [];
  for (const section of page.sections) if (!section.hidden) collect(section, out);
  return out;
}

export { clean as cleanText };
