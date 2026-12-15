import { botProtectionResponse } from "@/lib/bot-protection";
import { adminSessionCookie, isSameOrigin, privateJson, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Invalid request origin" }, { status: 403 });
  const botProtection = await botProtectionResponse();
  if (botProtection) return botProtection;
  const limited = await rateLimitResponse(request, "admin-activate", 10, 900);
  if (limited?.status === 429) {
    return privateJson({ error: "Demasiadas tentativas. Volte a tentar mais tarde." }, {
      status: 429,
      headers: { "Retry-After": limited.headers.get("Retry-After") ?? "900" },
    });
  }
  if (limited) return limited;
  const parsed = await readJsonBody<{ accessToken?: unknown; expiresIn?: unknown; type?: unknown }>(request, 12 * 1024);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const { accessToken, expiresIn, type } = parsed.data;
  if (typeof accessToken !== "string" || accessToken.length < 20 || accessToken.length > 8192
    || !/^[A-Za-z0-9._~-]+$/.test(accessToken) || typeof expiresIn !== "number" || !Number.isFinite(expiresIn)
    || (type !== "invite" && type !== "recovery")) {
    return privateJson({ error: "O link não contém uma sessão válida. Abra novamente o link recebido por email." }, { status: 400 });
  }
  const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY;
  if (!baseUrl || !anonKey) return privateJson({ error: "A autenticação ainda não está configurada." }, { status: 503 });
  try {
    const response = await fetch(`${baseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${accessToken}` },
      cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    const user = await response.json().catch(() => null);
    const role = user?.app_metadata?.role;
    if (!response.ok || !(role === "admin" || role === "staff") || user?.app_metadata?.admin_active === false) {
      return privateJson({ error: "O link expirou ou a conta não está autorizada para o painel." }, { status: 401 });
    }
    return privateJson({ email: typeof user.email === "string" ? user.email : "", role }, {
      headers: { "Set-Cookie": adminSessionCookie(accessToken, Math.min(expiresIn, 3600)) },
    });
  } catch (error) {
    console.error("Admin invite activation failed", safeErrorTag(error));
    return privateJson({ error: "Não foi possível validar o convite." }, { status: 503 });
  }
}
