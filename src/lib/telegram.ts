import "server-only";
import { supabaseAdminConfig, supabaseRpc, supabaseRest } from "@/lib/supabase-server";
import { safeErrorTag } from "@/lib/request-security";

type OutboxItem = {
  id: string;
  reservation_id: string;
  event_type: string;
  payload: {
    booking_code?: string;
    room?: string;
    stay_mode?: string;
    start_at?: string;
    end_at?: string;
    status?: string;
  };
  attempts: number;
};

type PaymentOutboxItem = {
  id: string;
  payment_id: string;
  event_type: "payment_recorded" | "payment_verified";
  payload: {
    booking_code?: string;
    room?: string;
    stay_mode?: string;
    start_at?: string;
    end_at?: string;
    status?: string;
    amount_kz?: number;
    payment_method?: string;
  };
  attempts: number;
};

const label: Record<string, string> = {
  new_request: "Novo pedido de reserva",
  confirmed: "Reserva confirmada",
  rejected: "Reserva rejeitada",
  cancelled: "Reserva cancelada ou pedido de cancelamento",
  booking_changed: "Reserva alterada",
};

export async function dispatchReservationNotifications(limit = 10, reservationId?: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  const appBaseUrl = process.env.APP_BASE_URL?.replace(/\/$/, "");
  if (!token || !chatId || !appBaseUrl) return { sent: 0, failed: 0, skipped: true };
  supabaseAdminConfig();
  const items = reservationId
    ? await supabaseRpc<OutboxItem[]>("claim_reservation_notification_outbox", { p_reservation_id: reservationId, p_limit: limit })
    : await supabaseRpc<OutboxItem[]>("claim_notification_outbox", { p_limit: limit });
  let sent = 0;
  let failed = 0;

  for (const item of items) {
    const payload = item.payload ?? {};
    const date = (value?: string) => value ? new Intl.DateTimeFormat("pt-PT", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Luanda" }).format(new Date(value)) : "—";
    const text = [
      `<b>${item.event_type === "new_request" && payload.status === "confirmed" ? "Reserva confirmada" : label[item.event_type] ?? "Atualização de reserva"}</b>`,
      `Código: <code>${escapeHtml(payload.booking_code ?? "—")}</code>`,
      `Quarto: ${escapeHtml(payload.room ?? "—")}`,
      `Modalidade: ${escapeHtml(payload.stay_mode ?? "—")}`,
      `Entrada: ${date(payload.start_at)}`,
      `Saída: ${date(payload.end_at)}`,
      `Estado: ${escapeHtml(payload.status ?? "—")}`,
      `<a href="${appBaseUrl}/admin?reservation=${encodeURIComponent(item.reservation_id)}">Abrir ficha no painel</a>`,
    ].join("\n");

    try {
      const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
        signal: AbortSignal.timeout(5000),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.ok !== true) {
        const deliveryError = new Error("Telegram delivery failed") as Error & { code: string };
        deliveryError.code = `TELEGRAM_${response.status}`;
        throw deliveryError;
      }
      await supabaseRest(`notification_outbox?id=eq.${encodeURIComponent(item.id)}`, {
        method: "PATCH", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ status: "sent", sent_at: new Date().toISOString(), last_error: null }),
      });
      sent += 1;
    } catch (error) {
      const delayMinutes = Math.min(24 * 60, 5 * 2 ** Math.min(item.attempts - 1, 8));
      const safeError = safeErrorTag(error);
      await supabaseRest(`notification_outbox?id=eq.${encodeURIComponent(item.id)}`, {
        method: "PATCH", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ status: "failed", last_error: safeError, next_attempt_at: new Date(Date.now() + delayMinutes * 60_000).toISOString() }),
      }).catch((updateError) => console.error("Could not record Telegram delivery failure", safeErrorTag(updateError)));
      console.error("Telegram delivery failed", { outboxId: item.id, event: item.event_type, attempt: item.attempts });
      failed += 1;
    }
  }
  return { sent, failed, skipped: false };
}

export async function dispatchPaymentNotifications(limit = 10) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  const appBaseUrl = process.env.APP_BASE_URL?.replace(/\/$/, "");
  if (!token || !chatId || !appBaseUrl) return { sent: 0, failed: 0, skipped: true };
  supabaseAdminConfig();
  const items = await supabaseRpc<PaymentOutboxItem[]>("claim_payment_notification_outbox", { p_limit: limit });
  let sent = 0;
  let failed = 0;

  for (const item of items) {
    const payload = item.payload ?? {};
    const date = (value?: string) => value ? new Intl.DateTimeFormat("pt-PT", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Luanda" }).format(new Date(value)) : "—";
    const eventLabel = item.event_type === "payment_verified" ? "Pagamento verificado" : "Pagamento registado";
    const text = [
      `<b>${eventLabel}</b>`,
      `Código: <code>${escapeHtml(payload.booking_code ?? "—")}</code>`,
      `Quarto: ${escapeHtml(payload.room ?? "—")}`,
      `Modalidade: ${escapeHtml(payload.stay_mode ?? "—")}`,
      `Entrada: ${date(payload.start_at)}`,
      `Saída: ${date(payload.end_at)}`,
      `Valor: ${typeof payload.amount_kz === "number" && Number.isSafeInteger(payload.amount_kz) ? new Intl.NumberFormat("pt-PT").format(payload.amount_kz) + " Kz" : "—"}`,
      `Método: ${escapeHtml(payload.payment_method ?? "—")}`,
      `Estado: ${escapeHtml(payload.status ?? "—")}`,
      `<a href="${appBaseUrl}/admin?section=payments&payment=${encodeURIComponent(item.payment_id)}">Abrir pagamento no painel</a>`,
    ].join("\n");

    try {
      await sendTelegramMessage(token, chatId, text);
      await supabaseRest(`payment_notification_outbox?id=eq.${encodeURIComponent(item.id)}`, {
        method: "PATCH", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ status: "sent", sent_at: new Date().toISOString(), last_error: null }),
      });
      sent += 1;
    } catch (error) {
      const delayMinutes = Math.min(24 * 60, 5 * 2 ** Math.min(item.attempts - 1, 8));
      const safeError = safeErrorTag(error);
      await supabaseRest(`payment_notification_outbox?id=eq.${encodeURIComponent(item.id)}`, {
        method: "PATCH", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ status: "failed", last_error: safeError, next_attempt_at: new Date(Date.now() + delayMinutes * 60_000).toISOString() }),
      }).catch((updateError) => console.error("Could not record payment Telegram delivery failure", safeErrorTag(updateError)));
      console.error("Payment Telegram delivery failed", { outboxId: item.id, event: item.event_type, attempt: item.attempts });
      failed += 1;
    }
  }
  return { sent, failed, skipped: false };
}

async function sendTelegramMessage(token: string, chatId: string, text: string) {
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
    signal: AbortSignal.timeout(5000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.ok !== true) {
    const deliveryError = new Error("Telegram delivery failed") as Error & { code: string };
    deliveryError.code = `TELEGRAM_${response.status}`;
    throw deliveryError;
  }
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}
