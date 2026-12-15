import { botProtectionResponse } from "@/lib/bot-protection";
import { adminSessionCookie, isSameOrigin, rateLimitResponse, readJsonBody } from "@/lib/request-security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const botProtection = await botProtectionResponse();
  if (botProtection) return botProtection;
  const limited = await rateLimitResponse(request, "admin-login", 6, 900);
  if (limited) return limited;

  const parsed = await readJsonBody<{ email?: unknown; password?: unknown }>(request, 2048);
  if ("response" in parsed) return parsed.response;
  const { email, password } = parsed.data;
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    || typeof password !== "string" || password.length < 1 || password.length > 512) {
    return Response.json({ error: "Sign-in failed" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY;
  if (!baseUrl || !anonKey) return Response.json({ error: "Authentication is not configured" }, { status: 503 });

  try {
    const login = await fetch(`${baseUrl}/auth/v1/token?grant_type=password`, {
      method: "POST", headers: { apikey: anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }), cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    if (!login.ok) return Response.json({ error: "Sign-in failed" }, { status: 401, headers: { "Cache-Control": "no-store" } });
    const session = await login.json();
    if (typeof session.access_token !== "string" || !Number.isFinite(session.expires_in)) {
      return Response.json({ error: "Sign-in failed" }, { status: 401, headers: { "Cache-Control": "no-store" } });
    }

    const userResponse = await fetch(`${baseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${session.access_token}` },
      cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    if (!userResponse.ok) return Response.json({ error: "Sign-in failed" }, { status: 401, headers: { "Cache-Control": "no-store" } });
    const user = await userResponse.json();
    const role = user?.app_metadata?.role;
    if (!(role === "admin" || role === "staff") || user?.app_metadata?.admin_active === false || typeof user.id !== "string") {
      return Response.json({ error: "Sign-in failed" }, { status: 401, headers: { "Cache-Control": "no-store" } });
    }

    return Response.json({ email: typeof user.email === "string" ? user.email : email.trim(), role }, {
      headers: {
        "Set-Cookie": adminSessionCookie(session.access_token, Number(session.expires_in)),
        "Cache-Control": "no-store, private",
        Pragma: "no-cache",
      },
    });
  } catch {
    return Response.json({ error: "Sign-in service is unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
