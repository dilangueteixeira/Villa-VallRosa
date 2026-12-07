import "server-only";
import { supabaseRest } from "@/lib/supabase-server";
import type { PanelUser } from "@/lib/admin-auth";

export async function recordAdminAudit(
  actor: PanelUser,
  action: string,
  entityType: string,
  entityId: string | null,
  details: Record<string, unknown> = {},
) {
  if (!actor.email || (actor.authBypassed && !actor.canWrite)) throw new Error("A real authenticated actor is required for audit logging");
  await supabaseRest("admin_audit_log", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      actor_id: actor.id,
      actor_email: actor.email,
      actor_role: actor.role,
      action,
      entity_type: entityType,
      entity_id: entityId,
      details,
    }),
  });
}
