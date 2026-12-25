"use client";
import { ADMIN_MODULES } from "@lush/types";
import { Avatar, Badge, Button, cn, Dialog, DialogContent, Failure, Input, Logo, Menu, MenuContent, MenuItem, MenuLabel, MenuTrigger, Skeleton, ThemeMenu } from "@lush/ui";
import { ExternalLink, LogOut, Menu as MenuIcon, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { api, useAct, useMe } from "@/lib/api";
import { words } from "@/lib/format";
import { iconOf } from "@/lib/icons";

function Nav({ can, onGo }: { can: (k: string) => boolean; onGo?: () => void }) {
  const path = usePathname();
  const [q, setQ] = useState("");
  const list = ADMIN_MODULES.filter((m) => can(`${m.key}.view`) && m.label.toLowerCase().includes(q.trim().toLowerCase()));
  const groups = [...new Set(list.map((m) => m.group))];
  return <><label className="relative mb-3 block"><span className="sr-only">Find a module</span><Search className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a module" className="h-9 ps-8 text-sm" /></label>
    {groups.length === 0 && <p className="px-3 text-sm text-muted">No module matches.</p>}
    {groups.map((g) => <div key={g} className="mb-4"><p className="px-3 pb-1.5 text-xs font-medium text-muted">{g}</p><ul className="space-y-0.5">{list.filter((m) => m.group === g).map((m) => { const href = m.key === "dashboard" ? "/" : `/${m.key}`; const on = path === href; const I = iconOf(m.icon); return <li key={m.key}><Link href={href} onClick={onGo} aria-current={on ? "page" : undefined} className={cn("relative flex h-9 items-center gap-2.5 rounded-md px-3 text-sm font-medium", on ? "bg-accent-soft text-accent before:absolute before:inset-y-2 before:start-0 before:w-0.5 before:rounded-full before:bg-accent" : "text-muted hover:bg-elevated hover:text-ink")}><I className="size-4 shrink-0" strokeWidth={1.7} aria-hidden /><span className="truncate">{m.label}</span></Link></li>; })}</ul></div>)}</>;
}
export function Shell({ children }: { children: ReactNode }) {
  const me = useMe();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const out = useAct(() => api("/auth/logout", { body: {} }), { onDone: () => router.replace("/login") });
  const signedOut = me.isSuccess && !me.data;
  useEffect(() => { if (signedOut) router.replace("/login"); }, [signedOut, router]);
  if (me.isError) return <main className="grid min-h-dvh place-items-center p-6"><Failure title="The admin portal did not load" message={me.error.message} retry={() => me.refetch()} retryLabel="Try again" /></main>;
  if (!me.data) return <div aria-busy className="grid min-h-dvh lg:grid-cols-[250px_1fr]"><Skeleton className="m-4 hidden lg:block" /><div className="space-y-4 p-6"><Skeleton className="h-10 w-60" /><Skeleton className="h-96" /></div></div>;
  const u = me.data;
  const can = (k: string) => u.permissions.includes(k);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-card focus:p-3">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh flex-col border-e bg-sidebar lg:flex"><Link href="/" className="flex h-16 shrink-0 items-center px-4"><Logo /></Link><nav aria-label="Admin modules" className="flex-1 overflow-y-auto px-2.5 pb-6 pt-1"><Nav can={can} /></nav></aside>
      <div className="min-w-0"><header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-bg px-4 sm:px-6">
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><MenuIcon /></Button><p className="font-display font-semibold max-sm:hidden">Admin portal</p><Badge tone="warn" className="ms-1">Local environment</Badge><span className="flex-1" />
        <Button asChild variant="ghost" size="sm" className="max-md:hidden"><a href={process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000"} target="_blank" rel="noopener noreferrer"><ExternalLink />Player site</a></Button>
        <ThemeMenu labels={{ title: "Theme", light: "Light", dark: "Dark", system: "System" }} />
        <Menu><MenuTrigger asChild><button type="button" className="flex min-h-10 items-center gap-2.5 rounded-md px-1.5 hover:bg-elevated"><span className="sr-only">Account menu</span><Avatar crest={u.avatar} name="" className="size-8" /><span className="text-start text-sm leading-tight max-sm:hidden"><span className="block font-medium">{u.displayName}</span><span className="block text-xs text-muted">{u.roles.map(words).join(", ")}</span></span></button></MenuTrigger><MenuContent><MenuLabel>{u.email}</MenuLabel><MenuItem onSelect={() => out.mutate()}><LogOut />Sign out</MenuItem></MenuContent></Menu>
      </header><main id="main" className="mx-auto max-w-[1680px] px-4 py-6 sm:px-6"><Suspense>{children}</Suspense></main></div>
      <Dialog open={open} onOpenChange={setOpen}><DialogContent side="start" title="Admin modules"><nav aria-label="Admin modules"><Nav can={can} onGo={() => setOpen(false)} /></nav></DialogContent></Dialog>
    </div>
  );
}
export const Head = ({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) => <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h1 className="text-2xl sm:text-[28px]">{title}</h1>{lead && <p className="mt-1 max-w-[80ch] text-sm text-muted">{lead}</p>}</div>{children && <div className="flex flex-wrap items-center gap-2">{children}</div>}</div>;
