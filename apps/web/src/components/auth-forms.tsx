"use client";
import { Button, Checkbox, cn, Field, Input, Select, Skeleton } from "@lush/ui";
import { codeSchema, forgotSchema, loginSchema, registerSchema, resetSchema } from "@lush/validation";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, FlaskConical, Mail } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Controller } from "react-hook-form";
import { Link, useRouter } from "@/i18n/routing";
import { api, useAct, useErrorText, useGet, useMe } from "@/lib/api";
import { useZodForm } from "@/lib/form";
import { safeNext, withNext } from "@/lib/links";

export function PasswordInput(p: ComponentProps<typeof Input>) {
  const t = useTranslations("auth");
  const [show, setShow] = useState(false);
  return <span className="relative block"><Input {...p} type={show ? "text" : "password"} className="pe-12" /><button type="button" aria-pressed={show} aria-label={t("showPassword")} onClick={() => setShow(!show)} className="absolute end-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-md text-muted hover:text-ink">{show ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}</button></span>;
}
export const Problem = ({ children }: { children: ReactNode }) => (children ? <p role="alert" className="rounded-md border border-bad/40 bg-bad-soft px-3 py-2.5 text-sm">{children}</p> : null);
interface Options { providers: { google: boolean; apple: boolean; phone: boolean }; localTools: boolean; emailCodeOptional: boolean; minAge: number; registrationOpen: boolean; regions: { code: string; name: string; available: boolean }[] }

function OtherWays() {
  const t = useTranslations("auth");
  return <div className="mt-6 border-t pt-5"><p className="mb-2 text-[13px] text-muted">{t("notConnected")}</p><div className="grid grid-cols-3 gap-2">{(["Google", "Apple", "phone"] as const).map((p) => <Button key={p} variant="secondary" size="sm" disabled>{p === "phone" ? t("phone") : p}</Button>)}</div></div>;
}
/** Local development only: the API returns 404 for this list in production. */
function DemoAccounts({ onPick }: { onPick: (email: string, password: string) => void }) {
  const t = useTranslations("auth");
  const o = useGet<Options>("/auth/options").data;
  const r = useGet<{ email: string; password: string; label: string; staff: boolean }[]>(o?.localTools ? "/auth/local/demo-accounts" : null);
  const players = r.data?.filter((a) => !a.staff) ?? [];
  if (!players.length) return null;
  return <div className="mt-6 rounded-lg border border-dashed border-accent-line bg-accent-soft p-4"><p className="flex items-center gap-2 text-sm font-medium"><FlaskConical className="size-4 text-accent" aria-hidden />{t("demoTitle")}</p><p className="mt-1 text-[13px] text-muted">{t("demoHint")}</p><div className="mt-3 flex flex-wrap gap-2">{players.map((a) => <Button key={a.email} size="sm" variant="secondary" onClick={() => onPick(a.email, a.password)}>{a.label}</Button>)}</div></div>;
}
export function LoginForm() {
  const t = useTranslations("auth");
  const text = useErrorText();
  const qc = useQueryClient();
  const router = useRouter();
  const q = useSearchParams();
  const [challenge, setChallenge] = useState<string | null>(null);
  const [demoError, setDemoError] = useState<string | null>(null);
  const f = useZodForm(loginSchema, { email: "", password: "" });
  const c = useZodForm(codeSchema, { code: "" });
  const done = async () => { await qc.invalidateQueries(); router.replace(safeNext(q.get("next"))); router.refresh(); };
  const login = async (d: { email: string; password: string }) => { const r = await api<{ challenge?: string }>("/auth/login", { body: d }); if (r.challenge) setChallenge(r.challenge); else await done(); };
  if (challenge) return <form noValidate className="space-y-4" onSubmit={c.submit(async (d) => { await api("/auth/login/2fa", { body: { challenge, code: d.code } }); await done(); })}><p className="text-sm text-muted">{t("twoFactorHint")}</p><Field label={t("code")} error={c.err("code")}><Input {...c.register("code")} autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} dir="ltr" className="font-display text-xl tracking-[0.3em]" /></Field><Problem>{c.failureText}</Problem><Button type="submit" loading={c.busy} className="w-full">{t("signIn")}</Button><Button variant="ghost" className="w-full" onClick={() => setChallenge(null)}>{t("startAgain")}</Button></form>;
  return <>
    <form noValidate className="space-y-4" onSubmit={f.submit(login)}>
      <Field label={t("email")} error={f.err("email")}><Input {...f.register("email")} type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} dir="ltr" required /></Field>
      <Field label={t("password")} error={f.err("password")}><PasswordInput {...f.register("password")} autoComplete="current-password" dir="ltr" required /></Field>
      <Problem>{f.failureText ?? demoError}</Problem>
      <Button type="submit" loading={f.busy} className="w-full">{t("signIn")}</Button>
      <div className="flex justify-between text-sm"><Link href="/forgot" className="py-1 text-accent hover:underline">{t("forgot")}</Link><Link href={withNext("/register", q.get("next"))} className="py-1 text-accent hover:underline">{t("create")}</Link></div>
    </form>
    <DemoAccounts onPick={(email, password) => { setDemoError(null); login({ email, password }).catch((e) => setDemoError(text(e))); }} /><OtherWays />
  </>;
}
export function RegisterForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();
  const next = useSearchParams().get("next");
  const goal = useGoal();
  const qc = useQueryClient();
  const o = useGet<Options>("/auth/options");
  const f = useZodForm(registerSchema, { email: "", password: "", username: "", displayName: "", country: "AE", dateOfBirth: "", acceptTerms: false as unknown as true, acceptPrivacy: false as unknown as true, marketing: false, locale });
  if (o.isPending) return <div className="space-y-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16" />)}</div>;
  if (o.data && !o.data.registrationOpen) return <Problem>{t("closed")}</Problem>;
  const consent = (name: "acceptTerms" | "acceptPrivacy" | "marketing", label: ReactNode) => (
    <div><label className="flex items-start gap-3 text-sm"><Controller control={f.control} name={name} render={({ field }) => <Checkbox className="mt-0.5" checked={Boolean(field.value)} onCheckedChange={(v) => field.onChange(v === true)} onBlur={field.onBlur} ref={field.ref} aria-invalid={f.err(name) ? true : undefined} />} /><span>{label}</span></label>{f.err(name) && <p role="alert" className="ms-8 mt-1 text-[13px] text-bad">{f.err(name)}</p>}</div>);
  return <>
    <form noValidate className="space-y-4" onSubmit={f.submit(async (d) => { await api("/auth/register", { body: d }); await qc.invalidateQueries(); router.replace(o.data?.emailCodeOptional ? goal : withNext("/verify", next)); router.refresh(); })}>
      <Field label={t("email")} error={f.err("email")}><Input {...f.register("email")} type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} dir="ltr" required /></Field>
      <div className="grid gap-4 sm:grid-cols-2"><Field label={t("displayName")} error={f.err("displayName")} hint={t("displayNameHint")}><Input {...f.register("displayName")} autoComplete="nickname" required /></Field><Field label={t("username")} error={f.err("username")} hint={t("usernameHint")}><Input {...f.register("username")} autoComplete="off" autoCapitalize="none" spellCheck={false} dir="ltr" required /></Field></div>
      <Field label={t("password")} error={f.err("password")} hint={t("passwordHint")}><PasswordInput {...f.register("password")} autoComplete="new-password" dir="ltr" required /></Field>
      <div className="grid gap-4 sm:grid-cols-2"><Field label={t("country")} error={f.err("country")}><Select {...f.register("country")} autoComplete="country" required>{o.data?.regions.map((r) => <option key={r.code} value={r.code} disabled={!r.available}>{r.name}{r.available ? "" : ` (${t("unavailable")})`}</option>)}</Select></Field><Field label={t("birth")} error={f.err("dateOfBirth")} hint={t("birthHint", { age: o.data?.minAge ?? 18 })}><Input {...f.register("dateOfBirth")} type="date" autoComplete="bday" required /></Field></div>
      <div className="space-y-3 pt-1">{consent("acceptTerms", t.rich("terms", { a: (x) => <Link href="/legal/terms" target="_blank" className="text-accent underline underline-offset-4">{x}</Link> }))}{consent("acceptPrivacy", t.rich("privacy", { a: (x) => <Link href="/legal/privacy" target="_blank" className="text-accent underline underline-offset-4">{x}</Link> }))}{consent("marketing", t("marketing"))}</div>
      <Problem>{f.failureText}</Problem><Button type="submit" loading={f.busy} className="w-full">{t("create")}</Button>
      <p className="text-center text-sm text-muted">{t("haveAccount")} <Link href={withNext("/login", next)} className="text-accent underline underline-offset-4">{t("signIn")}</Link></p>
    </form><OtherWays />
  </>;
}
const MailHint = ({ email }: { email?: string }) => { const t = useTranslations("auth"); const o = useGet<Options>("/auth/options").data; return o?.localTools ? <p className="flex items-start gap-2 rounded-md bg-accent-soft p-3 text-sm"><Mail className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden /><span>{t("localMail")} <Link href={`/mailbox${email ? `?email=${encodeURIComponent(email)}` : ""}`} target="_blank" className="font-medium text-accent underline underline-offset-4">{t("openMailbox")}</Link></span></p> : null; };
/** Shows the page the player came for, or the lobby. */
const useGoal = () => { const to = safeNext(useSearchParams().get("next")); return to === "/" ? "/lobby" : to; };
export function VerifyForm() {
  const t = useTranslations("auth");
  const goal = useGoal();
  const me = useMe();
  const router = useRouter();
  const f = useZodForm(codeSchema, { code: "" });
  const qc = useQueryClient();
  const again = useAct(() => api("/auth/verify/resend", { body: {} }), { done: t("resent") });
  if (!me) return <Problem>{t("signInFirst")} <Link href="/login?next=/verify" className="underline underline-offset-4">{t("signIn")}</Link></Problem>;
  if (me.emailVerified) return <div className="space-y-4"><p>{t("alreadyVerified")}</p><Button asChild><Link href={goal}>{t("startPlaying")}</Link></Button></div>;
  return <form noValidate className="space-y-4" onSubmit={f.submit(async (d) => { await api("/auth/verify", { body: d }); await qc.invalidateQueries(); router.replace(goal); })}><p className="text-sm text-muted">{t.rich("verifyHint", { email: () => <bdi className="font-medium text-ink">{me.email}</bdi> })}</p><MailHint email={me.email} /><Field label={t("code")} error={f.err("code")}><Input {...f.register("code")} inputMode="numeric" autoComplete="one-time-code" maxLength={6} dir="ltr" className="font-display text-xl tracking-[0.3em]" /></Field><Problem>{f.failureText}</Problem><Button type="submit" loading={f.busy} className="w-full">{t("confirm")}</Button><div className="flex justify-between"><Button variant="ghost" size="sm" loading={again.isPending} onClick={() => again.mutate()}>{t("resend")}</Button><Button asChild variant="ghost" size="sm"><Link href={goal}>{t("later")}</Link></Button></div></form>;
}
export function ForgotForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const f = useZodForm(forgotSchema, { email: "" });
  const r = useZodForm(resetSchema, { email: "", code: "", password: "" });
  if (email === null) return <form noValidate className="space-y-4" onSubmit={f.submit(async (d) => { await api("/auth/forgot", { body: d }); r.setValue("email", d.email); setEmail(d.email); })}><p className="text-sm text-muted">{t("forgotHint")}</p><Field label={t("email")} error={f.err("email")}><Input {...f.register("email")} type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} dir="ltr" /></Field><Problem>{f.failureText}</Problem><Button type="submit" loading={f.busy} className="w-full">{t("sendCode")}</Button><Button asChild variant="ghost" className="w-full"><Link href="/login">{t("backToSignIn")}</Link></Button></form>;
  return <form noValidate className="space-y-4" onSubmit={r.submit(async (d) => { await api("/auth/reset", { body: d }); router.replace("/login?reset=1"); })}><p role="status" className="text-sm text-muted">{t.rich("resetHint", { email: () => <bdi className="font-medium text-ink">{email}</bdi> })}</p><MailHint email={email} /><Field label={t("code")} error={r.err("code")}><Input {...r.register("code")} autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} dir="ltr" className="font-display text-xl tracking-[0.3em]" /></Field><Field label={t("newPassword")} error={r.err("password")} hint={t("passwordHint")}><PasswordInput {...r.register("password")} autoComplete="new-password" dir="ltr" /></Field><Problem>{r.failureText}</Problem><Button type="submit" loading={r.busy} className="w-full">{t("changePassword")}</Button><Button variant="ghost" className="w-full" onClick={() => setEmail(null)}>{t("otherEmail")}</Button></form>;
}
export const ResetDone = () => { const t = useTranslations("auth"); return useSearchParams().get("reset") ? <p role="status" className={cn("mb-4 rounded-md bg-ok-soft p-3 text-sm")}>{t("resetDone")}</p> : null; };
