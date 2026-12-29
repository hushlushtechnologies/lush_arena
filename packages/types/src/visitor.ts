/**
 * How the two websites tell the API who is asking. Online, every request reaches the API from the website's
 * host, so without this all visitors would share one address and one person's failed sign-ins could block everybody.
 * VISITOR_SECRET is the same long random text on both sides. It never reaches a browser.
 */
export const VISITOR = { address: "x-lush-visitor", key: "x-lush-visitor-key" } as const;

/** Set VISITOR_SECRET only on a host that writes x-forwarded-for itself, as Vercel does. There a visitor cannot invent an address. */
export function visitorHeaders(from: { get(name: string): string | null }, secret: string | undefined): Record<string, string> {
  if (!secret) return {};
  const address = from.get("x-forwarded-for")?.split(",").at(-1)?.trim(); // the last one was added by the host, anything before it could come from the visitor
  return { [VISITOR.key]: secret, ...(address ? { [VISITOR.address]: address } : {}) };
}
/** API addresses that belong to the portal. The website does not pass them on, so nobody can try staff passwords there. */
export function forStaff(pathname: string) {
  try { return /^\/api\/+admin(\/|$)/i.test(decodeURIComponent(pathname)); } catch { return true; } // broken on purpose, so not a page of ours either
}
/** The request as it goes on to the API. Whatever a visitor put into our two headers is dropped first. */
export function passOn(incoming: Headers, secret: string | undefined) {
  const h = new Headers(incoming);
  for (const name of Object.values(VISITOR)) h.delete(name);
  for (const [name, value] of Object.entries(visitorHeaders(incoming, secret))) h.set(name, value);
  return h;
}
