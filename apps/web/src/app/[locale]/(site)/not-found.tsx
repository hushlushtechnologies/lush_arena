import { words } from "@/components/site/sections";
import { Link } from "@/i18n/routing";
import { ART } from "@/lib/art";
import { W } from "@/lib/site/content";
export default async function SiteNotFound() {
  const { t } = await words();
  // eslint-disable-next-line @next/next/no-img-element
  return <main id="main" className="stop"><img src={`${ART}lux-search.webp`} width={440} height={390} alt="" loading="lazy" /><h1>{t(W.lost)}</h1><Link className="btn" href="/games">{t(W.allGames)}</Link></main>;
}
