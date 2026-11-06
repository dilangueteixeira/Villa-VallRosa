import type { FC } from "react";

interface BarAtmosphereIllustrationProps {
  className?: string;
  note?: string;
}

/**
 * Ilustração de linha refinada para a área do Bar (cocktail tropical, ramos botânicos e ambiente de lazer ao entardecer).
 * Substitui espaços cinzentos por arte editorial alinhada à identidade de hospitalidade.
 */
export const BarAtmosphereIllustration: FC<BarAtmosphereIllustrationProps> = ({
  className = "",
  note,
}) => {
  return (
    <div
      role="img"
      aria-label={note ?? "Ambiente e lazer do Bar Villa Val Rosa"}
      className={`relative flex aspect-[16/7] w-full items-center justify-center overflow-hidden border border-sand-deep/70 bg-gradient-to-br from-sand/60 via-sand/40 to-paper p-6 ${className}`}
    >
      {/* Padrão orgânico de fundo suave */}
      <svg
        viewBox="0 0 540 240"
        fill="none"
        stroke="currentColor"
        className="absolute inset-0 h-full w-full text-brass/25 select-none pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Círculo do sol ao entardecer no fundo */}
        <circle cx="270" cy="120" r="75" strokeWidth="1" strokeDasharray="3 4" opacity="0.6" />
        <circle cx="270" cy="120" r="95" strokeWidth="0.8" opacity="0.35" />

        {/* Linhas de horizonte do lounge */}
        <line x1="40" y1="180" x2="500" y2="180" strokeWidth="1" opacity="0.7" />
        <line x1="80" y1="190" x2="460" y2="190" strokeWidth="0.7" opacity="0.4" />

        {/* Palmeira estilizada à esquerda */}
        <g transform="translate(90, 180) scale(0.65)" strokeWidth="1.5">
          <path d="M0,0 C-10,-60 -5,-130 15,-190" strokeWidth="2" strokeLinecap="round" />
          <path d="M15,-190 C-20,-215 -60,-225 -100,-210 C-70,-190 -30,-185 15,-190" fill="currentColor" fillOpacity="0.1" />
          <path d="M15,-190 C45,-225 90,-230 130,-210 C95,-190 55,-185 15,-190" fill="currentColor" fillOpacity="0.1" />
          <path d="M15,-190 C0,-230 10,-270 20,-290 C22,-260 20,-225 15,-190" fill="currentColor" fillOpacity="0.1" />
          <path d="M15,-190 C-40,-180 -80,-160 -110,-130 C-75,-140 -40,-155 15,-190" fill="currentColor" fillOpacity="0.1" />
          <path d="M15,-190 C65,-180 105,-160 135,-130 C95,-140 60,-155 15,-190" fill="currentColor" fillOpacity="0.1" />
        </g>

        {/* Copo de cocktail e botânicos ao centro */}
        <g transform="translate(270, 160)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Taça refinada */}
          <path d="M-18,-45 L0,-12 L18,-45 Z" fill="currentColor" fillOpacity="0.08" />
          <line x1="0" y1="-12" x2="0" y2="18" strokeWidth="1.8" />
          <line x1="-12" y1="18" x2="12" y2="18" strokeWidth="1.8" />
          {/* Fatia de citrino na borda */}
          <path d="M12,-48 C16,-52 24,-52 28,-46 C32,-40 30,-32 24,-30" fill="currentColor" fillOpacity="0.2" />
          {/* Raminho de hortelã / erva tropical */}
          <path d="M-6,-45 C-12,-58 -22,-62 -30,-58 C-28,-50 -20,-48 -6,-45" fill="currentColor" fillOpacity="0.2" />
          <path d="M-4,-48 C-2,-62 6,-68 14,-65 C12,-56 6,-54 -4,-48" fill="currentColor" fillOpacity="0.2" />
        </g>

        {/* Ramos botânicos à direita */}
        <g transform="translate(430, 180) scale(0.55)" strokeWidth="1.5">
          <path d="M0,0 C-15,-60 -10,-120 10,-180" strokeWidth="1.8" />
          <path d="M-4,-40 C-30,-48 -45,-38 -45,-25 C-32,-25 -15,-32 -4,-40" fill="currentColor" fillOpacity="0.12" />
          <path d="M-8,-80 C-40,-90 -55,-78 -52,-65 C-38,-65 -20,-72 -8,-80" fill="currentColor" fillOpacity="0.12" />
          <path d="M0,-120 C-32,-132 -48,-118 -45,-105 C-32,-105 -15,-112 0,-120" fill="currentColor" fillOpacity="0.12" />
          <path d="M-3,-60 C25,-68 40,-58 40,-45 C28,-45 12,-52 -3,-60" fill="currentColor" fillOpacity="0.12" />
          <path d="M-1,-100 C30,-110 45,-98 42,-85 C28,-85 15,-92 -1,-100" fill="currentColor" fillOpacity="0.12" />
          <path d="M5,-145 C32,-158 48,-145 45,-132 C30,-132 18,-138 5,-145" fill="currentColor" fillOpacity="0.12" />
        </g>
      </svg>

      {/* Conteúdo sobreposto */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brass/50 bg-paper/85 px-3 py-1 text-[11px] font-medium tracking-[0.2em] text-brown uppercase backdrop-blur-xs shadow-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-brass animate-pulse" />
          Cocktails & Esplanada
        </span>
        {note && (
          <p className="mt-2.5 max-w-xs text-xs tracking-wider text-stone/80 uppercase">
            {note}
          </p>
        )}
      </div>
    </div>
  );
};
