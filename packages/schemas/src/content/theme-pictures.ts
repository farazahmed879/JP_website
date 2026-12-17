import { imageSchema } from "./common";

/**
 * Pictures the theme CSS draws as backgrounds (theme-1-base.css, theme-2-pages.css). Sections get
 * an optional image field for each: left empty, the theme's picture shows (the admin displays it
 * so editors can see it); set, the chosen picture replaces it on the site.
 */
export const THEME_PICTURES = {
  heroSlide: {
    "": "/assets/images/banners/banner-home01.jpg",
    bannerTwo: "/assets/images/banners/banner-home02.jpg",
    bannerThree: "/assets/images/banners/banner-home03.jpg",
  } as Record<string, string>,
  clientLogos: "/assets/images/globe-map.png",
  joinTeamBackground: "/assets/images/team-sec-bg.png",
  joinTeamPhoto: "/assets/images/home-half-img.jpg",
  cta: "/assets/images/cta-bg.png",
  productIntro: {
    "": "/assets/images/jp-logo-bg.png",
    idcPage: "/assets/images/idc-bg-logo.jpg",
  } as Record<string, string>,
  moduleCards: "/assets/images/overviewbg.jpg",
  /** By card position (the theme uses :nth-child); cards after the 4th use the first. */
  challengeCards: [
    "/assets/images/touchless-images/icon-challanges1-big.png",
    "/assets/images/touchless-images/icon-challanges2-big.png",
    "/assets/images/touchless-images/icon-challanges3-big.png",
    "/assets/images/touchless-images/icon-challanges4-big.png",
  ],
  fingerprintFeatures: "/assets/images/touchless-secure.jpg",
  faceFeatures: "/assets/images/facial-verification.png",
  ocrFeatures: "/assets/images/touchless-secure.jpg",
  marketGap: "/assets/images/pms/marketGapbg.jpg",
  purpose: "/assets/images/pms/purposeSecBg.jpg",
};

/** Optional picture replacing a theme background. */
export const themeImage = (themeDefault: string) => imageSchema.optional().meta({ themeDefault });

/** Same, where the theme picture depends on a sibling field (e.g. the hero slide's variant). */
export const themeImageBy = (field: string, themeDefaults: Record<string, string>) =>
  imageSchema.optional().meta({ themeDefaultField: field, themeDefaults });

/** Same, where the theme picture depends on the item's position in its list. */
export const themeImageByIndex = (themeDefaultList: string[]) =>
  imageSchema.optional().meta({ themeDefaultList });

const byKey = (map: Record<string, string>, key: unknown) =>
  map[typeof key === "string" ? key : ""] ?? map[""]!;

export const byIndex = (list: string[], i: number) => list[i] ?? list[0]!;

/** Theme picture of a hero slide / product intro, by its variant. */
export const heroSlidePicture = (variant: unknown) => byKey(THEME_PICTURES.heroSlide, variant);
export const productIntroPicture = (variant: unknown) =>
  typeof variant === "string" && variant.split(/\s+/).includes("idcPage")
    ? THEME_PICTURES.productIntro.idcPage!
    : THEME_PICTURES.productIntro[""]!;

type Obj = Record<string, unknown>;
const set = (v: unknown) => !!v && typeof v === "object" && typeof (v as Obj).src === "string";
const titleOf = (o: Obj) =>
  [o.title, o.heading, o.eyebrow].find((v): v is string => typeof v === "string" && !!v);

/**
 * The theme pictures a section shows because their field is empty (for the media library's
 * "where is this image used" list). `title` is the nearest heading.
 */
export function themePicturesOf(section: Obj): { src: string; title?: string }[] {
  const out: { src: string; title?: string }[] = [];
  const add = (field: unknown, src: string, title?: string) => {
    if (!set(field)) out.push({ src, title: title ?? titleOf(section) });
  };
  const t = THEME_PICTURES;
  switch (section.type) {
    case "heroSlider":
      for (const s of (section.slides as Obj[] | undefined) ?? [])
        add(s.background, heroSlidePicture(s.variant), titleOf(s));
      break;
    case "clientLogos":
      add(section.background, t.clientLogos);
      break;
    case "joinTeam":
      add(section.background, t.joinTeamBackground);
      add(section.photo, t.joinTeamPhoto);
      break;
    case "cta":
      add(section.background, t.cta, typeof section.text === "string" ? section.text : undefined);
      break;
    case "productIntro":
      add(section.background, productIntroPicture(section.variant));
      break;
    case "moduleCards":
      add(section.background, t.moduleCards);
      break;
    case "challengeCards":
      ((section.cards as Obj[] | undefined) ?? []).forEach((c, i) =>
        add(c.background, byIndex(t.challengeCards, i), titleOf(c)),
      );
      break;
    case "fingerprintFeatures":
    case "faceFeatures":
    case "ocrFeatures":
    case "marketGap":
    case "purpose":
      add(section.background, t[section.type]);
      break;
  }
  return out;
}
