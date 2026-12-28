import type { Pair } from "./content";
/** Small sentences with numbers. Kept apart from the texts, so client parts can use them without loading every word of the website. */
export const isAr = (locale: string) => locale === "ar";
export const pick = (locale: string) => (p: Pair) => p[isAr(locale) ? 1 : 0];
export const countGames = (l: string, n: number) => !isAr(l) ? (n === 1 ? "1 game" : `${n} games`) : n === 0 ? "لا ألعاب" : n === 1 ? "لعبة واحدة" : n === 2 ? "لعبتان" : n < 11 ? `${n} ألعاب` : `${n} لعبة`;
export const openNow = (l: string, n: number) => !isAr(l) ? (n === 1 ? "1 game open now" : `${n} games open now`) : n === 1 ? "لعبة واحدة متاحة الآن" : n === 2 ? "لعبتان متاحتان الآن" : n < 11 ? `${n} ألعاب متاحة الآن` : `${n} لعبة متاحة الآن`;
export const players = (l: string, a: number, b: number) => !isAr(l) ? (a !== b ? `${a} to ${b} players` : a === 1 ? "1 player" : `${a} players`) : a !== b ? `من ${a} إلى ${b} لاعبين` : a === 1 ? "لاعب واحد" : a === 2 ? "لاعبان" : `${a} لاعبين`;
export const lasts = (l: string, s: number) => s < 120 ? (isAr(l) ? `${s} ثانية` : `${s} seconds`) : isAr(l) ? `${Math.round(s / 60)} دقائق` : `${Math.round(s / 60)} minutes`;
