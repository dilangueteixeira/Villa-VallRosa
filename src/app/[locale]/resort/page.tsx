import { getPage, makeMetadata } from "@/i18n/dictionaries";
import { Photo } from "@/components/ui/Photo";
import { Container, H2, Section } from "@/components/ui/Layout";
import { BookingCta } from "@/components/sections/BookingCta";
import { BackButton } from "@/components/layout/BackButton";
import { poolPhotos } from "@/config/photos";
import { getPublicSiteSettings } from "@/lib/public-settings";

export const generateMetadata = makeMetadata("resort");

export default async function Resort({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await getPage(params);
  const site = await getPublicSiteSettings();
  const resort = t.resort;
  const scene = poolPhotos[3];

  return (
    <>
      <header className="pb-10 pt-24 sm:pb-14">
        <Container>
          <BackButton locale={locale} label={t.common.back} />
          <div className="grid items-end gap-8 md:grid-cols-12 md:gap-12">
            <div className="pb-2 md:col-span-5">
              <p className="editorial-kicker mb-4 text-gold">{locale === "en" ? "Villa ValRosa · Luanda" : "Villa ValRosa · Luanda"}</p>
              <h1 className="font-serif text-[clamp(3.5rem,7.5vw,7rem)] leading-[.86] tracking-tight text-brown">{resort.title}</h1>
              <p className="mt-5 max-w-md text-base leading-7 text-stone">{resort.intro}</p>
            </div>
            <div className="md:col-span-7">
              <Photo src={scene.src} alt={scene.alt[locale]} label={t.common.photo} ratio="aspect-[16/10]" priority sizes="(min-width: 768px) 60vw, 100vw" />
            </div>
          </div>
        </Container>
      </header>

      <Section sand>
        <div className="grid gap-10 md:grid-cols-12 md:gap-14">
          {resort.sections.map((section, index) => <article key={section.title} className={`${index === 0 ? "md:col-span-5" : "md:col-span-5 md:col-start-8 md:pt-24"}`}>
            <p className="mb-4 font-meta text-[10px] uppercase tracking-[.2em] text-gold">0{index + 1} · {locale === "en" ? "The resort" : "O resort"}</p>
            <h2 className="max-w-lg font-serif text-4xl leading-[1.02] text-brown sm:text-5xl">{section.title}</h2>
            <p className="mt-5 max-w-xl text-base leading-7 text-stone">{section.text}</p>
          </article>)}
        </div>
      </Section>

      <Section>
        <div className="grid gap-12 md:grid-cols-12 md:gap-14">
          <div className="md:col-span-4">
            <p className="editorial-kicker mb-4 text-gold">{locale === "en" ? "Visit" : "A visita"}</p>
            <H2>{resort.locationTitle}</H2>
            <p className="mt-5 leading-7 text-stone">{resort.locationText}</p>
            <p className="mt-5 font-serif text-2xl text-brown">{site.address}</p>
          </div>
          <div className="md:col-span-6 md:col-start-7">
            <H2>{resort.featuresTitle}</H2>
            <ul className="mt-6 divide-y divide-sand-deep border-y border-sand-deep">
              {resort.features.map((feature, index) => <li key={feature} className="grid grid-cols-[2.5rem_1fr] py-4 text-base sm:text-lg"><span className="font-meta text-[10px] tracking-widest text-brass">0{index + 1}</span>{feature}</li>)}
            </ul>
          </div>
        </div>
      </Section>
      <BookingCta locale={locale} t={t} />
    </>
  );
}
