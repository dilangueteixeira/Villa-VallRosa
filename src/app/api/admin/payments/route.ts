import { isReadOnlyAdminBypass, requireAdmin } from "@/lib/admin-auth";
import { isSameOrigin, isUuid, privateJson, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";
import { supabaseAdminConfig, supabaseRpc } from "@/lib/supabase-server";
import { dispatchPaymentNotifications } from "@/lib/telegram";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 15;

const PAGE_SIZE = 25;

type PaymentRow = {
  id: string;
  reservation_id: string;
  payment_method_id: string;
  payment_method_name: string;
  amount_kz: number;
  reference: string | null;
  status: "recorded" | "verified" | "voided";
  recorded_by_email: string;
  recorded_by_role: string;
  verified_by_email: string | null;
  verified_by_role: string | null;
  verified_at: string | null;
  voided_by_email: string | null;
  voided_by_role: string | null;
  voided_at: string | null;
  void_reason: string | null;
  created_at: string;
  reservations?: { booking_code: string; guest_name: string; guest_phone: string; rooms?: { name: string } | { name: string }[] | null } | null;
};

async function fetchPayments(url: string) {
  const { baseUrl, serviceKey } = supabaseAdminConfig();
  const response = await fetch(url, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, Prefer: "count=exact" },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(body)) throw new Error("Payment query failed");
  const contentRange = response.headers.get("content-range")?.split("/")[1];
  const total = contentRange && contentRange !== "*" ? Number(contentRange) : body.length;
  return { rows: body as PaymentRow[], total };
}

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  const limited = await rateLimitResponse(request, "admin-payments-read", 60, 60, admin.id);
  if (limited) return limited;

  try {
    const url = new URL(request.url);
    const page = Math.max(1, Math.min(10000, Number(url.searchParams.get("page")) || 1));
    const status = url.searchParams.get("status");
    const paymentId = url.searchParams.get("id");
    const params = new URLSearchParams({
      select: "id,reservation_id,payment_method_id,payment_method_name,amount_kz,reference,status,recorded_by_email,recorded_by_role,verified_by_email,verified_by_role,verified_at,voided_by_email,voided_by_role,voided_at,void_reason,created_at,reservations(booking_code,guest_name,guest_phone,rooms(name))",
      order: "created_at.desc,id.desc",
      limit: String(PAGE_SIZE),
      offset: String((page - 1) * PAGE_SIZE),
    });
    if (isUuid(paymentId)) {
      params.set("id", `eq.${paymentId}`);
      params.set("limit", "1");
      params.set("offset", "0");
    }
    if (["recorded", "verified", "voided"].includes(status ?? "")) params.set("status", `eq.${status}`);
    const { rows, total } = await fetchPayments(`${supabaseAdminConfig().baseUrl}/rest/v1/payments?${params}`);
    return privateJson({ payments: rows, total, page, pageSize: PAGE_SIZE });
  } catch (error) {
    console.error("Admin payments list failed", safeErrorTag(error));
    return privateJson({ error: "Não foi possível carregar os pagamentos." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Origem de pedido inválida." }, { status: 403 });
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  if (isReadOnlyAdminBypass(admin)) return privateJson({ error: "O acesso local sem autenticação está em modo de leitura." }, { status: 403 });
  if (!admin.email) return privateJson({ error: "A conta administradora precisa de um email para registar a autoria." }, { status: 403 });
  const limited = await rateLimitResponse(request, "admin-payment-create", 30, 60, admin.id);
  if (limited) return limited;
  const parsed = await readJsonBody<Record<string, unknown>>(request, 4096);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const body = parsed.data;
  const reservationId = typeof body.reservationId === "string" ? body.reservationId : "";
  const methodId = typeof body.methodId === "string" ? body.methodId : "";
  const amountKz = body.amountKz;
  const reference = typeof body.reference === "string" ? body.reference.trim() : "";
  const referenceDigits = reference.replace(/\D/g, "");
  if (!isUuid(reservationId) || !isUuid(methodId) || typeof amountKz !== "number" || !Number.isSafeInteger(amountKz) || amountKz <= 0
    || reference.length > 120 || /^\d{12,19}$/.test(referenceDigits)) {
    return privateJson({ error: "Revise a reserva, o método, o valor e a referência. Não introduza dados de cartão." }, { status: 400 });
  }

  try {
    const payment = await supabaseRpc<PaymentRow>("admin_create_payment", {
      p_reservation_id: reservationId,
      p_amount_kz: amountKz,
      p_method_id: methodId,
      p_reference: reference || null,
      p_actor_id: admin.id,
      p_actor_email: admin.email,
      p_actor_role: admin.role,
    });
    await dispatchPaymentNotifications(1).catch((error) => console.error("Payment Telegram dispatch failed", safeErrorTag(error)));
    return privateJson({ payment }, { status: 201 });
  } catch (error) {
    const code = (error as Error & { code?: string }).code;
    console.error("Admin payment creation failed", safeErrorTag(error));
    if (code === "P0002") return privateJson({ error: "A reserva ou o método de pagamento já não está disponível." }, { status: 404 });
    if (code === "23505") return privateJson({ error: "Já existe um método de pagamento com esse nome." }, { status: 409 });
    if (code === "22023") return privateJson({ error: "A referência não pode conter um número de cartão. Revise os dados." }, { status: 400 });
    return privateJson({ error: "Não foi possível registar o pagamento." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Origem de pedido inválida." }, { status: 403 });
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  if (isReadOnlyAdminBypass(admin)) return privateJson({ error: "O acesso local sem autenticação está em modo de leitura." }, { status: 403 });
  if (!admin.email) return privateJson({ error: "A conta administradora precisa de um email para registar a autoria." }, { status: 403 });
  const limited = await rateLimitResponse(request, "admin-payment-update", 30, 60, admin.id);
  if (limited) return limited;
  const parsed = await readJsonBody<Record<string, unknown>>(request, 4096);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const body = parsed.data;
  const id = typeof body.id === "string" ? body.id : "";
  const status = body.status;
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (!isUuid(id) || !["verified", "voided"].includes(String(status)) || (status === "voided" && (reason.length < 3 || reason.length > 500))) {
    return privateJson({ error: "Revise o estado e, para anular, indique um motivo." }, { status: 400 });
  }

  try {
    const payment = await supabaseRpc<PaymentRow>("admin_update_payment", {
      p_payment_id: id,
      p_next_status: status,
      p_reason: status === "voided" ? reason : null,
      p_actor_id: admin.id,
      p_actor_email: admin.email,
      p_actor_role: admin.role,
    });
    if (status === "verified") {
      await dispatchPaymentNotifications(1).catch((error) => console.error("Payment Telegram dispatch failed", safeErrorTag(error)));
    }
    return privateJson({ payment });
  } catch (error) {
    const code = (error as Error & { code?: string }).code;
    console.error("Admin payment update failed", safeErrorTag(error));
    if (code === "P0002") return privateJson({ error: "Pagamento não encontrado." }, { status: 404 });
    if (code === "22023") return privateJson({ error: "Revise o estado ou o motivo da anulação." }, { status: 400 });
    if (code === "P0001") return privateJson({ error: "Este pagamento já mudou de estado. Atualize a lista." }, { status: 409 });
    return privateJson({ error: "Não foi possível atualizar o pagamento." }, { status: 503 });
  }
}
