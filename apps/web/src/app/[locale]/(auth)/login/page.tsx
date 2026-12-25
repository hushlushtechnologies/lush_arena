import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { LoginForm, ResetDone } from "@/components/auth-forms";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("auth"))("titles.login") }; }
export default async function Page() { const t = await getTranslations("auth"); return <><h1 className="mb-1.5 text-3xl">{t("titles.login")}</h1><p className="mb-6 text-muted">{t("leads.login")}</p><Suspense><ResetDone /><LoginForm /></Suspense></>; }
