// sorry ("What If Every Sorry Paid You $1?") — What If #20, a vertical Short (~49 s), Format 2.0.
// Every time you say "sorry" out loud you get a dollar: bills burst out of the air around you, the $ counter (top right)
// counts up with the narration. Three sets side by side, only the one the camera is in is visible, with its own lights:
//   HOME (x 0)    sunny kitchen: you bump the fridge ($1), step on the dog's tail ($2), say it to the dog again ($3)
//   HALL (x 100)  school corridor (also the hook): sorry to everyone; you bump your best friend, his phone cracks ($201);
//                 "you're only saying that for the money"; you empty your wallet, buy him a new phone, say nothing; the hug ($0)
//   CAFE (x 200)  lunch: sorry for sitting here ($10), for breathing ($50), the money rain ($200)
// Words by index T(i).
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { drawBadge, drawCta } from '/engine/src/engage.js';
import { alive, talkBody, walk, react } from '/engine/src/alive.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey } from '/stories/misir/lib.js';
import { wolf } from '/stories/odin/creatures.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'sorry';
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

const L_YOU = { hat: 'hair', hairColor: '#3a2416', cloth: '#e8503a', clothDark: '#b03424', pocket: true, boots: '#f2f2f2', height: 1.5 };
const KID = (cloth, hair, o = {}) => ({ hat: 'hair', hairColor: hair, cloth, clothDark: shade(cloth, .72), boots: '#f2f2f2', height: 1.42, ...o });
export const LOOK = {
  you: L_YOU,
  friend: { hat: 'cap', hatColor: '#2a7ae8', hairColor: '#2a1a10', cloth: '#f2c230', clothDark: '#c89a1a', boots: '#f2f2f2', height: 1.48 },
  k1: KID('#4a9ae8', '#2a1a10'), k2: KID('#4ac08a', '#c8902a', { hat: 'long', hatBack: true }), k3: KID('#9a6ae8', '#1a1a1a'),
  k4: KID('#f29a3a', '#6a3a1a', { hat: 'long', hatBack: true }), k5: KID('#e8e8f0', '#2a1a10'),
};
const HX = 0, CX = 100, FX = 200;
// HOME
const FRIDGE = [HX - 1.45, -1.95], DOG = [HX + .75, -.75];
// HALL
const WALL_C = -2.2, DOOR = CX + 2.6;
const YOU_H = [CX - .15, -.55], FR_H = [CX + .5, -.62], PHONE = [CX + .2, -.15];
const HOOKKIDS = [['k1', CX + .6, -.95], ['k2', CX - .75, -1.15], ['k5', CX + 1.4, -1.5]];
const WALKKIDS = [['k1', CX - 1.8, -1.3], ['k2', CX - 1.0, -1.35], ['k4', CX - .2, -1.3], ['k5', CX + .55, -1.4]];
// CAFE
const WALL_F = -2.97, YOU_F = [FX - .35, -1.05], K3_F = [FX + .5, -1.05], K4_F = [FX - 1.3, -1.2], FRIEND_F = [FX + 2.6, -2.35];

// ---------------------------------------------------------------- the money: the $ counter and the bill bursts
let CASH = [], BURSTS = [];
function cashAt(t) {
  if (t < CASH[0][0]) return null; let i = 0; while (i + 1 < CASH.length && t >= CASH[i + 1][0]) i++;
  const [t0, v0, dur = .35] = CASH[i], prev = i > 0 ? CASH[i - 1][1] : 0, v = Math.round(lerp(prev, v0, S(lin(t, t0, t0 + dur))));
  const since = t - t0; return { v, pop: since < .3 ? 1 + .3 * Math.sin(since / .3 * Math.PI) : 1, up: v0 >= prev };
}
function billTex() { const [c, g] = cv(256, 128); g.fillStyle = '#6ac87a'; g.beginPath(); g.roundRect(4, 4, 248, 120, 10); g.fill(); g.strokeStyle = '#2a7a3a'; g.lineWidth = 8; g.stroke();
  g.strokeStyle = '#3a9a4a'; g.lineWidth = 4; g.strokeRect(20, 18, 216, 92); g.fillStyle = '#2a7a3a'; g.beginPath(); g.ellipse(128, 64, 34, 40, 0, 0, 6.29); g.fill();
  g.fillStyle = '#ffffff'; g.font = `900 58px ${'"Arial Black", sans-serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 128, 68);
  g.fillStyle = '#2a7a3a'; g.font = '900 30px Arial'; g.fillText('1', 44, 40); g.fillText('1', 212, 92); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// ---------------------------------------------------------------- textures
const emis = (r, g, b) => new THREE.MeshBasicMaterial({ color: HDR(r, g, b) });
function canvasPlane(w, h, pw, draw, { gain = 1, alpha = true } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); draw(g, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), side: THREE.DoubleSide, transparent: alpha, alphaTest: alpha ? .05 : 0 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.userData.noShadow = true; return mesh;
}
function tileTex(a, b, n = 8) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); return tx(c, [n, n]); }
function woodTex(rep) { const [c, g] = cv(256, 256); g.fillStyle = D('#c8945a'); g.fillRect(0, 0, 256, 256); const R = rng(4);
  for (let y = 0; y < 8; y++) { g.fillStyle = D(y % 2 ? '#b8844a' : '#d0a064'); g.fillRect(0, y * 32, 256, 30); g.fillStyle = D('#a0703a', .5); g.fillRect(R() * 256, y * 32 + 4, 60, 2); } return tx(c, rep); }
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

// ---------------------------------------------------------------- HALL (x 100): the school corridor
function buildHall(scene) {
  const { g, L } = newSet(scene, 'hall'), x = CX;
  room(g, x, 16, 8, 3.2, WALL_C - .03, flat('#f0e8d4'), painted(tileTex('#d8d4c8', '#c4c0b4', 12)), flat('#fbfbf6'), flat('#e8e0c8'));
  box(16, 1.0, .04, flat('#4a8ae8'), x, .5, WALL_C - .01, g);
  // the lockers along the back wall (gap at the classroom door)
  const cols = ['#e8503a', '#f2c230', '#4ac08a', '#4a9ae8', '#9a6ae8'];
  for (let i = -14; i <= 9; i++) { const lx = x + i * .5 + .25; if (Math.abs(lx - DOOR) < .75) continue;
    const c = cols[((i % 5) + 5) % 5]; box(.46, 1.8, .4, flat(c), lx, .9, WALL_C + .2, g); box(.06, .12, .02, flat('#2a2a34'), lx + .14, 1.05, WALL_C + .41, g);
    for (let v = 0; v < 3; v++) box(.3, .02, .02, flat(shade(c, .7)), lx, 1.55 + v * .06, WALL_C + .41, g); }
  // the classroom door (hinged on its left edge, opens toward you), its frame, the class behind it
  box(1.06, .08, .1, flat('#f4f0e8'), DOOR, 2.12, WALL_C + .02, g); for (const s of [-1, 1]) box(.08, 2.12, .1, flat('#f4f0e8'), DOOR + s * .5, 1.06, WALL_C + .02, g);
  const inside = plane(.92, 2.08, flat('#6a8ab8'), DOOR, 1.04, WALL_C - .02, g); inside.userData.noShadow = true;
  const board = plane(.6, .4, flat('#2a5a3a'), DOOR + .1, 1.5, WALL_C - .015, g); board.userData.noShadow = true;
  const hinge = new THREE.Group(); hinge.position.set(DOOR + .46, 0, WALL_C + .03); g.add(hinge); dyn.door = hinge;
  box(.9, 2.05, .05, flat('#b8844a'), -.45, 1.03, 0, hinge); box(.3, .4, .055, flat('#c8e0f4'), -.45, 1.55, 0, hinge);
  const kb = cyl(.035, .035, .1, flat('#e8c860'), -.8, 1.0, .05, hinge, 10); kb.rotation.x = Math.PI / 2;
  const sign = canvasPlane(.5, .18, 300, (c, w, h) => { c.fillStyle = '#2a2a54'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `900 ${h * .55}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CLASS 7B', w / 2, h * .55); }, { alpha: false });
  sign.position.set(DOOR, 2.35, WALL_C + .01); g.add(sign);
  // a banner and ceiling lights
  const ban = canvasPlane(2.4, .45, 700, (c, w, h) => { c.fillStyle = '#ffd23a'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8503a'; c.font = `900 ${h * .5}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BE NICE ♥', w / 2, h * .55); }, { alpha: false });
  ban.position.set(x - 4.2, 2.55, WALL_C + .01); g.add(ban);
  for (const lx of [-6, -3, 0, 3, 6]) { const s = box(1.4, .04, .3, emis(2.2, 2.2, 2.0), x + lx, 3.17, -.6, g); s.userData.noShadow = true; }
  L.add(pointKey('#fffaf0', 6, [x + .5, 3.0, 1.0], { far: 14 }), new THREE.HemisphereLight('#fffaf0', '#c8c0a8', 1.55));
  const sun = new THREE.DirectionalLight('#fff0c8', .8); sun.position.set(x - 6, 6, 5); sun.target.position.set(x, 0, -1); L.add(sun, sun.target);
  shadows(g);
}
// ---------------------------------------------------------------- CAFE (x 200)
function buildCafe(scene) {
  const { g, L } = newSet(scene, 'cafe'), x = FX;
  room(g, x, 9, 8, 3.8, WALL_F - .03, painted(tileTex('#f6f0e0', '#ece2c8', 10)), painted(tileTex('#c8d8e0', '#b4c8d4', 8)), flat('#fbfbf6'), flat('#f0e6cc'));
  box(9, .06, .5, flat('#e8a030'), x, 1.0, WALL_F + .25, g);
  const menu = canvasPlane(1.8, .7, 600, (c, w, h) => { c.fillStyle = '#2a2a34'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23a'; c.font = `900 ${h * .3}px ${FONT}`; c.textAlign = 'center'; c.fillText('LUNCH', w / 2, h * .4); c.fillStyle = '#fff'; c.font = `700 ${h * .17}px Arial`; c.fillText('PIZZA · PUDDING', w / 2, h * .75); }, { alpha: false });
  menu.position.set(x - 2.6, 2.6, WALL_F + .01); g.add(menu);
  // your table (in front of the two of you), the friend's table at the back
  const table = (tx_, tz, w = 1.6) => { box(w, .06, .8, flat('#e8eef4'), tx_, .74, tz, g); for (const s of [-1, 1]) box(.06, .72, .06, flat('#6a6a72'), tx_ + s * (w / 2 - .1), .36, tz, g); };
  table(x, -.45); table(FRIEND_F[0], FRIEND_F[1] + .55, 1.2); table(x - 2.8, .4); table(x + 3.0, .9);
  // trays
  for (const [px, pz, c] of [[x - .45, -.4, '#e8503a'], [x + .45, -.4, '#4a9ae8'], [FRIEND_F[0], FRIEND_F[1] + .5, '#f2c230']]) box(.42, .03, .3, flat(c), px, .785, pz, g);
  L.add(pointKey('#fffaf0', 6, [x + .6, 3.4, .6], { far: 12 }), new THREE.HemisphereLight('#fffaf0', '#c8c0a8', 1.45));
  shadows(g);
}
// ---------------------------------------------------------------- HOME (x 0): a sunny kitchen
function buildHome(scene) {
  const { g, L } = newSet(scene, 'home'), x = HX, wz = -2.5;
  room(g, x, 7, 7, 2.7, wz, painted(tileTex('#f8f0dc', '#efe4c8', 10)), painted(tileTex('#e8d0a8', '#d8bc90', 8)), flat('#fbf6ee'), flat('#f4e2c0'));
  // the fridge (left), the counter with cupboards along the back wall, the window over the sink
  box(.82, 1.95, .7, flat('#f4f6fa'), FRIDGE[0], .975, FRIDGE[1], g); box(.8, .02, .02, flat('#b8bcc8'), FRIDGE[0], 1.25, FRIDGE[1] + .36, g);
  for (const y of [.8, 1.55]) box(.04, .35, .05, flat('#a8acb8'), FRIDGE[0] + .3, y, FRIDGE[1] + .37, g);
  for (const [mx, my, c] of [[-.15, 1.6, '#ffd23a'], [.1, 1.45, '#e8503a'], [-.1, 1.0, '#4a9ae8']]) box(.12, .12, .02, flat(c), FRIDGE[0] + mx, my, FRIDGE[1] + .36, g);
  box(3.2, .9, .6, flat('#5a9ae0'), x + 1.1, .45, wz + .3, g); box(3.3, .05, .66, flat('#f4f0e8'), x + 1.1, .92, wz + .32, g);
  box(3.2, .7, .35, flat('#5a9ae0'), x + 1.1, 2.05, wz + .18, g);
  const win = plane(1.1, .8, new THREE.MeshBasicMaterial({ map: sunView(), color: HDR(1.25, 1.25, 1.25) }), x + 1.0, 1.35, wz + .01, g); win.userData.noShadow = true;
  for (const [w, h, px, py] of [[1.2, .06, x + 1.0, 1.75], [1.2, .06, x + 1.0, .95], [.06, .8, x + .43, 1.35], [.06, .8, x + 1.57, 1.35]]) box(w, h, .06, flat('#ffffff'), px, py, wz + .03, g);
  cyl(.09, .07, .14, flat('#e8503a'), x + 2.2, 1.02, wz + .3, g, 16); box(.3, .02, .2, flat('#c8945a'), x + .1, .955, wz + .35, g);
  // a table with a fruit bowl, the dog's bowl and bed
  box(1.0, .05, .7, flat('#c8945a'), x - 1.6, .74, .4, g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.05, .72, .05, flat('#8a5a3a'), x - 1.6 + sx * .44, .36, .4 + sz * .3, g);
  cyl(.06, .05, .03, flat('#e83a3a'), DOG[0] + .5, .015, DOG[1] - .35, g, 20); cyl(.32, .32, .08, flat('#c86a4a'), DOG[0] + .9, .04, DOG[1] - .55, g, 24);
  L.add(pointKey('#fff4e0', 5, [x + .3, 2.4, .8], { far: 10 }), new THREE.HemisphereLight('#fff8ee', '#c8b090', 1.55));
  const sun = new THREE.DirectionalLight('#fff0c8', 1.0); sun.position.set(x + 2, 5, -6); sun.target.position.set(x, 0, -.5); L.add(sun, sun.target);
  shadows(g);
}

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 50, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 50, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
const faceK = (t, [x, z], fov = 44, o = {}) => W_(t, [x + .1, 1.22, z + 1.95], [x, 1.2, z], fov, { creep: .08, ...o });
function cameraPath() {
  const k = [
    // hook: the corridor, bumping into kids, bills everywhere
    K(0, [CX - .05, 1.45, 2.0], [CX - .1, 1.3, -.8], 54, { creep: .03 }),
    K(T(11) - .5, [CX - .05, 1.55, 2.6], [CX - .1, 1.35, -.8], 56, { dur: T(11) - .9 }),
    // the kitchen: the fridge
    W_(T(11) - .05, [HX - .5, 1.45, 1.55], [HX - 1.05, 1.15, -1.6], 52, { creep: .03 }),
    // the dog's tail
    K(T(20) + .3, [HX + .3, 1.2, 2.4], [HX + .35, .85, -.75], 54, { dur: .9 }),
    // to the dog again
    K(T(29), [HX + .4, 1.1, 2.0], [HX + .35, .78, -.75], 52, { dur: 1.2 }),
    // out loud. easy.
    W_(T(38) - .05, [HX + .2, 1.22, -.8 + 1.95], [HX + .1, 1.2, -.8], 44, { creep: .08 }),
    // school: sorry to everyone
    W_(T(44) - .05, [CX - 2.35, 1.45, 2.4], [CX - 2.55, 1.25, -.5], 54, { creep: .02 }),
    K(T(54) - .6, [CX + .5, 1.45, 2.4], [CX + .5, 1.25, -.5], 54, { dur: T(54) - T(45) }),
    // lunch: sitting, breathing, the money rain
    W_(T(54) - .05, [FX - .05, 1.5, 2.3], [FX + .05, 1.25, -1.05], 54, { creep: .03 }),
    K(T(66) + .2, [FX - .05, 1.75, 3.3], [FX, 1.45, -1.05], 60, { dur: 2.2 }),
    // the corridor: your best friend, the phone
    W_(T(69) - .05, [CX + .15, 1.45, 2.3], [CX + .15, 1.25, -.6], 52, { creep: .03 }),
    W_(T(82) - .05, [PHONE[0] + .05, .62, PHONE[1] + .42], [PHONE[0], 0, PHONE[1] - .02], 40, { creep: .1 }),
    W_(T(85) - .05, [CX + .2, 1.4, 1.9], [CX + .15, 1.25, -.6], 52, { creep: .04 }),
    // he looks at you
    faceK(T(90) - .05, FR_H),
    // so how...
    faceK(T(101) - .05, YOU_H),
    // the wallet
    K(T(111) + .3, [YOU_H[0] + .45, 1.3, YOU_H[1] + 2.0], [YOU_H[0] + .35, 1.15, YOU_H[1]], 54, { dur: .8 }),
    // a new phone
    W_(T(120) - .05, [CX + .2, 1.4, 1.85], [CX + .15, 1.25, -.6], 52, { creep: .04 }),
    // not a word
    faceK(T(126) - .05, YOU_H),
    // the hug
    W_(T(134) - .05, [CX + .15, 1.35, 1.75], [CX + .1, 1.2, -.6], 50, { creep: .05 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- SETUP
const WALKX = t => lerp(CX - 2.6, CX + .55, ramp(t, T(44) + .2, T(53) + .3));
function walkRead(i) { const kx = WALKKIDS[i][1]; let t = T(44); while (t < T(54) && WALKX(t) < kx - .15) t += 1 / 30; return t; }
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.8) * FPS) / FPS;
  const reads = WALKKIDS.map((_, i) => walkRead(i));
  CASH = [[T(17), 1], [T(26), 2], [T(37), 3], ...reads.map((r, i) => [r + .25, 4 + i]), [T(58), 10], [T(62), 50], [T(63) + .25, 90], [T(64) + .25, 130], [T(65) + .25, 170], [T(66), 200, .5], [T(86), 201], [T(137), 0, .9]];
  // bursts: [t, n, kind] ; kind 'you' = around your head, 'wallet' = out of the wallet, 'rain' = falling from above
  BURSTS = [[-.3, 9, 'hook0'], [1.15, 9, 'hook1'], [2.45, 9, 'hook2'], [T(16) + .1, 9, 'you'], [T(25) + .1, 9, 'you'], [T(34), 9, 'you'], ...reads.map(r => [r + .1, 6, 'you']),
    [T(54) + .15, 10, 'you'], [T(59) + .2, 10, 'you'], [T(63) + .05, 12, 'you'], [T(64) + .05, 12, 'you'], [T(65) + .05, 14, 'you'], [T(85) + .1, 10, 'you'], [T(114), 16, 'wallet']];
  for (let r = T(63); r < T(68); r += .12) BURSTS.push([r, 3, 'rain']);
  const { scene } = ctx;
  scene.background = new THREE.Color('#8ac8f4');
  buildHome(scene); buildHall(scene); buildCafe(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.arm = new Arm3D(scene, cast.friend);
  dyn.dog = wolf(.95, { fur: '#d0904e', back: '#8a5a2a', belly: '#f6e4c4' }); scene.add(dyn.dog);
  // the bills (a pool), the falling phone and its crack
  const bt = billTex(); dyn.bills = [];
  for (let i = 0; i < 160; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.17, .085), new THREE.MeshBasicMaterial({ map: bt, color: HDR(1.15, 1.15, 1.15), side: THREE.DoubleSide, transparent: true, alphaTest: .05 }));
    m.layers.set(1); m.userData.noShadow = true; m.visible = false; scene.add(m); dyn.bills.push(m); }
  const ph = new THREE.Group(); box(.085, .012, .17, flat('#1a1a24'), 0, .006, 0, ph);
  const scr = canvasPlane(.075, .155, 160, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#4a6ae8'); gr.addColorStop(1, '#9a5ae8'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, { alpha: false });
  scr.rotation.x = -Math.PI / 2; scr.position.y = .0125; ph.add(scr);
  dyn.crack = canvasPlane(.075, .155, 320, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.lineCap = 'round'; const R = rng(5), cx = w * .62, cy = h * .38;
    for (let k = 0; k < 9; k++) { let x = cx, y = cy, a = k / 9 * 6.28 + R() * .4; c.beginPath(); c.moveTo(x, y); for (let s = 0; s < 5; s++) { a += (R() - .5) * .9; x += Math.cos(a) * w * .13; y += Math.sin(a) * w * .13; c.lineTo(x, y); } c.stroke(); }
    c.beginPath(); c.arc(cx, cy, w * .06, 0, 6.29); c.stroke(); });
  dyn.crack.rotation.x = -Math.PI / 2; dyn.crack.position.y = .014; ph.add(dyn.crack); scene.add(ph); dyn.phone = ph;
  dyn.cam = cameraPath();
  dyn.cam.kick(.05, .25); dyn.cam.kick(T(14), .3); dyn.cam.kick(T(22), .25); dyn.cam.kick(T(75) + .1, .3); dyn.cam.kick(T(81), .35); dyn.cam.kick(T(84), .3);
  for (const [kt] of CASH) dyn.cam.kick(kt, .12);

  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['fun', 0], ['big', T(63)], ['tense', T(69)], ['end', T(126)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'sting', { g: .7 }); cue(0, 'chatter', { dur: T(11), g: .45 });
  for (const [bt0, n, kind] of BURSTS) if (kind !== 'rain') cue(bt0, kind === 'wallet' ? 'sparkle' : 'ding', { g: .45 });
  for (const [kt] of CASH) cue(kt, 'pop', { g: .4 });
  cue(T(14), 'bonk', { g: .7 }); cue(T(22), 'bonk', { g: .4 }); cue(T(22) + .05, 'howl', { g: .35, dur: .6 }); cue(T(43), 'ding', { g: .7 });
  cue(T(44), 'chatter', { dur: T(54) - T(44), g: .45 }); cue(T(44), 'steps', { dur: T(53) - T(44), g: .5 });
  cue(T(54), 'chatter', { dur: T(69) - T(54), g: .35 }); cue(T(59), 'breath', { g: .5 }); cue(T(63), 'chime', { g: .6 }); cue(T(66), 'sparkle', { g: .8 });
  cue(T(69), 'steps', { dur: T(75) - T(69), g: .45 }); cue(T(75) + .1, 'thud', { g: .7 }); cue(T(80) + .05, 'thud', { g: .5 }); cue(T(83), 'glass', { g: .6 }); cue(T(84), 'sting', { g: .6 });
  cue(T(90), 'drone', { dur: T(101) - T(90) }); cue(T(101), 'heart', { dur: T(110) - T(101) });
  cue(T(111), 'cloth', { g: .5 }); cue(T(120), 'zip', { g: .5 }); cue(T(126), 'zip', { g: .4 });
  cue(T(134) + .2, 'cloth', { g: .5 }); cue(T(137), 'chime', { g: .7 });
  cue(T(139) + .3, 'click'); cue(TE(149) + .2, 'click');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .2; }
const whereIs = x => x < 50 ? 'home' : x < 150 ? 'hall' : 'cafe';
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) s.g.visible = s.L.visible = n === where;
  for (const c of Object.values(cast)) c.hide();
  dyn.dog.visible = false; dyn.phone.visible = false; dyn.arm.hide();
  let look = { focus: 4, coc: 1.6, range: 2.0, sat: 1.16, lift: [.03, .03, .04], bloom: .7, vignette: .24, tint: [1.02, 1.0, .98] };
  const seedOf = n => n.length * 1.7 + n.charCodeAt(0) * .13 + n.charCodeAt(n.length - 1) * .07;
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name];
    if (name !== 'you' && Math.hypot(cam.position.x - x, cam.position.z - z) < .9) return c;
    c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1, o.pitch || 0);
    const sd = seedOf(name), parts = [talkBody(t, p.mouth || 0, sd)];
    if (o.walk) parts.push(walk(t, o.walk === true ? 1.7 : o.walk, sd));
    for (const r of (o.react || [])) parts.push(react(t, r[0], r[1], r[2] || 1));
    c.draw({ lit: -1, ...alive(t, sd, p, ...parts) }); return c; };
  const bl = seed => blinkAt(t, seed);
  const focusOn = (x, y, z, coc = 1.6, range = 1.6) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const talk = (a, b, sp = 11) => t > a && t < b ? Math.max(0, Math.sin(t * sp)) * .7 : 0;
  const sorryAt = list => list.some(a => t > a && t < a + .45);                // "sorry" mouth
  let youC = null;

  // ================================================================ HOME
  if (where === 'home') {
    // walk into the fridge, back off; walk to the dog, step on its tail; lean down to say it again
    let yp;
    if (t < T(19)) { const k = ramp(t, T(11), T(14)), back = ramp(t, T(14), T(15)); yp = [lerp(HX - .3, FRIDGE[0] + .5, k) + back * .2, lerp(-.6, FRIDGE[1] + .6, k) + back * .15]; }
    else { const k = ramp(t, T(19), T(22)); yp = [lerp(FRIDGE[0] + .7, DOG[0] - .55, k), lerp(FRIDGE[1] + .75, DOG[1] + .05, k)]; }
    const bend = ramp(t, T(28), T(30)) * (1 - ramp(t, T(38), T(38) + .4));
    youC = put('you', yp[0], 0, yp[1], {
      expr: t > T(43) - .1 ? 'smug' : t > T(14) && t < T(16) ? 'surprised' : t > T(22) && t < T(25) ? 'worried' : t > T(25) && t < T(28) ? 'smile' : bend > .5 ? 'smile' : t > T(17) ? 'grin' : 'neutral',
      look: t < T(15) ? -.6 : t < T(38) ? .55 : .1, lookY: bend > .3 ? -.5 : 0, blink: bl(2), lean: bend * 8, lid: t > T(43) - .1 ? .4 : 0,
      mouth: sorryAt([T(16), T(25), T(33) + .9]) ? .6 : 0, armR: t > T(17) && t < T(19) ? [150, 30] : bend > .5 ? [60, 40] : undefined },
      { walk: (t > T(11) && t < T(14)) || (t > T(19) && t < T(22)), react: [[T(14), 'shock', 1], [T(17), 'pop', .8], [T(22), 'shock', .8], [T(37), 'pop', .7], [T(43), 'nod', 1]] });
    // the dog: yelps (hop, ears), then forgives you
    { const yelp = t > T(22) && t < T(23) + .3, hop = yelp ? Math.abs(Math.sin((t - T(22)) * 12)) * .09 : 0, m = dyn.dog, h = m.geometry.parameters.height;
      m.position.set(DOG[0], h / 2 + hop, DOG[1]); m.rotation.set(0, Math.atan2(cam.position.x - DOG[0], cam.position.z - DOG[1]), 0); m.scale.set(-1, 1, 1); m.visible = true;
      m.set('stand', yelp ? (t * 3) % 1 : 0, bl(7) > .5 || (t > T(35) && t < T(43)) ? 1 : 0, yelp ? 1 : t > T(34) ? .5 : 0); }
    focusOn(yp[0], 1.2, yp[1], 1.0, 4);
    if (t > T(19) && t < T(38)) focusOn(DOG[0] - .3, .7, DOG[1], 1.2, 2.0);
  }
  // ================================================================ HALL
  else if (where === 'hall') {
    const hook = t < T(11), walkBeat = t > T(44) - .5 && t < T(54), late = t > T(69) - .5;
    if (hook) {
      // the hook: you bump into three kids in a row, "sorry!" each time
      const bumps = [-.3, 1.15, 2.45], yx = lerp(CX - .25, CX + .2, ramp(t, 0, 3.3));
      youC = put('you', yx, 0, -.45, { expr: 'grin', look: Math.sin(t * 2.2) * .6, blink: bl(2), mouth: sorryAt(bumps.map(b => b + .05)) ? .6 : 0, armR: [150 + 20 * Math.sin(t * 5), 30] },
        { walk: 1.4, react: bumps.map(b => [b, 'shock', .7]) });
      for (const [i, [n, kx, kz]] of HOOKKIDS.entries()) put(n, kx, 0, kz, { expr: t > bumps[i] ? 'surprised' : 'neutral', look: (yx - kx) * .5, blink: bl(10 + i) }, { react: [[bumps[i], 'shock', .8]] });
      focusOn(yx, 1.2, -.45, 1.0, 4);
    } else if (walkBeat) {
      const reads = WALKKIDS.map((_, i) => walkRead(i)), yx = WALKX(t);
      youC = put('you', yx, 0, -.2, { expr: 'grin', look: -.3, blink: bl(2), mouth: sorryAt(reads) ? .6 : 0, armR: [140 + 20 * Math.sin(t * 6), 40] }, { walk: t > T(44) + .2 && t < T(53) + .3, react: reads.map(r => [r, 'pop', .6]) });
      for (const [i, [n, kx, kz]] of WALKKIDS.entries()) put(n, kx, 0, kz, { expr: t > reads[i] ? ['surprised', 'smile', 'neutral', 'surprised'][i] : 'neutral', look: (yx - kx) * .6, blink: bl(10 + i) }, { react: [[reads[i], 'shock', .6]] });
      focusOn(yx, 1.2, -.2, 1.0, 4);
    } else if (late) {
      // you and your best friend walk into each other (he is on his phone)
      const k = ramp(t, T(69), T(75) + .1), yp = [lerp(CX - 1.4, YOU_H[0], k), YOU_H[1]], fp = [lerp(CX + 1.7, FR_H[0], k), FR_H[1]];
      const angry = t > T(90) && t < T(110), hugK = ramp(t, T(134), T(135) + .2);
      const fx = lerp(fp[0], YOU_H[0] + .42, hugK), fz = lerp(fp[1], YOU_H[1] - .12, hugK);
      const holdNew = t > T(120) && t < T(134), given = t > T(125);
      youC = put('you', yp[0], 0, yp[1], {
        expr: hugK > .3 ? 'laugh' : t > T(126) ? 'smile' : t > T(101) && t < T(110) ? 'worried' : angry ? 'worried' : t > T(75) && t < T(90) ? 'surprised' : 'smile',
        look: hugK > .3 ? .5 : t > T(101) && t < T(110) ? .1 : .55, blink: hugK > .3 ? 1 : bl(2), sweat: t > T(81) && t < T(110) ? 1 : 0,
        mouth: sorryAt([T(85)]) ? .6 : 0, propR: t > T(110) && t < T(120) ? 'walletOpen' : holdNew && !given ? 'phone' : undefined, armR: (t > T(110) && t < T(120)) || (holdNew && !given) ? [90, 70] : hugK > .3 ? [120, 70] : undefined,
        tilt: hugK * 6, lean: hugK * 5 },
        { walk: k > 0 && k < 1, react: [[T(75) + .1, 'shock', 1], [T(86), 'pop', .6], [T(95), 'slump', 2], [T(114), 'pop', .7], [T(137), 'pop', 1]] });
      const fr = put('friend', fx, 0, fz, {
        expr: hugK > .3 ? 'laugh' : given ? 'surprised' : angry ? 'angry' : t > T(75) ? 'surprised' : 'focused', look: hugK > .3 ? -.4 : t < T(75) ? -.2 : -.55, lookY: t < T(75) ? .4 : 0, blink: hugK > .3 ? 1 : bl(6),
        mouth: talk(T(94), TE(100), 12), propR: t < T(78) ? 'phone' : undefined, armR: t < T(78) ? [70, 100] : undefined, propL: given && hugK < .3 ? 'phone' : undefined, armL: given && hugK < .3 ? [80, 90] : undefined,
        noArmL: hugK > .3, tilt: -hugK * 6, lean: -hugK * 6 },
        { walk: k > 0 && k < 1, react: [[T(75) + .1, 'shock', 1], [T(90), 'shake', .6], [T(125), 'pop', .8], [T(134) + .3, 'laugh', 1.5]] });
      if (hugK > .3) dyn.arm.set(-1, cast.you.toWorld(70, 420, .12), { sag: .03 });
      // the phone falls out of his hand and lies on the floor; the screen cracks
      if (t > T(78) - .05 && t < T(120)) { const fk = lin(t, T(78), T(81)), p0 = V(FR_H[0] - .1, .95, FR_H[1] + .15), p1 = V(PHONE[0], 0, PHONE[1]);
        const bounce = t > T(81) ? Math.max(0, Math.sin((t - T(81)) * 14)) * .04 * Math.exp(-(t - T(81)) * 6) : 0;
        dyn.phone.visible = true; dyn.phone.position.set(lerp(p0.x, p1.x, fk), lerp(p0.y, p1.y, fk * fk) + bounce, lerp(p0.z, p1.z, fk));
        dyn.phone.rotation.set(fk < 1 ? fk * 5 : 0, .4, fk < 1 ? fk * 3 : 0); dyn.crack.visible = t > T(83); }
      focusOn(yp[0], 1.2, yp[1], 1.0, 4);
      if (t > T(82) - .1 && t < T(85)) focusOn(PHONE[0], 0, PHONE[1], 1.2, .6);
    }
  }
  // ================================================================ CAFE
  else {
    const rain = t > T(63);
    youC = put('you', YOU_F[0], 0, YOU_F[1], { expr: rain ? (t > T(66) ? 'laugh' : 'grin') : 'smile', look: t < T(63) ? .6 : 0, blink: t > T(66) ? 1 : bl(2), mouth: sorryAt([T(54), T(59), T(63), T(64), T(65)]) ? .6 : 0,
      armR: t > T(66) ? [168, 30] : undefined, armL: t > T(66) ? [168, 30] : undefined },
      { react: [[T(58), 'pop', .6], [T(59), 'pop', .5], [T(62), 'pop', .6], [T(66), 'shock', .8], [T(66) + .6, 'laugh', 2]] });
    put('k3', K3_F[0], 0, K3_F[1], { expr: t > T(59) ? 'angry' : 'surprised', look: -.6, blink: bl(9), propR: 'pizza', armR: [80, 90] }, { react: [[T(54) + .2, 'shock', .6], [T(62), 'shake', .5]] });
    put('k4', K4_F[0], 0, K4_F[1], { expr: rain ? 'surprised' : 'neutral', look: .7, lookY: rain ? .5 : 0, blink: bl(4) }, { react: [[T(63), 'shock', .8]] });
    put('friend', FRIEND_F[0], 0, FRIEND_F[1], { expr: rain ? 'surprised' : 'smile', look: -.7, blink: bl(6), propR: 'phone', armR: [70, 100] });
    focusOn(YOU_F[0] + .4, 1.2, YOU_F[1], 1.0, 3);
  }
  // ================================================================ the bills
  { let used = 0; const head = youC ? youC.toWorld(0, 260, .1) : V(cam.position.x, 1.3, cam.position.z - 2);
    for (const [b0, n, kind] of BURSTS) { const age = t - b0; if (age < 0 || age > 1.6) continue;
      const R = rng(Math.round(b0 * 997) + 3);
      for (let i = 0; i < n && used < dyn.bills.length; i++) { const m = dyn.bills[used++]; let p;
        if (kind === 'rain') { p = V(head.x + (R() - .5) * 3.2, 3.2 - age * (1.6 + R()), head.z + (R() - .5) * 1.6 + .3); p.x += Math.sin(age * 5 + i) * .12; }
        else { const wl = kind === 'wallet', o = wl && youC ? youC.toWorld(110, 600, .15) : head, vx = wl ? .6 + R() * 1.4 : (R() - .5) * 2.2, vy = wl ? 1.0 + R() * .9 : 1.6 + R() * 1.4, vz = .3 + R() * .8;
          p = V(o.x + vx * age, o.y + .1 + vy * age - 2.6 * age * age, o.z + vz * age); }
        if (p.y < .02) { m.visible = false; continue; }
        m.visible = true; m.position.copy(p); m.quaternion.copy(cam.quaternion); m.rotateZ(age * (R() * 8 - 4) + R() * 6); m.rotateX(Math.sin(age * 9 + i) * .6);
        const a = Math.min(1, age * 8, (1.6 - age) * 3); m.material.opacity = a; m.scale.setScalar(Math.max(.05, a)); } }
    for (let i = used; i < dyn.bills.length; i++) dyn.bills[i].visible = false; }
  if (cp.moving > .15) look.blur = 16;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { if (a <= 0) return; g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.4 - .4 * Math.min(1, k * 5), a: Math.min(1, k * 12, (1 - k) * 4) }; };
  const win = (a, b, fi = 6, fo = 5) => Math.min(1, (t - a) * fi, (b - t) * fo);
  // the title from frame 0
  if (t < T(11) - .1) { const a = Math.min(1, (T(11) - .1 - t) * 5);
    txt('WHAT IF EVERY "SORRY"', Wd * .5, H * .135, 62, '#ffffff', a); txt('PAID YOU $1?', Wd * .5, H * .185, 74, '#6af07a', a); }
  // "SORRY!" bubbles and +$ pops
  for (const [i, b] of [-.3, 1.15, 2.45].entries()) { const p = pop(b + .05, .8); if (p) txt('SORRY!', Wd * (i % 2 ? .3 : .7), H * .33, 80 * p.sc, '#ffffff', p.a, i % 2 ? -.08 : .08); }
  { const p = pop(T(14), .7); if (p) txt('BONK!', Wd * .3, H * .33, 100 * p.sc, '#ffd23a', p.a, -.1); }
  { const p = pop(T(22), .8); if (p) txt('YELP!', Wd * .7, H * .4, 90 * p.sc, '#ff8a5a', p.a, .1); }
  { const p = pop(T(33) + .6, 1.4); if (p) txt('JUST IN CASE.', Wd * .5, H * .3, 64 * p.sc, '#ffffff', p.a, -.04); }
  if (t > T(38) && t < T(43)) txt('OUT LOUD ONLY 📢', Wd * .5, H * .29, 64, '#ffffff', win(T(38), T(43)));
  { const p = pop(T(43) + .05, 1.0); if (p) txt('EASY.', Wd * .5, H * .3, 110 * p.sc, '#ffd23a', p.a, -.05); }
  for (const [kt, d] of [[T(17), '+$1'], [T(26), '+$1'], [T(37), '+$1'], [T(58), '+$1'], [T(62), '+$40'], [T(66), '$200!'], [T(86), '+$1']]) { const p = pop(kt, .9); if (p) txt(d, Wd * .72, H * (.31 - (t - kt) * .06), 84 * p.sc, '#6af07a', p.a, .06); }
  { const p = pop(T(83), 1.4); if (p) txt('CRACK.', Wd * .5, H * .3, 100 * p.sc, '#ff5a5a', p.a, -.06); }
  if (t > T(94) - .1 && t < TE(100) + .5) { const a = win(T(94) - .1, TE(100) + .5); txt('"YOU\'RE ONLY SAYING THAT', Wd * .5, H * .155, 50, '#ffffff', a); txt('FOR THE MONEY."', Wd * .5, H * .195, 58, '#ff8a8a', a); }
  if (t > T(101) && t < T(110)) txt('🤔', Wd * .72, H * .34, 110, '#fff', win(T(101), T(110)));
  { const p = pop(T(120), 1.6); if (p) txt('NEW PHONE 📱', Wd * .5, H * .3, 76 * p.sc, '#ffffff', p.a, -.04); }
  if (t > T(126) && t < T(134)) txt('🤐', Wd * .72, H * .34, 120, '#fff', win(T(126), T(134)));
  if (t > T(137) && t < T(139) + .1) { const p = pop(T(137), 2.5); txt('$0 ❤️', Wd * .5, H * .3, 110 * (p ? p.sc : 1), '#ff7ab8', win(T(137), T(139) + .1)); }
  // the counter (top right)
  { const c = t > T(11) - .1 && t < T(139) ? cashAt(t) : null; if (c) { const w = 330 * s, x0 = Wd * .955 - w, y0 = H * .05;
    g.save(); g.translate(x0 + w / 2, y0 + 44 * s); g.scale(c.pop, c.pop); g.fillStyle = 'rgba(18,12,32,.85)'; g.beginPath(); g.roundRect(-w / 2, -44 * s, w, 88 * s, 24 * s); g.fill();
    g.font = `900 ${30 * s}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.fillText('💵 CASH', -w / 2 + 18 * s, 2 * s);
    g.textAlign = 'right'; g.fillStyle = c.v === 0 && t > T(137) ? '#ff7ab8' : '#6af07a'; g.font = `900 ${42 * s}px ${FONT}`; g.fillText('$' + c.v, w / 2 - 18 * s, 2 * s); g.restore(); } }
  drawBadge(g, Wd, H, 'WHAT IF #20');
  drawCta(g, t, T(69) + .1, Wd, H, 'Follow, it gets worse', { y: .27 });
  // LIKE at ~70 %
  { const a0 = T(110) + .1, a1 = T(120) - .2, clk = a0 + 1.0; if (t > a0 && t < a1) {
    const k = Math.min(1, (t - a0) * 4, (a1 - t) * 5), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .14); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore();
    if (!clicked) { const cx = Wd * .5 + (1 - S(lin(t, a0, clk))) * 220 * s + 120 * s, cy = H * .14 + 60 * s; g.save(); g.globalAlpha = k; g.fillStyle = '#fff'; g.strokeStyle = '#120c20'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 70 * s); g.lineTo(cx + 18 * s, cy + 54 * s); g.lineTo(cx + 34 * s, cy + 84 * s); g.lineTo(cx + 46 * s, cy + 78 * s); g.lineTo(cx + 30 * s, cy + 48 * s); g.lineTo(cx + 52 * s, cy + 48 * s); g.closePath(); g.fill(); g.stroke(); g.restore(); } } }
  // the end: a two-sided comment balloon + a small SUBSCRIBE
  if (t > T(139)) { const k = Math.min(1, (t - T(139)) * 5), sc = 1 + .2 * Math.max(0, 1 - (t - T(139)) * 4), bob = Math.sin(t * 4) * 6 * s;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .2 + bob); g.scale(sc * s, sc * s);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-330, -95, 660, 170, 50); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-40, 72); g.lineTo(0, 130); g.lineTo(40, 72); g.closePath(); g.fill(); g.stroke(); g.fillRect(-36, 64, 72, 14);
    g.fillStyle = '#120c20'; g.font = `900 54px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COMMENT 👇', 0, -24);
    g.font = `800 36px ${FONT}`; g.fillStyle = '#2a9a4a'; g.fillText('TAKE THE $1  or  NO WAY', 0, 32); g.restore();
    if (t > TE(149) + .2) { const k2 = Math.min(1, (t - TE(149) - .2) * 5), cl = t > TE(149) + .9, ps = cl ? 1 + .2 * Math.max(0, 1 - (t - TE(149) - .9) * 4) : 1;
      g.save(); g.globalAlpha = k2; g.translate(Wd * .5, H * .8); g.scale(ps * s, ps * s); g.fillStyle = cl ? '#5a5a66' : '#e8302a'; g.strokeStyle = '#120c20'; g.lineWidth = 8;
      g.beginPath(); g.roundRect(-170, -40, 340, 80, 40); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `900 38px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cl ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 3); g.restore(); } }
}
