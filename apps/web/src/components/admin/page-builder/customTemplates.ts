import { makeSectionId, sectionDisplayName } from "./layers";

export type CustomTemplateEntry = {
  id: string;
  name: string;
  baseType: string;
  baseLabel: string;
  version: number;
  createdAt: string;
  section: Record<string, unknown>;
};

const STORAGE_KEY = "jp_custom_section_templates_v1";

export function loadCustomTemplates(): CustomTemplateEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CustomTemplateEntry[]) : [];
  } catch {
    return [];
  }
}

function persistCustomTemplates(list: CustomTemplateEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 60)));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

/**
 * Duplicates a modified default template section into the Custom Templates library with an
 * auto-incremented version suffix (`v2`, `v3`, ...), leaving the original default template intact.
 */
export function saveVersionedTemplate(
  section: {
    id: string;
    type: string;
    templateName?: string;
  } & Record<string, unknown>,
): {
  entry: CustomTemplateEntry;
  all: CustomTemplateEntry[];
} {
  const existing = loadCustomTemplates();
  const rawBase =
    typeof section.templateName === "string" && section.templateName.trim()
      ? section.templateName.replace(/\s+v\d+$/i, "").trim()
      : sectionDisplayName(section.type);

  const sameBase = existing.filter(
    (t) => t.baseType === section.type && t.baseLabel.toLowerCase() === rawBase.toLowerCase(),
  );
  const maxVersion = sameBase.reduce((max, t) => Math.max(max, t.version), 1);
  const nextVersion = maxVersion + 1;
  const name = `${rawBase} v${nextVersion}`;

  const snapshot = structuredClone(section);
  snapshot.templateName = name;

  const entry: CustomTemplateEntry = {
    id: `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    baseType: section.type,
    baseLabel: rawBase,
    version: nextVersion,
    createdAt: new Date().toISOString(),
    section: snapshot,
  };

  const all = [entry, ...existing];
  persistCustomTemplates(all);
  return { entry, all };
}

export function deleteCustomTemplate(id: string): CustomTemplateEntry[] {
  const next = loadCustomTemplates().filter((t) => t.id !== id);
  persistCustomTemplates(next);
  return next;
}

export function instantiateCustomTemplate(entry: CustomTemplateEntry): Record<string, unknown> {
  const clone = structuredClone(entry.section);
  clone.id = makeSectionId(entry.baseType);
  clone.templateName = entry.name;
  return clone;
}
