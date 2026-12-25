import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Wallet } from "@/components/wallet";
import { PageHead } from "@/components/shell";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("wallet"))("title") }; }
export default async function Page() { const t = await getTranslations("wallet"); return <><PageHead title={t("title")} lead={t("lead")} /><Wallet /></>; }
