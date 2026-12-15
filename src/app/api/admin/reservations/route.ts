import { after } from "next/server";
import { isReadOnlyAdminBypass, requireAdmin, requireReservationStaff } from "@/lib/admin-auth";
import { supabaseAdminConfig, supabaseAdminHeaders, supabaseRpc } from "@/lib/supabase-server";
import { dispatchReservationNotifications } from "@/lib/telegram";
import { dispatchCustomerReservationEmails } from "@/lib/customer-email";
import { canRequestReservationUpdate } from "@/lib/reservation-permissions.mjs";
import { isIsoDateTime, isSameOrigin, isUuid, privateJson, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Invalid request origin" }, { status: 403 });
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Unauthorized" }, { status: 401 });
  if (isReadOnlyAdminBypass(admin)) return privateJson({ error: "O acesso local sem autenticação está em modo de leitura. Configure ADMIN_AUTH_BYPASS_USER_ID com o UUID de uma conta administrativa real para permitir alterações auditadas." }, { status: 403 });
  const limited = await rateLimitResponse(request, "admin-reservation-create", 60, 60, admin.id);
  if (limited) return privateJson({ error: "Too many requests. Please try again later." }, { status: limited.status, headers: { "Retry-After": limited.headers.get("Retry-After") ?? "60" } });
  const parsed = await readJsonBody<Record<string, unknown>>(request, 10 * 1024);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const body = parsed.data;
  const valid = isUuid(body.roomId) && isIsoDateTime(body.startAt)
    && ["2h", "noturna", "24h"].includes(String(body.stayMode))
    && (body.stayMode === "24h" ? isIsoDateTime(body.endAt) : body.endAt == null)
    && Number.isInteger(body.guestCount) && Number(body.guestCount) > 0 && Number(body.guestCount) <= 30
    && typeof body.guestName === "string" && body.guestName.trim().length >= 2 && body.guestName.length <= 160
    && typeof body.guestPhone === "string" && body.guestPhone.trim().length >= 4 && body.guestPhone.length <= 60
    && (body.guestEmail == null || (typeof body.guestEmail === "string" && body.guestEmail.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.guestEmail.trim())))
    && (body.guestNotes == null || (typeof body.guestNotes === "string" && body.guestNotes.length <= 2000))
    && ["pending", "confirmed"].includes(String(body.status));
  if (!valid) return privateJson({ error: "Please review the manual reservation details" }, { status: 400 });
  try {
    const reservation = await supabaseRpc<{ id: string }>("admin_create_reservation", {
      p_room_id: body.roomId, p_start_at: body.startAt, p_end_at: body.endAt ?? null,
      p_stay_mode: body.stayMode, p_guest_count: body.guestCount, p_guest_name: (body.guestName as string).trim(),
      p_guest_email: typeof body.guestEmail === "string" ? body.guestEmail.trim() : null,
      p_guest_phone: (body.guestPhone as string).trim(), p_guest_notes: typeof body.guestNotes === "string" ? body.guestNotes.trim() : null,
      p_status: body.status, p_actor_id: admin.id,
    });
    after(async () => {
      await Promise.all([
        dispatchReservationNotifications(10, reservation.id).catch(error => console.error("Manual reservation Telegram dispatch failed", safeErrorTag(error))),
        dispatchCustomerReservationEmails(10, reservation.id).catch(error => console.error("Manual reservation email dispatch failed", safeErrorTag(error))),
      ]);
    });
    return privateJson({ reservation }, { status: 201 });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Could not create reservation";
    console.error("Admin manual reservation failed", safeErrorTag(error));
    if (/unavailable|availability|23P01|no longer/i.test(reason)) return privateJson({ error: "The selected room is not available for those dates." }, { status: 409 });
    return privateJson({ error: "Could not create the manual reservation." }, { status: 400 });
  }
}

export async function GET(request: Request) {
  if (!await requireReservationStaff(request)) return privateJson({ error: "Unauthorized" }, { status: 401 });
  try {
    const { baseUrl } = supabaseAdminConfig();
    const params = new URLSearchParams({ select: "id,booking_code,room_id,stay_mode,stay_period,guest_count,guest_name,guest_email,guest_phone,guest_notes,status,hold_until,created_at,rooms(name)", order: "created_at.desc", limit: "20", offset: "0" });
    const requestUrl = new URL(request.url);
    const requestedId = requestUrl.searchParams.get("id");
    const page = requestedId && /^[0-9a-f-]{36}$/i.test(requestedId) ? 1 : Math.max(1, Math.min(10000, Number(requestUrl.searchParams.get("page")) || 1));
    params.set("offset", String((page - 1) * 20));
    if (requestedId && /^[0-9a-f-]{36}$/i.test(requestedId)) params.set("id", `eq.${requestedId}`);
    const status = requestUrl.searchParams.get("status");
    const room = requestUrl.searchParams.get("room");
    const mode = requestUrl.searchParams.get("mode");
    const from = requestUrl.searchParams.get("from");
    const to = requestUrl.searchParams.get("to");
    const q = (requestUrl.searchParams.get("q") ?? "").replace(/[(),*]/g, " ").trim().slice(0, 80);
    const sort = requestUrl.searchParams.get("sort");
    const direction = requestUrl.searchParams.get("direction") === "asc" ? "asc" : "desc";
    if (["pending", "confirmed", "rejected", "cancelled", "expired"].includes(status ?? "")) params.set("status", `eq.${status}`);
    if (room && /^[0-9a-f-]{36}$/i.test(room)) params.set("room_id", `eq.${room}`);
    if (["2h", "noturna", "24h"].includes(mode ?? "")) params.set("stay_mode", `eq.${mode}`);
    if (q) params.set("or", `(booking_code.ilike.*${q}*,guest_name.ilike.*${q}*,guest_email.ilike.*${q}*,guest_phone.ilike.*${q}*)`);
    if ((from && /^\d{4}-\d{2}-\d{2}$/.test(from)) || (to && /^\d{4}-\d{2}-\d{2}$/.test(to))) {
      const startDate = from && /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : to!;
      const endDate = to && /^\d{4}-\d{2}-\d{2}$/.test(to) ? to : from!;
      params.set("stay_period", `ov.[${startDate}T00:00:00+01:00,${endDate}T23:59:59+01:00]`);
    }
    if (["created_at", "stay_period", "booking_code"].includes(sort ?? "")) params.set("order", `${sort}.${direction}`);
    const response = await fetch(`${baseUrl}/rest/v1/reservations?${params}`, { headers: supabaseAdminHeaders({ Prefer: "count=exact" }), cache: "no-store", signal: AbortSignal.timeout(12000) });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(typeof body?.message === "string" ? body.message : "Could not load reservations");
    const count = response.headers.get("content-range")?.split("/")[1];
    const total = count && count !== "*" ? Number(count) : (body as unknown[]).length;
    return privateJson({ reservations: body, total, page, pageSize: 20 });
  } catch (error) {
    console.error("Admin reservation list failed", safeErrorTag(error));
    return privateJson({ error: "Could not load reservations" }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Invalid request origin" }, { status: 403 });
  const actor = await requireReservationStaff(request);
  if (!actor) return privateJson({ error: "Unauthorized" }, { status: 401 });
  if (isReadOnlyAdminBypass(actor)) return privateJson({ error: "O acesso local sem autenticação está em modo de leitura. Configure ADMIN_AUTH_BYPASS_USER_ID com o UUID de uma conta administrativa real para permitir alterações auditadas." }, { status: 403 });
  const limited = await rateLimitResponse(request, "admin-reservation-update", 120, 60, actor.id);
  if (limited) return privateJson({ error: "Too many requests. Please try again later." }, { status: limited.status, headers: { "Retry-After": limited.headers.get("Retry-After") ?? "60" } });
  const parsed = await readJsonBody<{ id?: unknown; status?: unknown; reason?: unknown; action?: unknown; roomId?: unknown; startAt?: unknown; endAt?: unknown; stayMode?: unknown }>(request, 12 * 1024);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const body = parsed.data;
  if (!isUuid(body.id)) {
    return privateJson({ error: "Invalid reservation action" }, { status: 400 });
  }
  if (!canRequestReservationUpdate(actor.role, body.action, body.status)) {
    return privateJson({ error: "This action requires administrator permission" }, { status: 403 });
  }
  try {
    if (body.action === "reschedule" && isUuid(body.roomId) && isIsoDateTime(body.startAt)
      && ["2h", "noturna", "24h"].includes(String(body.stayMode))
      && (body.stayMode === "24h" ? isIsoDateTime(body.endAt) : body.endAt == null)) {
      const reservation = await supabaseRpc<unknown>("admin_reschedule_reservation", {
        p_reservation_id: body.id, p_room_id: body.roomId, p_start_at: body.startAt,
        p_stay_mode: body.stayMode, p_actor_id: actor.id, p_end_at: body.endAt ?? null,
      });
      after(async () => {
        await Promise.all([
          dispatchReservationNotifications(10, body.id as string).catch(error => console.error("Rescheduled reservation Telegram dispatch failed", safeErrorTag(error))),
          dispatchCustomerReservationEmails(10, body.id as string).catch(error => console.error("Rescheduled reservation email dispatch failed", safeErrorTag(error))),
        ]);
      });
      return privateJson({ reservation });
    }
    if (!["confirmed", "rejected", "cancelled"].includes(String(body.status))) {
      return privateJson({ error: "Invalid reservation action" }, { status: 400 });
    }
    if (body.status === "cancelled" && (typeof body.reason !== "string" || body.reason.trim().length < 3 || body.reason.trim().length > 1000)) {
      return privateJson({ error: "A cancellation reason of 3 to 1000 characters is required" }, { status: 400 });
    }
    const reservation = await supabaseRpc<unknown>("admin_update_reservation", {
      p_reservation_id: body.id,
      p_next_status: body.status,
      p_actor_id: actor.id,
      p_actor_role: actor.role,
      p_reason: body.status === "cancelled" ? (body.reason as string).trim() : null,
    });
    after(async () => {
      await Promise.all([
        dispatchReservationNotifications(10, body.id as string).catch(error => console.error("Reservation status Telegram dispatch failed", safeErrorTag(error))),
        dispatchCustomerReservationEmails(10, body.id as string).catch(error => console.error("Reservation status email dispatch failed", safeErrorTag(error))),
      ]);
    });
    return privateJson({ reservation });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Update failed";
    console.error("Admin reservation update failed", safeErrorTag(error));
    if ((error as Error & { code?: string }).code === "PGRST202") {
      return privateJson({ error: "A base de dados ainda precisa da migração de segurança 20261113090000_security_rate_limits.sql. Aplique-a no Supabase e tente novamente." }, { status: 503 });
    }
    if ((error as Error & { code?: string }).code === "42501" || /only administrators can cancel/i.test(reason)) {
      return privateJson({ error: "Only an administrator can cancel a confirmed reservation." }, { status: 403 });
    }
    if ((error as Error & { code?: string }).code === "40001" || /reservation changed/i.test(reason)) {
      return privateJson({ error: "The reservation changed at the same time. Refresh the record and retry." }, { status: 409 });
    }
    if (/availability changed|only pending|cannot be cancelled|cannot be rescheduled/i.test(reason)) return privateJson({ error: reason }, { status: 409 });
    if (/cancellation reason/i.test(reason)) return privateJson({ error: reason }, { status: 400 });
    return privateJson({ error: "Could not update reservation" }, { status: 503 });
  }
}
