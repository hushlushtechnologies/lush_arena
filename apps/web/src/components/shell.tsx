"use client";
import { Badge, Button, buttonVariants, cn, Dialog, DialogContent, Logo, LogoMark, Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger, ThemeMenu, Tip, toast, Avatar, Skeleton } from "@lush/ui";
import { useQueryClient } from "@tanstack/react-query";
import { Award, Bell, Clock, Crown, Gamepad2, Gem, Globe, Heart, HelpCircle, Home, LogOut, Mail, Medal, Menu as MenuIcon, PanelLeft, Search, Settings, Swords, Trophy, User, Users, type LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import type { Game } from "@lush/types";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { api, useAct, useGet, useMe } from "@/lib/api";
import { useFmt } from "@/lib/format";
import { lookOf, onGame } from "@/lib/art";
import { inLobby } from "@/lib/links";
import { getSocket } from "@/lib/socket";
import { CoverArt } from "./art";
import { BotState } from "./bot";
import { CoverThumb } from "./cover";

type Item = [key: Parameters<ReturnType<typeof useTranslations<"nav">>>[0], href: string, icon: LucideIcon];
const GROUPS: { key: "play" | "you" | "more"; items: Item[] }[] = [
  { key: "play", items: [["home", "/lobby", Home], ["allGames", "/lobby/games", Gamepad2], ["multiplayer", "/multiplayer", Swords], ["tournaments", "/tournaments", Trophy], ["leaderboards", "/leaderboards", Medal], ["membership", "/membership", Crown]] },
  { key: "you", items: [["favourites", "/favourites", Heart], ["recent", "/recent", Clock], ["achievements", "/achievements", Award], ["friends", "/friends", Users], ["wallet", "/wallet", Gem]] },
  { key: "more", items: [["help", "/help", HelpCircle], ["settings", "/settings", Settings]] },
];
export type Promo = Pick<Game, "slug" | "name" | "artwork">;
/** Below 1100 px the sidebar is always the narrow icon rail, so labels are hidden by width there and by choice above it. */
const WIDE = "max-wide:sr-only";
function useCurrent() {
  const path = usePathname();
  return (href: string) => path === href || (href !== "/lobby" && path.startsWith(`${href}/`));
}
function NavList({ rail, drawer, onGo, promo }: { rail?: boolean; drawer?: boolean; onGo?: () => void; promo?: Promo | null }) {
  const t = useTranslations("nav");
  const c = useTranslations("cover");
  const me = useMe();
  const is = useCurrent();
  const label = drawer ? "" : rail ? "sr-only" : WIDE;
  const inRow = drawer ? "px-3" : rail ? "justify-center" : "wide:px-3 max-wide:justify-center";
  return <div className="flex flex-col gap-3">{GROUPS.map((g) => {
    if (g.key === "you" && !me) return !promo ? null : (
      <Link key="promo" href={`/lobby/games/${promo.slug}`} onClick={onGo} className={cn("group relative block h-[236px] shrink-0 overflow-hidden rounded-xl", onGame(promo.artwork).text, !drawer && (rail ? "hidden" : "max-wide:hidden"))}>
        <span className="absolute inset-x-0 bottom-0 top-9 origin-bottom transition-[scale] duration-250 group-hover:scale-105"><CoverArt artwork={promo.artwork} sizes="230px" /></span><span aria-hidden className="absolute inset-x-0 top-0 h-20" style={{ background: `linear-gradient(${lookOf(promo.artwork).c} 46%, transparent)` }} />
        <span className="absolute start-3.5 top-3 font-display text-[24px] font-extrabold uppercase leading-none [font-stretch:78%] rtl:text-[19px] rtl:leading-snug">{promo.name}</span><span className="absolute bottom-2.5 start-2.5 rounded-full bg-night px-2.5 py-1 text-[11px] font-semibold leading-3.5 text-white">{c("soon")}</span>
      </Link>);
    return <div key={g.key}>
      {g.key === "you" && <p className={cn("px-3 pb-1 pt-1.5 text-xs text-muted", label)}>{t("groups.you")}</p>}
      <ul className="grid gap-0.5">{g.items.map(([k, href, I]) => {
        const on = is(href);
        const a = <Link href={href} onClick={onGo} aria-current={on ? "page" : undefined} className={cn("flex h-[42px] items-center gap-3 rounded-lg text-sm font-medium transition-colors", inRow, on ? "bg-elevated font-semibold text-ink" : "text-muted hover:bg-elevated hover:text-ink")}><I className={cn("size-5 shrink-0", on && "text-accent")} strokeWidth={on ? 2.25 : 2} aria-hidden /><span className={cn("truncate", label)}>{t(k)}</span></Link>;
        return <li key={k}>{drawer ? a : <Tip label={t(k)} side="right" className={rail ? "" : "wide:hidden"}>{a}</Tip>}</li>;
      })}</ul>
    </div>;
  })}</div>;
}

function SearchDialog({ open, onOpen }: { open: boolean; onOpen: (v: boolean) => void }) {
  const t = useTranslations("search");
  const router = useRouter();
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => { const h = setTimeout(() => setTerm(q.trim()), 180); return () => clearTimeout(h); }, [q]);
  const r = useGet<{ items: Game[]; total: number }>(open ? "/games" : null, { q: term, size: 6 });
  const go = (href: string) => { onOpen(false); setQ(""); router.push(href); };
  return (
    <Dialog open={open} onOpenChange={onOpen}><DialogContent title={t("title")} closeLabel={t("close")} className="sm:top-24! sm:translate-y-0!">
      <form role="search" onSubmit={(e) => { e.preventDefault(); go(`/lobby/games${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`); }}>
        <label className="relative block"><span className="sr-only">{t("label")}</span><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input autoFocus type="search" name="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("placeholder")} autoComplete="off" enterKeyHint="search" className="h-12 w-full rounded-md border border-field bg-bg ps-10 pe-3 text-base" /></label>
      </form>
      <div className="mt-4 min-h-40" aria-live="polite">
        {r.isPending ? <div className="space-y-2"><Skeleton className="h-14" /><Skeleton className="h-14" /></div> : r.isError ? <p className="py-8 text-center text-sm text-bad">{t("failed")}</p> : r.data.items.length === 0 ? <p className="py-8 text-center text-sm text-muted">{t("none", { q: term })}</p>
          : <ul className="space-y-1">{r.data.items.map((g) => <li key={g.id}><button type="button" onClick={() => go(`/lobby/games/${g.slug}`)} className="flex w-full items-center gap-3 rounded-md p-1.5 text-start hover:bg-elevated"><CoverThumb artwork={g.artwork} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{g.name}</span><span className="block truncate text-[13px] text-muted">{g.categoryName}</span></span>{!g.playable && <Badge>{t("soon")}</Badge>}</button></li>)}</ul>}
      </div>
    </DialogContent></Dialog>
  );
}
function LanguageMenu() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const path = usePathname();
  const q = useSearchParams();
  const router = useRouter();
  const me = useMe();
  const pick = async (l: "en" | "ar") => { if (me) await api(`/account/locale/${l}`, { method: "PUT", body: {} }).catch(() => null); router.replace(`${path}${q.size ? `?${q}` : ""}`, { locale: l }); };
  return <Menu><MenuTrigger asChild><Button variant="ghost" size="icon-md" aria-label={t("language")}><Globe className="size-5!" /></Button></MenuTrigger><MenuContent>{([["en", "English"], ["ar", "العربية"]] as const).map(([l, n]) => <MenuItem key={l} onSelect={() => pick(l)} aria-current={locale === l ? "true" : undefined} className={locale === l ? "text-accent" : ""}><span lang={l}>{n}</span></MenuItem>)}</MenuContent></Menu>;
}
interface Note { id: string; title: string; body: string; link: string | null; readAt: string | null; createdAt: string; category: string }
function NotificationsMenu() {
  const t = useTranslations("notifications");
  const me = useMe()!;
  const f = useFmt();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const list = useGet<{ items: Note[] }>(open ? "/account/notifications" : null, { page: 1 });
  const read = useAct((id?: string) => api("/account/notifications/read", { body: id ? { id } : {} }), { refresh: ["/account/notifications"] });
  return (
    <Menu open={open} onOpenChange={setOpen}>
      <MenuTrigger asChild><Button variant="ghost" size="icon-md" className="relative" aria-label={t("open", { n: me.unread })}><Bell className="size-5!" />{me.unread > 0 && <span className="absolute end-1 top-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold text-bg tabular">{me.unread > 9 ? "9+" : me.unread}</span>}</Button></MenuTrigger>
      <MenuContent className="w-[min(92vw,22rem)]">
        <MenuLabel className="flex items-center justify-between font-display text-sm font-semibold text-ink">{t("title")}</MenuLabel>
        <div className="max-h-80 overflow-y-auto">{list.isPending ? <Skeleton className="m-2 h-14" /> : !list.data?.items.length ? <p className="px-3 py-8 text-center text-sm text-muted">{t("empty")}</p> : list.data.items.slice(0, 6).map((n) => (
          <MenuItem key={n.id} className="items-start py-2.5" onSelect={() => { if (!n.readAt) read.mutate(n.id); router.push(inLobby(n.link, "/notifications")); }}><span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.readAt ? "bg-line-strong" : "bg-accent")} /><span className="min-w-0"><span className="line-clamp-2 font-medium">{n.title}</span><span className="text-xs text-muted">{f.ago(n.createdAt)}</span></span></MenuItem>))}</div>
        <MenuSeparator /><MenuItem onSelect={() => router.push("/notifications")}>{t("all")}</MenuItem>{me.unread > 0 && <MenuItem onSelect={(e) => { e.preventDefault(); read.mutate(undefined); }}>{t("markAll")}</MenuItem>}
      </MenuContent>
    </Menu>
  );
}
function AccountMenu() {
  const t = useTranslations("nav");
  const me = useMe();
  const router = useRouter();
  const path = usePathname();
  const out = useAct(() => api("/auth/logout", { body: {} }), { onDone: () => { window.location.assign("/"); } });
  if (!me) return <div className="flex items-center gap-1 md:gap-2">{([["signIn", `/login?next=${encodeURIComponent(path)}`, "secondary"], ["join", "/register", "primary"]] as const).map(([k, h, variant]) => <Link key={k} href={h} className={cn(buttonVariants({ variant, size: "sm" }), "font-semibold max-md:text-[13px] md:h-10 md:px-4.5")}>{t(k)}</Link>)}</div>;
  return (
    <Menu><MenuTrigger asChild><button type="button" className="shrink-0 rounded-full p-0.5"><span className="sr-only">{t("account")}</span><Avatar crest={me.avatar} name="" className="block size-9 rounded-full ring-2 ring-accent [&>svg]:rounded-full" /></button></MenuTrigger>
      <MenuContent className="w-60"><MenuLabel><span className="block truncate text-sm font-medium text-ink">{me.displayName}</span><bdi>@{me.username}</bdi></MenuLabel><MenuSeparator />
        {([["profile", `/player/${me.username}`, User], ["wallet", "/wallet", Gem], ["membership", "/membership", Crown], ["friends", "/friends", Users], ["settings", "/settings", Settings]] as const).map(([k, h, I]) => <MenuItem key={k} onSelect={() => router.push(h)}><I />{t(k)}</MenuItem>)}
        <MenuSeparator /><MenuItem onSelect={() => out.mutate()}><LogOut />{t("signOut")}</MenuItem></MenuContent></Menu>
  );
}
/** One live connection per signed-in tab: presence, notifications and rooms share it. */
function Live() {
  const me = useMe();
  const qc = useQueryClient();
  const router = useRouter();
  const t = useTranslations("notifications");
  useEffect(() => {
    if (!me?.id) return;
    const s = getSocket();
    const note = (n: { title: string; titleAr?: string; link?: string }) => {
      void qc.invalidateQueries({ queryKey: ["/auth/me"] });
      void qc.invalidateQueries({ queryKey: ["/account/notifications"] });
      const title = document.documentElement.lang === "ar" && n.titleAr ? n.titleAr : n.title;
      if (title) toast(title, n.link ? { action: { label: t("view"), onClick: () => router.push(inLobby(n.link)) } } : undefined);
    };
    s.on("notification", note);
    s.disconnect().connect();
    return () => { s.off("notification", note); s.disconnect(); };
  }, [me?.id, qc]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
interface Status { maintenance: { title: string; startsAt: string; endsAt: string } | null; localTools: boolean }
function Notices() {
  const t = useTranslations("notices");
  const me = useMe();
  const f = useFmt();
  const s = useGet<Status>("/content/status").data;
  return <>
    {s?.maintenance && <p role="status" className="border-b bg-warn-soft px-4 py-2 text-center text-sm">{t("maintenance", { title: s.maintenance.title, from: f.dateTime(s.maintenance.startsAt), to: f.dateTime(s.maintenance.endsAt) })}</p>}
    {me && !me.emailVerified && !me.emailCodeOptional && <p role="status" className="border-b bg-accent-soft px-4 py-2 text-center text-sm">{t("verify")} <Link href="/verify" className="font-medium text-accent underline underline-offset-4">{t("verifyCta")}</Link></p>}
  </>;
}
export function Shell({ children, promo }: { children: ReactNode; promo?: Promo | null }) {
  const t = useTranslations("nav");
  const me = useMe();
  const f = useFmt();
  const [rail, setRail] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const s = useGet<Status>("/content/status").data;
  // A match gets the whole screen on phones: no quick bar, and no footer below it.
  const inMatch = /^\/(play|room)\//.test(usePathname());
  useEffect(() => { try { setRail(localStorage.getItem("lush-rail") === "1"); } catch { /* storage blocked */ } }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(true); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  const toggle = () => setRail((v) => { try { localStorage.setItem("lush-rail", v ? "0" : "1"); } catch { /* storage blocked */ } return !v; });
  const theme = { title: t("theme"), light: t("light"), dark: t("dark"), system: t("system") };
  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sun-fill fixed start-3 top-3 z-[70] -translate-y-20 rounded-md px-4 py-2 font-medium focus:translate-y-0">{t("skip")}</a>
      <Live />
      <aside className={cn("scroll-none sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col overflow-y-auto bg-sidebar px-3 pb-4 md:flex", !rail && "wide:w-[232px]")}>
        <div className={cn("flex h-16 shrink-0 items-center justify-center", !rail && "wide:justify-between wide:ps-1")}>
          <Link href="/lobby" aria-label={t("homeLink")} className={cn("flex rounded-md", rail && "wide:hidden")}><LogoMark className="h-6.5 wide:hidden" /><Logo className="h-9 max-wide:hidden" /></Link>
          <Button variant="ghost" size="icon-sm" onClick={toggle} aria-expanded={!rail} aria-label={rail ? t("expand") : t("collapse")} className="max-wide:hidden"><PanelLeft className="size-5! rtl:-scale-x-100" /></Button>
        </div>
        <nav aria-label={t("main")} className="pt-3"><NavList rail={rail} promo={promo} /></nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-1 bg-sidebar px-3 md:h-16 md:gap-2 md:px-6">
          <Link href="/lobby" aria-label={t("homeLink")} className="me-auto flex min-w-0 rounded-md md:hidden"><LogoMark className="hidden h-7 max-[22.4rem]:block" /><Logo className="h-7 max-[22.4rem]:hidden min-[24.5rem]:h-8.5 rtl:max-[27rem]:h-7" /></Link>
          <button type="button" onClick={() => setSearch(true)} aria-keyshortcuts="Control+K" className="me-auto hidden h-10 w-[min(380px,40vw)] items-center gap-2.5 rounded-full bg-elevated px-4 text-sm text-muted transition-colors hover:text-ink md:flex"><Search className="size-5" aria-hidden />{t("search")}</button>
          <Button variant="ghost" size="icon-md" className="md:hidden" onClick={() => setSearch(true)} aria-label={t("search")}><Search className="size-5!" /></Button>
          <span className="contents max-md:hidden"><Suspense fallback={<span className="size-10" />}><LanguageMenu /></Suspense><ThemeMenu labels={theme} /></span>
          {me && <><Tip label={t("pointsHint")}><Link href="/wallet" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-elevated px-3 text-sm tabular transition-colors hover:bg-line md:px-3.5"><Gem className="size-4 text-accent" aria-hidden /><b className="font-semibold">{f.num(me.points)}</b><span className="text-muted max-md:sr-only">{t("points")}</span></Link></Tip>
            {me.plan !== "free" && <Link href="/membership" className="sun-fill grid h-7 place-items-center rounded-full px-3 font-display text-xs font-semibold max-md:hidden">{me.planName}</Link>}<NotificationsMenu /></>}
          <AccountMenu />
        </header>
        <Notices />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 px-3 pb-10 pt-4 outline-none has-[>[data-lobby]]:max-w-[1720px] max-md:has-[>[data-lobby]]:pt-2.5 md:px-6">{children}</main>
        {!inMatch && <Footer localTools={Boolean(s?.localTools)} />}
      </div>
      <Dialog open={drawer} onOpenChange={setDrawer}><DialogContent side="start" title={t("menuTitle")} closeLabel={t("close")}><nav aria-label={t("main")} className="-mx-2"><NavList drawer onGo={() => setDrawer(false)} promo={promo} /></nav><div className="mt-4 flex items-center justify-between border-t pt-3 text-sm">{t("theme")}<ThemeMenu labels={theme} /></div><div className="flex items-center justify-between text-sm">{t("language")}<Suspense><LanguageMenu /></Suspense></div></DialogContent></Dialog>
      <SearchDialog open={search} onOpen={setSearch} />
      {!inMatch && <BottomNav onMenu={() => setDrawer(true)} />}
    </div>
  );
}
function BottomNav({ onMenu }: { onMenu: () => void }) {
  const t = useTranslations("nav");
  const me = useMe();
  const is = useCurrent();
  const item = "flex h-15 w-full flex-col items-center justify-center gap-1 px-0.5 text-[11px] font-medium";
  return (
    <nav aria-label={t("quick")} className="fixed inset-x-0 bottom-0 z-40 border-t bg-sidebar pb-[env(safe-area-inset-bottom)] md:hidden"><ul className="grid grid-cols-[repeat(5,minmax(auto,1fr))]">
      <li><button type="button" onClick={onMenu} aria-haspopup="dialog" className={cn(item, "text-muted")}><MenuIcon className="size-5" aria-hidden />{t("menuTitle")}</button></li>
      {([["home", "/lobby", Home], ["allGames", "/lobby/games", Gamepad2], ["tournaments", "/tournaments", Trophy], ["profile", me ? `/player/${me.username}` : "/login", User]] as const).map(([k, h, I]) => { const on = is(h); return <li key={k}><Link href={h} aria-current={on ? "page" : undefined} className={cn(item, on ? "font-semibold text-accent" : "text-muted")}><I className="size-5" strokeWidth={on ? 2.5 : 2} aria-hidden /><span className="whitespace-nowrap">{t(k)}</span></Link></li>; })}
    </ul></nav>
  );
}
function Footer({ localTools }: { localTools: boolean }) {
  const t = useTranslations("footer");
  const links: [Parameters<typeof t>[0], string][] = [["about", "/page/about"], ["help", "/help"], ["playWell", "/page/responsible-gaming"], ["limits", "/settings/play"], ["terms", "/legal/terms"], ["privacy", "/legal/privacy"], ["subscriptions", "/legal/subscriptions"]];
  return (
    <footer className="px-3 pb-[calc(5rem+env(safe-area-inset-bottom))] md:px-6 md:pb-8"><div className="mx-auto grid max-w-[1672px] gap-3.5 border-t pt-6 text-[13px] text-muted">
      <Logo className="h-11 justify-self-start" label="Nexora Gaming" /><p className="max-w-[62ch]">{t("freePlay")}</p>
      <nav aria-label={t("titles.support")}><ul className="flex flex-wrap gap-x-5.5">{links.map(([k, h]) => <li key={h}><Link href={h} className="inline-flex min-h-8 items-center hover:text-ink">{t(k)}</Link></li>)}</ul></nav>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs"><p>{t("company")}</p>{localTools && <Link href="/mailbox" className="inline-flex min-h-8 items-center gap-1.5 text-accent hover:underline"><Mail className="size-4" aria-hidden />{t("mailbox")}</Link>}</div>
    </div></footer>
  );
}
/** Pages that need an account explain why instead of failing. */
export function NeedsAccount({ children, title }: { children: ReactNode; title?: string }) {
  const t = useTranslations("common");
  const me = useMe();
  const path = usePathname();
  if (me) return children;
  return <BotState pose="wave" title={title ?? t("needAccount")} action={<><Button asChild size="sm"><Link href={`/login?next=${encodeURIComponent(path)}`}>{t("signIn")}</Link></Button><Button asChild variant="secondary" size="sm"><Link href="/register">{t("join")}</Link></Button></>}>{t("needAccountBody")}</BotState>;
}
export const PageHead = ({ title, lead, actions }: { title: ReactNode; lead?: ReactNode; actions?: ReactNode }) => <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div className="min-w-0"><h1 className="text-[clamp(2.1rem,1.5rem+2.2vw,3.5rem)] uppercase leading-[.95] rtl:text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] rtl:leading-snug">{title}</h1>{lead && <p className="mt-2 max-w-[62ch] text-muted">{lead}</p>}</div>{actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}</div>;
