// The first drawing of a 3D scene, without stopping the page. Drawing straight away makes the browser wait until every graphics program is translated (up to two seconds). Here they are translated in the background, then used once each with a breath in between.
export async function warm(R, scene, cam) {
  await R.compileAsync(scene, cam); const all = [], first = new Map(); scene.traverseVisible((o) => { if (o.isMesh || o.isSprite || o.isPoints) { all.push([o, o.layers.mask]); const k = o.material.uuid + !!o.morphTargetInfluences; if (!first.has(k)) first.set(k, o); } });
  for (const one of [null, ...first.values()]) { for (const [o, m] of all) o.layers.mask = o === one ? m : 0; /* layers, not "visible": that would hide the parts inside as well */ R.render(scene, cam); for (const [o, m] of all) o.layers.mask = m; await new Promise((r) => setTimeout(r, 30)); }
}
