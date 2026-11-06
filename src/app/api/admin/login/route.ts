export async function POST(request: Request) {
  const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!baseUrl || !anonKey) return Response.json({ error: "Authentication is not configured" }, { status: 503 });
  let body: { email?: unknown; password?: unknown };
  try { body = await request.json(); }
  catch { return Response.json({ error: "Invalid request" }, { status: 400 }); }
  if (typeof body.email !== "string" || typeof body.password !== "string") return Response.json({ error: "Enter an email and password" }, { status: 400 });
  try {
    const response = await fetch(`${baseUrl}/auth/v1/token?grant_type=password`, {
      method: "POST", headers: { apikey: anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email: body.email, password: body.password }), cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok) return Response.json({ error: "Sign-in failed" }, { status: 401 });
    return Response.json({ access_token: result.access_token, expires_in: result.expires_in });
  } catch {
    return Response.json({ error: "Sign-in service is unavailable" }, { status: 503 });
  }
}
