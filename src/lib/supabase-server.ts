import "server-only";

const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
const secretKey = process.env.SUPABASE_SECRET_KEY;
const legacyServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DEFAULT_SUPABASE_TIMEOUT_MS = 10_000;

function supabaseTimeoutMs(): number {
  const configured = Number(process.env.SUPABASE_REQUEST_TIMEOUT_MS);
  return Number.isInteger(configured) && configured >= 1_000 && configured <= 30_000
    ? configured
    : DEFAULT_SUPABASE_TIMEOUT_MS;
}

function supabaseRequestSignal(signal?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(supabaseTimeoutMs());
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

export function supabaseAdminConfig() {
  const serviceKey = secretKey ?? legacyServiceRoleKey;
  if (!baseUrl || !serviceKey) throw new Error("Supabase server environment is not configured");
  return { baseUrl, serviceKey, legacyServiceRole: !secretKey };
}

export function supabaseAdminHeaders(initial?: HeadersInit): Headers {
  const { serviceKey, legacyServiceRole } = supabaseAdminConfig();
  const headers = new Headers(initial);
  headers.set("apikey", serviceKey);
  if (legacyServiceRole) headers.set("Authorization", `Bearer ${serviceKey}`);
  else headers.delete("Authorization");
  return headers;
}

export async function supabaseRpc<T>(
  name: string,
  args: Record<string, unknown>,
  options: { signal?: AbortSignal } = {},
): Promise<T> {
  const { baseUrl } = supabaseAdminConfig();
  const headers = supabaseAdminHeaders({ "Content-Type": "application/json" });
  const response = await fetch(`${baseUrl}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers,
    body: JSON.stringify(args),
    cache: "no-store",
    signal: supabaseRequestSignal(options.signal),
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
  const { baseUrl } = supabaseAdminConfig();
  const headers = supabaseAdminHeaders(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(`${baseUrl}/rest/v1/${path}`, {
    ...init,
    headers,
    cache: "no-store",
    signal: supabaseRequestSignal(init.signal ?? undefined),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(typeof body?.message === "string" ? body.message : "Supabase request failed");
  return body as T;
}
