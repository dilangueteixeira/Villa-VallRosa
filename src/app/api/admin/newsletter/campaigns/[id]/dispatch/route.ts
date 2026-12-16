import { requireAdmin } from "@/lib/admin-auth";
import { dispatchNewsletterCampaign } from "@/lib/newsletter-email";
import { isSameOrigin, isUuid, privateJson, rateLimitResponse, safeErrorTag } from "@/lib/request-security";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return privateJson({ error: "Origem de pedido inválida." }, { status: 403 });
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  const limited = await rateLimitResponse(request, "admin-newsletter-campaign-send", 120, 60, admin.id);
  if (limited) return limited;
  const { id } = await context.params;
  if (!isUuid(id)) return privateJson({ error: "Campanha inválida." }, { status: 400 });

  try {
    const result = await dispatchNewsletterCampaign(id, 2);
    return privateJson({
      sent: result.sent,
      failed: result.failed,
      processed: result.processed,
      campaign: result.campaign,
    });
  } catch (error) {
    console.error("Newsletter campaign batch failed", safeErrorTag(error));
    return privateJson({ error: "Não foi possível continuar o envio da campanha." }, { status: 503 });
  }
}
