import "server-only";

import nodemailer from "nodemailer";
import { safeErrorTag } from "@/lib/request-security";
import { supabaseAdminConfig, supabaseRest, supabaseRpc } from "@/lib/supabase-server";

type ReservationEmailItem = {
  id: string;
  reservation_id: string;
  event_type: "new_request" | "confirmed" | "rejected" | "cancelled" | "booking_changed";
  recipient_email: string;
  payload: {
    booking_code?: string;
    guest_name?: string;
    room?: string;
    stay_mode?: string;
    start_at?: string;
    end_at?: string;
    status?: string;
  };
  attempts: number;
};

const eventDetails: Record<ReservationEmailItem["event_type"], { subject: string; heading: string; explanation: string }> = {
  new_request: {
    subject: "Pedido de reserva recebido",
    heading: "Recebemos o seu pedido",
    explanation: "A equipa irá verificar a disponibilidade e entrará em contacto consigo. Este email não confirma a reserva.",
  },
  confirmed: {
    subject: "Reserva confirmada",
    heading: "A sua reserva foi confirmada",
    explanation: "A equipa confirmou a reserva. Guarde o código abaixo para referência.",
  },
  rejected: {
    subject: "Atualização do pedido de reserva",
    heading: "O pedido não foi aceite",
    explanation: "A equipa não pôde confirmar este pedido. Contacte o resort se precisar de ajuda.",
  },
  cancelled: {
    subject: "Atualização da reserva",
    heading: "A reserva foi cancelada",
    explanation: "A equipa atualizou o estado da reserva. Contacte o resort se precisar de esclarecimentos.",
  },
  booking_changed: {
    subject: "A sua reserva foi atualizada",
    heading: "Os dados da reserva foram alterados",
    explanation: "Consulte os dados atualizados abaixo. Contacte o resort se não reconhece esta alteração.",
  },
};

function smtpConfig() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? "465");
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM;
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !password || !from) return null;
  return { host, port, secure: process.env.SMTP_SECURE !== "false", user, password, from };
}

export async function dispatchCustomerReservationEmails(limit = 10, reservationId?: string) {
  const config = smtpConfig();
  if (!config) return { sent: 0, failed: 0, skipped: true };

  supabaseAdminConfig();
  const items = await supabaseRpc<ReservationEmailItem[]>("claim_reservation_email_outbox", {
    p_reservation_id: reservationId ?? null,
    p_limit: limit,
  });
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: { user: config.user, pass: config.password },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
  });
  let sent = 0;
  let failed = 0;

  try {
    for (const item of items) {
      const { subject, heading, explanation } = eventDetails[item.event_type];
      const payload = item.payload ?? {};
      const date = (value?: string) => value
        ? new Intl.DateTimeFormat("pt-PT", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Luanda" }).format(new Date(value))
        : "—";
      const details = [
        ["Código do pedido", payload.booking_code ?? "—"],
        ["Quarto", payload.room ?? "—"],
        ["Modalidade", modeLabel(payload.stay_mode)],
        ["Entrada", date(payload.start_at)],
        ["Saída", date(payload.end_at)],
        ["Estado", statusLabel(payload.status)],
      ] as const;
      const htmlRows = details.map(([label, value]) => `<tr><th align="left" style="padding:8px 16px 8px 0;color:#786a5a;font-weight:400">${escapeHtml(label)}</th><td style="padding:8px 0;color:#302116;font-weight:600">${escapeHtml(value)}</td></tr>`).join("");
      const text = [
        `Olá${payload.guest_name ? `, ${payload.guest_name}` : ""}.`,
        "",
        heading,
        explanation,
        "",
        ...details.map(([label, value]) => `${label}: ${value}`),
        "",
        "Resort Villa ValRosa",
      ].join("\n");

      try {
        const result = await transporter.sendMail({
          from: config.from,
          to: item.recipient_email,
          subject: `Villa ValRosa — ${subject}`,
          text,
          html: `<!doctype html><html lang="pt"><body style="margin:0;background:#f8f4ec;color:#302116;font-family:Arial,sans-serif"><main style="max-width:600px;margin:32px auto;padding:32px;background:#fffdf8;border:1px solid #e8dcc7"><p style="margin:0 0 20px;color:#987044;font-size:12px;letter-spacing:2px;text-transform:uppercase">Resort Villa ValRosa</p><h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:28px;font-weight:400">${escapeHtml(heading)}</h1><p style="margin:0 0 24px;line-height:1.6;color:#786a5a">Olá${payload.guest_name ? ` ${escapeHtml(payload.guest_name)}` : ""}. ${escapeHtml(explanation)}</p><table style="width:100%;border-collapse:collapse;border-top:1px solid #e8dcc7;border-bottom:1px solid #e8dcc7">${htmlRows}</table><p style="margin:24px 0 0;color:#786a5a;font-size:12px">Mensagem automática sobre o seu pedido. Guarde este email para consultar os dados da reserva.</p></main></body></html>`,
          messageId: `<villa-valrosa-reservation-${item.id}@mail.villa-valrosa>`,
          ...(config.host.toLowerCase() === "smtp.resend.com"
            ? { headers: { "Resend-Idempotency-Key": `reservation-email/${item.event_type}/${item.id}` } }
            : {}),
        });
        await supabaseRest(`reservation_email_outbox?id=eq.${encodeURIComponent(item.id)}`, {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ status: "sent", sent_at: new Date().toISOString(), last_error: null, provider_message_id: result.messageId ?? null }),
        });
        sent += 1;
      } catch (error) {
        const safeError = safeErrorTag(error);
        const terminal = item.attempts >= 8;
        const delayMinutes = Math.min(24 * 60, 5 * 2 ** Math.min(item.attempts - 1, 8));
        await supabaseRest(`reservation_email_outbox?id=eq.${encodeURIComponent(item.id)}`, {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ status: terminal ? "dead" : "failed", last_error: safeError, next_attempt_at: new Date(Date.now() + delayMinutes * 60_000).toISOString() }),
        }).catch((updateError) => console.error("Could not record customer email failure", safeErrorTag(updateError)));
        console.error("Customer reservation email failed", { outboxId: item.id, event: item.event_type, attempt: item.attempts });
        failed += 1;
      }
    }
  } finally {
    transporter.close();
  }

  return { sent, failed, skipped: false };
}

function modeLabel(value?: string) {
  return value === "2h" ? "2 horas" : value === "noturna" ? "Noturna" : value === "24h" ? "24 horas" : "—";
}

function statusLabel(value?: string) {
  return value === "pending" ? "Pendente" : value === "confirmed" ? "Confirmada" : value === "rejected" ? "Rejeitada" : value === "cancelled" ? "Cancelada" : value ?? "—";
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}
