import { dispatchReservationNotifications } from "@/lib/telegram";
import { safeErrorTag } from "@/lib/request-security";

export const maxDuration = 30;
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return Response.json(await dispatchReservationNotifications(3));
  } catch (error) {
    console.error("Notification outbox dispatch failed", safeErrorTag(error));
    return Response.json({ error: "Notification dispatch failed" }, { status: 503 });
  }
}
