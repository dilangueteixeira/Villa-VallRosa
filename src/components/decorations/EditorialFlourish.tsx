import type { FC } from "react";

interface EditorialFlourishProps {
  className?: string;
  align?: "center" | "left";
  tone?: "brass" | "gold" | "palm" | "stone";
}

/**
 * Filete editorial refinado com detalhe botânico central.
 * Substitui linhas simples por um acabamento de revista de luxo.
 */
export const EditorialFlourish: FC<EditorialFlourishProps> = ({
  className = "",
  align = "left",
  tone = "brass",
}) => {
  const toneClasses = {
    brass: "text-brass",
    gold: "text-gold",
    palm: "text-palm",
    stone: "text-stone/60",
  }[tone];

  const alignClasses = align === "center" ? "mx-auto justify-center" : "justify-start";

  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-3 select-none ${alignClasses} ${toneClasses} ${className}`}
    >
      {/* Filete esquerdo */}
      <span className="h-px w-10 sm:w-16 bg-current opacity-60" />

      {/* Ícone botânico / folha estilizada central */}
      <svg
        viewBox="0 0 24 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        className="w-5 h-3.5 shrink-0 opacity-80"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12,1 C7,5 3,9 2,15 C8,14 12,10 12,1 Z"
          fill="currentColor"
          fillOpacity="0.2"
        />
        <path
          d="M12,1 C17,5 21,9 22,15 C16,14 12,10 12,1 Z"
          fill="currentColor"
          fillOpacity="0.2"
        />
        <line x1="12" y1="1" x2="12" y2="15" />
      </svg>

      {/* Filete direito */}
      <span className="h-px w-10 sm:w-16 bg-current opacity-60" />
    </div>
  );
};
