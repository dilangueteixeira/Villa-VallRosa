import type { Locale } from "@/i18n/config";

type L = Record<Locale, string>;

// Textos, horários e inclusões das modalidades. Os preços e o estado ativo
// vêm da tabela stay_modes e são editáveis no painel.

export type RoomCatalogItem = {
  id: string;
  name: string;
  description: string | null;
  capacity: number | null;
  amenities: string[];
  photos: string[];
  operational_status: "operational" | "in_preparation" | "maintenance";
  is_published: boolean;
  is_bookable: boolean;
};

export type StayMode = {
  slug: string; name: L; priceKz: number;
  checkIn: string | null; checkOut: string | null;
  anyTime?: boolean; includes?: L;
};

export const stayModes: StayMode[] = [
  { slug: "noturna", name: { pt: "Estadia noturna", en: "Overnight stay" }, priceKz: 20000, checkIn: "22:00", checkOut: "08:00" },
  { slug: "24h", name: { pt: "Estadia de 24 horas", en: "24-hour stay" }, priceKz: 28000, checkIn: "12:00", checkOut: "12:00", includes: { pt: "Pequeno-almoço e utilização da piscina nos horários de funcionamento", en: "Breakfast and pool access during opening hours" } },
  // 2 horas: o cliente escolhe a hora de entrada, a qualquer hora do dia.
  { slug: "2h", name: { pt: "Estadia de 2 horas", en: "2-hour stay" }, priceKz: 8000, checkIn: null, checkOut: null, anyTime: true },
];

// Sem limite máximo de duração por pedido.
export const bookingRules = {
  minNoticeHours: 24,
  pendingHoldHours: 24,
  cleaningMinutes: 30,
  cancelNoticeDays: 1, // cancelar reservas confirmadas: contactar a equipa com 1 dia de antecedencia
};
