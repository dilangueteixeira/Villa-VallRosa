import type { ReactNode } from "react";
import { Container } from "@/components/ui/Layout";
import { BackButton } from "@/components/layout/BackButton";
import type { Locale } from "@/i18n/config";

interface PageHeroProps {
  title: ReactNode;
  intro: string;
  locale: Locale;
  backLabel: string;
  kicker?: string;
}

// Cabeçalho interior contido. A fotografia e a narrativa das páginas de espaço
// são compostas no próprio VenuePage para evitar uma faixa vazia repetida.
export function PageHero({ title, intro, locale, backLabel, kicker }: PageHeroProps) {
  return (
    <header className="relative border-b border-sand-deep/60 bg-paper pt-24 pb-9 sm:pt-28 sm:pb-12 md:pb-14">
      <Container className="relative z-10">
        <BackButton locale={locale} label={backLabel} />
        <div className="grid gap-5 md:grid-cols-12 md:items-end md:gap-10">
          <div className="md:col-span-8">
            {kicker && <p className="mb-4 font-meta text-[10px] font-medium uppercase tracking-[0.22em] text-gold">{kicker}</p>}
            <h1 className="max-w-4xl font-serif text-[clamp(3rem,7vw,6.25rem)] font-normal leading-[0.9] tracking-tight text-brown">{title}</h1>
          </div>
          <div className="md:col-span-4 md:mb-1">
            <p className="max-w-md text-sm leading-6 text-stone sm:text-base sm:leading-7">{intro}</p>
          </div>
        </div>
      </Container>
    </header>
  );
}
