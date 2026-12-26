import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BotState } from "@/components/bot";
import { PANEL } from "@/components/panel";
import { PageHead } from "@/components/shell";
import { Day } from "@/components/text";
import { get } from "@/lib/server";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("mailbox"))("title"), robots: { index: false } }; }
/** Local development only: the API answers 404 in production, which turns this into the not-found page. */
export default async function Page({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  const [t, mail] = await Promise.all([getTranslations("mailbox"), get<{ id: string; to: string; subject: string; body: string; createdAt: string }[]>("/auth/local/mailbox", { email })]);
  return <div className="mx-auto max-w-3xl"><PageHead title={t("title")} lead={t("lead")} />{mail.length === 0 ? <BotState pose="search" title={t("empty")}>{t("emptyHint")}</BotState> : <ul className="space-y-3">{mail.map((m) => <li key={m.id} className={`${PANEL} p-4 md:p-5`}><p className="flex flex-wrap items-baseline justify-between gap-2 font-medium">{m.subject}<span className="text-xs font-normal text-muted"><Day at={m.createdAt} time /></span></p><p className="mb-3 text-[13px] text-muted">{t("to")} <bdi>{m.to}</bdi></p><p className="whitespace-pre-wrap text-sm">{m.body}</p></li>)}</ul>}</div>;
}
