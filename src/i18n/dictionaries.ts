import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale, localePath, locales, type Locale } from "./config";
import { pt, type Dictionary } from "@/messages/pt";
import { en } from "@/messages/en";

const dictionaries: Record<Locale, Dictionary> = { pt, en };
type Params = Promise<{ locale: string }>;

export async function getPage(params: Params) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { locale, t: dictionaries[locale] };
}

const paths = {
  home: "", resort: "/resort", pool: "/piscina", bar: "/bar", restaurant: "/restaurante",
  rooms: "/quartos", booking: "/reservas", contact: "/contactos", menuPage: "/cardapio",
} as const;
export type PageKey = keyof typeof paths;

// Título, descrição e alternativas de idioma (hreflang) de cada página.
export const makeMetadata = (page: PageKey) => async ({ params }: { params: Params }): Promise<Metadata> => {
  const { locale, t } = await getPage(params);
  const text = page === "home" ? { description: t.home.intro } : { title: t[page].title, description: t[page].intro };
  return {
    ...text,
    alternates: {
      canonical: localePath(locale, paths[page]),
      languages: Object.fromEntries(locales.map((l) => [l, localePath(l, paths[page])])),
    },
  };
};
