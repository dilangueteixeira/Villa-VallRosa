import { NextRequest } from "next/server";
import { supabaseRpc } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const from = params.get("from");
  const to = params.get("to");
  const guests = Number(params.get("guests") ?? "1");
  if (!from || !to || !/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)
    || !Number.isInteger(guests) || guests < 1 || guests > 30) {
    return Response.json({ error: "Invalid calendar range" }, { status: 400 });
  }
  try {
    const days = await supabaseRpc<{ stay_date: string; total_rooms: number; available_rooms: number }[]>("get_room_calendar", {
      p_from: from, p_to: to, p_guest_count: guests,
    });
    return Response.json({ days });
  } catch (error) {
    console.error("Room calendar lookup failed", error);
    return Response.json({ error: "Calendar availability could not be loaded" }, { status: 503 });
  }
}
