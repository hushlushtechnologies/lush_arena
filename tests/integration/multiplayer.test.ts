import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Runner } from "@lush/game-sdk";
import memory from "@lush/memory-clash";
import { boot, Client, type Sock } from "./helpers";

let srv: Awaited<ReturnType<typeof boot>>;
let noor: Client, zayd: Client, mira: Client;
beforeAll(async () => { srv = await boot(); [noor, zayd, mira] = await Promise.all(["player1", "player2", "player3"].map((p) => new Client().login(`${p}@lush.test`))) as [Client, Client, Client]; });
afterAll(() => srv.close());
const idOf = async (c: Client) => (await c.get("/auth/me")).data.id as string;

describe("multiplayer", () => {
  it("matchmaking, server-refereed XO, result, rating and rematch", async () => {
    const [a, b] = [noor.socket(), zayd.socket()];
    const [ia, ib] = [await idOf(noor), await idOf(zayd)];
    expect(await a.call("queue:join", { gameId: "xo-clash" })).toMatchObject({ ok: true, data: { matched: false } });
    const { data } = await b.call("queue:join", { gameId: "xo-clash" });
    expect(data.matched).toBe(true);
    await a.until(() => a.events.some(([e]) => e === "queue:matched"));
    await Promise.all([a.call("room:join", { code: data.code }), b.call("room:join", { code: data.code })]);
    expect((await a.call("xo:move", { cell: 0 })).code).toBe("notPlaying"); // no moves during the countdown
    await a.until(() => a.room?.phase === "playing");
    const first: Sock = a.room.xo.turn === ia ? a : b;
    const second = first === a ? b : a;
    expect((await second.call("xo:move", { cell: 0 })).code).toBe("notYourTurn");
    for (const [s, cell] of [[first, 0], [second, 3], [first, 1], [second, 4]] as [Sock, number][]) expect(await s.call("xo:move", { cell })).toMatchObject({ ok: true });
    expect((await first.call("xo:move", { cell: 0 })).code).toBe("illegalMove");
    await first.call("xo:move", { cell: 2 });
    await a.until(() => a.room.phase === "results");
    const winner = first === a ? ia : ib;
    expect(a.room.xo.line).toEqual([0, 1, 2]);
    expect(a.room.results.find((r: any) => r.userId === winner).outcome).toBe("win");
    const m = await srv.db.one("select winner_id, status from matches where id = $1", [a.room.matchId]);
    expect(m).toMatchObject({ winner_id: winner, status: "completed" });
    await a.call("room:rematch"); await b.call("room:rematch");
    await a.until(() => a.room.phase === "countdown");
    await b.call("room:leave"); // leaving hands the match to the other player
    await a.until(() => a.room.phase === "results", 9000);
    expect(a.room.results.find((r: any) => r.userId === ia).outcome).toBe("win");
    expect(a.room.results.find((r: any) => r.userId === ib).outcome).toBe("forfeit");
    // Closing the tab on the results screen must not trap the player in the finished room.
    a.io.close(); b.io.close();
    const again = noor.socket();
    expect(await again.call("queue:join", { gameId: "xo-clash" })).toMatchObject({ ok: true, data: { matched: false } });
    await again.call("queue:leave"); again.io.close();
  });

  it("same seed for everyone, replayed scores decide, and a cheater forfeits", async () => {
    const [a, b] = [noor.socket(), mira.socket()];
    const made = await a.call("room:create", { gameId: "memory-clash", visibility: "public", capacity: 3 });
    expect(made.ok).toBe(true);
    const code = made.data.code;
    expect((await a.call("room:join", { code })).ok).toBe(true);
    expect((await noor.get("/rooms?game=memory-clash")).data).toHaveLength(1);
    await b.call("room:join", { code });
    expect((await b.call("room:start")).code).toBe("hostOnly");
    expect((await a.call("room:start")).code).toBe("notReady");
    await b.call("room:ready", { ready: true });
    expect((await a.call("room:start")).ok).toBe(true);
    await a.until(() => a.room?.phase === "playing" && b.room?.phase === "playing");
    expect(a.room.seed).toBe(b.room.seed);
    // Clear the board honestly, in real time.
    const run = new Runner(memory, a.room.seed, 2);
    const t0 = performance.now();
    run.start(t0);
    const order = run.state.deck.map((v, i) => [v, i] as const).sort((x, y) => x[0] - y[0]).map(([, i]) => i);
    for (const i of order) { await new Promise((r) => setTimeout(r, 60)); run.input(performance.now(), i); }
    expect(run.finished).toBe(true);
    await a.call("game:progress", { score: 999_999 }); // provisional only
    expect(await a.call("game:finish", { log: run.log })).toMatchObject({ ok: true });
    // The rival claims a 90 second game after a second or two.
    expect((await b.call("game:finish", { log: [] })).code).toBe("invalidReplay");
    await a.until(() => a.room.phase === "results");
    const res = a.room.results;
    expect(res[0]).toMatchObject({ outcome: "win", score: run.score });
    expect(res[1]).toMatchObject({ outcome: "forfeit", score: 0 });
    await a.call("room:leave"); await b.call("room:leave");
    a.io.close(); b.io.close();
  });

  it("gates private and custom rooms by plan, filters chat, and reconnects to a held seat", async () => {
    const [a, b, z] = [noor.socket(), mira.socket(), zayd.socket()];
    expect((await a.call("room:create", { gameId: "tower-clash", visibility: "private", capacity: 2 })).code).toBe("needsPlus");
    expect((await z.call("room:create", { gameId: "tower-clash", visibility: "public", capacity: 2, difficulty: 3 })).code).toBe("needsElite");
    const { data } = await b.call("room:create", { gameId: "tower-clash", visibility: "private", capacity: 4, difficulty: 3 });
    await b.call("room:join", { code: data.code });
    await a.call("room:join", { code: data.code });
    expect((await noor.get("/rooms")).data).toHaveLength(0);
    await a.call("room:chat", { body: "well shit, good luck" });
    await b.until(() => b.events.some(([e]) => e === "room:chat"));
    expect(b.events.find(([e]) => e === "room:chat")![1].body).toBe("well ••••, good luck");
    a.io.close();
    await b.until(() => b.room.players.find((p: any) => p.username === "noor_plays")?.connected === false);
    const again = noor.socket();
    expect((await again.call("room:join", { code: data.code })).data.room.players).toHaveLength(2);
    expect((await z.call("room:watch", { code: data.code })).code).toBe("private");
    for (const s of [again, b, z]) { await s.call("room:leave"); s.io.close(); }
  });

  it("asks guests to sign in", async () => {
    const g = new Client().socket();
    expect((await g.call("queue:join", { gameId: "xo-clash" })).code).toBe("signIn");
    g.io.close();
  });
});
