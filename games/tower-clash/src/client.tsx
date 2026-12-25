"use client";
import { send, sound, useKeys, type GameClient, type ViewProps } from "@lush/game-sdk/client";
import { INK, Phaser, PhaserHost, popText, type Frame } from "@lush/game-sdk/phaser";
import { BLOCK_H, BLOCK_W, REACH, towerClash, type TowerState } from "./logic";

const W = 480, H = 600, GROUND = 540, CX = W / 2;
function View({ runner, t, live, reducedMotion }: ViewProps<TowerState>) {
  useKeys(live, (k, repeat) => { if (k !== " " && k !== "Enter" && k !== "ArrowDown") return false; if (!repeat) send(runner); return true; });
  const build = (scene: Phaser.Scene): Frame => {
    const sky = scene.add.graphics();
    const g = scene.add.graphics();
    const label = scene.add.text(CX, 18, "", { fontFamily: '"Inter Variable", sans-serif', fontSize: "13px", color: "#F5D98B", resolution: 2 }).setOrigin(0.5, 0);
    scene.input.on("pointerdown", () => send(runner));
    // Skyline engraved once, then shifted as the tower grows.
    const rng = new Phaser.Math.RandomDataGenerator(["lush-skyline"]);
    for (let x = -10; x < W; ) {
      const w = rng.between(26, 58), h = rng.between(50, 210);
      sky.lineStyle(1, INK.gold, 0.16).strokeRect(x, GROUND - h, w, h);
      for (let y = GROUND - h + 10; y < GROUND - 8; y += 12) sky.lineStyle(1, INK.gold, 0.07).lineBetween(x + 5, y, x + w - 5, y);
      if (h > 160) sky.lineStyle(1, INK.gold, 0.2).lineBetween(x + w / 2, GROUND - h, x + w / 2, GROUND - h - 34);
      x += w + rng.between(2, 12);
    }
    let cam = 0, seen = 0, topple = 0;
    const slab = (x: number, y: number, i: number, angle = 0) => {
      g.save(); g.translateCanvas(x, y); g.rotateCanvas(angle);
      const base = i === 0;
      g.fillStyle(base ? INK.line : i % 2 ? INK.gold : 0xb98f2c).fillRect(-BLOCK_W / 2, 0, BLOCK_W, BLOCK_H - 1);
      g.fillStyle(INK.champagne, base ? 0.25 : 0.85).fillRect(-BLOCK_W / 2, 0, BLOCK_W, 3);
      g.fillStyle(INK.black, 0.22).fillRect(-BLOCK_W / 2, BLOCK_H - 6, BLOCK_W, 5);
      if (!base) for (let c = 0; c < 6; c++) g.fillStyle(INK.lacquer, 0.8).fillRect(-BLOCK_W / 2 + 9 + c * 14.4, 11, 9, 12);
      g.restore();
    };
    return (dt, now) => {
      const s = runner.state;
      const top = s.xs.length - 1;
      const target = Math.max(0, (top - 7) * BLOCK_H);
      cam += (target - cam) * (reducedMotion ? 1 : Math.min(1, dt / 160));
      sky.y = cam * 0.25;
      g.clear();
      g.lineStyle(1, INK.gold, 0.4).lineBetween(0, GROUND + BLOCK_H + cam, W, GROUND + BLOCK_H + cam);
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
        g.lineStyle(2, INK.champagne, 0.6).lineBetween(CX - REACH - 40, 48, CX + REACH + 40, 48);
        g.lineStyle(1, INK.champagne, 0.7).lineBetween(CX + s.craneX, 48, CX + s.craneX, s.falling ? 58 : hang);
        g.fillStyle(INK.champagne).fillRect(CX + s.craneX - 10, 44, 20, 8);
        slab(x, s.falling ? hang + (topY - hang) * Math.pow(s.falling.t / 9, 2) : hang, top + 1);
        g.lineStyle(1, INK.champagne, 0.16).lineBetween(CX + s.xs[top]! - BLOCK_W / 2, topY + BLOCK_H, CX + s.xs[top]! - BLOCK_W / 2, topY).lineBetween(CX + s.xs[top]! + BLOCK_W / 2, topY + BLOCK_H, CX + s.xs[top]! + BLOCK_W / 2, topY);
      }
      // Stability gauge: a level with a marker, so the state reads without colour.
      g.lineStyle(1, INK.gold, 0.5).strokeRect(W - 26, 90, 10, 160);
      g.fillStyle(s.stability < 0.3 ? INK.bad : INK.gold).fillRect(W - 25, 91 + 158 * (1 - s.stability), 8, 158 * s.stability);
      label.setText(`${t("tower.stability")} ${Math.round(s.stability * 100)}%   ·   ${t("tower.lost")} ${s.lost}/3`);
      if (s.last && s.last.at !== seen) {
        seen = s.last.at;
        const y = GROUND - top * BLOCK_H + cam;
        popText(scene, CX + (s.xs[top] ?? 0), y - 16, t(`tower.${s.last.kind}`), s.last.kind === "lost" ? "#ff8a80" : "#F5D98B", reducedMotion);
        sound.play(s.last.kind === "perfect" ? "good" : s.last.kind === "lost" ? "bad" : "tap");
      }
    };
  };
  return <PhaserHost width={W} height={H} build={build} label={t("tower.board")} className="mx-auto w-[min(100%,56dvh)] cursor-pointer" />;
}
const client: GameClient<TowerState> = { logic: towerClash, View, canvas: true, hud: (s) => [{ key: "floors", value: s.xs.length - 1 }, { key: "perfects", value: s.perfects }], secondsLeft: (s) => Math.ceil(s.ticksLeft / 60) };
export default client;
