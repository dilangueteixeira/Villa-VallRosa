import "server-only";
import type { RoomCatalogItem } from "@/config/tariff";

export async function getPublicRooms(): Promise<RoomCatalogItem[]> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  try {
    const response = await fetch(
      `${url.replace(/\/$/, "")}/rest/v1/rooms?select=id,name,description,capacity,amenities,photos,operational_status,is_published,is_bookable&is_published=eq.true&order=created_at.asc`,
      { headers: { apikey: key }, cache: "no-store" },
    );
    if (!response.ok) return [];
    return (await response.json()) as RoomCatalogItem[];
  } catch {
    return [];
  }
}
