import type { CaseStudy, ClientLogo } from "@jp/schemas";

/** Database documents -> the shapes the site renders (the shared Zod types). */

type ImageDoc = { src: string; width: number; height: number; alt?: string | null };
const image = (i: ImageDoc) => ({
  src: i.src,
  width: i.width,
  height: i.height,
  ...(i.alt ? { alt: i.alt } : {}),
});

export function caseStudyOut(d: {
  key: string;
  client: string;
  image: ImageDoc;
  title: string;
  summary: string;
  pdfUrl: string;
}): CaseStudy {
  return {
    id: d.key,
    client: d.client,
    image: image(d.image),
    title: d.title,
    summary: d.summary,
    pdfUrl: d.pdfUrl,
  };
}

export function clientLogoOut(d: {
  key: string;
  name?: string | null;
  image: ImageDoc;
}): ClientLogo {
  return { id: d.key, ...(d.name ? { name: d.name } : {}), image: image(d.image) };
}
