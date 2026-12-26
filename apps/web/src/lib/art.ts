import type { StaticImageData } from "next/image";
import airHockey from "@/art/cover-air-hockey-v1.webp";
import basketClash from "@/art/cover-basket-clash-v1.webp";
import blockBattle from "@/art/cover-block-battle-v1.webp";
import carromClash from "@/art/cover-carrom-clash-v1.webp";
import chessClash from "@/art/cover-chess-clash-v1.webp";
import connectClash from "@/art/cover-connect-clash-v1.webp";
import lushClash from "@/art/cover-lush-clash-v1.webp";
import lushEscape from "@/art/cover-lush-escape-v1.webp";
import lushHunt from "@/art/cover-lush-hunt-v1.webp";
import mathRush from "@/art/cover-math-rush-v1.webp";
import memoryClash from "@/art/cover-memory-clash-v1.webp";
import penaltyClash from "@/art/cover-penalty-clash-v1.webp";
import poolClash from "@/art/cover-pool-clash-v1.webp";
import reflexBattle from "@/art/cover-reflex-battle-v1.webp";
import survivalRun from "@/art/cover-survival-run-v1.webp";
import targetClash from "@/art/cover-target-clash-v1.webp";
import towerClash from "@/art/cover-tower-clash-v1.webp";
import wordWar from "@/art/cover-word-war-v1.webp";
import xoClash from "@/art/cover-xo-clash-v1.webp";
import all from "@/art/icon-all-v1.webp";
import arcade from "@/art/icon-arcade-v1.webp";
import brain from "@/art/icon-brain-v1.webp";
import classic from "@/art/icon-classic-v1.webp";
import multiplayer from "@/art/icon-multiplayer-v1.webp";
import originals from "@/art/icon-originals-v1.webp";
import practice from "@/art/icon-practice-v1.webp";
import puzzle from "@/art/icon-puzzle-v1.webp";
import racing from "@/art/icon-racing-v1.webp";
import sports from "@/art/icon-sports-v1.webp";

/**
 * The pictures are drawn at their final size, so they are served as they are, without a second compression.
 * Importing them gives each file a hashed address that browsers may keep forever.
 * Sources, sizes and licence: docs/asset-list.md.
 */
export const COVERS: Record<string, StaticImageData | undefined> = {
  "xo-clash": xoClash, "tower-clash": towerClash, "reflex-battle": reflexBattle, "basket-clash": basketClash, "block-battle": blockBattle, "memory-clash": memoryClash,
  "lush-hunt": lushHunt, "lush-escape": lushEscape, "chess-clash": chessClash, "pool-clash": poolClash, "penalty-clash": penaltyClash, "air-hockey": airHockey, "math-rush": mathRush,
  "lush-clash": lushClash, "target-clash": targetClash, "survival-run": survivalRun, "word-war": wordWar, "connect-clash": connectClash, "carrom-clash": carromClash,
};
export const CATEGORY_ICONS: Record<string, StaticImageData | undefined> = { all, originals, arcade, puzzle, brain, classic, sports, multiplayer, racing, practice };
/** Every game owns one colour. It fills the cover while the picture loads, and stands in for a new game whose cover isn't made yet. */
const WORLDS: Record<string, string> = {
  "xo-clash": "#0b3f9e", "tower-clash": "#c2410c", "reflex-battle": "#4c1d95", "basket-clash": "#9f1c12", "block-battle": "#0a6c8c", "memory-clash": "#07694a",
  "lush-hunt": "#0a4034", "lush-escape": "#1a2a66", "chess-clash": "#6d0f2f", "pool-clash": "#0b5c33", "penalty-clash": "#2f7a1b", "air-hockey": "#0f55b8", "math-rush": "#a30f5b",
  "lush-clash": "#7a1a86", "target-clash": "#a35400", "survival-run": "#4d6b0c", "word-war": "#3730a3", "connect-clash": "#a8243f", "carrom-clash": "#7a3e10",
};
export const worldOf = (artwork: string) => WORLDS[artwork] ?? "#2a2010";
