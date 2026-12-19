// gorunmez ("What if you could turn invisible?") — What If #11, a standalone vertical Short (~52 s) that ends inside the story and
// closes with a vote for the NEXT What If (A fly / B talk to animals). Two sets: CINEMA (x 0, a bright day street with a red cinema
// and its lobby: the popcorn bucket floats out by itself) and STORE (x 200, a night corner shop: a masked robber, the cashier, your mom
// in line; you hold your breath for 40 seconds, tie his laces, press the alarm, breathe out, he lunges and falls, the police come in).
// Invisible = the card fades to a faint cyan ghost (so the viewer still sees you), cheeks puffed (Toon `puff`, `strain`).
// No hard cuts: glides and whips. Words by index T(i).
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow } from '/engine/src/fx.js';
import { drawBadge, drawCta, drawPoll } from '/engine/src/engage.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey, skyDome } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'gorunmez';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 52;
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
  mom: { hat: 'long', hatBack: true, hairColor: '#6a3a20', cloth: '#2aa8a0', clothDark: '#1a7872', height: 1.74 },
  robber: { hat: 'hood', hatBack: true, hatColor: '#2c2c36', mask: true, cloth: '#3a3a46', clothDark: '#22222a', boots: '#1a1a1a', height: 1.86 },
  cashier: { hat: 'hair', hairColor: '#d8a040', cloth: '#3a7ad8', clothDark: '#24509a', glasses: true, height: 1.72 },
  usher: { hat: 'hair', hairColor: '#1a1a1a', cloth: '#c8283a', clothDark: '#901a28', height: 1.72 },
  woman: { hat: 'long', hatBack: true, hairColor: '#c8702a', cloth: '#e86aa0', clothDark: '#b04a78', height: 1.7 },
  man: { hat: 'hair', hairColor: '#2a1a14', cloth: '#3aa070', clothDark: '#267050', height: 1.78 },
  pol1: { hat: 'police', cloth: '#2a3a6a', clothDark: '#1a2648', height: 1.84 },
  pol2: { hat: 'police', cloth: '#2a3a6a', clothDark: '#1a2648', height: 1.8 },
};
const CX = 0, ST = 200;
// cinema: you outside on the sidewalk (hook), at the counter inside, back out
const YH = [CX + .45, -4.7], WOM = [CX - .5, -5.2], YL = [CX + .15, -10.45], USH = [CX + .35, -12.0], MAN = [CX - 1.9, -9.6];
// store
const ROB0 = [ST - 3.6, 1.55], ROB = [ST - .55, -1.0], CASH = [ST - .4, -2.4], MOM = [ST + .8, -.95], YS = [ST + 1.45, -.25];
const YT = [ST - .2, -.55], YK = [ST - .25, -.72], YA = [ST + .42, -.98], YB = [ST + .4, -.5];
const BTN = V(ST + .42, .52, -1.33);

// ---------------------------------------------------------------- the timeline
// the ghost: [vanish, appear] intervals; the cheeks puff from `p0` on
const GH = [];
function ghost(t) {
  let g = 0, fl = 0, sw = 0;
  for (const [a, b] of GH) {
    g = Math.max(g, ramp(t, a - .05, a + .25) * (1 - ramp(t, b - .08, b + .2)));
    fl = Math.max(fl, Math.max(0, 1 - Math.abs(t - a) / .18), Math.max(0, 1 - Math.abs(t - b) / .18));
    sw = Math.max(sw, (t > a - .3 ? 1 - lin(t, a, a + .7) : 0) * (t < a + .7 ? 1 : 0), (t > b - .3 ? 1 - lin(t, b, b + .7) : 0) * (t < b + .7 ? 1 : 0));
  }
  return { g, fl, sw };
}
// the air counter: 0 at the vanish in the store, 10 / 20 / 30 / 40 on the spoken words
let AIR = [];
function air(t) { for (let i = 1; i < AIR.length; i++) if (t < AIR[i][0]) return lerp(AIR[i - 1][1], AIR[i][1], lin(t, AIR[i - 1][0], AIR[i][0])); return 40; }

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 46, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 46, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
function cameraPath() {
  const k = [
    // hook: a fast push on you outside the cinema, you vanish, the bucket floats at the camera, the woman faints, you pop back
    K(0, [CX + 1.0, 1.4, -.9], [YH[0] - .1, 1.0, YH[1]], 44, { creep: .02 }),
    K(.5, [CX + .7, 1.32, -1.9], [YH[0] - .2, 1.0, YH[1]], 48, { dur: .5 }),
    K(1.7, [CX + .45, 1.3, -1.45], [CX - .05, .95, -4.0], 54, { dur: 1.0 }),
    K(T(12), [CX + .05, 1.35, -1.25], [CX - .2, 1.0, -4.3], 54, { dur: T(12) - 2.3 }),
    // the lobby: you at the counter, breathing in
    W_(T(13), [CX + 1.6, 1.4, -8.6], [CX + .1, 1.0, -10.6], 52),
    K(T(18), [CX + .95, 1.3, -8.75], [CX + .15, 1.05, -10.45], 46, { dur: T(18) - T(13) - .5 }),
    // the bucket floats out: the camera backs out through the door, the bucket follows it
    K(T(19) + .3, [CX + .2, 1.45, -7.9], [CX + .1, 1.0, -10.4], 54, { dur: .7 }),
    K(T(30), [CX + .1, 1.45, -2.6], [CX, 1.0, -6.0], 54, { dur: T(30) - T(19) - .3 }),
    // breathe out: you on the sidewalk, easy
    K(T(37) - .3, [CX + .1, 1.3, -3.0], [CX, 1.05, -5.2], 44, { dur: T(37) - T(31) }),
    // the store at night: wide, the robber comes in through the side door
    W_(T(37), [ST + .6, 1.5, 2.2], [ST - 3.2, 1.1, 1.3], 54, { creep: .05 }),
    K(T(45), [ST + .9, 1.5, 2.3], [ST - 2.4, 1.05, .9], 54, { dur: T(45) - T(41) }),
    K(T(51) - .25, [ST + 1.2, 1.5, 2.1], [ST - .7, 1.05, -.9], 52, { dur: T(51) - T(45) - .25 }),
    W_(T(51), [ST - .4, 1.45, 1.15], [ROB[0], 1.18, ROB[1]], 46, { creep: .1 }),
    // he grabs the cashier
    W_(T(53), [ST - 2.3, 1.5, 1.25], [ST - .45, 1.15, -1.7], 48),
    // your mom is next in line
    W_(T(57), [ST + 1.75, 1.35, 1.55], [ST + 1.0, 1.0, -.7], 50, { creep: .08 }),
    // so what can a kid do?
    W_(T(64), [YS[0] + .1, 1.22, YS[1] + 1.85], [YS[0], 1.0, YS[1]], 46, { creep: .1 }),
    // breathe in, walk right up to him
    W_(T(72) + .45, [ST + 1.0, 1.45, 2.0], [ST + .5, .95, -.6], 52),
    K(T(79) - .2, [ST + .75, 1.45, 2.1], [ST - .35, .95, -.8], 52, { dur: T(79) - T(73) }),
    // forty seconds of air
    W_(T(79), [YT[0] + .55, 1.25, YT[1] + 2.35], [YT[0] - .15, 1.0, YT[1]], 46, { creep: .1 }),
    // ten: the laces, low at his feet
    W_(T(87), [ST + .55, .6, 1.05], [ROB[0] + .15, .3, ROB[1]], 48, { creep: .08 }),
    // twenty: the alarm under the counter
    W_(T(94), [ST + 1.25, .85, .95], [BTN.x - .1, .55, BTN.z], 46, { creep: .08 }),
    // thirty: your lungs are burning
    W_(T(102), [YB[0] + .15, 1.22, YB[1] + 2.3], [YB[0], 1.0, YB[1]], 44, { creep: .12 }),
    // he turns around: over your shoulder at him
    W_(T(107), [ST + .75, 1.32, .55], [ROB[0], 1.2, ROB[1]], 44),
    K(T(113), [ST + .45, 1.3, .1], [ROB[0], 1.25, ROB[1]], 38, { dur: T(113) - T(110) }),
    // forty: you breathe out, he sees a kid, lunges, falls
    W_(T(114) + .3, [ST - .1, 1.4, 2.05], [ST - .05, .95, -.75], 52, { creep: .05 }),
    K(T(125) + .2, [ST + .15, 1.85, 2.4], [ST + .05, .55, -.75], 52, { dur: 1.0 }),
    // the police come in through the door
    W_(T(130), [ST + 1.0, 1.75, 2.7], [ST - 1.0, .6, -.4], 54, { creep: .05 }),
    // your mom hugs you
    W_(T(138), [YB[0] + .25, 1.35, YB[1] + 2.9], [YB[0] + .2, 1.05, YB[1]], 50, { creep: .08 }),
    K(T(150), [YB[0] + .22, 1.3, YB[1] + 2.55], [YB[0] + .2, 1.08, YB[1]], 48, { dur: T(150) - T(146) }),
    // the asks: a slow pull back
    K(DUR, [YB[0] + .2, 1.55, YB[1] + 3.4], [YB[0] + .1, 1.0, YB[1]], 52, { dur: DUR - T(151) - .5 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- textures and props
function screenCard(w, h, pw, draw, { gain = 1.1, layer = 0 } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.layers.set(layer); mesh.userData.noShadow = true;
  let key = null;
  mesh.paint = (k, ...a) => { if (k === key) return; key = k; draw(g, c.width, c.height, ...a); t.needsUpdate = true; };
  return mesh;
}
function asphaltTex() { const [c, g] = cv(512, 512); g.fillStyle = D('#4a4a52'); g.fillRect(0, 0, 512, 512); const R = rng(9);
  for (let k = 0; k < 1500; k++) { g.fillStyle = D(R() < .5 ? '#55555e' : '#3e3e46', .7); g.fillRect(R() * 512, R() * 512, 2, 2); }
  g.fillStyle = D('#f4e8a0'); for (let x = 0; x < 512; x += 128) g.fillRect(x, 250, 70, 12);
  return tx(c, [24, 1]); }
function slabTex() { const [c, g] = cv(256, 256); g.fillStyle = D('#c8c4bc'); g.fillRect(0, 0, 256, 256); g.strokeStyle = D('#a8a49c'); g.lineWidth = 3;
  for (let x = 0; x <= 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } g.beginPath(); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke(); return tx(c, [40, 1]); }
function checkerTex(a, b, rep) { const [c, g] = cv(128, 128); g.fillStyle = D(a); g.fillRect(0, 0, 128, 128); g.fillStyle = D(b); g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); return tx(c, rep); }
function carpetTex() { const [c, g] = cv(256, 256); g.fillStyle = D('#a01e34'); g.fillRect(0, 0, 256, 256); g.fillStyle = D('#f2c230', .55);
  for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) { g.beginPath(); g.arc(x + 32 + (y % 128 ? 32 : 0), y + 32, 7, 0, 6.29); g.fill(); } return tx(c, [6, 6]); }
function starWallTex() { const [c, g] = cv(256, 256); g.fillStyle = D('#3a2458'); g.fillRect(0, 0, 256, 256); const R = rng(3);
  g.fillStyle = D('#f2d870', .8); for (let k = 0; k < 26; k++) { const x = R() * 256, y = R() * 256, r = 3 + R() * 5; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, rr = i % 2 ? r * .45 : r; g.lineTo(x + Math.sin(a) * rr, y - Math.cos(a) * rr); } g.fill(); }
  return tx(c, [4, 2]); }
function tileTex() { const [c, g] = cv(128, 128); g.fillStyle = D('#dcefe6'); g.fillRect(0, 0, 128, 128); g.strokeStyle = D('#b8d4c8'); g.lineWidth = 3; g.strokeRect(0, 0, 64, 64); g.strokeRect(64, 64, 64, 64); g.strokeRect(64, 0, 64, 64); g.strokeRect(0, 64, 64, 64); return tx(c, [10, 3]); }
const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
function drawMarquee(g, w, h, on) {
  g.fillStyle = D('#1a1024'); g.fillRect(0, 0, w, h); g.strokeStyle = D('#f2c230'); g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
  for (let x = 30; x < w - 20; x += 44) for (const y of [24, h - 24]) { g.fillStyle = (x / 44 + (on ? 1 : 0)) % 2 < 1 ? '#fff6c8' : '#e8a020'; g.beginPath(); g.arc(x, y, 9, 0, 6.29); g.fill(); }
  g.fillStyle = D('#ff4a5a'); g.font = `900 ${h * .44}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CINEMA', w / 2, h / 2 + 4);
}
function drawPoster(g, w, h, kind) {
  const bg = kind ? ['#2a6ad8', '#0a1a48'] : ['#f2a030', '#8a2010']; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#f2c230'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
  if (kind) { g.fillStyle = '#e8e8f4'; g.beginPath(); g.arc(w / 2, h * .42, w * .26, 0, 6.29); g.fill(); g.fillStyle = '#1a1a2a'; g.fillRect(w * .32, h * .38, w * .36, h * .06); g.fillStyle = '#ff4a5a'; g.fillRect(w * .36, h * .39, w * .08, h * .04); g.fillRect(w * .56, h * .39, w * .08, h * .04); }
  else { g.fillStyle = '#1a1a1a'; g.beginPath(); g.ellipse(w / 2, h * .45, w * .24, w * .2, 0, 0, 6.29); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * w * .2, h * .35); g.lineTo(w / 2 + s * w * .1, h * .25); g.lineTo(w / 2 + s * w * .04, h * .35); g.fill(); }
    g.fillStyle = '#7af07a'; for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * w * .09, h * .43, w * .04, 0, 6.29); g.fill(); } }
  g.fillStyle = '#ffffff'; g.font = `900 ${w * .15}px ${FONT}`; g.textAlign = 'center'; g.fillText(kind ? 'ROBO 3' : 'SPACE CAT', w / 2, h * .82);
}
function drawMenu(g, w, h) {
  g.fillStyle = D('#14101e'); g.fillRect(0, 0, w, h); g.fillStyle = D('#ffd23a'); g.font = `900 ${h * .2}px ${FONT}`; g.textAlign = 'center'; g.fillText('SNACKS', w / 2, h * .25);
  g.font = `700 ${h * .12}px Arial`; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText('POPCORN', w * .08, h * .52); g.fillText('SODA', w * .08, h * .76); g.fillText('NACHOS', w * .55, h * .52); g.fillText('CANDY', w * .55, h * .76);
}
function drawSign(g, w, h) { g.fillStyle = D('#14101e'); g.fillRect(0, 0, w, h); g.fillStyle = D('#5af0a0'); g.font = `900 ${h * .55}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OPEN 24/7', w / 2, h / 2 + 3); }
function drawNight(g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1230'); gr.addColorStop(.6, '#1a2650'); gr.addColorStop(1, '#2a2a3a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const R = rng(5); for (let i = 0; i < 6; i++) { const x = i * w / 6 + 10, bh = h * (.35 + R() * .25); g.fillStyle = '#121a30'; g.fillRect(x, h * .72 - bh, w / 6 - 20, bh);
    for (let y = h * .72 - bh + 20; y < h * .68; y += 46) for (let xx = x + 14; xx < x + w / 6 - 40; xx += 40) if (R() < .45) { g.fillStyle = '#f2d890'; g.fillRect(xx, y, 18, 22); } }
  g.fillStyle = '#2e2e38'; g.fillRect(0, h * .72, w, h * .28); g.fillStyle = '#f4e8a0'; for (let x = 0; x < w; x += 120) g.fillRect(x, h * .86, 60, 8);
}
function popcorn(parent) {
  const g = new THREE.Group(); parent.add(g);
  const [c, gx] = cv(128, 64); for (let i = 0; i < 8; i++) { gx.fillStyle = i % 2 ? '#ffffff' : '#e0283a'; gx.fillRect(i * 16, 0, 16, 64); }
  const t = tx(c); const b = new THREE.Mesh(new THREE.CylinderGeometry(.115, .08, .22, 18, 1, true), new THREE.MeshBasicMaterial({ map: t, color: HDR(1.05, 1.05, 1.05), side: THREE.DoubleSide }));
  b.position.y = .11; g.add(b);
  const k = new THREE.MeshBasicMaterial({ color: HDR(1.15, 1.05, .8) }), R = rng(2);
  for (let i = 0; i < 22; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.026 + R() * .012, 8, 6), k); const a = R() * 6.283, r = R() * .095; s.position.set(Math.cos(a) * r, .22 + R() * .06 - r * .25, Math.sin(a) * r); g.add(s); }
  g.traverse(o => { o.layers.set(1); o.userData.noShadow = true; });
  return g;
}
// the swirl of specks around a vanishing / appearing card
function makeSwirl(scene, H) {
  const sm = new Smoke(scene, { color: '#8af0ff', maxPoints: 700, H, additive: true }), c = { x: 0, y: 0, z: 0, s: 0, h: 1.5 };
  for (let k = 0; k < 6; k++) sm.wisps.push({ n: 80, size: .045, alpha: 1, seed: k, speed: .7, on: () => c.s > .01, fade: () => c.s,
    path: (u, t) => { const a = u * 9 + t * 6 + k * 1.047, r = (.5 - .28 * u) * (.7 + .3 * c.s); return [c.x + Math.cos(a) * r, c.y + u * c.h, c.z + Math.sin(a) * r]; } });
  const gl = glow(scene, [0, 0, 0], '#7ae8ff', 1, 0), fl = glow(scene, [0, 0, 0], '#ffffff', 1, 0);
  return { sm, set(x, y, z, st, h = 1.5) { c.x = x; c.y = y; c.z = z; c.h = h; c.s = st.sw;
    gl.position.set(x, y + h * .55, z); gl.scale.setScalar(.9 + st.sw * .3 + st.fl * .5); gl.material.opacity = Math.min(.6, st.sw * .3 + st.fl * .45);
    fl.position.set(x, y + h * .55, z); fl.scale.setScalar(.25 + st.fl * .6); fl.material.opacity = st.fl * .55; },
    off() { c.s = 0; gl.material.opacity = 0; fl.material.opacity = 0; } };
}

// ---------------------------------------------------------------- the sets
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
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
  return c;
}
function buildCinema(scene) {
  const { g, L } = newSet(scene, 'cin');
  plane(140, 7, painted(asphaltTex()), CX, 0, 0, g, { rx: -Math.PI / 2 });
  for (const s of [-1, 1]) { plane(140, 3.4, painted(slabTex()), CX, .14, s * 5.2, g, { rx: -Math.PI / 2 }); box(140, .15, .18, flat('#a8a49c'), CX, .075, s * 3.55, g); }
  plane(140, 30, flat('#7ab860'), CX, .01, 22, g, { rx: -Math.PI / 2 });
  const sky = skyDome(70, [[0, '#3a82e0'], [.5, '#86c4f4'], [.85, '#d8f0ff'], [1, '#fff4d8']], {}); sky.position.set(CX, -2, 0); g.add(sky);
  const cols = ['#f0b8a0', '#c8d8e8', '#f4e0a8', '#d8e8c0', '#e8d8f0', '#e8c8a0'];
  for (let i = 0; i < 12; i++) { const x = CX - 42 + i * 7.5; if (Math.abs(x - CX) > 7.5) house(g, x, -9.5, 5.2, i % 3 ? 3.6 : 5.4, cols[i % 6], i % 2 ? '#a04a3a' : '#5a5a6a', 1);
    house(g, x + 3.5, 9.6, 5.2, i % 2 ? 3.6 : 5.4, cols[(i + 3) % 6], i % 2 ? '#5a5a6a' : '#a04a3a', -1); }
  for (let i = 0; i < 14; i++) { const x = CX - 40 + i * 6.1; if (Math.abs(x - CX) > 6) tree(g, x, -6.6, .9 + (i % 3) * .1); }
  // parked cars across the street
  for (const [x, col] of [[-5.5, '#3a7ad8'], [4.2, '#f2c230'], [9.8, '#e8e8ee']]) { const c = car(g, col); c.position.set(CX + x, 0, 2.4); }
  // the cinema: a red front with an open double door, a lit marquee, two posters
  const red = flat('#c0283a'), fz = -6.9;
  box(3.1, 4.4, .25, red, CX - 2.55, 2.2, fz, g); box(3.1, 4.4, .25, red, CX + 2.55, 2.2, fz, g); box(2.0, 1.8, .25, red, CX, 3.5, fz, g);
  for (const s of [-1, 1]) { box(.12, 2.6, .3, flat('#f2c230'), CX + s * 1.0, 1.3, fz, g); const d = box(.06, 2.5, .9, flat('#d8e8f0', { transparent: true, opacity: .35 }), CX + s * 1.0, 1.25, fz + .45, g); d.rotation.y = s * .2; }
  box(2.12, .12, .3, flat('#f2c230'), CX, 2.6, fz, g);
  dyn.marq = screenCard(4.2, 1.05, 900, drawMarquee, { gain: 1.25 }); dyn.marq.position.set(CX, 3.6, fz + .2); g.add(dyn.marq);
  for (const [s, k] of [[-1, 0], [1, 1]]) { const p = screenCard(1.0, 1.45, 300, drawPoster, { gain: 1.15 }); p.position.set(CX + s * 2.35, 1.55, fz + .14); g.add(p); p.paint(k, k); }
  box(8.4, .3, .5, flat('#8a1a28'), CX, 4.55, fz, g);
  // the lobby behind it
  plane(7, 5.6, painted(carpetTex()), CX, .005, -9.7, g, { rx: -Math.PI / 2 });
  plane(7, 3.6, painted(starWallTex()), CX, 1.8, -12.5, g);
  for (const s of [-1, 1]) plane(5.6, 3.6, painted(starWallTex()), CX + s * 3.5, 1.8, -9.7, g, { ry: -s * Math.PI / 2 });
  plane(7, 5.6, flat('#2a1a3a'), CX, 3.6, -9.7, g, { rx: Math.PI / 2 });
  box(2.8, 1.02, .6, flat('#f2c230'), CX + .3, .51, -11.3, g); box(2.9, .06, .7, flat('#c0283a'), CX + .3, 1.04, -11.3, g);
  const pm = box(.55, .6, .45, new THREE.MeshBasicMaterial({ color: HDR(1.3, 1.15, .6), transparent: true, opacity: .55 }), CX - .65, 1.37, -11.35, g); pm.userData.noShadow = true;
  box(.6, .08, .5, flat('#c0283a'), CX - .65, 1.71, -11.35, g);
  const mn = screenCard(2.2, .9, 600, drawMenu, { gain: 1.2 }); mn.position.set(CX + .3, 2.45, -12.45); g.add(mn); mn.paint(1);
  dyn.cBucket = popcorn(g); dyn.cBucket.position.set(YL[0] + .25, 1.07, -11.12);
  dyn.hBucket = popcorn(g);
  L.add(pointKey('#ffe8c8', 5, [CX + .3, 3.2, -9.6], { far: 12 }), new THREE.PointLight('#ffb070', 3, 8, 1));
  L.children[1].position.set(CX + .3, 2.2, -11.6);
  const sun = new THREE.DirectionalLight('#fff0d8', 1.9); sun.position.set(CX + 10, 40, 14); sun.target.position.set(CX, 0, -3); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 }); sun.shadow.mapSize.set(2048, 2048);
  L.add(sun, sun.target, new THREE.HemisphereLight('#e8f4ff', '#a8b090', 1.6));
  shadows(g);
}
function buildStore(scene) {
  const { g, L } = newSet(scene, 'sto');
  const W2 = 3.5, D2 = 3, H = 3, wall = () => painted(tileTex());
  plane(7, 6, painted(checkerTex('#f2f2ee', '#c8d4dc', [12, 10])), ST, 0, 0, g, { rx: -Math.PI / 2 });
  plane(7, H, wall(), ST, H / 2, -D2, g);
  plane(6, H, wall(), ST + W2, H / 2, 0, g, { ry: -Math.PI / 2 });
  plane(7, H, wall(), ST, H / 2, D2, g, { ry: Math.PI });
  // the left wall with the door (z 1.0..2.2): the night street outside
  plane(4.0, H, wall(), ST - W2, H / 2, -1.0, g, { ry: Math.PI / 2 }); plane(.8, H, wall(), ST - W2, H / 2, 2.6, g, { ry: Math.PI / 2 }); plane(1.2, .8, wall(), ST - W2, 2.6, 1.6, g, { ry: Math.PI / 2 });
  for (const z of [1.0, 2.2]) box(.12, 2.2, .1, flat('#8a9aa8'), ST - W2, 1.1, z, g);
  const nb = screenCard(16, 7, 1200, drawNight, { gain: .8 }); nb.position.set(ST - 9, 2.4, 1.4); nb.rotation.y = Math.PI / 2; g.add(nb); nb.paint(1);
  plane(10, 10, flat('#26262e'), ST - 6, -.01, 1.4, g, { rx: -Math.PI / 2 });
  plane(7, 6, flat('#f4f4f0'), ST, H, 0, g, { rx: Math.PI / 2 });
  for (const x of [-1.6, 0, 1.6]) { const s = box(.25, .04, 4.6, new THREE.MeshBasicMaterial({ color: HDR(1.6, 1.65, 1.7) }), ST + x, H - .03, 0, g); s.userData.noShadow = true; }
  // the counter (left), the register, the alarm button under its lip, shelves behind the cashier
  box(2.2, 1.0, .6, flat('#e8e0d0'), ST - .45, .5, -1.65, g); box(2.3, .06, .7, flat('#5a6a78'), ST - .45, 1.02, -1.65, g);
  box(1.6, .05, .1, flat('#e05a3a'), ST - .45, .82, -1.34, g);
  box(.42, .28, .34, flat('#2a2a32'), ST - .2, 1.19, -1.7, g); box(.32, .18, .03, new THREE.MeshBasicMaterial({ color: HDR(.4, 1.3, .8) }), ST - .2, 1.42, -1.62, g);
  dyn.btn = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .03, 16), new THREE.MeshBasicMaterial({ color: HDR(1.0, .15, .12) })); dyn.btn.rotation.x = Math.PI / 2; dyn.btn.position.copy(BTN); g.add(dyn.btn);
  box(.16, .16, .03, flat('#e8e8e8'), BTN.x, BTN.y, BTN.z - .02, g);
  dyn.btnGlow = glow(scene, [BTN.x, BTN.y, BTN.z + .03], '#ff3030', .25, 0);
  const R = rng(8), pcol = ['#e05a3a', '#f2c230', '#3a7ad8', '#5aa860', '#e86aa0', '#8a5ac8', '#f0f0f0', '#2aa8a0'];
  const shelf = (x, z, w, ry, rows = 4) => { const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s);
    box(w, 2.0, .45, flat('#8a96a4'), 0, 1.0, 0, s);
    for (let r = 0; r < rows; r++) { const y = .25 + r * .46; box(w, .03, .5, flat('#d8dce0'), 0, y, .02, s);
      for (let x0 = -w / 2 + .1; x0 < w / 2 - .1; x0 += .16 + R() * .06) { const h = .16 + R() * .16; box(.13, h, .22, flat(pcol[Math.floor(R() * 8)]), x0 + .06, y + h / 2 + .02, .12, s); } } };
  shelf(ST - .4, -2.75, 2.6, 0, 4);
  shelf(ST + W2 - .3, -.2, 4.2, -Math.PI / 2, 4);
  // fridges on the back right: glowing doors
  for (let i = 0; i < 3; i++) { const f = box(.62, 2.1, .1, new THREE.MeshBasicMaterial({ color: HDR(.75, 1.1, 1.3) }), ST + 1.35 + i * .66, 1.05, -2.94, g); f.userData.noShadow = true;
    box(.04, 2.1, .14, flat('#a8b4c0'), ST + 1.04 + i * .66, 1.05, -2.92, g); }
  const sg = screenCard(1.5, .36, 600, drawSign, { gain: 1.4 }); sg.position.set(ST - .45, 2.55, -2.96); g.add(sg); sg.paint(1);
  // the alarm beacon on the back wall (spins red after the button)
  dyn.beacon = box(.18, .16, .1, new THREE.MeshBasicMaterial({ color: HDR(.5, .1, .1) }), ST - 1.85, 2.55, -2.92, g);
  dyn.beaconGlow = glow(scene, [ST - 1.85, 2.55, -2.82], '#ff2020', .9, 0);
  dyn.lace = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: HDR(1.2, 1.2, 1.2) })); dyn.lace.layers.set(1); scene.add(dyn.lace);
  dyn.redL = new THREE.PointLight('#ff2020', 0, 9, 1); dyn.redL.position.set(ST - 1.7, 2.3, -2.3); L.add(dyn.redL);
  dyn.copR = new THREE.PointLight('#ff2030', 0, 10, 1); dyn.copR.position.set(ST - 4.6, 1.6, .9);
  dyn.copB = new THREE.PointLight('#2050ff', 0, 10, 1); dyn.copB.position.set(ST - 4.6, 1.6, 2.4); L.add(dyn.copR, dyn.copB);
  dyn.copGR = glow(scene, [ST - 6.5, 1.4, .8], '#ff2030', 2.2, 0); dyn.copGB = glow(scene, [ST - 6.5, 1.4, 2.3], '#3060ff', 2.2, 0);
  L.add(pointKey('#f4fbff', 5, [ST, H - .2, .4], { far: 10 }), new THREE.HemisphereLight('#f4fbff', '#b8c0c8', 1.3));
  shadows(g);
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.2) * FPS) / FPS;
  GH.push([.42, 2.55], [T(18) - .08, T(31) + .15], [T(72) + .1, T(115) - .18]);
  AIR = [[T(72) + .1, 0], [T(87), 10], [T(94), 20], [T(102), 30], [T(114), 40]];
  const { scene } = ctx;
  scene.background = new THREE.Color('#86c4f4');
  buildCinema(scene); buildStore(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.armR = new Arm3D(scene, cast.robber); dyn.armM = new Arm3D(scene, cast.mom); dyn.armP = new Arm3D(scene, cast.pol1);
  dyn.sw = makeSwirl(scene, ctx.H);
  dyn.gGlow = glow(scene, [0, 0, 0], '#9af4ff', .9, 0);
  dyn.kern = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.024, 8, 6), new THREE.MeshBasicMaterial({ color: HDR(1.15, 1.05, .8) })); m.layers.set(1); scene.add(m); dyn.kern.push(m); }
  dyn.dust = glow(scene, [0, 0, 0], '#e8e0d0', 1, 0);
  dyn.cam = cameraPath();
  dyn.cam.kick(T(124) + .75, .3); dyn.cam.kick(T(51), .14);

  // ---- sound cues (mix.py)
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['beach', 0], ['news', T(37)], ['boy', T(72)], ['night', T(115) - .2], ['warm', T(130)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  for (const [a, b] of GH) { cue(a, 'tpout'); cue(b, 'tpin'); }
  cue(0, 'inhale'); cue(T(14) - .1, 'inhale'); cue(T(70), 'inhale');
  cue(2.5, 'exhale'); cue(T(31), 'exhale'); cue(T(115) - .3, 'exhale', { g: 1.4 });
  cue(1.5, 'scream'); cue(2.3, 'thud', { g: .5 });
  cue(0, 'street', { dur: T(13) }); cue(T(13), 'lobby', { dur: T(30) - T(13) }); cue(T(30), 'street', { dur: T(37) - T(30) + .3 });
  cue(T(22), 'gasp');
  cue(T(37) - .2, 'hum', { dur: DUR - T(37) }); cue(T(44), 'bell'); cue(T(51), 'sting', { g: .6 });
  cue(T(79), 'heart', { dur: T(114) - T(79) });
  cue(T(91), 'cloth'); cue(T(96) + .3, 'click'); cue(T(96) + .45, 'alarmbeep');
  cue(T(109), 'sting', { g: .5 });
  cue(T(122), 'shout'); cue(T(124) + .75, 'thud', { g: 1.2 });
  cue(T(129) + .2, 'siren', { dur: T(146) - T(129) }); cue(T(130) + .4, 'bell');
  cue(T(146) + .3, 'chime');
  cue(T(157) + .25, 'click'); cue(T(160) + .1, 'pin');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale, 0); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = y > -.05; }
function gaze(cam, x, z, tx_, tz) {
  const vx = tx_ - x, vz = tz - z, cx = cam.position.x - x, cz = cam.position.z - z, n = Math.hypot(vx, vz) || 1, m = Math.hypot(cx, cz) || 1;
  const dot = (vx * cx + vz * cz) / n / m, ry = Math.atan2(cx, cz), side = (vx * Math.cos(ry) - vz * Math.sin(ry)) / n;
  return { back: dot < -.25, look: Math.max(-1, Math.min(1, side * 1.3)) };
}
const whereIs = x => x < 100 ? 'cin' : 'sto';
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  if (THUMB) { cam.position.set(CX + .55, 1.3, -2.2); cam.lookAt(YH[0] - .1, 1.0, YH[1]); cam.fov = 48; cam.updateProjectionMatrix(); cp.moving = 0; }
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) { s.g.visible = s.L.visible = n === where; }
  for (const c of Object.values(cast)) c.hide();
  for (const a of [dyn.armR, dyn.armM, dyn.armP]) a.hide();
  dyn.sw.off(); dyn.gGlow.material.opacity = 0; dyn.lace.visible = false; dyn.dust.material.opacity = 0;
  dyn.btnGlow.material.opacity = 0; dyn.beaconGlow.material.opacity = 0; dyn.copGR.material.opacity = dyn.copGB.material.opacity = 0;
  for (const k of dyn.kern) k.visible = false;
  dyn.cBucket.visible = dyn.hBucket.visible = false;
  const G = THUMB ? { g: 0, fl: 0, sw: 0 } : ghost(t);
  let look = { focus: 4, coc: 2.0, range: 1.4, sat: 1.15, lift: [.04, .04, .06], bloom: 1.0, vignette: .32, tint: [1.02, 1.0, .97] };
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1);
    const gh = o.ghost || 0; c.mat.opacity = 1 - .62 * gh; c.mat.depthWrite = gh < .5;
    if (gh > 0) { const k = gh; c.mat.color.setRGB(lerp(1, .8, k), lerp(1, 1.5, k), lerp(1, 1.8, k)); c.mesh.scale.x *= 1 + .025 * Math.sin(t * 31) * k; c.shadow.visible = c.caster.visible = gh < .5; }
    if (o.fall) { c.mesh.rotation.z = o.fall; c.caster.visible = false; c.shadow.visible = false; }
    c.draw({ lit: -1, ...p }); return c; };
  const focusOn = (x, y, z, coc = 2.4, range = .8) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const bl = seed => blinkAt(t, seed, [], FPS);
  const youGhost = (x, z, h = 1.5) => { dyn.sw.set(x, 0, z, G, h);  };
  const kernels = (b, on) => { if (!on) return; dyn.kern.forEach((k, i) => { const u = (t * 1.3 + i / 6) % 1; k.visible = true; k.position.set(b.x + Math.sin(i * 2.1) * .07, b.y + .22 - u * u * 1.4, b.z + Math.cos(i * 1.7) * .07); if (k.position.y < .02) k.visible = false; }); };

  // ================================================================ CINEMA
  if (where === 'cin') {
    dyn.marq.paint(Math.floor(t * 4) % 2, Math.floor(t * 4) % 2);
    const hook = t < T(13);
    if (hook) {
      // you: breathe in, vanish, walk the bucket toward the camera, pop back with it
      const wk = ramp(t, .5, 2.4), x = lerp(YH[0], CX + .15, wk), z = lerp(YH[1], -3.55, wk), walking = t > .5 && t < 2.4;
      const puff = t < 2.55 ? ramp(t, 0, .3) : 1 - ramp(t, 2.55, 2.8);
      const you = put('you', x, 0, z, { expr: t > 2.6 ? 'grin' : 'focused', puff, look: -.15, blink: bl(2), bob: walking ? -Math.abs(Math.sin(t * 10)) * 14 : 0, noArmR: true },
        { ghost: G.g, scale: 1 + .05 * puff * (t < .6 ? 1 : 0) });
      youGhost(x, z);
      const b = you.toWorld(120, 560, .14); b.y += walking ? Math.sin(t * 7) * .03 : 0; dyn.hBucket.position.copy(b); dyn.hBucket.rotation.z = walking ? Math.sin(t * 5) * .12 : 0; dyn.hBucket.visible = true; kernels(b, walking);
      // the woman screams, then faints
      const fall = -Math.PI / 2 * Math.min(1, (ramp(t, 2.05, 2.5)) ** 1.6);
      put('woman', WOM[0], 0, WOM[1], { expr: t > 1.2 ? 'surprised' : 'neutral', look: .4, blink: t > 1.2 ? 0 : bl(6), mouth: t > 1.3 ? 1 : 0, armL: t > 1.25 ? [150, 30] : undefined, armR: t > 1.25 ? [150, 30] : undefined },
        { fall: t > 2.05 ? fall : 0 });
      put('man', CX - 2.0, 0, -5.4, { expr: t > 1.4 ? 'surprised' : 'smile', look: .6, blink: bl(7), back: false });
      if (t > 2.4) { dyn.dust.position.set(WOM[0] - .6, .15, WOM[1]); dyn.dust.scale.setScalar(.6 + (t - 2.4) * .8); dyn.dust.material.opacity = Math.max(0, .45 - (t - 2.4) * .6); }
      focusOn(x, 1, z, 1.6, 1.6);
    } else if (t < T(30) + .2) {
      // the lobby: you at the counter; breathe in, vanish; the bucket lifts and floats to the door, out to the sidewalk
      const go = ramp(t, T(19), T(30)), x = lerp(YL[0], CX, go), z = lerp(YL[1], -5.15, go), walking = t > T(19) && t < T(30);
      const puff = ramp(t, T(14), T(15) + .1);
      const you = put('you', x, 0, z, { expr: 'focused', puff, look: t < T(19) ? .5 : 0, blink: bl(2), back: false, bob: walking ? -Math.abs(Math.sin(t * 10)) * 14 : 0, noArmR: true }, { ghost: G.g });
      youGhost(x, z);
      if (t < T(19) + .2) { dyn.cBucket.visible = true; }
      else { const b = you.toWorld(120, 560, .14), k = ramp(t, T(19), T(19) + .5); b.lerp(V(YL[0] + .25, 1.07, -11.12), 1 - k); b.y += Math.sin(t * 7) * .03; dyn.hBucket.position.copy(b); dyn.hBucket.rotation.z = Math.sin(t * 5) * .1; dyn.hBucket.visible = true; kernels(b, walking); }
      const sees = t > T(21);
      put('usher', USH[0], 0, USH[1], { expr: sees ? 'surprised' : 'neutral', look: sees ? .2 : -.5, back: t < T(20), blink: sees ? 0 : bl(9), mouth: sees ? .7 : 0, armR: sees ? [120, 40] : undefined });
      put('man', MAN[0], 0, MAN[1], { expr: t > T(24) ? 'surprised' : 'smile', look: .6, blink: bl(7), back: t < T(23) });
      focusOn(x, 1, z, 1.6, 1.4);
      look.tint = [1.04, .98, .94];
    } else {
      // outside again: breathe out, you're back. Easy.
      const puff = 1 - ramp(t, T(31), T(31) + .3);
      const you = put('you', CX, 0, -5.15, { expr: t > T(35) ? 'grin' : 'smile', puff, look: .1, blink: bl(2), bob: t > T(36) ? -Math.abs(Math.sin(t * 7)) * 6 : 0, noArmR: true }, { ghost: G.g });
      youGhost(CX, -5.15);
      const b = you.toWorld(120, 560, .14); dyn.hBucket.position.copy(b); dyn.hBucket.rotation.z = 0; dyn.hBucket.visible = true;
      put('woman', CX - 1.1, 0, -4.4, { expr: t > T(31) + .3 ? 'surprised' : 'neutral', look: .6, blink: bl(6), mouth: t > T(31) + .3 ? .8 : 0 });
      focusOn(CX, 1, -5.15, 1.6, 1.2);
    }
  }
  // ================================================================ STORE
  else {
    const g0 = G.g;
    // the robber: in through the side door, to the counter, grabs the cashier; turns around; lunges; falls
    let rp = ROB, rExpr = 'angry', rBack = true, rLook = 0, rArmL, rArmR, fall = 0, rBob = 0;
    if (t < T(51)) { const k = ramp(t, T(40), T(50) + .3); rp = [lerp(ROB0[0], ROB[0], k), lerp(ROB0[1], ROB[1], k)]; rBack = false; rLook = gaze(cam, rp[0], rp[1], ROB[0], ROB[1]).look; rBob = k > 0 && k < 1 ? -Math.abs(Math.sin(t * 9)) * 14 : 0; }
    else if (t < T(53)) { rBack = false; rLook = 0; rArmL = [150, 20]; rArmR = [150, 20]; }
    else if (t < T(107) + .3) { const gg = gaze(cam, ROB[0], ROB[1], CASH[0], CASH[1]); rBack = gg.back; rLook = gg.look; }
    else if (t < T(122)) { rBack = false; rLook = gaze(cam, ROB[0], ROB[1], YB[0], YB[1]).look * .6; rExpr = t > T(118) ? 'surprised' : 'focused'; }
    else { const k = ramp(t, T(122), T(124) + .2); rp = [lerp(ROB[0], ROB[0] + .45, k), ROB[1] + .15 * k]; rBack = false; rExpr = t > T(124) + .5 ? 'surprised' : 'angry'; rArmL = [100, 10]; rArmR = [100, 10];
      fall = -Math.PI / 2 * Math.min(1, ramp(t, T(124) + .1, T(124) + .75) ** 1.7); }
    const grabbing = t > T(53) + .2 && t < T(107);
    const rob = put('robber', rp[0], 0, rp[1], { expr: rExpr, back: rBack, look: rLook, blink: bl(11), bob: rBob, armL: rArmL, armR: rArmR, noArmR: grabbing }, { fall });
    const cashier = put('cashier', CASH[0], 0, CASH[1], { expr: t > T(51) ? 'worried' : 'smile', look: t > T(51) ? .3 : .5, blink: bl(12), sweat: t > T(53) ? 1 : 0, armL: t > T(51) && t < T(129) ? [150, 25] : undefined, armR: t > T(51) && t < T(129) ? [150, 25] : undefined });
    if (grabbing) dyn.armR.set(1, cashier.toWorld(-10, 420, .1), { sag: .02 });
    // the laces: between his boots, tied from "together" on
    if (t > T(89) + .6 && fall > -1.4) { const f1 = rob.toWorld(-42, 985, .06), f2 = rob.toWorld(42, 985, .06), mid = f1.clone().add(f2).multiplyScalar(.5);
      const loop = new THREE.CatmullRomCurve3([f1, mid.clone().add(V(0, .05, .05)), mid.clone().add(V(-.04, .09, .07)), mid.clone().add(V(.04, .09, .07)), mid.clone().add(V(0, .04, .06)), f2]);
      dyn.lace.geometry.dispose(); dyn.lace.geometry = new THREE.TubeGeometry(loop, 40, .012, 6, false); dyn.lace.visible = true; }
    // mom
    let mp = MOM, mExpr = t > T(51) ? 'worried' : 'neutral', mLook = gaze(cam, MOM[0], MOM[1], ROB[0], ROB[1]).look, hug = 0;
    if (t > T(138) - .3) { const k = ramp(t, T(138) - .3, T(139) + .4); mp = [lerp(MOM[0], YB[0] + .42, k), lerp(MOM[1], YB[1] - .12, k)]; mExpr = t > T(146) ? 'smile' : 'worried'; mLook = -.5; hug = k; }
    else if (t > T(124) + .7) { mExpr = 'surprised'; mLook = gaze(cam, MOM[0], MOM[1], YB[0], YB[1]).look; }
    const mom = put('mom', mp[0], 0, mp[1], { expr: mExpr, look: mLook, blink: bl(14), tilt: hug * -6, lean: hug * -6, noArmL: hug > .2, sweat: t > T(53) && t < T(124) ? .8 : 0 });
    // you: in line; breathe in, vanish, walk up; kneel at his feet; the alarm; burning lungs; breathe out
    let yp = YS, yy = 0, yExpr = t > T(53) ? 'worried' : 'neutral', yLook = gaze(cam, YS[0], YS[1], ROB[0], ROB[1]).look, puff = 0, strain = 0, sweat = 0, yBob = 0;
    if (t > T(64)) { yExpr = 'focused'; }
    if (t > T(70) - .1) puff = ramp(t, T(70), T(71)) * (1 - ramp(t, T(115) - .2, T(115) + .1));
    if (t > T(73)) { const k = ramp(t, T(73), T(78)); yp = [lerp(YS[0], YT[0], k), lerp(YS[1], YT[1], k)]; yBob = k > 0 && k < 1 ? -Math.abs(Math.sin(t * 10)) * 14 : 0; yLook = -.4; }
    if (t > T(87) - .1 && t < T(94) - .1) { const k = ramp(t, T(87) - .1, T(87) + .4); yp = [lerp(YT[0], YK[0], k), lerp(YT[1], YK[1], k)]; yy = -.5 * k; yLook = -.3; }
    if (t > T(94) - .1 && t < T(102) - .2) { const k = ramp(t, T(94) - .1, T(94) + .5); yp = [lerp(YK[0], YA[0], k), lerp(YK[1], YA[1], k)]; yy = lerp(-.5, -.45, k); yLook = .1; }
    if (t > T(102) - .2) { const k = ramp(t, T(102) - .2, T(102) + .3); yp = [lerp(YA[0], YB[0], k), lerp(YA[1], YB[1], k)]; yy = lerp(-.45, 0, k); strain = ramp(t, T(102), T(106)); sweat = strain; yExpr = t > T(109) ? 'worried' : 'focused'; yLook = -.5; }
    if (t > T(115) - .2) { yExpr = t > T(124) + .7 ? 'grin' : 'surprised'; strain = 0; sweat = t < T(124) ? 1 : 0; yLook = t > T(124) + .7 && t < T(138) ? -.6 : -.3; }
    if (t > T(122) && t < T(124) + .4) yp = [YB[0] + .12 * ramp(t, T(122), T(123)), YB[1]];
    if (t > T(138)) { yExpr = t > T(146) + .3 ? 'grin' : 'smile'; yLook = .4; }
    const you = put('you', yp[0], yy, yp[1], { expr: yExpr, look: yLook, puff, strain, blink: bl(2), sweat, bob: yBob }, { ghost: g0 });
    youGhost(yp[0], yp[1], 1.5 + yy);
    if (hug > .2) dyn.armM.set(-1, you.toWorld(70, 420, .12), { sag: .03 });
    // the alarm: button pressed, the beacon spins red
    if (t > T(96) + .3) { dyn.btnGlow.material.opacity = .8; const sp = Math.sin(t * 12) * .5 + .5; dyn.beaconGlow.material.opacity = .25 + .6 * sp; dyn.redL.intensity = t < T(129) ? 1.2 * sp : 0; }
    else { dyn.redL.intensity = 0; dyn.btnGlow.material.opacity = t > T(94) ? .3 + .2 * Math.sin(t * 8) : 0; }
    dyn.btn.position.z = BTN.z - (t > T(96) + .3 && t < T(96) + .55 ? .015 : 0);
    // the fall: dust
    if (t > T(124) + .7 && t < T(124) + 1.7) { dyn.dust.position.set(rp[0] + .7, .15, rp[1] + .1); dyn.dust.scale.setScalar(.6 + (t - T(124) - .7) * 1.2); dyn.dust.material.opacity = Math.max(0, .5 - (t - T(124) - .7) * .5); }
    // the police: in through the side door; red and blue outside
    if (t > T(129)) {
      const sR = Math.sin(t * 9) > 0 ? 1 : 0;
      dyn.copR.intensity = 6 * sR; dyn.copB.intensity = 6 * (1 - sR); dyn.copGR.material.opacity = .7 * sR; dyn.copGB.material.opacity = .7 * (1 - sR);
      const k = ramp(t, T(130) - .2, T(134)), k2 = ramp(t, T(131), T(135));
      const p1 = [lerp(ST - 3.9, ST - 1.25, k), lerp(1.6, .15, k)], p2 = [lerp(ST - 4.2, ST - 2.1, k2), lerp(1.7, .95, k2)];
      const g1 = gaze(cam, p1[0], p1[1], rp[0] + .7, rp[1]);
      const pol = put('pol1', p1[0], 0, p1[1], { expr: 'angry', look: g1.look, blink: bl(15), bob: k > 0 && k < 1 ? -Math.abs(Math.sin(t * 10)) * 16 : 0, noArmR: k > .6 });
      if (k > .6) dyn.armP.set(1, pol.toWorld(260, 330, .2).lerp(V(rp[0] + .7, .4, rp[1]), .25), { sag: .02 });
      put('pol2', p2[0], 0, p2[1], { expr: 'focused', look: gaze(cam, p2[0], p2[1], rp[0], rp[1]).look, blink: bl(16), bob: k2 > 0 && k2 < 1 ? -Math.abs(Math.sin(t * 10 + 1)) * 16 : 0 });
    } else { dyn.copR.intensity = dyn.copB.intensity = 0; }
    // focus
    if (t < T(51)) focusOn(rp[0], 1, rp[1], 1.6, 2.5);
    else if (t > T(87) && t < T(94)) focusOn(ROB[0], .1, ROB[1], 2.4, .5);
    else if (t > T(94) && t < T(102)) focusOn(BTN.x, BTN.y, BTN.z, 2.4, .5);
    else if (t > T(107) && t < T(114) + .3) focusOn(ROB[0], 1.2, ROB[1], 2.0, .8);
    else focusOn(yp[0], 1, yp[1], 1.6, 1.6);
    look.tint = [.98, 1.0, 1.04]; look.sat = 1.08;
    if (t > T(72) && t < T(115)) { look.vignette = .42 + .2 * strain; look.tint = [.96, 1.0, 1.06]; }
    if (strain > 0) look.tint = [1.02 + .06 * strain, .98, 1.0];
    if (t > T(138)) { look.tint = [1.06, 1.0, .92]; look.bloom = 1.1; }
  }
  if (G.fl > 0) look.flash = .2 * G.fl;
  dyn.sw.sm.update(t);
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.35 - .35 * Math.min(1, k * 5), a: Math.min(1, k * 10, (1 - k) * 4) }; };
  // hook title (in at 0.3 s)
  if (t > .2 && t < T(13) - .15) { const a = Math.min(1, (t - .2) * 8, (T(13) - .15 - t) * 5), sc = 1 + .25 * Math.max(0, 1 - (t - .2) * 6);
    txt('WHAT IF YOU COULD', Wd * .5, H * .16, 72 * sc, '#ffffff', a); txt('TURN INVISIBLE?', Wd * .5, H * .225, 104 * sc, '#8af0ff', a); }
  // POOF / POP
  for (const [a, b] of GH) { let p = pop(a); if (p) txt('POOF!', Wd * .5, H * .34, 120 * p.sc, '#8af0ff', p.a, -.08); p = pop(b); if (p && b > 3) txt('POP!', Wd * .5, H * .34, 110 * p.sc, '#ffffff', p.a, .08); }
  if (t > 1.25 && t < 2.2) txt('AAAH!', Wd * .28, H * .42, 80, '#ff6a8a', Math.min(1, (t - 1.25) * 8, (2.2 - t) * 5), -.15);
  if (t > T(51) - .05 && t < T(53)) { const p = Math.min(1, (t - T(51)) * 8); txt('"NOBODY MOVE!"', Wd * .5, H * .62, 84, '#ff5050', p, -.04); }
  if (t > T(79) - .05 && t < T(87) - .2) { const a = Math.min(1, (t - T(79)) * 6, (T(87) - .2 - t) * 5); txt('40 SECONDS', Wd * .5, H * .3, 110, '#8af0ff', a); txt('OF AIR', Wd * .5, H * .36, 80, '#ffffff', a); }
  for (const [i, lab] of [[87, '10s'], [94, '20s'], [102, '30s'], [114, '40s']]) { const p = pop(T(i), 1.1); if (p) txt(lab, Wd * .5, H * .3, 150 * p.sc, i === 114 ? '#ff5050' : '#ffffff', p.a); }
  if (t > T(96) + .3 && t < T(101)) txt('SILENT ALARM', Wd * .5, H * .38, 64, '#ff5050', Math.min(1, (t - T(96) - .3) * 6, (T(101) - t) * 4));
  { const p = pop(T(124) + .75, 1.0); if (p) txt('THUD!', Wd * .5, H * .36, 130 * p.sc, '#ffd23a', p.a, -.1); }
  // the air meter (top right): from the vanish in the store to the breath out
  if (t > T(72) && t < T(115) + .6) {
    const v = air(t), a = Math.min(1, (t - T(72)) * 4, (T(115) + .6 - t) * 3), danger = v > 28, w = 360 * s, x0 = Wd * .95 - w, y0 = H * .045;
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(18,12,32,.8)'; g.beginPath(); g.roundRect(x0, y0, w, 110 * s, 24 * s); g.fill();
    g.font = `900 ${36 * s}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('AIR', x0 + 20 * s, y0 + 32 * s);
    g.textAlign = 'right'; g.fillStyle = danger ? '#ff6060' : '#8af0ff'; g.fillText(`${Math.floor(v)}s / 40`, x0 + w - 20 * s, y0 + 32 * s);
    const bw = w - 40 * s, fill = 1 - v / 40, pulse = danger ? .6 + .4 * Math.sin(t * 14) : 1;
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.roundRect(x0 + 20 * s, y0 + 62 * s, bw, 30 * s, 15 * s); g.fill();
    g.globalAlpha = a * pulse; g.fillStyle = danger ? '#ff4040' : v > 18 ? '#ffd23a' : '#5af0c0'; g.beginPath(); g.roundRect(x0 + 20 * s, y0 + 62 * s, Math.max(30 * s, bw * fill), 30 * s, 15 * s); g.fill();
    g.restore();
  }
  drawBadge(g, Wd, H, 'WHAT IF #11');
  drawCta(g, t, T(130) + .4, Wd, H, 'Follow, you pick the next What If', { y: .27 });
  if (t > T(146) - .05 && t < T(151)) txt('"I KNEW IT WAS YOU."', Wd * .5, H * .3, 66, '#ffe0a8', Math.min(1, (t - T(146)) * 6, (T(151) - t) * 5));
  // the like ask
  if (t > T(151) && t < T(160)) {
    const k = Math.min(1, (t - T(151)) * 4, (T(160) - t) * 5), clicked = t > T(157) + .25, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - T(157) - .25) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .26); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4);
    g.restore();
    if (!clicked) { const cx = Wd * .5 + (1 - S(lin(t, T(151), T(157) + .2))) * 220 * s + 120 * s, cy = H * .26 + 60 * s; g.save(); g.globalAlpha = k; g.fillStyle = '#fff'; g.strokeStyle = '#120c20'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 70 * s); g.lineTo(cx + 18 * s, cy + 54 * s); g.lineTo(cx + 34 * s, cy + 84 * s); g.lineTo(cx + 46 * s, cy + 78 * s); g.lineTo(cx + 30 * s, cy + 48 * s); g.lineTo(cx + 52 * s, cy + 48 * s); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  }
  // the vote for the next What If
  const hiA = t > T(168) && t < T(172) ? 1 : t > T(179) && t < TE(179) + .2 ? 1 : 0, hiB = t > T(172) && t < T(178) ? 1 : t > T(181) && t < TE(181) + .2 ? 1 : 0;
  drawPoll(g, t, T(160) + .1, DUR + 1, Wd, H, 'NEXT WHAT IF? COMMENT A OR B', { a: 'FLY', b: 'ANIMALS', colors: ['#e05a3a', '#2a9ad8'], hi: [hiA, hiB], arrow: t > T(178), y: .2 });
}
