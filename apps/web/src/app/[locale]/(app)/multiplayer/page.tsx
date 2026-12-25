import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Game } from "@lush/types";
import { Lobby } from "@/components/play/lobby";
import { PageHead } from "@/components/shell";
import { get } from "@/lib/server";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("rooms"))("title") }; }
export default async function MultiplayerPage({ searchParams }: { searchParams: Promise<{ game?: string }> }) {
  const [{ game }, t, list] = await Promise.all([searchParams, getTranslations("rooms"), get<{ items: Game[] }>("/games", { mode: "multiplayer", available: "1", size: "48" })]);
  return <><PageHead title={t("title")} lead={t("lead")} /><Lobby games={list.items} initial={game} /></>;
}
