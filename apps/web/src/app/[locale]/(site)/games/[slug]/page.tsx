import type { Game } from "@lush/types";
import type { Metadata } from "next";
import { Turner } from "@/components/site/characters";
import { Effects } from "@/components/site/effects";
import { Fig, Ground, I3, paint, Tile } from "@/components/site/parts";
import { Facts, playHref, screenOf, words } from "@/components/site/sections";
import { Link } from "@/i18n/routing";
import { lookOf, TONE, type World } from "@/lib/art";
import { get, getMe } from "@/lib/server";
import { hostOf, PEOPLE, W } from "@/lib/site/content";
import { catalogue, slim } from "@/lib/site/data";

type Props = { params: Promise<{ slug: string }> };
const read = (slug: string) => get<{ game: Game }>(`/games/${encodeURIComponent(slug)}`);
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { game } = await read((await params).slug); return { title: game.name, description: game.description }; }
/** The introduction of one game. A visitor can read everything and practise; playing for points needs an account. */
export default async function GameIntro({ params }: Props) {
  const { slug } = await params, [w, me, { game }, all] = await Promise.all([words(), getMe(), read(slug), catalogue()]), { t } = w;
  const g = slim(game), look = lookOf(g.art), p = PEOPLE.find((x) => x.id === hostOf(g.art))!, screen = screenOf(g.art);
  const score = (x: typeof g) => x.cats.filter((c) => c !== "multiplayer" && g.cats.includes(c)).length * 2 + (x.who === p.id ? 1 : 0) + (x.live ? 1.5 : 0), near = all.map(slim).filter((x) => x.slug !== g.slug).sort((a, b) => score(b) - score(a)).slice(0, 5);
  const rules = game.instructions.split("\n").filter(Boolean), modes = game.modes.filter((m): m is "solo" | "multiplayer" => m === "solo" || m === "multiplayer");
  return (
    <main id="main" className="g" style={paint({ "--c": look.c, "--t": TONE[p.id][0], "--p": TONE[p.id][1] })}>
      <section className={`top${look.who ? " own" : ""}${look.dark ? " dark" : ""}`} id="top"><div className="bg">{look.who && <Ground name={look.pic as World} first />}</div>{!look.who && <div className="toy"><I3 name={look.pic} sizes="(max-width: 800px) 80vw, 46vw" eager /></div>}<Fig who={p.id} sizes="(max-width: 800px) 50vw, 30vw" className="star" eager />
        <div className="text"><h1>{g.name}</h1><p className="big">{g.short}</p><Facts game={g} w={w} />{g.live ? <><p className="go"><Link className="btn" href={playHref(g.slug, Boolean(me))}>{t(W.play)}</Link>{!me && modes.includes("solo") && <Link className="more" href={`/play/${g.slug}`}>{t(W.guest)}</Link>}</p>{!me && <p className="fine">{t(W.signFirst)}</p>}</> : <p className="fine">{t(W.notBuilt)}</p>}</div></section>
      <section className="story"><div className="wrap"><div><h2>{t(W.story)}</h2><p className="big">{game.description}</p><p className="fine">{t(W.keyArt)}</p></div><div><h2>{t(W.modes)}</h2><ul>{modes.map((m) => <li key={m}>{t(W[m])}</li>)}</ul><p>{t(W.fair)}</p><dl>{g.live && <><dt>{t(W.level)}</dt><dd>{t(W[game.difficulty])}</dd></>}<dt>{t(W.devices)}</dt><dd>{t(W.devicesText)}</dd></dl></div></div></section>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {g.live && screen && <section className="shots"><div className="wrap"><img src={screen} width={1160} height={804} alt={g.name} loading="lazy" /><div><h2>{t(W.shots)}</h2><p>{t(W.shotsNote)}</p></div></div></section>}
      {rules.length > 0 && <section className="rules"><div className="wrap"><h2>{t(W.rulesTitle)}</h2><ol>{rules.map((r) => <li key={r}>{r}</li>)}</ol></div></section>}
      <section className="host"><div className="in"><Turner id={p.id} wire label={`${t(W.turn)}: ${t(p.name)}`} alt={`${t(p.name)}, ${t(p.role)}`} /><div><h2>{t(W.host)}</h2><h3>{t(p.name)}</h3><blockquote>{t(p.line)}</blockquote><p>{t(p.bio)}</p></div></div></section>
      {near.length > 0 && <section className="near"><div className="wrap"><h2>{t(W.related)}</h2><div className="grid" data-row>{near.map((x) => <Tile key={x.slug} game={x} open={t(W.open)} soon={t(W.soon)} sizes="(max-width: 700px) 44vw, 240px" />)}</div><Link className="btn ghost line" href="/games">{t(W.allGames)}</Link></div></section>}
      <Effects />
    </main>
  );
}
