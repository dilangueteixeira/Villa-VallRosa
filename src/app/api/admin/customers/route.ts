import { Buffer } from "node:buffer";
import { isReadOnlyAdminBypass, requireAdmin } from "@/lib/admin-auth";
import { isIsoDateTime, isSameOrigin, isUuid, privateJson, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";
import { supabaseAdminConfig, supabaseRpc } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PAGE_SIZE = 30;

type Cursor = { value: string; id: string };
type CustomerRow = { id: string; full_name: string; email: string | null; phone: string; created_at: string; updated_at: string };
type ReservationRow = {
  id: string;
  booking_code: string;
  stay_mode: string;
  stay_period: string;
  guest_count: number;
  guest_name: string;
  guest_email: string | null;
  guest_phone: string;
  status: string;
  created_at: string;
  rooms?: { name: string } | null;
  stay_modes?: { name: string } | null;
};

function encodeCursor(value: string, id: string) {
  return Buffer.from(JSON.stringify({ value, id }), "utf8").toString("base64url");
}

function decodeCursor(value: string | null): Cursor | null | false {
  if (!value) return null;
  if (value.length > 512) return false;
  try {
    const parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    if (!parsed || typeof parsed !== "object" || !isIsoDateTime(parsed.value) || !isUuid(parsed.id)) return false;
    return { value: parsed.value, id: parsed.id };
  } catch {
    return false;
  }
}

function customerSummary(row: CustomerRow) {
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function fetchRows<T>(path: string): Promise<T[]> {
  const { baseUrl, serviceKey } = supabaseAdminConfig();
  const response = await fetch(`${baseUrl}/rest/v1/${path}`, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(body)) throw new Error("Customer query failed");
  return body as T[];
}

function addCursor(params: URLSearchParams, column: "updated_at" | "created_at", cursor: Cursor | null) {
  if (!cursor) return;
  params.set("and", `(or(${column}.lt.${cursor.value},and(${column}.eq.${cursor.value},id.lt.${cursor.id})))`);
}

function cleanSearch(value: string | null) {
  return (value ?? "").replace(/[(),."\\*%]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  const limited = await rateLimitResponse(request, "admin-customers-read", 60, 60, admin.id);
  if (limited) return limited;

  const url = new URL(request.url);
  const cursor = decodeCursor(url.searchParams.get("cursor"));
  if (cursor === false) return privateJson({ error: "Cursor de paginação inválido." }, { status: 400 });

  try {
    const customerId = url.searchParams.get("id");
    if (customerId !== null) {
      if (!isUuid(customerId)) return privateJson({ error: "Cliente inválido." }, { status: 400 });
      const customers = await fetchRows<CustomerRow>(`customers?select=id,full_name,email,phone,created_at,updated_at&id=eq.${encodeURIComponent(customerId)}&limit=1`);
      if (!customers[0]) return privateJson({ error: "Cliente não encontrado." }, { status: 404 });

      const historyParams = new URLSearchParams({
        select: "id,booking_code,stay_mode,stay_period,guest_count,guest_name,guest_email,guest_phone,status,created_at,rooms(name),stay_modes(name)",
        customer_id: `eq.${customerId}`,
        order: "created_at.desc,id.desc",
        limit: String(PAGE_SIZE + 1),
      });
      addCursor(historyParams, "created_at", cursor);
      const rows = await fetchRows<ReservationRow>(`reservations?${historyParams.toString()}`);
      const hasMore = rows.length > PAGE_SIZE;
      const reservations = rows.slice(0, PAGE_SIZE);
      const last = reservations.at(-1);
      return privateJson({
        customer: customerSummary(customers[0]),
        reservations,
        hasMore,
        nextCursor: hasMore && last ? encodeCursor(last.created_at, last.id) : null,
      });
    }

    const params = new URLSearchParams({
      select: "id,full_name,email,phone,created_at,updated_at",
      order: "updated_at.desc,id.desc",
      limit: String(PAGE_SIZE + 1),
    });
    const query = cleanSearch(url.searchParams.get("q"));
    if (query) params.set("or", `(full_name.ilike.*${query}*,email.ilike.*${query}*,phone.ilike.*${query}*)`);
    addCursor(params, "updated_at", cursor);
    const rows = await fetchRows<CustomerRow>(`customers?${params.toString()}`);
    const hasMore = rows.length > PAGE_SIZE;
    const customers = rows.slice(0, PAGE_SIZE);
    const last = customers.at(-1);
    return privateJson({
      customers: customers.map(customerSummary),
      hasMore,
      nextCursor: hasMore && last ? encodeCursor(last.updated_at, last.id) : null,
    });
  } catch (error) {
    console.error("Admin customer list failed", safeErrorTag(error));
    return privateJson({ error: "Não foi possível carregar os clientes." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Origem de pedido inválida." }, { status: 403 });
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  if (isReadOnlyAdminBypass(admin)) return privateJson({ error: "O acesso local sem autenticação está em modo de leitura." }, { status: 403 });
  const limited = await rateLimitResponse(request, "admin-customer-update", 30, 60, admin.id);
  if (limited) return privateJson({ error: "Demasiadas alterações. Tente novamente mais tarde." }, { status: limited.status });

  const parsed = await readJsonBody<Record<string, unknown>>(request, 4096);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });
  const body = parsed.data;
  const id = typeof body.id === "string" ? body.id : "";
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!isUuid(id) || fullName.length < 2 || fullName.length > 160 || phone.length < 4 || phone.length > 60
    || email.length > 200 || (email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return privateJson({ error: "Revise o nome, telefone e email do cliente." }, { status: 400 });
  }

  try {
    const customer = await supabaseRpc<CustomerRow>("admin_update_customer", {
      p_customer_id: id,
      p_full_name: fullName,
      p_email: email || null,
      p_phone: phone,
      p_actor_id: admin.id,
      p_actor_email: admin.email,
      p_actor_role: admin.role,
    });
    return privateJson({ customer: customerSummary(customer) });
  } catch (error) {
    const code = (error as Error & { code?: string }).code;
    console.error("Admin customer update failed", safeErrorTag(error));
    if (code === "P0002") return privateJson({ error: "Cliente não encontrado." }, { status: 404 });
    if (code === "23505") return privateJson({ error: "Já existe uma ficha associada a esse telefone." }, { status: 409 });
    if (code === "22023") return privateJson({ error: "Revise os dados do cliente." }, { status: 400 });
    return privateJson({ error: "Não foi possível guardar os dados do cliente." }, { status: 503 });
  }
}
