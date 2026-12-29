// npm run live  Sends the committed work on this branch to GitHub and to main. Vercel builds both websites from main, Render the API.
import { execFileSync, spawnSync } from "node:child_process";
const git = (...a) => execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const stop = (...lines) => { console.error(`\n  ${lines.join("\n  ")}\n`); process.exit(1); };
const has = (older, newer) => spawnSync("git", ["merge-base", "--is-ancestor", older, newer]).status === 0;
const API = "https://nexora-gaming-api.onrender.com/content/status"; // the one address of the API that is open to everybody
/** What Render builds the API from, as in render.yaml. */
const SERVER = ["apps/api", "games", "packages", "supabase", "package.json", "package-lock.json"];

const branch = git("branch", "--show-current");
if (!branch) stop("You are not on a branch. Choose v0.2.0 at the bottom left of VS Code, then try again.");
const open = execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trimEnd();
if (open) stop("Some changes are not committed yet:", ...open.split("\n").slice(0, 12).map((l) => "  " + l.slice(3)), "", "In VS Code open Source Control, write a short message and press Commit. Then run this again.");
try { git("fetch", "origin"); } catch { stop("GitHub could not be reached. Check the internet connection and your GitHub sign-in in VS Code."); }
const known = (ref) => spawnSync("git", ["rev-parse", "--verify", "-q", ref]).status === 0;
for (const ref of [`origin/${branch}`, "origin/main"]) if (known(ref) && !has(ref, "HEAD")) stop(`GitHub has work in ${ref.slice(7)} that is not on this computer.`, "Nothing was sent. Get it first with:", `git pull origin ${ref.slice(7)}`);

const before = git("rev-parse", "origin/main"), now = git("rev-parse", "HEAD");
if (before === now && known(`origin/${branch}`) && git("rev-parse", `origin/${branch}`) === now) { console.log(`\n  Nothing to send. This computer, ${branch} and main on GitHub are all at ${now.slice(0, 7)}.\n`); process.exit(0); }
console.log("\n  Checking the code. A mistake found here would also stop the build on Vercel.\n");
if (spawnSync("npm run -s typecheck", { stdio: "inherit", shell: true }).status !== 0) stop("The check found a mistake, see above. Nothing was sent.");
if (branch !== "main") {
  if (known("refs/heads/main") && !has("refs/heads/main", "HEAD")) stop(`main on this computer has work that ${branch} does not have. Nothing was sent. Get it first with:`, "git merge main");
  git("fetch", "-q", ".", `${branch}:main`); // moves main forward, never back
}
const sent = spawnSync("git", ["push", "--atomic", "origin", ...new Set([branch, "main"])], { stdio: "inherit" }); // both or none
if (sent.status !== 0) stop("GitHub did not take it, see above. The live sites are unchanged.");
console.log(`\n  Sent. ${branch} and main on GitHub are at ${now.slice(0, 7)}. Vercel now builds both websites, which takes about two minutes.`);
if (git("diff", "--name-only", before, now, "--", ...SERVER)) {
  console.log("  The game server changed too. Render updates it now, and open matches end when it restarts. Waiting for it, you can also close this.");
  const version = async () => { try { return (await (await fetch(API, { signal: AbortSignal.timeout(60_000) })).json()).version; } catch { return null; } };
  const end = Date.now() + 10 * 60_000;
  let there = false;
  while (!(there = (v => Boolean(v) && now.startsWith(v))(await version())) && Date.now() < end) await new Promise((r) => setTimeout(r, 10_000));
  console.log(there ? `  The game server runs ${now.slice(0, 7)} now.` : "  The game server is not on the new version after 10 minutes. In Render open nexora-gaming-api, Deploys, and look at the newest one.");
}
console.log("");
