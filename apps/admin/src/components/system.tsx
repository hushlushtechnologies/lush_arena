"use client";
import { ACTIONS, type ADMIN_MODULES } from "@lush/types";
import { Badge, Button, Card, Checkbox, cn, Empty, Input, Switch } from "@lush/ui";
import { DoorOpen, Lock, Save } from "lucide-react";
import { useMemo, useState } from "react";
import { api, useAct, useCan, useGet } from "@/lib/api";
import { dateTime, num, words } from "@/lib/format";
import { Loadable, Stats } from "./charts";
import { ActionDialog, type Doing } from "./dialogs";
import { toneOf } from "./resource";
import { Head } from "./shell";

/* ---------- Live rooms ---------- */
interface Live { code: string; gameId: string; gameName: string; visibility: string; capacity: number; phase: string; players: { username: string; connected: boolean }[]; spectators?: unknown }
export function Rooms() {
  const can = useCan();
  const q = useGet<{ live: Live[]; online: number; history: { code: string; game: string; visibility: string; capacity: number; host: string | null; createdAt: string; closedAt: string | null; matches: number }[] }>("/rooms", undefined, { refetchInterval: 5000 });
  const close = useAct((v: { code: string; reason: string }) => api(`/rooms/${v.code}/close`, { body: { reason: v.reason } }), { done: "Room closed", onFail: () => true });
  const [doing, setDoing] = useState<Doing | null>(null);
  return <><Head title="Gaming rooms" lead="Rooms open right now, refreshed every five seconds, and the last 50 created." /><Loadable q={q}>{({ live, online, history }) => <>
    <Stats items={[{ label: "Open rooms", value: num(live.length) }, { label: "Playing now", value: num(live.filter((r) => r.phase === "playing").length) }, { label: "Players online", value: num(online) }]} />
    <h2 className="mb-3 text-lg">Open now</h2>{live.length === 0 ? <Empty icon={DoorOpen} title="No rooms are open">A room appears here as soon as a player creates one.</Empty> : <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">{live.map((r) => <Card key={r.code} className="p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-medium">{r.gameName}</p><p className="font-mono text-sm tracking-widest text-muted">{r.code}</p></div><Badge tone={r.phase === "playing" ? "info" : "neutral"}>{words(r.phase)}</Badge></div><p className="mt-3 text-sm text-muted">{words(r.visibility)} · {r.players?.length ?? 0} of {r.capacity} players</p><p className="mt-1 truncate text-sm">{r.players?.map((p) => p.username).join(", ") || "Nobody seated"}</p>{can("rooms.manage") && <Button variant="danger" size="sm" className="mt-4" onClick={() => setDoing({ count: 1, action: { key: "close", label: "Close room", tone: "danger", needsReason: true, confirm: `Everyone in ${r.code} is returned to the lobby and a match in progress is cancelled. No result is recorded.` }, run: (reason) => close.mutateAsync({ code: r.code, reason }) })}>Close room</Button>}</Card>)}</div>}
    <h2 className="mb-3 mt-8 text-lg">Recent</h2><Card className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Recent rooms"><table className="w-full whitespace-nowrap text-sm"><thead><tr className="bg-elevated/60 text-[13px] text-muted">{["Code", "Game", "Type", "Host", "Seats", "Matches", "Created", "Closed"].map((h) => <th key={h} className="px-3 py-2.5 text-start font-medium">{h}</th>)}</tr></thead><tbody>{history.map((r) => <tr key={r.code + r.createdAt} className="border-t"><td className="px-3 py-2.5 font-mono">{r.code}</td><td className="px-3">{r.game}</td><td className="px-3">{words(r.visibility)}</td><td className="px-3">{r.host ?? "–"}</td><td className="tabular px-3">{r.capacity}</td><td className="tabular px-3">{r.matches}</td><td className="px-3">{dateTime(r.createdAt)}</td><td className="px-3">{r.closedAt ? dateTime(r.closedAt) : <Badge tone="info">Open</Badge>}</td></tr>)}</tbody></table>{history.length === 0 && <p className="p-5 text-sm text-muted">No rooms have been created yet.</p>}</Card>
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
  const role = d.roles.find((r) => r.id === id)!;
  return <div className="grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]"><Card className="p-2"><ul aria-label="Roles">{d.roles.map((r) => <li key={r.id}><button type="button" aria-current={r.id === id || undefined} onClick={() => setId(r.id)} className={cn("flex w-full items-center justify-between gap-2 rounded-md px-3 py-2.5 text-start text-sm", r.id === id ? "bg-accent-soft font-medium text-accent" : "hover:bg-elevated")}><span>{r.name}</span><span className="tabular text-xs text-muted">{r.members}</span></button></li>)}</ul></Card><Matrix key={`${id}:${role.permissions.length}`} d={d} role={role} locked={role.id === "super_admin" || !can("roles.manage")} /></div>;
}
function Matrix({ d, role, locked }: { d: RolesData; role: RolesData["roles"][number]; locked: boolean }) {
  const start = useMemo(() => new Set(role.permissions), [role]);
  const [set, setSet] = useState(start);
  const save = useAct(() => api(`/roles/${role.id}`, { method: "PUT", body: { permissions: [...set] } }), { done: `${role.name} saved` });
  const changes = [...set].filter((x) => !start.has(x)).length + [...start].filter((x) => !set.has(x)).length;
  const toggle = (k: string, mod: string, action: string) => setSet((s) => { const n = new Set(s); if (n.has(k)) { n.delete(k); if (action === "view") for (const x of s) if (x.startsWith(`${mod}.`)) n.delete(x); } else { n.add(k); n.add(`${mod}.view`); } return n; });
  const groups = [...new Set(d.modules.map((m) => m.group))];
  return <Card className="min-w-0"><div className="flex flex-wrap items-center justify-between gap-3 border-b p-4"><div><h2 className="text-lg">{role.name}</h2><p className="text-sm text-muted">{role.description}</p></div>{role.id === "super_admin" ? <Badge tone="gold"><Lock className="size-3" />Always full access</Badge> : locked ? <Badge>View only</Badge> : <div className="flex items-center gap-2">{changes > 0 && <Button variant="ghost" size="sm" onClick={() => setSet(start)}>Undo {changes}</Button>}<Button size="sm" disabled={!changes} loading={save.isPending} onClick={() => save.mutate()}><Save />Save changes</Button></div>}</div>
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={`Permissions for ${role.name}`}><table className="w-full text-sm"><thead><tr className="bg-elevated/60 text-[13px] text-muted"><th className="px-4 py-2.5 text-start font-medium">Module</th>{ACTIONS.map((a) => <th key={a} className="px-2 py-2.5 text-center font-medium">{words(a)}</th>)}</tr></thead>{groups.map((g) => <tbody key={g}><tr><th colSpan={ACTIONS.length + 1} scope="colgroup" className="border-t px-4 pb-1 pt-4 text-start text-xs font-medium text-muted">{g}</th></tr>{d.modules.filter((m) => m.group === g).map((m) => <tr key={m.key} className="border-t"><th scope="row" className="whitespace-nowrap px-4 py-2 text-start font-normal">{m.label}</th>{ACTIONS.map((a) => { const k = `${m.key}.${a}`; return <td key={a} className="px-2 py-2 text-center">{(m.actions as readonly string[]).includes(a) ? <Checkbox className="mx-auto" aria-label={`${m.label}: ${a}`} disabled={locked} checked={role.id === "super_admin" || set.has(k)} onCheckedChange={() => toggle(k, m.key, a)} /> : <span className="text-line-strong" aria-hidden>·</span>}</td>; })}</tr>)}</tbody>)}</table></div></Card>;
}

/* ---------- Settings ---------- */
interface Setting { key: string; value: unknown; label: string; description: string; kind: "number" | "boolean" | "text"; updatedAt: string | null }
export function SettingsView() {
  const can = useCan();
  const q = useGet<Setting[]>("/settings");
  return <><Head title="General settings" lead="Platform-wide values. Each change takes effect straight away and is written to the audit log." /><Loadable q={q}>{(list) => <Card className="max-w-3xl divide-y">{list.map((s) => <SettingRow key={`${s.key}:${JSON.stringify(s.value)}`} s={s} edit={can("settings.manage")} />)}</Card>}</Loadable><p className="mt-4 max-w-3xl text-[13px] text-muted">There is no setting that turns on deposits, withdrawals, wagering or cash prizes. Those features do not exist in this build.</p></>;
}
function SettingRow({ s, edit }: { s: Setting; edit: boolean }) {
  const [v, setV] = useState(String(s.value ?? ""));
  const save = useAct((value: unknown) => api(`/settings/${s.key}`, { method: "PUT", body: { value } }), { done: `${s.label} saved` });
  const id = `set-${s.key}`;
  return <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:flex-nowrap"><div className="min-w-0"><label htmlFor={id} className="font-medium">{s.label}</label><p id={`${id}-d`} className="text-sm text-muted">{s.description}</p></div>{s.kind === "boolean" ? <Switch id={id} aria-describedby={`${id}-d`} checked={s.value === true} disabled={!edit || save.isPending} onCheckedChange={(x) => save.mutate(x)} /> : <form className="flex w-full shrink-0 gap-2 sm:w-72" onSubmit={(e) => { e.preventDefault(); save.mutate(s.kind === "number" ? Number(v) : v); }}><Input id={id} aria-describedby={`${id}-d`} type={s.kind === "number" ? "number" : "text"} value={v} disabled={!edit} onChange={(e) => setV(e.target.value)} />{edit && <Button type="submit" variant="secondary" loading={save.isPending} disabled={v === String(s.value ?? "")}>Save</Button>}</form>}</div>;
}

/* ---------- Health ---------- */
interface HealthData { uptimeSeconds: number; node: string; environment: string; database: { engine: string; version: string; latencyMs: number; sizeMb: number }; memoryMb: number; heapMb: number; online: number; rooms: number; running: number; outbox: number; sessions: number; integrations: Record<string, boolean> }
export function Health() {
  const q = useGet<HealthData>("/health", undefined, { refetchInterval: 10_000 });
  return <><Head title="System health" lead="Measured by this server a moment ago and refreshed every ten seconds." /><Loadable q={q}>{(h) => <>
    <Stats items={[{ label: "API uptime", value: `${Math.floor(h.uptimeSeconds / 3600)}h ${Math.floor((h.uptimeSeconds % 3600) / 60)}m`, note: `${words(h.environment)} environment` }, { label: "Database reply", value: `${h.database.latencyMs} ms`, note: `${h.database.sizeMb} MB stored` }, { label: "API memory", value: `${num(h.memoryMb)} MB`, note: `${num(h.heapMb)} MB in use by code` }, { label: "Online players", value: num(h.online), note: `${num(h.rooms)} rooms open` }, { label: "Signed-in sessions", value: num(h.sessions), note: `${num(h.running)} matches running` }]} />
    <div className="grid gap-4 xl:grid-cols-2"><Card className="p-5"><h2 className="mb-3 text-base">Services in this build</h2><dl className="divide-y text-sm">{[["API and realtime", `Node.js ${h.node}`], ["Database", `${h.database.engine}, ${h.database.version}`], ["Email", `Local outbox, ${num(h.outbox)} messages kept`]].map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-end">{v}</dd></div>)}</dl></Card>
      <Card className="p-5"><h2 className="text-base">Outside services</h2><p className="mb-3 mt-0.5 text-[13px] text-muted">“Not connected” means the account or keys have not been supplied. Nothing is simulated in their place.</p><ul className="divide-y text-sm">{Object.entries(h.integrations).map(([k, on]) => <li key={k} className="flex items-center justify-between py-2.5"><span>{k}</span><Badge tone={on ? toneOf("active") : "neutral"}>{on ? "Key present" : "Not connected"}</Badge></li>)}</ul></Card></div></>}</Loadable></>;
}
