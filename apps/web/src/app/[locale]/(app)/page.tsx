import { Badge, Button, GameArt } from "@lush/ui";
import { ArrowRight, Check, HelpCircle, Megaphone, ShieldCheck, Swords } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { Game } from "@lush/types";
import { EventCard, type EventRow } from "@/components/events";
import { GameCard, GameRail } from "@/components/games";
import { Hero } from "@/components/hero";
import { Sponsor } from "@/components/sponsor";
import { Ago, Aed } from "@/components/text";
import { Link } from "@/i18n/routing";
import { get, getMe } from "@/lib/server";

interface HomeData {
  games: Game[]; banners: { id: string; title: string; subtitle: string; ctaLabel: string; ctaLink: string; artwork: string; placement: string }[]; announcements: { id: string; title: string; body: string; publishedAt: string }[];
  events: EventRow[]; plans: { id: string; name: string; tagline: string; monthly: string; annual: string; features: string[] }[]; recent: string[];
}
export default async function HomePage() {
  const [t, d, me] = await Promise.all([getTranslations("home"), get<HomeData>("/home"), getMe()]);
  const { games } = d;
  const byId = new Map(games.map((g) => [g.id, g]));
  const pick = (ids: string[]) => ids.flatMap((id) => byId.get(id) ?? []);
  const inCat = (c: string) => games.filter((g) => g.category === c || g.alsoIn.includes(c)).sort((a, b) => Number(b.playable) - Number(a.playable));
  const open = games.filter((g) => g.playable);
  const [lead, ...rest] = [...open].sort((a, b) => Number(b.featured) - Number(a.featured) || b.popularity - a.popularity);
  const strips = d.banners.filter((b) => b.placement === "strip").slice(0, 2);
  const events = d.events.filter((e) => e.state !== "ended").slice(0, 3);
  const later = "[content-visibility:auto] [contain-intrinsic-size:auto_300px]";
  return (
    <div className="space-y-12">
      <Hero banner={d.banners.find((b) => b.placement === "hero")} />
      <Sponsor placement="home" />
      <GameRail title={t("recent")} href="/recent" games={pick(d.recent)} />
      {lead && (
        <section aria-labelledby="open-now"><div className="mb-3 flex items-center justify-between"><h2 id="open-now" className="text-xl sm:text-[22px]">{t("openNow")}</h2><Button asChild variant="ghost" size="sm"><Link href="/games?available=1">{t("allOpen")}</Link></Button></div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 lg:grid-cols-5">
            <article className="group relative col-span-2 row-span-2 flex flex-col overflow-hidden rounded-lg border border-line-strong bg-card hover:border-accent">
              <div className="sheen min-h-52 flex-1"><GameArt id={lead.artwork} className="absolute inset-0" /></div>
              <div className="p-5"><h3 className="text-2xl"><Link href={`/games/${lead.slug}`} className="after:absolute after:inset-0">{lead.name}</Link></h3><p className="mt-1.5 line-clamp-2 text-sm text-muted">{lead.description}</p><p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent">{t("seeGame")}<ArrowRight className="size-4 rtl:rotate-180" aria-hidden /></p></div>
            </article>
            {rest.slice(0, 5).map((g) => <GameCard key={g.id} game={g} />)}
            <Link href="/multiplayer" className="group flex flex-col"><span className="grid aspect-[4/3] place-items-center rounded-lg border border-dashed border-accent-line bg-accent-soft text-accent group-hover:border-accent"><Swords className="size-9" strokeWidth={1.4} aria-hidden /></span><span className="mt-2.5 font-display text-[15px] font-semibold">{t("findMatch")}</span><span className="text-[13px] text-muted">{t("findMatchHint")}</span></Link>
          </div>
        </section>)}
      {events.length > 0 && <section aria-labelledby="events"><div className="mb-3 flex items-center justify-between"><h2 id="events" className="text-xl sm:text-[22px]">{t("events")}</h2><Button asChild variant="ghost" size="sm"><Link href="/tournaments">{t("allEvents")}</Link></Button></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{events.map((e) => <EventCard key={e.id} event={e} />)}</div></section>}
      <GameRail title={t("popular")} href="/games?sort=popular" games={[...open].sort((a, b) => b.popularity - a.popularity)} />
      <GameRail title={t("originals")} href="/games?category=originals" games={inCat("originals")} />
      {me && <GameRail title={t("favourites")} href="/favourites" games={pick(me.favourites)} />}
      {strips.length > 0 && <div className="grid gap-4 md:grid-cols-2">{strips.map((b) => <Link key={b.id} href={b.ctaLink} className="group relative flex min-h-44 items-end overflow-hidden rounded-lg border border-[#d4af3740] bg-lacquer text-[#faf9f6]"><GameArt id={b.artwork} className="absolute inset-y-0 end-0 w-3/5 [mask-image:linear-gradient(to_right,transparent,#000_60%)] rtl:[mask-image:linear-gradient(to_left,transparent,#000_60%)]" /><span className="relative max-w-[62%] p-5"><span className="block font-display text-xl font-semibold leading-tight">{b.title}</span><span className="mt-1.5 block text-sm text-[#d8d3c6]">{b.subtitle}</span><span className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-champagne">{b.ctaLabel}<ArrowRight className="size-4 rtl:rotate-180" aria-hidden /></span></span></Link>)}</div>}
      <GameRail title={t("new")} href="/games?sort=newest&available=1" games={[...open].sort((a, b) => (b.releaseDate ?? "").localeCompare(a.releaseDate ?? ""))} />
      <div className={later}><GameRail title={t("arcade")} href="/games?category=arcade" games={inCat("arcade")} /></div>
      <div className={later}><GameRail title={t("puzzle")} href="/games?category=puzzle" games={inCat("puzzle")} /></div>
      <div className={later}><GameRail title={t("classic")} href="/games?category=classic" games={inCat("classic")} /></div>
      <div className={later}><GameRail title={t("sports")} href="/games?category=sports" games={inCat("sports")} /></div>
      <div className={later}><GameRail title={t("multiplayer")} href="/games?mode=multiplayer" games={games.filter((g) => g.modes.includes("multiplayer")).sort((a, b) => Number(b.playable) - Number(a.playable))} /></div>
      <div className={later}><GameRail title={t("upcoming")} games={games.filter((g) => !g.playable)} /></div>
      <section aria-labelledby="plans"><div className="mb-3 flex items-end justify-between gap-4"><div><h2 id="plans" className="text-xl sm:text-[22px]">{t("membership")}</h2><p className="mt-1 text-sm text-muted">{t("membershipLead")}</p></div><Button asChild variant="ghost" size="sm"><Link href="/membership">{t("compare")}</Link></Button></div>
        <div className="grid divide-line overflow-hidden rounded-lg border bg-card max-md:divide-y md:grid-cols-3 md:divide-x rtl:md:divide-x-reverse">{d.plans.map((p) => <div key={p.id} className="p-5"><p className="flex items-baseline justify-between gap-2"><span className="font-display text-lg font-semibold">{p.name}</span><span className="text-sm text-muted">{Number(p.monthly) === 0 ? t("free") : <><Aed amount={p.monthly} /> {t("perMonth")}</>}</span></p><ul className="mt-3 space-y-1.5 text-sm">{p.features.slice(0, 3).map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{x}</li>)}</ul></div>)}</div>
      </section>
      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div className="rounded-lg border bg-card p-5"><h2 className="flex items-center gap-2 text-lg"><Megaphone className="size-5 text-accent" strokeWidth={1.75} aria-hidden />{t("announcements")}</h2>{d.announcements.length === 0 ? <p className="mt-3 text-sm text-muted">{t("noAnnouncements")}</p> : <ul className="mt-3 divide-y">{d.announcements.map((a) => <li key={a.id} className="py-3 first:pt-0 last:pb-0"><p className="flex flex-wrap items-baseline justify-between gap-x-3 font-medium">{a.title}<Ago at={a.publishedAt} className="text-xs font-normal text-muted" /></p><p className="mt-0.5 text-sm text-muted">{a.body}</p></li>)}</ul>}</div>
        <div className="rounded-lg border bg-card p-5"><h2 className="flex items-center gap-2 text-lg"><ShieldCheck className="size-5 text-accent" strokeWidth={1.75} aria-hidden />{t("playWell")}</h2><p className="mt-3 text-sm text-muted">{t("playWellBody")}</p><div className="mt-4 flex flex-wrap gap-2"><Button asChild variant="secondary" size="sm"><Link href="/settings/play">{t("setLimit")}</Link></Button><Button asChild variant="ghost" size="sm"><Link href="/page/responsible-gaming">{t("learnMore")}</Link></Button></div></div>
        <div className="rounded-lg border bg-card p-5"><h2 className="flex items-center gap-2 text-lg"><HelpCircle className="size-5 text-accent" strokeWidth={1.75} aria-hidden />{t("help")}</h2><p className="mt-3 text-sm text-muted">{t("helpBody")}</p><Button asChild variant="secondary" size="sm" className="mt-4"><Link href="/help">{t("openHelp")}</Link></Button></div>
      </section>
      {me?.isDemo && <p className="text-center text-xs text-muted"><Badge>{t("demo")}</Badge> {t("demoNote")}</p>}
    </div>
  );
}
