// A quick look with the normal renderer, to check shapes before the slow, good picture.
import { THREE } from "./kit.js"; const K = {};
export async function quick({ scene, camera, w, h, tone, exposure = 1 }) {
  const R = K.R ??= new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true }); document.body.append(R.domElement); R.setPixelRatio(1); R.setSize(w, h); R.toneMapping = tone ?? THREE.NeutralToneMapping; R.toneMappingExposure = exposure; R.shadowMap.enabled = true; const t = performance.now();
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromEquirectangular(scene.environment).texture; scene.environmentIntensity = 0.8;
  const l = new THREE.DirectionalLight("#fff3e2", 2.2); l.position.set(-4, 7, 7); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -9, right: 9, top: 9, bottom: -3 }); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; scene.add(l);
  const r = new THREE.DirectionalLight("#ffe0ae", 2.5); r.position.set(5, 4, -4); scene.add(r); scene.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  R.render(scene, camera); return { url: R.domElement.toDataURL("image/png"), ms: Math.round(performance.now() - t) };
}
