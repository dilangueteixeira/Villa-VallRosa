import { botProtectionResponse } from "@/lib/bot-protection";
import { isSameOrigin, privateJson, rateLimitResponse, readAdminSession, readJsonBody, safeErrorTag } from "@/lib/request-security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Invalid request origin" }, { status: 403 });
  const botProtection = await botProtectionResponse();
  if (botProtection) return botProtection;
  const limited = await rateLimitResponse(request, "admin-set-password", 5, 900);
  if (limited) return privateJson({ error: "Demasiadas tentativas. Tente novamente mais tarde." }, { status: limited.status });
  const parsed = await readJsonBody<{ password?: unknown }>(request, 2048);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const token = readAdminSession(request);
  const password = parsed.data.password;
  if (!token || typeof password !== "string" || password.length < 8 || password.length > 512) {
    return privateJson({ error: "Defina uma palavra-passe com pelo menos 8 caracteres." }, { status: 400 });
  }
  const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY;
  if (!baseUrl || !anonKey) return privateJson({ error: "A autenticação ainda não está configurada." }, { status: 503 });
  try {
    const userResponse = await fetch(`${baseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
      cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    const user = await userResponse.json().catch(() => null);
    if (!userResponse.ok || !(user?.app_metadata?.role === "admin" || user?.app_metadata?.role === "staff") || user?.app_metadata?.admin_active === false) {
      return privateJson({ error: "A sessão de convite expirou. Abra novamente o email de convite." }, { status: 401 });
    }
    const updateResponse = await fetch(`${baseUrl}/auth/v1/user`, {
      method: "PUT",
      headers: { apikey: anonKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
      cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    if (!updateResponse.ok) {
      const body = await updateResponse.json().catch(() => null);
      return privateJson({ error: typeof body?.message === "string" ? body.message : "Não foi possível definir a palavra-passe." }, { status: 400 });
    }
    return privateJson({ ok: true });
  } catch (error) {
    console.error("Admin password setup failed", safeErrorTag(error));
    return privateJson({ error: "Não foi possível definir a palavra-passe." }, { status: 503 });
  }
}
