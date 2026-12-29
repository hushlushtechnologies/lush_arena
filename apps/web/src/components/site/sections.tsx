import type { Game } from "@lush/types";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { ART, lookOf, PLAN_TOYS, TONE, two, type Who, type World } from "@/lib/art";
import { CATEGORIES, FEATS, hostOf, MOODS, PEOPLE, QUESTIONS, QUESTIONS_SPARE, STEPS, W, type Person } from "@/lib/site/content";
import { slim, type SiteGame, type SitePlan } from "@/lib/site/data";
import { isAr, lasts, openNow, pick, players } from "@/lib/site/words";
import { AskLux } from "./ask-lux";
import { Characters, type SitePerson } from "./characters";
import { Library } from "./library";
import { Badge, Big, colourOf, Fig, Ground, I3, Icon, paint, Tile } from "./parts";

export const words = async () => { const locale = await getLocale(), t = pick(locale); return { locale, ar: isAr(locale), t }; };
type Words = Awaited<ReturnType<typeof words>>;
const tile = ({ t }: Words) => ({ open: t(W.open), soon: t(W.soon) });
/** Playing for points needs an account, so signed out the way leads through the sign-in page and then to the game. Practising needs none. */
export const playHref = (slug: string, signedIn: boolean) => (signedIn ? `/lobby/games/${slug}` : `/login?next=${encodeURIComponent(`/lobby/games/${slug}`)}`);
export const Facts = ({ game: g, w }: { game: SiteGame; w: Words }) => <p className="facts"><span><Icon name="people" />{players(w.locale, g.min, g.max)}</span><span><Icon name="clock" />{lasts(w.locale, g.seconds)}</span><Badge live={g.live} {...tile(w)} /></p>;
export const Main = ({ w, signedIn, ghost }: { w: Words; signedIn: boolean; ghost?: boolean }) => signedIn
  ? <><Link className="btn" href="/lobby">{w.t(W.enter)}</Link>{ghost && <Link className="btn ghost" href="/games">{w.t(W.explore)}</Link>}</>
  : <><Link className="btn" href="/register">{w.t(W.join)}</Link>{ghost && <Link className="btn ghost" href="/login">{w.t(W.signIn)}</Link>}</>;

/* Place of everybody in the wide world (x, feet, height in %) and in the tall one */
const TEAM: [Who, ...number[]][] = [["nitro", 19.5, 85, 36, 19, 76.5, 16], ["nova", 30, 90, 41, 33, 79, 17.5], ["lux", 41, 92, 27, 36, 90, 12], ["raiden", 61, 92.5, 42, 61, 92.5, 20.5], ["pixel", 72, 89, 39, 67, 78, 16.5], ["blaze", 82, 84, 37, 82, 75.5, 16]];
/* eslint-disable @next/next/no-img-element */
export function Gate({ w, open, signedIn }: { w: Words; open: number; signedIn: boolean }) {
  const { t, ar } = w;
  return (
    <>
      <section className="gate" id="top"><div className="stage"><div className="frame">
        <div className="world"><Ground name="world" first /><ul className="team">{TEAM.map(([id, x, y, h, X, Y, H]) => <li key={id} style={paint({ "--x": `${x}%`, "--y": `${y}%`, "--h": `${h}%`, "--tx": `${X}%`, "--ty": `${Y}%`, "--th": `${H}%` })}><Fig who={id} sizes="(max-aspect-ratio: 11/10) 24vw, 22vw" /><a href="#characters" data-who={id}>{t(PEOPLE.find((p) => p.id === id)!.name)}</a></li>)}</ul></div>
        <div className="haze" /><p className="arrive">{t(W.team)}</p><div className="light" /></div>
        <div className="open"><h1>{ar ? <><span className="l0"><span>ادخل</span></span> <span className="l1"><span>عالم</span></span> <span className="l2"><span><b>اللعب.</b></span></span></> : <><span className="l0"><span>Enter a</span></span> <span className="l1"><span><i>World</i> of</span></span> <span className="l2"><span><b>Play.</b></span></span></>}</h1><p>{t(W.lead)}</p><div className="go"><Main w={w} signedIn={signedIn} ghost /></div></div>
        {open > 0 && <a className="tab" href="#today"><I3 name="xo" sizes="52px" className="" eager /><I3 name="basket" sizes="52px" className="" eager /><I3 name="reflex" sizes="52px" className="" eager /><span>{openNow(w.locale, open)}</span></a>}<p className="hint" aria-hidden>{t(W.hint)}</p></div></section>
      <div className="cast" aria-hidden><img className="hero" {...two("hero", 760, 1200, "(max-aspect-ratio: 11/10) 126vw, 66vw")} width={1200} height={1425} alt="" fetchPriority="high" /></div>
    </>
  );
}
export function Guide({ w, games }: { w: Words; games: SiteGame[] }) {
  const { t, ar } = w, lux = PEOPLE.find((p) => p.id === "lux")!;
  return <section className="meet"><AskLux games={games} hello={t(lux.line)} moods={MOODS.map((m) => ({ id: m.id, label: t(m.t), say: t(m.say), pick: m.pick, pose: { quick: "run", brain: "think" }[m.id] ?? m.pose, words: m.words }))} heading={<h2><Big text={t(W.ask)} line={ar ? undefined : "mood"} violet={ar ? "لعبه" : "play"} /></h2>}
    words={{ tag: t(W.askShort), type: t(W.type), send: t(W.send), rules: t(W.rules), none: t(W.none), found: t(W.found), name: t(lux.name), ...tile(w) }} /></section>;
}
export function Today({ w, games, signedIn }: { w: Words; games: Game[]; signedIn: boolean }) {
  const { t, ar } = w, list = games.filter((g) => g.playable).slice(0, 6);
  return <section className="today" id="today"><div className="wrap"><h2><Big text={t(W.featured)} violet={ar ? "اليوم" : "today"} /></h2>
    {list.length === 0 ? <p className="big">{t(W.away)}</p> : <div className="row" data-row>{list.map((g) => <article key={g.id} className="play" style={colourOf({ art: g.artwork })}><I3 name={lookOf(g.artwork).who ? "play" : lookOf(g.artwork).pic} sizes="(max-width: 700px) 40vw, 230px" /><h3>{g.name}</h3><p>{g.short}</p><small>{g.categoryName}</small><div><Link className="btn mini" href={playHref(g.slug, signedIn)} aria-label={`${t(W.play)}: ${g.name}`}>{t(W.play)}</Link><Link className="more" href={`/games/${g.slug}`} aria-label={`${t(W.more)}: ${g.name}`}>{t(W.more)}</Link></div></article>)}</div>}</div></section>;
}
export function Originals({ w, games }: { w: Words; games: Game[] }) {
  const { t, ar } = w, own = games.filter((g) => g.original && lookOf(g.artwork).who); if (!own.length) return null;
  return <section className="own" id="originals"><div className="wrap head-row"><h2><Big text={t(W.originals)} line={ar ? undefined : "Nexora"} violet={ar ? "الأصلية" : "Originals"} /></h2><p>{t(own.some((g) => g.playable) ? W.originalsLead : W.originalsDev)}</p></div>
    {own.map((g, n) => <article key={g.id} className={`panel n${n % 3}`} style={colourOf({ art: g.artwork })}><div className="in"><div className="bg"><Ground name={lookOf(g.artwork).pic as World} /></div><Fig who={lookOf(g.artwork).who!} sizes="(max-width: 900px) 70vw, 34vw" className="star" /><div className="text"><h3>{g.name}</h3><p className="big">{g.short}</p><p>{g.description}</p><Facts game={slim(g)} w={w} /><Link className="btn" href={`/games/${g.slug}`}>{t(W.meet)}</Link></div></div></article>)}</section>;
}
const person = ({ t }: Words, p: Person, games: SiteGame[]): SitePerson => ({ id: p.id, name: t(p.name), role: t(p.role), line: t(p.line), bio: t(p.bio), skills: p.skills.map(t), games: games.filter((g) => hostOf(g.art) === p.id) });
export function Who3D({ w, games, page }: { w: Words; games: SiteGame[]; page?: boolean }) {
  const { t, ar } = w, title = <Big text={t(W.characters)} violet={ar ? "الشخصيات" : "characters"} />;
  return <section className="who" id="characters"><div className="wrap">{page ? <h1 className="as-h2">{title}</h1> : <h2>{title}</h2>}</div><Characters latin={!ar} people={PEOPLE.map((p) => person(w, p, games))} words={{ characters: t(W.characters), abilities: t(W.abilities), hosts: t(W.hosts), turn: t(W.turn), wave: t(W.wave), walk: t(W.walk), cheer: t(W.cheer) }} /></section>;
}
export function Team({ w }: { w: Words }) {
  const { t } = w;
  return <section className="roll"><div className="wrap"><h2>{t(W.teamTitle)}</h2><ul data-row>{PEOPLE.map((p) => <li key={p.id} style={paint({ "--c": TONE[p.id][0], "--p": TONE[p.id][1] })}><span className="pic"><Fig who={p.id} sizes="(max-width: 700px) 50vw, 300px" /></span><h3>{t(p.name)}</h3><p className="role">{t(p.role)}</p><p>{t(p.bio)}</p></li>)}</ul></div></section>;
}
export function Games({ w, games, page }: { w: Words; games: SiteGame[]; page?: boolean }) {
  const { t, ar } = w, title = <Big text={t(W.library)} line={ar ? undefined : "game"} violet={ar ? "الألعاب" : "library"} />;
  return <section className="library" id="games"><div className="wrap">{games.length ? <Library games={games} cats={CATEGORIES.map((c) => ({ id: c.id, name: t(c.name) }))} title={page ? <h1 className="as-h2">{title}</h1> : <h2>{title}</h2>} words={{ search: t(W.search), library: t(W.library), empty: t(W.empty), ...tile(w) }} /> : <>{page ? <h1 className="as-h2">{title}</h1> : <h2>{title}</h2>}<p className="big">{t(W.away)}</p></>}</div></section>;
}
export function How({ w }: { w: Words }) {
  const { t, ar } = w;
  return <section className="how" id="how"><div className="wrap"><h2><Big text={t(W.how)} line={ar ? undefined : "How"} violet={ar ? "تلعب" : "works"} /></h2><ol data-row>{STEPS.map((s) => <li key={s.toy}><I3 name={s.toy} sizes="(max-width: 700px) 36vw, 220px" /><h3>{t(s.title)}</h3><p>{t(s.text)}</p></li>)}</ol></div></section>;
}
export function Versus({ w, signedIn }: { w: Words; signedIn: boolean }) {
  const { t, ar } = w;
  return <section className="versus"><div className="band"><Fig who="blaze" sizes="(max-width: 900px) 40vw, 26vw" className="l" /><div className="mid"><h2><Big text={t(W.multi)} line={ar ? undefined : "Better"} violet={ar ? "أجمل" : "rival"} /></h2><p>{t(W.multiLead)}</p><ul className="feats">{FEATS.map((f) => <li key={f[0]}><Icon name="check" />{t(f)}</li>)}</ul><Main w={w} signedIn={signedIn} /></div><Fig who="nitro" sizes="(max-width: 900px) 40vw, 26vw" className="r" /></div></section>;
}
export function Plans({ w, plans }: { w: Words; plans: SitePlan[] }) {
  const { t } = w; if (!plans.length) return null;
  return <section className="plans" id="membership"><div className="wrap"><div className="head-row"><h2>{t(W.plans)}</h2><p>{t(W.plansLead)}</p></div><div className="plan-row" data-row>{plans.map((p) => <article key={p.id} className={`plan plan-${p.id}`}><I3 name={PLAN_TOYS[p.id] ?? "ticket"} sizes="150px" /><h3>{p.name}</h3><p className="tagline">{p.tagline}</p><p className="price">{p.monthly ? <><b>{t(W.aed).replace("{n}", String(p.monthly))}</b> <span>{t(W.month)}</span></> : <b>{t(W.free)}</b>}</p><ul>{p.features.map((f) => <li key={f}><Icon name="check" />{f}</li>)}</ul><Link className={`btn ${p.id === "plus" ? "" : "ghost"}`} href="/membership">{t(W.choose).replace("{p}", p.name)}</Link></article>)}</div><p className="fine">{t(W.sandbox)}</p></div></section>;
}
export function Next({ w, games }: { w: Words; games: SiteGame[] }) {
  const { t, ar } = w, list = games.filter((g) => !g.live && !g.own); if (!list.length) return null;
  return <section className="next"><div className="wrap"><h2><Big text={t(W.upcoming)} violet={ar ? "الطريق" : "way"} /></h2></div><ul className="rail" tabIndex={0} aria-label={t(W.upcoming)}>{list.map((g) => <li key={g.slug}><Tile game={g} {...tile(w)} /></li>)}</ul></section>;
}
export function About({ w, games, faqs, page }: { w: Words; games: SiteGame[]; faqs: { id: string; question: string; answer: string }[]; page?: boolean }) {
  const { t, ar } = w, open = new Intl.ListFormat(w.locale, { type: "conjunction" }).format(games.filter((g) => g.live).map((g) => g.name)), title = <Big text={t(W.about)} line={ar ? undefined : "Nexora"} violet={ar ? "Nexora Gaming" : "Gaming"} />;
  const ours = [...QUESTIONS, ...(faqs.length ? [] : QUESTIONS_SPARE)].filter((x) => open || !x.a[0].includes("{games}")).map((x) => ({ id: x.q[0], question: t(x.q), answer: t(x.a).replace("{games}", open) }));
  return <section className="about" id="about"><div className="wrap"><div>{page ? <h1 className="as-h2">{title}</h1> : <h2>{title}</h2>}<p className="big">{t(W.aboutText)}</p>{page && <><h3>{t(W.help)}</h3><p>{t(W.helpLead)}</p><Link className="btn ghost line" href="/help">{t(W.help)}</Link></>}</div><div><h2>{t(W.faq)}</h2>{[...ours, ...faqs].map((f) => <details key={f.id}><summary>{f.question}</summary><p>{f.answer}</p></details>)}</div></div></section>;
}
const CREW: Who[] = ["nitro", "nova", "raiden", "lux", "pixel", "blaze"];
export function Last({ w, signedIn }: { w: Words; signedIn: boolean }) {
  const { t, ar } = w;
  return <section className="last"><div className="box"><div className="bg"><Ground name="world" /></div><h2><Big text={t(W.last)} line={ar ? undefined : "Adventure"} violet={ar ? "هنا." : "Here."} /></h2><Main w={w} signedIn={signedIn} /><div className="crew">{CREW.map((id) => <Fig key={id} who={id} sizes="(max-width: 700px) 30vw, 18vw" className={id} />)}</div></div></section>;
}
/** Games with a real picture of a round, made by playing them (public/art/v1/screens). A fixed list, because an online host may not have the picture folder on its server. */
const SCREENS = new Set(["xo-clash", "memory-clash", "reflex-battle", "tower-clash", "basket-clash", "block-battle"]);
export const screenOf = (art: string) => (SCREENS.has(art) ? `${ART}screens/${art}.webp` : null);
