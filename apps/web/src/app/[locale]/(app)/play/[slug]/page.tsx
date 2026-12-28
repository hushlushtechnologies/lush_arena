import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Difficulty } from "@lush/game-sdk";
import type { Game } from "@lush/types";
import { Button } from "@lush/ui";
import { BotState } from "@/components/bot";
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
  if (!game.playable) return <BotState pose="sleep" heading="h1" title={t("notOpen", { name: game.name })} action={<Button asChild size="sm"><Link href="/lobby/games?available=1">{t("seeOpen")}</Link></Button>}>{t("notOpenHint")}</BotState>;
  return <div className="mx-auto max-w-[1160px]"><Solo game={game} level={start} /><p className="mt-3 text-center text-sm text-muted max-md:px-3">{t(`controls.${game.id}` as never)}</p></div>;
}
