import { isReadOnlyAdminBypass, requireAdmin } from "@/lib/admin-auth";
import { menuSections } from "@/config/menu";
import { parseMenuSections } from "@/lib/menu-catalog";
import { isSameOrigin, privateJson, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";
import { supabaseRest, supabaseRpc } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

type MenuCatalogRow = { content: unknown; updated_at: string };

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  const limited = await rateLimitResponse(request, "admin-menu-read", 60, 60, admin.id);
  if (limited) return limited;
  try {
    const [row] = await supabaseRest<MenuCatalogRow[]>("menu_catalog?select=content,updated_at&id=eq.1&limit=1");
    if (!row) return privateJson({ error: "Catálogo do menu em falta. Aplique a migration do cardápio." }, { status: 503 });
    return privateJson({ sections: parseMenuSections(row.content) ?? menuSections, updatedAt: row.updated_at });
  } catch (error) {
    console.error("Admin menu read failed", safeErrorTag(error));
    return privateJson({ error: "Não foi possível carregar o cardápio. Confirme se a migration foi aplicada no Supabase." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Origem de pedido inválida." }, { status: 403 });
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  if (isReadOnlyAdminBypass(admin)) return privateJson({ error: "O acesso local sem autenticação está em modo de leitura." }, { status: 403 });
  if (!admin.email) return privateJson({ error: "A conta administradora precisa de um email para registar a autoria." }, { status: 403 });
  const limited = await rateLimitResponse(request, "admin-menu-write", 20, 60, admin.id);
  if (limited) return limited;
  const parsed = await readJsonBody<Record<string, unknown>>(request, 512 * 1024);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const sections = parseMenuSections(parsed.data.sections);
  if (!sections) return privateJson({ error: "Revise nomes, categorias, descrições e preços do cardápio." }, { status: 400 });

  try {
    const row = await supabaseRpc<MenuCatalogRow>("admin_update_menu_catalog", {
      p_content: sections,
      p_actor_id: admin.id,
      p_actor_email: admin.email,
      p_actor_role: admin.role,
    });
    return privateJson({ sections: parseMenuSections(row.content) ?? sections, updatedAt: row.updated_at });
  } catch (error) {
    const code = (error as Error & { code?: string }).code;
    console.error("Admin menu update failed", safeErrorTag(error));
    return privateJson({ error: code === "22023" ? "O cardápio contém algum campo inválido." : "Não foi possível guardar o cardápio." }, { status: code === "22023" ? 400 : 503 });
  }
}
