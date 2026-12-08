import { isReadOnlyAdminBypass, requireReservationStaff } from "@/lib/admin-auth";
import { isIsoDateTime, isSameOrigin, isUuid, privateJson, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";
import { supabaseAdminConfig, supabaseRpc } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PAGE_SIZE = 25;

type ContactLog = {
  id: string;
  customer_id: string | null;
  reservation_id: string | null;
  channel: "phone" | "whatsapp" | "email" | "in_person" | "other";
  direction: "incoming" | "outgoing" | "internal";
  subject: string | null;
  note: string;
  occurred_at: string;
  created_by_email: string;
  created_by_role: "admin" | "staff";
  created_at: string;
  customers?: { id: string; full_name: string; phone: string } | null;
  reservations?: { id: string; booking_code: string; guest_name: string; rooms?: { name: string } | null } | null;
};

function cleanSearch(value: string | null) {
  return (value ?? "").replace(/[(),."\\*%]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

async function fetchContactLogs(url: string) {
  const { serviceKey } = supabaseAdminConfig();
  const response = await fetch(url, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, Prefer: "count=exact" },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(body)) throw new Error("Contact log query failed");
  const range = response.headers.get("content-range")?.split("/")[1];
  const total = range && range !== "*" ? Number(range) : body.length;
  return { rows: body as ContactLog[], total };
}

export async function GET(request: Request) {
  const actor = await requireReservationStaff(request);
  if (!actor) return privateJson({ error: "Acesso à equipa necessário." }, { status: 401 });
  const limited = await rateLimitResponse(request, "admin-conversations-read", 60, 60, actor.id);
  if (limited) return limited;

  try {
    const url = new URL(request.url);
    const page = Math.max(1, Math.min(10000, Number(url.searchParams.get("page")) || 1));
    const params = new URLSearchParams({
      select: "id,customer_id,reservation_id,channel,direction,subject,note,occurred_at,created_by_email,created_by_role,created_at,customers(id,full_name,phone),reservations(id,booking_code,guest_name,rooms(name))",
      order: "occurred_at.desc,id.desc",
      limit: String(PAGE_SIZE),
      offset: String((page - 1) * PAGE_SIZE),
    });
    const customerId = url.searchParams.get("customerId");
    const reservationId = url.searchParams.get("reservationId");
    if (customerId) {
      if (!isUuid(customerId)) return privateJson({ error: "Cliente inválido." }, { status: 400 });
      params.set("customer_id", `eq.${customerId}`);
    }
    if (reservationId) {
      if (!isUuid(reservationId)) return privateJson({ error: "Reserva inválida." }, { status: 400 });
      params.set("reservation_id", `eq.${reservationId}`);
    }
    const query = cleanSearch(url.searchParams.get("q"));
    if (query) params.set("or", `(subject.ilike.*${query}*,note.ilike.*${query}*)`);

    const { rows, total } = await fetchContactLogs(`${supabaseAdminConfig().baseUrl}/rest/v1/contact_logs?${params}`);
    return privateJson({ conversations: rows, total, page, pageSize: PAGE_SIZE });
  } catch (error) {
    console.error("Admin conversations list failed", safeErrorTag(error));
    return privateJson({ error: "Não foi possível carregar os registos de contacto." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Origem de pedido inválida." }, { status: 403 });
  const actor = await requireReservationStaff(request);
  if (!actor) return privateJson({ error: "Acesso à equipa necessário." }, { status: 401 });
  if (isReadOnlyAdminBypass(actor)) return privateJson({ error: "O acesso local sem autenticação está em modo de leitura." }, { status: 403 });
  if (!actor.email) return privateJson({ error: "A conta precisa de um email para registar a autoria." }, { status: 403 });
  const limited = await rateLimitResponse(request, "admin-conversation-create", 30, 60, actor.id);
  if (limited) return limited;

  const parsed = await readJsonBody<Record<string, unknown>>(request, 10 * 1024);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const body = parsed.data;
  const customerId = typeof body.customerId === "string" ? body.customerId : null;
  const reservationId = typeof body.reservationId === "string" ? body.reservationId : null;
  const channel = body.channel;
  const direction = body.direction;
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const note = typeof body.note === "string" ? body.note.trim() : "";
  const occurredAt = typeof body.occurredAt === "string" ? body.occurredAt : "";
  const occurredDate = new Date(occurredAt);
  if ((!customerId && !reservationId)
    || (customerId !== null && !isUuid(customerId))
    || (reservationId !== null && !isUuid(reservationId))
    || !["phone", "whatsapp", "email", "in_person", "other"].includes(String(channel))
    || !["incoming", "outgoing", "internal"].includes(String(direction))
    || subject.length > 160 || note.length < 1 || note.length > 4000
    || !isIsoDateTime(occurredAt) || Number.isNaN(occurredDate.valueOf()) || occurredDate.valueOf() > Date.now() + 5 * 60_000) {
    return privateJson({ error: "Revise o cliente/reserva, o canal, a direção, a data e a nota." }, { status: 400 });
  }

  try {
    const conversation = await supabaseRpc<ContactLog>("admin_create_contact_log", {
      p_customer_id: customerId,
      p_reservation_id: reservationId,
      p_channel: channel,
      p_direction: direction,
      p_subject: subject || null,
      p_note: note,
      p_occurred_at: occurredAt,
      p_actor_id: actor.id,
      p_actor_email: actor.email,
      p_actor_role: actor.role,
    });
    return privateJson({ conversation }, { status: 201 });
  } catch (error) {
    const code = (error as Error & { code?: string }).code;
    console.error("Admin conversation create failed", safeErrorTag(error));
    if (code === "P0002") return privateJson({ error: "O cliente ou a reserva já não existe." }, { status: 404 });
    if (code === "22023") return privateJson({ error: "Revise os dados do registo de contacto." }, { status: 400 });
    if (code === "42501") return privateJson({ error: "Não tem autorização para guardar este registo." }, { status: 403 });
    return privateJson({ error: "Não foi possível guardar o registo de contacto." }, { status: 503 });
  }
}
