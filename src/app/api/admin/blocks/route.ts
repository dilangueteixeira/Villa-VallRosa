import { requireAdmin } from "@/lib/admin-auth";
import { supabaseRest, supabaseRpc } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!await requireAdmin(request)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const blocks = await supabaseRest<unknown[]>("room_blocks?select=id,room_id,blocked_period,reason,created_at,rooms(name)&order=created_at.desc&limit=100");
    return Response.json({ blocks });
  } catch (error) {
    console.error("Admin room blocks list failed", error);
    return Response.json({ error: "Could not load room blocks" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });
  let body: { roomId?: unknown; startAt?: unknown; endAt?: unknown; reason?: unknown };
  try { body = await request.json(); }
  catch { return Response.json({ error: "Invalid request" }, { status: 400 }); }
  if (typeof body.roomId !== "string" || typeof body.startAt !== "string" || typeof body.endAt !== "string"
    || Number.isNaN(Date.parse(body.startAt)) || Number.isNaN(Date.parse(body.endAt))
    || (body.reason != null && (typeof body.reason !== "string" || body.reason.length > 300))) {
    return Response.json({ error: "Enter a room and a valid time interval" }, { status: 400 });
  }
  try {
    const block = await supabaseRpc<unknown>("admin_create_room_block", {
      p_room_id: body.roomId, p_start_at: body.startAt, p_end_at: body.endAt,
      p_reason: typeof body.reason === "string" ? body.reason.trim() : null, p_actor_id: admin.id,
    });
    return Response.json({ block }, { status: 201 });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Could not create block";
    console.error("Admin room block failed", error);
    if (/already occupies/i.test(reason)) return Response.json({ error: "A reservation already occupies this interval" }, { status: 409 });
    return Response.json({ error: "Could not block this interval" }, { status: 400 });
  }
}
