import type { FC } from "react";
import Image from "next/image";
import { Container } from "@/components/ui/Layout";
import { SectionCurve } from "@/components/decorations/SectionCurve";
import { partnerLogos } from "@/config/partners";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/messages/pt";

export interface PartnersSectionProps {
  locale: Locale;
  t: Dictionary;
  className?: string;
  withDivider?: boolean;
}

/**
 * Secção de Parcerias do Villa ValRosa Resort.
 * Posicionada imediatamente antes do rodapé (Footer) como fecho editorial nobre.
 *
 * Estrutura:
 * 1. Ilustração da Palanca Negra Gigante (símbolo nacional de Angola e nobreza natural),
 *    centrada horizontalmente com fundo 100% transparente.
 * 2. Título discreto e refinado ("Os nossos parceiros" / "Our Partners").
 * 3. Grelha responsiva e minimalista com os logótipos das marcas e empresas parceiras,
 *    respeitando as proporções originais sem filtros, distorções ou sombras pesadas.
 */
export const PartnersSection: FC<PartnersSectionProps> = ({
  locale,
  t,
  className = "",
  withDivider = true,
}) => {
  const p = t.partners;

  return (
    <section
      aria-labelledby="parceiros-titulo"
      className={`relative bg-ivory pt-16 sm:pt-20 md:pt-24 pb-20 sm:pb-24 md:pb-28 border-t border-sand-deep/40 overflow-hidden ${className}`}
    >
      <Container className="relative z-10 text-center">
        {/* 1. Ilustração nobre da Palanca Negra Gigante centrada no topo */}
        <div className="flex justify-center select-none" aria-hidden="true">
          <div className="relative w-28 sm:w-36 md:w-44 transition-transform duration-500 hover:scale-[1.02]">
            <Image
              src="/ilustracoes/palanca_negra.png"
              alt=""
              width={913}
              height={1249}
              sizes="(max-width: 640px) 112px, (max-width: 768px) 144px, 176px"
              className="h-auto w-full object-contain pointer-events-none drop-shadow-[0_2px_4px_rgba(176,138,58,0.06)]"
              priority={false}
            />
          </div>
        </div>

        {/* 2. Título discreto e tipografia editorial */}
        <div className="mt-6 sm:mt-8 max-w-xl mx-auto space-y-2">
          <div className="inline-flex items-center justify-center gap-2.5">
            <span className="h-px w-6 sm:w-10 bg-brass/40" aria-hidden="true" />
            <p className="text-[11px] uppercase tracking-[0.28em] font-meta text-stone font-medium">
              {p?.kicker ?? (locale === "en" ? "Trusted Partnerships" : "Parcerias de Confiança")}
            </p>
            <span className="h-px w-6 sm:w-10 bg-brass/40" aria-hidden="true" />
          </div>

          <h2
            id="parceiros-titulo"
            className="font-serif text-2xl sm:text-3xl md:text-4xl text-brown font-normal tracking-tight"
          >
            {p?.title ?? (locale === "en" ? "Our Partners" : "Os nossos parceiros")}
          </h2>
        </div>

        {/* 3. Grelha responsiva de logótipos parceiros */}
        <div className="mt-10 sm:mt-12 md:mt-16 max-w-5xl mx-auto">
          <div className="grid grid-cols-2 gap-6 sm:gap-8 md:grid-cols-4 md:gap-10 items-center justify-items-center">
            {partnerLogos.map((partner) => (
              <div
                key={partner.name}
                className="group relative mx-auto flex h-14 sm:h-16 md:h-20 w-full max-w-[14rem] items-center justify-center px-4 py-2 transition-all duration-300 hover:scale-105"
              >
                <div className="relative h-10 sm:h-12 md:h-14 w-full flex items-center justify-center">
                  <Image
                    src={partner.src}
                    alt={partner.alt}
                    width={partner.width}
                    height={partner.height}
                    sizes="(max-width: 640px) 140px, (max-width: 768px) 180px, 200px"
                    className="absolute inset-0 h-full w-full object-contain transition-opacity duration-300 opacity-85 group-hover:opacity-100"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>

      {/* Transição suave em curva para o rodapé */}
      {withDivider && (
        <SectionCurve tone="footer" variant="contour" position="bottom" />
      )}
    </section>
  );
};
