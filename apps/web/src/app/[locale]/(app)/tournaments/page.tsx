import { Empty } from "@lush/ui";
import { Trophy } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { EventCard, type EventRow } from "@/components/events";
import { PageHead } from "@/components/shell";
import { get } from "@/lib/server";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("events"))("title") }; }
export default async function EventsPage() {
  const [t, events] = await Promise.all([getTranslations("events"), get<EventRow[]>("/events")]);
  return <><PageHead title={t("title")} lead={t("lead")} />{events.length === 0 ? <Empty icon={Trophy} title={t("none")}>{t("noneHint")}</Empty> : <div className="space-y-9">{(["live", "upcoming", "ended"] as const).map((s) => { const list = events.filter((e) => e.state === s); return list.length > 0 && <section key={s} aria-labelledby={s}><h2 id={s} className="mb-3 text-xl">{t(`headings.${s}`)}</h2><div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{list.map((e) => <EventCard key={e.id} event={e} />)}</div></section>; })}</div>}</>;
}
