import "server-only";

import nodemailer from "nodemailer";
import { safeErrorTag } from "@/lib/request-security";
import { supabaseRest, supabaseRpc } from "@/lib/supabase-server";

type Delivery = {
  delivery_id: string;
  subscriber_id: string;
  recipient_email: string;
  unsubscribe_token: string;
  campaign_subject: string;
  campaign_body: string;
  attempts: number;
};

type CampaignState = {
  id: string;
  status: "queued" | "sending" | "sent" | "failed";
  recipient_total: number;
  sent_count: number;
  failed_count: number;
};

function smtpConfig() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? "465");
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM;
  const appBaseUrl = process.env.APP_BASE_URL;
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !password || !from || !appBaseUrl) return null;
  let baseUrl: URL;
  try { baseUrl = new URL(appBaseUrl); }
  catch { return null; }
  if (baseUrl.protocol !== "https:" || baseUrl.username || baseUrl.password) return null;
  return { host, port, secure: process.env.SMTP_SECURE !== "false", user, password, from, baseUrl: baseUrl.origin };
}

export function isNewsletterDeliveryConfigured() {
  return smtpConfig() !== null;
}

export async function dispatchDueNewsletterCampaign() {
  if (!smtpConfig()) return { processed: 0, sent: 0, failed: 0, skipped: true };
  const [campaign] = await supabaseRest<{ id: string }[]>(
    "newsletter_campaigns?select=id&status=in.(queued,sending)&order=created_at.asc&limit=1",
  );
  if (!campaign) return { processed: 0, sent: 0, failed: 0, skipped: false };
  const result = await dispatchNewsletterCampaign(campaign.id, 2);
  return { processed: result.processed, sent: result.sent, failed: result.failed, skipped: false };
}

export async function dispatchNewsletterCampaign(campaignId: string, limit = 2) {
  const config = smtpConfig();
  if (!config) throw new Error("Newsletter email settings are incomplete");

  const items = await supabaseRpc<Delivery[]>("claim_newsletter_campaign_deliveries", {
    p_campaign_id: campaignId,
    p_limit: Math.max(1, Math.min(2, Math.floor(limit))),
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
      try {
        const [subscriber] = await supabaseRest<{ status: string }[]>(
          `newsletter_subscribers?id=eq.${encodeURIComponent(item.subscriber_id)}&select=status&limit=1`,
        );
        if (subscriber?.status !== "subscribed") {
          await updateDelivery(item.delivery_id, { status: "unsubscribed", last_error: null });
          continue;
        }

        const unsubscribeUrl = `${config.baseUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(item.unsubscribe_token)}`;
        const subject = `Villa ValRosa — ${item.campaign_subject}`;
        const text = `${item.campaign_body}\n\nEstá a receber esta mensagem porque aceitou receber novidades da Villa ValRosa.\nCancelar subscrição: ${unsubscribeUrl}`;
        const htmlBody = escapeHtml(item.campaign_body).replace(/\r?\n/g, "<br>");
        const result = await transporter.sendMail({
          from: config.from,
          to: item.recipient_email,
          subject,
          text,
          html: `<!doctype html><html lang="pt"><body style="margin:0;background:#f8f4ec;color:#302116;font-family:Arial,sans-serif"><main style="max-width:600px;margin:32px auto;padding:32px;background:#fffdf8;border:1px solid #e8dcc7"><p style="margin:0 0 20px;color:#987044;font-size:12px;letter-spacing:2px;text-transform:uppercase">Resort Villa ValRosa</p><h1 style="margin:0 0 24px;font-family:Georgia,serif;font-size:28px;font-weight:400">${escapeHtml(item.campaign_subject)}</h1><div style="line-height:1.7;color:#493b2d">${htmlBody}</div><hr style="margin:28px 0;border:0;border-top:1px solid #e8dcc7"><p style="font-size:12px;line-height:1.6;color:#786a5a">Recebe esta mensagem porque aceitou receber novidades da Villa ValRosa. <a href="${escapeHtml(unsubscribeUrl)}" style="color:#71501f">Cancelar subscrição</a>.</p></main></body></html>`,
          messageId: `<villa-valrosa-campaign-${item.delivery_id}@newsletter.villa-valrosa>`,
          headers: { "List-Unsubscribe": `<${unsubscribeUrl}>` },
        });
        await updateDelivery(item.delivery_id, {
          status: "sent",
          sent_at: new Date().toISOString(),
          last_error: null,
          provider_message_id: result.messageId ?? null,
        });
        sent += 1;
      } catch (error) {
        const errorTag = safeErrorTag(error);
        const terminal = item.attempts >= 5;
        const delayMinutes = Math.min(24 * 60, 5 * 2 ** Math.max(0, item.attempts - 1));
        await updateDelivery(item.delivery_id, {
          status: terminal ? "dead" : "failed",
          last_error: errorTag,
          next_attempt_at: new Date(Date.now() + delayMinutes * 60_000).toISOString(),
        }).catch((updateError) => console.error("Newsletter campaign failure could not be recorded", safeErrorTag(updateError)));
        console.error("Newsletter campaign delivery failed", { deliveryId: item.delivery_id, attempt: item.attempts, error: errorTag });
        failed += 1;
      }
    }
  } finally {
    transporter.close();
  }

  await supabaseRpc<CampaignState>("refresh_newsletter_campaign_status", { p_campaign_id: campaignId });
  const [campaign] = await supabaseRest<CampaignState[]>(
    `newsletter_campaigns?id=eq.${encodeURIComponent(campaignId)}&select=id,status,recipient_total,sent_count,failed_count&limit=1`,
  );
  if (!campaign) throw new Error("Newsletter campaign was not found");
  return { sent, failed, processed: items.length, campaign };
}

async function updateDelivery(id: string, patch: Record<string, unknown>) {
  await supabaseRest(`newsletter_campaign_deliveries?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(patch),
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}
