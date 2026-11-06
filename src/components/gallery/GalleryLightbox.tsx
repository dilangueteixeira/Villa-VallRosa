"use client";

import { useEffect, useCallback, useState, useRef } from "react";
import Image from "next/image";
import type { Picture } from "@/config/photos";
import type { Locale } from "@/i18n/config";

interface GalleryLightboxProps {
  photos: Picture[];
  currentIndex: number | null;
  onClose: () => void;
  locale: Locale;
}

export function GalleryLightbox({
  photos,
  currentIndex,
  onClose,
  locale,
}: GalleryLightboxProps) {
  const [index, setIndex] = useState<number>(currentIndex ?? 0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchStartY, setTouchStartY] = useState<number | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync index when currentIndex changes from props
  useEffect(() => {
    if (currentIndex !== null) {
      setIndex(currentIndex);
      setIsLoaded(false);
    }
  }, [currentIndex]);

  const isOpen = currentIndex !== null && photos.length > 0;
  const currentPhoto = isOpen ? photos[index] : null;

  const goToPrev = useCallback(() => {
    setIsLoaded(false);
    setIndex((prev) => (prev > 0 ? prev - 1 : photos.length - 1));
  }, [photos.length]);

  const goToNext = useCallback(() => {
    setIsLoaded(false);
    setIndex((prev) => (prev < photos.length - 1 ? prev + 1 : 0));
  }, [photos.length]);

  // Keyboard navigation & body scroll lock
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goToNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, goToPrev, goToNext, onClose]);

  // Touch gesture handlers for mobile swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
    setTouchStartY(e.touches[0].clientY);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null || touchStartY === null) return;
    const diffX = touchStartX - e.changedTouches[0].clientX;
    const diffY = touchStartY - e.changedTouches[0].clientY;

    // Horizontal swipe threshold: 45px, and horizontal move greater than vertical
    if (Math.abs(diffX) > 45 && Math.abs(diffX) > Math.abs(diffY)) {
      if (diffX > 0) {
        goToNext();
      } else {
        goToPrev();
      }
    }
    setTouchStartX(null);
    setTouchStartY(null);
  };

  if (!isOpen || !currentPhoto) return null;

  const altText = currentPhoto.alt[locale] || currentPhoto.alt.pt;
  const captionText = currentPhoto.caption?.[locale];
  const tagText = currentPhoto.tag?.[locale];

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={locale === "en" ? "Image viewer" : "Visualizador de imagem"}
      className="fixed inset-0 z-[100] flex flex-col justify-between bg-ink/95 backdrop-blur-md select-none transition-opacity duration-300"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* ─── TOPO: BARRA DE CONTROLO EDITORIAL ─── */}
      <header className="relative z-20 flex items-center justify-between px-5 py-4 sm:px-8 border-b border-ivory/10 bg-gradient-to-b from-ink/90 to-transparent">
        {/* Etiqueta e Contador */}
        <div className="flex items-center gap-3">
          {tagText && (
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-brass/40 bg-ivory/10 px-3 py-0.5 text-[11px] font-meta uppercase tracking-[0.2em] text-[#E8D8B8]">
              <span className="h-1 w-1 rounded-full bg-brass" />
              {tagText}
            </span>
          )}
          <span className="font-meta text-xs sm:text-sm font-medium tracking-widest text-ivory/70">
            <span className="font-serif text-base sm:text-lg text-[#E8D8B8] font-normal">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="mx-1 text-ivory/30">/</span>
            {String(photos.length).padStart(2, "0")}
          </span>
        </div>

        {/* Marca central discreta */}
        <div className="hidden md:flex items-center gap-2 text-ivory/50 text-xs font-meta uppercase tracking-[0.25em]">
          <span>Villa Val Rosa</span>
          <span className="text-brass/60">·</span>
          <span>Resort</span>
        </div>

        {/* Botão Fechar com atalho visual */}
        <div className="flex items-center gap-3">
          <span className="hidden lg:inline-block text-[11px] font-meta uppercase tracking-widest text-ivory/40">
            Esc
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={locale === "en" ? "Close viewer" : "Fechar visualizador"}
            className="group flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-ivory/15 bg-ivory/10 text-ivory/85 transition-all duration-200 hover:border-brass/70 hover:bg-brass/25 hover:text-ivory focus-visible:outline-2 focus-visible:outline-brass cursor-pointer"
          >
            <svg
              className="h-5 w-5 transition-transform duration-200 group-hover:rotate-90"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.75}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </header>

      {/* ─── CENTRO: ÁREA DA IMAGEM COM NAVEGAÇÃO ─── */}
      <div className="relative flex-1 flex items-center justify-center p-3 sm:p-6 md:p-8 overflow-hidden">
        {/* Botão Anterior */}
        {photos.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goToPrev();
            }}
            aria-label={locale === "en" ? "Previous image" : "Fotografia anterior"}
            className="absolute left-3 sm:left-6 z-20 flex h-11 w-11 sm:h-13 sm:w-13 items-center justify-center rounded-full border border-ivory/20 bg-ink/60 text-ivory/90 backdrop-blur-md shadow-lg transition-all duration-200 hover:border-brass/70 hover:bg-brass/30 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-brass cursor-pointer"
          >
            <svg
              className="h-5 w-5 sm:h-6 sm:w-6 -translate-x-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}

        {/* Imagem Principal Centralizada */}
        <div
          className="relative max-h-full max-w-full flex items-center justify-center cursor-default"
          style={{
            width: "min(100%, 1200px)",
            height: "min(78vh, 850px)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <Image
            key={currentPhoto.src}
            src={currentPhoto.src}
            alt={altText}
            fill
            priority
            sizes="(min-width: 1280px) 1200px, 95vw"
            className={`object-contain transition-opacity duration-300 ease-out ${
              isLoaded ? "opacity-100 scale-100" : "opacity-0 scale-[0.99]"
            }`}
            onLoad={() => setIsLoaded(true)}
          />
        </div>

        {/* Botão Seguinte */}
        {photos.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goToNext();
            }}
            aria-label={locale === "en" ? "Next image" : "Fotografia seguinte"}
            className="absolute right-3 sm:right-6 z-20 flex h-11 w-11 sm:h-13 sm:w-13 items-center justify-center rounded-full border border-ivory/20 bg-ink/60 text-ivory/90 backdrop-blur-md shadow-lg transition-all duration-200 hover:border-brass/70 hover:bg-brass/30 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-brass cursor-pointer"
          >
            <svg
              className="h-5 w-5 sm:h-6 sm:w-6 translate-x-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}
      </div>

      {/* ─── RODAPÉ: LEGENDA EDITORIAL & METADADOS ─── */}
      <footer className="relative z-20 px-5 py-4 sm:px-8 border-t border-ivory/10 bg-gradient-to-t from-ink/95 via-ink/80 to-transparent">
        <div className="mx-auto max-w-4xl text-center space-y-1.5">
          {captionText && (
            <p className="font-serif italic text-base sm:text-lg text-[#E8D8B8] font-normal leading-relaxed drop-shadow-sm">
              &ldquo;{captionText}&rdquo;
            </p>
          )}
          <p className="font-sans text-xs sm:text-sm text-ivory/70 max-w-2xl mx-auto leading-normal">
            {altText}
          </p>
        </div>

        {/* Mini-navegação por pontos em mobile ou desktops */}
        {photos.length > 1 && (
          <div className="mt-3 flex items-center justify-center gap-1.5">
            {photos.map((p, i) => (
              <button
                key={p.src}
                type="button"
                onClick={() => {
                  setIsLoaded(false);
                  setIndex(i);
                }}
                aria-label={`${locale === "en" ? "View photo" : "Ver fotografia"} ${i + 1}`}
                className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                  i === index
                    ? "w-6 bg-brass"
                    : "w-1.5 bg-ivory/30 hover:bg-ivory/60"
                }`}
              />
            ))}
          </div>
        )}
      </footer>
    </div>
  );
}
