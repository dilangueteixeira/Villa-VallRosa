import type { FC } from "react";

export type CurveVariant = "lagoon" | "estuary" | "contour" | "wave" | "dune" | "arch" | "slope";
export type CurveTone = "sand" | "ivory" | "footer";

export interface SectionCurveProps {
  className?: string;
  tone?: CurveTone;
  customFill?: string;
  variant?: CurveVariant;
  position?: "bottom" | "top" | "relative";
  flipX?: boolean;
  flipY?: boolean;
  invert?: boolean; // legacy alias for flipY
  fillColor?: string; // legacy alias for customFill
  withStroke?: boolean;
}

/**
 * Wave curve orgânica e elegante para transição entre secções.
 * Inspirada em água, piscina e formas naturais de resort tropical contemporâneo.
 * Curvas assimétricas, suaves e amplas, integradas com as cores nativas do resort.
 */
export const SectionCurve: FC<SectionCurveProps> = ({
  className = "",
  tone = "sand",
  customFill,
  fillColor,
  variant = "lagoon",
  position = "bottom",
  flipX = false,
  flipY = false,
  invert = false,
  withStroke = true,
}) => {
  const isFlippedY = flipY || invert || position === "top";
  const transformClasses = [
    flipX ? "-scale-x-100" : "",
    isFlippedY ? "-scale-y-100" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const positionClasses =
    position === "bottom"
      ? "absolute -bottom-px left-0 right-0 z-10"
      : position === "top"
      ? "absolute -top-px left-0 right-0 z-10"
      : "relative";

  // Mapeamento preciso para as cores nativas do website da Villa Val Rosa
  // sand: tom de areia suave (bg-sand/55 sobre fundo ivory)
  // ivory: fundo base creme refinado (#FAF6EE)
  // footer: tom de areia ligeiramente mais denso do rodapé (bg-sand/70)
  const resolvedFill =
    customFill ??
    fillColor ??
    (tone === "sand"
      ? "#F4EAD6"
      : tone === "footer"
      ? "#F2E6CF"
      : "#FAF6EE");

  // Delicado traço arquitetural (sand-deep / dourado suave) na crista da curva
  const strokeColor = "rgba(220, 199, 158, 0.45)";

  // Normalização de variantes
  const activeVariant: "lagoon" | "estuary" | "contour" =
    variant === "estuary" || variant === "dune"
      ? "estuary"
      : variant === "contour" || variant === "arch" || variant === "slope"
      ? "contour"
      : "lagoon";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none w-full overflow-hidden leading-none select-none ${positionClasses} ${className}`}
    >
      <div className={`w-full ${transformClasses}`}>
        {activeVariant === "lagoon" && (
          // Variante 1 (Lagoon): suave depressão inicial à esquerda, ascensão fluida e crista relaxada à direita
          <svg
            viewBox="0 0 1440 54"
            fill="none"
            preserveAspectRatio="none"
            className="block w-full h-7 sm:h-9 md:h-12"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M 0,36 C 160,36 320,44 480,44 C 680,44 860,14 1020,14 C 1180,14 1320,26 1440,26 L 1440,54 L 0,54 Z"
              fill={resolvedFill}
            />
            {withStroke && (
              <path
                d="M 0,36 C 160,36 320,44 480,44 C 680,44 860,14 1020,14 C 1180,14 1320,26 1440,26"
                stroke={strokeColor}
                strokeWidth="1.2"
                strokeLinecap="round"
                fill="none"
              />
            )}
          </svg>
        )}

        {activeVariant === "estuary" && (
          // Variante 2 (Estuary): crista ampla e suave à esquerda, declive tranquilo em direção ao centro e direita
          <svg
            viewBox="0 0 1440 54"
            fill="none"
            preserveAspectRatio="none"
            className="block w-full h-7 sm:h-9 md:h-12"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M 0,22 C 140,22 280,12 440,12 C 640,12 800,38 980,40 C 1160,42 1320,32 1440,28 L 1440,54 L 0,54 Z"
              fill={resolvedFill}
            />
            {withStroke && (
              <path
                d="M 0,22 C 140,22 280,12 440,12 C 640,12 800,38 980,40 C 1160,42 1320,32 1440,28"
                stroke={strokeColor}
                strokeWidth="1.2"
                strokeLinecap="round"
                fill="none"
              />
            )}
          </svg>
        )}

        {activeVariant === "contour" && (
          // Variante 3 (Contour): ondulação dupla relaxada inspirada nas curvas de nível de piscinas e terraços
          <svg
            viewBox="0 0 1440 54"
            fill="none"
            preserveAspectRatio="none"
            className="block w-full h-7 sm:h-9 md:h-12"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M 0,30 C 120,30 240,42 360,42 C 500,42 640,18 780,18 C 920,18 1020,34 1140,34 C 1260,34 1360,22 1440,22 L 1440,54 L 0,54 Z"
              fill={resolvedFill}
            />
            {withStroke && (
              <path
                d="M 0,30 C 120,30 240,42 360,42 C 500,42 640,18 780,18 C 920,18 1020,34 1140,34 C 1260,34 1360,22 1440,22"
                stroke={strokeColor}
                strokeWidth="1.2"
                strokeLinecap="round"
                fill="none"
              />
            )}
          </svg>
        )}
      </div>
    </div>
  );
};
