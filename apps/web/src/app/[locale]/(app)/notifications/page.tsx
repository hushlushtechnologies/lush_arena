import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Notifications } from "@/components/notifications";
import { PageHead } from "@/components/shell";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("notifications"))("title") }; }
export default async function Page() { const t = await getTranslations("notifications"); return <><PageHead title={t("title")} lead={t("lead")} /><Notifications /></>; }
