import { getPage, makeMetadata } from "@/i18n/dictionaries";
import { VenuePage } from "@/components/sections/VenuePage";
import { SwimmingLessons } from "@/components/sections/SwimmingLessons";
import { poolPhotos } from "@/config/photos";
export const generateMetadata = makeMetadata("pool");

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await getPage(params);
  return <VenuePage venue={t.pool} locale={locale} t={t} photos={poolPhotos} composition="pool" kicker={locale === "en" ? "Pool & swimming lessons" : "Piscina & aulas de natação"} supplemental={<SwimmingLessons locale={locale} />} />;
}
