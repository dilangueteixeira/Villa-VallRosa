import { getPage, makeMetadata } from "@/i18n/dictionaries";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Layout";
import { PageHero } from "@/components/sections/PageHero";
import { getPublicSiteSettings } from "@/lib/public-settings";

export const generateMetadata = makeMetadata("contact");

export default async function Contact({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale, t } = await getPage(params);
  const site = await getPublicSiteSettings();
  const c = t.contact;
  const link = "hover:text-gold transition-colors duration-200 font-sans";

  const rows: [string, React.ReactNode][] = [
    [c.labels.address, site.address],
    [c.labels.plusCode, site.plusCode],
    [c.labels.reception, c.receptionHours],
    [
      c.labels.phone,
      <a key="p" href={`tel:${site.phone}`} className={link}>
        {site.phoneDisplay}
      </a>,
    ],
    [
      c.labels.whatsapp,
      <a
        key="w"
        href={`https://wa.me/${site.whatsapp}`}
        className={link}
        target="_blank"
        rel="noopener noreferrer"
      >
        {site.phoneDisplay}
      </a>,
    ],
    [
      c.labels.email,
      <a key="e" href={`mailto:${site.email}`} className={`${link} break-all`}>
        {site.email}
      </a>,
    ],
  ];

  const d = { lat: 0.004, lng: 0.006 };
  const bbox = [
    site.lng - d.lng,
    site.lat - d.lat,
    site.lng + d.lng,
    site.lat + d.lat,
  ].join("%2C");
  const embed = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${site.lat}%2C${site.lng}`;
  const maps = `https://www.google.com/maps/search/?api=1&query=${site.lat},${site.lng}`;

  return (
    <>
      <PageHero
        locale={locale}
        backLabel={t.common.back}
        title={c.title}
        intro={c.intro}
        kicker={
          locale === "en" ? "Direct Inquiry" : "Atendimento & Localização"
        }
      />

      <Section className="relative overflow-hidden">
        <div className="relative z-10 grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2 mb-4">
              <h2 className="font-serif text-3xl text-brown font-medium">
                {t.common.footerContact}
              </h2>
            </div>

            <dl className="divide-y divide-sand-deep/60 border-y border-sand-deep/60 py-2">
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 py-4">
                  <dt className="text-stone font-meta text-xs uppercase tracking-wider font-medium">
                    {k}
                  </dt>
                  <dd className="text-right text-ink font-sans text-sm font-medium">
                    {v}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 flex flex-col gap-3.5 sm:flex-row">
              <Button href={`https://wa.me/${site.whatsapp}`}>
                {c.whatsappUs}
              </Button>
              <Button href={`tel:${site.phone}`} variant="outline">
                {c.callUs}
              </Button>
            </div>
          </div>

          <div className="md:col-span-6 md:col-start-7 md:pt-16">
            <p className="mb-3 font-meta text-[11px] uppercase tracking-[0.22em] text-gold">Villa ValRosa Resort</p>
            <h2 className="font-serif text-4xl text-brown font-medium mb-5 sm:text-5xl">
              {c.mapTitle}
            </h2>

            <iframe
              title={c.mapFrame}
              src={embed}
              loading="lazy"
              className="aspect-[4/3] w-full border-y border-sand-deep/80"
            />

            <p className="mt-4 text-xs tracking-wider uppercase font-meta">
              <a
                href={maps}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gold hover:text-gold-hover underline underline-offset-4 transition-colors"
              >
                {c.openMap} &rarr;
              </a>
            </p>
          </div>
        </div>
      </Section>
    </>
  );
}
