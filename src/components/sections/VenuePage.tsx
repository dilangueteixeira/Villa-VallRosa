import Image from "next/image";
import type { ReactNode } from "react";
import { Photo } from "@/components/ui/Photo";
import { Button } from "@/components/ui/Button";
import { Container, H2, Section } from "@/components/ui/Layout";
import { BookingCta } from "./BookingCta";
import { BackButton } from "@/components/layout/BackButton";
import type { Picture } from "@/config/photos";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/messages/pt";

type Venue = {
  title: string;
  intro: string;
  body: string;
  galleryTitle: string;
  infoTitle: string;
  rows: string[][];
  sections: { title: string; text: string }[];
};

type Composition = "pool" | "bar" | "restaurant";

// Each venue gets a composition suited to its photography and content:
// a full-width pool scene, a narrow bar portrait, and a wide restaurant image.
export function VenuePage({
  venue,
  locale,
  t,
  photos,
  illustrative = false,
  illustrativeNote,
  cta,
  secondaryCta,
  composition = "pool",
  kicker,
  supplemental,
}: {
  venue: Venue;
  locale: Locale;
  t: Dictionary;
  photos?: Picture[];
  illustrative?: boolean;
  illustrativeNote?: string;
  cta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  composition?: Composition;
  kicker?: string;
  supplemental?: ReactNode;
}) {
  const lead = photos?.[0];
  const rest = photos?.slice(1) ?? [];

  if (composition === "pool") {
    return (
      <>
        <header className="pt-20">
          <Container>
            <div className="relative isolate min-h-[28rem] overflow-hidden bg-palm md:min-h-[38rem]">
              {lead && <Image src={lead.src} alt={lead.alt[locale]} fill priority sizes="100vw" className="object-cover" />}
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/15 to-transparent" aria-hidden="true" />
              <BackButton locale={locale} label={t.common.back} overlay />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 md:p-14">
                {kicker && <p className="mb-4 font-meta text-[10px] uppercase tracking-[0.22em] text-ivory/80">{kicker}</p>}
                <h1 className="max-w-3xl font-serif text-[clamp(3.5rem,9vw,7.5rem)] leading-[.84] tracking-tight text-ivory">{venue.title}</h1>
                <p className="mt-5 max-w-xl text-sm leading-6 text-ivory/90 sm:text-base">{venue.intro}</p>
              </div>
              <span className="absolute right-5 top-5 font-meta text-[10px] uppercase tracking-[.2em] text-ivory/85 md:right-8 md:top-8">Luanda · Zango 2</span>
            </div>
          </Container>
        </header>
        <VenueStory venue={venue} locale={locale} t={t} rest={rest} illustrative={illustrative} illustrativeNote={illustrativeNote} cta={cta} secondaryCta={secondaryCta} supplemental={supplemental} />
      </>
    );
  }

  const imageOnLeft = composition === "bar";
  return (
    <>
      <header className="pt-24 pb-10 sm:pt-28 sm:pb-14">
        <Container>
          <BackButton locale={locale} label={t.common.back} />
          <div className="grid items-center gap-8 md:grid-cols-12 md:gap-12 lg:gap-16">
            <div className={`${imageOnLeft ? "md:order-2 md:col-span-7" : "md:col-span-5"} order-1`}>
              {kicker && <p className="mb-4 font-meta text-[10px] uppercase tracking-[0.22em] text-gold">{kicker}</p>}
              <h1 className="max-w-2xl font-serif text-[clamp(3.25rem,7.2vw,6.5rem)] leading-[.88] tracking-tight text-brown">{venue.title}</h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-stone sm:text-lg">{venue.intro}</p>
            </div>
            <div className={`${imageOnLeft ? "md:order-1 md:col-span-5" : "md:col-span-7"} order-2`}>
              <Photo src={lead?.src} alt={lead?.alt[locale]} label={t.common.photo} ratio={composition === "bar" ? "aspect-[4/3]" : "aspect-[5/4]"} priority sizes="(min-width: 768px) 58vw, 100vw" />
            </div>
          </div>
        </Container>
      </header>
      <VenueStory venue={venue} locale={locale} t={t} rest={rest} illustrative={illustrative} illustrativeNote={illustrativeNote} cta={cta} secondaryCta={secondaryCta} supplemental={supplemental} />
    </>
  );
}

function VenueStory({
  venue,
  locale,
  t,
  rest,
  illustrative,
  illustrativeNote,
  cta,
  secondaryCta,
  supplemental,
}: {
  venue: Venue;
  locale: Locale;
  t: Dictionary;
  rest: Picture[];
  illustrative: boolean;
  illustrativeNote?: string;
  cta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  supplemental?: ReactNode;
}) {
  return (
    <>
      <Section className="pt-14 sm:pt-16">
        <div className="grid gap-10 md:grid-cols-12 md:gap-14">
          <div className="md:col-span-4">
            <p className="mb-4 font-meta text-[10px] uppercase tracking-[0.22em] text-gold">{venue.infoTitle}</p>
            <H2 size="small">{venue.title}</H2>
            <dl className="mt-7 divide-y divide-sand-deep border-y border-sand-deep">
              {venue.rows.map(([label, value]) => <div key={label} className="flex justify-between gap-5 py-4"><dt className="text-sm text-stone">{label}</dt><dd className="text-right text-sm font-medium text-ink">{value}</dd></div>)}
            </dl>
            {(cta || secondaryCta) && <div className="mt-7 flex flex-col gap-3">{cta && <Button href={cta.href}>{cta.label}</Button>}{secondaryCta && <Button href={secondaryCta.href} variant="outline">{secondaryCta.label}</Button>}</div>}
          </div>
          <div className="md:col-span-7 md:col-start-6">
            <p className="max-w-3xl font-serif text-3xl leading-[1.12] text-brown sm:text-4xl">{venue.body}</p>
            <div className="mt-10 divide-y divide-sand-deep border-y border-sand-deep">
              {venue.sections.map((section, index) => <article key={section.title} className="grid gap-3 py-6 sm:grid-cols-[3rem_1fr] sm:gap-5"><span className="font-meta text-[10px] tracking-[.18em] text-brass">0{index + 1}</span><div><h3 className="font-serif text-2xl text-brown">{section.title}</h3><p className="mt-2 max-w-2xl text-sm leading-6 text-stone sm:text-base sm:leading-7">{section.text}</p></div></article>)}
            </div>
          </div>
        </div>
      </Section>
      {rest.length > 0 && <Section sand>
        <div className="mb-8 flex items-end justify-between gap-6"><H2>{venue.galleryTitle}</H2><span className="hidden font-meta text-[10px] uppercase tracking-[.18em] text-stone sm:block">{String(rest.length).padStart(2, "0")} {locale === "pt" ? "fotografias" : "photographs"}</span></div>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 md:gap-5">
          {rest.map((picture, index) => <figure key={picture.src} className={`${index === 0 ? "sm:col-span-2 md:col-span-2" : ""}`}><Photo src={picture.src} alt={picture.alt[locale]} label="" aspect={picture.w / picture.h} sizes="(min-width: 768px) 33vw, 100vw" /></figure>)}
        </div>
        {illustrative && <p className="mt-5 max-w-2xl text-xs leading-5 text-stone">{illustrativeNote ?? t.common.illustrative}</p>}
      </Section>}
      {supplemental}
      <BookingCta locale={locale} t={t} />
    </>
  );
}
