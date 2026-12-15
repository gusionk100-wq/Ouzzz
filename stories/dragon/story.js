// dragon ("What if a dragon raised you?") — What If #6, Part 1, a vertical Short (43 s). The viewers pick Part 2 (A: dragon / B: knights).
// Two sets from odin's world: the VILLAGE (x 0, the log house, here burning) and the CAVE (x 500, Fenrir's cave, here full of gold;
// a night entrance at +z where the knights stand). The dragon is a drawn card (creatures.js). No hard cuts: glides and whips.
// Words by index: T(i) = start of word i in voice/words.json.
import * as THREE from 'three';
import { Toon, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow, addBlend } from '/engine/src/fx.js';
import { drawBadge, drawCta, drawPoll, drawPart2 } from '/engine/src/engage.js';
import { V, HDR, card, cv, tx, flat, painted, box, cyl, plane, pointKey } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { buildVillage, buildCave, nightSky } from '/stories/odin/sets.js';
import { dragon, basket, goldTex } from './creatures.js';

export const NAME = 'dragon';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 44.6;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');   // thumb: the cover's camera (dragon over the basket)
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {};
let sets = {}, ENV = [];
const X = { vil: 0, cav: 500 };

const KID = { hat: 'hair', hairColor: '#3a2630', cloth: '#5a8a6a', clothDark: '#3a6048', sash: '#8a5a30' };
const KNIGHT = { hat: 'helm', cloth: '#9aa2b8', clothDark: '#5a6278', sash: '#b83a3a', height: 1.85 };
export const LOOK = {
  kid5:   { ...KID, height: 1.0 },
  kid10:  { ...KID, height: 1.32 },
  woman:  { hat: 'long', hatBack: true, hairColor: '#c8843a', cloth: '#7a4a4a', clothDark: '#543038', body: 'robe', height: 1.66, collar: false, sash: '#d8a040' },
  man:    { hat: 'hair', hairColor: '#7a4a2a', beard: '#8a5430', beardLen: .7, cloth: '#4a5a3a', clothDark: '#30402a', height: 1.8, sash: '#6a4a2a' },
  leader: { ...KNIGHT, plume: '#e0403a', beard: '#7a5a3a', beardLen: .6, sash: '#d8a040' },
  k1: KNIGHT, k2: { ...KNIGHT, hatColor: '#8a92a8' }, k3: { ...KNIGHT, cloth: '#8a92aa' }, k4: { ...KNIGHT, hatColor: '#b0b8c8', sash: '#3a5ab8' },
};

// ---------------------------------------------------------------- camera
const K = (t, set, p, l, fov = 40, o = {}) => ({ t, pos: [X[set] + p[0], p[1], p[2]], look: [X[set] + l[0], l[1], l[2]], fov, ...o });
const W_ = (t, set, p, l, fov = 40, o = {}) => K(t, set, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
function cameraPath() {
  const k = [
    // hook: the dragon's head in the gold cave, smoke in its throat
    K(0, 'cav', [1.0, 2.95, -1.0], [-.15, 3.05, -4.2], 42, { creep: .1 }),
    // the burning village
    W_(T(6) - .05, 'vil', [3.2, 2.3, 6.2], [0, 2.3, -3], 50),
    K(T(13), 'vil', [1.8, 1.25, 3.6], [-.2, 1.15, -.6], 46, { dur: .7 }),
    K(T(16) + .3, 'vil', [.45, .62, .7], [0, .32, -1.0], 42, { dur: .8, creep: .1 }),
    K(T(21) + .05, 'vil', [1.9, .55, 3.4], [-.4, 2.5, -1.7], 60, { dur: .7 }),
    K(T(24) + .2, 'vil', [1.6, .9, 6.4], [1.2, 5.0, -3], 64, { dur: 1.0 }),
    // the cave of gold
    W_(T(32) - .05, 'cav', [4.8, 3.2, 5.2], [-.6, 1.8, -5], 52),
    K(T(33), 'cav', [2.6, .7, 1.6], [-.1, 1.0, -3.6], 62, { dur: .9 }),
    K(T(38), 'cav', [1.0, 1.45, -.4], [-.2, .55, -3.4], 46, { dur: 1.0 }),
    K(T(42) + .05, 'cav', [.8, 1.3, -2.3], [.2, 1.18, -4.15], 36, { dur: .7 }),
    // the lessons (AGE 5)
    W_(T(48), 'cav', [4.6, 1.5, 2.2], [2.6, .55, -1.4], 46),
    K(T(56), 'cav', [1.2, 1.4, .9], [1.9, 1.1, -2.0], 46, { dur: .8 }),
    K(T(61), 'cav', [.9, 1.0, .4], [1.8, 1.2, -3.6], 54, { dur: .9 }),
    // the tenth birthday, the fire
    W_(T(66), 'cav', [1.2, 1.35, .9], [.5, 1.05, -2.4], 42),
    K(T(71), 'cav', [.75, 1.05, -.3], [.55, .95, -2.55], 46, { dur: .7 }),
    K(T(76) + .05, 'cav', [.7, 1.0, -.75], [.55, .95, -2.55], 44, { dur: .5 }),
    // the dragon is scared
    K(T(79), 'cav', [1.0, 3.0, -1.4], [-.15, 3.1, -4.2], 40, { dur: .8 }),
    K(T(87), 'cav', [1.6, 2.7, -.6], [-.15, 3.0, -4.2], 46, { dur: .6 }),
    // the knights
    W_(T(92) + .05, 'cav', [.35, 1.45, -.4], [0, 1.9, 8], 52),
    K(T(95), 'cav', [.3, 1.8, 2.6], [0, 1.9, 8], 54, { dur: 1.0 }),
    K(T(101), 'cav', [.3, 2.05, 4.3], [0, 2.1, 6.4], 44, { dur: .8 }),
    W_(T(104), 'cav', [.45, 1.15, 3.6], [.3, 1.0, 1.5], 40),
    W_(T(107), 'cav', [.5, 2.5, 9.6], [-.5, 1.9, -3], 48),
    K(T(113), 'cav', [.8, 3.0, -1.4], [-.15, 3.0, -4.2], 40, { dur: .9 }),
    // the choice
    W_(T(117) + .1, 'cav', [.6, 2.6, 9.3], [-.5, 1.85, -3], 50),
    W_(T(122) + .1, 'cav', [.7, 2.9, -.5], [-.4, 2.9, -4.2], 50),
    W_(T(127) + .1, 'cav', [.4, 1.8, 2.6], [0, 1.9, 8], 50),
    W_(T(132), 'cav', [.6, 2.6, 9.3], [-.5, 1.85, -3], 50, { creep: .06 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .12, drift: .05 });
}

// ---------------------------------------------------------------- sets (odin's, re-dressed)
const emis = (r, g, b) => new THREE.MeshBasicMaterial({ color: HDR(r, g, b) });
function dressVillage(scene) {
  const P = buildVillage(scene), g = P.g;
  g.remove(P.sky); g.add(P.sky = nightSky(60, { red: .55, seed: 7, stars: 200, mtn: '#2a1830' }));
  P.rune.visible = false;
  P.fires = [];                                            // flames on the roof and out of the windows
  for (const [x, y, z, s] of [[-2.6, 3.9, -4.2, 1.2], [-1.2, 4.5, -5.2, 1.0], [1.4, 4.3, -4.6, 1.3], [2.8, 3.8, -6.2, 1.0], [0, 4.7, -7.4, 1.1], [-2.3, 2.2, -2.9, .7], [2.3, 2.2, -2.9, .7]]) {
    const grp = new THREE.Group(); grp.position.set(x, y, z); g.add(grp);
    for (const [r, h, c, o] of [[.55, 1.6, [3.6, 1.2, .3], 0], [.36, 1.2, [4, 2.2, .6], .05], [.18, .7, [4.4, 3.6, 1.6], .1]]) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(r * s, h * s, 9), emis(...c)); f.position.set(0, h * s / 2, o); grp.add(f); }
    P.fires.push(grp); P.fires[P.fires.length - 1].gl = glow(scene, [X.vil + x, y + .5 * s, z + .3], '#ff8a3a', 3.2 * s, .7);
  }
  P.fireL = new THREE.PointLight('#ff7a30', 5, 26, 1.1); P.fireL.position.set(X.vil, 5, -2); scene.add(P.fireL); P.lights.push(P.fireL);
  P.moon.intensity = .9; P.hemi.color.set('#a06070'); P.hemi.intensity = .75;
  return P;
}
function dressCave(scene) {
  const P = buildCave(scene), g = P.g;
  P.boulder.visible = false; P.runeE.visible = false; P.chainL.intensity = 0;
  // gold heaps (squashed domes) and twinkles
  const gm = painted(goldTex([3, 2]), { emissive: new THREE.Color('#3a2400') });
  P.gold = [];
  for (const [x, z, r, sy] of [[3.4, -6.2, 2.6, .42], [-4.6, -7.4, 3.0, .38], [6.2, -2.4, 2.0, .45], [.8, -8.6, 2.4, .5], [-6.4, -2.0, 1.8, .4], [5.0, 3.5, 1.6, .4]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), gm); m.scale.y = sy; m.position.set(x, 0, z); g.add(m); P.gold.push(m); }
  P.twinkle = [];
  for (let k = 0; k < 26; k++) { const a = k * 2.4, heap = P.gold[k % 4], r = heap.geometry.parameters.radius * .7;
    P.twinkle.push(glow(scene, [X.cav + heap.position.x + Math.cos(a) * r * (.4 + (k % 3) * .2), heap.scale.y * r * .7 + .1, heap.position.z + Math.sin(a) * r * .5 + r * .3], '#fff0b0', .35, 0)); }
  P.goldL = new THREE.PointLight('#ffc060', 2.4, 14, 1.2); P.goldL.position.set(X.cav + 2.6, 2.4, -4.0); scene.add(P.goldL); P.lights.push(P.goldL);
  // the hot stones: a path of glowing flat stones
  P.stones = [];
  for (let k = 0; k < 5; k++) { const s = cyl(.32, .36, .1, emis(.85, .28, .12), 1.6 + k * .55, .05, -1.2 - (k % 2) * .25, g, 9); s.rotation.y = k; P.stones.push(s); }
  P.stoneGl = glow(scene, [X.cav + 2.7, .3, -1.2], '#ff6a30', 3.0, .55);
  // the cake: a flat rock with one candle
  P.cake = new THREE.Group(); P.cake.position.set(1.25, 0, -2.2); g.add(P.cake);
  cyl(.24, .28, .34, flat('#7a6a80'), 0, .17, 0, P.cake, 10); cyl(.018, .018, .16, flat('#f4e8d0'), 0, .42, 0, P.cake, 6);
  P.candle = new THREE.Mesh(new THREE.ConeGeometry(.03, .09, 8), emis(4, 2.6, .8)); P.candle.position.set(0, .55, 0); P.cake.add(P.candle);
  // the night entrance at +z: an arch of sky and snow, the knights' back rank painted on a card
  const [c, x2] = cv(1200, 800);
  const sg = x2.createLinearGradient(0, 0, 0, 800); sg.addColorStop(0, D('#1a2050')); sg.addColorStop(.6, D('#3a4a8a')); sg.addColorStop(.62, D('#c8d0ec')); sg.addColorStop(1, D('#9aa6cc'));
  x2.fillStyle = '#05040a'; x2.fillRect(0, 0, 1200, 800);
  x2.save(); x2.beginPath(); x2.moveTo(150, 800); x2.lineTo(150, 360); x2.bezierCurveTo(160, 60, 1040, 60, 1050, 360); x2.lineTo(1050, 800); x2.closePath(); x2.clip(); x2.fillStyle = sg; x2.fillRect(0, 0, 1200, 800);
  x2.fillStyle = D('#ffffff'); for (let i = 0; i < 90; i++) { x2.globalAlpha = .4 + (i % 5) * .1; x2.fillRect((i * 137) % 1200, (i * 53) % 420, 2.5, 2.5); } x2.restore();
  P.mouth = new THREE.Mesh(new THREE.PlaneGeometry(10, 6.7), new THREE.MeshBasicMaterial({ map: tx(c) })); P.mouth.position.set(0, 3.3, 11.5); P.mouth.rotation.y = Math.PI; g.add(P.mouth);
  P.rank = card(9, 2.6, 1600, (x, W, H) => {                 // the back ranks: helmets, shoulders, torches, raised swords
    const s = W / 1600;
    for (let row = 0; row < 3; row++) for (let k = 0; k < 15; k++) {
      const cx = (k + .5 + (row % 2) * .5) * 1600 / 15 * s, cy = (130 + row * 120) * s, r = (46 + row * 6) * s;
      if (k % 4 === 1) { x.fillStyle = '#6a4a30'; x.fillRect(cx + r * .9, cy - r * 2.6, 9 * s, r * 3); const f = x.createRadialGradient(cx + r, cy - r * 2.8, 0, cx + r, cy - r * 2.8, r * 1.4); f.addColorStop(0, '#fff0a0'); f.addColorStop(.4, '#ff9a3a'); f.addColorStop(1, 'rgba(255,90,30,0)'); x.fillStyle = f; x.beginPath(); x.arc(cx + r, cy - r * 2.8, r * 1.4, 0, 6.29); x.fill(); }
      if (k % 4 === 3) { x.fillStyle = '#c8d0e0'; x.strokeStyle = '#2a1a2c'; x.lineWidth = 4 * s; x.beginPath(); x.moveTo(cx - r * 1.0, cy - r * .2); x.lineTo(cx - r * 1.1, cy - r * 3.2); x.lineTo(cx - r * .9, cy - r * 3.2); x.closePath(); x.fill(); x.stroke(); }
      x.fillStyle = ['#6a7288', '#5a6278', '#7a8298'][row]; x.strokeStyle = '#2a1a2c'; x.lineWidth = 5 * s;
      x.beginPath(); x.ellipse(cx, cy + r * 1.7, r * 1.3, r * 1.1, 0, Math.PI, 0); x.fill(); x.stroke();
      x.fillStyle = ['#f0ecf8', '#e4e0ee', '#d8d4e4'][row]; x.beginPath(); x.ellipse(cx, cy + r * .45, r * .82, r * .7, 0, 0, 6.29); x.fill(); x.stroke();
      x.fillStyle = ['#a8b0c4', '#98a0b4', '#8890a4'][row]; x.beginPath(); x.ellipse(cx, cy, r, r * .9, 0, Math.PI, 0); x.fill(); x.stroke();
      x.fillRect(cx - r * 1.04, cy - r * .1, r * 2.08, r * .26); x.strokeRect(cx - r * 1.04, cy - r * .1, r * 2.08, r * .26);
      x.fillStyle = '#2a1a2c'; x.beginPath(); x.arc(cx - r * .25, cy + r * .5, r * .09, 0, 6.29); x.arc(cx + r * .25, cy + r * .5, r * .09, 0, 6.29); x.fill();
    }
  }, { layer: 1 });
  P.rank.position.set(X.cav, 1.5, 9.6); P.rank.rotation.y = Math.PI; scene.add(P.rank);
  P.knL = new THREE.PointLight('#ff9a50', 0, 14, 1.1); P.knL.position.set(X.cav, 2.6, 6.6); scene.add(P.knL); P.lights.push(P.knL);
  P.handL = new THREE.PointLight('#ff8a3a', 0, 6, 1.3); scene.add(P.handL); P.lights.push(P.handL);
  return P;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end; ENV = ctx.env;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#120c20');
  sets = { vil: dressVillage(scene), cav: dressCave(scene) };
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.dr = dragon(6); scene.add(dyn.dr);
  dyn.basket = basket(.62); scene.add(dyn.basket);
  dyn.handGl = [glow(scene, [0, 0, 0], '#ffb040', .9, 0), glow(scene, [0, 0, 0], '#ffb040', .9, 0)];
  dyn.handF = [0, 1].map(() => { const g = new THREE.Group(); for (const [r, h, c] of [[.07, .26, [3.8, 1.3, .3]], [.045, .18, [4.4, 2.6, .8]]]) { const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), new THREE.MeshBasicMaterial({ color: HDR(...c) })); f.position.y = h / 2; f.layers.set(1); g.add(f); } scene.add(g); return g; });
  dyn.throat = glow(scene, [0, 0, 0], '#ffa040', 1.4, 0);
  dyn.torchGl = [0, 1, 2, 3, 4].map(() => glow(scene, [0, 0, 0], '#ffa050', .9, 0));
  // particles: embers + ash over the fire, smoke the dragon breathes, embers from the kid's hands
  dyn.embers = new Smoke(scene, { color: '#ffb060', maxPoints: 1400, H: ctx.H, additive: true });
  dyn.embers.wisps.push({ n: 320, size: .06, alpha: .95, seed: 3, speed: .18, on: () => dyn.set === 'vil', path: (u, t, i) => [X.vil - 6 + ((i * 37) % 12) + Math.sin(u * 5 + i) * .4, 2 + u * 8, -7 + ((i * 13) % 6)] });
  dyn.embers.wisps.push({ n: 120, size: .04, alpha: .9, seed: 5, speed: .5, on: t => dyn.set === 'cav' && t > T(76) && t < T(92), path: (u, t, i) => { const h = dyn.handPos || V(0, 0, 0); return [h.x + Math.sin(i * 3.1 + u * 4) * .15 * u, h.y + u * .9, h.z + Math.cos(i * 2.3) * .1 * u]; } });
  dyn.smoke = new Smoke(scene, { color: '#8a7a8a', maxPoints: 900, H: ctx.H });
  dyn.smoke.wisps.push({ n: 120, size: 1.6, alpha: .5, seed: 4, speed: .05, on: () => dyn.set === 'vil', path: (u, t, i) => [X.vil - 5 + ((i * 37) % 10) + u * 2, 4 + u * 9, -6 + ((i * 13) % 5)] });
  dyn.smoke.wisps.push({ n: 90, size: .8, alpha: .6, seed: 6, speed: .12, on: t => dyn.set === 'cav' && (t < T(6) + .2 || (t > T(56) - .2 && t < T(61) + .4)),
    path: (u, t, i) => { const m = dyn.mouthPos || V(0, 0, 0), to = dyn.smokeTo || m; return [lerp(m.x, to.x, u) + Math.sin(i * 2.1 + u * 3) * .3 * u, lerp(m.y, to.y, u) + u * .3 + Math.cos(i) * .2 * u, lerp(m.z, to.z, u) + Math.sin(i * 1.7) * .3 * u]; } });
  dyn.cam = cameraPath();
  dyn.cam.kick(T(21) + .5, .6); dyn.cam.kick(T(76), .25); dyn.cam.kick(T(92) + .1, .3);

  // ---- sound cues (mix.py)
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['fire', 6], ['flight', 24], ['cave', 32], ['lessons', 48], ['glow', 66], ['knights', 92], ['choice', 117]]) cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'breath', { dur: 1.6 }); cue(T(6), 'fire', { dur: T(32) - T(6) }); cue(T(14), 'crowd', { dur: 1.6 }); cue(T(16) + .3, 'cry', { dur: 1.2 });
  cue(T(21) + .2, 'wings', { dur: 1.2 }); cue(T(21) + .5, 'boom', { g: .8 }); cue(T(24) + .2, 'wings', { dur: 3 });
  cue(T(32), 'cave', { dur: DUR - T(32) }); cue(T(32), 'shimmer'); cue(T(33) + .2, 'growl', { g: .6 }); cue(T(38), 'purr', { dur: 2 }); cue(T(42), 'heart', { dur: 1.4 });
  cue(T(48), 'sizzle', { dur: 1.6 }); cue(T(56), 'breath', { dur: 1.6 }); cue(T(61) + .4, 'growl', { g: .9 });
  cue(T(66), 'shimmer'); cue(T(71), 'drone', { dur: 1.6 }); cue(T(76), 'ignite'); cue(T(76), 'fire', { dur: T(92) - T(76), g: .5 });
  cue(T(79), 'heart', { dur: 2 }); cue(T(92) + .1, 'boom', { g: .6 }); cue(T(95), 'march', { dur: 2.4 }); cue(T(101), 'shout', { dur: 1.6 }); cue(T(104), 'sting');
  cue(T(113), 'drone', { dur: 2 }); cue(T(117), 'heart', { dur: 3 }); cue(T(122), 'click'); cue(T(127), 'click'); cue(T(136), 'sting');
}

// ---------------------------------------------------------------- PER FRAME
const SETS = ['vil', 'cav'];
const setAt = x => Math.abs(x - X.vil) < Math.abs(x - X.cav) ? 'vil' : 'cav';
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = true; }
const face = (m, cam) => { m.rotation.set(0, Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z), 0); };
const say = (t, a, b) => t > a && t < b ? flap(ENV, t, FPS) : 0;
// the dragon card: centre x, z on the ground (y = bottom), dir +1 faces +x as drawn
function putDragon(cam, x, y, z, dir, args, tint = [1, 1, 1]) {
  const m = dyn.dr, h = m.geometry.parameters.height, w = m.geometry.parameters.width;
  m.position.set(x, y + h / 2, z); face(m, cam); m.scale.set(dir, 1, 1); m.visible = true; m.set(...args); m.material.color.setRGB(...tint);
  // card px -> world (canvas 1800 x 1296, origin translate (900, 700))
  const ry = m.rotation.y, px = (u, v) => { const lx = dir * u / 1800 * w, ly = -(v + 700 - 648) / 1800 * w; return V(m.position.x + Math.cos(ry) * lx, m.position.y + ly, m.position.z - Math.sin(ry) * lx); };
  return px;
}

export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  if (THUMB) { cam.position.set(X.vil + 1.2, .5, 1.9); cam.lookAt(X.vil - .5, 1.75, -1.6); cam.fov = 84; cam.updateProjectionMatrix(); cp.moving = 0; }
  const set = setAt(cam.position.x); dyn.set = set;
  for (const k of SETS) { const P = sets[k]; const on = k === set; P.g.visible = on; for (const l of P.lights) l.visible = on; }
  sets.cav.rank.visible = sets.cav.mouth.visible = set === 'cav';
  for (const c of Object.values(cast)) c.hide();
  dyn.dr.visible = dyn.basket.visible = false; dyn.throat.material.opacity = 0;
  for (const h of dyn.handGl) h.material.opacity = 0; for (const f of dyn.handF) f.visible = false; for (const g of dyn.torchGl) g.material.opacity = 0;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  let look = { focus: 4, coc: 2.2, range: 1.4, sat: 1.12, lift: [.05, .04, .08], bloom: 1.1, vignette: .42, tint: [1, 1, 1] };
  const L0 = (x, y, z) => V(X[set] + x, y, z);
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, X[set] + x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1);
    c.draw({ lit: o.lit ?? -1, shade: o.shade, rim: o.rim, ...p }); if (o.key) c.castFrom(o.key); return c; };
  const focusOn = (x, y, z, coc = 2.6, range = .8) => { look.focus = cam.position.distanceTo(L0(x, y, z)); look.coc = coc; look.range = range; };
  const P = sets[set];

  // ================================================================ VILLAGE: the fire, the basket, the dragon lands and takes you
  if (set === 'vil') {
    for (const [i, f] of P.fires.entries()) { f.scale.set(1, 1 + .2 * Math.sin(t * 15 + i * 2) + .1 * Math.sin(t * 31 + i), 1); f.gl.material.opacity = .6 + .15 * Math.sin(t * 11 + i); }
    P.fireL.intensity = 5 * (1 + .12 * Math.sin(t * 13) + .07 * Math.sin(t * 29));
    P.flame.scale.set(1, 1 + .18 * Math.sin(t * 19), 1);
    const O = { key: P.fireL.position, lit: 1, shade: '#e0b8c0', rim: { color: '#ff8a40', a: .45 } };
    // villagers run past (screen right)
    if (t > T(13) - .3 && t < T(16) + .2) {
      const k = lin(t, T(13) - .3, T(16) + .2);
      put('woman', lerp(-2.6, 4.2, k), .04 * Math.abs(Math.sin(t * 14)), -.5, { expr: 'worried', look: .9, blink: 0, sweat: 1, lean: 8, armL: [40, 40], armR: [40, 40] }, O);
      put('man', lerp(-3.8, 3.4, k), .04 * Math.abs(Math.sin(t * 14 + 1)), .1, { expr: 'surprised', look: .9, blink: 0, lean: 10 }, O);
    }
    // the basket in the snow
    const lift = t > T(24) ? ramp(t, T(24) - .1, T(24) + .5) : 0;
    let dx = -1.1, dy = 0, dz = -1.7, pose = 'sit', wing = 0, wingUp = 0;
    const land = ramp(t, T(21) - .25, T(21) + .55);
    if (t > T(21) - .3) {
      dy = (1 - land) * 5; wingUp = 1 - .7 * ramp(t, T(21) + .6, T(23));
      if (t > T(24) - .1) {                                // up and away with you, toward the upper right
        const f = lin(t, T(24) - .1, T(32)); pose = 'fly'; wing = (t * 2.2) % 1;
        dx = lerp(-1.1, 2.6, f); dy = lerp(.8, 8.5, Math.pow(f, .9)); dz = lerp(-1.7, -4.5, f);
      }
      const px = putDragon(cam, X.vil + dx, dy, dz, 1, [pose, t > T(21) + .7 && t < T(24) ? 'soft' : 'calm', 0, wing, 0, wingUp], [1, .9, .92]);
      if (pose === 'fly') { const c = px(120, 170); dyn.basket.position.set(c.x, c.y - .2, c.z + .06); }
    }
    if (pose !== 'fly') dyn.basket.position.set(X.vil + lerp(0, -.2, lift), .18 + lift * .8, -1.0);
    face(dyn.basket, cam); dyn.basket.visible = true; dyn.basket.set(t > T(21) ? 1 : 0, t > T(16) && t < T(21) + .3 ? 1 : 0); dyn.basket.material.color.setRGB(1, .9, .9);
    if (t < T(16)) focusOn(0, 2, -3, 2, 3); else if (t < T(21)) focusOn(0, .3, -1, 3, .5); else focusOn(-.6, 2.4, -1.7, 2, 3);
    look.tint = [1.12, .96, .92]; look.sat = 1.18;
  }

  // ================================================================ CAVE
  else {
    for (const [i, tw] of P.twinkle.entries()) tw.material.opacity = Math.max(0, Math.sin(t * 2.3 + i * 1.7)) ** 6 * .9;
    for (const [i, tr] of P.torches.entries()) { tr.f.scale.set(1, 1 + .2 * Math.sin(t * 17 + i * 2), 1); tr.l.intensity = 3 * (1 + .08 * Math.sin(t * 21 + i)); }
    P.stoneGl.material.opacity = t > T(48) - .4 && t < T(56) + .2 ? .35 : 0; for (const st of P.stones) st.visible = t > T(48) - .6 && t < T(66);
    P.cake.visible = t > T(66) - .5 && t < T(92);
    P.candle.scale.set(1, 1 + .2 * Math.sin(t * 23), 1);
    const knights = t > T(92) - .1;
    P.knL.intensity = 4 * ramp(t, T(92) - .1, T(92) + .5);
    const O = { key: P.goldL.position, lit: 1, shade: '#e8d8c8', rim: { color: '#ffb060', a: .35 } };

    // ---- the dragon
    const scared = t > T(79) && t < T(92);
    let dArgs, dPos = [-1.2, -4.2], dDir = 1;
    if (t < T(6) + .5) dArgs = ['sit', 'calm', .25 + .1 * Math.sin(t * 3), 0, .8];
    else if (t < T(33)) dArgs = ['curl', 'calm', 0, 0, 0];
    else if (t < T(38)) { const o = ramp(t, T(33) + .1, T(36)); dArgs = ['sit', 'calm', .85 * o * (1 - ramp(t, T(37), T(38) - .05)), 0, 0]; dPos = [-.8, -4.0]; }
    else if (t < T(48)) dArgs = ['curl', t < T(42) ? 'soft' : 'calm', 0, 0, .45 * (t < T(42) ? 1 : 0)];
    else if (t < T(61)) dArgs = ['sit', 'calm', t > T(56) - .2 && t < T(61) ? .4 : 0, 0, t > T(56) - .2 && t < T(61) ? .3 : 0];
    else if (t < T(66)) { dArgs = ['sit', 'angry', .35, 0, .5, .6]; dPos = [lerp(-1.2, .3, ramp(t, T(61) + .2, T(63))), -4.6]; }
    else if (t < T(79)) dArgs = ['curl', 'soft', 0, 0, 0];
    else if (t < T(92)) dArgs = ['sit', 'scared', say(t, T(87), TE(91)) * .7, 0, 0, t > T(87) ? .4 : 0];
    else if (t < T(113)) dArgs = ['sit', t > T(107) ? 'calm' : 'angry', 0, 0, 0, .3];
    else dArgs = ['sit', t < T(117) ? 'soft' : 'calm', 0, 0, 0, t > T(122) && t < T(127) ? .8 : .2];
    const px = putDragon(cam, X.cav + dPos[0], 0, dPos[1], dDir, dArgs, [1, .95, .92]);
    const curl = dArgs[0] === 'curl';
    dyn.mouthPos = curl ? px(800, 280) : px(560, -330);
    if (dArgs[4] > 0) { const c = curl ? px(780, 300) : px(580, -320); dyn.throat.position.copy(c); dyn.throat.material.opacity = dArgs[4] * (.7 + .2 * Math.sin(t * 9)); }

    // ---- you: the baby (basket), the kid at 5, the kid at 10
    if (t > T(29) - .5 && t < T(48)) {
      const bx = t < T(38) ? .35 : -.3, bz = t < T(38) ? -3.75 : -3.3;
      dyn.basket.position.set(X.cav + bx, .2, bz); face(dyn.basket, cam); dyn.basket.visible = true;
      dyn.basket.set(t > T(33) ? 1 : 0, t > T(33) + .3 && t < T(38) ? 1 : 0);
    }
    if (t > T(48) - .3 && t < T(66)) {                       // AGE 5: hot stones, smoke, the gold
      let kx = 1.6, kz = -1.25, p = { expr: 'focused', look: .6, blink: bl(4), armL: [30, 20], armR: [30, 20] };
      if (t < T(56)) { const k = lin(t, T(48) - .3, T(56)); kx = lerp(1.3, 3.6, k); kz = -1.2 - .12 * Math.sin(k * 14); p = { expr: t < T(52) ? 'worried' : 'grin', look: .7, blink: bl(4), sweat: t < T(52) ? .8 : 0, armL: [55, 30], armR: [55, 30], bob: Math.abs(Math.sin(t * 9)) * 6 }; }
      else if (t < T(61)) { kx = 1.9; kz = -2.0; p = { expr: 'smug', look: -.5, blink: bl(4) }; dyn.smokeTo = L0(2.0, 1.3, -1.9); }
      else { const back = ramp(t, T(63), T(64)); kx = lerp(2.1, 1.7, back); kz = -3.0; p = { expr: back > .3 ? 'surprised' : 'smile', look: back > .3 ? -.6 : .8, blink: bl(4), armR: back > .3 ? [30, 20] : [80, 0], sweat: back > .3 ? 1 : 0 }; }
      put('kid5', kx, 0, kz, p, O);
      if (t > T(56) - .2 && t < T(61)) dyn.mouthPos = px(560, -330);
    }
    let kid10 = null;
    if (t > T(66) - .3) {                                   // AGE 10: the birthday, the glow, the fire; then between the dragon and the knights
      const atEnd = t > T(92);
      const kx = atEnd ? .3 : .55, kz = atEnd ? 1.5 : -2.55;
      const glowK = ramp(t, T(71), T(73)), fire = ramp(t, T(76) - .05, T(76) + .25);
      const backV = atEnd && ((t < T(104) - .2 && cam.position.z < 3) || (t > T(127) && t < T(132)));
      const handsUp = !atEnd && t > T(71) - .2;
      kid10 = put('kid10', kx, 0, kz, {
        expr: atEnd ? (t > T(104) && t < T(107) ? 'surprised' : 'worried') : t < T(71) ? 'smile' : t < T(76) ? 'surprised' : 'grin',
        look: atEnd ? (t > T(104) && t < T(107) ? 0 : -.2) : handsUp ? 0 : .5, lookY: handsUp ? .35 : 0, blink: bl(7, T(71), T(76), T(104)), back: backV,
        armL: handsUp ? [62, 50] : undefined, armR: handsUp ? [62, 50] : undefined, sweat: t > T(79) && t < T(92) ? .6 : 0 }, O);
      if (handsUp) {
        for (const s of [-1, 1]) { const h = kid10.hand(s); if (!h) continue; const i = s < 0 ? 0 : 1;
          dyn.handGl[i].position.set(h.x, h.y + .05, h.z + .08); dyn.handGl[i].material.opacity = .7 * glowK; dyn.handGl[i].scale.setScalar(.28 + .22 * fire + .03 * Math.sin(t * 13 + i));
          if (fire > 0) { const f = dyn.handF[i]; f.visible = true; f.position.set(h.x, h.y + .03, h.z + .05); f.scale.set(fire, fire * (1 + .25 * Math.sin(t * 19 + i * 2)), fire); } }
        const h = kid10.hand(1); if (h) { P.handL.position.set(h.x, h.y - .1, h.z + .5); dyn.handPos = h; }
        P.handL.intensity = 1.0 * glowK + .8 * fire;
      } else P.handL.intensity = 0;
    } else P.handL.intensity = 0;

    // ---- the knights at the mouth of the cave
    P.rank.visible = knights && cam.position.z < 9.4; P.rank.material.color.setRGB(1, .86, .8);
    if (knights) {
      const Ok = { key: P.knL.position, lit: -1, shade: '#e8c8b8', rim: { color: '#ffa050', a: .5 } };
      const fromBehind = cam.position.z > 8;
      const shout = say(t, T(101), TE(106));
      const point = t > T(107) - .1 && t < T(113);
      const L = put('leader', 0, 0, 6.4, { expr: t < T(107) ? 'angry' : 'focused', look: 0, mouth: shout, blink: bl(9), back: fromBehind,
        armR: point ? [95, 10] : [70, 60], propR: point ? 'sword' : 'sword' }, Ok);
      void L;
      [['k1', -1.3, 7.4], ['k2', 1.3, 7.4], ['k3', -2.5, 7.9], ['k4', 2.5, 7.9]].forEach(([n, x, z], i) => {
        const c = put(n, x, 0, z, { expr: i % 2 ? 'angry' : 'focused', look: 0, blink: bl(10 + i), mouth: t > T(101) && t < TE(106) ? flap(ENV, t + i * .13, FPS) * .7 : 0, back: fromBehind,
          armR: i < 2 ? [110, 70] : [60, 40], propR: i < 2 ? 'torch' : 'sword' }, Ok);
        if (i < 2) { const h = c.hand(1); if (h) { const gl = dyn.torchGl[i]; gl.position.set(h.x, h.y + .45, h.z + .05); gl.material.opacity = .75 + .15 * Math.sin(t * 17 + i); } }
      });
    }
    // focus
    if (t < T(6)) focusOn(-.15, 3.0, -4.2, 2.2, 1.2);
    else if (t < T(48)) focusOn(.2, 1, -3.4, 2.4, 1.5);
    else if (t < T(66)) focusOn(2, 1, -2, 2.2, 2.4);
    else if (t < T(79)) focusOn(.55, 1, -2.5, 2.6, 1);
    else if (t < T(92)) focusOn(-.15, 3, -4.2, 2.2, 1.4);
    else if (t > T(117) - .2 && (t < T(122) || t > T(132))) focusOn(0, 1.2, 1.5, 1.2, 8);
    else focusOn(0, 1.8, cam.position.z > 3 ? (cam.position.z > 8 ? -2 : 6.4) : 7, 2, 3);
    look.tint = knights ? [1.04, .96, .98] : [1.08, 1.0, .9];
    if (t > T(76) - .02 && t < T(76) + .3) look.flash = .45 * (1 - lin(t, T(76), T(76) + .3));
  }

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
  // the title in the first second and a half
  if (t < T(6) - .05) { const a = Math.min(1, t * 6 + .4, (T(6) - .05 - t) * 5);
    txt('WHAT IF A DRAGON', Wd * .5, H * .17, 84, '#ffffff', a); txt('RAISED YOU?', Wd * .5, H * .235, 120, '#ffd23a', a); }
  // the age counter (points at the ending: AGE 10 is when it starts)
  const age = t > T(42) + .2 && t < T(48) ? 'AGE 0' : t >= T(48) && t < T(66) ? 'AGE 5' : t >= T(66) && t < T(79) ? 'AGE 10' : null;
  if (age) { const t0 = age === 'AGE 0' ? T(42) + .2 : age === 'AGE 5' ? T(48) : T(66), sc = 1 + .25 * Math.max(0, 1 - (t - t0) * 5);
    g.save(); g.translate(Wd / 2, H * .16); g.scale(sc, sc); txt(age, 0, 0, 92, age === 'AGE 10' ? '#ff7a3a' : '#ffd23a'); g.restore(); }
  drawBadge(g, Wd, H, 'WHAT IF #6 · PART 1');
  drawCta(g, t, T(97), Wd, H, 'Follow, you decide Part 2', { y: .27 });
  const hiA = t > T(122) && t < T(127) ? 1 : t > T(133) && t < TE(133) + .2 ? 1 : 0, hiB = t > T(127) && t < T(132) ? 1 : t > T(135) && t < TE(135) + .2 ? 1 : 0;
  drawPoll(g, t, T(117), T(136) - .05, Wd, H, 'Who do you trust?', { a: 'DRAGON', b: 'KNIGHTS', icons: ['dragon', 'shield'], colors: ['#d0453a', '#4a6ab8'], hi: [hiA, hiB], arrow: t > T(132), y: .2 });
  drawPart2(g, t, T(136), Wd, H, { text: 'PART 2 = YOUR CHOICE', sub: 'FOLLOW', y: .19 });
}
