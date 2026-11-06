import { requireAdmin } from "@/lib/admin-auth";
import { supabaseRest } from "@/lib/supabase-server";

export async function GET(request: Request) {
  if (!await requireAdmin(request)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const rooms = await supabaseRest<unknown[]>("rooms?select=id,name,description,capacity,operational_status,is_published,is_bookable,photos,amenities,created_at,updated_at&order=created_at.asc");
    return Response.json({ rooms });
  } catch (error) {
    console.error("Admin room list failed", error);
    return Response.json({ error: "Could not load rooms" }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  if (!await requireAdmin(request)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return Response.json({ error: "Invalid request" }, { status: 400 }); }
  const id = typeof body.id === "string" ? body.id : "";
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
    return Response.json({ error: "Please review the room details" }, { status: 400 });
  }
  try {
    const rooms = await supabaseRest<unknown[]>(`rooms?id=eq.${encodeURIComponent(id)}&select=id,name,description,capacity,operational_status,is_published,is_bookable,photos,amenities,created_at,updated_at`, {
      method: "PATCH", headers: { Prefer: "return=representation" },
      body: JSON.stringify({ ...payload, name: payload.name.trim(), description: typeof payload.description === "string" ? payload.description.trim() || null : null }),
    });
    if (!rooms.length) return Response.json({ error: "Room not found" }, { status: 404 });
    return Response.json({ room: rooms[0] });
  } catch (error) {
    console.error("Admin room update failed", error);
    return Response.json({ error: "Could not save room" }, { status: 503 });
  }
}
