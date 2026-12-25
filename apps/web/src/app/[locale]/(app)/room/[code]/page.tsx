import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { Game } from "@lush/types";
import { Room } from "@/components/play/room";
import { get } from "@/lib/server";
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> { return { title: (await getTranslations("rooms"))("roomTitle", { code: (await params).code.toUpperCase() }), robots: { index: false } }; }
export default async function RoomPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ watch?: string }> }) {
  const [{ code }, { watch }, list] = await Promise.all([params, searchParams, get<{ items: Game[] }>("/games", { available: "1", size: "48" })]);
  return <Room code={code.toUpperCase()} watch={watch === "1"} games={list.items} />;
}
