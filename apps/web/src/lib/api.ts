"use client";
import { useMutation, useQuery, useQueryClient, type UseQueryOptions } from "@tanstack/react-query";
import type { Me } from "@lush/types";
import { toast } from "@lush/ui";
import { useLocale, useTranslations } from "next-intl";
import { useCallback } from "react";

export class ApiFailure extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly fields?: Record<string, string>, readonly extra: Record<string, unknown> = {}) { super(message); }
}
type Params = Record<string, string | number | boolean | null | undefined>;
export async function api<T = { ok: true }>(path: string, o: { method?: string; body?: unknown; params?: Params } = {}): Promise<T> {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(o.params ?? {})) if (v !== undefined && v !== null && v !== "" && v !== false) q.set(k, String(v));
  let r: Response;
  try {
    r = await fetch(`/api${path}${q.size ? `?${q}` : ""}`, { method: o.method ?? (o.body === undefined ? "GET" : "POST"), headers: { "x-lush-client": "web", "x-locale": document.documentElement.lang || "en", ...(o.body === undefined ? {} : { "content-type": "application/json" }) }, body: o.body === undefined ? undefined : JSON.stringify(o.body) });
  } catch { throw new ApiFailure(0, "offline", "Cannot reach the server."); }
  const text = await r.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { throw new ApiFailure(r.status, "offline", "Cannot reach the server."); }
  if (!r.ok) { const { code = "server", message = "", fields, ...extra } = (data ?? {}) as { code?: string; message?: string; fields?: Record<string, string> }; throw new ApiFailure(r.status, code, message, fields, extra); }
  return data as T;
}
export function useErrorText() {
  const t = useTranslations("errors");
  return useCallback((e: unknown) => { const code = (e as { code?: string } | null)?.code ?? "server"; return t.has(code as never) ? t(code as never) : t("server"); }, [t]);
}
/** GET with caching per language. */
export function useGet<T>(path: string | null, params?: Params, options?: Partial<UseQueryOptions<T, ApiFailure>>) {
  const locale = useLocale();
  return useQuery<T, ApiFailure>({ queryKey: [path, params ?? null, locale], queryFn: () => api<T>(path!, { params }), enabled: path !== null, ...options });
}
/** Write, then refresh whatever the page shows. Failures are always shown to the player. */
export function useAct<V = void, R = unknown>(fn: (v: V) => Promise<R>, o: { done?: string | ((r: R, v: V) => string | null | void); refresh?: string[]; quiet?: boolean; onDone?: (r: R, v: V) => void; onFail?: (e: ApiFailure) => boolean | void } = {}) {
  const qc = useQueryClient();
  const text = useErrorText();
  return useMutation<R, ApiFailure, V>({
    mutationFn: fn,
    onSuccess: async (r, v) => {
      await Promise.all(["/auth/me", ...(o.refresh ?? [])].map((k) => qc.invalidateQueries({ queryKey: [k] })));
      const m = typeof o.done === "function" ? o.done(r, v) : o.done;
      if (m) toast.success(m);
      o.onDone?.(r, v);
    },
    onError: (e) => { if (!o.onFail?.(e) && !o.quiet) toast.error(text(e)); },
  });
}
export const useMe = () => { const locale = useLocale(); return useQuery<Me | null>({ queryKey: ["/auth/me", null, locale], queryFn: () => api<Me | null>("/auth/me") }).data ?? null; };
