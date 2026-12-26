"use client";
import { Badge, Button, cn, GameArt, toast } from "@lush/ui";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Clock, Heart, Swords, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { Game, Me } from "@lush/types";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { api, useErrorText, useMe } from "@/lib/api";
import { useFmt } from "@/lib/format";

export const GameThumb = ({ id, className }: { id: string; className?: string }) => <span className={cn("block aspect-[4/3] w-16 shrink-0 overflow-hidden rounded-md", className)}><GameArt id={id} /></span>;

export function FavouriteButton({ game, labelled, className }: { game: Pick<Game, "id" | "name">; labelled?: boolean; className?: string }) {
  const t = useTranslations("games");
  const me = useMe();
  const qc = useQueryClient();
  const locale = useLocale();
  const router = useRouter();
  const path = usePathname();
  const text = useErrorText();
  const on = me?.favourites.includes(game.id) ?? false;
  const flip = async () => {
    if (!me) { router.push(`/login?next=${encodeURIComponent(path)}`); return; }
    const key = ["/auth/me", null, locale];
    qc.setQueryData<Me | null>(key, (m) => m && { ...m, favourites: on ? m.favourites.filter((x) => x !== game.id) : [...m.favourites, game.id] });
    try { await api(`/games/${game.id}/favourite`, { method: on ? "DELETE" : "PUT" }); void qc.invalidateQueries({ queryKey: ["/games"] }); } catch (e) { toast.error(text(e)); }
    void qc.invalidateQueries({ queryKey: ["/auth/me"] });
  };
  return labelled
    ? <Button variant="secondary" onClick={flip} aria-pressed={on} className={className}><Heart className={on ? "fill-accent text-accent" : ""} />{on ? t("saved") : t("save")}</Button>
    : <button type="button" onClick={flip} aria-pressed={on} aria-label={t("favourite", { name: game.name })} className={cn("grid size-10 place-items-center rounded-md bg-lacquer/70 text-champagne backdrop-blur-sm hover:bg-lacquer", className)}><Heart className={cn("size-[18px]", on && "fill-current")} /></button>;
}
export function GameCard({ game, className }: { game: Game; className?: string }) {
  const t = useTranslations("games");
  const f = useFmt();
  return (
    <article className={cn("group relative", className)}>
      <div className="sheen relative aspect-[4/3] overflow-hidden rounded-lg border border-line-strong bg-lacquer transition-[border-color,transform] duration-200 group-hover:-translate-y-0.5 group-hover:border-accent">
        <GameArt id={game.artwork} dim={!game.playable} />
        {!game.playable && <Badge tone="lacquer" className="absolute bottom-2 start-2">{game.status === "maintenance" ? t("maintenance") : t("soon")}</Badge>}
        {game.playable && game.playingNow > 0 && <Badge tone="lacquer" className="absolute bottom-2 start-2"><span className="size-1.5 rounded-full bg-[#4ade80]" />{t("playing", { n: f.num(game.playingNow) })}</Badge>}
      </div>
      <h3 className="mt-2.5 truncate text-[15px]"><Link href={`/games/${game.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent">{game.name}</Link></h3>
      <p className="truncate text-[13px] text-muted">{game.categoryName}</p>
      <FavouriteButton game={game} className="absolute end-1.5 top-1.5 z-10 opacity-100 transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 aria-pressed:opacity-100" />
    </article>
  );
}
export const GameGrid = ({ games }: { games: Game[] }) => <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 xl:grid-cols-4 2xl:grid-cols-5">{games.map((g) => <li key={g.id}><GameCard game={g} /></li>)}</ul>;
export const GameMeta = ({ game, className }: { game: Game; className?: string }) => {
  const t = useTranslations("games");
  const f = useFmt();
  return <ul className={cn("flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted [&_svg]:size-4", className)}><li className="flex items-center gap-1.5"><Users aria-hidden />{game.minPlayers === game.maxPlayers ? t("playersExact", { n: game.maxPlayers }) : t("playersRange", { min: game.minPlayers, max: game.maxPlayers })}</li><li className="flex items-center gap-1.5"><Clock aria-hidden />{f.minutes(game.durationSeconds)}</li>{game.modes.includes("multiplayer") && <li className="flex items-center gap-1.5"><Swords aria-hidden />{t("multiplayer")}</li>}</ul>;
};
/** Snap-scrolling row. The arrows only start a scroll; their disabled state follows where it settles. */
export function Rail({ title, href, children, count, className }: { title: string; href?: string; children: ReactNode; count?: number; className?: string }) {
  const t = useTranslations("common");
  const ref = useRef<HTMLUListElement>(null), back = useRef<HTMLButtonElement>(null), on = useRef<HTMLButtonElement>(null);
  const [ends, setEnds] = useState({ start: true, end: true });
  useEffect(() => {
    const el = ref.current!;
    const read = () => {
      const x = Math.abs(el.scrollLeft), start = x < 4, end = x + el.clientWidth >= el.scrollWidth - 4;
      // A disabled button drops the keyboard focus, so hand it to the other arrow first.
      if (start && !end && document.activeElement === back.current) { flushSync(() => setEnds({ start: false, end })); on.current?.focus(); }
      if (end && !start && document.activeElement === on.current) { flushSync(() => setEnds({ start, end: false })); back.current?.focus(); }
      setEnds({ start, end });
    };
    read();
    let timer: ReturnType<typeof setTimeout>;
    const slow = () => { clearTimeout(timer); timer = setTimeout(read, 120); };
    const settle = "onscrollend" in window;
    el.addEventListener(settle ? "scrollend" : "scroll", settle ? read : slow, { passive: true });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => { clearTimeout(timer); ro.disconnect(); el.removeEventListener("scrollend", read); el.removeEventListener("scroll", slow); };
  }, [children]);
  const go = (d: 1 | -1) => { const el = ref.current!; const rtl = getComputedStyle(el).direction === "rtl" ? -1 : 1; el.scrollBy({ left: d * rtl * el.clientWidth * 0.85, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  return (
    <section aria-label={title} className="min-w-0">
      <div className="mb-3 flex min-h-9 items-center gap-3"><h2 className="min-w-0 truncate text-[19px]">{title}{count !== undefined && <span className="ms-2 text-sm font-normal text-muted tabular">{count}</span>}</h2>
        {href && <Link href={href} className="inline-flex min-h-6 shrink-0 items-center text-[13px] font-medium text-muted hover:text-accent">{t("seeAll")}<span className="sr-only"> {title}</span></Link>}
        {!(ends.start && ends.end) && <span className="ms-auto hidden gap-1.5 md:flex"><Button ref={back} variant="secondary" size="icon-sm" className="touch-manipulation" disabled={ends.start} onClick={() => go(-1)} aria-label={t("scrollBack", { title })}><ChevronLeft className="rtl:rotate-180" /></Button><Button ref={on} variant="secondary" size="icon-sm" className="touch-manipulation" disabled={ends.end} onClick={() => go(1)} aria-label={t("scrollOn", { title })}><ChevronRight className="rtl:rotate-180" /></Button></span>}</div>
      <ul ref={ref} className={cn("scroll-none -m-1 flex touch-manipulation snap-x scroll-px-1 gap-2 overflow-x-auto overscroll-x-contain p-1 md:gap-2.5", className)}>{children}</ul>
    </section>
  );
}
export const GameRail = ({ title, href, games }: { title: string; href?: string; games: Game[] }) => games.length === 0 ? null : <Rail title={title} href={href}>{games.map((g) => <li key={g.id} className="w-[min(44vw,232px)] shrink-0 snap-start"><GameCard game={g} /></li>)}</Rail>;
