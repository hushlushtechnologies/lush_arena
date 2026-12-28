import type { Who, World } from "./art";
/** One banner scene, put together from a world and its people, or from toys on a colour. The side where the text goes stays calm. */
export interface Campaign { ground: string; /** The ground is dark, so the text is white. */ dark?: true; world?: World; /** The first one stands in front and is the only one on phones. */ who?: Who[]; toys?: string[] }
export const WELCOME: Campaign = { ground: "#d3ccff", world: "world", who: ["lux", "raiden", "nova"] };
/** The keys are what an administrator types as "Artwork key" of a banner. */
export const CAMPAIGNS: Record<string, Campaign | undefined> = {
  arena: WELCOME,
  "lush-hunt": { ground: "#ffd257", world: "hunt", who: ["raiden"] },
  "lush-escape": { ground: "#5a28e0", dark: true, world: "escape", who: ["nova"] },
  "lush-clash": { ground: "#ff8a70", world: "clash", who: ["blaze"] },
  membership: { ground: "#2a1a63", dark: true, toys: ["crown", "gem", "ticket"] },
  "new-games": { ground: "#6a1bf0", dark: true, toys: ["hockey", "chess", "target"] },
};
