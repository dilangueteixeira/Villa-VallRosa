import { botProtectionResponse } from "@/lib/bot-protection";
import { isSameOrigin, privateJson, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";

export const dynamic = "force-dynamic";

const recoveryMessage = "Se existir uma conta autorizada com esse email, receberá um link para definir uma nova palavra-passe.";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Pedido de origem inválida." }, { status: 403 });
  const botProtection = await botProtectionResponse();
  if (botProtection) return botProtection;
  const limited = await rateLimitResponse(request, "admin-password-recovery", 3, 900);
  if (limited) return limited;

  const parsed = await readJsonBody<{ email?: unknown }>(request, 2048);
  if ("response" in parsed) return privateJson({ message: recoveryMessage });
  const email = parsed.data.email;
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return privateJson({ message: recoveryMessage });
  }

  const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY;
  const appBaseUrl = process.env.APP_BASE_URL?.trim()
    || (process.env.NODE_ENV !== "production" ? new URL(request.url).origin : undefined);
  if (!baseUrl || !anonKey || !appBaseUrl) {
    return privateJson({ error: "A recuperação ainda não está configurada no servidor." }, { status: 503 });
  }

  try {
    const appUrl = new URL(appBaseUrl);
    if (appUrl.protocol !== "https:" && !(appUrl.protocol === "http:" && ["localhost", "127.0.0.1"].includes(appUrl.hostname))) {
      return privateJson({ error: "A URL da aplicação não é segura para recuperação." }, { status: 503 });
    }
    const redirectTo = new URL("/admin/ativar", appUrl).toString();
    const recoveryUrl = new URL(`${baseUrl}/auth/v1/recover`);
    recoveryUrl.searchParams.set("redirect_to", redirectTo);
    const response = await fetch(recoveryUrl, {
      method: "POST",
      headers: { apikey: anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      console.warn("Admin password recovery request failed", { status: response.status });
      return privateJson({ error: "O serviço de recuperação está temporariamente indisponível. Tente novamente mais tarde." }, { status: 503 });
    }
    return privateJson({ message: recoveryMessage });
  } catch (error) {
    console.error("Admin password recovery failed", safeErrorTag(error));
    return privateJson({ error: "O serviço de recuperação está temporariamente indisponível." }, { status: 503 });
  }
}
