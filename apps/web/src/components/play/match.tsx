"use client";
import { Avatar, Button, cn, Dialog, DialogContent, DialogTrigger, Menu, MenuCheck, MenuContent, MenuLabel, MenuTrigger, Tip } from "@lush/ui";
import { sound, useSound } from "@lush/game-sdk/client";
import { CircleHelp, LogOut, Maximize2, Minimize2, Volume2, VolumeX, WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter as useRawRouter } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import type { Game } from "@lush/types";
import { lookOf } from "@/lib/art";
import { useFmt } from "@/lib/format";
import { Bot, type Pose } from "../bot";

/**
 * Full screen for the whole page, not for the table alone, so questions and help still open above it.
 * iPhones have no such mode for pages: there the match fills the window instead.
 */
export function useFullScreen() {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const left = () => { if (!document.fullscreenElement) setFull(false); };
    document.addEventListener("fullscreenchange", left);
    return () => { document.removeEventListener("fullscreenchange", left); if (document.fullscreenElement) void document.exitFullscreen().catch(() => null); };
  }, []);
  useEffect(() => {
    if (!full) return;
    const root = document.documentElement, before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = before; };
  }, [full]);
  const toggle = useCallback(async () => {
    if (full) { setFull(false); if (document.fullscreenElement) await document.exitFullscreen().catch(() => null); return; }
    setFull(true);
    try { await document.documentElement.requestFullscreen({ navigationUI: "hide" }); } catch { /* not available: the match fills the window */ }
  }, [full]);
  return { full, toggle };
}
const net = (f: () => void) => { window.addEventListener("online", f); window.addEventListener("offline", f); return () => { window.removeEventListener("online", f); window.removeEventListener("offline", f); }; };
export const useOnline = () => useSyncExternalStore(net, () => navigator.onLine, () => true);

const BAR = "text-[#cfc7e6] hover:bg-white/10 hover:text-white pointer-coarse:size-11";
function SoundMenu() {
  const t = useTranslations("play");
  const s = useSound();
  return (
    <Menu>
      <Tip label={t("soundMenu")}><MenuTrigger asChild><Button variant="ghost" size="icon-md" className={BAR} aria-label={t("soundMenu")}>{s.on ? <Volume2 className="size-5!" /> : <VolumeX className="size-5!" />}</Button></MenuTrigger></Tip>
      <MenuContent className="dark text-ink"><MenuLabel>{t("soundMenu")}</MenuLabel>
        <MenuCheck checked={s.on} onCheckedChange={(v) => sound.set("on", v)}>{t("sounds.on")}</MenuCheck>
        {(["effects", "music"] as const).map((k) => <MenuCheck key={k} checked={s[k]} disabled={!s.on} onCheckedChange={(v) => sound.set(k, v)}>{t(`sounds.${k}`)}</MenuCheck>)}</MenuContent>
    </Menu>
  );
}
function Help({ game, running }: { game: Game; running: boolean }) {
  const t = useTranslations("play");
  return (
    <Dialog><Tip label={t("help")}><DialogTrigger asChild><Button variant="ghost" size="icon-md" className={BAR} aria-label={t("help")}><CircleHelp className="size-5!" /></Button></DialogTrigger></Tip>
      <DialogContent title={`${game.name}: ${t("help")}`} closeLabel={t("close")}>
        <Steps text={game.instructions} />
        <h3 className="mb-1 mt-5 text-base">{t("controlsTitle")}</h3><p className="text-sm text-muted">{t(`controls.${game.id}` as never)}</p>
        {running && <p className="mt-4 rounded-md bg-warn-soft px-3 py-2 text-sm">{t("clockRuns")}</p>}
      </DialogContent></Dialog>
  );
}
export const Steps = ({ text, className }: { text: string; className?: string }) => <ol className={cn("space-y-2 text-sm", className)}>{text.split("\n").filter(Boolean).map((l, i) => <li key={l} className="flex gap-3"><span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-sm bg-elevated font-display text-[13px] font-semibold text-accent tabular">{i + 1}</span><span className="pt-0.5">{l}</span></li>)}</ol>;

export interface LeaveRule { /** Set while leaving would cost something. The player is asked first. */ ask: { title: string; body: string; action: string } | null; onLeave: (to?: string) => void }
/** Leaves at once when nothing is at stake. During a match it asks first, also when the player follows any other link on the page. */
function LeaveButton({ rule }: { rule: LeaveRule }) {
  const t = useTranslations("play");
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState<string>();
  const ask = rule.ask;
  useEffect(() => {
    if (!ask) { setOpen(false); return; }
    const follow = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank" || a.origin !== location.origin || (a.pathname === location.pathname && a.hash)) return;
      e.preventDefault();
      e.stopPropagation();
      setTo(a.pathname + a.search);
      setOpen(true);
    };
    const close = (e: BeforeUnloadEvent) => e.preventDefault();
    document.addEventListener("click", follow, true);
    window.addEventListener("beforeunload", close);
    return () => { document.removeEventListener("click", follow, true); window.removeEventListener("beforeunload", close); };
  }, [ask]);
  return <>
    <Button variant="ghost" size="sm" className="h-10 px-2.5 text-[#cfc7e6] hover:bg-white/10 hover:text-white pointer-coarse:h-11" onClick={() => { if (ask) { setTo(undefined); setOpen(true); } else rule.onLeave(); }}><LogOut className="size-5! rtl:-scale-x-100" /><span className="max-md:sr-only">{t("leave")}</span></Button>
    {ask && <Dialog open={open} onOpenChange={setOpen}><DialogContent title={ask.title} closeLabel={t("close")}><p className="text-sm text-muted">{ask.body}</p><div className="mt-6 flex flex-wrap justify-end gap-2"><Button autoFocus variant="secondary" onClick={() => setOpen(false)}>{t("keep")}</Button><Button variant="danger" onClick={() => { setOpen(false); rule.onLeave(to); }}>{ask.action}</Button></div></DialogContent></Dialog>}
  </>;
}
/** Follows an address that already carries its language. */
export function useGo() { const r = useRawRouter(); return (to: string) => r.push(to); }

export interface Side { id: string; name: string; avatar: string; score?: number | null; mark?: string; active?: boolean; away?: boolean; me?: boolean; note?: string }
function Player({ p, end }: { p: Side; end?: boolean }) {
  const f = useFmt();
  return (
    <li className={cn("flex min-w-0 items-center gap-2 rounded-lg px-1.5 py-1 md:gap-2.5 md:px-2", end && "flex-row-reverse text-end", p.active && "bg-white/12 shadow-[inset_0_-2px_0_var(--accent)]", p.away && "opacity-60")}>
      <Avatar crest={p.avatar} name="" className="size-8 shrink-0 rounded-full md:size-9" />
      <span className="min-w-0 leading-tight"><span className={cn("block truncate text-[13px] md:text-sm", p.me ? "font-semibold text-white" : "font-medium text-[#ddd6f0]")}>{p.name}</span>{p.note && <span className="block truncate text-[11px] text-[#b9afd6]">{p.note}</span>}</span>
      {(p.mark ?? p.score ?? null) !== null && <span className={cn("shrink-0 font-display text-lg font-bold tabular md:text-xl", p.me && "text-sun")}>{p.mark ?? f.num(p.score!)}</span>}
    </li>
  );
}
/** Half of the players stand on each side of the clock. */
const Half = ({ players, end }: { players: Side[]; end?: boolean }) => <ul className={cn("flex min-w-0 flex-col gap-0.5 md:flex-row md:flex-wrap md:gap-2", end ? "items-end md:justify-end" : "items-start")}>{players.map((p) => <Player key={p.id} p={p} end={end} />)}</ul>;
export const Clock = ({ value, label, warn }: { value: ReactNode; label: ReactNode; warn?: boolean }) => <div className="grid min-w-16 justify-items-center px-1 text-center leading-none"><span className={cn("font-display text-[26px] font-bold tabular md:text-3xl", warn ? "text-[#ff9a90]" : "text-white")}>{value}</span><span className="mt-1 whitespace-nowrap text-[11px] text-[#b9afd6]">{label}</span></div>;
export const Marks = ({ items, className }: { items: { key: string; label: string; value: ReactNode }[]; className?: string }) => <dl className={cn("flex min-w-0 flex-wrap items-center justify-end gap-x-4 gap-y-1 md:gap-x-6", className)}>{items.map((h) => <div key={h.key} className="flex flex-col-reverse text-end leading-tight"><dt className="text-[11px] text-[#b9afd6]">{h.label}</dt><dd className="font-display text-base font-semibold text-white tabular md:text-lg">{h.value}</dd></div>)}</dl>;

/**
 * The one match screen. Every game and every phase stands in this frame: the bar with the way out, the score line,
 * and the field with a light in the game's own colour. It is always dark, so the field is the brightest thing on the page.
 */
export function MatchScreen({ game, sub, status, leave, screen, players, clock, marks, running, overlay, children, plain }: {
  game: Game; sub?: ReactNode; status?: ReactNode; leave: LeaveRule; screen: ReturnType<typeof useFullScreen>; players?: Side[]; clock?: ReactNode; marks?: ReactNode; running?: boolean; overlay?: ReactNode; children?: ReactNode; /** Before the first match: no score line. */ plain?: boolean;
}) {
  const t = useTranslations("play");
  const half = players ? Math.ceil(players.length / 2) : 0;
  const { full } = screen;
  return (
    <div data-table style={{ "--c": lookOf(game.artwork).c, "--play": full ? "calc(100dvh - 128px)" : undefined } as CSSProperties}
      className={cn("dark flex min-w-0 scroll-mt-[72px] flex-col overflow-hidden bg-card text-ink [--play:max(330px,calc(100dvh_-_208px))] md:[--play:max(400px,calc(100dvh_-_252px))]", full ? "fixed inset-0 z-[45] overflow-y-auto pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)]" : "rounded-xl")}>
      <div className="flex min-h-13 shrink-0 items-center gap-1 px-1.5 md:px-2.5">
        <LeaveButton rule={leave} />
        <div className="min-w-0 flex-1 px-1 md:px-2"><h1 className="truncate text-base leading-tight md:text-xl">{game.name}</h1>{sub && <p className="flex min-w-0 items-center gap-2 truncate text-xs text-[#b9afd6]">{sub}</p>}</div>
        {status}
        <Help game={game} running={Boolean(running)} />
        <SoundMenu />
        <Tip label={t(full ? "fullscreenOff" : "fullscreen")}><Button variant="ghost" size="icon-md" className={BAR} aria-label={t(full ? "fullscreenOff" : "fullscreen")} onClick={() => void screen.toggle()}>{full ? <Minimize2 className="size-5!" /> : <Maximize2 className="size-5!" />}</Button></Tip>
      </div>
      {!plain && <div className="grid min-h-16 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 bg-black/28 px-2 py-1.5 md:px-4">
        <Half players={players?.slice(0, half) ?? []} />{clock ?? <span />}
        {marks ?? <Half end players={players?.slice(half) ?? []} />}
      </div>}
      <div className={cn("relative isolate grid min-h-[var(--play)] flex-1 grid-cols-[minmax(0,1fr)] overflow-hidden text-white [&>*]:[grid-area:1/1]")} style={{ background: "radial-gradient(70% 55% at 50% 0%, color-mix(in srgb, var(--c) 26%, transparent), transparent), radial-gradient(130% 110% at 50% 0%, #3b1f8c, #1a1038 78%)" }}>
        <div className="grid min-w-0 place-items-center">{children}</div>
        {overlay && <div className="relative z-10 grid animate-fade place-items-center bg-[#120c22]/82 p-3 md:p-6">{overlay}</div>}
      </div>
    </div>
  );
}
export const StatusChip = ({ children, warn }: { children: ReactNode; warn?: boolean }) => <span role="status" className={cn("inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium", warn ? "bg-[#4a2f00] text-[#ffd98a]" : "text-[#cfc7e6]")}>{children}</span>;
/** The browser lost its connection. The round goes on, because it runs on this device. */
export function Offline() {
  const t = useTranslations("play");
  return useOnline() ? null : <Tip label={t("offlineHint")}><span><StatusChip warn><WifiOff className="size-3.5" aria-hidden />{t("offline")}</StatusChip></span></Tip>;
}
/** Three, two, one. In a room both sides stand opposite each other first. */
export function Countdown({ n, players }: { n: number; players?: Side[] }) {
  const t = useTranslations("rooms");
  return (
    <div className="pointer-events-none relative z-10 grid place-content-center justify-items-center gap-5 bg-[#120c22]/66">
      {players && players.length > 1 && <div className="flex max-w-full flex-wrap items-center justify-center gap-x-5 gap-y-3 px-4">{players.map((p, i) => <div key={p.id} className="contents">{i > 0 && <span className={cn("font-display text-2xl font-bold text-sun md:text-3xl", players.length > 2 && "max-md:hidden")}>{t("vs")}</span>}<span className={cn("grid w-24 justify-items-center gap-2 text-center md:w-32", players.length > 2 && "w-16 md:w-24")}><Avatar crest={p.avatar} name="" className={cn("rounded-full ring-3 ring-accent [&>svg]:rounded-full", players.length > 2 ? "size-12 md:size-16" : "size-18 md:size-24")} /><span className="w-full truncate font-semibold">{p.name}</span></span></div>)}</div>}
      <span role="timer" aria-live="assertive" className="grid h-24 place-items-center"><span key={n} className="animate-in font-display text-8xl font-bold text-sun tabular">{n || "–"}</span></span>
    </div>
  );
}
/** What happened, in words first. The same card ends every game. */
export function ResultCard({ pose, title, value, valueLabel, children, actions, label }: { pose: Pose; title: ReactNode; value?: ReactNode; valueLabel?: ReactNode; children?: ReactNode; actions?: ReactNode; label: string }) {
  return (
    <section aria-label={label} className="grid w-full max-w-[660px] animate-in items-end gap-x-6 rounded-xl bg-card p-4 text-ink md:grid-cols-[168px_minmax(0,1fr)] md:p-6">
      <Bot pose={pose} eager className="w-28 justify-self-center max-md:-mb-1 md:w-42 md:self-center" />
      <div className="min-w-0 max-md:text-center">
        <h2 role="status" className="text-[30px] uppercase leading-none md:text-[40px] rtl:text-2xl rtl:leading-snug md:rtl:text-3xl">{title}</h2>
        {value !== undefined && <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 max-md:justify-center"><span className="font-display text-5xl font-bold leading-none text-sun tabular">{value}</span><span className="text-sm text-muted">{valueLabel}</span></p>}
        {children}
        {actions && <div className="mt-5 flex flex-wrap gap-2 max-md:justify-center">{actions}</div>}
      </div>
    </section>
  );
}
