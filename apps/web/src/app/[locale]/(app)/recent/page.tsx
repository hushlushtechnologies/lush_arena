import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Recent } from "@/components/library";
import { PageHead } from "@/components/shell";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("recent"))("title") }; }
export default async function Page() { const t = await getTranslations("recent"); return <><PageHead title={t("title")} lead={t("lead")} /><Recent /></>; }
