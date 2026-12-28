import { sha256, token } from "./crypto";

const LIFE = 20_000;
/**
 * The live connection may run on another address than the website, where the sign-in cookie is never sent. So the
 * website asks for a ticket over its normal, signed-in connection and shows it once when the live one opens.
 * A ticket names a session, not a person: when that session ends, the ticket is worth nothing.
 * Kept in memory on purpose, like the rooms it opens (docs/adr/0006-live-ticket.md).
 */
export class LiveTickets {
  private readonly open = new Map<string, { sessionId: string | null; until: number }>();
  /** Null is a guest, who may only watch public rooms. */
  issue(sessionId: string | null) {
    const now = Date.now(), raw = token();
    for (const [k, v] of this.open) { if (v.until > now) break; this.open.delete(k); } // oldest first, so this stops early
    this.open.set(sha256(raw), { sessionId, until: now + LIFE });
    return raw;
  }
  /** Works once, also when it is too late. */
  take(raw: unknown): { sessionId: string | null } | null {
    if (typeof raw !== "string" || !raw || raw.length > 100) return null;
    const k = sha256(raw), t = this.open.get(k);
    this.open.delete(k);
    return t && t.until > Date.now() ? { sessionId: t.sessionId } : null;
  }
}
