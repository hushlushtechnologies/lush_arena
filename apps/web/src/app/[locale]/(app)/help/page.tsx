import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Help } from "@/components/help";
import { PageHead } from "@/components/shell";
import { get } from "@/lib/server";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("help"))("title") }; }
export default async function Page() { const [t, faqs] = await Promise.all([getTranslations("help"), get<{ id: string; topic: string; question: string; answer: string }[]>("/content/faqs")]); return <><PageHead title={t("title")} lead={t("lead")} /><Suspense><Help faqs={faqs} /></Suspense></>; }
