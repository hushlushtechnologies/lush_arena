// node run.mjs <entry.js> <outDir> <json jobs>
import { createRequire } from "node:module"; import { build } from "esbuild"; import { writeFileSync, mkdirSync } from "node:fs";
const { chromium } = createRequire(new URL("../../../package.json", import.meta.url))("playwright");
const [entry, out, jobs] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const js = (await build({ entryPoints: [entry], bundle: true, write: false, format: "iife", globalName: "ART", logLevel: "error" })).outputFiles[0].text;
const b = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--force_high_performance_gpu"] }); const p = await b.newPage(); p.setDefaultTimeout(0);
p.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 400))); p.on("console", (m) => m.type() === "error" && console.log("LOG", m.text().slice(0, 400)));
await p.setContent("<body style='margin:0;background:#333'></body>"); await p.addScriptTag({ content: js });
for (const j of JSON.parse(jobs.endsWith(".json") ? (await import("node:fs")).readFileSync(jobs, "utf8") : jobs)) { try { const r = await p.evaluate((j) => ART.render(j), j); writeFileSync(`${out}/${j.out}.png`, Buffer.from(r.url.split(",")[1], "base64")); console.log(j.out, r.ms + " ms"); } catch (e) { console.log(j.out, "FAILED", e.message.slice(0, 500)); } }
await b.close();
