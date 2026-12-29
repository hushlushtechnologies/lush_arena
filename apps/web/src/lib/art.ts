/**
 * The pictures of the website and the player area. They live in public/art/v1 and browsers may keep them forever,
 * so a changed picture goes into a new folder (v2) and never replaces an old file.
 * Sources, sizes and licence: docs/asset-list.md.
 */
export const ART = "/art/v1/";
export type Who = "lux" | "raiden" | "nova" | "blaze" | "pixel" | "nitro";
export type World = "world" | "hunt" | "escape" | "clash";
interface Look { /** Toy of the game, or its world for a Nexora Original. */ pic: string; /** Colour of its tile. */ c: string; /** The tile is dark, so words on it are white. */ dark?: true; /** Only Nexora Originals have a world and a hero. */ who?: Who }
const LOOKS: Record<string, Look | undefined> = {
  "xo-clash": { pic: "xo", c: "#ffdf3a" }, "memory-clash": { pic: "memory", c: "#8fe3fb" }, "reflex-battle": { pic: "reflex", c: "#5b17d6", dark: true }, "tower-clash": { pic: "tower", c: "#d9cfff" },
  "basket-clash": { pic: "basket", c: "#2a1a63", dark: true }, "block-battle": { pic: "block", c: "#ffc3da" }, "air-hockey": { pic: "hockey", c: "#ffdf3a" }, "target-clash": { pic: "target", c: "#ffc9a8" },
  "penalty-clash": { pic: "penalty", c: "#a5ec86" }, "survival-run": { pic: "run", c: "#2a1a63", dark: true }, "math-rush": { pic: "math", c: "#c9d0f5" }, "word-war": { pic: "word", c: "#8fe3fb" },
  "connect-clash": { pic: "connect", c: "#ffc3da" }, "pool-clash": { pic: "pool", c: "#a5ec86" }, "carrom-clash": { pic: "carrom", c: "#ff9a5c" }, "chess-clash": { pic: "chess", c: "#d9cfff" },
  "lush-hunt": { pic: "hunt", c: "#ffd257", who: "raiden" }, "lush-escape": { pic: "escape", c: "#6a35f5", dark: true, who: "nova" }, "lush-clash": { pic: "clash", c: "#ff7a62", who: "blaze" },
};
/** A game that has no picture yet shows the play sign. */
export const lookOf = (artwork: string): Look => LOOKS[artwork] ?? { pic: "play", c: "#d9cfff" };
export const hasLook = (artwork: string) => Boolean(LOOKS[artwork]);
/** Toys of the categories in the lobby. */
export const CATEGORY_TOYS: Record<string, string | undefined> = { all: "pad", originals: "crown", arcade: "hockey", puzzle: "block", brain: "math", classic: "chess", sports: "basket", multiplayer: "versus", racing: "run", practice: "target" };
export const PLAN_TOYS = { free: "ticket", plus: "gem", elite: "crown" } as const;
/** Strong and pale colour of each character. */
export const TONE: Record<Who, [strong: string, pale: string]> = { lux: ["#7a22f2", "#ded4ff"], raiden: ["#ffcb1f", "#ffeaa3"], nova: ["#2f5bff", "#cdd9ff"], blaze: ["#ff5636", "#ffd0c2"], pixel: ["#c22bd0", "#f3cdf4"], nitro: ["#86d61a", "#dff5b4"] };
/** Width of each cut-out figure in its two sizes, 600 and 1100 pixels high. */
const WIDTH: Record<Who, [number, number]> = { raiden: [380, 697], nova: [215, 395], blaze: [277, 508], pixel: [229, 420], nitro: [276, 506], lux: [520, 953] };

/** Two sizes of one picture: the browser takes the one that fits the screen. */
export const two = (name: string, small: number, large: number, sizes: string) => ({ src: `${ART}${name}-${large}.webp`, srcSet: `${ART}${name}-${small}.webp ${small}w, ${ART}${name}-${large}.webp ${large}w`, sizes });
export const toyProps = (name: string, sizes: string) => ({ ...two(`i-${name}`, 220, 440, sizes), width: 440, height: 440, alt: "" });
export const headProps = (who: Who, sizes: string) => ({ ...two(`h-${who}`, 240, 480, sizes), width: 480, height: 480, alt: "" });
export const figureProps = (who: Who, sizes: string) => ({ src: `${ART}f-${who}-1100.webp`, srcSet: `${ART}f-${who}-600.webp ${WIDTH[who][0]}w, ${ART}f-${who}-1100.webp ${WIDTH[who][1]}w`, sizes, width: WIDTH[who][1], height: 1100, alt: "" });
export const wideProps = (world: World, sizes = "100vw") => ({ ...two(world === "world" ? "world" : `p-${world}`, 1120, 1920, sizes), width: 1920, height: 1080, alt: "" });
export const tallProps = (world: World, sizes: string) => ({ ...two(world === "world" ? "world-tall" : `pt-${world}`, 640, 1080, sizes), width: 1080, height: 1440, alt: "" });
/** Words and buttons on the colour of a game. Yellow buttons disappear on yellow and pink, so there the main button is black. */
export const onColour = (dark?: boolean) => dark ? { text: "text-white", play: { variant: "primary" as const, className: "" }, quiet: "bg-white/18 text-white hover:bg-white/30", tag: "bg-white/18 text-white" } : { text: "text-night", play: { variant: "solid" as const, className: "bg-night text-white hover:bg-violet" }, quiet: "bg-white/72 text-night hover:bg-white", tag: "bg-white/72 text-night" };
export const onGame = (artwork: string) => onColour(lookOf(artwork).dark);
