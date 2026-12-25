import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Favourites } from "@/components/library";
import { PageHead } from "@/components/shell";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("favourites"))("title") }; }
export default async function Page() { const t = await getTranslations("favourites"); return <><PageHead title={t("title")} lead={t("lead")} /><Favourites /></>; }
