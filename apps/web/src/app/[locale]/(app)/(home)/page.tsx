import { Badge, Button, cn } from "@lush/ui";
import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { cookies } from "next/headers";
import Image, { type StaticImageData } from "next/image";
import type { Category, Game, Me } from "@lush/types";
import eventsArt from "@/art/card-events-v1.webp";
import membershipArt from "@/art/card-membership-v1.webp";
import { CampaignArt } from "@/components/campaign-art";
import { CoverArt } from "@/components/cover";
import { FirstSteps } from "@/components/first-steps";
import { Lobby } from "@/components/lobby";
import { Sponsor } from "@/components/sponsor";
import { Ago } from "@/components/text";
import { Link } from "@/i18n/routing";
import { COVERS, worldOf } from "@/lib/art";
import { CAMPAIGNS, WELCOME } from "@/lib/campaigns";
import { toCover } from "@/lib/cover-game";
import { get, getMe } from "@/lib/server";
import { STEPS_COOKIE, type Step } from "@/lib/steps";

interface Banner { id: string; title: string; subtitle: string; ctaLabel: string; ctaLink: string; artwork: string; placement: string }
interface HomeData { games: Game[]; banners: Banner[]; announcements: { id: string; title: string; body: string; publishedAt: string }[]; plans: { id: string; name: string; monthly: string }[]; recent: string[] }
/** The banner that came with 0.1.0 talks about the board that used to be in the hero. Until someone edits it in the admin portal, the new welcome takes its place. */
const REPLACED = ["Play a round on this board, then pick your arena.", "العب جولة على هذه اللوحة ثم اختر ساحتك."];

function SideCard({ href, src, title, body, ground, focus }: { href: string; src: StaticImageData; title: string; body: string; ground: string; focus: string }) {
  return (
    <Link href={href} className="group relative block h-26 overflow-hidden rounded-xl text-white md:h-[131px] min-[100rem]:h-40" style={{ background: ground }}>
      <span className="absolute inset-0 transition-[scale] duration-250 group-hover:scale-105"><Image src={src} alt="" unoptimized loading="eager" className={cn("size-full object-cover md:object-[70%_50%] rtl:-scale-x-100", focus)} /></span>
      <span className="relative block max-w-27 p-3 md:max-w-44 md:p-4"><h2 className="text-sm font-bold leading-[1.15] md:max-w-34 md:text-[17px]">{title}</h2><span className="mt-1.5 block text-[12.5px] leading-[1.4] max-md:hidden">{body}</span></span>
    </Link>
  );
}
/** Only for a player's first two weeks, and only while something is left to do. */
async function firstSteps(me: Me | null, played: boolean, playHref: string): Promise<Step[] | null> {
  if (!me || Date.now() - new Date(me.createdAt).getTime() > 14 * 86_400_000 || (await cookies()).has(STEPS_COOKIE)) return null;
  const friends = await get<{ friends: unknown[] }>("/social/friends").then((r) => r.friends.length > 0, () => true);
  const steps: Step[] = [{ id: "play", href: playHref, done: played }, { id: "email", href: "/verify", done: me.emailVerified }, { id: "avatar", href: "/settings", done: me.avatar !== "crest-01" }, { id: "friend", href: "/friends", done: friends }];
  return steps.every((s) => s.done) ? null : steps;
}
export default async function HomePage() {
  const [t, c, locale, d, categories, me] = await Promise.all([getTranslations("home"), getTranslations("common"), getLocale(), get<HomeData>("/home"), get<Category[]>("/categories"), getMe()]);
  const open = d.games.filter((g) => g.playable);
  const hero = d.banners.find((b) => b.placement === "hero" && !REPLACED.some((x) => b.subtitle.endsWith(x)));
  // A banner from the admin portal brings its own picture when its artwork is a campaign.
  const scene = (hero && CAMPAIGNS[hero.artwork]) ?? WELCOME;
  const strips = d.banners.filter((b) => b.placement === "strip").slice(0, 2);
  // "Play now" goes straight into a game: the last one played, or the most popular one.
  const first = d.recent.map((id) => open.find((g) => g.id === id)).find(Boolean) ?? [...open].sort((a, b) => b.popularity - a.popularity)[0];
  const paid = d.plans.filter((p) => Number(p.monthly) > 0).sort((a, b) => Number(a.monthly) - Number(b.monthly));
  const steps = await firstSteps(me, d.recent.length > 0, first ? `/play/${first.slug}` : "/games");
  const panel = "rounded-xl bg-card p-5 shadow-[inset_0_0_0_1px_var(--tile-line)]";
  return (
    <div data-lobby className="grid grid-cols-[minmax(0,1fr)] gap-5 md:gap-6.5">
      <div className="grid gap-2 md:gap-3 wide:grid-cols-[minmax(0,1fr)_316px]">
        <section aria-labelledby="hero" className={cn("@container relative h-52 overflow-hidden rounded-xl md:h-[274px] min-[100rem]:h-[332px]", scene.bright ? "text-[#1a1002]" : "text-white")} style={{ background: scene.ground }}>
          <CampaignArt art={scene} shape="hero" locale={locale} />
          <div className="relative flex h-full max-w-[54%] flex-col items-start justify-center ps-4 md:max-w-[min(332px,100cqw-245px)] md:ps-8">
            <h1 id="hero" className={cn("font-bold leading-none tracking-[-.035em] rtl:leading-[1.2] rtl:tracking-normal", (hero?.title.length ?? 0) > 26 ? "text-[21px] md:text-[28px]" : "text-[24px] min-[23.7rem]:text-[27px] md:text-[38px] wide:max-xl:text-[28px]")}>{hero ? hero.title : <>{open.length === 6 ? t("welcomeSix") : t("welcome", { n: open.length })}<br />{t("welcomeFree")}</>}</h1>
            <p className="mb-3 mt-1.5 line-clamp-4 max-w-[150px] text-[13px] md:max-w-[230px] wide:max-w-[30ch] font-medium leading-[1.35] md:mb-4.5 md:mt-2.5 md:text-sm md:leading-normal">{hero ? hero.subtitle : t("welcomeBody")}</p>
            <Button asChild variant={scene.bright ? "onyx" : "primary"} className="h-10 px-5 md:h-11.5 md:px-6.5"><Link href={hero ? hero.ctaLink || "/games" : first ? `/play/${first.slug}` : "/games"}>{hero?.ctaLabel || t("play")}</Link></Button>
          </div>
        </section>
        <div className="grid grid-cols-2 gap-2 md:gap-3 wide:grid-cols-1">
          <SideCard href="/tournaments" src={eventsArt} title={t("events")} body={t("eventsBody")} ground="#4c1d95" focus="object-[36%_50%] min-[100rem]:object-[35%_50%]" />
          <SideCard href="/membership" src={membershipArt} title={t("membership")} body={paid[0] ? t("membershipBody", { plans: new Intl.ListFormat(locale, { type: "conjunction" }).format(paid.map((p) => p.name)), price: c("aed", { amount: Number(paid[0].monthly) }) }) : t("membershipFree")} ground="#0a4034" focus="object-[88%_50%]" />
        </div>
      </div>
      {steps && <FirstSteps steps={steps} />}
      <Lobby games={d.games.map(toCover)} categories={categories} />
      {strips.length > 0 && <div className="grid gap-2 md:gap-3 lg:grid-cols-2">{strips.map((b) => { const art = CAMPAIGNS[b.artwork]; return (
        <Link key={b.id} href={b.ctaLink || "/games"} className={cn("group relative flex min-h-36 items-center overflow-hidden rounded-xl md:min-h-40", art?.bright ? "text-[#1a1002]" : "text-white")} style={{ background: art?.ground ?? worldOf(b.artwork) }}>
          {art ? <CampaignArt art={art} shape="card" locale={locale} /> : COVERS[b.artwork] && <span aria-hidden className="absolute inset-y-0 end-0 w-[46%] [mask-image:linear-gradient(to_right,transparent_12%,#000_60%)] rtl:[mask-image:linear-gradient(to_left,transparent_12%,#000_60%)]"><CoverArt artwork={b.artwork} className="object-[50%_78%]" /></span>}
          <span className="relative block max-w-[60%] p-4 md:p-6"><h2 className="text-lg font-bold leading-[1.15] tracking-[-.01em] md:text-[22px] rtl:tracking-normal">{b.title}</h2><span className="mt-1.5 line-clamp-3 text-[13px] leading-[1.4] md:text-sm">{b.subtitle}</span>{b.ctaLabel && <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 group-hover:underline">{b.ctaLabel}<ArrowRight className="size-4 rtl:rotate-180" aria-hidden /></span>}</span>
        </Link>); })}</div>}
      <Sponsor placement="home" />
      <div className="grid gap-2 md:gap-3 lg:grid-cols-[1.4fr_1fr_1fr]">
        <section className={panel}><h2 className="text-base">{t("announcements")}</h2>{d.announcements.length === 0 ? <p className="mt-2 text-sm text-muted">{t("noAnnouncements")}</p> : <ul className="mt-2 divide-y">{d.announcements.map((a) => <li key={a.id} className="py-3 first:pt-0 last:pb-0"><p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-medium">{a.title}<Ago at={a.publishedAt} className="text-xs font-normal text-muted" /></p><p className="mt-0.5 text-sm text-muted">{a.body}</p></li>)}</ul>}</section>
        <section className={panel}><h2 className="text-base">{t("playWell")}</h2><p className="mt-2 text-sm text-muted">{t("playWellBody")}</p><div className="mt-4 flex flex-wrap gap-2"><Button asChild variant="secondary" size="sm"><Link href="/settings/play">{t("setLimit")}</Link></Button><Button asChild variant="ghost" size="sm"><Link href="/page/responsible-gaming">{t("learnMore")}</Link></Button></div></section>
        <section className={panel}><h2 className="text-base">{t("help")}</h2><p className="mt-2 text-sm text-muted">{t("helpBody")}</p><Button asChild variant="secondary" size="sm" className="mt-4"><Link href="/help">{t("openHelp")}</Link></Button></section>
      </div>
      {me?.isDemo && <p className="text-center text-xs text-muted"><Badge>{t("demo")}</Badge> {t("demoNote")}</p>}
    </div>
  );
}
