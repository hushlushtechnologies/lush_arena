// Makes the accounts with the real command, then starts the API on the same data.
import { spawn, spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { dirname } from "node:path";
const { ONLINE_BOSS, ONLINE_ONE, ONLINE_TWO, ONLINE_DATA } = process.env;
const answers = [["demo_boss", ONLINE_BOSS], ["player_one", ONLINE_ONE], ["player_two", ONLINE_TWO]].flatMap(([name, pw]) => [name, "", "", pw, pw]);
const made = spawnSync(process.execPath, ["--import", "tsx", "src/setup/demo-accounts.ts"], { cwd: "apps/api", input: [...answers, "", "demo_boss", "", ""].join("\n"), encoding: "utf8" });
if (made.status !== 0) { console.error(made.stdout, made.stderr); process.exit(1); }
const api = spawn(process.execPath, ["--import", "tsx", "src/main.ts"], { cwd: "apps/api", stdio: "inherit" });
const end = () => { api.kill(); };
process.on("SIGTERM", end); process.on("SIGINT", end);
api.on("exit", (code) => { rmSync(dirname(ONLINE_DATA), { recursive: true, force: true }); process.exit(code ?? 0); });
