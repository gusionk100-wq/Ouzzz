// yagmur ("In This Town, It Hasn't Rained in Twelve Years. Except Over Me.") — In This Town #4, a vertical Short (~53 s).
// A tiny gray cloud rains on you alone in a dying, dry town. Nobody sits next to you; your teacher keeps an umbrella. On your
// 12th birthday you leave; the mayor runs after you with a key: the water tower is full, every night they collect your rain.
// You unpack. Next morning someone sits next to you, with a bucket.
// Sets: TOWN (x 0, cracked dry street, a water tower behind the roofs, the town sign at the edge), CLASS (x 100),
// TOWER (x 200: inside the tank, a walkway over glowing water, a pipe pouring in). OPENING RULE (Dec 24): frame 0 is a close
// face in the downpour, camera pushing in, drops flying at the lens, thunder. Engagement overlays only at the end.
import * as THREE from 'three';
import { Toon, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { drawBadge } from '/engine/src/engage.js';
import { alive, talkBody, walk, react } from '/engine/src/alive.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'yagmur';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 53;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {}, SETS = {};

const KID = (cloth, hair, o = {}) => ({ hat: 'hair', hairColor: hair, cloth, clothDark: shade(cloth, .72), boots: '#f2f2f2', height: 1.42, ...o });
const ADULT = (cloth, hair, o = {}) => ({ hat: 'hair', hairColor: hair, cloth, clothDark: shade(cloth, .72), boots: '#3a3a44', height: 1.66, ...o });
export const LOOK = {
  you: { hat: 'hair', hairColor: '#3a2416', cloth: '#f2c230', clothDark: '#c8961a', pocket: true, boots: '#f2f2f2', height: 1.48 },
  mayor: ADULT('#6a3a8a', '#7a7a7a', { hat: 'fedora', hatColor: '#2a2030', mustache: '#6a6a6a', height: 1.7 }),
  teacher: ADULT('#4ac08a', '#6a3418', { hat: 'long', hatBack: true, glasses: true }),
  k1: KID('#e8503a', '#1a1a1a'), k2: KID('#ff7ab8', '#c8902a', { hat: 'long', hatBack: true, height: 1.44 }), k3: KID('#4a8ae8', '#2a1a10'),
  k4: KID('#9a6ae8', '#6a3a1a', { hat: 'long', hatBack: true }), k5: KID('#4ac0e8', '#3a2416'), k6: KID('#f29a3a', '#1a1a1a'),
};
const SX = 0, CX = 100, TX = 200;
// TOWN
const YOU_S = [SX, -.3], SIGN = [SX + 5.6, -.9], WALK_END = [SX + 4.9, -.35], MAYOR_END = [SX + 4.05, -.45];
const FLEE = { k1: [-.7, -3.0, -1.1], k3: [.75, 3.1, -1.3], k4: [-.5, -2.6, -2.0], k6: [.55, 2.4, -2.2] };   // name: [from x, to x, z]
// CLASS
const YOU_C = [CX - .2, -.45], TEACH = [CX - 1.7, -1.75], NEXT = [CX + .62, -.5];
const FAR = [['k1', CX - 3.2, -1.9], ['k3', CX + 3.1, -1.9], ['k4', CX - 2.9, .5], ['k6', CX + 2.9, .4]];
// TOWER
const YOU_T = [TX + .25, .55], MAYOR_T = [TX - .45, .35], PIPE = V(TX + 2.0, 4.3, -1.2);

function crackTex() { const [c, g] = cv(512, 512); g.fillStyle = '#c89a62'; g.fillRect(0, 0, 512, 512); const R = rng(3);
  for (let i = 0; i < 2200; i++) { g.fillStyle = R() < .5 ? 'rgba(160,110,60,.25)' : 'rgba(230,190,130,.25)'; g.fillRect(R() * 512, R() * 512, 3, 3); }
  g.strokeStyle = 'rgba(90,56,26,.75)'; g.lineWidth = 3; for (let i = 0; i < 60; i++) { let x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (R() - .5) * 90; y += (R() - .5) * 90; g.lineTo(x, y); } g.stroke(); }
  return tx(c, [14, 14]); }
function cloudTex(dark = .55) { const [c, g] = cv(256, 160); const R = rng(5);
  for (let i = 0; i < 14; i++) { const x = 40 + R() * 176, y = 50 + R() * 60, r = 30 + R() * 30; const gr = g.createRadialGradient(x, y - r * .3, r * .2, x, y, r);
    const v = Math.round(255 * dark); gr.addColorStop(0, `rgba(${v + 40},${v + 44},${v + 54},1)`); gr.addColorStop(1, `rgba(${v - 20},${v - 16},${v - 6},1)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); }
  g.strokeStyle = 'rgba(30,30,40,.6)'; g.lineWidth = 4; return (() => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(); }
function dropTex() { const [c, g] = cv(32, 128); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(180,220,255,0)'); gr.addColorStop(1, 'rgba(200,235,255,1)');
  g.fillStyle = gr; g.beginPath(); g.roundRect(10, 0, 12, 128, 6); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function ringTex() { const [c, g] = cv(64, 64); g.strokeStyle = 'rgba(200,235,255,.9)'; g.lineWidth = 4; g.beginPath(); g.ellipse(32, 32, 26, 26, 0, 0, 6.29); g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function waterTex() { const [c, g] = cv(512, 512); g.fillStyle = '#1a6ab8'; g.fillRect(0, 0, 512, 512); const R = rng(8);
  for (let i = 0; i < 120; i++) { g.strokeStyle = `rgba(160,220,255,${.2 + R() * .4})`; g.lineWidth = 2 + R() * 4; g.beginPath(); const x = R() * 512, y = R() * 512; g.ellipse(x, y, 20 + R() * 40, 4 + R() * 6, 0, 0, 6.29); g.stroke(); }
  return tx(c, [3, 3]); }
function umbrella(col) { const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col), side: THREE.DoubleSide });
  const top = new THREE.Mesh(new THREE.ConeGeometry(.42, .2, 12, 1, true), m); top.position.y = .7; g.add(top);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .75, 6), new THREE.MeshBasicMaterial({ color: '#3a3a44' })); st.position.y = .35; g.add(st);
  g.userData.top = top; g.traverse(o => { o.layers.set(1); o.userData.noShadow = true; }); return g; }
const sprite = (scene, map, w, h, gain = 1.15, add = false) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: HDR(gain, gain, gain), side: THREE.DoubleSide, transparent: true, alphaTest: add ? 0 : .05, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.layers.set(1); m.userData.noShadow = true; m.renderOrder = 5; m.visible = false; scene.add(m); return m; };

function canvasPlane(w, h, pw, draw, { gain = 1, alpha = true } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); draw(g, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), side: THREE.DoubleSide, transparent: alpha, alphaTest: alpha ? .05 : 0 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.userData.noShadow = true; return mesh;
}
function heartTex() { const [c, g] = cv(128, 128); g.fillStyle = '#ff5a9a'; g.strokeStyle = '#ffffff'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(64, 110); g.bezierCurveTo(10, 70, 6, 30, 36, 22); g.bezierCurveTo(52, 18, 62, 30, 64, 40); g.bezierCurveTo(66, 30, 76, 18, 92, 22); g.bezierCurveTo(122, 30, 118, 70, 64, 110); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(42, 42, 10, 6, -.6, 0, 6.29); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function tileTex(a, b, n = 8) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); return tx(c, [n, n]); }
function sunView() { const [c, g] = cv(512, 384); const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#6ab8f4'); gr.addColorStop(1, '#d8f0ff'); g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
  g.fillStyle = '#5aa84a'; g.fillRect(0, 290, 512, 94); g.fillStyle = '#4a9a3a'; for (const x of [60, 200, 380, 470]) { g.beginPath(); g.arc(x, 270, 50, 0, 6.29); g.fill(); }
  g.fillStyle = '#fff8d0'; g.beginPath(); g.arc(400, 80, 34, 0, 6.29); g.fill(); return tx(c); }
function nightView() { const [c, g] = cv(256, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0a1030'); gr.addColorStop(1, '#2a3a6a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const R = rng(9); g.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) g.fillRect(R() * 256, R() * 200, 2, 2); g.fillStyle = '#f4f0d8'; g.beginPath(); g.arc(190, 60, 22, 0, 6.29); g.fill(); return tx(c); }
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
const room = (g, x, w, d, h, wallZ, wallM, floorM, ceilM, sideM) => {
  plane(w, d, floorM, x, 0, wallZ + d / 2, g, { rx: -Math.PI / 2 });
  plane(w, h, wallM, x, h / 2, wallZ, g);
  for (const s of [-1, 1]) plane(d, h, sideM || wallM, x + s * w / 2, h / 2, wallZ + d / 2, g, { ry: -s * Math.PI / 2 });
  plane(w, d, ceilM, x, h, wallZ + d / 2, g, { rx: Math.PI / 2 });
};
// STREET (x 0): a bright little town street
function facade(col, seed) { const [c, g] = cv(256, 320); g.fillStyle = col; g.fillRect(0, 0, 256, 320); const R = rng(seed);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) { g.fillStyle = '#ffffff'; g.fillRect(34 + k * 120, 40 + r * 120, 70, 84); g.fillStyle = R() < .5 ? '#9ad0f4' : '#ffe8a0'; g.fillRect(40 + k * 120, 46 + r * 120, 58, 72); }
  g.fillStyle = shade(col, .6); g.fillRect(0, 300, 256, 20); return tx(c); }
function buildStreet(scene) {
  const { g, L } = newSet(scene, 'street'), x = SX;
  const sky = plane(60, 30, new THREE.MeshBasicMaterial({ color: HDR(1.05, .88, .62) }), x, 12, -16, g); sky.userData.noShadow = true;
  plane(60, 40, painted(crackTex()), x, 0, -6, g, { rx: -Math.PI / 2 });
  plane(60, 4, flat('#a8885e'), x, .005, 2.6, g, { rx: -Math.PI / 2 });
  for (let i = -6; i <= 6; i++) plane(.8, .12, flat('#f4f0e8'), x + i * 2, .01, 2.6, g, { rx: -Math.PI / 2 });
  const cols = ['#f49a7a', '#f4d06a', '#9ad0f4', '#c8a8f4', '#a8e08a', '#f4b04a', '#ff9ac0'];
  for (let i = -6; i <= 6; i++) { const w = 2.3, h = 3.2 + (i * 37 % 5) * .3; const b = box(w, h, 2.5, flat(cols[(i + 7) % cols.length]), x + i * 2.4, h / 2, -5.6, g);
    const f = plane(w, h, painted(facade(cols[(i + 7) % cols.length], i + 20)), x + i * 2.4, h / 2, -4.34, g); f.userData.noShadow = true;
    box(w + .2, .25, 2.8, flat(shade(cols[(i + 7) % cols.length], .7)), x + i * 2.4, h + .12, -5.6, g); }
  // lamp posts, bunting
  for (const lx of [-4.6, 4.6]) { cyl(.05, .06, 3.2, flat('#3a3a44'), x + lx, 1.6, -3.6, g, 8); const b = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), new THREE.MeshBasicMaterial({ color: HDR(1.6, 1.5, 1.2) })); b.position.set(x + lx, 3.25, -3.6); g.add(b); }
  for (let i = 0; i < 18; i++) { const fx = x - 4.4 + i * .52, fy = 3.0 - Math.sin(i / 17 * Math.PI) * .45; const fl = canvasPlane(.22, .26, 64, (c, w, h) => { c.fillStyle = cols[i % cols.length]; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w / 2, h); c.closePath(); c.fill(); }); fl.position.set(fx, fy, -3.6); g.add(fl); }
  L.add(new THREE.HemisphereLight('#fff4e0', '#b8946a', 1.5));
  const sun = new THREE.DirectionalLight('#ffe8b8', 1.35); sun.position.set(x + 5, 8, 6); sun.target.position.set(x, 0, -2); L.add(sun, sun.target);
  shadows(g);
}
// CLASS (x 100)
function buildClass(scene) {
  const { g, L } = newSet(scene, 'class'), x = CX, wz = -2.6;
  room(g, x, 9, 8, 3.0, wz, flat('#f4ecd6'), painted(tileTex('#d8d4c8', '#c4c0b4', 10)), flat('#e8e2d2'), flat('#ece2c8'));
  box(3.2, 1.2, .05, flat('#2a5a3a'), x - .2, 1.7, wz + .03, g); box(3.3, .06, .12, flat('#c8945a'), x - .2, 1.08, wz + .06, g);
  const chalk = canvasPlane(3.0, 1.0, 900, (c, w, h) => { c.fillStyle = 'rgba(255,255,255,.85)'; c.font = `700 ${h * .2}px Arial`; c.textAlign = 'left';
    c.fillText('SAVE WATER!', w * .06, h * .3); c.fillText('💧 = ❤', w * .6, h * .72); });
  chalk.position.set(x - .2, 1.72, wz + .06); g.add(chalk);
  for (const z of [-1.4, .4]) { const w = plane(1.2, 1.0, new THREE.MeshBasicMaterial({ map: sunView(), color: HDR(1.25, 1.25, 1.25) }), x + 4.49, 1.6, z, g, { ry: -Math.PI / 2 }); w.userData.noShadow = true; }
  for (const [px, c] of [[x - 3.0, '#ffd23a'], [x + 2.6, '#4ac08a']]) box(.7, .9, .02, flat(c), px, 1.7, wz + .02, g);
  const desk = (dx, dz) => { box(.9, .05, .55, flat('#e8c890'), dx, .72, dz, g); for (const sx of [-1, 1]) box(.04, .7, .04, flat('#6a6a72'), dx + sx * .4, .35, dz, g); };
  for (const [dx, dz] of [[x - .4, -1.0], [x + .55, -1.0], [x - 2.9, -.2], [x + 2.8, -.2]]) desk(dx, dz);
  L.add(pointKey('#fffaf0', 5, [x + .5, 2.6, 1.4], { far: 12 }), new THREE.HemisphereLight('#fffaf0', '#c8c0a8', 1.5));
  const sun = new THREE.DirectionalLight('#fff0c8', .8); sun.position.set(x + 6, 6, 3); sun.target.position.set(x, 0, -1); L.add(sun, sun.target);
  shadows(g);
}
// TOWN extras: the water tower behind the roofs, the town sign, dead shrubs
function townExtras() {
  const g = SETS.street.g, x = SX;
  for (const [lx, lz] of [[-.9, -.9], [.9, -.9], [-.9, .9], [.9, .9]]) cyl(.07, .09, 6, flat('#6a6a78'), x - 3 + lx, 3, -10 + lz, g, 8);
  cyl(1.4, 1.4, 1.8, flat('#8a9ab0'), x - 3, 6.9, -10, g, 24); const roof = new THREE.Mesh(new THREE.ConeGeometry(1.5, .7, 24), flat('#6a7a90')); roof.position.set(x - 3, 8.15, -10); g.add(roof);
  const tw = canvasPlane(2.4, .5, 600, (c, w, h) => { c.font = `900 ${h * .6}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2a3a5a'; c.fillText('DRYVILLE', w / 2, h * .55); }); tw.position.set(x - 3, 6.9, -8.58); g.add(tw);
  cyl(.05, .05, 1.4, flat('#6a4a2a'), SIGN[0] - .55, .7, SIGN[1], g, 6); cyl(.05, .05, 1.4, flat('#6a4a2a'), SIGN[0] + .55, .7, SIGN[1], g, 6);
  const sg = canvasPlane(1.4, .6, 700, (c, w, h) => { c.fillStyle = '#2a7a4a'; c.beginPath(); c.roundRect(0, 0, w, h, h * .1); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = h * .05; c.strokeRect(h * .06, h * .06, w - h * .12, h - h * .12);
    c.font = `900 ${h * .3}px ${FONT}`; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('LEAVING', w / 2, h * .42); c.fillText('DRYVILLE', w / 2, h * .8); }, { alpha: false });
  sg.position.set(SIGN[0], 1.25, SIGN[1] + .03); g.add(sg);
  const R = rng(12); for (let i = 0; i < 16; i++) { const sx = x + (R() - .5) * 14, sz = -3.8 + R() * 1.2; for (let k = 0; k < 4; k++) { const b = cyl(.012, .02, .35, flat('#7a5a30'), sx + (R() - .5) * .2, .17, sz, g, 4); b.rotation.z = (R() - .5) * 1.2; } }
  dyn.puddle = new THREE.Mesh(new THREE.CircleGeometry(.5, 24), new THREE.MeshBasicMaterial({ color: HDR(.35, .55, .85), transparent: true, opacity: .7 })); dyn.puddle.rotation.x = -Math.PI / 2; dyn.puddle.userData.noShadow = true; scene0.add(dyn.puddle);
}
let scene0;
// TOWER (x 200): inside the tank
function buildTower(scene) {
  const { g, L } = newSet(scene, 'tower'), x = TX;
  const wallTex = (() => { const [c, gg] = cv(256, 256); gg.fillStyle = '#5a6a80'; gg.fillRect(0, 0, 256, 256); gg.fillStyle = '#4a586c'; for (let y = 0; y < 256; y += 64) gg.fillRect(0, y, 256, 6);
    gg.fillStyle = '#8a9ab0'; for (let y = 12; y < 256; y += 64) for (let k = 8; k < 256; k += 32) { gg.beginPath(); gg.arc(k, y, 4, 0, 6.29); gg.fill(); } return tx(gg.canvas || c, [2, 3]); })();
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = 3.4, w = 2 * r * Math.tan(Math.PI / 10) + .05;
    const p = plane(w, 7, painted(wallTex), x + Math.sin(a) * r, 2.5, -.6 + Math.cos(a) * r, g, { ry: a + Math.PI }); }
  dyn.wtex = waterTex(); const water = plane(8, 8, new THREE.MeshBasicMaterial({ map: dyn.wtex, color: HDR(.7, 1.0, 1.35) }), x, -.12, -.6, g, { rx: -Math.PI / 2 }); water.userData.noShadow = true;
  box(.9, .1, 5.0, flat('#7a7a88'), x, -.05, .4, g); for (const s of [-1, 1]) { box(.03, .5, 5.0, flat('#9a9aa8'), x + s * .45, .45, .4, g); box(.03, .03, 5.0, flat('#b8b8c4'), x + s * .45, .7, .4, g); }
  // the pipe and its stream
  const pipe = cyl(.12, .12, 1.4, flat('#7a6a5a'), PIPE.x + .5, PIPE.y, PIPE.z, g, 12); pipe.rotation.z = Math.PI / 2;
  dyn.stream = new THREE.Mesh(new THREE.CylinderGeometry(.07, .1, PIPE.y + .1, 10, 1, true), new THREE.MeshBasicMaterial({ color: HDR(.8, 1.3, 1.8), transparent: true, opacity: .75 }));
  dyn.stream.position.set(PIPE.x - .2, PIPE.y / 2 - .06, PIPE.z); dyn.stream.userData.noShadow = true; g.add(dyn.stream);
  const hatch = new THREE.Mesh(new THREE.CircleGeometry(.8, 24), new THREE.MeshBasicMaterial({ color: HDR(2.2, 2.1, 1.8) })); hatch.position.set(x, 5.95, -.6); hatch.rotation.x = Math.PI / 2; g.add(hatch);
  L.add(pointKey('#9ad8ff', 4, [x, .4, -.6], { far: 9 }), pointKey('#fff4e0', 3, [x, 5.5, -.6], { far: 9 }), new THREE.HemisphereLight('#a8c8ff', '#2a4a7a', 1.1));
  shadows(g);
}

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 50, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 50, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
const face = (t, [x, z], d = 2.1, fov = 48, o = {}) => W_(t, [x + .08, 1.5, z + d], [x, 1.55, z], fov, { creep: .07, ...o });
function cameraPath() {
  const k = [
    // OPENING: close in the downpour, pushing in fast
    K(0, [SX + .1, 1.55, YOU_S[1] + 3.0], [SX, 1.62, YOU_S[1]], 50, { creep: 0 }),
    K(1.25, [SX + .06, 1.55, YOU_S[1] + 1.95], [SX, 1.62, YOU_S[1]], 48, { dur: 1.25 }),
    // the dry town, kids flee with umbrellas
    W_(1.85, [SX + .4, 2.7, 4.6], [SX, 1.3, -1.2], 62, { creep: .03 }),
    face(T(9) - .05, YOU_S, 2.0),
    // the cloud
    K(T(19), [SX + .1, 1.9, YOU_S[1] + 1.7], [SX, 2.25, YOU_S[1]], 52, { dur: T(19) - T(12) }),
    // the teacher's umbrella
    W_(T(26) - .05, [TEACH[0] + .3, 1.6, TEACH[1] + 2.5], [TEACH[0], 1.45, TEACH[1]], 50, { creep: .05 }),
    // nobody sits next to you
    W_(T(38) - .05, [CX, 1.8, 3.2], [CX, 1.2, -.8], 62, { creep: .03 }),
    face(T(45) - .05, YOU_C, 2.0),
    // a town dying of thirst
    W_(T(51) - .05, [SX - .5, 4.2, 6.5], [SX, 1.6, -3.5], 62, { creep: .02 }),
    // the birthday, the bag, the walk to the edge
    face(T(66) - .05, YOU_S, 2.1),
    K(T(81) - .1, [WALK_END[0] - .4, 1.5, 2.3], [WALK_END[0], 1.35, -.4], 54, { dur: T(81) - .1 - T(74) }),
    // the mayor runs after you
    W_(T(84) - .05, [SX + 4.45, 1.55, 2.5], [SX + 4.45, 1.4, -.4], 60, { creep: .03 }),
    face(T(97) - .05, MAYOR_END, 2.3),
    // the water tower: full to the top
    W_(T(105) - .05, [TX, 1.55, 3.0], [TX, .6, -1.0], 64, { creep: .02 }),
    K(T(115) + .3, [TX + .2, 4.6, 2.3], [TX, -.1, -1.0], 66, { dur: T(115) + .3 - T(110) }),
    // every night: the pipe
    W_(T(116) - .05, [TX + .9, 2.8, 1.6], [PIPE.x - .2, 2.6, PIPE.z], 56, { creep: .04 }),
    // every glass of water: the mayor and you
    W_(T(125) - .05, [TX - .05, 1.5, 2.45], [TX - .1, 1.45, .45], 54, { creep: .04 }),
    face(T(134) - .05, YOU_T, 1.95),
    // unpack
    W_(T(150) - .05, [YOU_T[0] + .05, 1.2, YOU_T[1] + 1.9], [YOU_T[0], .95, YOU_T[1]], 54, { creep: .04 }),
    // next morning: someone sits next to you, with a bucket
    W_(T(155) - .05, [CX + .2, 1.55, 2.35], [CX + .2, 1.35, -.45], 54, { creep: .03 }),
    K(TE(173) + 1.3, [CX + .2, 1.6, 2.7], [CX + .2, 1.45, -.45], 56, { dur: TE(173) + 1.3 - T(170) }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.3) * FPS) / FPS;
  const { scene } = ctx; scene0 = scene;
  scene.background = new THREE.Color('#f2d49a');
  buildStreet(scene); townExtras(); buildClass(scene); buildTower(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  const ct = cloudTex(.55), dt = dropTex(), rt = ringTex();
  dyn.cloud = []; for (let i = 0; i < 9; i++) dyn.cloud.push(sprite(scene, ct, .55, .34, 1.0));
  dyn.drops = []; for (let i = 0; i < 90; i++) dyn.drops.push(sprite(scene, dt, .012, .1, 1.25));
  dyn.lens = []; for (let i = 0; i < 12; i++) dyn.lens.push(sprite(scene, dt, .012, .09, .9));
  dyn.rings = []; for (let i = 0; i < 10; i++) { const m = sprite(scene, rt, .14, .14, 1.0); dyn.rings.push(m); }
  dyn.umb = {}; for (const [n, col] of [['k1', '#e8302a'], ['k3', '#3a7ae8'], ['k4', '#ffd23a'], ['k6', '#4ac08a'], ['teacher', '#ff6aa8'], ['k2', '#9a6ae8']]) { dyn.umb[n] = umbrella(col); scene.add(dyn.umb[n]); }
  dyn.bag = new THREE.Mesh(new THREE.BoxGeometry(.18, .22, .09), new THREE.MeshBasicMaterial({ color: '#d8402a' })); scene.add(dyn.bag); dyn.bag.layers.set(1); dyn.bag.userData.noShadow = true;
  dyn.glass = new THREE.Group(); { const gl = new THREE.Mesh(new THREE.CylinderGeometry(.045, .04, .14, 16, 1, true), new THREE.MeshBasicMaterial({ color: HDR(1.2, 1.3, 1.4), transparent: true, opacity: .45, side: THREE.DoubleSide }));
    const wa = new THREE.Mesh(new THREE.CylinderGeometry(.04, .036, .11, 16), new THREE.MeshBasicMaterial({ color: HDR(.5, 1.0, 1.6), transparent: true, opacity: .8 })); wa.position.y = -.012; dyn.glass.add(gl, wa); }
  dyn.glass.traverse(o => { o.layers.set(1); o.userData.noShadow = true; }); scene.add(dyn.glass);
  dyn.bucket = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(.13, .1, .2, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#8a9ab0', side: THREE.DoubleSide }));
    const bot = new THREE.Mesh(new THREE.CircleGeometry(.1, 16), new THREE.MeshBasicMaterial({ color: '#6a7a90', side: THREE.DoubleSide })); bot.rotation.x = -Math.PI / 2; bot.position.y = -.1;
    const h = new THREE.Mesh(new THREE.TorusGeometry(.12, .008, 6, 20, Math.PI), new THREE.MeshBasicMaterial({ color: '#4a4a54' })); h.position.y = .1; dyn.bucket.add(b, bot, h); }
  dyn.bucket.traverse(o => { o.layers.set(1); o.userData.noShadow = true; }); scene.add(dyn.bucket);
  dyn.cam = cameraPath();
  dyn.cam.kick(0, .2); dyn.cam.kick(T(89), .1);

  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['tense', 0], ['fun', T(26)], ['tense', T(51)], ['big', T(105)], ['warm', T(134)], ['end', T(155)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'thunder', { g: .9 }); cue(0, 'rain', { dur: T(105), g: .7 }); cue(.05, 'splash', { g: .4 }); cue(.9, 'scream', { g: .25 }); cue(1.0, 'steps', { dur: 1.6, g: .4 });
  cue(T(31) - .1, 'pop', { g: .55 }); cue(T(38), 'chatter', { dur: T(51) - T(38), g: .25 }); cue(T(45), 'heart', { dur: T(51) - T(45) });
  cue(T(55), 'thunder', { g: .4 }); cue(T(68), 'chime', { g: .4 }); cue(T(74), 'steps', { dur: T(81) - T(74), g: .4 });
  cue(T(84), 'steps', { dur: 2.0, g: .55 }); cue(T(90), 'breath', { g: .55 }); cue(T(93), 'click', { g: .4 });
  cue(T(105), 'creak', { g: .6 }); cue(T(106), 'waves', { dur: T(134) - T(106), g: .45 }); cue(T(110), 'shimmer', { g: .6 }); cue(T(116), 'drip', { g: .5 }); cue(T(125) + .3, 'glass', { g: .3 });
  cue(T(134), 'rain', { dur: TE(173) + 1.3 - T(134), g: .35 }); cue(T(141), 'sparkle', { g: .5 }); cue(T(150) + .4, 'thud', { g: .5 });
  cue(T(163), 'steps', { dur: 1.2, g: .35 }); cue(T(168) + .1, 'bonk', { g: .45 }); cue(T(169), 'laugh', { g: .4 }); cue(T(171) - .1, 'pop', { g: .5 }); cue(TE(173) + .6, 'click');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .25; }
const whereIs = x => x < 50 ? 'street' : x < 150 ? 'class' : 'tower';
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) s.g.visible = s.L.visible = n === where;
  for (const c of Object.values(cast)) c.hide();
  for (const u of Object.values(dyn.umb)) u.visible = false;
  for (const m of [...dyn.cloud, ...dyn.drops, ...dyn.lens, ...dyn.rings]) m.visible = false;
  dyn.bag.visible = dyn.glass.visible = dyn.bucket.visible = dyn.puddle.visible = false;
  let look = { focus: 4, coc: 1.6, range: 2.0, sat: 1.16, lift: [.03, .03, .04], bloom: .6, vignette: .24, tint: [1.02, 1.0, .98] };
  const seedOf = n => n.length * 1.7 + n.charCodeAt(0) * .13 + n.charCodeAt(n.length - 1) * .07;
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name];
    if (name !== 'you' && Math.hypot(cam.position.x - x, cam.position.z - z) < .9) return c;
    c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1, o.pitch || 0);
    const sd = seedOf(name), parts = [talkBody(t, p.mouth || 0, sd)];
    if (o.walk) parts.push(walk(t, o.walk === true ? 1.7 : o.walk, sd));
    for (const r of (o.react || [])) parts.push(react(t, r[0], r[1], r[2] || 1));
    const q = alive(t, sd, p, ...parts); c.draw({ lit: -1, ...q }); c.bob = q.bob || 0;
    if (o.umb) { const u = dyn.umb[name], hnd = c.toWorld(150, 330, .12); u.visible = true; u.position.copy(hnd).add(V(0, -.05, 0)); u.rotation.set(0, 0, Math.sin(t * 6 + sd) * .05); u.userData.top.scale.set(1, o.umbOpen ?? 1, 1); u.userData.top.position.y = .7 - (1 - (o.umbOpen ?? 1)) * .1; }
    return c; };
  const bl = seed => blinkAt(t, seed);
  const focusOn = (x, y, z, coc = 1.6, range = 1.6) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const talk = (a, b, sp = 11) => t > a && t < b ? Math.max(0, Math.sin(t * sp)) * .7 : 0;
  let you = null, rainOn = true;

  // ================================================================ TOWN
  if (where === 'street') {
    const walking = t > T(74) && t < T(81), wk = ramp(t, T(74), T(81)), gone = t > T(66);
    const yx = gone ? lerp(YOU_S[0], WALK_END[0], wk) : YOU_S[0], yz = gone ? lerp(YOU_S[1], WALK_END[1], wk) : YOU_S[1];
    you = put('you', yx, 0, yz, { expr: t < T(9) ? 'worried' : t < T(26) ? 'neutral' : t > T(89) ? 'surprised' : t > T(66) ? 'worried' : 'worried', look: t > T(84) ? -.7 : t < 1.85 ? 0 : .2, lookY: t > T(9) && t < T(19) ? -.6 : 0,
      blink: bl(2), sweat: 0, armR: gone ? [95, 70] : undefined },
      { walk: walking, react: [[.05, 'shock', .5], [T(9) + .1, 'slump', .9], [T(84) + .2, 'pop', .5]] });
    if (gone) { dyn.bag.visible = true; dyn.bag.position.copy(you.toWorld(150, 420, .14)); dyn.bag.quaternion.copy(cam.quaternion); }
    // kids flee with umbrellas
    if (t < T(26)) for (const [n, [fx, tx2, fz]] of Object.entries(FLEE)) { const k = ramp(t, .1, 2.4); put(n, SX + lerp(fx, tx2, k), 0, fz, { expr: k < 1 ? 'surprised' : 'stare', look: fx < 0 ? .6 : -.6, blink: bl(fz * 9), armR: [150, 30] },
      { walk: k > 0 && k < 1 ? 2.6 : false, umb: true, react: [[.1, 'pop', .5]] }); }
    // the mayor runs after you
    if (t > T(83) - .3) { const mk = ramp(t, T(83), T(89)), mx = lerp(SX + .6, MAYOR_END[0], mk);
      put('mayor', mx, 0, MAYOR_END[1], { expr: t > T(97) ? 'focused' : 'surprised', look: .7, blink: bl(6), sweat: 1, mouth: talk(T(97), TE(104), 9) + (t > T(89) && t < T(93) ? .4 + .3 * Math.sin(t * 14) : 0),
        propR: t > T(93) ? 'keys' : undefined, armR: t > T(93) && t < T(105) ? [110, 70] : undefined }, { walk: mk > 0 && mk < 1 ? 2.8 : false, react: [[T(89), 'slump', .9], [T(93) + .2, 'nod', .8]] }); }
    focusOn(cam.position.x, 1.4, cam.position.z - 2.0, 1.0, 3);
    if (t < 1.85 || (t > T(9) && t < T(26))) focusOn(yx, 1.55, yz, 1.4, 1.6);
  }
  // ================================================================ CLASS
  else if (where === 'class') {
    const morning = t > T(154);
    you = put('you', YOU_C[0], 0, YOU_C[1], { expr: morning ? (t > T(168) ? 'laugh' : t > T(163) ? 'surprised' : 'neutral') : 'worried', look: morning && t > T(163) ? .6 : .2, lookY: !morning && t > T(45) ? .3 : 0, blink: t > T(168) ? 1 : bl(2) },
      { react: [[T(45) + .2, 'slump', .9], [T(164), 'pop', .5], [T(169), 'laugh', 1.6]] });
    if (!morning) {
      put('teacher', TEACH[0], 0, TEACH[1], { expr: t > T(31) ? 'smug' : 'focused', look: .6, blink: bl(4), armR: t > T(30) ? [150, 30] : [70, 80] }, { umb: t > T(29), umbOpen: ramp(t, T(31) - .15, T(31) + .1) * .9 + .1, react: [[T(31), 'pop', .5]] });
      for (const [i, [n, kx, kz]] of FAR.entries()) put(n, kx, 0, kz, { expr: 'neutral', look: kx < YOU_C[0] ? .6 : -.6, blink: bl(10 + i) }, { umb: i % 2 === 0 });
    } else {
      const sk = ramp(t, T(163) - .4, T(164) + .3);
      put('k2', lerp(CX + 2.6, NEXT[0], sk), 0, NEXT[1], { expr: t > T(168) ? 'laugh' : 'smile', look: -.6, blink: t > T(168) ? 1 : bl(7), armR: [lerp(95, 150, ramp(t, T(168) - .2, T(168) + .2)), 70] },
        { walk: sk > 0 && sk < 1, react: [[T(168), 'pop', .5], [T(169), 'laugh', 1.6]] });
      dyn.bucket.visible = t > T(163) - .5; const hk = ramp(t, T(168) - .2, T(168) + .3); const b0 = cast.k2.toWorld(150, 420, .14), top = you.toWorld(0, -250, .14); dyn.bucket.position.set(lerp(b0.x, top.x + .05, hk), lerp(b0.y, top.y + .02, hk), lerp(b0.z, top.z, hk));
      for (const [i, [n, kx, kz]] of FAR.slice(0, 2).entries()) put(n, kx, 0, kz, { expr: 'smile', look: kx < YOU_C[0] ? .6 : -.6, blink: bl(10 + i) });
    }
    focusOn(YOU_C[0], 1.3, YOU_C[1], 1.0, 2.4);
    if (t > T(26) - .1 && t < T(38)) focusOn(TEACH[0], 1.3, TEACH[1], 1.0, 2.4);
  }
  // ================================================================ TOWER
  else {
    rainOn = t > T(134) - .3;
    dyn.wtex.offset.set(t * .02, t * .013); dyn.stream.material.opacity = .6 + .15 * Math.sin(t * 9);
    you = put('you', YOU_T[0], 0, YOU_T[1], { expr: t > T(141) ? 'smile' : t > T(110) ? 'surprised' : 'focused', look: t < T(125) ? -.3 : -.5, lookY: t > T(110) && t < T(116) ? .6 : 0, blink: bl(2), armR: t < T(150) + .3 ? [95, 70] : undefined },
      { react: [[T(112), 'pop', .5], [T(134), 'nod', .8], [T(141), 'pop', .5]] });
    dyn.bag.visible = true; const drop = ramp(t, T(150) + .1, T(150) + .5);
    if (t < T(150) + .1) { dyn.bag.position.copy(you.toWorld(150, 420, .14)); } else { const p0 = you.toWorld(150, 420, .14); dyn.bag.position.set(p0.x, lerp(p0.y, .15, drop), p0.z); }
    dyn.bag.quaternion.copy(cam.quaternion);
    put('mayor', MAYOR_T[0], 0, MAYOR_T[1], { expr: t > T(125) ? 'smile' : 'smug', look: .6, blink: bl(6), mouth: talk(T(116), TE(133), 9), armR: t > T(125) && t < T(134) ? [120, 60] : undefined }, { react: [[T(125), 'nod', .8]] });
    if (t > T(125) - .2 && t < T(134)) { dyn.glass.visible = true; dyn.glass.position.copy(cast.mayor.toWorld(150, 300, .16)); }
    focusOn(cam.position.x, 1.2, cam.position.z - 2.0, 1.0, 3);
    look.tint = [.96, 1.0, 1.06];
  }
  // ================================================================ the cloud and the rain over you
  if (you && rainOn) { const top = you.toWorld(0, -330 + (you.bob || 0), 0), gx = top.x, gy = top.y + .05, gz = top.z;
    dyn.cloud.forEach((m, i) => { const a = i / 9 * 6.28; m.visible = true; m.position.set(gx + Math.cos(a) * .24 + Math.sin(t * .8 + i) * .02, gy + Math.sin(a) * .07 + Math.sin(t * 1.1 + i * 2) * .015, gz + .02 * i); m.quaternion.copy(cam.quaternion); });
    dyn.drops.forEach((m, i) => { const R = rng(i * 13 + 5), sp = 4.5 + R() * 1.5, ph = R(), H0 = gy - .05, len = H0; const y = H0 - ((t * sp / len + ph) % 1) * len;
      const rx = (R() - .5) * .62, rz = (R() - .5) * .45; m.visible = true; m.position.set(gx + rx, y, gz + rz); m.quaternion.copy(cam.quaternion); });
    dyn.rings.forEach((m, i) => { const R = rng(i * 7 + 2), age = (t * 1.6 + R()) % 1; m.visible = true; m.position.set(gx + (R() - .5) * .7, .02, gz + (R() - .5) * .5 + .1); m.rotation.set(-Math.PI / 2, 0, 0); m.scale.setScalar(.3 + age * 1.2); m.material.opacity = 1 - age; m.material.transparent = true; });
    if (where === 'street') { dyn.puddle.visible = true; dyn.puddle.position.set(gx, .012, gz + .05); } }
  // drops flying at the lens in the opening
  if (t < 2.0 && where === 'street') { const f = V(), r = V(), u = V(); cam.getWorldDirection(f); r.crossVectors(f, cam.up).normalize(); u.crossVectors(r, f).normalize();
    dyn.lens.forEach((m, i) => { const R = rng(i * 17 + 1), d = .35 + R() * .6, sp = 3 + R() * 2, ph = R(); const yy = .5 - ((t * sp + ph) % 1.2);
      m.visible = true; m.position.copy(cam.position).addScaledVector(f, d).addScaledVector(r, (R() - .5) * d * .62).addScaledVector(u, yy * d); m.quaternion.copy(cam.quaternion); }); }
  
  if (cp.moving > .15) look.blur = 16;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (t > .08 && t < .3) { g.save(); g.globalAlpha = .5 * (1 - (t - .08) / .22); g.fillStyle = '#eef4ff'; g.fillRect(0, 0, Wd, H); g.restore(); }   // lightning
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { if (a <= 0) return; g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.3 - .3 * Math.min(1, k * 5), a: Math.min(1, k * 12, (1 - k) * 4) }; };
  const pill = (label, y, col, border, p = 1) => { g.save(); g.translate(Wd * .5, y); g.scale(p * s, p * s); g.font = `900 58px ${FONT}`; const w = g.measureText(label).width + 64;
    g.fillStyle = 'rgba(20,12,34,.85)'; g.beginPath(); g.roundRect(-w / 2, -44, w, 88, 44); g.fill(); g.lineWidth = 6; g.strokeStyle = border; g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(label, 0, 4); g.restore(); };
  // the title from frame 0
  if (t < T(12) - .2) { const a = Math.min(1, (T(12) - .2 - t) * 5);
    txt('IN THIS TOWN,', Wd * .5, H * .135, 70, '#ffffff', a); txt('IT ONLY RAINS ON ME 🌧️', Wd * .5, H * .185, 62, '#8ad0ff', a); }
  // counters: on frame 0, then again the next morning
  const showC = t < T(51) - .2 || (t > T(155) - .1 && t < T(171) - .1);
  if (showC) { pill('🌧️ 4,380 DAYS', H * .245, '#8ad0ff', '#8ad0ff', 1 + .25 * Math.max(0, 1 - (t - T(38)) * 4) * (t > T(38) ? 1 : 0));
    if (t > T(45)) { const n = t > T(164) ? 1 : 0, p = 1 + .3 * Math.max(0, 1 - (t - (n ? T(164) : T(45))) * 4); pill(`🪑 SAT NEXT TO ME: ${n}`, H * .305, n ? '#ff6aa8' : '#ffffff', n ? '#ff6aa8' : '#8a8a9a', p); } }
  { const p = pop(T(31) - .1, 1.0); if (p) txt('POP!', Wd * .3, H * .38, 90 * p.sc, '#ff6aa8', p.a, -.08); }
  { const p = pop(T(68), 1.5); if (p) txt('🎂 12', Wd * .5, H * .3, 110 * p.sc, '#ffd23a', p.a, -.04); }
  { const p = pop(T(112), 1.4); if (p) txt('FULL.', Wd * .5, H * .3, 120 * p.sc, '#8ad0ff', p.a, .03); }
  { const p = pop(T(116), 1.6); if (p) txt('EVERY NIGHT 🌙', Wd * .5, H * .3, 84 * p.sc, '#ffffff', p.a, -.03); }
  
  drawBadge(g, Wd, H, 'IN THIS TOWN #4');
  // the END card only
  if (t > T(171) - .1) { const a0 = T(171) - .1, k = Math.min(1, (t - a0) * 5), clk = a0 + .8, clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .2); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore();
    const sc = 1 + .2 * Math.max(0, 1 - (t - a0) * 4), bob = Math.sin(t * 4) * 6 * s;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .34 + bob); g.scale(sc * s, sc * s);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-330, -95, 660, 170, 50); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-40, 72); g.lineTo(0, 130); g.lineTo(40, 72); g.closePath(); g.fill(); g.stroke(); g.fillRect(-36, 64, 72, 14);
    g.fillStyle = '#120c20'; g.font = `900 52px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WOULD YOU STAY? 👇', 0, -24);
    g.font = `800 38px ${FONT}`; g.fillStyle = '#2a7ae8'; g.fillText('STAY 🌧️  or  LEAVE 🎒', 0, 32); g.restore();
    if (t > TE(173) + .1) { const k2 = Math.min(1, (t - TE(173) - .1) * 5), cl = t > TE(173) + .6, ps = cl ? 1 + .2 * Math.max(0, 1 - (t - TE(173) - .6) * 4) : 1;
      g.save(); g.globalAlpha = k2; g.translate(Wd * .5, H * .8); g.scale(ps * s, ps * s); g.fillStyle = cl ? '#5a5a66' : '#e8302a'; g.strokeStyle = '#120c20'; g.lineWidth = 8;
      g.beginPath(); g.roundRect(-170, -40, 340, 80, 40); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `900 38px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cl ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 3); g.restore(); } }
}
