import { api } from "../api";
import { makeSectionId, sectionDisplayName } from "./layers";

/**
 * Custom components: sections saved from the page builder into the shared library
 * (`/api/admin/templates`, stored in MongoDB), so every admin sees the same list on any device.
 */
export type CustomTemplateEntry = {
  id: string;
  name: string;
  baseType: string;
  baseLabel: string;
  version: number;
  createdAt: string;
  section: Record<string, unknown>;
};

type SectionLike = { id: string; type: string; templateName?: unknown } & Record<string, unknown>;

/** Where earlier builds kept templates (this browser only). Moved to the server once. */
const LEGACY_STORAGE_KEY = "jp_custom_section_templates_v1";

export async function fetchCustomTemplates(): Promise<CustomTemplateEntry[]> {
  const { templates } = await api<{ templates: CustomTemplateEntry[] }>("/admin/templates");
  return templates;
}

/** The name a section is shown under: its saved template name, else its section type's label. */
export function baseLabelOf(section: SectionLike): string {
  return typeof section.templateName === "string" && section.templateName.trim()
    ? section.templateName.replace(/\s+v\d+$/i, "").trim()
    : sectionDisplayName(section.type);
}

/**
 * Save a section to the shared library. The server picks the version: a name already in use for
 * the same section type is saved as the next one ("Banner v2", "v3", ...), never overwritten.
 */
export async function saveCustomTemplate(
  section: SectionLike,
  name?: string,
): Promise<CustomTemplateEntry> {
  const baseLabel = baseLabelOf(section);
  const { template } = await api<{ template: CustomTemplateEntry }>("/admin/templates", {
    method: "POST",
    body: { name: name?.trim() || baseLabel, baseLabel, section: structuredClone(section) },
  });
  return template;
}

/**
 * Save a modified default template as a new version of it (`v2`, `v3`, ...), leaving the original
 * default template intact.
 */
export function saveVersionedTemplate(section: SectionLike): Promise<CustomTemplateEntry> {
  const base = baseLabelOf(section);
  // Ask for "v2" at least, so a customized default is never saved under the default's own name.
  return saveCustomTemplate(section, /\s+v\d+$/i.test(base) ? base : `${base} v2`);
}

export async function deleteCustomTemplate(id: string): Promise<void> {
  await api(`/admin/templates/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/**
 * Upload templates an earlier build saved in this browser's localStorage to the shared library,
 * then forget them locally. Returns how many were moved; failures are kept for the next try.
 */
export async function migrateLocalTemplates(): Promise<number> {
  if (typeof window === "undefined") return 0;
  let local: CustomTemplateEntry[];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(LEGACY_STORAGE_KEY) ?? "[]");
    local = Array.isArray(parsed) ? (parsed as CustomTemplateEntry[]) : [];
  } catch {
    local = [];
  }
  if (local.length === 0) return 0;

  const failed: CustomTemplateEntry[] = [];
  let moved = 0;
  // Oldest first, so versions are numbered in the order they were made.
  for (const entry of [...local].reverse()) {
    try {
      await saveCustomTemplate(entry.section as SectionLike, entry.name);
      moved++;
    } catch {
      failed.unshift(entry);
    }
  }
  try {
    if (failed.length) window.localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(failed));
    else window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Storage unavailable: nothing else to clean up.
  }
  return moved;
}

export function instantiateCustomTemplate(entry: CustomTemplateEntry): Record<string, unknown> {
  const clone = structuredClone(entry.section);
  clone.id = makeSectionId(entry.baseType);
  clone.templateName = entry.name;
  return clone;
}
