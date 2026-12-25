import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Friends } from "@/components/friends";
import { PageHead } from "@/components/shell";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("friends"))("title") }; }
export default async function Page() { const t = await getTranslations("friends"); return <><PageHead title={t("title")} lead={t("lead")} /><Friends /></>; }
