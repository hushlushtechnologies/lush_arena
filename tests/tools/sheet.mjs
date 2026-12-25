// Tiles screenshots side by side: node tests/tools/sheet.mjs out.png <tileWidth> <maxHeight> a.png b.png ...
import sharp from "sharp";
const [out, w, max, ...files] = process.argv.slice(2);
const tiles = await Promise.all(files.map(async (f) => { const b = await sharp(f).resize({ width: +w }).toBuffer({ resolveWithObject: true }); const h = Math.min(b.info.height, +max); return { h, input: await sharp(b.data).extract({ left: 0, top: 0, width: +w, height: h }).toBuffer() }; }));
const gap = 12;
await sharp({ create: { width: tiles.length * (+w + gap) - gap, height: Math.max(...tiles.map((t) => t.h)), channels: 3, background: "#e23bd0" } }).composite(tiles.map((t, i) => ({ input: t.input, left: i * (+w + gap), top: 0 }))).png().toFile(out);
