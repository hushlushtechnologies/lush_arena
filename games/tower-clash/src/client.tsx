"use client";
import { send, sound, useKeys, type GameClient, type ViewProps } from "@lush/game-sdk/client";
import { INK, Phaser, PhaserHost, popText, type Frame } from "@lush/game-sdk/phaser";
import { BLOCK_H, BLOCK_W, REACH, towerClash, type TowerState } from "./logic";

const W = 480, H = 600, GROUND = 540, CX = W / 2;
/** The two storeys of the cover: dark walls with lit windows, and pale walls with amber ones. */
const WALL = [{ body: 0x5c1a10, window: 0xffe9a8 }, { body: 0xf7e7cf, window: 0xe9a13b }] as const;
function View({ runner, t, live, reducedMotion }: ViewProps<TowerState>) {
  useKeys(live, (k, repeat) => { if (k !== " " && k !== "Enter" && k !== "ArrowDown") return false; if (!repeat) send(runner); return true; });
  const build = (scene: Phaser.Scene): Frame => {
    const sky = scene.add.graphics();
    const g = scene.add.graphics();
    const label = scene.add.text(CX, 18, "", { fontFamily: '"Inter Variable", sans-serif', fontSize: "14px", fontStyle: "600", color: "#ffffff", resolution: 2 }).setOrigin(0.5, 0);
    scene.input.on("pointerdown", () => send(runner));
    // Skyline drawn once, then shifted as the tower grows.
    const rng = new Phaser.Math.RandomDataGenerator(["lush-skyline"]);
    for (let x = -10; x < W; ) {
      const w = rng.between(26, 58), h = rng.between(50, 210);
      sky.fillStyle(INK.black, 0.16).fillRect(x, GROUND - h, w, h + BLOCK_H);
      for (let y = GROUND - h + 12; y < GROUND - 8; y += 16) for (let c = x + 7; c < x + w - 9; c += 11) if (rng.frac() > 0.55) sky.fillStyle(0xffd9a0, 0.28).fillRect(c, y, 5, 7);
      if (h > 160) sky.fillStyle(INK.black, 0.16).fillRect(x + w / 2 - 1, GROUND - h - 34, 3, 34);
      x += w + rng.between(2, 12);
    }
    let cam = 0, seen = 0, topple = 0;
    const slab = (x: number, y: number, i: number, angle = 0) => {
      g.save(); g.translateCanvas(x, y); g.rotateCanvas(angle);
      const base = i === 0, wall = WALL[i % 2 ? 0 : 1]!;
      g.fillStyle(base ? 0x3a120b : wall.body).fillRect(-BLOCK_W / 2, 0, BLOCK_W, BLOCK_H - 1);
      g.fillStyle(INK.gold).fillRect(-BLOCK_W / 2 - 1, 0, BLOCK_W + 2, 5);
      g.fillStyle(INK.champagne).fillRect(-BLOCK_W / 2 - 1, 0, BLOCK_W + 2, 2);
      g.fillStyle(INK.black, 0.22).fillRect(-BLOCK_W / 2, BLOCK_H - 6, BLOCK_W, 5);
      if (!base) for (let c = 0; c < 6; c++) g.fillStyle(wall.window).fillRect(-BLOCK_W / 2 + 9 + c * 14.4, 11, 9, 12);
      g.restore();
    };
    return (dt, now) => {
      const s = runner.state;
      const top = s.xs.length - 1;
      const target = Math.max(0, (top - 7) * BLOCK_H);
      cam += (target - cam) * (reducedMotion ? 1 : Math.min(1, dt / 160));
      sky.y = cam * 0.25;
      g.clear();
      g.fillStyle(INK.black, 0.32).fillRect(0, GROUND + BLOCK_H + cam, W, H);
      const sway = reducedMotion ? 0 : (1 - s.stability) * Math.sin(now / 260) * 0.9;
      if (s.toppledAt !== null) topple += dt / 1000;
      s.xs.forEach((x, i) => {
        const y = GROUND - i * BLOCK_H + cam;
        if (y > H + 40) return;
        const falls = s.toppledAt !== null && i >= s.toppledAt;
        const dir = Math.sign((s.xs[top] ?? 0) - (s.xs[Math.max(0, (s.toppledAt ?? 1) - 1)] ?? 0)) || 1;
        const k = falls ? topple : 0;
        slab(CX + x + sway * i * 0.5 + dir * k * (40 + (i - (s.toppledAt ?? 0)) * 46), y + k * k * 620, i, dir * k * 1.6);
      });
      if (s.toppledAt === null) {
        const topY = GROUND - (top + 1) * BLOCK_H + cam;
        const hang = Math.max(64, topY - 170);
        const x = CX + (s.falling ? s.falling.x : s.craneX);
        g.lineStyle(4, 0x5c1a10).lineBetween(CX - REACH - 40, 48, CX + REACH + 40, 48);
        g.lineStyle(2, INK.ivory).lineBetween(CX + s.craneX, 48, CX + s.craneX, s.falling ? 58 : hang);
        g.fillStyle(INK.champagne).fillRect(CX + s.craneX - 12, 43, 24, 10);
        slab(x, s.falling ? hang + (topY - hang) * Math.pow(s.falling.t / 9, 2) : hang, top + 1);
        g.lineStyle(1.5, INK.white, 0.3).lineBetween(CX + s.xs[top]! - BLOCK_W / 2, topY + BLOCK_H, CX + s.xs[top]! - BLOCK_W / 2, topY).lineBetween(CX + s.xs[top]! + BLOCK_W / 2, topY + BLOCK_H, CX + s.xs[top]! + BLOCK_W / 2, topY);
      }
      // Stability gauge: a level with a marker, so the state reads without colour.
      g.fillStyle(INK.black, 0.4).fillRect(W - 28, 88, 14, 164);
      g.fillStyle(s.stability < 0.3 ? 0xffb4ab : INK.champagne).fillRect(W - 26, 90 + 160 * (1 - s.stability), 10, 160 * s.stability);
      if (s.stability < 0.3) g.lineStyle(3, INK.white).strokeRect(W - 29, 87, 16, 166);
      label.setText(`${t("tower.stability")} ${Math.round(s.stability * 100)}%   ·   ${t("tower.lost")} ${s.lost}/3`);
      if (s.last && s.last.at !== seen) {
        seen = s.last.at;
        const y = GROUND - top * BLOCK_H + cam;
        popText(scene, CX + (s.xs[top] ?? 0), y - 16, t(`tower.${s.last.kind}`), s.last.kind === "lost" ? "#ffffff" : "#ffe08a", reducedMotion);
        sound.play(s.last.kind === "perfect" ? "good" : s.last.kind === "lost" ? "bad" : "tap");
      }
    };
  };
  return <PhaserHost width={W} height={H} build={build} label={t("tower.board")} className="mx-auto w-[min(100%,calc(var(--play,70dvh)*0.8))] cursor-pointer" />;
}
const client: GameClient<TowerState> = { logic: towerClash, View, canvas: true, hud: (s) => [{ key: "floors", value: s.xs.length - 1 }, { key: "perfects", value: s.perfects }], secondsLeft: (s) => Math.ceil(s.ticksLeft / 60) };
export default client;
