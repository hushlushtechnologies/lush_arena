import { cn } from "@lush/ui";
import type { CSSProperties } from "react";
import { figureProps, headProps, lookOf, tallProps, toyProps, wideProps, type Who, type World } from "@/lib/art";

/* The pictures already come in two finished sizes, so they need no image service. They are decoration: the words beside them say the same. */
/* eslint-disable @next/next/no-img-element */
interface Pic { sizes?: string; eager?: boolean; className?: string }
const rest = (eager?: boolean) => ({ draggable: false, loading: eager ? ("eager" as const) : ("lazy" as const) });
export const Toy = ({ name, sizes = "220px", eager, className }: Pic & { name: string }) => <img {...toyProps(name, sizes)} {...rest(eager)} className={cn("h-auto w-full select-none drop-shadow-[0_12px_12px_#2a1a6330]", className)} />;
export const Head = ({ who, sizes = "96px", eager, className }: Pic & { who: Who }) => <img {...headProps(who, sizes)} {...rest(eager)} className={cn("h-auto w-full select-none", className)} />;
export const Figure3 = ({ who, sizes = "300px", eager, className }: Pic & { who: Who }) => <img {...figureProps(who, sizes)} {...rest(eager)} className={cn("w-auto max-w-none select-none drop-shadow-[0_12px_14px_#150f2644]", className)} />;
/** The place where a Nexora Original happens. `first` is for the largest picture of a page. */
export const Place = ({ name, tall, sizes, first, eager, className }: Pic & { name: World; tall?: boolean; first?: boolean }) => <img {...(tall ? tallProps(name, sizes ?? "280px") : wideProps(name, sizes))} {...rest(eager || first)} fetchPriority={first ? "high" : undefined} className={cn("absolute inset-0 size-full select-none object-cover", className)} />;

export const groundOf = (artwork: string) => ({ "--c": lookOf(artwork).c }) as CSSProperties;
/** The picture of a game, filling its box: the toy on its colour, or the world and the hero of a Nexora Original. */
export function CoverArt({ artwork, eager, sizes = "(max-width: 700px) 30vw, 200px", className }: Pic & { artwork: string }) {
  const l = lookOf(artwork);
  return (
    <span aria-hidden className={cn("tile-ground absolute inset-0 grid place-items-center overflow-hidden", className)} style={groundOf(artwork)}>
      {l.who ? <><Place name={l.pic as World} tall eager={eager} sizes={sizes} /><Figure3 who={l.who} eager={eager} sizes={sizes} className="absolute bottom-0 left-1/2 h-[94%] -translate-x-1/2" /></> : <Toy name={l.pic} eager={eager} sizes={sizes} className="w-[78%]" />}
    </span>
  );
}
/**
 * A wide scene for one game: its colour or its world, with the toy or the hero at the end side.
 * On phones the picture stands above the words, so the box keeps its upper part free (about 13rem).
 */
export function Scene({ artwork, className }: { artwork: string; className?: string }) {
  const l = lookOf(artwork);
  return (
    <span aria-hidden className={cn("scene-ground absolute inset-0 -z-10 overflow-hidden", className)} style={groundOf(artwork)}>
      {l.who ? <><span className="absolute inset-x-0 top-0 h-72 [mask-image:linear-gradient(#000_62%,transparent)] md:start-auto md:end-0 md:h-full md:w-[74%] md:[mask-image:linear-gradient(to_right,transparent,#000_46%)] md:rtl:[mask-image:linear-gradient(to_left,transparent,#000_46%)]"><Place name={l.pic as World} first sizes="(max-width: 700px) 130vw, 900px" /></span><Figure3 who={l.who} eager sizes="(max-width: 700px) 150px, 280px" className="absolute end-1/2 top-3 h-64 translate-x-1/2 md:end-[14%] md:top-[7%] md:h-[124%] md:translate-x-0 rtl:-translate-x-1/2 md:rtl:translate-x-0" /></>
        : <Toy name={l.pic} eager sizes="(max-width: 700px) 210px, 400px" className="absolute end-1/2 top-5 w-50 translate-x-1/2 md:end-[5%] md:top-1/2 md:h-[82%] md:w-auto md:-translate-y-1/2 md:translate-x-0 rtl:-translate-x-1/2 md:rtl:translate-x-0" />}
    </span>
  );
}
