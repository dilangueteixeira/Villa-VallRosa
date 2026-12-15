import "server-only";
import { supabaseAdminConfig, supabaseAdminHeaders } from "@/lib/supabase-server";

export type SupabaseAuthUser = {
  id: string;
  email?: string | null;
  created_at?: string;
  last_sign_in_at?: string | null;
  invited_at?: string | null;
  confirmed_at?: string | null;
  email_confirmed_at?: string | null;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
};

async function authAdminRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { baseUrl } = supabaseAdminConfig();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(`${baseUrl}/auth/v1/${path}`, {
    ...init,
    headers: supabaseAdminHeaders(headers),
    cache: "no-store",
    signal: init.signal ?? AbortSignal.timeout(8000),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(typeof body?.msg === "string" ? body.msg : "Supabase Auth admin request failed") as Error & { status?: number };
    error.status = response.status;
    throw error;
  }
  return body as T;
}

export async function listSupabaseAuthUsers(): Promise<SupabaseAuthUser[]> {
  const users: SupabaseAuthUser[] = [];
  const pageSize = 1000;
  for (let page = 1; page <= 50; page += 1) {
    const result = await authAdminRequest<{ users?: SupabaseAuthUser[] }>(`admin/users?page=${page}&per_page=${pageSize}`);
    const pageUsers = Array.isArray(result.users) ? result.users : [];
    users.push(...pageUsers);
    if (pageUsers.length < pageSize) break;
  }
  return users;
}

export function getSupabaseAuthUserById(id: string) {
  return authAdminRequest<SupabaseAuthUser>(`admin/users/${encodeURIComponent(id)}`);
}

export function inviteSupabaseAuthUser(email: string, redirectTo: string) {
  const query = new URLSearchParams({ redirect_to: redirectTo });
  return authAdminRequest<SupabaseAuthUser>(`invite?${query}`, {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function updateSupabaseAuthUser(id: string, body: Record<string, unknown>) {
  return authAdminRequest<SupabaseAuthUser>(`admin/users/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function deleteSupabaseAuthUser(id: string) {
  return authAdminRequest<void>(`admin/users/${encodeURIComponent(id)}`, { method: "DELETE" });
}
