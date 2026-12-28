import "./site.css";
import "./more.css";
import { LogoMark } from "@lush/ui/brand";
import type { ReactNode } from "react";
import { Header, OtherLanguage } from "@/components/site/header";
import { words } from "@/components/site/sections";
import { Link } from "@/i18n/routing";
import { getMe } from "@/lib/server";
import { FOOT, NAV, W } from "@/lib/site/content";

/** The public website: everybody can read it. The player area starts at /lobby. */
export default async function SiteLayout({ children }: { children: ReactNode }) {
  const [{ t }, me] = await Promise.all([words(), getMe()]);
  return (
    <div className="site">
      <Header signedIn={Boolean(me)} nav={NAV.map((n) => ({ href: n.href, label: t(n.t) }))} words={{ skip: t(W.skip), menu: t(W.menu), close: t(W.close), signIn: t(W.signIn), join: t(W.join), joinShort: t(W.joinShort), enter: t(W.enter), hold: t(W.hold), go: t(W.go) }} />
      {children}
      <footer className="foot"><div className="wrap"><Link className="logo" href="/" dir="ltr" aria-label="LUSH ARENA"><LogoMark className="mark" /><span>LUSH <b>ARENA</b></span></Link><nav aria-label={t(W.about)}>{FOOT.map((f) => <Link key={f.href} href={f.href} prefetch={false}>{t(f.t)}</Link>)}</nav><OtherLanguage /><p>{t(W.freePlay)}</p><p>© {new Date().getFullYear()} Hush Lush Technologies</p></div></footer>
      <div className="word-frame" aria-hidden><p className="wordmark" dir="ltr">LUSH ARENA</p></div>
    </div>
  );
}
