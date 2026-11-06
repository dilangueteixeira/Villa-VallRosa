"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { Locale } from "@/i18n/config";

export function SiteEntrance({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const skipButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let startFrame = 0;
    let closeTimer = 0;
    const isHome = pathname === `/${locale}` || pathname === `/${locale}/`;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!isHome || reducedMotion || window.sessionStorage.getItem("villa-valrosa-intro-seen")) {
      startFrame = window.requestAnimationFrame(() => { setVisible(false); setLeaving(false); });
      return () => window.cancelAnimationFrame(startFrame);
    }

    window.sessionStorage.setItem("villa-valrosa-intro-seen", "1");
    startFrame = window.requestAnimationFrame(() => setVisible(true));
    closeTimer = window.setTimeout(() => {
      setLeaving(true);
      window.setTimeout(() => setVisible(false), 560);
    }, 2440);
    return () => {
      window.cancelAnimationFrame(startFrame);
      window.clearTimeout(closeTimer);
    };
  }, [locale, pathname]);

  useEffect(() => {
    if (visible) skipButton.current?.focus();
  }, [visible]);

  function skipIntro() {
    setLeaving(true);
    window.setTimeout(() => setVisible(false), 560);
  }

  return <>{children}{visible && <div className={`site-entrance${leaving ? " site-entrance--leaving" : ""}`} role="dialog" aria-modal="true" aria-label={locale === "pt" ? "Entrada Villa ValRosa" : "Villa ValRosa welcome"} onKeyDown={(event) => { if (event.key === "Escape") skipIntro(); if (event.key === "Tab") { event.preventDefault(); skipButton.current?.focus(); } }}>
    <div className="site-entrance__sun" aria-hidden="true" />
    <div className="site-entrance__content">
      {/* eslint-disable-next-line @next/next/no-img-element -- logo original servido sem transformação */}
      <img className="site-entrance__logo" src="/brand/logo.png" alt="Resort Villa ValRosa" width="1583" height="993" />
      <p className="site-entrance__welcome">{locale === "pt" ? "Um lugar para relaxar" : "A place to unwind"}</p>
    </div>
    <button ref={skipButton} className="site-entrance__skip" type="button" onClick={skipIntro}>{locale === "pt" ? "Saltar introdução" : "Skip intro"}</button>
  </div>}</>;
}
