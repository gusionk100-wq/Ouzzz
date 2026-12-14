// odin/sets.js — the seven sets of "What if Odin raised you?" (16:9). Each lives far from the others in x.
// VILLAGE x 0 · CABIN x 100 · EDGE x 200 · WELL x 300 · JOTUNHEIM x 400 · CAVE x 500 · RAGNAROK x 600
import * as THREE from 'three';
import { rng, shade, stoneTex, woodTex } from '/engine/src/paint.js';
import { D } from '/engine/src/vista.js';
import { glow, addBlend } from '/engine/src/fx.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, keySpot, pointKey, card } from '/stories/misir/lib.js';
import { runeGlow, runeCarve, chartCanvas } from './creatures.js';

export const X = { vil: 0, cab: 100, edg: 200, wel: 300, jot: 400, cav: 500, rag: 600 };
const emis = (r, g, b) => new THREE.MeshBasicMaterial({ color: HDR(r, g, b) });

// ------------------------------------------------------------------ textures
export function snowTex(rep = [1, 1], { base = '#e8eef8', blue = '#b8c8e8', seed = 3 } = {}) {
  const [c, g] = cv(512, 512); g.fillStyle = D(base); g.fillRect(0, 0, 512, 512); const R = rng(seed);
  for (let i = 0; i < 90; i++) { g.globalAlpha = .18; g.fillStyle = D(blue); g.beginPath(); g.ellipse(R() * 512, R() * 512, 30 + R() * 90, 8 + R() * 20, (R() - .5) * .4, 0, 6.29); g.fill(); }
  g.globalAlpha = .5; g.fillStyle = D('#ffffff'); for (let i = 0; i < 300; i++) { g.fillRect(R() * 512, R() * 512, 2, 2); }
  g.globalAlpha = 1; return tx(c, rep);
}
function logTex(rep, { base = '#8a5a3a', log = 46 } = {}) {      // stacked round logs: a light middle, dark gaps
  const [c, g] = cv(512, 512); const R = rng(7);
  for (let y = 0; y < 512; y += log) {
    const gr = g.createLinearGradient(0, y, 0, y + log); gr.addColorStop(0, D(shade(base, .62))); gr.addColorStop(.3, D(shade(base, 1.12))); gr.addColorStop(.7, D(shade(base, .95))); gr.addColorStop(1, D(shade(base, .5)));
    g.fillStyle = gr; g.fillRect(0, y, 512, log);
    g.strokeStyle = D(shade(base, .72)); g.lineWidth = 2; g.globalAlpha = .5;
    for (let k = 0; k < 4; k++) { const yy = y + 8 + R() * (log - 16), x0 = R() * 400; g.beginPath(); g.moveTo(x0, yy); g.lineTo(x0 + 60 + R() * 120, yy + (R() - .5) * 3); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = D(shade(base, .32)); g.fillRect(0, y + log - 3, 512, 3);
  }
  return tx(c, rep);
}
function iceTex(rep, { base = '#9fc8f0', seed = 5 } = {}) {
  const [c, g] = cv(512, 512); const R = rng(seed); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, D('#d8f0ff')); gr.addColorStop(1, D(base)); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = D('#6a98c8'); g.lineWidth = 2.5; g.globalAlpha = .5;
  for (let i = 0; i < 26; i++) { let x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - .5) * 90; y += R() * 60; g.lineTo(x, y); } g.stroke(); }
  g.globalAlpha = .35; g.fillStyle = D('#ffffff'); for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(R() * 512, R() * 512, 20 + R() * 40, 4 + R() * 6, -.5, 0, 6.29); g.fill(); }
  g.globalAlpha = 1; return tx(c, rep);
}
function rockTex(rep, { base = '#5a5a74', seed = 9 } = {}) {
  const [c, g] = cv(512, 512); const R = rng(seed); g.fillStyle = D(base); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { g.globalAlpha = .25; g.fillStyle = D(shade(base, .7 + R() * .6)); g.beginPath(); g.ellipse(R() * 512, R() * 512, 30 + R() * 70, 20 + R() * 40, R() * 3, 0, 6.29); g.fill(); }
  g.globalAlpha = .5; g.strokeStyle = D(shade(base, .55)); g.lineWidth = 3;
  for (let i = 0; i < 18; i++) { let x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (R() - .5) * 80; y += (R() - .5) * 80; g.lineTo(x, y); } g.stroke(); }
  g.globalAlpha = 1; return tx(c, rep);
}
// a night sky dome with stars and (optionally) an aurora band and a far painted silhouette (mountains / the world tree)
export function nightSky(r, { top = '#0e1238', mid = '#26307a', low = '#5a5aa8', aurora = 0, tree = false, stars = 500, seed = 4, mtn = '#2a2f62', red = 0 } = {}) {
  const [c, g] = cv(2048, 1024); const R = rng(seed);
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, D(top)); gr.addColorStop(.36, D(mid)); gr.addColorStop(.5, D(low)); gr.addColorStop(1, D(shade(low, .6)));
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < stars; i++) { g.fillStyle = D('#f4f0ff', .3 + R() * .7); g.beginPath(); g.arc(R() * 2048, R() * 470, .7 + R() * 1.6, 0, 6.29); g.fill(); }
  if (aurora) for (let k = 0; k < 3; k++) {
    g.globalAlpha = .28 * aurora; const ag = g.createLinearGradient(0, 120, 0, 380); ag.addColorStop(0, 'rgba(0,0,0,0)'); ag.addColorStop(.5, D(['#6af0b0', '#5ad8e0', '#a87ae8'][k])); ag.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = ag; g.beginPath(); g.moveTo(0, 300); for (let x = 0; x <= 2048; x += 32) g.lineTo(x, 200 + 60 * Math.sin(x * .004 + k * 2) + 30 * Math.sin(x * .011 + k)); g.lineTo(2048, 420); for (let x = 2048; x >= 0; x -= 32) g.lineTo(x, 330 + 50 * Math.sin(x * .005 + k * 1.3)); g.closePath(); g.fill();
  }
  g.globalAlpha = 1;
  // far mountains along the horizon
  g.fillStyle = D(mtn); g.beginPath(); g.moveTo(0, 520); for (let x = 0; x <= 2048; x += 24) g.lineTo(x, 470 - Math.abs(Math.sin(x * .006 + seed)) * 70 - Math.abs(Math.sin(x * .021)) * 24); g.lineTo(2048, 1024); g.lineTo(0, 1024); g.closePath(); g.fill();
  if (tree) {                                                     // Yggdrasil: a vast tree far away on the horizon, its crown full of tiny lights (the nine worlds)
    g.fillStyle = D('#2c2e70'); const cx = 1024, base = 800, sc = 1.0;
    g.beginPath(); g.moveTo(cx - 60, base); g.bezierCurveTo(cx - 45, base - 60, cx - 80, base - 110, cx - 25, base - 160); g.lineTo(cx + 25, base - 160); g.bezierCurveTo(cx + 80, base - 110, cx + 45, base - 60, cx + 60, base); g.closePath(); g.fill();
    for (let k = 0; k < 34; k++) { const a = -Math.PI * (.03 + R() * .94), rr = (120 + R() * 140) * sc; g.beginPath(); g.ellipse(cx + Math.cos(a) * rr * 1.4, base - 200 + Math.sin(a) * rr * .45, (90 + R() * 80) * sc, (40 + R() * 40) * sc, 0, 0, 6.29); g.fill(); }
    for (let k = 0; k < 9; k++) { const a = -Math.PI * (.12 + k * .095), rr = 180 * sc; const x = cx + Math.cos(a) * rr * 1.5, y = base - 215 + Math.sin(a) * rr * .5;
      const gg = g.createRadialGradient(x, y, 0, x, y, 30); gg.addColorStop(0, D('#fff4c0')); gg.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = gg; g.beginPath(); g.arc(x, y, 30, 0, 6.29); g.fill(); g.fillStyle = D('#2c2e70'); }
  }
  if (red) { g.globalAlpha = red; const rg = g.createLinearGradient(0, 0, 0, 560); rg.addColorStop(0, D('#3a0c1a')); rg.addColorStop(.6, D('#c8402a')); rg.addColorStop(1, D('#ffb060')); g.fillStyle = rg; g.fillRect(0, 0, 2048, 560); g.globalAlpha = 1; }
  const m = new THREE.MeshBasicMaterial({ map: tx(c), side: THREE.BackSide, fog: false, depthWrite: false });
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24, 0, Math.PI * 2, 0, Math.PI * .62), m); s.userData.noShadow = true; s.rotation.y = Math.PI / 2;
  return s;
}
// a pine: a dark trunk and three snowy cones
function pine(g, x, z, h = 4, seed = 1) {
  const R = rng(seed), grp = new THREE.Group(); grp.position.set(x, 0, z); g.add(grp);
  cyl(.12 * h / 4, .16 * h / 4, h * .3, flat('#4a3a3a'), 0, h * .15, 0, grp, 8);
  const green = flat('#2e5a5a'), snow = flat('#e8eef8');
  for (let k = 0; k < 3; k++) { const y = h * (.28 + k * .2), r = h * (.3 - k * .07);
    cyl(0, r, h * .32, green, 0, y + h * .14, 0, grp, 9); const sn = cyl(0, r * .62, h * .16, snow, 0, y + h * .24, 0, grp, 9); sn.position.y += h * .02; }
  grp.rotation.y = R() * 6; return grp;
}
// a falling-snow wisp set: specks drifting down inside a box around (cx, cz)
export function snowfall(smoke, cx, cz, { w = 14, d = 10, h = 6, n = 240, on = () => true, size = .05, speed = .08, wind = .3 } = {}) {
  for (let k = 0; k < 4; k++) smoke.wisps.push({ n: n / 4, size, alpha: .95, seed: k * 3 + 1, speed, on, path: (u, t, i) => {
    const a = (i * 12.9898 + k * 7.1) % 1, b = (i * 78.233 + k * 3.7) % 1, j = Math.sin(i * 3.1 + k);
    return [cx + (a - .5) * w + wind * u * 2 + Math.sin(t * .8 + i) * .12, h * (1 - u), cz + (b - .5) * d + j * .2]; } });
}

// ------------------------------------------------------------------ VILLAGE (x 0): a log house at night in the snow; the door in its front (z -3)
export function buildVillage(scene) {
  const g = new THREE.Group(); g.position.x = X.vil; scene.add(g); const P = { g, lights: [] };
  plane(60, 60, painted(snowTex([12, 12])), 0, 0, 0, g, { rx: -Math.PI / 2 });
  g.add(P.sky = nightSky(60, { aurora: 1, seed: 7 }));
  // the house front: log wall with a door hole and a window hole (one ShapeGeometry), a gable, a snowy roof
  const wallM = painted(logTex([1 / 4, 1 / 4]), { side: THREE.DoubleSide });
  const sh = new THREE.Shape(); sh.moveTo(-4, 0); sh.lineTo(4, 0); sh.lineTo(4, 3); sh.lineTo(0, 4.6); sh.lineTo(-4, 3); sh.closePath();
  for (const [x0, y0, x1, y1] of [[-.6, 0, .6, 2.15], [-2.9, 1.0, -1.7, 2.0], [1.7, 1.0, 2.9, 2.0]]) { const h = new THREE.Path(); h.moveTo(x0, y0); h.lineTo(x0, y1); h.lineTo(x1, y1); h.lineTo(x1, y0); h.closePath(); sh.holes.push(h); }
  const front = new THREE.Mesh(new THREE.ShapeGeometry(sh), wallM); front.position.set(0, 0, -3); g.add(front);
  box(8.2, .3, 6, flat('#5a3a2a'), 0, 0, -6.2, g).visible = false;
  const roofM = flat('#5a3a30'), snowM = flat('#eef2fa');
  for (const s of [-1, 1]) { const r = box(5.2, .22, 6.6, roofM, s * 2.15, 3.85, -6.1, g); r.rotation.z = -s * .62; const sn = box(5.2, .12, 6.6, snowM, s * 2.2, 3.98, -6.1, g); sn.rotation.z = -s * .62; }
  box(8, 3, .3, wallM, 0, 1.5, -9.2, g); for (const s of [-1, 1]) box(.3, 3, 6.2, wallM, s * 4, 1.5, -6.1, g);
  // the interior behind the door: warm light, a hearth glow
  box(7.6, 2.9, .1, flat('#8a5a3a'), 0, 1.45, -8.9, g); plane(7.6, 6, flat('#7a5a3a'), 0, .02, -6.1, g, { rx: -Math.PI / 2 });
  P.hearth = plane(1.6, 1.0, emis(3.2, 1.6, .5), .8, .6, -8.8, g);
  // door frame + the door (hinged on its left post, opens inward)
  const frameM = flat('#4a2e22'); for (const x of [-.68, .68]) box(.16, 2.3, .22, frameM, x, 1.15, -2.98, g); box(1.52, .18, .24, frameM, 0, 2.24, -2.98, g);
  P.doorPivot = new THREE.Group(); P.doorPivot.position.set(-.6, 0, -3.02); g.add(P.doorPivot);
  const dm = painted(woodTex({ base: '#7a4a2e', plank: 96, vertical: true, rep: [1, 1] }));
  const door = box(1.2, 2.14, .08, dm, .6, 1.07, 0, P.doorPivot); box(1.1, .1, .1, flat('#3a2a2a'), .6, .5, .05, P.doorPivot); box(1.1, .1, .1, flat('#3a2a2a'), .6, 1.6, .05, P.doorPivot);
  cyl(.04, .04, .1, flat('#c8a050'), 1.05, 1.05, .1, P.doorPivot, 10).rotation.x = Math.PI / 2; void door;
  // windows: warm glass with a cross
  for (const x of [-2.3, 2.3]) { plane(1.2, 1.0, emis(2.4, 1.35, .55), x, 1.5, -3.1, g); box(1.2, .07, .06, frameM, x, 1.5, -3.0, g); box(.07, 1.0, .06, frameM, x, 1.5, -3.0, g);
    box(1.4, .12, .3, frameM, x, .95, -2.92, g); box(1.4, .08, .34, snowM, x, 1.02, -2.9, g); }
  P.winGlow = [glow(scene, [X.vil - 2.3, 1.5, -2.9], '#ffb060', 2.6, .5), glow(scene, [X.vil + 2.3, 1.5, -2.9], '#ffb060', 2.6, .5)];
  // a torch by the door
  cyl(.04, .05, .5, flat('#4a3a2a'), .95, 2.05, -2.85, g, 8);
  P.flame = new THREE.Mesh(new THREE.ConeGeometry(.07, .26, 10), emis(3.6, 2.0, .6)); P.flame.position.set(.95, 2.42, -2.85); g.add(P.flame);
  P.torchGlow = glow(scene, [X.vil + .95, 2.42, -2.8], '#ffb050', 1.6, .8);
  P.torch = pointKey('#ffb070', 3.2, [X.vil + .95, 2.5, -2.55], { decay: 1.2, far: 20 }); scene.add(P.torch); P.lights.push(P.torch);
  P.doorL = new THREE.PointLight('#ffa860', 0, 7, 1.4); P.doorL.position.set(X.vil, 1.4, -3.6); scene.add(P.doorL); P.lights.push(P.doorL);
  // moon: the cool key from the front left
  P.moon = keySpot('#b8c8ff', 1.6, [X.vil - 14, 16, 12], [X.vil, 0, -3], .5, { far: 60 }); scene.add(P.moon, P.moon.target); P.lights.push(P.moon);
  P.hemi = new THREE.HemisphereLight('#7088e0', '#3a3a6a', .85); scene.add(P.hemi); P.lights.push(P.hemi);
  // pines, a fence, a woodpile
  [[-7, -4], [-9, -1], [7.5, -5], [9, -1.5], [-12, -8], [12, -8], [-6, 4], [8, 5], [-14, 2], [15, 3]].forEach(([x, z], i) => pine(g, x, z, 3.5 + (i % 3), i + 2));
  for (let k = 0; k < 7; k++) { box(.1, 1.0, .1, flat('#5a4030'), -4.4 - k * .9, .5, -1.0 + k * .1, g); } box(6.4, .08, .08, flat('#5a4030'), -7.1, .8, -.7, g);
  for (let k = 0; k < 9; k++) cyl(.12, .12, 1.0, flat('#8a6040'), 3.2 + (k % 3) * .26, .14 + Math.floor(k / 3) * .24, -2.6, g, 10).rotation.z = Math.PI / 2;
  // the first rune, carved over the door: A
  P.rune = runeGlow('A', .32); P.rune.position.set(0, 2.5, -2.84); g.add(P.rune);
  shadows(g); return P;
}

// ------------------------------------------------------------------ CABIN (x 100): one log room. Fire on the back wall left, window back right,
// the door in the right wall (x 3), the rune chart on the left wall. Floor 7 x 6, back wall z -3, right wall x 3.
export function buildCabin(scene) {
  const g = new THREE.Group(); g.position.x = X.cab; scene.add(g); const P = { g, lights: [] };
  const wallM = painted(logTex([1 / 3, 1 / 3], { base: '#9a6a44' }));
  plane(7, 7, painted(woodTex({ base: '#8a6040', plank: 80, rep: [3, 3] })), 0, 0, 0, g, { rx: -Math.PI / 2 });
  // back wall (window hole), left wall, right wall (door hole), a ceiling with beams
  const back = new THREE.Shape(); back.moveTo(-3.5, 0); back.lineTo(3.5, 0); back.lineTo(3.5, 3.2); back.lineTo(-3.5, 3.2); back.closePath();
  const wh = new THREE.Path(); wh.moveTo(.9, 1.1); wh.lineTo(.9, 2.3); wh.lineTo(2.3, 2.3); wh.lineTo(2.3, 1.1); wh.closePath(); back.holes.push(wh);
  const bw = new THREE.Mesh(new THREE.ShapeGeometry(back), wallM); bw.position.set(0, 0, -3); g.add(bw);
  const lw = box(.2, 3.2, 7, wallM, -3.5, 1.6, .5, g); void lw;
  const right = new THREE.Shape(); right.moveTo(-3.5, 0); right.lineTo(3.5, 0); right.lineTo(3.5, 3.2); right.lineTo(-3.5, 3.2); right.closePath();
  const dh = new THREE.Path(); dh.moveTo(-.65, 0); dh.lineTo(-.65, 2.2); dh.lineTo(.65, 2.2); dh.lineTo(.65, 0); dh.closePath(); right.holes.push(dh);
  const rw = new THREE.Mesh(new THREE.ShapeGeometry(right), new THREE.MeshLambertMaterial({ map: wallM.map, side: THREE.DoubleSide })); rw.rotation.y = -Math.PI / 2; rw.position.set(3.2, 0, .5); g.add(rw);
  P.top = new THREE.Group(); g.add(P.top);
  plane(7, 7, flat('#5a3a28', { side: THREE.DoubleSide }), 0, 3.2, .5, P.top, { rx: Math.PI / 2 });
  for (let k = 0; k < 4; k++) box(7, .24, .24, flat('#5a3a28'), 0, 3.06, -2.2 + k * 1.6, P.top);
  // the door (hinged at its back post, swings inward into the room)
  const fr = flat('#4a2e22');
  P.doorPivot = new THREE.Group(); P.doorPivot.position.set(3.18, 0, .5 - .62); g.add(P.doorPivot);
  box(.08, 2.16, 1.24, painted(woodTex({ base: '#7a4a2e', plank: 96, vertical: true })), 0, 1.08, .62, P.doorPivot);
  for (const y of [.5, 1.6]) box(.1, .1, 1.1, flat('#3a2a2a'), -.05, y, .62, P.doorPivot);
  P.doorCarve = runeCarve('EYE', .44); P.doorCarve.position.set(-.06, 1.35, .62); P.doorCarve.rotation.y = -Math.PI / 2; P.doorPivot.add(P.doorCarve);
  for (const z of [-.14, 1.14]) box(.24, 2.3, .14, fr, 3.18, 1.15, z, g); box(.24, .16, 1.42, fr, 3.18, 2.26, .5, g);
  // outside the door: snow, the night (seen through the open door)
  plane(14, 10, painted(snowTex([3, 3])), 9, -.01, .5, g, { rx: -Math.PI / 2 });
  P.outside = new THREE.Mesh(new THREE.PlaneGeometry(22, 12), new THREE.MeshBasicMaterial({ color: HDR(.24, .3, .62) })); P.outside.position.set(14, 4, .5); P.outside.rotation.y = -Math.PI / 2; g.add(P.outside);
  [[6, -2.5], [7, 3.5], [10, -.5], [11, 3], [9, -4]].forEach(([x, z], i) => pine(g, x, z, 3.6, i + 20));
  // the window: night glass with frost, a cross frame, snow on the sill; outside blue
  P.winPane = plane(1.4, 1.2, new THREE.MeshBasicMaterial({ color: HDR(.32, .4, .85) }), 1.6, 1.7, -3.25, g);
  for (const [w, h, x, y] of [[1.6, .1, 1.6, 1.08], [1.6, .1, 1.6, 2.32], [.1, 1.3, .86, 1.7], [.1, 1.3, 2.34, 1.7], [1.4, .06, 1.6, 1.7], [.06, 1.2, 1.6, 1.7]]) box(w, h, .12, fr, x, y, -2.96, g);
  box(1.7, .1, .3, fr, 1.6, 1.04, -2.86, g);
  P.frost = card(1.4, 1.2, 400, (gg, W, H) => { const R = rng(3); for (let i = 0; i < 120; i++) { const x = R() < .5 ? R() * W * .25 : W - R() * W * .25, y = R() * H; gg.strokeStyle = 'rgba(230,240,255,.55)'; gg.lineWidth = 1.5; gg.beginPath(); gg.moveTo(x, y); gg.lineTo(x + (R() - .5) * 40, y + (R() - .5) * 40); gg.stroke(); } }, { layer: 1 });
  P.frost.position.set(1.6, 1.7, -2.97); g.add(P.frost);
  // fireplace: a stone block on the back wall left with a fire
  const st = painted(stoneTex({ base: '#8a8a9a', bw: 96, bh: 60, rep: [1, 1] }));
  box(1.9, 2.2, .7, st, -1.9, 1.1, -2.7, g); box(.3, 1.0, 3.2, st, -1.9, 2.7, -2.75, g).scale.set(1, 1, .2);
  P.hearth = box(1.1, .9, .2, flat('#2a2030'), -1.9, .5, -2.38, g);
  P.fire = []; for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.12 + k * .03, .5 - k * .08, 10), emis(3.6, 1.9 - k * .3, .5)); f.position.set(-2.1 + k * .2, .3, -2.25); g.add(f); P.fire.push(f); }
  for (let k = 0; k < 3; k++) cyl(.06, .06, .7, flat('#5a3a2a'), -1.9, .12, -2.3 + k * .05, g, 8).rotation.z = Math.PI / 2 + (k - 1) * .3;
  P.fireGlow = glow(scene, [X.cab - 1.9, .5, -2.1], '#ff9040', 2.4, .9);
  P.fireL = pointKey('#ff9a50', 4.4, [X.cab - 1.9, .8, -1.8], { decay: 1.1, far: 14 }); scene.add(P.fireL); P.lights.push(P.fireL);
  P.hemi = new THREE.HemisphereLight('#7a8ae0', '#5a3a3a', .7); scene.add(P.hemi); P.lights.push(P.hemi);
  P.moon = new THREE.SpotLight('#9ab0ff', 1.6, 0, .5, .5, 0); P.moon.position.set(X.cab + 1.6, 4, -8); P.moon.target.position.set(X.cab + .5, 0, 1); scene.add(P.moon, P.moon.target); P.lights.push(P.moon);
  P.doorL = new THREE.SpotLight('#9ab0ff', 0, 0, .55, .5, 0); P.doorL.position.set(X.cab + 9, 4, .5); P.doorL.target.position.set(X.cab, 0, .5); scene.add(P.doorL, P.doorL.target); P.lights.push(P.doorL);
  // furniture: table + two cups, a bench, Odin's chair, a fur bed for the child
  const wd = flat('#7a5236');
  box(1.6, .08, .9, wd, -.2, .78, -.4, g); for (const [x, z] of [[-.9, -.75], [.5, -.75], [-.9, -.05], [.5, -.05]]) box(.08, .78, .08, wd, x, .39, z, g);
  box(1.4, .06, .34, wd, -.2, .44, .45, g); for (const x of [-.8, .4]) box(.06, .44, .3, wd, x, .22, .45, g);
  P.cups = []; for (const x of [-.6, .3]) P.cups.push(cyl(.06, .05, .14, flat('#c8b8a0'), x, .89, -.4, g, 12));
  box(.6, .06, .6, wd, -2.6, .5, -.9, g); box(.6, .9, .06, wd, -2.6, .95, -1.2, g);
  box(1.6, .25, .9, flat('#8a6a4a'), -2.4, .12, 1.8, g); box(1.5, .1, .85, flat('#c8b090'), -2.4, .3, 1.8, g);
  // the rune chart on the left wall (shown in chapter V)
  const cc = chartCanvas(1600, 900); const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
  P.chart = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.07), new THREE.MeshLambertMaterial({ map: ct })); P.chart.position.set(-3.38, 1.75, .4); P.chart.rotation.y = Math.PI / 2; g.add(P.chart);
  // hidden runes: L on the window frame (chapter I), F on the fireplace stone (chapter III)
  P.runeL = runeGlow('L', .26); P.runeL.position.set(2.42, 2.3, -2.88); g.add(P.runeL);
  P.runeF = runeGlow('F', .3); P.runeF.position.set(-1.35, 1.9, -2.33); g.add(P.runeF);
  P.shelf = box(1.2, .06, .26, wd, 2.4, 2.0, -2.85, g);
  shadows(g); return P;
}

// ------------------------------------------------------------------ EDGE OF THE WORLD (x 200): a lone cabin on a snowy cliff; past the edge, stars and the world tree
export function buildEdge(scene) {
  const g = new THREE.Group(); g.position.x = X.edg; scene.add(g); const P = { g, lights: [] };
  // the plateau ends at z -8 (the edge): ground is a shape so the void is below it
  plane(40, 26, painted(snowTex([8, 6])), 0, 0, 5, g, { rx: -Math.PI / 2 });
  box(40, 30, 1, painted(rockTex([6, 4], { base: '#4a4e78' })), 0, -15, -8.4, g);
  P.sky = nightSky(70, { tree: true, aurora: .6, seed: 11, mtn: '#1c2050' }); P.sky.position.y = -8; g.add(P.sky);
  P.void = plane(200, 120, new THREE.MeshBasicMaterial({ color: HDR(.08, .1, .3) }), 0, -40, -60, g);
  // the cabin: logs, a gable roof with snow, a lit window, a chimney
  const wallM = painted(logTex([1 / 3, 1 / 3], { base: '#8a5a3a' }));
  const cab = new THREE.Group(); cab.position.set(0, 0, -3); g.add(cab); P.cabin = cab;
  box(4, 2.6, 3.4, wallM, 0, 1.3, 0, cab);
  for (const s of [-1, 1]) { const r = box(2.6, .18, 3.8, flat('#5a3a30'), s * 1.08, 3.05, 0, cab); r.rotation.z = -s * .6; const sn = box(2.6, .1, 3.8, flat('#eef2fa'), s * 1.12, 3.17, 0, cab); sn.rotation.z = -s * .6; }
  const gab = new THREE.Shape(); gab.moveTo(-2, 0); gab.lineTo(2, 0); gab.lineTo(0, 1.35); gab.closePath(); const gm = new THREE.Mesh(new THREE.ShapeGeometry(gab), wallM); gm.position.set(0, 2.6, 1.71); cab.add(gm);
  P.cabWin = plane(.9, .7, emis(2.6, 1.5, .6), -.9, 1.4, 1.72, cab); P.cabWinGlow = glow(scene, [X.edg - .9, 1.4, -1.2], '#ffb060', 2.2, .6);
  plane(.9, 1.9, flat('#5a3a2a'), .8, .95, 1.72, cab);
  box(.5, 1.4, .5, painted(stoneTex({ base: '#7a7a8a', bw: 64, bh: 40 })), 1.2, 3.4, -.6, cab);
  P.cabL = new THREE.PointLight('#ffa860', 2.2, 7, 1.3); P.cabL.position.set(X.edg - .9, 1.4, -.8); scene.add(P.cabL); P.lights.push(P.cabL);
  P.moon = keySpot('#b8c8ff', 1.8, [X.edg + 12, 14, 10], [X.edg, 0, -3], .55, { far: 60 }); scene.add(P.moon, P.moon.target); P.lights.push(P.moon);
  P.hemi = new THREE.HemisphereLight('#7088e0', '#30305a', .9); scene.add(P.hemi); P.lights.push(P.hemi);
  [[-6, -5], [-8, -1], [6.5, -5.5], [8, -1], [-11, 3], [11, 4]].forEach(([x, z], i) => pine(g, x, z, 3.4 + (i % 2), i + 40));
  // snow drifts and rocks at the edge
  for (let k = 0; k < 10; k++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(.4 + (k % 3) * .3, 0), flat('#5a5e88')); r.position.set(-9 + k * 2, .1, -7.6 + (k % 2) * .4); r.rotation.set(k, k * 2, 0); g.add(r); }
  // the second L: a little constellation in the sky above the tree (chapter II)
  P.runeL2 = runeGlow('L', 2.2); P.runeL2.position.set(6, 9, -30); g.add(P.runeL2);
  shadows(g); return P;
}

// ------------------------------------------------------------------ WELL (x 300): under the world tree. Huge roots, a black pool with Mimir's head,
// the trunk rising behind (the "nine nights" memory happens on it).
export function buildWell(scene) {
  const g = new THREE.Group(); g.position.x = X.wel; scene.add(g); const P = { g, lights: [] };
  const rock = painted(rockTex([4, 4], { base: '#4a4a6a', seed: 12 })), bark = painted(rockTex([2, 6], { base: '#6a5a5a', seed: 13 }));
  plane(40, 40, rock, 0, 0, 0, g, { rx: -Math.PI / 2 });
  P.sky = nightSky(50, { top: '#0a0c2a', mid: '#1a1e50', low: '#2a2a60', stars: 300, seed: 21, mtn: '#14163a' }); g.add(P.sky);
  // the trunk: a vast column behind the pool, roots arching down into the ground around it
  cyl(3.4, 4.6, 30, bark, 0, 13, -9, g, 24);
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 1.4 - Math.PI * .7 + Math.PI / 2, r0 = 3.6, r1 = 9 + (k % 3) * 2;
    const p0 = V(Math.cos(a) * r0, 2.5, -9 + Math.sin(a) * r0 * .5 + 1.5), p2 = V(Math.cos(a) * r1, -.3, -9 + Math.sin(a) * r1 * .6 + 3), p1 = p0.clone().lerp(p2, .5); p1.y = 3.4;
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, p1, p2), 20, .55 - (k % 3) * .1, 10), bark); g.add(tube);
  }
  // the pool: a black disc with a pale rim of stones, a glow ring on the water
  P.water = new THREE.Mesh(new THREE.CircleGeometry(1.7, 48), new THREE.MeshBasicMaterial({ color: HDR(.03, .04, .1) })); P.water.rotation.x = -Math.PI / 2; P.water.position.set(0, .12, -2.6); g.add(P.water);
  for (let k = 0; k < 22; k++) { const a = k / 22 * 6.283, s = new THREE.Mesh(new THREE.DodecahedronGeometry(.24 + (k % 3) * .05, 0), flat('#8a8aa6')); s.position.set(Math.cos(a) * 1.85, .1, -2.6 + Math.sin(a) * 1.85); s.rotation.set(k, k * 3, 0); g.add(s); }
  P.ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.7, 48), addBlend(new THREE.MeshBasicMaterial({ color: HDR(.3, .6, 1.2), opacity: .35, transparent: true }))); P.ring.rotation.x = -Math.PI / 2; P.ring.position.set(0, .13, -2.6); P.ring.layers.set(1); g.add(P.ring);
  P.wellL = new THREE.PointLight('#7ac0ff', 3.2, 10, 1.2); P.wellL.position.set(X.wel, .9, -2.6); scene.add(P.wellL); P.lights.push(P.wellL);
  P.key = keySpot('#c8d0ff', 1.4, [X.wel - 6, 12, 8], [X.wel, 0, -3], .5, { far: 50 }); scene.add(P.key, P.key.target); P.lights.push(P.key);
  P.hemi = new THREE.HemisphereLight('#5a6ad0', '#2a2440', .8); scene.add(P.hemi); P.lights.push(P.hemi);
  // glowing motes in the air come from the story (Smoke); the hidden runes: A on a root, T on the trunk
  P.runeA = runeGlow('A', .5); P.runeA.position.set(-3.1, 1.6, -4.2); P.runeA.rotation.y = .5; g.add(P.runeA);
  P.runeT = runeGlow('T', .8); P.runeT.position.set(1.4, 4.4, -4.55); g.add(P.runeT);
  // the branch Odin stands on in the memory, and the ropes
  P.branch = cyl(.35, .45, 5, bark, 3.4, 2.6, -4.65, g, 12); P.branch.rotation.z = Math.PI / 2 - .15;
  shadows(g); return P;
}

// ------------------------------------------------------------------ JOTUNHEIM (x 400): an ice field with blue cliffs, a giants' fire
export function buildJotun(scene) {
  const g = new THREE.Group(); g.position.x = X.jot; scene.add(g); const P = { g, lights: [] };
  plane(80, 60, painted(snowTex([14, 10], { base: '#dfe9f8', blue: '#9ab8e8' })), 0, 0, 0, g, { rx: -Math.PI / 2 });
  P.sky = nightSky(70, { top: '#0c1440', mid: '#1c3a8a', low: '#5a8ad0', aurora: 1, seed: 31, mtn: '#3a5a9a' }); g.add(P.sky);
  const ice = painted(iceTex([1, 1]));
  for (let k = 0; k < 14; k++) { const h = 4 + (k % 4) * 2.2, c = new THREE.Mesh(new THREE.ConeGeometry(1.4 + (k % 3) * .6, h, 6), ice); const a = -Math.PI * .1 - k / 14 * Math.PI * .8;
    c.position.set(Math.cos(a) * 12 * 1.3, h / 2 - .2, -6 + Math.sin(a) * 9); c.rotation.y = k; g.add(c); }
  P.wall = box(9, 5, 1.2, ice, 0, 2.5, -9, g);
  P.runeH = runeGlow('H', .9); P.runeH.position.set(-2.2, 3.4, -8.36); g.add(P.runeH);
  // the giants' fire: logs, big flames, embers
  for (let k = 0; k < 4; k++) cyl(.16, .16, 1.8, flat('#5a3a2a'), 0, .16, -2.5, g, 8).rotation.set(0, k * .8, Math.PI / 2);
  P.fire = []; for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.3 + k * .05, 1.4 - k * .2, 10), emis(3.6, 1.8 - k * .25, .5)); f.position.set(-.3 + k * .2, .7, -2.5 + (k % 2) * .1); g.add(f); P.fire.push(f); }
  P.fireGlow = glow(scene, [X.jot, .9, -2.3], '#ff9040', 4, .9);
  P.fireL = pointKey('#ff9a50', 5, [X.jot, 1.4, -2.2], { decay: 1.0, far: 24 }); scene.add(P.fireL); P.lights.push(P.fireL);
  P.moon = keySpot('#a8c8ff', 1.2, [X.jot - 14, 16, 10], [X.jot, 0, -3], .55, { far: 70 }); scene.add(P.moon, P.moon.target); P.lights.push(P.moon);
  P.hemi = new THREE.HemisphereLight('#7aa0f0', '#3a4a7a', .9); scene.add(P.hemi); P.lights.push(P.hemi);
  // a rock for Odin to watch from
  P.rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), painted(rockTex([1, 1], { base: '#5a6a9a' }))); P.rock.position.set(-5.5, .7, 1.2); P.rock.scale.set(1.3, .9, 1); g.add(P.rock);
  shadows(g); return P;
}

// ------------------------------------------------------------------ CAVE (x 500): deep under the earth. Fenrir on a ledge, chained to a boulder.
export function buildCave(scene) {
  const g = new THREE.Group(); g.position.x = X.cav; scene.add(g); const P = { g, lights: [] };
  const rock = painted(rockTex([6, 4], { base: '#3e3e5a', seed: 41 }));
  plane(60, 40, rock, 0, 0, 0, g, { rx: -Math.PI / 2 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(22, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ map: rock.map, side: THREE.BackSide })); dome.position.set(0, 0, -6); g.add(dome);
  // stalactites + boulders
  for (let k = 0; k < 26; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.3 + (k % 4) * .15, 2 + (k % 5), 6), flat('#4a4a68')); c.rotation.x = Math.PI; c.position.set(-14 + (k * 7.3) % 28, 12 - (k % 4), -14 + (k * 5.1) % 18); g.add(c); }
  for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(.8 + (k % 3) * .6, 0), flat('#4e4e6e')); b.position.set(-10 + k * 2.6, .3, -12 + (k % 2) * 2.5); b.rotation.set(k, k, 0); g.add(b); }
  // the ledge Fenrir lies on, the boulder the chain is fixed to
  P.ledge = box(12, 1.2, 5, rock, 0, .6, -9, g);
  P.boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 1), painted(rockTex([1, 1], { base: '#5a5a7a', seed: 43 }))); P.boulder.position.set(-5.2, 1.6, -6.6); g.add(P.boulder);
  P.runeE = runeGlow('E', .7); P.runeE.position.set(-5.0, 1.9, -5.18); g.add(P.runeE);
  // torches either side (the warm key), the cold glow of the chain comes from the story
  P.torches = [];
  for (const [x, z] of [[-3.2, -3.2], [3.4, -3.6]]) { cyl(.05, .07, 1.6, flat('#4a3a2a'), x, .8, z, g, 8);
    const f = new THREE.Mesh(new THREE.ConeGeometry(.1, .34, 10), emis(3.6, 1.9, .5)); f.position.set(x, 1.75, z); g.add(f);
    const gl = glow(scene, [X.cav + x, 1.75, z + .05], '#ffa050', 1.8, .85);
    const l = pointKey('#ff9a50', 3.0, [X.cav + x, 1.9, z + .4], { decay: 1.1, far: 18 }); scene.add(l); P.lights.push(l); P.torches.push({ f, gl, l }); }
  P.hemi = new THREE.HemisphereLight('#4a5ab0', '#2a2030', .7); scene.add(P.hemi); P.lights.push(P.hemi);
  P.chainL = new THREE.PointLight('#a8d8ff', 1.6, 9, 1.2); P.chainL.position.set(X.cav - 2, 2.2, -6); scene.add(P.chainL); P.lights.push(P.chainL);
  shadows(g); return P;
}

// ------------------------------------------------------------------ RAGNAROK (x 600): a wide plain under a burning sky; later the new green world
export function buildRagnarok(scene) {
  const g = new THREE.Group(); g.position.x = X.rag; scene.add(g); const P = { g, lights: [] };
  P.groundBurn = painted(snowTex([14, 10], { base: '#7a5a6a', blue: '#3a2a3a', seed: 51 }));
  P.groundGreen = painted((() => { const [c, gg] = cv(512, 512); gg.fillStyle = D('#7ab860'); gg.fillRect(0, 0, 512, 512); const R = rng(52);
    for (let i = 0; i < 160; i++) { gg.globalAlpha = .3; gg.fillStyle = D(R() < .5 ? '#5a9a4a' : '#9ad070'); gg.beginPath(); gg.ellipse(R() * 512, R() * 512, 20 + R() * 50, 8 + R() * 16, R(), 0, 6.29); gg.fill(); }
    gg.globalAlpha = 1; for (let i = 0; i < 60; i++) { gg.fillStyle = D(['#ffffff', '#ffe060', '#e8a0e0'][i % 3]); gg.beginPath(); gg.arc(R() * 512, R() * 512, 3, 0, 6.29); gg.fill(); } return tx(c, [14, 10]); })());
  P.ground = plane(80, 60, P.groundBurn, 0, 0, 0, g, { rx: -Math.PI / 2 });
  P.skyBurn = nightSky(70, { red: 1, stars: 0, seed: 53, mtn: '#2a1020' }); g.add(P.skyBurn);
  P.skyGreen = (() => { const [c, gg] = cv(2048, 1024); const gr = gg.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, D('#5a9ae8')); gr.addColorStop(.45, D('#bfe0ff')); gr.addColorStop(.5, D('#ffe8c0')); gr.addColorStop(1, D('#9ad080'));
    gg.fillStyle = gr; gg.fillRect(0, 0, 2048, 1024); const R = rng(54);
    for (let k = 0; k < 14; k++) { gg.fillStyle = D('#ffffff', .8); const x = R() * 2048, y = 120 + R() * 240; for (let j = 0; j < 5; j++) { gg.beginPath(); gg.ellipse(x + j * 40, y + (j % 2) * 10, 60, 24, 0, 0, 6.29); gg.fill(); } }
    gg.fillStyle = D('#6aa860'); gg.beginPath(); gg.moveTo(0, 520); for (let x = 0; x <= 2048; x += 24) gg.lineTo(x, 480 - Math.abs(Math.sin(x * .005)) * 50); gg.lineTo(2048, 1024); gg.lineTo(0, 1024); gg.fill();
    const m = new THREE.MeshBasicMaterial({ map: tx(c), side: THREE.BackSide, fog: false, depthWrite: false }); const s = new THREE.Mesh(new THREE.SphereGeometry(69, 48, 24, 0, Math.PI * 2, 0, Math.PI * .62), m); s.rotation.y = Math.PI / 2; s.userData.noShadow = true; return s; })();
  g.add(P.skyGreen);
  // burning: fires scattered on the plain, broken spears; green: flowers + a standing stone with the last rune R
  P.fires = new THREE.Group(); g.add(P.fires); P.fireMeshes = [];
  for (let k = 0; k < 16; k++) { const x = -18 + (k * 9.7) % 36, z = -20 + (k * 6.3) % 16; const f = new THREE.Mesh(new THREE.ConeGeometry(.5 + (k % 3) * .3, 1.6 + (k % 4) * .5, 8), emis(3.4, 1.4, .4)); f.position.set(x, .8, z); P.fires.add(f); P.fireMeshes.push(f); }
  for (let k = 0; k < 12; k++) { const s = cyl(.03, .03, 1.8, flat('#5a4a3a'), -8 + k * 1.5, .7, -4 - (k % 3) * 2, P.fires, 6); s.rotation.set(.5 + (k % 3) * .2, k, .4); }
  P.burnL = new THREE.PointLight('#ff6a30', 4, 40, .9); P.burnL.position.set(X.rag, 5, -8); scene.add(P.burnL); P.lights.push(P.burnL);
  P.key = keySpot('#ffb080', 1.8, [X.rag + 10, 14, 8], [X.rag, 0, -2], .55, { far: 60 }); scene.add(P.key, P.key.target); P.lights.push(P.key);
  P.hemi = new THREE.HemisphereLight('#c86a5a', '#3a2030', .8); scene.add(P.hemi); P.lights.push(P.hemi);
  P.stone = box(.8, 2.4, .5, painted(rockTex([1, 2], { base: '#8a8aa0' })), 3.2, 1.2, -4, g); P.stone.visible = false;
  P.runeR = runeGlow('R', .55); P.runeR.position.set(3.2, 1.7, -3.72); g.add(P.runeR);
  P.flowers = new THREE.Group(); g.add(P.flowers); P.flowers.visible = false;
  for (let k = 0; k < 60; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), flat(['#ffe060', '#ffffff', '#e8a0e0', '#ff9a7a'][k % 4])); f.position.set(-8 + (k * 3.7) % 16, .08, -6 + (k * 2.3) % 10); P.flowers.add(f); }
  shadows(g); return P;
}
