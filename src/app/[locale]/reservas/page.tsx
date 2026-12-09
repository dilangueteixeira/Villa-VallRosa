import { getPage, makeMetadata } from "@/i18n/dictionaries";
import { Section } from "@/components/ui/Layout";
import { PageHero } from "@/components/sections/PageHero";
import { ReservationRequestForm } from "@/components/booking/ReservationRequestForm";
import { getPublicRooms } from "@/lib/rooms";
import { getPublicStayModes } from "@/lib/public-settings";
import Image from "next/image";
export const generateMetadata = makeMetadata("booking");

export default async function Booking({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ room?: string }> }) {
  const { locale, t } = await getPage(params);
  const [{ room }, rooms, stayModes] = await Promise.all([searchParams, getPublicRooms(), getPublicStayModes()]);
  const modelRoom = rooms.find(item => item.id === room && item.is_bookable && item.operational_status === "operational")
    ?? rooms.find(item => item.is_bookable && item.operational_status === "operational");
  return (
    <>
      <PageHero
        locale={locale}
        backLabel={t.common.back}
        title={t.booking.title}
        intro={t.booking.intro}
        kicker={locale === "en" ? "Reservations" : "Estadias & Disponibilidade"}
      />
      <Section
        className="relative overflow-hidden bg-paper"
      >
        <div className="grid gap-8 lg:grid-cols-[minmax(12rem,.7fr)_minmax(0,2fr)] lg:gap-14">
          <aside className="border-t border-brass pt-5 lg:sticky lg:top-8 lg:h-fit">
            <p className="font-meta text-[11px] uppercase tracking-[0.22em] text-gold">01 / {locale === "en" ? "Plan your stay" : "Planeie a estadia"}</p>
            <p className="mt-4 max-w-xs font-serif text-2xl leading-snug text-brown">{locale === "en" ? "Choose the stay type and dates for your visit." : "Escolha a modalidade e as datas da sua visita."}</p>
            <p className="mt-4 max-w-xs text-sm leading-6 text-stone">{locale === "en" ? "Your request is reviewed by our team before confirmation." : "O seu pedido é analisado pela equipa antes da confirmação."}</p>
          </aside>
          <div className="min-w-0 space-y-8">
            <article className="grid overflow-hidden border border-sand-deep/80 bg-ivory sm:grid-cols-[minmax(220px,.9fr)_1fr]">
              <div className="relative min-h-64 bg-sand/40 sm:min-h-80">
                <Image
                  src="/quarto/quarto-1.jpg"
                  alt={locale === "en" ? "Model suite with a double bed" : "Quarto modelo com cama de casal"}
                  fill
                  priority
                  sizes="(min-width: 640px) 38vw, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-col justify-center p-6 sm:p-8">
                <p className="font-meta text-[11px] uppercase tracking-[0.2em] text-gold">{locale === "en" ? "Model suite" : "Suíte modelo"}</p>
                <h2 className="mt-3 font-serif text-3xl text-brown">{locale === "en" ? "Room details" : "Informações do quarto"}</h2>
                <p className="mt-3 text-sm leading-relaxed text-stone">{modelRoom?.description?.trim() || (locale === "en" ? "A double bed, private bathroom and Wi-Fi for your stay." : "Cama de casal, casa de banho privativa e Wi-Fi para a sua estadia.")}</p>
                <ul className="mt-6 divide-y divide-sand-deep/70 border-y border-sand-deep/70 text-sm text-ink">
                  <li className="py-3">Wi-Fi</li>
                  <li className="py-3">{locale === "en" ? "Private bathroom" : "Casa de banho privativa"}</li>
                  <li className="py-3">{locale === "en" ? "Double bed" : "Cama de casal"}</li>
                </ul>
              </div>
            </article>
            <ReservationRequestForm locale={locale} rooms={rooms} stayModes={stayModes} initialRoomId={room} />
          </div>
        </div>
      </Section>
    </>
  );
}
