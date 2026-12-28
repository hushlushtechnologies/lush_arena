import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Toy } from "@/components/art";
import { BotState } from "@/components/bot";
import { EventCard, type EventRow } from "@/components/events";
import { get } from "@/lib/server";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("events"))("title") }; }
export default async function EventsPage() {
  const [t, events] = await Promise.all([getTranslations("events"), get<EventRow[]>("/events")]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:gap-6.5">
      <header className="relative isolate flex min-h-40 items-center overflow-hidden rounded-xl bg-violet text-white md:min-h-52">
        <Toy name="trophy" eager sizes="260px" className="absolute -bottom-6 end-2 -z-10 w-38 md:end-[7%] md:w-60" /><Toy name="target" eager sizes="130px" className="absolute end-[31%] top-6 -z-10 w-28 max-lg:hidden" />
        <div className="max-w-[62%] p-5 md:p-8"><h1 className="text-[clamp(2.25rem,1.5rem+2.6vw,4rem)] uppercase leading-[.94] rtl:text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] rtl:leading-snug">{t("title")}</h1><p className="mt-2.5 max-w-[38ch] text-sm font-medium md:text-[15px]">{t("lead")}</p></div>
      </header>
      {events.length === 0 ? <BotState pose="sleep" title={t("none")}>{t("noneHint")}</BotState> : (["live", "upcoming", "ended"] as const).map((s) => { const list = events.filter((e) => e.state === s); return list.length > 0 && <section key={s} aria-labelledby={s}><h2 id={s} className="mb-3 text-[19px]">{t(`headings.${s}`)}</h2><div className="grid gap-2 md:grid-cols-2 md:gap-3 2xl:grid-cols-3">{list.map((e) => <EventCard key={e.id} event={e} />)}</div></section>; })}
    </div>
  );
}
