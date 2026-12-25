"use client";
import { useMutation, useQuery, useQueryClient, type UseQueryOptions } from "@tanstack/react-query";
import type { Me } from "@lush/types";
import { toast } from "@lush/ui";
export class ApiFailure extends Error { constructor(readonly status: number, readonly code: string, message: string, readonly fields?: Record<string, string>) { super(message); } }
export type Params = Record<string, string | number | undefined>;
export const query = (p: Params = {}) => { const q = new URLSearchParams(); for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== "") q.set(k, String(v)); return q.size ? `?${q}` : ""; };
const DOWN = "Can’t reach the server. Check that it is running, then try again.";
export async function api<T = { ok: true }>(path: string, o: { method?: string; body?: unknown; params?: Params } = {}): Promise<T> {
  let r: Response;
  try { r = await fetch(`/api/admin${path}${query(o.params)}`, { method: o.method ?? (o.body === undefined ? "GET" : "POST"), headers: { "x-lush-client": "admin", ...(o.body === undefined ? {} : { "content-type": "application/json" }) }, body: o.body === undefined ? undefined : JSON.stringify(o.body) }); } catch { throw new ApiFailure(0, "offline", DOWN); }
  const text = await r.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { throw new ApiFailure(r.status, "offline", DOWN); }
  if (!r.ok) { const d = (data ?? {}) as { code?: string; message?: string; fields?: Record<string, string> }; throw new ApiFailure(r.status, d.code ?? "server", d.message ?? "The server had a problem. Try again.", d.fields); }
  return data as T;
}
export const useGet = <T,>(path: string | null, params?: Params, o?: Partial<UseQueryOptions<T, ApiFailure>>) => useQuery<T, ApiFailure>({ queryKey: [path, params ?? null], queryFn: () => api<T>(path!, { params }), enabled: path !== null, ...o });
/** Writes refresh every open view: most admin changes touch more than one screen (audit, counts, status). */
export function useAct<V = void, R = unknown>(fn: (v: V) => Promise<R>, o: { done?: string; onDone?: (r: R) => void; onFail?: (e: ApiFailure) => boolean | void } = {}) {
  const qc = useQueryClient();
  return useMutation<R, ApiFailure, V>({ mutationFn: fn, onSuccess: async (r) => { await qc.invalidateQueries(); if (o.done) toast.success(o.done); o.onDone?.(r); }, onError: (e) => { if (!o.onFail?.(e)) toast.error(e.message); } });
}
export const useMe = () => useQuery<Me | null, ApiFailure>({ queryKey: ["/auth/me", null], queryFn: () => api<Me | null>("/auth/me"), staleTime: 60_000 });
export const useCan = () => { const p = useMe().data?.permissions ?? []; return (k: string) => p.includes(k); };
