// node watch.mjs   Keeps one browser open and renders every job file that you put into queue/. Starting the ray tracer takes minutes and a picture takes seconds, so this is the quick way to try things.
// Files are done in the order of their names. A file named queue/stop ends it. After a reset of the graphics card it opens a new browser and tries that picture once more.
import { createRequire } from "node:module"; import { build } from "esbuild"; import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright"); for (const d of ["queue", "out"]) fs.mkdirSync(d, { recursive: true });
let b, p; const data = (f) => `data:image/${f.endsWith("webp") ? "webp" : "png"};base64,` + fs.readFileSync(f).toString("base64");
async function open() {
  await b?.close(); b = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--force_high_performance_gpu"] }); p = await b.newPage(); p.setDefaultTimeout(0);
  p.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 400))); p.on("console", (m) => m.type() === "error" && console.log("LOG", m.text().slice(0, 300))); await p.setContent("<body style='margin:0;background:#333'></body>");
}
const load = async () => { const js = (await build({ entryPoints: [process.argv[2] ?? process.env.ENTRY ?? "covers.js"], bundle: true, write: false, format: "iife", globalName: "ART", logLevel: "silent" })).outputFiles[0].text; const v = fs.statSync("cast.js").mtimeMs; await p.evaluate((v) => { if (globalThis.__v !== v) globalThis.__cast?.clear(); globalThis.__v = v; }, v); await p.addScriptTag({ content: js.replace(/^("use strict";\s*)?var ART = /, "$1globalThis.ART = ") }); };
async function draw(job, again = true) {
  try { const files = Object.fromEntries(Object.entries(job.files ?? {}).map(([k, v]) => [k, data(v)])), r = await p.evaluate((j) => ART.render(j), { ...job, files }); fs.writeFileSync(`out/${job.out}.png`, Buffer.from(r.url.split(",")[1], "base64")); return `${job.out} ${r.ms} ms`; }
  catch (e) { if (again && /graphics card|empty/.test(e.message)) { console.log(job.out, "starts again:", e.message.slice(0, 120)); await open(); await load(); return draw(job, false); } return `${job.out} FAILED ${e.message.slice(0, 600)}`; }
}
await open(); console.log("up");
while (!fs.existsSync("queue/stop")) {
  const f = fs.readdirSync("queue").filter((x) => x.endsWith(".json")).sort()[0]; if (!f) { await new Promise((r) => setTimeout(r, 400)); continue; }
  const log = []; try { await load(); for (const j of JSON.parse(fs.readFileSync(`queue/${f}`, "utf8"))) { log.push(await draw(j)); console.log(log.at(-1)); } } catch (e) { log.push("BUILD FAILED " + e.message.slice(0, 800)); console.log(log.at(-1)); }
  fs.rmSync(`queue/${f}`); fs.writeFileSync(`queue/${f.replace(".json", ".done")}`, log.join("\n"));
}
await b.close();
