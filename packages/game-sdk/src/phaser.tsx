"use client";
import Phaser from "phaser";
import { useEffect, useRef } from "react";

export { Phaser };
export const INK = { black: 0x080808, lacquer: 0x0f0d09, panel: 0x1a1610, line: 0x3a3020, deep: 0x996515, gold: 0xd4af37, champagne: 0xf5d98b, white: 0xfaf9f6, ivory: 0xfbf5e6, bad: 0xe0564f, ok: 0x59b58c } as const;
export type Frame = (deltaMs: number, now: number) => void;

/**
 * Hosts one Phaser scene. `build` draws the scene once and returns a function called every frame.
 * Drawing only: game rules live in the deterministic simulation, never in here.
 */
export function PhaserHost({ width, height, build, label, className }: { width: number; height: number; build: (scene: Phaser.Scene) => Frame; label: string; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const ref = useRef(build);
  useEffect(() => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let frame: Frame | null = null;
    class Main extends Phaser.Scene {
      constructor() { super("main"); }
      create() { this.cameras.main.setZoom(dpr).centerOn(width / 2, height / 2); frame = ref.current(this); }
      override update(_: number, delta: number) { frame?.(delta, performance.now()); }
    }
    const game = new Phaser.Game({
      type: Phaser.AUTO, parent: el.current!, width: width * dpr, height: height * dpr, transparent: true, banner: false, audio: { noAudio: true },
      scale: { mode: Phaser.Scale.FIT }, input: { keyboard: false }, disableContextMenu: true, scene: Main,
    });
    return () => { frame = null; game.destroy(true); };
  }, [width, height]);
  return <div ref={el} role="img" aria-label={label} className={className} style={{ aspectRatio: `${width} / ${height}`, touchAction: "none", minWidth: 0, overflow: "hidden", contain: "size layout" }} />;
}

/** Short floating text such as +3. The dark outline keeps it readable on every game colour. */
export function popText(scene: Phaser.Scene, x: number, y: number, text: string, color: string, still: boolean) {
  const o = scene.add.text(x, y, text, { fontFamily: '"Space Grotesk Variable", sans-serif', fontSize: "26px", fontStyle: "bold", color, stroke: "#1a0f08", strokeThickness: 5, resolution: 2 }).setOrigin(0.5).setDepth(20);
  scene.tweens.add({ targets: o, y: still ? y : y - 46, alpha: 0, duration: 800, ease: "Cubic.easeOut", onComplete: () => o.destroy() });
}
