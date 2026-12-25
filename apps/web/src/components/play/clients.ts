"use client";
import type { GameClient } from "@lush/game-sdk/client";
import { useEffect, useState } from "react";
/** Each game, and the Phaser engine behind three of them, loads only when someone opens it. */
const loaders: Record<string, () => Promise<{ default: GameClient }>> = {
  "xo-clash": () => import("@lush/xo-clash/client"), "memory-clash": () => import("@lush/memory-clash/client"), "reflex-battle": () => import("@lush/reflex-battle/client"),
  "tower-clash": () => import("@lush/tower-clash/client"), "basket-clash": () => import("@lush/basket-clash/client"), "block-battle": () => import("@lush/block-battle/client"),
};
export function useGameClient(id: string) {
  const [state, set] = useState<{ client: GameClient | null; failed: boolean }>({ client: null, failed: false });
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let on = true;
    set({ client: null, failed: false });
    const load = loaders[id];
    if (!load) { set({ client: null, failed: true }); return; }
    load().then((m) => on && set({ client: m.default, failed: false }), () => on && set({ client: null, failed: true }));
    return () => { on = false; };
  }, [id, attempt]);
  return { ...state, retry: () => retry((n) => n + 1) };
}
