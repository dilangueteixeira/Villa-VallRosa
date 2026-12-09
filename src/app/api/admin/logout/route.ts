import { clearAdminSessionCookie, isSameOrigin, readAdminSession } from "@/lib/request-security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const token = readAdminSession(request);
  const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY;
  if (token && baseUrl && anonKey) {
    await fetch(`${baseUrl}/auth/v1/logout`, {
      method: "POST", headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
      cache: "no-store", signal: AbortSignal.timeout(5000),
    }).catch(() => undefined);
  }
  return Response.json({ ok: true }, {
    headers: { "Set-Cookie": clearAdminSessionCookie(), "Cache-Control": "no-store, private" },
  });
}
