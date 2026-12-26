import { WebGLPathTracer, ShapedAreaLight } from "three-gpu-pathtracer";
import { THREE, V } from "./kit.js";
// Studio reflections: soft boxes painted on a sphere, so gold has something to reflect.
export function studio(boxes, base = [0.02, 0.02, 0.022], top = base) {
  const w = 512, h = 256, d = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = y / h, i = (y * w + x) * 4; const c = [0, 1, 2].map((k) => base[k] + (top[k] - base[k]) * v);
    for (const b of boxes) { let du = Math.abs(u - b.u); du = Math.min(du, 1 - du); const dv = Math.abs(v - b.v); const e = Math.max(0, Math.min(1, (b.w / 2 - du) / b.s)) * Math.max(0, Math.min(1, (b.h / 2 - dv) / b.s)); for (let k = 0; k < 3; k++) c[k] += b.c[k] * e * b.i; }
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 1; }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}
export const area = (c, i, w, h, p, to = [0, 1, 0]) => { const l = new ShapedAreaLight(c, i, w, h); l.position.set(...p); l.lookAt(...to); return l; };
export const spot = (c, i, p, to, ang = 0.5, pen = 0.8, r = 0.3) => { const l = new THREE.SpotLight(c, i, 0, ang, pen, 2); l.position.set(...p); l.target.position.set(...to); l.target.updateMatrixWorld(); l.radius = r; return l; };
export const cam = (p, to, fov, asp) => { const c = new THREE.PerspectiveCamera(fov, asp, 0.05, 200); c.position.set(...p); c.lookAt(V(...to)); c.updateMatrixWorld(); return c; };
const K = globalThis.__kit ??= {}; // kept between scenes, because starting the ray tracer takes minutes
export async function shoot({ scene, camera, w, h, samples = 400, bounces = 7, tone = THREE.ACESFilmicToneMapping, exposure = 1 }) {
  const R = K.R ??= new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, alpha: true }); document.body.append(R.domElement); R.setPixelRatio(1); R.setSize(w, h); R.toneMapping = tone; R.toneMappingExposure = exposure;
  const T = K.T ??= new WebGLPathTracer(R); T.renderToCanvas = true; T.bounces = bounces; T.filterGlossyFactor = 0.6; T.tiles.setScalar(Math.ceil(Math.sqrt((w * h) / 160000))); T.minSamples = 1; T.fadeDuration = 0; T.renderDelay = 0; T.dynamicLowRes = false; T.rasterizeScene = false;
  scene.updateMatrixWorld(true); T.setScene(scene, camera); const t = performance.now(), tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
  // Tiles keep every drawing step short: one step of a second or two makes Windows reset the graphics card, and then all pictures come out empty.
  const lost = () => { if (R.getContext().isContextLost()) throw new Error("The graphics card was reset"); };
  do { T.renderSample(); await tick(); lost(); } while (T.isCompiling || T.samples < 1); T.reset();
  while (T.samples < samples) { T.renderSample(); await tick(); lost(); }
  const k = document.createElement("canvas"); k.width = k.height = 32; const x = k.getContext("2d"); x.drawImage(R.domElement, 0, 0, 32, 32); const a = x.getImageData(0, 0, 32, 32).data.filter((_, i) => i % 4 === 3);
  if (scene.background ? a.some((v) => v < 255) : a.every((v) => v < 255)) throw new Error("The picture came out empty or see-through");
  const url = await new Promise((r) => R.domElement.toBlob((b) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }, "image/png")); return { url, ms: Math.round(performance.now() - t) };
}
