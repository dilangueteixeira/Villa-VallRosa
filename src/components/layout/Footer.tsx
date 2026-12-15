import { existsSync } from "node:fs";
import path from "node:path";
import Link from "next/link";
import { navItems } from "@/config/site";
import { localePath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/messages/pt";
import { getPublicSiteSettings } from "@/lib/public-settings";
import { Logo } from "./Logo";
import { NewsletterSignup } from "./NewsletterSignup";

export async function Footer({ locale, t }: { locale: Locale; t: Dictionary }) {
  const site = await getPublicSiteSettings();
  const hasPng = existsSync(
    path.join(process.cwd(), "public", "brand", "logo.png"),
  );
  const link = "hover:text-gold transition-colors duration-200";
  return (
    <footer className="relative bg-sand/70 py-16 transition-colors overflow-hidden">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 md:grid-cols-12 relative z-10">
        <div className="space-y-4 md:col-span-5">
          <Logo href={localePath(locale)} size="footer" hasPng={hasPng} />
          <p className="max-w-sm text-sm leading-relaxed text-stone">
            {site.address}
          </p>
          <p className="text-xs tracking-wider text-stone/80 uppercase font-meta">
            Luanda · Angola · Plus Code {site.plusCode}
          </p>
        </div>
        <nav aria-label={t.common.footerTitle} className="md:col-span-3">
          <p className="mb-4 font-serif text-xl font-medium text-brown">
            {t.common.footerTitle}
          </p>
          <ul className="space-y-2.5 text-sm text-stone font-sans">
            {[...navItems, { key: "booking", path: "/reservas" } as const].map(
              (n) => (
                <li key={n.key}>
                  <Link href={localePath(locale, n.path)} className={`${link}`}>
                    {t.nav[n.key]}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>
        <div className="md:col-span-4">
          <p className="mb-4 font-serif text-xl font-medium text-brown">
            {t.common.footerContact}
          </p>
          <ul className="space-y-3 text-sm text-stone font-sans">
            <li className="flex items-start gap-2">
              <span className="font-medium text-brown font-meta text-xs uppercase tracking-wider">
                {t.contact.labels.phone}:
              </span>
              <a href={`tel:${site.phone}`} className={`${link}`}>
                {site.phoneDisplay}
              </a>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-medium text-brown font-meta text-xs uppercase tracking-wider">
                {t.contact.labels.whatsapp}:
              </span>
              <a
                href={`https://wa.me/${site.whatsapp}`}
                className={`${link}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {site.phoneDisplay}
              </a>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-medium text-brown font-meta text-xs uppercase tracking-wider">
                {t.contact.labels.email}:
              </span>
              <a href={`mailto:${site.email}`} className={`${link} break-all`}>
                {site.email}
              </a>
            </li>
<li className="flex items-start gap-2"><span className="font-medium text-brown font-meta text-xs uppercase tracking-wider">{t.contact.labels.social}:</span><span className="flex flex-wrap gap-x-3 gap-y-1">{site.social.map((s) => (<a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className={link}>{s.name}</a>))}</span></li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-12 max-w-6xl border-t border-sand-deep/70 px-5 pt-10 sm:px-8">
        <NewsletterSignup locale={locale} copy={t.newsletter} source="footer" compact />
      </div>
    </footer>
  );
}
