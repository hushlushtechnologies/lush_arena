import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { MembershipView, type Plan } from "@/components/membership";
import { PageHead } from "@/components/shell";
import { get } from "@/lib/server";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("membership"))("title") }; }
export default async function Page() { const [t, plans] = await Promise.all([getTranslations("membership"), get<Plan[]>("/plans")]); return <><PageHead title={t("title")} lead={t("lead")} /><MembershipView plans={plans} /></>; }
