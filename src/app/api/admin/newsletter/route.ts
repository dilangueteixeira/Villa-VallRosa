import { requireAdmin } from "@/lib/admin-auth";
import { privateJson, rateLimitResponse, safeErrorTag } from "@/lib/request-security";
import { supabaseRest } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PAGE_SIZE = 1000;
const MAX_ROWS = 10000;

type SubscriberRow = {
  email: string;
  consented_at: string;
  consent_version: string;
  source: string;
};

function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  const limited = await rateLimitResponse(request, "admin-newsletter-export", 10, 60, admin.id);
  if (limited) return limited;

  try {
    const subscribers: SubscriberRow[] = [];
    for (let offset = 0; offset < MAX_ROWS; offset += PAGE_SIZE) {
      const page = await supabaseRest<SubscriberRow[]>(
        `newsletter_subscribers?select=email,consented_at,consent_version,source&status=eq.subscribed&consented_at=not.is.null&order=created_at.asc,id.asc&limit=${PAGE_SIZE}&offset=${offset}`,
      );
      subscribers.push(...page);
      if (page.length < PAGE_SIZE) break;
    }
    if (subscribers.length === MAX_ROWS) {
      return privateJson({ error: "A lista excede o limite de exportação. Divida a operação antes de exportar." }, { status: 413 });
    }

    const rows = [
      ["Email", "Data de consentimento (UTC)", "Versão do consentimento", "Origem"],
      ...subscribers.map((row) => [row.email, row.consented_at, row.consent_version, row.source]),
    ];
    const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="villa-valrosa-newsletter-subscritos.csv"',
        "Cache-Control": "private, no-store, max-age=0",
        Pragma: "no-cache",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Admin newsletter export failed", safeErrorTag(error));
    return privateJson({ error: "Não foi possível exportar a lista da newsletter." }, { status: 503 });
  }
}
