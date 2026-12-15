// dragon2 ("What if a dragon raised you?") — What If #6, Part 2 (viewers chose A: the dragon). A vertical Short, ~42.6 s.
// One set: Part 1's gold CAVE (odin's cave, x 500), staged sideways: you on the left, the dragon in the middle facing +x,
// the knights on the right. Spears bounce off its scales, chains hit its neck, fire arrows rain, it covers you with its wing
// (creatures.js `cover`), a spear goes through it, it tells its secret, the viewers vote again (A destroy / B escape).
// No hard cuts: glides and whips. Words by index: T(i) = start of word i in voice/words.json.
import * as THREE from 'three';
import { Toon, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow } from '/engine/src/fx.js';
import { drawBadge, drawCta, drawPoll, drawPart2 } from '/engine/src/engage.js';
import { V, HDR, card, cyl, painted, flat } from '/stories/misir/lib.js';
import { buildCave } from '/stories/odin/sets.js';
import { dragon, goldTex } from '/stories/dragon/creatures.js';

export const NAME = 'dragon2';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 42.6;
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
let P = null, ENV = [];
const XC = 500;                                   // the cave's x
const W0 = (x, y, z) => V(XC + x, y, z);

const KID = { hat: 'hair', hairColor: '#3a2630', cloth: '#5a8a6a', clothDark: '#3a6048', sash: '#8a5a30' };
const KNIGHT = { hat: 'helm', cloth: '#9aa2b8', clothDark: '#5a6278', sash: '#b83a3a', height: 1.85 };
export const LOOK = {
  kid:    { ...KID, height: 1.32 },
  leader: { ...KNIGHT, plume: '#e0403a', beard: '#7a5a3a', beardLen: .6, sash: '#d8a040' },
  k1: KNIGHT, k2: { ...KNIGHT, hatColor: '#8a92a8' }, k3: { ...KNIGHT, cloth: '#8a92aa' }, k4: { ...KNIGHT, hatColor: '#b0b8c8', sash: '#3a5ab8' },
};
// where everyone stands (cave coords)
const DRG = [0, 0];                                // dragon card centre x, z (faces +x)
const KN = { leader: [3.3, .9], k1: [3.95, -.1], k2: [3.95, 1.7], k3: [4.6, .4], k4: [4.6, 2.1] };
const KIDA = [.55, .95], KIDB = [-1.35, .75];       // beside the dragon / under its wing

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 40, o = {}) => ({ t, pos: [XC + p[0], p[1], p[2]], look: [XC + l[0], l[1], l[2]], fov, ...o });
const W_ = (t, p, l, fov = 40, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .42, ...o });
const WHIP = [];
function cameraPath() {
  const k = [
    // hook: the wing over you, fire arrows bouncing off it
    K(0, [-.45, 1.75, 5.6], [-.7, 1.75, 0], 56, { creep: .14 }),
    // "You chose to trust it." you and the dragon, calm
    W_(T(6) - .05, [1.3, 1.45, 4.6], [.45, 1.6, 0], 50),
    // "Here's what happened next." the camera turns to the knights
    K(T(15) + .15, [2.0, 1.7, 5.0], [4.1, 1.5, .8], 50, { dur: 1.1 }),
    K(T(22) + .1, [2.6, 1.8, 3.4], [3.4, 1.45, .9], 44, { dur: .8 }),
    // "you, the kid with burning hands"
    W_(T(26), [.25, 1.2, 3.0], [.55, 1.08, .95], 40),
    K(T(30) + .25, [.45, 1.2, 3.1], [.55, 1.05, .95], 46, { dur: .6 }),
    // "You stepped behind the dragon."
    W_(T(32), [.6, 2.2, 8.6], [.2, 1.85, 0], 58),
    // "The captain just raised his hand."
    W_(T(37) + .05, [2.6, 1.75, 3.7], [3.35, 1.7, .9], 46),
    // Spears. Chains. Fire arrows.
    W_(T(43) - .05, [1.5, 2.2, 7.4], [1.3, 2.0, 0], 54),
    K(T(44) + .05, [1.6, 2.75, 4.2], [.6, 2.75, 0], 48, { dur: .5 }),
    W_(T(45) + .05, [3.0, 1.9, 6.4], [.3, 2.2, 0], 56),
    // the wing comes down over you
    W_(T(47) + .05, [-.8, 1.5, 6.4], [-1.0, 1.6, 0], 60),
    K(T(55) + .05, [-1.1, 1.3, 5.0], [-1.1, 1.95, 0], 58, { dur: .55 }),
    // "It roared in pain"
    W_(T(61), [2.0, 3.15, 3.7], [1.05, 3.1, 0], 46),
    K(T(65) + .1, [.4, 2.1, 7.6], [0, 1.85, 0], 56, { dur: .8 }),
    // "It kept you under that wing." (low, under the wing)
    W_(T(69), [-1.15, .95, 2.9], [-1.35, 1.15, .4], 48),
    // the secret
    K(T(75) + .1, [-.1, 2.15, 6.0], [-.25, 1.95, 0], 52, { dur: .9 }),
    K(T(85) + .1, [1.35, 3.1, 2.7], [1.0, 3.15, 0], 40, { dur: 1.1 }),
    // "Your fire is ready." — "Choose."
    W_(T(95), [-1.2, 1.0, 2.6], [-1.35, 1.1, .5], 44),
    W_(T(99), [1.7, 3.15, 2.9], [1.05, 3.15, 0], 40),
    // "Burn them all..." the knights from behind your fire — "or climb on my back and run."
    W_(T(100), [1.6, 1.5, 5.0], [3.9, 1.6, 1.0], 50),
    W_(T(103), [-.3, 2.3, 6.8], [-.3, 1.95, 0], 54),
    // A / B / comment
    W_(T(110), [2.2, 1.8, 4.8], [4.0, 1.6, 1.0], 48),
    W_(T(114), [-.3, 2.3, 6.8], [-.3, 1.95, 0], 54),
    W_(T(119), [1.0, 2.5, 9.4], [1.1, 1.95, 0], 62, { creep: .05 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .42) / 2);
  return new CamPath(k, { fps: FPS, creep: .12, drift: .05 });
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

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end; ENV = ctx.env;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#120c20');
  P = dressCave(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.dr = dragon(6); scene.add(dyn.dr);
  dyn.handGl = [glow(scene, [0, 0, 0], '#ffb040', .9, 0), glow(scene, [0, 0, 0], '#ffb040', .9, 0)];
  dyn.handF = [0, 1].map(() => { const g = new THREE.Group(); for (const [r, h, c] of [[.07, .26, [3.8, 1.3, .3]], [.045, .18, [4.4, 2.6, .8]]]) { const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), new THREE.MeshBasicMaterial({ color: HDR(...c) })); f.position.y = h / 2; f.layers.set(1); g.add(f); } scene.add(g); return g; });
  dyn.throat = glow(scene, [0, 0, 0], '#ffa040', 1.4, 0);
  dyn.torchGl = [0, 1].map(() => glow(scene, [0, 0, 0], '#ffa050', .9, 0));
  // projectiles
  dyn.spears = [0, 1, 2, 3].map(() => { const m = spearMesh(); scene.add(m); return m; });
  dyn.arrows = [...Array(26)].map(() => { const m = arrowMesh(); m.gl = glow(scene, [0, 0, 0], '#ff9a3a', .5, 0); scene.add(m); return m; });
  dyn.sparks = [...Array(14)].map(() => glow(scene, [0, 0, 0], '#ffd890', .8, 0));
  // two chains: rows of small links
  const linkG = new THREE.TorusGeometry(.055, .016, 5, 10), linkM = flat('#8a8aa0');
  dyn.chains = [0, 1].map(() => [...Array(34)].map(() => { const m = new THREE.Mesh(linkG, linkM); scene.add(m); return m; }));
  // schedules: spears (3 at "Spears."), the big one through the wing, arrow volleys
  dyn.spearPlan = [
    { t0: T(43) - .25, from: 'k1', to: [-40, 120], fly: .42 }, { t0: T(43) - .12, from: 'k2', to: [60, 40], fly: .42 }, { t0: T(43) + .02, from: 'leader', to: [150, -150], fly: .4 },
    { t0: T(56) - .4, from: 'k1', to: [-430, -200], fly: .4, stick: true },
  ];
  dyn.arrowPlan = [];
  const R = (i, n) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  for (let t0 = -1.2, i = 0; t0 < T(6) - .5; t0 += .17, i++) dyn.arrowPlan.push({ t0, to: [-640 + R(i, 1) * 560, -380 + R(i, 2) * 420], fly: .5, i });   // hook: onto the wing
  for (let i = 0; i < 12; i++) dyn.arrowPlan.push({ t0: T(45) - .15 + i * .06, to: [-200 + R(i, 3) * 520, -260 + R(i, 4) * 520], fly: .5, i: i + 100 });  // the first volley onto the body
  for (let t0 = T(47) + .2, i = 0; t0 < T(75); t0 += .19, i++) dyn.arrowPlan.push({ t0, to: [-640 + R(i, 5) * 560, -380 + R(i, 6) * 420], fly: .5, i: i + 200 });  // the rain onto the wing
  dyn.embers = new Smoke(scene, { color: '#ffb060', maxPoints: 900, H: ctx.H, additive: true });
  dyn.embers.wisps.push({ n: 120, size: .04, alpha: .9, seed: 5, speed: .5, on: () => dyn.fireOn > .05, path: (u, t, i) => { const h = dyn.handPos || V(0, 0, 0); return [h.x + Math.sin(i * 3.1 + u * 4) * .15 * u, h.y + u * .9, h.z + Math.cos(i * 2.3) * .1 * u]; } });
  dyn.smoke = new Smoke(scene, { color: '#8a7a8a', maxPoints: 600, H: ctx.H });
  dyn.smoke.wisps.push({ n: 80, size: .8, alpha: .5, seed: 6, speed: .14, on: t => (t > T(61) && t < T(65) + .5) || t < T(6),
    path: (u, t, i) => { const m = dyn.mouthPos || V(0, 0, 0); return [m.x + u * 1.6 + Math.sin(i * 2.1 + u * 3) * .3 * u, m.y + u * .8 + Math.cos(i) * .2 * u, m.z + Math.sin(i * 1.7) * .3 * u]; } });
  dyn.cam = cameraPath();
  dyn.cam.kick(T(43) + .2, .25); dyn.cam.kick(T(56), .45); dyn.cam.kick(T(61) + .1, .5); dyn.cam.kick(T(100) + .1, .3);

  // ---- sound cues (mix.py)
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['chose', 6], ['knights', 15], ['attack', 43], ['shield', 47], ['secret', 75], ['choice', 100]]) cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'cave', { dur: DUR }); cue(0, 'battle', { dur: T(6) + .3 }); cue(.1, 'growl', { g: .8 });
  for (const a of dyn.arrowPlan) if (a.t0 > 0 && (a.t0 < T(6) - .6 || a.i % 2 === 0)) cue(a.t0 + a.fly, 'clang', { g: .35 });
  cue(T(6), 'purr', { dur: 2.4 }); cue(T(15) + .1, 'march', { dur: 2.0 }); cue(T(22), 'shout', { dur: 1.2, g: .7 });
  cue(T(30), 'ignite', { g: .8 }); cue(T(30), 'fire', { dur: 1.6, g: .5 }); cue(T(32), 'growl', { g: .9 }); cue(T(37), 'drone', { dur: 1.8 });
  for (const s of dyn.spearPlan) { cue(s.t0, 'whoosh'); cue(s.t0 + s.fly, s.stick ? 'boom' : 'clang', s.stick ? { g: .6 } : { g: .8 }); }
  cue(T(44), 'chain'); cue(T(44) + .3, 'chain'); cue(T(45) - .1, 'ignite', { g: .5 }); cue(T(45), 'fire', { dur: T(75) - T(45), g: .45 });
  cue(T(47), 'wings', { dur: 1.0 }); cue(T(56), 'sting'); cue(T(61), 'roar'); cue(T(69), 'heart', { dur: 3.4 });
  cue(T(75), 'shimmer'); cue(T(85), 'whisper', { dur: TE(94) - T(85) }); cue(T(95), 'ignite'); cue(T(95), 'fire', { dur: DUR - T(95), g: .5 });
  cue(T(99), 'growl', { g: .6 }); cue(T(100), 'boom', { g: .5 }); cue(T(103), 'wings', { dur: 1.2 });
  cue(T(110), 'click'); cue(T(114), 'click'); cue(T(119), 'heart', { dur: 3 }); cue(T(123), 'sting');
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
  if (THUMB) { cam.position.set(XC - .25, 1.25, 5.0); cam.lookAt(XC - .2, 2.05, 0); cam.fov = 72; cam.updateProjectionMatrix(); cp.moving = 0; }
  for (const c of Object.values(cast)) c.hide();
  for (const h of dyn.handGl) h.material.opacity = 0; for (const f of dyn.handF) f.visible = false; for (const g of dyn.torchGl) g.material.opacity = 0;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  const look = { focus: 4, coc: 2.2, range: 1.4, sat: 1.12, lift: [.05, .04, .08], bloom: 1.1, vignette: .42, tint: [1.06, .98, .94] };
  const put = (name, x, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, XC + x, o.y || 0, z, cam, o.tint || [1, 1, 1], 1);
    c.draw({ lit: o.lit ?? -1, shade: o.shade, rim: o.rim, ...p }); if (o.key) c.castFrom(o.key); return c; };
  const focusOn = (x, y, z, coc = 2.4, range = 1) => { look.focus = cam.position.distanceTo(W0(x, y, z)); look.coc = coc; look.range = range; };
  const hook = t < T(6) - .05;
  for (const [i, tw] of P.twinkle.entries()) tw.material.opacity = Math.max(0, Math.sin(t * 2.3 + i * 1.7)) ** 6 * .9;
  for (const [i, tr] of P.torches.entries()) { tr.f.scale.set(1, 1 + .2 * Math.sin(t * 17 + i * 2), 1); tr.l.intensity = 3 * (1 + .08 * Math.sin(t * 21 + i)); }
  P.rank.visible = cam.position.x < XC + 5.2; P.rank.material.color.setRGB(1, .86, .8);
  const O = { key: P.goldL.position, lit: 1, shade: '#e8d8c8', rim: { color: '#ffb060', a: .35 } };

  // ---- the dragon
  const shield = hook ? 1 : ramp(t, T(47) - .1, T(48) + .1) * (1 - ramp(t, T(103) - .1, T(104) + .3)) + (t > T(114) - .3 && t < T(119) - .3 ? 0 : 0);
  const roar = t > T(61) - .1 && t < T(65) + .2 ? ramp(t, T(61) - .1, T(61) + .15) * (1 - ramp(t, T(65) - .1, T(65) + .2)) : 0;
  const hurt = t > T(56) && t < T(61);
  let expr = 'angry', mouth = 0, gl = 0, wingUp = .2;
  if (hook) { mouth = .35 + .1 * Math.sin(t * 5); gl = .5; }
  else if (t < T(15)) { expr = t < T(11) ? 'soft' : 'calm'; }
  else if (t < T(47)) { wingUp = .2 + .4 * ramp(t, T(32), T(33)); mouth = t > T(32) && t < T(36) ? .3 : 0; gl = mouth; }
  else if (t < T(75)) { expr = hurt && t < T(56) + .5 ? 'scared' : 'angry'; mouth = Math.max(roar, hurt ? .2 : 0); gl = roar * .9; }
  else if (t < T(100)) { expr = t < T(99) ? 'soft' : 'calm'; mouth = say(t, T(85), TE(99)) * .45; if (t > T(85) - .1 && t < TE(94)) expr = 'calm'; }
  else if (t < T(110)) { expr = 'calm'; }
  else if (t < T(114)) { expr = 'angry'; mouth = .5; gl = .7; }
  else { expr = 'calm'; }
  const px = putDragon(cam, XC + DRG[0], 0, DRG[1], 1, ['sit', expr, mouth, 0, gl, wingUp, shield], [1, .95, .92]);
  dyn.mouthPos = px(560, -330);
  if (gl > 0) { dyn.throat.position.copy(px(580, -320)); dyn.throat.material.opacity = gl * (.7 + .2 * Math.sin(t * 9)); } else dyn.throat.material.opacity = 0;

  // ---- you
  let kx = KIDA[0], kz = KIDA[1], kp = {}, fire = 0, glowK = 0, handsUp = false;
  if (hook) { kx = KIDB[0]; kz = KIDB[1]; kp = { expr: 'worried', look: .8, lookY: .3, sweat: 1, blink: 0 }; glowK = .6; handsUp = false; }
  else if (t < T(32)) {
    kp = t < T(15) ? { expr: 'smile', look: .7, lookY: .45, blink: bl(3) } : t < T(26) - .05 ? { expr: 'worried', look: .9, blink: bl(3), sweat: .4 }
      : { expr: t < T(30) ? 'surprised' : 'grin', look: t < T(30) ? 0 : 0, lookY: t > T(30) ? .35 : 0, blink: bl(3, T(26), T(30)) };
    if (t > T(30) - .15) { handsUp = true; glowK = ramp(t, T(30) - .15, T(30) + .1); fire = ramp(t, T(30), T(30) + .3); }
  } else {
    const k = ramp(t, T(32) + .05, T(36) + .1); kx = lerp(KIDA[0], KIDB[0], k); kz = lerp(KIDA[1], KIDB[1], k);
    const walk = k > 0 && k < 1;
    glowK = .5; handsUp = false;
    if (t < T(47)) kp = { expr: 'worried', look: walk ? -.6 : .8, blink: bl(4), bob: walk ? Math.abs(Math.sin(t * 9)) * 6 : 0, sweat: t > T(37) ? .6 : 0 };
    else if (t < T(75)) kp = { expr: t < T(65) ? 'surprised' : 'worried', look: .6, lookY: .4, blink: bl(4, T(56)), sweat: .8 };
    else if (t < T(95)) kp = { expr: t > T(91) ? 'surprised' : 'worried', look: .75, lookY: .5, blink: bl(4) };
    else if (t < T(103)) { kp = { expr: t > T(100) ? 'angry' : 'focused', look: .2, lookY: .25, blink: bl(4) }; handsUp = true; glowK = 1; fire = 1 + .6 * ramp(t, T(100), T(100) + .3); }
    else if (t < T(110)) kp = { expr: 'smile', look: .7, lookY: .45, blink: bl(4) };
    else if (t < T(114)) { kp = { expr: 'angry', look: .9, blink: bl(4) }; handsUp = true; glowK = 1; fire = 1.4; }
    else kp = { expr: 'smile', look: .7, lookY: .45, blink: bl(4) };
  }
  const kid = put('kid', kx, kz, { ...kp, armL: handsUp ? [62, 50] : undefined, armR: handsUp ? [62, 50] : undefined }, O);
  dyn.fireOn = fire;
  if (glowK > 0) {
    for (const s of [-1, 1]) { const h = kid.hand(s); if (!h) continue; const i = s < 0 ? 0 : 1;
      dyn.handGl[i].position.set(h.x, h.y + .05, h.z + .08); dyn.handGl[i].material.opacity = .7 * glowK; dyn.handGl[i].scale.setScalar(.24 + .2 * fire + .03 * Math.sin(t * 13 + i));
      if (fire > 0) { const f = dyn.handF[i]; f.visible = true; f.position.set(h.x, h.y + .03, h.z + .05); f.scale.set(fire, fire * (1 + .25 * Math.sin(t * 19 + i * 2)), fire); } }
    const h = kid.hand(1); if (h) { P.handL.position.set(h.x, h.y - .1, h.z + .5); dyn.handPos = h; }
    P.handL.intensity = .6 * glowK + .5 * fire;
  } else P.handL.intensity = 0;

  // ---- the knights
  const Ok = { key: P.knL.position, lit: -1, shade: '#e8c8b8', rim: { color: '#ffa050', a: .5 } };
  const hands = {};
  for (const [n, [x, z]] of Object.entries(KN)) {
    const i = ['leader', 'k1', 'k2', 'k3', 'k4'].indexOf(n);
    let armR = [60, 40], propR = 'sword';
    if (n === 'leader') { armR = t > T(22) && t < T(26) ? [95, 10] : t > T(37) - .1 && t < T(43) + .3 ? [168, 8] : [60, 40]; }
    if (n === 'k1' || n === 'k2') { const thrown = n === 'k1' ? (t > T(43) - .25 && t < T(55)) || t > T(56) - .4 : t > T(43) - .12; propR = thrown ? null : 'spear'; armR = thrown ? [110, 20] : [40, 30]; }
    if (n === 'k3' || n === 'k4') { propR = 'torch'; armR = [110, 70]; }
    const scared = t > T(100) && t < T(103) || (t > T(110) && t < T(114));
    const c = put(n, x, z, { expr: scared ? 'surprised' : i % 2 ? 'angry' : 'focused', look: -.85, blink: bl(10 + i), sweat: scared ? 1 : 0,
      mouth: n === 'leader' ? say(t, T(22), TE(25)) * .8 : 0, armR, propR }, Ok);
    hands[n] = c.hand(1) || W0(x, 1.4, z);
    if (n === 'k3' || n === 'k4') { const h = c.hand(1); if (h) { const g = dyn.torchGl[i - 3]; g.position.set(h.x, h.y + .45, h.z + .05); g.material.opacity = .75 + .15 * Math.sin(t * 17 + i); } }
  }

  // ---- spears, chains, arrows, sparks
  let sp = 0;
  const spark = (p, k) => { if (sp < dyn.sparks.length && k < .25) { const s = dyn.sparks[sp++]; s.position.copy(p); s.material.opacity = 1 - k / .25; s.scale.setScalar(.5 + k * 3); } };
  for (const s of dyn.sparks) s.material.opacity = 0;
  dyn.spears.forEach((m, i) => {
    const s = dyn.spearPlan[i]; const a = hands[s.from].clone().add(V(0, .3, 0)), b = px(...s.to); b.z += .08;
    const f = flight(t, s.t0, a, b, s.fly, s.stick, i);
    m.visible = !!f && !(s.stick && shield < .9 && t > T(56));
    if (f && m.visible) { aim(m, s.stick && f.hit ? b.clone().sub(f.d.clone().normalize().multiplyScalar(.7)) : f.p, f.d); if (f.hit) spark(b, f.k); }
  });
  const chainOn = t > T(44) - .1 && !hook;
  dyn.chains.forEach((links, ci) => {
    const a = hands[ci ? 'k2' : 'leader'].clone(), b = px(ci ? 200 : 140, ci ? -250 : -150), ext = ramp(t, T(44) - .1, T(44) + .3);
    const pull = .1 + .05 * Math.sin(t * 3 + ci);
    links.forEach((m, j) => { const u = j / (links.length - 1); m.visible = chainOn && u <= ext && u > .3;
      if (m.visible) { const q = L3(a, b, u); if (q.x > XC + 2.2) m.visible = false; }   // the knights' end stays off: it crossed their faces
      if (!m.visible) return; const p = L3(a, b, u); p.y -= Math.sin(u * Math.PI) * (pull + (1 - ext) * .3); m.position.copy(p);
      const d = b.clone().sub(a).normalize(); m.quaternion.setFromUnitVectors(V(1, 0, 0), d); m.rotateX(j % 2 ? Math.PI / 2 : 0); });
  });
  let ai = 0;
  for (const a of dyn.arrowPlan) {
    if (t < a.t0 || t > a.t0 + a.fly + 1.4 || ai >= dyn.arrows.length || (a.t0 < T(6) && !hook)) continue;
    const from = W0(5.4 + (a.i % 5) * .3, 2.6 + (a.i % 3) * .3, -.8 + (a.i % 4) * .5), to = px(...a.to); to.z += .06;
    const f = flight(t, a.t0, from, to, a.fly, false, a.i); if (!f) continue;
    const m = dyn.arrows[ai++]; m.visible = true; aim(m, f.p, f.d); m.gl.position.copy(f.p.clone().add(f.d.clone().normalize().multiplyScalar(.4))); m.gl.material.opacity = f.hit ? Math.max(0, .8 - f.k) : .85;
    if (f.hit) spark(to, f.k);
  }
  for (let i = ai; i < dyn.arrows.length; i++) { dyn.arrows[i].visible = false; dyn.arrows[i].gl.material.opacity = 0; }

  // ---- look
  if (t < T(15)) focusOn(.3, 1.8, .4, 2, 2);
  else if (t < T(26)) focusOn(3.5, 1.7, .9, 2.2, 1.6);
  else if (t < T(32)) focusOn(KIDA[0], 1, KIDA[1], 2.4, .8);
  else if (t > T(37) && t < T(43)) focusOn(3.3, 2, .9, 2.2, 1.2);
  else if ((t > T(69) && t < T(75)) || (t > T(95) && t < T(99))) focusOn(KIDB[0], 1, KIDB[1], 2.6, .8);
  else if ((t > T(85) && t < T(95)) || (t > T(99) && t < T(100))) focusOn(1.0, 3.15, 0, 2.4, 1);
  else focusOn(0, 1.9, 0, 1.6, 3);
  if (t > T(85) - .1 && t < TE(94) + .1) { const k = ramp(t, T(85) - .1, T(85) + .4) * (1 - ramp(t, TE(94) - .1, TE(94) + .2)); look.tint = [1.06 + .12 * k, .98 + .02 * k, .94 - .14 * k]; look.sat = 1.12 - .35 * k; look.vignette = .42 + .25 * k; }
  if (t > T(100) && t < T(103)) look.tint = [1.16, .96, .86];
  if (t > T(110) && t < T(114)) look.tint = [1.16, .94, .84];
  for (const [ft, a] of [[T(30), .35], [T(56), .5], [T(95), .3], [T(100), .4]]) if (t > ft - .02 && t < ft + .3) look.flash = a * (1 - lin(t, ft, ft + .3));
  dyn.embers.update(t); dyn.smoke.update(t);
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
  if (t < T(6) - .05) { const a = Math.min(1, t * 6 + .4, (T(6) - .05 - t) * 5);
    txt('WHAT IF A DRAGON', Wd * .5, H * .15, 84, '#ffffff', a); txt('RAISED YOU?', Wd * .5, H * .215, 120, '#ffd23a', a); txt('PART 2', Wd * .5, H * .275, 64, '#ff7a3a', a); }
  // the vote result, then the counter that sets the stakes
  const pop = (t0, f) => { const sc = 1 + .3 * Math.max(0, 1 - (t - t0) * 5); g.save(); g.translate(Wd / 2, H * .16); g.scale(sc, sc); f(); g.restore(); };
  if (t >= T(6) - .05 && t < T(15)) pop(T(6), () => { txt('YOU CHOSE:', 0, -55 * s, 60, '#ffffff'); txt('THE DRAGON', 0, 30 * s, 104, '#ff5a3a'); });
  if (t >= T(15) && t < T(26)) { const n = Math.round(100 * ramp(t, T(15), T(17))); pop(T(15), () => { txt(`${n} KNIGHTS`, 0, 0, 104, '#ffd23a'); txt('VS 1 DRAGON', 0, 92 * s, 56, '#ffffff'); }); }
  drawBadge(g, Wd, H, 'WHAT IF #6 · PART 2');
  drawCta(g, t, T(75), Wd, H, 'Follow, you decide Part 3', { y: .27 });
  const hiA = t > T(110) && t < T(114) ? 1 : t > T(120) && t < TE(120) + .2 ? 1 : 0, hiB = t > T(114) && t < T(119) ? 1 : t > T(122) && t < TE(122) + .2 ? 1 : 0;
  drawPoll(g, t, T(110) - .2, T(123) - .05, Wd, H, 'What do you do?', { a: 'DESTROY', b: 'ESCAPE', icons: ['fire', 'dragon'], colors: ['#e0602a', '#7a4ab8'], hi: [hiA, hiB], arrow: t > T(119), y: .2 });
  drawPart2(g, t, T(123), Wd, H, { text: 'PART 3 = YOUR CHOICE', sub: 'FOLLOW', y: .19 });
}
