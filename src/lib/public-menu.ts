import "server-only";
import { cache } from "react";
import { menuSections } from "@/config/menu";
import { parseMenuSections } from "@/lib/menu-catalog";
import { supabaseRest } from "@/lib/supabase-server";

export const getPublicMenu = cache(async () => {
  try {
    const [row] = await supabaseRest<{ content: unknown }[]>("menu_catalog?select=content&id=eq.1&limit=1", {
      signal: AbortSignal.timeout(1800),
    });
    return parseMenuSections(row?.content) ?? menuSections;
  } catch {
    return menuSections;
  }
});
