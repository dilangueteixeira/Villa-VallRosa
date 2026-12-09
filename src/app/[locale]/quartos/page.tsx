import { H2, Section } from "@/components/ui/Layout";
import { PageHero } from "@/components/sections/PageHero";
import { BookingCta } from "@/components/sections/BookingCta";
import {
  RoomCards,
  TariffGrid,
} from "@/components/rooms/RoomsSections";
import { getPage, makeMetadata } from "@/i18n/dictionaries";
import { getPublicRooms } from "@/lib/rooms";
import { getPublicStayModes } from "@/lib/public-settings";

export const generateMetadata = makeMetadata("rooms");

export default async function Rooms({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale, t } = await getPage(params);
  const [rooms, stayModes] = await Promise.all([getPublicRooms(), getPublicStayModes()]);

  return (
    <>
      <PageHero locale={locale} backLabel={t.common.back} title={t.rooms.title} intro={t.rooms.intro} kicker={locale === "en" ? "Rooms & availability" : "Quartos & disponibilidade"} />

      <Section className="relative overflow-hidden">
        <div className="grid gap-5 border-b border-sand-deep pb-7 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="mb-3 font-meta text-[10px] uppercase tracking-[.2em] text-gold">{locale === "en" ? "Choose a room" : "Escolha um quarto"}</p>
            <H2>{locale === "en" ? "Room available to book" : "Quarto disponível"}</H2>
          </div>
          <p className="max-w-sm text-sm leading-6 text-stone">{t.rooms.notice}</p>
        </div>

        <RoomCards locale={locale} t={t} rooms={rooms} stayModes={stayModes} />
      </Section>

      <Section sand>
        <div className="max-w-2xl">
          <p className="mb-3 font-meta text-[10px] uppercase tracking-[.2em] text-gold">{locale === "en" ? "Stay lengths" : "Modalidades de estadia"}</p>
          <H2>
            {locale === "en" ? (
              <>
                Rates &amp;{" "}
                <em className="italic font-serif text-gold font-normal">
                  Stay Options
                </em>
              </>
            ) : (
              <>
                Tarifário &amp;{" "}
                <em className="italic font-serif text-gold font-normal">
                  Modalidades
                </em>
              </>
            )}
          </H2>
          <p className="mt-4 text-base leading-relaxed text-stone">{t.tariff.intro}</p>
        </div>
        <TariffGrid locale={locale} t={t} stayModes={stayModes} />
      </Section>

      <BookingCta locale={locale} t={t} />
    </>
  );
}
