import { isReadOnlyAdminBypass, requireAdmin } from "@/lib/admin-auth";
import { isSameOrigin, privateJson, rateLimitResponse, readJsonBody, safeErrorTag } from "@/lib/request-security";
import { supabaseRest, supabaseRpc } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

type ResortSettingsRow = {
  address: string;
  plus_code: string;
  latitude: number | string;
  longitude: number | string;
  phone: string;
  phone_display: string;
  whatsapp: string;
  email: string;
  instagram_url: string | null;
  tiktok_url: string | null;
  facebook_url: string | null;
  updated_at: string;
};

type StayModeRow = { slug: string; name: string; price_kz: number; is_active: boolean; updated_at: string };

function presentSettings(row: ResortSettingsRow) {
  return {
    address: row.address,
    plusCode: row.plus_code,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    phone: row.phone,
    phoneDisplay: row.phone_display,
    whatsapp: row.whatsapp,
    email: row.email,
    social: {
      instagram: row.instagram_url ?? "",
      tiktok: row.tiktok_url ?? "",
      facebook: row.facebook_url ?? "",
    },
    updatedAt: row.updated_at,
  };
}

function presentMode(row: StayModeRow) {
  return { slug: row.slug, name: row.name, priceKz: Number(row.price_kz), isActive: row.is_active, updatedAt: row.updated_at };
}

function validHttpsUrl(value: unknown): boolean {
  if (value === null || value === "") return true;
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.length > 0 && value.length <= 2048;
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  const limited = await rateLimitResponse(request, "admin-settings-read", 60, 60, admin.id);
  if (limited) return limited;
  try {
    const [settings, modes] = await Promise.all([
      supabaseRest<ResortSettingsRow[]>("resort_settings?select=*&id=eq.1&limit=1"),
      supabaseRest<StayModeRow[]>("stay_modes?select=slug,name,price_kz,is_active,updated_at&order=price_kz.asc"),
    ]);
    if (!settings[0]) return privateJson({ error: "Configuração do resort em falta. Aplique a migration do painel de configurações." }, { status: 503 });
    const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.SMTP_FROM);
    return privateJson({
      settings: presentSettings(settings[0]),
      stayModes: modes.map(presentMode),
      integrations: {
        telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID && process.env.APP_BASE_URL),
        emailConfigured: smtpConfigured,
      },
    });
  } catch (error) {
    console.error("Admin settings read failed", safeErrorTag(error));
    return privateJson({ error: "Não foi possível carregar as configurações. Confirme se a migration foi aplicada no Supabase." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return privateJson({ error: "Origem de pedido inválida." }, { status: 403 });
  const admin = await requireAdmin(request);
  if (!admin) return privateJson({ error: "Acesso de administrador necessário." }, { status: 401 });
  if (isReadOnlyAdminBypass(admin)) return privateJson({ error: "O acesso local sem autenticação está em modo de leitura." }, { status: 403 });
  if (!admin.email) return privateJson({ error: "A conta administradora precisa de um email para registar a autoria." }, { status: 403 });
  const limited = await rateLimitResponse(request, "admin-settings-write", 30, 60, admin.id);
  if (limited) return limited;
  const parsed = await readJsonBody<Record<string, unknown>>(request, 12 * 1024);
  if ("response" in parsed) return privateJson(await parsed.response.json(), { status: parsed.response.status });

  const body = parsed.data;
  if (body.section === "site") {
    const settings = body.settings && typeof body.settings === "object" && !Array.isArray(body.settings)
      ? body.settings as Record<string, unknown>
      : {};
    const address = typeof settings.address === "string" ? settings.address.trim() : "";
    const plusCode = typeof settings.plusCode === "string" ? settings.plusCode.trim() : "";
    const phone = typeof settings.phone === "string" ? settings.phone.trim() : "";
    const phoneDisplay = typeof settings.phoneDisplay === "string" ? settings.phoneDisplay.trim() : "";
    const whatsapp = typeof settings.whatsapp === "string" ? settings.whatsapp.trim() : "";
    const email = typeof settings.email === "string" ? settings.email.trim().toLowerCase() : "";
    const latitude = Number(settings.latitude);
    const longitude = Number(settings.longitude);
    const social = settings.social && typeof settings.social === "object" && !Array.isArray(settings.social)
      ? settings.social as Record<string, unknown>
      : {};
    const instagram = social.instagram === "" ? null : social.instagram;
    const tiktok = social.tiktok === "" ? null : social.tiktok;
    const facebook = social.facebook === "" ? null : social.facebook;
    if (address.length < 4 || address.length > 240 || plusCode.length < 2 || plusCode.length > 32
      || !Number.isFinite(latitude) || latitude < -90 || latitude > 90
      || !Number.isFinite(longitude) || longitude < -180 || longitude > 180
      || !/^\+?[0-9 ()-]{8,32}$/.test(phone) || !/^\+?[0-9 ()-]{8,40}$/.test(phoneDisplay)
      || !/^\d{8,20}$/.test(whatsapp) || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || !validHttpsUrl(instagram) || !validHttpsUrl(tiktok) || !validHttpsUrl(facebook)) {
      return privateJson({ error: "Revise os contactos, coordenadas e ligações públicas." }, { status: 400 });
    }
    try {
      const row = await supabaseRpc<ResortSettingsRow>("admin_update_resort_settings", {
        p_address: address, p_plus_code: plusCode, p_latitude: latitude, p_longitude: longitude,
        p_phone: phone, p_phone_display: phoneDisplay, p_whatsapp: whatsapp, p_email: email,
        p_instagram_url: instagram, p_tiktok_url: tiktok, p_facebook_url: facebook,
        p_actor_id: admin.id, p_actor_email: admin.email, p_actor_role: admin.role,
      });
      return privateJson({ settings: presentSettings(row) });
    } catch (error) {
      const code = (error as Error & { code?: string }).code;
      console.error("Admin resort settings update failed", safeErrorTag(error));
      return privateJson({ error: code === "22023" ? "Revise os dados das configurações." : "Não foi possível guardar os dados do resort." }, { status: code === "22023" ? 400 : 503 });
    }
  }

  if (body.section === "stayMode") {
    const slug = typeof body.slug === "string" ? body.slug : "";
    const priceKz = Number(body.priceKz);
    if (!(slug === "2h" || slug === "noturna" || slug === "24h") || !Number.isSafeInteger(priceKz) || priceKz < 1 || priceKz > 1_000_000_000 || typeof body.isActive !== "boolean") {
      return privateJson({ error: "Revise o preço e a modalidade." }, { status: 400 });
    }
    try {
      const row = await supabaseRpc<StayModeRow>("admin_update_stay_mode", {
        p_slug: slug, p_price_kz: priceKz, p_is_active: body.isActive,
        p_actor_id: admin.id, p_actor_email: admin.email, p_actor_role: admin.role,
      });
      return privateJson({ stayMode: presentMode(row) });
    } catch (error) {
      const code = (error as Error & { code?: string }).code;
      console.error("Admin stay mode update failed", safeErrorTag(error));
      const errorMessage = code === "22023" ? "Mantenha pelo menos uma modalidade ativa e indique um preço válido." : "Não foi possível guardar a modalidade.";
      return privateJson({ error: errorMessage }, { status: code === "22023" ? 400 : 503 });
    }
  }

  return privateJson({ error: "Secção de configuração inválida." }, { status: 400 });
}
