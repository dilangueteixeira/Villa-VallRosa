import { getPage, makeMetadata } from "@/i18n/dictionaries";
import { VenuePage } from "@/components/sections/VenuePage";
import { restaurantPhotos } from "@/config/photos";
import { getPublicSiteSettings } from "@/lib/public-settings";
import { localePath } from "@/i18n/config";
export const generateMetadata = makeMetadata("restaurant");

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await getPage(params);
  const site = await getPublicSiteSettings();
  const r = t.restaurant;
  const cta = { label: r.reserveLabel, href: `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(r.reserveMessage)}` };
  return <VenuePage venue={r} locale={locale} t={t} photos={restaurantPhotos} composition="restaurant" kicker={locale === "en" ? "Cuisine & dining" : "Cozinha & restauração"} illustrative cta={cta} secondaryCta={{ label: t.common.viewMenu, href: localePath(locale, "/cardapio#restaurante") }} />;
}
