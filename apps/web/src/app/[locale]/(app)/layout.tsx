import type { ReactNode } from "react";
import type { Game } from "@lush/types";
import { Area } from "@/components/area";
import { Shell } from "@/components/shell";
import { hasLook } from "@/lib/art";
import { get, getMe } from "@/lib/server";
/** Visitors see the next Nexora Original in the sidebar. If the list can't be read, the sidebar simply has no promo. */
async function nextOriginal() {
  const list = await get<{ items: Game[] }>("/games", { category: "originals", size: "12" }).catch(() => null);
  const g = list?.items.find((x) => !x.playable && x.featured && hasLook(x.artwork));
  return g ? { slug: g.slug, name: g.name, artwork: g.artwork } : null;
}
export default async function AppLayout({ children }: { children: ReactNode }) { return <Area><Shell promo={(await getMe()) ? null : await nextOriginal()}>{children}</Shell></Area>; }
