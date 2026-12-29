// Makes every logo file of the product from the owner's drawing: node design/brand/build.mjs
// The shapes stay as drawn. Only the colours change, to the ones in packages/design-tokens/src/tokens.css.
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = resolve(HERE, "../.."), OUT = resolve(ROOT, "packages/ui/src/logo");
const VIOLET = [[0, "#0b0620"], [0.2, "#1c0a4a"], [0.34, "#3d0f98"], [0.47, "#6a1bf0"], [0.62, "#9a5bff"], [0.8, "#c9a8ff"], [0.92, "#ece5ff"], [1, "#ffffff"]];
const YELLOW = [[0, "#7a4d00"], [0.55, "#e09a00"], [0.7, "#ffc21a"], [0.86, "#ffe23f"], [0.93, "#fff1a0"], [1, "#fffbe0"]];
const INK = [[0, "#0a0616"], [0.2, "#150f26"], [0.35, "#2b2444"], [0.5, "#554d78"], [0.75, "#aaa3c8"], [1, "#f4f2ff"]];
/** The faces of the N and of the letters on dark pages: the same light and shade on pale metal. */
const PALE = [[0, "#ffffff"], [0.2, "#f7f5ff"], [0.32, "#e3dcff"], [0.5, "#c4b8f0"], [0.78, "#ffffff"], [1, "#ffffff"]];

const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const lab = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const hex = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return "#" + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => Math.round(255 * Math.min(1, Math.max(0, gam(Math.max(0, v))))).toString(16).padStart(2, "0")).join("");
};
const along = (ramp, at01) => {
  const x = Math.min(1, at01), i = Math.max(1, ramp.findIndex(([at]) => at >= x)), [p, from] = ramp[i - 1], [q, to] = ramp[i], k = Math.min(1, Math.max(0, (x - p) / (q - p))), A = lab(from), B = lab(to);
  return hex(A.map((v, n) => v + (B[n] - v) * k));
};

/** What each layer of the drawing is made of. */
const FACE = /^(N_|NEXORA|GAMING_letter)/, BUTTONS = /D_pad/;
const paint = (dark) => (colour, layer, base) => {
  const [L, a, b] = lab(colour), strong = Math.hypot(a, b) > (L > 0.8 ? 0.018 : 0.055); // the palest reds are highlights, not greys
  if (BUTTONS.test(layer) && L > 0.52) return along(YELLOW, L);
  if (dark && layer.startsWith("GAMING_letter")) return "#f4f2ff";
  if (dark && base) return along(VIOLET, 0.3 + 0.7 * L);
  if (dark && FACE.test(layer) && !strong) return along(PALE, L);
  if (strong) return along(VIOLET, dark ? 0.26 + 0.74 * L : L);
  return along(INK, dark ? 0.06 + L : L);
};

const browser = await chromium.launch({ channel: "msedge" }), page = await browser.newPage();
await page.setContent(readFileSync(resolve(HERE, "nexora-gaming-original.svg"), "utf8").replace(/<\?xml.*?\?>/, ""));
const shapes = await page.evaluate(() => {
  const link = (e) => (e.getAttribute("xlink:href") ?? e.getAttribute("href") ?? "").slice(1), hexOf = (c) => "#" + c.match(/[\d.]+/g).slice(0, 3).map((n) => Math.round(+n).toString(16).padStart(2, "0")).join("");
  const read = (id) => { let stops = [], at = {}, tag = ""; for (let e = document.getElementById(id); e; e = document.getElementById(link(e))) { tag ||= e.tagName; for (const n of ["x1", "y1", "x2", "y2", "cx", "cy", "r", "fx", "fy", "gradientUnits", "gradientTransform"]) if (e.hasAttribute(n)) at[n] ??= e.getAttribute(n); if (!stops.length) stops = [...e.querySelectorAll("stop")].map((s) => ({ at: s.getAttribute("offset"), c: hexOf(getComputedStyle(s).stopColor), o: +getComputedStyle(s).stopOpacity })); if (!link(e)) break; } return { tag, at, stops }; };
  return [...document.querySelectorAll("svg > g")].filter((g) => getComputedStyle(g).display !== "none").flatMap((g) => [...g.querySelectorAll("path")].map((p, i) => { const f = getComputedStyle(p).fill, id = f.match(/#([\w-]+)/)?.[1]; return { layer: g.id, d: p.getAttribute("d").replace(/\s+/g, " ").trim(), base: i === 0 && /^NEXORA/.test(g.id), fill: id ? read(id) : hexOf(f) }; }));
});
const count = (re) => shapes.filter((s) => re.test(s.layer)).length;
if (shapes.length !== 117 || !count(/^NEXORA_X/)) throw new Error(`Unexpected drawing: ${shapes.length} shapes`);

const MARK = /^(Orbit|N_|Gamepad)/, NAME = /^NEXORA/, GAMING = /^GAMING/;
let letter = 0;
/** One set of shapes in one set of colours, as SVG source. */
function draw(pick, dark, move = "") {
  const tint = paint(dark), defs = new Map(), key = String.fromCharCode(97 + letter++ % 26);
  const body = shapes.filter((s) => pick.test(s.layer)).map((s) => {
    const c = (x) => tint(x, s.layer, s.base);
    if (typeof s.fill === "string") return `<path fill="${c(s.fill)}" d="${s.d}"/>`;
    const g = `${s.fill.tag} ${Object.entries(s.fill.at).map(([k, v]) => `${k}="${v}"`).join(" ")}>${s.fill.stops.map((x) => `<stop offset="${x.at}" stop-color="${c(x.c)}"${x.o < 1 ? ` stop-opacity="${x.o}"` : ""}/>`).join("")}</${s.fill.tag}`;
    if (!defs.has(g)) defs.set(g, `${key}${defs.size.toString(36)}`);
    return `<path fill="url(#${defs.get(g)})" d="${s.d}"/>`;
  }).join("");
  return `<defs>${[...defs].map(([g, id]) => `<${g.replace(" ", ` id="${id}" `)}>`).join("")}</defs><g fill-rule="evenodd"${move && ` transform="${move}"`}>${body}</g>`;
}
/** App icon: the sign fills the tile and its ring runs over the edge, so the N is still an N at 16 px. */
const icon = (round, tile = "#150f26") => svg("0 0 512 512", `<clipPath id="c"><rect width="512" height="512" rx="${round}"/></clipPath><g clip-path="url(#c)"><rect width="512" height="512" fill="${tile}"/>${draw(MARK, true, "translate(-293 -30) scale(.8)")}</g>`);
const svg = (box, inside) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${inside}</svg>\n`;
/** Sign, then the name beside it: for bars. The name is as tall as the sign can carry. */
const wide = (dark) => svg("0 0 1532 334", draw(MARK, dark, "translate(-181 -91.5) scale(.698)") + draw(NAME, dark, "translate(604 -409) scale(.69)") + draw(/^GAMING_letter/, dark, "translate(188 -900) scale(1.28)"));

mkdirSync(OUT, { recursive: true });
const files = {};
for (const [tone, dark] of [["light", false], ["dark", true]]) {
  files[`mark-${tone}.svg`] = svg("255 125 894 486", draw(MARK, dark));
  files[`wide-${tone}.svg`] = wide(dark);
  files[`full-${tone}.svg`] = svg("50 125 1298 772", draw(/./, dark));
}
// The name alone, flat and pale, for the foot of the website. The X keeps its own tone because it lies over its neighbours.
files["name-ice.svg"] = svg("56 620 1286 196", ["N", "E", "O", "R", "A", "X"].map((l) => shapes.find((s) => s.base && s.layer.startsWith(`NEXORA_${l}_`))).map((s) => `<path fill-rule="evenodd" fill="${/_X_/.test(s.layer) ? "#cfd3f0" : "#e6e9f8"}" d="${s.d}"/>`).join(""));
for (const [name, text] of Object.entries(files)) { writeFileSync(resolve(OUT, name), text); console.log(name, `${(text.length / 1024).toFixed(1)} KB`); }
for (const app of ["web", "admin"]) writeFileSync(resolve(ROOT, `apps/${app}/src/app/icon.svg`), icon(116));

/** Pictures made from the drawings: the icon for a phone's home screen, and the picture that messengers show beside a link. */
const art = (name) => `data:image/webp;base64,${readFileSync(resolve(ROOT, "apps/web/public/art/v1", name)).toString("base64")}`, src = (text) => `data:image/svg+xml;base64,${Buffer.from(text).toString("base64")}`;
async function shoot(file, width, height, html, options = {}) {
  await page.setViewportSize({ width, height }); await page.setContent(`<body style="margin:0;overflow:hidden">${html}`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth)); await page.screenshot({ path: resolve(ROOT, file), ...options }); console.log(file);
}
await shoot("apps/web/src/app/apple-icon.png", 180, 180, `<img width="180" height="180" style="display:block" src="${src(icon(0))}">`);
await shoot("apps/web/src/app/opengraph-image.jpg", 1200, 630, `<div style="position:relative;width:1200px;height:630px;overflow:hidden;background:linear-gradient(#f3f4fd,#d8d2ff)">
<div style="position:absolute;right:-150px;top:-170px;width:820px;height:820px;border-radius:50%;background:#6a1bf0"></div><div style="position:absolute;right:-60px;bottom:-330px;width:620px;height:620px;border-radius:50%;background:#ffe23f"></div>
<img src="${art("f-raiden-1100.webp")}" style="position:absolute;right:16px;top:40px;height:760px"><img src="${art("f-nova-1100.webp")}" style="position:absolute;right:408px;top:112px;height:700px">
<img src="${src(files["full-light.svg"])}" style="position:absolute;left:44px;top:146px;width:500px"></div>`, { type: "jpeg", quality: 86 });
await browser.close();
