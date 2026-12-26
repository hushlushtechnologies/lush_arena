/**
 * Cover titles fill the width of the cover, like a poster, in every language. The size is worked out from the width of
 * each letter, so the server already sends the right size and nothing jumps when the page loads.
 * Widths are in hundredths of the font size, measured in Space Grotesk 700 and IBM Plex Sans Arabic 700.
 */
const table = (letters: string, widths: number[]) => Object.fromEntries([...letters].map((c, i) => [c, widths[i]!]));
const LATIN = table("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-'!&.:", [63, 66, 64, 67, 55, 53, 66, 66, 26, 61, 63, 54, 88, 67, 68, 60, 68, 63, 61, 59, 67, 62, 90, 64, 62, 58, 65, 45, 59, 61, 64, 60, 62, 55, 60, 62, 43, 29, 30, 59, 30, 30]);
const ARABIC = table("ءآأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوىي", [46, 26, 26, 48, 24, 78, 24, 88, 46, 88, 88, 64, 64, 64, 51, 51, 30, 30, 114, 114, 131, 131, 76, 76, 65, 65, 94, 75, 80, 68, 62, 69, 46, 48, 78, 78]);
/** Arabic letters get narrower when they join, by at least a tenth in every title measured. */
const JOINED = 0.9;
const width = (word: string) => [...word.normalize("NFC").toUpperCase()].reduce((sum, c) => sum + (LATIN[c] ?? (ARABIC[c] !== undefined ? ARABIC[c] * JOINED : /\p{M}/u.test(c) ? 0 : c === " " || c === "\u00a0" ? 25 : 70)), 0);

/** Splits a name over at most two lines, as evenly as possible, and sizes each line in percent of the cover's width. */
export function coverTitle(name: string): { text: string; size: number }[] {
  const words = name.trim().split(/\s+/);
  let lines = words;
  if (words.length > 2) {
    const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
    lines = cuts.reduce((best, cut) => (Math.max(...cut.map(width)) < Math.max(...best.map(width)) ? cut : best));
  }
  const max = /[\u0600-\u06ff]/.test(name) ? 19 : 21;
  return lines.map((text) => ({ text, size: Math.round(Math.min(max, 8200 / Math.max(1, width(text))) * 10) / 10 }));
}
