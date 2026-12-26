"use client";
import { cn, Dialog, DialogContent, Input } from "@lush/ui";
import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type KeyboardEvent } from "react";
import { iconOf } from "@/lib/icons";
import { hrefOf, type groupsFor } from "@/lib/modules";

/** Every module this person may open, on one sheet. Typing narrows it, Enter opens the first match, the arrow keys move through the list. */
export function Directory({ groups, current, onClose }: { groups: ReturnType<typeof groupsFor>; current?: string; onClose: () => void }) {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = groups.map((g) => ({ ...g, modules: g.modules.filter((m) => words.every((w) => `${m.label} ${g.name}`.toLowerCase().includes(w))) })).filter((g) => g.modules.length);
  const first = found[0]?.modules[0];
  const keys = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && e.target instanceof HTMLInputElement && first) { e.preventDefault(); router.push(hrefOf(first.key)); onClose(); }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const all = [...(box.current?.querySelectorAll<HTMLElement>("input, a") ?? [])];
    const to = all[all.indexOf(document.activeElement as HTMLElement) + (e.key === "ArrowDown" ? 1 : -1)];
    if (to) { e.preventDefault(); to.focus(); }
  };
  return <Dialog open onOpenChange={(o) => !o && onClose()}><DialogContent title="Go to a module" className="sm:top-[9vh] sm:max-w-5xl sm:translate-y-0"><div ref={box} onKeyDown={keys}>
    <label className="relative block"><span className="sr-only">Find a module</span><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input data-autofocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a name, for example wallets" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go" className="ps-9" /></label>
    <p role="status" className="sr-only">{q && `${found.reduce((n, g) => n + g.modules.length, 0)} modules found`}</p>
    {found.length === 0 ? <p className="py-10 text-center text-sm text-muted">No module has that name, or your role can’t open it.</p>
      : <nav aria-label="All modules" className="mt-4 gap-x-6 sm:columns-2 md:columns-3 lg:columns-4">{found.map((g) => <section key={g.name} className="mb-4 break-inside-avoid"><h3 className="px-2 pb-1 font-sans text-xs font-medium tracking-normal text-muted">{g.name}</h3><ul>{g.modules.map((m) => { const I = iconOf(m.icon); return <li key={m.key}><Link href={hrefOf(m.key)} onClick={onClose} aria-current={m.key === current ? "page" : undefined} className={cn("flex h-8 items-center gap-2.5 rounded-md px-2 text-sm hover:bg-elevated focus-visible:bg-elevated", words.length > 0 && m === first && "bg-elevated", m.key === current && "font-medium")}><I className="size-4 shrink-0 text-muted" strokeWidth={1.7} aria-hidden /><span className="truncate">{m.label}</span>{m.key === current && <span className="ms-auto size-1.5 rounded-full bg-(--here)"><span className="sr-only">You are here</span></span>}</Link></li>; })}</ul></section>)}</nav>}
  </div></DialogContent></Dialog>;
}
