import "../globals.css";
import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Theme } from "@/components/theme";
import { routing } from "@/i18n/routing";
import { fonts } from "@/lib/fonts";
import { getMe } from "@/lib/server";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: hasLocale(routing.locales, locale) ? locale : "en", namespace: "common" });
  return { title: { default: `Nexora Gaming · ${t("tagline")}`, template: "%s · Nexora Gaming" }, description: t("description"), applicationName: "Nexora Gaming", alternates: { languages: { en: "/", ar: "/ar" } }, openGraph: { type: "website", siteName: "Nexora Gaming", locale: locale === "ar" ? "ar_AE" : "en_AE" }, twitter: { card: "summary_large_image" } };
}
export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const me = await getMe();
  return (
    <html lang={locale} className={fonts} dir={locale === "ar" ? "rtl" : "ltr"} data-accent={me?.accent ?? undefined} suppressHydrationWarning>
      <body><NextIntlClientProvider messages={null}><Theme>{children}</Theme></NextIntlClientProvider></body>
    </html>
  );
}
