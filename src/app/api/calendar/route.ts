import { NextRequest } from "next/server";
import { supabaseRpc } from "@/lib/supabase-server";
import { rateLimitResponse, safeErrorTag } from "@/lib/request-security";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const limited = await rateLimitResponse(request, "calendar", 120, 60);
  if (limited) return limited;
  const params = request.nextUrl.searchParams;
  const from = params.get("from");
  const to = params.get("to");
  const guests = Number(params.get("guests") ?? "1");
  const fromDate = from && /^\d{4}-\d{2}-\d{2}$/.test(from) ? new Date(`${from}T00:00:00Z`) : null;
  const toDate = to && /^\d{4}-\d{2}-\d{2}$/.test(to) ? new Date(`${to}T00:00:00Z`) : null;
  const spanDays = fromDate && toDate ? (toDate.getTime() - fromDate.getTime()) / 86_400_000 : NaN;
  if (!fromDate || !toDate || Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())
    || fromDate.toISOString().slice(0, 10) !== from || toDate.toISOString().slice(0, 10) !== to
    || spanDays < 0 || spanDays > 62 || !Number.isInteger(guests) || guests < 1 || guests > 30) {
    return Response.json({ error: "Invalid calendar range" }, { status: 400 });
  }
  try {
    const days = await supabaseRpc<{ stay_date: string; total_rooms: number; available_rooms: number }[]>("get_room_calendar", {
      p_from: from, p_to: to, p_guest_count: guests,
    });
    return Response.json({ days }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Room calendar lookup failed", safeErrorTag(error));
    return Response.json({ error: "Calendar availability could not be loaded" }, { status: 503 });
  }
}
