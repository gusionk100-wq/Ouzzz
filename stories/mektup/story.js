// mektup ("In This Town, Every Kid Gets a Letter From Their Future Self") — In This Town #3, a vertical Short (~55 s).
// Every kid gets a letter from their future self at twelve; you don't. Day 2, day 30. The mailman shrugs. At night, in the post
// office's back room: thousands of letters, all in YOUR handwriting. The envelope on his desk: you write them all, for fifty years.
// He retires; your first letter is to yourself. Sets: STREET (x 0, envelopes rain down; your mailbox), POST (x 100, counter +
// pigeonholes), BACK ROOM (x 200, night: shelves, heaps of envelopes, a corkboard, the mailman's desk with a lamp).
// Engagement overlays ONLY at the end (user, Dec 23). Motion is soft (no 'shake'); words by index T(i).
import * as THREE from 'three';
import { Toon, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { drawBadge } from '/engine/src/engage.js';
import { alive, talkBody, walk, react } from '/engine/src/alive.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'mektup';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 55;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
const HAND = '"DejaVu Serif", Georgia, serif';
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {}, SETS = {};

const KID = (cloth, hair, o = {}) => ({ hat: 'hair', hairColor: hair, cloth, clothDark: shade(cloth, .72), boots: '#f2f2f2', height: 1.42, ...o });
const ADULT = (cloth, hair, o = {}) => ({ hat: 'hair', hairColor: hair, cloth, clothDark: shade(cloth, .72), boots: '#3a3a44', height: 1.66, ...o });
export const LOOK = {
  you: { hat: 'hair', hairColor: '#3a2416', cloth: '#4a8ae8', clothDark: '#2a5ab0', pocket: true, boots: '#f2f2f2', height: 1.5 },
  bf: KID('#e8503a', '#1a1a1a', { height: 1.5 }),
  mail: ADULT('#3a5aa8', '#d8d8d8', { hat: 'police', hatColor: '#2a3a7a', hatGold: '#e8302a', glasses: true, beard: '#e8e8e8', beardLen: .5, height: 1.62 }),
  k1: KID('#9a6ae8', '#2a1a10'), k2: KID('#ff7ab8', '#c8902a', { hat: 'long', hatBack: true }), k3: KID('#4ac08a', '#1a1a1a'),
  k4: KID('#f29a3a', '#6a3a1a', { hat: 'long', hatBack: true }), k5: KID('#f2c230', '#3a2416'), a1: ADULT('#c8a8f4', '#6a3418', { hat: 'long', hatBack: true }),
};
const SX = 0, PX = 100, BX = 200;
// STREET
const YOU_S = [SX + .05, -.5], BF = [SX - 1.35, -1.35], MBOX = V(SX + .85, 0, -.45);
const KIDS = { k1: [SX + 1.35, -1.8], k2: [SX - 2.15, -2.0], k3: [SX + 2.2, -1.25], k4: [SX - .55, -2.8], k5: [SX + .75, -3.1], a1: [SX - 1.2, -3.3] };
// POST OFFICE
const YOU_P = [PX + .75, -.15], MAIL_P = [PX - .35, -1.55];
// BACK ROOM
const YOU_B = [BX - .35, -.35], MAIL_B = [BX - 1.75, -1.35], BOARD = V(BX - 1.05, 1.55, -2.37), DESK = V(BX + 1.0, 0, -1.5);
const PAPER = V(BX + 1.0, 1.28, -1.02), ENV = V(BX + 1.08, .98, -1.55);

// handwriting: char by char with a little jitter
function hand(g, text, x, y, size, maxW, { col = '#1c2c6a', seed = 1, lh = 1.45, n = 1e9 } = {}) {
  const R = rng(seed); g.save(); g.fillStyle = col; g.textBaseline = 'alphabetic'; g.font = `italic 600 ${size}px ${HAND}`;
  const words = text.split(' '); let cx = x, cy = y, k = 0;
  for (const w of words) { const ww = g.measureText(w + ' ').width; if (cx + ww > x + maxW && cx > x) { cx = x; cy += size * lh; }
    if (k++ >= n) break;
    for (const ch of w + ' ') { const cw = g.measureText(ch).width; g.save(); g.translate(cx, cy + (R() - .5) * size * .08); g.rotate((R() - .5) * .12); g.fillText(ch, 0, 0); g.restore(); cx += cw * (.96 + R() * .08); } }
  g.restore();
}
function paperDraw(text, { title = '', sign = '', seed = 3, n = 1e9, size = 54, lined = true } = {}) { return (g, w, h) => {
  g.fillStyle = '#fbf7ea'; g.fillRect(0, 0, w, h);
  if (lined) { g.strokeStyle = 'rgba(90,140,220,.35)'; g.lineWidth = 3; for (let y = h * .2; y < h * .95; y += size * 1.45) { g.beginPath(); g.moveTo(w * .06, y + 10); g.lineTo(w * .94, y + 10); g.stroke(); }
    g.strokeStyle = 'rgba(230,90,90,.45)'; g.beginPath(); g.moveTo(w * .1, 0); g.lineTo(w * .1, h); g.stroke(); }
  if (title) hand(g, title, w * .14, h * .12, size * 1.05, w * .8, { seed: seed + 9 });
  hand(g, text, w * .14, h * .2, size, w * .78, { seed, n });
  if (sign) hand(g, sign, w * .5, h * .9, size * .9, w * .45, { seed: seed + 5 });
}; }
function envDraw(to, from, seed = 2) { return (g, w, h) => {
  g.fillStyle = '#f4ead0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8b48a'; g.lineWidth = w * .012; g.strokeRect(0, 0, w, h);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * .52); g.lineTo(w, 0); g.stroke();
  g.fillStyle = '#d0402a'; g.beginPath(); g.arc(w / 2, h * .52, h * .09, 0, 6.29); g.fill();
  hand(g, to, w * .14, h * .78, h * .14, w * .8, { seed }); if (from) hand(g, from, w * .5, h * .94, h * .08, w * .48, { seed: seed + 3, col: '#5a4a3a' });
}; }
function dynPaper(w, h, pw, mk) {   // a paper whose text grows: redraw only when the word count changes
  const [c, g] = cv(pw, Math.round(pw * h / w)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: HDR(1.08, 1.08, 1.08), side: THREE.DoubleSide })); m.userData.noShadow = true;
  let last = -1; m.userData.set = n => { if (n === last) return; last = n; g.clearRect(0, 0, c.width, c.height); mk(n)(g, c.width, c.height); t.needsUpdate = true; }; return m;
}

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
  const sky = dyn.sky = plane(60, 30, new THREE.MeshBasicMaterial({ color: HDR(.62, .82, 1.0) }), x, 12, -16, g); sky.userData.noShadow = true;
  plane(60, 40, painted(tileTex('#c8c4bc', '#bcb8b0', 30)), x, 0, -6, g, { rx: -Math.PI / 2 });
  plane(60, 4, flat('#6a6a74'), x, .005, 2.6, g, { rx: -Math.PI / 2 });
  for (let i = -6; i <= 6; i++) plane(.8, .12, flat('#f4f0e8'), x + i * 2, .01, 2.6, g, { rx: -Math.PI / 2 });
  const cols = ['#f49a7a', '#f4d06a', '#9ad0f4', '#c8a8f4', '#a8e08a', '#f4b04a', '#ff9ac0'];
  for (let i = -6; i <= 6; i++) { const w = 2.3, h = 3.2 + (i * 37 % 5) * .3; const b = box(w, h, 2.5, flat(cols[(i + 7) % cols.length]), x + i * 2.4, h / 2, -5.6, g);
    const f = plane(w, h, painted(facade(cols[(i + 7) % cols.length], i + 20)), x + i * 2.4, h / 2, -4.34, g); f.userData.noShadow = true;
    box(w + .2, .25, 2.8, flat(shade(cols[(i + 7) % cols.length], .7)), x + i * 2.4, h + .12, -5.6, g); }
  // lamp posts, bunting
  for (const lx of [-4.6, 4.6]) { cyl(.05, .06, 3.2, flat('#3a3a44'), x + lx, 1.6, -3.6, g, 8); const b = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), new THREE.MeshBasicMaterial({ color: HDR(1.6, 1.5, 1.2) })); b.position.set(x + lx, 3.25, -3.6); g.add(b); }
  for (let i = 0; i < 18; i++) { const fx = x - 4.4 + i * .52, fy = 3.0 - Math.sin(i / 17 * Math.PI) * .45; const fl = canvasPlane(.22, .26, 64, (c, w, h) => { c.fillStyle = cols[i % cols.length]; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w / 2, h); c.closePath(); c.fill(); }); fl.position.set(fx, fy, -3.6); g.add(fl); }
  dyn.hemi = new THREE.HemisphereLight('#f4fbff', '#b0a890', 1.55); L.add(dyn.hemi);
  dyn.lampL = pointKey('#ffb860', 0, [x, 1.6, 1.0], { far: 9 }); L.add(dyn.lampL);
  const sun = dyn.sun = new THREE.DirectionalLight('#fff4d8', 1.2); sun.position.set(x + 5, 8, 6); sun.target.position.set(x, 0, -2); L.add(sun, sun.target);
  shadows(g);
}
// the mailbox on the street
function buildMailbox() {
  const g = SETS.street.g, p = MBOX; box(.06, 1.0, .06, flat('#5a4a3a'), p.x, .5, p.z, g);
  box(.3, .26, .44, flat('#5a9af8'), p.x, 1.12, p.z, g); const top = cyl(.15, .15, .44, flat('#5a9af8'), p.x, 1.25, p.z, g, 16); top.rotation.x = Math.PI / 2;
  dyn.flag = box(.03, .2, .02, flat('#e8302a'), p.x + .17, 1.3, p.z - .1, g);
  dyn.lid = new THREE.Group(); dyn.lid.position.set(p.x, 1.0, p.z + .22); g.add(dyn.lid); const lid = box(.3, .38, .02, flat('#4a8af0'), 0, .19, 0, dyn.lid);
}
// POST OFFICE (x 100)
function holesDraw(g, w, h) { g.fillStyle = '#8a5a34'; g.fillRect(0, 0, w, h); const R = rng(5), cols = 12, rows = 6, cw = w / cols, rh = h / rows;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const x = k * cw, y = r * rh; g.fillStyle = '#3a2414'; g.fillRect(x + 6, y + 6, cw - 12, rh - 12);
    const n = Math.floor(R() * 4); for (let i = 0; i < n; i++) { g.fillStyle = ['#f4ead0', '#ffffff', '#f8e0e8', '#e0ecf8'][i % 4]; g.fillRect(x + 10 + i * 4, y + rh * .35 - i * 3, cw - 24, rh * .55); } }
  g.fillStyle = '#ffd890'; g.font = `900 ${rh * .22}px ${FONT}`; g.textAlign = 'center'; for (let k = 0; k < cols; k++) g.fillText(String.fromCharCode(65 + k), k * cw + cw / 2, h - 4); }
function buildPost(scene) {
  const { g, L } = newSet(scene, 'post'), x = PX, wz = -2.4;
  room(g, x, 7, 6, 3.0, wz, flat('#e8dcc0'), painted(tileTex('#a87a54', '#9a6e4a', 10)), flat('#e0d4b8'), flat('#d8c8a4'));
  const holes = canvasPlane(4.2, 1.7, 1200, holesDraw, { alpha: false }); holes.position.set(x - .3, 1.75, wz + .02); g.add(holes);
  const sign = canvasPlane(2.4, .42, 900, (c, w, h) => { c.fillStyle = '#2a3a7a'; c.beginPath(); c.roundRect(0, 0, w, h, h * .2); c.fill(); c.font = `900 ${h * .58}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffd23a'; c.fillText('✉ POST OFFICE', w / 2, h * .55); }, { alpha: false, gain: 1.1 });
  sign.position.set(x - .3, 2.8, wz + .03); g.add(sign);
  box(3.4, 1.0, .6, flat('#7a4a2a'), x - .35, .5, -.95, g); box(3.5, .06, .7, flat('#c8945a'), x - .35, 1.03, -.95, g);
  for (let i = 0; i < 5; i++) { const e = canvasPlane(.24, .16, 128, envDraw('', '', i + 1), { alpha: false }); e.position.set(x - 1.4 + i * .22, 1.065, -.95); e.rotation.set(-Math.PI / 2, 0, (i - 2) * .3); g.add(e); }
  box(.5, .4, .4, flat('#c8945a'), x + 2.6, .2, -1.8, g); box(.5, .4, .4, flat('#b8844a'), x + 2.6, .6, -1.8, g);
  const door = canvasPlane(1.0, 2.0, 300, (c, w, h) => { c.fillStyle = '#6a4a2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff4a8'; c.fillRect(w * .15, h * .2, w * .7, h * .14); c.fillStyle = '#2a1a10'; c.font = `900 ${h * .05}px ${FONT}`; c.textAlign = 'center'; c.fillText('STAFF ONLY', w / 2, h * .29); c.fillStyle = '#d8b04a'; c.beginPath(); c.arc(w * .85, h * .55, w * .05, 0, 6.29); c.fill(); }, { alpha: false });
  door.position.set(x + 3.49, 1.0, -1.0); door.rotation.y = -Math.PI / 2; g.add(door);
  for (const z of [.4]) { const w = plane(1.2, 1.0, new THREE.MeshBasicMaterial({ map: sunView(), color: HDR(1.2, 1.2, 1.2) }), x - 3.49, 1.6, z, g, { ry: Math.PI / 2 }); w.userData.noShadow = true; }
  L.add(pointKey('#fff4e0', 5, [x + .4, 2.6, 1.4], { far: 12 }), new THREE.HemisphereLight('#fff8ec', '#a88a6a', 1.45));
  const sun = new THREE.DirectionalLight('#fff0c8', .7); sun.position.set(x - 6, 6, 3); sun.target.position.set(x, 0, -1); L.add(sun, sun.target);
  shadows(g);
}
// BACK ROOM (x 200) at night
function bundleDraw(seed) { return (g, w, h) => { const R = rng(seed); g.fillStyle = '#5a3a20'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) { const x = k * w / 10 + 4, y = r * h / 3 + 6; g.fillStyle = ['#f4ead0', '#ffffff', '#f0e4c8'][Math.floor(R() * 3)]; g.fillRect(x, y + h / 3 * .2, w / 10 - 8, h / 3 * .72);
    g.fillStyle = '#c8302a'; g.fillRect(x, y + h / 3 * .5, w / 10 - 8, 4); }
  g.fillStyle = '#ffd890'; g.font = `900 ${h * .08}px ${FONT}`; for (let r = 0; r < 3; r++) g.fillText(String(1970 + Math.floor(seed * 7 + r * 13) % 55), 8, r * h / 3 + h * .1); }; }
function buildBack(scene) {
  const { g, L } = newSet(scene, 'back'), x = BX, wz = -2.4;
  room(g, x, 6, 6, 2.8, wz, flat('#4a4a6a'), painted(tileTex('#5a4a40', '#52443a', 8)), flat('#2a2a3a'), flat('#3a3a58'));
  for (const [sx, sd] of [[x + 1.6, 3], [x - 2.45, 5]]) { box(1.4, 2.4, .5, flat('#4a3020'), sx, 1.2, wz + .27, g);
    const f = canvasPlane(1.3, 2.3, 400, bundleDraw(sd), { alpha: false, gain: .95 }); f.position.set(sx, 1.2, wz + .53); g.add(f); }
  for (const [sx, sz] of [[x + 2.65, -.6], [x + 2.65, .6]]) { box(.5, 2.4, 1.1, flat('#4a3020'), sx, 1.2, sz, g); const f = canvasPlane(1.0, 2.3, 300, bundleDraw(sx + sz * 3), { alpha: false, gain: .9 }); f.position.set(sx - .26, 1.2, sz); f.rotation.y = -Math.PI / 2; g.add(f); }
  // corkboard with pinned letters
  box(1.5, 1.0, .04, flat('#b8844a'), BOARD.x, BOARD.y, wz + .02, g);
  dyn.letterA = canvasPlane(.42, .56, 700, paperDraw('Dont be scared of the big test. You pass. Also, adopt the cat.', { title: 'Dear Lily,', sign: '- Lily, age 30', seed: 11, size: 48 }), { alpha: false, gain: 1.08 });
  dyn.letterA.position.set(BOARD.x - .25, BOARD.y, wz + .05); g.add(dyn.letterA);
  dyn.homework = canvasPlane(.42, .56, 700, paperDraw('This summer I went to the lake and I saw a big fish. The end.', { title: 'My Summer', sign: 'by Sam, class 6B', seed: 21, size: 48 }), { alpha: false, gain: 1.08 });
  dyn.homework.position.set(BOARD.x + .27, BOARD.y, wz + .05); g.add(dyn.homework);
  for (const [px, py] of [[-.25, .25], [.27, .25]]) { const pin = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), flat('#e8302a')); pin.position.set(BOARD.x + px, BOARD.y + py, wz + .07); g.add(pin); }
  // heaps of envelopes on the floor
  const R = rng(77), envs = [envDraw('', ''), envDraw('', '', 5)];
  const tex = envs.map(d => { const [c, gg] = cv(160, 104); d(gg, 160, 104); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });
  for (let i = 0; i < 240; i++) { let ex, ez; do { ex = x + (R() - .5) * 5.4; ez = -2.2 + R() * 3.6; } while (Math.abs(ex - YOU_B[0]) < .7 && ez > -1.0 && ez < 1.4 || (ex > x + .4 && ex < x + 1.6 && ez > -2 && ez < -.8));
    const hp = Math.max(0, .35 - Math.hypot((ex - x) * .4, ez + 1.6) * .25) * R();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.22, .14), new THREE.MeshBasicMaterial({ map: tex[i % 2], color: HDR(.85, .85, .85), side: THREE.DoubleSide })); m.position.set(ex, .01 + hp + R() * .02, ez); m.rotation.set(-Math.PI / 2 + (R() - .5) * .4, 0, R() * 6.28); m.userData.noShadow = true; g.add(m); }
  // the mailman's desk, lamp, the envelope
  box(1.3, .06, .7, flat('#8a5a34'), DESK.x, .78, DESK.z, g); for (const sx of [-1, 1]) box(.06, .76, .6, flat('#6a4224'), DESK.x + sx * .6, .38, DESK.z, g);
  cyl(.03, .03, .4, flat('#2a2a2a'), DESK.x - .45, 1.0, DESK.z - .15, g, 8); cyl(.04, .14, .14, flat('#2a6a3a'), DESK.x - .45, 1.22, DESK.z - .15, g, 16);
  dyn.env = canvasPlane(.3, .2, 500, envDraw('To: You', 'From: You, age 62', 7), { alpha: false, gain: 1.1 }); dyn.env.position.copy(ENV); dyn.env.rotation.x = -.35; g.add(dyn.env);
  dyn.paper1 = dynPaper(.42, .56, 760, n => paperDraw('You didnt get a letter, because youre the one who writes them. All of them. For the next fifty years.', { title: 'Dear you,', seed: 31, n, size: 50 }));
  dyn.paper2 = dynPaper(.42, .56, 760, n => paperDraw('Nobody forgot you. You were just busy.', { title: n > 0 ? 'Dear me.' : '', seed: 41, n: Math.max(0, n - 2), size: 56 }));
  for (const m of [dyn.paper1, dyn.paper2]) { m.position.copy(PAPER); g.add(m); }
  dyn.lamp = pointKey('#ffc880', 3.2, [DESK.x - .45, 1.15, DESK.z + .2], { far: 7 }); dyn.hemiB = new THREE.HemisphereLight('#7a8ae8', '#3a2a3a', 1.0);
  dyn.ceil = pointKey('#fff4e0', 0, [x, 2.6, .6], { far: 10 }); L.add(dyn.lamp, dyn.hemiB, dyn.ceil);
  shadows(g);
}
// sprites
function envTex() { const [c, g] = cv(160, 104); envDraw('', '', 3)(g, 160, 104); g.fillStyle = 'rgba(255,240,180,.0)'; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function glowTex() { const [c, g] = cv(64, 64); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(.35, 'rgba(255,210,90,.6)'); gr.addColorStop(1, 'rgba(255,180,40,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const sprite = (scene, map, w, h, gain = 1.15, add = false) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: HDR(gain, gain, gain), side: THREE.DoubleSide, transparent: true, alphaTest: add ? 0 : .05, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.layers.set(1); m.userData.noShadow = true; m.renderOrder = 5; m.visible = false; scene.add(m); return m; };

// ---------------------------------------------------------------- the day counter
function days(t) { if (t < T(16)) return null; if (t < T(38)) return 1; if (t < T(41)) return 2; return Math.min(30, 2 + Math.floor(lin(t, T(41), T(42) + .3) * 28)); }

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 50, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 50, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
const face = (t, [x, z], d = 2.15, fov = 48, o = {}) => W_(t, [x + .08, 1.5, z + d], [x, 1.52, z], fov, { creep: .07, ...o });
const paperK = (t, p, d = 1.15, o = {}) => W_(t, [p.x, p.y + .02, p.z + d], [p.x, p.y, p.z], 42, { creep: .05, ...o });
function cameraPath() {
  const k = [
    // the street: envelopes rain down, every kid reads theirs
    K(0, [SX + .02, 1.45, 2.6], [SX, 1.75, -1.2], 60, { creep: .05 }),
    face(T(16) - .05, YOU_S, 2.05),
    // your best friend's letter
    face(T(19) - .05, BF, 2.2),
    // the mailbox: empty, day two, day thirty
    W_(T(31) - .05, [MBOX.x - 1.25, 1.55, MBOX.z + 1.75], [MBOX.x - .35, 1.2, MBOX.z], 52, { creep: .05 }),
    K(T(41), [SX + .4, 1.45, 1.95], [SX + .35, 1.35, -.5], 52, { dur: T(41) - T(37) }),
    // the post office: the mailman shrugs
    W_(T(53) - .05, [PX + .3, 1.6, 2.7], [PX + .2, 1.35, -1.0], 58, { creep: .03 }),
    face(T(59) - .05, MAIL_P, 2.4, 48),
    // the back room at night
    W_(T(74) - .05, [BX + .1, 1.6, 2.4], [BX - .2, 1.2, -1.2], 60, { creep: .03 }),
    K(T(91) - .1, [BX - .5, 1.8, 1.6], [BX - .6, .7, -1.4], 58, { dur: T(91) - .1 - T(82) }),
    // same handwriting, then yours
    W_(T(91) - .05, [BOARD.x - .25, BOARD.y + .02, BOARD.z + 1.15], [BOARD.x - .25, BOARD.y, BOARD.z], 42, { creep: .04 }),
    K(T(101), [BOARD.x + .01, BOARD.y + .02, BOARD.z + 2.2], [BOARD.x + .01, BOARD.y, BOARD.z], 44, { dur: T(101) - T(100) + .4 }),
    // the envelope on the desk
    W_(T(102) - .05, [ENV.x, ENV.y + .38, ENV.z + .82], [ENV.x, ENV.y, ENV.z], 42, { creep: .05 }),
    // the letter
    paperK(T(115) - .05, PAPER),
    // the mailman in the doorway, lights on
    W_(T(135) - .05, [BX - .95, 1.55, 2.2], [BX - 1.0, 1.45, -.9], 64, { creep: .04 }),
    // you pick up a pen
    face(T(146) - .05, [DESK.x - .55, -.75], 1.95),
    // the first letter, to yourself
    paperK(T(152) - .05, PAPER),
    W_(T(170) - .05, [BX - .05, 1.6, 2.3], [BX - .05, 1.4, -1.0], 60, { creep: .04 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.3) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#8ac8f4');
  buildStreet(scene); buildMailbox(); buildPost(scene); buildBack(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  const et = envTex(), gl = glowTex();
  dyn.fly = []; for (let i = 0; i < 44; i++) dyn.fly.push([sprite(scene, et, .26, .17, 1.15), sprite(scene, gl, .34, .34, 1.0, true)]);
  const ht = heartTex(); dyn.hearts = []; for (let i = 0; i < 30; i++) dyn.hearts.push(sprite(scene, ht, .1, .1));
  dyn.cam = cameraPath();

  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['fun', 0], ['tense', T(31)], ['boy', T(74)], ['big', T(100)], ['warm', T(135)], ['end', T(161)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'sparkle', { g: .7 }); cue(0, 'chatter', { dur: T(16), g: .4 }); cue(0, 'birds', { dur: T(53) }); cue(.6, 'laugh', { g: .35 });
  for (const t of [.2, .9, 1.7, 2.6, 3.4]) cue(t, 'cloth', { g: .4 });
  cue(T(17), 'drone', { dur: 2.2, g: .35 }); cue(T(28), 'bonk', { g: .45 });
  cue(T(35), 'creak', { g: .5 }); cue(T(38), 'click', { g: .4 }); cue(T(41), 'click', { g: .4 }); for (let i = 0; i < 6; i++) cue(T(41) + .15 + i * .12, 'click', { g: .25 });
  cue(T(53), 'chime', { g: .55 }); cue(T(63), 'cloth', { g: .4 });
  cue(T(74), 'steps', { dur: 1.8, g: .35 }); cue(T(75), 'creak', { g: .5 }); cue(T(80), 'drone', { dur: T(100) - T(80), g: .45 }); cue(T(82), 'cloth', { g: .5 });
  cue(T(91), 'heart', { dur: T(100) - T(91) }); cue(T(100), 'sting', { g: .65 }); cue(T(107), 'sparkle', { g: .45 }); cue(T(115), 'hum', { dur: T(135) - T(115), g: .35 });
  cue(T(135), 'creak', { g: .45 }); cue(T(136), 'click', { g: .5 }); cue(T(138), 'laugh', { g: .3 });
  cue(T(148), 'cloth', { g: .4 }); cue(T(161), 'sparkle', { g: .6 }); cue(T(170) - .1, 'pop', { g: .5 }); cue(TE(174) + .6, 'click');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .25; }
const whereIs = x => x < 50 ? 'street' : x < 150 ? 'post' : 'back';
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) s.g.visible = s.L.visible = n === where;
  for (const c of Object.values(cast)) c.hide();
  for (const [e, gl] of dyn.fly) e.visible = gl.visible = false;
  for (const h of dyn.hearts) h.visible = false;
  let look = { focus: 4, coc: 1.6, range: 2.0, sat: 1.16, lift: [.03, .03, .04], bloom: .6, vignette: .22, tint: [1.02, 1.0, .98] };
  const seedOf = n => n.length * 1.7 + n.charCodeAt(0) * .13 + n.charCodeAt(n.length - 1) * .07;
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name];
    if (name !== 'you' && Math.hypot(cam.position.x - x, cam.position.z - z) < .9) return c;
    c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1, o.pitch || 0);
    const sd = seedOf(name), parts = [talkBody(t, p.mouth || 0, sd)];
    if (o.walk) parts.push(walk(t, o.walk === true ? 1.7 : o.walk, sd));
    for (const r of (o.react || [])) parts.push(react(t, r[0], r[1], r[2] || 1));
    const q = alive(t, sd, p, ...parts); c.draw({ lit: -1, ...q }); return c; };
  const bl = seed => blinkAt(t, seed);
  const focusOn = (x, y, z, coc = 1.6, range = 1.6) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const talk = (a, b, sp = 11) => t > a && t < b ? Math.max(0, Math.sin(t * sp)) * .7 : 0;

  // ================================================================ STREET
  if (where === 'street') {
    // day / night flicker while the days pass
    const cyc = t > T(38) - .2 && t < T(43) ? .5 - .5 * Math.cos((t - T(38) + .2) * (t > T(41) ? 14 : 4)) : 0;
    dyn.sky.material.color.copy(HDR(lerp(.62, .08, cyc), lerp(.82, .1, cyc), lerp(1.0, .3, cyc))); dyn.hemi.intensity = lerp(1.55, .5, cyc); dyn.sun.intensity = lerp(1.2, .1, cyc);
    const empty = t > T(16);
    put('you', YOU_S[0], 0, YOU_S[1], { expr: t > T(43) ? 'worried' : t > T(34) ? 'surprised' : empty ? 'worried' : 'smile', look: t > T(31) ? .55 : 0, lookY: t < T(16) ? -.55 : t > T(34) ? .35 : 0, blink: bl(2),
      armR: t < T(16) ? [130 + 10 * Math.sin(t * 3), 50] : undefined, armL: t < T(16) ? [130 + 10 * Math.sin(t * 3 + 1), 50] : undefined }, { react: [[T(17), 'slump', .9], [T(35), 'pop', .5], [T(43), 'slump', 1.0]] });
    put('bf', BF[0], 0, BF[1], { expr: t > T(28) ? 'surprised' : 'smile', look: .2, lookY: .5, blink: bl(4), propR: 'paper', armR: [95, 75] }, { react: [[T(28), 'pop', .6]] });
    for (const [n, [kx, kz]] of Object.entries(KIDS)) put(n, kx, 0, kz, { expr: t < T(16) ? (n === 'k2' || n === 'a1' ? 'laugh' : 'smile') : 'smile', look: (YOU_S[0] - kx) * .3, lookY: .4, blink: bl(kx * 7 + 1), propR: 'paper', armR: [95, 75] },
      { react: [[.3 + Math.abs(kx) * .3, 'pop', .4]] });
    // the lid and the flag of your mailbox
    const open = ramp(t, T(35) - .2, T(35) + .3); dyn.lid.rotation.x = open * 1.5; dyn.flag.rotation.z = 0;
    // envelopes rain down at the start
    if (t < T(19)) dyn.fly.forEach(([e, gl], i) => { const R = rng(i * 31 + 7), x0 = SX + (R() - .5) * 6.5, z0 = -3.2 + R() * 3.4, sp = .55 + R() * .35, ph = R() * 9;
      const y = 4.6 - ((t * sp + ph) % 5.2); if (y < .1) return; const sw = Math.sin(t * 2.2 + i) * .35;
      e.visible = gl.visible = true; e.position.set(x0 + sw, y, z0); e.quaternion.copy(cam.quaternion); e.rotateZ(Math.sin(t * 3 + i) * .6); e.rotateX(Math.sin(t * 2 + i) * .5);
      gl.position.copy(e.position).add(V(0, 0, -.02)); gl.quaternion.copy(cam.quaternion); gl.material.opacity = .8; });
    focusOn(cam.position.x, 1.4, cam.position.z - 2.0, 1.0, 3);
  }
  // ================================================================ POST OFFICE
  else if (where === 'post') {
    const shrug = t > T(63) && t < T(73);
    put('you', YOU_P[0], 0, YOU_P[1], { expr: t > T(63) ? 'worried' : 'focused', look: -.6, blink: bl(2) }, { react: [[T(63) + .2, 'slump', .8]] });
    put('mail', MAIL_P[0], 0, MAIL_P[1], { expr: shrug ? 'smug' : 'neutral', look: .5, blink: bl(6), mouth: talk(T(64), TE(73), 9), armR: shrug ? [100, 50] : undefined, armL: shrug ? [100, 50] : undefined },
      { react: [[T(63), 'nod', .9]] });
    focusOn(cam.position.x, 1.4, cam.position.z - 2.4, 1.0, 3);
  }
  // ================================================================ BACK ROOM
  else {
    const lit = ramp(t, T(136), T(136) + .3);
    dyn.ceil.intensity = lit * 5; dyn.hemiB.intensity = 1.0 + lit * .7;
    const seenPaper = t > T(115) - .3 && t < T(135) - .1, myPaper = t > T(152) - .3;
    dyn.paper1.visible = seenPaper; dyn.paper2.visible = myPaper; dyn.env.visible = t < T(115) - .3;
    if (seenPaper) dyn.paper1.userData.set(Math.max(0, [...Array(20).keys()].filter(i => t >= T(115 + i) - .05).length));
    if (myPaper) dyn.paper2.userData.set([...Array(9).keys()].filter(i => t >= T(161 + i) - .05).length);
    const atDesk = t > T(146) - .3, wx = atDesk ? DESK.x - .55 : YOU_B[0], wz = atDesk ? -.75 : YOU_B[1];
    put('you', wx, 0, wz, { expr: t > T(161) ? 'smile' : t > T(146) ? 'focused' : t > T(135) ? 'surprised' : t > T(100) ? 'surprised' : 'focused',
      look: t < T(91) ? -.4 : t > T(135) && t < T(146) ? -.6 : .4, lookY: t > T(82) && t < T(91) ? .5 : 0, blink: bl(2), propR: t < T(91) ? 'flashlight' : t > T(146) ? 'pen' : undefined, armR: t < T(91) || t > T(146) ? [95, 70] : undefined, sweat: t > T(100) && t < T(135) ? 1 : 0 },
      { react: [[T(100), 'shock', .6], [T(119), 'pop', .5], [T(136), 'pop', .5], [T(161), 'nod', .8]] });
    const mw = ramp(t, T(147), T(151)); if (t > T(135) - .2) put('mail', lerp(MAIL_B[0], BX - .55, mw), 0, lerp(MAIL_B[1], -1.05, mw), { expr: t > T(137) ? 'smile' : 'neutral', look: .6, blink: bl(6), mouth: talk(T(138), TE(145), 9), armR: t > T(141) && t < T(146) ? [150, 40] : undefined }, { react: [[T(137), 'nod', .8]], walk: mw > 0 && mw < 1 });
    focusOn(cam.position.x, 1.3, cam.position.z - 2.0, 1.0, 2.5);
    if (seenPaper || myPaper || (t > T(91) - .1 && t < T(115))) look.coc = .6;
    look.bloom = .7;
  }
  if (cp.moving > .15) look.blur = 16;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { if (a <= 0) return; g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.3 - .3 * Math.min(1, k * 5), a: Math.min(1, k * 12, (1 - k) * 4) }; };
  // the title from frame 0
  if (t < T(16) - .2) { const a = Math.min(1, (T(16) - .2 - t) * 5);
    txt('IN THIS TOWN, EVERY KID GETS', Wd * .5, H * .135, 54, '#ffffff', a); txt('A LETTER FROM THEIR', Wd * .5, H * .18, 58, '#ffffff', a); txt('FUTURE SELF ✉️', Wd * .5, H * .228, 64, '#ffd23a', a); }
  // the day counter
  { const d = days(t); if (d !== null && t < T(91) - .3) { const last = [T(16), T(38), T(41)].filter(b => b <= t).pop(), p = 1 + .3 * Math.max(0, 1 - (t - last) * 4);
    g.save(); g.translate(Wd * .5, H * .17); g.scale(p * s, p * s); const label = `📭 ${d}`; g.font = `900 70px ${FONT}`; const w = g.measureText(label).width + 70;
    g.fillStyle = 'rgba(20,12,34,.85)'; g.beginPath(); g.roundRect(-w / 2, -52, w, 104, 52); g.fill(); g.lineWidth = 7; g.strokeStyle = '#8ab8ff'; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText(label, 0, 4); g.font = `900 26px ${FONT}`; g.fillText('DAYS WITHOUT A LETTER', 0, 78); g.restore(); } }
  // your best friend's letter
  if (t > T(24) - .1 && t < T(31) - .2) { const k = Math.min(1, (t - T(24) + .1) * 5, (T(31) - .2 - t) * 5), sc = 1 + .15 * Math.max(0, 1 - (t - T(24)) * 4);
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .3); g.rotate(-.04); g.scale(sc * s, sc * s);
    g.fillStyle = '#fbf7ea'; g.strokeStyle = '#120c20'; g.lineWidth = 8; g.beginPath(); g.roundRect(-330, -110, 660, 220, 24); g.fill(); g.stroke();
    hand(g, '"Dont eat the fish', -290, -24, 56, 600, { seed: 4 }); hand(g, 'on Tuesday." 🐟', -290, 60, 56, 600, { seed: 8 }); g.restore(); }
  { const p = pop(T(38), 1.0); if (p) txt('DAY 2', Wd * .5, H * .3, 100 * p.sc, '#ffffff', p.a, -.04); }
  { const p = pop(T(41), 1.6); if (p) txt('DAY 30', Wd * .5, H * .3, 110 * p.sc, '#8ab8ff', p.a, .04); }
  { const p = pop(T(100), 1.8); if (p) txt('SAME HANDWRITING?!', Wd * .5, H * .25, 76 * p.sc, '#ffd23a', p.a, -.03); }
  drawBadge(g, Wd, H, 'IN THIS TOWN #3');
  // the END card only: LIKE, comment balloon, SUBSCRIBE
  if (t > T(170) - .1) { const a0 = T(170) - .1, k = Math.min(1, (t - a0) * 5), clk = a0 + .8, clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .2); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore();
    const sc = 1 + .2 * Math.max(0, 1 - (t - a0) * 4), bob = Math.sin(t * 4) * 6 * s;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .34 + bob); g.scale(sc * s, sc * s);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-360, -95, 720, 170, 50); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-40, 72); g.lineTo(0, 130); g.lineTo(40, 72); g.closePath(); g.fill(); g.stroke(); g.fillRect(-36, 64, 72, 14);
    g.fillStyle = '#120c20'; g.font = `900 48px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WHAT WOULD YOURS SAY? 👇', 0, -24);
    g.font = `800 36px ${FONT}`; g.fillStyle = '#2a5ab0'; g.fillText('✉️ "Dear me, ..."', 0, 32); g.restore();
    if (t > TE(174) + .1) { const k2 = Math.min(1, (t - TE(174) - .1) * 5), cl = t > TE(174) + .6, ps = cl ? 1 + .2 * Math.max(0, 1 - (t - TE(174) - .6) * 4) : 1;
      g.save(); g.globalAlpha = k2; g.translate(Wd * .5, H * .8); g.scale(ps * s, ps * s); g.fillStyle = cl ? '#5a5a66' : '#e8302a'; g.strokeStyle = '#120c20'; g.lineWidth = 8;
      g.beginPath(); g.roundRect(-170, -40, 340, 80, 40); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `900 38px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cl ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 3); g.restore(); } }
}
