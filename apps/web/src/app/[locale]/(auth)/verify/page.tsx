import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { VerifyForm } from "@/components/auth-forms";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("auth"))("titles.verify") }; }
export default async function Page() { const t = await getTranslations("auth"); return <><h1 className="mb-1.5 text-3xl">{t("titles.verify")}</h1><p className="mb-6 text-muted">{t("leads.verify")}</p><Suspense><VerifyForm /></Suspense></>; }
