import { after } from "next/server";
import { botProtectionResponse } from "@/lib/bot-protection";
import { supabaseRpc } from "@/lib/supabase-server";
import { dispatchReservationNotifications } from "@/lib/telegram";
import { dispatchCustomerReservationEmails } from "@/lib/customer-email";
import { isIsoDateTime, isUuid, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";

export const maxDuration = 30;
export const runtime = "nodejs";

type BookingRequest = {
  requestKey?: string;
  roomId?: string;
  startAt?: string;
  endAt?: string;
  stayMode?: string;
  guestCount?: number;
  guestName?: string;
  guestEmail: string;
  guestPhone?: string;
  guestNotes?: string;
};

export async function POST(request: Request) {
  const botProtection = await botProtectionResponse();
  if (botProtection) return botProtection;
  const limited = await rateLimitResponse(request, "booking-create", 5, 3600);
  if (limited) return limited;
  const parsed = await readJsonBody<BookingRequest>(request, 10 * 1024);
  if ("response" in parsed) return parsed.response;
  const body = parsed.data;

  const valid = isUuid(body.requestKey) && isUuid(body.roomId) && isIsoDateTime(body.startAt)
    && ["2h", "noturna", "24h"].includes(String(body.stayMode))
    && Number.isInteger(body.guestCount) && Number(body.guestCount) > 0 && Number(body.guestCount) <= 30
    && (body.stayMode === "24h" ? isIsoDateTime(body.endAt) : body.endAt == null)
    && typeof body.guestName === "string" && body.guestName.trim().length >= 2 && body.guestName.length <= 160
    && typeof body.guestPhone === "string" && body.guestPhone.trim().length >= 4 && body.guestPhone.length <= 60
    && typeof body.guestEmail === "string" && body.guestEmail.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.guestEmail.trim())
    && (body.guestNotes == null || (typeof body.guestNotes === "string" && body.guestNotes.length <= 2000));
  if (!valid) return Response.json({ error: "Please review the booking details" }, { status: 400 });
  const guestName = body.guestName!.trim();
  const guestPhone = body.guestPhone!.trim();

  try {
    const reservation = await supabaseRpc<{ id: string; booking_code: string; status: string }>("create_booking_request", {
      p_room_id: body.roomId,
      p_request_key: body.requestKey,
      p_start_at: body.startAt,
      p_end_at: body.endAt ?? null,
      p_stay_mode: body.stayMode,
      p_guest_count: body.guestCount,
      p_guest_name: guestName,
      p_guest_email: typeof body.guestEmail === "string" ? body.guestEmail.trim() : null,
      p_guest_phone: guestPhone,
      p_guest_notes: typeof body.guestNotes === "string" ? body.guestNotes.trim() : null,
    });

    // Keep the response quick; notification delivery continues after the response and cannot change the reservation.
    after(async () => {
      await Promise.all([
        dispatchReservationNotifications(1, reservation.id).catch((error) => console.error("Telegram notification dispatch failed", safeErrorTag(error))),
        dispatchCustomerReservationEmails(1, reservation.id).catch((error) => console.error("Customer reservation email dispatch failed", safeErrorTag(error))),
      ]);
    });
    return Response.json({ bookingCode: reservation.booking_code, status: reservation.status }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create booking request";
    console.error("Booking request rejected", safeErrorTag(error));
    if (/unavailable|no longer available|23P01/i.test(message)) {
      return Response.json({ error: "This room is no longer available for those dates. Please search again." }, { status: 409 });
    }
    if (/idempotency key/i.test(message)) {
      return Response.json({ error: "This request key was already used with different details. Start a new request and try again." }, { status: 409 });
    }
    if (/invalid/i.test(message)) return Response.json({ error: "Please review the booking details and minimum notice." }, { status: 400 });
    return Response.json({ error: "Could not submit the request right now. Please try again." }, { status: 503 });
  }
}
