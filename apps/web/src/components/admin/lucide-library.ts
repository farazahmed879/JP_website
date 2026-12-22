import { LUCIDE_CATALOG, type LucideEntryCategory, lucideLabel } from "@/components/ui/LucideIcon";
import { LUCIDE_DATA, type LucideDrawing } from "@/components/ui/lucide-data";

/** The whole Lucide library for the icon picker. Loaded with import() when the picker opens. */
export type LibraryIcon = {
  slug: string;
  label: string;
  category: LucideEntryCategory;
  /** Lower-case text the search looks in. */
  search: string;
  shapes: LucideDrawing["shapes"];
};

/** Lucide doesn't say what an icon is about, so it is read from the words of its name, in order. */
const CATEGORY_WORDS: [LucideEntryCategory, string][] = [
  ["Security", "shield lock key fingerprint siren alarm cctv scan vault password"],
  [
    "Data & Finance",
    "chart database table graph kanban sigma percent banknote coin coins wallet credit receipt dollar euro pound sterling rupee ruble yen currency piggy bitcoin calculator landmark hand-coins axis axes",
  ],
  [
    "Tech & Cloud",
    "cloud server cpu code git github terminal braces bug bot monitor laptop smartphone tablet wifi router network bluetooth usb hard disc keyboard mouse plug circuit binary webhook api app window database satellite antenna radio signal battery memory microchip brain regex variable container qr",
  ],
  [
    "People",
    "user users person people contact baby hand handshake heart message mail phone smile face accessibility speech voicemail graduation",
  ],
  [
    "Business",
    "briefcase building factory store shopping package truck target trophy award medal presentation calendar clipboard badge ticket gift rocket lightbulb warehouse school hospital hotel house scale stamp newspaper notebook book luggage plane ship",
  ],
  [
    "Design & Media",
    "image images camera video film music mic volume audio palette brush paint pen pencil pipette ruler crop frame layout layers grid type text heading align shapes blend contrast eye spline vector eraser wand gallery play pause headphones speaker picture font letter bold italic underline justify columns rows panel aperture sun moon",
  ],
  [
    "UI & Actions",
    "arrow arrows chevron chevrons corner move check x plus minus circle square triangle octagon diamond menu list search filter settings cog sliders toggle bell bookmark tag folder file files archive trash save download upload share link copy clock timer hourglass map navigation pin info question exclamation refresh rotate undo redo log external maximize minimize expand shrink zoom ellipsis grip loader history send inbox pointer flag star fold reply forward repeat shuffle power ban door carets",
  ],
];

const CATEGORY_OF = new Map<string, LucideEntryCategory>();
for (const [category, words] of CATEGORY_WORDS) {
  for (const word of words.split(" ")) if (!CATEGORY_OF.has(word)) CATEGORY_OF.set(word, category);
}

/** The first word of the name that says something decides ("file-lock" is a file). */
function categoryOf(slug: string): LucideEntryCategory {
  for (const word of slug.split("-")) {
    const category = CATEGORY_OF.get(word);
    if (category) return category;
  }
  return "Other";
}

const icon = (
  slug: string,
  label: string,
  category: LucideEntryCategory,
  keywords: string,
  shapes: LucideDrawing["shapes"],
): LibraryIcon => ({
  slug,
  label,
  category,
  search: `${label} ${slug} ${slug.replaceAll("-", " ")} ${keywords} ${category}`.toLowerCase(),
  shapes,
});

function buildLibrary(): LibraryIcon[] {
  const nameOf = new Map<string, string>(); // alias -> name
  for (const [name, { aliases }] of Object.entries(LUCIDE_DATA)) {
    for (const alias of aliases ?? []) nameOf.set(alias, name);
  }
  // The hand-picked icons come first, with their own names and search words...
  const used = new Set<string>();
  const picked = LUCIDE_CATALOG.flatMap((e) => {
    const name = LUCIDE_DATA[e.slug] ? e.slug : (nameOf.get(e.slug) ?? "");
    const drawing = LUCIDE_DATA[name];
    if (!drawing) return [];
    used.add(name);
    return [icon(e.slug, e.label, e.category, `${name} ${e.keywords}`, drawing.shapes)];
  });
  // ...then all the others by name.
  const others = Object.entries(LUCIDE_DATA)
    .filter(([name]) => !used.has(name))
    .map(([name, d]) =>
      icon(name, lucideLabel(name), categoryOf(name), (d.aliases ?? []).join(" "), d.shapes),
    );
  return [...picked, ...others];
}

export const LUCIDE_LIBRARY = buildLibrary();
