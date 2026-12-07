import { isReadOnlyAdminBypass, requireAdmin } from "@/lib/admin-auth";
import { recordAdminAudit } from "@/lib/admin-audit";
import { supabaseRest } from "@/lib/supabase-server";
import { isSameOrigin, isUuid, privateJson, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";

export async function GET(request: Request) {
  if (!await requireAdmin(request)) return privateJson({ error: "Unauthorized" }, { status: 401 });
  try {
    const rooms = await supabaseRest<unknown[]>("rooms?select=id,name,description,capacity,operational_status,is_published,is_bookable,photos,amenities,created_at,updated_at&order=created_at.asc");
    return privateJson({ rooms });
  } catch (error) {
    console.error("Admin room list failed", safeErrorTag(error));
    return privateJson({ error: "Could not load rooms" }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Invalid request origin" }, { status: 403 });
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Unauthorized" }, { status: 401 });
  if (isReadOnlyAdminBypass(admin)) return privateJson({ error: "O acesso local sem autenticação está em modo de leitura. Configure ADMIN_AUTH_BYPASS_USER_ID com o UUID de uma conta administrativa real para permitir alterações auditadas." }, { status: 403 });
  const limited = await rateLimitResponse(request, "admin-room-update", 60, 60, admin.id);
  if (limited) return privateJson({ error: "Too many requests. Please try again later." }, { status: limited.status, headers: { "Retry-After": limited.headers.get("Retry-After") ?? "60" } });
  const parsed = await readJsonBody<Record<string, unknown>>(request, 20 * 1024);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const body = parsed.data;
  const id = isUuid(body.id) ? body.id : "";
  const payload = {
    name: body.name,
    description: body.description,
    capacity: body.capacity === "" ? null : body.capacity,
    operational_status: body.operational_status,
    is_published: body.is_published,
    is_bookable: body.is_bookable,
    amenities: body.amenities,
    photos: body.photos,
  };
  if (!id || typeof payload.name !== "string" || payload.name.trim().length < 1 || payload.name.length > 120
    || !(payload.description === null || typeof payload.description === "string")
    || !(payload.capacity === null || (Number.isInteger(payload.capacity) && Number(payload.capacity) > 0))
    || !["operational", "in_preparation", "maintenance"].includes(String(payload.operational_status))
    || typeof payload.is_published !== "boolean" || typeof payload.is_bookable !== "boolean"
    || (payload.is_bookable && payload.operational_status !== "operational")
    || !Array.isArray(payload.amenities) || !payload.amenities.every((item) => typeof item === "string" && item.length <= 100)
    || !Array.isArray(payload.photos) || !payload.photos.every((item) => typeof item === "string" && item.length <= 2048 && /^https:\/\//i.test(item))) {
    return privateJson({ error: "Please review the room details" }, { status: 400 });
  }
  try {
    const rooms = await supabaseRest<unknown[]>(`rooms?id=eq.${encodeURIComponent(id)}&select=id,name,description,capacity,operational_status,is_published,is_bookable,photos,amenities,created_at,updated_at`, {
      method: "PATCH", headers: { Prefer: "return=representation" },
      body: JSON.stringify({ ...payload, name: payload.name.trim(), description: typeof payload.description === "string" ? payload.description.trim() || null : null }),
    });
    if (!rooms.length) return privateJson({ error: "Room not found" }, { status: 404 });
    let auditWarning = false;
    try {
      await recordAdminAudit(admin, "room_updated", "room", id, { changedFields: Object.keys(payload) });
    } catch (auditError) {
      auditWarning = true;
      console.error("Room update audit failed", safeErrorTag(auditError));
    }
    return privateJson({ room: rooms[0], auditWarning });
  } catch (error) {
    console.error("Admin room update failed", safeErrorTag(error));
    return privateJson({ error: "Could not save room" }, { status: 503 });
  }
}
