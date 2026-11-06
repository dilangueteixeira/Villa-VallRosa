"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { Locale } from "@/i18n/config";

type Item = { href: string; label: string };

export function MobileNav({
  items,
  cta,
  menu,
  close,
  locale,
  onOpenChange,
}: {
  items: Item[];
  cta: Item;
  menu: string;
  close: string;
  locale: Locale;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  // Bloqueia o scroll de fundo quando o menu está aberto, fecha no Escape e no redimensionamento para desktop
  useEffect(() => {
    if (open) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          setOpen(false);
        }
      };

      const handleResize = () => {
        if (window.innerWidth >= 1280) {
          setOpen(false);
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      window.addEventListener("resize", handleResize);

      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener("keydown", handleKeyDown);
        window.removeEventListener("resize", handleResize);
      };
    }
  }, [open]);

  // Painel de navegação móvel completo (renderizado via Portal no document.body)
  const menuPanel = (
    <div
      id="menu-movel"
      role="dialog"
      aria-modal="true"
      aria-label={menu}
      className="fixed inset-x-0 top-20 bottom-0 z-40 overflow-y-auto overscroll-contain bg-[#FAF7F2] border-t border-sand-deep/40 shadow-2xl transition-all"
    >
      <div className="flex min-h-full flex-col justify-between px-6 py-6 sm:px-8">
        <div className="flex flex-col">
          {/* Kicker editorial no topo do menu */}
          <div className="pb-3 border-b border-sand-deep/30">
            <span className="text-[10px] uppercase tracking-[0.28em] font-meta text-stone font-semibold">
              {locale === "en" ? "Explore Villa Val Rosa" : "Explorar Villa Val Rosa"}
            </span>
          </div>

          {/* Lista completa das 7 opções de navegação */}
          <nav aria-label="Navegação móvel" className="flex flex-col divide-y divide-sand-deep/30">
            {items.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                onClick={() => setOpen(false)}
                className="group flex items-center justify-between py-3.5 font-serif text-xl sm:text-2xl text-brown transition-colors hover:text-gold"
              >
                <span className="group-hover:translate-x-1 transition-transform duration-200">
                  {i.label}
                </span>
                <span
                  className="text-brass/40 font-meta text-xs transition-transform duration-200 group-hover:translate-x-1 group-hover:text-gold"
                  aria-hidden="true"
                >
                  →
                </span>
              </Link>
            ))}
          </nav>
        </div>

        {/* Ação principal de reserva e rodapé do menu */}
        <div className="mt-8 pt-4 border-t border-sand-deep/40 space-y-3 pb-6">
          <Link
            href={cta.href}
            onClick={() => setOpen(false)}
            className="flex h-11 w-full items-center justify-center rounded-xs bg-ink px-6 text-xs uppercase tracking-[0.2em] font-medium text-ivory shadow-md transition-all duration-300 hover:bg-gold hover:text-ivory active:translate-y-px font-meta"
          >
            {cta.label}
          </Link>
          <p className="text-center text-[11px] text-stone font-meta">
            Luanda · Zango 2 · Angola
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="xl:hidden flex items-center">
      {/* Botão de alternância (Hambúrguer quando fechado / Fechar quando aberto) */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="menu-movel"
        aria-label={open ? close : menu}
        className="inline-flex h-9 items-center justify-center gap-1.5 px-3 rounded-xs border border-sand-deep/70 bg-paper/85 text-[11px] sm:text-xs uppercase tracking-[0.16em] font-medium text-ink hover:text-gold hover:border-gold/60 shadow-2xs transition-all duration-200 select-none font-meta min-w-[36px]"
      >
        {open ? (
          <>
            <svg
              className="h-4 w-4 text-ink"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
            <span className="hidden sm:inline">{close}</span>
          </>
        ) : (
          <>
            <svg
              className="h-4 w-4 text-ink"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <span className="hidden sm:inline">{menu}</span>
          </>
        )}
      </button>

      {/* Renderização via Portal diretamente no document.body para que o painel ocupe toda a área abaixo do navbar sem ser cortado pelo contexto do header */}
      {open && createPortal(menuPanel, document.body)}
    </div>
  );
}
