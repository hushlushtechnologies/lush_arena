import type { Game } from "@lush/types";
/** The parts of a game a cover needs, so long descriptions are not sent to the browser with every row. */
export type CoverGame = Pick<Game, "id" | "slug" | "name" | "artwork" | "category" | "alsoIn" | "modes" | "minPlayers" | "maxPlayers" | "playable" | "status" | "playingNow">;
export const toCover = ({ id, slug, name, artwork, category, alsoIn, modes, minPlayers, maxPlayers, playable, status, playingNow }: Game): CoverGame => ({ id, slug, name, artwork, category, alsoIn, modes, minPlayers, maxPlayers, playable, status, playingNow });
