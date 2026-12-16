import { requireAdmin } from "@/lib/admin-auth";
import { isNewsletterDeliveryConfigured } from "@/lib/newsletter-email";
import { isSameOrigin, isUuid, privateJson, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";
import { supabaseAdminConfig, supabaseAdminHeaders, supabaseRest, supabaseRpc } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type CampaignRow = {
  id: string;
  subject: string;
  status: "queued" | "sending" | "sent" | "failed";
  recipient_total: number;
  sent_count: number;
  failed_count: number;
  created_at: string;
};

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  const limited = await rateLimitResponse(request, "admin-newsletter-campaign-list", 30, 60, admin.id);
  if (limited) return limited;

  try {
    const campaigns = await supabaseRest<CampaignRow[]>(
      "newsletter_campaigns?select=id,subject,status,recipient_total,sent_count,failed_count,created_at&order=created_at.desc&limit=20",
    );
    const { baseUrl } = supabaseAdminConfig();
    const countResponse = await fetch(
      `${baseUrl}/rest/v1/newsletter_subscribers?select=id&status=eq.subscribed&consented_at=not.is.null&limit=1`,
      { headers: supabaseAdminHeaders({ Prefer: "count=exact" }), cache: "no-store", signal: AbortSignal.timeout(8000) },
    );
    if (!countResponse.ok) throw new Error("Could not read newsletter subscriber count");
    const range = countResponse.headers.get("content-range")?.split("/")[1];
    const subscribedCount = range && range !== "*" ? Number(range) : 0;
    return privateJson({ campaigns, subscribedCount, deliveryConfigured: isNewsletterDeliveryConfigured() });
  } catch (error) {
    console.error("Admin newsletter campaigns could not be loaded", safeErrorTag(error));
    return privateJson({ error: "Não foi possível carregar as campanhas." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Origem de pedido inválida." }, { status: 403 });
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  const limited = await rateLimitResponse(request, "admin-newsletter-campaign-create", 3, 3600, admin.id);
  if (limited) return limited;
  if (!isNewsletterDeliveryConfigured()) {
    return privateJson({ error: "Configure SMTP e APP_BASE_URL na Vercel antes de criar campanhas." }, { status: 503 });
  }

  const parsed = await readJsonBody<{ requestKey?: unknown; subject?: unknown; bodyText?: unknown }>(request, 12 * 1024);
  if ("response" in parsed) return privateJson({ error: "Pedido inválido." }, { status: parsed.response.status });
  const { requestKey, subject, bodyText } = parsed.data;
  if (!isUuid(requestKey) || typeof subject !== "string" || subject.trim().length < 2 || subject.trim().length > 160
    || /[\r\n\u0000-\u001f\u007f]/.test(subject)
    || typeof bodyText !== "string" || bodyText.trim().length < 1 || bodyText.trim().length > 10000) {
    return privateJson({ error: "Indique um assunto e uma mensagem até 10.000 caracteres." }, { status: 400 });
  }

  try {
    const result = await supabaseRpc<{ campaign_id: string; recipient_total: number }[]>("enqueue_newsletter_campaign", {
      p_request_key: requestKey,
      p_subject: subject.trim(),
      p_body_text: bodyText.trim(),
      p_created_by: admin.id,
    });
    const campaign = Array.isArray(result) ? result[0] : undefined;
    if (!campaign) throw new Error("Newsletter campaign could not be queued");
    return privateJson({ campaignId: campaign.campaign_id, recipientTotal: campaign.recipient_total }, { status: 201 });
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
    if (code === "P0001") return privateJson({ error: "Ainda não existem subscritores com consentimento ativo." }, { status: 409 });
    console.error("Admin newsletter campaign could not be created", safeErrorTag(error));
    return privateJson({ error: "Não foi possível preparar a campanha." }, { status: 503 });
  }
}
