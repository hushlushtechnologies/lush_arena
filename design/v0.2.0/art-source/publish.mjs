// node publish.mjs <rendersDir>
// Turns the finished 2D renders into the files the site and the campaigns use, and reports a failure if one is empty or over its limit.
import { createRequire } from "node:module"; import fs from "node:fs"; import { fileURLToPath } from "node:url";
const ROOT = fileURLToPath(new URL("../../../", import.meta.url)), sharp = createRequire(ROOT + "package.json")("sharp"), src = process.argv[2] ?? "out";
const COVER = { clash: "lush-clash", target: "target-clash", survival: "survival-run", word: "word-war", connect: "connect-clash", carrom: "carrom-clash" };
const SITE = ROOT + "apps/web/src/art/", BOT = ROOT + "design/v0.2.0/previews/bot/", SOCIAL = ROOT + "design/v0.2.0/social/"; for (const d of [BOT, SOCIAL]) fs.mkdirSync(d, { recursive: true });
// [name of the render, folder and name of the file, limit in KB, how it is saved]
const RULES = [
  [/^pop-(\w+)$/, (m) => COVER[m[1]] && `${SITE}cover-${COVER[m[1]]}-v1.webp`, 45, (s) => s.webp({ quality: 80, effort: 6 })],
  [/^bot-(\w+)$/, (m) => `${SITE}bot-${m[1]}-v1.webp`, 40, (s) => s.webp({ quality: 78, alphaQuality: 80, effort: 6 })],
  [/^(hero|card|phone)-(.+?)(-ar)?$/, (m) => `${SITE}campaign-${m[2]}-${m[1]}${m[3] ?? ""}-v1.webp`, (m) => ({ hero: 160, card: 60, phone: 60 })[m[1]], (s) => s.webp({ quality: 82, effort: 6 })],
  [/^pass-(\w+)$/, (m) => `${SITE}card-plan-${m[1]}-v1.webp`, 24, (s) => s.webp({ quality: 80, alphaQuality: 84, effort: 6 })],
  [/^(view|face|ball)-(\w+)$/, (m) => `${BOT}${m[0]}.webp`, 40, (s) => s.webp({ quality: 84, alphaQuality: 90, effort: 6 })],
  [/^(link|square|story)-(.+)$/, (m) => `${SOCIAL}${m[2]}-${m[1]}.jpg`, 900, (s) => s.flatten({ background: "#000" }).jpeg({ quality: 90, chromaSubsampling: "4:4:4", mozjpeg: true })],
];
let total = 0, n = 0, over = 0;
for (const f of fs.readdirSync(src).filter((x) => x.endsWith(".png"))) for (const [re, to, limit, save] of RULES) { const m = re.exec(f.slice(0, -4)), out = m && to(m); if (!out) continue; const s = sharp(`${src}/${f}`), a = (await s.stats()).channels[3], cutout = /^(pass|bot|view|face|ball)-/.test(f);
  if (a && (cutout ? a.max < 255 : a.min < 255)) { over++; console.log("EMPTY OR SEE-THROUGH", f); break; } if (!cutout) s.removeAlpha(); const r = await save(s).toFile(out), kb = r.size / 1024, max = typeof limit === "function" ? limit(m) : limit; n++; total += kb; if (kb > max) { over++; console.log("TOO BIG", out, kb.toFixed(0), "KB, limit", max); } console.log(`${out.slice(ROOT.length)}  ${r.width}×${r.height}  ${kb.toFixed(1)} KB`); break; }
console.log(n, "files,", total.toFixed(0), "KB"); process.exitCode = over ? 1 : 0;
