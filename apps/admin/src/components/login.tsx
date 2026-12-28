"use client";
import { Button, cn, Field, Input, LogoMark } from "@lush/ui";
import { useQueryClient } from "@tanstack/react-query";
import { FlaskConical } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { api, type ApiFailure } from "@/lib/api";
import { PANEL } from "./parts";
const QR = dynamic(() => import("qrcode.react").then((m) => m.QRCodeSVG), { ssr: false });
interface Step { challenge: string; /** Only the first time: the app has to be connected before it can show codes. */ setup?: { secret: string; uri: string } }
export function Login() {
  const router = useRouter();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<Step | null>(null);
  const [demo, setDemo] = useState<{ email: string; password: string; label: string }[]>([]);
  // Local development only: the API answers 404 for this list in production.
  useEffect(() => { fetch("/api/auth/local/demo-accounts").then((r) => (r.ok ? r.json() : [])).then((l: { staff: boolean; email: string; password: string; label: string }[]) => setDemo(l.filter((x) => x.staff))).catch(() => undefined); }, []);
  // Forget everything read before: the remembered "nobody is signed in" would send the person straight back here.
  const done = async () => { qc.clear(); router.replace("/"); };
  const run = async (fn: () => Promise<void>) => { setError(null); setBusy(true); try { await fn(); } catch (e) { const f = e as ApiFailure; setError(f.message); if (f.code === "codeExpired") setStep(null); } finally { setBusy(false); } };
  const login = (email: string, password: string) => run(async () => { const r = await api<Partial<Step>>("/auth/login", { body: { email, password } }); if (r.challenge) setStep({ challenge: r.challenge, setup: r.setup }); else await done(); });
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); if (step) void run(async () => { await api("/auth/login/2fa", { body: { challenge: step.challenge, code: String(f.get("code")) } }); await done(); }); else void login(String(f.get("email")), String(f.get("password"))); };
  return (
    <main className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="relative isolate m-3 hidden overflow-hidden rounded-xl bg-violet text-white lg:block" aria-hidden>
        <span className="absolute -end-40 -top-40 -z-10 size-[640px] rounded-full bg-[#8a45ff]" /><span className="absolute -bottom-64 -start-40 -z-10 size-[560px] rounded-full bg-[#150f26]" />
        <p className="p-10 font-display text-[clamp(40px,4.6vw,78px)] font-extrabold uppercase leading-[.92] [font-stretch:74%]">Behind<br />the arena</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/lux-wave.webp" width={440} height={390} alt="" className="absolute bottom-6 end-[6%] w-[62%] max-w-[560px]" />
      </div>
      <div className="m-auto w-full max-w-sm p-4"><div className="mb-6 flex items-center gap-3"><LogoMark className="size-11" /><div><h1 className="text-[28px]">Admin portal</h1><p className="text-[13px] text-muted">LUSH ARENA</p></div></div><div className={cn(PANEL, "p-5")}>
        <form className="space-y-4" onSubmit={submit}>
          {step?.setup && <div className="space-y-4"><div><h2 className="text-[17px]">Connect your phone</h2><p className="mt-1 text-[13px] text-muted">Staff sign in with a password and a code from an authenticator app, such as Google Authenticator or Microsoft Authenticator. You connect it once.</p></div>
            <div className="mx-auto w-fit rounded-md bg-white p-3"><QR value={step.setup.uri} size={164} title="QR code for your authenticator app" /></div>
            <p className="text-[13px] text-muted">Can’t scan it? Add this key by hand:<br /><code className="select-all break-all font-mono text-sm text-ink">{step.setup.secret}</code></p></div>}
          {step ? <div className="space-y-2">{!step.setup && <p className="text-[13px] text-muted">Open your authenticator app. Lost your phone? A Super Admin can reset this for you.</p>}<Field label={step.setup ? "Code that the app shows now" : "6-digit code"}><Input key="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" title="Six digits" maxLength={6} required autoFocus={!step.setup} className="font-mono text-lg tracking-[0.3em]" /></Field></div>
            : <><Field label="Email"><Input name="email" type="email" autoComplete="username" required /></Field><Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field></>}
          {error && <p role="alert" className="rounded-md border border-bad/40 bg-bad-soft px-3 py-2.5 text-sm">{error}</p>}
          <Button type="submit" loading={busy} className="w-full">{step ? (step.setup ? "Connect and sign in" : "Confirm code") : "Sign in"}</Button>
          {step && <Button type="button" variant="ghost" className="w-full" onClick={() => { setStep(null); setError(null); }}>Use another account</Button>}
        </form><p className="mt-4 text-[13px] text-muted">Staff accounts only. Every change made in the portal is recorded.</p></div>
        {!step && demo.length > 0 && <div className="mt-4 rounded-lg border border-dashed border-line-strong p-4"><p className="flex items-center gap-2 text-sm font-medium"><FlaskConical className="size-4 text-muted" aria-hidden />Demo staff on this computer</p><p className="mt-1 text-[13px] text-muted">Each role sees different modules.</p><div className="mt-3 flex flex-wrap gap-2">{demo.map((a) => <Button key={a.email} size="sm" variant="secondary" onClick={() => login(a.email, a.password)}>{a.label}</Button>)}</div></div>}
      </div>
    </main>
  );
}
