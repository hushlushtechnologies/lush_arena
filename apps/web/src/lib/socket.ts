"use client";
import { io, type Socket } from "socket.io-client";
import { api, ApiFailure } from "./api";
let socket: Socket | null = null;
export function getSocket(): Socket { return (socket ??= open()); }
/**
 * The live server may run on another address, where the sign-in cookie is never sent. So every connection, also a
 * reconnection, first asks our own address for a ticket that works once (docs/adr/0006-live-ticket.md).
 */
function open() {
  const s = io(process.env.NEXT_PUBLIC_REALTIME_URL ?? `${location.protocol}//${location.hostname}:4000`, {
    autoConnect: false, transports: ["websocket", "polling"],
    auth: (send) => {
      const line = s.io.engine; // a ticket that arrives after this line was closed must not be shown on the next one
      api<{ ticket: string }>("/auth/live-ticket", { body: {} }).then((r) => { if (s.io.engine === line) send(r); }, () => { if (s.io.engine === line) line.close(); }); // closing makes the client try again by itself, a little later each time
    },
  });
  // After a refused ticket, or when the server hung up because this person signed out somewhere, nothing tries again by itself. While a page still listens, start over with a new ticket.
  const again = () => { if (!s.active) setTimeout(() => { if (!s.active && (s.hasListeners("notification") || s.hasListeners("room:state"))) s.connect(); }, 2000); };
  s.on("connect_error", again); s.on("disconnect", again);
  return s;
}
/** connect() on a line that is still opening shows a second ticket on it, and the server hangs up. So it is called only when nothing is on its way. */
export const start = (s: Socket) => { if (!s.active) s.connect(); };
/** Opening the line has its own time. A small server can need longer for that than for the answer itself. */
function connected(s: Socket) {
  if (s.connected) return;
  return new Promise<void>((ok, fail) => {
    const done = () => { clearTimeout(limit); s.off("connect", done); ok(); };
    const limit = setTimeout(() => { s.off("connect", done); fail(new Error("no connection")); }, 25_000);
    s.on("connect", done);
    start(s);
  });
}
type Ack = { ok: true; data?: unknown } | { ok: false; code: string; message: string; extra?: Record<string, unknown> };
/** Every realtime call is acknowledged, so a refusal is shown instead of silently ignored. */
export async function emit<T = void>(event: string, body: unknown = {}): Promise<T> {
  const s = getSocket();
  let r: Ack;
  try { await connected(s); r = await s.timeout(8000).emitWithAck(event, body); } catch { throw new ApiFailure(0, "realtime", "No answer from the live server."); }
  if (!r.ok) throw new ApiFailure(400, r.code, r.message, undefined, r.extra);
  return r.data as T;
}
