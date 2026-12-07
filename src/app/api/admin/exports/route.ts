import { requireAdmin } from "@/lib/admin-auth";
import { privateJson, rateLimitResponse, safeErrorTag } from "@/lib/request-security";
import { supabaseAdminConfig } from "@/lib/supabase-server";
import { formatLuandaDateTime, getWeeklyPeriod, weeklyEntityLabel, weeklyEventLabel, weeklyStatusLabel, type WeeklyActivity, type WeeklyExportData, type WeeklyReservation } from "@/lib/weekly-export";

export const dynamic = "force-dynamic";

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
  const adminEvents: WeeklyActivity[] = adminRows.map((row) => ({
    id: `admin:${row.id}`,
    occurredAt: row.created_at,
    eventType: row.action,
    entityType: row.entity_type,
    reference: row.entity_type === "reservation" ? row.entity_id : null,
    actorId: null,
    actorEmail: row.actor_email,
    actorRole: row.actor_role,
    details: isRecord(row.details) ? row.details : {},
  }));

  return [...reservationEvents, ...adminEvents].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt) || a.id.localeCompare(b.id));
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
  if (format !== "json" && format !== "csv") return privateJson({ error: "Formato de exportação inválido." }, { status: 400 });
  if (format === "csv" && type !== "reservations" && type !== "activities") return privateJson({ error: "Tipo de exportação inválido." }, { status: 400 });

  try {
    if (format === "csv" && type === "reservations") {
      const reservations = await loadReservations(period.startAt, period.endAt);
      return csvResponse(reservationsCsv(reservations), `villa-valrosa-reservas-${week}.csv`);
    }
    if (format === "csv" && type === "activities") {
      const activities = await loadActivities(period.startAt, period.endAt);
      return csvResponse(activitiesCsv(activities), `villa-valrosa-atividades-${week}.csv`);
    }

    const [reservations, activities] = await Promise.all([
      loadReservations(period.startAt, period.endAt),
      loadActivities(period.startAt, period.endAt),
    ]);
    const data: WeeklyExportData = {
      week,
      period: { start: period.startDate, end: period.lastDate },
      reservations,
      activities,
    };
    return privateJson(data);
  } catch (error) {
    console.error("Weekly admin export failed", safeErrorTag(error));
    if (error instanceof ExportLimitError) return privateJson({ error: error.message }, { status: 413 });
    return privateJson({ error: "Não foi possível gerar a exportação desta semana." }, { status: 503 });
  }
}
