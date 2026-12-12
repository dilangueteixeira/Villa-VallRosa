import { requireAdmin } from "@/lib/admin-auth";
import { privateJson, rateLimitResponse, safeErrorTag } from "@/lib/request-security";
import { supabaseAdminConfig } from "@/lib/supabase-server";
import { formatLuandaDateTime, getWeeklyPeriod, weeklyContactChannelLabel, weeklyContactDirectionLabel, weeklyEntityLabel, weeklyEventLabel, weeklyPaymentStatusLabel, weeklyStatusLabel, type WeeklyActivity, type WeeklyContactLog, type WeeklyExportData, type WeeklyPayment, type WeeklyReservation } from "@/lib/weekly-export";
import { createWeeklyXlsx, type XlsxTable } from "@/lib/weekly-xlsx";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PAGE_SIZE = 1000;
const MAX_ROWS_PER_QUERY = 10000;

type ReservationRow = {
  id: string;
  booking_code: string;
  room_id: string;
  stay_mode: string;
  stay_period: string;
  guest_count: number;
  guest_name: string;
  guest_email: string | null;
  guest_phone: string;
  guest_notes: string | null;
  status: string;
  created_at: string;
};

type RoomRow = { id: string; name: string };
type StayModeRow = { slug: string; name: string };
type ReservationAuditRow = {
  id: number | string;
  reservation_id: string;
  event_type: string;
  details: Record<string, unknown> | null;
  actor_id: string | null;
  created_at: string;
  reservations?: { booking_code: string } | null;
};
type AdminAuditRow = {
  id: number | string;
  actor_email: string;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
};
type PaymentRow = {
  id: string;
  amount_kz: number;
  payment_method_name: string;
  reference: string | null;
  status: string;
  recorded_by_email: string;
  verified_by_email: string | null;
  verified_at: string | null;
  voided_by_email: string | null;
  voided_at: string | null;
  void_reason: string | null;
  created_at: string;
  reservations?: { booking_code: string; guest_name: string } | null;
};
type ContactLogRow = {
  id: string;
  channel: string;
  direction: string;
  subject: string | null;
  note: string;
  occurred_at: string;
  created_by_email: string;
  customers?: { full_name: string } | null;
  reservations?: { booking_code: string; guest_name: string } | null;
};

class ExportLimitError extends Error {}

async function queryAll<T>(resource: string, filters: URLSearchParams): Promise<T[]> {
  const { baseUrl, serviceKey } = supabaseAdminConfig();
  const rows: T[] = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const params = new URLSearchParams(filters);
    params.set("limit", String(PAGE_SIZE));
    params.set("offset", String(offset));
    const response = await fetch(`${baseUrl}/rest/v1/${resource}?${params.toString()}`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(body)) throw new Error(`Supabase export query failed (${response.status})`);
    rows.push(...body as T[]);
    if (body.length < PAGE_SIZE) return rows;
    if (rows.length >= MAX_ROWS_PER_QUERY) throw new ExportLimitError("O período contém demasiados registos para um único export.");
  }
}

function addWeeklyRange(params: URLSearchParams, column: string, startAt: string, endAt: string) {
  params.set("and", `(${column}.gte.${startAt},${column}.lt.${endAt})`);
}

function splitRange(value: string): [string | null, string | null] {
  const stripped = value.trim().replace(/^[[(]/, "").replace(/[)\]]$/, "");
  const comma = stripped.indexOf(",");
  if (comma < 0) return [null, null];
  return [stripped.slice(0, comma).trim() || null, stripped.slice(comma + 1).trim() || null];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function loadReservations(startAt: string, endAt: string): Promise<WeeklyReservation[]> {
  const reservationParams = new URLSearchParams({
    select: "id,booking_code,room_id,stay_mode,stay_period,guest_count,guest_name,guest_email,guest_phone,guest_notes,status,created_at",
    order: "created_at.asc",
  });
  addWeeklyRange(reservationParams, "created_at", startAt, endAt);

  const [reservationRows, roomRows, modeRows] = await Promise.all([
    queryAll<ReservationRow>("reservations", reservationParams),
    queryAll<RoomRow>("rooms", new URLSearchParams({ select: "id,name", order: "name.asc" })),
    queryAll<StayModeRow>("stay_modes", new URLSearchParams({ select: "slug,name", order: "slug.asc" })),
  ]);
  const rooms = new Map(roomRows.map((room) => [room.id, room.name]));
  const modes = new Map(modeRows.map((mode) => [mode.slug, mode.name]));

  return reservationRows.map((row) => {
    const [checkIn, checkOut] = splitRange(row.stay_period);
    return {
      id: row.id,
      bookingCode: row.booking_code,
      room: rooms.get(row.room_id) ?? "Quarto indisponível",
      stayMode: modes.get(row.stay_mode) ?? row.stay_mode,
      checkIn,
      checkOut,
      guestCount: row.guest_count,
      guestName: row.guest_name,
      guestEmail: row.guest_email,
      guestPhone: row.guest_phone,
      guestNotes: row.guest_notes,
      status: row.status,
      createdAt: row.created_at,
    };
  });
}

async function loadActivities(startAt: string, endAt: string): Promise<WeeklyActivity[]> {
  const reservationAuditParams = new URLSearchParams({
    select: "id,reservation_id,event_type,details,actor_id,created_at,reservations(booking_code)",
    order: "created_at.asc",
  });
  const adminAuditParams = new URLSearchParams({
    select: "id,actor_email,actor_role,action,entity_type,entity_id,details,created_at",
    order: "created_at.asc",
  });
  addWeeklyRange(reservationAuditParams, "created_at", startAt, endAt);
  addWeeklyRange(adminAuditParams, "created_at", startAt, endAt);

  const [reservationRows, adminRows] = await Promise.all([
    queryAll<ReservationAuditRow>("reservation_audit", reservationAuditParams),
    queryAll<AdminAuditRow>("admin_audit_log", adminAuditParams),
  ]);

  const reservationEvents: WeeklyActivity[] = reservationRows.map((row) => {
    const details = isRecord(row.details) ? row.details : {};
    return {
      id: `reservation:${row.id}`,
      occurredAt: row.created_at,
      eventType: row.event_type,
      entityType: "reservation",
      reference: row.reservations?.booking_code ?? row.reservation_id,
      actorId: row.actor_id,
      actorEmail: null,
      actorRole: typeof details.actor_role === "string" ? details.actor_role : null,
      details,
    };
  });
  const adminEvents: WeeklyActivity[] = adminRows.map((row) => {
    const details = isRecord(row.details) ? row.details : {};
    return {
    id: `admin:${row.id}`,
    occurredAt: row.created_at,
    eventType: row.action,
    entityType: row.entity_type,
      reference: row.entity_type === "reservation" ? row.entity_id : (row.entity_type === "payment" || row.entity_type === "contact") && typeof details.bookingCode === "string" ? details.bookingCode : null,
    actorId: null,
    actorEmail: row.actor_email,
    actorRole: row.actor_role,
    details,
  };
  });

  return [...reservationEvents, ...adminEvents].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt) || a.id.localeCompare(b.id));
}

async function loadPayments(startAt: string, endAt: string): Promise<WeeklyPayment[]> {
  const params = new URLSearchParams({
    select: "id,amount_kz,payment_method_name,reference,status,recorded_by_email,verified_by_email,verified_at,voided_by_email,voided_at,void_reason,created_at,reservations(booking_code,guest_name)",
    order: "created_at.asc,id.asc",
  });
  addWeeklyRange(params, "created_at", startAt, endAt);
  const rows = await queryAll<PaymentRow>("payments", params);
  return rows.map((row) => ({
    id: row.id,
    bookingCode: row.reservations?.booking_code ?? "—",
    guestName: row.reservations?.guest_name ?? "—",
    paymentMethod: row.payment_method_name,
    amountKz: Number(row.amount_kz),
    reference: row.reference,
    status: row.status,
    recordedByEmail: row.recorded_by_email,
    verifiedByEmail: row.verified_by_email,
    verifiedAt: row.verified_at,
    voidedByEmail: row.voided_by_email,
    voidedAt: row.voided_at,
    voidReason: row.void_reason,
    createdAt: row.created_at,
  }));
}

async function loadContactLogs(startAt: string, endAt: string): Promise<WeeklyContactLog[]> {
  const params = new URLSearchParams({
    select: "id,channel,direction,subject,note,occurred_at,created_by_email,customers(full_name),reservations(booking_code,guest_name)",
    order: "occurred_at.asc,id.asc",
  });
  addWeeklyRange(params, "occurred_at", startAt, endAt);
  const rows = await queryAll<ContactLogRow>("contact_logs", params);
  return rows.map((row) => ({
    id: row.id,
    linkedRecord: row.reservations?.booking_code
      ? `${row.reservations.booking_code} · ${row.reservations.guest_name}`
      : row.customers?.full_name ?? "Registo associado",
    channel: row.channel,
    direction: row.direction,
    subject: row.subject,
    note: row.note,
    occurredAt: row.occurred_at,
    recordedByEmail: row.created_by_email,
  }));
}

function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : typeof value === "string" ? value : String(value);
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

function toCsv(headers: string[], rows: unknown[][]): string {
  return `\uFEFF${[headers, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n")}`;
}

function reservationsCsv(reservations: WeeklyReservation[]): string {
  const headers = ["Código", "Estado", "Quarto", "Modalidade", "Entrada (Luanda)", "Saída (Luanda)", "Hóspedes", "Nome", "Telefone", "Email", "Observações", "Pedido registado em (Luanda)"];
  const rows = reservations.map((row) => [
    row.bookingCode,
    weeklyStatusLabel(row.status),
    row.room,
    row.stayMode,
    formatLuandaDateTime(row.checkIn),
    formatLuandaDateTime(row.checkOut),
    row.guestCount,
    row.guestName,
    row.guestPhone,
    row.guestEmail,
    row.guestNotes,
    formatLuandaDateTime(row.createdAt),
  ]);
  return toCsv(headers, rows);
}

function activitiesCsv(activities: WeeklyActivity[]): string {
  const headers = ["Data e hora (Luanda)", "Evento", "Registo", "Referência", "Utilizador", "Função", "Detalhes"];
  const rows = activities.map((row) => [
    formatLuandaDateTime(row.occurredAt),
    weeklyEventLabel(row.eventType),
    weeklyEntityLabel(row.entityType),
    row.reference,
    row.actorEmail ?? row.actorId ?? "Sistema",
    row.actorRole,
    JSON.stringify(row.details),
  ]);
  return toCsv(headers, rows);
}

function paymentsCsv(payments: WeeklyPayment[]): string {
  const headers = ["Código da reserva", "Cliente", "Método", "Valor (Kz)", "Estado", "Referência", "Registado por", "Registado em (Luanda)", "Verificado por", "Verificado em (Luanda)", "Anulado por", "Motivo da anulação"];
  const rows = payments.map((row) => [
    row.bookingCode, row.guestName, row.paymentMethod, row.amountKz, weeklyPaymentStatusLabel(row.status), row.reference,
    row.recordedByEmail, formatLuandaDateTime(row.createdAt), row.verifiedByEmail, formatLuandaDateTime(row.verifiedAt), row.voidedByEmail, row.voidReason,
  ]);
  return toCsv(headers, rows);
}

function contactsCsv(contacts: WeeklyContactLog[]): string {
  const headers = ["Data e hora (Luanda)", "Cliente / reserva", "Canal", "Tipo", "Assunto", "Nota operacional", "Registado por"];
  const rows = contacts.map((row) => [
    formatLuandaDateTime(row.occurredAt), row.linkedRecord, weeklyContactChannelLabel(row.channel),
    weeklyContactDirectionLabel(row.direction), row.subject, row.note, row.recordedByEmail,
  ]);
  return toCsv(headers, rows);
}

function csvResponse(content: string, filename: string): Response {
  return new Response(content, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store, max-age=0",
      Pragma: "no-cache",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function xlsxDateTime(value: string | null | undefined): number | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Luanda",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const fields = Object.fromEntries(parts.map((part) => [part.type, Number(part.value)]));
  const luandaAsUtc = Date.UTC(fields.year, fields.month - 1, fields.day, fields.hour, fields.minute, fields.second);
  return (luandaAsUtc - Date.UTC(1899, 11, 30)) / 86_400_000;
}

function reservationsXlsx(rows: WeeklyReservation[]): XlsxTable {
  return {
    title: "Reservas semanais",
    columns: [
      { header: "Código", width: 18 }, { header: "Estado", width: 16 }, { header: "Quarto", width: 24 },
      { header: "Modalidade", width: 23 }, { header: "Entrada · Luanda", width: 21, format: "dateTime" },
      { header: "Saída · Luanda", width: 21, format: "dateTime" }, { header: "Hóspedes", width: 12, format: "integer" },
      { header: "Nome do cliente", width: 27 }, { header: "Telefone", width: 19 }, { header: "Email", width: 30 },
      { header: "Observações", width: 42 }, { header: "Pedido registado · Luanda", width: 25, format: "dateTime" },
    ],
    rows: rows.map((row) => [
      row.bookingCode, weeklyStatusLabel(row.status), row.room, row.stayMode, xlsxDateTime(row.checkIn), xlsxDateTime(row.checkOut),
      row.guestCount, row.guestName, row.guestPhone, row.guestEmail, row.guestNotes, xlsxDateTime(row.createdAt),
    ]),
  };
}

function paymentsXlsx(rows: WeeklyPayment[]): XlsxTable {
  return {
    title: "Pagamentos semanais",
    columns: [
      { header: "Código da reserva", width: 21 }, { header: "Cliente", width: 27 }, { header: "Método", width: 22 },
      { header: "Valor · Kz", width: 18, format: "currency" }, { header: "Estado", width: 17 }, { header: "Referência", width: 24 },
      { header: "Registado por", width: 30 }, { header: "Registado em · Luanda", width: 24, format: "dateTime" },
      { header: "Verificado por", width: 30 }, { header: "Verificado em · Luanda", width: 24, format: "dateTime" },
      { header: "Anulado por", width: 30 }, { header: "Motivo da anulação", width: 38 },
    ],
    rows: rows.map((row) => [
      row.bookingCode, row.guestName, row.paymentMethod, row.amountKz, weeklyPaymentStatusLabel(row.status), row.reference,
      row.recordedByEmail, xlsxDateTime(row.createdAt), row.verifiedByEmail, xlsxDateTime(row.verifiedAt), row.voidedByEmail, row.voidReason,
    ]),
  };
}

function contactsXlsx(rows: WeeklyContactLog[]): XlsxTable {
  return {
    title: "Contactos e conversas",
    columns: [
      { header: "Data e hora · Luanda", width: 24, format: "dateTime" }, { header: "Cliente / reserva", width: 34 },
      { header: "Canal", width: 18 }, { header: "Tipo", width: 18 }, { header: "Assunto", width: 32 },
      { header: "Nota operacional", width: 56 }, { header: "Registado por", width: 30 },
    ],
    rows: rows.map((row) => [
      xlsxDateTime(row.occurredAt), row.linkedRecord, weeklyContactChannelLabel(row.channel), weeklyContactDirectionLabel(row.direction),
      row.subject, row.note, row.recordedByEmail,
    ]),
  };
}

function activitiesXlsx(rows: WeeklyActivity[]): XlsxTable {
  return {
    title: "Histórico de atividades",
    columns: [
      { header: "Data e hora · Luanda", width: 24, format: "dateTime" }, { header: "Evento", width: 34 },
      { header: "Registo", width: 22 }, { header: "Referência", width: 24 }, { header: "Utilizador", width: 34 },
      { header: "Função", width: 18 }, { header: "Detalhes", width: 58 },
    ],
    rows: rows.map((row) => [
      xlsxDateTime(row.occurredAt), weeklyEventLabel(row.eventType), weeklyEntityLabel(row.entityType), row.reference,
      row.actorEmail ?? row.actorId ?? "Sistema", row.actorRole,
      Object.entries(row.details).map(([key, value]) => `${key.replaceAll("_", " ")}: ${typeof value === "string" ? value : JSON.stringify(value)}`).join(" · "),
    ]),
  };
}

function xlsxResponse(content: Buffer, filename: string): Response {
  return new Response(new Uint8Array(content), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store, max-age=0",
      Pragma: "no-cache",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  const limited = await rateLimitResponse(request, "admin-weekly-export", 20, 60, admin.id);
  if (limited) return limited;

  const url = new URL(request.url);
  const week = url.searchParams.get("week") ?? "";
  const period = getWeeklyPeriod(week);
  if (!period) return privateJson({ error: "Escolhe uma semana válida." }, { status: 400 });
  const format = url.searchParams.get("format") ?? "json";
  const type = url.searchParams.get("type") ?? "reservations";
  if (format !== "json" && format !== "csv" && format !== "xlsx") return privateJson({ error: "Formato de exportação inválido." }, { status: 400 });
  if ((format === "csv" || format === "xlsx") && type !== "reservations" && type !== "payments" && type !== "contacts" && type !== "activities") return privateJson({ error: "Tipo de exportação inválido." }, { status: 400 });

  try {
    const generatedAt = formatLuandaDateTime(new Date().toISOString());
    if (format === "xlsx" && type === "reservations") {
      const reservations = await loadReservations(period.startAt, period.endAt);
      return xlsxResponse(createWeeklyXlsx(reservationsXlsx(reservations), `${period.startDate} a ${period.lastDate}`, generatedAt), `villa-valrosa-reservas-${week}.xlsx`);
    }
    if (format === "xlsx" && type === "activities") {
      const activities = await loadActivities(period.startAt, period.endAt);
      return xlsxResponse(createWeeklyXlsx(activitiesXlsx(activities), `${period.startDate} a ${period.lastDate}`, generatedAt), `villa-valrosa-atividades-${week}.xlsx`);
    }
    if (format === "xlsx" && type === "payments") {
      const payments = await loadPayments(period.startAt, period.endAt);
      return xlsxResponse(createWeeklyXlsx(paymentsXlsx(payments), `${period.startDate} a ${period.lastDate}`, generatedAt), `villa-valrosa-pagamentos-${week}.xlsx`);
    }
    if (format === "xlsx" && type === "contacts") {
      const contacts = await loadContactLogs(period.startAt, period.endAt);
      return xlsxResponse(createWeeklyXlsx(contactsXlsx(contacts), `${period.startDate} a ${period.lastDate}`, generatedAt), `villa-valrosa-contactos-${week}.xlsx`);
    }
    if (format === "csv" && type === "reservations") {
      const reservations = await loadReservations(period.startAt, period.endAt);
      return csvResponse(reservationsCsv(reservations), `villa-valrosa-reservas-${week}.csv`);
    }
    if (format === "csv" && type === "activities") {
      const activities = await loadActivities(period.startAt, period.endAt);
      return csvResponse(activitiesCsv(activities), `villa-valrosa-atividades-${week}.csv`);
    }
    if (format === "csv" && type === "payments") {
      const payments = await loadPayments(period.startAt, period.endAt);
      return csvResponse(paymentsCsv(payments), `villa-valrosa-pagamentos-${week}.csv`);
    }
    if (format === "csv" && type === "contacts") {
      const contacts = await loadContactLogs(period.startAt, period.endAt);
      return csvResponse(contactsCsv(contacts), `villa-valrosa-contactos-${week}.csv`);
    }

    const [reservations, payments, contacts, activities] = await Promise.all([
      loadReservations(period.startAt, period.endAt),
      loadPayments(period.startAt, period.endAt),
      loadContactLogs(period.startAt, period.endAt),
      loadActivities(period.startAt, period.endAt),
    ]);
    const data: WeeklyExportData = {
      week,
      period: { start: period.startDate, end: period.lastDate },
      reservations,
      payments,
      contacts,
      activities,
    };
    return privateJson(data);
  } catch (error) {
    console.error("Weekly admin export failed", safeErrorTag(error));
    if (error instanceof ExportLimitError) return privateJson({ error: error.message }, { status: 413 });
    return privateJson({ error: "Não foi possível gerar a exportação desta semana." }, { status: 503 });
  }
}
