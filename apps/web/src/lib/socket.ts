"use client";
import { io, type Socket } from "socket.io-client";
import { ApiFailure } from "./api";
let socket: Socket | null = null;
export function getSocket(): Socket {
  socket ??= io(process.env.NEXT_PUBLIC_REALTIME_URL ?? `${location.protocol}//${location.hostname}:4000`, { withCredentials: true, autoConnect: false, transports: ["websocket", "polling"] });
  return socket;
}
type Ack = { ok: true; data?: unknown } | { ok: false; code: string; message: string; extra?: Record<string, unknown> };
/** Every realtime call is acknowledged, so a refusal is shown instead of silently ignored. */
export async function emit<T = void>(event: string, body: unknown = {}): Promise<T> {
  const s = getSocket();
  if (!s.connected) s.connect();
  let r: Ack;
  try { r = await s.timeout(8000).emitWithAck(event, body); } catch { throw new ApiFailure(0, "realtime", "No answer from the live server."); }
  if (!r.ok) throw new ApiFailure(400, r.code, r.message, undefined, r.extra);
  return r.data as T;
}
