import Image from "next/image";
import Link from "next/link";
import { getPage, makeMetadata } from "@/i18n/dictionaries";
import { localePath } from "@/i18n/config";
import { Button } from "@/components/ui/Button";
import { H2, Section, Container } from "@/components/ui/Layout";
import { barPhotos, poolPhotos, restaurantPhotos } from "@/config/photos";
import { formatKz } from "@/lib/format";
import { getPublicStayModes } from "@/lib/public-settings";
import { PartnersSection } from "@/components/sections/PartnersSection";
import { NewsletterSignup } from "@/components/layout/NewsletterSignup";

export const generateMetadata = makeMetadata("home");

function ImageStory({
  href,
  src,
  alt,
  number,
  title,
  className = "",
}: {
  href: string;
  src: string;
  alt: string;
  number: string;
  title: string;
  className?: string;
}) {
  return (
    <Link href={href} className={`group block ${className}`}>
      <div className="relative aspect-[4/3] overflow-hidden bg-sand">
        <Image src={src} alt={alt} width={1200} height={900} sizes="(min-width: 768px) 55vw, 100vw" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.025]" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/65 via-transparent to-transparent" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-7">
          <div>
            <span className="font-meta text-[10px] uppercase tracking-[.2em] text-ivory/80">{number}</span>
            <h3 className="mt-1 font-serif text-3xl leading-none text-ivory sm:text-4xl">{title}</h3>
          </div>
          <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ivory/60 text-lg text-ivory transition-transform group-hover:translate-x-1">→</span>
        </div>
      </div>
    </Link>
  );
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await getPage(params);
  const stayModes = await getPublicStayModes();
  const h = t.home;
  const tf = t.tariff;
  const go = (path: string) => localePath(locale, path);
  const isPt = locale === "pt";
  const pool = poolPhotos[0];
  const restaurant = restaurantPhotos[4];
  const bar = barPhotos[2];

  return (
    <>
      <section className="relative flex min-h-[88svh] items-end overflow-hidden bg-ink sm:min-h-[94svh]">
        <Image src={pool.src} alt={pool.alt[locale]} fill priority sizes="100vw" className="scale-[1.02] object-cover object-center blur-[3px]" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-ink/15" aria-hidden="true" />
        <div className="relative z-10 mx-auto w-full max-w-[var(--content-max)] px-[var(--page-gutter)] pb-[clamp(3rem,9vh,7rem)] pt-32">
          <p className="font-meta text-[10px] uppercase tracking-[.24em] text-ivory/85">{h.kicker}</p>
          <h1 className="mt-5 max-w-4xl font-serif text-[clamp(3.5rem,9vw,8rem)] font-normal leading-[.85] tracking-tight text-ivory">
            {h.titleLead}<em className="mt-2 block font-normal italic text-ivory/85">{h.titleEm}</em>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-ivory/90 sm:text-lg">{h.intro}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button href={go("/reservas")} variant="brass">{h.heroCtaBook}</Button>
            <Button href={go("/quartos")} variant="glass">{t.common.viewRooms}</Button>
          </div>
        </div>
        <span className="absolute bottom-7 right-[var(--page-gutter)] hidden font-meta text-[10px] uppercase tracking-[.2em] text-ivory/70 sm:block">Luanda · Zango 2</span>
      </section>

      <Section>
        <div className="grid gap-8 md:grid-cols-12 md:gap-12">
          <div className="md:col-span-5">
            <p className="editorial-kicker text-gold">{h.welcomeBadge}</p>
            <H2 className="mt-5 max-w-xl">{h.welcomeTitle}</H2>
            <p className="editorial-kicker mt-5 text-stone">{h.welcomeSubtitle}</p>
          </div>
          <div className="md:col-span-6 md:col-start-7">
            <p className="max-w-2xl text-base leading-7 text-stone sm:text-lg sm:leading-8">{h.welcomeText}</p>
            <ul className="mt-8 divide-y divide-sand-deep border-y border-sand-deep sm:grid sm:grid-cols-2 sm:divide-y-0 sm:gap-x-8">
              {h.stats.map((fact) => <li key={fact.value} className="flex items-baseline justify-between gap-4 py-3 sm:border-b sm:border-sand-deep/70"><span className="font-serif text-xl text-brown">{fact.value}</span><span className="text-right text-xs text-stone">{fact.label}</span></li>)}
            </ul>
          </div>
        </div>
      </Section>

      <section className="bg-sand/45 py-[var(--section-space)]">
        <Container>
          <div className="mb-10 grid gap-5 sm:mb-14 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-7"><p className="editorial-kicker mb-4 text-gold">{h.spacesBadge}</p><H2>{h.spacesTitle}</H2></div>
            <p className="max-w-lg text-sm leading-6 text-stone sm:col-span-4 sm:col-start-9">{h.spacesSubtitle}</p>
          </div>

          <div className="grid items-start gap-8 md:grid-cols-12 md:gap-10">
            <div className="md:col-span-8">
              <ImageStory href={go("/piscina")} src={pool.src} alt={pool.alt[locale]} number="01" title={isPt ? "Piscina & Solário" : "Pool & Solarium"} />
              <p className="mt-4 max-w-2xl text-sm leading-6 text-stone sm:text-base">{h.spaces.pool.text}</p>
            </div>
            <div className="pt-0 md:col-span-4 md:pt-24">
              <ImageStory href={go("/bar")} src={bar.src} alt={bar.alt[locale]} number="02" title={isPt ? "Bar & Esplanada" : "Bar & Terrace"} />
              <p className="mt-4 text-sm leading-6 text-stone">{h.spaces.bar.text}</p>
            </div>
          </div>

          <div className="mt-12 grid items-center gap-8 border-t border-sand-deep pt-10 md:mt-16 md:grid-cols-12 md:gap-10">
            <div className="md:col-span-7">
              <ImageStory href={go("/restaurante")} src={restaurant.src} alt={restaurant.alt[locale]} number="03" title={isPt ? "Restaurante & Mesa" : "Restaurant & Table"} />
              <p className="mt-4 max-w-2xl text-sm leading-6 text-stone">{h.spaces.restaurant.text}</p>
            </div>
            <div className="md:col-span-4 md:col-start-9">
              <p className="editorial-kicker text-gold">04 · {h.spaces.rooms.tag}</p>
              <h3 className="mt-3 font-serif text-4xl leading-none text-brown">{isPt ? "Quartos" : "Rooms"}</h3>
              <p className="mt-4 text-sm leading-6 text-stone">{h.spaces.rooms.text}</p>
              <Link href={go("/quartos")} className="mt-5 inline-flex min-h-11 items-center border-b border-gold/50 font-meta text-[10px] font-medium uppercase tracking-[.18em] text-gold hover:text-brown">{h.spaces.rooms.cta} <span className="ml-3" aria-hidden="true">→</span></Link>
            </div>
          </div>
        </Container>
      </section>

      <section className="bg-palm py-[var(--section-space)] text-ivory">
        <Container>
          <div className="grid gap-10 md:grid-cols-12 md:gap-14">
            <div className="md:col-span-4">
              <p className="editorial-kicker text-champagne">{h.tariffBadge}</p>
              <h2 className="mt-5 font-serif text-[length:var(--type-section)] leading-[1.05] text-ivory">{isPt ? <>Tarifário &amp; <em className="font-normal italic text-champagne">estadias</em></> : <>Rates &amp; <em className="font-normal italic text-champagne">stays</em></>}</h2>
              <p className="mt-5 max-w-sm text-sm leading-6 text-ivory/75">{tf.intro}</p>
              <div className="mt-7 flex flex-wrap gap-3"><Button href={go("/reservas")} variant="brass">{t.common.book}</Button><Button href={go("/quartos")} variant="glass">{t.common.viewRooms}</Button></div>
            </div>
            <div className="md:col-span-7 md:col-start-6">
              <dl className="divide-y divide-ivory/20 border-y border-ivory/25">
                {stayModes.map((stay) => <div key={stay.slug} className="grid gap-2 py-5 sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-8"><div><dt className="font-serif text-2xl text-ivory sm:text-3xl">{stay.name[locale]}</dt><dd className="mt-1 text-sm text-ivory/70">{stay.anyTime ? `${tf.anyTime} · ${tf.twoHours}` : `${stay.checkIn} – ${stay.checkOut} ${tf.nextDay}`}{stay.includes && <span className="ml-2">· {stay.includes[locale]}</span>}</dd></div><dd className="font-serif text-2xl text-champagne sm:text-3xl">{formatKz(stay.priceKz, locale)}</dd></div>)}
              </dl>
              <p className="mt-4 text-xs leading-5 text-ivory/65">{h.tariffNotice}</p>
            </div>
          </div>
        </Container>
      </section>

      <PartnersSection locale={locale} t={t} withDivider={false} />
      <section className="bg-paper py-[var(--section-space)]">
        <Container>
          <NewsletterSignup locale={locale} copy={t.newsletter} source="home" />
        </Container>
      </section>
    </>
  );
}
