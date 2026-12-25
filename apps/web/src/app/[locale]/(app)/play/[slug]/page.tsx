import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Difficulty } from "@lush/game-sdk";
import type { Game } from "@lush/types";
import { Button, Empty } from "@lush/ui";
import { ArrowLeft } from "lucide-react";
import { FavouriteButton } from "@/components/games";
import { Solo } from "@/components/play/solo";
import { Link } from "@/i18n/routing";
import { get } from "@/lib/server";

type P = { params: Promise<{ slug: string }>; searchParams: Promise<{ level?: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { game } = await get<{ game: Game }>(`/games/${(await params).slug}`); return { title: game.name, description: game.short }; }
export default async function PlayPage({ params, searchParams }: P) {
  const [{ slug }, { level }, t] = await Promise.all([params, searchParams, getTranslations("play")]);
  const { game } = await get<{ game: Game }>(`/games/${slug}`);
  const wanted = Number(level);
  const start = (wanted === 1 || wanted === 2 || wanted === 3 ? wanted : { easy: 1, medium: 2, hard: 3 }[game.difficulty]) as Difficulty;
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-4 flex items-center justify-between gap-3"><Button asChild variant="ghost" size="sm" className="-ms-3"><Link href={`/games/${game.slug}`}><ArrowLeft className="rtl:rotate-180" />{t("back", { name: game.name })}</Link></Button><FavouriteButton game={game} className="bg-transparent text-accent hover:bg-elevated" /></div>
      <h1 className="sr-only">{game.name}</h1>
      {game.playable ? <Solo game={game} level={start} /> : <Empty title={t("notOpen", { name: game.name })} action={<Button asChild size="sm"><Link href="/games?available=1">{t("seeOpen")}</Link></Button>}>{t("notOpenHint")}</Empty>}
      {game.playable && <p className="mt-4 text-center text-sm text-muted">{t(`controls.${game.id}` as never)}</p>}
    </div>
  );
}
