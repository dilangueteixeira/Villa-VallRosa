"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { Locale } from "@/i18n/config";

export function SiteEntrance({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [phrase, setPhrase] = useState("");

  useEffect(() => {
    let startFrame = 0;
    let closeTimer = 0;
    let hideTimer = 0;
    const isHome = pathname === `/${locale}` || pathname === `/${locale}/`;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem("villa-valrosa-intro-seen") === "1";
    } catch {
      // O site continua a funcionar mesmo quando o navegador bloqueia o armazenamento da sessão.
    }

    if (!isHome || reducedMotion || alreadySeen) {
      setVisible(false);
      setLeaving(false);
      return () => window.cancelAnimationFrame(startFrame);
    }

    try {
      window.sessionStorage.setItem("villa-valrosa-intro-seen", "1");
    } catch {
      // A introdução é apenas decorativa e não depende do armazenamento.
    }
    const phrases = locale === "pt"
      ? ["Um lugar para relaxar", "O seu tempo, ao seu ritmo", "Bem-vindo à Villa ValRosa", "A tranquilidade começa aqui"]
      : ["A place to unwind", "Your time, at your pace", "Welcome to Villa ValRosa", "Let the calm begin"];
    setPhrase(phrases[Math.floor(Math.random() * phrases.length)]);
    startFrame = window.requestAnimationFrame(() => setVisible(true));
    closeTimer = window.setTimeout(() => {
      setLeaving(true);
      hideTimer = window.setTimeout(() => setVisible(false), 260);
    }, 850);
    return () => {
      window.cancelAnimationFrame(startFrame);
      window.clearTimeout(closeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [locale, pathname]);

  return <>{children}{visible && <div className={`site-entrance${leaving ? " site-entrance--leaving" : ""}`} aria-hidden="true">
    <div className="site-entrance__content">
      {/* eslint-disable-next-line @next/next/no-img-element -- logo original servido sem transformação */}
      <img className="site-entrance__logo" src="/brand/logo.png" alt="Resort Villa ValRosa" width="1583" height="993" />
      <div className="site-entrance__loader" aria-hidden="true"><span/><span/><span/></div>
      <p className="site-entrance__welcome">{phrase}</p>
    </div>
  </div>}</>;
}
