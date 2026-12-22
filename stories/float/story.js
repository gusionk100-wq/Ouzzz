// float ("What If Every Nice Thing You Said Made People Float?") — What If #21, a vertical Short (~54 s), the one Yalan format.
// Every compliment lifts that person: one meter, ten seconds. The counter (top right) shows the meters with the narration.
// Three sets side by side, only the one the camera is in is visible, with its own lights:
//   HOME  (x 0)    sunny kitchen: mom hits the ceiling (hook), the dog floats over the table, both come down. Easy.
//   CLASS (x 100)  your crush asks for a pencil, "You're beautiful." and she lifts off
//   OUT   (x 200)  the school front, the yard, a toy town and clouds: out of the window, over the school, 100 m;
//                  the follow camera rides beside her up there. The truth (she cheats at Uno) brings her down into your arms,
//                  then she asks you to say it again, hand in hand: you float together while everyone looks up.
// Motion is kept soft (user, Dec 22 2026): no 'shake', short shocks, small camera kicks.
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { drawBadge, drawCta } from '/engine/src/engage.js';
import { alive, talkBody, walk, react } from '/engine/src/alive.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey } from '/stories/misir/lib.js';
import { wolf } from '/stories/odin/creatures.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'float';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 54;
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
export const LOOK = {
  you: { hat: 'hair', hairColor: '#3a2416', cloth: '#4a8ae8', clothDark: '#2a5ab0', pocket: true, boots: '#f2f2f2', height: 1.5 },
  crush: { hat: 'long', hatBack: true, hairColor: '#e8a040', cloth: '#ff7ab8', clothDark: '#d0508e', boots: '#ffffff', height: 1.45 },
  mom: { hat: 'long', hatBack: true, hairColor: '#6a3418', cloth: '#7ac85a', clothDark: '#4a9a3a', apron: true, boots: '#f2f2f2', height: 1.6 },
  teacher: { hat: 'hair', hairColor: '#9a9a9a', glasses: true, cloth: '#8a6ac8', clothDark: '#5a4a9a', boots: '#3a3a44', height: 1.66 },
  k1: KID('#f2c230', '#2a1a10'), k2: KID('#4ac08a', '#c8902a', { hat: 'long', hatBack: true }), k3: KID('#e8503a', '#1a1a1a'),
};
const HX = 0, CX = 100, OX = 200;
// HOME
const MOM = [HX + 1.1, -1.45], YOU_K = [HX - .5, -.3], DOG0 = [HX - 1.05, .3], DOG1 = [HX - 1.6, .4], CEIL = 2.5;
// CLASS
const YOU_C = [CX - .4, -.4], CR_C = [CX + .35, -.45];
// OUT
const YOU_Y = [OX - .38, -1.0], LAND = [OX + .2, -.98];
const YARD = { k1: [OX - 1.45, -2.0], k2: [OX + 1.35, -2.2], k3: [OX + 2.1, -1.55], teacher: [OX - 2.25, -1.75], mom: [OX - 1.0, -2.9] };
const DOGY = [OX + .95, -1.7];

// ---------------------------------------------------------------- the meters counter
let METER = [];
function meterAt(t) {
  if (t < METER[0][0]) return null; let i = 0; while (i + 1 < METER.length && t >= METER[i + 1][0]) i++;
  const [t0, v0, dur = .35] = METER[i], prev = i > 0 ? METER[i - 1][1] : 0, v = Math.round(lerp(prev, v0, S(lin(t, t0, t0 + dur))));
  const since = t - t0; return { v, pop: since < .3 ? 1 + .25 * Math.sin(since / .3 * Math.PI) : 1 };
}
// ---------------------------------------------------------------- textures and builders
const emis = (r, g, b) => new THREE.MeshBasicMaterial({ color: HDR(r, g, b) });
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
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
const room = (g, x, w, d, h, wallZ, wallM, floorM, ceilM, sideM) => {
  plane(w, d, floorM, x, 0, wallZ + d / 2, g, { rx: -Math.PI / 2 });
  plane(w, h, wallM, x, h / 2, wallZ, g);
  for (const s of [-1, 1]) plane(d, h, sideM || wallM, x + s * w / 2, h / 2, wallZ + d / 2, g, { ry: -s * Math.PI / 2 });
  plane(w, d, ceilM, x, h, wallZ + d / 2, g, { rx: Math.PI / 2 });
};

// HOME (x 0): the sunny kitchen with a low ceiling
function buildHome(scene) {
  const { g, L } = newSet(scene, 'home'), x = HX, wz = -2.5;
  room(g, x, 7, 7, CEIL, wz, painted(tileTex('#f8f0dc', '#efe4c8', 10)), painted(tileTex('#e8d0a8', '#d8bc90', 8)), flat('#d8ccb4'), flat('#f4e2c0'));
  box(.82, 1.95, .7, flat('#f4f6fa'), x - 2.6, .975, -1.95, g);
  box(3.4, .9, .6, flat('#5a9ae0'), x + 1.0, .45, wz + .3, g); box(3.5, .05, .66, flat('#f4f0e8'), x + 1.0, .92, wz + .32, g);
  box(3.4, .55, .35, flat('#5a9ae0'), x + 1.0, 2.0, wz + .18, g);
  const win = plane(1.1, .7, new THREE.MeshBasicMaterial({ map: sunView(), color: HDR(1.25, 1.25, 1.25) }), x - .3, 1.35, wz + .01, g); win.userData.noShadow = true;
  for (const [w, h, px, py] of [[1.2, .06, x - .3, 1.7], [1.2, .06, x - .3, 1.0], [.06, .7, x - .87, 1.35], [.06, .7, x + .27, 1.35]]) box(w, h, .06, flat('#ffffff'), px, py, wz + .03, g);
  // the stove with a pan and a stack of pancakes
  box(.6, .04, .5, flat('#2a2a34'), x + 1.6, .945, wz + .32, g); cyl(.16, .14, .04, flat('#3a3a44'), x + 1.6, .985, wz + .3, g, 20);
  for (let i = 0; i < 5; i++) cyl(.11, .11, .022, flat(i % 2 ? '#d89a4a' : '#e8b060'), x + .6, .96 + i * .022, wz + .35, g, 20);
  cyl(.05, .05, .02, flat('#ffe070'), x + .6, 1.08, wz + .35, g, 12);
  // the table with a plate, the dog's bowl
  box(1.0, .05, .7, flat('#c8945a'), DOG1[0], .74, DOG1[1], g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.05, .72, .05, flat('#8a5a3a'), DOG1[0] + sx * .44, .36, DOG1[1] + sz * .3, g);
  cyl(.15, .13, .02, flat('#ffffff'), DOG1[0] + .2, .775, DOG1[1] - .1, g, 20);
  cyl(.13, .1, .06, flat('#e83a3a'), DOG0[0] + .5, .03, DOG0[1] + .3, g, 20);
  L.add(pointKey('#fff4e0', 2.6, [x + .3, 1.7, 1.0], { far: 10 }), new THREE.HemisphereLight('#fff8ee', '#c8b090', 1.55));
  const sun = new THREE.DirectionalLight('#fff0c8', 1.0); sun.position.set(x + 2, 5, -6); sun.target.position.set(x, 0, -.5); L.add(sun, sun.target);
  shadows(g);
}
// CLASS (x 100)
function buildClass(scene) {
  const { g, L } = newSet(scene, 'class'), x = CX, wz = -2.6;
  room(g, x, 9, 8, 3.0, wz, flat('#f4ecd6'), painted(tileTex('#d8d4c8', '#c4c0b4', 10)), flat('#fbfbf6'), flat('#ece2c8'));
  box(3.2, 1.2, .05, flat('#2a5a3a'), x - .2, 1.7, wz + .03, g); box(3.3, .06, .12, flat('#c8945a'), x - .2, 1.08, wz + .06, g);
  const chalk = canvasPlane(3.0, 1.0, 900, (c, w, h) => { c.strokeStyle = 'rgba(255,255,255,.85)'; c.fillStyle = 'rgba(255,255,255,.85)'; c.font = `700 ${h * .2}px Arial`; c.textAlign = 'left';
    c.fillText('2 + 2 = 4', w * .06, h * .3); c.fillText('THE WATER CYCLE', w * .5, h * .3); c.lineWidth = 4; c.beginPath(); c.arc(w * .72, h * .65, h * .16, 0, 6.29); c.stroke(); });
  chalk.position.set(x - .2, 1.72, wz + .06); g.add(chalk);
  // windows in the right wall, posters, the clock
  for (const z of [-1.4, .4]) { const w = plane(1.2, 1.0, new THREE.MeshBasicMaterial({ map: sunView(), color: HDR(1.25, 1.25, 1.25) }), x + 4.49, 1.6, z, g, { ry: -Math.PI / 2 }); w.userData.noShadow = true; }
  const clock = cyl(.2, .2, .04, flat('#ffffff'), x + 2.0, 2.45, wz + .03, g, 24); clock.rotation.x = Math.PI / 2;
  for (const [px, c] of [[x - 3.0, '#ffd23a'], [x + 2.6, '#4ac08a']]) box(.7, .9, .02, flat(c), px, 1.7, wz + .02, g);
  // desks
  const desk = (dx, dz) => { box(.9, .05, .55, flat('#e8c890'), dx, .72, dz, g); for (const sx of [-1, 1]) box(.04, .7, .04, flat('#6a6a72'), dx + sx * .4, .35, dz, g); };
  for (const [dx, dz] of [[x - .4, -1.05], [x + .55, -1.05], [x - 1.7, -1.9], [x + 1.6, -1.9], [x - 1.7, -.2], [x + 1.6, -.2], [x - 2.9, -1.05], [x + 2.8, -1.05]]) desk(dx, dz);
  L.add(pointKey('#fffaf0', 6, [x + .5, 2.8, 1.0], { far: 12 }), new THREE.HemisphereLight('#fffaf0', '#c8c0a8', 1.5));
  const sun = new THREE.DirectionalLight('#fff0c8', .8); sun.position.set(x + 6, 6, 3); sun.target.position.set(x, 0, -1); L.add(sun, sun.target);
  shadows(g);
}
// OUT (x 200): the school, the yard, a toy town, clouds
function schoolFront() { const [c, g] = cv(1440, 800); g.fillStyle = '#e88a5a'; g.fillRect(0, 0, 1440, 800);
  g.fillStyle = '#d87a4a'; for (let y = 0; y < 800; y += 20) for (let x = (y / 20) % 2 * 20; x < 1440; x += 40) g.fillRect(x, y, 36, 2);
  g.fillStyle = '#f4f0e8'; g.fillRect(0, 0, 1440, 26); g.fillRect(0, 262, 1440, 10); g.fillRect(0, 528, 1440, 10);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) { const wx = 70 + k * 200, wy = 70 + r * 266; if (r === 2 && k === 3) continue;
    const open = r === 1 && k === 4; g.fillStyle = '#f4f0e8'; g.fillRect(wx - 8, wy - 8, 116, 136); g.fillStyle = open ? '#2a2a3a' : '#9ad0f4'; g.fillRect(wx, wy, 100, 120);
    if (!open) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(wx + 10, wy + 10, 20, 70); g.fillStyle = '#f4f0e8'; g.fillRect(wx + 47, wy, 6, 120); } }
  g.fillStyle = '#6a3a2a'; g.fillRect(640, 600, 160, 200); g.fillStyle = '#f4f0e8'; g.fillRect(590, 560, 260, 40);
  g.fillStyle = '#2a3a8a'; g.font = '900 34px Arial Black, Arial'; g.textAlign = 'center'; g.fillText('SUNNYSIDE SCHOOL', 720, 592); return tx(c); }
function cloudTex() { const [c, g] = cv(256, 128); g.fillStyle = '#ffffff'; for (const [x, y, r] of [[70, 80, 38], [120, 60, 50], [175, 78, 40], [100, 92, 30], [150, 95, 30]]) { g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function buildOut(scene) {
  const { g, L } = newSet(scene, 'out'), x = OX;
  // sky sphere (follows the camera), the ground, the yard
  const [sc, sg] = cv(64, 512); const gr = sg.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#2a7ae0'); gr.addColorStop(.45, '#7ac0f4'); gr.addColorStop(.5, '#e0f2ff'); gr.addColorStop(1, '#e0f2ff'); sg.fillStyle = gr; sg.fillRect(0, 0, 64, 512);
  const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
  dyn.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide, depthWrite: false, fog: false }));
  dyn.sky.userData.noShadow = true; dyn.sky.renderOrder = -1; g.add(dyn.sky);
  const [gc, gg] = cv(512, 512); gg.fillStyle = '#6ab84a'; gg.fillRect(0, 0, 512, 512); const R0 = rng(3); for (let i = 0; i < 900; i++) { gg.fillStyle = R0() < .5 ? '#5aa83e' : '#7ac85a'; gg.fillRect(R0() * 512, R0() * 512, 6, 6); }
  plane(520, 520, painted(tx(gc, [60, 60])), x, -.01, -9, g, { rx: -Math.PI / 2 });
  plane(26, 12, flat('#b8b4ac'), x, 0, -.2, g, { rx: -Math.PI / 2 });
  for (const lx of [-4, 0, 4]) plane(.12, 8, flat('#f4f0e8'), x + lx, .005, -.4, g, { rx: -Math.PI / 2 });
  // the school: front face at z -6, roof at y 10
  const bm = [flat('#d87a4a'), flat('#d87a4a'), flat('#9a5a3a'), flat('#d87a4a'), painted(schoolFront()), flat('#d87a4a')];
  const school = new THREE.Mesh(new THREE.BoxGeometry(18, 10, 10), bm); school.position.set(x, 5, -11); g.add(school);
  for (const [w, d, px, pz] of [[18.4, .4, 0, -6.2], [18.4, .4, 0, -15.8], [.4, 10, -9, -11], [.4, 10, 9, -11]]) box(w, .6, d, flat('#f4f0e8'), x + px, 10.3, pz, g);
  // the open window's pane swung out (window r1 k4 -> x +1.0, y 4.9)
  const pane = box(.5, .6, .03, flat('#9ad0f4'), x + 1.0 + .45, 4.85, -5.85, g); pane.rotation.y = -.9;
  // trees, a fence, the toy town around
  const R = rng(11), tree = (tx_, tz, s = 1) => { cyl(.12 * s, .16 * s, 1.4 * s, flat('#8a5a3a'), tx_, .7 * s, tz, g, 8); const c = new THREE.Mesh(new THREE.SphereGeometry(.9 * s, 12, 10), flat(R() < .5 ? '#3a9a3a' : '#4aac44')); c.position.set(tx_, 1.9 * s, tz); g.add(c); };
  for (const [tx_, tz] of [[-7, -3], [-9, 1], [7.5, -2.5], [9.5, 1.5], [-5.5, 3.5], [6, 4], [-11, -5], [11, -5]]) tree(x + tx_, tz, 1.2 + R() * .4);
  const cols = ['#f4d06a', '#f49a7a', '#9ad0f4', '#c8a8f4', '#f4b04a', '#a8e08a'];
  for (let i = 0; i < 160; i++) { const a = R() * 6.28, r = 22 + R() * 140, hx = x + Math.cos(a) * r, hz = -9 + Math.sin(a) * r;
    if (Math.abs(hx - x) < 16 && hz > -26 && hz < 12) continue; const w = 4 + R() * 6, d = 4 + R() * 6, h = 3 + R() * 6;
    box(w, h, d, flat(cols[i % cols.length]), hx, h / 2, hz, g); const roof = box(w + .4, .5, d + .4, flat(R() < .5 ? '#c8503a' : '#5a6a8a'), hx, h + .25, hz, g); roof.userData.noShadow = true;
    if (i % 3 === 0) tree(hx + w, hz + d, 1.6); }
  for (const rz of [10, -34]) plane(520, 5, flat('#7a7a84'), x, .01, rz, g, { rx: -Math.PI / 2 });
  for (const rx_ of [-24, 26]) plane(5, 520, flat('#7a7a84'), x + rx_, .01, -9, g, { rx: -Math.PI / 2 });
  // clouds (billboarded each frame)
  const ct = cloudTex(); dyn.clouds = [];
  for (let i = 0; i < 46; i++) { const cx = x + (R() - .5) * 120, cy = 18 + R() * 120, cz = -9 + (R() - .5) * 120; if (Math.hypot(cx - x, cz + 9) < 9 && cy > 30) continue;
    const s = 6 + R() * 10, m = new THREE.Mesh(new THREE.PlaneGeometry(s * 2, s), new THREE.MeshBasicMaterial({ map: ct, transparent: true, alphaTest: .05, opacity: .95, depthWrite: false, color: HDR(1.1, 1.1, 1.1) }));
    m.position.set(cx, cy, cz); m.userData.noShadow = true; g.add(m); dyn.clouds.push(m); }
  // a few close clouds around her at 100 m
  for (const [dx, dy, dz, s] of [[-3.5, 98, -13, 2.6], [3.8, 101.5, -12, 3.0], [-2.5, 95.5, -6, 2.2], [4.5, 96, -7, 2.4], [-6, 103, -16, 3.4]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s * 2, s), new THREE.MeshBasicMaterial({ map: ct, transparent: true, alphaTest: .05, opacity: .95, depthWrite: false, color: HDR(1.1, 1.1, 1.1) }));
    m.position.set(x + dx, dy, dz); m.userData.noShadow = true; g.add(m); dyn.clouds.push(m); }
  L.add(new THREE.HemisphereLight('#e8f4ff', '#6a8a4a', 1.5));
  const sun = new THREE.DirectionalLight('#fff4d8', 1.3); sun.position.set(x + 8, 14, 10); sun.target.position.set(x, 0, -2); L.add(sun, sun.target);
  shadows(g);
}

// ---------------------------------------------------------------- her flight outside
let FLY = [];
function flyAt(t) {   // [t, x, y, z] keys, smooth between; a gentle bob while she hangs up there
  let i = 0; while (i + 1 < FLY.length && t >= FLY[i + 1][0]) i++;
  const a = FLY[i], b = FLY[Math.min(i + 1, FLY.length - 1)], k = b[0] > a[0] ? S(lin(t, a[0], b[0])) : 0;
  const p = V(lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)); if (p.y > 3) { p.y += Math.sin(t * 1.7) * .12; p.x += Math.sin(t * 1.1) * .08; } return p;
}
// the follow camera beside her (blended over the camera path)
function followAt(t) {
  const win = [[T(59) - .12, T(87) - .05], [T(107) - .12, T(108) + .1], [T(127) + .15, T(131) + .25]];
  let w = 0; for (const [a, b] of win) w = Math.max(w, Math.min(1, (t - a) / .3, (b - t) / .3));
  if (w <= 0) return null; const p = flyAt(t);
  const k1 = ramp(t, T(62), T(65)), k2 = ramp(t, T(69), T(71));
  const off = V(lerp(lerp(1.5, 2.2, k1), 1.5, k2), lerp(lerp(-.4, 1.6, k1), .35, k2), lerp(lerp(3.6, 3.8, k1), 2.7, k2));
  const lk = V(p.x, p.y + lerp(lerp(.85, -.1, k1), .8, k2), p.z);
  if (t > T(127)) { const pos = p.clone().add(V(1.3, .3, 3.2)); pos.y = Math.max(1.15, pos.y); return { w: Math.max(0, w), pos, look: V(p.x, Math.max(1.1, p.y + .7), p.z), fov: 56 }; }
  return { w: Math.max(0, w), pos: p.clone().add(off).add(V(0, .7, 0)), look: lk, fov: lerp(lerp(54, 60, k1), 50, k2) };
}

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 50, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 50, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
const faceK = (t, [x, z], fov = 44, o = {}) => W_(t, [x + .1, 1.22, z + 1.95], [x, 1.2, z], fov, { creep: .08, ...o });
function cameraPath() {
  const k = [
    // hook: the kitchen, mom drifting up to the ceiling
    K(0, [HX + .3, 1.3, 2.6], [HX + .6, 1.45, -1.3], 56, { creep: .03 }),
    // "great pancakes"
    faceK(T(16) - .05, YOU_K),
    // the dog
    W_(T(23) - .05, [HX - 1.05, 1.35, 3.3], [HX - 1.25, .95, .1], 56, { creep: .03 }),
    // one meter each: both up
    W_(T(34) - .05, [HX - .25, 1.4, 4.3], [HX - .2, 1.45, -1.0], 68, { creep: .02 }),
    // easy
    faceK(T(44) - .08, YOU_K),
    // class: the pencil
    W_(T(45) - .05, [CX - .02, 1.4, 2.5], [CX - .02, 1.25, -.4], 52, { creep: .03 }),
    faceK(T(53) - .05, YOU_C),
    W_(T(58) + .05, [CX + .1, 1.3, 2.7], [CX + .3, 1.75, -.4], 58, { creep: .02 }),
    // outside (the follow camera takes over)
    W_(T(59) - .1, [OX + 2.4, 4.2, -1.2], [OX + 1.0, 4.8, -6], 54),
    // the yard: how do you bring her down
    W_(T(87) - .05, [YOU_Y[0] + .1, 1.05, YOU_Y[1] + 1.95], [YOU_Y[0], 1.3, YOU_Y[1]], 46, { creep: .06 }),
    W_(T(99) - .05, [YOU_Y[0] + .25, .62, YOU_Y[1] + 2.3], [YOU_Y[0] - .02, 1.6, YOU_Y[1]], 54, { creep: .04 }),
    faceK(T(108) + .02, YOU_Y),
    W_(T(125) - .05, [YOU_Y[0] + .25, .62, YOU_Y[1] + 2.3], [YOU_Y[0] - .02, 1.6, YOU_Y[1]], 54, { creep: .04 }),
    // she falls into your arms
    W_(T(128) - .1, [OX + .2, 1.2, 2.6], [OX, 1.8, -1.0], 56),
    K(T(131) + .5, [OX - .12, 1.3, 1.95], [OX - .12, 1.2, -1.0], 52, { dur: 1.3 }),
    // furious, then quiet
    faceK(T(136) - .05, LAND, 44),
    K(T(148), [LAND[0] + .08, 1.24, LAND[1] + 1.75], [LAND[0], 1.22, LAND[1]], 42, { dur: 3.5 }),
    // you nod
    faceK(T(154) - .05, YOU_Y),
    // "then say it again"
    W_(T(156) - .05, [OX - .12, 1.35, 1.75], [OX - .12, 1.2, -1.0], 50, { creep: .04 }),
    // together, everyone looks up
    W_(T(167) - .05, [OX - .1, 1.0, 3.6], [OX - .1, 1.75, -1.3], 58),
    K(TE(185) + 1.0, [OX - .1, 1.2, 4.7], [OX - .1, 2.15, -1.3], 60, { dur: TE(185) + 1.0 - T(167) - .2 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.3) * FPS) / FPS;
  METER = [[-1, 1, .01], [T(22), 1], [T(33), 2], [T(43), 0, .6], [T(59), 10], [T(64), 50, .5], [T(68), 100, .5], [T(107), 99], [T(128), 50, .3], [T(129), 10, .3], [T(135), 0], [T(171), 1, .6]];
  FLY = [[T(59) - .12, OX + 1.0, 4.0, -6.05], [T(61) + .4, OX + 1.0, 5.6, -4.4], [T(64), OX + .8, 11.5, -4.8], [T(67) + .4, OX + .5, 50, -9], [T(69) + .4, OX + .4, 100, -9],
    [T(107), OX + .4, 100, -9], [T(107) + .4, OX + .4, 99, -9], [T(127) + .3, OX + .4, 99, -9], [T(128) + .3, OX + .3, 50, -6], [T(129) + .3, OX + .15, 10, -2],
    [T(131) + .1, LAND[0], .18, LAND[1]]];
  const { scene } = ctx; dyn.scene = scene;
  scene.background = new THREE.Color('#8ac8f4');
  buildHome(scene); buildClass(scene); buildOut(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.armYou = new Arm3D(scene, cast.you); dyn.armCr = new Arm3D(scene, cast.crush);
  dyn.dog = wolf(.95, { fur: '#d0904e', back: '#8a5a2a', belly: '#f6e4c4' }); scene.add(dyn.dog);
  const ht = heartTex(); dyn.hearts = [];
  for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.14, .14), new THREE.MeshBasicMaterial({ map: ht, color: HDR(1.15, 1.15, 1.15), side: THREE.DoubleSide, transparent: true, alphaTest: .05 }));
    m.layers.set(1); m.userData.noShadow = true; m.visible = false; scene.add(m); dyn.hearts.push(m); }
  dyn.cam = cameraPath();
  dyn.cam.kick(T(13) + .15, .18); dyn.cam.kick(T(131) + .1, .15);

  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['fun', 0], ['big', T(58)], ['tense', T(80)], ['warm', T(144)], ['end', T(167)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'sting', { g: .6 }); cue(0, 'sparkle', { g: .5 });
  cue(T(13) + .15, 'bonk', { g: .6 }); cue(T(20), 'sparkle', { g: .45 }); cue(T(24), 'sparkle', { g: .45 }); cue(T(30), 'paws', { g: .3 });
  for (const [kt] of METER.slice(1)) cue(kt, 'pop', { g: .35 });
  cue(T(40), 'whoosh', { g: .3 }); cue(T(44), 'ding', { g: .6 });
  cue(T(45), 'chatter', { dur: T(57) - T(45), g: .35 }); cue(T(45), 'steps', { dur: 1.6, g: .4 });
  cue(T(57) + .3, 'sparkle', { g: .7 }); cue(T(58) + .1, 'chime', { g: .5 }); cue(T(61), 'birds', { dur: 4, g: .3 });
  cue(T(80), 'drone', { dur: T(99) - T(80) }); cue(T(112), 'heart', { dur: T(125) - T(112) });
  cue(T(121), 'ding', { g: .5 }); cue(T(127) + .3, 'whoosh', { g: .6 }); cue(T(131) + .1, 'thud', { g: .5 }); cue(T(131) + .2, 'cloth', { g: .4 });
  cue(T(165), 'sparkle', { g: .6 }); cue(T(169), 'chime', { g: .6 });
  cue(T(174) + .3, 'click'); cue(TE(185) + .2, 'click');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .25; }
const whereIs = x => x < 50 ? 'home' : x < 150 ? 'class' : 'out';
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const f = followAt(t);
  let blurIt = cp.moving > .15;
  if (f) { const dir = new THREE.Vector3(); cam.getWorldDirection(dir); const lookA = cam.position.clone().add(dir.multiplyScalar(5));
    cam.position.lerp(f.pos, f.w); cam.lookAt(lookA.lerp(f.look, f.w)); cam.fov = lerp(cam.fov, f.fov, f.w); cam.updateProjectionMatrix(); if (f.w < .9) blurIt = true; }
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) s.g.visible = s.L.visible = n === where;
  for (const c of Object.values(cast)) c.hide();
  dyn.dog.visible = false; dyn.armYou.hide(); dyn.armCr.hide();
  let look = { focus: 4, coc: 1.6, range: 2.0, sat: 1.16, lift: [.03, .03, .04], bloom: .6, vignette: .22, tint: [1.02, 1.0, .98] };
  const seedOf = n => n.length * 1.7 + n.charCodeAt(0) * .13 + n.charCodeAt(n.length - 1) * .07;
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name];
    if (name !== 'you' && Math.hypot(cam.position.x - x, cam.position.z - z) < .9 && Math.abs(cam.position.y - y - 1) < 1.5) return c;
    c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1, o.pitch || 0);
    const sd = seedOf(name), parts = [talkBody(t, p.mouth || 0, sd)];
    if (o.walk) parts.push(walk(t, o.walk === true ? 1.7 : o.walk, sd));
    for (const r of (o.react || [])) parts.push(react(t, r[0], r[1], r[2] || 1));
    c.draw({ lit: -1, ...alive(t, sd, p, ...parts) }); return c; };
  const bl = seed => blinkAt(t, seed);
  const focusOn = (x, y, z, coc = 1.6, range = 1.6) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const talk = (a, b, sp = 11) => t > a && t < b ? Math.max(0, Math.sin(t * sp)) * .7 : 0;
  const flail = (sd, a = 1) => ({ armR: [140 + 18 * Math.sin(t * 3 + sd) * a, 40], armL: [140 + 18 * Math.sin(t * 3.3 + sd + 1) * a, 40] });
  const heartsAt = [];   // [t0, n, worldPos]

  // ================================================================ HOME
  if (where === 'home') {
    // mom: floats up from frame 0, bonks the ceiling, hangs there, comes down after "ten seconds later"
    const up = t < T(40) ? lerp(.35, CEIL - 1.6, ramp(t, -.3, T(13) + .15)) : lerp(CEIL - 1.6, 0, ramp(t, T(40), T(43)));
    const bonk = t > T(13) + .15 && t < T(13) + .7 ? -Math.sin((t - T(13) - .15) / .55 * Math.PI) * .06 : 0;
    const mom = put('mom', MOM[0], up + bonk, MOM[1], { expr: t < T(13) ? 'surprised' : t < T(16) ? 'worried' : t < T(40) ? 'laugh' : 'smile', look: -.5, blink: t > T(16) && t < T(40) ? 1 : bl(3),
      propR: t < T(40) ? 'spoon' : undefined, ...(up > .2 ? flail(1, t > T(16) ? .5 : 1) : {}) }, { react: [[T(13) + .15, 'pop', .6], [T(43), 'nod', .8]] });
    // the dog: floats over the table, still chewing
    const dk = t < T(40) ? ramp(t, T(25) - .1, T(29)) : 1 - ramp(t, T(40), T(43)), m = dyn.dog, h = m.geometry.parameters.height;
    const dx = lerp(DOG0[0], DOG1[0], dk), dz = lerp(DOG0[1], DOG1[1], dk), dy = dk * .95 + (dk > .5 ? Math.sin(t * 2.2) * .04 : 0);
    m.position.set(dx, h / 2 + dy, dz); m.rotation.set(0, Math.atan2(cam.position.x - dx, cam.position.z - dz), Math.sin(t * 1.6) * .06 * dk); m.scale.set(-1, 1, 1); m.visible = true;
    m.set('stand', dk > .1 && dk < .9 ? (t * 2) % 1 : 0, bl(7) > .5 ? 1 : 0, t > T(23) && t < T(26) ? 1 : .4);
    const youC = put('you', YOU_K[0], 0, YOU_K[1], {
      expr: t > T(44) - .1 ? 'smug' : t < T(16) ? 'surprised' : t > T(33) && t < T(37) ? 'laugh' : 'grin', look: t < T(23) ? .6 : t < T(34) ? -.5 : .2, lookY: t < T(16) ? .5 : t > T(25) && t < T(33) ? .2 : 0,
      blink: bl(2), lid: t > T(44) - .1 ? .4 : 0, mouth: talk(T(20), TE(21)) + talk(T(23), TE(24)),
      armR: t > T(20) && t < T(22) + .4 ? [120, 50] : t > T(23) && t < T(24) + .5 ? [100, 60] : undefined },
      { react: [[T(20), 'pop', .6], [T(23), 'pop', .6], [T(33), 'laugh', 1.3], [T(44), 'nod', .9]] });
    heartsAt.push([-.5, 10, () => mom.toWorld(0, 300, .1)], [T(20) + .3, 10, () => mom.toWorld(0, 300, .1)], [T(24) + .1, 10, () => V(dx, dy + .7, dz + .1)]);
    focusOn(lerp(YOU_K[0], MOM[0], .5), 1.4, -.8, 1.0, 4);
    if (t > T(23) && t < T(34)) focusOn(dx, dy + .5, dz, 1.0, 3);
  }
  // ================================================================ CLASS
  else if (where === 'class') {
    const k = ramp(t, T(45), T(47) + .3), cx = lerp(CX + 2.4, CR_C[0], k), lift = ramp(t, T(58) + .1, T(59) + .25) * 1.35;
    const youC = put('you', YOU_C[0], 0, YOU_C[1], { expr: t > T(58) ? 'surprised' : t > T(56) ? 'stare' : t > T(53) ? 'smile' : 'neutral', look: .55, lookY: t > T(58) ? .7 : 0, blink: t > T(56) && t < T(58) ? 0 : bl(2),
      mouth: talk(T(57), TE(58), 12) }, { react: [[T(53), 'pop', .5], [T(58) + .1, 'shock', .6]] });
    const cr = put('crush', cx, lift, CR_C[1], { expr: lift > .1 ? 'surprised' : t > T(57) ? 'stare' : 'smile', look: -.55, blink: bl(5), mouth: talk(T(48), TE(52), 12),
      ...(lift > .1 ? flail(2) : { armR: t > T(48) && t < T(53) ? [70, 80] : undefined }) }, { walk: k > 0 && k < 1, react: [[T(58), 'pop', .7]] });
    put('k1', CX - 1.7, 0, -1.55, { expr: t > T(58) + .3 ? 'surprised' : 'neutral', look: .7, lookY: t > T(58) + .3 ? .6 : 0, blink: bl(8) });
    put('k2', CX + 1.6, 0, -1.6, { expr: t > T(58) + .3 ? 'surprised' : 'smile', look: -.7, lookY: t > T(58) + .3 ? .6 : 0, blink: bl(9) });
    put('teacher', CX - 2.6, 0, -2.05, { expr: t > T(58) + .3 ? 'surprised' : 'focused', look: .6, blink: bl(4), propR: 'pen', armR: [60, 80] });
    heartsAt.push([T(57) + .4, 14, () => cr.toWorld(0, 300, .1)]);
    focusOn(lerp(YOU_C[0], cx, .5), 1.2, -.45, 1.0, 3);
  }
  // ================================================================ OUT
  else {
    dyn.sky.position.copy(cam.position);
    for (const c of dyn.clouds) c.quaternion.copy(cam.quaternion);
    const P = flyAt(t), landed = t > T(131) + .1, fall = t > T(127) + .3 && !landed;
    const endUp = ramp(t, T(169), T(173) + .8) * 1.0, hand = t > T(160);
    // her
    const crY = landed ? (t < T(136) ? .18 : 0) + endUp : P.y, crX = landed ? LAND[0] : P.x, crZ = landed ? LAND[1] : P.z;
    const crExpr = t < T(80) ? 'surprised' : t < T(107) - .1 ? 'worried' : t < T(126) ? (t < T(110) ? 'smug' : 'worried') : t < T(131) + .1 ? 'surprised'
      : t < T(136) ? 'surprised' : t < T(144) ? 'angry' : t < T(156) ? 'neutral' : t < T(167) ? 'smile' : 'laugh';
    const cr = put('crush', crX, crY, crZ, { expr: crExpr, look: landed ? -.6 : .1, lookY: landed ? 0 : -.3, blink: crExpr === 'laugh' ? 1 : bl(5), lid: t > T(107) && t < T(110) ? .5 : 0,
      mouth: talk(T(138), TE(143), 13) + talk(T(148), TE(153), 10) + talk(T(156), TE(163), 10), sweat: t > T(80) && t < T(107) ? 1 : 0,
      ...(!landed ? flail(2, t > T(107) && t < T(126) ? .3 : 1) : t > T(138) && t < T(144) ? { armR: [60 + 20 * Math.sin(t * 6), 70] } : {}),
      noArmL: hand, tilt: landed && t < T(136) ? 8 : 0 },
      { react: [[T(107), 'nod', .8], [T(131) + .1, 'pop', .6], [T(140), 'pop', .5], [T(144), 'slump', 1.2], [T(169), 'pop', .8]] });
    // you (on the ground; at the end you rise with her)
    const shout = (t > T(103) && t < TE(106)) || (t > T(125) && t < TE(127) + .2);
    const youC = put('you', YOU_Y[0], endUp, YOU_Y[1], {
      expr: t > T(167) ? 'laugh' : t > T(164) ? 'smile' : t > T(154) && t < T(156) ? 'smile' : t > T(144) ? 'stare' : t > T(135) ? 'grin' : t > T(131) ? 'surprised' : shout ? 'grin' : t > T(118) ? 'smug' : t > T(108) ? 'worried' : 'worried',
      look: t > T(131) ? .55 : .1, lookY: t < T(131) ? .75 : 0, blink: t > T(167) ? 1 : bl(2), sweat: t > T(87) && t < T(118) ? 1 : 0,
      mouth: (shout ? Math.max(0, Math.sin(t * 13)) * .9 : 0) + talk(T(99), TE(102)) + talk(T(164), TE(166), 9),
      armR: shout ? [150, 20] : undefined, armL: shout ? [150, 20] : undefined, noArmR: t > T(131) + .1 && t < T(136) },
      { react: [[T(118), 'pop', .6], [T(131) + .1, 'slump', .6], [T(154), 'nod', 1.0], [T(169), 'pop', .8]] });
    if (t > T(131) + .1 && t < T(136)) dyn.armYou.set(1, cast.crush.toWorld(-30, 560, .12), { sag: .03 });
    if (hand) dyn.armCr.set(-1, cast.you.toWorld(75, 600, .1), { sag: .02 });
    // the crowd in the yard looks up
    const ups = t < T(131) ? .7 : t > T(167) ? .5 : 0;
    put('k1', ...[YARD.k1[0], 0, YARD.k1[1]], { expr: t > T(167) ? 'laugh' : t > T(131) ? 'smile' : 'surprised', look: .4, lookY: ups, blink: t > T(167) ? 1 : bl(8) });
    put('k2', ...[YARD.k2[0], 0, YARD.k2[1]], { expr: t > T(167) ? 'smile' : t > T(120) && t < T(131) ? 'laugh' : 'surprised', look: -.4, lookY: ups, blink: bl(9) });
    put('k3', ...[YARD.k3[0], 0, YARD.k3[1]], { expr: t > T(167) ? 'surprised' : 'worried', look: -.6, lookY: ups, blink: bl(10) }, { react: [[T(169), 'pop', .6]] });
    put('teacher', ...[YARD.teacher[0], 0, YARD.teacher[1]], { expr: t > T(167) ? 'smile' : 'surprised', look: .5, lookY: ups, blink: bl(4) });
    if (t > T(164)) { put('mom', YARD.mom[0], 0, YARD.mom[1], { expr: 'laugh', look: .3, lookY: .5, blink: 1, armR: [150, 30] }, { react: [[T(169), 'laugh', 1.5]] });
      const m = dyn.dog, h = m.geometry.parameters.height; m.position.set(DOGY[0], h / 2, DOGY[1]); m.rotation.set(0, Math.atan2(cam.position.x - DOGY[0], cam.position.z - DOGY[1]), 0); m.scale.set(-1, 1, 1); m.visible = true;
      m.set('stand', 0, bl(7) > .5 ? 1 : 0, .8); }
    heartsAt.push([T(165) + .2, 16, () => V((YOU_Y[0] + LAND[0]) / 2, 1.6 + endUp, YOU_Y[1])], [T(170), 12, () => V((YOU_Y[0] + LAND[0]) / 2, 1.8 + endUp, YOU_Y[1])]);
    if (f && f.w > .5) focusOn(P.x, P.y + .6, P.z, .8, 6);
    else focusOn(YOU_Y[0] + .2, 1.2, YOU_Y[1], 1.0, 4);
    if (fall) focusOn(P.x, P.y, P.z, .6, 8);
  }
  // ================================================================ the hearts
  { let used = 0;
    for (const [h0, n, at] of heartsAt) { const age = t - h0; if (age < 0 || age > 1.8) continue; const o = at(), R = rng(Math.round(h0 * 997) + 7);
      for (let i = 0; i < n && used < dyn.hearts.length; i++) { const m = dyn.hearts[used++], a = R() * 6.28, sp = .35 + R() * .5;
        m.visible = true; m.position.set(o.x + Math.cos(a) * sp * age + Math.sin(age * 4 + i) * .05, o.y + (.2 + R() * .6) * age, o.z + Math.sin(a) * sp * age * .5 + .1);
        m.quaternion.copy(cam.quaternion); m.rotateZ(Math.sin(age * 3 + i) * .4); const k = Math.min(1, age * 6, (1.8 - age) * 2); m.material.opacity = k; m.scale.setScalar(Math.max(.05, k) * (.8 + R() * .6)); } }
    for (let i = used; i < dyn.hearts.length; i++) dyn.hearts[i].visible = false; }
  if (blurIt) look.blur = 16;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { if (a <= 0) return; g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.3 - .3 * Math.min(1, k * 5), a: Math.min(1, k * 12, (1 - k) * 4) }; };
  const win = (a, b, fi = 6, fo = 5) => Math.min(1, (t - a) * fi, (b - t) * fo);
  // the title from frame 0
  if (t < T(10) + .4) { const a = Math.min(1, (T(10) + .4 - t) * 5);
    txt('WHAT IF EVERY NICE WORD', Wd * .5, H * .135, 60, '#ffffff', a); txt('MADE PEOPLE FLOAT?', Wd * .5, H * .185, 74, '#ff7ab8', a); }
  { const p = pop(T(13) + .15, .8); if (p) txt('BONK!', Wd * .66, H * .3, 100 * p.sc, '#ffd23a', p.a, .08); }
  if (t > T(30) && t < T(33) + .2) txt('CHOMP CHOMP', Wd * .35, H * .32, 60, '#ffffff', win(T(30), T(33) + .2), -.06);
  { const p = pop(T(34), 1.6); if (p) txt('1 m EACH', Wd * .5, H * .3, 80 * p.sc, '#ffffff', p.a, -.04); }
  { const p = pop(T(37), 1.4); if (p) txt('⏱️ 10 SEC', Wd * .5, H * .3, 80 * p.sc, '#ffffff', p.a, .04); }
  { const p = pop(T(44) + .05, 1.0); if (p) txt('EASY.', Wd * .5, H * .3, 110 * p.sc, '#ffd23a', p.a, -.05); }
  if (t > T(48) && t < T(53)) txt('✏️?', Wd * .7, H * .33, 100, '#fff', win(T(48), T(53)));
  if (t > T(80) && t < T(87)) txt('😰', Wd * .74, H * .34, 110, '#fff', win(T(80), T(87)));
  if (t > T(112) && t < T(118)) txt('🤔', Wd * .72, H * .34, 110, '#fff', win(T(112), T(118)));
  // the Uno memory: a fan of cards, a sneaky extra card under her sleeve
  if (t > T(118) + .3 && t < T(125)) { const a = win(T(118) + .3, T(125)), bob = Math.sin(t * 3) * 6 * s;
    g.save(); g.globalAlpha = a; g.translate(Wd * .5, H * .33 + bob); g.scale(s, s);
    for (const [i, col, lab] of [[-1, '#e8302a', '7'], [0, '#2a7ae8', '+2'], [1, '#2a2a34', '+4']]) { g.save(); g.rotate(i * .28); g.translate(0, -40);
      g.fillStyle = '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 8; g.beginPath(); g.roundRect(-70, -110, 140, 210, 16); g.fill(); g.stroke();
      g.fillStyle = col; g.beginPath(); g.roundRect(-58, -98, 116, 186, 12); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, -5, 46, 70, .5, 0, 6.29); g.fill();
      g.fillStyle = col; g.font = `900 52px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lab, 0, -2); g.restore(); }
    g.restore(); txt('SHE CHEATS AT UNO', Wd * .5, H * .44, 58, '#ffd23a', a); }
  { const p = pop(T(125) + .1, 1.0); if (p) txt('THE TRUTH!', Wd * .5, H * .3, 96 * p.sc, '#ffd23a', p.a, -.05); }
  { const p = pop(T(131) + .1, 1.0); if (p) txt('CAUGHT!', Wd * .5, H * .3, 96 * p.sc, '#ffffff', p.a, .05); }
  if (t > T(144) && t < T(148)) txt('...', Wd * .82, H * .28, 110, '#fff', win(T(144), T(148)));
  // the meters counter (top right)
  { const c = meterAt(t); if (c) { const w = 330 * s, x0 = Wd * .955 - w, y0 = H * .05, end = t > T(171);
    g.save(); g.translate(x0 + w / 2, y0 + 44 * s); g.scale(c.pop, c.pop); g.fillStyle = 'rgba(18,12,32,.85)'; g.beginPath(); g.roundRect(-w / 2, -44 * s, w, 88 * s, 24 * s); g.fill();
    g.font = `900 ${30 * s}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.fillText('🎈 FLOAT', -w / 2 + 18 * s, 2 * s);
    g.textAlign = 'right'; g.fillStyle = end ? '#ff7ab8' : '#7ad0ff'; g.font = `900 ${42 * s}px ${FONT}`; g.fillText(c.v + (end ? ' m 💗' : ' m'), w / 2 - 18 * s, 2 * s); g.restore(); } }
  drawBadge(g, Wd, H, 'WHAT IF #21');
  drawCta(g, t, T(87) + .1, Wd, H, 'Follow for more What Ifs', { y: .27 });
  // LIKE at ~65 %
  { const a0 = T(108) + .1, a1 = T(118) + .1, clk = a0 + 1.0; if (t > a0 && t < a1) {
    const k = Math.min(1, (t - a0) * 4, (a1 - t) * 5), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .14); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore();
    if (!clicked) { const cx = Wd * .5 + (1 - S(lin(t, a0, clk))) * 220 * s + 120 * s, cy = H * .14 + 60 * s; g.save(); g.globalAlpha = k; g.fillStyle = '#fff'; g.strokeStyle = '#120c20'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 70 * s); g.lineTo(cx + 18 * s, cy + 54 * s); g.lineTo(cx + 34 * s, cy + 84 * s); g.lineTo(cx + 46 * s, cy + 78 * s); g.lineTo(cx + 30 * s, cy + 48 * s); g.lineTo(cx + 52 * s, cy + 48 * s); g.closePath(); g.fill(); g.stroke(); g.restore(); } } }
  // the end: a two-sided comment balloon + a small SUBSCRIBE
  if (t > T(174)) { const k = Math.min(1, (t - T(174)) * 5), sc = 1 + .2 * Math.max(0, 1 - (t - T(174)) * 4), bob = Math.sin(t * 4) * 6 * s;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .2 + bob); g.scale(sc * s, sc * s);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-330, -95, 660, 170, 50); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-40, 72); g.lineTo(0, 130); g.lineTo(40, 72); g.closePath(); g.fill(); g.stroke(); g.fillRect(-36, 64, 72, 14);
    g.fillStyle = '#120c20'; g.font = `900 54px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COMMENT 👇', 0, -24);
    g.font = `800 36px ${FONT}`; g.fillStyle = '#d0508e'; g.fillText('SAY IT  or  KEEP IT', 0, 32); g.restore();
    if (t > TE(185) + .2) { const k2 = Math.min(1, (t - TE(185) - .2) * 5), cl = t > TE(185) + .8, ps = cl ? 1 + .2 * Math.max(0, 1 - (t - TE(185) - .8) * 4) : 1;
      g.save(); g.globalAlpha = k2; g.translate(Wd * .5, H * .8); g.scale(ps * s, ps * s); g.fillStyle = cl ? '#5a5a66' : '#e8302a'; g.strokeStyle = '#120c20'; g.lineWidth = 8;
      g.beginPath(); g.roundRect(-170, -40, 340, 80, 40); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `900 38px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cl ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 3); g.restore(); } }
}
