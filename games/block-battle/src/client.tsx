"use client";
import { send, sound, useKeys, type GameClient, type ViewProps } from "@lush/game-sdk/client";
import { INK, PhaserHost, popText, type Frame, type Phaser } from "@lush/game-sdk/phaser";
import { ArrowDown, ArrowLeft, ArrowRight, ChevronsDown, RotateCw } from "lucide-react";
import { blockBattle, COLS, DOWN, DROP, dropY, LEFT, RIGHT, ROTATE, ROWS, SHARDS, type BlockState } from "./logic";

const C = 28, X = 14, Y = 14, W = X * 2 + COLS * C + 96, H = Y * 2 + ROWS * C;
/** Ten clear colours, one per shard. The shapes tell them apart, so nothing depends on seeing the colour. */
const TONES = [0xe0b53c, 0xf7ecd2, 0xe8823a, 0xe5484d, 0x2fae7b, 0x4d8df6, 0xffd98a, 0xa06bf0, 0xe56a9f, 0x62d2dc];
const KEYS: Record<string, number> = { ArrowLeft: LEFT, ArrowRight: RIGHT, ArrowUp: ROTATE, x: ROTATE, X: ROTATE, ArrowDown: DOWN, " ": DROP };

function View({ runner, t, live, reducedMotion }: ViewProps<BlockState>) {
  const act = (a: number) => { if (a === ROTATE || a === DROP) sound.play("tap"); send(runner, a); };
  useKeys(live, (k, repeat) => { const a = KEYS[k]; if (!a) return false; if (!repeat || (a !== ROTATE && a !== DROP)) act(a); return true; });
  const build = (scene: Phaser.Scene): Frame => {
    const bg = scene.add.graphics();
    const g = scene.add.graphics();
    const text = (y: number, size: number, color = "#ffffff") => scene.add.text(X * 2 + COLS * C + 8, y, "", { fontFamily: '"Inter Variable", sans-serif', fontSize: `${size}px`, color, resolution: 2 });
    text(16, 13).setText(t("block.next"));
    text(130, 13).setText(t("block.level"));
    const level = text(146, 26);
    bg.fillStyle(0x03222d, 0.88).fillRect(X, Y, COLS * C, ROWS * C);
    for (let c = 0; c <= COLS; c++) bg.lineStyle(c % COLS ? 1 : 2, INK.ivory, c % COLS ? 0.07 : 0.7).lineBetween(X + c * C, Y, X + c * C, Y + ROWS * C);
    for (let r = 0; r <= ROWS; r++) bg.lineStyle(r % ROWS ? 1 : 2, INK.ivory, r % ROWS ? 0.07 : 0.7).lineBetween(X, Y + r * C, X + COLS * C, Y + r * C);
    const gem = (x: number, y: number, kind: number, size = C) => {
      const k = size - 2;
      g.fillStyle(TONES[kind]!).fillRoundedRect(x + 1, y + 1, k, k, 4);
      g.fillStyle(INK.black, 0.28).fillRoundedRect(x + 1, y + 1 + k * 0.76, k, k * 0.24, { tl: 0, tr: 0, bl: 4, br: 4 });
      g.fillStyle(INK.white, 0.4).fillRoundedRect(x + 4, y + 3, k - 6, 4, 2);
    };
    // Touch: drag sideways to move, tap to rotate, flick down to drop.
    let from: { x: number; y: number; cx: number; moved: boolean; at: number } | null = null;
    scene.input.on("pointerdown", (p: Phaser.Input.Pointer) => { from = { x: p.worldX, y: p.worldY, cx: p.worldX, moved: false, at: performance.now() }; });
    scene.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (!from || !p.isDown) return;
      while (Math.abs(p.worldX - from.cx) >= C) { const d = Math.sign(p.worldX - from.cx); act(d > 0 ? RIGHT : LEFT); from.cx += d * C; from.moved = true; }
    });
    scene.input.on("pointerup", (p: Phaser.Input.Pointer) => {
      if (!from) return;
      if (p.worldY - from.y > 60 && performance.now() - from.at < 400) act(DROP); else if (!from.moved && Math.abs(p.worldY - from.y) < 20) act(ROTATE);
      from = null;
    });
    let seen = 0, flash = 0;
    let rows: number[] = [];
    return (dt) => {
      const s = runner.state;
      g.clear();
      s.grid.forEach((r, y) => r.forEach((k, x) => { if (k) gem(X + x * C, Y + y * C, k - 1); }));
      const p = s.piece;
      if (!s.over) {
        const gy = dropY(s);
        p.m.forEach((r, y) => r.forEach((c, x) => { if (c && gy + y >= 0) g.lineStyle(1.5, TONES[p.kind]!, 0.7).strokeRect(X + (p.x + x) * C + 3, Y + (gy + y) * C + 3, C - 6, C - 6); }));
        p.m.forEach((r, y) => r.forEach((c, x) => { if (c && p.y + y >= 0) gem(X + (p.x + x) * C, Y + (p.y + y) * C, p.kind); }));
      }
      SHARDS[s.next]!.forEach((r, y) => [...r].forEach((c, x) => { if (c === "#") gem(X * 2 + COLS * C + 8 + x * 22, 40 + y * 22, s.next, 22); }));
      level.setText(String(s.level));
      if (s.cleared && s.cleared.at !== seen) {
        seen = s.cleared.at; rows = s.cleared.rows; flash = 1;
        popText(scene, X + (COLS * C) / 2, Y + rows[0]! * C, t("block.rows", { n: rows.length }), "#ffe08a", reducedMotion);
        sound.play("good");
      }
      flash = Math.max(0, flash - dt / 260);
      if (flash && !reducedMotion) rows.forEach((r) => g.fillStyle(INK.champagne, flash * 0.8).fillRect(X, Y + r * C, COLS * C, C));
    };
  };
  return (
    <div className="mx-auto w-[min(100%,calc((var(--play,70dvh)-64px)*0.707))] min-w-64">
      <PhaserHost width={W} height={H} build={build} label={t("block.board")} />
      <div dir="ltr" className="grid grid-cols-5 gap-1.5 px-3 pb-3">
        {([[LEFT, ArrowLeft, "left"], [ROTATE, RotateCw, "rotate"], [DROP, ChevronsDown, "drop"], [DOWN, ArrowDown, "down"], [RIGHT, ArrowRight, "right"]] as const).map(([a, I, k]) => (
          <button key={k} type="button" aria-label={t(`block.${k}`)} disabled={!live} onClick={() => act(a)} className="grid h-12 touch-manipulation place-items-center rounded-md bg-black/40 text-white hover:bg-black/60 active:bg-black/75 disabled:opacity-60"><I className="size-5" /></button>
        ))}
      </div>
    </div>
  );
}
const client: GameClient<BlockState> = { logic: blockBattle, View, canvas: true, hud: (s) => [{ key: "rows", value: s.rows }, { key: "level", value: s.level }], secondsLeft: (s) => Math.ceil(s.ticksLeft / 60) };
export default client;
