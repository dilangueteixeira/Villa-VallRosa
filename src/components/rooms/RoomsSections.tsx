import type { RoomCatalogItem, StayMode } from "@/config/tariff";
import { roomLabel, roomPhoto } from "@/lib/room-display";
import { formatKz, fill } from "@/lib/format";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/messages/pt";
import Link from "next/link";
import Image from "next/image";

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between gap-4 py-3">
    <dt className="text-stone font-meta text-xs uppercase tracking-wider">{label}</dt>
    <dd className="text-right text-ink font-sans text-sm font-medium">{value}</dd>
  </div>
);

export function TariffGrid({ locale, t, stayModes }: { locale: Locale; t: Dictionary; stayModes: StayMode[] }) {
  const tf = t.tariff;
  const orderedModes = [...stayModes].sort((a, b) => a.priceKz - b.priceKz);
  return (
    <div className="mt-10 divide-y divide-sand-deep border-y border-sand-deep">
      {orderedModes.map((m) => (
        <article
          key={m.slug}
          className="group grid gap-5 py-6 transition-colors md:grid-cols-[minmax(10rem,1fr)_minmax(16rem,2fr)_auto] md:items-center md:gap-10 md:py-8"
        >
          <h3 className="font-serif text-2xl text-brown font-medium transition-colors duration-200 group-hover:text-gold sm:text-3xl">
            {m.name[locale]}
          </h3>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            {m.anyTime ? (
              <>
                <Row label={tf.checkIn} value={tf.anyTime} />
                <Row label={tf.duration} value={tf.twoHours} />
              </>
            ) : (
              <>
                <Row label={tf.checkIn} value={m.checkIn ?? ""} />
                <Row label={tf.checkOut} value={`${m.checkOut} ${tf.nextDay}`} />
              </>
            )}
            {m.includes && (
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-stone font-meta text-xs uppercase tracking-wider">{tf.includes}</dt>
                <dd className="text-right">
                  <span className="inline-flex items-center rounded-full bg-palm-faint border border-palm/20 px-2.5 py-0.5 text-xs text-palm-soft font-meta font-medium">
                    {m.includes[locale]}
                  </span>
                </dd>
              </div>
            )}
          </dl>
          <div className="md:text-right"><p className="font-serif text-3xl font-medium tracking-tight text-gold sm:text-4xl">{formatKz(m.priceKz, locale)}</p><p className="mt-1 text-xs text-stone font-meta">{tf.perRoom}</p></div>
        </article>
      ))}
    </div>
  );
}

export function RoomCards({ locale, t, rooms, stayModes }: { locale: Locale; t: Dictionary; rooms: RoomCatalogItem[]; stayModes: StayMode[] }) {
  const active = rooms.filter((room) => room.is_bookable && room.operational_status === "operational").slice(0, 1);
  const mode = stayModes.find((item) => item.slug === "noturna") ?? stayModes[0];
  const modelFeatures = locale === "pt"
    ? ["Wi-Fi", "Casa de banho privativa", "Cama de casal"]
    : ["Wi-Fi", "Private bathroom", "Double bed"];
  const labels = locale === "pt"
    ? { ready: "Disponível para reserva", preparation: "Em preparação", neutral: "Informação a confirmar", empty: "Sem descrição disponível.", select: "Reservar", unavailable: "Indisponível para reserva", heading: "Quartos em preparação" }
    : { ready: "Available to book", preparation: "In preparation", neutral: "Details to be confirmed", empty: "No description available.", select: "Book this room", unavailable: "Unavailable to book", heading: "Rooms in preparation" };
  const renderRoom = (room: RoomCatalogItem, canBook: boolean) => (
    <article key={room.id} className={`grid gap-0 border-t border-sand-deep py-6 sm:grid-cols-[minmax(220px,34%)_1fr] sm:gap-8 sm:py-8 ${canBook ? "" : "opacity-75"}`}>
      <div aria-label={locale === "pt" ? "Espaço reservado para fotografia do quarto" : "Room photo placeholder"} className="relative flex aspect-[5/3] min-h-44 items-center justify-center bg-sand/35 p-5 sm:aspect-[4/3] sm:min-h-full">
        {canBook && room === active[0] && roomPhoto(room) ? <Image src={roomPhoto(room)!} alt={locale === "pt" ? "Suíte modelo do resort" : "Resort model suite"} fill unoptimized sizes="(min-width: 640px) 34vw, 100vw" className="object-cover" /> : <div className="flex h-full min-h-40 w-full items-center justify-center border border-dashed border-sand-deep bg-paper/50 text-center font-meta text-xs uppercase tracking-wider text-stone">{locale === "pt" ? "Fotografia por fornecer" : "Photo to be provided"}</div>}
      </div>
      <div className="flex flex-col py-5 sm:py-1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h3 className="font-serif text-2xl font-medium text-brown sm:text-3xl">{roomLabel(room.name, locale)}</h3>
          <span className={`border-l-2 px-3 py-1 text-xs font-meta ${canBook ? "border-palm text-palm-soft" : "border-sand-deep text-stone"}`}>
            {canBook ? labels.ready : room.operational_status === "in_preparation" ? labels.preparation : labels.unavailable}
          </span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-stone">{room.description?.trim() || labels.empty}</p>
        {(canBook || room.capacity || room.amenities.length > 0) && (
          <ul className="mt-4 flex flex-wrap gap-2 text-xs text-stone font-meta">
            {room.capacity && <li className="rounded-full border border-sand-deep px-3 py-1">{fill(t.rooms.capacityValue, { n: room.capacity })}</li>}
            {[...new Map([...(canBook ? modelFeatures : []), ...room.amenities].map((amenity) => [amenity.trim().toLocaleLowerCase(), amenity] as const)).values()].map((amenity) => <li key={amenity} className="rounded-full border border-sand-deep px-3 py-1">{amenity}</li>)}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t border-sand-deep/60 pt-5 mt-6">
          {mode && <div><p className="font-meta text-xs uppercase tracking-wider text-stone">{mode.name[locale]}</p><p className="mt-1 font-serif text-2xl text-gold">{formatKz(mode.priceKz, locale)} <span className="font-sans text-xs text-stone">/ {locale === "pt" ? "quarto" : "room"}</span></p></div>}
          {canBook ? <Link href={`/${locale}/reservas?room=${encodeURIComponent(room.id)}`} className="inline-flex min-h-11 items-center justify-center rounded-xs bg-ink px-5 text-xs font-meta font-medium uppercase tracking-wider text-ivory transition hover:bg-palm">{labels.select}</Link> : <span className="text-xs font-meta text-stone">{labels.unavailable}</span>}
        </div>
      </div>
    </article>
  );
  return (
    <div className="mt-8 space-y-5">{active.map((room) => renderRoom(room, true))}</div>
  );
}
