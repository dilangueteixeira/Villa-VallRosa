import type { FC } from "react";

interface PalmSilhouetteProps {
  className?: string;
  side?: "left" | "right";
  opacity?: number;
  heightClass?: string;
}

/**
 * Silhueta de palmeira tropical estilizada para extremidades verticais (Hero e secções principais).
 */
export const PalmSilhouette: FC<PalmSilhouetteProps> = ({
  className = "",
  side = "right",
  opacity = 0.35,
  heightClass = "h-72 sm:h-96 md:h-[480px] lg:h-[620px]",
}) => {
  const flip = side === "left" ? "-scale-x-100" : "";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute bottom-0 select-none z-10 overflow-hidden ${
        side === "right" ? "right-0" : "left-0"
      } ${flip} ${className}`}
      style={{ opacity }}
    >
      <svg
        viewBox="0 0 320 600"
        fill="currentColor"
        className={`w-auto ${heightClass} drop-shadow-md`}
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMax meet"
      >
        {/* Tronco da Palmeira Principal - Leve curva orgânica */}
        <path
          d="M240,600 C238,480 230,360 215,240 C202,150 185,90 170,45 C166,45 168,90 180,240 C194,360 200,480 202,600 Z"
          fill="currentColor"
        />

        {/* Anéis do tronco texturados com subtileza */}
        <g opacity="0.6">
          <ellipse cx="206" cy="540" rx="19" ry="2.5" />
          <ellipse cx="204" cy="480" rx="18" ry="2.5" />
          <ellipse cx="201" cy="420" rx="17" ry="2.2" />
          <ellipse cx="197" cy="360" rx="16" ry="2.2" />
          <ellipse cx="192" cy="300" rx="15" ry="2" />
          <ellipse cx="186" cy="240" rx="14" ry="2" />
          <ellipse cx="180" cy="180" rx="12" ry="1.8" />
          <ellipse cx="174" cy="120" rx="10" ry="1.5" />
        </g>

        {/* Copa de Folhas da Palmeira Principal */}
        <g id="crown" transform="translate(168, 45)">
          {/* Folha 1 - Arqueada para cima e direita */}
          <g className="motion-safe:animate-palm-sway origin-bottom-left">
            <path d="M0,0 C30,-35 80,-65 145,-55 C120,-35 70,-15 0,0 Z" />
            <path d="M40,-25 C70,-55 110,-70 140,-65 C125,-48 85,-32 40,-25 Z" />
            <path d="M60,-30 C90,-60 130,-68 150,-50 C125,-42 90,-25 60,-30 Z" />
            <path d="M80,-30 C110,-50 145,-52 152,-35 C130,-32 100,-20 80,-30 Z" />
            <path d="M100,-25 C125,-40 150,-38 150,-22 C130,-22 110,-15 100,-25 Z" />
          </g>

          {/* Folha 2 - Descendo para a direita */}
          <g>
            <path d="M0,0 C45,-15 100,-10 150,25 C115,10 65,5 0,0 Z" />
            <path d="M40,-2 C80,0 120,18 148,38 C120,20 75,8 40,-2 Z" />
            <path d="M65,5 C100,15 135,35 152,55 C125,35 85,18 65,5 Z" />
            <path d="M85,15 C115,30 140,55 148,72 C125,50 95,30 85,15 Z" />
          </g>

          {/* Folha 3 - Caída profunda à direita */}
          <g>
            <path d="M0,0 C35,15 75,45 105,105 C85,70 50,35 0,0 Z" />
            <path d="M30,18 C60,45 85,85 105,120 C85,85 55,50 30,18 Z" />
            <path d="M45,35 C70,70 90,110 100,135 C82,100 60,65 45,35 Z" />
          </g>

          {/* Folha 4 - Para cima e esquerda */}
          <g>
            <path d="M0,0 C-30,-40 -80,-70 -145,-58 C-115,-38 -65,-18 0,0 Z" />
            <path d="M-35,-25 C-70,-58 -110,-72 -140,-65 C-120,-48 -80,-30 -35,-25 Z" />
            <path d="M-55,-30 C-90,-60 -130,-65 -148,-48 C-122,-40 -85,-22 -55,-30 Z" />
            <path d="M-75,-30 C-105,-48 -138,-50 -145,-32 C-122,-30 -95,-18 -75,-30 Z" />
          </g>

          {/* Folha 5 - Descendo para a esquerda */}
          <g>
            <path d="M0,0 C-40,-12 -95,-8 -145,28 C-110,12 -60,5 0,0 Z" />
            <path d="M-35,-2 C-75,0 -115,18 -142,40 C-115,20 -70,8 -35,-2 Z" />
            <path d="M-60,5 C-95,15 -130,35 -145,58 C-120,35 -80,18 -60,5 Z" />
          </g>

          {/* Folha 6 - Vertical alta com ponta suave */}
          <g>
            <path d="M0,0 C5,-45 15,-95 0,-135 C-10,-95 -12,-45 0,0 Z" />
            <path d="M-2,-50 C-18,-85 -25,-125 -10,-138 C2,-120 5,-80 -2,-50 Z" />
            <path d="M2,-50 C18,-85 25,-125 10,-138 C-2,-120 -5,-80 2,-50 Z" />
          </g>
        </g>

        {/* Palmeira Menor Secundária (composição botânica rica) */}
        <g id="secondary-palm" opacity="0.75" transform="translate(60, 180) scale(0.65)">
          <path
            d="M80,600 C85,460 95,320 110,180 C118,100 125,50 130,10 C126,10 120,50 110,180 C95,320 85,460 80,600 Z"
            fill="currentColor"
          />
          <g transform="translate(130, 10)">
            <path d="M0,0 C25,-30 65,-50 110,-40 C90,-25 50,-10 0,0 Z" />
            <path d="M0,0 C35,-10 75,-5 110,20 C85,8 45,5 0,0 Z" />
            <path d="M0,0 C-25,-30 -65,-50 -110,-40 C-90,-25 -50,-10 0,0 Z" />
            <path d="M0,0 C-35,-10 -75,-5 -110,20 C-85,8 -45,5 0,0 Z" />
            <path d="M0,0 C0,-35 8,-70 0,-95 C-8,-70 -8,-35 0,0 Z" />
          </g>
        </g>
      </svg>
    </div>
  );
};
