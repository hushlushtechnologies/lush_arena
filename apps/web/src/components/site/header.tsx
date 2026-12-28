"use client";
import { LogoMark } from "@lush/ui/brand";
import { useLocale } from "next-intl";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Link, usePathname } from "@/i18n/routing";
import { isHeld, setHeld, watchHold } from "@/lib/site/still";
import { Icon } from "./parts";

export interface HeaderWords { skip: string; menu: string; close: string; signIn: string; join: string; joinShort: string; enter: string; hold: string; go: string }
const Mark = () => <Link className="logo" href="/" dir="ltr" aria-label="LUSH ARENA"><LogoMark className="mark" /><span>LUSH <b>ARENA</b></span></Link>;
/** The same page in the other language. next-intl remembers the choice. */
export function OtherLanguage() { const to = useLocale() === "ar" ? "en" : "ar", path = usePathname(); return <Link className="lang" href={path} locale={to} lang={to} hrefLang={to} scroll={false}>{to === "ar" ? "العربية" : "English"}</Link>; }
function HoldButton({ hold, go, wide }: { hold: string; go: string; wide?: boolean }) {
  const held = useSyncExternalStore(watchHold, isHeld, () => false), label = held ? go : hold;
  return <button type="button" className={wide ? "hold wide" : "hold"} aria-label={label} title={wide ? undefined : label} onClick={() => setHeld(!held)}><svg viewBox="0 0 20 20" aria-hidden><path d={held ? "M5 3.2v13.6c0 .8.9 1.300 1.600.8l10-6.800c.6-.4.6-1.200 0-1.600l-10-6.800C5.900 1.900 5 2.400 5 3.200z" : "M4 3h4v14H4zM12 3h4v14h-4z"} /></svg>{wide && label}</button>;
}
/** Signed out it offers signing in and joining. Signed in there is one way: into the Arena. */
export function Header({ signedIn, nav, words: w }: { signedIn: boolean; nav: { href: string; label: string }[]; words: HeaderWords }) {
  const drawer = useRef<HTMLDialogElement>(null), burger = useRef<HTMLButtonElement>(null), path = usePathname();
  useEffect(() => { const root = document.documentElement, f = () => root.classList.toggle("scrolled", scrollY > 30); f(); addEventListener("scroll", f, { passive: true }); return () => { removeEventListener("scroll", f); root.classList.remove("scrolled"); }; }, []);
  useEffect(() => { drawer.current?.close(); }, [path]);
  const links = nav.map((n) => <Link key={n.href} href={n.href} aria-current={n.href === path ? "page" : undefined}>{n.label}</Link>);
  return (
    <>
      <a className="skip" href="#main">{w.skip}</a>
      <header className="head"><div className="head-in"><Mark /><nav aria-label={w.menu}>{links}</nav><div className="head-end"><HoldButton hold={w.hold} go={w.go} /><OtherLanguage />
        {signedIn ? <Link className="btn small" href="/lobby">{w.enter}</Link> : <><Link className="sign" href="/login">{w.signIn}</Link><Link className="btn small join" href="/register">{w.joinShort}</Link></>}
        <button ref={burger} className="burger" type="button" aria-label={w.menu} aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}><Icon name="menu" /></button></div></div></header>
      <dialog ref={drawer} className="drawer" aria-label={w.menu} onClick={(e) => { if (e.target === drawer.current || (e.target as HTMLElement).closest("nav a")) drawer.current?.close(); }}>
        <div className="drawer-top"><Mark /><button className="x" type="button" autoFocus aria-label={w.close} onClick={() => drawer.current?.close()}><Icon name="close" /></button></div>
        <nav aria-label={w.menu}>{links}</nav>
        <div className="drawer-end">{signedIn ? <Link className="btn" href="/lobby">{w.enter}</Link> : <><Link className="btn" href="/register">{w.join}</Link><Link className="btn ghost" href="/login">{w.signIn}</Link></>}<div className="drawer-row"><HoldButton hold={w.hold} go={w.go} wide /><OtherLanguage /></div></div>
      </dialog>
    </>
  );
}
