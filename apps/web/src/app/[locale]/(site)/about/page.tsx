import type { Metadata } from "next";
import { Effects } from "@/components/site/effects";
import { About, How, Last, Versus, words } from "@/components/site/sections";
import { getMe } from "@/lib/server";
import { W } from "@/lib/site/content";
import { catalogue, questions, slim } from "@/lib/site/data";
export async function generateMetadata(): Promise<Metadata> { return { title: (await words()).t(W.about) }; }
export default async function AboutPage() { const [w, me, all, faqs] = await Promise.all([words(), getMe(), catalogue(), questions()]); return <main id="main" className="sub"><About w={w} games={all.map(slim)} faqs={faqs} page /><How w={w} /><Versus w={w} signedIn={Boolean(me)} /><Last w={w} signedIn={Boolean(me)} /><Effects /></main>; }
