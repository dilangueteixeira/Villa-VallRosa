"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/messages/pt";

type Copy = Dictionary["newsletter"];

export function NewsletterSignup({ locale, copy, source = "home", compact = false }: {
  locale: Locale;
  copy: Copy;
  source?: "home" | "footer";
  compact?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setMessage("");
    setSuccess(false);

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.get("email"),
          consent: data.get("consent") === "on",
          source,
          website: data.get("website"),
        }),
      });
      if (!response.ok) throw new Error(copy.error);
      form.reset();
      setMessage(copy.success);
      setSuccess(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : copy.error);
    } finally {
      setBusy(false);
    }
  }

  const input = "min-h-12 w-full rounded-sm border border-sand-deep bg-paper px-4 py-3 text-sm text-ink outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20";

  return (
    <div className={compact ? "" : "grid gap-8 md:grid-cols-12 md:items-end"}>
      <div className={compact ? "mb-5" : "md:col-span-5"}>
        <p className="font-meta text-[10px] uppercase tracking-[.2em] text-gold">{copy.kicker}</p>
        <h2 className={compact ? "mt-2 font-serif text-2xl text-brown" : "mt-3 max-w-md font-serif text-4xl leading-[1.05] text-brown sm:text-5xl"}>{copy.title}</h2>
        <p className={compact ? "mt-2 max-w-2xl text-sm leading-6 text-stone" : "mt-4 max-w-md text-sm leading-6 text-stone"}>{copy.intro}</p>
      </div>
      <form onSubmit={submit} className={compact ? "" : "md:col-span-6 md:col-start-7"}>
        <label htmlFor={`newsletter-email-${source}`} className="mb-2 block text-xs font-medium text-brown">{copy.emailLabel}</label>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <input id={`newsletter-email-${source}`} name="email" type="email" autoComplete="email" maxLength={254} required placeholder={copy.emailPlaceholder} className={input} />
          <button type="submit" disabled={busy} className="min-h-12 rounded-sm bg-palm px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-palm-soft disabled:cursor-wait disabled:opacity-60">
            {busy ? copy.submitting : copy.submit}
          </button>
        </div>
        <label className="mt-4 flex cursor-pointer items-start gap-3 text-xs leading-5 text-stone">
          <input name="consent" type="checkbox" required className="mt-1 h-4 w-4 shrink-0 accent-palm" />
          <span>{copy.consent}</span>
        </label>
        <p className="mt-2 pl-7 text-xs leading-5 text-stone">{copy.withdrawal} <Link href={localePath(locale, "/contactos")} className="underline decoration-sand-deep underline-offset-2 hover:text-brown">{locale === "pt" ? "Contactos" : "Contact"}</Link></p>
        <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
          <label htmlFor={`newsletter-website-${source}`}>Website</label>
          <input id={`newsletter-website-${source}`} name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>
        <p role="status" aria-live="polite" className={`mt-3 min-h-5 text-sm ${success ? "text-palm" : "text-terracotta"}`}>{message}</p>
      </form>
    </div>
  );
}
