import { getPage, makeMetadata } from "@/i18n/dictionaries";
import { BarExperience } from "@/components/sections/BarExperience";
import { getPublicSiteSettings } from "@/lib/public-settings";
import { localePath } from "@/i18n/config";
export const generateMetadata = makeMetadata("bar");

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await getPage(params);
  const site = await getPublicSiteSettings();
  const cta = { label: t.common.whatsappInfo, href: `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(t.bar.infoMessage)}` };
  return <BarExperience locale={locale} t={t} cta={cta} secondaryCta={{ label: t.common.viewDrinks, href: localePath(locale, "/cardapio#bar") }} />;
}
