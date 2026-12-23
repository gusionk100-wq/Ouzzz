// town ("In This Town, Everyone Has a Timer Over Their Head") — In This Town #1, a vertical Short (~49 s).
// Everyone's timer counts down to the moment they meet their soulmate. Yours has said 00:00 since birth; so does the new girl's.
// Three sets side by side, only the one the camera is in is visible, with its own lights:
//   STREET  (x 0)    the hook: a couple bumps, both timers hit 00:00, hearts + confetti; mom & dad; you with a grey 00:00
//   CLASS   (x 100)  the new girl (00:00 too), the teacher drops her chalk, the whole school crowds in, "Do I know you?";
//                    next morning: the photo, she takes your hand, both timers count UP
//   BEDROOM (x 200)  night: the box of baby photos; the hospital photo, two cribs side by side, her name tag
// Motion is soft (no 'shake'); words by index T(i).
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { drawBadge, drawCta } from '/engine/src/engage.js';
import { alive, talkBody, walk, react } from '/engine/src/alive.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'town';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 49;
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
  you: { hat: 'hair', hairColor: '#3a2416', cloth: '#4a8ae8', clothDark: '#2a5ab0', pocket: true, boots: '#f2f2f2', height: 1.5 },
  mia: { hat: 'long', hatBack: true, hairColor: '#5a2a1a', cloth: '#ffb030', clothDark: '#d08a10', boots: '#ffffff', height: 1.46 },
  mom: ADULT('#7ac85a', '#6a3418', { hat: 'long', hatBack: true, height: 1.6 }), dad: ADULT('#5a6a9a', '#2a1a10', { glasses: true, height: 1.72 }),
  teacher: ADULT('#8a6ac8', '#9a9a9a', { glasses: true }),
  c1: KID('#ff7ab8', '#e8a040', { hat: 'long', hatBack: true, height: 1.5 }), c2: KID('#4ac08a', '#2a1a10', { height: 1.56 }),
  a1: ADULT('#e8503a', '#1a1a1a'), a2: ADULT('#f2c230', '#8a5a2a', { hat: 'long', hatBack: true }),
  k1: KID('#9a6ae8', '#2a1a10'), k2: KID('#4ac0e8', '#c8902a', { hat: 'long', hatBack: true }), k3: KID('#e8503a', '#1a1a1a'),
  k4: KID('#f29a3a', '#6a3a1a', { hat: 'long', hatBack: true }), k5: KID('#e8e8f0', '#2a1a10'), k6: KID('#4ac08a', '#3a2416'),
  k7: KID('#ff7ab8', '#1a1a1a', { hat: 'long', hatBack: true }), k8: KID('#f2c230', '#2a1a10'),
};
const SX = 0, CX = 100, BX = 200;
// STREET
const C1 = [SX - .42, -1.15], C2 = [SX + .48, -1.15], MOM = [SX - 3.25, -1.0], DAD = [SX - 2.75, -1.05], YOU_S = [SX + 3.0, -.8];
const CROWD = { a1: [SX - 1.35, -2.1], k1: [SX + 1.25, -2.3], k2: [SX - 1.95, -1.5], a2: [SX + 1.95, -1.7], k3: [SX + .55, -3.1], k4: [SX - .75, -3.2] };
// CLASS
const YOU_C = [CX - .38, -.4], MIA_C = [CX + .36, -.45], TEACH = [CX - 1.55, -1.95];
const BACK = [['k1', CX - 1.9, -2.0], ['k2', CX - 1.2, -2.15], ['k3', CX - .5, -2.25], ['k4', CX + .3, -2.25], ['k5', CX + 1.0, -2.15], ['k6', CX + 1.7, -2.0], ['k7', CX + 2.35, -1.7], ['k8', CX - 2.55, -1.7]];
// BEDROOM
const YOU_B = [BX - .1, -.5], PHOTO = V(BX - .02, 1.18, -.12);
const PW = .4, PH = .3;

// ---------------------------------------------------------------- the timers
const OTHER = { a1: '2y 41d', a2: '9h 12m', k1: '211d', k2: '3y', k3: '14d', k4: '88d', k5: '6y', k6: '1y 3d', k7: '402d', k8: '19d', teacher: '7m 04s' };
function timerCanvas(text, col) {
  const [c, g] = cv(420, 150); g.font = `900 78px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width + 70; g.fillStyle = 'rgba(16,10,30,.82)'; g.beginPath(); g.roundRect(210 - w / 2 - 14, 22, w + 28, 106, 53); g.fill();
  g.lineWidth = 6; g.strokeStyle = col; g.stroke();
  g.shadowColor = col; g.shadowBlur = 18; g.fillStyle = col; g.fillText(text, 210 + 22, 78); g.shadowBlur = 0; g.fillText(text, 210 + 22, 78);
  g.font = `900 56px ${FONT}`; g.fillText('⏳', 210 - w / 2 + 26, 78); return c;
}
const TTEX = new Map();
function timerTex(text, col) { const k = text + col; if (!TTEX.has(k)) { const t = new THREE.CanvasTexture(timerCanvas(text, col)); t.colorSpace = THREE.SRGBColorSpace; TTEX.set(k, t); } return TTEX.get(k); }
function newTimer(scene) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.56, .2), new THREE.MeshBasicMaterial({ map: timerTex('00:00', '#ffffff'), color: HDR(1.2, 1.2, 1.2), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.layers.set(1); m.userData.noShadow = true; m.renderOrder = 5; scene.add(m); return m;
}
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const GREY = '#a8a8b8', PINK = '#ff6aa8', CYAN = '#9ad8ff';
let upAt = () => 0;
function timerOf(name, t) {   // -> [text, colour, pulse]
  if (name === 'c1' || name === 'c2') { const left = Math.max(0, .45 - t); return left > 0 ? ['00:01', CYAN, 0] : ['00:00', PINK, Math.max(0, 1 - (t - .45) * 2)]; }
  if (name === 'mom' || name === 'dad') return ['00:00', PINK, 0];
  if (name === 'you' || name === 'mia') {
    if (t > T(156) - .1) { const v = upAt(t); return [mmss(v), PINK, v > 0 ? Math.max(0, 1 - (t - [0, T(157), T(160), T(161)][Math.min(3, v)]) * 3) : 1]; }
    const p = name === 'mia' ? Math.max(0, 1 - Math.abs(t - T(58)) * 2.5) + Math.max(0, 1 - Math.abs(t - T(67)) * 2.5) : Math.max(0, 1 - Math.abs(t - T(31)) * 2.5) + Math.max(0, 1 - Math.abs(t - T(67)) * 2.5);
    return ['00:00', GREY, Math.min(1, p)]; }
  const base = OTHER[name]; if (!base) return null;
  if (base.includes('m ') || base.endsWith('s')) { const sec = 7 * 60 + 4 - Math.floor(t); return [`${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, '0')}s`, CYAN, 0]; }
  return [base, CYAN, 0];
}

// ---------------------------------------------------------------- textures and builders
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
  const sky = plane(60, 30, new THREE.MeshBasicMaterial({ color: HDR(.62, .82, 1.0) }), x, 12, -16, g); sky.userData.noShadow = true;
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
  L.add(new THREE.HemisphereLight('#f4fbff', '#b0a890', 1.55));
  const sun = new THREE.DirectionalLight('#fff4d8', 1.2); sun.position.set(x + 5, 8, 6); sun.target.position.set(x, 0, -2); L.add(sun, sun.target);
  shadows(g);
}
// CLASS (x 100)
function buildClass(scene) {
  const { g, L } = newSet(scene, 'class'), x = CX, wz = -2.6;
  room(g, x, 9, 8, 3.0, wz, flat('#f4ecd6'), painted(tileTex('#d8d4c8', '#c4c0b4', 10)), flat('#e8e2d2'), flat('#ece2c8'));
  box(3.2, 1.2, .05, flat('#2a5a3a'), x - .2, 1.7, wz + .03, g); box(3.3, .06, .12, flat('#c8945a'), x - .2, 1.08, wz + .06, g);
  const chalk = canvasPlane(3.0, 1.0, 900, (c, w, h) => { c.fillStyle = 'rgba(255,255,255,.85)'; c.font = `700 ${h * .2}px Arial`; c.textAlign = 'left';
    c.fillText('TODAY: LOVE POEMS', w * .06, h * .3); c.fillText('♥ = ?', w * .62, h * .7); });
  chalk.position.set(x - .2, 1.72, wz + .06); g.add(chalk);
  for (const z of [-1.4, .4]) { const w = plane(1.2, 1.0, new THREE.MeshBasicMaterial({ map: sunView(), color: HDR(1.25, 1.25, 1.25) }), x + 4.49, 1.6, z, g, { ry: -Math.PI / 2 }); w.userData.noShadow = true; }
  for (const [px, c] of [[x - 3.0, '#ffd23a'], [x + 2.6, '#4ac08a']]) box(.7, .9, .02, flat(c), px, 1.7, wz + .02, g);
  const desk = (dx, dz) => { box(.9, .05, .55, flat('#e8c890'), dx, .72, dz, g); for (const sx of [-1, 1]) box(.04, .7, .04, flat('#6a6a72'), dx + sx * .4, .35, dz, g); };
  for (const [dx, dz] of [[x - .4, -1.0], [x + .55, -1.0], [x - 2.9, -.2], [x + 2.8, -.2]]) desk(dx, dz);
  // the falling chalk
  dyn.chalk = box(.08, .02, .02, flat('#ffffff'), 0, 0, 0, g);
  L.add(pointKey('#fffaf0', 5, [x + .5, 2.6, 1.4], { far: 12 }), new THREE.HemisphereLight('#fffaf0', '#c8c0a8', 1.5));
  const sun = new THREE.DirectionalLight('#fff0c8', .8); sun.position.set(x + 6, 6, 3); sun.target.position.set(x, 0, -1); L.add(sun, sun.target);
  shadows(g);
}
// BEDROOM (x 200) at night
function photoCanvas(g, w, h) {
  g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, w, h);
  const ix = w * .05, iy = h * .05, iw = w * .9, ih = h * .74;
  const gr = g.createLinearGradient(0, iy, 0, iy + ih); gr.addColorStop(0, '#d8eef4'); gr.addColorStop(1, '#f4e8d8'); g.fillStyle = gr; g.fillRect(ix, iy, iw, ih);
  g.fillStyle = '#c8e0e8'; g.fillRect(ix, iy + ih * .62, iw, ih * .38);
  g.fillStyle = '#ffffff'; g.fillRect(ix + iw * .4, iy + ih * .08, iw * .2, ih * .24); g.fillStyle = '#9ad0f4'; g.fillRect(ix + iw * .41, iy + ih * .1, iw * .18, ih * .2);
  const crib = (cx, blanket, name) => { const cw = iw * .36, top = iy + ih * .44, bh = ih * .34;
    g.fillStyle = '#ffffff'; g.strokeStyle = '#8a9aa8'; g.lineWidth = w * .006; g.fillRect(cx - cw / 2, top, cw, bh); g.strokeRect(cx - cw / 2, top, cw, bh);
    // the baby: a little round head, sleeping, a blanket
    g.fillStyle = '#ffffff'; g.strokeStyle = '#2a2030'; g.lineWidth = w * .007; g.beginPath(); g.arc(cx - cw * .18, top + bh * .3, bh * .22, 0, 6.29); g.fill(); g.stroke();
    g.beginPath(); g.arc(cx - cw * .23, top + bh * .3, bh * .04, .2, 2.9); g.stroke(); g.beginPath(); g.arc(cx - cw * .12, top + bh * .3, bh * .04, .2, 2.9); g.stroke();
    g.fillStyle = blanket; g.beginPath(); g.roundRect(cx - cw * .08, top + bh * .12, cw * .52, bh * .5, bh * .15); g.fill();
    for (let k = 0; k <= 8; k++) { g.fillStyle = '#b8c4d0'; g.fillRect(cx - cw / 2 + k * cw / 8 - 2, top + bh * .62, 4, bh * .38); }
    // the tiny timer over the baby
    g.fillStyle = 'rgba(16,10,30,.8)'; g.beginPath(); g.roundRect(cx - cw * .32, top - bh * .42, cw * .3, bh * .22, bh * .1); g.fill();
    g.fillStyle = '#ff6aa8'; g.font = `900 ${bh * .15}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('00:00', cx - cw * .17, top - bh * .31);
    // the name tag
    g.fillStyle = '#fff4a8'; g.strokeStyle = '#2a2030'; g.lineWidth = w * .004; g.beginPath(); g.roundRect(cx + cw * .05, top + bh * .7, cw * .34, bh * .24, 6); g.fill(); g.stroke();
    g.fillStyle = '#2a2030'; g.font = `900 ${bh * .15}px ${FONT}`; g.fillText(name, cx + cw * .22, top + bh * .83); };
  crib(ix + iw * .27, '#8ac0f4', 'SAM'); crib(ix + iw * .73, '#ffb0d0', 'MIA');
  g.fillStyle = '#5a4a5a'; g.font = `700 ${h * .07}px "Comic Sans MS", Arial`; g.textAlign = 'center'; g.fillText('DAY ONE ♥', w / 2, h * .9);
}
function buildBedroom(scene) {
  const { g, L } = newSet(scene, 'bedroom'), x = BX, wz = -2.4;
  room(g, x, 6, 6, 2.6, wz, painted(tileTex('#3a4a7a', '#34436e', 6)), painted(tileTex('#7a5a4a', '#6e5042', 8)), flat('#2a3050'), flat('#34406a'));
  const win = plane(1.0, .8, new THREE.MeshBasicMaterial({ map: nightView() }), x + 1.2, 1.5, wz + .01, g); win.userData.noShadow = true;
  box(1.1, .06, .06, flat('#d8d8e8'), x + 1.2, 1.92, wz + .03, g); box(1.1, .06, .06, flat('#d8d8e8'), x + 1.2, 1.08, wz + .03, g);
  box(1.0, .45, 2.0, flat('#6a8ad8'), x - 1.6, .22, -1.3, g); box(1.0, .12, 2.0, flat('#f4f0ff'), x - 1.6, .5, -1.3, g); box(.9, .5, .1, flat('#4a5aa8'), x - 1.6, .7, -2.3, g);
  box(.4, .5, .4, flat('#8a6a4a'), x - .85, .25, -2.0, g); cyl(.12, .16, .3, flat('#ffd890'), x - .85, .68, -2.0, g, 16);
  // the cardboard box of photos
  box(.5, .32, .38, flat('#c8945a'), x + .55, .16, -.55, g); for (const s of [-1, 1]) { const f = box(.5, .02, .2, flat('#b8844a'), x + .55, .33, -.55 + s * .26, g); f.rotation.x = s * .9; }
  // the photo (held in front of you)
  dyn.photoB = canvasPlane(PW, PH, 900, photoCanvas, { alpha: false, gain: 1.05 }); g.add(dyn.photoB);
  L.add(pointKey('#ffd8a0', 3.2, [x - .85, 1.0, -1.4], { far: 8 }), new THREE.HemisphereLight('#8a9ae8', '#3a2a3a', .9));
  const moon = new THREE.DirectionalLight('#9ab0ff', .5); moon.position.set(x + 2, 4, -4); moon.target.position.set(x, 0, 0); L.add(moon, moon.target);
  shadows(g);
}

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 50, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 50, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
const faceK = (t, [x, z], fov = 46, o = {}) => W_(t, [x + .1, 1.35, z + 2.05], [x, 1.35, z], fov, { creep: .08, ...o });
function cameraPath() {
  const tag = PHOTO.clone().add(V(PW * .23, -PH * .2, 0));
  const k = [
    // hook: the street, the couple bumps, 00:00
    K(0, [SX + .05, 1.5, 2.3], [SX + .05, 1.45, -1.3], 54, { creep: .04 }),
    // mom and dad
    W_(T(20) - .05, [MOM[0] + .25, 1.6, MOM[1] + 2.9], [MOM[0] + .25, 1.62, MOM[1]], 52, { creep: .04 }),
    // you: 00:00
    W_(T(30) - .05, [YOU_S[0] + .08, 1.55, YOU_S[1] + 2.3], [YOU_S[0], 1.58, YOU_S[1]], 48, { creep: .08 }),
    K(T(40), [YOU_S[0] - .35, 1.6, YOU_S[1] + 2.7], [YOU_S[0] - .6, 1.55, -1.6], 56, { dur: 1.4 }),
    // class: the new girl walks in
    W_(T(48) - .05, [CX - .02, 1.45, 2.4], [CX - .02, 1.4, -.42], 52, { creep: .03 }),
    W_(T(55) - .05, [MIA_C[0] + .08, 1.5, MIA_C[1] + 2.2], [MIA_C[0], 1.55, MIA_C[1]], 48, { creep: .08 }),
    W_(T(60) - .05, [CX - .02, 1.55, 2.6], [CX - .02, 1.5, -.42], 54, { creep: .03 }),
    // the teacher drops her chalk
    W_(T(72) - .05, [TEACH[0] + .1, 1.65, TEACH[1] + 2.6], [TEACH[0], 1.6, TEACH[1]], 52, { creep: .06 }),
    // the whole school
    W_(T(77) - .05, [CX, 1.6, 3.3], [CX, 1.45, -1.6], 62, { creep: .02 }),
    // "Do I know you?"
    W_(T(86) - .05, [CX - .02, 1.4, 1.75], [CX - .02, 1.38, -.42], 50, { creep: .04 }),
    faceK(T(97) - .05, YOU_C),
    // the bedroom: the box of photos
    W_(T(106) - .05, [BX + .15, 1.4, 1.9], [BX + .05, 1.05, -.55], 54, { creep: .03 }),
    // the photo, then her name tag
    W_(T(114) - .05, [PHOTO.x, PHOTO.y, PHOTO.z + 1.0], [PHOTO.x, PHOTO.y, PHOTO.z], 40, { creep: .04 }),
    K(T(125), [tag.x, tag.y, tag.z + .5], [tag.x, tag.y, tag.z], 40, { dur: 1.6 }),
    // next morning: the photo, she laughs, takes your hand
    W_(T(133) - .05, [CX - .02, 1.4, 1.95], [CX - .02, 1.35, -.42], 50, { creep: .04 }),
    // the timers start moving
    W_(T(147) - .05, [CX - .02, 1.6, 1.85], [CX - .02, 1.6, -.42], 50, { creep: .03 }),
    K(TE(165) + .9, [CX - .02, 1.6, 2.35], [CX - .02, 1.62, -.42], 52, { dur: TE(165) + .9 - T(149) }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.0) * FPS) / FPS;
  upAt = t => t < T(157) ? 0 : t < T(160) ? 1 : t < T(161) ? 2 : 3 + Math.floor(t - T(161));
  const { scene } = ctx;
  scene.background = new THREE.Color('#8ac8f4');
  buildStreet(scene); buildClass(scene); buildBedroom(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.arm = new Arm3D(scene, cast.mia);
  dyn.timers = {}; for (const n of Object.keys(LOOK)) dyn.timers[n] = newTimer(scene);
  const ht = heartTex(); dyn.hearts = [];
  for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.13, .13), new THREE.MeshBasicMaterial({ map: ht, color: HDR(1.15, 1.15, 1.15), side: THREE.DoubleSide, transparent: true, alphaTest: .05 }));
    m.layers.set(1); m.userData.noShadow = true; m.visible = false; scene.add(m); dyn.hearts.push(m); }
  dyn.conf = []; const CC = ['#ff6aa8', '#ffd23a', '#4ac0e8', '#7ad05a', '#ffffff', '#c8a8f4'];
  for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.05, .03), new THREE.MeshBasicMaterial({ color: HDR(...new THREE.Color(CC[i % CC.length]).toArray().map(v => v * 1.2)), side: THREE.DoubleSide }));
    m.layers.set(1); m.userData.noShadow = true; m.visible = false; scene.add(m); dyn.conf.push(m); }
  dyn.photoC = canvasPlane(PW * .55, PH * .55, 600, photoCanvas, { alpha: false, gain: 1.05 }); scene.add(dyn.photoC);
  dyn.cam = cameraPath();
  dyn.cam.kick(.45, .15); dyn.cam.kick(T(58), .12);

  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['fun', 0], ['big', T(55)], ['boy', T(106)], ['warm', T(133)], ['end', T(156)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'chatter', { dur: T(20), g: .4 }); cue(.45, 'sting', { g: .6 }); cue(.45, 'sparkle', { g: .7 }); cue(.55, 'pop', { g: .5 }); cue(.9, 'laugh', { g: .35 });
  cue(T(26), 'bonk', { g: .35 }); cue(T(31), 'hum', { dur: 1.4, g: .4 });
  cue(T(48), 'steps', { dur: 1.6, g: .4 }); cue(T(58), 'sting', { g: .6 }); cue(T(67), 'chime', { g: .5 });
  cue(T(74) + .1, 'click', { g: .6 }); cue(T(74) + .5, 'click', { g: .4 }); cue(T(77), 'chatter', { dur: T(86) - T(77), g: .5 });
  cue(T(92), 'breath', { g: .4 }); cue(T(97), 'heart', { dur: T(106) - T(97) });
  cue(T(108), 'cloth', { g: .5 }); cue(T(114), 'sparkle', { g: .5 }); cue(T(131), 'chime', { g: .6 });
  cue(T(140), 'laugh', { g: .35 }); cue(T(144), 'cloth', { g: .4 }); cue(T(147), 'heart', { dur: T(156) - T(147) });
  cue(T(156), 'sparkle', { g: .7 }); for (const i of [157, 160, 161]) cue(T(i), 'pop', { g: .45 }); cue(T(162) + .2, 'click');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .25; }
const whereIs = x => x < 50 ? 'street' : x < 150 ? 'class' : 'bedroom';
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) s.g.visible = s.L.visible = n === where;
  for (const c of Object.values(cast)) c.hide();
  for (const m of Object.values(dyn.timers)) m.visible = false;
  dyn.arm.hide(); dyn.photoC.visible = false;
  let look = { focus: 4, coc: 1.6, range: 2.0, sat: 1.16, lift: [.03, .03, .04], bloom: .6, vignette: .22, tint: [1.02, 1.0, .98] };
  const seedOf = n => n.length * 1.7 + n.charCodeAt(0) * .13 + n.charCodeAt(n.length - 1) * .07;
  const showTimer = (name, c, bob = 0) => { const tm = timerOf(name, t); if (!tm) return; const m = dyn.timers[name];
    m.material.map = timerTex(tm[0], tm[1]); m.visible = true; m.position.copy(c.toWorld(0, -140 + bob, .06)); m.quaternion.copy(cam.quaternion); m.scale.setScalar(1 + .35 * (tm[2] || 0)); };
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name];
    if (name !== 'you' && Math.hypot(cam.position.x - x, cam.position.z - z) < .9) return c;
    c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1, o.pitch || 0);
    const sd = seedOf(name), parts = [talkBody(t, p.mouth || 0, sd)];
    if (o.walk) parts.push(walk(t, o.walk === true ? 1.7 : o.walk, sd));
    for (const r of (o.react || [])) parts.push(react(t, r[0], r[1], r[2] || 1));
    const q = alive(t, sd, p, ...parts); c.draw({ lit: -1, ...q }); if (o.timer !== false) showTimer(name, c, q.bob || 0); return c; };
  const bl = seed => blinkAt(t, seed);
  const focusOn = (x, y, z, coc = 1.6, range = 1.6) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const talk = (a, b, sp = 11) => t > a && t < b ? Math.max(0, Math.sin(t * sp)) * .7 : 0;
  const bursts = [];   // [t0, n, () => worldPos, confetti?]

  // ================================================================ STREET
  if (where === 'street') {
    const k = ramp(t, -.2, .45), hit = t > .45;
    const c1 = put('c1', lerp(C1[0], SX - .2, k), 0, C1[1], { expr: hit ? (t > .9 ? 'laugh' : 'surprised') : 'neutral', look: .6, blink: t > .9 ? 1 : bl(3), lookY: hit ? 0 : -.3, armR: t > 1.0 ? [150, 30] : undefined },
      { walk: !hit, react: [[.45, 'pop', .6], [.9, 'laugh', 1.6]] });
    put('c2', lerp(C2[0], SX + .24, k), 0, C2[1], { expr: hit ? (t > .9 ? 'laugh' : 'surprised') : 'focused', look: -.6, blink: t > .9 ? 1 : bl(4), propR: hit ? undefined : 'phone', armR: hit ? undefined : [70, 100] },
      { walk: !hit, react: [[.45, 'pop', .6], [1.0, 'laugh', 1.6]] });
    for (const [n, [cx, cz]] of Object.entries(CROWD)) put(n, cx, 0, cz, { expr: t > .5 && t < T(20) ? (n === 'a2' || n === 'k3' ? 'laugh' : 'smile') : 'neutral', look: (SX - cx) * .4, blink: bl(cx * 7), armR: t > .6 && t < 2.6 && (n === 'a1' || n === 'k1') ? [150 + 15 * Math.sin(t * 9), 30] : undefined }, { react: [[.6, 'pop', .5]] });
    bursts.push([.45, 26, () => c1.toWorld(150, -60, .15), false], [.45, 40, () => c1.toWorld(150, 0, .15), true]);
    // mom & dad: married, pink 00:00; dad lifts his foot off hers
    put('mom', MOM[0], 0, MOM[1], { expr: t > T(26) ? 'laugh' : 'smile', look: .6, blink: t > T(26) ? 1 : bl(5), mouth: 0 }, { react: [[T(26), 'pop', .6]] });
    put('dad', DAD[0], 0, DAD[1], { expr: t > T(26) && t < T(29) + .6 ? 'surprised' : 'smile', look: -.6, blink: bl(6), armR: t > T(26) && t < T(29) + .6 ? [100, 60] : undefined }, { react: [[T(26), 'shock', .6]] });
    // you: grey 00:00
    put('you', YOU_S[0], 0, YOU_S[1], { expr: t > T(39) ? 'worried' : t > T(30) ? 'neutral' : 'smile', look: t > T(39) ? -.5 : .1, lookY: t > T(30) && t < T(39) ? .55 : 0, blink: bl(2) },
      { react: [[T(31), 'slump', 1.0]] });
    focusOn(SX, 1.3, -1.2, 1.0, 3.5);
    if (t > T(20) - .3) focusOn(cam.position.x, 1.3, -1.0, 1.0, 3);
  }
  // ================================================================ CLASS
  else if (where === 'class') {
    const morning = t > T(132), walkIn = ramp(t, T(48), T(52)), mx = morning ? MIA_C[0] : lerp(CX + 2.6, MIA_C[0], walkIn);
    const lean = !morning ? ramp(t, T(90), T(92)) * (1 - ramp(t, T(96) + .3, T(97))) : 0, hand = morning && t > T(143) + .2;
    const you = put('you', YOU_C[0], 0, YOU_C[1], {
      expr: morning ? (t > T(156) ? 'laugh' : t > T(140) ? 'smile' : 'grin') : t > T(97) ? 'worried' : t > T(86) ? 'surprised' : t > T(58) ? 'surprised' : 'neutral',
      look: t > T(97) && t < T(106) ? .1 : .55, lookY: t > T(147) && t < T(157) ? .6 : 0, blink: t > T(156) ? 1 : bl(2), sweat: !morning && t > T(77) && t < T(106) ? 1 : 0,
      armR: morning && t < T(143) ? [95, 75] : undefined, tilt: hand ? 5 : 0 },
      { react: [[T(58), 'shock', .6], [T(93), 'pop', .5], [T(156), 'pop', .8]] });
    const mia = put('mia', mx, 0, MIA_C[1], {
      expr: morning ? (t > T(140) ? 'laugh' : 'surprised') : t > T(93) ? 'stare' : t > T(58) ? 'surprised' : 'smile', look: -.55, lookY: morning && t > T(147) && t < T(157) ? .6 : 0,
      blink: morning && t > T(140) && t < T(143) ? 1 : bl(5), mouth: talk(T(93), TE(96), 10), lean: -lean * 10, tilt: -lean * 6 - (hand ? 5 : 0), noArmL: hand },
      { walk: !morning && walkIn > 0 && walkIn < 1, react: [[T(58), 'pop', .6], [T(140), 'laugh', 1.6], [T(156), 'pop', .8]] });
    if (hand) dyn.arm.set(-1, V(YOU_C[0] + .24, .86, YOU_C[1] + .06), { sag: .02 });
    // the photo in your hand (next morning)
    if (morning && t < T(143)) { dyn.photoC.visible = true; dyn.photoC.position.copy(cast.you.toWorld(150, 380, .2)); dyn.photoC.scale.setScalar(1.5); dyn.photoC.quaternion.copy(cam.quaternion); dyn.photoC.rotateZ(-.1); }
    // the teacher and the chalk
    put('teacher', TEACH[0], 0, TEACH[1], { expr: t > T(60) ? 'surprised' : 'focused', look: .7, blink: bl(4), armR: t < T(74) ? [150, 40] : undefined }, { react: [[T(74), 'pop', .6]] });
    { const ck = lin(t, T(74), T(74) + .45), p0 = cast.teacher.toWorld(-150, 120, .12); dyn.chalk.visible = t > T(73);
      dyn.chalk.position.set(p0.x, t < T(74) ? p0.y : Math.max(.01, p0.y - 4.9 * (t - T(74)) ** 2), p0.z); dyn.chalk.rotation.z = ck * 6; }
    // classmates; the whole school crowds in after lunch
    for (const [i, [n, kx, kz]] of BACK.entries()) { if (!morning && t < T(77) - .2 && i > 1) continue; if (morning && i > 1) continue;
      put(n, kx, 0, kz, { expr: t > T(58) && !morning ? (i % 3 === 0 ? 'stare' : 'surprised') : 'smile', look: (YOU_C[0] + .4 - kx) * .5, blink: bl(10 + i) }, { react: [[i < 2 ? T(58) + .1 : T(77), 'pop', .5]] }); }
    if (t > T(156)) bursts.push([T(156), 20, () => V(CX, 1.95, -.42), false], [T(157), 8, () => V(CX, 1.95, -.42), false], [T(161), 10, () => V(CX, 1.95, -.42), false]);
    focusOn(CX, 1.3, -.42, 1.0, 3);
    if (t > T(72) - .1 && t < T(77)) focusOn(TEACH[0], 1.3, TEACH[1], 1.0, 3);
  }
  // ================================================================ BEDROOM
  else {
    const dig = t < T(114), lift = ramp(t, T(112), T(114) - .2);
    if (t < T(114) - .1 || t > T(133)) put('you', YOU_B[0], 0, YOU_B[1], { expr: t > T(131) ? 'surprised' : t > T(114) ? 'focused' : 'focused', look: dig ? .5 : 0, lookY: dig ? -.5 : -.2, blink: bl(2), lean: dig ? 10 : 0,
      armR: [lerp(40, 95, lift), 70], armL: [lerp(40, 95, lift), 70] }, { react: [[T(108), 'nod', .8], [T(131), 'pop', .6]], timer: false });
    dyn.photoB.position.copy(dig ? V(BX + .55, .36 + lift * .6, -.5) : PHOTO); dyn.photoB.rotation.set(dig ? -1.2 * (1 - lift) : 0, 0, 0);
    if (t > T(106) && t < T(113)) bursts.push([T(108), 6, () => V(BX + .55, .4, -.5), true]);
    focusOn(PHOTO.x, PHOTO.y, PHOTO.z, .8, 1.0);
    if (dig) focusOn(BX + .3, 1.0, -.5, 1.0, 2.5);
  }
  // ================================================================ hearts and confetti
  { let uh = 0, uc = 0;
    for (const [h0, n, at, conf] of bursts) { const age = t - h0; if (age < 0 || age > 2.0) continue; const o = at(), R = rng(Math.round(h0 * 997) + (conf ? 13 : 7));
      for (let i = 0; i < n; i++) { const pool = conf ? dyn.conf : dyn.hearts, idx = conf ? uc++ : uh++; if (idx >= pool.length) break; const m = pool[idx];
        const a = R() * 6.28, sp = (conf ? .9 : .35) + R() * .6, vy = conf ? 1.6 + R() * 1.2 : .2 + R() * .6, g = conf ? 2.2 : 0;
        const y = o.y + vy * age - g * age * age; if (y < .02) { m.visible = false; continue; }
        m.visible = true; m.position.set(o.x + Math.cos(a) * sp * age, y, o.z + Math.sin(a) * sp * age * .5 + .1);
        m.quaternion.copy(cam.quaternion); m.rotateZ(conf ? age * (R() * 10 - 5) : Math.sin(age * 3 + i) * .4); if (conf) m.rotateX(age * 7 + i);
        const k = Math.min(1, age * 6, (2.0 - age) * 2); if (!conf) { m.material.opacity = k; } m.scale.setScalar(Math.max(.05, k) * (.8 + R() * .6)); } }
    for (let i = uh; i < dyn.hearts.length; i++) dyn.hearts[i].visible = false; for (let i = uc; i < dyn.conf.length; i++) dyn.conf[i].visible = false; }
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
  const win = (a, b, fi = 6, fo = 5) => Math.min(1, (t - a) * fi, (b - t) * fo);
  // the title from frame 0
  if (t < T(10) + .3) { const a = Math.min(1, (T(10) + .3 - t) * 5);
    txt('IN THIS TOWN,', Wd * .5, H * .135, 66, '#ffffff', a); txt('EVERYONE HAS A TIMER ⏳', Wd * .5, H * .185, 60, '#ff6aa8', a); }
  { const p = pop(.45, 1.4); if (p) txt('MATCH! 💘', Wd * .5, H * .265, 100 * p.sc, '#ff6aa8', p.a, -.05); }
  { const p = pop(T(26), 1.1); if (p) txt('OUCH!', Wd * .3, H * .32, 90 * p.sc, '#ffd23a', p.a, -.08); }
  { const p = pop(T(67), 1.6); if (p) txt('TWO ZEROS', Wd * .5, H * .58, 96 * p.sc, '#ff6aa8', p.a, -.04); }
  if (t > T(97) && t < T(106)) txt('🤔', Wd * .74, H * .33, 110, '#fff', win(T(97), T(106)));
  { const p = pop(T(131), 1.6); if (p) txt('MIA.', Wd * .5, H * .3, 110 * p.sc, '#ff6aa8', p.a, -.04); }
  { const p = pop(T(156), 1.2); if (p) txt('UP. ⬆️', Wd * .5, H * .3, 100 * p.sc, '#ff6aa8', p.a, .04); }
  drawBadge(g, Wd, H, 'IN THIS TOWN #1');
  drawCta(g, t, T(97) + .1, Wd, H, 'Follow for more towns', { y: .27 });
  // LIKE at ~70 %
  { const a0 = T(133) + .2, a1 = T(146), clk = a0 + 1.0; if (t > a0 && t < a1) {
    const k = Math.min(1, (t - a0) * 4, (a1 - t) * 5), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .14); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore();
    if (!clicked) { const cx = Wd * .5 + (1 - S(lin(t, a0, clk))) * 220 * s + 120 * s, cy = H * .14 + 60 * s; g.save(); g.globalAlpha = k; g.fillStyle = '#fff'; g.strokeStyle = '#120c20'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 70 * s); g.lineTo(cx + 18 * s, cy + 54 * s); g.lineTo(cx + 34 * s, cy + 84 * s); g.lineTo(cx + 46 * s, cy + 78 * s); g.lineTo(cx + 30 * s, cy + 48 * s); g.lineTo(cx + 52 * s, cy + 48 * s); g.closePath(); g.fill(); g.stroke(); g.restore(); } } }
  // the end: comment balloon + a small SUBSCRIBE
  if (t > T(162) - .1) { const t0 = T(162) - .1, k = Math.min(1, (t - t0) * 5), sc = 1 + .2 * Math.max(0, 1 - (t - t0) * 4), bob = Math.sin(t * 4) * 6 * s;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .3 + bob); g.scale(sc * s, sc * s);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-340, -95, 680, 170, 50); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-40, 72); g.lineTo(0, 130); g.lineTo(40, 72); g.closePath(); g.fill(); g.stroke(); g.fillRect(-36, 64, 72, 14);
    g.fillStyle = '#120c20'; g.font = `900 52px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COMMENT YOUR TIMER 👇', 0, -24);
    g.font = `800 38px ${FONT}`; g.fillStyle = '#d0508e'; g.fillText('⏳ __ : __', 0, 32); g.restore();
    if (t > TE(165) + .1) { const k2 = Math.min(1, (t - TE(165) - .1) * 5), cl = t > TE(165) + .6, ps = cl ? 1 + .2 * Math.max(0, 1 - (t - TE(165) - .6) * 4) : 1;
      g.save(); g.globalAlpha = k2; g.translate(Wd * .5, H * .8); g.scale(ps * s, ps * s); g.fillStyle = cl ? '#5a5a66' : '#e8302a'; g.strokeStyle = '#120c20'; g.lineWidth = 8;
      g.beginPath(); g.roundRect(-170, -40, 340, 80, 40); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `900 38px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cl ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 3); g.restore(); } }
}
