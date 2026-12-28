/** Links in banners and messages name a game by its public address. Inside the player area they open the same game there. */
export const inLobby = (href: string | null | undefined, otherwise = "/lobby/games") => (!href ? otherwise : href === "/" ? "/lobby" : href.replace(/^\/games(?=[/?]|$)/, "/lobby/games"));
/** Only same-site paths are accepted, so a crafted link cannot send someone elsewhere after sign-in. */
export const safeNext = (v: string | null | undefined) => (v && /^\/(?![/\\])/.test(v) ? v : "/");
/** Adds the page to come back to, when there is one. */
export const withNext = (href: string, next: string | null | undefined) => { const to = safeNext(next); return to === "/" ? href : `${href}?next=${encodeURIComponent(to)}`; };
