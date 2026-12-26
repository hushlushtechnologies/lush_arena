"use client";
import { Button, cn, Field, Input, LogoMark } from "@lush/ui";
import { useQueryClient } from "@tanstack/react-query";
import { FlaskConical } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { api, type ApiFailure } from "@/lib/api";
import { PANEL } from "./parts";
export function Login() {
  const router = useRouter();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<string | null>(null);
  const [demo, setDemo] = useState<{ email: string; password: string; label: string }[]>([]);
  // Local development only: the API answers 404 for this list in production.
  useEffect(() => { fetch("/api/auth/local/demo-accounts").then((r) => (r.ok ? r.json() : [])).then((l: { staff: boolean; email: string; password: string; label: string }[]) => setDemo(l.filter((x) => x.staff))).catch(() => undefined); }, []);
  // Forget everything read before: the remembered "nobody is signed in" would send the person straight back here.
  const done = async () => { qc.clear(); router.replace("/"); };
  const run = async (fn: () => Promise<void>) => { setError(null); setBusy(true); try { await fn(); } catch (e) { setError((e as ApiFailure).message); } finally { setBusy(false); } };
  const login = (email: string, password: string) => run(async () => { const r = await api<{ challenge?: string }>("/auth/login", { body: { email, password } }); if (r.challenge) setChallenge(r.challenge); else await done(); });
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); if (challenge) void run(async () => { await api("/auth/login/2fa", { body: { challenge, code: String(f.get("code")) } }); await done(); }); else void login(String(f.get("email")), String(f.get("password"))); };
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-sm"><div className="mb-6 flex items-center gap-3"><LogoMark className="size-9" /><div><h1 className="text-xl">Admin portal</h1><p className="text-[13px] text-muted">LUSH ARENA</p></div></div><div className={cn(PANEL, "p-5")}>
        <form className="space-y-4" onSubmit={submit}>
          {challenge ? <Field label="6-digit code" hint="From your authenticator app"><Input key="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus /></Field>
            : <><Field label="Email"><Input name="email" type="email" autoComplete="username" required /></Field><Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field></>}
          {error && <p role="alert" className="rounded-md border border-bad/40 bg-bad-soft px-3 py-2.5 text-sm">{error}</p>}
          <Button type="submit" loading={busy} className="w-full">{challenge ? "Confirm code" : "Sign in"}</Button>
        </form><p className="mt-4 text-[13px] text-muted">Staff accounts only. Every change made in the portal is recorded.</p></div>
        {!challenge && demo.length > 0 && <div className="mt-4 rounded-lg border border-dashed border-line-strong p-4"><p className="flex items-center gap-2 text-sm font-medium"><FlaskConical className="size-4 text-muted" aria-hidden />Demo staff on this computer</p><p className="mt-1 text-[13px] text-muted">Each role sees different modules.</p><div className="mt-3 flex flex-wrap gap-2">{demo.map((a) => <Button key={a.email} size="sm" variant="secondary" onClick={() => login(a.email, a.password)}>{a.label}</Button>)}</div></div>}
      </div>
    </main>
  );
}
