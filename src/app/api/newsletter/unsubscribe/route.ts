import { isSameOrigin, privateJson, safeErrorTag } from "@/lib/request-security";
import { supabaseRest } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function htmlPage(title: string, message: string, token?: string) {
  const form = token
    ? `<form method="post" action="/api/newsletter/unsubscribe"><input type="hidden" name="token" value="${token}"><button type="submit">Cancelar subscrição</button></form>`
    : "";
  return new Response(`<!doctype html><html lang="pt"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Villa ValRosa</title><body><main><p>Resort Villa ValRosa</p><h1>${title}</h1><p>${message}</p>${form}</main></body></html>`, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, private",
      "Content-Security-Policy": "default-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)) {
    return htmlPage("Ligação inválida", "Não foi possível validar esta ligação.");
  }
  try {
    const [subscriber] = await supabaseRest<{ id: string }[]>(
      `newsletter_subscribers?unsubscribe_token=eq.${encodeURIComponent(token)}&status=eq.subscribed&select=id&limit=1`,
    );
    if (!subscriber) return htmlPage("Subscrição atualizada", "Esta ligação já foi utilizada ou a subscrição já está cancelada.");
    return htmlPage("Cancelar subscrição", "Confirme abaixo se pretende deixar de receber novidades e promoções da Villa ValRosa.", token);
  } catch (error) {
    console.error("Newsletter unsubscribe page failed", safeErrorTag(error));
    return htmlPage("Serviço indisponível", "Não foi possível abrir o pedido agora. Tente novamente mais tarde.");
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Origem de pedido inválida." }, { status: 403 });
  let token = "";
  try {
    const form = await request.formData();
    token = String(form.get("token") ?? "");
  } catch {
    return htmlPage("Pedido inválido", "Não foi possível validar o pedido.");
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)) {
    return htmlPage("Ligação inválida", "Não foi possível validar esta ligação.");
  }
  try {
    await supabaseRest(
      `newsletter_subscribers?unsubscribe_token=eq.${encodeURIComponent(token)}&status=eq.subscribed`,
      {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ status: "unsubscribed", unsubscribed_at: new Date().toISOString() }),
      },
    );
    return htmlPage("Subscrição cancelada", "Deixará de receber emails de marketing da Villa ValRosa. As mensagens operacionais das reservas não são afetadas.");
  } catch (error) {
    console.error("Newsletter unsubscribe failed", safeErrorTag(error));
    return htmlPage("Serviço indisponível", "Não foi possível concluir o pedido agora. Tente novamente mais tarde.");
  }
}
