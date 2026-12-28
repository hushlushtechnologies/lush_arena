import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export { THREE };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
// ---------- signed distance fields -> mesh (naive surface nets)
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const sd = {
  sphere: (x, y, z, r) => Math.hypot(x, y, z) - r,
  ell: (x, y, z, a, b, c) => { const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 === 0 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1; },
  rbox: (x, y, z, a, b, c, r) => { const qx = Math.abs(x) - a + r, qy = Math.abs(y) - b + r, qz = Math.abs(z) - c + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; },
  cap: (x, y, z, ax, ay, az, bx, by, bz, r) => { const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az; const h = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(px - dx * h, py - dy * h, pz - dz * h) - r; },
  // super-ellipsoid style squircle head
  sq: (x, y, z, a, b, c, n) => (Math.pow(Math.pow(Math.abs(x / a), n) + Math.pow(Math.abs(y / b), n) + Math.pow(Math.abs(z / c), n), 1 / n) - 1) * Math.min(a, b, c),
};
export function mesh(f, lo, hi, res, mat) {
  const s = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / res, n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / s) + 1);
  const val = new Float32Array(n[0] * n[1] * n[2]), I = (i, j, k) => i + n[0] * (j + n[1] * k);
  // Blocks that are far from the surface get one value. That makes detailed shapes about ten times faster.
  const B = 5, hb = ((B - 1) / 2) * s, far = hb * 1.7321 * 1.9 + 0.06;
  for (let k = 0; k < n[2]; k += B) for (let j = 0; j < n[1]; j += B) for (let i = 0; i < n[0]; i += B) { const c = f(lo[0] + i * s + hb, lo[1] + j * s + hb, lo[2] + k * s + hb), full = !(Math.abs(c) > far);
    for (let c2 = k; c2 < Math.min(k + B, n[2]); c2++) for (let b = j; b < Math.min(j + B, n[1]); b++) for (let a = i; a < Math.min(i + B, n[0]); a++) val[I(a, b, c2)] = full ? f(lo[0] + a * s, lo[1] + b * s, lo[2] + c2 * s) : c; }
  const vid = new Int32Array(val.length).fill(-1), pos = [], idx = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0; const v = (a, b, d) => val[I(i + a, j + b, k + d)];
    const e = (a, b) => { const p = v(...a), q = v(...b); if ((p < 0) !== (q < 0)) { const t = p / (p - q); x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t; c++; } };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { e([0, a, b], [1, a, b]); e([a, 0, b], [a, 1, b]); e([a, b, 0], [a, b, 1]); }
    if (c) { vid[I(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / c) * s, lo[1] + (j + y / c) * s, lo[2] + (k + z / c) * s); }
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const p = val[I(i, j, k)] < 0;
    if (p !== val[I(i + 1, j, k)] < 0) quad(vid[I(i, j - 1, k - 1)], vid[I(i, j, k - 1)], vid[I(i, j, k)], vid[I(i, j - 1, k)], !p);
    if (p !== val[I(i, j + 1, k)] < 0) quad(vid[I(i - 1, j, k - 1)], vid[I(i - 1, j, k)], vid[I(i, j, k)], vid[I(i, j, k - 1)], !p);
    if (p !== val[I(i, j, k + 1)] < 0) quad(vid[I(i - 1, j - 1, k)], vid[I(i, j - 1, k)], vid[I(i, j, k)], vid[I(i - 1, j, k)], !p);
  }
  const nor = new Float32Array(pos.length), h = s * 0.5; // smooth normals from the field itself, and a snap onto the true surface
  for (let q = 0; q < pos.length; q += 3) { for (let it = 0; it < 2; it++) { const [x, y, z] = [pos[q], pos[q + 1], pos[q + 2]]; const gx = f(x + h, y, z) - f(x - h, y, z), gy = f(x, y + h, z) - f(x, y - h, z), gz = f(x, y, z + h) - f(x, y, z - h), l = Math.hypot(gx, gy, gz) || 1; nor[q] = gx / l; nor[q + 1] = gy / l; nor[q + 2] = gz / l; const d = Math.max(-s, Math.min(s, f(x, y, z))) * 0.9; if (it === 0) { pos[q] -= nor[q] * d; pos[q + 1] -= nor[q + 1] * d; pos[q + 2] -= nor[q + 2] * d; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); return new THREE.Mesh(g, mat);
}
// ---------- materials
const P = (o) => new THREE.MeshPhysicalMaterial(o);
export const M = {
  gold: () => P({ color: "#e0a93a", metalness: 1, roughness: 0.2 }), brushed: () => P({ color: "#c8922c", metalness: 1, roughness: 0.38 }), champagne: () => P({ color: "#f6dc9a", metalness: 1, roughness: 0.16 }),
  lacquer: () => P({ color: "#0b0b0c", metalness: 0, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05 }), gunmetal: () => P({ color: "#26262a", metalness: 1, roughness: 0.34 }), rubber: () => P({ color: "#131314", roughness: 0.72 }),
  ivory: () => P({ color: "#f4efe2", roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.12 }), visor: () => P({ color: "#020203", roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02 }),
  enamel: (c, r = 0.3) => P({ color: c, roughness: r, clearcoat: 0.9, clearcoatRoughness: 0.08 }), matte: (c, r = 0.85) => P({ color: c, roughness: r }),
  glow: (c, i = 6) => new THREE.MeshPhysicalMaterial({ color: "#000", emissive: c, emissiveIntensity: i, roughness: 1 }),
  gem: (c) => P({ color: "#fff", transmission: 1, ior: 1.9, thickness: 1, roughness: 0.02, attenuationColor: new THREE.Color(c), attenuationDistance: 0.35 }),
  glass: () => P({ color: "#fff", transmission: 1, ior: 1.45, roughness: 0.04, transparent: true }),
};
export const rbox = (w, h, d, r, m, seg = 5) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, r), m);
export const lathe = (pts, m, seg = 96) => { const c = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.Mesh(new THREE.LatheGeometry(c.getPoints(pts.length * 10), seg), m); };
export const latheRaw = (pts, m, seg = 96) => { const mm = m; mm.side = THREE.DoubleSide; return new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0001), y)), seg), mm); };
export const torus = (R, r, m, arc = Math.PI * 2) => new THREE.Mesh(new THREE.TorusGeometry(R, r, 28, 140, arc), m);
export const ball = (r, m) => new THREE.Mesh(new THREE.SphereGeometry(r, 72, 48), m);
export const cyl = (r1, r2, h, m, seg = 72) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m);
export const tube = (pts, r, m, closed = false, seg = 80) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), closed), seg, r, 12, closed), m);
export const at = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); return o; };
export const grp = (...c) => { const g = new THREE.Group(); g.add(...c.flat()); return g; };
// ---------- LUSH Bot: black lacquer, gold trim, arena-ring halo
// eyes: happy, open, wink, focus, wow, sad, sleep. mouth follows the eyes unless given. hat, right and left take extra objects for the head and the hands.
export function bot({ pose = "wave", eyes = "happy", mouth, glow = "#ffbf4a", body, hat, right, left, tilt } = {}) {
  const k = body ?? M.lacquer(), g = M.gold(), ch = M.champagne(), gm = M.gunmetal(), lit = M.glow(glow, 2.6), G = new THREE.Group();
  // head
  const H = new THREE.Group(); H.position.y = 2.02;
  const head = (x, y, z) => sd.sq(x, y, z, 0.74, 0.6, 0.62, 3.1);
  const face = (x, y, z) => sd.sq(x, y - 0.0, z - 0.42, 0.6, 0.41, 0.4, 3.4);
  H.add(mesh((x, y, z) => smax(head(x, y, z), -face(x, y, z), 0.05), [-0.85, -0.7, -0.75], [0.85, 0.7, 0.75], 120, k));
  H.add(mesh((x, y, z) => Math.max(sd.sq(x, y, z - 0.3, 0.6, 0.41, 0.34, 3.4), 0.2 - z), [-0.7, -0.5, 0.1], [0.7, 0.5, 0.75], 110, M.visor()));
  H.add(mesh((x, y, z) => { const a = Math.abs(sd.sq(x, y, z - 0.42, 0.615, 0.425, 0.4, 3.4)) - 0.02, b = Math.abs(head(x, y, z)) - 0.022; return smax(a, b, 0.02) - 0.006; }, [-0.8, -0.65, 0.1], [0.8, 0.65, 0.75], 170, g));
  const arc = () => torus(0.105, 0.03, lit, Math.PI), bar = (h = 0.24) => rbox(0.13, h, 0.04, 0.02, lit);
  const eye = (sx) => { const k = eyes === "wink" ? (sx > 0 ? "happy" : "open") : eyes; const o = { happy: arc, open: bar, focus: () => rbox(0.21, 0.1, 0.04, 0.02, lit), wow: () => torus(0.09, 0.034, lit), sad: () => rbox(0.2, 0.1, 0.04, 0.02, lit), sleep: arc }[k]();
    return at(o, sx * 0.24, { happy: 0, open: 0.04, focus: 0.02, wow: 0.05, sad: 0, sleep: 0.09 }[k], 0.632, -0.05, sx * 0.16, k === "sleep" ? Math.PI : k === "focus" ? sx * 0.3 : k === "sad" ? sx * -0.42 : 0); };
  const say = mouth ?? { happy: "smile", open: "smile", wink: "smile", focus: "flat", wow: "o", sad: "frown", sleep: "flat" }[eyes];
  H.add(eye(-1), eye(1), say === "smile" ? at(torus(0.1, 0.018, lit, Math.PI * 0.72), 0, -0.1, 0.647, 0, 0, Math.PI + 0.44) : say === "frown" ? at(torus(0.09, 0.018, lit, Math.PI * 0.72), 0, -0.24, 0.63, 0, 0, 0.44) : say === "o" ? at(torus(0.05, 0.02, lit), 0, -0.17, 0.64) : at(rbox(0.15, 0.036, 0.03, 0.012, lit), 0, -0.17, 0.638));
  if (hat) H.add(...[hat].flat());
  for (const s of [-1, 1]) { const ear = grp(at(cyl(0.21, 0.21, 0.12, k), 0, 0, 0, 0, 0, Math.PI / 2), at(torus(0.2, 0.035, g), 0, 0, 0, 0, Math.PI / 2, 0), at(cyl(0.1, 0.1, 0.16, ch), 0, 0, 0, 0, 0, Math.PI / 2)); ear.position.set(s * 0.76, 0, 0); H.add(ear); }
  // halo: the arena rings from the logo, broken at the bottom
  const halo = new THREE.Group(); halo.add(at(torus(1.02, 0.035, g, Math.PI * 1.44), 0, 0, 0, 0, 0, -Math.PI * 0.22), at(torus(0.88, 0.016, ch, Math.PI * 1.36), 0, 0, 0, 0, 0, -Math.PI * 0.18)); halo.position.set(0, 0.06, -0.34); H.add(halo);
  H.rotation.set(...(tilt ?? [0.02, 0, pose === "wave" ? -0.08 : 0.03])); G.add(H);
  // neck and torso
  G.add(at(cyl(0.17, 0.2, 0.22, gm), 0, 1.38, 0), at(torus(0.2, 0.035, g), 0, 1.34, 0, Math.PI / 2));
  const tor = (x, y, z) => { const t = (y - 0.85) / 0.5; const w = 0.5 + 0.1 * t; return sd.sq(x, y - 0.86, z, w, 0.5, 0.36 + 0.05 * t, 2.6); };
  G.add(mesh(tor, [-0.75, 0.25, -0.55], [0.75, 1.5, 0.55], 110, k));
  G.add(mesh((x, y, z) => Math.max(Math.abs(tor(x, y, z)) - 0.02, Math.abs(y - 0.63 + 0.05 * Math.cos(x * 5)) - 0.022) - 0.006, [-0.72, 0.45, -0.52], [0.72, 0.8, 0.52], 170, g));
  G.add(at(torus(0.16, 0.024, g, Math.PI * 1.5), 0, 0.98, 0.385, -0.08, 0, -Math.PI * 0.25), at(torus(0.095, 0.014, ch, Math.PI * 1.5), 0, 0.98, 0.395, -0.08, 0, -Math.PI * 0.25), at(ball(0.036, lit), 0, 0.98, 0.4));
  G.add(at(cyl(0.3, 0.26, 0.14, gm), 0, 0.36, 0));
  // limbs: joints in gold, segments in lacquer
  const limb = (a, b, r1, r2, m = k) => mesh((x, y, z) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const h = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(x - a[0] - dx * h, y - a[1] - dy * h, z - a[2] - dz * h) - (r1 + (r2 - r1) * h); }, [0, 1, 2].map((i) => Math.min(a[i], b[i]) - 0.25), [0, 1, 2].map((i) => Math.max(a[i], b[i]) + 0.25), 70, m);
  const hand = (p, open, s) => { const u = open ? 1 : 0; const f = (x, y, z) => { let d = sd.ell(x, y, z, 0.135, 0.13, 0.1); const fs = open === "point" ? [[-0.07, 0.42], [0.02, 0.12], [0.09, 0.11]] : open ? [[-0.1, 0.25], [0, 0.29], [0.1, 0.25]] : [[-0.08, 0.13], [0, 0.15], [0.08, 0.13]]; for (const [fx, fy] of fs) d = smin(d, sd.cap(x, y, z, fx * 0.6, 0.06, 0, fx, fy, open ? 0 : 0.09, 0.05), 0.05); return smin(d, sd.cap(x, y, z, s * -0.06, 0, 0.02, s * -0.2, 0.1 * (0.4 + u), 0.05, 0.05), 0.05); }; const m = mesh(f, [-0.32, -0.2, -0.2], [0.32, 0.42, 0.25], 70, k); m.position.set(...p); return grp(m); };
  const arm = (s, el, ha, open, hr = [0, 0, 0]) => { const sh = [s * 0.6, 1.14, 0]; G.add(at(ball(0.155, g), ...sh), limb([sh[0] + (el[0] - sh[0]) * 0.25, sh[1] + (el[1] - sh[1]) * 0.25, el[2] * 0.25], [sh[0] + (el[0] - sh[0]) * 0.8, sh[1] + (el[1] - sh[1]) * 0.8, el[2] * 0.8], 0.1, 0.095), at(ball(0.11, g), ...el), limb([el[0] + (ha[0] - el[0]) * 0.22, el[1] + (ha[1] - el[1]) * 0.22, el[2] + (ha[2] - el[2]) * 0.22], [el[0] + (ha[0] - el[0]) * 0.66, el[1] + (ha[1] - el[1]) * 0.66, el[2] + (ha[2] - el[2]) * 0.66], 0.1, 0.13)); const h = hand([0, 0, 0], open, s); h.position.set(...ha); h.rotation.set(...hr); G.add(h); };
  const hold = (o, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => o && G.add(at(grp(o), x, y, z, rx, ry, rz, s));
  if (pose === "stand") { arm(1, [0.84, 0.78, 0.02], [0.84, 0.38, 0.14], false, [Math.PI, 0, 0]); arm(-1, [-0.84, 0.78, 0.02], [-0.84, 0.38, 0.14], false, [Math.PI, 0, 0]); }
  if (pose === "point") { arm(1, [1.0, 1.22, 0.1], [1.36, 1.58, 0.28], "point", [0, 0, -0.75]); arm(-1, [-0.96, 0.84, -0.04], [-0.68, 0.52, 0.3], false, [0.5, 0, -0.9]); }
  if (pose === "think") { arm(1, [0.92, 0.82, 0.34], [0.4, 1.24, 0.72], false, [0.1, 0, 0.5]); arm(-1, [-0.88, 0.74, 0.26], [-0.2, 0.66, 0.6], false, [0.4, 0, -1.4]); }
  if (pose === "lift") { arm(1, [1.0, 1.2, 0.2], [1.12, 1.7, 0.5], false, [0, 0, -0.1]); arm(-1, [-0.84, 0.78, 0.02], [-0.84, 0.4, 0.16], false, [Math.PI, 0, 0]); hold(right, 1.12, 1.72, 0.56); }
  if (pose === "look") { arm(1, [0.98, 0.98, 0.4], [0.62, 1.46, 0.98], false, [0, 0, 0.3]); arm(-1, [-0.96, 0.84, -0.04], [-0.68, 0.52, 0.3], false, [0.5, 0, -0.9]); hold(right, 0.62, 1.5, 1.04, 0, 0, 0.5, 1.12); }
  if (pose === "shrug") { arm(1, [0.9, 0.82, 0.16], [1.3, 1.08, 0.4], true, [-1.0, 0, -0.75]); arm(-1, [-0.9, 0.82, 0.16], [-1.3, 1.08, 0.4], true, [-1.0, 0, 0.75]); }
  if (pose === "play") { arm(1, [0.92, 0.78, 0.3], [0.44, 0.72, 0.72], false, [0.6, 0, 0.5]); arm(-1, [-0.92, 0.78, 0.3], [-0.44, 0.72, 0.72], false, [0.6, 0, -0.5]); hold(right, 0, 0.76, 0.84, -0.5); }
  if (pose === "run") { arm(1, [0.86, 0.92, -0.42], [0.86, 0.66, 0.0], false, [1.2, 0, 0]); arm(-1, [-0.84, 0.88, 0.36], [-0.62, 1.2, 0.68], false, [0.2, 0, 0]); hold(right, 0.86, 0.66, 0.06); hold(left, -0.62, 1.22, 0.74); }
  if (pose === "wave") { arm(1, [1.0, 1.28, 0.06], [1.2, 1.78, 0.16], true, [0, 0, -0.15]); arm(-1, [-0.88, 0.8, 0.12], [-0.66, 0.5, 0.42], false, [0.9, 0, 0.5]); }
  if (pose === "present") { arm(1, [0.98, 0.92, 0.18], [1.22, 1.26, 0.52], true, [-0.9, 0, -0.5]); arm(-1, [-0.98, 0.92, 0.18], [-1.22, 1.26, 0.52], true, [-0.9, 0, 0.5]); }
  if (pose === "hero") { arm(1, [0.96, 0.84, -0.04], [0.68, 0.52, 0.3], false, [0.5, 0, 0.9]); arm(-1, [-0.96, 0.84, -0.04], [-0.68, 0.52, 0.3], false, [0.5, 0, -0.9]); }
  if (pose === "victory") { arm(1, [0.98, 1.42, 0.04], [0.98, 2.02, 0.12], false, [0, 0, 0]); arm(-1, [-0.98, 1.42, 0.04], [-0.98, 2.02, 0.12], false, [0, 0, 0]); }
  for (const s of [-1, 1]) { const run = pose === "run"; G.add(at(ball(0.13, g), s * 0.22, 0.28, 0)); if (!run) G.add(limb([s * 0.235, 0.2, 0], [s * 0.26, -0.12, 0], 0.115, 0.15)); const boot = mesh((x, y, z) => Math.max(sd.sq(x, y, z - 0.06, 0.2, 0.2, 0.3, 2.6), -y - 0.1), [-0.3, -0.2, -0.35], [0.3, 0.3, 0.45], 80, k); boot.position.set(s * 0.27, -0.32, 0); const sole = mesh((x, y, z) => Math.max(sd.sq(x, 0, z - 0.06, 0.215, 1, 0.315, 2.6), Math.abs(y) - 0.045), [-0.3, -0.1, -0.35], [0.3, 0.1, 0.45], 90, g); sole.position.set(s * 0.27, -0.45, 0);
    if (!run) { G.add(boot, sole); continue; }
    // running: a knee in gold, and the boot turned with the leg
    const [kn, an, rx] = s > 0 ? [[0.25, 0.2, 0.42], [0.26, -0.2, 0.56], -0.35] : [[-0.25, -0.1, -0.24], [-0.26, -0.04, -0.68], 1.25];
    boot.position.set(0, 0.02, 0); sole.position.set(0, -0.11, 0); G.add(limb([s * 0.23, 0.22, 0], kn, 0.115, 0.105), at(ball(0.115, g), ...kn), limb(kn, an, 0.1, 0.13), at(grp(boot, sole), an[0], an[1] - 0.1 * Math.cos(rx), an[2] + 0.1 * Math.sin(rx) * -1, rx)); }
  G.position.y = 0.495; return grp(G);
}
