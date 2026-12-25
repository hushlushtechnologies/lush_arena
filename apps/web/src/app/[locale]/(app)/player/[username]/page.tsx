import type { Metadata } from "next";
import { get } from "@/lib/server";
import { PlayerView, type PlayerData } from "@/components/player";
type P = { params: Promise<{ username: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = await get<PlayerData>(`/social/players/${encodeURIComponent((await params).username)}`); return { title: p.displayName, robots: { index: false } }; }
export default async function PlayerPage({ params }: P) { return <PlayerView data={await get<PlayerData>(`/social/players/${encodeURIComponent((await params).username)}`)} />; }
