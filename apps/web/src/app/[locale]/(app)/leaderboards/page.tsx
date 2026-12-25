import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Leaderboards } from "@/components/boards";
import { PageHead } from "@/components/shell";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("leaderboards"))("title") }; }
export default async function Page() { const t = await getTranslations("leaderboards"); return <><PageHead title={t("title")} lead={t("lead")} /><Leaderboards /></>; }
