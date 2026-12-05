import { isReadOnlyAdminBypass, requireAdmin } from "@/lib/admin-auth";
import { recordAdminAudit } from "@/lib/admin-audit";
import { supabaseRest, supabaseRpc } from "@/lib/supabase-server";
import { isIsoDateTime, isSameOrigin, isUuid, privateJson, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!await requireAdmin(request)) return privateJson({ error: "Unauthorized" }, { status: 401 });
  try {
    const blocks = await supabaseRest<unknown[]>("room_blocks?select=id,room_id,blocked_period,reason,created_at,rooms(name)&order=created_at.desc&limit=100");
    return privateJson({ blocks });
  } catch (error) {
    console.error("Admin room blocks list failed", safeErrorTag(error));
    return privateJson({ error: "Could not load room blocks" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Invalid request origin" }, { status: 403 });
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Unauthorized" }, { status: 401 });
  if (isReadOnlyAdminBypass(admin)) return privateJson({ error: "O acesso local sem autenticação está em modo de leitura. Configure ADMIN_AUTH_BYPASS_USER_ID com o UUID de uma conta administrativa real para permitir alterações auditadas." }, { status: 403 });
  const limited = await rateLimitResponse(request, "admin-room-block", 30, 60, admin.id);
  if (limited) return privateJson({ error: "Too many requests. Please try again later." }, { status: limited.status, headers: { "Retry-After": limited.headers.get("Retry-After") ?? "60" } });
  const parsed = await readJsonBody<{ roomId?: unknown; startAt?: unknown; endAt?: unknown; reason?: unknown }>(request, 4 * 1024);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const body = parsed.data;
  if (!isUuid(body.roomId) || !isIsoDateTime(body.startAt) || !isIsoDateTime(body.endAt)
    || (body.reason != null && (typeof body.reason !== "string" || body.reason.length > 300))) {
    return privateJson({ error: "Enter a room and a valid time interval" }, { status: 400 });
  }
  try {
    const block = await supabaseRpc<unknown>("admin_create_room_block", {
      p_room_id: body.roomId, p_start_at: body.startAt, p_end_at: body.endAt,
      p_reason: typeof body.reason === "string" ? body.reason.trim() : null, p_actor_id: admin.id,
    });
    const blockId = typeof block === "object" && block !== null && "id" in block ? String((block as { id: unknown }).id) : String(body.roomId);
    let auditWarning = false;
    try {
      await recordAdminAudit(admin, "room_block_created", "room_block", blockId, { roomId: body.roomId, startAt: body.startAt, endAt: body.endAt, reason: typeof body.reason === "string" ? body.reason.trim() : null });
    } catch (auditError) {
      auditWarning = true;
      console.error("Room block audit failed", safeErrorTag(auditError));
    }
    return privateJson({ block, auditWarning }, { status: 201 });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Could not create block";
    console.error("Admin room block failed", safeErrorTag(error));
    if (/already occupies/i.test(reason)) return privateJson({ error: "A reservation already occupies this interval" }, { status: 409 });
    return privateJson({ error: "Could not block this interval" }, { status: 400 });
  }
}
