import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Achievements } from "@/components/boards";
import { PageHead } from "@/components/shell";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("achievements"))("title") }; }
export default async function Page() { const t = await getTranslations("achievements"); return <><PageHead title={t("title")} lead={t("lead")} /><Achievements /></>; }
