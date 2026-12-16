// dragon3 ("What if a dragon raised you?") — What If #6, the FINAL part (viewers chose A: burn them). A vertical Short, a SEAMLESS LOOP.
// Sets: Part 1's burning VILLAGE (x 0: the baby in the basket, a new dark dragon coming down = you) and Part 2's CAVE (x 500, staged
// sideways: you, the dragon in the middle, the knights on the right). You step out, the fire climbs your arms, scales (Toon `scales`),
// red eyes, the knights run, the dragon is sad, your shadow on a rock wall has wings, then the village again: "Your turn." -> "What if…".
// Loop: t < T(6) - .42 and t > T(113) share one camera + dragon state driven by a loop phase (continuous across the seam).
import * as THREE from 'three';
import { Toon, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow } from '/engine/src/fx.js';
import { drawBadge, drawPoll } from '/engine/src/engage.js';
import { V, HDR, card, cyl, painted, flat, cv, tx } from '/stories/misir/lib.js';
import { buildCave, buildVillage, nightSky } from '/stories/odin/sets.js';
import { dragon, basket, goldTex } from '/stories/dragon/creatures.js';
import { D } from '/engine/src/vista.js';

export const NAME = 'dragon3';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 34.9;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
const L3 = (a, b, k) => V(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k));
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {};
let P = null, PV = null, ENV = [];
const XC = 500, XV = 0;
const W0 = (x, y, z) => V(XC + x, y, z);

const KID = { hat: 'hair', hairColor: '#3a2630', cloth: '#5a8a6a', clothDark: '#3a6048', sash: '#8a5a30' };
const KNIGHT = { hat: 'helm', cloth: '#9aa2b8', clothDark: '#5a6278', sash: '#b83a3a', height: 1.85 };
export const LOOK = {
  kid:    { ...KID, height: 1.32 },
  leader: { ...KNIGHT, plume: '#e0403a', beard: '#7a5a3a', beardLen: .6, sash: '#d8a040' },
  k1: KNIGHT, k2: { ...KNIGHT, hatColor: '#8a92a8' }, k3: { ...KNIGHT, cloth: '#8a92aa' }, k4: { ...KNIGHT, hatColor: '#b0b8c8', sash: '#3a5ab8' },
};
const DRG = [0, 0];
const KN = { leader: [3.3, .9], k1: [3.95, -.1], k2: [3.95, 1.7], k3: [4.6, .4], k4: [4.6, 2.1] };
const KIDB = [-1.35, .75], KIDF = [1.55, 1.45];     // under the wing / out in front, facing the knights

// ---------------------------------------------------------------- camera
const K = (t, set, p, l, fov = 40, o = {}) => { const x = set === 'vil' ? XV : XC; return { t, pos: [x + p[0], p[1], p[2]], look: [x + l[0], l[1], l[2]], fov, ...o }; };
const W_ = (t, set, p, l, fov = 40, o = {}) => K(t, set, p, l, fov, { move: 'whip', dur: .42, ...o });
const WHIP = [];
// the loop shot (village, the basket, the new dragon coming down): pose by loop phase u (s since "Your turn.")
const LOOPCAM = u => ({ pos: [XV + 1.0 - .03 * u, 1.5 + .04 * u, 5.6 + .1 * u], look: [XV + .1, 2.3 + .05 * u, -1.6], fov: 66 });
let LOOPLEN = 2.5;
const loopU = t => t > T(113) - .02 ? t - T(113) : t + (DUR - T(113));
function cameraPath() {
  const L0 = LOOPCAM(loopU(T(6) - .47));
  const k = [
    { t: 0, pos: L0.pos, look: L0.look, fov: L0.fov, creep: 0 },
    K(T(6) - .47, 'vil', L0.pos.map((v, i) => i ? v : v - XV), L0.look.map((v, i) => i ? v : v - XV), L0.fov, { creep: 0 }),
    // "The dragon hid you for ten years." (under the wing)
    W_(T(6), 'cav', [-.35, 1.75, 6.4], [-.5, 1.75, 0], 56),
    // "Then a hundred knights came to take you."
    W_(T(13), 'cav', [2.0, 1.7, 5.0], [4.1, 1.5, .8], 50),
    // "You chose to burn them." your face under the wing
    W_(T(21), 'cav', [-1.15, 1.0, 2.9], [-1.35, 1.15, .4], 46),
    // "You stepped out from under its wing and opened your hands."
    W_(T(26), 'cav', [.7, 2.0, 7.8], [.6, 1.8, 0], 58),
    K(T(34) + .1, 'cav', [1.0, 1.35, 4.6], [1.5, 1.25, 1.4], 50, { dur: .9 }),
    // "But the fire didn't stop at your fingers. It ran up your arms."
    K(T(45), 'cav', [1.2, 1.3, 3.7], [1.55, 1.2, 1.4], 46, { dur: .8 }),
    // "Your skin turned hard. Red. Scales."
    K(T(50) + .1, 'cav', [1.45, 1.35, 3.2], [1.55, 1.3, 1.4], 42, { dur: .7 }),
    K(T(55) + .1, 'cav', [1.5, 1.38, 2.85], [1.55, 1.33, 1.4], 40, { dur: .5 }),
    // "The knights stopped shouting. They started running."
    W_(T(56), 'cav', [2.3, 1.75, 5.0], [4.2, 1.55, .8], 50),
    K(T(60) + .1, 'cav', [2.9, 1.9, 5.6], [5.4, 1.6, .4], 52, { dur: .7 }),
    // "The dragon didn't look proud. It looked sad." — "That's what happened to me… I burned them too."
    W_(T(63), 'cav', [1.7, 3.15, 3.1], [1.05, 3.15, 0], 42),
    K(T(71), 'cav', [1.0, 2.6, 5.0], [.6, 2.4, 0], 50, { dur: .8 }),
    // "The cave went quiet."
    W_(T(82), 'cav', [.9, 2.3, 8.4], [.8, 1.9, 0], 58),
    // "And your shadow on the wall… had wings."
    W_(T(86) + .05, 'cav', [2.1, 1.55, 4.2], [1.3, 2.0, -6.0], 52),
    K(T(92), 'cav', [2.0, 1.9, 3.4], [1.3, 2.4, -6.0], 50, { dur: .7 }),
    // "Now you know how a dragon is made."
    W_(T(94), 'cav', [1.45, 1.4, 3.2], [1.55, 1.3, 1.4], 44),
    // "Somewhere tonight, a village is burning, and a baby is crying."
    W_(T(102), 'vil', [3.2, 2.3, 6.2], [0, 2.3, -3], 50),
  ];
  const L1 = LOOPCAM(0);
  k.push({ t: T(113) - .02, pos: L1.pos, look: L1.look, fov: L1.fov, dur: 1.1, creep: 0 });
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .42) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- the cave (Part 1's dressing, minus the cake, stones and entrance)
const emis = (r, g, b) => new THREE.MeshBasicMaterial({ color: HDR(r, g, b) });
function dressCave(scene) {
  const P = buildCave(scene), g = P.g;
  P.boulder.visible = false; P.runeE.visible = false; P.chainL.intensity = 0;
  const gm = painted(goldTex([3, 2]), { emissive: new THREE.Color('#3a2400') });
  P.gold = [];
  for (const [x, z, r, sy] of [[3.4, -6.2, 2.6, .42], [-4.6, -7.4, 3.0, .38], [7.2, -3.4, 2.0, .45], [.8, -8.6, 2.4, .5], [-5.6, -2.6, 1.8, .4]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), gm); m.scale.y = sy; m.position.set(x, 0, z); g.add(m); P.gold.push(m); }
  P.twinkle = [];
  for (let k = 0; k < 22; k++) { const a = k * 2.4, heap = P.gold[k % 4], r = heap.geometry.parameters.radius * .7;
    P.twinkle.push(glow(scene, [XC + heap.position.x + Math.cos(a) * r * (.4 + (k % 3) * .2), heap.scale.y * r * .7 + .1, heap.position.z + Math.sin(a) * r * .5 + r * .3], '#fff0b0', .35, 0)); }
  P.goldL = new THREE.PointLight('#ffc060', 2.4, 14, 1.2); P.goldL.position.set(XC + 1.4, 2.6, -3.2); scene.add(P.goldL); P.lights.push(P.goldL);
  // the back ranks: helmets, torches, raised swords and bows, painted on one card behind the five knights
  P.rank = card(7, 2.4, 1600, (x, W, H) => {
    const s = W / 1600;
    for (let row = 0; row < 3; row++) for (let k = 0; k < 13; k++) {
      const cx = (k + .5 + (row % 2) * .5) * 1600 / 13 * s, cy = (150 + row * 120) * s, r = (48 + row * 6) * s;
      if (k % 4 === 1) { x.fillStyle = '#6a4a30'; x.fillRect(cx + r * .9, cy - r * 2.6, 9 * s, r * 3); const f = x.createRadialGradient(cx + r, cy - r * 2.8, 0, cx + r, cy - r * 2.8, r * 1.4); f.addColorStop(0, '#fff0a0'); f.addColorStop(.4, '#ff9a3a'); f.addColorStop(1, 'rgba(255,90,30,0)'); x.fillStyle = f; x.beginPath(); x.arc(cx + r, cy - r * 2.8, r * 1.4, 0, 6.29); x.fill(); }
      if (k % 4 === 3) { x.strokeStyle = '#5a3a20'; x.lineWidth = 8 * s; x.beginPath(); x.arc(cx - r * 1.2, cy - r * .6, r * 1.6, -1.2, 1.2); x.stroke(); x.strokeStyle = '#e8e0d0'; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(cx - r * .6, cy - r * 2.1); x.lineTo(cx - r * .6, cy + r * .9); x.stroke(); }
      x.fillStyle = ['#6a7288', '#5a6278', '#7a8298'][row]; x.strokeStyle = '#2a1a2c'; x.lineWidth = 5 * s;
      x.beginPath(); x.ellipse(cx, cy + r * 1.7, r * 1.3, r * 1.1, 0, Math.PI, 0); x.fill(); x.stroke();
      x.fillStyle = ['#f0ecf8', '#e4e0ee', '#d8d4e4'][row]; x.beginPath(); x.ellipse(cx, cy + r * .45, r * .82, r * .7, 0, 0, 6.29); x.fill(); x.stroke();
      x.fillStyle = ['#a8b0c4', '#98a0b4', '#8890a4'][row]; x.beginPath(); x.ellipse(cx, cy, r, r * .9, 0, Math.PI, 0); x.fill(); x.stroke();
      x.fillRect(cx - r * 1.04, cy - r * .1, r * 2.08, r * .26); x.strokeRect(cx - r * 1.04, cy - r * .1, r * 2.08, r * .26);
      x.fillStyle = '#2a1a2c'; x.beginPath(); x.arc(cx - r * .25, cy + r * .5, r * .09, 0, 6.29); x.arc(cx + r * .25, cy + r * .5, r * .09, 0, 6.29); x.fill();
    }
  }, { layer: 1 });
  P.rank.position.set(XC + 5.6, 1.2, -1.2); scene.add(P.rank);
  P.knL = new THREE.PointLight('#ff9a50', 3.5, 12, 1.1); P.knL.position.set(XC + 3.6, 2.6, 2.4); scene.add(P.knL); P.lights.push(P.knL);
  P.handL = new THREE.PointLight('#ff8a3a', 0, 6, 1.3); scene.add(P.handL); P.lights.push(P.handL);
  return P;
}

// ---------------------------------------------------------------- props: spears, arrows, chains
function spearMesh() {
  const g = new THREE.Group();
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.7, 6), flat('#7a5434')); g.add(sh);
  const hd = new THREE.Mesh(new THREE.ConeGeometry(.06, .26, 6), flat('#c8d0e0')); hd.position.y = .97; g.add(hd);
  return g;
}
function arrowMesh() {
  const g = new THREE.Group();
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .8, 5), flat('#8a6a44')); g.add(sh);
  const f1 = new THREE.Mesh(new THREE.ConeGeometry(.05, .16, 8), emis(4, 1.6, .4)); f1.position.y = .42; g.add(f1);
  const f2 = new THREE.Mesh(new THREE.ConeGeometry(.03, .1, 8), emis(4.4, 3.2, 1.2)); f2.position.y = .44; g.add(f2);
  return g;
}
const UP = new THREE.Vector3(0, 1, 0);
function aim(obj, pos, dir) { obj.position.copy(pos); obj.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); }
// a flying thing: launched at t0 from a to b in `fly` s; after the hit it bounces off (falls, spins) unless it sticks
function flight(t, t0, a, b, fly, stick, seed) {
  const u = (t - t0) / fly;
  if (u < 0) return null;
  const arc = .35 * fly;
  if (u <= 1) { const p = L3(a, b, u); p.y += arc * 4 * u * (1 - u); const d = b.clone().sub(a); d.y += arc * 4 * (1 - 2 * u); return { p, d, hit: false, k: 0 }; }
  const d = b.clone().sub(a);
  if (stick) return { p: b.clone(), d, hit: true, k: t - t0 - fly };
  const k = t - t0 - fly, back = d.clone().normalize().multiplyScalar(-1.6 - (seed % 3) * .5);
  const p = b.clone().add(V(back.x * k, 2.2 * k - 6 * k * k, back.z * k + (seed % 2 ? .4 : -.4) * k));
  if (p.y < .03) return null;
  const dd = d.clone().applyAxisAngle(V(0, 0, 1), k * (8 + seed % 4)); return { p, d: dd, hit: true, k };
}


// ---------------------------------------------------------------- the burning village (Part 1)
function dressVillage(scene) {
  const P = buildVillage(scene), g = P.g;
  g.remove(P.sky); g.add(P.sky = nightSky(60, { red: .55, seed: 7, stars: 200, mtn: '#2a1830' }));
  P.rune.visible = false;
  P.fires = [];
  for (const [x, y, z, s] of [[-2.6, 3.9, -4.2, 1.2], [-1.2, 4.5, -5.2, 1.0], [1.4, 4.3, -4.6, 1.3], [2.8, 3.8, -6.2, 1.0], [0, 4.7, -7.4, 1.1], [-2.3, 2.2, -2.9, .7], [2.3, 2.2, -2.9, .7]]) {
    const grp = new THREE.Group(); grp.position.set(x, y, z); g.add(grp);
    for (const [r, h, c, o] of [[.55, 1.6, [3.6, 1.2, .3], 0], [.36, 1.2, [4, 2.2, .6], .05], [.18, .7, [4.4, 3.6, 1.6], .1]]) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(r * s, h * s, 9), emis(...c)); f.position.set(0, h * s / 2, o); grp.add(f); }
    P.fires.push(grp); grp.gl = glow(scene, [XV + x, y + .5 * s, z + .3], '#ff8a3a', 3.2 * s, .7);
  }
  P.fireL = new THREE.PointLight('#ff7a30', 5, 26, 1.1); P.fireL.position.set(XV, 5, -2); scene.add(P.fireL); P.lights.push(P.fireL);
  P.moon.intensity = .9; P.hemi.color.set('#a06070'); P.hemi.intensity = .75;
  return P;
}
// the rock wall that takes your shadow (stands in front of the ledge only while it is filmed)
function shadowWall(scene) {
  const [c, x] = cv(1400, 1000);
  const gr = x.createRadialGradient(700, 620, 50, 700, 620, 800); gr.addColorStop(0, D('#7a6a78')); gr.addColorStop(1, D('#3a3448'));
  x.fillStyle = gr; x.fillRect(0, 0, 1400, 1000);
  x.strokeStyle = D('#2e2a3a'); x.lineWidth = 5; for (let i = 0; i < 26; i++) { x.beginPath(); const y = (i * 97) % 1000, x0 = (i * 211) % 1400; x.moveTo(x0, y); x.lineTo(x0 + 120 + (i % 4) * 40, y + 30 - (i % 3) * 25); x.stroke(); }
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 6), new THREE.MeshLambertMaterial({ map: tx(c) })); wall.position.set(XC + 1.2, 3, -6.2); scene.add(wall);
  // the shadow: a small egg-head silhouette with huge wings
  const [c2, s] = cv(1000, 1000); s.fillStyle = 'rgba(14,8,20,1)'; s.translate(500, 560);
  s.beginPath(); s.ellipse(0, -250, 105, 98, 0, 0, 6.29); s.fill();                                 // head
  s.beginPath(); s.roundRect(-62, -160, 124, 210, 50); s.fill();                                     // body
  s.lineWidth = 26; s.lineCap = 'round'; s.strokeStyle = 'rgba(14,8,20,1)'; s.beginPath(); s.moveTo(-26, 40); s.lineTo(-30, 230); s.moveTo(26, 40); s.lineTo(30, 230); s.stroke();
  s.beginPath(); s.moveTo(-50, -120); s.lineTo(-150, -260); s.moveTo(50, -120); s.lineTo(150, -260); s.stroke();   // arms up
  for (const d of [-1, 1]) { s.beginPath(); s.moveTo(d * 40, -130); s.quadraticCurveTo(d * 260, -420, d * 470, -330); s.lineTo(d * 400, -230); s.quadraticCurveTo(d * 380, -150, d * 330, -170);
    s.lineTo(d * 300, -70); s.quadraticCurveTo(d * 250, -10, d * 210, -50); s.lineTo(d * 150, 20); s.quadraticCurveTo(d * 90, -40, d * 40, -60); s.closePath(); s.fill(); }
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map: tx(c2), transparent: true, opacity: 0, depthWrite: false })); sh.position.set(XC + 1.3, 2.2, -6.15); scene.add(sh);
  return { wall, sh };
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end; ENV = ctx.env;
  DUR = Math.ceil((ws[ws.length - 1].end + .55) * FPS) / FPS;      // "Your turn." then straight back to "What if…"
  LOOPLEN = DUR - T(113) + T(6);
  const { scene } = ctx;
  scene.background = new THREE.Color('#120c20');
  P = dressCave(scene); PV = dressVillage(scene);
  dyn.wall = shadowWall(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.dr = dragon(6); scene.add(dyn.dr);
  dyn.basket = basket(.62); scene.add(dyn.basket);
  dyn.handGl = [glow(scene, [0, 0, 0], '#ffb040', .9, 0), glow(scene, [0, 0, 0], '#ffb040', .9, 0)];
  const flame = () => { const g = new THREE.Group(); for (const [r, h, c] of [[.07, .26, [3.8, 1.3, .3]], [.045, .18, [4.4, 2.6, .8]]]) { const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), new THREE.MeshBasicMaterial({ color: HDR(...c) })); f.position.y = h / 2; f.layers.set(1); g.add(f); } scene.add(g); return g; };
  dyn.handF = [0, 1].map(flame);
  dyn.armF = [...Array(8)].map(flame);                               // the fire running up the arms
  dyn.throat = glow(scene, [0, 0, 0], '#ffa040', 1.4, 0);
  dyn.torchGl = [0, 1].map(() => glow(scene, [0, 0, 0], '#ffa050', .9, 0));
  dyn.embers = new Smoke(scene, { color: '#ffb060', maxPoints: 1400, H: ctx.H, additive: true });
  dyn.embers.wisps.push({ n: 300, size: .06, alpha: .95, seed: 3, speed: .18, on: () => dyn.set === 'vil', path: (u, t, i) => [XV - 6 + ((i * 37) % 12) + Math.sin(u * 5 + i) * .4, 2 + u * 8, -7 + ((i * 13) % 6)] });
  dyn.embers.wisps.push({ n: 160, size: .045, alpha: .9, seed: 5, speed: .5, on: () => dyn.fireOn > .05 && dyn.set === 'cav', path: (u, t, i) => { const h = dyn.handPos || V(0, 0, 0); return [h.x + Math.sin(i * 3.1 + u * 4) * .25 * u, h.y + u * 1.2, h.z + Math.cos(i * 2.3) * .15 * u]; } });
  dyn.smoke = new Smoke(scene, { color: '#8a7a8a', maxPoints: 600, H: ctx.H });
  dyn.smoke.wisps.push({ n: 120, size: 1.6, alpha: .5, seed: 4, speed: .05, on: () => dyn.set === 'vil', path: (u, t, i) => [XV - 5 + ((i * 37) % 10) + u * 2, 4 + u * 9, -6 + ((i * 13) % 5)] });
  dyn.cam = cameraPath();
  dyn.cam.kick(T(34) + .1, .25); dyn.cam.kick(T(54), .3); dyn.cam.kick(T(55), .3);

  // ---- sound cues (mix.py; the mix renders a tail past DUR and wraps it onto the start)
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['cave', 6], ['knights', 13], ['burn', 21], ['change', 45], ['quiet', 82], ['village', 102]]) cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'fire', { dur: T(6) }); cue(.1, 'cry', { dur: 1.4 }); cue(.2, 'wings', { dur: 1.6, g: .7 });
  cue(T(6), 'cave', { dur: T(102) - T(6) }); cue(T(6), 'purr', { dur: 1.6 }); cue(T(13), 'march', { dur: 2.0 }); cue(T(17), 'shout', { dur: 1.2, g: .7 });
  cue(T(21), 'sting'); cue(T(26), 'wings', { dur: .8 }); cue(T(34), 'ignite'); cue(T(34), 'fire', { dur: T(82) - T(34), g: .5 });
  cue(T(37), 'drone', { dur: 2.4 }); cue(T(45), 'ignite', { g: .7 }); cue(T(50), 'sizzle', { dur: 1.4 }); cue(T(54), 'boom', { g: .45 }); cue(T(55), 'growl', { g: .8 });
  cue(T(56), 'crowd', { dur: 1.4 }); cue(T(60), 'steps', { dur: 2.0 }); cue(T(63), 'purr', { dur: 2.2, g: .6 }); cue(T(71), 'heart', { dur: 3.4 });
  cue(T(82), 'shimmer'); cue(T(86), 'wings', { dur: 1.4, g: .8 }); cue(T(92), 'sting'); cue(T(94), 'growl', { g: .5 });
  cue(T(102), 'fire', { dur: DUR - T(102) + 4 }); cue(T(108), 'cry', { dur: 1.6 }); cue(T(113), 'wings', { dur: 2.4, g: .7 });
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = true; }
const face = (m, cam) => { m.rotation.set(0, Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z), 0); };
const say = (t, a, b) => t > a && t < b ? flap(ENV, t, FPS) : 0;
function putDragon(cam, x, y, z, dir, args, tint = [1, 1, 1]) {
  const m = dyn.dr, h = m.geometry.parameters.height, w = m.geometry.parameters.width;
  m.position.set(x, y + h / 2, z); face(m, cam); m.scale.set(dir, 1, 1); m.visible = true; m.set(...args); m.material.color.setRGB(...tint);
  const ry = m.rotation.y, px = (u, v) => { const lx = dir * u / 1800 * w, ly = -(v + 700 - 648) / 1800 * w; return V(m.position.x + Math.cos(ry) * lx, m.position.y + ly, m.position.z - Math.sin(ry) * lx); };
  return px;
}

export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const loop = t < T(6) - .47 || t > T(113) - .02;
  if (loop) { const L = LOOPCAM(loopU(t)); cam.position.set(...L.pos); cam.lookAt(...L.look); cam.fov = L.fov; cam.updateProjectionMatrix(); cp.moving = 0; }
  if (THUMB) { cam.position.set(XC + 2.1, 1.3, 3.6); cam.lookAt(XC + 1.0, 1.75, .6); cam.fov = 64; cam.updateProjectionMatrix(); cp.moving = 0; }
  const set = Math.abs(cam.position.x - XV) < Math.abs(cam.position.x - XC) ? 'vil' : 'cav'; dyn.set = set;
  P.g.visible = set === 'cav'; for (const l of P.lights) l.visible = set === 'cav';
  PV.g.visible = set === 'vil'; for (const l of PV.lights) l.visible = set === 'vil';
  P.rank.visible = set === 'cav' && cam.position.x < XC + 5.2 && t < T(60); P.rank.material.color.setRGB(1, .86, .8);
  for (const c of Object.values(cast)) c.hide();
  for (const h of dyn.handGl) h.material.opacity = 0; for (const f of [...dyn.handF, ...dyn.armF]) f.visible = false; for (const g of dyn.torchGl) g.material.opacity = 0;
  dyn.dr.visible = dyn.basket.visible = false; dyn.throat.material.opacity = 0;
  const wallOn = set === 'cav' && t > T(86) - .25 && t < T(94) - .2;
  dyn.wall.wall.visible = dyn.wall.sh.visible = wallOn;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  const look = { focus: 4, coc: 2.2, range: 1.4, sat: 1.12, lift: [.05, .04, .08], bloom: 1.1, vignette: .42, tint: [1.06, .98, .94] };
  const put = (name, x, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, (o.X ?? XC) + x, o.y || 0, z, cam, o.tint || [1, 1, 1], 1);
    c.draw({ lit: o.lit ?? -1, shade: o.shade, rim: o.rim, ...p }); if (o.key) c.castFrom(o.key); return c; };
  const focusOn = (x, y, z, coc = 2.4, range = 1) => { look.focus = cam.position.distanceTo(V((set === 'vil' ? XV : XC) + x, y, z)); look.coc = coc; look.range = range; };

  // ================================================================ VILLAGE (the loop: the basket, the new dragon comes down)
  if (set === 'vil') {
    for (const [i, f] of PV.fires.entries()) { f.scale.set(1, 1 + .2 * Math.sin(t * 15 + i * 2) + .1 * Math.sin(t * 31 + i), 1); f.gl.material.opacity = .6 + .15 * Math.sin(t * 11 + i); }
    PV.fireL.intensity = 5 * (1 + .12 * Math.sin(t * 13) + .07 * Math.sin(t * 29));
    PV.flame.scale.set(1, 1 + .18 * Math.sin(t * 19), 1);
    dyn.basket.position.set(XV, .18, -1.0); face(dyn.basket, cam); dyn.basket.visible = true; dyn.basket.set(0, t > T(108) || t < T(6) ? 1 : 0); dyn.basket.material.color.setRGB(1, .9, .9);
    // the new dragon (you), dark against the red sky, coming down slowly; only in the loop part
    if (loop || t > T(108)) {
      const u = loop ? loopU(t) : 0, k = u / LOOPLEN;
      const px = putDragon(cam, XV + lerp(1.0, .5, k), lerp(2.5, 1.9, k), -1.5, -1, ['fly', 'calm', 0, (u * 1.6) % 1, 0, 0], [.42, .3, .36]);
      void px;
    }
    if (t > T(102) && !loop) focusOn(0, 2, -3, 2, 3); else focusOn(0, .4, -1, 2.4, 2.4);
    look.tint = [1.12, .96, .92]; look.sat = 1.18;
  }

  // ================================================================ CAVE
  else {
    for (const [i, tw] of P.twinkle.entries()) tw.material.opacity = Math.max(0, Math.sin(t * 2.3 + i * 1.7)) ** 6 * .9;
    for (const [i, tr] of P.torches.entries()) { tr.f.scale.set(1, 1 + .2 * Math.sin(t * 17 + i * 2), 1); tr.l.intensity = 3 * (1 + .08 * Math.sin(t * 21 + i)); }
    const O = { key: P.goldL.position, lit: 1, shade: '#e8d8c8', rim: { color: '#ffb060', a: .35 } };
    // ---- the dragon
    const cover = 1 - ramp(t, T(26) + .1, T(28) + .3);
    let expr = 'calm', mouth = 0;
    if (t < T(13)) expr = 'soft';
    else if (t < T(26)) expr = 'angry';
    else if (t < T(63)) expr = t > T(45) ? 'scared' : 'calm';
    else if (t < T(82)) { expr = 'soft'; mouth = say(t, T(71), TE(81)) * .45; }
    else expr = 'soft';
    const drOn = !wallOn;
    if (drOn) { const px = putDragon(cam, XC + DRG[0], 0, DRG[1], 1, ['sit', expr, mouth, 0, 0, .2, cover], [1, .95, .92]); void px; }
    // ---- you
    const step = ramp(t, T(26) + .2, T(31));
    const kx = lerp(KIDB[0], KIDF[0], step), kz = lerp(KIDB[1], KIDF[1], step), walk = step > 0 && step < 1;
    const fire = t > T(34) - .1 ? ramp(t, T(34) - .1, T(34) + .3) * (1 + .5 * ramp(t, T(37), T(45))) : 0;
    const arm = ramp(t, T(45), T(49));                       // the fire climbs the arms
    const scales = ramp(t, T(50), T(55) + .4), red = ramp(t, T(54) - .1, T(54) + .4);
    const handsUp = t > T(34) - .15;
    let kp;
    if (t < T(21)) kp = { expr: t < T(13) ? 'smile' : 'worried', look: .7, lookY: .4, blink: bl(3), sweat: t > T(13) ? .5 : 0 };
    else if (t < T(26)) kp = { expr: 'angry', look: .9, blink: bl(3) };
    else if (t < T(37)) kp = { expr: 'focused', look: walk ? .9 : .6, blink: bl(3), bob: walk ? Math.abs(Math.sin(t * 9)) * 6 : 0 };
    else if (t < T(50)) kp = { expr: 'surprised', look: 0, lookY: .3, blink: bl(3, T(45)) };
    else if (t < T(63)) kp = { expr: t < T(54) ? 'surprised' : 'angry', look: t > T(56) ? .8 : 0, blink: 0 };
    else if (t < T(94)) kp = { expr: 'worried', look: t > T(86) ? 0 : -.6, lookY: .4, blink: bl(4) };
    else kp = { expr: 'focused', look: 0, blink: 0 };
    const back = wallOn;
    const kid = put('kid', kx, kz, { ...kp, back, scales, red: back ? 0 : red, armL: handsUp ? [62, 50] : undefined, armR: handsUp ? [62, 50] : undefined }, O);
    dyn.fireOn = wallOn ? 0 : fire;
    if (handsUp && !back) {
      for (const s of [-1, 1]) { const h = kid.hand(s); if (!h) continue; const i = s < 0 ? 0 : 1;
        dyn.handGl[i].position.set(h.x, h.y + .05, h.z + .08); dyn.handGl[i].material.opacity = .55; dyn.handGl[i].scale.setScalar(.22 + .1 * fire + .03 * Math.sin(t * 13 + i));
        const f = dyn.handF[i]; f.visible = fire > 0; f.position.set(h.x, h.y + .03, h.z + .05); const fz = Math.min(1, fire) * .8; f.scale.set(fz, fz * (1 + .25 * Math.sin(t * 19 + i * 2)), fz);
        // up the arm: from the hand toward the shoulder
        const sh = W0(kx + s * .12, .78, kz + .02);
        for (let j = 0; j < 4; j++) { const a = dyn.armF[i * 4 + j], u = (j + 1) / 5; if (u > arm) continue; a.visible = true;
          const p = L3(h, sh, u); a.position.set(p.x, p.y, p.z + .05); const sc = .3 * (1 + .3 * Math.sin(t * 17 + j * 2 + i)); a.scale.set(sc, sc, sc); } }
      const h = kid.hand(1); if (h) { P.handL.position.set(h.x, h.y - .1, h.z + .5); dyn.handPos = h; }
      P.handL.intensity = .5 + .3 * fire + .2 * arm;
    } else P.handL.intensity = t > T(86) - .3 && t < T(94) ? 2.2 : 0;   // the fire behind you lights the wall
    if (wallOn) { dyn.wall.sh.material.opacity = .85 * ramp(t, T(88), T(92)) + .15; dyn.wall.sh.scale.setScalar(1 + .02 * Math.sin(t * 9)); P.handL.position.set(XC + 1.5, 1.4, 2.4); }
    // ---- the knights (they run at "started running")
    const Ok = { key: P.knL.position, lit: -1, shade: '#e8c8b8', rim: { color: '#ffa050', a: .5 } };
    const runK = ramp(t, T(60) - .1, T(63) + .5);
    if (runK < 1) for (const [n, [x, z]] of Object.entries(KN)) {
      const i = ['leader', 'k1', 'k2', 'k3', 'k4'].indexOf(n);
      const scared = t > T(50);
      const run = runK > 0;
      const c = put(n, x + runK * (5 + i * .6), z, { expr: scared ? 'surprised' : i % 2 ? 'angry' : 'focused', look: run ? .9 : -.85, back: false, blink: bl(10 + i), sweat: scared ? 1 : 0,
        mouth: t > T(17) - .1 && t < T(21) ? flap(ENV, t + i * .13, FPS) * .7 : 0, bob: run ? Math.abs(Math.sin(t * 11 + i)) * 8 : 0, lean: run ? 10 : 0,
        armR: run ? [40, 30] : n === 'k3' || n === 'k4' ? [110, 70] : [60, 40], propR: n === 'k3' || n === 'k4' ? 'torch' : n === 'k1' || n === 'k2' ? 'spear' : 'sword' }, Ok);
      if (n === 'k3' || n === 'k4') { const h = c.hand(1); if (h) { const g = dyn.torchGl[i - 3]; g.position.set(h.x, h.y + .45, h.z + .05); g.material.opacity = .75 + .15 * Math.sin(t * 17 + i); } }
    }
    P.knL.intensity = 3.5 * (1 - runK * .7);
    // ---- look
    if (t < T(13)) focusOn(-.6, 1.6, .4, 1.8, 2.4);
    else if (t < T(21)) focusOn(3.5, 1.7, .9, 2.2, 1.6);
    else if (t < T(26)) focusOn(KIDB[0], 1, KIDB[1], 2.4, .8);
    else if (wallOn) focusOn(1.3, 2.2, -6.1, 1.6, 3);
    else if ((t > T(56) && t < T(63))) focusOn(4.2, 1.6, .9, 2, 3);
    else if (t > T(63) && t < T(82)) focusOn(.6, 2.6, 0, 2, 2);
    else if (t > T(82) && t < T(86)) focusOn(.8, 1.8, 0, 1.6, 3);
    else focusOn(KIDF[0], 1.2, KIDF[1], 2.4, 1);
    if (scales > 0) look.tint = [1.06 + .1 * scales, .98 - .02 * scales, .94 - .08 * scales];
    for (const [ft, a] of [[T(34), .35], [T(54), .3], [T(55), .3]]) if (t > ft - .02 && t < ft + .3) look.flash = a * (1 - lin(t, ft, ft + .3));
  }
  dyn.embers.update(t); dyn.smoke.update(t);
  look.blur = cp.moving > .15 && !loop ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
function subscribe(g, t, t0, t1, W, H, s) {                 // a LIKE + SUBSCRIBE row with a cursor that clicks SUBSCRIBE
  const u = t - t0; if (u < 0 || t > t1) return;
  const a = Math.min(1, u * 5, (t1 - t) * 6), pop = 1 + .25 * Math.max(0, 1 - u * 5);
  const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
  g.save(); g.globalAlpha = a; g.translate(W / 2, H * .2); g.scale(pop, pop);
  const clicked = u > 1.1;
  // like
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(-430 * s, -60 * s, 300 * s, 120 * s, 60 * s); g.fill(); g.lineWidth = 7 * s; g.strokeStyle = '#14101c'; g.stroke();
  g.fillStyle = '#14101c'; g.font = `900 ${50 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LIKE', -280 * s, 4 * s);
  // subscribe
  g.fillStyle = clicked ? '#4a4458' : '#e0202a'; g.beginPath(); g.roundRect(-100 * s, -60 * s, 530 * s, 120 * s, 60 * s); g.fill(); g.stroke();
  g.fillStyle = '#ffffff'; g.fillText(clicked ? 'SUBSCRIBED' : 'SUBSCRIBE', 165 * s, 4 * s);
  // cursor
  const cx = lerp(420, 190, S(Math.min(1, u / 1.0))) * s, cy = lerp(220, 20, S(Math.min(1, u / 1.0))) * s, press = u > 1.0 && u < 1.2 ? .85 : 1;
  g.translate(cx, cy); g.scale(press, press); g.fillStyle = '#ffffff'; g.strokeStyle = '#14101c'; g.lineWidth = 6 * s;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 90 * s); g.lineTo(24 * s, 68 * s); g.lineTo(42 * s, 104 * s); g.lineTo(58 * s, 96 * s); g.lineTo(40 * s, 62 * s); g.lineTo(72 * s, 60 * s); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
  const txt = (text, x, y, size, col = '#ffffff', a = 1) => { g.save(); g.globalAlpha = a; g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); g.restore(); };
  if (t < T(6) - .05) { const a = Math.min(1, t * 6 + .4, (T(6) - .05 - t) * 5);
    txt('WHAT IF A DRAGON', Wd * .5, H * .15, 84, '#ffffff', a); txt('RAISED YOU?', Wd * .5, H * .215, 120, '#ffd23a', a); txt('FINAL PART', Wd * .5, H * .275, 64, '#ff7a3a', a); }
  const pop = (t0, f) => { const sc = 1 + .3 * Math.max(0, 1 - (t - t0) * 5); g.save(); g.translate(Wd / 2, H * .16); g.scale(sc, sc); f(); g.restore(); };
  if (t >= T(21) - .05 && t < T(26) + .4) pop(T(21), () => { txt('YOU CHOSE:', 0, -55 * s, 60, '#ffffff'); txt('BURN THEM', 0, 30 * s, 110, '#ff5a3a'); });
  drawBadge(g, Wd, H, 'WHAT IF #6 · FINAL PART');
  drawPoll(g, t, T(92) + .3, T(102) - .05, Wd, H, 'Was A the right choice?', { a: 'YES', b: 'NO', icons: ['yes', 'no'], colors: ['#2ecc71', '#ff4757'], y: .2 });
  subscribe(g, t, T(102) + .1, DUR - .35, Wd, H, s);
}
