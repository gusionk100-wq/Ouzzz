// setler.js — the series' other sets, each built into its own Group (a part shows one set at a time and moves the camera):
//   ev     Darius's small old house, inside: plank floor, plaster walls under dark beams, a stone hearth with a fire,
//          a stool by the fire, a table with a bowl and a medicine bottle, Arkhain's cot, a door in the back wall.
//   maden  the mine, seen as a cutaway (a tunnel running left to right, its front open to the camera): rock walls,
//          timber frames, lanterns, rails and a cart; a narrow passage at the right end with the glimmer in its wall.
//          `entrance`: the mine's mouth in a hillside at dusk, 60 m to the right.
//   orman  the forest road at night: a dirt road left to right, dark pines on both sides, bushes along the back.
//          mood 'kizil' turns it into the burning forest of the opening (red sky, fires, embers).
// Every builder returns { g, bg, fog, mood(name)?, frame(t), at: named points in set coordinates }.
// Light is inside each group, so a hidden set lights nothing. Cards (Kagit) are lit by `tint` (see story).
import * as THREE from 'three';
import { stoneTex, woodTex, painted, flat, rng, shade, D } from '/engine/src/paint.js';
import { glow } from '/engine/src/fx.js';
import { plasterTex, logTex, barrel, crate, skyTex } from '/stories/arkhain-seri/koy.js';

const V = (...a) => new THREE.Vector3(...a);
const add = (g, m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tx(c, rep = [1, 1]) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
const box = (g, w, h, d, m, x, y, z) => add(g, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z);
function shadows(g, skip = []) {
  g.traverse(o => { if (o.isMesh && o.material.isMeshLambertMaterial) { o.receiveShadow = true; if (!o.userData.noShadow && !skip.includes(o)) o.castShadow = true; } });
}
function fire(g, x, y, z, s = 1) {                 // a small heap of flames: bright cones that flicker (frame), and a glow
  const fl = [];
  for (let k = 0; k < 5; k++) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(2.4, 1.1 + k * .12, .35) });
    const c = add(g, new THREE.Mesh(new THREE.ConeGeometry(.12 * s, (.45 + (k % 3) * .12) * s, 8), m), x + (k - 2) * .09 * s, y + .2 * s, z + ((k % 2) - .5) * .08 * s);
    c.userData.noShadow = true; fl.push(c);
  }
  const gl = glow(g, V(x, y + .3 * s, z), '#ffa050', 1.6 * s, .8); g.remove(gl); add(g, gl, x, y + .3 * s, z);
  return { fl, gl };
}
const flicker = (f, t, seed = 0) => { f.fl.forEach((c, k) => c.scale.set(1, 1 + Math.sin(t * (19 + k * 3) + seed + k) * .16 + Math.sin(t * 31 + k) * .08, 1)); f.gl.material.opacity = .7 + Math.sin(t * 17 + seed) * .08; };

// ---------------------------------------------------------------- painted textures
function plankTex({ base = '#8a6040', w = 1024, h = 1024, seed = 4, rep = [1, 1] } = {}) {   // floor boards, worn
  const [c, g] = cv(w, h), R = rng(seed), bw = 96;
  for (let x = 0; x < w; x += bw) {
    g.fillStyle = shade(base, .86 + R() * .24); g.fillRect(x, 0, bw, h);
    for (let k = 0; k < 14; k++) { g.globalAlpha = .18; g.strokeStyle = shade(base, .7); g.lineWidth = 2; g.beginPath(); const xx = x + 8 + R() * (bw - 16); g.moveTo(xx, R() * h); g.lineTo(xx + (R() - .5) * 8, R() * h); g.stroke(); }
    g.globalAlpha = .9; g.fillStyle = shade(base, .45); g.fillRect(x, 0, 3, h);
    for (let y = R() * 300; y < h; y += 300 + R() * 300) { g.fillRect(x, y, bw, 3); }
  }
  g.globalAlpha = 1; return tx(c, rep);
}
function rockTex({ base = '#6a5e52', w = 1024, h = 1024, seed = 7, rep = [1, 1], dark = .55 } = {}) {   // broken rock face
  const [c, g] = cv(w, h), R = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 160; k++) {                   // facets: lit top-left, dark crack bottom-right
    const x = R() * w, y = R() * h, r = 30 + R() * 70, n = 5 + (R() * 3 | 0);
    g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .5, rr = r * (.7 + R() * .4); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr * .7); } g.closePath();
    g.fillStyle = shade(base, .82 + R() * .36); g.fill();
    g.strokeStyle = shade(base, dark); g.lineWidth = 3; g.stroke();
    g.globalAlpha = .35; g.strokeStyle = shade(base, 1.3); g.lineWidth = 2; g.beginPath(); g.moveTo(x - r * .6, y - r * .3); g.lineTo(x + r * .1, y - r * .55); g.stroke(); g.globalAlpha = 1;
  }
  return tx(c, rep);
}
function dirtTex({ base = '#5a4a3a', w = 1024, h = 1024, seed = 8, rep = [1, 1], grass = null, road = null } = {}) {
  const [c, g] = cv(w, h), R = rng(seed);
  g.fillStyle = grass || base; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 1600; k++) { g.globalAlpha = .22; g.fillStyle = shade(grass || base, .78 + R() * .4); g.beginPath(); g.ellipse(R() * w, R() * h, 6 + R() * 26, 4 + R() * 12, R() * 3, 0, 6.29); g.fill(); }
  if (road) {                                       // a dirt road across the middle (texture v = depth)
    const [y0, y1] = road;
    for (let y = y0 * h; y < y1 * h; y += 4) { g.globalAlpha = 1; g.fillStyle = shade(base, .9 + R() * .15); g.fillRect(0, y + (R() - .5) * 6, w, 5); }
    for (let k = 0; k < 700; k++) { g.globalAlpha = .3; g.fillStyle = shade(base, .75 + R() * .4); g.beginPath(); g.ellipse(R() * w, (y0 + R() * (y1 - y0)) * h, 6 + R() * 22, 3 + R() * 6, 0, 0, 6.29); g.fill(); }
    g.globalAlpha = .4; g.strokeStyle = shade(base, .7); g.lineWidth = 5;
    for (const o of [.35, .65]) { g.beginPath(); g.moveTo(0, (y0 + (y1 - y0) * o) * h); g.lineTo(w, (y0 + (y1 - y0) * o) * h); g.stroke(); }
  }
  if (grass) for (let k = 0; k < 900; k++) {        // tufts
    const x = R() * w, y = R() * h; if (road && y > road[0] * h - 6 && y < road[1] * h + 6) continue;
    g.globalAlpha = .8; g.strokeStyle = shade(grass, R() < .5 ? .7 : 1.2); g.lineWidth = 2;
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * 4, y); g.lineTo(x + i * 7, y - 10 - R() * 6); g.stroke(); }
  }
  g.globalAlpha = 1; return tx(c, rep);
}
function gradTex(cols, stops = [0, .5, 1]) {
  const [c, g] = cv(16, 512), gr = g.createLinearGradient(0, 0, 0, 512);
  cols.forEach((k, i) => gr.addColorStop(stops[i], D(k))); g.fillStyle = gr; g.fillRect(0, 0, 16, 512); return tx(c);
}

// ================================================================ EV: Darius's house, inside
export function buildEv() {
  const g = new THREE.Group(), R = rng(31), at = {};
  const floor = add(g, new THREE.Mesh(new THREE.PlaneGeometry(8, 7), painted(plankTex({ rep: [2, 2] }))), 0, 0, 0); floor.rotation.x = -Math.PI / 2;
  const wallM = painted(plasterTex({ w: 6, h: 3, seed: 4 }));
  const back = add(g, new THREE.Mesh(new THREE.PlaneGeometry(8, 3.4), wallM), 0, 1.7, -3);
  for (const s of [-1, 1]) { const w = add(g, new THREE.Mesh(new THREE.PlaneGeometry(7, 3.4), painted(plasterTex({ w: 5, h: 3, seed: 6 + s }))), s * 4, 1.7, .5); w.rotation.y = -s * Math.PI / 2; }
  const beamM = flat('#4a3324');
  for (const x of [-3, -1, 1, 3]) box(g, .22, .22, 7, beamM, x, 3.3, .5);           // ceiling beams (no ceiling: the camera looks in)
  box(g, 8, .22, .22, beamM, 0, 3.3, -2.9);
  for (const x of [-3.9, 3.9]) box(g, .2, 3.4, .2, beamM, x, 1.7, -2.9);
  // the door, back wall left: frame, plank leaf on a hinge (dyn), the night outside behind it
  box(g, .14, 2.2, .18, beamM, -2.75, 1.1, -2.95); box(g, .14, 2.2, .18, beamM, -1.65, 1.1, -2.95); box(g, 1.24, .16, .18, beamM, -2.2, 2.25, -2.95);
  const leaf = new THREE.Group(); leaf.position.set(-2.72, 0, -2.92); g.add(leaf);
  box(leaf, 1.0, 2.1, .08, painted(woodTex({ base: '#6e4a2e', plank: 90, vertical: true })), .5, 1.05, 0);
  at.door = leaf;
  const outside = add(g, new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.2), new THREE.MeshBasicMaterial({ map: gradTex(['#0e1834', '#1f2c52', '#2a3046']) })), -2.2, 1.1, -3.05);
  at.outside = outside;
  back.geometry = new THREE.PlaneGeometry(8, 3.4);                                 // the back wall with the door hole cut out
  { const sh = new THREE.Shape(); sh.moveTo(-4, -1.7); sh.lineTo(4, -1.7); sh.lineTo(4, 1.7); sh.lineTo(-4, 1.7); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(-2.75, -1.7); hole.lineTo(-1.65, -1.7); hole.lineTo(-1.65, .5); hole.lineTo(-2.75, .5); hole.closePath(); sh.holes.push(hole);
    const geo = new THREE.ShapeGeometry(sh); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 4) / 8, (uv.getY(i) + 1.7) / 3.4);
    back.geometry = geo; }
  // the window, left wall: a small square of sky with a cross bar
  const win = add(g, new THREE.Mesh(new THREE.PlaneGeometry(1, .9), new THREE.MeshBasicMaterial({ map: gradTex(['#cfe0f0', '#f0e2c0', '#f6d8a8']) })), -3.98, 1.9, -.6); win.rotation.y = Math.PI / 2;
  at.win = win;
  box(g, .08, 1.0, .1, beamM, -3.96, 1.9, -.6); const wb = box(g, .08, .1, 1.1, beamM, -3.96, 1.9, -.6);
  // hearth, back wall right: stone breast and chimney, the fire, a pot
  const st = painted(stoneTex({ base: '#9a8e80', bw: 70, bh: 40, rep: [1.4, 1.2] }));
  box(g, 1.9, 1.2, .7, st, 1.7, .6, -2.65); box(g, 1.3, 2.3, .5, st, 1.7, 2.3, -2.75);
  box(g, 1.2, .8, .1, flat('#1a1210'), 1.7, .5, -2.29);
  box(g, 2.1, .14, .8, flat('#6a5e52'), 1.7, 1.22, -2.62);
  at.fire = fire(g, 1.7, .1, -2.18, .9);
  for (let k = 0; k < 4; k++) add(g, new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .6, 6), flat('#3a2618')), 1.5 + k * .12, .14, -2.45).rotation.z = Math.PI / 2 + (k - 1.5) * .2;
  // the stool by the fire is part of Darius's 'dinlenme' drawing; a low table, a bowl, a bottle
  const wood = painted(woodTex({ base: '#7a5236', plank: 70 }));
  box(g, 1.3, .08, .8, wood, -.6, .72, -1.3); for (const [a, b] of [[-1.15, -1.6], [-.05, -1.6], [-1.15, -1], [-.05, -1]]) box(g, .08, .7, .08, wood, a, .35, b);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(.16, .1, .1, 14), flat('#a8845a')), -.85, .81, -1.25);
  const bottle = new THREE.Group(); add(bottle, new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .16, 10), flat('#4a7a6a')), 0, .08, 0);
  add(bottle, new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .08, 8), flat('#4a7a6a')), 0, .2, 0); add(bottle, new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .03, 8), flat('#8a5a3a')), 0, .25, 0);
  g.add(bottle); bottle.position.set(-.3, .76, -1.2); at.bottle = bottle;
  // Arkhain's cot along the left wall: frame, straw mattress, a blanket
  box(g, .9, .35, 2.1, wood, -3.3, .18, .9); box(g, .82, .14, 1.95, flat('#c8b088'), -3.3, .42, .9);
  box(g, .86, .08, 1.3, flat('#7a4a3a'), -3.3, .52, 1.2); box(g, .5, .1, .3, flat('#e0d4bc'), -3.3, .53, .1);
  // shelves, a jar or two, a hanging herb bundle, a barrel by the door
  box(g, 1.4, .06, .3, wood, -.4, 2.1, -2.85);
  for (let k = 0; k < 4; k++) add(g, new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .2 + R() * .1, 10), flat(['#8a6a4a', '#5a6a5a', '#9a8060', '#6a4a3a'][k])), -.9 + k * .32, 2.24, -2.85);
  barrel(g, -1.2, -2.5, .3); crate(g, 3.3, -2.4, .6, .3);
  // light: the fire (warm, shadows), a dim fill, and the window (day: warm; night: cold moon)
  const fl = new THREE.PointLight(new THREE.Color('#ff9a50'), 7, 9, 1.4); fl.position.set(1.7, .9, -1.6); fl.castShadow = true;
  fl.shadow.mapSize.set(1024, 1024); fl.shadow.bias = -.002; g.add(fl);
  const fill = new THREE.HemisphereLight(new THREE.Color('#8a7a70'), new THREE.Color('#3a2a20'), .9); g.add(fill);
  const wl = new THREE.DirectionalLight(new THREE.Color('#ffe8c8'), 1.2); wl.position.set(-8, 4, -1); wl.target.position.set(0, 0, -1); g.add(wl, wl.target);
  shadows(g, [floor, back]);
  const bg = new THREE.Color('#120c0a');
  return { g, bg, fog: null, at, fireLight: fl,
    mood(name) {                                    // 'day' | 'night'
      const n = name === 'night';
      fill.intensity = n ? .7 : 1.6; fill.color.set(n ? '#5a5a80' : '#8a7a70');
      wl.color.set(n ? '#7f90d0' : '#ffe8c8'); wl.intensity = n ? .3 : .6;
      win.material.map = n ? gradTex(['#0e1834', '#1f2c52', '#2a3046']) : gradTex(['#cfe0f0', '#f0e2c0', '#f6d8a8']); win.material.needsUpdate = true;
      fl.intensity = n ? 8 : 5;
      return { bg, fog: null };
    },
    frame(t) { flicker(at.fire, t); fl.intensity *= 1; fl.position.y = .9 + Math.sin(t * 13) * .03; } };
}

// ================================================================ MADEN: the mine (cutaway tunnel) and its mouth at dusk
export function buildMaden() {
  const g = new THREE.Group(), R = rng(41), at = {};
  const rockM = painted(rockTex({ rep: [6, 1.2] })), rockD = painted(rockTex({ base: '#4e463e', seed: 9, rep: [4, 2], dark: .45 }));
  // floor, back wall, ceiling band; the narrow passage at the right (x 9..16) is lower and closer
  const fl = add(g, new THREE.Mesh(new THREE.PlaneGeometry(40, 8), painted(dirtTex({ base: '#5c5046', rep: [5, 1] }))), -2, 0, 0); fl.rotation.x = -Math.PI / 2;
  const back = add(g, new THREE.Mesh(new THREE.PlaneGeometry(26, 4.2), rockM), -5, 2.1, -2.6);
  const ceil = add(g, new THREE.Mesh(new THREE.PlaneGeometry(26, 5), rockD), -5, 3.6, 0); ceil.rotation.x = Math.PI / 2;
  // the passage: back wall nearer (z -1.6), ceiling 2.6 m, walls of jagged blocks
  const pback = add(g, new THREE.Mesh(new THREE.PlaneGeometry(9, 3), painted(rockTex({ base: '#5e544a', seed: 12, rep: [2.4, 1] }))), 12.5, 1.5, -1.6);
  const pceil = add(g, new THREE.Mesh(new THREE.PlaneGeometry(9, 4), rockD), 12.5, 2.6, .4); pceil.rotation.x = Math.PI / 2;
  const blockM = flat('#5a5048', { flatShading: true });
  for (let k = 0; k < 70; k++) {                    // jagged rock lumps along the walls and the floor edge
    const x = -17 + R() * 33, inP = x > 8, z = inP ? -1.5 + R() * .3 : -2.5 + R() * .4, y = R() < .5 ? R() * .5 : (inP ? 2.3 : 3.3) + R() * .4;
    const m = add(g, new THREE.Mesh(new THREE.IcosahedronGeometry(.25 + R() * .45, 0), blockM), x, y, z); m.rotation.set(R() * 3, R() * 3, R() * 3); m.scale.y = .6 + R() * .5;
  }
  // a dividing rock between the tunnel and the passage (the passage mouth)
  const div = add(g, new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), blockM), 8.2, 3.2, -1); div.scale.set(1, .9, 1.6);
  // timber frames every 3.2 m in the tunnel, lighter ones in the passage
  const tim = painted(logTex()), timD = flat('#5a3e2a');
  const lanterns = [];
  for (let x = -16; x <= 6; x += 3.2) {
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(.11, .13, 3.4, 8), tim), x, 1.7, -2.2);   // back posts only: the front is open to the camera
    box(g, .24, .24, 2.6, timD, x, 3.35, -1.1);
  }
  for (let x = 10; x <= 15; x += 2.6) { add(g, new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 2.5, 8), tim), x, 1.25, -1.35); box(g, .18, .18, 2.4, timD, x, 2.45, -.4); }
  // lanterns: a box with a warm core, each a point light (two with shadows)
  for (const [x, sh] of [[-12.8, false], [-6.4, true], [0, false], [5.2, true], [12.6, false]]) {
    const y = x > 8 ? 2.05 : 2.85, z = x > 8 ? -1.2 : -1.9;
    box(g, .2, .26, .2, flat('#2a2420'), x + 1.6, y, z);
    const core = add(g, new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(2.6, 1.6, .7) })), x + 1.6, y, z); core.userData.noShadow = true;
    const gl = glow(g, V(x + 1.6, y, z), '#ffb060', 1.3, .75); g.remove(gl); add(g, gl, x + 1.6, y, z);
    const l = new THREE.PointLight(new THREE.Color('#ffb070'), x > 8 ? 12 : 20, 11, 1.3); l.position.set(x + 1.6, y - .1, z + .4);
    if (sh) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.002; }
    g.add(l); lanterns.push({ l, gl, base: l.intensity, x });
  }
  // rails and sleepers, a cart with ore, a pile of rubble, a second pickaxe and a bucket
  for (const z of [.35, .95]) box(g, 24, .06, .07, flat('#4a4440'), -5, .05, z);
  for (let x = -16.5; x < 7; x += .7) box(g, .16, .05, 1.1, flat('#4a3424'), x, .02, .65);
  const cart = new THREE.Group(); g.add(cart); cart.position.set(-8.5, 0, .65);
  box(cart, 1.5, .7, .9, painted(woodTex({ base: '#6a4a30', plank: 60 })), 0, .55, 0);
  for (const [a, b] of [[-.5, -.48], [.5, -.48], [-.5, .48], [.5, .48]]) add(cart, new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .08, 12), flat('#2e2a28')), a, .16, b).rotation.x = Math.PI / 2;
  for (let k = 0; k < 9; k++) { const m = add(cart, new THREE.Mesh(new THREE.IcosahedronGeometry(.16 + R() * .1, 0), flat('#6a6058', { flatShading: true })), (R() - .5) * 1.1, .95, (R() - .5) * .6); m.rotation.set(R() * 3, R() * 3, 0); }
  for (let k = 0; k < 14; k++) { const m = add(g, new THREE.Mesh(new THREE.IcosahedronGeometry(.1 + R() * .22, 0), blockM), 2.5 + R() * 2.2, .08, -1.9 + R() * 1); m.rotation.set(R() * 3, R() * 3, 0); }
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(.18, .14, .3, 12), flat('#5a4a3a')), -3.2, .15, -1.7);
  // the outcrop at the passage's end (x≈14.8): a heap of rock against the wall with a niche low on its left face, where
  // the glimmer is; small stones cover the niche (dyn: they are pulled away). at.niche = where the shard lies.
  const outM = flat('#5e544c', { flatShading: true });
  for (let k = 0; k < 9; k++) { const m = add(g, new THREE.Mesh(new THREE.IcosahedronGeometry(.45 + R() * .35, 0), outM), 15 + (R() - .3) * .9, .3 + R() * 1.4, -1.1 + (R() - .5) * .6); m.rotation.set(R() * 3, R() * 3, R() * 3); }
  at.niche = V(14.42, .22, -.62);
  add(g, new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#0c0807' })), 14.5, .22, -.66).scale.set(.6, .9, .7);
  at.glim = glow(g, at.niche.clone(), '#ff5a46', .45, 0); g.remove(at.glim); add(g, at.glim, 14.36, .22, -.58);
  at.stones = [];
  for (let k = 0; k < 8; k++) {
    const m = add(g, new THREE.Mesh(new THREE.IcosahedronGeometry(.07 + R() * .06, 0), flat('#6a6058', { flatShading: true })), 14.34 + R() * .06, .1 + R() * .25, -.72 + R() * .2);
    m.rotation.set(R() * 3, R() * 3, 0); m.userData.home = m.position.clone(); m.userData.v = V(-.6 - R() * .8, .3 + R() * .5, .2 + R() * .6); at.stones.push(m);
  }
  const lightP = new THREE.PointLight(new THREE.Color('#ff4a3a'), 0, 3, 2); lightP.position.set(14.1, .45, -.3); g.add(lightP); at.redLight = lightP;
  const amb = new THREE.HemisphereLight(new THREE.Color('#8a8090'), new THREE.Color('#3a3028'), 1.2); g.add(amb);

  // ---- the mouth, 60 m right: a hillside at dusk with a timber portal into the dark
  const E = new THREE.Group(); E.position.set(60, 0, 0); g.add(E); at.entrance = E;
  const eg = add(E, new THREE.Mesh(new THREE.PlaneGeometry(70, 50), painted(dirtTex({ base: '#6a5a48', grass: '#5a6a3e', rep: [3, 3], road: [.47, .53], seed: 14 }))), 0, 0, 0); eg.rotation.x = -Math.PI / 2;
  // the hillside: a rock face behind the portal, then big broken rocks stacked into a ridge
  const face = add(E, new THREE.Mesh(new THREE.PlaneGeometry(16, 7), painted(rockTex({ base: '#7a6a5a', seed: 21, rep: [3, 1.4] }))), 0, 3.5, -3.3);
  const ridgeM = flat('#6e6052', { flatShading: true }), ridgeG = flat('#4e6a3e', { flatShading: true });
  for (let k = 0; k < 26; k++) {
    const x = -14 + k * 1.1 + R() * .6, top = 6.2 - Math.abs(x) * .22 + R() * 1.2;
    const m = add(E, new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 + R() * 1.2, 0), ridgeM), x, top, -4.4 - R() * 1.5); m.rotation.set(R() * 3, R() * 3, R() * 3); m.scale.y = .8 + R() * .4;
    if (R() < .4) { const gtuft = add(E, new THREE.Mesh(new THREE.IcosahedronGeometry(.7 + R() * .5, 1), ridgeG), x + (R() - .5), top + 1.1, -4.6); gtuft.scale.y = .5; }
  }
  for (let k = 0; k < 8; k++) { const m = add(E, new THREE.Mesh(new THREE.IcosahedronGeometry(1 + R(), 0), ridgeM), (R() < .5 ? -1 : 1) * (6 + R() * 6), .5 + R() * 1.5, -3 - R() * 2); m.rotation.set(R() * 3, R() * 3, 0); }
  const hill = face;
  const mouth = add(E, new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3), new THREE.MeshBasicMaterial({ color: '#0a0806' })), 0, 1.5, -3.15);
  for (const s of [-1, 1]) add(E, new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, 3.3, 8), tim), s * 1.4, 1.65, -3);
  box(E, 3.4, .3, .32, timD, 0, 3.3, -3);
  for (let k = 0; k < 22; k++) { const m = add(E, new THREE.Mesh(new THREE.IcosahedronGeometry(.3 + R() * .7, 0), flat('#6e6052', { flatShading: true })), (R() - .5) * 14, R() * .3, -3.5 - R() * 4); m.rotation.set(R() * 3, R() * 3, 0); }
  for (const [x, z, s] of [[-6, -6, 1.2], [7, -7, 1.4], [-9, -2, 1]]) pine(E, x, z, s, '#3e5a3a');
  const etorch = add(E, new THREE.Mesh(new THREE.ConeGeometry(.09, .3, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(2.2, 1.3, .5) })), 1.9, 2.4, -2.8);
  add(E, new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 2.3, 8), timD), 1.9, 1.15, -2.8);
  const eg2 = glow(E, V(1.9, 2.4, -2.8), '#ffb060', 1.1, .7); E.remove(eg2); add(E, eg2, 1.9, 2.4, -2.8);
  const dusk = new THREE.DirectionalLight(new THREE.Color('#ffa070'), 3.2); dusk.position.set(40, 10, 20); dusk.target.position.set(60, 0, -4);
  dusk.castShadow = true; dusk.shadow.mapSize.set(2048, 2048); Object.assign(dusk.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80 }); dusk.shadow.bias = -.0005;
  g.add(dusk, dusk.target);
  const eh = new THREE.HemisphereLight(new THREE.Color('#9a90c8'), new THREE.Color('#4a3a30'), 1.7); E.add(eh);
  const tl = new THREE.PointLight(new THREE.Color('#ffa060'), 6, 7, 1.6); tl.position.set(1.9, 2.3, -2.3); E.add(tl);
  shadows(g, [fl, back, ceil, pceil, pback, eg, face]);
  const bgIn = new THREE.Color('#050404'), bgOut = gradTex(['#2a2a5a', '#8a5a7a', '#e89a6a']);
  const fogIn = new THREE.Fog(new THREE.Color('#0a0806'), 10, 34), fogOut = new THREE.Fog(new THREE.Color('#6a5470'), 30, 90);
  return { g, at, bg: bgIn, fog: fogIn, inside: { bg: bgIn, fog: fogIn }, outside: { bg: bgOut, fog: fogOut },
    frame(t) {
      for (const L of lanterns) { const f = 1 + Math.sin(t * 9 + L.x) * .05 + Math.sin(t * 23 + L.x * 2) * .03; L.l.intensity = L.base * f; L.gl.material.opacity = .75 * f; }
      etorch.scale.set(1, 1 + Math.sin(t * 21) * .1, 1);
    } };
}

// ================================================================ ORMAN: the forest road at night
export function pine(g, x, z, s = 1, col = '#24382c') {
  const R = rng(Math.round(x * 31 + z * 17 + 999));
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(.1 * s, .16 * s, 2.4 * s, 8), flat('#3a2a20')), x, 1.2 * s, z);
  for (let k = 0; k < 4; k++) {
    const r = (1.25 - k * .24) * s, h = (1.5 - k * .15) * s;
    const c = add(g, new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), flat(shade(col, .9 + R() * .25), { flatShading: true })), x, (1.4 + k * .75) * s + h * .3, z);
    c.rotation.y = R() * 3;
  }
}
function bush(g, x, z, s = 1, col = '#2e4630') {
  const b = new THREE.Group(); b.position.set(x, 0, z); g.add(b); const R = rng(Math.round(x * 13 + z * 7 + 77));
  for (let k = 0; k < 5; k++) add(b, new THREE.Mesh(new THREE.IcosahedronGeometry((.35 + R() * .25) * s, 1), flat(shade(col, .85 + R() * .3), { flatShading: true })), (R() - .5) * 1.1 * s, (.3 + R() * .3) * s, (R() - .5) * .5 * s);
  return b;
}
export function buildOrman() {
  const g = new THREE.Group(), R = rng(51), at = {};
  const ground = add(g, new THREE.Mesh(new THREE.PlaneGeometry(120, 60), painted(dirtTex({ base: '#6a5a46', grass: '#3e5034', rep: [6, 3], road: [.47, .53], seed: 3 }))), 0, 0, -8);
  ground.rotation.x = -Math.PI / 2; ground.position.z = 0;              // the texture's road band lies along x, centred on z = 0
  // trees: a dense band behind the road, a sparser one in front (dark silhouettes that frame the shot)
  for (let k = 0; k < 110; k++) { const x = -55 + R() * 110, z = -4 - R() * 22; pine(g, x, z, .9 + R() * .9); }
  for (let k = 0; k < 22; k++) { const x = -55 + R() * 110, z = 4.5 + R() * 6; if (Math.abs(x) < 3 && z < 7) continue; pine(g, x, z, .8 + R() * .6, '#1a2620'); }
  at.bushes = [];
  for (let k = 0; k < 30; k++) { const x = -40 + k * 2.8 + R(), b = bush(g, x, -2.8 - R() * .8, .9 + R() * .5); at.bushes.push(b); }
  for (let k = 0; k < 18; k++) bush(g, -40 + R() * 80, 3.2 + R() * 1.5, .8 + R() * .5, '#22362a');
  for (let k = 0; k < 26; k++) { const m = add(g, new THREE.Mesh(new THREE.IcosahedronGeometry(.08 + R() * .16, 0), flat('#6a645a', { flatShading: true })), -40 + R() * 80, .05, (R() < .5 ? -1 : 1) * (1.6 + R() * .8)); m.rotation.set(R() * 3, R() * 3, 0); }
  // the moon: a cold key with shadows from behind-left, a dim blue fill
  const moon = new THREE.DirectionalLight(new THREE.Color('#a8b8ff'), 2.6); moon.position.set(-20, 26, -30); moon.target.position.set(0, 0, 0);
  moon.castShadow = true; moon.shadow.mapSize.set(4096, 4096); Object.assign(moon.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 }); moon.shadow.bias = -.0005; moon.shadow.normalBias = .04;
  g.add(moon, moon.target);
  const fill = new THREE.HemisphereLight(new THREE.Color('#5a6aaa'), new THREE.Color('#2a2a34'), 1.5); g.add(fill);
  // the burning forest of the opening: fires among the far trees, red light low, embers (story adds the smoke)
  const fires = [];
  for (const [x, z] of [[-9, -9], [-3, -14], [4, -10], [10, -13], [15, -8], [-15, -12]]) { const f = fire(g, x, 0, z, 2.2); fires.push(f); }
  const redL = []; for (const [x, z] of [[-6, -8], [6, -9]]) { const l = new THREE.PointLight(new THREE.Color('#ff4a2a'), 0, 30, 1.2); l.position.set(x, 2.5, z); g.add(l); redL.push(l); }
  shadows(g, [ground]);
  const skyN = skyTex(['#070b1e', '#121c3c', '#26305a', '#2e3456'], true), skyR = gradTex(['#1a0606', '#6a1a10', '#d0502a'], [0, .55, 1]);
  const fogN = new THREE.Fog(new THREE.Color('#161e3a'), 18, 70), fogR = new THREE.Fog(new THREE.Color('#3a1210'), 10, 50);
  let red = false;
  return { g, at, bg: skyN, fog: fogN, moon,
    mood(name) {                                    // 'night' | 'kizil'
      red = name === 'kizil';
      for (const f of fires) { f.fl.forEach(c => c.visible = red); f.gl.visible = red; }
      for (const l of redL) l.intensity = red ? 40 : 0;
      moon.color.set(red ? '#ff8a60' : '#a8b8ff'); moon.intensity = red ? .8 : 2.6;
      fill.color.set(red ? '#8a3a2a' : '#4a5a9a'); fill.groundColor.set(red ? '#2a0a08' : '#1a1a22'); fill.intensity = red ? 1.1 : 1.5;
      return red ? { bg: skyR, fog: fogR } : { bg: skyN, fog: fogN };
    },
    frame(t) { if (red) fires.forEach((f, i) => flicker(f, t, i * 1.7)); } };
}
