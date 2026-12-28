import type { Metadata } from "next";
import { Effects } from "@/components/site/effects";
import { Last, Team, Who3D, words } from "@/components/site/sections";
import { getMe } from "@/lib/server";
import { W } from "@/lib/site/content";
import { catalogue, slim } from "@/lib/site/data";
export async function generateMetadata(): Promise<Metadata> { return { title: (await words()).t(W.characters) }; }
export default async function CharactersPage() { const [w, me, all] = await Promise.all([words(), getMe(), catalogue()]); return <main id="main" className="sub"><Who3D w={w} games={all.map(slim)} page /><Team w={w} /><Last w={w} signedIn={Boolean(me)} /><Effects /></main>; }
