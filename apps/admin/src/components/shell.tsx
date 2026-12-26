"use client";
import { Badge, Button, cn, Failure, LogoMark, Menu, MenuContent, MenuItem, MenuLabel, MenuTrigger, Skeleton, ThemeMenu, useMounted } from "@lush/ui";
import { ExternalLink, LogOut, Menu as MenuIcon, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { api, useAct, useMe } from "@/lib/api";
import { words } from "@/lib/format";
import { groupsFor, hrefOf, moduleAt } from "@/lib/modules";
import { Directory } from "./directory";

type Groups = ReturnType<typeof groupsFor>;
/** The nine groups. Each opens at the first of its modules that this person may see. */
const Rail = ({ groups, here }: { groups: Groups; here?: string }) => <aside className="scroll-none sticky top-0 hidden h-dvh flex-col items-center overflow-y-auto bg-sidebar pb-3 shadow-[inset_-1px_0_0_var(--line)] lg:flex">
  <Link href="/" className="grid h-[52px] w-full shrink-0 place-items-center" aria-label="LUSH ARENA admin, start page"><LogoMark className="size-7" /></Link>
  <nav aria-label="Module groups" className="w-full"><ul className="space-y-0.5 px-2">{groups.map((g) => { const on = g.name === here; return <li key={g.name}><Link href={hrefOf(g.modules[0]!.key)} aria-current={on ? "true" : undefined} title={g.short === g.name ? undefined : g.name} className={cn("relative flex h-[54px] flex-col items-center justify-center gap-1 rounded-md text-[11px] font-medium leading-none", on ? "bg-elevated text-ink before:absolute before:inset-y-3 before:-start-2 before:w-[3px] before:rounded-e-full before:bg-(--here)" : "text-muted hover:bg-elevated hover:text-ink")}><g.icon className="size-[18px]" strokeWidth={1.7} aria-hidden />{g.short}</Link></li>; })}</ul></nav>
</aside>;
/** The modules of the open group. */
function Tabs({ group, current }: { group: Groups[number]; current: string }) {
  const bar = useRef<HTMLUListElement>(null);
  useEffect(() => { const b = bar.current, on = b?.querySelector<HTMLElement>("[aria-current]"); if (b && on) b.scrollLeft = on.offsetLeft - (b.clientWidth - on.offsetWidth) / 2; }, [current]);
  return <nav aria-label={group.name} className="shadow-[inset_0_-1px_0_var(--line)]"><ul ref={bar} className="scroll-none relative flex gap-1 overflow-x-auto px-1.5 lg:px-3.5">{group.modules.map((m) => { const on = m.key === current; return <li key={m.key} className="shrink-0"><Link href={hrefOf(m.key)} aria-current={on ? "page" : undefined} className={cn("relative flex h-10 items-center rounded-sm px-2.5 text-[13px] font-medium focus-visible:outline-offset-[-3px]", on ? "text-ink after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:bg-(--here)" : "text-muted hover:text-ink")}>{m.label}</Link></li>; })}</ul></nav>;
}
const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((x) => [...x][0] ?? "").join("").toUpperCase();
const onThisComputer = () => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

export function Shell({ children }: { children: ReactNode }) {
  const me = useMe();
  const router = useRouter();
  const mounted = useMounted();
  const path = usePathname();
  const [finding, setFinding] = useState(false);
  const out = useAct(() => api("/auth/logout", { body: {} }), { onDone: () => router.replace("/login") });
  const signedOut = me.isSuccess && !me.data && !me.isFetching;
  useEffect(() => { if (signedOut) router.replace("/login"); }, [signedOut, router]);
  const signedIn = Boolean(me.data);
  useEffect(() => { if (!signedIn) return; const f = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); setFinding((x) => !x); } }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [signedIn]);
  if (me.isError) return <main className="grid min-h-dvh place-items-center p-6"><Failure title="The admin portal did not load" message={me.error.message} retry={() => me.refetch()} retryLabel="Try again" /></main>;
  if (!me.data) return <div aria-busy className="min-h-dvh lg:grid lg:grid-cols-[84px_minmax(0,1fr)]"><div className="hidden bg-sidebar lg:block" /><div className="space-y-4 p-4 lg:px-6"><Skeleton className="h-9" /><Skeleton className="h-9 w-60" /><Skeleton className="h-96" /></div></div>;
  const u = me.data;
  const groups = groupsFor((k) => u.permissions.includes(k));
  const current = moduleAt(path);
  const group = groups.find((g) => g.name === current?.group);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[84px_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-card focus:p-3">Skip to content</a>
      <Rail groups={groups} here={current?.group} />
      <div className="min-w-0"><header className="sticky top-0 z-30 bg-sidebar">
        <div className="flex h-[52px] items-center gap-1.5 px-3 lg:px-4">
          <Button variant="ghost" size="icon-md" className="lg:hidden" aria-label="All modules" onClick={() => setFinding(true)}><MenuIcon /></Button>
          <Link href="/" className="lg:hidden" aria-label="LUSH ARENA admin, start page"><LogoMark className="size-7" /></Link>
          <button type="button" onClick={() => setFinding(true)} aria-keyshortcuts="Control+K Meta+K" className="hidden h-9 w-72 items-center gap-2.5 rounded-md bg-elevated px-3 text-[13px] text-muted hover:text-ink lg:flex"><Search className="size-4" aria-hidden />Go to a module<kbd className="ms-auto rounded-sm border border-line-strong px-1.5 font-sans text-[11px] leading-[18px]" aria-hidden>Ctrl K</kbd></button>
          <span className="flex-1" />
          {mounted && onThisComputer() && <Badge className="max-sm:hidden">Local environment</Badge>}
          <Button asChild variant="ghost" size="sm" className="max-md:hidden"><a href={process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000"} target="_blank" rel="noopener noreferrer"><ExternalLink />Player site</a></Button>
          <ThemeMenu labels={{ title: "Theme", light: "Light", dark: "Dark", system: "System" }} />
          <Menu><MenuTrigger asChild><button type="button" className="flex min-h-10 items-center gap-2.5 rounded-md px-1.5 text-start hover:bg-elevated"><span className="sr-only">Account menu</span><span className="grid size-7 place-items-center rounded-full bg-elevated text-[11px] font-semibold" aria-hidden>{initials(u.displayName)}</span><span className="text-[13px] leading-tight max-sm:hidden"><span className="block font-medium">{u.displayName}</span><span className="block text-xs text-muted">{u.roles.map(words).join(", ")}</span></span></button></MenuTrigger><MenuContent><MenuLabel>{u.email}</MenuLabel><MenuItem onSelect={() => out.mutate()}><LogOut />Sign out</MenuItem></MenuContent></Menu>
        </div>
        {group && current ? <Tabs group={group} current={current.key} /> : <div className="h-10 shadow-[inset_0_-1px_0_var(--line)]" />}
      </header><main id="main" className="mx-auto max-w-[1800px] p-4 lg:px-6"><Suspense>{children}</Suspense></main></div>
      {finding && <Directory groups={groups} current={current?.key} onClose={() => setFinding(false)} />}
    </div>
  );
}
