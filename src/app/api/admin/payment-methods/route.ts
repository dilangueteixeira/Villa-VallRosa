import { isReadOnlyAdminBypass, requireAdmin } from "@/lib/admin-auth";
import { isSameOrigin, isUuid, privateJson, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";
import { supabaseRest, supabaseRpc } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

type PaymentMethod = { id: string; name: string; is_active: boolean; created_at: string; updated_at: string };

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  const limited = await rateLimitResponse(request, "admin-payment-methods-read", 60, 60, admin.id);
  if (limited) return limited;
  try {
    const methods = await supabaseRest<PaymentMethod[]>("payment_methods?select=id,name,is_active,created_at,updated_at&order=name.asc");
    return privateJson({ methods });
  } catch (error) {
    console.error("Admin payment methods list failed", safeErrorTag(error));
    return privateJson({ error: "Não foi possível carregar os métodos de pagamento." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Origem de pedido inválida." }, { status: 403 });
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  if (isReadOnlyAdminBypass(admin)) return privateJson({ error: "O acesso local sem autenticação está em modo de leitura." }, { status: 403 });
  if (!admin.email) return privateJson({ error: "A conta administradora precisa de um email para registar a autoria." }, { status: 403 });
  const limited = await rateLimitResponse(request, "admin-payment-method-create", 20, 60, admin.id);
  if (limited) return limited;
  const parsed = await readJsonBody<Record<string, unknown>>(request, 2048);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const name = typeof parsed.data.name === "string" ? parsed.data.name.trim() : "";
  if (name.length < 2 || name.length > 80) return privateJson({ error: "O nome do método deve ter entre 2 e 80 caracteres." }, { status: 400 });
  try {
    const method = await supabaseRpc<PaymentMethod>("admin_create_payment_method", {
      p_name: name, p_actor_id: admin.id, p_actor_email: admin.email, p_actor_role: admin.role,
    });
    return privateJson({ method }, { status: 201 });
  } catch (error) {
    const code = (error as Error & { code?: string }).code;
    console.error("Admin payment method creation failed", safeErrorTag(error));
    if (code === "23505") return privateJson({ error: "Já existe um método com esse nome." }, { status: 409 });
    if (code === "22023") return privateJson({ error: "O nome do método não é válido." }, { status: 400 });
    return privateJson({ error: "Não foi possível criar o método de pagamento." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Origem de pedido inválida." }, { status: 403 });
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  if (isReadOnlyAdminBypass(admin)) return privateJson({ error: "O acesso local sem autenticação está em modo de leitura." }, { status: 403 });
  if (!admin.email) return privateJson({ error: "A conta administradora precisa de um email para registar a autoria." }, { status: 403 });
  const limited = await rateLimitResponse(request, "admin-payment-method-update", 30, 60, admin.id);
  if (limited) return limited;
  const parsed = await readJsonBody<Record<string, unknown>>(request, 2048);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const body = parsed.data;
  const id = typeof body.id === "string" ? body.id : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!isUuid(id) || name.length < 2 || name.length > 80 || typeof body.isActive !== "boolean") {
    return privateJson({ error: "Revise o método de pagamento." }, { status: 400 });
  }
  try {
    const method = await supabaseRpc<PaymentMethod>("admin_update_payment_method", {
      p_method_id: id, p_name: name, p_is_active: body.isActive,
      p_actor_id: admin.id, p_actor_email: admin.email, p_actor_role: admin.role,
    });
    return privateJson({ method });
  } catch (error) {
    const code = (error as Error & { code?: string }).code;
    console.error("Admin payment method update failed", safeErrorTag(error));
    if (code === "P0002") return privateJson({ error: "Método de pagamento não encontrado." }, { status: 404 });
    if (code === "23505") return privateJson({ error: "Já existe um método com esse nome." }, { status: 409 });
    if (code === "22023") return privateJson({ error: "O nome do método não é válido." }, { status: 400 });
    return privateJson({ error: "Não foi possível atualizar o método de pagamento." }, { status: 503 });
  }
}
