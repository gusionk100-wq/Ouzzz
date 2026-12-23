// zil ("In This Town, Every Time Someone Thinks About You, You Hear a Bell") — In This Town #2, a vertical Short (~53.6 s).
// A bell rings every time someone thinks about you. On your birthday the bells stop (zero, not even Mom); one ding at lunch;
// at midnight a thousand bells: the whole street is outside with candles (Mom's rule: "don't think about him until midnight").
// The one bell at lunch was the new kid: nobody told him the rule.
// Sets: STREET (x 0: day, then night with candles + a banner), CLASS (x 100), BEDROOM (x 200, night, LED clock).
// Motion is soft (no 'shake'); words by index T(i).
import * as THREE from 'three';
import { Toon, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { drawBadge, drawCta } from '/engine/src/engage.js';
import { alive, talkBody, walk, react } from '/engine/src/alive.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'zil';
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
  you: { hat: 'hair', hairColor: '#3a2416', cloth: '#4a8ae8', clothDark: '#2a5ab0', pocket: true, boots: '#f2f2f2', height: 1.5 },
  mom: ADULT('#7ac85a', '#6a3418', { hat: 'long', hatBack: true, height: 1.6 }), dad: ADULT('#5a6a9a', '#2a1a10', { glasses: true, height: 1.72 }),
  bf: KID('#e8503a', '#1a1a1a', { height: 1.5 }), newk: KID('#7a8a5a', '#c8902a', { glasses: true, height: 1.44 }),
  a1: ADULT('#f2c230', '#8a5a2a', { hat: 'long', hatBack: true }), a2: ADULT('#4ac0e8', '#1a1a1a'),
  k1: KID('#9a6ae8', '#2a1a10'), k2: KID('#ff7ab8', '#c8902a', { hat: 'long', hatBack: true }), k3: KID('#4ac08a', '#1a1a1a'),
  k4: KID('#f29a3a', '#6a3a1a', { hat: 'long', hatBack: true }), k5: KID('#e8e8f0', '#2a1a10'), k6: KID('#c8a8f4', '#3a2416', { hat: 'long', hatBack: true }),
};
const SX = 0, CX = 100, BX = 200;
// STREET by day
const YOU_S = [SX + .05, -.6], MOM_S = [SX - 1.15, -1.25], MOM2 = [SX - .5, -.45];
const DAY = { a1: [SX + 1.35, -1.9], k1: [SX - 2.0, -2.0], k2: [SX + 2.1, -1.3], a2: [SX - .3, -2.9], k3: [SX + .9, -3.1] };
// STREET at night: you at the door, the crowd with candles
const YOU_D = [SX, -3.55];
const NIGHT = { mom: [SX - .6, -2.55], dad: [SX - 1.3, -2.85], bf: [SX + .65, -2.5], a1: [SX - 1.85, -2.05], a2: [SX + 1.4, -2.15],
  k1: [SX - 1.05, -1.75], k2: [SX + .05, -1.55], k3: [SX + 1.0, -1.6], k4: [SX - 2.25, -1.25], k5: [SX + 2.0, -1.55], k6: [SX - .5, -.75] };
const NEWN = [SX + 2.55, -.85];
// CLASS
const YOU_C = [CX - .55, -.35], NEWC = [CX + 1.95, -2.05];
const CLASSK = [['k1', CX - 2.0, -1.9], ['k2', CX - 1.2, -2.1], ['k3', CX - .1, -2.2], ['k4', CX + .8, -2.15], ['k5', CX + 2.6, -1.6], ['k6', CX + .75, -.6]];
// BEDROOM
const YOU_B = [BX - .7, -.6], CLOCK = V(BX + .25, 1.95, -2.38);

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
// CLASS (x 100)
function buildClass(scene) {
  const { g, L } = newSet(scene, 'class'), x = CX, wz = -2.6;
  room(g, x, 9, 8, 3.0, wz, flat('#f4ecd6'), painted(tileTex('#d8d4c8', '#c4c0b4', 10)), flat('#e8e2d2'), flat('#ece2c8'));
  box(3.2, 1.2, .05, flat('#2a5a3a'), x - .2, 1.7, wz + .03, g); box(3.3, .06, .12, flat('#c8945a'), x - .2, 1.08, wz + .06, g);
  const chalk = canvasPlane(3.0, 1.0, 900, (c, w, h) => { c.fillStyle = 'rgba(255,255,255,.85)'; c.font = `700 ${h * .2}px Arial`; c.textAlign = 'left';
    c.fillText('LUNCH 12:00', w * .06, h * .3); c.fillText('2 + 2 = ?', w * .55, h * .7); });
  chalk.position.set(x - .2, 1.72, wz + .06); g.add(chalk);
  for (const z of [-1.4, .4]) { const w = plane(1.2, 1.0, new THREE.MeshBasicMaterial({ map: sunView(), color: HDR(1.25, 1.25, 1.25) }), x + 4.49, 1.6, z, g, { ry: -Math.PI / 2 }); w.userData.noShadow = true; }
  for (const [px, c] of [[x - 3.0, '#ffd23a'], [x + 2.6, '#4ac08a']]) box(.7, .9, .02, flat(c), px, 1.7, wz + .02, g);
  const desk = (dx, dz) => { box(.9, .05, .55, flat('#e8c890'), dx, .72, dz, g); for (const sx of [-1, 1]) box(.04, .7, .04, flat('#6a6a72'), dx + sx * .4, .35, dz, g); };
  for (const [dx, dz] of [[x - .4, -1.0], [x + .55, -1.0], [x - 2.9, -.2], [x + 2.8, -.2]]) desk(dx, dz);
  L.add(pointKey('#fffaf0', 5, [x + .5, 2.6, 1.4], { far: 12 }), new THREE.HemisphereLight('#fffaf0', '#c8c0a8', 1.5));
  const sun = new THREE.DirectionalLight('#fff0c8', .8); sun.position.set(x + 6, 6, 3); sun.target.position.set(x, 0, -1); L.add(sun, sun.target);
  shadows(g);
}
// BEDROOM (x 200) at night
function ledCanvas(text) { return (g, w, h) => { g.fillStyle = '#141018'; g.beginPath(); g.roundRect(0, 0, w, h, h * .12); g.fill();
  g.font = `900 ${h * .62}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff3030'; g.shadowBlur = h * .2; g.fillStyle = '#ff4a3a'; g.fillText(text, w / 2, h * .54); }; }
function buildBedroom(scene) {
  const { g, L } = newSet(scene, 'bedroom'), x = BX, wz = -2.4;
  room(g, x, 6, 6, 2.6, wz, painted(tileTex('#3a4a7a', '#34436e', 6)), painted(tileTex('#7a5a4a', '#6e5042', 8)), flat('#2a3050'), flat('#34406a'));
  const win = plane(1.0, .8, new THREE.MeshBasicMaterial({ map: nightView() }), x + 1.4, 1.5, wz + .01, g); win.userData.noShadow = true;
  box(1.1, .06, .06, flat('#d8d8e8'), x + 1.4, 1.92, wz + .03, g); box(1.1, .06, .06, flat('#d8d8e8'), x + 1.4, 1.08, wz + .03, g);
  box(1.0, .45, 2.0, flat('#6a8ad8'), x - 1.6, .22, -1.3, g); box(1.0, .12, 2.0, flat('#f4f0ff'), x - 1.6, .5, -1.3, g); box(.9, .5, .1, flat('#4a5aa8'), x - 1.6, .7, -2.3, g);
  box(.4, .5, .4, flat('#8a6a4a'), x - .55, .25, -2.0, g); cyl(.12, .16, .3, flat('#ffd890'), x - .55, .68, -2.0, g, 16);
  for (let i = 0; i < 6; i++) box(.5, .03, .4, flat(['#ffd23a', '#ff7ab8', '#4ac0e8'][i % 3]), x + 1.6 - (i % 2) * .1, .02 + i * .03, -1.6, g);
  dyn.led0 = canvasPlane(.56, .22, 400, ledCanvas('11:59'), { alpha: false, gain: 1.3 }); dyn.led1 = canvasPlane(.56, .22, 400, ledCanvas('12:00'), { alpha: false, gain: 1.4 });
  for (const m of [dyn.led0, dyn.led1]) { m.position.copy(CLOCK); g.add(m); }
  L.add(pointKey('#ffd8a0', 3.0, [x - .55, 1.0, -1.4], { far: 8 }), new THREE.HemisphereLight('#8a9ae8', '#3a2a3a', 1.0));
  const moon = new THREE.DirectionalLight('#9ab0ff', .5); moon.position.set(x + 2, 4, -4); moon.target.position.set(x, 0, 0); L.add(moon, moon.target);
  shadows(g);
}
// night extras on the street: the open door, a banner, warm lamps
function streetNight(scene) {
  const g = SETS.street.g, x = SX; dyn.nightG = new THREE.Group(); g.add(dyn.nightG);
  const door = canvasPlane(.95, 1.9, 300, (c, w, h) => { c.fillStyle = '#ffd890'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8b060'; c.fillRect(w * .1, h * .6, w * .8, h * .4);
    c.strokeStyle = '#5a3a20'; c.lineWidth = w * .08; c.strokeRect(0, 0, w, h); }, { alpha: false, gain: 1.25 });
  door.position.set(x, .95, -4.32); dyn.nightG.add(door);
  const ban = canvasPlane(4.2, .6, 1400, (c, w, h) => { c.fillStyle = '#ff6aa8'; c.beginPath(); c.roundRect(0, 0, w, h, h * .2); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = h * .06; c.stroke();
    c.font = `900 ${h * .55}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff'; c.fillText('HAPPY BIRTHDAY! 🎂', w / 2, h * .55); }, { alpha: true, gain: 1.15 });
  ban.position.set(x, 2.78, -3.9); dyn.nightG.add(ban);
  for (const lx of [-1.6, 0, 1.6]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), new THREE.MeshBasicMaterial({ color: HDR(2.2, 1.6, .9) })); b.position.set(x + lx, 2.7, -3.9); dyn.nightG.add(b); }
}
// sprites: bells, thought bubbles, candles
function bellTex() { const [c, g] = cv(160, 160); g.save(); g.translate(80, 84);
  g.fillStyle = '#ffd23a'; g.strokeStyle = '#3a2410'; g.lineWidth = 7; g.beginPath(); g.moveTo(-42, 30); g.quadraticCurveTo(-38, -40, 0, -46); g.quadraticCurveTo(38, -40, 42, 30); g.lineTo(52, 40); g.lineTo(-52, 40); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.arc(0, 48, 11, 0, 6.29); g.fill(); g.stroke(); g.beginPath(); g.arc(0, -52, 8, 0, 6.29); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-18, -14, 7, 18, .3, 0, 6.29); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 6; for (const s of [-1, 1]) { g.beginPath(); g.arc(0, 0, 66, s < 0 ? 3.6 : -.5, s < 0 ? 4.0 : -.1); g.stroke(); g.beginPath(); g.arc(0, 0, 76, s < 0 ? 3.55 : -.45, s < 0 ? 3.95 : -.15); g.stroke(); }
  g.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function bubbleTex() { const [c, g] = cv(256, 220); g.fillStyle = '#ffffff'; g.strokeStyle = '#1a1424'; g.lineWidth = 7;
  g.beginPath(); for (const [x, y, r] of [[78, 92, 52], [128, 70, 58], [180, 92, 50], [150, 128, 44], [100, 128, 44]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.29); } g.fill(); g.stroke();
  g.beginPath(); for (const [x, y, r] of [[78, 92, 52], [128, 70, 58], [180, 92, 50], [150, 128, 44], [100, 128, 44]]) { g.moveTo(x + r - 7, y); g.arc(x, y, r - 7, 0, 6.29); } g.fill();
  for (const [x, y, r] of [[52, 176, 14], [30, 204, 8]]) { g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); g.stroke(); }
  // a tiny you inside: egg head, brown hair, dot eyes, smile
  g.fillStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); g.arc(122, 100, 40, 0, 6.29); g.fill(); g.stroke();
  g.fillStyle = '#3a2416'; g.beginPath(); g.arc(122, 100, 40, 3.5, 5.95); g.closePath(); g.fill();
  g.fillStyle = '#1a1424'; for (const ex of [108, 136]) { g.beginPath(); g.arc(ex, 104, 5, 0, 6.29); g.fill(); }
  g.beginPath(); g.arc(122, 112, 12, .3, 2.84); g.stroke();
  g.fillStyle = '#ff5a9a'; g.beginPath(); g.moveTo(182, 76); g.bezierCurveTo(160, 60, 166, 42, 182, 50); g.bezierCurveTo(198, 42, 204, 60, 182, 76); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function glowTex() { const [c, g] = cv(64, 64); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(.3, 'rgba(255,170,60,.8)'); gr.addColorStop(1, 'rgba(255,120,20,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const sprite = (scene, map, w, h, gain = 1.15, add = false) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: HDR(gain, gain, gain), side: THREE.DoubleSide, transparent: true, alphaTest: add ? 0 : .05, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.layers.set(1); m.userData.noShadow = true; m.renderOrder = 5; m.visible = false; scene.add(m); return m; };

// ---------------------------------------------------------------- the bell count
let BELLS = [];   // times of single bells (around your head)
function count(t) {
  if (t < T(16)) return 4 + BELLS.filter(b => b <= t && b < T(16)).length;
  if (t < T(21)) return 4 + BELLS.filter(b => b < T(16)).length;
  if (t < T(64)) return 0;
  if (t < T(90)) return 1;
  if (t < T(95)) return 2 + [91, 92, 93, 94].filter(i => t >= T(i)).length;
  if (t < T(96)) return 10; if (t < T(97)) return 50; if (t < T(98)) return 500;
  return Math.round(lerp(500, 1007, S(lin(t, T(98), T(147)))));
}
function storm(t) {   // how many bells are flying around you
  if (t > T(95) && t < T(108)) return Math.min(40, 6 + (t - T(95)) * 8);
  if (t > T(146) - .1) return 30;
  return 0;
}

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 50, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 50, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
const face = (t, [x, z], d = 2.15, fov = 48, o = {}) => W_(t, [x + .08, 1.5, z + d], [x, 1.52, z], fov, { creep: .07, ...o });
function cameraPath() {
  const k = [
    // the street by day: bells around you, Mom thinks of you
    K(0, [SX + .02, 1.55, 2.4], [SX - .2, 1.45, -1.0], 56, { creep: .05 }),
    face(T(13) - .05, MOM_S, 2.2),
    // the birthday: the bells stop
    face(T(16) - .05, YOU_S, 2.1),
    K(T(27) + .2, [SX - .25, 1.5, 1.9], [SX - .25, 1.48, -.5], 54, { dur: .9 }),
    face(T(37) - .05, MOM2, 1.95),
    // school: nobody looks, your best friend walks past
    W_(T(46) - .05, [CX - .1, 1.6, 2.6], [CX - .1, 1.4, -1.2], 58, { creep: .03 }),
    face(T(58) - .05, YOU_C, 2.1),
    // one ding at lunch
    face(T(62) - .05, YOU_C, 1.75, 46),
    K(T(77), [CX + .2, 1.6, 2.3], [CX + .5, 1.42, -1.4], 58, { dur: T(77) - T(67) }),
    // the bedroom: midnight
    W_(T(78) - .05, [BX - .45, 1.45, 1.6], [BX - .7, 1.4, -.6], 52, { creep: .04 }),
    W_(T(87) - .05, [CLOCK.x, 1.75, CLOCK.z + 1.2], [CLOCK.x, 1.85, CLOCK.z], 40, { creep: .05 }),
    face(T(90) - .05, YOU_B, 1.9),
    K(T(99), [BX - .62, 1.55, 2.25], [BX - .7, 1.45, -.6], 56, { dur: T(99) - T(95) }),
    // the door: the whole street with candles
    W_(T(108) - .05, [SX, 2.45, 3.0], [SX, 1.0, -3.2], 60, { creep: .03 }),
    K(T(119), [SX + .25, 2.2, 2.2], [SX, 1.0, -2.8], 58, { dur: T(119) - T(114) }),
    face(T(120) - .05, NIGHT.mom, 2.0),
    // the new kid
    W_(T(138) - .05, [NEWN[0] - .05, 1.5, NEWN[1] + 2.05], [NEWN[0] - .1, 1.5, NEWN[1]], 48, { creep: .07 }),
    // a thousand and seven
    W_(T(146) - .05, [SX + .05, 1.6, -1.35], [SX, 1.5, -3.55], 56, { creep: .03 }),
    K(TE(156) + 1.0, [SX + .05, 1.65, -.9], [SX, 1.55, -3.55], 60, { dur: TE(156) + 1.0 - T(147) }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.0) * FPS) / FPS;
  BELLS = [0, .3, .62, 1.0, 1.45, 2.0, 2.7, 3.4, T(13)];
  const { scene } = ctx;
  scene.background = new THREE.Color('#8ac8f4');
  buildStreet(scene); buildClass(scene); buildBedroom(scene); streetNight(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  const bt = bellTex(), bu = bubbleTex(), gl = glowTex();
  dyn.bells = []; for (let i = 0; i < 46; i++) dyn.bells.push(sprite(scene, bt, .3, .3, 1.2));
  dyn.bub = {}; for (const n of Object.keys(LOOK)) dyn.bub[n] = sprite(scene, bu, .4, .34, 1.1);
  dyn.candle = {}; for (const n of Object.keys(LOOK)) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .15, 8), new THREE.MeshBasicMaterial({ color: HDR(1.1, 1.05, .95) }));
    c.layers.set(1); c.userData.noShadow = true; c.visible = false; scene.add(c); dyn.candle[n] = [c, sprite(scene, gl, .16, .16, 1.6, true)]; }
  const ht = heartTex(); dyn.hearts = []; for (let i = 0; i < 50; i++) { const m = sprite(scene, ht, .13, .13); dyn.hearts.push(m); }
  dyn.conf = []; const CC = ['#ff6aa8', '#ffd23a', '#4ac0e8', '#7ad05a', '#ffffff', '#c8a8f4'];
  for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.05, .03), new THREE.MeshBasicMaterial({ color: HDR(...new THREE.Color(CC[i % CC.length]).toArray().map(v => v * 1.2)), side: THREE.DoubleSide }));
    m.layers.set(1); m.userData.noShadow = true; m.visible = false; scene.add(m); dyn.conf.push(m); }
  dyn.cam = cameraPath();
  dyn.cam.kick(T(99) + .05, .15);

  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['fun', 0], ['tense', T(21)], ['boy', T(78)], ['big', T(90)], ['warm', T(108)], ['end', T(146)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'chatter', { dur: T(16), g: .35 }); cue(0, 'birds', { dur: T(21) });
  for (const b of BELLS) cue(b, 'ding', { g: .55 });
  cue(T(22), 'drone', { dur: T(46) - T(22), g: .5 }); cue(T(23), 'thud', { g: .4 });
  cue(T(46), 'chatter', { dur: T(58) - T(46), g: .4 }); cue(T(53), 'steps', { dur: 1.6, g: .35 });
  cue(T(64), 'ding', { g: .7 }); cue(T(76), 'heart', { dur: T(78) - T(76) });
  for (let i = 0; i < 8; i++) cue(T(79) + i * 1.0, 'click', { g: .25 });
  cue(T(89), 'chime', { g: .4 });
  for (const i of [90, 91, 92, 93, 94]) cue(T(i), 'ding', { g: .6 });
  { const R = rng(41); for (let t = T(95); t < T(108); t += .07 + R() * .1) cue(t, 'ding', { g: .25 + R() * .2 }); }
  cue(T(97), 'sparkle', { g: .6 }); cue(T(100), 'thud', { g: .6 }); cue(T(101), 'bonk', { g: .4 });
  cue(T(109), 'creak', { g: .5 }); cue(T(111), 'laugh', { g: .4 }); cue(T(112), 'chatter', { dur: T(132) - T(112), g: .35 });
  cue(T(139), 'ding', { g: .7 }); cue(T(142), 'laugh', { g: .45 });
  cue(T(146), 'sparkle', { g: .7 }); { const R = rng(7); for (let t = T(146); t < T(151); t += .12 + R() * .15) cue(t, 'ding', { g: .2 + R() * .15 }); }
  cue(T(151) + .2, 'pop', { g: .5 });
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .25; }
const whereIs = x => x < 50 ? 'street' : x < 150 ? 'class' : 'bedroom';
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x), night = t > T(105);
  for (const [n, s] of Object.entries(SETS)) s.g.visible = s.L.visible = n === where;
  for (const c of Object.values(cast)) c.hide();
  for (const m of Object.values(dyn.bub)) m.visible = false;
  for (const [c, f] of Object.values(dyn.candle)) c.visible = f.visible = false;
  for (const m of dyn.bells) m.visible = false;
  let look = { focus: 4, coc: 1.6, range: 2.0, sat: 1.16, lift: [.03, .03, .04], bloom: .6, vignette: .22, tint: [1.02, 1.0, .98] };
  const seedOf = n => n.length * 1.7 + n.charCodeAt(0) * .13 + n.charCodeAt(n.length - 1) * .07;
  const head = {};
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name];
    if (name !== 'you' && Math.hypot(cam.position.x - x, cam.position.z - z) < .9) return c;
    c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1, o.pitch || 0);
    const sd = seedOf(name), parts = [talkBody(t, p.mouth || 0, sd)];
    if (o.walk) parts.push(walk(t, o.walk === true ? 1.7 : o.walk, sd));
    for (const r of (o.react || [])) parts.push(react(t, r[0], r[1], r[2] || 1));
    const q = alive(t, sd, p, ...parts); c.draw({ lit: -1, ...q }); const bob = q.bob || 0; head[name] = c.toWorld(0, 110 + bob, .08);
    if (o.think && cam.position.distanceTo(c.toWorld(0, 0, 0)) > 1.75) { const m = dyn.bub[name], k = Math.min(1, (t - o.think) * 5); if (k > 0) { m.visible = true; m.position.copy(c.toWorld(150, -170 + bob + Math.sin(t * 3 + sd) * 8, .08)); m.quaternion.copy(cam.quaternion); m.scale.setScalar(Math.max(.05, k)); } }
    if (o.candle) { const [cd, fl] = dyn.candle[name], pp = c.toWorld(150, 400, .16); cd.visible = fl.visible = true; cd.position.copy(pp); fl.position.copy(pp).add(V(0, .11, .02)); fl.quaternion.copy(cam.quaternion); fl.scale.setScalar(1 + .12 * Math.sin(t * 17 + sd * 5)); }
    return c; };
  const bl = seed => blinkAt(t, seed);
  const focusOn = (x, y, z, coc = 1.6, range = 1.6) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const bursts = [];

  // ================================================================ STREET
  if (where === 'street') {
    dyn.nightG.visible = night;
    dyn.sky.material.color.copy(night ? HDR(.06, .07, .2) : HDR(.62, .82, 1.0));
    dyn.hemi.intensity = night ? .55 : 1.55; dyn.hemi.color.set(night ? '#8a9ae8' : '#f4fbff'); dyn.sun.intensity = night ? 0 : 1.2; dyn.lampL.intensity = night ? 4.5 : 0;
    if (!night) {
      const sad = t > T(21);
      put('you', YOU_S[0], 0, YOU_S[1], { expr: t > T(37) ? 'worried' : sad ? 'surprised' : t > T(13) ? 'laugh' : 'smile', look: t > T(27) ? -.5 : t > T(13) ? -.4 : .1, lookY: sad && t < T(27) ? .5 : 0, blink: t > T(13) && t < T(16) ? 1 : bl(2) },
        { react: [[.12, 'pop', .4], [T(13), 'pop', .5], [T(21), 'shock', .5], [T(37), 'slump', .8]] });
      const momAt = ramp(t, T(26), T(28));
      put('mom', lerp(MOM_S[0], MOM2[0], momAt), 0, lerp(MOM_S[1], MOM2[1], momAt), { expr: t > T(37) ? 'smug' : 'smile', look: .6, blink: bl(5), armR: t > T(13) && t < T(16) ? [150 + 15 * Math.sin(t * 8), 30] : undefined },
        { walk: momAt > 0 && momAt < 1, react: [[T(13), 'pop', .5], [T(38), 'nod', .8]], think: t < T(16) ? T(13) - .1 : null });
      for (const [n, [cx, cz]] of Object.entries(DAY)) { if (t > T(16) && cz > -2.5) continue;
        put(n, cx, 0, cz, { expr: t < T(16) ? 'smile' : 'neutral', look: (YOU_S[0] - cx) * .4, blink: bl(cx * 7) }, { react: [[BELLS[Math.abs(Math.round(cx * 10)) % 5], 'pop', .4]], think: t < T(16) ? -1 : null }); }
      focusOn(cam.position.x, 1.4, -.8, 1.0, 3);
    } else {
      put('you', YOU_D[0], 0, YOU_D[1], { expr: t > T(146) ? 'laugh' : t > T(141) ? 'laugh' : t > T(111) ? 'surprised' : 'surprised', look: t > T(138) && t < T(146) ? .5 : 0, blink: t > T(146) ? 1 : bl(2) },
        { react: [[T(109), 'shock', .5], [T(146), 'laugh', 1.6]] });
      for (const [n, [cx, cz]] of Object.entries(NIGHT)) put(n, cx, 0, cz, { expr: t > T(111) ? (n === 'mom' && t > T(120) && t < T(132) ? 'smug' : 'laugh') : 'smile', look: (YOU_D[0] - cx) * .4, lookY: -.2, blink: t > T(111) && t < T(113) ? 1 : bl(cx * 5 + 3), armR: [95, 75] },
        { react: [[T(111), 'laugh', 1.4], [T(146), 'pop', .5]], candle: true, think: T(108) + .1 + Math.abs(cx) * .12 });
      put('newk', NEWN[0], 0, NEWN[1], { expr: t > T(142) ? 'laugh' : t > T(138) ? 'worried' : 'smile', look: -.6, blink: bl(9), armR: [95, 75] },
        { react: [[T(140), 'nod', .8], [T(142), 'laugh', 1.4]], candle: true, think: T(108) + .4 });
      if (t > T(146)) bursts.push([T(146), 40, () => V(SX, 1.9, -3.4), true], [T(146), 24, () => V(SX, 1.9, -3.4), false]);
      focusOn(cam.position.x, 1.4, cam.position.z - 2.0, 1.0, 3);
    }
  }
  // ================================================================ CLASS
  else if (where === 'class') {
    const pass = lin(t, T(52), T(57) + .3);
    put('you', YOU_C[0], 0, YOU_C[1], { expr: t > T(64) ? 'surprised' : t > T(55) ? 'worried' : 'neutral', look: t > T(52) && t < T(58) ? .6 - pass * 1.2 : t > T(67) ? .5 : .2, lookY: t > T(58) && t < T(63) ? -.4 : 0, blink: bl(2) },
      { react: [[T(55), 'slump', .8], [T(64), 'pop', .6]] });
    if (pass > 0 && pass < 1) put('bf', lerp(CX + 2.4, CX - 2.6, pass), 0, YOU_C[1] + .25, { expr: 'neutral', look: -.8, blink: bl(4) }, { walk: true });
    else if (pass >= 1 && t < T(60)) put('bf', CX - 2.6, 0, YOU_C[1] + .25, { expr: 'neutral', look: -.8, blink: bl(4) });
    for (const [i, [n, kx, kz]] of CLASSK.entries()) put(n, kx, 0, kz, { expr: 'neutral', look: kx < YOU_C[0] ? -.7 : .7, lookY: .2, blink: bl(10 + i) }, {});
    put('newk', NEWC[0], 0, NEWC[1], { expr: t > T(62) ? 'smile' : 'neutral', look: -.7, blink: bl(12) }, {});
    focusOn(YOU_C[0], 1.3, YOU_C[1], 1.0, 2.2);
  }
  // ================================================================ BEDROOM
  else {
    dyn.led0.visible = t < T(89) + .05; dyn.led1.visible = !dyn.led0.visible;
    const fall = ramp(t, T(99), T(103)) * (1 - ramp(t, T(105), T(107)));
    put('you', YOU_B[0], 0, YOU_B[1], { expr: t > T(99) ? 'surprised' : t > T(95) ? 'laugh' : t > T(90) ? 'surprised' : 'worried', look: t < T(87) ? -.3 : t < T(90) ? .6 : 0, lookY: t < T(87) ? .4 : t < T(90) ? -.3 : 0,
      blink: t > T(95) && t < T(99) ? 1 : bl(2), lean: fall * 13, tilt: fall * 7, sweat: t > T(99) ? 1 : 0, armR: t > T(104) ? [150, 40] : undefined, armL: t > T(104) ? [150, 40] : undefined },
      { react: [[T(90), 'pop', .6], [T(95), 'laugh', 1.4], [T(99), 'shock', .6]] });
    focusOn(YOU_B[0], 1.4, YOU_B[1], 1.0, 2);
    if (t > T(86) && t < T(90) - .1) focusOn(CLOCK.x, CLOCK.y, CLOCK.z, .8, 1);
  }
  // ================================================================ bells around your head
  if (head.you) { const o = head.you; let used = 0;
    const one = (t0, seed) => { const age = t - t0; if (age < 0 || age > 1.1 || used >= dyn.bells.length) return; const R = rng((seed * 9301 + 49297) % 233280 + 1); R(); R(); const m = dyn.bells[used++], a = (R() < .5 ? 0 : Math.PI) + (R() - .5) * 1.7, r = .45 + R() * .3;
      m.visible = true; m.position.set(o.x + Math.cos(a) * r, o.y + Math.sin(a) * r * .45 + age * .2, o.z + .1); m.quaternion.copy(cam.quaternion); m.rotateZ(Math.sin(age * 22) * .35 * (1 - age));
      m.scale.setScalar(Math.max(.05, Math.min(1, age * 7) * (1.3 - .3 * Math.min(1, age * 4)) * Math.min(1, (1.1 - age) * 5))); };
    for (const b of [...BELLS, T(64), T(90), T(91), T(92), T(93), T(94), T(139)]) one(b, Math.round(b * 131));
    const n = storm(t); if (n > 0) { const per = 1.0 / n; for (let k = Math.floor((t - 1.1) / per); k <= Math.floor(t / per); k++) one(k * per, k * 17 + 3); } }
  // ================================================================ hearts and confetti
  { let uh = 0, uc = 0;
    for (const [h0, n, at, conf] of bursts) { const age = t - h0; if (age < 0 || age > 2.2) continue; const o = at(), R = rng(Math.round(h0 * 997) + (conf ? 13 : 7));
      for (let i = 0; i < n; i++) { const pool = conf ? dyn.conf : dyn.hearts, idx = conf ? uc++ : uh++; if (idx >= pool.length) break; const m = pool[idx];
        const a = R() * 6.28, sp = (conf ? .9 : .35) + R() * .6, vy = conf ? 1.6 + R() * 1.2 : .2 + R() * .6, g = conf ? 2.2 : 0;
        const y = o.y + vy * age - g * age * age; if (y < .02) { m.visible = false; continue; }
        m.visible = true; m.position.set(o.x + Math.cos(a) * sp * age, y, o.z + Math.sin(a) * sp * age * .5 + .3);
        m.quaternion.copy(cam.quaternion); m.rotateZ(conf ? age * (R() * 10 - 5) : Math.sin(age * 3 + i) * .4); if (conf) m.rotateX(age * 7 + i);
        const k = Math.min(1, age * 6, (2.2 - age) * 2); if (!conf) m.material.opacity = k; m.scale.setScalar(Math.max(.05, k) * (.8 + R() * .6)); } }
    for (let i = uh; i < dyn.hearts.length; i++) dyn.hearts[i].visible = false; for (let i = uc; i < dyn.conf.length; i++) dyn.conf[i].visible = false; }
  if (where === 'street' && night) { look.bloom = .8; look.tint = [1.05, .98, .92]; }
  if (where === 'bedroom') look.bloom = .7;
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
    txt('IN THIS TOWN, EVERY THOUGHT', Wd * .5, H * .135, 54, '#ffffff', a); txt('ABOUT YOU RINGS A BELL 🔔', Wd * .5, H * .18, 58, '#ffd23a', a); }
  // the bell counter
  { const n = count(t), zero = n === 0, big = n >= 100; const last = [...BELLS, T(64), T(90), T(91), T(92), T(93), T(94), T(95), T(96), T(97)].filter(b => b <= t).pop() || -9;
    const p = 1 + .3 * Math.max(0, 1 - (t - last) * 4) + (zero ? .15 * Math.max(0, 1 - (t - T(21)) * 3) : 0);
    g.save(); g.translate(Wd * .5, H * .245); g.scale(p * s, p * s); const label = `🔔 ${n.toLocaleString('en-US')}`;
    g.font = `900 70px ${FONT}`; const w = g.measureText(label).width + 70;
    g.fillStyle = zero ? 'rgba(40,40,52,.88)' : 'rgba(20,12,34,.85)'; g.beginPath(); g.roundRect(-w / 2, -52, w, 104, 52); g.fill(); g.lineWidth = 7; g.strokeStyle = zero ? '#8a8a9a' : '#ffd23a'; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = zero ? '#a8a8b8' : big ? '#ff6aa8' : '#ffd23a'; g.fillText(label, 0, 4);
    g.font = `900 26px ${FONT}`; g.fillStyle = '#ffffff'; g.fillText('BELLS TODAY', 0, 78); g.restore(); }
  { const p = pop(T(13), 1.0); if (p) txt('DING!', Wd * .74, H * .36, 90 * p.sc, '#ffd23a', p.a, .08); }
  { const p = pop(T(18), 1.5); if (p) txt('🎂 MY BIRTHDAY', Wd * .5, H * .36, 76 * p.sc, '#ff6aa8', p.a, -.04); }
  { const p = pop(T(23), 1.2); if (p) txt('ZERO.', Wd * .5, H * .36, 110 * p.sc, '#a8a8b8', p.a, .03); }
  if (t > T(37) && t < T(46) - .2) txt('?', Wd * .26, H * .38, 150, '#ffd23a', Math.min(1, (t - T(37)) * 5, (T(46) - .2 - t) * 5), -.1);
  { const p = pop(T(64), 1.2); if (p) txt('DING!', Wd * .72, H * .36, 100 * p.sc, '#ffd23a', p.a, .08); }
  { const p = pop(T(77), 1.2); if (p) txt('WHO?', Wd * .5, H * .36, 110 * p.sc, '#ffffff', p.a, -.04); }
  { const p = pop(T(97), 1.4); if (p) txt('500?!', Wd * .5, H * .36, 120 * p.sc, '#ff6aa8', p.a, .05); }
  { const p = pop(T(146), 1.8); if (p) txt('1,007 🔔', Wd * .5, H * .36, 110 * p.sc, '#ffd23a', p.a, -.04); }
  drawBadge(g, Wd, H, 'IN THIS TOWN #2');
  drawCta(g, t, T(78) - 1.9, Wd, H, 'Follow for more towns', { y: .335 });
  // LIKE at ~70 %
  { const a0 = T(108) + .3, a1 = T(119), clk = a0 + 1.0; if (t > a0 && t < a1) {
    const k = Math.min(1, (t - a0) * 4, (a1 - t) * 5), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .36); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore();
    if (!clicked) { const cx = Wd * .5 + (1 - S(lin(t, a0, clk))) * 220 * s + 120 * s, cy = H * .36 + 60 * s; g.save(); g.globalAlpha = k; g.fillStyle = '#fff'; g.strokeStyle = '#120c20'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 70 * s); g.lineTo(cx + 18 * s, cy + 54 * s); g.lineTo(cx + 34 * s, cy + 84 * s); g.lineTo(cx + 46 * s, cy + 78 * s); g.lineTo(cx + 30 * s, cy + 48 * s); g.lineTo(cx + 52 * s, cy + 48 * s); g.closePath(); g.fill(); g.stroke(); g.restore(); } } }
  // the end: comment balloon + a small SUBSCRIBE
  if (t > T(151) - .1) { const t0 = T(151) - .1, k = Math.min(1, (t - t0) * 5), sc = 1 + .2 * Math.max(0, 1 - (t - t0) * 4), bob = Math.sin(t * 4) * 6 * s;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .38 + bob); g.scale(sc * s, sc * s);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-350, -95, 700, 170, 50); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-40, 72); g.lineTo(0, 130); g.lineTo(40, 72); g.closePath(); g.fill(); g.stroke(); g.fillRect(-36, 64, 72, 14);
    g.fillStyle = '#120c20'; g.font = `900 50px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COMMENT YOUR NUMBER 👇', 0, -24);
    g.font = `800 38px ${FONT}`; g.fillStyle = '#c8901a'; g.fillText('🔔 ____ bells', 0, 32); g.restore();
    if (t > TE(156) + .1) { const k2 = Math.min(1, (t - TE(156) - .1) * 5), cl = t > TE(156) + .6, ps = cl ? 1 + .2 * Math.max(0, 1 - (t - TE(156) - .6) * 4) : 1;
      g.save(); g.globalAlpha = k2; g.translate(Wd * .5, H * .8); g.scale(ps * s, ps * s); g.fillStyle = cl ? '#5a5a66' : '#e8302a'; g.strokeStyle = '#120c20'; g.lineWidth = 8;
      g.beginPath(); g.roundRect(-170, -40, 340, 80, 40); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `900 38px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cl ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 3); g.restore(); } }
}
