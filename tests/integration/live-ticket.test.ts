import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { io } from "socket.io-client";
import { LiveTickets } from "../../apps/api/src/auth/tickets";
import { address, boot, Client } from "./helpers";

describe("a ticket", () => {
  afterEach(() => { vi.useRealTimers(); });
  it("works once and only for a short time", () => {
    vi.useFakeTimers();
    const t = new LiveTickets(), a = t.issue("s1"), b = t.issue("s2"), guest = t.issue(null);
    expect(a).not.toBe(b);
    expect(t.take(a)).toEqual({ sessionId: "s1" });
    expect(t.take(a)).toBeNull();
    expect(t.take(guest)).toEqual({ sessionId: null });
    vi.advanceTimersByTime(20_001);
    expect(t.take(b)).toBeNull();
    for (const junk of [undefined, null, "", 7, {}, [b], "x".repeat(5000), `${a} `]) expect(t.take(junk)).toBeNull();
  });
});

describe("the live connection", () => {
  let srv: Awaited<ReturnType<typeof boot>>;
  beforeAll(async () => { srv = await boot(); });
  afterAll(() => srv.close());
  /** Tries to connect and says how it went. */
  const attempt = (auth: object, headers: Record<string, string> = {}, transports: ("websocket" | "polling")[] = ["websocket"]) => new Promise<string>((done) => {
    const s = io(address(), { auth, extraHeaders: headers, transports, forceNew: true, reconnection: false });
    s.on("connect", () => { done("open"); s.disconnect(); }); s.on("connect_error", (e) => { done(e.message === "ticket" ? "no ticket" : "refused"); s.disconnect(); });
  });
  it("needs a ticket: a sign-in cookie alone does not open it", async () => {
    const noor = await new Client().login("player1@lush.test");
    expect(await attempt({}, { cookie: noor.cookie })).toBe("no ticket");
    expect(await attempt({ ticket: "made-up" })).toBe("no ticket");
    const ticket = await noor.ticket();
    expect(await attempt({ ticket })).toBe("open");
    expect(await attempt({ ticket })).toBe("no ticket"); // a copied ticket is worth nothing afterwards
  });
  it("refuses other websites, also with a good ticket, and gives them none", async () => {
    const noor = await new Client().login("player1@lush.test"), evil = { origin: "https://evil.example" };
    expect(await attempt({ ticket: await noor.ticket() }, evil)).toBe("refused");
    expect(await attempt({ ticket: await noor.ticket() }, evil, ["polling"])).toBe("refused");
    expect(await attempt({ ticket: await noor.ticket() }, { origin: "http://localhost:3001" })).toBe("refused"); // the portal has no live connection
    expect(await attempt({ ticket: await noor.ticket() }, { origin: "http://localhost:3000" })).toBe("open");
    expect((await noor.req("POST", "/auth/live-ticket", {}, evil)).data).toMatchObject({ code: "origin" });
    expect((await noor.req("GET", "/auth/live-ticket")).status).toBe(404);
  });
  it("lets a guest watch and nothing else, and a staff sign-in is a guest here", async () => {
    for (const c of [new Client(), await new Client().login("admin@lush.test", true)]) {
      const s = c.socket();
      await s.until(() => s.io.connected);
      expect((await s.call("room:watch", { code: "ZZZZZZ" })).code).not.toBe("signIn");
      for (const e of ["room:create", "room:join", "queue:join", "room:chat", "game:finish"]) expect((await s.call(e, { code: "ZZZZZZ", gameId: "xo-clash" })).code).toBe("signIn");
      s.io.disconnect();
    }
  });
  it("is worth nothing once the session behind it has ended", async () => {
    const zayd = await new Client().login("player2@lush.test"), open = zayd.socket();
    await open.until(() => open.io.connected);
    const made = await open.call("room:create", { gameId: "xo-clash", visibility: "public", capacity: 2, difficulty: 2 });
    expect(made.ok).toBe(true);
    await open.call("room:leave");
    const early = await zayd.ticket(), other = await new Client().login("player2@lush.test");
    const mine = (await zayd.get("/auth/sessions")).data.find((x: { current: boolean }) => x.current).id;
    expect((await other.req("DELETE", `/auth/sessions/${mine}`)).status).toBe(200); // ended from another device, while this line is open
    expect((await open.call("room:create", { gameId: "xo-clash", visibility: "public", capacity: 2, difficulty: 2 })).code).toBe("signIn");
    const last = other.socket();
    await last.until(() => last.io.connected);
    expect((await other.post("/auth/logout")).status).toBe(200);
    await last.until(() => !last.io.connected); // signing out cuts the line at once
    const late = io(address(), { auth: { ticket: early }, transports: ["websocket"], forceNew: true });
    expect((await late.timeout(5000).emitWithAck("room:create", { gameId: "xo-clash", visibility: "public", capacity: 2, difficulty: 2 })).code).toBe("signIn"); // and the ticket from before
    open.io.disconnect(); last.io.disconnect(); late.disconnect();
  });
  it("tells every host in between to store nothing", async () => {
    const noor = await new Client().login("player1@lush.test");
    for (const r of [await noor.post("/auth/live-ticket"), await noor.get("/auth/me"), await noor.get("/games"), await noor.get("/nothing-here")]) expect(r.headers.get("cache-control")).toBe("private, no-store");
  });
});
