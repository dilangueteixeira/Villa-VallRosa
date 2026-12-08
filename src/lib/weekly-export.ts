const DAY_MS = 24 * 60 * 60 * 1000;

export type WeeklyPeriod = {
  week: string;
  startDate: string;
  endDate: string;
  lastDate: string;
  startAt: string;
  endAt: string;
};

export type WeeklyReservation = {
  id: string;
  bookingCode: string;
  room: string;
  stayMode: string;
  checkIn: string | null;
  checkOut: string | null;
  guestCount: number;
  guestName: string;
  guestEmail: string | null;
  guestPhone: string;
  guestNotes: string | null;
  status: string;
  createdAt: string;
};

export type WeeklyActivity = {
  id: string;
  occurredAt: string;
  eventType: string;
  entityType: string;
  reference: string | null;
  actorId: string | null;
  actorEmail: string | null;
  actorRole: string | null;
  details: Record<string, unknown>;
};

export type WeeklyPayment = {
  id: string;
  bookingCode: string;
  guestName: string;
  paymentMethod: string;
  amountKz: number;
  reference: string | null;
  status: string;
  recordedByEmail: string;
  verifiedByEmail: string | null;
  verifiedAt: string | null;
  voidedByEmail: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  createdAt: string;
};

export type WeeklyContactLog = {
  id: string;
  linkedRecord: string;
  channel: string;
  direction: string;
  subject: string | null;
  note: string;
  occurredAt: string;
  recordedByEmail: string;
};

export type WeeklyExportData = {
  week: string;
  period: { start: string; end: string };
  reservations: WeeklyReservation[];
  payments: WeeklyPayment[];
  contacts: WeeklyContactLog[];
  activities: WeeklyActivity[];
};

function isoDate(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function weekKeyFromDateParts(year: number, month: number, day: number): string {
  const date = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayOfWeek);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function currentLuandaIsoWeek(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Luanda",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return weekKeyFromDateParts(Number(values.year), Number(values.month), Number(values.day));
}

export function getWeeklyPeriod(week: string): WeeklyPeriod | null {
  const match = /^(\d{4})-W(\d{2})$/.exec(week);
  if (!match) return null;

  const year = Number(match[1]);
  const weekNumber = Number(match[2]);
  if (year < 2000 || year > 2100 || weekNumber < 1 || weekNumber > 53) return null;

  const januaryFourth = new Date(Date.UTC(year, 0, 4));
  const januaryFourthDay = januaryFourth.getUTCDay() || 7;
  const monday = new Date(januaryFourth.getTime() - (januaryFourthDay - 1) * DAY_MS + (weekNumber - 1) * 7 * DAY_MS);
  if (weekKeyFromDateParts(monday.getUTCFullYear(), monday.getUTCMonth() + 1, monday.getUTCDate()) !== week) return null;

  const followingMonday = new Date(monday.getTime() + 7 * DAY_MS);
  const sunday = new Date(followingMonday.getTime() - DAY_MS);
  const startDate = isoDate(monday);
  const endDate = isoDate(followingMonday);

  return {
    week,
    startDate,
    endDate,
    lastDate: isoDate(sunday),
    startAt: `${startDate}T00:00:00+01:00`,
    endAt: `${endDate}T00:00:00+01:00`,
  };
}

export function formatLuandaDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return "—";
  return new Intl.DateTimeFormat("pt-PT", {
    timeZone: "Africa/Luanda",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function weeklyStatusLabel(status: string): string {
  return ({
    pending: "Pendente",
    confirmed: "Confirmada",
    rejected: "Rejeitada",
    cancelled: "Cancelada",
    expired: "Expirada",
  } as Record<string, string>)[status] ?? status;
}

export function weeklyEventLabel(eventType: string): string {
  return ({
    request_created: "Pedido de reserva criado",
    status_changed: "Estado da reserva alterado",
    booking_rescheduled: "Reserva reprogramada",
    manual_booking_created: "Reserva manual criada",
    team_member_invited: "Pessoa convidada para a equipa",
    team_member_role_changed: "Função da equipa alterada",
    team_member_deactivated: "Acesso da equipa desativado",
    team_member_activated: "Acesso da equipa reativado",
    room_updated: "Quarto atualizado",
    room_block_created: "Bloqueio de quarto criado",
    customer_updated: "Ficha de cliente atualizada",
    payment_recorded: "Pagamento registado",
    payment_verified: "Pagamento verificado",
    payment_voided: "Pagamento anulado",
    payment_method_created: "Método de pagamento criado",
    payment_method_updated: "Método de pagamento atualizado",
    contact_logged: "Contacto ou nota registada",
  } as Record<string, string>)[eventType] ?? eventType.replaceAll("_", " ");
}

export function weeklyEntityLabel(entityType: string): string {
  return ({ reservation: "Reserva", room: "Quarto", room_block: "Bloqueio de quarto", team_member: "Membro da equipa", customer: "Cliente", payment: "Pagamento", payment_method: "Método de pagamento", contact: "Contacto" } as Record<string, string>)[entityType] ?? entityType.replaceAll("_", " ");
}

export function weeklyPaymentStatusLabel(status: string): string {
  return ({ recorded: "Registado", verified: "Verificado", voided: "Anulado" } as Record<string, string>)[status] ?? status;
}

export function weeklyContactChannelLabel(channel: string): string {
  return ({ phone: "Telefone", whatsapp: "WhatsApp", email: "Email", in_person: "Presencial", other: "Outro" } as Record<string, string>)[channel] ?? channel;
}

export function weeklyContactDirectionLabel(direction: string): string {
  return ({ incoming: "Recebido", outgoing: "Efetuado", internal: "Nota interna" } as Record<string, string>)[direction] ?? direction;
}
