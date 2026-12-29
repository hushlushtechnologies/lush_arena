import "server-only";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import type { Me } from "@lush/types";
import { visitorHeaders } from "@lush/types/visitor";
import { cache } from "react";
import { API_URL } from "./env";

/** No answer from the API itself: it is starting, resting on a free host, or stopped. */
class Silent extends Error {}
const PATIENCE = 8_000; // longer than any page needs, and short enough to tell the visitor what is going on
async function read<T>(path: string, params: Record<string, string | undefined> = {}): Promise<T> {
  const [locale, jar, visitor] = await Promise.all([getLocale(), cookies(), headers()]);
  const q = new URLSearchParams({ locale });
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const session = jar.get("la_session");
  const ask = () => fetch(`${API_URL}${path}?${q}`, { cache: "no-store", headers: { ...visitorHeaders(visitor, process.env.VISITOR_SECRET), ...(session && { cookie: `la_session=${session.value}` }) }, signal: AbortSignal.timeout(PATIENCE) });
  // Reading changes nothing, so a connection that broke is tried once more. An answer from the API, also a bad one, is never repeated.
  const quiet = (e: unknown) => { throw new Silent(`No answer on ${path}`, { cause: e }); };
  const r = await ask().catch(async (e) => { if (e?.name === "TimeoutError") return quiet(e); await new Promise((go) => setTimeout(go, 150)); return ask().catch(quiet); });
  if (r.status === 404) notFound();
  const text = await r.text();
  let data: unknown;
  try { data = text ? JSON.parse(text) : null; } catch (e) { return quiet(e); } // the host answered for it, with a page of its own
  if (!r.ok) throw new Error(`API ${r.status} on ${path}`);
  return data as T;
}
const visitor = cache(async () => { try { return { me: await read<Me | null>("/auth/me"), up: true }; } catch (e) { return { me: null, up: !(e instanceof Silent) }; } });
/** Null when signed out, and also when the API is unreachable so the page shell can still render. */
export const getMe = async () => (await visitor()).me;
export const apiAnswers = async () => (await visitor()).up;
/**
 * Reads from the API on the server as the current visitor. A 404 becomes the not-found page; anything else reaches the
 * error page. Every page asks who is visiting anyway: if that gets no answer, the other questions stop waiting too.
 */
export const get = <T>(path: string, params?: Record<string, string | undefined>): Promise<T> =>
  Promise.race([read<T>(path, params), visitor().then(({ up }) => (up ? new Promise<never>(() => {}) : Promise.reject(new Silent(`No answer on ${path}`))))]);
