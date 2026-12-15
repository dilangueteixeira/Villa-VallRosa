import { requireAdmin } from "@/lib/admin-auth";
import { supabaseAdminConfig, supabaseAdminHeaders } from "@/lib/supabase-server";
import { privateJson, safeErrorTag } from "@/lib/request-security";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!await requireAdmin(request)) return privateJson({ error: "Unauthorized" }, { status: 401 });
  try {
    const { baseUrl } = supabaseAdminConfig();
    const now = new Date();
    const today = dateInLuanda(now);
    const tomorrow = shiftDate(today, 1);
    const week = shiftDate(today, 7);
    const count = async (table: string, filters: Record<string, string>) => {
      const params = new URLSearchParams({ select: "id", ...filters });
      const response = await fetch(`${baseUrl}/rest/v1/${table}?${params}`, {
        headers: supabaseAdminHeaders({ Prefer: "count=exact", Range: "0-0" }), cache: "no-store", signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error("Could not load overview");
      const value = response.headers.get("content-range")?.split("/")[1];
      return value && value !== "*" ? Number(value) : 0;
    };
    const activeToday = `[${today}T00:00:00+01:00,${tomorrow}T00:00:00+01:00)`;
    const nextWeek = `[${today}T00:00:00+01:00,${week}T00:00:00+01:00)`;
    const activeStatus = `(status.eq.confirmed,and(status.eq.pending,hold_until.gt.${now.toISOString()}))`;
    const [pending, occupiedToday, upcoming, bookableRooms, activePaymentMethods] = await Promise.all([
      count("reservations", { status: "eq.pending", hold_until: `gt.${now.toISOString()}` }),
      count("reservations", { or: activeStatus, stay_period: `ov.${activeToday}` }),
      count("reservations", { or: activeStatus, stay_period: `ov.${nextWeek}` }),
      count("rooms", { is_bookable: "eq.true", is_published: "eq.true", operational_status: "eq.operational" }),
      count("payment_methods", { is_active: "eq.true" }),
    ]);
    return privateJson({ pending, occupiedToday, upcoming, bookableRooms,
      telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID && process.env.APP_BASE_URL),
      paymentsConfigured: activePaymentMethods > 0,
    });
  } catch (error) {
    console.error("Admin overview failed", safeErrorTag(error));
    return privateJson({ error: "Could not load overview" }, { status: 503 });
  }
}

function dateInLuanda(value: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Luanda", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(value);
  const get = (type: string) => parts.find(part => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function shiftDate(value: string, days: number) {
  const date = new Date(`${value}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
