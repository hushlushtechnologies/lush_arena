import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, expect, it } from "vitest";
import { lockFolder } from "../../apps/api/src/db/lock";

const dir = join(mkdtempSync(join(tmpdir(), "lush-crash-")), "pg");
const running: ChildProcess[] = [];
afterAll(async () => { for (const c of running) c.kill("SIGKILL"); await new Promise((r) => setTimeout(r, 300)); rmSync(join(dir, ".."), { recursive: true, force: true }); });
/** Starts a writer, kills it without warning after `ms`, and reports what it saw and saved. */
const writer = (ms: number) => new Promise<{ start: number; last: number; err: string }>((done) => {
  const c = spawn(process.execPath, ["--import", "tsx", resolve("tests/integration/crash-child.ts"), dir]); running.push(c);
  let start = -1, last = 0, err = "";
  c.stdout.on("data", (b: Buffer) => { for (const l of b.toString().split("\n")) { const [k, v] = l.trim().split(" "); if (k === "open") { start = Number(v); setTimeout(() => c.kill("SIGKILL"), ms); } if (k === "row") last = Number(v); } });
  c.stderr.on("data", (b: Buffer) => { err += b.toString(); });
  c.on("exit", () => done({ start, last, err }));
});
it("reopens the local database with every saved row after being killed mid-write, five times", async () => {
  let saved = 0;
  for (const ms of [400, 900, 250, 1500, 600]) { const r = await writer(ms); expect(r.start, r.err).toBeGreaterThanOrEqual(saved); expect(r.last).toBeGreaterThan(r.start); saved = r.last; }
}, 90_000);
it("keeps a second copy out while one is running", async () => {
  const lock = await lockFolder(dir, 0);
  await expect(lockFolder(dir, 300)).rejects.toThrow(/already open/);
  await new Promise((r) => lock.close(r));
  (await lockFolder(dir, 0)).close();
});
