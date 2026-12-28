"use client";
import { useLocale } from "next-intl";
import { useState } from "react";
import { flushSync } from "react-dom";
import type { SiteGame } from "@/lib/site/data";
import { calm } from "@/lib/site/still";
import { countGames } from "@/lib/site/words";
import { Icon, Tile } from "./parts";

/** All games with a search field and categories. Everything is on the page already, so filtering needs no request. */
export function Library({ games, cats, words: w, title }: { games: SiteGame[]; cats: { id: string; name: string }[]; words: { search: string; library: string; empty: string; open: string; soon: string }; title: React.ReactNode }) {
  const locale = useLocale(), [cat, setCat] = useState("all"), [q, setQ] = useState(""), s = q.trim().toLowerCase();
  const fits = (g: SiteGame) => (cat === "all" || g.cats.includes(cat)) && (!s || g.name.toLowerCase().includes(s) || g.slug.replaceAll("-", " ").includes(s));
  const n = games.filter(fits).length;
  const choose = (id: string) => { if (document.startViewTransition && !calm()) document.startViewTransition(() => flushSync(() => setCat(id))); else setCat(id); };
  return (
    <div className="lib"><div className="lib-side">{title}<div className="lib-bar"><label className="find"><Icon name="search" /><input type="search" placeholder={w.search} aria-label={w.search} autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="cats" role="group" aria-label={w.library}>{cats.map((c) => <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => choose(c.id)}>{c.name}</button>)}</div><output className="count" aria-live="polite">{countGames(locale, n)}</output></div></div>
      <div className="lib-main"><div className="grid">{games.map((g) => <Tile key={g.slug} game={g} open={w.open} soon={w.soon} hidden={!fits(g)} />)}</div>{n === 0 && <p className="none">{w.empty}</p>}</div></div>
  );
}
