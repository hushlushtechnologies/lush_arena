"use client";
import { Avatar, Badge, Button, Dialog, DialogContent, DialogTrigger, GameArt, Skeleton } from "@lush/ui";
import { CalendarClock, Gem, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { api, useAct, useGet, useMe } from "@/lib/api";
import { useFmt } from "@/lib/format";
import { Ago, Day } from "./text";

export interface EventRow { id: string; name: string; description: string; gameId: string; gameName: string; slug: string; artwork: string; difficulty: number; startsAt: string; endsAt: string; reward: number; entrants: number; joined: boolean; state: "upcoming" | "live" | "ended" }
interface BoardRow { rank: number; id: string; username: string; displayName: string; avatar: string; country: string; score: number }
function Board({ id }: { id: string }) {
  const t = useTranslations("events");
  const f = useFmt();
  const r = useGet<BoardRow[]>(`/events/${id}/board`);
  if (r.isPending) return <Skeleton className="h-40" />;
  if (!r.data?.length) return <p className="py-8 text-center text-sm text-muted">{t("noScores")}</p>;
  return <ol className="divide-y">{r.data.map((x) => <li key={x.id} className="flex items-center gap-3 py-2.5"><span className="w-6 text-center font-display font-semibold tabular text-muted">{x.rank}</span><Avatar crest={x.avatar} name="" className="size-8" /><Link href={`/player/${x.username}`} className="min-w-0 flex-1 truncate font-medium hover:text-accent">{x.displayName}</Link><span className="tabular font-semibold">{f.num(x.score)}</span></li>)}</ol>;
}
export function EventCard({ event: e }: { event: EventRow }) {
  const t = useTranslations("events");
  const f = useFmt();
  const me = useMe();
  const router = useRouter();
  const path = usePathname();
  const [joined, setJoined] = useState(e.joined);
  const join = useAct(() => api(`/events/${e.id}/join`, { body: {} }), { done: t("joinedToast"), refresh: ["/events"], onDone: () => { setJoined(true); router.refresh(); } });
  return (
    <article className="flex overflow-hidden rounded-lg border bg-card shadow-card">
      <div className="w-28 shrink-0 bg-lacquer sm:w-36"><GameArt id={e.artwork} dim={e.state === "ended"} /></div>
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center gap-2"><Badge tone={e.state === "live" ? "ok" : e.state === "upcoming" ? "accent" : "neutral"}>{t(e.state)}</Badge><span className="truncate text-[13px] text-muted">{e.gameName}</span></div>
        <h3 className="text-lg leading-snug">{e.name}</h3><p className="mt-1 line-clamp-2 text-sm text-muted">{e.description}</p>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted [&_svg]:size-3.5"><li className="flex items-center gap-1.5"><CalendarClock aria-hidden />{e.state === "live" ? <>{t("ends")} <Ago at={e.endsAt} /></> : e.state === "upcoming" ? <>{t("starts")} <Day at={e.startsAt} time /></> : <>{t("endedOn")} <Day at={e.endsAt} /></>}</li><li className="flex items-center gap-1.5"><Users aria-hidden />{t("entrants", { n: e.entrants })}</li><li className="flex items-center gap-1.5"><Gem aria-hidden />{t("reward", { n: f.num(e.reward) })}</li></ul>
        <div className="mt-auto flex flex-wrap gap-2 pt-4">
          {e.state !== "ended" && (joined ? (e.state === "live" ? <Button asChild size="sm"><Link href={`/play/${e.slug}?level=${e.difficulty}`}>{t("play")}</Link></Button> : <Button size="sm" variant="secondary" disabled>{t("joined")}</Button>)
            : <Button size="sm" loading={join.isPending} onClick={() => (me ? join.mutate() : router.push(`/login?next=${encodeURIComponent(path)}`))}>{t("join")}</Button>)}
          <Dialog><DialogTrigger asChild><Button size="sm" variant="ghost">{t("standings")}</Button></DialogTrigger><DialogContent title={e.name} description={t("standingsLead")}><Board id={e.id} /></DialogContent></Dialog>
        </div>
      </div>
    </article>
  );
}
