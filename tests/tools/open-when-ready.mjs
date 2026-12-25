// Used by start.cmd: waits for the three servers, then opens the player site and the admin portal.
import { spawn } from "node:child_process";
const up = async (u) => { try { return (await fetch(u, { signal: AbortSignal.timeout(process.argv.includes("--once") ? 4_000 : 30_000) })).ok; } catch { return false; } };
const need = ["http://localhost:4000/content/status", "http://localhost:3000/", "http://localhost:3001/login"];
const once = process.argv.includes("--once"); // already running? then only open the browser
for (let i = 0; i < (once ? 1 : 120); i++) {
  if ((await Promise.all(need.map(up))).every(Boolean)) {
    if (!process.argv.includes("--check") && !process.env.LUSH_NO_OPEN) for (const u of ["http://localhost:3000", "http://localhost:3001"]) spawn("cmd", ["/c", "start", "", u], { stdio: "ignore", detached: true }).unref();
    console.log("\n  LUSH ARENA is ready: http://localhost:3000\n");
    process.exit(0);
  }
  if (!once) await new Promise((r) => setTimeout(r, 1500));
}
if (once) process.exit(1);
console.log("\n  The servers did not all start. Look for an error above.\n");
process.exit(1);
