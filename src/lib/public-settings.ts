import "server-only";
import { cache } from "react";
import { site, type SiteDetails } from "@/config/site";
import { stayModes, type StayMode } from "@/config/tariff";
import { supabaseRest } from "@/lib/supabase-server";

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
};

type StayModeRow = { slug: string; price_kz: number | string; is_active: boolean };

export const getPublicSiteSettings = cache(async (): Promise<SiteDetails> => {
  try {
    const [row] = await supabaseRest<ResortSettingsRow[]>("resort_settings?select=address,plus_code,latitude,longitude,phone,phone_display,whatsapp,email,instagram_url,tiktok_url,facebook_url&id=eq.1&limit=1", {
      signal: AbortSignal.timeout(1800),
    });
    if (!row) return site;
    const social = [
      { name: "Instagram", url: row.instagram_url },
      { name: "TikTok", url: row.tiktok_url },
      { name: "Facebook", url: row.facebook_url },
    ].filter((item): item is { name: string; url: string } => Boolean(item.url));
    return {
      ...site,
      address: row.address,
      plusCode: row.plus_code,
      lat: Number(row.latitude),
      lng: Number(row.longitude),
      phone: row.phone,
      phoneDisplay: row.phone_display,
      whatsapp: row.whatsapp,
      email: row.email,
      social,
    };
  } catch {
    return site;
  }
});

export const getPublicStayModes = cache(async (): Promise<StayMode[]> => {
  try {
    const rows = await supabaseRest<StayModeRow[]>("stay_modes?select=slug,price_kz,is_active&is_active=eq.true", {
      signal: AbortSignal.timeout(1800),
    });
    const catalogue = new Map(stayModes.map((mode) => [mode.slug, mode]));
    return rows.flatMap((row) => {
      const base = catalogue.get(row.slug);
      if (!base || !row.is_active || !Number.isFinite(Number(row.price_kz))) return [];
      return [{ ...base, priceKz: Number(row.price_kz) }];
    }).sort((a, b) => a.priceKz - b.priceKz);
  } catch {
    return [...stayModes].sort((a, b) => a.priceKz - b.priceKz);
  }
});
