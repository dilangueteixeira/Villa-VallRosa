import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Layout";
import { PalmFrond } from "@/components/decorations/PalmFrond";
import { SectionCurve } from "@/components/decorations/SectionCurve";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/messages/pt";

export function BookingCta({ locale, t }: { locale: Locale; t: Dictionary }) {
  return (
    <Section
      sand
      className="overflow-hidden"
      divider={<SectionCurve tone="footer" variant="lagoon" flipX />}
    >
      <PalmFrond
        position="top-right"
        className="text-palm/10 -top-12 -right-12"
        sizeClass="w-40 h-40 sm:w-56 sm:h-56"
        animate={false}
        opacity={0.35}
      />

      <div className="relative z-10 grid gap-7 md:grid-cols-12 md:items-end">
        <div className="md:col-span-6">
          <p className="editorial-kicker mb-4 text-gold">{locale === "en" ? "Plan your visit" : "Planeie a sua visita"}</p>
          <h2 className="max-w-xl font-serif text-[length:var(--type-section)] font-medium leading-[1.1] tracking-tight text-brown">
            {locale === "en" ? "Check dates for your stay" : "Consulte as datas para a sua estadia"}
          </h2>
        </div>
        <div className="md:col-span-5 md:col-start-8">
          <p className="max-w-xl text-sm leading-7 text-stone sm:text-base">{t.common.ctaText}</p>
          <div className="mt-6">
          <Button
            href={localePath(locale, "/reservas")}
            variant="solid"
            className="px-8"
          >
            {t.common.book}
          </Button>
          </div>
        </div>
      </div>
    </Section>
  );
}
