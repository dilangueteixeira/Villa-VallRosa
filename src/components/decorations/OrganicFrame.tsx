import type { FC, ReactNode } from "react";

interface OrganicFrameProps {
  children: ReactNode;
  className?: string;
  flourish?: "corner-leaf" | "arch-lines" | "minimal";
  tone?: "brass" | "palm" | "gold" | "terracotta";
}

/**
 * Moldura orgânica para fotografias e destaques editoriais.
 * Adiciona subtileza e elegância sem cobrir o conteúdo fotográfico real.
 */
export const OrganicFrame: FC<OrganicFrameProps> = ({
  children,
  className = "",
  flourish = "corner-leaf",
  tone = "brass",
}) => {
  const toneColor = {
    brass: "text-brass",
    palm: "text-palm-soft",
    gold: "text-gold",
    terracotta: "text-terracotta",
  }[tone];

  return (
    <div className={`relative group ${className}`}>
      {/* Elemento de conteúdo (Fotografia / Cartão) */}
      <div className="relative z-10 transition-transform duration-500 ease-out group-hover:scale-[1.01]">
        {children}
      </div>

      {/* Moldura Decorativa */}
      {flourish === "corner-leaf" && (
        <>
          {/* Canto superior esquerdo */}
          <svg
            viewBox="0 0 32 32"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            className={`pointer-events-none absolute -top-2.5 -left-2.5 z-20 h-6 w-6 select-none opacity-80 ${toneColor}`}
            aria-hidden="true"
          >
            <path d="M1,24 L1,8 C1,4 4,1 8,1 L24,1" />
            <path d="M1,1 C5,5 8,9 9,15 C9,9 5,5 1,1 Z" fill="currentColor" fillOpacity="0.2" />
          </svg>

          {/* Canto inferior direito */}
          <svg
            viewBox="0 0 32 32"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            className={`pointer-events-none absolute -bottom-2.5 -right-2.5 z-20 h-6 w-6 select-none opacity-80 ${toneColor} rotate-180`}
            aria-hidden="true"
          >
            <path d="M1,24 L1,8 C1,4 4,1 8,1 L24,1" />
            <path d="M1,1 C5,5 8,9 9,15 C9,9 5,5 1,1 Z" fill="currentColor" fillOpacity="0.2" />
          </svg>
        </>
      )}

      {flourish === "arch-lines" && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-2.5 -z-0 rounded-sm border border-sand-deep/60 transition-opacity group-hover:border-brass/70`}
        />
      )}
    </div>
  );
};
