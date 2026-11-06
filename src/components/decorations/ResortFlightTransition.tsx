import type { FC } from "react";
import Image from "next/image";

export type FlightTransitionVariant =
  | "pool-to-rooms" // Transição 1: Piscina -> Quartos (Espaço 01 -> 02)
  | "rooms-to-restaurant" // Transição 2: Quartos -> Restaurante (Espaço 02 -> 03)
  | "restaurant-to-bar"; // Transição 3: Restaurante -> Bar (Espaço 03 -> 04)

export interface ResortFlightTransitionProps {
  num: string;
  variant: FlightTransitionVariant;
  className?: string;
  animate?: boolean;
}

/**
 * Transição decorativa editorial com a ilustração original das aves a voar.
 * Conecta organicamente as secções dedicadas aos espaços do Villa Val Rosa Resort
 * (Piscina, Quartos, Restaurante e Bar), transmitindo a sensação de que as aves
 * viajam pelo resort acompanhando o olhar do visitante.
 *
 * Características essenciais:
 * - Atravessa a fronteira entre secções (situa-se a cavalo da linha de separação).
 * - Alterna posição, escala e ligeira elevação de voo para uma composição orgânica.
 * - Preserva a direção original (nordeste / ↗), os traços e o tom dourado-bege.
 * - Fundo 100% transparente integrado diretamente no tom de areia/papel da secção.
 * - Respeita o espaçamento seguro de textos, títulos, botões e fotografias.
 * - Totalmente responsivo e sem transbordo horizontal (overflow-safe).
 */
export const ResortFlightTransition: FC<ResortFlightTransitionProps> = ({
  num,
  variant,
  className = "",
  animate = true,
}) => {
  // Configuração refinada de cada transição para garantir variação orgânica
  const variantConfig = {
    "pool-to-rooms": {
      // Transição 1: As aves sobrevoam o flanco direito, ligando a piscina à suíte privativa
      wrapperClasses: "justify-end",
      birdClasses:
        "right-1 sm:right-6 md:right-10 lg:right-16 -top-16 sm:-top-24 md:-top-32 w-44 sm:w-56 md:w-68 lg:w-76 rotate-[-1deg]",
      opacity: "opacity-85 hover:opacity-100",
      src: "/ilustracoes/aves_voo.png",
      alt: "Aves tropicais em voo sobre a transição da piscina para os quartos privativos",
    },
    "rooms-to-restaurant": {
      // Transição 2: As aves alternam para o flanco esquerdo/centro, com escala ligeiramente mais distante (86%)
      wrapperClasses: "justify-start",
      birdClasses:
        "left-1 sm:left-6 md:left-12 lg:left-18 -top-14 sm:-top-20 md:-top-28 w-40 sm:w-48 md:w-56 lg:w-64 rotate-[2deg]",
      opacity: "opacity-80 hover:opacity-95",
      src: "/ilustracoes/aves_voo.png",
      alt: "Aves tropicais em voo sobre a transição dos quartos privativos para o restaurante",
    },
    "restaurant-to-bar": {
      // Transição 3: As aves voam sobre o flanco direito-centro, atravessando a crista superior do Bar & Esplanada
      wrapperClasses: "justify-end",
      birdClasses:
        "right-3 sm:right-8 md:right-14 lg:right-20 -top-14 sm:-top-22 md:-top-30 w-42 sm:w-52 md:w-60 lg:w-68 rotate-[-0.5deg]",
      opacity: "opacity-85 hover:opacity-100",
      src: "/ilustracoes/aves_voo.png",
      alt: "Aves tropicais em voo sobre a transição do restaurante para o bar e esplanada",
    },
  }[variant];

  return (
    <div
      className={`relative my-16 sm:my-24 md:my-32 select-none ${className}`}
      aria-hidden="true"
    >
      {/* Ilustração original das aves em voo atravessando a fronteira entre secções */}
      <div
        className={`pointer-events-none absolute z-20 transition-all duration-700 ${
          variantConfig.birdClasses
        } ${variantConfig.opacity} ${
          animate ? "motion-safe:animate-bird-drift" : ""
        }`}
      >
        <Image
          src={variantConfig.src}
          alt=""
          width={612}
          height={408}
          sizes="(max-width: 640px) 176px, (max-width: 768px) 240px, (max-width: 1024px) 280px, 320px"
          className="h-auto w-full object-contain drop-shadow-[0_1px_2px_rgba(176,138,58,0.08)] pointer-events-none"
          priority={variant === "pool-to-rooms"}
        />
      </div>

      {/* Separador editorial com filete graduado e numeral romano-meta */}
      <div className="relative z-10 flex items-center justify-center gap-4 text-brass/40">
        <span className="h-px w-16 sm:w-28 bg-gradient-to-r from-transparent to-brass/35" />
        <span className="text-[11px] tracking-[0.3em] font-meta text-stone/75 uppercase font-medium">
          {num}
        </span>
        <span className="h-px w-16 sm:w-28 bg-gradient-to-l from-transparent to-brass/35" />
      </div>
    </div>
  );
};
