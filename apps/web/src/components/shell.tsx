"use client";
import { Badge, Button, buttonVariants, cn, Dialog, DialogContent, Logo, Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger, ThemeMenu, Tip, toast, Avatar, Empty, Skeleton } from "@lush/ui";
import { useQueryClient } from "@tanstack/react-query";
import { Award, Bell, Brain, ChevronsLeft, Clock, Crown, Dices, Flag, Gamepad2, Gem, Globe, Heart, HelpCircle, Home, Joystick, LogOut, Mail, Medal, Menu as MenuIcon, Puzzle, Search, Settings, Swords, Target, Trophy, User, Users, Volleyball, type LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import type { Game } from "@lush/types";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { api, useAct, useGet, useMe } from "@/lib/api";
import { useFmt } from "@/lib/format";
import { getSocket } from "@/lib/socket";
import { GameThumb } from "./games";

type Item = [key: Parameters<ReturnType<typeof useTranslations<"nav">>>[0], href: string, icon: LucideIcon];
const GROUPS: { key: "play" | "you" | "more"; items: Item[] }[] = [
  { key: "play", items: [["home", "/", Home], ["allGames", "/games", Gamepad2], ["originals", "/games?category=originals", Crown], ["arcade", "/games?category=arcade", Joystick], ["puzzle", "/games?category=puzzle", Puzzle], ["brain", "/games?category=brain", Brain], ["classic", "/games?category=classic", Dices], ["sports", "/games?category=sports", Volleyball], ["racing", "/games?category=racing", Flag], ["multiplayer", "/multiplayer", Swords], ["solo", "/games?mode=solo&available=1", Target], ["tournaments", "/tournaments", Trophy]] },
  { key: "you", items: [["favourites", "/favourites", Heart], ["recent", "/recent", Clock], ["leaderboards", "/leaderboards", Medal], ["achievements", "/achievements", Award], ["friends", "/friends", Users], ["wallet", "/wallet", Gem], ["membership", "/membership", Crown], ["notifications", "/notifications", Bell]] },
  { key: "more", items: [["help", "/help", HelpCircle], ["settings", "/settings", Settings]] },
];
function useCurrent() {
  const path = usePathname();
  const q = useSearchParams();
  const here = path + (path === "/games" && (q.get("category") || q.get("mode")) ? `?${q.get("category") ? `category=${q.get("category")}` : `mode=${q.get("mode")}&available=1`}` : "");
  return (href: string) => (href.includes("?") || href === "/games" || href === "/" ? here === href : here === href || here.startsWith(`${href}/`));
}
function NavList({ rail, onGo }: { rail?: boolean; onGo?: () => void }) {
  const t = useTranslations("nav");
  const is = useCurrent();
  return <>{GROUPS.map((g) => (
    <div key={g.key} className="mb-4">
      {!rail && <p className="px-3 pb-1.5 text-xs font-medium text-muted">{t(`groups.${g.key}`)}</p>}
      <ul className="space-y-0.5">{g.items.map(([k, href, I]) => {
        const on = is(href);
        const a = <Link href={href} onClick={onGo} aria-current={on ? "page" : undefined} aria-label={rail ? t(k) : undefined} className={cn("relative flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors", rail && "justify-center px-0", on ? "bg-accent-soft text-accent before:absolute before:inset-y-2 before:start-0 before:w-0.5 before:rounded-full before:bg-accent" : "text-muted hover:bg-elevated hover:text-ink")}><I className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />{!rail && t(k)}</Link>;
        return <li key={k}>{rail ? <Tip label={t(k)} side="right">{a}</Tip> : a}</li>;
      })}</ul>
    </div>))}</>;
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
      <form role="search" onSubmit={(e) => { e.preventDefault(); go(`/games${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`); }}>
        <label className="relative block"><span className="sr-only">{t("label")}</span><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input autoFocus type="search" name="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("placeholder")} autoComplete="off" enterKeyHint="search" className="h-12 w-full rounded-md border border-field bg-bg ps-10 pe-3 text-base" /></label>
      </form>
      <div className="mt-4 min-h-40" aria-live="polite">
        {r.isPending ? <div className="space-y-2"><Skeleton className="h-14" /><Skeleton className="h-14" /></div> : r.isError ? <p className="py-8 text-center text-sm text-bad">{t("failed")}</p> : r.data.items.length === 0 ? <p className="py-8 text-center text-sm text-muted">{t("none", { q: term })}</p>
          : <ul className="space-y-1">{r.data.items.map((g) => <li key={g.id}><button type="button" onClick={() => go(`/games/${g.slug}`)} className="flex w-full items-center gap-3 rounded-md p-1.5 text-start hover:bg-elevated"><GameThumb id={g.artwork} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{g.name}</span><span className="block truncate text-[13px] text-muted">{g.categoryName}</span></span>{!g.playable && <Badge>{t("soon")}</Badge>}</button></li>)}</ul>}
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
  return <Menu><MenuTrigger asChild><Button variant="ghost" size="icon" aria-label={t("language")}><Globe className="size-5!" /></Button></MenuTrigger><MenuContent>{([["en", "English"], ["ar", "العربية"]] as const).map(([l, n]) => <MenuItem key={l} onSelect={() => pick(l)} aria-current={locale === l ? "true" : undefined} className={locale === l ? "text-accent" : ""}><span lang={l}>{n}</span></MenuItem>)}</MenuContent></Menu>;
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
      <MenuTrigger asChild><Button variant="ghost" size="icon" className="relative" aria-label={t("open", { n: me.unread })}><Bell className="size-5!" />{me.unread > 0 && <span className="absolute end-1 top-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold text-bg tabular">{me.unread > 9 ? "9+" : me.unread}</span>}</Button></MenuTrigger>
      <MenuContent className="w-[min(92vw,22rem)]">
        <MenuLabel className="flex items-center justify-between font-display text-sm font-semibold text-ink">{t("title")}</MenuLabel>
        <div className="max-h-80 overflow-y-auto">{list.isPending ? <Skeleton className="m-2 h-14" /> : !list.data?.items.length ? <p className="px-3 py-8 text-center text-sm text-muted">{t("empty")}</p> : list.data.items.slice(0, 6).map((n) => (
          <MenuItem key={n.id} className="items-start py-2.5" onSelect={() => { if (!n.readAt) read.mutate(n.id); router.push(n.link ?? "/notifications"); }}><span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.readAt ? "bg-line-strong" : "bg-accent")} /><span className="min-w-0"><span className="line-clamp-2 font-medium">{n.title}</span><span className="text-xs text-muted">{f.ago(n.createdAt)}</span></span></MenuItem>))}</div>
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
  if (!me) return <div className="flex items-center gap-1.5"><Link href={`/login?next=${encodeURIComponent(path)}`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-10 text-ink")}>{t("signIn")}</Link><Link href="/register" className={cn(buttonVariants({ size: "sm" }), "h-10 max-sm:hidden")}>{t("join")}</Link></div>;
  return (
    <Menu><MenuTrigger asChild><button type="button" className="flex h-11 items-center gap-2 rounded-md px-1.5 hover:bg-elevated"><span className="sr-only">{t("account")}</span><Avatar crest={me.avatar} name="" className="size-8" /><span className="hidden text-start leading-tight xl:block"><span className="block max-w-28 truncate text-sm font-medium">{me.displayName}</span><span className={cn("block text-xs", me.plan === "free" ? "text-muted" : "text-accent")}>{me.planName}</span></span></button></MenuTrigger>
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
      if (title) toast(title, n.link ? { action: { label: t("view"), onClick: () => router.push(n.link!) } } : undefined);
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
    {me && !me.emailVerified && <p role="status" className="border-b bg-accent-soft px-4 py-2 text-center text-sm">{t("verify")} <Link href="/verify" className="font-medium text-accent underline underline-offset-4">{t("verifyCta")}</Link></p>}
  </>;
}
export function Shell({ children }: { children: ReactNode }) {
  const t = useTranslations("nav");
  const me = useMe();
  const f = useFmt();
  const [rail, setRail] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const s = useGet<Status>("/content/status").data;
  useEffect(() => { try { setRail(localStorage.getItem("lush-rail") === "1"); } catch { /* storage blocked */ } }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(true); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  const toggle = () => setRail((v) => { try { localStorage.setItem("lush-rail", v ? "0" : "1"); } catch { /* storage blocked */ } return !v; });
  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="gold-fill fixed start-3 top-3 z-[70] -translate-y-20 rounded-md px-4 py-2 font-medium focus:translate-y-0">{t("skip")}</a>
      <Live />
      <aside className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col border-e bg-sidebar transition-[width] lg:flex", rail ? "w-[72px]" : "w-60")}>
        <div className={cn("flex h-16 shrink-0 items-center", rail ? "justify-center" : "px-4")}><Link href="/" aria-label={t("homeLink")}><Logo compact={rail} /></Link></div>
        <nav aria-label={t("main")} className="min-h-0 flex-1 overflow-y-auto px-3 pt-2"><Suspense><NavList rail={rail} /></Suspense></nav>
        <div className="border-t p-3"><Button variant="ghost" size="sm" onClick={toggle} aria-expanded={!rail} className="w-full" aria-label={rail ? t("expand") : t("collapse")}><ChevronsLeft className={cn("rtl:rotate-180", rail && "rotate-180 rtl:rotate-0")} />{!rail && t("collapse")}</Button></div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b bg-bg/90 backdrop-blur-md">
          <div className="flex h-16 items-center gap-1 px-3 sm:px-5">
            <Button variant="ghost" size="icon" className="-ms-2 lg:hidden" onClick={() => setDrawer(true)} aria-label={t("menu")}><MenuIcon className="size-5!" /></Button>
            <Link href="/" aria-label={t("homeLink")} className="lg:hidden"><Logo compact className="sm:hidden" /><Logo className="max-sm:hidden" /></Link>
            <button type="button" onClick={() => setSearch(true)} className="hidden h-11 w-full max-w-sm items-center gap-2.5 rounded-md border border-field bg-card px-3 text-sm text-muted hover:border-accent md:flex lg:ms-0 md:ms-4"><Search className="size-4" aria-hidden />{t("search")}<kbd className="ms-auto rounded-sm bg-elevated px-1.5 py-0.5 font-sans text-xs" dir="ltr">Ctrl K</kbd></button>
            <div className="ms-auto flex items-center gap-0.5">
              <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setSearch(true)} aria-label={t("search")}><Search className="size-5!" /></Button>
              <Suspense fallback={<span className="size-11" />}><LanguageMenu /></Suspense>
              <ThemeMenu labels={{ title: t("theme"), light: t("light"), dark: t("dark"), system: t("system") }} className="max-sm:hidden" />
              {me && <><NotificationsMenu /><Tip label={t("pointsHint")}><Link href="/wallet" className="hidden h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium tabular hover:border-accent md:flex"><Gem className="size-4 text-accent" aria-hidden />{f.num(me.points)}<span className="sr-only">{t("points")}</span></Link></Tip></>}
              <AccountMenu />
            </div>
          </div>
        </header>
        <Notices />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8">{children}</main>
        <Footer localTools={Boolean(s?.localTools)} />
      </div>
      <Dialog open={drawer} onOpenChange={setDrawer}><DialogContent side="start" title={t("menu")} closeLabel={t("close")}><nav aria-label={t("main")} className="-mx-2"><Suspense><NavList onGo={() => setDrawer(false)} /></Suspense></nav><div className="flex items-center justify-between border-t pt-4 text-sm sm:hidden">{t("theme")}<ThemeMenu labels={{ title: t("theme"), light: t("light"), dark: t("dark"), system: t("system") }} /></div></DialogContent></Dialog>
      <SearchDialog open={search} onOpen={setSearch} />
      <Suspense><BottomNav /></Suspense>
    </div>
  );
}
function BottomNav() {
  const t = useTranslations("nav");
  const me = useMe();
  const is = useCurrent();
  return (
    <nav aria-label={t("quick")} className="fixed inset-x-0 bottom-0 z-40 border-t bg-sidebar pb-[env(safe-area-inset-bottom)] lg:hidden"><ul className="mx-auto grid max-w-lg grid-cols-5">
      {([["home", "/", Home], ["games", "/games", Gamepad2], ["wallet", "/wallet", Gem], ["membership", "/membership", Crown], ["profile", me ? `/player/${me.username}` : "/login", User]] as const).map(([k, h, I]) => { const on = is(h); return <li key={k}><Link href={h} aria-current={on ? "page" : undefined} className={cn("flex h-15 flex-col items-center justify-center gap-1 text-[11px] font-medium", on ? "text-accent" : "text-muted")}><I className="size-5" strokeWidth={1.75} aria-hidden />{t(k)}</Link></li>; })}
    </ul></nav>
  );
}
function Footer({ localTools }: { localTools: boolean }) {
  const t = useTranslations("footer");
  const cols: { title: "play" | "support" | "legal"; links: [Parameters<typeof t>[0], string][] }[] = [
    { title: "play", links: [["games", "/games"], ["multiplayer", "/multiplayer"], ["tournaments", "/tournaments"], ["leaderboards", "/leaderboards"], ["membership", "/membership"]] },
    { title: "support", links: [["help", "/help"], ["playWell", "/page/responsible-gaming"], ["limits", "/settings/play"], ["about", "/page/about"]] },
    { title: "legal", links: [["terms", "/legal/terms"], ["privacy", "/legal/privacy"], ["subscriptions", "/legal/subscriptions"]] },
  ];
  return (
    <footer className="mt-10 border-t bg-sidebar pb-20 lg:pb-0"><div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="max-w-sm"><Logo /><p className="mt-4 text-sm text-muted">{t("freePlay")}</p></div>
        {cols.map((c) => <nav key={c.title} aria-label={t(`titles.${c.title}`)}><p className="mb-2 font-display text-sm font-semibold">{t(`titles.${c.title}`)}</p><ul>{c.links.map(([k, h]) => <li key={h}><Link href={h} className="inline-flex min-h-9 items-center text-sm text-muted hover:text-accent">{t(k)}</Link></li>)}</ul></nav>)}
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-5 text-[13px] text-muted"><p>{t("company")}</p>{localTools && <Link href="/mailbox" className="inline-flex min-h-9 items-center gap-1.5 text-accent hover:underline"><Mail className="size-4" />{t("mailbox")}</Link>}</div>
    </div></footer>
  );
}
/** Pages that need an account explain why instead of failing. */
export function NeedsAccount({ children, title }: { children: ReactNode; title?: string }) {
  const t = useTranslations("common");
  const me = useMe();
  const path = usePathname();
  if (me) return children;
  return <Empty icon={User} title={title ?? t("needAccount")} action={<div className="flex gap-2"><Button asChild size="sm"><Link href={`/login?next=${encodeURIComponent(path)}`}>{t("signIn")}</Link></Button><Button asChild variant="secondary" size="sm"><Link href="/register">{t("join")}</Link></Button></div>}>{t("needAccountBody")}</Empty>;
}
export const PageHead = ({ title, lead, actions }: { title: ReactNode; lead?: ReactNode; actions?: ReactNode }) => <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div className="min-w-0"><h1 className="text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)]">{title}</h1>{lead && <p className="mt-2 max-w-[62ch] text-muted">{lead}</p>}</div>{actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}</div>;
