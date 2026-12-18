// zaman ("What if you could stop time?") — What If #10, a standalone vertical Short (~56 s) that ends inside the story and closes
// with a vote for the NEXT What If (A body swap / B invisible). Two sets: CLASS (x 0, the pencil in the air) and STREET (x 100, a busy
// afternoon road: cars, people, a pigeon). Time stops when you snap: everything holds still, the colour drains to a cold blue.
// Lina (yellow raincoat) has been frozen-time alone for three years: she can't snap. You fold her fingers, she snaps, the world runs.
// Each moving thing has its own world clock (it only advances while time runs). No hard cuts: glides and whips. Words by index T(i).
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow } from '/engine/src/fx.js';
import { drawBadge, drawCta, drawPoll } from '/engine/src/engage.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey, skyDome } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade, woodTex } from '/engine/src/paint.js';

export const NAME = 'zaman';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 56;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {}, SETS = {};

export const LOOK = {
  you: { hat: 'hair', hairColor: '#4a2a1a', cloth: '#e04a3a', clothDark: '#a8302a', pocket: true, boots: '#f2f2f2', height: 1.5 },
  lina: { hat: 'long', hatBack: true, hairColor: '#1e1612', cloth: '#f2c230', clothDark: '#c09018', boots: '#f2c230', height: 1.42 },
  teacher: { hat: 'hair', hairColor: '#8a8a8a', cloth: '#5a6a8a', clothDark: '#3a4a64', glasses: true, height: 1.8 },
  s1: { hat: 'hair', hairColor: '#1a1a1a', cloth: '#3aa070', clothDark: '#267050', height: 1.5 },
  s2: { hat: 'long', hatBack: true, hairColor: '#c8702a', cloth: '#8a5ac8', clothDark: '#603a90', height: 1.46 },
  p1: { hat: 'hair', hairColor: '#2a1a14', cloth: '#3a6ad8', clothDark: '#24489a', height: 1.78 },
  p2: { hat: 'long', hatBack: true, hairColor: '#6a3a20', cloth: '#e86aa0', clothDark: '#b04a78', height: 1.7 },
  p3: { hat: 'hair', hairColor: '#d8d0c0', cloth: '#7a6a5a', clothDark: '#54483c', glasses: true, height: 1.72 },
  p4: { hat: 'hair', hairColor: '#1a1a1a', cloth: '#2aa8a0', clothDark: '#1a7872', height: 1.75 },
};
const CX = 0, SX = 100;
const YC = [CX - .25, .6], S1 = [CX + .55, -.1], S2 = [CX + 1.35, -.5], TCH = [CX - 1.35, -1.75];
const LINA0 = [SX + .35, -4.75], YOU0 = [SX - .55, 4.6], LINA1 = [SX + .3, 4.25];
const BIRD = [SX + .9, 3.25, -.4];

// ---------------------------------------------------------------- the timeline
// world clocks: wC (class), wS (street, everything), each holds still while time is stopped
const FRZ = { c0: 0, c1: 0, s0: 0, s1: 0, f0: 0 };
function frozen(t) {
  if (t < T(13) - .25) return true;                                      // the hook: the frozen street
  if (t < T(33)) return t > FRZ.c0 && t < FRZ.c1;                        // class
  if (t > T(69) - .25 && t < T(86) - .25) return t > FRZ.f0;            // three years ago
  return t > FRZ.s0 && t < FRZ.s1;
}
const flash = t => t > T(69) - .25 && t < T(86) - .25;
// the street clock: Wf = the frozen layout; e = a per-thing delay after the final snap (cars, then people, then the bird)
function wS(t, e = 0) {
  const Wf = FRZ.s0 - T(33) + 2;
  if (flash(t)) return Wf - Math.max(0, FRZ.f0 - t);
  if (t < T(33) - .25) return Wf;
  if (t < FRZ.s0) return Wf - (FRZ.s0 - t);
  if (t < FRZ.s1 + e) return Wf;
  return Wf + (t - FRZ.s1 - e);
}
function wC(t) { if (t < FRZ.c0) return t - FRZ.c0; if (t < FRZ.c1) return 0; return t - FRZ.c1; }

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 46, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 46, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
const faceL = (d = 1.9, dx = .15, x = LINA1[0], z = LINA1[1]) => [[x + dx, 1.2, z - d], [x, 1.05, z]];
function cameraPath() {
  const k = [
    // hook: gliding over the frozen road toward the girl across it
    K(0, [SX - .55, 1.4, -.9], [LINA0[0], 1.1, LINA0[1]], 44, { creep: .05 }),
    K(T(12), [SX + .15, 1.25, -2.75], [LINA0[0], 1.08, LINA0[1]], 42, { dur: T(12) - .3 }),
    // class: you, the pencil kid, the teacher
    W_(T(13), [CX + .1, 1.35, 2.9], [CX + .15, 1.0, -.2], 54),
    W_(T(20), [CX + 1.05, 1.72, 1.0], [CX + .93, 1.6, -.05], 38, { creep: .06 }),
    W_(T(26), [CX - .1, 1.4, 3.0], [CX + .2, 1.0, -.2], 56),
    // the street: you on the near sidewalk, traffic between you and the far side
    W_(T(33), [SX - 1.0, 1.5, 7.7], [SX - .1, 1.0, -3.5], 50, { creep: .06 }),
    W_(T(42), [SX - .25, 1.35, -.9], [LINA0[0], 1.12, LINA0[1]], 42),
    W_(T(51), [LINA0[0] + .2, 1.2, LINA0[1] + 1.95], [LINA0[0], 1.05, LINA0[1]], 44, { creep: .1 }),
    // she runs across, between the frozen cars
    W_(T(56), [SX + 3.0, 1.45, LINA0[1] + .8], [SX + .3, 1.0, LINA0[1]], 52),
    // "you can see me?": the two of you
    W_(T(61), [SX - .12, 1.32, 2.0], [SX - .12, 1.08, 4.45], 54),
    W_(T(65), ...faceL(1.85), 44, { creep: .1 }),
    // three years ago (sepia): she snaps, alone
    W_(T(69), [SX - 1.1, 1.45, -1.2], [LINA0[0], 1.15, LINA0[1]], 48),
    K(T(85), [SX - 2.4, 3.4, 1.6], [SX, 1.1, -3.6], 54, { dur: T(85) - T(80) }),
    // three years. alone: high and wide over the frozen street
    W_(T(86), [SX - 5.5, 6.0, 9.0], [SX, .7, 1.0], 54, { creep: .05 }),
    // the same bird in the same sky
    W_(T(89), [SX - .45, 2.55, 1.75], BIRD, 40, { creep: .08 }),
    // "I've tried a million times": her face, then her hand
    W_(T(97), ...faceL(1.85, .2), 44, { creep: .1 }),
    W_(T(104), [SX + .5, 1.38, 2.05], [LINA1[0] + .05, 1.22, LINA1[1]], 50, { creep: .06 }),
    // you take her hand, fold her fingers
    W_(T(116), [SX - .12, 1.35, 2.05], [SX - .12, 1.12, 4.4], 54),
    K(T(126), [SX - .1, 1.38, 2.5], [SX - .1, 1.2, 4.4], 50, { dur: T(126) - T(121) }),
    // snap: the street wakes up
    W_(T(128), [SX - 2.2, 1.6, 7.3], [SX + .4, 1.0, -1.2], 54),
    W_(T(132), [SX - .5, 1.9, 2.9], [BIRD[0], BIRD[1] + .3, BIRD[2]], 46),
    // Lina laughs
    W_(T(136), [SX - .1, 1.3, 2.45], [SX - .1, 1.08, 4.45], 48, { creep: .08 }),
    W_(T(146), [SX - .15, 1.45, 1.95], [SX - .15, 1.12, 4.45], 54),
    K(DUR, [SX - .2, 1.7, 1.45], [SX - .2, 1.15, 4.45], 56, { dur: DUR - T(146) - .5 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- textures
function screenCard(w, h, pw, draw, { gain = 1.1, layer = 0 } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.layers.set(layer); mesh.userData.noShadow = true;
  let key = null;
  mesh.paint = (k, ...a) => { if (k === key) return; key = k; draw(g, c.width, c.height, ...a); t.needsUpdate = true; };
  return mesh;
}
function stripeTex(a, b, rep = [1, 1]) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 26, 256); return tx(c, rep); }
const room = (g, cx, w, d, h, wallM, floorM, ceilM) => {
  plane(w, d, floorM, cx, 0, 0, g, { rx: -Math.PI / 2 });
  plane(w, h, wallM(w, h), cx, h / 2, -d / 2, g);
  plane(d, h, wallM(d, h), cx - w / 2, h / 2, 0, g, { ry: Math.PI / 2 });
  plane(d, h, wallM(d, h), cx + w / 2, h / 2, 0, g, { ry: -Math.PI / 2 });
  plane(w, d, ceilM, cx, h, 0, g, { rx: Math.PI / 2 });
  plane(w, h, wallM(w, h), cx, h / 2, d / 2, g, { ry: Math.PI });
};
function asphaltTex() { const [c, g] = cv(512, 512); g.fillStyle = D('#4a4a52'); g.fillRect(0, 0, 512, 512); const R = rng(9);
  for (let k = 0; k < 1500; k++) { g.fillStyle = D(R() < .5 ? '#55555e' : '#3e3e46', .7); g.fillRect(R() * 512, R() * 512, 2, 2); }
  g.fillStyle = D('#f4e8a0'); for (let x = 0; x < 512; x += 128) g.fillRect(x, 250, 70, 12);
  return tx(c, [24, 1]); }
function slabTex() { const [c, g] = cv(256, 256); g.fillStyle = D('#c8c4bc'); g.fillRect(0, 0, 256, 256); g.strokeStyle = D('#a8a49c'); g.lineWidth = 3;
  for (let x = 0; x <= 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } g.beginPath(); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke(); return tx(c, [40, 1]); }
function drawBoard(g, w, h) {
  g.fillStyle = D('#2e5a44'); g.fillRect(0, 0, w, h); g.strokeStyle = D('#8a6a4a'); g.lineWidth = 22; g.strokeRect(0, 0, w, h);
  g.fillStyle = D('#f4f4ec', .9); g.font = '900 64px "Arial Black", sans-serif'; g.textAlign = 'left'; g.fillText('MATH', 50, 100);
  g.font = '700 50px Arial, sans-serif'; g.fillText('3x + 7 = 22', 60, 200); g.fillText('x = ?', 60, 280); g.fillText('2, 4, 8, 16, ...', 470, 200);
  g.strokeStyle = D('#f4f4ec', .8); g.lineWidth = 6; g.beginPath(); g.arc(700, 300, 60, 0, 6.29); g.stroke();
}
function drawClock(g, w, h) {
  g.clearRect(0, 0, w, h); g.fillStyle = D('#fbfaf4'); g.beginPath(); g.arc(w / 2, h / 2, w * .46, 0, 6.29); g.fill(); g.lineWidth = 12; g.strokeStyle = D('#2a2a2a'); g.stroke();
  g.fillStyle = D('#2a2a2a'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillRect(w / 2 + Math.sin(a) * w * .38 - 5, h / 2 - Math.cos(a) * w * .38 - 5, 10, 10); }
  g.lineCap = 'round'; g.lineWidth = 14; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + w * .2, h / 2 - w * .1); g.stroke();
  g.lineWidth = 9; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 - w * .05, h / 2 - w * .33); g.stroke();
}
function drawBird(g, w, h, up) {
  g.clearRect(0, 0, w, h); const cx = w / 2, cy = h * .58;
  g.lineJoin = 'round'; g.strokeStyle = '#1e1a24'; g.lineWidth = 7;
  const wing = s => { g.fillStyle = D('#8a8e9a'); g.beginPath(); g.moveTo(cx + s * 10, cy - 8);
    if (up) { g.quadraticCurveTo(cx + s * 60, cy - 110, cx + s * 118, cy - 96); g.quadraticCurveTo(cx + s * 70, cy - 40, cx + s * 30, cy + 6); }
    else { g.quadraticCurveTo(cx + s * 70, cy + 10, cx + s * 120, cy + 56); g.quadraticCurveTo(cx + s * 60, cy + 40, cx + s * 22, cy + 14); }
    g.closePath(); g.fill(); g.stroke(); };
  wing(1);
  g.fillStyle = D('#9aa0ac'); g.beginPath(); g.ellipse(cx, cy, 52, 30, 0, 0, 6.29); g.fill(); g.stroke();
  g.fillStyle = D('#6a7a8a'); g.beginPath(); g.arc(cx - 52, cy - 18, 24, 0, 6.29); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - 58, cy - 22, 7, 0, 6.29); g.fill(); g.fillStyle = '#1e1a24'; g.beginPath(); g.arc(cx - 59, cy - 22, 3.5, 0, 6.29); g.fill();
  g.fillStyle = D('#e8a040'); g.beginPath(); g.moveTo(cx - 76, cy - 20); g.lineTo(cx - 92, cy - 14); g.lineTo(cx - 75, cy - 11); g.closePath(); g.fill();
  g.fillStyle = D('#7a7e8a'); g.beginPath(); g.moveTo(cx + 46, cy - 6); g.lineTo(cx + 92, cy - 16); g.lineTo(cx + 90, cy + 12); g.closePath(); g.fill(); g.stroke();
  wing(-1);
}

// ---------------------------------------------------------------- the sets
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
function buildClass(scene) {
  const { g, L } = newSet(scene, 'cls');
  room(g, CX, 6, 5.2, 3, (w, h) => painted(stripeTex('#f0e2b8', '#e8d8a8', [w / 1.4, 1])), painted(woodTex({ base: '#b88a5a', plank: 48, rep: [4, 4] })), flat('#f8f4ec'));
  const b = screenCard(2.6, 1.05, 900, drawBoard, { gain: 1.0 }); b.position.set(CX - .6, 1.75, -2.58); g.add(b); b.paint(1);
  const ck = screenCard(.42, .42, 256, drawClock, { gain: 1.05 }); ck.position.set(CX + 1.6, 2.3, -2.58); g.add(ck); ck.paint(1); ck.material.transparent = true; ck.material.alphaTest = .5;
  for (const [x, y] of [[2.99, 1.5]]) { const win = plane(1.6, 1.1, new THREE.MeshBasicMaterial({ color: HDR(1.25, 1.3, 1.35) }), CX + x - .02, y, -.4, g, { ry: -Math.PI / 2 }); win.userData.noShadow = true; }
  // desks: you in front left, the pencil kid and a girl to the right, two more rows
  for (const [x, z] of [[YC[0], YC[1] + .42], [S1[0], S1[1] + .42], [S2[0], S2[1] + .42], [CX - 1.6, -.6], [CX + .25, -.95], [CX - 2.0, .8]]) {
    box(.9, .05, .55, flat('#d8b078'), x, .72, z, g); box(.86, .5, .04, flat('#a87a48'), x, .47, z + .26, g);
    for (const s of [-1, 1]) box(.04, .72, .5, flat('#6a6a72'), x + s * .42, .36, z, g); }
  dyn.pencil = new THREE.Group(); g.add(dyn.pencil);
  const pb = cyl(.012, .012, .18, flat('#f2c230'), 0, 0, 0, dyn.pencil, 8); const pt = new THREE.Mesh(new THREE.ConeGeometry(.012, .035, 8), flat('#e8c8a0')); pt.position.y = .107; dyn.pencil.add(pt);
  dyn.pencilGlow = glow(scene, [0, 0, 0], '#ffffff', .25, 0);
  L.add(pointKey('#fff2dc', 6, [CX + .5, 2.6, 1.4], { far: 12 }));
  const f = new THREE.PointLight('#d8eaff', 3, 9, 1); f.position.set(CX + 2.4, 1.6, -.4); L.add(f);
  L.add(new THREE.HemisphereLight('#fff8f0', '#a89070', .8));
  shadows(g);
}
function house(g, x, z, w, h, col, roof, face = 1) {
  box(w, h, 3, flat(col), x, h / 2, z, g);
  const r = new THREE.Mesh(new THREE.ConeGeometry(w * .75, 1.4, 4), flat(roof)); r.rotation.y = Math.PI / 4; r.scale.z = 3 / w; r.position.set(x, h + .7, z); g.add(r);
  const fz = z + face * 1.51;
  for (const dx of [-w * .28, w * .28]) for (const y of h > 4 ? [1.6, 3.8] : [1.7]) { box(.7, .8, .04, flat('#9ac8e8'), x + dx, y, fz, g); box(.8, .08, .06, flat('#fbfaf4'), x + dx, y - .44, fz, g); }
  box(.8, 1.6, .05, flat(shade(col, .55)), x, .8, fz, g);
}
function tree(g, x, z, s = 1) { cyl(.12 * s, .16 * s, 1.6 * s, flat('#7a5a3a'), x, .8 * s, z, g, 8); const c = new THREE.Mesh(new THREE.SphereGeometry(.9 * s, 12, 9), flat('#4aa050')); c.position.set(x, 2.1 * s, z); c.scale.y = 1.15; g.add(c); }
function car(g, col) {
  const c = new THREE.Group(); g.add(c);
  box(3.4, .62, 1.7, flat(col), 0, .55, 0, c); box(1.9, .58, 1.5, flat(shade(col, .85)), .15, 1.15, 0, c);
  box(1.92, .42, 1.42, flat('#a8d0ec'), .15, 1.16, 0, c);
  for (const x of [-1.1, 1.1]) for (const s of [-1, 1]) { const w = cyl(.32, .32, .22, flat('#1a1a1e'), x, .32, s * .78, c, 14); w.rotation.x = Math.PI / 2; }
  for (const s of [-1, 1]) box(.04, .14, .3, new THREE.MeshBasicMaterial({ color: HDR(1.6, 1.5, 1.2) }), -1.71, .65, s * .55, c);
  return c;
}
function buildStreet(scene) {
  const { g, L } = newSet(scene, 'st');
  plane(140, 7, painted(asphaltTex()), SX, 0, 0, g, { rx: -Math.PI / 2 });
  for (const s of [-1, 1]) { plane(140, 3.4, painted(slabTex()), SX, .14, s * 5.2, g, { rx: -Math.PI / 2 }); box(140, .15, .18, flat('#a8a49c'), SX, .075, s * 3.55, g);
    plane(140, 30, flat('#7ab860'), SX, .01, s * 22, g, { rx: -Math.PI / 2 }); }
  // a zebra crossing where Lina runs
  for (let i = 0; i < 8; i++) plane(.45, 6.6, flat('#eeeee6'), SX + .35 - 1.6 + i * .45 + (i % 2) * 99, .006, 0, g, { rx: -Math.PI / 2 });
  for (let i = 0; i < 4; i++) plane(.42, 6.6, flat('#eeeee6'), SX - 1.4 + i * .9, .006, 0, g, { rx: -Math.PI / 2 });
  const sky = skyDome(70, [[0, '#4a8ad8'], [.5, '#8ac0f0'], [.85, '#d8ecff'], [1, '#fff0d4']], {}); sky.position.set(SX, -2, 0); g.add(sky);
  const cols = ['#e8c8a0', '#c8d8e8', '#f0b8a0', '#d8e8c0', '#e8d8f0', '#f4e0a8', '#c8e0d8', '#e8b8b8'];
  for (let i = 0; i < 12; i++) { const x = SX - 42 + i * 7.5; house(g, x, -9.5, 5.2, i % 3 ? 3.6 : 5.4, cols[i % 8], i % 2 ? '#a04a3a' : '#5a5a6a', 1); house(g, x + 3.5, 9.6, 5.2, i % 2 ? 3.6 : 5.4, cols[(i + 3) % 8], i % 2 ? '#5a5a6a' : '#a04a3a', -1); }
  for (let i = 0; i < 16; i++) { if (Math.abs(SX - 44 + i * 6.1 - SX) > 2.2) tree(g, SX - 44 + i * 6.1, -6.3, .9 + (i % 3) * .1); if (i % 2) tree(g, SX - 41 + i * 6.1, 6.6, .85); }
  // traffic: x0 = where it stands when time stops, dir = heading (+x lane z 1.6, -x lane z -1.6)
  dyn.cars = [['#3a7ad8', 3.4, 1], ['#e8e8ee', -4.0, 1], ['#e05a3a', -6.5, -1], ['#f2c230', 4.6, -1], ['#5aa860', 9.5, -1], ['#8a5ac8', 10, 1]].map(([col, x0, dir]) => ({ m: car(g, col), x0, dir }));
  dyn.bird = screenCard(.62, .39, 256, drawBird, { gain: 1.0, layer: 1 }); dyn.bird.material.transparent = true; dyn.bird.material.alphaTest = .5; g.add(dyn.bird);
  // frozen dust in the air (shows the stop)
  const R = rng(4), dp = [];
  for (let i = 0; i < 160; i++) dp.push(SX - 4 + R() * 8, .3 + R() * 2.6, -5 + R() * 10);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  dyn.dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: HDR(1.4, 1.5, 1.6), size: .018, transparent: true, opacity: 0 })); dyn.dust.layers.set(1); g.add(dyn.dust);
  const sun = new THREE.DirectionalLight('#fff0d8', 1.8); sun.position.set(SX + 12, 40, 4); sun.target.position.set(SX, 0, 0); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 90 }); sun.shadow.mapSize.set(2048, 2048);
  L.add(sun, sun.target, new THREE.HemisphereLight('#e8f4ff', '#a8b090', 1.7));
  shadows(g);
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.2) * FPS) / FPS;
  FRZ.c0 = T(14) + .3; FRZ.c1 = T(26) + .3; FRZ.s0 = T(37) + .3; FRZ.s1 = T(127) + .12; FRZ.f0 = T(73) + .3;
  const { scene } = ctx;
  scene.background = new THREE.Color('#8ac0f0');
  buildClass(scene); buildStreet(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.armY = new Arm3D(scene, cast.you); dyn.armL = new Arm3D(scene, cast.lina);
  dyn.spark = glow(scene, [0, 0, 0], '#ffffff', .5, 0);
  dyn.cam = cameraPath();
  for (const s of [T(14), T(26), T(37), T(73), T(127)]) dyn.cam.kick(s + .3, .22);

  // ---- sound cues (mix.py)
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['flash', -1], ['class', 13], ['night', 33], ['flash', 38], ['boy', 69], ['news', 86], ['choice', 116], ['beach', 127]]) cue(i < 0 ? 0 : i === 38 ? FRZ.s0 : T(i), 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  for (const s of [T(14), T(26), T(37), T(73), T(127)]) cue(s + .25, 'snap');
  for (const s of [FRZ.c0, FRZ.s0, FRZ.f0]) cue(s, 'freeze');
  for (const s of [FRZ.c1, FRZ.s1]) cue(s, 'unfreeze');
  cue(T(13) - .25, 'roomtone', { dur: FRZ.c0 - T(13) + .25 }); cue(FRZ.c1, 'roomtone', { dur: T(33) - FRZ.c1 });
  cue(T(33) - .3, 'traffic', { dur: FRZ.s0 - T(33) + .3 }); cue(T(69) - .25, 'traffic', { dur: FRZ.f0 - T(69) + .25, g: .6 });
  cue(T(48), 'sting', { g: .5 }); cue(T(55), 'heart', { dur: 3 }); cue(T(86), 'drone', { dur: T(97) - T(86), g: .7 });
  cue(T(108), 'snapfail'); cue(T(109) - .1, 'snapfail', { g: .7 });
  cue(FRZ.s1 + .5, 'horn'); cue(FRZ.s1 + .4, 'traffic', { dur: DUR - FRZ.s1 }); cue(T(130), 'chatter', { dur: DUR - T(130) }); cue(T(132) + .15, 'flap');
  cue(T(136) + .4, 'chime'); cue(T(151) + .25, 'click'); cue(T(154) + .1, 'pin');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale, 0); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = y > -.05; }
function gaze(cam, x, z, tx_, tz) {
  const vx = tx_ - x, vz = tz - z, cx = cam.position.x - x, cz = cam.position.z - z, n = Math.hypot(vx, vz) || 1, m = Math.hypot(cx, cz) || 1;
  const dot = (vx * cx + vz * cz) / n / m, ry = Math.atan2(cx, cz), side = (vx * Math.cos(ry) - vz * Math.sin(ry)) / n;
  return { back: dot < -.25, look: Math.max(-1, Math.min(1, side * 1.3)) };
}
const whereIs = x => x < 50 ? 'cls' : 'st';
const SNAPS = () => [T(14), T(26), T(37), T(73), T(127)];
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  if (t > T(132) - .2 && t < T(136)) { const bp = dyn.bird.position; cam.lookAt(lerp(BIRD[0], bp.x, .7), lerp(BIRD[1], bp.y, .7), lerp(BIRD[2], bp.z, .7)); }
  if (t > T(56) + .25 && t < T(61) - .2) { const k = ramp(t, T(56) + .1, T(61) - .1), lz = lerp(LINA0[1], LINA1[1], k); cam.position.set(SX + 3.0, 1.45, lz + .8); cam.lookAt(SX + .3, 1.0, lz); cam.fov = 52; cam.updateProjectionMatrix(); }
  if (THUMB) { cam.position.set(SX - .9, 1.45, 1.9); cam.lookAt(SX + .1, 1.1, -3); cam.fov = 50; cam.updateProjectionMatrix(); cp.moving = 0; }
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x), F = frozen(t) && !THUMB, FB = flash(t);
  for (const [n, s] of Object.entries(SETS)) { s.g.visible = s.L.visible = n === where; }
  for (const c of Object.values(cast)) c.hide();
  dyn.armY.hide(); dyn.armL.hide(); dyn.spark.material.opacity = 0;
  const bl = (seed, ...sw) => F ? 0 : blinkAt(t, seed, sw, FPS);
  let look = { focus: 4, coc: 2.0, range: 1.4, sat: 1.12, lift: [.04, .04, .06], bloom: 1.0, vignette: .35, tint: [1.02, 1.0, .97] };
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1); c.draw({ lit: -1, ...p }); return c; };
  const focusOn = (x, y, z, coc = 2.4, range = .8) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  // the snap: the hand up beside the head (2D arm), a white spark at the fingers
  const snapPose = (tt, s0) => tt > s0 - .5 && tt < s0 + .7;
  const snapHand = (arm, c, jig = 0) => { const h = c.toWorld(178, 300 + jig, .16); arm.set(1, h, { sag: .02 }); return h; };
  const sparkAt = (h, s0) => { const k = t - s0 - .22; if (k < 0 || k > .35 || !h) return; dyn.spark.position.copy(h); dyn.spark.scale.setScalar(.25 + k * 1.6); dyn.spark.material.opacity = (1 - k / .35) * .9; };
  const SNAP = [150, 15];

  // ================================================================ CLASS
  if (where === 'cls') {
    const w = wC(t);
    // the pencil: tossed up by the kid, stops at the top, falls on his desk
    const h0 = V(S1[0] + .25, 1.05, S1[1] + .1), top = V(S1[0] + .38, 1.62, S1[1] + .05), desk = V(S1[0] + .3, .76, S1[1] + .42);
    let pp, rot = 0;
    if (w < -.55) { pp = h0; rot = .3; }
    else if (w < 0) { const k = S(lin(w, -.55, 0)); pp = h0.clone().lerp(top, k); pp.y = lerp(h0.y, top.y, 1 - (1 - k) ** 2); rot = (w + .55) * 14; }
    else { const k = lin(w, 0, .5); pp = top.clone().lerp(desk, k); pp.y = top.y - (top.y - desk.y) * k * k; rot = w * 14; if (k >= 1) rot = Math.PI / 2; }
    dyn.pencil.position.copy(pp); dyn.pencil.rotation.set(0, 0, rot);
    dyn.pencilGlow.position.copy(pp); dyn.pencilGlow.material.opacity = F && t > T(20) - .2 && t < T(26) ? .35 + .15 * Math.sin(t * 6) : 0;
    const sn = SNAPS().find(s => snapPose(t, s));
    const you = put('you', YC[0], -.02, YC[1], { expr: t > T(32) ? 'grin' : F ? 'smile' : t > T(13) + .4 ? 'focused' : 'neutral', look: F ? .55 : .1, blink: blinkAt(t, 2, [], FPS), noArmR: !!sn });
    if (sn) sparkAt(snapHand(dyn.armY, you), sn);
    const g1 = gaze(cam, S1[0], S1[1], S1[0] + .3, S1[1] - 2);
    put('s1', S1[0], -.02, S1[1], { expr: F ? 'grin' : 'smile', look: F ? .3 : w < 0 ? .4 : g1.look * .5, lookY: w > -.6 && w < .5 ? -.8 : 0, blink: bl(7), armR: w > -.7 && w < .1 ? [40, 120] : undefined });
    put('s2', S2[0], -.02, S2[1], { expr: F ? 'surprised' : 'neutral', look: -.6, lookY: -.3, blink: bl(8), bob: F ? 0 : Math.sin(t * 2) * 4 });
    put('teacher', TCH[0], 0, TCH[1], { expr: 'neutral', look: .4, blink: bl(9), back: true, armR: [140, 20], lean: F ? 0 : Math.sin(w * 3) * 2 });
    if (cam.position.distanceTo(pp) < 2.2) focusOn(pp.x, pp.y, pp.z, 2.4, .5); else focusOn(YC[0], 1, YC[1], 1.6, 1.8);
    if (F) { look.tint = [.9, .98, 1.12]; look.sat = .5; look.lift = [.07, .09, .13]; look.vignette = .45; }
  }
  // ================================================================ STREET
  else {
    // traffic, people, the bird: each on the street clock (stopped while time is frozen)
    for (const c of dyn.cars) { const ww = wS(t, 0) - (FRZ.s0 - T(33) + 2); c.m.position.set(SX + c.x0 + c.dir * 6.5 * ww, 0, c.dir * 1.6); c.m.rotation.y = c.dir > 0 ? Math.PI : 0; }
    const wp = wS(t, T(130) - FRZ.s1) - (FRZ.s0 - T(33) + 2);
    const walkers = [['p1', -2.6, 4.95, 1], ['p2', 2.2, 5.6, -1], ['p3', -1.7, -5.3, 1], ['p4', 2.9, -4.9, -1]];
    for (const [n, x0, z, dir] of walkers) {
      const x = SX + x0 + dir * 1.2 * wp, ph = (wp * 1.2 + x0) * 5.5, g = gaze(cam, x, z, x + dir, z);
      put(n, x, 0, z, { expr: 'neutral', look: g.look, blink: bl(n.charCodeAt(1)), back: g.back, bob: -Math.abs(Math.sin(ph)) * 16, lean: dir * 4, armL: [12 + Math.sin(ph) * 22, 8], armR: [12 - Math.sin(ph) * 22, 8] });
    }
    // the bird: frozen mid-wingbeat; flies off at "finally flies"
    { const wb = wS(t, T(132) + .15 - FRZ.s1) - (FRZ.s0 - T(33) + 2), fly = t > T(132) + .15 && !FB;
      const bp = fly ? V(BIRD[0] + wb * 1.6, BIRD[1] + wb * 1.3 + wb * wb * .4, BIRD[2] - wb * .6) : V(BIRD[0] + wb * 1.3, BIRD[1] + Math.sin(wb * 3) * .1, BIRD[2]);
      dyn.bird.position.copy(bp); dyn.bird.lookAt(cam.position); dyn.bird.paint(Math.sin(wb * 13) > 0 ? 1 : 0, Math.sin(wb * 13) > 0); dyn.bird.visible = true; }
    dyn.dust.material.opacity = F && !FB ? .55 : 0;
    // Lina
    let L = LINA0, lExpr = 'neutral', lLook = 0, lRun = 0, lArmR, lSweat = 0, lBob = 0, lTilt = 0;
    const turn = ramp(t, T(9), T(11));
    if (t < T(13)) { lExpr = 'worried'; lLook = lerp(-.8, gaze(cam, L[0], L[1], cam.position.x, cam.position.z).look, turn); }
    else if (t < T(56)) { lExpr = t > T(48) ? 'surprised' : 'worried'; lLook = t > T(48) ? lerp(-.8, 0, ramp(t, T(48), T(49) + .2)) : -.8; }
    else if (t < T(61) && !FB) { const k = ramp(t, T(56) + .1, T(61) - .1); L = [lerp(LINA0[0], LINA1[0], k), lerp(LINA0[1], LINA1[1], k)]; lRun = k > 0 && k < 1 ? 1 : 0; lExpr = 'worried'; lSweat = 1; }
    else if (FB) { L = LINA0; lExpr = t > FRZ.f0 + .6 ? 'surprised' : 'smile'; lLook = t > FRZ.f0 + .6 ? Math.sin(t * 1.5) * .7 : .2; }
    else { L = LINA1; lExpr = t > T(136) ? 'laugh' : t > T(127) + .2 ? 'surprised' : t > T(116) ? 'focused' : 'worried'; lSweat = t < T(116) && t > T(86) ? 1 : 0; lLook = t > T(116) ? -.5 : -.3; lBob = t > T(136) ? Math.abs(Math.sin(t * 9)) * -14 : 0; lTilt = t > T(136) ? Math.sin(t * 4.5) * 4 : 0; }
    const lSnapFail = t > T(104) + .3 && t < T(116);
    const lSnap = (FB && snapPose(t, T(73))) || (t > T(116) && t < T(128) + .4) || lSnapFail;
    if (lSnap) lArmR = SNAP;
    const gl = gaze(cam, L[0], L[1], L[0], L[1] + 3);
    const lina = put('lina', L[0], 0, L[1], { expr: lExpr, look: lRun ? gl.look : lLook, blink: t > T(13) && t < T(56) ? bl(5) : blinkAt(t, 5, [], FPS), back: lRun && gl.back,
      bob: lRun ? -Math.abs(Math.sin(t * 12)) * 26 : lBob, lean: lRun ? 8 : 0, tilt: lTilt, noArmR: !!lArmR, sweat: lSweat });
    const lh = lArmR ? snapHand(dyn.armL, lina, lSnapFail ? Math.sin(t * 28) * 6 : 0) : null;
    if (FB) sparkAt(lh, T(73)); if (t > T(127) - .3) sparkAt(lh, T(127));
    // you
    if (!FB) {
      const yExpr = t > T(136) ? 'smile' : t > T(116) ? 'focused' : t > T(42) ? 'surprised' : 'focused';
      const g = gaze(cam, YOU0[0], YOU0[1], LINA0[0], LINA0[1]);
      const sn = snapPose(t, T(37)) ? T(37) : 0;
      const holding = t > T(118) && t < T(128) + .4;
      const you = put('you', YOU0[0], 0, YOU0[1], { expr: yExpr, look: t > T(56) ? .55 : g.look, blink: bl(4), back: t < T(56) && t > T(33) && g.back && false, noArmR: holding || !!sn });
      if (sn) sparkAt(snapHand(dyn.armY, you), sn);
      if (holding) { const h = lh; if (h) { const k = ramp(t, T(118), T(120)); const rest = you.toWorld(70, 560, .05); dyn.armY.set(1, rest.clone().lerp(h.clone().add(V(-.04, -.02, .04)), k), { sag: .04 }); } }
    }
    if (t < T(13)) focusOn(LINA0[0], 1.1, LINA0[1], 2.2, 1.0);
    else if (t > T(89) && t < T(97)) focusOn(BIRD[0], BIRD[1], BIRD[2], 2.4, .6);
    else if (t > T(41) && t < T(56) || FB) focusOn(LINA0[0], 1.1, LINA0[1], 2.0, 1.2);
    else if (t > T(56) && t < T(61)) focusOn(SX, 1, 0, 1.4, 4);
    else focusOn(SX - .1, 1.1, 4.4, 1.8, 1.0);
    look.sat = 1.15; look.bloom = 1.05;
    if (F && !FB) { look.tint = [.9, .98, 1.12]; look.sat = .5; look.lift = [.07, .09, .13]; look.vignette = .45; look.bloom = 1.1; }
    if (FB) { look.tint = [1.18, 1.0, .78]; look.sat = F ? .18 : .4; look.lift = [.08, .06, .03]; look.vignette = .6; }
    if (t > T(136)) { look.tint = [1.08, 1.0, .9]; look.bloom = 1.12; }
  }
  // the snap flash
  for (const s of SNAPS()) if (t > s + .2 && t < s + .5) look.flash = .18 * (1 - lin(t, s + .2, s + .5));
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
  const txt = (text, x, y, size, col = '#ffffff', a = 1) => { g.save(); g.globalAlpha = a; g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); g.restore(); };
  const F = frozen(t), FB = flash(t);
  // the stopped world: a thin cold frame
  if (F && !FB) { g.save(); g.strokeStyle = 'rgba(200,230,255,.55)'; g.lineWidth = 10 * s; g.strokeRect(20 * s, 20 * s, Wd - 40 * s, H - 40 * s); g.restore(); }
  if (FB) { g.save(); g.fillStyle = 'rgba(60,40,20,.12)'; for (let y = (t * 90) % 6; y < H; y += 6 * s) g.fillRect(0, y, Wd, 1.5 * s); g.restore();
    txt('3 YEARS AGO', Wd * .5, H * .165, 62, '#ffe0a8', Math.min(1, (t - T(69) + .25) * 4)); }
  // hook title
  if (t < T(13) - .15) { const a = Math.min(1, t * 8 + .5, (T(13) - .15 - t) * 5);
    txt('WHAT IF YOU COULD', Wd * .5, H * .16, 72, '#ffffff', a); txt('STOP TIME?', Wd * .5, H * .225, 110, '#9ad8ff', a); }
  // SNAP!
  for (const sn of [T(14), T(26), T(37), T(73), T(127)]) if (t > sn + .2 && t < sn + .85) { const k = (t - sn - .2) / .65; txt('SNAP!', Wd * .5, H * .33, 120 * (1.3 - .3 * Math.min(1, k * 5)), '#ffffff', 1 - Math.max(0, k - .6) * 2.5); }
  if (t > T(108) && t < T(110) + .3) { const k = Math.min(1, (t - T(108)) * 5); txt('*no sound*', Wd * .5, H * .33, 64, '#c8d8e8', k * Math.min(1, (T(110) + .3 - t) * 4)); }
  if (t > T(68) - .2 && t < T(69) - .3) { const k = Math.min(1, (t - T(68) + .2) * 6); txt('LINA', Wd * .5, H * .6, 96, '#f2c230', k); }
  if (t > T(86) - .1 && t < T(89) - .2) { const k = Math.min(1, (t - T(86) + .1) * 5); txt('1,095 DAYS', Wd * .5, H * .3, 104, '#ffffff', k); txt('ALONE', Wd * .5, H * .36, 70, '#9ad8ff', Math.min(1, (t - T(88)) * 5)); }
  // the clock (top right): runs with the world, stops with it
  { let txt2, frz = F && !THUMB;
    const base = t < T(33) - .25 && !(t < T(13) - .25) ? 11 * 3600 + 42 * 60 + 5 : 16 * 3600 + 17 * 60 + 2;
    let sec = t < T(33) - .25 && !(t < T(13) - .25) ? wC(t) + 30 : wS(t) - (FRZ.s0 - T(33) + 2);
    const hms = v => { v = Math.floor(base + v); const h = Math.floor(v / 3600) % 12 || 12, m = Math.floor(v / 60) % 60, se = ((v % 60) + 60) % 60; return `${h}:${String(m).padStart(2, '0')}:${String(se).padStart(2, '0')}`; };
    txt2 = (frz ? '|| ' : '▶ ') + hms(sec);
    if (t > T(86) - .25 && t < T(127) + .12) txt2 = '|| 3 YEARS';
    g.save(); g.translate(Wd * .78, H * .06); g.fillStyle = frz ? 'rgba(30,60,110,.85)' : 'rgba(18,12,32,.75)'; g.beginPath(); g.roundRect(-170 * s, -46 * s, 340 * s, 92 * s, 22 * s); g.fill();
    g.font = `900 ${44 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = frz ? '#bfe4ff' : '#ffffff'; g.fillText(txt2, 0, 3 * s); g.restore(); }
  drawBadge(g, Wd, H, 'WHAT IF #10');
  drawCta(g, t, T(116), Wd, H, 'Follow, you pick the next What If', { y: .27 });
  // the like ask
  if (t > T(146) && t < T(154)) {
    const k = Math.min(1, (t - T(146)) * 4, (T(154) - t) * 5), clicked = t > T(151) + .25, pop = clicked ? 1 + .25 * Math.max(0, 1 - (t - T(151) - .25) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .26); g.scale(pop * s, pop * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4);
    g.restore();
    if (!clicked) { const cx = Wd * .5 + (1 - S(lin(t, T(146), T(151) + .2))) * 220 * s + 120 * s, cy = H * .26 + 60 * s; g.save(); g.globalAlpha = k; g.fillStyle = '#fff'; g.strokeStyle = '#120c20'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 70 * s); g.lineTo(cx + 18 * s, cy + 54 * s); g.lineTo(cx + 34 * s, cy + 84 * s); g.lineTo(cx + 46 * s, cy + 78 * s); g.lineTo(cx + 30 * s, cy + 48 * s); g.lineTo(cx + 52 * s, cy + 48 * s); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  }
  // the vote for the next What If
  const hiA = t > T(162) && t < T(169) ? 1 : t > T(175) && t < TE(175) + .2 ? 1 : 0, hiB = t > T(169) && t < T(174) ? 1 : t > T(177) && t < TE(177) + .2 ? 1 : 0;
  drawPoll(g, t, T(154) + .1, DUR + 1, Wd, H, 'NEXT WHAT IF? COMMENT A OR B', { a: 'BODY SWAP', b: 'INVISIBLE', colors: ['#e05a3a', '#2a9ad8'], hi: [hiA, hiB], arrow: t > T(174), y: .2 });
}
