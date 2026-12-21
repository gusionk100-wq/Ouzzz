// golge ("What If Your Shadow Started Moving on Its Own?") — What If #18, a vertical Short (~50 s), Format 2.0.
// Your shadow lives on the walls behind you and does what it wants; every time it helps you it grows (SHADOW counter).
// Four sets side by side, only the one the camera is in is visible, with its own lights:
//   CLASS (x 0)    sunny classroom: the shadow waves, slides to the board, steals the answers (A+), trips the bully (SPLAT)
//   YARD (x 100)   sunny schoolyard: you lounge on a bench, your 4 m shadow on the school wall does everything
//   CAFE (x 200)   the cafeteria: it stops copying you, turns around, smiles (white eyes + grin)
//   HOUSE (x 300)  evening living room: lights off (no shadow), flicker on: it fills the wall; through the window the whole
//                  street is full of standing shadows staring at the house; it leans over you and whispers
// The shadow = a second Toon with your look, tinted black, laid flat against a wall (not a billboard). Words by index T(i).
import * as THREE from 'three';
import { Toon, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow } from '/engine/src/fx.js';
import { drawBadge, drawCta } from '/engine/src/engage.js';
import { alive, talkBody, walk, run, react } from '/engine/src/alive.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey, skyDome } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'golge';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 50;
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
  you: L_YOU, sh: L_YOU,
  bully: { hat: 'cap', hatColor: '#2a2a34', hairColor: '#1a1a1a', cloth: '#6a6a74', clothDark: '#4a4a54', boots: '#1a1a1a', height: 1.78, bodyW: 220 },
  k1: KID('#4a9ae8', '#2a1a10'), k2: KID('#4ac08a', '#c8902a', { hat: 'long', hatBack: true }), k3: KID('#f2c230', '#1a1a1a'),
  k4: KID('#9a6ae8', '#6a3a1a', { hat: 'long', hatBack: true }), k5: KID('#e87ab0', '#2a1a10'),
  lady: { hat: 'bob', hatBack: true, hairColor: '#8a8a8a', cloth: '#f4f4f4', clothDark: '#c8c8c8', apron: true, glasses: true, height: 1.66 },
};
const CX = 0, YX = 100, FX = 200, HX = 300;
const YOU_C = [CX + .5, -1.7], BOARD = CX - 1.9, WALL_C = -3.47;
const YOU_Y = [YX - .4, -2.2], WALL_Y = -5.8;
const YOU_F = [FX - .3, -1.4], WALL_F = -2.97;
const YOU_H = [HX - .4, -1.15], WALL_H = -2.47, WIN = [HX + 1.55, 1.55];

// ---------------------------------------------------------------- the shadow's size (it grows each time it helps)
let GROW = [];
function shSize(t) { let s = 1.0; for (const [p, a, b] of GROW) if (t >= p) s = a + (b - a) * ramp(t, p, p + .55); return s; }
const shownM = t => { let m = 1.5; for (const [p, , , mm] of GROW) if (t >= p + .1) m = mm; return m; };

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 50, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 50, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
function cameraPath() {
  const k = [
    // hook: your face, the shadow on the wall behind you waving
    K(0, [CX + .85, 1.3, .55], [CX + .9, 1.3, -3.2], 50, { creep: .03 }),
    K(T(9) - .1, [CX + .5, 1.5, 2.6], [CX + .7, 1.3, -3.2], 54, { dur: T(9) - .5 }),
    K(T(21) - .2, [CX + .3, 1.55, 3.0], [CX + .6, 1.3, -3.2], 54, { dur: T(21) - T(9) - .5 }),
    // it slides to the board, steals the answers
    W_(T(23) - .05, [CX - .6, 1.6, 2.2], [CX - .9, 1.5, -3.4], 52, { creep: .04 }),
    K(T(34), [CX - .4, 1.55, 2.6], [CX - .2, 1.4, -3.4], 54, { dur: T(34) - T(29) }),
    // A plus: on your face
    W_(T(35) - .05, [YOU_C[0] + .15, 1.2, YOU_C[1] + 2.0], [YOU_C[0], 1.18, YOU_C[1]], 44, { creep: .08 }),
    // it trips the bully
    W_(T(41) - .05, [CX + 2.1, 2.45, 1.3], [CX + 1.0, .55, -2.7], 56, { creep: .03 }),
    // the yard: you lounge, it does everything
    W_(T(50) - .05, [YX + .2, 1.7, 3.4], [YX + .4, 2.0, -5.6], 60, { creep: .03 }),
    K(T(62), [YX - .1, 1.6, 2.4], [YX + .2, 1.6, -5.6], 58, { dur: T(62) - T(55) }),
    // the cafeteria: it stops copying you
    W_(T(63) - .05, [FX + .3, 1.55, 2.2], [FX + .6, 1.6, -3.0], 54, { creep: .04 }),
    // it turns around... and smiles
    W_(T(70) - .05, [FX + 1.0, 2.6, .4], [FX + 1.0, 2.7, -3.0], 46, { creep: .1 }),
    W_(T(75) - .05, [YOU_F[0] + .1, 1.2, YOU_F[1] + 1.9], [YOU_F[0], 1.18, YOU_F[1]], 44, { creep: .08 }),
    // you run home: no sun, no shadow
    W_(T(78) - .05, [HX + .2, 1.5, 2.8], [HX - .3, 1.2, -2.2], 56, { creep: .04 }),
    // the lights flicker on: it fills the wall
    W_(T(99) - .05, [HX + .1, 1.3, 2.3], [HX - .1, 1.6, -2.4], 62, { creep: .05 }),
    // it points at the window: the street full of shadows
    W_(T(105) - .05, [HX + 1.0, 1.5, 1.6], [WIN[0], 1.5, -2.5], 54),
    K(T(110) + .2, [WIN[0], 1.55, -1.7], [WIN[0], 1.3, -15], 56, { dur: 1.0 }),
    K(T(121), [WIN[0], 1.55, -2.05], [WIN[0], 1.25, -15], 50, { dur: T(121) - T(111) }),
    // it leans close and whispers
    W_(T(122) - .05, [YOU_H[0] + .7, 1.4, YOU_H[1] + 2.1], [YOU_H[0] + .1, 1.55, WALL_H], 52, { creep: .08 }),
    W_(T(131) - .05, [YOU_H[0] + .1, 1.2, YOU_H[1] + 1.9], [YOU_H[0], 1.2, YOU_H[1]], 44, { creep: .1 }),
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
function brickTex(rep) { const [c, g] = cv(256, 256); g.fillStyle = D('#e0a07a'); g.fillRect(0, 0, 256, 256); g.fillStyle = D('#c8845e');
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) g.fillRect(x * 64 + (y % 2) * 32, y * 32, 60, 28); return tx(c, rep); }
function grassTex() { const [c, g] = cv(512, 512); g.fillStyle = D('#7ac04a'); g.fillRect(0, 0, 512, 512); const R = rng(3);
  for (let i = 0; i < 2500; i++) { g.fillStyle = D(R() < .5 ? '#6ab03e' : '#8ad05a', .8); g.fillRect(R() * 512, R() * 512, 3, 3); } return tx(c, [30, 30]); }
function sunView() { const [c, g] = cv(512, 384); const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#6ab8f4'); gr.addColorStop(1, '#d8f0ff'); g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
  g.fillStyle = '#5aa84a'; g.fillRect(0, 290, 512, 94); g.fillStyle = '#4a9a3a'; for (const x of [60, 200, 380, 470]) { g.beginPath(); g.arc(x, 270, 50, 0, 6.29); g.fill(); } return tx(c); }
function drawBoard(g, w, h, wiped) { g.fillStyle = D('#2a5a3a'); g.fillRect(0, 0, w, h); g.strokeStyle = '#8a5a3a'; g.lineWidth = 22; g.strokeRect(0, 0, w, h);
  g.fillStyle = 'rgba(240,240,230,.92)'; g.font = `900 ${h * .17}px ${FONT}`; g.textAlign = 'center'; g.fillText('TEST TODAY', w / 2, h * .25);
  if (!wiped) { g.font = `800 ${h * .14}px Arial`; g.textAlign = 'left'; g.fillText('ANSWERS:', w * .08, h * .48); g.fillText('1. B   2. C   3. A', w * .08, h * .68); g.fillText('4. D   5. B', w * .08, h * .86); }
  else { g.fillStyle = 'rgba(240,240,230,.25)'; g.fillRect(w * .06, h * .38, w * .86, h * .52); } }
function shadowFolk(g, w, h, seed) { const R = rng(seed); g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(8,6,14,.94)';
  const cx = w / 2, hr = w * .26; g.beginPath(); g.ellipse(cx, hr * 1.1, hr, hr * 1.05, 0, 0, 6.29); g.fill();
  g.beginPath(); g.roundRect(cx - w * .2, hr * 2, w * .4, h * .42, w * .1); g.fill();
  g.fillRect(cx - w * .14, hr * 2 + h * .38, w * .08, h - (hr * 2 + h * .38)); g.fillRect(cx + w * .06, hr * 2 + h * .38, w * .08, h - (hr * 2 + h * .38));
  g.fillRect(cx - w * .3, hr * 2.2, w * .08, h * .35); g.fillRect(cx + w * .22, hr * 2.2, w * .08, h * .35);
  g.fillStyle = '#ffffff'; g.shadowColor = '#ffffff'; g.shadowBlur = 10; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * hr * .38, hr * 1.1, hr * .2, hr * .26, 0, 0, 6.29); g.fill(); } }
function eyesDraw(grin) { return (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.shadowColor = '#ffffff'; g.shadowBlur = 18;
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * w * .2, h * .3, w * .075, h * .14, 0, 0, 6.29); g.fill(); }
  if (grin) { g.beginPath(); g.moveTo(w * .2, h * .58); g.quadraticCurveTo(w * .5, h * 1.0, w * .8, h * .58); g.quadraticCurveTo(w * .5, h * .78, w * .2, h * .58); g.fill();
    g.fillStyle = '#0a0810'; g.shadowBlur = 0; for (let k = 1; k < 6; k++) g.fillRect(w * (.2 + k * .1) - 2, h * .6, 4, h * .14); } }; }
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
const room = (g, x, w, d, h, wallZ, wallM, floorM, ceilM, sideM) => {
  plane(w, d, floorM, x, 0, wallZ + d / 2, g, { rx: -Math.PI / 2 });
  plane(w, h, wallM, x, h / 2, wallZ, g);
  for (const s of [-1, 1]) plane(d, h, sideM || wallM, x + s * w / 2, h / 2, wallZ + d / 2, g, { ry: -s * Math.PI / 2 });
  plane(w, d, ceilM, x, h, wallZ + d / 2, g, { rx: Math.PI / 2 });
};

// ---------------------------------------------------------------- CLASS (x 0)
function buildClass(scene) {
  const { g, L } = newSet(scene, 'cls'), x = CX;
  room(g, x, 8, 8, 3.6, WALL_C - .03, flat('#f4ecd0'), painted(tileTex('#d8c8a8', '#c8b490', 8)), flat('#fbfbf6'), flat('#e8dcb8'));
  box(8, .9, .04, flat('#c8b488'), x, .45, WALL_C - .01, g);
  const bd = canvasPlane(2.4, 1.1, 700, (c, w, h) => drawBoard(c, w, h, false), { alpha: false }); bd.position.set(BOARD, 1.85, WALL_C + .01); g.add(bd);
  const bw = canvasPlane(2.4, 1.1, 700, (c, w, h) => drawBoard(c, w, h, true), { alpha: false }); bw.position.set(BOARD, 1.85, WALL_C + .012); g.add(bw); bw.visible = false; dyn.boardWiped = bw;
  const ck = cyl(.2, .2, .04, flat('#ffffff'), x + 2.6, 2.7, WALL_C, g, 24); ck.rotation.x = Math.PI / 2;
  for (const z of [-2.4, -.4]) { const w = plane(1.3, 1.5, new THREE.MeshBasicMaterial({ map: sunView(), color: HDR(1.2, 1.2, 1.2) }), x - 3.97, 1.9, z, g, { ry: Math.PI / 2 }); w.userData.noShadow = true; }
  // your desk, classmates' desks
  box(.8, .05, .5, flat('#d8a868'), YOU_C[0], .7, YOU_C[1] + .55, g); for (const s of [-1, 1]) box(.05, .68, .45, flat('#6a6a72'), YOU_C[0] + s * .36, .35, YOU_C[1] + .55, g);
  for (const [dx, dz] of [[-1.6, -.3], [1.9, -.3], [-1.6, 1.1], [1.9, 1.1]]) { box(.8, .05, .5, flat('#d8a868'), x + dx, .7, dz, g); for (const s of [-1, 1]) box(.05, .68, .45, flat('#6a6a72'), x + dx + s * .36, .35, dz, g); }
  // the pudding splat (shown after the fall)
  const sp = new THREE.Mesh(new THREE.CircleGeometry(.35, 20), flat('#7a4a22')); sp.rotation.x = -Math.PI / 2; sp.position.set(x + 1.05, .006, -2.55); sp.scale.set(1.4, .8, 1); g.add(sp); dyn.splat = sp;
  L.add(pointKey('#fffaf0', 6, [x + .5, 3.2, .8], { far: 12 }), new THREE.HemisphereLight('#fffaf0', '#c8c0a8', 1.5));
  const sun = new THREE.DirectionalLight('#fff0c8', 1.0); sun.position.set(x - 6, 5, 3); sun.target.position.set(x, 0, -2); L.add(sun, sun.target);
  shadows(g);
}
// ---------------------------------------------------------------- YARD (x 100)
function buildYard(scene) {
  const { g, L } = newSet(scene, 'yard'), x = YX;
  const sky = skyDome(80, [[0, '#3a8ae8'], [.55, '#7ac0f4'], [1, '#e0f4ff']]); sky.position.set(x, -2, 0); g.add(sky);
  plane(120, 120, painted(grassTex()), x, 0, 0, g, { rx: -Math.PI / 2 });
  plane(18, 7, flat('#b8b4ac'), x, .01, -2.4, g, { rx: -Math.PI / 2 });
  box(30, 7, .4, painted(brickTex([8, 2])), x, 3.5, WALL_Y - .21, g);
  for (const wx of [-6, -3.2, 3.2, 6]) { box(1.6, 1.4, .05, flat('#ffffff'), x + wx, 4.6, WALL_Y + .01, g); box(1.4, 1.2, .06, flat('#8ac8f0'), x + wx, 4.6, WALL_Y + .02, g); }
  // the bench
  box(1.8, .08, .5, flat('#b87a3a'), YOU_Y[0], .45, YOU_Y[1] - .15, g); box(1.8, .5, .06, flat('#b87a3a'), YOU_Y[0], .75, YOU_Y[1] - .4, g);
  for (const s of [-1, 1]) box(.08, .45, .45, flat('#5a5a62'), YOU_Y[0] + s * .8, .22, YOU_Y[1] - .15, g);
  for (const [tx_, tz] of [[-8, -2], [8, -1], [-11, 3], [11, 4]]) { cyl(.18, .24, 2.2, flat('#7a5232'), x + tx_, 1.1, tz, g, 8); const b = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 10), flat('#4aa040')); b.position.set(x + tx_, 2.9, tz); g.add(b); }
  dyn.sunY = glow(scene, [x - 18, 22, -40], '#fff6c8', 9, .6);
  const sun = new THREE.DirectionalLight('#fff4d8', 1.3); sun.position.set(x - 10, 20, 15); sun.target.position.set(x, 0, -3); L.add(sun, sun.target);
  L.add(new THREE.HemisphereLight('#eaf4ff', '#9ab878', 1.6));
  shadows(g);
}
// ---------------------------------------------------------------- CAFE (x 200)
function buildCafe(scene) {
  const { g, L } = newSet(scene, 'cafe'), x = FX;
  room(g, x, 9, 8, 3.8, WALL_F - .03, painted(tileTex('#f6f0e0', '#ece2c8', 10)), painted(tileTex('#c8d8e0', '#b4c8d4', 8)), flat('#fbfbf6'), flat('#f0e6cc'));
  box(9, .06, .5, flat('#e8a030'), x, 1.0, WALL_F + .25, g);
  const menu = canvasPlane(1.8, .7, 600, (c, w, h) => { c.fillStyle = '#2a2a34'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23a'; c.font = `900 ${h * .3}px ${FONT}`; c.textAlign = 'center'; c.fillText('LUNCH', w / 2, h * .4); c.fillStyle = '#fff'; c.font = `700 ${h * .17}px Arial`; c.fillText('PIZZA · PUDDING', w / 2, h * .75); }, { alpha: false });
  menu.position.set(x - 2.6, 2.6, WALL_F + .01); g.add(menu);
  for (const [dx, dz] of [[-2.6, 0], [2.6, 0], [-2.6, 2], [2.6, 2]]) { box(1.6, .06, .8, flat('#e8eef4'), x + dx, .74, dz, g); for (const s of [-1, 1]) box(1.6, .05, .3, flat('#3a8ae8'), x + dx, .45, dz + s * .6, g); }
  L.add(pointKey('#fffaf0', 6, [x + .6, 3.4, .6], { far: 12 }), new THREE.HemisphereLight('#fffaf0', '#c8c0a8', 1.4));
  shadows(g);
}
// ---------------------------------------------------------------- HOUSE (x 300)
function buildHouse(scene) {
  const { g, L } = newSet(scene, 'house'), x = HX, CH = 2.8, wm = flat('#9a8ab8'), wz = WALL_H - .03;
  plane(7, 6, painted(tileTex('#7a5a3a', '#6a4a30', 6)), x, 0, wz + 3, g, { rx: -Math.PI / 2 });
  for (const s of [-1, 1]) plane(6, CH, wm, x + s * 3.5, CH / 2, wz + 3, g, { ry: -s * Math.PI / 2 });
  plane(7, 6, flat('#d8d0e0'), x, CH, wz + 3, g, { rx: Math.PI / 2 });
  // back wall with a window hole
  const wl = WIN[0] - .6, wr = WIN[0] + .6, wb = .95, wt = 2.15;
  box(wl - (x - 3.5), CH, .06, wm, (x - 3.5 + wl) / 2, CH / 2, wz, g); box(x + 3.5 - wr, CH, .06, wm, (wr + x + 3.5) / 2, CH / 2, wz, g);
  box(1.2, wb, .06, wm, WIN[0], wb / 2, wz, g); box(1.2, CH - wt, .06, wm, WIN[0], (wt + CH) / 2, wz, g);
  for (const [w, h, px, py] of [[1.3, .08, WIN[0], wb], [1.3, .08, WIN[0], wt], [.08, 1.28, wl, (wb + wt) / 2], [.08, 1.28, wr, (wb + wt) / 2], ]) box(w, h, .12, flat('#f4f0e8'), px, py, wz, g);
  // sofa, lamp, a picture
  box(2.2, .45, .9, flat('#4a5a8a'), x - 1.9, .3, wz + 1.0, g); box(2.2, .6, .25, flat('#3a4a7a'), x - 1.9, .7, wz + .6, g);
  cyl(.03, .03, 1.5, flat('#2a2a30'), x + 2.8, .75, wz + .5, g, 8); const sh = cyl(.12, .25, .3, flat('#f4e0b0'), x + 2.8, 1.6, wz + .5, g, 16); sh.material = flat('#f4e0b0', { emissive: '#000000' }); dyn.lampShade = sh;
  const lamp = new THREE.PointLight('#ffe0b0', 0, 9, 1); lamp.position.set(x, 2.5, .2); L.add(lamp); dyn.lamp = lamp;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), emis(.2, .2, .2)); bulb.position.set(x, 2.55, .2); g.add(bulb); dyn.bulb = bulb; cyl(.01, .01, .25, flat('#2a2a30'), x, 2.68, .2, g, 6);
  L.add(new THREE.HemisphereLight('#5a6a9a', '#2a2430', .9)); dyn.hemiH = L.children[L.children.length - 1];
  // outside the window: the street at dusk, full of standing shadows staring at the house
  const sky = skyDome(70, [[0, '#2a1e50'], [.45, '#6a3a7a'], [.75, '#e0705a'], [1, '#ffb860']]); sky.position.set(x, -3, -20); g.add(sky);
  plane(60, 50, flat('#6a7a58'), x, -.02, -25, g, { rx: -Math.PI / 2 });
  plane(60, 4, flat('#3a3a40'), x, -.01, -14, g, { rx: -Math.PI / 2 });
  for (let k = -3; k <= 3; k++) { const hx = x + k * 7; box(5, 4, 5, flat(['#6a5a7a', '#5a6a7a', '#7a6a6a'][(k + 9) % 3]), hx, 2, -24, g); const rf = new THREE.Mesh(new THREE.ConeGeometry(3.9, 2, 4), flat('#3a2a3a')); rf.rotation.y = Math.PI / 4; rf.position.set(hx, 5, -24); g.add(rf);
    const lw = box(1, 1, .05, emis(1.4, 1.0, .5), hx - 1.2, 2.2, -21.47, g); lw.userData.noShadow = true; }
  for (const lx of [-6, 6]) { cyl(.05, .07, 3.4, flat('#2a2a30'), WIN[0] + lx, 1.7, -12.5, g, 8); glow(scene, [WIN[0] + lx, 3.45, -12.5], '#ffd890', .6, .8); }
  const R = rng(17); dyn.folk = [];
  for (let i = 0; i < 26; i++) { const fx = WIN[0] + (R() - .5) * 11, fz = -4.6 - R() * 8, s = 1.0 + R() * .4;
    const m = canvasPlane(.9 * s, 1.6 * s, 180, (c, w, h) => shadowFolk(c, w, h, i)); m.material.color = HDR(1.5, 1.5, 1.5); m.position.set(fx, .8 * s, fz); g.add(m); dyn.folk.push(m); }
  L.add(new THREE.PointLight('#c86a5a', 3, 30, 1)); L.children[L.children.length - 1].position.set(WIN[0], 4, -12);
  shadows(g);
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.7) * FPS) / FPS;
  GROW = [[T(35), 1.0, 1.35, 2], [T(49), 1.35, 1.75, 3], [T(52), 1.75, 2.6, 4], [T(99), 2.6, 1.85, 6]];
  const { scene } = ctx;
  scene.background = new THREE.Color('#8ac8f4');
  buildClass(scene); buildYard(scene); buildCafe(scene); buildHouse(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  cast.sh.mat.color.setRGB(0, 0, .006); cast.sh.mat.opacity = 1;
  dyn.eyes = canvasPlane(.5, .3, 256, eyesDraw(false)); dyn.grin = canvasPlane(.5, .3, 256, eyesDraw(true));
  for (const m of [dyn.eyes, dyn.grin]) { m.material.color = HDR(1.6, 1.6, 1.6); m.layers.set(1); scene.add(m); }
  dyn.cam = cameraPath();
  dyn.cam.kick(.05, .25); for (const [p] of GROW) dyn.cam.kick(p, .25); dyn.cam.kick(T(46) + .25, .3); dyn.cam.kick(T(73) + .1, .2); dyn.cam.kick(T(98), .3);

  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['fun', 0], ['tense', T(63)], ['flash', T(78)], ['boy', T(99)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'sting', { g: .8 }); cue(.05, 'pop', { g: .7 });
  cue(T(24), 'whoosh', { g: .6 }); cue(T(30), 'chalk', { dur: .8 }); cue(T(33), 'paper');
  for (const [p] of GROW.slice(0, 3)) cue(p, 'pop', { g: .8 });
  cue(T(35) + .1, 'ding'); cue(T(41), 'steps', { dur: 1.6, g: .6 }); cue(T(46) + .2, 'bonk'); cue(T(46) + .25, 'splash', { g: .3 }); cue(T(47), 'laugh', { g: .5 });
  cue(T(50), 'birds', { dur: T(63) - T(50) }); for (let k = 0; k < 4; k++) cue(T(55) + k * .75, 'pop', { g: .4 }); cue(T(62) + .05, 'ding');
  cue(T(63), 'chatter', { dur: T(75) - T(63), g: .6 }); cue(T(66), 'drone', { dur: 4 }); cue(T(71), 'sting', { g: .7 }); cue(T(74), 'choirhit', { g: .4 });
  cue(T(76), 'heart', { dur: 2 }); cue(T(87), 'steps', { dur: 1.2 }); cue(T(88) + .3, 'creak'); cue(T(90) - .1, 'lock');
  cue(T(94), 'buzz'); cue(T(96), 'buzz'); cue(T(98), 'buzz'); cue(T(99), 'sting');
  cue(T(105), 'creak', { g: .5 }); cue(T(110), 'wind', { dur: T(122) - T(110) }); cue(T(111), 'drone', { dur: 6 }); cue(T(117), 'sting', { g: .6 });
  cue(T(122), 'heart', { dur: T(131) - T(122) }); cue(T(126), 'whisper', { dur: 1.6 }); cue(T(131) + .3, 'click'); cue(TE(142) + .2, 'click');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .2; }
const whereIs = x => x < 50 ? 'cls' : x < 150 ? 'yard' : x < 250 ? 'cafe' : 'house';
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) s.g.visible = s.L.visible = n === where;
  for (const c of Object.values(cast)) c.hide();
  dyn.eyes.visible = dyn.grin.visible = false;
  let look = { focus: 4, coc: 1.6, range: 2.0, sat: 1.16, lift: [.03, .03, .04], bloom: .7, vignette: .24, tint: [1.02, 1.0, .98] };
  const seedOf = n => n.length * 1.7 + n.charCodeAt(0) * .13 + n.charCodeAt(n.length - 1) * .07;
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name];
    if (name !== 'you' && Math.hypot(cam.position.x - x, cam.position.z - z) < .9) return c;
    c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1, o.pitch || 0);
    const sd = seedOf(name), parts = [talkBody(t, p.mouth || 0, sd)];
    if (o.walk) parts.push(walk(t, o.walk === true ? 1.7 : o.walk, sd)); if (o.run) parts.push(run(t, 2.8, sd));
    for (const r of (o.react || [])) parts.push(react(t, r[0], r[1], r[2] || 1));
    c.draw({ lit: -1, ...alive(t, sd, p, ...parts) }); return c; };
  // the shadow: your silhouette flat on a wall (facing +z), feet on the floor line
  const shadow = (x, wallZ, scale, p = {}, o = {}) => { const c = cast.sh; c.show(); c.caster.visible = false; c.shadow.visible = false;
    const turn = o.turn ?? 1; c.mesh.position.set(x, o.y || 0, wallZ + .015); c.mesh.rotation.set(0, 0, 0); c.mesh.rotation.order = 'YXZ'; c.mesh.scale.set(scale * turn, scale, scale);
    c.mat.opacity = o.alpha ?? 1; const sd = 7.7, parts = [talkBody(t, p.mouth || 0, sd)]; if (o.walk) parts.push(walk(t, 1.8, sd));
    for (const r of (o.react || [])) parts.push(react(t, r[0], r[1], r[2] || 1));
    const q = alive(t, sd, p, ...parts); c.draw({ lit: -1, expr: 'neutral', blink: 1, ...q });
    if (o.eyes) { const m = o.eyes === 'grin' ? dyn.grin : dyn.eyes; m.visible = true;
      // follow the drawn head: tilt about the neck (200 + bob), then lean and squash about the soles, as toon.js draws it
      const D2R = Math.PI / 180, ti = (q.tilt || 0) * D2R, le = (q.lean || 0) * D2R, sq = q.squash || 0, ox = (p.look || 0) * 30, oy = 36;
      let ex = ox * Math.cos(ti) - oy * Math.sin(ti), ey = 200 + (q.bob || 0) + ox * Math.sin(ti) + oy * Math.cos(ti) - 1000;
      ex *= 1 + .22 * sq; ey *= 1 - .3 * sq;
      const rx = ex * Math.cos(le) - ey * Math.sin(le), ry = ex * Math.sin(le) + ey * Math.cos(le);
      const hp = c.toWorld(rx * turn, ry + 1000, .02); m.position.copy(hp); m.rotation.set(0, 0, -(ti + le) * Math.sign(turn || 1)); m.scale.setScalar(scale * Math.abs(turn) * (o.eyeA ?? 1)); m.material.opacity = o.eyeA ?? 1; }
    return c; };
  const bl = seed => blinkAt(t, seed);
  const focusOn = (x, y, z, coc = 1.6, range = 1.6) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const SZ = shSize(t);

  // ================================================================ CLASS
  if (where === 'cls') {
    dyn.boardWiped.visible = t > T(31);
    dyn.splat.visible = t > T(46) + .25;
    // classmates (backs to you until the bully falls, then they laugh)
    const kids = [['k1', CX - 1.6, -.75], ['k2', CX + 1.9, -.75], ['k3', CX - 1.6, .65], ['k4', CX + 1.9, .65]];
    for (const [i, [n, kx, kz]] of kids.entries()) { if (t > T(41) - .3 && t < T(50) && Math.hypot(cam.position.x - kx, cam.position.z - kz) < 3.2) continue; const turned = t > T(46) + .4 + i * .08;
      put(n, kx, 0, kz, { back: !turned, expr: turned ? 'laugh' : 'neutral', look: -.4, blink: bl(10 + i), armR: turned && i % 2 ? [140, 20] : undefined }, { react: turned ? [[T(46) + .4 + i * .08, 'laugh', 1.6]] : [] }); }
    // the bully walks along the wall with his pudding and trips
    if (t > T(40)) { const k = ramp(t, T(41), T(46)), bx = lerp(CX + 3.4, CX + 1.15, k), fell = t > T(46) + .1, fk = ramp(t, T(46) + .1, T(46) + .4);
      put('bully', bx, 0, -2.75, { expr: fell ? 'surprised' : 'smug', look: -.7, blink: bl(12), propR: fell ? undefined : 'mug', armR: fell ? [160, 40] : [90, 80], armL: fell ? [160, 40] : undefined, sweat: fell ? 1 : 0 },
        { walk: k > 0 && k < 1, pitch: fk * 1.45 }); }
    // you: deadpan at your desk; you never move your arms in the hook, the shadow does
    const aPlus = t > T(35) && t < T(41);
    put('you', YOU_C[0], 0, YOU_C[1], { expr: aPlus ? 'grin' : t > T(46) ? 'laugh' : t < T(9) ? 'surprised' : t > T(16) && t < T(21) ? 'worried' : 'focused', look: t > T(46) ? .5 : aPlus ? 0 : -.3, blink: bl(2), sweat: t < T(21) ? 1 : 0,
      propR: aPlus ? 'paper' : undefined, armR: aPlus ? [150, 140] : undefined }, { react: [[T(35) + .1, 'pop', 1], [T(46) + .3, 'laugh', 1.5]] });
    // the shadow: waves; slides to the board; steals the answers; comes back; trips the bully (a foot out)
    let sx = YOU_C[0] + .9, sp = { look: .3 }, so = {};
    if (t < T(23)) { sp = { armR: [150 + 30 * Math.sin(t * 7), 30], armL: t < 2.2 ? [150 + 30 * Math.sin(t * 7 + 1), 30] : undefined, look: .4, tilt: 6 * Math.sin(t * 3.5) }; so.react = [[0, 'pop', 1]]; }
    else if (t < T(35)) { const k1 = ramp(t, T(23), T(27)), k2 = ramp(t, T(33), T(35)); sx = lerp(lerp(YOU_C[0] + .9, BOARD + .4, k1), YOU_C[0] + .9, k2);
      sp = { look: -.5, armR: t > T(28) && t < T(33) ? [170, 30 + 20 * Math.sin(t * 9)] : undefined, propR: t > T(31) ? 'paper' : undefined, bob: k1 > 0 && k1 < 1 ? -10 : 0 }; so.walk = (k1 > 0 && k1 < 1) || (k2 > 0 && k2 < 1); }
    else if (t < T(41)) sp = { armR: [160, 20], armL: [160, 20], look: .3, tilt: 5 * Math.sin(t * 6) };
    else { sx = CX + 1.25; sp = { look: .6, step: t > T(45) && t < T(47) ? Math.PI / 2 : undefined, lean: t > T(45) && t < T(47) ? 8 : 0, armR: t > T(47) ? [150, 30] : undefined }; }
    shadow(sx, WALL_C, SZ, sp, so);
    focusOn(YOU_C[0], 1.2, YOU_C[1], 1.0, 4);
  }
  // ================================================================ YARD
  else if (where === 'yard') {
    // you lounge on the bench; the shadow (4 m) on the school wall does everything: bag, homework, shoes, a fan
    put('you', YOU_Y[0], 0, YOU_Y[1], { expr: t > T(62) ? 'smug' : 'smile', look: .3, lid: .4, blink: bl(2), armR: [175, 175], armL: [175, 175], bob: 18 }, { react: [[T(62), 'nod', 1]] });
    const props = ['book', 'pen', 'brush', 'notebook', 'pizza'], i = Math.max(0, Math.min(props.length - 1, Math.floor((t - T(55)) / .75)));
    shadow(YX + 1.3, WALL_Y, SZ, { look: -.3, armR: [130 + 30 * Math.sin(t * 6), 90], armL: [100 + 40 * Math.sin(t * 5 + 1), 60], propR: t > T(55) ? props[i] : 'book', tilt: 4 * Math.sin(t * 4) },
      { react: [[T(52), 'pop', 1], ...(t > T(55) ? [[T(55) + i * .75, 'pop', .6]] : [])] });
    for (const [n, kx, kz, lk] of [['k5', YX + 2.3, -1.2, -.6], ['k1', YX - 2.4, -.8, .6]]) put(n, kx, 0, kz, { expr: t > T(52) + .3 ? 'surprised' : 'smile', look: lk, lookY: .5, blink: bl(15), armR: t > T(53) ? [150, 30] : undefined }, { react: [[T(52) + .3, 'shock', 1]] });
    focusOn(YOU_Y[0], 1, YOU_Y[1], 1.0, 6);
  }
  // ================================================================ CAFE
  else if (where === 'cafe') {
    const scared = t > T(73);
    put('lady', FX - 2.6, 0, WALL_F + .7, { expr: scared ? 'surprised' : 'smile', look: .6, blink: bl(5), propR: 'spoon', armR: [90, 60] });
    put('k3', FX + 2.6, 0, .6, { back: !scared, expr: 'surprised', look: -.5, blink: bl(6) });
    // you wave at it with your tray; it stops copying you
    const waving = t > T(63) && t < T(70);
    put('you', YOU_F[0], 0, YOU_F[1], { expr: t > T(75) ? 'surprised' : scared ? 'worried' : t > T(66) ? 'worried' : 'smile', look: t > T(70) ? .55 : .4, blink: scared ? 0 : bl(2), sweat: t > T(66) ? 1 : 0,
      propL: 'pizza', armL: [100, 90], armR: waving ? [150 + 30 * Math.sin(t * 8), 30] : t > T(73) ? [150, 40] : undefined }, { react: [[T(73) + .1, 'shock', 1], [T(75), 'shake', 3]] });
    // the shadow: copies, then freezes; turns around (squash in x), then the eyes and the grin
    const copying = t < T(66) + .3, turnK = lin(t, T(70) + .3, T(72) + .4), turn = turnK > 0 && turnK < 1 ? Math.cos(turnK * Math.PI * 2) : 1;
    shadow(FX + 1.0, WALL_F, SZ, { look: copying ? .4 : 0, armR: copying && waving ? [150 + 30 * Math.sin(t * 8), 30] : undefined, armL: [100, 90], propL: 'pizza', tilt: t > T(73) ? 6 * Math.sin(t * 2) : 0, lean: t > T(74) ? 4 : 0 },
      { turn, eyes: t > T(72) + .3 ? (t > T(73) ? 'grin' : 'eyes') : null, eyeA: ramp(t, T(72) + .3, T(72) + .6) });
    if (t > T(70) && t < T(75)) focusOn(FX + 1.0, 2.5, WALL_F, 1.0, 1.2); else focusOn(YOU_F[0], 1.1, YOU_F[1], 1.2, 3);
    if (t > T(73)) { look.tint = [.98, .96, 1.04]; look.sat = 1.05; }
  }
  // ================================================================ HOUSE
  else {
    // the lights: off when you run in, flicker, then on
    const fl = t < T(94) ? 0 : t < T(99) ? (Math.sin(t * 37) > .2 && Math.sin(t * 13) > -.3 ? 1 : 0) : 1;
    dyn.lamp.intensity = fl * 7; dyn.bulb.material.color = fl ? HDR(3, 2.6, 1.8) : HDR(.15, .15, .15);
    dyn.hemiH.intensity = 1.5 + fl * .2;
    const outside = t > T(105) + .3 && t < T(122);
    for (const [i, m] of dyn.folk.entries()) m.visible = t > T(110) - .5;
    // you: run in, lean on the wall, look around in the dark; then scared
    const runK = ramp(t, T(87), T(89) + .2), yp = [lerp(HX + 2.6, YOU_H[0], runK), lerp(1.8, YOU_H[1], runK)];
    put('you', yp[0], 0, yp[1], { expr: t > T(99) ? 'surprised' : 'worried', look: t > T(99) ? -.5 : Math.sin(t * 2) * .6, lookY: t > T(122) ? .3 : 0, blink: t > T(99) ? 0 : bl(2), sweat: 1, mouth: t > T(99) && t < T(101) ? .4 : 0 },
      { run: runK > 0 && runK < 1, react: [[T(99), 'shock', 1], [T(131) + .2, 'shake', 4]] });
    // the shadow: appears with the light, taller than you, points at the window, leans close
    if (fl) { const lean = ramp(t, T(122), T(125)) * 14, point = t > T(105) && t < T(122);
      shadow(YOU_H[0] + .55, WALL_H, SZ, { look: point ? .9 : -.4, armR: point ? [95, 5] : [60, 60], armL: [60, 60], lean: -lean, tilt: -lean * .5, mouth: t > T(126) && t < TE(130) ? .4 : 0 },
        { eyes: t > T(99) ? 'grin' : null, eyeA: t < T(99) ? 0 : 1, react: [[T(99), 'pop', 1]] }); }
    if (outside) { look.tint = [1.0, .92, 1.02]; look.sat = 1.05; look.vignette = .4; focusOn(WIN[0], 1.2, -10, 1.4, 6); }
    else { look.tint = fl ? [1.02, .98, .96] : [.9, .94, 1.12]; look.vignette = .38; focusOn(YOU_H[0], 1.2, YOU_H[1], 1.2, 2); }
    look.lift = [.02, .02, .05];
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
  if (t < T(9) - .1) { const a = Math.min(1, (T(9) - .1 - t) * 5);
    txt('WHAT IF YOUR SHADOW', Wd * .5, H * .135, 64, '#ffffff', a); txt('MOVED ON ITS OWN?', Wd * .5, H * .185, 70, '#b08aff', a); }
  if (t > T(9) && t < T(16)) txt('👋', Wd * .74, H * .36, 110, '#fff', win(T(9), T(16)));
  { const p = pop(T(35) + .05, 1.6); if (p) txt('A+', Wd * .5, H * .3, 190 * p.sc, '#5af0c0', p.a, -.08); }
  { const p = pop(T(46) + .2, 1.0); if (p) txt('SPLAT!', Wd * .5, H * .33, 130 * p.sc, '#c8884a', p.a, .08); }
  if (t > T(55)) { const i = Math.floor((t - T(55)) / .75); if (i >= 0 && i < 5) { const p = pop(T(55) + i * .75, .75); if (p) txt(['HOMEWORK ✓', 'ESSAY ✓', 'HAIR ✓', 'NOTES ✓', 'LUNCH ✓'][i], Wd * (i % 2 ? .32 : .68), H * (.34 + (i % 3) * .04), 66 * p.sc, '#5af0c0', p.a, i % 2 ? -.06 : .06); } }
  { const p = pop(T(62) + .05, 1.4); if (p) txt('EASY.', Wd * .5, H * .3, 110 * p.sc, '#ffd23a', p.a, -.05); }
  if (t > T(75) && t < T(78)) txt('SHADOWS DON\'T SMILE.', Wd * .5, H * .3, 60, '#ff5a5a', win(T(75), T(78)));
  if (t > T(90) && t < T(94)) txt('NO SHADOW 😮‍💨', Wd * .5, H * .3, 70, '#ffffff', win(T(90), T(94)));
  if (t > T(111) && t < T(122)) { const a = win(T(111), T(122)); txt('EVERY SHADOW', Wd * .5, H * .25, 66, '#ffffff', a); txt('IN TOWN 👀', Wd * .5, H * .3, 72, '#ff5a5a', a); }
  if (t > T(127) && t < TE(130) + .5) txt('"THEY\'RE WAITING FOR YOU."', Wd * .5, H * .3, 52, '#d8c8ff', win(T(127), TE(130) + .5));
  // the shadow counter (top right)
  { const m = shownM(t), w = 340 * s, x0 = Wd * .955 - w, y0 = H * .05, bump = GROW.some(([p]) => t > p && t < p + .3) ? 1.18 : 1, big = t > T(99) + .1;
    g.save(); g.translate(x0 + w / 2, y0 + 44 * s); g.scale(bump, bump); g.fillStyle = 'rgba(18,12,32,.85)'; g.beginPath(); g.roundRect(-w / 2, -44 * s, w, 88 * s, 24 * s); g.fill();
    g.font = `900 ${30 * s}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.fillText('🌑 SHADOW', -w / 2 + 18 * s, 2 * s);
    g.textAlign = 'right'; g.fillStyle = big ? '#ff5a5a' : m >= 3 ? '#ffb040' : '#b08aff'; g.font = `900 ${38 * s}px ${FONT}`; g.fillText(big ? '???' : m.toFixed(m % 1 ? 1 : 0) + ' M', w / 2 - 18 * s, 2 * s); g.restore(); }
  drawBadge(g, Wd, H, 'WHAT IF #18');
  drawCta(g, t, T(78) + .1, Wd, H, 'Follow, it gets darker', { y: .27 });
  // LIKE at ~70 %
  { const a0 = T(99) + 1.4, a1 = T(110) - .2, clk = a0 + 1.0; if (t > a0 && t < a1) {
    const k = Math.min(1, (t - a0) * 4, (a1 - t) * 5), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .27); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore();
    if (!clicked) { const cx = Wd * .5 + (1 - S(lin(t, a0, clk))) * 220 * s + 120 * s, cy = H * .27 + 60 * s; g.save(); g.globalAlpha = k; g.fillStyle = '#fff'; g.strokeStyle = '#120c20'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 70 * s); g.lineTo(cx + 18 * s, cy + 54 * s); g.lineTo(cx + 34 * s, cy + 84 * s); g.lineTo(cx + 46 * s, cy + 78 * s); g.lineTo(cx + 30 * s, cy + 48 * s); g.lineTo(cx + 52 * s, cy + 48 * s); g.closePath(); g.fill(); g.stroke(); g.restore(); } } }
  // the end: a two-sided comment balloon + a small SUBSCRIBE
  if (t > T(131)) { const k = Math.min(1, (t - T(131)) * 5), sc = 1 + .2 * Math.max(0, 1 - (t - T(131)) * 4), bob = Math.sin(t * 4) * 6 * s;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .2 + bob); g.scale(sc * s, sc * s);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-330, -95, 660, 170, 50); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-40, 72); g.lineTo(0, 130); g.lineTo(40, 72); g.closePath(); g.fill(); g.stroke(); g.fillRect(-36, 64, 72, 14);
    g.fillStyle = '#120c20'; g.font = `900 54px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COMMENT 👇', 0, -24);
    g.font = `800 34px ${FONT}`; g.fillStyle = '#7a4ae8'; g.fillText('FOLLOW IT  or  LIGHTS OFF', 0, 32); g.restore();
    if (t > TE(142) + .2) { const k2 = Math.min(1, (t - TE(142) - .2) * 5), cl = t > TE(142) + .9, ps = cl ? 1 + .2 * Math.max(0, 1 - (t - TE(142) - .9) * 4) : 1;
      g.save(); g.globalAlpha = k2; g.translate(Wd * .5, H * .31); g.scale(ps * s, ps * s); g.fillStyle = cl ? '#5a5a66' : '#e8302a'; g.strokeStyle = '#120c20'; g.lineWidth = 8;
      g.beginPath(); g.roundRect(-170, -40, 340, 80, 40); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `900 38px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cl ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 3); g.restore(); } }
}
