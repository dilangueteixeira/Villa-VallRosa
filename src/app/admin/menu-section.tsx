"use client";

import { useEffect, useMemo, useState } from "react";
import type { MenuCategory, MenuSection } from "@/config/menu";
import { parseMenuSections } from "@/lib/menu-catalog";

const field = "mt-1 min-h-10 w-full rounded border border-sand-deep bg-paper px-3 text-sm text-ink focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold";

function uniqueSlug(label: string, existing: Set<string>) {
  const base = label.toLocaleLowerCase("pt-PT").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "categoria";
  let value = base;
  let suffix = 2;
  while (existing.has(value)) value = `${base}-${suffix++}`;
  return value;
}

export default function MenuSectionAdmin({ canWrite }: { canWrite: boolean }) {
  const [sections, setSections] = useState<MenuSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const valid = useMemo(() => parseMenuSections(sections) !== null, [sections]);

  useEffect(() => {
    let active = true;
    void fetch("/api/admin/menu", { cache: "no-store" }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível carregar o cardápio.");
      if (!active) return;
      setSections(data.sections);
      setLoaded(true);
    }).catch((error) => {
      if (active) setMessage(error instanceof Error ? error.message : "Não foi possível carregar o cardápio.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function updateCategory(sectionSlug: MenuSection["slug"], categoryIndex: number, patch: Partial<MenuCategory>) {
    setSections((current) => current.map((section) => section.slug !== sectionSlug ? section : {
      ...section,
      categories: section.categories.map((category, index) => index === categoryIndex ? { ...category, ...patch } : category),
    }));
  }

  function updateItem(sectionSlug: MenuSection["slug"], categoryIndex: number, itemIndex: number, patch: Partial<MenuCategory["items"][number]>) {
    setSections((current) => current.map((section) => section.slug !== sectionSlug ? section : {
      ...section,
      categories: section.categories.map((category, index) => index !== categoryIndex ? category : {
        ...category,
        items: category.items.map((item, index) => index === itemIndex ? { ...item, ...patch } : item),
      }),
    }));
  }

  function addCategory(sectionSlug: MenuSection["slug"]) {
    setSections((current) => current.map((section) => {
      if (section.slug !== sectionSlug) return section;
      const slug = uniqueSlug("nova-categoria", new Set(section.categories.map((category) => category.slug)));
      return { ...section, categories: [...section.categories, { slug, title: { pt: "Nova categoria", en: "New category" }, items: [] }] };
    }));
  }

  function removeCategory(sectionSlug: MenuSection["slug"], categoryIndex: number) {
    if (!window.confirm("Remover esta categoria e todos os pratos que contém?")) return;
    setSections((current) => current.map((section) => section.slug !== sectionSlug ? section : {
      ...section, categories: section.categories.filter((_, index) => index !== categoryIndex),
    }));
  }

  function addItem(sectionSlug: MenuSection["slug"], categoryIndex: number) {
    setSections((current) => current.map((section) => section.slug !== sectionSlug ? section : {
      ...section,
      categories: section.categories.map((category, index) => index !== categoryIndex ? category : {
        ...category, items: [...category.items, { name: "", priceKz: 0, note: { pt: "", en: "" } }],
      }),
    }));
  }

  function removeItem(sectionSlug: MenuSection["slug"], categoryIndex: number, itemIndex: number) {
    if (!window.confirm("Remover este prato ou bebida do cardápio?")) return;
    setSections((current) => current.map((section) => section.slug !== sectionSlug ? section : {
      ...section,
      categories: section.categories.map((category, index) => index !== categoryIndex ? category : {
        ...category, items: category.items.filter((_, index) => index !== itemIndex),
      }),
    }));
  }

  async function saveMenu() {
    if (!valid) { setMessage("Preencha o nome de cada prato, indique um preço válido e confirme os títulos das categorias."); return; }
    setSaving(true); setMessage("");
    try {
      const response = await fetch("/api/admin/menu", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível guardar o cardápio.");
      setSections(data.sections);
      setMessage("Cardápio guardado e publicado no site. A alteração ficou registada no histórico de atividades.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível guardar o cardápio.");
    } finally { setSaving(false); }
  }

  const sectionTitles = { restaurante: "Restaurante", bar: "Bar" } as const;

  return <section className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Conteúdo público</p><h2 className="mt-1 font-serif text-2xl text-brown">Editar cardápio</h2><p className="mt-1 max-w-3xl text-sm leading-relaxed text-stone">Edite nomes, descrições e preços, acrescente categorias ou pratos e remova itens que já não são servidos. O site público usa este catálogo em português e inglês.</p></div><button type="button" disabled={!canWrite || !loaded || saving} onClick={() => void saveMenu()} className="min-h-11 rounded bg-palm px-5 text-xs font-medium text-white hover:bg-palm-soft disabled:opacity-50">{saving ? "A guardar…" : "Guardar e publicar menu"}</button></div>
    {message && <p role="status" className="border border-sand-deep bg-paper px-4 py-3 text-sm text-stone">{message}</p>}
    {loading && <p className="border border-sand-deep bg-paper p-5 text-sm text-stone">A carregar cardápio…</p>}

    {!loading && loaded && sections.map((section) => <section key={section.slug} className="border border-sand-deep/80 bg-paper">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-sand-deep/70 px-4 py-4 sm:px-5"><div><p className="font-meta text-[10px] uppercase tracking-[.16em] text-gold">Secção do menu</p><h3 className="mt-1 font-serif text-xl text-brown">{sectionTitles[section.slug]}</h3></div><button type="button" disabled={!canWrite || saving} onClick={() => addCategory(section.slug)} className="min-h-9 rounded border border-palm/30 px-3 text-xs text-palm hover:bg-palm-faint disabled:opacity-50">+ Adicionar categoria</button></header>
      <div className="divide-y divide-sand-deep/60">
        {section.categories.map((category, categoryIndex) => <details key={`${section.slug}-${category.slug}`} className="group" open={categoryIndex === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-4 marker:hidden sm:px-5"><span className="font-serif text-lg text-brown">{category.title.pt || "Categoria sem título"}<span className="ml-2 font-sans text-xs text-stone">{category.items.length} itens</span></span><span className="text-xs text-gold transition group-open:rotate-180" aria-hidden="true">⌄</span></summary>
          <div className="space-y-4 border-t border-sand-deep/50 bg-ivory/50 p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs text-stone">Nome da categoria (português)<input name={`${section.slug}-${category.slug}-title-pt`} maxLength={120} value={category.title.pt} onChange={(event) => updateCategory(section.slug, categoryIndex, { title: { ...category.title, pt: event.target.value } })} className={field}/></label><label className="text-xs text-stone">Nome da categoria (inglês)<input name={`${section.slug}-${category.slug}-title-en`} maxLength={120} value={category.title.en} onChange={(event) => updateCategory(section.slug, categoryIndex, { title: { ...category.title, en: event.target.value } })} className={field}/></label></div>
            {category.items.map((item, itemIndex) => <article key={`${category.slug}-${itemIndex}`} className="border border-sand-deep/70 bg-paper p-3 sm:p-4">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-end"><label className="text-xs text-stone">Nome do prato ou bebida<input name={`${category.slug}-item-${itemIndex}-name`} required maxLength={120} value={item.name} onChange={(event) => updateItem(section.slug, categoryIndex, itemIndex, { name: event.target.value })} className={field}/></label><label className="text-xs text-stone">Preço (Kz)<input name={`${category.slug}-item-${itemIndex}-price`} required type="number" min={1} max={1000000000} step={1} value={item.priceKz} onChange={(event) => updateItem(section.slug, categoryIndex, itemIndex, { priceKz: Number(event.target.value) })} className={field}/></label><button type="button" disabled={!canWrite || saving} onClick={() => removeItem(section.slug, categoryIndex, itemIndex)} className="min-h-10 px-3 text-xs text-terracotta underline underline-offset-4 disabled:opacity-50">Remover item</button></div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-xs text-stone">Descrição (português)<textarea name={`${category.slug}-item-${itemIndex}-note-pt`} maxLength={2000} rows={2} value={item.note?.pt ?? ""} onChange={(event) => updateItem(section.slug, categoryIndex, itemIndex, { note: { pt: event.target.value, en: item.note?.en ?? "" } })} className={field}/></label><label className="text-xs text-stone">Descrição (inglês)<textarea name={`${category.slug}-item-${itemIndex}-note-en`} maxLength={2000} rows={2} value={item.note?.en ?? ""} onChange={(event) => updateItem(section.slug, categoryIndex, itemIndex, { note: { pt: item.note?.pt ?? "", en: event.target.value } })} className={field}/></label></div>
            </article>)}
            <div className="flex flex-wrap justify-between gap-3"><button type="button" disabled={!canWrite || saving} onClick={() => addItem(section.slug, categoryIndex)} className="min-h-10 rounded border border-palm/30 px-4 text-xs text-palm hover:bg-palm-faint disabled:opacity-50">+ Adicionar prato ou bebida</button><button type="button" disabled={!canWrite || saving} onClick={() => removeCategory(section.slug, categoryIndex)} className="min-h-10 px-3 text-xs text-terracotta underline underline-offset-4 disabled:opacity-50">Remover categoria</button></div>
          </div>
        </details>)}
        {!section.categories.length && <p className="px-5 py-8 text-center text-sm text-stone">Ainda não há categorias nesta secção.</p>}
      </div>
    </section>)}

    {!loading && loaded && <div className="flex justify-end"><button type="button" disabled={!canWrite || saving} onClick={() => void saveMenu()} className="min-h-11 rounded bg-palm px-5 text-xs font-medium text-white hover:bg-palm-soft disabled:opacity-50">{saving ? "A guardar…" : "Guardar e publicar menu"}</button></div>}
  </section>;
}
