export const locales = ["pt", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "pt";
export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);
export const localePath = (locale: Locale, path = "") => `/${locale}${path}`;
