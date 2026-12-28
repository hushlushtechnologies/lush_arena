"use client";
import { clamp } from "@lush/game-sdk";
import { send, sound, useKeys, type GameClient, type ViewProps } from "@lush/game-sdk/client";
import { INK, PhaserHost, popText, type Frame, type Phaser } from "@lush/game-sdk/phaser";
import { useRef } from "react";
import { BALL_R, basketClash, COURT, HOOP_W, hoopX, type BasketState } from "./logic";

const PULL = 5.2; // drag distance to speed
function View({ runner, t, live, reducedMotion }: ViewProps<BasketState>) {
  const aim = useRef({ angle: 62, power: 780, keys: false, drag: null as null | { x: number; y: number; dx: number; dy: number } });
  const shoot = (vx: number, vy: number) => { sound.play("tap"); send(runner, vx, vy); };
  const velocity = () => {
    const a = aim.current;
    if (a.drag) return { vx: clamp(-a.drag.dx * PULL, -900, 900), vy: clamp(-a.drag.dy * PULL, -1100, 200) };
    const r = (a.angle * Math.PI) / 180;
    return { vx: Math.cos(r) * a.power, vy: -Math.sin(r) * a.power };
  };
  useKeys(live, (k, repeat) => {
    const a = aim.current;
    if (k === "ArrowLeft") a.angle = Math.min(88, a.angle + 1); else if (k === "ArrowRight") a.angle = Math.max(30, a.angle - 1);
    else if (k === "ArrowUp") a.power = Math.min(1090, a.power + 10); else if (k === "ArrowDown") a.power = Math.max(400, a.power - 10);
    else if (k === " " || k === "Enter") { if (!repeat) { const v = velocity(); shoot(v.vx, v.vy); } } else return false;
    a.keys = true;
    return true;
  });
  const build = (scene: Phaser.Scene): Frame => {
    const bg = scene.add.graphics();
    const g = scene.add.graphics();
    const { w, h, floor } = COURT;
    // The arena of the website: a violet floor with pale lines, and rows of seats behind it.
    for (let r = 0; r < 5; r++) bg.fillStyle(INK.lilac, 0.07).fillEllipse(w / 2, floor + 10, 1000 - r * 110, 620 - r * 86);
    bg.fillStyle(0x5a28e0, 0.9).fillRect(0, floor, w, h - floor);
    bg.fillStyle(INK.pale, 0.95).fillRect(0, floor, w, 3);
    for (let x = 0; x <= w; x += 50) bg.lineStyle(1.5, INK.pale, 0.2).lineBetween(x, floor + 3, x - 30, h);
    scene.input.on("pointerdown", (p: Phaser.Input.Pointer) => { aim.current.keys = false; aim.current.drag = { x: p.worldX, y: p.worldY, dx: 0, dy: 0 }; });
    scene.input.on("pointermove", (p: Phaser.Input.Pointer) => { const d = aim.current.drag; if (d) { d.dx = p.worldX - d.x; d.dy = p.worldY - d.y; } });
    const release = () => { const d = aim.current.drag; if (!d) return; const v = velocity(); aim.current.drag = null; if (Math.hypot(d.dx, d.dy) > 18) shoot(v.vx, v.vy); };
    scene.input.on("pointerup", release);
    scene.input.on("pointerupoutside", release);
    let seen = 0, spin = 0, net = 0;
    const trail: { x: number; y: number }[] = [];
    return (dt) => {
      const s = runner.state;
      const b = s.ball;
      const hx = hoopX(s), hy = s.hoop.y;
      g.clear();
      // Stand and backboard
      g.lineStyle(8, INK.lilac).lineBetween(hx + 80, floor, hx + 80, hy - 40).lineBetween(hx + 80, hy - 40, hx + 52, hy - 30);
      g.fillStyle(INK.white).fillRoundedRect(hx + HOOP_W / 2 + 14, hy - 95, 11, 117, 4);
      g.fillStyle(INK.pink).fillRect(hx + HOOP_W / 2 + 12, hy - 44, 4, 40);
      g.lineStyle(5, INK.sun).lineBetween(hx + HOOP_W / 2, hy, hx + HOOP_W / 2 + 14, hy);
      // Aim: dotted path for the first part of the flight only, so distance still takes skill.
      const a = aim.current;
      if (live && !b.live && s.reload === 0 && (a.drag ? Math.hypot(a.drag.dx, a.drag.dy) > 18 : a.keys)) {
        const v = velocity();
        for (let i = 1; i <= 12; i++) { const q = i * 0.045; g.fillStyle(INK.white, 1 - i / 14).fillCircle(b.x + v.vx * q, b.y + v.vy * q + 490 * q * q, 3.6 - i * 0.18); }
      }
      if (b.live && !reducedMotion) { trail.push({ x: b.x, y: b.y }); if (trail.length > 14) trail.shift(); } else trail.length = 0;
      trail.forEach((p, i) => g.fillStyle(0xffc27a, i / 60).fillCircle(p.x, p.y, BALL_R * (0.4 + i / 26)));
      if (b.x > -200) {
        spin += b.live ? dt / 180 : 0;
        g.fillStyle(INK.night, 0.4).fillEllipse(b.x, floor + 8, 34 * clamp(b.y / floor, 0.3, 1), 7);
        g.fillStyle(INK.orange).fillCircle(b.x, b.y, BALL_R);
        g.fillStyle(0xffc27a, 0.7).fillCircle(b.x - 5, b.y - 6, 6);
        g.lineStyle(2.2, INK.night, 0.95).strokeCircle(b.x, b.y, BALL_R - 0.5);
        const c = Math.cos(spin) * BALL_R, n = Math.sin(spin) * BALL_R;
        g.lineBetween(b.x - c, b.y - n, b.x + c, b.y + n).lineBetween(b.x + n, b.y - c, b.x - n, b.y + c);
      }
      // Net in front of the ball
      net = Math.max(0, net - dt / 300);
      const sag = reducedMotion ? 0 : net * 10;
      for (let i = 0; i <= 5; i++) {
        const x1 = hx - HOOP_W / 2 + (HOOP_W / 5) * i, x2 = hx - HOOP_W / 3.4 + ((HOOP_W / 1.7) / 5) * i;
        g.lineStyle(1.8, INK.white, 0.85).lineBetween(x1, hy, x2, hy + 40 + sag);
        if (i < 5) g.lineBetween(x1, hy, x2 + HOOP_W / 8.5, hy + 40 + sag).lineBetween(x1 + HOOP_W / 5, hy, x2, hy + 40 + sag);
      }
      g.lineStyle(7, INK.sun).lineBetween(hx - HOOP_W / 2, hy, hx + HOOP_W / 2, hy);
      if (s.last && s.last.at !== seen) {
        seen = s.last.at;
        if (s.last.kind !== "miss") net = 1;
        popText(scene, hx, hy - 116, s.last.kind === "miss" ? t("basket.miss") : `${s.last.kind === "swish" ? `${t("basket.swish")} ` : ""}+${s.last.points}`, s.last.kind === "miss" ? "#ffffff" : "#ffe08a", reducedMotion);
        sound.play(s.last.kind === "miss" ? "bad" : "good");
      }
    };
  };
  return <PhaserHost width={COURT.w} height={COURT.h} build={build} label={t("basket.board")} className="mx-auto w-[min(100%,calc(var(--play,62dvh)*1.667))] cursor-grab active:cursor-grabbing" />;
}
const client: GameClient<BasketState> = { logic: basketClash, View, canvas: true, hud: (s) => [{ key: "baskets", value: `${s.makes}/${s.attempts}` }, { key: "streak", value: s.streak }], secondsLeft: (s) => Math.ceil(s.ticksLeft / 120) };
export default client;
