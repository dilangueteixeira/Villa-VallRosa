import { requireAdmin, requireReservationStaff } from "@/lib/admin-auth";
import { isUuid, privateJson, safeErrorTag } from "@/lib/request-security";
import { supabaseRest, supabaseRpc } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const reservationId = requestUrl.searchParams.get("reservationId");
  if (reservationId) {
    if (!await requireReservationStaff(request)) return privateJson({ error: "Unauthorized" }, { status: 401 });
    if (!isUuid(reservationId)) return privateJson({ error: "Invalid reservation" }, { status: 400 });
    try {
      const events = await supabaseRest<unknown[]>(`reservation_audit?select=id,event_type,details,actor_id,created_at&reservation_id=eq.${encodeURIComponent(reservationId)}&order=created_at.desc&limit=100`);
      return privateJson({ events });
    } catch (error) {
      console.error("Admin reservation history failed", safeErrorTag(error));
      return privateJson({ error: "Could not load reservation history" }, { status: 503 });
    }
  }

  if (!await requireAdmin(request)) return privateJson({ error: "Unauthorized" }, { status: 401 });
  const page = Math.max(1, Math.min(100000, Number(requestUrl.searchParams.get("page")) || 1));
  const pageSize = 50;
  try {
    const rows = await supabaseRpc<{
      event_id: string; event_type: string; actor_id: string | null; actor_email: string | null; actor_role: string | null;
      entity_type: string; entity_id: string | null; reservation_code: string | null; details: Record<string, unknown>; created_at: string;
    }[]>("admin_activity_feed", { p_limit: pageSize + 1, p_offset: (page - 1) * pageSize });
    const hasMore = rows.length > pageSize;
    const events = rows.slice(0, pageSize).map(row => ({
      id: row.event_id,
      eventType: row.event_type,
      actorId: row.actor_id,
      actorEmail: row.actor_email,
      actorRole: row.actor_role,
      entityType: row.entity_type,
      entityId: row.entity_id,
      reference: row.reservation_code,
      details: row.details ?? {},
      occurredAt: row.created_at,
    }));
    return privateJson({ events, page, pageSize, hasMore });
  } catch (error) {
    console.error("Global admin activity feed failed", safeErrorTag(error));
    return privateJson({ error: "Não foi possível carregar o histórico global. Aplique a migração do histórico administrativo no Supabase." }, { status: 503 });
  }
}
