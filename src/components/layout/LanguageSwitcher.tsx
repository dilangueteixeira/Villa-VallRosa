"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, type Locale } from "@/i18n/config";

const names: Record<Locale, { short: string; full: string }> = {
  pt: { short: "PT", full: "Português" },
  en: { short: "EN", full: "English" },
};

/**
 * Seletor de idioma refinado (PT / EN).
 * Uniformizado com o sistema visual do navbar:
 * - Altura h-9 (36px) alinhada com o botão de reserva.
 * - Tipografia font-meta text-xs uppercase tracking-[0.16em].
 * - Cantos rounded-xs coerentes com a identidade editorial.
 */
export function LanguageSwitcher({
  locale,
  label,
  className = "",
}: {
  locale: Locale;
  label: string;
  className?: string;
}) {
  const pathname = usePathname();
  const rest = pathname.split("/").slice(2).join("/");

  return (
    <nav
      aria-label={label}
      className={`inline-flex h-9 items-center rounded-xs border border-sand-deep/70 bg-paper/85 p-0.5 shadow-2xs backdrop-blur-xs font-meta select-none ${className}`}
    >
      {locales.map((l) => {
        const isActive = l === locale;
        return (
          <Link
            key={l}
            href={`/${l}${rest ? `/${rest}` : ""}`}
            lang={l}
            hrefLang={l}
            aria-label={names[l].full}
            aria-current={isActive ? "true" : undefined}
            className={`flex h-full items-center justify-center px-2.5 text-[11px] sm:text-xs uppercase tracking-[0.16em] font-medium transition-all duration-200 rounded-[2px] ${
              isActive
                ? "bg-ink text-ivory font-semibold shadow-2xs"
                : "text-stone/80 hover:text-ink hover:bg-sand/35"
            }`}
          >
            {names[l].short}
          </Link>
        );
      })}
    </nav>
  );
}
