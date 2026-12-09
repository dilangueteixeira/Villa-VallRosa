import type { MenuSection } from "@/config/menu";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function localizedText(value: unknown): value is { pt: string; en: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const text = value as Record<string, unknown>;
  return typeof text.pt === "string" && text.pt.trim().length > 0 && text.pt.length <= 120
    && typeof text.en === "string" && text.en.trim().length > 0 && text.en.length <= 120;
}

export function parseMenuSections(value: unknown): MenuSection[] | null {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const seenSections = new Set<string>();
  const result: MenuSection[] = [];

  for (const rawSection of value) {
    if (!rawSection || typeof rawSection !== "object" || Array.isArray(rawSection)) return null;
    const section = rawSection as Record<string, unknown>;
    if (!(section.slug === "restaurante" || section.slug === "bar") || seenSections.has(section.slug)
      || !Array.isArray(section.categories) || section.categories.length > 80) return null;
    seenSections.add(section.slug);

    const categories: MenuSection["categories"] = [];
    const seenCategories = new Set<string>();
    let totalItems = 0;
    for (const rawCategory of section.categories) {
      if (!rawCategory || typeof rawCategory !== "object" || Array.isArray(rawCategory)) return null;
      const category = rawCategory as Record<string, unknown>;
      const title = category.title;
      if (typeof category.slug !== "string" || category.slug.length > 60 || !slugPattern.test(category.slug)
        || seenCategories.has(category.slug) || !localizedText(title)
        || !Array.isArray(category.items) || category.items.length > 300) return null;
      seenCategories.add(category.slug);

      const items: MenuSection["categories"][number]["items"] = [];
      for (const rawItem of category.items) {
        if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) return null;
        const item = rawItem as Record<string, unknown>;
        if (typeof item.name !== "string" || item.name.trim().length < 1 || item.name.length > 120
          || typeof item.priceKz !== "number" || !Number.isSafeInteger(item.priceKz) || item.priceKz < 1 || item.priceKz > 1_000_000_000) return null;
        let note: { pt: string; en: string } | undefined;
        if (item.note !== undefined && item.note !== null) {
          if (!item.note || typeof item.note !== "object" || Array.isArray(item.note)) return null;
          const rawNote = item.note as Record<string, unknown>;
          if (typeof rawNote.pt !== "string" || rawNote.pt.length > 2000
            || typeof rawNote.en !== "string" || rawNote.en.length > 2000) return null;
          note = { pt: rawNote.pt, en: rawNote.en };
        }
        items.push({ name: item.name.trim(), priceKz: Number(item.priceKz), ...(note ? { note } : {}) });
        totalItems += 1;
      }
      categories.push({ slug: category.slug, title: { pt: title.pt, en: title.en }, items });
    }
    if (totalItems > 1000) return null;
    result.push({ slug: section.slug, categories });
  }

  return seenSections.has("restaurante") && seenSections.has("bar") ? result : null;
}
