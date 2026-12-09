import Image from "next/image";
import { BarFilm } from "@/components/sections/BarFilm";
import { BookingCta } from "@/components/sections/BookingCta";
import { Button } from "@/components/ui/Button";
import { Container, H2, Section } from "@/components/ui/Layout";
import { BackButton } from "@/components/layout/BackButton";
import { barPhotos } from "@/config/photos";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/messages/pt";

export function BarExperience({
  locale,
  t,
  cta,
  secondaryCta,
}: {
  locale: Locale;
  t: Dictionary;
  cta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
}) {
  const venue = t.bar;
  const gallery = [barPhotos[5], barPhotos[0], barPhotos[1], barPhotos[4], barPhotos[2], barPhotos[3]];

  return (
    <>
      <header className="overflow-hidden bg-ivory pb-14 pt-24 sm:pb-20 sm:pt-28">
        <Container>
          <BackButton locale={locale} label={t.common.back} />
          <div className="grid items-center gap-9 md:grid-cols-12 md:gap-12 lg:gap-16">
            <div className="bar-reveal order-1 mx-auto w-full max-w-[19rem] md:col-span-5 md:max-w-[25rem]">
              <div className="relative aspect-[9/16] overflow-hidden border border-sand-deep bg-ink shadow-xl shadow-brown/10">
                <BarFilm locale={locale} />
              </div>
              <p className="mt-3 flex items-center justify-between font-meta text-[9px] uppercase tracking-[.17em] text-stone">
                <span>{locale === "pt" ? "Bar & esplanada" : "Bar & terrace"}</span>
                <span>{locale === "pt" ? "Som desligado" : "Sound off"}</span>
              </p>
            </div>

            <div className="bar-reveal bar-reveal-delay order-2 md:col-span-7">
              <div className="mb-5 flex items-center gap-4">
                <span className="h-px w-9 bg-brass" aria-hidden="true" />
                <p className="font-meta text-[10px] uppercase tracking-[.24em] text-gold">
                  {locale === "pt" ? "Bebidas · esplanada · pôr do sol" : "Drinks · terrace · sunset"}
                </p>
              </div>
              <h1 className="max-w-xl font-serif text-[clamp(3.75rem,8vw,7.5rem)] leading-[.83] tracking-tight text-brown">
                {venue.title}<span className="text-brass">.</span>
              </h1>
              <p className="mt-7 max-w-xl font-serif text-2xl leading-snug text-ink sm:text-[1.8rem]">
                {venue.intro}
              </p>
              <p className="mt-4 max-w-lg text-sm leading-7 text-stone sm:text-base sm:leading-8">
                {venue.body}
              </p>

              <dl className="mt-8 grid max-w-xl grid-cols-2 border-y border-sand-deep py-4">
                {venue.rows.map(([label, value]) => (
                  <div key={label} className="pr-4 first:border-r first:border-sand-deep sm:pr-6">
                    <dt className="font-meta text-[9px] uppercase tracking-[.16em] text-stone">{label}</dt>
                    <dd className="mt-2 text-sm font-medium text-ink">{value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Button href={cta.href}>{cta.label}</Button>
                <Button href={secondaryCta.href} variant="outline">{secondaryCta.label}</Button>
              </div>
            </div>
          </div>
        </Container>
      </header>

      <Section sand className="overflow-hidden">
        <div className="mb-9 grid gap-5 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <p className="mb-3 font-meta text-[10px] uppercase tracking-[.22em] text-gold">
              {locale === "pt" ? "À beira da piscina" : "By the pool"}
            </p>
            <H2>{venue.galleryTitle}</H2>
          </div>
          <p className="max-w-sm text-sm leading-6 text-stone md:col-span-4 md:col-start-9">
            {locale === "pt" ? "O balcão, as bebidas e a esplanada reunidos numa galeria do espaço." : "The bar, drinks and terrace in a gallery of the space."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-12 md:gap-5">
          {gallery.map((picture, index) => {
            const layout = [
              "col-span-2 aspect-[4/3] md:col-span-7 md:row-span-2 md:aspect-[1.12/1]",
              "aspect-[4/5] md:col-span-5 md:aspect-[1.3/1]",
              "aspect-[4/5] md:col-span-3 md:aspect-[.85/1]",
              "aspect-[4/5] md:col-span-4 md:aspect-[1/1]",
              "aspect-[4/5] md:col-span-4 md:aspect-[1/1]",
              "aspect-[4/5] md:col-span-5 md:aspect-[1.3/1]",
            ][index];
            return (
              <figure key={picture.src} className={`bar-reveal group relative overflow-hidden bg-sand ${layout}`}>
                <Image
                  src={picture.src}
                  alt={picture.alt[locale]}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/45 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-100" aria-hidden="true" />
                {picture.caption?.[locale] && (
                  <figcaption className="absolute inset-x-0 bottom-0 p-4 font-meta text-[9px] uppercase tracking-[.15em] text-white sm:p-5">
                    {picture.caption[locale]}
                  </figcaption>
                )}
              </figure>
            );
          })}
        </div>
      </Section>

      {venue.sections.length > 0 && (
        <Section>
          <div className="grid gap-10 md:grid-cols-12 md:gap-14">
            <div className="md:col-span-4">
              <p className="mb-4 font-meta text-[10px] uppercase tracking-[.22em] text-gold">{venue.infoTitle}</p>
              <p className="font-serif text-3xl leading-tight text-brown sm:text-4xl">
                {locale === "pt" ? "Um lugar para ficar mais um pouco." : "A place to linger a little longer."}
              </p>
            </div>
            <div className="md:col-span-7 md:col-start-6">
              <div className="divide-y divide-sand-deep border-y border-sand-deep">
                {venue.sections.map((section, index) => (
                  <article key={section.title} className="grid gap-3 py-6 sm:grid-cols-[3rem_1fr] sm:gap-5">
                    <span className="font-meta text-[10px] tracking-[.18em] text-brass">0{index + 1}</span>
                    <div>
                      <h2 className="font-serif text-2xl text-brown">{section.title}</h2>
                      <p className="mt-2 max-w-2xl text-sm leading-6 text-stone sm:text-base sm:leading-7">{section.text}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </Section>
      )}
      <BookingCta locale={locale} t={t} />
    </>
  );
}
