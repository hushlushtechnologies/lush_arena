"use client";
import { Avatar, Badge, Button, Card, Empty, Failure, Field, Input, Menu, MenuContent, MenuItem, MenuTrigger, Skeleton, Tabs, TabsContent, TabsList, Dialog, DialogContent, DialogTrigger } from "@lush/ui";
import { groupSchema } from "@lush/validation";
import { Ban, MoreHorizontal, Search, UserMinus, UserPlus, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import type { PlayerCard } from "@lush/types";
import { Link } from "@/i18n/routing";
import { api, useAct, useErrorText, useGet } from "@/lib/api";
import { useZodForm } from "@/lib/form";
import { useFmt } from "@/lib/format";
import { Confirm } from "./confirm";
import { NeedsAccount } from "./shell";

interface Social { friends: (PlayerCard & { lastSeenAt: string | null })[]; incoming: (PlayerCard & { requestId: string })[]; outgoing: (PlayerCard & { requestId: string })[]; blocked: PlayerCard[] }
interface Group { id: string; name: string; description: string; owner: boolean; members: number; joined: boolean }
const SOCIAL = ["/social/friends", "/social/search"];
function Person({ p, note, children }: { p: Pick<PlayerCard, "username" | "displayName" | "avatar"> & { online?: boolean; isDemo?: boolean }; note?: ReactNode; children?: ReactNode }) {
  const t = useTranslations("friends");
  return <li className="flex items-center gap-3 py-2.5"><Avatar crest={p.avatar} name="" online={p.online} /><Link href={`/player/${p.username}`} className="min-w-0 flex-1 hover:text-accent"><span className="flex items-center gap-2 truncate font-medium">{p.displayName}{p.isDemo && <Badge>{t("demo")}</Badge>}</span><span className="block truncate text-[13px] text-muted">{note ?? <bdi>@{p.username}</bdi>}</span></Link><div className="flex shrink-0 items-center gap-1.5">{children}</div></li>;
}
export const Friends = () => <NeedsAccount><FriendsIn /></NeedsAccount>;
function FriendsIn() {
  const t = useTranslations("friends");
  const text = useErrorText();
  const f = useFmt();
  const r = useGet<Social>("/social/friends");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => { const h = setTimeout(() => setTerm(q.trim()), 250); return () => clearTimeout(h); }, [q]);
  const found = useGet<(PlayerCard & { isFriend: boolean; pending: boolean })[]>(term.length > 1 ? "/social/search" : null, { q: term });
  const ask = useAct((u: string) => api(`/social/requests/${u}`, { body: {} }), { done: t("requested"), refresh: SOCIAL });
  const decide = useAct((v: { id: string; d: "accept" | "decline" | "cancel" }) => api(`/social/requests/${v.id}/${v.d}`, { body: {} }), { refresh: SOCIAL });
  const remove = useAct((id: string) => api(`/social/friends/${id}`, { method: "DELETE" }), { done: t("removed"), refresh: SOCIAL });
  const block = useAct((id: string) => api(`/social/blocks/${id}`, { method: "PUT" }), { done: t("blockedToast"), refresh: SOCIAL });
  const unblock = useAct((id: string) => api(`/social/blocks/${id}`, { method: "DELETE" }), { done: t("unblocked"), refresh: SOCIAL });
  if (r.isError) return <Failure title={t("failed")} message={text(r.error)} retry={() => r.refetch()} retryLabel={t("retry")} />;
  if (!r.data) return <Skeleton className="h-72" />;
  const d = r.data;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
      <Tabs defaultValue="friends"><TabsList label={t("title")} items={[{ value: "friends", label: `${t("tabFriends")} (${d.friends.length})` }, { value: "requests", label: <>{t("tabRequests")}{d.incoming.length > 0 && <Badge tone="accent" className="ms-2">{d.incoming.length}</Badge>}</> }, { value: "groups", label: t("tabGroups") }, { value: "blocked", label: t("tabBlocked") }]} />
        <TabsContent value="friends">{d.friends.length === 0 ? <Empty icon={Users} title={t("empty")}>{t("emptyHint")}</Empty> : <Card className="px-4"><ul className="divide-y">{d.friends.map((p) => <Person key={p.id} p={p} note={p.online ? t("online") : p.lastSeenAt ? t("lastSeen", { when: f.ago(p.lastSeenAt) }) : t("offline")}>
          <Menu><MenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={t("more", { name: p.displayName })}><MoreHorizontal /></Button></MenuTrigger><MenuContent><MenuItem onSelect={() => remove.mutate(p.id)}><UserMinus />{t("remove")}</MenuItem><MenuItem onSelect={() => block.mutate(p.id)}><Ban />{t("block")}</MenuItem></MenuContent></Menu></Person>)}</ul></Card>}</TabsContent>
        <TabsContent value="requests"><div className="space-y-6"><section><h2 className="mb-2 text-base">{t("incoming")}</h2>{d.incoming.length === 0 ? <p className="text-sm text-muted">{t("noIncoming")}</p> : <Card className="px-4"><ul className="divide-y">{d.incoming.map((p) => <Person key={p.requestId} p={p}><Button size="sm" onClick={() => decide.mutate({ id: p.requestId, d: "accept" })}>{t("accept")}</Button><Button size="sm" variant="ghost" onClick={() => decide.mutate({ id: p.requestId, d: "decline" })}>{t("decline")}</Button></Person>)}</ul></Card>}</section>
          <section><h2 className="mb-2 text-base">{t("outgoing")}</h2>{d.outgoing.length === 0 ? <p className="text-sm text-muted">{t("noOutgoing")}</p> : <Card className="px-4"><ul className="divide-y">{d.outgoing.map((p) => <Person key={p.requestId} p={p}><Button size="sm" variant="ghost" onClick={() => decide.mutate({ id: p.requestId, d: "cancel" })}>{t("withdraw")}</Button></Person>)}</ul></Card>}</section></div></TabsContent>
        <TabsContent value="groups"><Groups /></TabsContent>
        <TabsContent value="blocked">{d.blocked.length === 0 ? <p className="text-sm text-muted">{t("noBlocked")}</p> : <Card className="px-4"><ul className="divide-y">{d.blocked.map((p) => <Person key={p.id} p={p}><Button size="sm" variant="secondary" onClick={() => unblock.mutate(p.id)}>{t("unblock")}</Button></Person>)}</ul></Card>}<p className="mt-3 text-sm text-muted">{t("blockHint")}</p></TabsContent>
      </Tabs>
      <Card className="p-5"><h2 className="mb-3 text-lg">{t("find")}</h2><search><label className="relative block"><span className="sr-only">{t("searchLabel")}</span><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden /><Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchLabel")} className="ps-9" autoComplete="off" autoCapitalize="none" spellCheck={false} /></label></search>
        <div aria-live="polite" className="mt-3">{term.length < 2 ? <p className="text-sm text-muted">{t("searchHint")}</p> : found.isPending ? <Skeleton className="h-16" /> : !found.data?.length ? <p className="text-sm text-muted">{t("nobody", { q: term })}</p> : <ul className="divide-y">{found.data.map((p) => <Person key={p.id} p={p}>{p.isFriend ? <Badge tone="ok">{t("friend")}</Badge> : p.pending ? <Badge>{t("pending")}</Badge> : <Button size="sm" variant="secondary" loading={ask.isPending && ask.variables === p.username} onClick={() => ask.mutate(p.username)}><UserPlus />{t("add")}</Button>}</Person>)}</ul>}</div></Card>
    </div>
  );
}
function Groups() {
  const t = useTranslations("friends");
  const r = useGet<Group[]>("/social/groups");
  const [open, setOpen] = useState(false);
  const f = useZodForm(groupSchema, { name: "", description: "" });
  const change = useAct((v: { id: string; join: boolean }) => api(`/social/groups/${v.id}/membership`, { method: v.join ? "PUT" : "DELETE" }), { refresh: ["/social/groups"] });
  return <div className="space-y-4">
    <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button size="sm"><Users />{t("newGroup")}</Button></DialogTrigger><DialogContent title={t("newGroup")} description={t("groupHint")}><form noValidate className="space-y-4" onSubmit={f.submit(async (d) => { await api("/social/groups", { body: d }); f.reset(); setOpen(false); await r.refetch(); })}><Field label={t("groupName")} error={f.err("name")}><Input {...f.register("name")} maxLength={40} /></Field><Field label={t("groupAbout")} error={f.err("description")}><Input {...f.register("description")} maxLength={200} /></Field>{f.failureText && <p role="alert" className="text-sm text-bad">{f.failureText}</p>}<Button type="submit" loading={f.busy}>{t("createGroup")}</Button></form></DialogContent></Dialog>
    {!r.data ? <Skeleton className="h-32" /> : r.data.length === 0 ? <Empty icon={Users} title={t("noGroups")}>{t("noGroupsHint")}</Empty> : <Card className="px-4"><ul className="divide-y">{r.data.map((g) => <li key={g.id} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="flex items-center gap-2 font-medium"><span className="truncate">{g.name}</span>{g.owner && <Badge tone="accent">{t("owner")}</Badge>}</p><p className="truncate text-[13px] text-muted">{t("members", { n: g.members })}{g.description && ` · ${g.description}`}</p></div>{g.joined && <Members id={g.id} name={g.name} />}
      {g.owner ? <Confirm title={t("deleteGroup", { name: g.name })} body={t("deleteGroupBody")} action={t("deleteGroupCta")} danger onConfirm={() => change.mutateAsync({ id: g.id, join: false })} trigger={<Button size="sm" variant="ghost">{t("deleteGroupCta")}</Button>} /> : <Button size="sm" variant={g.joined ? "ghost" : "secondary"} onClick={() => change.mutate({ id: g.id, join: !g.joined })}>{g.joined ? t("leaveGroup") : t("joinGroup")}</Button>}</li>)}</ul></Card>}
  </div>;
}
function Members({ id, name }: { id: string; name: string }) {
  const t = useTranslations("friends");
  const [open, setOpen] = useState(false);
  const r = useGet<PlayerCard[]>(open ? `/social/groups/${id}` : null);
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button size="sm" variant="ghost">{t("viewMembers")}</Button></DialogTrigger><DialogContent title={name}>{!r.data ? <Skeleton className="h-24" /> : <ul className="divide-y">{r.data.map((p) => <Person key={p.id} p={p} note={p.online ? t("online") : t("offline")} />)}</ul>}</DialogContent></Dialog>;
}
