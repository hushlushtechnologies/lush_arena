import "server-only";
import type { Game } from "@lush/types";
import { cache } from "react";
import { lookOf } from "@/lib/art";
import { get } from "@/lib/server";
import { hostOf } from "./content";
import type { Who } from "@/lib/art";

/** What the website needs to know about a game. Client parts receive this and nothing else. */
export interface SiteGame { slug: string; art: string; name: string; short: string; live: boolean; own: boolean; cats: string[]; min: number; max: number; seconds: number; who: Who }
export interface SitePlan { id: "free" | "plus" | "elite"; name: string; tagline: string; monthly: number; annual: number; features: string[] }
export const slim = (g: Game): SiteGame => ({ slug: g.slug, art: g.artwork, name: g.name, short: g.short, live: g.playable, own: g.original, cats: [g.category, ...g.alsoIn, ...(g.original && lookOf(g.artwork).who && g.category === "originals" && g.artwork !== "lush-clash" ? ["adventure"] : []), ...(g.maxPlayers > 1 ? ["multiplayer"] : [])], min: g.minPlayers, max: g.maxPlayers, seconds: g.durationSeconds, who: hostOf(g.artwork) });
/** The catalogue as the admin portal keeps it. The website still opens when it cannot be read; the parts with games then say so. */
export const catalogue = cache(async () => { try { return (await get<{ items: Game[] }>("/games", { size: "60" })).items; } catch { return []; } });
export const plans = cache(async () => { try { return await get<SitePlan[]>("/plans"); } catch { return []; } });
export const questions = cache(async () => { try { return await get<{ id: string; question: string; answer: string }[]>("/content/faqs"); } catch { return []; } });
