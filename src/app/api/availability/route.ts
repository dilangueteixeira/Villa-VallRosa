import { NextRequest } from "next/server";
import { supabaseRpc } from "@/lib/supabase-server";
import { isIsoDateTime, rateLimitResponse, safeErrorTag } from "@/lib/request-security";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const limited = await rateLimitResponse(request, "availability", 90, 60);
  if (limited) return limited;
  const params = request.nextUrl.searchParams;
  const startAt = params.get("startAt");
  const endAt = params.get("endAt");
  const stayMode = params.get("stayMode");
  const guestCount = Number(params.get("guestCount"));
  if (!isIsoDateTime(startAt) || !["2h", "noturna", "24h"].includes(stayMode ?? "") || !Number.isInteger(guestCount) || guestCount < 1 || guestCount > 30
    || (stayMode === "24h" ? !isIsoDateTime(endAt) : endAt != null)) {
    return Response.json({ error: "Invalid search criteria" }, { status: 400 });
  }
  if (Date.parse(startAt) < Date.now() + 24 * 60 * 60 * 1000) {
    return Response.json({ error: "Please choose a check-in at least 24 hours ahead" }, { status: 400 });
  }
  try {
    const rooms = await supabaseRpc<unknown[]>("get_available_rooms", {
      p_start_at: startAt,
      p_end_at: endAt,
      p_stay_mode: stayMode,
      p_guest_count: guestCount,
    });
    return Response.json({ rooms }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Availability search failed", safeErrorTag(error));
    return Response.json({ error: "Availability could not be checked right now" }, { status: 503 });
  }
}
