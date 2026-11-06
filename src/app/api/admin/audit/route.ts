import { requireAdmin } from "@/lib/admin-auth";
import { supabaseRest } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!await requireAdmin(request)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const reservationId = new URL(request.url).searchParams.get("reservationId");
  if (!reservationId || !/^[0-9a-f-]{36}$/i.test(reservationId)) return Response.json({ error: "Invalid reservation" }, { status: 400 });
  try {
    const events = await supabaseRest<unknown[]>(`reservation_audit?select=id,event_type,details,actor_id,created_at&reservation_id=eq.${encodeURIComponent(reservationId)}&order=created_at.desc&limit=100`);
    return Response.json({ events });
  } catch (error) {
    console.error("Admin reservation history failed", error);
    return Response.json({ error: "Could not load reservation history" }, { status: 503 });
  }
}
