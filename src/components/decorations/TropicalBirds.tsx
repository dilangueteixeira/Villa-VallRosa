import type { FC } from "react";
import Image from "next/image";

export interface TropicalBirdsProps {
  className?: string;
  animate?: boolean;
  opacity?: number;
  variant?: "trio" | "leader" | "companion" | "follower" | "vector";
  width?: number;
  height?: number;
}

/**
 * Aves tropicais elegantes em voo baseadas na ilustração oficial do Villa Val Rosa.
 * Trazem leveza, liberdade e movimento orgânico aos céus e transições do website.
 */
export const TropicalBirds: FC<TropicalBirdsProps> = ({
  className = "",
  animate = true,
  opacity = 0.85,
  variant = "trio",
  width,
  height,
}) => {
  if (variant === "vector") {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute select-none z-10 ${className}`}
        style={{ opacity }}
      >
        <svg
          viewBox="0 0 220 90"
          fill="currentColor"
          className={`w-36 h-16 sm:w-48 sm:h-20 md:w-56 md:h-24 ${
            animate ? "motion-safe:animate-bird-drift" : ""
          }`}
          xmlns="http://www.w3.org/2000/svg"
        >
          <g transform="translate(130, 20) scale(1)">
            <path
              d="M0,8 C-12,2 -28,-6 -46,-1 C-32,7 -18,10 -3,11 C1,11 6,11 10,12 C24,10 38,7 52,-1 C34,-6 18,2 6,8 C3,9 -1,9 0,8 Z"
              fill="currentColor"
            />
            <path d="M-1,10 L3,10 L1,15 Z" fill="currentColor" />
          </g>
          <g transform="translate(45, 48) scale(0.68)">
            <path
              d="M0,6 C-10,0 -24,-8 -40,-4 C-28,4 -15,7 -2,8 C1,8 5,8 8,9 C20,7 32,4 44,-4 C29,-8 15,0 5,6 C2,7 -1,7 0,6 Z"
              fill="currentColor"
            />
            <path d="M-1,8 L2,8 L0,12 Z" fill="currentColor" />
          </g>
          <g transform="translate(190, 42) scale(0.48)">
            <path
              d="M0,5 C-8,1 -18,-5 -30,-2 C-21,4 -11,6 -1,7 C1,7 4,7 6,8 C15,6 24,4 33,-2 C22,-5 12,1 4,5 C2,6 -1,6 0,5 Z"
              fill="currentColor"
            />
          </g>
        </svg>
      </div>
    );
  }

  const imageMap = {
    trio: { src: "/ilustracoes/aves_voo.png", w: 612, h: 408 },
    leader: { src: "/ilustracoes/ave_lider.png", w: 256, h: 243 },
    companion: { src: "/ilustracoes/ave_esquerda.png", w: 242, h: 261 },
    follower: { src: "/ilustracoes/ave_direita.png", w: 186, h: 214 },
  };

  const img = imageMap[variant] ?? imageMap.trio;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute select-none z-10 ${
        animate ? "motion-safe:animate-bird-drift" : ""
      } ${className}`}
      style={{ opacity }}
    >
      <Image
        src={img.src}
        alt=""
        width={width ?? img.w}
        height={height ?? img.h}
        className="h-auto w-full object-contain pointer-events-none"
      />
    </div>
  );
};
