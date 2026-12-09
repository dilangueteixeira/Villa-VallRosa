"use client";

import { useRouter } from "next/navigation";
import type { Locale } from "@/i18n/config";

export function BackButton({ locale, label, overlay = false }: { locale: Locale; label: string; overlay?: boolean }) {
  const router = useRouter();
  const home = `/${locale}`;

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push(home);
  }

  return (
    <button
      type="button"
      onClick={goBack}
      className={`${overlay ? "absolute left-4 top-4 z-20 sm:left-6 sm:top-6" : "mb-6"} inline-flex min-h-9 items-center gap-2 rounded-full border border-sand-deep/80 bg-paper/95 px-3.5 text-xs font-meta font-medium text-brown shadow-2xs transition hover:border-gold hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold`}
      aria-label={label}
    >
      <span aria-hidden="true">←</span>
      <span>{label}</span>
    </button>
  );
}
