import type { Locale } from "@/i18n/config";

// Preços em kwanzas, sem cêntimos. Português: 20.000 Kz. Inglês: 20,000 Kz.
// (Não se usa Intl "currency": o símbolo de AOA varia consoante o idioma.)
export function formatKz(amount: number, locale: Locale): string {
  const sep = locale === "pt" ? "." : ",";
  return `${String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, sep)} Kz`;
}

// Substitui {chave} por valores: fill("Máximo de {n} dias", { n: 7 })
export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
