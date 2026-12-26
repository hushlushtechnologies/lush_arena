import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Image from "next/image";
import eventsArt from "@/art/card-events-v1.webp";
import { BotState } from "@/components/bot";
import { EventCard, type EventRow } from "@/components/events";
import { get } from "@/lib/server";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("events"))("title") }; }
export default async function EventsPage() {
  const [t, events] = await Promise.all([getTranslations("events"), get<EventRow[]>("/events")]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:gap-6.5">
      <header className="relative isolate flex min-h-40 items-center overflow-hidden rounded-xl bg-[#4c1d95] text-white md:min-h-52">
        <Image src={eventsArt} alt="" unoptimized loading="eager" className="absolute inset-y-0 end-0 -z-10 h-full w-auto max-w-none object-cover [mask-image:linear-gradient(to_right,transparent,#000_30%)] rtl:-scale-x-100 max-md:end-[-28%]" />
        <div className="max-w-[62%] p-5 md:p-8"><h1 className="text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] font-bold leading-none tracking-[-.03em] rtl:leading-[1.2] rtl:tracking-normal">{t("title")}</h1><p className="mt-2.5 max-w-[38ch] text-sm font-medium md:text-[15px]">{t("lead")}</p></div>
      </header>
      {events.length === 0 ? <BotState pose="sleep" title={t("none")}>{t("noneHint")}</BotState> : (["live", "upcoming", "ended"] as const).map((s) => { const list = events.filter((e) => e.state === s); return list.length > 0 && <section key={s} aria-labelledby={s}><h2 id={s} className="mb-3 text-[19px]">{t(`headings.${s}`)}</h2><div className="grid gap-2 md:grid-cols-2 md:gap-3 2xl:grid-cols-3">{list.map((e) => <EventCard key={e.id} event={e} />)}</div></section>; })}
    </div>
  );
}
