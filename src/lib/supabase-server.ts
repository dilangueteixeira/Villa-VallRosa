import "server-only";

const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function supabaseAdminConfig() {
  if (!baseUrl || !serviceKey) throw new Error("Supabase server environment is not configured");
  return { baseUrl, serviceKey };
}

export async function supabaseRpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { baseUrl, serviceKey } = supabaseAdminConfig();
  const response = await fetch(`${baseUrl}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(typeof body?.message === "string" ? body.message : "Supabase request failed") as Error & { code?: string };
    error.code = body?.code;
    throw error;
  }
  return body as T;
}

export async function supabaseRest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { baseUrl, serviceKey } = supabaseAdminConfig();
  const response = await fetch(`${baseUrl}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
    cache: "no-store",
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(typeof body?.message === "string" ? body.message : "Supabase request failed");
  return body as T;
}
