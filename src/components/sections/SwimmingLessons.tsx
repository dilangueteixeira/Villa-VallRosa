import type { Locale } from "@/i18n/config";
import { formatKz } from "@/lib/format";
import { H2, Section } from "@/components/ui/Layout";

const programmes = [
  { age: { pt: "Crianças · 2–6 anos", en: "Children · ages 2–6" }, prices: [11500, 20500, 25500, 28500] },
  { age: { pt: "Adolescentes · 7–14 anos", en: "Teenagers · ages 7–14" }, prices: [11500, 25500, 30500, 35500] },
  { age: { pt: "A partir dos 15 anos", en: "Ages 15 and over" }, prices: [11500, 25500, 30500, 35500] },
];

export function SwimmingLessons({ locale }: { locale: Locale }) {
  const english = locale === "en";
  const heading = english ? "Swimming lessons" : "Aulas de natação";
  const frequency = english ? "sessions per week" : "vezes por semana";
  return (
    <Section className="bg-palm text-ivory">
      <div className="grid gap-10 md:grid-cols-12 md:gap-14">
        <div className="md:col-span-4">
          <p className="mb-4 font-meta text-[11px] uppercase tracking-[0.24em] text-champagne">{english ? "Pool programme" : "Programa da piscina"}</p>
          <H2 className="text-ivory">{heading}</H2>
          <p className="mt-5 max-w-sm text-sm leading-7 text-ivory/80">{english ? "Choose the weekly frequency that suits you." : "Escolha a frequência semanal mais adequada para si."}</p>
          <div className="mt-8 border-t border-ivory/25 pt-5">
            <p className="font-meta text-[11px] uppercase tracking-[0.18em] text-champagne">{english ? "Hours · Monday to Thursday" : "Horário · segunda a quinta-feira"}</p>
            <p className="mt-3 font-serif text-2xl text-ivory">07:40–11:30 <span className="text-ivory/50">/</span> 13:30–17:00</p>
          </div>
        </div>
        <div className="divide-y divide-ivory/20 border-y border-ivory/30 md:col-span-7 md:col-start-6">
          {programmes.map((programme, index) => (
            <article key={programme.age.pt} className="grid gap-4 py-6 sm:grid-cols-[minmax(10rem,.8fr)_1.2fr] sm:items-center">
              <div><span className="font-meta text-[10px] tracking-[0.2em] text-champagne/80">0{index + 1}</span><h3 className="mt-1 font-serif text-2xl text-ivory">{programme.age[locale]}</h3></div>
              <dl className="grid grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-4">
                {programme.prices.map((price, priceIndex) => <div key={priceIndex}><dt className="text-[10px] leading-4 text-ivory/65">{priceIndex + 1}× {frequency}</dt><dd className="font-meta text-sm font-medium text-ivory">{formatKz(price, locale)}</dd></div>)}
              </dl>
            </article>
          ))}
        </div>
      </div>
      <div className="mt-10 grid gap-5 border-t border-ivory/25 pt-6 md:grid-cols-12">
        <h3 className="font-serif text-xl text-ivory md:col-span-4">{english ? "Registration documents" : "Documentos para inscrição"}</h3>
        <ul className="grid gap-x-8 gap-y-2 text-sm text-ivory/80 sm:grid-cols-2 md:col-span-7 md:col-start-6">
          {(english ? ["Minor's responsibility form", "Minor's identity card", "Parent or guardian's identity card", "Medical certificate", "One photograph"] : ["Termo de responsabilidade do menor", "Bilhete de identidade do menor", "Bilhete de identidade do encarregado", "Atestado médico", "1 fotografia"]).map((item) => <li key={item} className="flex gap-3"><span aria-hidden="true" className="text-champagne">—</span>{item}</li>)}
        </ul>
      </div>
    </Section>
  );
}
