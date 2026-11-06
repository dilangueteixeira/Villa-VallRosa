import { getPage, makeMetadata } from "@/i18n/dictionaries";
import { VenuePage } from "@/components/sections/VenuePage";
import { site } from "@/config/site";
import { localePath } from "@/i18n/config";
import { barPhotos } from "@/config/photos";
export const generateMetadata = makeMetadata("bar");

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await getPage(params);
  const cta = { label: t.common.whatsappInfo, href: `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(t.bar.infoMessage)}` };
  return <VenuePage venue={t.bar} locale={locale} t={t} photos={barPhotos} composition="bar" kicker={locale === "en" ? "Drinks & terrace" : "Bebidas & esplanada"} cta={cta} secondaryCta={{ label: t.common.viewDrinks, href: localePath(locale, "/cardapio#bar") }} />;
}
