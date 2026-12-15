import { randomUUID } from "node:crypto";
import { isReadOnlyAdminBypass, requireAdmin } from "@/lib/admin-auth";
import { recordAdminAudit } from "@/lib/admin-audit";
import { deleteSupabaseAuthUser, inviteSupabaseAuthUser, listSupabaseAuthUsers, updateSupabaseAuthUser, type SupabaseAuthUser } from "@/lib/supabase-auth-admin";
import { supabaseRest, supabaseRpc } from "@/lib/supabase-server";
import { isSameOrigin, isUuid, privateJson, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";

export const dynamic = "force-dynamic";

type TeamRole = "admin" | "staff";
type ManagedUser = SupabaseAuthUser & { app_metadata: Record<string, unknown> };

function isManagedUser(user: SupabaseAuthUser): user is ManagedUser {
  return user.app_metadata?.role === "admin" || user.app_metadata?.role === "staff";
}

function memberSummary(user: ManagedUser, currentUserId?: string) {
  return {
    id: user.id,
    email: user.email ?? "",
    role: user.app_metadata.role as TeamRole,
    active: user.app_metadata.admin_active !== false,
    createdAt: user.created_at ?? null,
    lastSignInAt: user.last_sign_in_at ?? null,
    invitedAt: user.invited_at ?? null,
    confirmedAt: user.email_confirmed_at ?? user.confirmed_at ?? null,
    isCurrentUser: user.id === currentUserId,
  };
}

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Unauthorized" }, { status: 401 });
  try {
    const users = (await listSupabaseAuthUsers()).filter(isManagedUser);
    users.sort((a, b) => (a.email ?? "").localeCompare(b.email ?? ""));
    return privateJson({ members: users.map(user => memberSummary(user, admin.canWrite === false ? undefined : admin.id)) });
  } catch (error) {
    console.error("Admin team list failed", safeErrorTag(error));
    return privateJson({ error: "Não foi possível carregar a equipa." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Invalid request origin" }, { status: 403 });
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Unauthorized" }, { status: 401 });
  if (isReadOnlyAdminBypass(admin)) return privateJson({ error: "O acesso local sem autenticação está em modo de leitura." }, { status: 403 });
  const limited = await rateLimitResponse(request, "admin-team-invite", 10, 60, admin.id);
  if (limited) return privateJson({ error: "Demasiados convites. Tente novamente mais tarde." }, { status: limited.status });

  const parsed = await readJsonBody<{ email?: unknown; role?: unknown }>(request, 2048);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const email = typeof parsed.data.email === "string" ? parsed.data.email.trim().toLowerCase() : "";
  const role = parsed.data.role;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || (role !== "admin" && role !== "staff")) {
    return privateJson({ error: "Indique um email válido e uma função." }, { status: 400 });
  }

  const appBaseUrl = process.env.APP_BASE_URL;
  if (!appBaseUrl) return privateJson({ error: "Configure APP_BASE_URL para enviar convites." }, { status: 503 });
  let redirectTo: string;
  try {
    const base = new URL(appBaseUrl);
    if (base.protocol !== "https:" && !(process.env.NODE_ENV === "development" && base.protocol === "http:")) throw new Error("Invalid APP_BASE_URL");
    redirectTo = new URL("/admin/ativar", base).toString();
  } catch {
    return privateJson({ error: "APP_BASE_URL não é um endereço válido para convites." }, { status: 503 });
  }

  try {
    await supabaseRest<unknown[]>("admin_audit_log?select=id&limit=1");
  } catch (error) {
    console.error("Admin audit migration check failed", safeErrorTag(error));
    return privateJson({ error: "Aplique a migração do histórico administrativo no Supabase antes de enviar convites." }, { status: 503 });
  }

  const lockToken = randomUUID();
  let lockAcquired = false;
  let preserveLockUntilExpiry = false;
  let authMutationMayHaveCompleted = false;

  try {
    const acquired = await supabaseRpc<boolean>("try_acquire_admin_team_mutation_lock", { p_lock_token: lockToken });
    if (!acquired) return privateJson({ error: "Outra alteração da equipa está em curso. Tente novamente em instantes." }, { status: 409 });
    lockAcquired = true;

    const existing = (await listSupabaseAuthUsers()).find(user => user.email?.toLowerCase() === email);
    if (existing) return privateJson({ error: "Já existe uma conta Supabase com esse email. Não foi enviado novo convite." }, { status: 409 });

    authMutationMayHaveCompleted = true;
    const invitation = await inviteSupabaseAuthUser(email, redirectTo);
    const invitedUser = "user" in (invitation as object) ? (invitation as unknown as { user: SupabaseAuthUser }).user : invitation;
    if (!invitedUser || !isUuid(invitedUser.id)) throw new Error("Supabase did not return the invited user id");
    authMutationMayHaveCompleted = false;
    try {
      const appMetadata = { ...(invitedUser.app_metadata ?? {}), role, admin_active: true };
      authMutationMayHaveCompleted = true;
      await updateSupabaseAuthUser(invitedUser.id, { app_metadata: appMetadata });
      authMutationMayHaveCompleted = false;
      await recordAdminAudit(admin, "team_member_invited", "team_member", invitedUser.id, { email, role });
    } catch (error) {
      authMutationMayHaveCompleted = true;
      try {
        await deleteSupabaseAuthUser(invitedUser.id);
        authMutationMayHaveCompleted = false;
      } catch (rollbackError) {
        preserveLockUntilExpiry = true;
        console.error("Admin invite rollback failed", safeErrorTag(rollbackError));
      }
      throw error;
    }
    return privateJson({ ok: true, email, role }, { status: 201 });
  } catch (error) {
    const status = (error as Error & { status?: number }).status;
    if (typeof status === "number" && status >= 400 && status < 500) authMutationMayHaveCompleted = false;
    if (authMutationMayHaveCompleted) preserveLockUntilExpiry = true;
    console.error("Admin team invite failed", safeErrorTag(error));
    const errorCode = (error as Error & { code?: string }).code;
    if (errorCode === "PGRST202" || errorCode === "42883") {
      return privateJson({ error: "Aplique a migração de segurança da equipa no Supabase antes de alterar funções." }, { status: 503 });
    }
    return privateJson({ error: status === 422 ? "O Supabase não aceitou o convite. Verifique o email e as configurações de email." : "Não foi possível convidar esta pessoa." }, { status: status === 422 ? 409 : 503 });
  } finally {
    if (lockAcquired && !preserveLockUntilExpiry) {
      await supabaseRpc<void>("release_admin_team_mutation_lock", { p_lock_token: lockToken })
        .catch(error => console.error("Admin team mutation lock release failed", safeErrorTag(error)));
    }
  }
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Invalid request origin" }, { status: 403 });
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Unauthorized" }, { status: 401 });
  if (isReadOnlyAdminBypass(admin)) return privateJson({ error: "O acesso local sem autenticação está em modo de leitura." }, { status: 403 });
  const limited = await rateLimitResponse(request, "admin-team-update", 30, 60, admin.id);
  if (limited) return privateJson({ error: "Demasiadas alterações. Tente novamente mais tarde." }, { status: limited.status });

  const parsed = await readJsonBody<{ id?: unknown; role?: unknown; active?: unknown }>(request, 2048);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const { id, role, active } = parsed.data;
  if (!isUuid(id) || (role !== undefined && role !== "admin" && role !== "staff") || (active !== undefined && typeof active !== "boolean") || (role === undefined && active === undefined)) {
    return privateJson({ error: "Indique uma conta e uma alteração válida." }, { status: 400 });
  }

  const lockToken = randomUUID();
  let lockAcquired = false;
  let preserveLockUntilExpiry = false;
  let authMutationMayHaveCompleted = false;

  try {
    const acquired = await supabaseRpc<boolean>("try_acquire_admin_team_mutation_lock", { p_lock_token: lockToken });
    if (!acquired) return privateJson({ error: "Outra alteração da equipa está em curso. Tente novamente em instantes." }, { status: 409 });
    lockAcquired = true;

    const users = (await listSupabaseAuthUsers()).filter(isManagedUser);
    const target = users.find(user => user.id === id);
    if (!target) return privateJson({ error: "Conta de equipa não encontrada." }, { status: 404 });
    if (target.id === admin.id && (role !== undefined || active === false)) {
      return privateJson({ error: "Não pode alterar a função nem desativar a sua própria conta." }, { status: 403 });
    }

    const currentRole = target.app_metadata.role as TeamRole;
    const currentActive = target.app_metadata.admin_active !== false;
    const nextRole = (role ?? currentRole) as TeamRole;
    const nextActive = active ?? currentActive;
    const removesActiveAdmin = currentRole === "admin" && currentActive && (nextRole !== "admin" || !nextActive);
    const activeAdminCount = users.filter(user => user.app_metadata.role === "admin" && user.app_metadata.admin_active !== false).length;
    if (removesActiveAdmin && activeAdminCount <= 1) {
      return privateJson({ error: "Mantenha pelo menos uma conta administradora ativa." }, { status: 409 });
    }
    if (nextRole === currentRole && nextActive === currentActive) return privateJson({ ok: true, member: memberSummary(target, admin.id) });

    const previousMetadata = target.app_metadata ?? {};
    const nextMetadata = { ...previousMetadata, role: nextRole, admin_active: nextActive };
    authMutationMayHaveCompleted = true;
    await updateSupabaseAuthUser(target.id, { app_metadata: nextMetadata });
    authMutationMayHaveCompleted = false;
    const action = nextRole !== currentRole ? "team_member_role_changed" : nextActive ? "team_member_activated" : "team_member_deactivated";
    try {
      await recordAdminAudit(admin, action, "team_member", target.id, {
        email: target.email ?? "",
        previousRole: currentRole,
        role: nextRole,
        previousActive: currentActive,
        active: nextActive,
      });
    } catch (error) {
      authMutationMayHaveCompleted = true;
      try {
        await updateSupabaseAuthUser(target.id, { app_metadata: previousMetadata });
        authMutationMayHaveCompleted = false;
      } catch (rollbackError) {
        preserveLockUntilExpiry = true;
        console.error("Admin team change rollback failed", safeErrorTag(rollbackError));
      }
      throw error;
    }
    return privateJson({ ok: true, member: memberSummary({ ...target, app_metadata: nextMetadata }, admin.id) });
  } catch (error) {
    if (authMutationMayHaveCompleted) preserveLockUntilExpiry = true;
    console.error("Admin team update failed", safeErrorTag(error));
    const errorCode = (error as Error & { code?: string }).code;
    if (errorCode === "PGRST202" || errorCode === "42883") {
      return privateJson({ error: "Aplique a migração de segurança da equipa no Supabase antes de alterar funções." }, { status: 503 });
    }
    return privateJson({ error: "Não foi possível atualizar a conta da equipa." }, { status: 503 });
  } finally {
    if (lockAcquired && !preserveLockUntilExpiry) {
      await supabaseRpc<void>("release_admin_team_mutation_lock", { p_lock_token: lockToken })
        .catch(error => console.error("Admin team mutation lock release failed", safeErrorTag(error)));
    }
  }
}
