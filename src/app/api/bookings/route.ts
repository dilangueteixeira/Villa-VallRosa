import { supabaseRpc } from "@/lib/supabase-server";
import { dispatchReservationNotifications } from "@/lib/telegram";

export const maxDuration = 15;

type BookingRequest = {
  roomId?: string;
  startAt?: string;
  endAt?: string;
  stayMode?: string;
  guestCount?: number;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  guestNotes?: string;
};

export async function POST(request: Request) {
  let body: BookingRequest;
  try { body = await request.json() as BookingRequest; }
  catch { return Response.json({ error: "Invalid request" }, { status: 400 }); }

  const valid = typeof body.roomId === "string" && typeof body.startAt === "string" && !Number.isNaN(Date.parse(body.startAt))
    && ["2h", "noturna", "24h"].includes(String(body.stayMode))
    && Number.isInteger(body.guestCount) && Number(body.guestCount) > 0
    && typeof body.guestName === "string" && body.guestName.trim().length >= 2 && body.guestName.length <= 160
    && typeof body.guestPhone === "string" && body.guestPhone.trim().length >= 4 && body.guestPhone.length <= 60
    && (body.guestEmail == null || (typeof body.guestEmail === "string" && body.guestEmail.length <= 200))
    && (body.guestNotes == null || (typeof body.guestNotes === "string" && body.guestNotes.length <= 2000));
  if (!valid) return Response.json({ error: "Please review the booking details" }, { status: 400 });
  const guestName = body.guestName!.trim();
  const guestPhone = body.guestPhone!.trim();

  try {
    const reservation = await supabaseRpc<{ id: string; booking_code: string; status: string }>("create_booking_request", {
      p_room_id: body.roomId,
      p_start_at: body.startAt,
      p_end_at: body.endAt ?? null,
      p_stay_mode: body.stayMode,
      p_guest_count: body.guestCount,
      p_guest_name: guestName,
      p_guest_email: typeof body.guestEmail === "string" ? body.guestEmail.trim() : null,
      p_guest_phone: guestPhone,
      p_guest_notes: typeof body.guestNotes === "string" ? body.guestNotes.trim() : null,
    });

    // The request is already stored: sending is bounded and cannot change its status.
    await dispatchReservationNotifications(1).catch((error) => console.error("Telegram notification dispatch failed", error));
    return Response.json({ bookingCode: reservation.booking_code, status: reservation.status }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create booking request";
    console.error("Booking request rejected", error);
    if (/unavailable|no longer available|23P01/i.test(message)) {
      return Response.json({ error: "This room is no longer available for those dates. Please search again." }, { status: 409 });
    }
    if (/invalid/i.test(message)) return Response.json({ error: "Please review the booking details and minimum notice." }, { status: 400 });
    return Response.json({ error: "Could not submit the request right now. Please try again." }, { status: 503 });
  }
}
