import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { API_URL } from "@/lib/env";
import { routing } from "./routing";

type Tree = { [k: string]: string | Tree };
/** Admins can override any string without a deploy. If the API is away the shipped strings are used. */
async function overrides(locale: string): Promise<Record<string, string>> {
  try {
    const r = await fetch(`${API_URL}/content/translations?locale=${locale}`, { next: { revalidate: 30 }, signal: AbortSignal.timeout(2000) });
    return r.ok ? await r.json() : {};
  } catch { return {}; }
}
export default getRequestConfig(async ({ requestLocale }) => {
  const asked = await requestLocale;
  const locale = hasLocale(routing.locales, asked) ? asked : routing.defaultLocale;
  const [base, extra] = await Promise.all([import(`../messages/${locale}.json`).then((m) => m.default as Tree), overrides(locale)]);
  const messages = structuredClone(base);
  for (const [path, value] of Object.entries(extra)) {
    const parts = path.split(".");
    const last = parts.pop()!;
    let node: Tree | undefined = messages;
    for (const p of parts) { const n: string | Tree | undefined = node?.[p]; node = typeof n === "object" ? n : undefined; }
    if (node && typeof node[last] === "string") node[last] = value;
  }
  return { locale, messages: messages as never, timeZone: "Asia/Dubai", now: new Date() };
});
