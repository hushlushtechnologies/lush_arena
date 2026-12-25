import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/shell";
import { Settings } from "@/components/settings";
import { SECTIONS, type Section } from "@/lib/sections";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("settings"))("title") }; }
export default async function Page({ params }: { params: Promise<{ section?: string[] }> }) {
  const s = ((await params).section?.[0] ?? "profile") as Section;
  if (!SECTIONS.includes(s)) notFound();
  const t = await getTranslations("settings");
  return <><PageHead title={t("title")} /><Settings section={s} /></>;
}
