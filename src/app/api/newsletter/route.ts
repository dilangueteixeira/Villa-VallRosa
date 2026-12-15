import { botProtectionResponse } from "@/lib/bot-protection";
import { isSameOrigin, privateJson, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";
import { supabaseRest } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type SignupBody = {
  email?: unknown;
  consent?: unknown;
  source?: unknown;
  website?: unknown;
};

export async function POST(request: Request) {
  const protectedResponse = await botProtectionResponse();
  if (protectedResponse) return protectedResponse;
  if (!isSameOrigin(request)) return privateJson({ error: "Origem de pedido inválida." }, { status: 403 });
  const limited = await rateLimitResponse(request, "newsletter-signup", 5, 3600);
  if (limited) return privateJson({ error: "Não foi possível registar a inscrição." }, { status: limited.status, headers: limited.headers });

  const parsed = await readJsonBody<SignupBody>(request, 2048);
  if ("response" in parsed) return privateJson({ error: "Pedido inválido." }, { status: parsed.response.status });
  const body = parsed.data;
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return privateJson({ ok: true });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const source = body.source === "footer" ? "footer" : body.source === "home" ? "home" : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || body.consent !== true || !source) {
    return privateJson({ error: "Revise o endereço e aceite a inscrição." }, { status: 400 });
  }

  try {
    await supabaseRest("newsletter_subscribers?on_conflict=email", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        email,
        source,
        consent_version: "marketing-v1-2026-12",
        consented_at: new Date().toISOString(),
        status: "subscribed",
        unsubscribed_at: null,
      }),
    });
    return privateJson({ ok: true });
  } catch (error) {
    console.error("Newsletter signup failed", safeErrorTag(error));
    return privateJson({ error: "Não foi possível registar a inscrição." }, { status: 503 });
  }
}
