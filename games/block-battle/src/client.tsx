"use client";
import { send, sound, useKeys, type GameClient, type ViewProps } from "@lush/game-sdk/client";
import { INK, PhaserHost, popText, type Frame, type Phaser } from "@lush/game-sdk/phaser";
import { ArrowDown, ArrowLeft, ArrowRight, ChevronsDown, RotateCw } from "lucide-react";
import { blockBattle, COLS, DOWN, DROP, dropY, LEFT, RIGHT, ROTATE, ROWS, SHARDS, type BlockState } from "./logic";

const C = 28, X = 14, Y = 14, W = X * 2 + COLS * C + 96, H = Y * 2 + ROWS * C;
/** Ten gemstones and metals, one per shard. */
const TONES = [0xd4af37, 0xf5d98b, 0xb87333, 0xb23a48, 0x2f8f6b, 0x3f6fc4, 0xe9e2d0, 0x8a5fb0, 0xc97b4a, 0x6fb7a6];
const KEYS: Record<string, number> = { ArrowLeft: LEFT, ArrowRight: RIGHT, ArrowUp: ROTATE, x: ROTATE, X: ROTATE, ArrowDown: DOWN, " ": DROP };

function View({ runner, t, live, reducedMotion }: ViewProps<BlockState>) {
  const act = (a: number) => { if (a === ROTATE || a === DROP) sound.play("tap"); send(runner, a); };
  useKeys(live, (k, repeat) => { const a = KEYS[k]; if (!a) return false; if (!repeat || (a !== ROTATE && a !== DROP)) act(a); return true; });
  const build = (scene: Phaser.Scene): Frame => {
    const bg = scene.add.graphics();
    const g = scene.add.graphics();
    const text = (y: number, size: number, color = "#F5D98B") => scene.add.text(X * 2 + COLS * C + 8, y, "", { fontFamily: '"Inter Variable", sans-serif', fontSize: `${size}px`, color, resolution: 2 });
    text(16, 12, "#b9ad92").setText(t("block.next"));
    text(130, 12, "#b9ad92").setText(t("block.level"));
    const level = text(146, 26);
    bg.fillStyle(INK.lacquer).fillRect(X, Y, COLS * C, ROWS * C);
    for (let c = 0; c <= COLS; c++) bg.lineStyle(1, INK.gold, c % COLS ? 0.07 : 0.55).lineBetween(X + c * C, Y, X + c * C, Y + ROWS * C);
    for (let r = 0; r <= ROWS; r++) bg.lineStyle(1, INK.gold, r % ROWS ? 0.07 : 0.55).lineBetween(X, Y + r * C, X + COLS * C, Y + r * C);
    const gem = (x: number, y: number, kind: number, size = C) => {
      const k = size - 2;
      g.fillStyle(TONES[kind]!).fillRect(x + 1, y + 1, k, k);
      g.fillStyle(INK.white, 0.38).fillTriangle(x + 1, y + 1, x + 1 + k, y + 1, x + 1, y + 1 + k);
      g.fillStyle(TONES[kind]!).fillRect(x + size * 0.2, y + size * 0.2, size * 0.6, size * 0.6);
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
        popText(scene, X + (COLS * C) / 2, Y + rows[0]! * C, t("block.rows", { n: rows.length }), "#F5D98B", reducedMotion);
        sound.play("good");
      }
      flash = Math.max(0, flash - dt / 260);
      if (flash && !reducedMotion) rows.forEach((r) => g.fillStyle(INK.champagne, flash * 0.8).fillRect(X, Y + r * C, COLS * C, C));
    };
  };
  return (
    <div className="mx-auto w-[min(100%,46dvh)] min-w-64">
      <PhaserHost width={W} height={H} build={build} label={t("block.board")} />
      <div dir="ltr" className="grid grid-cols-5 gap-1.5 px-3 pb-3">
        {([[LEFT, ArrowLeft, "left"], [ROTATE, RotateCw, "rotate"], [DROP, ChevronsDown, "drop"], [DOWN, ArrowDown, "down"], [RIGHT, ArrowRight, "right"]] as const).map(([a, I, k]) => (
          <button key={k} type="button" aria-label={t(`block.${k}`)} disabled={!live} onClick={() => act(a)} className="grid h-12 touch-manipulation place-items-center rounded-md border border-[#d4af3755] bg-[#17130c] text-champagne active:bg-[#2a220f] disabled:opacity-40"><I className="size-5" /></button>
        ))}
      </div>
    </div>
  );
}
const client: GameClient<BlockState> = { logic: blockBattle, View, canvas: true, hud: (s) => [{ key: "rows", value: s.rows }, { key: "level", value: s.level }], secondsLeft: (s) => Math.ceil(s.ticksLeft / 60) };
export default client;
