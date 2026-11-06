import { roomPhotos } from "@/config/photos";
import type { Locale } from "@/i18n/config";

// Os quartos vem da base de dados (Supabase). Ate os nomes serem alterados la, mostra-se "Suite N".
export function roomNumber(name: string): number | null {
  const m = name.trim().match(/(\d+)$/);
  return m ? Number(m[1]) : null;
}

export function roomLabel(name: string, locale: Locale): string {
  const n = roomNumber(name);
  if (n !== null && /^(quarto|room|su[i\u00ed]te|suite)\b/i.test(name.trim())) return `${locale === "pt" ? "Su\u00edte" : "Suite"} ${n}`;
  return name;
}

// Fotografia do quarto: a da base de dados; se nao houver, a Suite 1 usa as fotografias enviadas pela gestao.
export function roomPhoto(room: { name: string; photos?: string[] | null }): string | undefined {
  return room.photos?.[0] || (roomNumber(room.name) === 1 ? roomPhotos[0].src : undefined);
}