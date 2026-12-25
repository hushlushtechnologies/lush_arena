"use client";
import { Button, ThemeMenu } from "@lush/ui";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/routing";
export function AuthTools() {
  const t = useTranslations("nav");
  const other = useLocale() === "ar" ? "en" : "ar";
  const router = useRouter();
  const path = usePathname();
  return <div className="flex items-center"><Button variant="ghost" size="sm" lang={other} onClick={() => router.replace(path, { locale: other })}>{other === "ar" ? "العربية" : "English"}</Button><ThemeMenu labels={{ title: t("theme"), light: t("light"), dark: t("dark"), system: t("system") }} /></div>;
}
