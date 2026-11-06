import Link from "next/link";
import { navItems } from "@/config/site";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/messages/pt";
import { Logo } from "./Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileNav } from "./MobileNav";

/** Navegação principal com fundo sólido constante e logótipo centrado. */
export function Header({ locale, t }: { locale: Locale; t: Dictionary }) {
  const hasPng = true;
  const allItems = navItems.map((n) => ({
    href: localePath(locale, n.path),
    label: t.nav[n.key],
  }));

  // Distribuição solicitada: 4 opções à esquerda e 3 opções à direita
  const leftItems = allItems.slice(0, 4);
  const rightItems = allItems.slice(4, 7);

  const cta = {
    href: localePath(locale, "/reservas"),
    label: t.common.book,
  };

  const linkStyle = "relative text-[11px] xl:text-xs uppercase tracking-[0.16em] xl:tracking-[0.2em] font-medium text-ink/90 transition-colors duration-300 hover:text-gold py-1 after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-gold after:transition-all after:duration-300 hover:after:w-full whitespace-nowrap";

  const ctaStyle = "inline-flex h-9 items-center justify-center bg-ink px-3.5 xl:px-5 rounded-xs border border-ink text-[11px] xl:text-xs uppercase tracking-[0.16em] xl:tracking-[0.18em] font-medium text-ivory shadow-2xs transition-all duration-300 hover:bg-gold hover:border-gold hover:text-ivory active:translate-y-px whitespace-nowrap font-meta";

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 border-b border-sand-deep/50 bg-ivory shadow-2xs"
    >
      <div className="relative mx-auto flex h-20 w-full max-w-[1440px] items-center px-4 sm:px-6 xl:px-10">
        {/* ─── NAVEGAÇÃO DESKTOP (lg:grid) ────────────────────────────────────────── */}
        <div className="hidden xl:grid w-full grid-cols-[1fr_auto_1fr] items-center font-meta h-full">
          {/* Lado esquerdo (1fr): Seletor PT/EN na extrema esquerda + 4 opções de navegação */}
          <div className="flex items-center justify-between pr-4 xl:pr-10">
            {/* Seletor de idioma uniformizado na extrema esquerda */}
            <div className="flex items-center shrink-0">
              <LanguageSwitcher locale={locale} label={t.common.language} />
            </div>

            <nav
              aria-label="Navegação principal esquerda"
              className="flex items-center gap-3.5 xl:gap-7"
            >
              {leftItems.map((item) => (
                <Link key={item.href} href={item.href} className={linkStyle}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Centro geométrico (auto): Logótipo original centrado no ecrã */}
          <div className="flex items-center justify-center shrink-0 px-2">
            <Logo
              href={localePath(locale)}
              size="header"
              hasPng={hasPng}
              className="hover:opacity-90 transition-opacity"
            />
          </div>

          {/* Lado direito (1fr): 3 opções de navegação junto ao logótipo + Botão Pedir Reserva na extrema direita */}
          <div className="flex items-center justify-between pl-4 xl:pl-10">
            <nav
              aria-label="Navegação principal direita"
              className="flex items-center gap-3.5 xl:gap-7"
            >
              {rightItems.map((item) => (
                <Link key={item.href} href={item.href} className={linkStyle}>
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center shrink-0">
              {/* Botão Pedir Reserva com estilo adaptado ao estado do navbar */}
              <Link
                href={cta.href}
                className={ctaStyle}
              >
                {cta.label}
              </Link>
            </div>
          </div>
        </div>

        {/* ─── NAVEGAÇÃO MOBILE (lg:hidden) ────────────────────────────────────────── */}
        <div className="grid xl:hidden w-full grid-cols-[1fr_auto_1fr] items-center">
          {/* Extremidade esquerda: Seletor PT/EN */}
          <div className="flex items-center justify-start z-10 shrink-0">
            <LanguageSwitcher locale={locale} label={t.common.language} />
          </div>

          {/* Centro geométrico: Logótipo rigorosamente centrado */}
          <div className="flex items-center justify-center shrink-0">
            <Logo
              href={localePath(locale)}
              size="header"
              hasPng={hasPng}
              className="hover:opacity-90 transition-opacity"
            />
          </div>

          {/* Extremidade direita: Botão Hambúrguer / Fechar */}
          <div className="flex items-center justify-end z-10 shrink-0">
            <MobileNav
              items={allItems}
              cta={cta}
              menu={t.nav.menu}
              close={t.nav.close}
              locale={locale}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
