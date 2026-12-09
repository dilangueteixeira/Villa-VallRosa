import "server-only";
import { rateLimitResponse, readAdminSession } from "@/lib/request-security";
import { getSupabaseAuthUserById } from "@/lib/supabase-auth-admin";

export type PanelUser = {
  id: string;
  email: string | null;
  role: "admin" | "staff";
  authBypassed?: boolean;
  canWrite?: boolean;
};

const LOCAL_BYPASS_ACTOR_ID = "00000000-0000-4000-8000-000000000001";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isLocalAdminAuthBypass(request: Request): boolean {
  if (process.env.NODE_ENV !== "development" || process.env.ADMIN_AUTH_BYPASS !== "true") return false;
  try {
    const hostname = new URL(request.url).hostname.toLowerCase();
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1" || hostname === "[::1]";
  } catch {
    return false;
  }
}

export function isReadOnlyAdminBypass(user: PanelUser): boolean {
  return user.authBypassed === true && user.canWrite !== true;
}

async function requirePanelUser(request: Request): Promise<PanelUser | null> {
  if (isLocalAdminAuthBypass(request)) {
    const configuredActorId = process.env.ADMIN_AUTH_BYPASS_USER_ID;
    const canWrite = typeof configuredActorId === "string" && UUID_PATTERN.test(configuredActorId);
    if (canWrite) {
      try {
        const user = await getSupabaseAuthUserById(configuredActorId);
        if (user.app_metadata?.role !== "admin" || user.app_metadata?.admin_active === false) return null;
        return { id: user.id, email: typeof user.email === "string" ? user.email : null, role: "admin", authBypassed: true, canWrite: true };
      } catch {
        return null;
      }
    }
    return {
      id: LOCAL_BYPASS_ACTOR_ID,
      email: "Acesso local de desenvolvimento",
      role: "admin",
      authBypassed: true,
      canWrite: false,
    };
  }

  const token = readAdminSession(request);
  const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY;
  if (!token || !baseUrl || !anonKey) return null;
  if (await rateLimitResponse(request, "admin-auth-validation", 120, 60)) return null;
  try {
    const response = await fetch(`${baseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const user = await response.json();
    const role = user?.app_metadata?.role;
    if (!(role === "admin" || role === "staff") || user?.app_metadata?.admin_active === false || typeof user.id !== "string") return null;
    return { id: user.id, email: typeof user.email === "string" ? user.email : null, role, authBypassed: false, canWrite: true };
  } catch { return null; }
}

export async function requireAdmin(request: Request): Promise<PanelUser | null> {
  const user = await requirePanelUser(request);
  return user?.role === "admin" ? user : null;
}

export async function requireReservationStaff(request: Request): Promise<PanelUser | null> {
  return requirePanelUser(request);
}
