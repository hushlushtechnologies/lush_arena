import { createHash } from "node:crypto";
import { unlinkSync } from "node:fs";
import { connect, createServer, type Server } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * The embedded database is a plain folder with no lock of its own: two programs writing to it at once corrupt it.
 * Holding a named pipe (or a Unix socket) for the folder keeps the second one out, and the system releases it
 * by itself even when the holder is killed, so a crash never leaves a stale lock behind.
 */
export async function lockFolder(dir: string, waitMs = 8000): Promise<Server> {
  const id = `lush-arena-${createHash("sha256").update(dir.toLowerCase()).digest("hex").slice(0, 16)}`;
  const path = process.platform === "win32" ? `\\\\.\\pipe\\${id}` : join(tmpdir(), `${id}.sock`);
  const attempt = () => new Promise<Server | null>((ok, fail) => { const s = createServer((c) => c.end()); s.once("error", (e: NodeJS.ErrnoException) => (e.code === "EADDRINUSE" || e.code === "EACCES" ? ok(null) : fail(e))); s.listen(path, () => { s.unref(); ok(s); }); });
  const answered = () => new Promise<boolean>((ok) => { const c = connect(path, () => { c.destroy(); ok(true); }); c.once("error", () => ok(false)); });
  for (const until = Date.now() + waitMs; ; ) {
    const s = await attempt();
    if (s) return s;
    if (process.platform !== "win32" && !(await answered())) try { unlinkSync(path); continue; } catch { /* another program got there first */ }
    if (Date.now() > until) throw new Error("The local database is already open in another copy of the API. Close that window first, then start again.");
    await new Promise((r) => setTimeout(r, 250)); // a restart in dev: the old copy is still closing
  }
}
