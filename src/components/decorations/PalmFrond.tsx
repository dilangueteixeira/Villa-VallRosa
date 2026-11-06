import type { FC } from "react";

interface PalmFrondProps {
  className?: string;
  /** Substitui as classes de tamanho do elemento interno (por defeito: w-64→lg:w-[480px]). */
  sizeClass?: string;
  position?: "top-right" | "top-left" | "bottom-right" | "bottom-left";
  animate?: boolean;
  opacity?: number;
  tint?: "current" | "natural";
}

/**
 * Ilustração botânica gravada de folhas de palmeira tropicais (estilo xilogravura / gravura editorial fina).
 * Reproduz com fidelidade absoluta as folhas de palmeira com finos folíolos e textura orgânica.
 */
export const PalmFrond: FC<PalmFrondProps> = ({
  className = "",
  sizeClass,
  position = "top-right",
  animate = true,
  opacity = 0.85,
  tint = "current",
}) => {
  const positionClasses = {
    "top-right": "top-0 right-0 origin-top-right",
    "top-left": "top-0 left-0 -scale-x-100 origin-top-left",
    "bottom-right": "bottom-0 right-0 -scale-y-100 origin-bottom-right",
    "bottom-left": "bottom-0 left-0 -scale-x-100 -scale-y-100 origin-bottom-left",
  }[position];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute select-none z-10 overflow-visible ${positionClasses} ${className}`}
      style={{ opacity }}
    >
      <div
        className={`${
          sizeClass ?? "w-64 h-64 sm:w-80 sm:h-80 md:w-96 md:h-96 lg:w-[480px] lg:h-[480px]"
        } drop-shadow-sm ${
          animate ? "motion-safe:animate-palm-sway" : ""
        }`}
      >
        {tint === "current" ? (
          <div
            className="w-full h-full bg-current"
            style={{
              maskImage: "url('/decorations/palm-fronds-mask.png')",
              WebkitMaskImage: "url('/decorations/palm-fronds-mask.png')",
              maskSize: "contain",
              WebkitMaskSize: "contain",
              maskRepeat: "no-repeat",
              WebkitMaskRepeat: "no-repeat",
              maskPosition: "center",
              WebkitMaskPosition: "center",
            }}
          />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src="/decorations/palm-fronds.png"
            alt=""
            className="w-full h-full object-contain"
          />
        )}
      </div>
    </div>
  );
};
