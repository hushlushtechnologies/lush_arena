"use client";
import { sound, useSound } from "@lush/game-sdk/client";
import { Avatar, Badge, Button, cn, Field, Input, Segmented, Select, Skeleton, Switch, Progress, useMounted } from "@lush/ui";
import { changePasswordSchema, codeSchema, confirmPasswordSchema, profileSchema } from "@lush/validation";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, Check, Eye, Hourglass, Laptop, Lock, Palette, ShieldCheck, Trash2, User, type LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Me, Privacy } from "@lush/types";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { api, useAct, useGet, useMe } from "@/lib/api";
import { useZodForm } from "@/lib/form";
import { useFmt } from "@/lib/format";
import { SECTIONS, type Section } from "@/lib/sections";
import { PasswordInput, Problem } from "./auth-forms";
import { Confirm } from "./confirm";
import { PANEL } from "./panel";
import { NeedsAccount } from "./shell";
const QR = dynamic(() => import("qrcode.react").then((m) => m.QRCodeSVG), { ssr: false });

const Panel = ({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) => <section className={cn(PANEL, "p-4 md:p-5")}><h2 className="text-lg">{title}</h2>{hint && <p className="mt-0.5 max-w-[65ch] text-sm text-muted">{hint}</p>}<div className="mt-4">{children}</div></section>;
const Row = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => <label className="flex items-center justify-between gap-6 border-b py-3.5 first:pt-0 last:border-0 last:pb-0"><span><span className="block font-medium">{label}</span>{hint && <span className="block text-sm text-muted">{hint}</span>}</span>{children}</label>;
const ICON: Record<Section, LucideIcon> = { profile: User, security: ShieldCheck, privacy: Eye, notifications: Bell, appearance: Palette, play: Hourglass, account: Trash2 };
export function Settings({ section }: { section: Section }) {
  const t = useTranslations("settings");
  const active = useRef<HTMLAnchorElement>(null);
  // On phones the sections are one sliding row: bring the open one into view.
  useEffect(() => { const a = active.current, row = a?.parentElement; if (a && row) row.scrollLeft = a.offsetLeft - (row.clientWidth - a.offsetWidth) / 2; }, [section]);
  const View = { profile: Profile, security: Security, privacy: PrivacyView, notifications: Notify, appearance: Appearance, play: Play, account: Account }[section];
  return <div className="grid items-start gap-6 lg:grid-cols-[210px_minmax(0,1fr)]"><nav aria-label={t("sections")} className="scroll-none relative -mx-3 flex gap-1 overflow-x-auto px-3 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:px-0">{SECTIONS.map((s) => { const I = ICON[s]; return <Link key={s} href={s === "profile" ? "/settings" : `/settings/${s}`} ref={s === section ? active : undefined} aria-current={s === section ? "page" : undefined} className={cn("flex h-10 shrink-0 items-center gap-2.5 rounded-full px-4 text-sm font-medium", s === section ? "bg-elevated font-semibold text-ink [&>svg]:text-accent" : "text-muted hover:bg-elevated hover:text-ink")}><I className="size-[18px]" aria-hidden />{t(`nav.${s}`)}</Link>; })}</nav><div className="min-w-0 max-w-3xl space-y-3 md:space-y-4">{section === "appearance" ? <Appearance /> : <NeedsAccount><View /></NeedsAccount>}</div></div>;
}
interface Cosmetic { id: string; name: string; kind: "avatar" | "accent" | "badge"; value: string; plan: string; price: number; owned: boolean; equipped: boolean; locked: boolean }
function useCosmetics() { const t = useTranslations("settings"); const me = useMe(); const list = useGet<Cosmetic[]>(me ? "/account/cosmetics" : null); const equip = useAct((id: string) => api(`/account/cosmetics/${id}/equip`, { body: {} }), { done: t("equipped"), refresh: ["/account/cosmetics", "/account/wallet"] }); return { list, equip }; }
function Profile() {
  const t = useTranslations("settings");
  const a = useTranslations("auth");
  const me = useMe()!;
  const qc = useQueryClient();
  const o = useGet<{ regions: { code: string; name: string; available: boolean }[] }>("/auth/options");
  const { list, equip } = useCosmetics();
  const f = useZodForm(profileSchema, { displayName: me.displayName, username: me.username, country: me.country });
  const [saved, setSaved] = useState(false);
  return <>
    <Panel title={t("details")}><form noValidate className="space-y-4" onChange={() => setSaved(false)} onSubmit={f.submit(async (d) => { await api("/account/profile", { method: "PUT", body: d }); await qc.invalidateQueries({ queryKey: ["/auth/me"] }); setSaved(true); })}><div className="grid gap-4 sm:grid-cols-2"><Field label={a("displayName")} error={f.err("displayName")}><Input {...f.register("displayName")} autoComplete="nickname" /></Field><Field label={a("username")} error={f.err("username")} hint={a("usernameHint")}><Input {...f.register("username")} dir="ltr" autoCapitalize="none" spellCheck={false} autoComplete="off" /></Field></div>{o.data && <Field label={a("country")} className="sm:w-1/2"><Select {...f.register("country")} defaultValue={me.country}>{o.data.regions.map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}</Select></Field>}<Problem>{f.failureText}</Problem><div className="flex items-center gap-3"><Button type="submit" loading={f.busy}>{t("save")}</Button><span role="status" className="text-sm text-ok">{saved && t("saved")}</span></div></form></Panel>
    <Panel title={t("avatar")} hint={t("avatarHint")}>{!list.data ? <Skeleton className="h-40" /> : <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">{list.data.filter((c) => c.kind === "avatar").map((c) => { const on = me.avatar === c.value; return <li key={c.id}><button type="button" aria-pressed={on} disabled={c.locked || equip.isPending} onClick={() => !on && equip.mutate(c.id)} className="group w-full text-center text-[13px] disabled:opacity-60"><span className={cn("relative block overflow-hidden rounded-lg border-2", on ? "border-accent" : "border-transparent group-hover:border-line-strong")}><Avatar crest={c.value} name="" className="size-full aspect-square" />{on && <span className="sun-fill absolute end-1 top-1 grid size-5 place-items-center rounded-full"><Check className="size-3" strokeWidth={3} /></span>}</span><span className="mt-1 block truncate font-medium">{c.name}</span><span className="block text-muted">{c.locked ? <span className="inline-flex items-center gap-1"><Lock className="size-3" />{c.plan === "elite" ? "Elite" : "Plus"}</span> : c.owned ? (on ? t("inUse") : t("owned")) : t("unlockFor", { n: c.price })}</span></button></li>; })}</ul>}</Panel>
  </>;
}
function Security() {
  const t = useTranslations("settings");
  const a = useTranslations("auth");
  const me = useMe()!;
  const f = useFmt();
  const qc = useQueryClient();
  const pw = useZodForm(changePasswordSchema, { current: "", password: "" });
  const code = useZodForm(codeSchema, { code: "" });
  const off = useZodForm(confirmPasswordSchema, { password: "" });
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null);
  const sessions = useGet<{ id: string; userAgent: string; ip: string; createdAt: string; lastSeenAt: string; current: boolean }[]>("/auth/sessions");
  const activity = useGet<{ kind: string; severity: string; createdAt: string; userAgent: string }[]>("/auth/activity");
  const begin = useAct(() => api<{ secret: string; uri: string }>("/auth/2fa/begin", { body: {} }), { onDone: setSetup });
  const revoke = useAct((id: string) => api(`/auth/sessions/${id}`, { method: "DELETE" }), { done: t("sessionEnded"), refresh: ["/auth/sessions"] });
  const device = (ua: string) => { const b = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : t("otherBrowser"); const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : ""; return [b, os].filter(Boolean).join(" · "); };
  const [changed, setChanged] = useState(false);
  return <>
    <Panel title={t("email")}><p className="flex flex-wrap items-center gap-2"><bdi className="font-medium">{me.email}</bdi>{me.emailVerified ? <Badge tone="ok"><Check />{t("verified")}</Badge> : <><Badge tone="warn">{t("unverified")}</Badge><Link href="/verify" className="text-sm text-accent underline underline-offset-4">{t("verifyNow")}</Link></>}</p></Panel>
    <Panel title={t("password")} hint={t("passwordHint")}><form noValidate className="max-w-sm space-y-4" onSubmit={pw.submit(async (d) => { await api("/auth/password", { body: d }); pw.reset(); setChanged(true); await sessions.refetch(); })}><Field label={t("currentPassword")} error={pw.err("current")}><PasswordInput {...pw.register("current")} autoComplete="current-password" dir="ltr" /></Field><Field label={a("newPassword")} error={pw.err("password")} hint={a("passwordHint")}><PasswordInput {...pw.register("password")} autoComplete="new-password" dir="ltr" /></Field><Problem>{pw.failureText}</Problem><Button type="submit" loading={pw.busy}>{a("changePassword")}</Button><p role="status" className="text-sm text-ok">{changed && t("passwordChanged")}</p></form></Panel>
    <Panel title={t("twoFactor")} hint={t("twoFactorHint")}>{me.twoFactor ? <form noValidate className="max-w-sm space-y-4" onSubmit={off.submit(async (d) => { await api("/auth/2fa/disable", { body: d }); off.reset(); await qc.invalidateQueries({ queryKey: ["/auth/me"] }); })}><p><Badge tone="ok"><Check />{t("on")}</Badge></p>{me.twoFactorLocked ? <p className="text-sm text-muted">{t("twoFactorStaff")}</p> : <><Field label={t("confirmPassword")} error={off.err("password")}><PasswordInput {...off.register("password")} autoComplete="current-password" dir="ltr" /></Field><Problem>{off.failureText}</Problem><Button type="submit" variant="danger" loading={off.busy}>{t("turnOff")}</Button></>}</form>
      : !setup ? <Button variant="secondary" loading={begin.isPending} onClick={() => begin.mutate()}>{t("turnOn")}</Button>
        : <form noValidate className="grid gap-6 sm:grid-cols-[auto_1fr]" onSubmit={code.submit(async (d) => { await api("/auth/2fa/enable", { body: d }); setSetup(null); code.reset(); await qc.invalidateQueries({ queryKey: ["/auth/me"] }); })}><div className="w-fit rounded-md bg-white p-3"><QR value={setup.uri} size={148} title={t("qr")} /></div><div className="space-y-4"><p className="text-sm">{t("scan")}</p><p className="text-sm text-muted">{t("manual")}<br /><code dir="ltr" className="select-all break-all font-mono text-ink">{setup.secret}</code></p><Field label={a("code")} error={code.err("code")}><Input {...code.register("code")} inputMode="numeric" autoComplete="one-time-code" maxLength={6} dir="ltr" className="font-display text-lg tracking-[0.3em]" /></Field><Problem>{code.failureText}</Problem><div className="flex gap-2"><Button type="submit" loading={code.busy}>{t("confirmOn")}</Button><Button variant="ghost" onClick={() => setSetup(null)}>{t("cancel")}</Button></div></div></form>}</Panel>
    <Panel title={t("sessions")} hint={t("sessionsHint")}>{!sessions.data ? <Skeleton className="h-20" /> : <ul className="divide-y">{sessions.data.map((s) => <li key={s.id} className="flex items-center gap-3 py-3 first:pt-0"><Laptop className="size-5 text-muted" strokeWidth={1.6} aria-hidden /><div className="min-w-0 flex-1"><p className="font-medium">{device(s.userAgent ?? "")}{s.current && <Badge tone="accent" className="ms-2">{t("thisDevice")}</Badge>}</p><p className="text-[13px] text-muted">{t("signedIn")} {f.dateTime(s.createdAt)}</p></div>{!s.current && <Button size="sm" variant="ghost" onClick={() => revoke.mutate(s.id)}>{t("endSession")}</Button>}</li>)}</ul>}</Panel>
    <Panel title={t("activity")} hint={t("activityHint")}>{!activity.data ? <Skeleton className="h-32" /> : <ul className="max-h-72 divide-y overflow-y-auto text-sm" tabIndex={0}>{activity.data.map((x, i) => <li key={i} className="flex justify-between gap-4 py-2.5"><span className={x.severity === "info" ? "" : "font-medium text-warn"}>{t.has(`event.${x.kind}` as never) ? t(`event.${x.kind}` as never) : x.kind.replaceAll("_", " ")}<span className="text-muted"> · {device(x.userAgent ?? "")}</span></span><span className="shrink-0 text-muted">{f.dateTime(x.createdAt)}</span></li>)}</ul>}</Panel>
  </>;
}
function PrivacyView() {
  const t = useTranslations("settings");
  const me = useMe()!;
  const p = me.preferences.privacy;
  const save = useAct((v: Privacy) => api("/account/privacy", { method: "PUT", body: v }), { done: t("saved") });
  const val = save.isPending ? save.variables : p;
  return <><Panel title={t("privacy")} hint={t("privacyHint")}><div className="border-b pb-4"><p className="mb-2 font-medium">{t("whoSees")}</p><Segmented label={t("whoSees")} value={val.profile} onChange={(profile) => save.mutate({ ...p, profile })} items={(["public", "friends", "private"] as const).map((v) => ({ value: v, label: t(`see.${v}`) }))} /></div><Row label={t("showOnline")} hint={t("showOnlineHint")}><Switch checked={val.showOnline} onCheckedChange={(showOnline) => save.mutate({ ...p, showOnline })} /></Row><Row label={t("friendRequests")} hint={t("friendRequestsHint")}><Switch checked={val.friendRequests} onCheckedChange={(friendRequests) => save.mutate({ ...p, friendRequests })} /></Row></Panel><Panel title={t("blocked")} hint={t("blockedHint")}><Button asChild variant="secondary" size="sm"><Link href="/friends">{t("manageBlocked")}</Link></Button></Panel></>;
}
function Notify() {
  const t = useTranslations("settings");
  const me = useMe()!;
  const p = me.preferences.notifications;
  const save = useAct((v: Record<string, boolean>) => api("/account/notifications", { method: "PUT", body: v }), { done: t("saved") });
  const val = save.isPending ? save.variables : p;
  return <Panel title={t("notifications")} hint={t("notificationsHint")}>{(["social", "matches", "membership", "news", "email"] as const).map((k) => <Row key={k} label={t(`notify.${k}`)} hint={t(`notify.${k}Hint`)}><Switch checked={Boolean(val[k])} onCheckedChange={(v) => save.mutate({ ...p, [k]: v })} /></Row>)}<p className="mt-4 text-sm text-muted">{t("pushNote")}</p></Panel>;
}
const SWATCH: Record<string, string> = { gold: "linear-gradient(135deg,#6a1bf0 50%,#ffe23f 50%)", rose: "linear-gradient(135deg,#b3246b 50%,#ffb3d1 50%)", platinum: "linear-gradient(135deg,#4a5275 50%,#d3dbf0 50%)", emerald: "linear-gradient(135deg,#0b6b4a 50%,#6fe3b4 50%)" };
function Appearance() {
  const t = useTranslations("settings");
  const n = useTranslations("nav");
  const { theme, setTheme } = useTheme();
  const on = useMounted();
  const locale = useLocale();
  const router = useRouter();
  const path = usePathname();
  const me: Me | null = useMe();
  const { list, equip } = useCosmetics();
  return <><Panel title={t("theme")}><Segmented label={t("theme")} value={on ? (theme ?? "system") : "system"} onChange={setTheme} items={[{ value: "light", label: n("light") }, { value: "dark", label: n("dark") }, { value: "system", label: n("system") }]} /></Panel>
    <Panel title={t("language")}><Segmented label={t("language")} value={locale} onChange={async (l) => { if (me) await api(`/account/locale/${l}`, { method: "PUT", body: {} }).catch(() => null); router.replace(path, { locale: l }); }} items={[{ value: "en", label: <span lang="en">English</span> }, { value: "ar", label: <span lang="ar">العربية</span> }]} /></Panel>
    <Panel title={t("accent")} hint={t("accentHint")}>{!me ? <p className="text-sm text-muted">{t("accentSignIn")}</p> : !list.data ? <Skeleton className="h-20" /> : <ul className="grid gap-3 sm:grid-cols-2">{list.data.filter((c) => c.kind === "accent").map((c) => { const active = (me.accent ?? "gold") === c.value; return <li key={c.id}><button type="button" aria-pressed={active} disabled={c.locked || equip.isPending} onClick={() => !active && equip.mutate(c.id)} className={cn("flex w-full items-center gap-3 rounded-lg border-2 bg-elevated p-3 text-start disabled:opacity-60", active ? "border-accent" : "border-transparent hover:border-line-strong")}><span className="size-10 rounded-md" style={{ background: SWATCH[c.value] }} /><span className="flex-1 font-medium">{c.value === "gold" ? t("accentArena") : c.name}</span>{c.locked ? <Badge><Lock />{c.plan === "elite" ? "Elite" : "Plus"}</Badge> : active && <Check className="size-5 text-accent" />}</button></li>; })}</ul>}</Panel>
    <Sounds /></>;
}
/** The same three switches as in a match. They belong to this device, so they work without an account. */
function Sounds() {
  const t = useTranslations("settings");
  const s = useSound();
  return <Panel title={t("sound")} hint={t("soundHint")}>{(["on", "effects", "music"] as const).map((k) => <Row key={k} label={t(`sounds.${k}`)} hint={t(`sounds.${k}Hint`)}><Switch checked={s[k]} disabled={k !== "on" && !s.on} onCheckedChange={(v) => { sound.set(k, v); if (v && k !== "music") sound.play("good"); }} /></Row>)}</Panel>;
}
interface Limits { dailyMinutes: number | null; breakUntil: string | null; excludedUntil: string | null; playedMinutesToday: number }
function Play() {
  const t = useTranslations("settings");
  const f = useFmt();
  const r = useGet<Limits>("/account/limits");
  const refresh = ["/account/limits"];
  const save = useAct((dailyMinutes: number | null) => api("/account/limits", { method: "PUT", body: { dailyMinutes } }), { done: t("limitSaved"), refresh });
  const pause = useAct((kind: string) => api("/account/limits/break", { body: { kind } }), { done: t("breakStarted"), refresh });
  if (!r.data) return <Skeleton className="h-72" />;
  const d = r.data;
  const until = [d.excludedUntil, d.breakUntil].filter((x): x is string => Boolean(x) && new Date(x!) > new Date()).sort().at(-1);
  return <>
    {until && <p role="status" className="rounded-xl bg-accent-soft p-4">{t("pausedUntil", { date: f.dateTime(until) })}</p>}
    <Panel title={t("daily")} hint={t("dailyHint")}><p className="mb-2 text-sm">{d.dailyMinutes ? t("playedOf", { n: d.playedMinutesToday, max: d.dailyMinutes }) : t("playedToday", { n: d.playedMinutesToday })}</p>{d.dailyMinutes && <Progress label={t("daily")} value={(d.playedMinutesToday / d.dailyMinutes) * 100} className="mb-5 max-w-sm" />}<Select aria-label={t("daily")} className="w-56" value={d.dailyMinutes ?? ""} disabled={save.isPending} onChange={(e) => save.mutate(e.target.value ? Number(e.target.value) : null)}><option value="">{t("noLimit")}</option>{[15, 30, 60, 90, 120, 180, 240].map((n) => <option key={n} value={n}>{t("minutes", { n })}</option>)}{d.dailyMinutes && ![15, 30, 60, 90, 120, 180, 240].includes(d.dailyMinutes) && <option value={d.dailyMinutes}>{t("minutes", { n: d.dailyMinutes })}</option>}</Select></Panel>
    <Panel title={t("break")} hint={t("breakHint")}><div className="flex flex-wrap gap-2">{(["day", "week", "month"] as const).map((k) => <Confirm key={k} title={t("breakTitle", { span: t(`span.${k}`) })} body={t("breakBody")} action={t("startBreak")} onConfirm={() => pause.mutateAsync(k)} trigger={<Button variant="secondary">{t(`span.${k}`)}</Button>} />)}</div></Panel>
    <Panel title={t("exclude")} hint={t("excludeHint")}><div className="flex flex-wrap gap-2">{(["six_months", "year"] as const).map((k) => <Confirm key={k} danger title={t("excludeTitle", { span: t(`span.${k}`) })} body={t("excludeBody")} action={t("excludeCta")} onConfirm={() => pause.mutateAsync(k)} trigger={<Button variant="danger">{t(`span.${k}`)}</Button>} />)}</div><p className="mt-4 text-sm text-muted">{t("helpNote")} <Link href="/page/responsible-gaming" className="text-accent underline underline-offset-4">{t("learnMore")}</Link></p></Panel>
  </>;
}
function Account() {
  const t = useTranslations("settings");
  const f = useZodForm(confirmPasswordSchema, { password: "" });
  const [sure, setSure] = useState(false);
  return <Panel title={t("delete")} hint={t("deleteHint")}>{!sure ? <Button variant="danger" onClick={() => setSure(true)}>{t("deleteStart")}</Button> : <form noValidate className="max-w-sm space-y-4" onSubmit={f.submit(async (d) => { await api("/auth/delete-account", { body: d }); window.location.assign("/"); })}><p className="text-sm font-medium text-bad">{t("deleteWarn")}</p><Field label={t("confirmPassword")} error={f.err("password")}><PasswordInput {...f.register("password")} autoComplete="current-password" dir="ltr" autoFocus /></Field><Problem>{f.failureText}</Problem><div className="flex gap-2"><Button type="submit" variant="danger" loading={f.busy}>{t("deleteCta")}</Button><Button variant="ghost" onClick={() => setSure(false)}>{t("cancel")}</Button></div></form>}</Panel>;
}
