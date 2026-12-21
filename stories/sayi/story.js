// sayi ("What If Everyone Had a Number Over Their Head?") — What If #19, a vertical Short (~49 s), Format 2.0.
// Above every head floats a glowing number: how much that person likes you. Only you can see them. The numbers ARE the
// counter: they count up when you first read someone and jump with every change (the HUD top right shows the current one).
// Four sets side by side, only the one the camera is in is visible, with its own lights:
//   HOME (x 0)    sunny bedroom: you wake up; mom 100; the dog 112
//   HALL (x 100)  school corridor with lockers (also the hook: kids with numbers around you): teacher 40, best friend 98,
//                 your crush walks past: 12; you hold the classroom door: 14
//   CAFE (x 200)  lunch: share your lunch 20, the unfunny joke 19, she smiles 30-40-50; behind her your best friend drops 98 -> 40
//   BATH (x 300)  night bathroom: the mirror is a hole onto a shallow "mirror room" where your reflection (a flipped Toon)
//                 stands; above the reflection's head: 0
// Words by index T(i).
import * as THREE from 'three';
import { Toon, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { drawBadge, drawCta } from '/engine/src/engage.js';
import { alive, talkBody, walk, react } from '/engine/src/alive.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey } from '/stories/misir/lib.js';
import { wolf } from '/stories/odin/creatures.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'sayi';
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
  you: L_YOU, refl: L_YOU,
  mom: { hat: 'long', hatBack: true, hairColor: '#6a3a1a', cloth: '#3ab89a', clothDark: '#2a8a72', earrings: '#e8c040', boots: '#f2f2f2', height: 1.68 },
  friend: { hat: 'cap', hatColor: '#2a7ae8', hairColor: '#2a1a10', cloth: '#f2c230', clothDark: '#c89a1a', boots: '#f2f2f2', height: 1.48 },
  crush: { hat: 'long', hatBack: true, hairColor: '#e8b850', cloth: '#e87ab0', clothDark: '#b85a88', boots: '#f2f2f2', height: 1.45 },
  teacher: { hat: 'hair', hairColor: '#8a8a8a', cloth: '#5a6a8a', clothDark: '#3a4a6a', glasses: true, boots: '#2a2a2a', height: 1.76, bodyW: 200 },
  k1: KID('#4a9ae8', '#2a1a10'), k2: KID('#4ac08a', '#c8902a', { hat: 'long', hatBack: true }), k3: KID('#9a6ae8', '#1a1a1a'),
  k4: KID('#f29a3a', '#6a3a1a', { hat: 'long', hatBack: true }), k5: KID('#e8e8f0', '#2a1a10'),
};
const HX = 0, CX = 100, FX = 200, BX = 300;
// HOME
const YOU_M = [HX - .35, -1.0], MOM = [HX + 1.45, -1.35], DOG = [HX + .45, -.25];
// HALL
const WALL_C = -2.2, DOOR = CX + 2.6, YOU_C = [CX + 1.15, -.45], FRIEND_C = [CX + .3, -.75], TEACH = [DOOR, -1.6];
const HOOKKIDS = [['k1', CX - .8, -1.6, 87], ['k2', CX + .8, -1.65, 3], ['k4', CX + 1.45, -.95, 64], ['k5', CX - 1.45, -.95, 100], ['k3', CX - .1, -2.0, 41]];
// CAFE
const WALL_F = -2.97, YOU_F = [FX - .55, -1.0], CRUSH_F = [FX + .5, -1.0], FRIEND_F = [FX + 1.55, -2.35];
// BATH
const MZ = -1.6, MW = .95, MH0 = .82, MH1 = 2.15, YOU_B = [BX, -.55], REF_B = [BX, MZ - (-.55 - MZ)];

// ---------------------------------------------------------------- the numbers: [t, value] keys, counting between keys
let NUMS = {};
function numAt(name, t) {
  const ks = NUMS[name]; if (!ks || t < ks[0][0]) return null;
  let i = 0; while (i + 1 < ks.length && t >= ks[i + 1][0]) i++;
  const [t0, v0, dur = .45] = ks[i], prev = i > 0 ? ks[i - 1][1] : 0;
  const v = dur === 0 ? v0 : Math.round(lerp(prev, v0, S(lin(t, t0, t0 + dur))));
  const since = t - t0, pop = since < .35 ? 1 + .35 * Math.sin(since / .35 * Math.PI) : 1;
  return { v, a: Math.min(1, (t - ks[0][0]) * 5), pop };
}
const numCol = (v, special) => special === 'gold' ? '#ffd23a' : v >= 90 ? '#4af07a' : v >= 35 ? '#ffd23a' : v > 0 ? '#ff5a5a' : '#d8d8e8';

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 50, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 50, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
function cameraPath() {
  const k = [
    // hook: you in the school corridor, every kid around you has a number
    K(0, [CX + .1, 1.5, 2.2], [CX, 1.45, -1.0], 54, { creep: .03 }),
    K(T(9), [CX + .1, 1.55, 3.4], [CX, 1.35, -.9], 58, { dur: T(9) - .3 }),
    K(T(15) - .3, [CX + .15, 1.6, 3.7], [CX, 1.4, -.9], 58, { dur: T(15) - T(9) - .6 }),
    // you wake up: home, stretching
    W_(T(15) - .05, [HX - .2, 1.35, 1.25], [YOU_M[0], 1.2, YOU_M[1]], 48, { creep: .05 }),
    // mom: 100
    K(T(18) + .5, [HX + .95, 1.45, .75], [MOM[0], 1.5, MOM[1]], 48, { dur: .8 }),
    K(T(23) - .2, [HX + .9, 1.45, .55], [MOM[0], 1.5, MOM[1]], 46, { dur: T(23) - T(18) - 1.2 }),
    // the dog: 112
    K(T(24) + .4, [DOG[0] + .1, .85, DOG[1] + 2.2], [DOG[0], .62, DOG[1]], 50, { dur: .8 }),
    K(T(33) - .2, [DOG[0] + .05, .8, DOG[1] + 1.95], [DOG[0], .62, DOG[1]], 48, { dur: T(33) - T(25) - .5 }),
    // only you can see them: the room, mom does not notice
    K(T(34) + .3, [HX + .55, 1.55, 3.1], [HX + .45, 1.15, -1.0], 62, { dur: 1.0 }),
    // easy.
    W_(T(41) - .05, [YOU_M[0] + .1, 1.2, YOU_M[1] + 1.9], [YOU_M[0], 1.18, YOU_M[1]], 44, { creep: .08 }),
    // school: you walk the corridor reading everyone
    W_(T(42) - .05, [CX - 2.35, 1.45, 2.4], [CX - 2.55, 1.25, -.4], 54, { creep: .02 }),
    K(T(49) - .1, [CX + 1.0, 1.45, 2.4], [CX + 1.0, 1.25, -.4], 54, { dur: T(49) - T(43) }),
    // the teacher: 40
    K(T(50) + .3, [CX + 1.9, 1.55, 1.0], [TEACH[0], 1.6, TEACH[1]], 48, { dur: .8 }),
    // the best friend: 98
    K(T(54) + .3, [CX + .8, 1.4, 1.65], [CX + .75, 1.3, -.6], 52, { dur: .8 }),
    // your crush walks past: 12
    K(T(61), [CX + 1.7, 1.5, 1.7], [CX + 2.45, 1.4, -1.3], 50, { dur: 1.0 }),
    W_(T(64) - .05, [YOU_C[0] + .1, 1.2, YOU_C[1] + 1.9], [YOU_C[0], 1.18, YOU_C[1]], 44, { creep: .1 }),
    // you hold the door: 14
    W_(T(74) - .05, [CX + 1.75, 1.5, 1.95], [DOOR - .05, 1.3, -1.5], 54, { creep: .04 }),
    // lunch: share your lunch (20), her joke (19)
    W_(T(79) - .05, [FX, 1.5, 2.4], [FX, 1.3, -1.0], 54, { creep: .03 }),
    K(T(92) - .1, [FX + .2, 1.45, 1.6], [FX + .15, 1.35, -1.0], 52, { dur: T(92) - T(84) }),
    // she smiles: 30 40 50
    W_(T(93) - .05, [CRUSH_F[0] + .05, 1.45, CRUSH_F[1] + 2.55], [CRUSH_F[0], 1.52, CRUSH_F[1]], 46, { creep: .05 }),
    // behind her... your best friend is dropping
    K(T(104), [FX + .95, 1.5, .55], [FRIEND_F[0], 1.25, FRIEND_F[1]], 46, { dur: 1.3 }),
    K(T(112) - .2, [FX + 1.1, 1.45, .2], [FRIEND_F[0], 1.25, FRIEND_F[1]], 44, { dur: T(112) - T(105) }),
    // because you haven't even said hi
    W_(T(112) - .05, [YOU_F[0] - .1, 1.2, YOU_F[1] + 1.9], [YOU_F[0], 1.18, YOU_F[1]], 44, { creep: .08 }),
    // that night: the mirror, over your shoulder
    W_(T(121) - .05, [BX + .95, 1.6, 1.5], [BX - .15, 1.35, MZ], 46, { creep: .05 }),
    K(T(133) - .15, [BX + .8, 1.55, 1.05], [BX - .1, 1.35, MZ], 44, { dur: T(133) - T(122) - .3 }),
    // zero.
    W_(T(133) + .05, [BX + .03, 1.45, -.05], [REF_B[0], 1.58, REF_B[1]], 46, { creep: .04 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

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
// one glowing number (with a small heart) on a transparent canvas
function numCanvas(v, col) {
  const [c, g] = cv(320, 192); const txt = String(v), fs = txt.length > 2 ? 104 : 124;
  g.font = `900 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(txt).width, x0 = 160 + 22;
  g.shadowColor = col; g.shadowBlur = 26; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#140c22'; g.strokeText(txt, x0, 100); g.fillStyle = col; g.fillText(txt, x0, 100);
  g.shadowBlur = 0; g.fillText(txt, x0, 100);
  // the heart left of the digits
  const hx = x0 - w / 2 - 34, hy = 96, r = 15; g.fillStyle = col; g.strokeStyle = '#140c22'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(hx, hy + r * 1.5); g.bezierCurveTo(hx - r * 2.2, hy, hx - r * 1.1, hy - r * 1.6, hx, hy - r * .6); g.bezierCurveTo(hx + r * 1.1, hy - r * 1.6, hx + r * 2.2, hy, hx, hy + r * 1.5); g.closePath(); g.stroke(); g.fill();
  return c;
}
const NUMTEX = new Map();
function numTex(v, col) { const k = v + col; if (!NUMTEX.has(k)) { const t = new THREE.CanvasTexture(numCanvas(v, col)); t.colorSpace = THREE.SRGBColorSpace; NUMTEX.set(k, t); } return NUMTEX.get(k); }
function newNumSprite(scene) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, .3), new THREE.MeshBasicMaterial({ map: numTex(0, '#ffffff'), color: HDR(1.25, 1.25, 1.25), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.layers.set(1); m.userData.noShadow = true; m.renderOrder = 5; scene.add(m); return m;
}
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
const room = (g, x, w, d, h, wallZ, wallM, floorM, ceilM, sideM) => {
  plane(w, d, floorM, x, 0, wallZ + d / 2, g, { rx: -Math.PI / 2 });
  plane(w, h, wallM, x, h / 2, wallZ, g);
  for (const s of [-1, 1]) plane(d, h, sideM || wallM, x + s * w / 2, h / 2, wallZ + d / 2, g, { ry: -s * Math.PI / 2 });
  plane(w, d, ceilM, x, h, wallZ + d / 2, g, { rx: Math.PI / 2 });
};

// ---------------------------------------------------------------- HOME (x 0): a sunny bedroom
function buildHome(scene) {
  const { g, L } = newSet(scene, 'home'), x = HX, wz = -2.5;
  room(g, x, 7, 7, 2.7, wz, flat('#f4d8b0'), painted(woodTex([4, 4])), flat('#fbf6ee'), flat('#eccca0'));
  // the bed against the back wall (left), a pillow and a rumpled blanket
  box(1.1, .32, 2.0, flat('#8a5a3a'), x - 2.1, .16, wz + 1.05, g); box(1.06, .14, 1.96, flat('#ffffff'), x - 2.1, .39, wz + 1.05, g);
  box(1.08, .1, 1.3, flat('#4a8ae8'), x - 2.1, .5, wz + 1.35, g); box(.7, .12, .35, flat('#f4f4ff'), x - 2.1, .52, wz + .3, g);
  box(1.2, .9, .08, flat('#8a5a3a'), x - 2.1, .45, wz + .04, g);
  // the window with the morning outside, curtains
  const win = plane(1.3, 1.1, new THREE.MeshBasicMaterial({ map: sunView(), color: HDR(1.25, 1.25, 1.25) }), x + .35, 1.55, wz + .01, g); win.userData.noShadow = true;
  for (const [w, h, px, py] of [[1.42, .07, x + .35, 2.1], [1.42, .07, x + .35, 1.0], [.07, 1.1, x - .32, 1.55], [.07, 1.1, x + 1.02, 1.55], [.05, 1.1, x + .35, 1.55]]) box(w, h, .06, flat('#ffffff'), px, py, wz + .03, g);
  for (const s of [-1, 1]) box(.32, 1.4, .04, flat('#f27a5a'), x + .35 + s * .82, 1.5, wz + .06, g);
  // a poster, a shelf with a trophy, a rug, a desk
  const pos = canvasPlane(.6, .8, 300, (c, w, h) => { c.fillStyle = '#2a2a54'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(w / 2, h * .4, w * .28, 0, 6.29); c.fill(); c.fillStyle = '#fff'; c.font = `900 ${h * .1}px ${FONT}`; c.textAlign = 'center'; c.fillText('SPACE', w / 2, h * .85); }, { alpha: false });
  pos.position.set(x - 1.0, 1.75, wz + .01); g.add(pos);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.0, 32), flat('#e8a03a')); rug.rotation.x = -Math.PI / 2; rug.position.set(x + .1, .006, -.6); rug.scale.set(1.5, 1, 1); g.add(rug);
  box(1.1, .05, .55, flat('#ffffff'), x + 2.6, .74, wz + .35, g); for (const s of [-1, 1]) box(.05, .72, .5, flat('#c8c8d0'), x + 2.6 + s * .5, .36, wz + .35, g);
  // the door on the right wall (mom stands in front of it)
  box(.06, 2.05, .95, flat('#ffffff'), x + 3.47, 1.03, -1.35, g); box(.04, 1.95, .85, flat('#d8b080'), x + 3.45, 1.0, -1.35, g);
  // the dog's bowl
  cyl(.13, .1, .07, flat('#e83a3a'), DOG[0] + .6, .035, DOG[1] - .4, g, 20);
  L.add(pointKey('#fff4e0', 5, [x + .3, 2.4, .8], { far: 10 }), new THREE.HemisphereLight('#fff8ee', '#c8b090', 1.55));
  const sun = new THREE.DirectionalLight('#fff0c8', 1.0); sun.position.set(x + 2, 5, -6); sun.target.position.set(x, 0, -.5); L.add(sun, sun.target);
  shadows(g);
}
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
  const ban = canvasPlane(2.4, .45, 700, (c, w, h) => { c.fillStyle = '#ffd23a'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8503a'; c.font = `900 ${h * .5}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BE KIND ♥', w / 2, h * .55); }, { alpha: false });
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
// ---------------------------------------------------------------- BATH (x 300): night bathroom with the mirror
function buildBath(scene) {
  const { g, L } = newSet(scene, 'bath'), x = BX, CH = 2.7;
  const tiles = (w, h) => painted(tileTex('#a8c8e0', '#98b8d4', Math.round(w * 3)));
  plane(5, 5, painted(tileTex('#e8e8f0', '#c8c8d8', 8)), x, 0, MZ + 2.5, g, { rx: -Math.PI / 2 });
  for (const s of [-1, 1]) plane(5, CH, tiles(5, CH), x + s * 2.5, CH / 2, MZ + 2.5, g, { ry: -s * Math.PI / 2 });
  plane(5, 5, flat('#c8d0e0'), x, CH, MZ + 2.5, g, { rx: Math.PI / 2 });
  // the back wall with the mirror's opening
  const wm = tiles(2, CH), wl = x - MW / 2, wr = x + MW / 2;
  box(wl - (x - 2.5), CH, .06, wm, (x - 2.5 + wl) / 2, CH / 2, MZ, g); box(x + 2.5 - wr, CH, .06, wm, (wr + x + 2.5) / 2, CH / 2, MZ, g);
  box(MW, MH0, .06, wm, x, MH0 / 2, MZ, g); box(MW, CH - MH1, .06, wm, x, (MH1 + CH) / 2, MZ, g);
  for (const [w, h, px, py] of [[MW + .12, .06, x, MH1 + .03], [MW + .12, .06, x, MH0 - .03], [.06, MH1 - MH0, wl - .03, (MH0 + MH1) / 2], [.06, MH1 - MH0, wr + .03, (MH0 + MH1) / 2]]) box(w, h, .08, flat('#e8eef4'), px, py, MZ + .01, g);
  // the sink under the mirror
  box(.9, .78, .45, flat('#5a7ab8'), x, .39, MZ + .26, g); box(.95, .05, .5, flat('#f4f6fa'), x, .8, MZ + .26, g);
  cyl(.2, .15, .08, flat('#ffffff'), x, .86, MZ + .3, g, 24); cyl(.02, .02, .16, flat('#c8ccd8'), x, .9, MZ + .08, g, 10);
  box(.08, .14, .06, flat('#e88aa8'), x + .35, .9, MZ + .14, g);
  // a little window high on the right wall: night
  const nw = plane(.6, .5, new THREE.MeshBasicMaterial({ map: nightView(), color: HDR(1, 1, 1) }), x + 2.47, 2.0, -.2, g, { ry: -Math.PI / 2 }); nw.userData.noShadow = true;
  // the mirror room behind the wall: the same room, reflected (a bit colder)
  const mt = painted(tileTex('#98b8d0', '#88a8c4', 6));
  plane(2.6, CH, mt, x, CH / 2, MZ - 2.6, g); for (const s of [-1, 1]) plane(2.6, CH, mt, x + s * 1.3, CH / 2, MZ - 1.3, g, { ry: -s * Math.PI / 2 });
  plane(2.6, 2.6, painted(tileTex('#d8d8e4', '#b8b8cc', 4)), x, 0, MZ - 1.3, g, { rx: -Math.PI / 2 }); plane(2.6, 2.6, flat('#b8c0d4'), x, CH, MZ - 1.3, g, { rx: Math.PI / 2 });
  box(.8, 2.0, .04, flat('#e8e0d0'), x - .5, 1.0, MZ - 2.57, g);
  // a vanity light over the mirror
  const bar = box(.7, .06, .08, emis(1.3, 1.15, .9), x, MH1 + .16, MZ + .06, g); bar.userData.noShadow = true;
  L.add(pointKey('#ffe8c8', 3.2, [x, 2.25, MZ + .7], { far: 8 }), new THREE.HemisphereLight('#8a9ae8', '#3a3a5a', 1.25));
  const ml = new THREE.PointLight('#c8d8ff', 2.4, 5, 1.2); ml.position.set(x, 2.2, MZ - 1.0); L.add(ml);
  shadows(g);
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.8) * FPS) / FPS;
  NUMS = {
    mom: [[T(18) + .1, 100, .9]],
    dog: [[T(24) + .1, 112, 1.6]],
    teacher: [[T(50) + .1, 40, .6]],
    friend: [[T(54) + .1, 98, .7], [T(109), 90], [T(110), 70], [T(111), 40]],
    crush: [[T(62) + .2, 12, .5], [T(78), 14], [T(83), 20], [T(92), 19], [T(98), 30], [T(99), 40], [T(100), 50]],
    refl: [[T(133) - .05, 0, 0]],
  };
  for (const [i, [n, , , v]] of HOOKKIDS.entries()) NUMS[n] = [[-.2 + i * .16, v, .45]];
  const { scene } = ctx;
  scene.background = new THREE.Color('#8ac8f4');
  buildHome(scene); buildHall(scene); buildCafe(scene); buildBath(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.dog = wolf(.95, { fur: '#d0904e', back: '#8a5a2a', belly: '#f6e4c4' }); scene.add(dyn.dog);
  dyn.nums = {}; for (const n of [...Object.keys(LOOK), 'dog']) dyn.nums[n] = newNumSprite(scene);
  dyn.cam = cameraPath();
  dyn.cam.kick(.05, .25); for (const n of ['mom', 'dog', 'teacher', 'friend', 'crush']) for (const [kt] of NUMS[n]) dyn.cam.kick(kt + .05, .18);
  dyn.cam.kick(T(64), .3); dyn.cam.kick(T(133), .4);

  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['fun', 0], ['tense', T(101)], ['boy', T(121)], ['end', T(134)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'sting', { g: .7 }); for (let i = 0; i < 5; i++) cue(.05 + i * .22, 'pop', { g: .5 });
  cue(0, 'chatter', { dur: T(15), g: .5 });
  cue(T(15), 'birds', { dur: T(42) - T(15) }); cue(T(16), 'cloth', { g: .5 });
  for (const n of ['mom', 'dog', 'teacher', 'friend']) cue(NUMS[n][0][0], 'sparkle', { g: .6 });
  cue(T(24) + .2, 'paws', { dur: 1.2, g: .5 }); cue(T(28), 'ding'); cue(T(41) + .05, 'ding', { g: .7 });
  cue(T(42), 'chatter', { dur: T(74) - T(42), g: .45 }); cue(T(42), 'steps', { dur: T(49) - T(42), g: .5 });
  for (const n of ['k1', 'k2', 'k4', 'k5', 'k3']) cue(walkRead(n), 'pop', { g: .35 });
  cue(T(57), 'ding', { g: .6 }); cue(T(59), 'steps', { dur: 3, g: .45 }); cue(T(62) + .2, 'bonk', { g: .5 }); cue(T(64), 'sting', { g: .6 });
  cue(T(74) + .2, 'creak', { g: .6 });
  for (const [kt, v] of NUMS.crush.slice(1)) cue(kt, v > 19 || v === 14 ? 'pop' : 'bonk', { g: .7 });
  cue(T(79), 'chatter', { dur: T(101) - T(79), g: .4 }); cue(T(80), 'paper', { g: .5 }); cue(T(86), 'laugh', { g: .4 }); cue(T(98), 'sparkle'); cue(T(100) + .1, 'chime');
  cue(T(101), 'drone', { dur: 6 }); for (const kt of [T(109), T(110), T(111)]) cue(kt, 'thud', { g: .6 });
  cue(T(112), 'heart', { dur: T(121) - T(112) });
  cue(T(121), 'hum', { dur: T(133) - T(121), g: .4 }); cue(T(127), 'drip', { g: .5 }); cue(T(133) - .05, 'sting', { g: .8 }); cue(T(133), 'heart', { dur: 3 });
  cue(T(134) + .3, 'click'); cue(TE(143) + .2, 'click');
}
// the moment you pass a kid in the corridor (your x reaches theirs)
const WALKX = t => lerp(CX - 2.6, YOU_C[0], ramp(t, T(42) + .2, T(49) + .2));
function walkRead(n) { const kx = HOOKKIDS.find(h => h[0] === n)[1]; let t = T(42); while (t < T(49) && WALKX(t) < kx - .2) t += 1 / 30; return t; }

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .2; }
const whereIs = x => x < 50 ? 'home' : x < 150 ? 'hall' : x < 250 ? 'cafe' : 'bath';
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) s.g.visible = s.L.visible = n === where;
  for (const c of Object.values(cast)) c.hide();
  for (const m of Object.values(dyn.nums)) m.visible = false;
  dyn.dog.visible = false;
  let look = { focus: 4, coc: 1.6, range: 2.0, sat: 1.16, lift: [.03, .03, .04], bloom: .7, vignette: .24, tint: [1.02, 1.0, .98] };
  const seedOf = n => n.length * 1.7 + n.charCodeAt(0) * .13 + n.charCodeAt(n.length - 1) * .07;
  // the number over a head (design y above the hair), billboarded to the camera
  const showNum = (name, wpos, scale = 1, key = name, tt = t) => { const nv = numAt(key, tt); if (!nv) return; const m = dyn.nums[name];
    m.visible = true; m.position.copy(wpos); m.position.y += .02 * Math.sin(t * 2.2 + seedOf(name)); m.quaternion.copy(cam.quaternion);
    m.material.map = numTex(nv.v, numCol(nv.v, key === 'dog' ? 'gold' : null)); m.material.opacity = nv.a; m.scale.setScalar(1.2 * scale * nv.pop * Math.max(.05, nv.a)); };
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name];
    if (name !== 'you' && Math.hypot(cam.position.x - x, cam.position.z - z) < .9) return c;
    c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1, o.pitch || 0);
    const sd = seedOf(name), parts = [talkBody(t, p.mouth || 0, sd)];
    if (o.walk) parts.push(walk(t, o.walk === true ? 1.7 : o.walk, sd));
    for (const r of (o.react || [])) parts.push(react(t, r[0], r[1], r[2] || 1));
    const q = alive(t, sd, p, ...parts); c.draw({ lit: -1, ...q });
    if (o.num !== false && name !== 'you') showNum(name, c.toWorld(0, -150 + (q.bob || 0), .05), 1, name, o.numT ?? t);
    return c; };
  const bl = seed => blinkAt(t, seed);
  const focusOn = (x, y, z, coc = 1.6, range = 1.6) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const talk = (a, b, sp = 11) => t > a && t < b ? Math.max(0, Math.sin(t * sp)) * .7 : 0;

  // ================================================================ HOME
  if (where === 'home') {
    // you: wake up stretching, then look around at the numbers
    const stretch = t < T(18);
    put('you', YOU_M[0], 0, YOU_M[1], { expr: stretch ? (t < T(17) ? 'laugh' : 'surprised') : t > T(41) - .1 ? 'smug' : t > T(21) ? 'smile' : 'surprised', look: stretch ? 0 : t > T(23) && t < T(33) ? .35 : t > T(33) && t < T(41) ? .55 : .5,
      lookY: t > T(23) && t < T(33) ? -.4 : 0, blink: stretch && t < T(17) ? 1 : bl(2), armR: stretch ? [172, 175] : undefined, armL: stretch ? [172, 175] : undefined, lid: t > T(41) - .1 ? .4 : 0 },
      { react: [[T(15), 'pop', 1], [T(18) + .2, 'shock', .8], [T(24) + .3, 'laugh', 1.2], [T(41), 'nod', 1]] });
    // mom in the doorway with a mug; she never notices anything
    put('mom', MOM[0], 0, MOM[1], { expr: 'smile', look: -.5, blink: bl(5), propR: 'mug', armR: [70, 90], mouth: talk(T(18) - .3, T(18) + .6) }, { react: [[T(19), 'nod', 1]] });
    // the dog: wags, hops at 112
    { const hop = t > T(24) && t < T(29) ? Math.abs(Math.sin((t - T(24)) * 9)) * .06 : 0; const m = dyn.dog, h = m.geometry.parameters.height;
      m.position.set(DOG[0], h / 2 + hop, DOG[1]); m.rotation.set(0, Math.atan2(cam.position.x - DOG[0], cam.position.z - DOG[1]), 0); m.scale.set(-1, 1, 1); m.visible = true;
      m.set('stand', t > T(24) && t < T(29) ? (t * 2) % 1 : 0, bl(7) > .5 ? 1 : 0, t > T(24) ? 1 : 0);
      showNum('dog', V(DOG[0] - .15, h + .32 + hop, DOG[1]), 1.1); }
    focusOn(YOU_M[0], 1.2, YOU_M[1], 1.0, 4);
    if (t > T(18) && t < T(23)) focusOn(MOM[0], 1.5, MOM[1], 1.0, 3);
    if (t > T(23) && t < T(34)) focusOn(DOG[0], .5, DOG[1], 1.2, 1.5);
  }
  // ================================================================ HALL
  else if (where === 'hall') {
    const hook = t < T(15);
    dyn.door.rotation.y = 1.35 * ramp(t, T(74) + .1, T(76));
    // the kids: in the hook around you; later along the lockers, their numbers pop as you pass
    for (const [i, [n, kx, kz]] of HOOKKIDS.entries()) { const read = hook ? 0 : walkRead(n);
      if (!hook && t > T(48) && (n === 'k2' || n === 'k4')) continue;
      if (!hook && t > T(58) && Math.hypot(cam.position.x - kx, cam.position.z - kz) < 2.6) continue;
      put(n, kx, 0, kz, { expr: ['smile', 'smug', 'talk', 'smile', 'neutral'][i], look: (CX - kx) * .25, blink: bl(10 + i), mouth: hook ? 0 : talk(T(42), T(74), 9 + i) * .5 },
        { num: hook || t > read, numT: hook ? t : NUMS[n][0][0] + (t - read), react: [[hook ? NUMS[n][0][0] : read, 'pop', .8]] }); }
    // you
    let yp = hook ? [CX, -.6] : t < T(74) ? [WALKX(t), lerp(.15, YOU_C[1], ramp(t, T(48), T(50)))] : [lerp(YOU_C[0], DOOR + .5, ramp(t, T(74) - .25, T(74) + .1)), lerp(YOU_C[1], -1.1, ramp(t, T(74) - .25, T(74) + .1))];
    const walking = !hook && t > T(42) + .2 && t < T(49) + .2, doorHold = t > T(74);
    const crushT = t > T(58) && t < T(74);
    put('you', yp[0], 0, yp[1], {
      expr: hook ? (t < 1.2 ? 'surprised' : 'grin') : t > T(64) - .1 && t < T(65) ? 'surprised' : t > T(64) && t < T(74) ? (t < T(65) + .8 ? 'worried' : 'focused') : doorHold ? 'smile' : t > T(56) && t < T(58) ? 'laugh' : 'smile',
      look: hook ? Math.sin(t * 1.6) * .7 : crushT ? .6 : t > T(49) && t < T(53) ? .7 : t > T(53) && t < T(58) ? -.6 : doorHold ? -.6 : .3,
      blink: t > T(64) - .1 && t < T(65) + .5 ? 0 : bl(2), sweat: t > T(64) && t < T(74) ? 1 : 0,
      armL: doorHold ? [95, 80] : undefined, armR: t > T(55) + .4 && t < T(57) + .3 ? [168, 40] : t > T(65) && t < T(73) ? [150, 160] : undefined, mouth: hook ? .2 : 0 },
      { walk: walking, react: [[0, 'shock', .9], [T(42), 'pop', .6], [T(52), 'nod', 1], [T(56) + .1, 'laugh', 1.2], [T(62) + .3, 'shock', 1], [T(64), 'shake', 1.4], [T(78), 'pop', .8]] });
    if (!hook && t < T(58)) {
      // the teacher at the classroom door
      if (t > T(48)) put('teacher', TEACH[0], 0, TEACH[1], { expr: 'neutral', look: -.6, blink: bl(4), propR: 'book', armR: [80, 90] }, { react: [[T(51), 'nod', 1]] });
      // the best friend: a high five
      if (t > T(46)) put('friend', FRIEND_C[0], 0, FRIEND_C[1], { expr: t > T(55) ? 'laugh' : 'grin', look: .6, blink: bl(6), armL: t > T(55) + .4 && t < T(57) + .3 ? [168, 40] : undefined }, { react: [[T(54) + .2, 'pop', 1], [T(56) + .1, 'laugh', 1.2]] });
    }
    // your crush walks past along the lockers, then walks to the door you hold
    if (t > T(58) - .2) { let cx, cz, w = true;
      if (t < T(74)) { const k = lin(t, T(58), T(74)); cx = lerp(CX + 3.2, CX + .2, k); cz = -1.35; }
      else { const k = ramp(t, T(74) + .2, T(78) + .6); cx = lerp(DOOR - .75, DOOR, k); cz = lerp(-.9, -2.05, k); w = k < 1; }
      if (!(t > T(78) + .9) && !(t > T(64) - .05 && t < T(74) - .1)) put('crush', cx, 0, cz, { expr: t > T(78) ? 'smile' : 'neutral', look: t < T(74) ? -.5 : .4, blink: bl(8), propL: t < T(74) ? 'book' : undefined, armL: t < T(74) ? [80, 90] : undefined }, { walk: w, react: [[T(78), 'pop', .8]] }); }
    focusOn(yp[0], 1.2, yp[1], 1.0, 4);
    if (t > T(49) && t < T(53)) focusOn(TEACH[0], 1.6, TEACH[1], 1.0, 3);
    if (t > T(60) && t < T(64)) focusOn(CX + 2.4, 1.4, -1.35, 1.0, 3);
  }
  // ================================================================ CAFE
  else if (where === 'cafe') {
    const share = t > T(80) && t < T(84), joke = t > T(84) && t < T(92), smile = t > T(93);
    put('you', YOU_F[0], 0, YOU_F[1], { expr: t > T(112) ? 'worried' : joke && t > T(85) ? 'laugh' : smile && t < T(101) ? 'grin' : t > T(101) ? 'surprised' : 'smile', look: t > T(101) && t < T(112) ? .7 : .55,
      blink: joke && t > T(85) ? 1 : bl(2), propR: share && t < T(82) ? 'pizza' : undefined, armR: share ? [100, 60] : undefined, sweat: t > T(91) && t < T(93) ? 1 : 0, lid: t > T(112) ? .2 : 0 },
      { react: [[T(80), 'pop', .6], [T(85) + .1, 'laugh', 2.2], [T(92) + .1, 'shock', .8], [T(98), 'pop', .7], [T(112) + .2, 'slump', 2]] });
    put('crush', CRUSH_F[0], 0, CRUSH_F[1], { expr: smile ? 'smile' : joke ? 'talk' : 'smile', look: -.55, blink: bl(8), mouth: talk(T(84), T(88), 12), propL: t > T(82) ? 'pizza' : undefined, armL: t > T(82) && t < T(93) ? [90, 70] : undefined },
      { react: [[T(83), 'pop', .8], [T(93), 'pop', 1], [T(99), 'nod', 1]] });
    // the best friend at the back table, alone; his number drops
    put('friend', FRIEND_F[0], 0, FRIEND_F[1], { expr: t > T(108) ? 'worried' : 'smile', look: t > T(108) ? -.2 : -.7, lookY: t > T(110) ? .5 : 0, blink: bl(6), armR: t < T(105) ? [150, 40] : undefined },
      { react: t > T(109) ? [[T(109), 'slump', 3]] : [] });
    if (t > T(101) && t < T(112)) focusOn(FRIEND_F[0], 1.3, FRIEND_F[1], 1.2, 2.0); else focusOn(lerp(YOU_F[0], CRUSH_F[0], .5), 1.2, -1.0, 1.0, 2.5);
    if (t > T(108)) { look.sat = 1.0; look.tint = [.98, .98, 1.04]; }
  }
  // ================================================================ BATH
  else {
    const zero = t > T(133) - .05;
    const ex = zero ? 'surprised' : 'worried';
    // you, back to the camera, in front of the mirror
    const me = put('you', YOU_B[0], 0, YOU_B[1], { back: true, blink: bl(2) }, { react: [[T(133), 'shock', 1]] });
    if (cam.position.z < YOU_B[1] + .7) me.hide();
    // the reflection: flipped, behind the wall, facing the camera
    const r = cast.refl; r.show(); stand(r, REF_B[0], 0, REF_B[1], cam, [.92, .95, 1.02]);
    const q = alive(t, 3.3, { flip: true, lit: -1, expr: ex, look: 0, lookY: 0, blink: zero ? 0 : bl(2), sweat: zero ? 1 : 0, mouth: zero ? .15 : 0 }, react(t, T(133), 'shock', 1));
    r.draw(q); showNum('refl', r.toWorld(0, -150 + (q.bob || 0), .05), 1.1);
    focusOn(REF_B[0], 1.3, REF_B[1], .8, 2.5);
    look.tint = zero ? [.96, .96, 1.08] : [.96, .98, 1.08]; look.sat = 1.0; look.vignette = .42; look.lift = [.02, .02, .05];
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
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.4 - .4 * Math.min(1, k * 5), a: Math.min(1, k * 12, (1 - k) * 4) }; };
  const win = (a, b, fi = 6, fo = 5) => Math.min(1, (t - a) * fi, (b - t) * fo);
  // the title from frame 0 (small, at the top, off the faces)
  if (t < T(15) - .1) { const a = Math.min(1, (T(15) - .1 - t) * 5);
    txt('WHAT IF YOU COULD SEE', Wd * .5, H * .135, 62, '#ffffff', a); txt('HOW MUCH THEY LIKE YOU?', Wd * .5, H * .185, 62, '#ff7ab8', a); }
  if (t > T(33) && t < T(41)) txt('ONLY YOU CAN SEE 👀', Wd * .5, H * .3, 64, '#ffffff', win(T(33), T(41)));
  { const p = pop(T(41) + .05, 1.0); if (p) txt('EASY.', Wd * .5, H * .3, 110 * p.sc, '#ffd23a', p.a, -.05); }
  if (t > T(64) && t < T(65) + .4) txt('😳', Wd * .73, H * .34, 120, '#fff', win(T(64), T(65) + .4));
  if (t > T(65) && t < T(74)) txt('HOW DO I MAKE IT GO UP?', Wd * .5, H * .29, 54, '#ffffff', win(T(65), T(74)));
  // deltas next to the crush's / friend's number
  for (const [kt, d, col] of [[T(78), '+2', '#4af07a'], [T(83), '+6', '#4af07a'], [T(92), '-1 😬', '#ff5a5a'], [T(98), '+10', '#4af07a'], [T(99), '+10', '#4af07a'], [T(100), '+10', '#4af07a'],
    [T(109), '-8', '#ff5a5a'], [T(110), '-20', '#ff5a5a'], [T(111), '-30', '#ff5a5a']]) { const p = pop(kt, .8); if (p) txt(d, Wd * .72, H * (.3 - (t - kt) * .06), 76 * p.sc, col, p.a, .06); }
  if (t > T(98) && t < T(101)) { for (let i = 0; i < 7; i++) { const k = ((t - T(98)) * .7 + i / 7) % 1; txt('💗', Wd * (.2 + (i * 37 % 60) / 100), H * (.62 - k * .4), 60, '#fff', Math.sin(k * Math.PI)); } }
  if (t > T(112) && t < T(121)) txt('NOT EVEN A "HI".', Wd * .5, H * .3, 62, '#ff8a8a', win(T(112), T(121)));
  // the counter (top right): whose number you are reading now
  const hud = [[T(18), 'MOM', 'mom'], [T(24), 'DOG', 'dog'], [T(50), 'TEACHER', 'teacher'], [T(54), 'BEST FRIEND', 'friend'], [T(62), 'CRUSH', 'crush'], [T(101), 'BEST FRIEND', 'friend'], [T(112), 'CRUSH', 'crush'], [T(121) - .2, null, null], [T(133) - .05, 'YOU', 'refl']];
  { let cur = null; for (const h of hud) if (t >= h[0]) cur = h;
    if (cur && cur[1] && t < T(134)) { const nv = numAt(cur[2], t); if (nv) { const w = 400 * s, x0 = Wd * .955 - w, y0 = H * .05, bump = nv.pop;
      g.save(); g.translate(x0 + w / 2, y0 + 44 * s); g.scale(bump, bump); g.fillStyle = 'rgba(18,12,32,.85)'; g.beginPath(); g.roundRect(-w / 2, -44 * s, w, 88 * s, 24 * s); g.fill();
      g.font = `900 ${28 * s}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.fillText('❤️ ' + cur[1], -w / 2 + 18 * s, 2 * s);
      g.textAlign = 'right'; g.fillStyle = numCol(nv.v, cur[2] === 'dog' ? 'gold' : null); g.font = `900 ${42 * s}px ${FONT}`; g.fillText(String(nv.v), w / 2 - 18 * s, 2 * s); g.restore(); } } }
  drawBadge(g, Wd, H, 'WHAT IF #19');
  drawCta(g, t, T(79) + .1, Wd, H, 'Follow, it gets worse', { y: .27 });
  // LIKE at ~70 %
  { const a0 = T(93) + .1, a1 = T(101) - .1, clk = a0 + 1.0; if (t > a0 && t < a1) {
    const k = Math.min(1, (t - a0) * 4, (a1 - t) * 5), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .14); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore();
    if (!clicked) { const cx = Wd * .5 + (1 - S(lin(t, a0, clk))) * 220 * s + 120 * s, cy = H * .14 + 60 * s; g.save(); g.globalAlpha = k; g.fillStyle = '#fff'; g.strokeStyle = '#120c20'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 70 * s); g.lineTo(cx + 18 * s, cy + 54 * s); g.lineTo(cx + 34 * s, cy + 84 * s); g.lineTo(cx + 46 * s, cy + 78 * s); g.lineTo(cx + 30 * s, cy + 48 * s); g.lineTo(cx + 52 * s, cy + 48 * s); g.closePath(); g.fill(); g.stroke(); g.restore(); } } }
  // the end: a two-sided comment balloon + a small SUBSCRIBE
  if (t > T(134)) { const k = Math.min(1, (t - T(134)) * 5), sc = 1 + .2 * Math.max(0, 1 - (t - T(134)) * 4), bob = Math.sin(t * 4) * 6 * s;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .17 + bob); g.scale(sc * s, sc * s);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-330, -95, 660, 170, 50); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-40, 72); g.lineTo(0, 130); g.lineTo(40, 72); g.closePath(); g.fill(); g.stroke(); g.fillRect(-36, 64, 72, 14);
    g.fillStyle = '#120c20'; g.font = `900 54px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COMMENT 👇', 0, -24);
    g.font = `800 36px ${FONT}`; g.fillStyle = '#e8508a'; g.fillText('SEE THEM  or  NEVER KNOW', 0, 32); g.restore();
    if (t > TE(143) + .2) { const k2 = Math.min(1, (t - TE(143) - .2) * 5), cl = t > TE(143) + .9, ps = cl ? 1 + .2 * Math.max(0, 1 - (t - TE(143) - .9) * 4) : 1;
      g.save(); g.globalAlpha = k2; g.translate(Wd * .5, H * .8); g.scale(ps * s, ps * s); g.fillStyle = cl ? '#5a5a66' : '#e8302a'; g.strokeStyle = '#120c20'; g.lineWidth = 8;
      g.beginPath(); g.roundRect(-170, -40, 340, 80, 40); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `900 38px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cl ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 3); g.restore(); } }
}
