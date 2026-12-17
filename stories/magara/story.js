// magara ("What if you woke up 40,000 years ago?") — What If #7, Part 1, a vertical Short (~45 s). The viewers pick Part 2 (A: ask her / B: run).
// One world (x 0): the snowy plain where you wake (z ~10, a mammoth walks past), and the cavemen's camp (fire at z -8, a cliff with a cave
// mouth behind it). The phone is a 3D slab: in close-ups it is held in front of the camera (an "insert") by an Arm3D from its owner.
// No hard cuts: glides and whips. Words by index: T(i) = start of word i in voice/words.json.
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow, beam } from '/engine/src/fx.js';
import { drawBadge, drawCta, drawPoll, drawPart2 } from '/engine/src/engage.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, keySpot, pointKey, card } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';
import { snowTex, nightSky } from '/stories/odin/sets.js';
import { mammoth, phone3D } from './creatures.js';

export const NAME = 'magara';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 45;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {};
let P = {};

const YOU = { hat: 'hair', hairColor: '#4a2e22', cloth: '#3a7ae0', clothDark: '#24529a', pocket: true, collar: false, boots: '#f2f2f2', height: 1.45 };
const CAVE = (hair, cloth, h, beard = true) => ({ hat: 'long', hatBack: true, hairColor: hair, beard: beard ? shade(hair, .9) : undefined, beardLen: .95, cloth, clothDark: shade(cloth, .6), pattern: 'fur', collar: false, height: h });
export const LOOK = {
  you: YOU, youSit: { ...YOU, body: 'sit', height: 1.2 },
  woman: { hat: 'long', hatBack: true, hairColor: '#d4d0d8', body: 'robe', cloth: '#6a4a3a', clothDark: '#3e2a22', pattern: 'fur', collar: false, height: 1.5 },
  m0: CAVE('#3a2a22', '#9a6a42', 1.85), m1: CAVE('#5a3a22', '#7a5a3a', 1.8), m2: CAVE('#2a2228', '#a8804a', 1.9), m3: CAVE('#6a4428', '#8a6040', 1.75, false),
  m4: CAVE('#3a2a22', '#6a4a32', 1.85), m5: CAVE('#4a3022', '#b08a5a', 1.8), m6: CAVE('#2a2228', '#8a6a4a', 1.9), m7: CAVE('#5a3a22', '#9a7048', 1.75),
  m8: CAVE('#6a4428', '#7a5232', 1.8, false), m9: CAVE('#3a2a22', '#a07850', 1.85),
};
const MEN = ['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'];
const FIRE = [0, -8];
const YOU_W = [0, 10], YOU_C = [0, -3.0], SEAT = [0, -5.6], WOMAN = [.1, -10.9];
const POS0 = [[-1.0, -5.7], [1.0, -5.8], [-2.3, -6.3], [2.2, -6.4], [-3.1, -7.6], [3.0, -7.7], [-2.5, -9.6], [2.4, -9.7], [-1.3, -10.3], [1.4, -10.4]];
const NIGHT = [[-1.4, -6.4], [1.4, -6.5], [-2.4, -7.2], [2.4, -7.3], [-2.8, -8.6], [2.8, -8.5], [-2.3, -9.8], [2.3, -9.9], [-1.25, -10.6], [1.3, -10.7]];

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 46, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 46, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const zAt = t => lerp(10, 7, lin(t, T(30) - .1, T(36) - .2));
// the walk: the camera rides beside you, then pushes in on "Big mistake"
const WALKCAM = t => { const z = zAt(t), k = ramp(t, T(34) - .1, T(35) + .4); return { pos: [lerp(2.6, 1.5, k), lerp(1.3, 1.25, k), z + lerp(.9, -1.0, k)], look: [0, lerp(.95, 1.15, k), z - lerp(.15, 0, k)], fov: lerp(52, 44, k) }; };
const WHIP = [];
function cameraPath() {
  const k = [
    // hook: you, eyes wide, the mammoth walks behind you
    K(0, [.35, 1.22, 12.2], [0, 1.22, 10], 52, { creep: .1 }),
    K(T(9) + .9, [2.0, 2.4, 16.5], [-.3, 1.5, 6], 56, { dur: 1.3 }),
    // no signal (an insert over your shoulder)
    W_(T(19), [.45, 1.45, 9.25], [.1, 1.0, 10.6], 44),
    // the fire far away
    W_(T(22), [.3, 1.55, 12.3], [0, 1.25, -8], 46),
    K(T(26) + .2, [.22, 1.48, 11.7], [0, 1.2, -8], 40, { dur: 1.6 }),
    // you walk toward it
    W_(T(30) + .4, WALKCAM(T(30) + .4).pos, WALKCAM(T(30) + .4).look, 52),
    K(T(36) - .25, WALKCAM(T(36) - .25).pos, WALKCAM(T(36) - .25).look, 46, { dur: T(36) - .25 - T(30) - .45 }),
    // the camp: they turn around, spears up
    W_(T(36), [.5, 1.45, -2.0], [0, 1.35, -7.2], 50),
    K(T(40) + .1, [.35, 1.35, -3.6], [0, 1.5, -6.6], 46, { dur: .5 }),
    // they've never seen clothes like yours, they step closer
    W_(T(42), [.15, 1.5, -6.9], [0, 1.0, -3.0], 46),
    W_(T(48), [.45, 1.45, -1.9], [0, 1.4, -6], 50),
    // the phone lights up in your pocket
    W_(T(51), [.5, 1.05, -4.95], [0, .95, -3.0], 50),
    // battery 3 % (insert)
    W_(T(59), [.4, 1.5, -2.3], [.05, 1.1, -3.8], 44),
    // the flashlight, they drop
    W_(T(62), [.9, 1.35, -1.6], [-.1, 1.35, -6.2], 52),
    K(T(67) + .2, [2.2, 2.8, -.4], [0, .7, -6.5], 58, { dur: .9 }),
    // they think you're a god
    W_(T(77), [.5, 1.0, -7.6], [0, 1.25, -3.0], 50),
    // that night: the best spot by the fire, the meat
    W_(T(82) + .15, [3.6, 2.3, -2.2], [0, .9, -7.6], 56),
    K(T(92) + .15, [1.0, 1.2, -7.4], [0, 1.0, -5.6], 50, { dur: .6 }),
    // the old woman doesn't bow
    W_(T(97), [.55, 1.35, -4.4], [0, 1.3, -10.9], 40),
    W_(T(103) + .05, [.8, 1.45, -8.9], [.1, 1.3, -10.9], 42),
    K(T(108) + .3, [.75, 1.5, -8.7], [.1, 1.45, -10.9], 44, { dur: 1.0 }),
    K(T(114) + .1, [.75, 1.55, -9.6], [.3, 1.5, -10.7], 40, { dur: .8 }),
    // a phone (hers, insert) — exactly like yours (insert)
    W_(T(118), [.15, 1.5, -9.75], [.1, 1.48, -10.9], 40),
    W_(T(120), [.4, 1.3, -4.5], [0, 1.25, -10.9], 40),
    // the choice
    K(T(123) + .2, [2.6, 1.9, -3.2], [0, 1.1, -8.2], 54, { dur: 1.0 }),
    W_(T(128), [.6, 1.5, -8.6], [.1, 1.35, -10.9], 44),
    W_(T(135), [.3, 1.6, -3.6], [0, 1.3, 8], 50),
    W_(T(137), [.2, 4.6, 1.5], [0, .6, -8], 54, { creep: .06 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .12, drift: .05 });
}

// ---------------------------------------------------------------- the world
const emis = (r, g, b) => new THREE.MeshBasicMaterial({ color: HDR(r, g, b) });
export function rockTex(rep, { base = '#4a4a66', seed = 9 } = {}) {
  const [c, g] = cv(512, 512); const R = rng(seed); g.fillStyle = D(base); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { g.globalAlpha = .25; g.fillStyle = D(shade(base, .7 + R() * .6)); g.beginPath(); g.ellipse(R() * 512, R() * 512, 30 + R() * 70, 20 + R() * 40, R() * 3, 0, 6.29); g.fill(); }
  g.globalAlpha = .5; g.strokeStyle = D(shade(base, .55)); g.lineWidth = 3;
  for (let i = 0; i < 18; i++) { let x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (R() - .5) * 80; y += (R() - .5) * 80; g.lineTo(x, y); } g.stroke(); }
  g.globalAlpha = 1; return tx(c, rep);
}
export function pine(g, x, z, h = 4, seed = 1) {
  const R = rng(seed), grp = new THREE.Group(); grp.position.set(x, 0, z); g.add(grp);
  cyl(.12 * h / 4, .16 * h / 4, h * .3, flat('#4a3a3a'), 0, h * .15, 0, grp, 8);
  const green = flat('#2e5a5a'), snow = flat('#e8eef8');
  for (let k = 0; k < 3; k++) { const y = h * (.28 + k * .2), r = h * (.3 - k * .07);
    cyl(0, r, h * .32, green, 0, y + h * .14, 0, grp, 9); const sn = cyl(0, r * .62, h * .16, snow, 0, y + h * .24, 0, grp, 9); sn.position.y += h * .02; }
  grp.rotation.y = R() * 6; return grp;
}
export function buildWorld(scene) {
  const g = new THREE.Group(); scene.add(g); P = { g, lights: [] };
  plane(140, 140, painted(snowTex([24, 24], { base: '#dfe8f6', blue: '#a8bce4' })), 0, 0, 0, g, { rx: -Math.PI / 2 });
  P.sky = nightSky(70, { top: '#080c2c', mid: '#1a2668', low: '#4a5aa8', aurora: .7, seed: 17, stars: 700, mtn: '#24306a' }); g.add(P.sky);
  // the cliff with the cave mouth (its face at z -14), snow on top
  const rock = painted(rockTex([6, 2]));
  P.cliff = box(120, 9, 6, rock, 0, 4.5, -17, g);
  box(120.4, .5, 6.4, flat('#e8eef8'), 0, 9.1, -17, g);
  for (let k = 0; k < 30; k++) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 + (k % 4) * .9, 0), rock); b.position.set(-58 + k * 4 + (k % 3), 9 + (k % 4) * .5, -16.5 + (k % 2)); b.rotation.set(k, k * 1.7, 0); g.add(b); }
  for (let k = 0; k < 14; k++) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1 + (k % 3) * .7, 0), rock); b.position.set(-20 + k * 3.1 + (k % 2) * .8, .4 + (k % 3) * .3, -13.6 + (k % 2) * .3); b.rotation.set(k, k * 2, 0);
    if (Math.abs(b.position.x) > 3.4) g.add(b); }
  const [ac, ag] = cv(512, 512);                               // the cave mouth: a dark arch
  const agr = ag.createRadialGradient(256, 512, 40, 256, 400, 300); agr.addColorStop(0, D('#2a1a1a')); agr.addColorStop(1, D('#06040a'));
  ag.fillStyle = agr; ag.beginPath(); ag.moveTo(30, 512); ag.bezierCurveTo(10, 120, 500, 120, 482, 512); ag.closePath(); ag.fill();
  P.mouth = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), new THREE.MeshBasicMaterial({ map: tx(ac), transparent: true, alphaTest: .05 })); P.mouth.position.set(0, 2.8, -13.97); g.add(P.mouth);
  // hides drying on a rack, a skull, bones: the camp
  const rackM = flat('#5a3a2a');
  for (const x of [-4.6, -3.0]) cyl(.05, .06, 2.0, rackM, x, 1.0, -11.8, g, 6);
  cyl(.04, .04, 1.8, rackM, -3.8, 1.9, -11.8, g, 6).rotation.z = Math.PI / 2;
  for (const [x, c] of [[-4.2, '#9a6a42'], [-3.4, '#7a5232']]) { const h = plane(.7, 1.2, new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }), x, 1.3, -11.8, g); h.rotation.z = .05; }
  P.skull = new THREE.Mesh(new THREE.SphereGeometry(.22, 14, 10), flat('#efe6d2')); P.skull.position.set(3.6, .2, -11.4); P.skull.scale.set(1.3, .8, 1); g.add(P.skull);
  for (let k = 0; k < 5; k++) cyl(.03, .03, .6, flat('#efe6d2'), 3.9 + k * .15, .05, -11.0 + (k % 2) * .2, g, 6).rotation.set(Math.PI / 2, k, 0);
  // pines: around the place you wake and along the camp
  let s = 1;
  for (const [x, z, h] of [[-7, 6, 5], [-9.5, 11, 6], [-6.2, 15, 4.5], [7.5, 7.5, 5.5], [9.2, 12.8, 6.2], [6.4, 16.5, 4.8], [-12, 2, 6], [12.5, 1, 6.5], [-8.5, -4, 5.5], [8.8, -5, 6], [-11, -10, 7], [11, -9.5, 6.5], [-15, 8, 6], [15, 6, 7], [-4.5, 22, 6], [5, 24, 6.5], [0, 30, 7], [-18, -2, 7], [18, -3, 7]]) pine(g, x, z, h, s++);
  // the fire: a ring of stones, logs, flames
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, st = new THREE.Mesh(new THREE.DodecahedronGeometry(.16, 0), flat('#5a5a6a')); st.position.set(FIRE[0] + Math.cos(a) * .7, .08, FIRE[1] + Math.sin(a) * .7); st.rotation.set(k, k, 0); g.add(st); }
  for (let k = 0; k < 4; k++) cyl(.09, .09, 1.2, flat('#4a2e22'), FIRE[0], .14, FIRE[1], g, 8).rotation.set(0, k * .8, Math.PI / 2);
  P.fire = new THREE.Group(); P.fire.position.set(FIRE[0], 0, FIRE[1]); P.fire.scale.setScalar(.75); g.add(P.fire);
  P.flames = [];
  for (const [x, z, r, h, c] of [[0, 0, .4, 1.15, [1.7, .5, .12]], [-.2, .1, .28, .9, [1.9, .7, .16]], [.22, -.05, .26, .85, [1.9, .7, .16]], [0, .05, .18, .6, [2.2, 1.2, .4]]]) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), emis(...c)); f.position.set(x, h / 2 + .05, z); f.layers.set(1); P.fire.add(f); P.flames.push(f); }
  P.fireGl = glow(scene, [FIRE[0], .8, FIRE[1] + .2], '#ff8a3a', 2.4, .45);
  P.fireL = pointKey('#ff9a50', 5.5, [FIRE[0], 1.3, FIRE[1] + .4], { decay: 1.0, far: 30 }); scene.add(P.fireL); P.lights.push(P.fireL);
  P.camp = glow(scene, [FIRE[0], 1.2, FIRE[1]], '#ffa050', 3.2, 0);      // the far halo seen from the plain
  // the seat (a flat rock) for the night
  P.seat = new THREE.Mesh(new THREE.CylinderGeometry(.42, .5, .34, 9), flat('#6a6a7a')); P.seat.position.set(SEAT[0], .17, SEAT[1]); g.add(P.seat);
  P.fur = new THREE.Mesh(new THREE.CylinderGeometry(.44, .44, .05, 12), flat('#b08a5a')); P.fur.position.set(SEAT[0], .36, SEAT[1]); g.add(P.fur);
  // moon + sky light
  P.moon = keySpot('#b8c8ff', 1.3, [-14, 18, 14], [0, 0, -2], .6, { far: 80 }); scene.add(P.moon, P.moon.target); P.lights.push(P.moon);
  P.hemi = new THREE.HemisphereLight('#7088e0', '#3a3a6a', .85); scene.add(P.hemi); P.lights.push(P.hemi);
  // the flashlight: a cold spot from the phone
  P.flash = new THREE.SpotLight('#e8f2ff', 0, 14, .5, .5, 1); scene.add(P.flash, P.flash.target); P.lights.push(P.flash);
  P.pocketL = new THREE.PointLight('#bfe8ff', 0, 2.5, 1.5); scene.add(P.pocketL); P.lights.push(P.pocketL);
  shadows(g); return P;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.5) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#0c1030');
  buildWorld(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.mam = mammoth(6.4); scene.add(dyn.mam);
  dyn.phone = phone3D('#ff7a2a'); scene.add(dyn.phone);
  dyn.phone2 = phone3D('#ff7a2a'); scene.add(dyn.phone2);
  dyn.armYou = new Arm3D(scene, cast.you); dyn.armSit = new Arm3D(scene, cast.youSit); dyn.armW = new Arm3D(scene, cast.woman);
  dyn.lens = glow(scene, [0, 0, 0], '#f0f6ff', .9, 0);
  dyn.glint = glow(scene, [0, 0, 0], '#ffffff', .6, 0);
  dyn.pocketGl = glow(scene, [0, 0, 0], '#bfe8ff', .5, 0);
  dyn.beam = beam(scene, [0, 0, 0], [0, -1, 0], { r0: .04, r1: 1.5, color: '#dfeaff', strength: .7 });
  dyn.snow = new Smoke(scene, { color: '#f4f8ff', maxPoints: 1800, H: ctx.H });
  for (const [cx, cz, n] of [[0, 11, 360], [0, -6, 360]]) for (let k = 0; k < 4; k++) dyn.snow.wisps.push({ n: n / 4, size: .045, alpha: .95, seed: k * 3 + 1, speed: .07, on: () => true,
    path: (u, t, i) => { const a = (i * 12.9898 + k * 7.1) % 1, b = (i * 78.233 + k * 3.7) % 1; return [cx + (a - .5) * 12 + .5 * u * 2 + Math.sin(t * .8 + i) * .12, 6 * (1 - u), cz + (b - .5) * 12 + Math.sin(i * 3.1 + k) * .2]; } });
  dyn.embers = new Smoke(scene, { color: '#ffb060', maxPoints: 400, H: ctx.H, additive: true });
  dyn.embers.wisps.push({ n: 160, size: .05, alpha: .95, seed: 3, speed: .3, on: () => true, path: (u, t, i) => [FIRE[0] + Math.sin(u * 5 + i) * .3 + ((i * 37) % 7 - 3) * .06, .6 + u * 4, FIRE[1] + ((i * 13) % 5 - 2) * .08] });
  dyn.cam = cameraPath();
  dyn.cam.kick(T(36), .3); dyn.cam.kick(T(40) + .1, .35); dyn.cam.kick(T(62), .3); dyn.cam.kick(T(73), .25); dyn.cam.kick(T(118), .2);

  // ---- sound cues (mix.py)
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['plain', 19], ['camp', 36], ['light', 59], ['god', 77], ['night', 82], ['woman', 97], ['choice', 123]]) cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'wind', { dur: T(36) }); cue(.15, 'trumpet'); cue(.6, 'steps', { dur: 3.2, g: .6, heavy: 1 }); cue(T(9) + .4, 'trumpet', { g: .5 });
  cue(T(19), 'beep', { g: .6 }); cue(T(22) + .2, 'fire', { dur: 3, g: .4 }); cue(T(30), 'snow', { dur: T(36) - T(30) }); cue(T(34), 'sting', { g: .7 }); cue(T(35), 'heart', { dur: 1.7 });
  cue(T(36) - .2, 'fire', { dur: DUR - T(36) }); cue(T(37), 'crowd', { dur: 1.2 }); cue(T(40), 'spears'); cue(T(42), 'growl', { g: .5 }); cue(T(48), 'snow', { dur: 1.4, g: 1.2 });
  cue(T(51), 'buzz', { dur: 1.2 }); cue(T(59), 'beep'); cue(T(60) + .1, 'beep'); cue(T(62) + .05, 'flash'); cue(T(63), 'crowd', { dur: 1.0, g: 1.3 });
  cue(T(73), 'thud', { n: 10 }); cue(T(77), 'shimmer'); cue(T(78), 'choirhit');
  cue(T(82), 'wind', { dur: 3, g: .6 }); cue(T(88), 'crowd', { dur: 1.6, g: .5, cheer: 1 }); cue(T(92), 'sizzle', { dur: 1.4 });
  cue(T(97), 'drone', { dur: 3.2 }); cue(T(103), 'heart', { dur: 3.4 }); cue(T(112), 'glint'); cue(T(118) + .05, 'sting'); cue(T(120) + .05, 'glint');
  cue(T(123), 'heart', { dur: 4 }); cue(T(128), 'click'); cue(T(135), 'click'); cue(T(137), 'trumpet', { g: .35 }); cue(T(141), 'beep', { g: .5 });
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = y > -.05; }
const face = (m, cam) => { m.rotation.set(0, Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z), 0); };
// who looks at what: back = the camera is behind them; look = -1..1 sideways on the card
function gaze(cam, x, z, tx, tz) {
  const vx = tx - x, vz = tz - z, cx = cam.position.x - x, cz = cam.position.z - z, n = Math.hypot(vx, vz) || 1, m = Math.hypot(cx, cz) || 1;
  const dot = (vx * cx + vz * cz) / n / m, ry = Math.atan2(cx, cz), side = (vx * Math.cos(ry) - vz * Math.sin(ry)) / n;
  return { back: dot < -.25, look: Math.max(-1, Math.min(1, side * 1.3)) };
}
// kneeling = the Toon's sitting body (redrawn when it changes)
function kneel(n, on) { const c = cast[n]; const b = on ? 'sit' : undefined; if (c.look.body !== b) { c.look.body = b; c.key = null; } }
// an insert: the phone held in front of the camera
function insert(ph, cam, d = .42, dx = .02, dy = -.03, tilt = 0) {
  const f = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  cam.getWorldDirection(f);
  ph.position.copy(cam.position).addScaledVector(f, d).addScaledVector(rt, dx).addScaledVector(up, dy);
  ph.quaternion.copy(cam.quaternion); ph.rotateZ(tilt); ph.visible = true;
  return ph.position.clone().addScaledVector(up, -.1);
}

export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  if (t > T(30) + .4 && t < T(36) - .25) { const w = WALKCAM(t); cam.position.set(...w.pos); cam.lookAt(...w.look); cam.fov = w.fov; cam.updateProjectionMatrix(); }
  if (THUMB) { cam.position.set(.9, 1.35, -1.7); cam.lookAt(-.1, 1.35, -6.2); cam.fov = 56; cam.updateProjectionMatrix(); cp.moving = 0; }
  cam.updateMatrixWorld();
  for (const c of Object.values(cast)) c.hide();
  for (const a of [dyn.armYou, dyn.armSit, dyn.armW]) a.hide();
  dyn.phone.visible = dyn.phone2.visible = dyn.mam.visible = false; dyn.beam.visible = false;
  for (const g of [dyn.lens, dyn.glint, dyn.pocketGl]) g.material.opacity = 0;
  P.flash.intensity = 0; P.pocketL.intensity = 0;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  let look = { focus: 4, coc: 2.2, range: 1.4, sat: 1.12, lift: [.05, .05, .1], bloom: 1.1, vignette: .42, tint: [1, 1, 1] };
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1, o.pitch || 0);
    c.draw({ lit: o.lit ?? -1, shade: o.shade, rim: o.rim, ...p }); if (o.key) c.castFrom(o.key); return c; };
  const focusOn = (x, y, z, coc = 2.6, range = .8) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const plain = cam.position.z > 3.2 && t < T(36) - .3;        // the plain where you wake, or the camp
  const night = t > T(82) - .2;
  // fire
  const fs = night ? 1.3 : 1.0;
  for (const [i, f] of P.flames.entries()) f.scale.set(fs, fs * (1 + .2 * Math.sin(t * 15 + i * 2) + .1 * Math.sin(t * 31 + i)), fs);
  P.fireL.intensity = 5.5 * fs * (1 + .12 * Math.sin(t * 13) + .07 * Math.sin(t * 29)); P.fireGl.material.opacity = .42 + .06 * Math.sin(t * 11);
  P.camp.material.opacity = plain ? .4 + .06 * Math.sin(t * 7) : 0;
  P.seat.visible = P.fur.visible = night;
  P.hemi.intensity = night ? .6 : .85; P.moon.intensity = night ? .9 : 1.3;
  const fireKey = P.fireL.position;
  const OF = { key: fireKey, lit: 1, shade: '#e8c8b8', rim: { color: '#ffa050', a: .45 } };

  // ================================================================ THE PLAIN
  if (plain) {
    // the mammoth walks past behind you (left to right), later far out in the dark
    const mx = -4.2 + t * 1.9, ph = (t * .8) % 1;
    if (mx < 14 && t < T(22) - .3) { const m = dyn.mam; m.visible = true; m.position.set(mx, 0, 4.0); face(m, cam); m.scale.set(1, 1, 1); m.paint('m' + Math.round(ph * 24), ph); m.material.color.setRGB(.78, .8, .95); }
    // you
    let x = YOU_W[0], z = YOU_W[1], p = {}, walk = 0;
    const walking = t > T(30) - .1;
    if (walking) { z = zAt(t); }
    const g = gaze(cam, x, z, 0, walking || t > T(22) - .3 ? -8 : z + 5);
    if (t < T(9)) p = { expr: 'surprised', look: Math.sin(t * 2.2) * .8, blink: bl(2, .9), sweat: t > 1.2 ? .6 : 0 };
    else if (t < T(19)) p = { expr: 'worried', look: g.look * .6 + .3 * Math.sin(t * 1.6), blink: bl(2) };
    else if (t < T(22) - .1) p = { expr: 'worried', look: .2, lookY: -.35, blink: bl(3), noArmR: true };
    else p = { expr: walking ? 'focused' : 'worried', look: g.look, blink: bl(4), back: g.back, bob: walking ? Math.abs(Math.sin(t * 9)) * 8 : 0 };
    const you = put('you', x, walking ? .03 * Math.abs(Math.sin(t * 9)) : 0, z, p, { key: P.moon.position, lit: -1, shade: '#d8d8f0', tint: [.92, .94, 1.05] });
    if (t > T(19) - .25 && t < T(22) - .1) {               // NO SIGNAL (insert)
      const hp = insert(dyn.phone, cam, .5, .03, -.04, .08); dyn.phone.mode('nosig'); dyn.armYou.set(1, hp, { sag: .05 });
    }
    if (t < T(9)) focusOn(0, 1.2, 10, 1.6, 1.2); else if (t < T(19)) focusOn(0, 1, 9, 2, 4); else if (t < T(22)) focusOn(.1, 1, 10.4, 3, .3); else focusOn(0, 1.2, walking ? z : -4, 2, walking ? 2 : 14);
    look.tint = [.94, .98, 1.08]; look.sat = 1.08;
  }

  // ================================================================ THE CAMP
  else {
    const turned = t > T(37) + .25, spears = t > T(40) - .05, closer = ramp(t, T(48) - .1, T(50) + .4);
    const glowPocket = t > T(51) - .1 && t < T(59) + .1, flash = t > T(62) && !night;
    const bowK = i => ramp(t, T(73) - .2 + i * .045, T(73) + .4 + i * .045);
    // ---- you
    let you = null;
    if (!night) {
      const [x, z] = YOU_C, g = gaze(cam, x, z, 0, -7);
      let p = { expr: 'worried', look: g.look, blink: bl(5), back: g.back, sweat: !g.back && t > T(38) && t < T(62) ? .8 : 0 };
      if (t > T(51) - .1 && t < T(59)) p = { ...p, expr: 'surprised', lookY: -.4, look: .1 };
      if (t > T(59) - .2) p = { ...p, expr: t > T(77) - .3 ? 'smug' : 'surprised', lookY: t < T(62) ? -.3 : 0, noArmR: true, sweat: t > T(77) - .3 ? 0 : .6 };
      you = put('you', x, 0, z, p, { ...OF, lit: g.back ? 1 : -1, tint: [1, .96, .94] });
      if (glowPocket) { const pp = you.toWorld(-44, 560, .06); dyn.pocketGl.position.copy(pp); dyn.pocketGl.material.opacity = .65 + .25 * Math.sin(t * 9); dyn.pocketGl.scale.setScalar(.28);
        P.pocketL.position.copy(pp).add(V(0, 0, -.2)); P.pocketL.intensity = 1.6; }
      if (t > T(59) - .25 && t < T(62) - .15) {           // battery 3 % (insert)
        const hp = insert(dyn.phone, cam, .5, .02, -.03, -.06); dyn.phone.mode('bat', (t * 2.5) % 1); dyn.armYou.set(1, hp, { sag: .05 });
      } else if (t >= T(62) - .15 && t < T(77) - .3) {                       // the phone held out, its back to them, the light on
        const hp = V(x + .2, 1.18, z - .42); const ph = dyn.phone; ph.visible = true; ph.position.copy(hp); ph.rotation.set(0, 0, 0); ph.mode('light');
        dyn.armYou.set(1, hp.clone().add(V(0, -.06, .02)), { sag: .06 });
        const on = ramp(t, T(62) - .05, T(62) + .15);
        const lensP = hp.clone().add(V(-.022, .045, -.012)); dyn.lens.position.copy(lensP); dyn.lens.material.opacity = .95 * on; dyn.lens.scale.setScalar(.35);
        P.flash.position.copy(lensP); P.flash.target.position.set(0, 1.4, -6.4); P.flash.intensity = 30 * on;
        const tgt = V(0, 1.5, -7.0), len = lensP.distanceTo(tgt); const b = dyn.beam; b.visible = on > 0;
        b.position.copy(lensP).lerp(tgt, .5); b.quaternion.setFromUnitVectors(V(0, 1, 0), lensP.clone().sub(tgt).normalize()); b.scale.set(on, len, on);
      }
    } else {
      const [x, z] = SEAT, g = gaze(cam, x, z, 0, -10);
      const meat = t > T(92) - .25 && t < T(97) + .2;
      let p = { expr: meat ? 'laugh' : t < T(97) ? 'grin' : t < T(118) ? 'worried' : 'surprised', look: g.look, blink: bl(6, T(97)), back: g.back,
        armR: meat ? [70, 40] : undefined, propR: meat ? 'meat' : undefined, noArmR: t > T(120) - .25 && t < T(123) - .1 };
      you = put('youSit', x, .34, z, p, { ...OF, lit: g.back ? 1 : -1, tint: [1, .95, .9] });
      if (t > T(120) - .25 && t < T(123) - .1) {            // yours (insert), 11:11
        const hp = insert(dyn.phone, cam, .42, -.04, -.03, .05); dyn.phone.mode('lock'); dyn.armSit.set(1, hp, { sag: .05 });
      }
    }
    // ---- the men
    MEN.forEach((n, i) => {
      let [x, z] = night ? NIGHT[i] : POS0[i], y = 0, pitch = 0;
      const tgt = night ? SEAT : (turned ? YOU_C : FIRE);
      if (!night && closer > 0) { const dx = YOU_C[0] - x, dz = YOU_C[1] - z, d = Math.hypot(dx, dz), step = Math.min(.8, Math.max(0, d - 1.6)) * closer; x += dx / d * step; z += dz / d * step; }
      const g = gaze(cam, x, z, tgt[0], tgt[1]);
      let p = { expr: 'neutral', look: g.look, blink: bl(10 + i), back: g.back || (!turned && !night && i < 6 && cam.position.z > -5), propR: 'spear', armR: [40, 30] };
      if (!night) {
        if (turned) p.expr = t < T(40) ? 'surprised' : t < T(51) - .1 ? (i % 3 ? 'angry' : 'focused') : t < T(62) ? 'surprised' : 'worried';
        if (spears && t < T(73)) p.armR = [120, 60];
        if (flash) { p.blink = t < T(67) ? (i % 2 ? .6 : .3) : 0; p.lid = .5; }
        const k = bowK(i);
        if (k > 0) { kneel(n, k > .5); y = k > .5 ? -.08 : -.35 * k; pitch = (g.back ? -.25 : .25) * k; p.blink = k > .4 ? 1 : p.blink; p.lookY = -.6 * k; p.armR = k > .5 ? [100, 80] : [lerp(120, 30, k), 20]; p.armL = k > .5 ? [100, 80] : [35, 20]; p.propR = k > .5 ? undefined : 'spear'; }
        else kneel(n, false);
      } else {                                               // kneeling around you, adoring
        kneel(n, true); y = -.05; pitch = (g.back ? -.1 : .1); p = { ...p, expr: t > T(97) && i % 3 === 0 ? 'neutral' : 'smile', blink: bl(10 + i), propR: undefined, armR: [30, 20], lookY: -.1 };
      }
      const flashLit = flash && !night ? .45 * ramp(t, T(62), T(62) + .2) * (1 - ramp(t, T(77), T(82))) : 0;
      put(n, x, y, z, p, { ...OF, lit: g.back ? 1 : -1, tint: [1 + flashLit, .94 + flashLit, .9 + flashLit * 1.2], pitch });
    });
    // ---- the old woman: she never bows
    {
      const [x, z] = WOMAN, g = gaze(cam, x, z, night ? SEAT[0] : 0, night ? SEAT[1] : -3);
      const hold = night && t > T(108) - .1;
      const lift = ramp(t, T(108) - .1, T(110) + .2);
      const insertHer = t > T(118) - .25 && t < T(120) - .2;
      const p = { expr: night ? 'focused' : 'neutral', look: g.look, blink: bl(30, T(97), T(103)), back: g.back, lid: .45, noArmR: hold };
      const w = put('woman', x, 0, z, p, { ...OF, lit: g.back ? 1 : -1, tint: [1, .94, .9] });
      if (hold) {
        let hp;
        if (insertHer) hp = insert(dyn.phone2, cam, .42, .03, -.02, -.1);
        else { const s = w.shoulder(1); hp = s.clone().lerp(V(x + .38, 1.45, z + .35), .2 + .8 * lift); hp.y = lerp(s.y - .35, 1.52, lift);
          const ph = dyn.phone2; ph.visible = true; ph.position.copy(hp); ph.lookAt(cam.position); }
        dyn.phone2.mode('old', 0, lerp(.3, 1.25, ramp(t, T(112), T(114)))); dyn.armW.set(1, hp.clone().add(V(0, -.06, 0)), { sag: .05 });
        if (t > T(110) && t < T(118)) { const gk = Math.max(0, Math.sin((t - T(110)) * 3.2)) ** 6; dyn.glint.position.copy(hp).add(V(.03, .06, .05)); dyn.glint.material.opacity = gk; dyn.glint.scale.setScalar(.25 + .35 * gk); }
      }
    }
    // ---- the mammoth far out in the dark (B: run)
    if (night && t > T(135) - .3 && t < T(137)) { const m = dyn.mam, ph = (t * .5) % 1; m.visible = true; m.position.set(-6 + (t - T(135)) * 1.4, 0, 22); face(m, cam); m.scale.set(1, 1, 1); m.paint('m' + Math.round(ph * 24), ph); m.material.color.setRGB(.25, .28, .45); }
    // focus
    if (t < T(42)) focusOn(0, 1.4, -6.5, 2.2, 3);
    else if (t < T(51)) focusOn(0, 1.1, -3.0, 2.4, 1.2);
    else if (t < T(59)) focusOn(0, .8, -3.0, 2.6, .6);
    else if (t < T(62)) focusOn(0, 1, -2.9, 3, .3);
    else if (t < T(77)) focusOn(0, 1.2, -6.5, 2, 3);
    else if (t < T(82)) focusOn(0, 1.4, -3.0, 2.4, 1.2);
    else if (t < T(92)) focusOn(0, 1, -7.6, 1.6, 6);
    else if (t < T(97)) focusOn(0, .9, -5.6, 2.4, .8);
    else if (t < T(118)) focusOn(.1, 1.4, -10.9, 2.4, 1.5);
    else if (t < T(123)) focusOn(cam.position.x, cam.position.y - .03, cam.position.z - .42, 3.2, .15);
    else if (t > T(135) && t < T(137)) focusOn(0, 1, 14, 1.2, 20);
    else focusOn(0, 1.2, -8, 1.6, 6);
    look.tint = night ? [1.0, .94, 1.02] : [1.04, .98, .96];
    if (t > T(62) && t < T(62) + .3) look.flash = .55 * (1 - lin(t, T(62), T(62) + .3));
  }

  dyn.snow.update(t); dyn.embers.update(t);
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
  // the title in the first seconds
  if (t < T(9) - .05) { const a = Math.min(1, t * 6 + .4, (T(9) - .05 - t) * 5);
    txt('WHAT IF YOU WOKE UP', Wd * .5, H * .17, 80, '#ffffff', a); txt('40,000 YEARS AGO?', Wd * .5, H * .235, 104, '#7ad8ff', a); }
  // the battery (points at the ending: what happens when it dies?)
  if (t > T(59) && t < DUR) {
    const pct = t > T(141) ? 2 : 3, a = Math.min(1, (t - T(59)) * 5), pulse = .75 + .25 * Math.sin(t * 6);
    const pop = 1 + .3 * Math.max(0, 1 - (t - T(59)) * 4) + (t > T(141) ? .3 * Math.max(0, 1 - (t - T(141)) * 4) : 0);
    g.save(); g.globalAlpha = a; g.translate(Wd * .8, H * .06); g.scale(pop, pop);
    const bw = 120 * s, bh = 54 * s;
    g.fillStyle = 'rgba(18,12,32,.75)'; g.beginPath(); g.roundRect(-bw * .75, -bh * .9, bw * 1.95, bh * 1.8, 18 * s); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 6 * s; g.beginPath(); g.roundRect(-bw * .6, -bh / 2, bw, bh, 9 * s); g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(bw * .42, -bh * .2, 8 * s, bh * .4);
    g.fillStyle = `rgba(255,${40 + 30 * pulse},${40 + 30 * pulse},1)`; g.fillRect(-bw * .52, -bh * .34, bw * .12, bh * .68);
    g.font = `900 ${46 * s}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ff5a5a'; g.fillText(pct + '%', bw * .62, 2 * s);
    g.restore();
  }
  drawBadge(g, Wd, H, 'WHAT IF #7 · PART 1');
  drawCta(g, t, T(103), Wd, H, 'Follow, you decide Part 2', { y: .27 });
  const hiA = t > T(128) && t < T(135) ? 1 : t > T(138) && t < TE(138) + .2 ? 1 : 0, hiB = t > T(135) && t < T(137) ? 1 : t > T(140) && t < TE(140) + .2 ? 1 : 0;
  drawPoll(g, t, T(123), T(141) - .05, Wd, H, 'What do you do?', { a: 'ASK HER', b: 'RUN', icons: ['phone', 'run'], colors: ['#e08a2a', '#3a7ae0'], hi: [hiA, hiB], arrow: t > T(137), y: .2 });
  drawPart2(g, t, T(141), Wd, H, { text: 'PART 2 = YOUR CHOICE', sub: 'FOLLOW', y: .19 });
}
