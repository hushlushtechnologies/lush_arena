import type { CSSProperties, ReactNode } from "react";
import { Link } from "@/i18n/routing";
import { ART, figureProps, lookOf, toyProps, two, type Who, type World } from "@/lib/art";
import type { SiteGame } from "@/lib/site/data";

/* The pictures come in two finished sizes and need no image service. Those without a text are decoration. */
/* eslint-disable @next/next/no-img-element */
export const paint = (vars: Record<string, string>) => vars as CSSProperties;
const when = (eager?: boolean) => ({ loading: eager ? undefined : ("lazy" as const) });
export const I3 = ({ name, sizes = "220px", className = "i3", eager }: { name: string; sizes?: string; className?: string; eager?: boolean }) => <img {...toyProps(name, sizes)} {...when(eager)} className={className} />;
export const Fig = ({ who, sizes, className, alt = "", eager }: { who: Who; sizes: string; className?: string; alt?: string; eager?: boolean }) => <img {...figureProps(who, sizes)} {...when(eager)} alt={alt} className={className} />;
export const Ground = ({ name, first }: { name: World; first?: boolean }) => {
  const tall = name === "world" ? "world-tall" : `pt-${name}`, wide = name === "world" ? "world" : `p-${name}`;
  return <picture><source media="(max-aspect-ratio: 11/10)" srcSet={`${ART}${tall}-640.webp 640w, ${ART}${tall}-1080.webp 1080w`} sizes="100vw" /><img {...two(wide, 1120, 1920, "100vw")} width={1920} height={1080} alt="" {...when(first)} fetchPriority={first ? "high" : undefined} /></picture>;
};
/** A heading in which one word is drawn as an outline and one is violet. Arabic letters are joined, so there only the colour changes. */
export function Big({ text, line, violet }: { text: string; line?: string; violet?: string }) {
  let out: ReactNode[] = [text];
  for (const [word, wrap] of [[line, (w: string) => <i key="i">{w}</i>], [violet, (w: string) => <b key="b">{w}</b>]] as const) if (word) out = out.flatMap((x): ReactNode[] => { if (typeof x !== "string" || !x.includes(word)) return [x]; const at = x.indexOf(word); return [x.slice(0, at), wrap(word), x.slice(at + word.length)]; });
  return <>{out}</>;
}
const PATHS = {
  menu: <path d="M4 8h16M4 16h11" />, close: <path d="M6 6l12 12M18 6 6 18" />, search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>, check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  people: <><circle cx="9" cy="8" r="3.4" /><path d="M3 20c.4-3.6 2.8-5.600 6-5.600s5.600 2 6 5.600M16 5.200a3.200 3.200 0 0 1 0 5.800M17.500 14.800c2 .7 3.300 2.400 3.500 5.200" /></>, clock: <><circle cx="12" cy="12" r="8.500" /><path d="M12 7v5.200l3.300 2" /></>,
};
export const Icon = ({ name }: { name: keyof typeof PATHS }) => <svg className="i" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{PATHS[name]}</svg>;
export const Badge = ({ live, open, soon }: { live: boolean; open: string; soon: string }) => <span className={`badge ${live ? "live" : "soon"}`}>{live ? open : soon}</span>;
export const colourOf = (g: { art: string }) => paint({ "--c": lookOf(g.art).c });
export function TilePicture({ game, sizes }: { game: SiteGame; sizes: string }) {
  const { pic, who } = lookOf(game.art);
  return who ? <><img {...two(`pt-${pic}`, 640, 1080, sizes)} width={1080} height={1440} alt="" loading="lazy" className="full" /><Fig who={who} sizes="200px" className="who-in" /></> : <I3 name={pic} sizes={sizes} />;
}
/** One game as a coloured tile that leads to its introduction. */
export const Tile = ({ game, open, soon, sizes = "(max-width: 700px) 40vw, 260px", hidden }: { game: SiteGame; open: string; soon: string; sizes?: string; hidden?: boolean }) => (
  <Link href={`/games/${game.slug}`} className={`card tile${lookOf(game.art).who ? " own" : ""}`} style={colourOf(game)} hidden={hidden} prefetch={false}>
    <span className="pic"><TilePicture game={game} sizes={sizes} /></span><span className="card-t"><strong>{game.name}</strong><small>{game.short}</small><Badge live={game.live} open={open} soon={soon} /></span>
  </Link>
);
