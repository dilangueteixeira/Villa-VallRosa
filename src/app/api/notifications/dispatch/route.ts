import { dispatchPaymentNotifications, dispatchReservationNotifications } from "@/lib/telegram";
import { dispatchCustomerReservationEmails } from "@/lib/customer-email";
import { isUuid, safeErrorTag } from "@/lib/request-security";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const reservationId = new URL(request.url).searchParams.get("reservationId") ?? undefined;
  if (reservationId && !isUuid(reservationId)) return Response.json({ error: "Invalid reservation ID" }, { status: 400 });
  try {
    const [reservations, payments, customerEmails] = await Promise.all([
      dispatchReservationNotifications(reservationId ? 1 : 3, reservationId),
      reservationId ? Promise.resolve({ sent: 0, failed: 0, skipped: true }) : dispatchPaymentNotifications(3),
      dispatchCustomerReservationEmails(reservationId ? 1 : 3, reservationId),
    ]);
    return Response.json({ reservations, payments, customerEmails });
  } catch (error) {
    console.error("Notification outbox dispatch failed", safeErrorTag(error));
    return Response.json({ error: "Notification dispatch failed" }, { status: 503 });
  }
}
