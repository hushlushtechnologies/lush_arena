// Lists every translation key the player app calls, with its arguments. Used to check the message files.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) ? [p] : []; });
export function usedKeys(root = ".") {
  const out = new Map();
  const add = (k, args) => { const s = out.get(k) ?? new Set(); args.forEach((a) => s.add(a)); out.set(k, s); };
  for (const file of walk(join(root, "apps/web/src"))) {
    const src = readFileSync(file, "utf8");
    // Split into top-level functions so the same variable name can mean a different namespace.
    for (const part of src.split(/\n(?=(?:export )?(?:default )?(?:async )?(?:function|const) )/)) {
      const ns = {};
      for (const m of part.matchAll(/(?:const|let)\s+(\w+)\s*=\s*(?:await\s+)?(?:useTranslations|getTranslations)\("([\w.]+)"\)/g)) ns[m[1]] = m[2];
      for (const m of part.matchAll(/const \[([^=]*?)\] = await Promise\.all\(\[([\s\S]*?)\]\);/g)) {
        const names = m[1].replace(/\{[^}]*\}/g, "_").split(",").map((s) => s.trim());
        let depth = 0, cur = "", items = [];
        for (const c of m[2]) { if ("([{<".includes(c)) depth++; if (")]}>".includes(c)) depth--; if (c === "," && depth === 0) { items.push(cur); cur = ""; } else cur += c; }
        items.push(cur);
        items.forEach((it, i) => { const n = it.match(/getTranslations\("([\w.]+)"\)/); if (n && names[i]) ns[names[i]] = n[1]; });
      }
      for (const m of part.matchAll(/\(await getTranslations\("([\w.]+)"\)\)\("([\w.]+)"/g)) add(`${m[1]}.${m[2]}`, []);
      for (const [v, n] of Object.entries(ns)) {
        for (const m of part.matchAll(new RegExp(`(?<![\\w.])${v}(?:\\.rich)?\\(\\s*(["\`])([^"\`]+)\\1(?:\\s*,\\s*\\{([^}]*))?`, "g")))
          add(`${n}.${m[2]}`, [...(m[3] ?? "").matchAll(/(?:^|,)\s*(\w+)(?=\s*[:,]|\s*$)/g)].map((x) => x[1]));
        for (const m of part.matchAll(new RegExp(`(?<![\\w.])${v}\\(([^"\`)(]*\\?[^)]*)\\)`, "g"))) for (const k of m[1].matchAll(/"([a-z][\w.]+)"/g)) add(`${n}.${k[1]}`, []);
      }
    }
  }
  return out;
}
if (process.argv[1]?.endsWith("i18n-keys.mjs")) {
  const g = {};
  for (const [k, a] of [...usedKeys()].sort()) { const i = k.indexOf("."); (g[k.slice(0, i)] ??= []).push(k.slice(i + 1) + (a.size ? `(${[...a]})` : "")); }
  for (const [n, k] of Object.entries(g)) console.log(`${n}: ${k.join(" ")}\n`);
}
