import { getPage, makeMetadata } from "@/i18n/dictionaries";
import { H2, Section } from "@/components/ui/Layout";
import { PageHero } from "@/components/sections/PageHero";
import { getPublicMenu } from "@/lib/public-menu";
import { formatKz } from "@/lib/format";
export const generateMetadata = makeMetadata("menuPage");

export default async function MenuPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await getPage(params);
  const menuSections = await getPublicMenu();
  const m = t.menuPage;
  const titles = { restaurante: m.restaurantTitle, bar: m.barTitle };
  const chip = "inline-flex min-h-10 items-center border-b border-sand-deep/80 px-1 text-sm text-ink transition-colors hover:border-gold hover:text-gold";
  return (
    <>
      <PageHero locale={locale} backLabel={t.common.back} title={m.title} intro={m.intro} kicker={locale === "en" ? "Restaurant & bar" : "Restaurante & bar"} />
      <div className="border-b border-sand-deep">
        <nav aria-label={m.jump} className="mx-auto flex max-w-6xl flex-wrap gap-3 px-5 py-4 sm:px-8">
          {menuSections.map((s) => <a key={s.slug} href={`#${s.slug}`} className={chip}>{titles[s.slug]}</a>)}
        </nav>
      </div>
      {menuSections.map((s, idx) => (
        <Section key={s.slug} className="border-t border-sand-deep/70 first:border-t-0">
        <div id={s.slug} className="scroll-mt-28 grid gap-10 md:grid-cols-12 md:gap-14">
            <div className="md:col-span-4"><p className="mb-3 font-meta text-[10px] uppercase tracking-[0.2em] text-gold">0{idx + 1} / {m.jump}</p><H2>{titles[s.slug]}</H2><nav aria-label={titles[s.slug]} className="mt-6 flex flex-wrap gap-x-4 gap-y-1">
              {s.categories.map((c) => <a key={c.slug} href={`#${s.slug}-${c.slug}`} className={chip}>{c.title[locale]}</a>)}
            </nav></div>
            <div className="grid gap-x-12 gap-y-10 md:col-span-8 md:grid-cols-2">
              {s.categories.map((c) => (
                <section key={c.slug} id={`${s.slug}-${c.slug}`} className="scroll-mt-28">
                  <h3 className="border-b border-sand-deep pb-3 text-2xl sm:text-3xl">{c.title[locale]}</h3>
                  <ul className="divide-y divide-sand-deep/50">
                    {c.items.map((item, itemIndex) => {
                      const note = item.note?.[locale]?.trim();
                      return <li key={`${c.slug}-${itemIndex}`} className="py-3">
                        <div className="flex items-baseline gap-3">
                          <span className="text-ink">{item.name}</span>
                          <span aria-hidden="true" className="flex-1 border-b border-dotted border-sand-deep" />
                          <span className="whitespace-nowrap font-medium text-gold">{formatKz(item.priceKz, locale)}</span>
                        </div>
                        {note && <p className="mt-1 text-sm leading-relaxed text-stone">{note}</p>}
                      </li>;
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </Section>
      ))}
      <Section>
        <p className="max-w-2xl text-stone">{m.note}</p>
      </Section>
    </>
  );
}
