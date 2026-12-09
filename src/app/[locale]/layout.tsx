import type { Metadata } from "next";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource-variable/manrope";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/700.css";
import "../globals.css";
import { locales } from "@/i18n/config";
import { getPage } from "@/i18n/dictionaries";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SiteEntrance } from "@/components/layout/SiteEntrance";

export const generateStaticParams = () => locales.map((locale) => ({ locale }));
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Villa ValRosa Resort", template: "%s | Villa ValRosa Resort" },
  description: "Resort em Zango 2, Luanda, Angola.",
  icons: { icon: "/favicon-villa-valrosa.png" },
};

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale, t } = await getPage(params);
  return (
    <html lang={locale} data-scroll-behavior="smooth">
      <body className="flex min-h-screen flex-col">
        <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-ivory focus:p-3">{t.nav.skip}</a>
        <Header locale={locale} t={t} />
        <main id="conteudo" className="flex-1"><SiteEntrance locale={locale}>{children}</SiteEntrance></main>
        <Footer locale={locale} t={t} />
      </body>
    </html>
  );
}
