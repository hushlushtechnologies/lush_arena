import "server-only";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import type { Me } from "@lush/types";
import { visitorHeaders } from "@lush/types/visitor";
import { cache } from "react";
import { API_URL } from "./env";

/** Reads from the API on the server as the current visitor. A 404 becomes the not-found page; anything else reaches the error page. */
export async function get<T>(path: string, params: Record<string, string | undefined> = {}): Promise<T> {
  const [locale, jar, visitor] = await Promise.all([getLocale(), cookies(), headers()]);
  const q = new URLSearchParams({ locale });
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const session = jar.get("la_session");
  const ask = () => fetch(`${API_URL}${path}?${q}`, { cache: "no-store", headers: { ...visitorHeaders(visitor, process.env.VISITOR_SECRET), ...(session && { cookie: `la_session=${session.value}` }) } });
  // Reading changes nothing, so a connection that broke is tried once more. An answer from the API, also a bad one, is never repeated.
  const r = await ask().catch(async () => { await new Promise((go) => setTimeout(go, 150)); return ask(); });
  if (r.status === 404) notFound();
  if (!r.ok) throw new Error(`API ${r.status} on ${path}`);
  const text = await r.text();
  return (text ? JSON.parse(text) : null) as T;
}
/** Null when signed out, and also when the API is unreachable so the page shell can still render. */
export const getMe = cache(async () => { try { return await get<Me | null>("/auth/me"); } catch { return null; } });
