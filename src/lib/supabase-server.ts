import "server-only";

const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
const secretKey = process.env.SUPABASE_SECRET_KEY;
const legacyServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function supabaseAdminConfig() {
  const serviceKey = secretKey ?? legacyServiceRoleKey;
  if (!baseUrl || !serviceKey) throw new Error("Supabase server environment is not configured");
  return { baseUrl, serviceKey, legacyServiceRole: !secretKey };
}

export async function supabaseRpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { baseUrl, serviceKey, legacyServiceRole } = supabaseAdminConfig();
  const headers = new Headers({ "Content-Type": "application/json", apikey: serviceKey });
  if (legacyServiceRole) headers.set("Authorization", `Bearer ${serviceKey}`);
  const response = await fetch(`${baseUrl}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers,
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
  const { baseUrl, serviceKey, legacyServiceRole } = supabaseAdminConfig();
  const headers = new Headers(init.headers);
  headers.set("apikey", serviceKey);
  if (legacyServiceRole) headers.set("Authorization", `Bearer ${serviceKey}`);
  else headers.delete("Authorization");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(`${baseUrl}/rest/v1/${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(typeof body?.message === "string" ? body.message : "Supabase request failed");
  return body as T;
}
