"use client";
import Phaser from "phaser";
import { useEffect, useRef } from "react";

export { Phaser };
/** The colours of the toys on the website, for games that draw on a canvas. */
export const INK = { night: 0x150f26, violet: 0x7a2bf2, lilac: 0x9d73ff, pale: 0xe9e2ff, sun: 0xffdf3a, amber: 0xf0a800, pink: 0xff5f9e, sky: 0x55c9f6, orange: 0xff8a3c, white: 0xffffff } as const;
/** The same typefaces as the page around the canvas. */
export const fontFamily = () => getComputedStyle(document.documentElement).getPropertyValue("--font-text").trim() || "system-ui, sans-serif";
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
  const o = scene.add.text(x, y, text, { fontFamily: fontFamily(), fontSize: "28px", fontStyle: "800", color, stroke: "#150f26", strokeThickness: 6, resolution: 2 }).setOrigin(0.5).setDepth(20);
  scene.tweens.add({ targets: o, y: still ? y : y - 46, alpha: 0, duration: 800, ease: "Cubic.easeOut", onComplete: () => o.destroy() });
}
