// The three programs of Nexora Gaming: are they up, and if so open them.
//   (nothing)   wait for all three, then open the website and the admin portal. Used by start.cmd.
//   --once      look one time only. Used by start.cmd to see whether it already runs.
//   --status    print one line for each program, open nothing (npm run status)
import { spawn } from "node:child_process";
const has = (f) => process.argv.includes(f);
const once = has("--once"), status = has("--status");
const PARTS = [["API", "http://localhost:4000/content/status"], ["Website", "http://localhost:3000/"], ["Player area", "http://localhost:3000/lobby"], ["Admin portal", "http://localhost:3001/login"]];
const up = async (url) => { try { return (await fetch(url, { signal: AbortSignal.timeout(once ? 4_000 : 30_000) })).ok; } catch { return false; } };
const look = () => Promise.all(PARTS.map(([, url]) => up(url)));

if (status) {
  const now = await look();
  console.log(`\n${PARTS.map(([name, url], i) => `  ${now[i] ? "running    " : "not running"}  ${name.padEnd(13)} ${url}`).join("\n")}\n`);
  process.exit(now.every(Boolean) ? 0 : 1);
}
for (let i = 0; i < (once ? 1 : 120); i++) {
  if ((await look()).every(Boolean)) {
    if (!has("--check") && !process.env.LUSH_NO_OPEN) for (const u of ["http://localhost:3000", "http://localhost:3001"]) spawn("cmd", ["/c", "start", "", u], { stdio: "ignore", detached: true }).unref();
    console.log("\n  Nexora Gaming is ready.\n  Website http://localhost:3000   Admin portal http://localhost:3001\n");
    process.exit(0);
  }
  if (!once) await new Promise((r) => setTimeout(r, 1500));
}
if (once) process.exit(1);
console.log("\n  The programs did not all start. Look for an error above.\n");
process.exit(1);
