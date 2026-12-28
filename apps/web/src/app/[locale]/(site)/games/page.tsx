import type { Metadata } from "next";
import { Effects } from "@/components/site/effects";
import { Games, Last, words } from "@/components/site/sections";
import { getMe } from "@/lib/server";
import { W } from "@/lib/site/content";
import { catalogue, slim } from "@/lib/site/data";
export async function generateMetadata(): Promise<Metadata> { return { title: (await words()).t(W.library) }; }
export default async function GamesPage() { const [w, me, all] = await Promise.all([words(), getMe(), catalogue()]); return <main id="main" className="sub"><Games w={w} games={all.map(slim)} page /><Last w={w} signedIn={Boolean(me)} /><Effects /></main>; }
