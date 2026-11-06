import type { FC } from "react";

interface BotanicalBranchProps {
  className?: string;
  variant?: "horizontal" | "vertical" | "curved" | "leaf-pair";
  opacity?: number;
}

/**
 * Ilustração botânica contemporânea de traço fino (line-art).
 * Ramos, folhas e pequenas composições vegetais elegantes.
 */
export const BotanicalBranch: FC<BotanicalBranchProps> = ({
  className = "",
  variant = "horizontal",
  opacity = 0.8,
}) => {
  if (variant === "leaf-pair") {
    return (
      <svg
        viewBox="0 0 40 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`inline-block w-8 h-5 ${className}`}
        aria-hidden="true"
        style={{ opacity }}
      >
        <path d="M20,22 C19,15 16,8 6,4 C4,10 8,17 19,20" fill="currentColor" fillOpacity="0.15" />
        <path d="M20,22 C21,15 24,8 34,4 C36,10 32,17 21,20" fill="currentColor" fillOpacity="0.15" />
        <path d="M20,22 L20,8" />
        <path d="M12,12 C15,10 17,9 20,11" />
        <path d="M28,12 C25,10 23,9 20,11" />
      </svg>
    );
  }

  if (variant === "vertical") {
    return (
      <svg
        viewBox="0 0 60 220"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`w-12 h-44 ${className}`}
        aria-hidden="true"
        style={{ opacity }}
      >
        {/* Haste Central */}
        <path d="M30,220 C28,160 32,100 30,0" />
        {/* Folhas Alternadas */}
        <path d="M30,190 C15,185 8,172 10,160 C22,160 28,174 30,190 Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M30,170 C45,165 52,152 50,140 C38,140 32,154 30,170 Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M30,135 C15,130 8,118 10,105 C22,105 28,120 30,135 Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M30,110 C45,105 52,92 50,80 C38,80 32,95 30,110 Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M30,75 C18,70 12,58 14,48 C24,48 28,62 30,75 Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M30,50 C42,46 48,35 46,25 C36,25 32,38 30,50 Z" fill="currentColor" fillOpacity="0.12" />
        {/* Folha apical */}
        <path d="M30,15 C26,8 28,2 30,0 C32,2 34,8 30,15 Z" fill="currentColor" fillOpacity="0.18" />
      </svg>
    );
  }

  if (variant === "curved") {
    return (
      <svg
        viewBox="0 0 140 100"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`w-28 h-20 ${className}`}
        aria-hidden="true"
        style={{ opacity }}
      >
        <path d="M10,95 C30,75 65,45 130,20" />
        <path d="M35,76 C25,65 24,52 35,46 C44,55 42,68 35,76 Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M55,62 C65,50 78,48 82,58 C72,66 61,66 55,62 Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M75,48 C65,36 68,24 78,20 C86,30 83,42 75,48 Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M98,35 C108,24 120,24 122,34 C112,40 102,38 98,35 Z" fill="currentColor" fillOpacity="0.12" />
        <path d="M120,24 C128,15 136,16 138,20 C134,26 126,26 120,24 Z" fill="currentColor" fillOpacity="0.18" />
      </svg>
    );
  }

  // Horizontal padrão (para divisórias elegantes)
  return (
    <svg
      viewBox="0 0 200 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`w-40 h-8 ${className}`}
      aria-hidden="true"
      style={{ opacity }}
    >
      <path d="M0,20 L80,20 M120,20 L200,20" opacity="0.4" />
      <path d="M80,20 C90,14 100,10 110,12 C108,18 100,20 90,20" fill="currentColor" fillOpacity="0.15" />
      <path d="M90,20 C100,20 108,22 110,28 C100,30 90,26 80,20" fill="currentColor" fillOpacity="0.15" />
      <circle cx="100" cy="20" r="2.5" fill="currentColor" />
    </svg>
  );
};
