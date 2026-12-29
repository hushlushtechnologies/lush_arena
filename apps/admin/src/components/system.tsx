"use client";
import { ACTIONS, type ADMIN_MODULES } from "@lush/types";
import { Badge, Button, Checkbox, cn, Empty, Input, Select, Switch } from "@lush/ui";
import { DoorOpen, Lock, Save } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { api, useAct, useCan, useGet } from "@/lib/api";
import { dateTime, num, plural, stamp, words } from "@/lib/format";
import { Loadable } from "./charts";
import { ActionDialog, Discard, type Doing } from "./dialogs";
import { Facts, Figures, Head, Note, Panel, PANEL, PanelHead, PlainTable, Status } from "./parts";

/* ---------- Live rooms ---------- */
interface Live { code: string; gameId: string; gameName: string; visibility: string; capacity: number; phase: string; players: { username: string; connected: boolean }[] }
export function Rooms() {
  const can = useCan();
  const q = useGet<{ live: Live[]; online: number; history: { code: string; game: string; visibility: string; capacity: number; host: string | null; createdAt: string; closedAt: string | null; matches: number }[] }>("/rooms", undefined, { refetchInterval: 5000 });
  const close = useAct((v: { code: string; reason: string }) => api(`/rooms/${v.code}/close`, { body: { reason: v.reason } }), { done: "Room closed", onFail: () => true });
  const [doing, setDoing] = useState<Doing | null>(null);
  const ask = (code: string) => setDoing({ names: [code], action: { key: "close", label: "Close room", tone: "danger", needsReason: true, confirm: "Everyone in the room goes back to the lobby, and a match in progress is cancelled. No result is recorded." }, run: (reason) => close.mutateAsync({ code, reason }) });
  const manage = can("rooms.manage");
  return <><Head title="Gaming rooms" lead="Rooms open right now, refreshed every five seconds, and the last 50 created." /><Loadable q={q}>{({ live, online, history }) => <>
    <Figures items={[{ label: "Open rooms", value: num(live.length) }, { label: "Playing now", value: num(live.filter((r) => r.phase === "playing").length) }, { label: "Players online", value: num(online) }]} />
    <Panel className="mb-4"><PanelHead title="Open now" />{live.length === 0 ? <Empty className="border-0 py-8" icon={DoorOpen} title="No rooms are open">A room appears here as soon as a player creates one.</Empty>
      : <PlainTable wide caption="Open rooms" head={["Code", "Game", "Type", "State", "Players", ...(manage ? [{ label: "Action", end: true }] : [])]} rows={live.map((r) => ({ key: r.code, cells: [<span key="c" className="font-mono">{r.code}</span>, r.gameName, words(r.visibility), <Status key="s" tone={r.phase === "playing" ? "info" : "neutral"}>{words(r.phase)}</Status>, `${r.players?.map((p) => p.username).join(", ") || "Nobody seated"} (${r.players?.length ?? 0} of ${r.capacity})`, ...(manage ? [<Button key="x" variant="danger" size="sm" className="my-1 h-7 text-[13px]" aria-label={`Close room ${r.code}`} onClick={() => ask(r.code)}>Close room</Button>] : [])] }))} />}</Panel>
    <Panel><PanelHead title="Recent" />{history.length === 0 ? <p className="text-sm text-muted">No rooms have been created yet.</p> : <PlainTable wide caption="Recent rooms" head={["Code", "Game", "Type", "Host", { label: "Seats", end: true }, { label: "Matches", end: true }, "Created", "Closed"]} rows={history.map((r) => ({ key: r.code + r.createdAt, cells: [<span key="c" className="font-mono">{r.code}</span>, r.game, words(r.visibility), r.host ?? "–", num(r.capacity), num(r.matches), stamp(r.createdAt), r.closedAt ? stamp(r.closedAt) : <Status key="s" tone="info">Open</Status>] }))} />}</Panel>
  </>}</Loadable>{doing && <ActionDialog doing={doing} onClose={() => setDoing(null)} />}</>;
}

/* ---------- Roles ---------- */
interface RolesData { modules: typeof ADMIN_MODULES; roles: { id: string; name: string; description: string; members: number; permissions: string[] }[] }
export function Roles() {
  const q = useGet<RolesData>("/roles");
  return <><Head title="Roles and permissions" lead="What each staff role can open and do. The server checks these on every request, so a hidden button is never the only protection." /><Loadable q={q}>{(d) => <RolesView d={d} />}</Loadable></>;
}
function RolesView({ d }: { d: RolesData }) {
  const can = useCan();
  const [id, setId] = useState(d.roles[0]!.id);
  const [dirty, setDirty] = useState(false);
  const [next, setNext] = useState<string | null>(null);
  const role = d.roles.find((r) => r.id === id)!;
  const go = (to: string) => { if (to === id) return; if (dirty) setNext(to); else setId(to); };
  return <div className="grid items-start gap-4 lg:grid-cols-[232px_minmax(0,1fr)]">
    <Select aria-label="Role" className="lg:hidden" value={id} onChange={(e) => go(e.target.value)}>{d.roles.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.members})</option>)}</Select>
    <ul aria-label="Roles" className={cn(PANEL, "p-1.5 max-lg:hidden")}>{d.roles.map((r) => <li key={r.id}><button type="button" aria-current={r.id === id || undefined} onClick={() => go(r.id)} className={cn("flex min-h-9 w-full items-center justify-between gap-2 rounded-md px-2.5 text-start text-[13px]", r.id === id ? "bg-elevated font-medium" : "text-muted hover:bg-elevated hover:text-ink")}><span>{r.name}</span><span className="tabular text-xs text-muted">{r.members}<span className="sr-only"> people</span></span></button></li>)}</ul>
    <Matrix key={`${id}:${role.permissions.length}`} d={d} role={role} locked={role.id === "super_admin" || !can("roles.manage")} onDirty={setDirty} />
    {next && <Discard onStay={() => setNext(null)} onLeave={() => { setDirty(false); setId(next); setNext(null); }} />}
  </div>;
}
function Matrix({ d, role, locked, onDirty }: { d: RolesData; role: RolesData["roles"][number]; locked: boolean; onDirty: (v: boolean) => void }) {
  const start = useMemo(() => new Set(role.permissions), [role]);
  const [set, setSet] = useState(start);
  const count = (s: Set<string>) => [...s].filter((x) => !start.has(x)).length + [...start].filter((x) => !s.has(x)).length;
  const put = (s: Set<string>) => { setSet(s); onDirty(count(s) > 0); };
  const save = useAct(() => api(`/roles/${role.id}`, { method: "PUT", body: { permissions: [...set] } }), { done: `${role.name} saved`, onDone: () => onDirty(false) });
  const changes = count(set);
  const toggle = (k: string, mod: string, action: string) => { const n = new Set(set); if (n.has(k)) { n.delete(k); if (action === "view") for (const x of set) if (x.startsWith(`${mod}.`)) n.delete(x); } else { n.add(k); n.add(`${mod}.view`); } put(n); };
  const groups = [...new Set(d.modules.map((m) => m.group))];
  const head = "sticky top-0 z-20 h-9 border-b bg-[color-mix(in_srgb,var(--elevated)_55%,var(--card))] font-medium";
  return <section className={cn(PANEL, "min-w-0 overflow-hidden")} aria-label={role.name}><div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"><div><h2 className="text-[15px]">{role.name}</h2><p className="text-[13px] text-muted">{role.description}</p></div>{role.id === "super_admin" ? <Badge><Lock className="size-3" />Always full access</Badge> : locked ? <Badge>View only</Badge> : <div className="flex items-center gap-2">{changes > 0 && <Button variant="ghost" size="sm" onClick={() => put(start)}>Undo {changes}</Button>}<Button size="sm" disabled={!changes} loading={save.isPending} onClick={() => save.mutate()}><Save />Save changes</Button></div>}</div>
    <div className="relative overflow-auto border-t scroll-ps-52 scroll-pt-10 max-h-[max(16rem,calc(100dvh-9rem))] lg:[@media(min-height:40rem)]:max-h-[calc(100dvh-15rem)]" tabIndex={0} role="region" aria-label={`Permissions for ${role.name}`}><table className="w-full border-separate border-spacing-0 text-sm"><thead><tr className="text-xs text-muted"><th scope="col" className={cn(head, "start-0 z-30 px-4 text-start")}>Module</th>{ACTIONS.map((a) => <th key={a} scope="col" className={cn(head, "px-2 text-center")}>{words(a)}</th>)}</tr></thead>{groups.map((g) => <tbody key={g}><tr><th colSpan={ACTIONS.length + 1} scope="colgroup" className="px-4 pb-1 pt-4 text-start text-xs font-medium text-muted"><span className="sticky start-4">{g}</span></th></tr>{d.modules.filter((m) => m.group === g).map((m) => <tr key={m.key} className="[--row:var(--card)] hover:[--row:color-mix(in_srgb,var(--elevated)_55%,var(--card))]"><th scope="row" className="sticky start-0 z-10 h-9 whitespace-nowrap border-t bg-(--row) px-4 text-start font-normal">{m.label}</th>{ACTIONS.map((a) => { const k = `${m.key}.${a}`; return <td key={a} className="border-t bg-(--row) px-2 text-center">{(m.actions as readonly string[]).includes(a) ? <Checkbox className="mx-auto" aria-label={`${m.label}: ${a}`} disabled={locked} checked={role.id === "super_admin" || set.has(k)} onCheckedChange={() => toggle(k, m.key, a)} /> : null}</td>; })}</tr>)}</tbody>)}</table></div></section>;
}

/* ---------- Settings ---------- */
interface Setting { key: string; value: unknown; label: string; description: string; kind: "number" | "boolean" | "text"; updatedAt: string | null }
const SECTIONS: [string, (key: string) => boolean][] = [["Registration", (k) => ["registration_open", "min_age", "terms_version"].includes(k)], ["Points", (k) => k.startsWith("points_")], ["Site", () => true]];
export function SettingsView() {
  const can = useCan();
  const q = useGet<Setting[]>("/settings");
  return <div className="max-w-4xl"><Head title="General settings" lead="Platform-wide values. Each change takes effect straight away and is written to the audit log." /><Loadable q={q}>{(list) => <div className="grid gap-4">{SECTIONS.map(([title], i) => { const mine = list.filter((s) => SECTIONS.findIndex(([, has]) => has(s.key)) === i); return mine.length > 0 && <Panel key={title}><PanelHead title={title} /><div className="divide-y">{mine.map((s) => <SettingRow key={`${s.key}:${JSON.stringify(s.value)}`} s={s} edit={can("settings.manage")} />)}</div></Panel>; })}</div>}</Loadable><Note className="mt-4">There is no setting that turns on deposits, withdrawals, wagering or cash prizes. Those features do not exist in this build.</Note></div>;
}
function SettingRow({ s, edit }: { s: Setting; edit: boolean }) {
  const [v, setV] = useState(String(s.value ?? ""));
  const save = useAct((value: unknown) => api(`/settings/${s.key}`, { method: "PUT", body: { value } }), { done: `${s.label} saved` });
  const id = `set-${s.key}`;
  return <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3 first:pt-0 last:pb-0 sm:flex-nowrap"><div className="min-w-0"><label htmlFor={id} className="text-sm font-medium">{s.label}</label><p id={`${id}-d`} className="text-[13px] text-muted">{s.description}</p></div>{s.kind === "boolean" ? <Switch id={id} aria-describedby={`${id}-d`} checked={s.value === true} disabled={!edit || save.isPending} onCheckedChange={(x) => save.mutate(x)} /> : <form className="flex w-full shrink-0 gap-2 sm:w-72" aria-label={s.label} onSubmit={(e) => { e.preventDefault(); save.mutate(s.kind === "number" ? Number(v) : v); }}><Input id={id} aria-describedby={`${id}-d`} type={s.kind === "number" ? "number" : "text"} className="h-9 sm:text-sm" value={v} disabled={!edit} onChange={(e) => setV(e.target.value)} />{edit && <Button type="submit" size="sm" variant="secondary" loading={save.isPending} disabled={v === String(s.value ?? "")}>Save</Button>}</form>}</div>;
}

/* ---------- Health ---------- */
interface HealthData { uptimeSeconds: number; node: string; environment: string; database: { engine: string; version: string; latencyMs: number; sizeMb: number }; memoryMb: number; heapMb: number; online: number; rooms: number; running: number; outbox: number; sessions: number; integrations: Record<string, boolean>; codes?: { staff: boolean; email: boolean } }
export function Health() {
  const q = useGet<HealthData>("/health", undefined, { refetchInterval: 10_000 });
  return <><Head title="System health" lead={`Measured by this server${q.dataUpdatedAt ? ` on ${dateTime(new Date(q.dataUpdatedAt).toISOString())}` : ""} and refreshed every ten seconds.`} /><Loadable q={q}>{(h) => <>
    <Figures items={[{ label: "API uptime", value: `${Math.floor(h.uptimeSeconds / 3600)}h ${Math.floor((h.uptimeSeconds % 3600) / 60)}m`, note: `${words(h.environment)} environment` }, { label: "Database reply", value: `${h.database.latencyMs} ms`, note: `${h.database.sizeMb} MB stored` }, { label: "API memory", value: `${num(h.memoryMb)} MB`, note: `${num(h.heapMb)} MB in use by code` }, { label: "Online players", value: num(h.online), note: `${plural(h.rooms, "room", "rooms")} open` }, { label: "Signed-in sessions", value: num(h.sessions), note: `${plural(h.running, "match", "matches")} running` }]} />
    <div className="grid items-start gap-4 xl:grid-cols-2"><Panel><PanelHead title="Services in this build" /><Facts items={[["API and realtime", `Node.js ${h.node}`], ["Database", `${h.database.engine}, ${h.database.version}`], ["Email", `Local outbox, messages kept: ${num(h.outbox)}`], ...(h.codes ? ([["Authenticator code for staff", h.codes.staff], ["Email code before rooms", h.codes.email]] as const).map(([k, on]): [string, ReactNode] => [k, <Status key="c" tone={on ? "ok" : "warn"}>{on ? "Required" : "Optional"}</Status>]) : [])]} /></Panel>
      <Panel><PanelHead title="Outside services" hint="“Not connected” means the account or keys have not been supplied. Nothing is simulated in their place." /><Facts items={Object.entries(h.integrations).map(([k, on]) => [k, <Status key="s" tone={on ? "ok" : "neutral"}>{on ? "Key present" : "Not connected"}</Status>])} /></Panel></div></>}</Loadable></>;
}
