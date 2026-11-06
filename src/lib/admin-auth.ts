import "server-only";

export async function requireAdmin(request: Request): Promise<{ id: string; email: string | null } | null> {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!token || !baseUrl || !anonKey) return null;
  try {
    const response = await fetch(`${baseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${token}` }, cache: "no-store",
    });
    if (!response.ok) return null;
    const user = await response.json();
    if (user?.app_metadata?.role !== "admin" || typeof user.id !== "string") return null;
    return { id: user.id, email: typeof user.email === "string" ? user.email : null };
  } catch { return null; }
}
