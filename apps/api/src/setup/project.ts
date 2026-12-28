import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SetupError } from "../connection";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
/**
 * With --demo a setup command uses .env.demo and never opens .env, so the demo project and the real one cannot be
 * mixed up. Without it nothing changes. Call this before config.ts is loaded. Returns the other words of the command.
 */
export function chooseProject(demo = process.argv.includes("--demo")) {
  const rest = process.argv.slice(2).filter((x) => x !== "--demo");
  if (!demo || process.env.LUSH_DB === "memory" || process.env.LUSH_DB === "local") return rest; // these two stay on this computer. Any other value changes nothing, so it must not lead to .env either
  if (existsSync(resolve(ROOT, ".env.demo"))) process.env.LUSH_ENV_FILE = ".env.demo";
  else if (existsSync(resolve(ROOT, ".env"))) throw new SetupError("The file .env.demo is missing. The .env file on this computer belongs to your real project, and the demo has its own.\n  Copy .env.example to .env.demo and fill in the four Supabase lines of the demo project. Steps: docs/deployment.md");
  return rest; // an online host has neither file, its settings are already there
}
