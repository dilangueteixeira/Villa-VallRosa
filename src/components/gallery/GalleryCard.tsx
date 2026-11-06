"use client";

import Image from "next/image";
import type { Picture } from "@/config/photos";
import type { Locale } from "@/i18n/config";

interface GalleryCardProps {
  photo: Picture;
  index: number;
  total: number;
  locale: Locale;
  onClick: () => void;
  ratio?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  showCaption?: boolean;
  tone?: "brass" | "palm" | "gold" | "terracotta";
}

export function GalleryCard({
  photo,
  index,
  total,
  locale,
  onClick,
  ratio = "aspect-[4/3]",
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
  priority = false,
  className = "",
  showCaption = false,
  tone = "brass",
}: GalleryCardProps) {
  const altText = photo.alt[locale] || photo.alt.pt;
  const captionText = photo.caption?.[locale];
  const tagText = photo.tag?.[locale];

  const toneBorders: Record<string, string> = {
    brass: "group-hover:border-brass/70 group-hover:shadow-brass/10",
    palm: "group-hover:border-palm/70 group-hover:shadow-palm/10",
    gold: "group-hover:border-gold/70 group-hover:shadow-gold/10",
    terracotta: "group-hover:border-terracotta/70 group-hover:shadow-terracotta/10",
  };

  const activeBorder = toneBorders[tone] ?? toneBorders.brass;

  return (
    <figure className={`group flex flex-col ${className}`}>
      {/* Container interativo da imagem */}
      <button
        type="button"
        onClick={onClick}
        aria-label={`${locale === "en" ? "Expand photograph" : "Ampliar fotografia"}: ${altText}`}
        className={`relative w-full overflow-hidden rounded-xs border border-sand-deep/70 bg-paper/60 shadow-2xs transition-all duration-500 ease-out hover:shadow-md focus-visible:outline-2 focus-visible:outline-brass text-left cursor-pointer ${activeBorder} ${ratio}`}
      >
        {/* Imagem otimizada */}
        <Image
          src={photo.src}
          alt={altText}
          fill
          priority={priority}
          sizes={sizes}
          className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />

        {/* Gradiente subtil inferior para legibilidade da etiqueta e atmosfera crepuscular */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-ink/60 via-ink/10 to-transparent opacity-40 transition-opacity duration-500 group-hover:opacity-75"
          aria-hidden="true"
        />

        {/* Etiqueta / Número da foto no canto superior esquerdo */}
        <div className="absolute top-3 left-3 sm:top-3.5 sm:left-3.5 z-10 flex items-center gap-2">
          {tagText ? (
            <span className="inline-flex items-center gap-1.5 rounded-xs bg-ink/75 px-2.5 py-1 text-[10px] sm:text-[11px] font-meta uppercase tracking-[0.2em] text-[#E8D8B8] backdrop-blur-xs border border-ivory/15 shadow-xs">
              <span className="h-1 w-1 rounded-full bg-brass" />
              {tagText}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-xs bg-ink/75 px-2 py-0.5 text-[10px] font-meta uppercase tracking-widest text-ivory/80 backdrop-blur-xs border border-ivory/10">
              {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
          )}
        </div>

        {/* Ícone de lupa / expandir no canto superior direito no hover */}
        <div className="absolute top-3 right-3 sm:top-3.5 sm:right-3.5 z-10 opacity-0 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 translate-y-1">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink/80 text-ivory backdrop-blur-xs border border-ivory/20 shadow-sm">
            <svg
              className="h-3.5 w-3.5 text-[#E8D8B8]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7"
              />
            </svg>
          </span>
        </div>

        {/* Legenda discreta no rodapé interno da foto visível no hover */}
        <div className="absolute bottom-3 left-3 right-3 sm:bottom-3.5 sm:left-3.5 sm:right-3.5 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100 hidden sm:block">
          <p className="line-clamp-1 font-serif italic text-xs sm:text-sm text-ivory drop-shadow-sm font-light">
            {captionText || altText}
          </p>
        </div>
      </button>

      {/* Legenda externa editorial (opcional) */}
      {showCaption && (captionText || altText) && (
        <figcaption className="mt-2.5 px-1 space-y-1">
          <p className="font-serif italic text-sm sm:text-base text-brown font-normal leading-snug">
            {captionText || altText}
          </p>
        </figcaption>
      )}
    </figure>
  );
}
