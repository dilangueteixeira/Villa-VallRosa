import type { FC } from "react";

interface SunsetEmblemProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  opacity?: number;
}

/**
 * Emblema estilizado de sol tropical e linhas de horizonte ao pôr do sol.
 * Ideal para cabeçalhos editoriais, heros e separadores.
 */
export const SunsetEmblem: FC<SunsetEmblemProps> = ({
  className = "",
  size = "md",
  opacity = 0.85,
}) => {
  const sizeClasses = {
    sm: "w-12 h-8",
    md: "w-20 h-12",
    lg: "w-32 h-20",
  }[size];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none inline-block select-none ${className}`}
      style={{ opacity }}
    >
      <svg
        viewBox="0 0 120 70"
        fill="none"
        stroke="currentColor"
        className={sizeClasses}
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Meio Sol estilizado com preenchimento quente sutil */}
        <path
          d="M35,50 A25,25 0 0,1 85,50 Z"
          fill="currentColor"
          fillOpacity="0.22"
          stroke="currentColor"
          strokeWidth="1.2"
        />

        {/* Linhas de raios solares finos */}
        <g stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.75">
          {/* Raio central */}
          <line x1="60" y1="20" x2="60" y2="10" />
          {/* Raios diagonais */}
          <line x1="42" y1="26" x2="35" y2="18" />
          <line x1="78" y1="26" x2="85" y2="18" />
          <line x1="28" y1="38" x2="19" y2="34" />
          <line x1="92" y1="38" x2="101" y2="34" />
        </g>

        {/* Linhas de horizonte e reflexo na água */}
        <g stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity="0.6">
          <line x1="10" y1="50" x2="110" y2="50" />
          <line x1="22" y1="56" x2="98" y2="56" strokeWidth="1" opacity="0.7" />
          <line x1="38" y1="62" x2="82" y2="62" strokeWidth="0.8" opacity="0.5" />
        </g>
      </svg>
    </div>
  );
};
