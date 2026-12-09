// Arkhain — Part 1 (16:9, 1920x1080). The user's own book; the characters are their own drawings (kadro.js), shown as cards.
//   Hook: the burning forest; "But I became one." -> the last armour (level 6), a flash-forward.
//   Then: the house with sick Darius, the walk to the mine, the shard in the passage wall, the collapse, the forest road at
//   night, the goblins, the first transformation (level 1), the fight, the way home, the night: his shadow on the wall is
//   the level-6 shape.
// Sets (stories/arkhain-seri): koy x 0 · ev x 200 · maden x 400 (its mouth at 460) · orman x 600. Each shot works in its
// set's own coordinates (cam() and put() add the offset). Times are snapped to word starts with at(seconds).
// Cards face the camera: every shot sets the camera first, then places its cards.
// Pose drawings are smaller on the sheets than the 3 views: each pose gets its real height (card(..., heights)).
import * as THREE from 'three';
import { buildKoy, SUN } from '/stories/arkhain-seri/koy.js';
import { buildEv, buildMaden, buildOrman } from '/stories/arkhain-seri/setler.js';
import { KADRO } from '/stories/arkhain-seri/kadro.js';
import { Kagit } from '/engine/src/kagit.js';
import { Smoke, glow } from '/engine/src/fx.js';

export const NAME = 'arkhain-01';
export const FPS = 30;
export const SIZE = [1920, 1080];
export const CAPTION = { y: .885, size: 54 };
export let DUR = 216.5;
export const CUES = [];

const sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => sm(lin(t, a, b));
const mix = (a, b, k) => a + (b - a) * k;
const mixV = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const hash = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const arc = (t, a, b, h) => Math.sin(Math.PI * lin(t, a, b)) * h;       // a hop over [a, b], h high
const V = (...a) => new THREE.Vector3(...a);
const KD = '/stories/arkhain-seri/kadro/';
const OX = { koy: 0, ev: 200, maden: 400, giris: 460, orman: 600 };

let SCENE, CAM, TT = 0, at;
const SETS = {}, C = {}, P = {}, K = {}, cards = [], SHOTS = [], FX = [], SHAKE = [], HEART = [], BLACK = [];
const cur = { set: null, key: null, g: 'dawn', ox: 0, tint: [1, 1, 1], dist: 5, look: [0, 0, 0], light: null, isDir: true };

// ---------------------------------------------------------------- look per set (grade) and the light on the cards
const GR = {
  kizil: { sat: 1.12, contrast: 1.1, vignette: .36, tint: [1.06, .9, .84], lift: [.04, .012, .01], bloom: .75, bloomAt: .95 },
  dawn: { sat: 1.05, contrast: 1.04, vignette: .2, tint: [1.03, .99, .95], lift: [.03, .028, .04], bloom: .35, bloomAt: 1.05 },
  knight: { sat: .9, contrast: 1.08, vignette: .32, tint: [.88, .93, 1.1], lift: [.02, .024, .05], bloom: .5, bloomAt: 1 },
  evday: { sat: 1.04, contrast: 1.05, vignette: .26, tint: [1.04, .98, .92], lift: [.03, .024, .02], bloom: .4, bloomAt: 1.05 },
  evnight: { sat: 1.0, contrast: 1.08, vignette: .34, tint: [1.02, .93, .86], lift: [.02, .016, .02], bloom: .5, bloomAt: 1 },
  maden: { sat: .98, contrast: 1.1, vignette: .36, tint: [1.03, .95, .87], lift: [.018, .014, .012], bloom: .55, bloomAt: 1 },
  giris: { sat: 1.06, contrast: 1.05, vignette: .22, tint: [1.04, .96, .94], lift: [.03, .025, .04], bloom: .35, bloomAt: 1.05 },
  night: { sat: .9, contrast: 1.08, vignette: .34, tint: [.86, .92, 1.1], lift: [.016, .02, .045], bloom: .5, bloomAt: 1 },
  ani: { sat: .55, contrast: 1.16, vignette: .55, tint: [1.12, .82, .78], lift: [.04, .01, .01], bloom: .7, bloomAt: .95 },
};
const CT = { kizil: [1, .72, .62], dawn: [1, .94, .87], knight: [.66, .72, .92], evday: [1, .91, .8], evnight: [1, .8, .64],
  maden: [1, .82, .66], giris: [1, .86, .76], night: [.7, .76, .96], ani: [1, .8, .74] };
const KEY = { 'koy/dawn': 'dawn', 'koy/night': 'knight', 'ev/day': 'evday', 'ev/night': 'evnight', 'maden/in': 'maden', 'giris/out': 'giris',
  'orman/night': 'night', 'orman/kizil': 'kizil' };

// ---------------------------------------------------------------- cards
async function card(who, form, parts, heights = {}, { extra = {}, aura } = {}) {
  const F = KADRO[who][form], poses = {};
  for (const p of ['on', ...parts]) poses[p] = `${KD}${who}/${form}/${p}.png`;
  Object.assign(poses, extra);
  const k = await new Kagit(SCENE, poses, { height: F.height, ref: 'on', heights, aura: aura === undefined ? F.aura : aura }).load();
  cards.push(k); return k;
}
async function heads(who, form, parts, h = .52) {            // bust cards for close shots (head and shoulders)
  const poses = {}; for (const p of parts) poses[p] = `${KD}${who}/${form}/${p}.png`;
  const k = await new Kagit(SCENE, poses, { height: h, ref: parts[0] }).load(); cards.push(k); return k;
}
async function paint(url, fn) {                                // a copy of a drawing with something painted on it
  const im = new Image(); im.src = url; await im.decode();
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d');
  g.drawImage(im, 0, 0); fn(g, c.width, c.height); return c.toDataURL('image/png');
}
function wound(g, w, h) {                                      // the goblin's cut on his left upper arm ('on': screen right)
  g.save(); g.globalCompositeOperation = 'source-atop'; g.lineCap = 'round';
  g.strokeStyle = 'rgba(190,24,18,.95)'; g.lineWidth = w * .022;
  g.beginPath(); g.moveTo(w * .79, h * .345); g.lineTo(w * .93, h * .385); g.stroke();
  g.fillStyle = 'rgba(170,18,14,.85)';
  for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(w * (.81 + k * .035), h * (.39 + k * .012), w * .009, h * (.012 + k * .004), 0, 0, 6.29); g.fill(); }
  g.restore();
}
function bloodyHands(g, w, h) {                                // the skin of both hands turns blood red, with runs below
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let y = Math.round(h * .52); y < h * .72; y++) for (let x = 0; x < w; x++) {
    if (x > w * .24 && x < w * .76) continue;
    const i = (y * w + x) * 4; if (p[i + 3] < 60) continue;
    const r = p[i], gg = p[i + 1], b = p[i + 2];
    if (r > 140 && gg > 120 && b > 90 && r >= b) {
      const k = .6 + .35 * hash(Math.floor(x / 6), Math.floor(y / 6));
      p[i] = mix(r, 150, k); p[i + 1] = mix(gg, 16, k); p[i + 2] = mix(b, 14, k);
    }
  }
  g.putImageData(d, 0, 0);
  g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(130,10,10,.8)';
  for (const [x, y] of [[.06, .66], [.1, .68], [.9, .66], [.94, .67], [.2, .6], [.8, .6]]) { g.beginPath(); g.ellipse(w * x, h * y, w * .012, h * .03, 0, 0, 6.29); g.fill(); }
  g.restore();
}

// ---------------------------------------------------------------- camera, cards, props
function shakeAt(t) {
  let x = 0, y = 0;
  for (const s of SHAKE) { const dt = t - s.t; if (dt < 0 || dt > 1.5) continue; const a = s.a * Math.exp(-dt * 6) * .05;
    x += a * Math.sin(t * 61 + s.t); y += a * Math.sin(t * 47 + s.t * 3); }
  return [x, y];
}
function cam(px, py, pz, lx, ly, lz, fov = 40) {
  const s = shakeAt(TT), o = cur.ox;
  CAM.position.set(o + px + s[0], py + s[1], pz); CAM.fov = fov;
  CAM.lookAt(o + lx + s[0] * .5, ly + s[1] * .5, lz); CAM.updateProjectionMatrix();
  cur.dist = Math.hypot(px - lx, py - ly, pz - lz); cur.look = [lx, ly, lz];
}
const camK = (k, A, B, fa = 40, fb = fa) => { const p = mixV(A, B, sm(k)); cam(...p, mix(fa, fb, sm(k))); };
const lightVec = () => cur.light && (cur.light.isVector3 ? cur.light : V(...cur.light));
function put(k, pose, x, y, z, o = {}) {
  k.show(); k.pose(pose);
  k.place(cur.ox + x, y, z, CAM, { ...o, t: TT, tint: o.tint || cur.tint });
  const L = lightVec(); if (L) k.castFrom(L, cur.isDir);
  return k;
}
// a bust: the camera is placed from the card's own size (head near the top, shoulders cut by the bottom edge)
function bust(k, pose, x, y, z, { off = 0, fill = .95, fov = 30, push = 0, u = 0, ...o } = {}) {
  k.pose(pose); const H = k.size.h, cy = y + H * .54, FH = H * fill * (1 - push * sm(u)), d = FH / 2 / Math.tan(fov * Math.PI / 360);
  cam(x + off, cy, z + d, x + off, cy, z, fov);
  put(k, pose, x, y, z, o);
}
const walkHop = (t, per = .55, h = .035) => Math.abs(Math.sin(Math.PI * t / per)) * h;
const jitter = (t, a) => (hash(Math.floor(t * 30), 3) - .5) * a;

function pickaxe() {                                            // a pick: the pivot is where the hands hold it
  const g = new THREE.Group(), wood = new THREE.MeshLambertMaterial({ color: '#8a5a36' }), iron = new THREE.MeshLambertMaterial({ color: '#6a6a74' });
  const h = new THREE.Mesh(new THREE.CylinderGeometry(.022, .028, .92, 8), wood); h.position.y = .34; g.add(h);
  const head = new THREE.Group(); head.position.y = .78; g.add(head);
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(.035, .34, 6), iron); c1.rotation.z = -Math.PI / 2; c1.position.x = .17; head.add(c1);
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(.03, .24, 6), iron); c2.rotation.z = Math.PI / 2; c2.position.x = -.12; head.add(c2);
  head.add(new THREE.Mesh(new THREE.BoxGeometry(.08, .09, .07), iron));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function swing(t, t0, per) {                                    // the pick's angle and the body's lean through one swing
  if (t < t0) return { ang: -1.1, lean: 2 };
  const p = ((t - t0) / per) % 1;
  if (p < .5) { const k = sm(p / .5); return { ang: mix(-1.55, 1.05, k), lean: mix(5, -5, k) }; }
  if (p < .62) { const k = ((p - .5) / .12) ** 2; return { ang: mix(1.05, -1.55, k), lean: mix(-5, 8, k) }; }
  const k = sm((p - .62) / .38); return { ang: -1.55 + Math.sin(k * Math.PI) * .1, lean: mix(8, 5, k) };
}
function shardTex() {                                           // thin red lines (the emissive map of the shard)
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#fff'; g.lineWidth = 2.2;
  for (let k = 0; k < 14; k++) { let x = hash(k, 1) * 256, y = hash(k, 2) * 256; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 6; s++) { x += (hash(k, s + 3) - .5) * 70; y += (hash(k, s + 9) - .2) * 60; g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---------------------------------------------------------------- effects (drawn in 2D over the frame, under the caption)
const flash = (t, a = .7, d = .16, c = [255, 245, 235]) => FX.push({ k: 'flash', t, a, d, c, life: d * 5 });
const shake = (t, a) => SHAKE.push({ t, a });
function impact(set, p, t, { sh = .6, fl = .25, ring = 1, dust = 1, spark = 0, blood = 0, flc, dir = [0, -1] } = {}) {
  if (sh) shake(t, sh); if (fl) flash(t, fl, .12, flc);
  if (ring) FX.push({ k: 'ring', t, set, p, r: ring, life: .45 });
  if (dust) FX.push({ k: 'dust', t, set, p: [p[0], .05, p[2]], s: dust, life: 1.1 });
  if (spark) FX.push({ k: 'spark', t, set, p, n: spark, life: .35 });
  if (blood) FX.push({ k: 'blood', t, set, p, n: blood, dir, life: .9 });
}
const slash = (set, p, t, r, a0, a1, c = 'red', w = 1) => FX.push({ k: 'slash', t, set, p, r, a0, a1, c, w, life: .32 });
function proj(p) {
  const w = V(cur.ox + p[0], p[1], p[2]), v = w.clone().project(CAM); if (v.z > 1) return null;
  return [(v.x + 1) / 2, (1 - v.y) / 2, CAM.position.distanceTo(w)];
}

// ================================================================ SETUP
export async function setup(ctx) {
  const { scene, words } = ctx; SCENE = scene; CAM = ctx.cam;
  const WS = words.map(w => w.start);
  at = x => { let b = WS[0], bd = 1e9; for (const s of WS) { const d = Math.abs(s - x); if (d < bd) { bd = d; b = s; } } return b; };
  DUR = +(words[words.length - 1].end + 2.2).toFixed(2);

  // ---- sets
  const kg = new THREE.Group(); SETS.koy = { g: kg, ...buildKoy(kg) };
  SETS.ev = buildEv(); SETS.ev.g.position.x = OX.ev;
  SETS.maden = buildMaden(); SETS.maden.g.position.x = OX.maden;
  SETS.orman = buildOrman(); SETS.orman.g.position.x = OX.orman;
  for (const s of Object.values(SETS)) scene.add(s.g);
  // the forest's front trees and bushes: hidden when they stand between the camera and the action
  P.front = SETS.orman.g.children.filter(o => o.position.z > 2.5 && !o.isLight);
  P.bushes = SETS.orman.at.bushes;
  SETS.orman.g.add(new THREE.HemisphereLight(new THREE.Color('#8090d0'), new THREE.Color('#40405a'), 1.6));   // night fill: the road must read
  SETS.orman.moon.position.set(-22, 40, 12);                               // moon high and to the front-left: the pines' shadows fall behind the road

  // ---- props
  const ev = SETS.ev, md = SETS.maden;
  P.candle = new THREE.Group(); ev.g.add(P.candle); P.candle.position.set(-.35, .76, -1.3);
  { const wax = new THREE.Mesh(new THREE.CylinderGeometry(.03, .035, .14, 10), new THREE.MeshLambertMaterial({ color: '#e8dcc0' })); wax.position.y = .07; P.candle.add(wax);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(.018, .06, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(2.6, 1.6, .7) })); fl.position.y = .175; P.candle.add(fl); P.candleFl = fl;
    P.candleGlow = glow(P.candle, [0, .18, 0], '#ffb060', .4, .8);
    const l = new THREE.PointLight(new THREE.Color('#ffb070'), 3.2, 7, 1.3); l.position.set(0, .26, .06); l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.003; P.candle.add(l); P.candleL = l; }
  P.bottle = ev.at.bottle.clone(); ev.g.add(P.bottle);                      // the medicine he brings home
  P.pick = pickaxe(); md.g.add(P.pick);
  P.shard = new THREE.Group(); md.g.add(P.shard);
  P.shardM = new THREE.MeshLambertMaterial({ color: '#2a2226', emissive: new THREE.Color(1, .12, .08), emissiveMap: shardTex(), emissiveIntensity: 0 });
  { const core = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), P.shardM); core.scale.set(.035, .1, .035); P.shard.add(core); }
  P.shardGlow = glow(md.g, [0, 0, 0], '#ff3a2a', .5, 0);
  P.chest = glow(scene, [0, 0, 0], '#ff2a1a', .5, 0);                       // the shard's light inside his chest
  P.eyes = [glow(scene, [0, 0, 0], '#ff3020', .1, 0), glow(scene, [0, 0, 0], '#ff3020', .1, 0)];
  // smoke: embers of the burning forest, the dark smoke of the change, dust in the mine's lantern light
  P.embers = new Smoke(scene, { color: '#ff8a40', maxPoints: 600, H: ctx.H, additive: true, near: .6 });
  P.embers.wisps.push({ n: 160, size: .05, alpha: .9, speed: .25, on: () => cur.set === 'orman' && cur.g === 'kizil',
    path: (u, t, i) => [OX.orman + (hash(i, 1) - .5) * 22 + Math.sin(u * 6 + i) * .4, u * 7, -9 + hash(i, 2) * 12] });
  P.tx = V(0, 0, 0); P.darkOn = () => 0;
  P.dark = new Smoke(scene, { color: '#120e12', maxPoints: 700, H: ctx.H, near: .4 });
  for (let k = 0; k < 14; k++) P.dark.wisps.push({ n: 30, size: .32, alpha: .22, speed: .35 + hash(k, 5) * .2, seed: k, on: () => P.darkOn() > 0, fade: () => P.darkOn(),
    path: (u, t) => { const a = hash(k, 1) * 6.28 + t * .3; return [P.tx.x + Math.cos(a) * (.35 + u * .5), P.tx.y + .1 + u * 2.2, P.tx.z + Math.sin(a) * .3]; } });
  P.motes = new Smoke(scene, { color: '#ffd8a0', maxPoints: 300, H: ctx.H, additive: true, near: .6 });
  P.motes.wisps.push({ n: 200, size: .015, alpha: .5, speed: .02, on: () => cur.set === 'maden',
    path: (u, t, i) => [OX.maden + (hash(i, 1) - .3) * 26 + Math.sin(t * .3 + i) * .2, .2 + hash(i, 2) * 3, -2 + hash(i, 3) * 3] });

  // ---- cast
  const onUrl = KD + 'arkhain/insan/on.png';
  C.a = await card('arkhain', 'insan', ['arka', 'yan', 'yolculuk', 'avlanma', 'dinlenme', 'bag_darius'],
    { yolculuk: 1.74, avlanma: 1.1, dinlenme: 1.32, bag_darius: 1.72 },
    { extra: { on_yara: await paint(onUrl, wound), on_kan: await paint(onUrl, (g, w, h) => { wound(g, w, h); bloodyHands(g, w, h); }) } });
  C.ah = await heads('arkhain', 'insan', ['dogal', 'endiseli', 'sasirmis', 'yorgun', 'kararli'], .5);
  C.s1 = await card('arkhain', 's1', ['yan', 'uyanis_ani', 'kukreme', 'savunma', 'darbe', 'vahsi_hucum'],
    { uyanis_ani: 1.45, kukreme: 1.95, savunma: 1.9, darbe: 1.85, vahsi_hucum: 1.8 });
  C.s1h = await heads('arkhain', 's1', ['ilk_uyanis', 'kontrolsuz_ofke'], .56);
  C.s6 = await card('arkhain', 's6', ['kaosun_patlamasi', 'nihai_durus'], { kaosun_patlamasi: 3.0, nihai_durus: 2.9 });
  C.s6sh = await card('arkhain', 's6', [], {}, { aura: null });           // only its shadow is used (the last shot)
  C.d = await card('darius', 'temel', ['yan', 'dinlenme', 'ates_basinda'], { dinlenme: 1.3, ates_basinda: 1.15 });
  C.dh = await heads('darius', 'temel', ['bas_yorgun', 'bas_endiseli', 'bas_sefkatli', 'bas_bilge'], .52);
  C.g = []; for (let i = 0; i < 4; i++) C.g.push(await card('goblin', 'temel', ['yan', 'arka', 'saldiri']));
  C.gh = await heads('goblin', 'temel', ['bas'], .62);
  C.troll = await card('troll', 'temel', []); C.hol = await card('hollowed', 'temel', []);

  buildShots();
  buildCues();
}

// ================================================================ SHOTS
const shot = (t, set, mood, f) => SHOTS.push({ t, set, mood, f });
function buildShots() {
  const A = C.a, S1 = C.s1, G = C.g, c = -3;                                  // c: where the forest fight happens
  const mineLamp = [413, 1.95, -.8], tunLamp = [405.6, 2.75, -1.5];

  // ---------------------------------------------------------------- HOOK: the burning forest
  K.became = at(3.3); K.one = at(3.8);
  const monsters = (t, adv = 0) => {
    put(C.hol, 'on', -2.6, 0, -3.0 + adv * .3, { squash: 1 + .015 * Math.sin(t * 3 + 1) });
    put(G[0], 'on', -1.0, 0, -1.4 + adv * .4, { squash: 1 + .02 * Math.sin(t * 5) });
    put(G[1], 'saldiri', 1.5, 0, -.9 + adv * .5, { squash: 1 + .02 * Math.sin(t * 5 + 2) });
  };
  shot(0, 'orman', 'kizil', (t, u, d) => {
    camK(u / d, [0, 1.4, 8.6, 0, 1.6, -3], [0, 1.35, 7.6, 0, 1.55, -3], 40);
    monsters(t); return { coc: 1.5 };
  });
  shot(at(1.2), 'orman', 'kizil', (t, u, d) => {
    camK(u / d, [-.6, 1.2, 7.2, .2, 1.45, -3], [-.6, 1.25, 6.4, .2, 1.45, -3], 38);
    monsters(t, u / d); put(A, 'arka', -.55, 0, 3.7, { squash: 1 + .01 * Math.sin(t * 3) }); return { coc: 3, focus: 4 };
  });
  shot(at(2.9), 'orman', 'kizil', (t, u) => {
    const out = ramp(t, K.became, K.became + .3);
    cam(0, mix(1.12, 1.62, out), mix(5.2, 8.8, out), 0, mix(1.18, 1.55, out), 1.4, 38);
    const s6 = t > K.became || (t > K.became - .1 && hash(Math.floor(t * 30)) > .5);
    if (!s6) put(A, 'on', 0, 0, 1.5, { squash: 1 + .006 * Math.sin(t * 9) });
    else if (t < K.one) put(C.s6, 'kaosun_patlamasi', 0, 0, 1.4, { scale: 1 + .18 * Math.exp(-Math.max(0, t - K.became) * 9) });
    else put(C.s6, 'nihai_durus', 0, 0, 1.4, { scale: 1 + .06 * Math.exp(-(t - K.one) * 9), squash: 1 + .05 * Math.exp(-(t - K.one) * 12) });
    return { coc: 2, blur: Math.abs(t - K.became - .12) < .15 ? 4 : 0 };
  });
  flash(K.became, .95, .2, [255, 120, 80]); shake(K.became, .9);
  FX.push({ k: 'ring', t: K.became, set: 'orman', p: [0, 1.4, 1.4], r: 3, life: .6 });
  impact('orman', [0, .3, 1.4], K.one, { sh: .7, fl: .35, ring: 2, dust: 2, flc: [255, 90, 60] });

  // ---------------------------------------------------------------- HOME (day)
  shot(at(4.4), 'koy', 'dawn', (t, u, d) => { camK(u / d, [-1, 1.9, 13, -6.5, 1.8, -5], [-3.2, 1.75, 9.2, -7.6, 1.7, -5.6], 40); return { coc: 0 }; });
  const dar = (t, pose = 'dinlenme', o = {}) => put(C.d, pose, 1.05, 0, -1.75, { squash: 1 + .008 * Math.sin(t * 2.2), ...o });
  shot(at(6.7), 'ev', 'day', (t, u, d) => {
    camK(u / d, [.3, 1.5, 4.7, .1, 1.0, -1.4], [.2, 1.45, 4.0, .1, 1.0, -1.4], 40);
    dar(t); put(A, 'yan', -1.55, 0, -.5, { flip: true }); return { coc: 2 };
  });
  shot(at(9.1), 'ev', 'day', (t, u) => {
    const cough = [at(10.5), at(11.5)].reduce((s, c0) => s + (t > c0 ? Math.exp(-(t - c0) * 7) : 0), 0);
    bust(C.dh, 'bas_yorgun', 1.05, .86, -1.75, { off: -.12, push: .12, u: u / 3.5, hop: cough * .015, squash: 1 + cough * .03 }); return { coc: 9 };
  });
  shot(at(12.6), 'ev', 'day', (t, u, d) => {
    camK(u / d, [.9, 1.45, 2.6, -.5, .95, -1.2], [.7, 1.4, 2.1, -.5, .95, -1.2], 32);
    dar(t); put(A, 'yan', -1.5, 0, -.75, { flip: true, lean: 4 }); return { coc: 4, focus: Math.hypot(.9, 1.6, 3.2) };
  });
  shot(at(14.6), 'koy', 'dawn', (t, u, d) => {
    const ax = mix(-4.6, .6, lin(t, at(14.6), at(17.6)));
    cam(mix(-2.2, -.9, u / d), 1.6, 9.2, mix(-2.3, -.8, u / d), 1.15, 0, 38);
    put(A, 'yolculuk', ax, 0, .3, { hop: walkHop(t) }); return { coc: 1 };
  });
  shot(at(17.6), 'giris', 'out', (t, u, d) => {
    cam(0, 1.7, 9, 0, 1.6, -3, 40);
    const k = lin(t, at(17.6), at(19.1) + .3); put(A, 'arka', mix(.2, 0, k), 0, mix(3.2, -1.4, k), { hop: walkHop(t) }); return { coc: 0 };
  });
  shot(at(19.1), 'koy', 'dawn', (t, u, d) => {
    camK(u / d, [-2.6, 1.55, 8.6, -3.8, 1.2, -2.5], [-2.4, 1.55, 8.0, -3.6, 1.2, -2.5], 38);
    put(C.d, 'yan', -6.2, 0, -2.8, { squash: 1 + .008 * Math.sin(t * 2) });
    put(A, 'yolculuk', mix(-4.6, .4, lin(t, at(19.1), at(22.4))), 0, -.2, { hop: walkHop(t) }); return { coc: 1.5 };
  });

  // ---------------------------------------------------------------- MINE
  const t0a = at(22.5), t0b = at(26.5), per = 1.05;
  shot(at(22.4), 'maden', 'in', (t, u, d) => {
    cur.light = tunLamp; cur.isDir = false;
    camK(u / d, [.9, 1.5, 5.2, 2.3, 1.1, -1.2], [1.3, 1.45, 4.5, 2.3, 1.05, -1.2], 40);
    const s = swing(t, t0a, per); put(A, 'yan', 1.6, 0, -.9, { flip: true, lean: s.lean });
    P.pick.visible = true; P.pick.position.set(1.72, .86, -.82); P.pick.rotation.set(0, 0, s.ang); return { coc: 2 };
  });
  for (let n = 0; t0a + per * (n + .62) < at(26.4); n++) impact('maden', [2.55, .55, -.9], t0a + per * (n + .62), { sh: .12, fl: 0, ring: 0, dust: .5, spark: 8 });
  shot(at(26.4), 'maden', 'in', (t, u, d) => {
    cur.light = mineLamp; cur.isDir = false;
    camK(u / d, [12.6, 1.35, 4.1, 14.0, 1.0, -.8], [12.9, 1.3, 3.5, 14.0, .95, -.8], 40);
    const s = t < at(31.9) - .2 ? swing(t, t0b, per) : { ang: mix(-1.55, -1.0, ramp(t, at(31.9) - .2, at(31.9) + .4)), lean: 2 };
    put(A, 'yan', 13.7, 0, -.35, { flip: true, lean: s.lean });
    P.pick.visible = true; P.pick.position.set(13.82, .86, -.28); P.pick.rotation.set(0, 0, s.ang); return { coc: 2 };
  });
  for (let n = 0; t0b + per * (n + .62) < at(31.9) - .2; n++) impact('maden', [14.55, .75, -.4], t0b + per * (n + .62), { sh: .12, fl: 0, ring: 0, dust: .5, spark: 8 });
  shot(at(31.9), 'maden', 'in', (t, u, d) => {
    cur.light = mineLamp; cur.isDir = false;
    camK(u / d, [13.1, 1.0, 1.9, 14.35, .3, -.6], [13.45, .78, 1.2, 14.4, .25, -.6], 34);
    put(A, 'yan', 13.7, 0, -.35, { flip: true, lean: 2 });
    P.pick.visible = true; P.pick.position.set(13.82, .86, -.28); P.pick.rotation.set(0, 0, -1.0); return { coc: 6 };
  });
  K.clear = at(37.1);
  shot(at(35.4), 'maden', 'in', (t, u, d) => {
    cur.light = mineLamp; cur.isDir = false;
    camK(u / d, [13.3, .95, 2.7, 14.1, .4, -.5], [13.5, .85, 2.3, 14.15, .35, -.5], 36);
    if (t < at(36.7)) put(A, 'yan', 13.7, 0, -.35, { flip: true, lean: 2 });
    else put(A, 'avlanma', 14.0, 0, -.3, { hop: arc(t, at(36.7), at(36.7) + .25, .04), lean: Math.sin(t * 9) * 1.5 * (t > K.clear ? 1 : 0) });
    return { coc: 3 };
  });
  shot(at(39.4), 'maden', 'in', (t, u, d) => {
    cur.light = mineLamp; cur.isDir = false;
    camK(u / d, [14.26, .34, .3, 14.42, .22, -.6], [14.32, .3, .02, 14.42, .22, -.6], 30);
    put(A, 'avlanma', 14.0, 0, -.3); return { coc: 10 };
  });
  shot(at(44.7), 'maden', 'in', (t, u) => { bust(C.ah, 'sasirmis', 13.95, 1.1, -.3, { off: .14, push: .1, u: u / 1.3 }); return { coc: 9 }; });
  shot(at(46.0), 'maden', 'in', (t, u, d) => {
    cur.light = mineLamp; cur.isDir = false;
    camK(u / d, [13.55, .75, 1.9, 14.2, .3, -.4], [13.62, .7, 1.7, 14.2, .3, -.4], 34);
    put(A, 'avlanma', 14.0, 0, -.3); return { coc: 5 };
  });
  K.lines = at(47.2);
  shot(at(46.8), 'maden', 'in', (t, u, d) => {
    cur.light = mineLamp; cur.isDir = false;
    camK(u / d, [13.95, .33, .55, 14.22, .14, -.25], [14.02, .3, .3, 14.22, .14, -.25], 28);
    put(A, 'avlanma', 14.0, 0, -.3); return { coc: 11 };
  });
  K.slip = at(51.9); K.chest = at(54.3); K.sank = at(56.1);
  shot(at(49.9), 'maden', 'in', (t, u, d) => {
    cur.light = mineLamp; cur.isDir = false;
    camK(u / d, [13.9, 1.22, 3.1, 13.9, 1.0, -.3], [13.9, 1.22, 2.5, 13.9, 1.02, -.3], 38);
    put(A, 'on', 13.9, 0, -.3, { lean: -5 * ramp(t, at(50.3), at(50.9)) + Math.sin(t * 13) * .4 }); return { coc: 3 };
  });
  shot(at(55.0), 'maden', 'in', (t, u, d) => {
    cur.light = mineLamp; cur.isDir = false;
    cam(13.9, 1.25, mix(2.1, 1.85, u / d), 13.9, 1.12, -.3, 36);
    put(A, 'on', 13.9, 0, -.3, { lean: -3 - 4 * Math.exp(-Math.max(0, t - K.sank) * 5) * (t > K.sank ? 1 : 0), hop: t > K.sank ? arc(t, K.sank, K.sank + .3, .06) : 0 });
    return { coc: 4 };
  });
  impact('maden', [13.9, 1.2, -.25], K.sank, { sh: .7, fl: .5, ring: 1.4, dust: 0, flc: [255, 70, 50] });
  shot(at(59.2), 'maden', 'in', (t, u) => {
    const sh = t < at(62.7) ? Math.sin(t * 50) * .004 * (1 + lin(t, 59.2, 62)) : 0;
    bust(C.ah, 'endiseli', 13.9 + sh, 1.2, -.3, { off: -.13, push: .15, u: u / 4.3 }); return { coc: 9, sat: t > at(62.7) ? .55 : .98 };
  });
  K.knees = at(63.6); K.lost = at(65.0);
  shot(at(63.5), 'maden', 'in', (t, u, d) => {
    cur.light = mineLamp; cur.isDir = false;
    cam(13.25, 1.0, 3.4, 13.9, .6, -.4, 38);
    if (t < K.knees + .25) put(A, 'on', 13.9, 0, -.3, { squash: 1 + .03 * Math.sin(t * 20) });
    else put(A, 'avlanma', 14.0, 0, -.3, { lean: -82 * ramp(t, K.lost, K.lost + .45), hop: arc(t, K.knees + .25, K.knees + .5, .05) });
    return { coc: 2, sat: .7 };
  });
  impact('maden', [13.6, .1, -.3], K.lost + .45, { sh: .3, fl: 0, ring: 0, dust: .8 });
  BLACK.push([K.lost + .1, K.lost + 1.0, at(68.9), at(69.3)]);               // fade to black, hold, then the eyes open
  K.eyes = at(69.0);
  shot(at(66.3), 'maden', 'in', (t, u, d) => {                                 // (black) then: he lies on the floor
    cur.light = mineLamp; cur.isDir = false;
    const k = ramp(t, at(70.2), at(72.0));
    cam(13.45, mix(.32, .55, k), mix(1.5, 1.9, k), 13.4, mix(.24, .3, k), -.4, 40);
    put(A, 'on', 14.25, .25, -.45, { lean: -90 }); return { coc: 6 };
  });
  shot(at(72.0), 'maden', 'in', (t, u, d) => {
    cur.light = mineLamp; cur.isDir = false;
    cam(13.35, 1.1, 3.3, 13.9, .85, -.3, 38);
    if (t < at(72.7)) put(A, 'avlanma', 14.0, 0, -.3, { lean: Math.sin(t * 7) * 2 });
    else put(A, 'on', 13.9, 0, -.3, { lean: 3 * Math.sin(t * 2.4) * Math.exp(-(t - at(72.7)) * .8), hop: arc(t, at(72.7), at(72.7) + .3, .03) });
    return { coc: 2 };
  });
  shot(at(73.5), 'maden', 'in', (t, u) => { bust(C.ah, 'yorgun', 13.9, 1.2, -.3, { off: .13, push: .12, u: u / 2.3 }); return { coc: 9 }; });
  shot(at(75.8), 'maden', 'in', (t, u, d) => {
    cur.light = mineLamp; cur.isDir = false;
    camK(u / d, [13.9, 1.5, 2.6, 13.9, 1.45, -.3], [13.9, 1.05, 2.5, 13.9, .8, -.3], 38);
    put(A, 'on', 13.9, 0, -.3); return { coc: 3 };
  });
  shot(at(78.2), 'giris', 'out', (t, u, d) => {
    cam(1.3, 1.6, 8.6, .3, 1.45, -2, 40);
    const k = lin(t, at(78.2), at(80.7)); put(A, 'on', mix(0, .7, k), 0, mix(-2.7, 1.2, k), { hop: walkHop(t, .55, .03) }); return { coc: 0 };
  });

  // ---------------------------------------------------------------- FOREST ROAD (night)
  shot(at(80.7), 'orman', 'night', (t, u, d) => { camK(u / d, [-2, 2.3, 12.5, 0, 2.6, -6], [-1.2, 2.1, 11.2, 0, 2.4, -6], 44); return { coc: 0 }; });
  shot(at(82.0), 'orman', 'night', (t, u, d) => {
    cam(-5.6, 1.75, 10.2, -6.2, 1.25, -1, 40);
    put(A, 'yolculuk', mix(-9.4, -4.4, lin(t, at(82.0), at(85.5))), 0, .2, { hop: walkHop(t) }); return { coc: 1 };
  });
  shot(at(85.5), 'orman', 'night', (t, u, d) => {
    const ax = mix(-2.4, -.5, lin(t, at(85.5), at(87.3)));
    cam(ax + .1, 1.45, 4.6, ax + .5, 1.05, 0, 40);
    put(A, 'yolculuk', ax, 0, 0, { hop: walkHop(t) }); return { coc: 3 };
  });
  K.growl = at(88.1);
  shot(at(87.3), 'orman', 'night', (t, u, d) => {
    cam(-1.5, 1.35, 4.7, 1.3, .9, -2.2, 40);
    const ax = mix(-.5, 0, ramp(t, at(87.3), at(87.3) + .4));
    if (t < at(87.6)) put(A, 'yolculuk', ax, 0, 0, { hop: walkHop(t) });
    else put(A, 'yan', 0, 0, 0, { flip: true, lean: -2 * ramp(t, K.growl, K.growl + .5) });
    return { coc: 3 };
  });
  const spots = [[2.2, -.3], [3.1, .45], [3.9, -1.0], [4.8, .25]], emerge = [at(90.9), at(91.3), at(91.9), at(92.4)];
  const gob = (i, t, pose = 'yan', o = {}) => {                               // goblin i at its spot after it comes out of the bushes
    const k = ramp(t, emerge[i], emerge[i] + .8), [sx, sz] = spots[i];
    return put(G[i], pose, mix(sx + .6, sx, k), 0, mix(-3.4, sz, k), { flip: true, hop: k < 1 ? walkHop(t, .3, .05) : 0, squash: 1 + .02 * Math.sin(t * 6 + i), ...o });
  };
  shot(at(90.7), 'orman', 'night', (t, u, d) => {
    camK(u / d, [1.7, 1.6, 7.8, 2.2, 1.0, -1], [1.8, 1.55, 7.2, 2.3, 1.0, -1], 42);
    put(A, 'yan', 0, 0, 0, { flip: true, lean: -3 }); for (let i = 0; i < 4; i++) if (t > emerge[i] - .3) gob(i, t);
    return { coc: 1.5 };
  });
  shot(at(92.5), 'orman', 'night', (t, u) => {
    bust(C.gh, 'bas', 2.2, .62, -.3, { flip: true, off: -.15, push: .16, u: u / 1.3, hop: Math.abs(Math.sin(t * 22)) * .006 }); return { coc: 9 };
  });
  shot(at(93.8), 'orman', 'night', (t, u, d) => {
    cam(.4, 1.4, 5.0, 1.1, 1.0, -.3, 40);
    put(A, 'yan', mix(0, -.7, ramp(t, at(94.2), at(94.7))), 0, 0, { flip: true, lean: -5 * ramp(t, at(94.2), at(94.5)) });
    for (let i = 0; i < 4; i++) gob(i, t); return { coc: 2.5 };
  });
  K.raise = at(96.0); K.charge = at(97.7);
  shot(at(95.2), 'orman', 'night', (t, u, d) => {
    cam(.75, 1.3, 5.6, .8, .95, -.3, 42);
    const ck = lin(t, K.charge, K.charge + .7);
    put(A, 'yan', -.7, 0, 0, { flip: true, lean: -8 * ramp(t, K.charge + .45, K.charge + .7) });
    put(G[0], 'saldiri', mix(2.1, -.05, sm(ck)), 0, -.3, { hop: arc(t, K.raise, K.raise + .5, .1) + arc(t, K.charge, K.charge + .7, .35), squash: t > K.raise && t < K.charge ? .95 : 1 });
    for (let i = 1; i < 4; i++) gob(i, t); return { coc: 2, blur: ck > 0 && ck < 1 ? 4 : 0 };
  });
  K.run = at(98.9); K.wound = at(101.5);
  shot(at(98.8), 'orman', 'night', (t, u, d) => {
    const rk = ramp(t, K.run, K.run + 1.9), ax = mix(-.7, -3.0, rk), cx = mix(.1, -2.3, rk);
    cam(cx, 1.35, 5.6, cx - .2, 1.0, -.3, 40);
    if (t < K.wound) put(A, 'yolculuk', ax, 0, 0, { flip: true, hop: walkHop(t, .3, .06), lean: -4 });
    else put(A, 'yan', -3.0, 0, 0, { flip: true, lean: -10 * Math.exp(-(t - K.wound) * 3), hop: arc(t, K.wound, K.wound + .25, .08) });
    const gk = lin(t, K.wound - .7, K.wound);
    put(G[1], 'saldiri', mix(.6, -2.35, sm(gk)), 0, -.15, { hop: arc(t, K.wound - .7, K.wound, .45) });
    put(G[0], 'saldiri', mix(-.05, -.4, rk), 0, -.3);
    return { coc: 2, blur: (rk > 0 && rk < .4) || (gk > 0 && gk < 1) ? 4 : 0 };
  });
  slash('orman', [-2.85, 1.15, .05], K.wound, .35, -2.4, -.6, 'red', 1);
  impact('orman', [-2.85, 1.12, .1], K.wound, { sh: .5, fl: .35, flc: [255, 60, 50], ring: 0, dust: 0, blood: 14, dir: [-1, -.4] });
  const ring0 = [[-1.6, -.4, 'yan', true], [-4.6, -.3, 'yan', false], [-2.2, -1.6, 'on', false], [-4.3, 1.4, 'arka', false]];
  const ringFrom = [[-2.35, -.15], [-6.2, -.2], [-2.2, -3.2], [-.6, 2.2]];
  const surround = (t, k, push = 0, lean = 0) => {                            // the four goblins around him; lean: away from him
    [G[1], G[2], G[3], G[0]].forEach((g, i) => {
      const [x, z, pose, flip] = ring0[i], [fx, fz] = ringFrom[i], dx = x - c;
      put(g, pose, mix(fx, x, k) + dx * push, 0, mix(fz, z, k) + z * push * .6,
        { flip, squash: 1 + .02 * Math.sin(TT * 6 + i), lean: pose === 'yan' ? Math.abs(lean) * (flip ? 1 : -1) : 0 });
    });
  };
  shot(at(102.7), 'orman', 'night', (t, u, d) => {
    camK(u / d, [-3.0, 2.9, 6.3, -3.0, .7, -.2], [-3.0, 2.75, 5.8, -3.0, .72, -.2], 40);
    put(A, 'on_yara', -3.0, 0, 0, { lean: Math.sin(t * 11) * .6 }); surround(t, ramp(t, at(102.8), at(104.0))); return { coc: 1.5 };
  });
  HEART.push([at(104.6), at(107.6), .55], [at(59.2), at(63.5), .6], [at(109.4), at(112.2), .7], [at(209.8), at(214.3), .35]);
  shot(at(104.6), 'orman', 'night', (t, u) => { bust(C.ah, 'endiseli', -3.0, 1.22, 0, { off: .13, push: .14, u: u / 3, hop: Math.sin(t * 40) * .002 }); return { coc: 9 }; });
  K.drop = at(108.1);
  shot(at(107.6), 'orman', 'night', (t, u, d) => {
    cam(-3.0, 1.3, 4.8, -3.0, .75, -.3, 40);
    if (t < K.drop) put(A, 'on_yara', -3.0, 0, 0);
    else put(A, 'avlanma', -3.15, 0, 0, { hop: (1 - ramp(t, K.drop, K.drop + .35)) * .2, squash: 1 + .05 * Math.exp(-Math.max(0, t - K.drop - .35) * 9) });
    surround(t, 1); return { coc: 2 };
  });
  impact('orman', [-3.1, .1, .1], K.drop + .35, { sh: .3, fl: 0, ring: 0, dust: .8 });
  K.bones = at(112.2); K.musc = at(113.4); K.exp = at(114.0); K.tr = at(115.5); K.roar = at(116.6);
  shot(at(109.4), 'orman', 'night', (t, u, d) => {
    cam(-3.0, .95, 3.6, -3.05, .6, -.1, 38);
    const a = .02 + .05 * lin(t, at(109.9), at(112));
    put(A, 'avlanma', -3.15 + jitter(t, a), 0, 0, { lean: jitter(t + .5, a * 60) });
    surround(t, 1, 0, 6 * lin(t, at(110), at(112))); return { coc: 3 };
  });
  shot(at(112.0), 'orman', 'night', (t, u, d) => {
    camK(u / d, [-3.0, 1.15, 5.4, -3.0, .9, 0], [-3.0, 1.3, 6.1, -3.0, 1.0, 0], 40);
    const duty = Math.pow(lin(t, K.bones, K.tr), .7), n = Math.floor(t * 30);
    const isS1 = t >= K.tr || (t > K.bones && hash(n, 7) < duty);
    if (isS1) put(S1, 'uyanis_ani', -3.05, 0, 0, { scale: 1 + .12 * Math.exp(-Math.max(0, t - K.tr) * 7), hop: jitter(t, .03) * (t < K.tr ? 1 : 0) });
    else put(A, 'avlanma', -3.15 + jitter(t, .07), 0, 0, { lean: jitter(t + .3, 5) });
    surround(t, 1, .35 * ramp(t, K.tr, K.tr + .4), 8 + 16 * ramp(t, K.tr, K.tr + .3)); return { coc: 1.5 };
  });
  flash(K.bones, .55, .12, [255, 120, 90]); shake(K.bones, .6); flash(K.musc, .55, .12, [255, 120, 90]); shake(K.musc, .7);
  flash(K.exp, .35, .1, [255, 120, 90]); shake(K.exp, .5); shake(at(114.9), .4);
  impact('orman', [-3.05, .8, 0], K.tr, { sh: 1.2, fl: .9, flc: [255, 110, 80], ring: 3, dust: 2.4 });
  shot(at(116.6), 'orman', 'night', (t, u, d) => {
    cam(-3.0, .45, 4.0, -3.0, 1.35, 0, 44);
    put(S1, 'kukreme', -3.0, 0, 0, { squash: 1 + .025 * Math.sin(t * 30) * (t < at(117.6) ? 1 : 0) });
    surround(t, 1, .35, 18); return { coc: 2 };
  });
  for (let k = 0; k < 6; k++) shake(K.roar + k * .18, .25);
  FX.push({ k: 'ring', t: K.roar + .05, set: 'orman', p: [-3.0, 1.65, .05], r: 2.2, life: .7 }, { k: 'ring', t: K.roar + .35, set: 'orman', p: [-3.0, 1.65, .05], r: 2.2, life: .7 });
  K.crimson = at(120.2);
  shot(at(118.7), 'orman', 'night', (t, u, d) => {
    const k = ramp(t, at(118.7), at(120.6));
    cam(-3.0, mix(.55, 1.76, k), mix(2.5, 2.25, k), -3.0, mix(.55, 1.72, k), 0, 36);
    put(S1, 'on', -3.0, 0, 0); return { coc: 4, eyes: ramp(t, K.crimson - .2, K.crimson + .2) };
  });
  shot(at(121.6), 'orman', 'night', (t, u) => { bust(C.s1h, 'ilk_uyanis', -3.0, 1.5, 0, { off: -.14, push: .12, u: u / 3.4 }); return { coc: 9, vignette: .5 }; });
  K.use = at(125.0);
  shot(at(125.0), 'orman', 'night', (t, u) => {
    bust(C.s1h, 'kontrolsuz_ofke', -3.0, 1.5, 0, { push: .22, u: u / 1.8, hop: jitter(t, .01) }); return { coc: 9, vignette: .55, sat: .8 };
  });
  flash(K.use, .45, .14, [255, 40, 30]); flash(at(125.8), .5, .14, [255, 40, 30]); shake(K.use, .4); shake(at(125.8), .5);
  const lineup = [[2.4, -.1], [3.6, -.7], [4.3, .5], [5.0, -1.3]];      // goblins regrouped on his right, x from c
  shot(at(126.8), 'orman', 'night', (t, u, d) => {
    camK(u / d, [c + 1.6, .5, 7.1, c + 1.6, 1.3, 0], [c + 1.6, .55, 6.5, c + 1.6, 1.3, 0], 42);
    put(S1, 'on', c, 0, 0);
    [G[1], G[0], G[2], G[3]].forEach((g, i) => put(g, 'yan', c + lineup[i][0], 0, lineup[i][1], { flip: true, lean: 4, squash: 1 + .02 * Math.sin(t * 7 + i) }));
    return { coc: 1.5 };
  });

  // ---------------------------------------------------------------- THE FIGHT
  K.leap1 = at(129.7); K.stop = at(131.0); K.hurl = at(133.7); K.ground = at(135.6);
  shot(at(129.1), 'orman', 'night', (t, u, d) => {
    cam(c + 1.0, 1.2, 5.1, c + 1.0, 1.0, 0, 40);
    put(S1, 'yan', c, 0, 0);
    const k = lin(t, K.leap1, K.stop - .02);
    put(G[1], 'saldiri', mix(c + 2.4, c + .78, sm(k)), 0, -.05, { hop: k < 1 ? Math.sin(Math.PI * k) * .55 + k * .25 : .25 });
    return { coc: 2, blur: k > 0 && k < 1 ? 4 : 0 };
  });
  shot(at(130.8), 'orman', 'night', (t, u, d) => {
    const k = ramp(t, at(131.4), at(132.5));
    cam(c + .5, 1.25, mix(3.8, 3.1, k), c + .42, 1.15, 0, 38);
    put(S1, t < K.stop ? 'yan' : 'savunma', c, 0, 0);
    const kk = lin(t, at(130.8), K.stop);
    put(G[1], 'saldiri', t < K.stop ? mix(c + 1.0, c + .78, kk) : c + .76 + jitter(t, .02), 0, -.05, { hop: .25 + jitter(t + 1, .02) });
    return { coc: 4 };
  });
  impact('orman', [c + .45, 1.35, .05], K.stop, { sh: .55, fl: .4, ring: .8, dust: 0, spark: 16 });
  shot(at(133.2), 'orman', 'night', (t, u, d) => {
    cam(c + 1.0, 1.3, 5.7, c + 1.0, 1.15, 0, 42);
    const hit = t >= K.hurl - .15;
    put(S1, hit ? 'darbe' : 'savunma', c, 0, 0, { flip: hit, lean: t > K.ground - .35 ? 10 * Math.exp(-(t - K.ground + .35) * 3) : 0 });
    let x, hop, lean;
    if (t < K.ground - .3) { const k = ramp(t, at(133.4), at(134.4)); x = mix(c + .76, c + .3, k); hop = mix(.25, 1.45, k) + jitter(t, .02); lean = -35 * k; }
    else if (t < K.ground) { const k = lin(t, K.ground - .3, K.ground) ** 2; x = mix(c + .3, c + 2.0, k); hop = mix(1.45, 0, k); lean = mix(-35, 88, k); }
    else { x = c + 2.0; hop = 0; lean = 88; }
    put(G[1], t < K.ground ? 'saldiri' : 'yan', x, t < K.ground ? 0 : .3, -.05, { hop, lean, flip: t >= K.ground, squash: t > K.ground ? 1 + .15 * Math.exp(-(t - K.ground) * 10) : 1 });
    return { coc: 2, blur: t > K.ground - .3 && t < K.ground + .05 ? 5 : 0 };
  });
  impact('orman', [c + 2.0, .3, 0], K.ground, { sh: 1.0, fl: .3, ring: 1.6, dust: 1.6, blood: 10, dir: [.4, -1] });
  const dead = (g, x, z = 0, lean = 88, flip = false) => put(g, 'yan', x, .3, z, { lean, flip });
  K.retreat = at(137.1); K.charged = at(138.8); K.grab = at(140.3); K.slam = at(141.1);
  const gx = (i, t) => {                                                       // the three running away (x from c)
    const from = [3.6, 4.3, 5.0][i], to = [5.0, 6.6, 8.6][i], end = [K.grab, at(142.8), at(146.7)][i];
    return c + mix(from, to, lin(t, K.retreat, end));
  };
  const runners = (t, which = [0, 1, 2]) => which.forEach(i => {
    const g = [G[0], G[2], G[3]][i], moving = t > K.retreat;
    put(g, 'yan', gx(i, t), 0, [-.7, .5, -1.3][i], { flip: !moving, hop: moving ? walkHop(t + i * .1, .22, .07) : 0, lean: moving ? 6 : 8 });
  });
  shot(at(136.3), 'orman', 'night', (t, u, d) => {
    cam(c + 2.6, 1.6, 7.5, c + 2.6, 1.0, -.3, 42);
    put(S1, 'on', c, 0, 0); dead(G[1], c + 2.0); runners(t); return { coc: 1.5 };
  });
  shot(at(138.1), 'orman', 'night', (t, u, d) => {
    const k = ramp(t, K.charged, K.charged + .75), cx = mix(c + 1.6, c + 4.4, k);
    cam(cx, 1.4, 6.6, cx + .4, 1.0, -.2, 42);
    if (t < K.charged) put(S1, 'kukreme', c, 0, 0, { squash: 1 + .02 * Math.sin(t * 30) });
    else put(S1, 'vahsi_hucum', mix(c, c + 4.3, lin(t, K.charged, K.charged + .7)), 0, 0, { flip: true, hop: arc(t, K.charged, K.charged + .7, .45) });
    dead(G[1], c + 2.0); runners(t); return { coc: 2, blur: t > K.charged && t < K.charged + .7 ? 5 : 0 };
  });
  impact('orman', [c + 4.3, .1, 0], K.charged + .7, { sh: .5, fl: 0, ring: 0, dust: 1.2 });
  shot(at(140.2), 'orman', 'night', (t, u, d) => {
    cam(c + 4.8, 1.25, 5.1, c + 4.8, 1.05, 0, 40);
    put(S1, 'darbe', c + 4.3, 0, 0, { flip: true, lean: t > K.slam - .2 ? 12 * Math.exp(-(t - K.slam + .2) * 4) : 0 });
    let x, hop, lean;
    if (t < K.grab) { x = gx(0, t); hop = walkHop(t, .22, .07); lean = 6; }
    else if (t < K.slam - .15) { const k = ramp(t, K.grab, K.slam - .3); x = mix(c + 5.0, c + 4.7, k); hop = mix(.15, 1.35, k); lean = -40 * k; }
    else if (t < K.slam) { const k = lin(t, K.slam - .15, K.slam); x = mix(c + 4.7, c + 5.3, k); hop = mix(1.35, 0, k * k); lean = mix(-40, 88, k); }
    else { x = c + 5.3; hop = 0; lean = 88; }
    put(G[0], 'yan', x, t < K.slam ? 0 : .3, -.1, { hop, lean });
    runners(t, [1, 2]); return { coc: 2.5, blur: t > K.slam - .15 && t < K.slam + .05 ? 5 : 0 };
  });
  impact('orman', [c + 5.3, .3, 0], K.slam, { sh: 1.0, fl: .3, ring: 1.6, dust: 1.6, blood: 10, dir: [.3, -1] });
  K.dodge = at(143.5); K.struck = at(144.6);
  shot(at(142.8), 'orman', 'night', (t, u, d) => {
    cam(c + 4.6, 1.25, 5.1, c + 4.6, 1.0, 0, 40);
    const dk = ramp(t, K.dodge, K.dodge + .3);
    put(S1, 'yan', mix(c + 4.3, c + 3.7, dk), 0, 0, { lean: -14 * Math.sin(Math.PI * dk) + (dk >= 1 ? -4 : 0), hop: arc(t, K.dodge, K.dodge + .3, .25) });
    const lk = lin(t, at(143.2), K.dodge + .4);
    put(G[2], 'saldiri', mix(c + 6.6, c + 4.6, sm(lk)), 0, .1, { hop: arc(t, at(143.2), K.dodge + .4, .5) });
    dead(G[0], c + 5.3, -.1); return { coc: 2.5, blur: lk > 0 && lk < 1 ? 4 : 0 };
  });
  slash('orman', [c + 4.25, 1.1, .1], K.dodge + .3, .5, -2.6, -.4, 'white', .7);
  shot(at(144.6), 'orman', 'night', (t, u, d) => {
    cam(c + 5.3, 1.3, 5.8, c + 5.5, 1.0, 0, 42);
    put(S1, 'darbe', mix(c + 3.7, c + 4.1, ramp(t, K.struck - .1, K.struck + .05)), 0, 0, { flip: true, lean: 10 * Math.exp(-Math.max(0, t - K.struck) * 3) });
    const fk = lin(t, K.struck + .05, K.struck + .7);
    let x = mix(c + 4.6, c + 7.2, sm(fk)), hop = arc(t, K.struck + .05, K.struck + .7, 1.0), lean = 88 * fk;
    if (t > K.struck + .7) { x = mix(c + 7.2, c + 7.8, ramp(t, K.struck + .7, K.struck + 1.1)); hop = 0; lean = 88; }
    put(G[2], t < K.struck + .7 ? 'saldiri' : 'yan', x, t < K.struck + .7 ? 0 : .3, .1, { hop, lean, flip: t >= K.struck + .7 });
    dead(G[0], c + 5.3, -.1); runners(t, [2]); return { coc: 2, blur: fk > 0 && fk < 1 ? 5 : 0 };
  });
  slash('orman', [c + 4.6, 1.05, .15], K.struck + .02, .55, -2.9, -.2, 'red', 1.3);
  impact('orman', [c + 4.6, 1.0, .15], K.struck + .05, { sh: .9, fl: .4, flc: [255, 80, 60], ring: 1.2, dust: 0, spark: 18, blood: 16, dir: [1, -.3] });
  impact('orman', [c + 7.2, .3, .1], K.struck + .7, { sh: .45, fl: 0, ring: 0, dust: 1.4 });
  K.but = at(148.5); K.caught = at(149.2); K.esc = at(150.3);
  shot(at(146.7), 'orman', 'night', (t, u, d) => {
    cam(c + 7.6, 1.5, 7.6, c + 7.8, 1.0, -.3, 42);
    const lk = lin(t, K.but + .05, K.caught);
    if (t < K.but) put(S1, 'on', c + 4.1, 0, 0);
    else put(S1, 'vahsi_hucum', mix(c + 4.1, c + 10.9, sm(lk)), 0, 0, { flip: true, hop: arc(t, K.but + .05, K.caught, .9) });
    put(G[3], 'yan', mix(c + 8.6, c + 11.4, lin(t, at(146.7), K.caught)), 0, -.2, { hop: walkHop(t, .2, .08), lean: 7 });
    dead(G[0], c + 5.3, -.1); dead(G[2], c + 7.8, .1, 88, true); return { coc: 1.5, blur: lk > 0 && lk < 1 ? 5 : 0 };
  });
  shot(at(149.2), 'orman', 'night', (t, u, d) => {
    cam(c + 11.1, 1.25, 5.0, c + 11.2, 1.0, 0, 40);
    put(S1, 'darbe', c + 10.9, 0, 0, { flip: true, lean: 10 * Math.exp(-(t - K.caught) * 3) + 12 * (t > K.esc - .2 ? Math.exp(-(t - K.esc + .2) * 4) : 0) });
    const k = lin(t, K.caught, K.caught + .35);
    if (t < K.caught + .35) put(G[3], 'yan', mix(c + 11.4, c + 11.8, k), 0, -.2, { hop: arc(t, K.caught, K.caught + .35, .45), lean: 88 * k });
    else dead(G[3], c + 11.8, -.2);
    return { coc: 2.5, blur: k > 0 && k < 1 ? 4 : 0 };
  });
  impact('orman', [c + 11.4, 1.0, 0], K.caught, { sh: .9, fl: .35, flc: [255, 90, 70], ring: 1.2, dust: 0, spark: 14, blood: 12, dir: [1, -.5] });
  impact('orman', [c + 11.8, .3, -.2], K.caught + .35, { sh: .4, fl: 0, ring: 0, dust: 1.2 });
  impact('orman', [c + 11.8, .3, -.2], K.esc, { sh: .6, fl: .2, ring: 1, dust: 1.2, blood: 8 });
  const bodies = () => { dead(G[1], c + 2.0); dead(G[0], c + 5.3, -.1); dead(G[2], c + 7.8, .1, 88, true); dead(G[3], c + 11.8, -.2); };
  shot(at(151.0), 'orman', 'night', (t, u, d) => {
    camK(u / d, [c + 7, 2.1, 10, c + 7.2, .8, -1], [c + 7, 2.0, 9.0, c + 7.3, .8, -1], 40);
    put(S1, 'on', c + 10.9, 0, 0, { squash: 1 + .015 * Math.sin(t * 4) }); bodies(); return { coc: 0 };
  });
  K.back = at(155.2); K.orig = at(157.2);
  shot(at(154.3), 'orman', 'night', (t, u, d) => {
    camK(u / d, [c + 10.9, 1.3, 4.7, c + 10.9, 1.05, 0], [c + 10.9, 1.25, 4.1, c + 10.9, 1.0, 0], 40);
    const duty = 1 - lin(t, K.back, K.orig), n = Math.floor(t * 30);
    if (t < K.back || (t < K.orig && hash(n, 9) < duty)) put(S1, 'on', c + 10.9, 0, 0, { squash: 1 + .015 * Math.sin(t * 4) });
    else put(A, 'on_yara', c + 10.9, 0, 0, { squash: 1 + .02 * Math.sin(t * 5) });
    dead(G[3], c + 11.8, -.2); return { coc: 2.5 };
  });
  shot(at(159.5), 'orman', 'night', (t, u) => { bust(C.ah, 'yorgun', c + 10.9, 1.22, 0, { off: -.13, push: .1, u: u / 1.6, squash: 1 + .022 * Math.sin(t * 8) }); return { coc: 9 }; });
  shot(at(161.1), 'orman', 'night', (t, u) => { bust(C.ah, 'sasirmis', c + 10.9, 1.22, 0, { off: .13, push: .1, u: u / 2.3 }); return { coc: 9 }; });
  shot(at(163.4), 'orman', 'night', (t, u, d) => {
    const k = ramp(t, at(163.4) + .2, at(164.4));
    cam(c + 10.9, mix(1.45, .82, k), mix(1.6, 1.3, k), c + 10.9, mix(1.35, .63, k), 0, 40);
    put(A, 'on_kan', c + 10.9, 0, 0, { squash: 1 + .012 * Math.sin(t * 6) }); return { coc: 4 };
  });
  shot(at(166.8), 'orman', 'night', (t, u, d) => {
    const ax = mix(c + 12.6, c + 15.4, lin(t, at(166.8), at(170.2)));
    cam(ax - 1.4, 1.6, 7.2, ax + .5, 1.1, 0, 40);
    put(A, 'yolculuk', ax, 0, .2, { hop: walkHop(t, .6, .03) }); return { coc: 1.5 };
  });

  // ---------------------------------------------------------------- HOME (night)
  shot(at(170.2), 'koy', 'night', (t, u, d) => {
    cam(-1.5, 1.7, 10, -3.6, 1.3, -3, 40);
    put(A, 'yolculuk', mix(2.4, -4.6, lin(t, at(170.2), at(171.7) + .3)), 0, -.6, { flip: true, hop: walkHop(t, .6, .03) }); return { coc: 1 };
  });
  K.door = at(171.9);
  shot(at(171.7), 'ev', 'night', (t, u, d) => {
    cam(.2, 1.55, 4.8, -.7, 1.1, -2, 42);
    SETS.ev.at.door.rotation.y = -1.45 * ramp(t, K.door, K.door + .7);
    put(A, 'on', -2.2, 0, mix(-2.97, -2.35, ramp(t, K.door + .4, K.door + 1.4)), { hop: walkHop(t) * (t > K.door + .4 && t < K.door + 1.4 ? 1 : 0) });
    dar(t); return { coc: 1.5 };
  });
  shot(at(174.6), 'ev', 'night', (t, u) => { bust(C.dh, 'bas_endiseli', 1.05, .86, -1.75, { off: -.12, push: .12, u: u / 3.4 }); return { coc: 9 }; });
  shot(at(178.0), 'ev', 'night', (t, u, d) => {
    camK(u / d, [-.7, 1.4, 3.3, -1.3, 1.05, -.8], [-.8, 1.38, 2.9, -1.3, 1.05, -.8], 40);
    put(A, 'bag_darius', -1.65, 0, -.6); return { coc: 4 };
  });
  shot(at(180.4), 'ev', 'night', (t, u) => { bust(C.ah, t < at(183.7) ? 'dogal' : 'kararli', -1.65, 1.22, -.6, { off: .13, push: .12, u: u / 5.2 }); return { coc: 9 }; });
  K.hand = at(185.7);
  shot(at(185.6), 'ev', 'night', (t, u, d) => {
    camK(u / d, [.5, 1.35, 3.1, .6, .95, -1.2], [.5, 1.32, 2.8, .6, .95, -1.2], 40);
    put(A, 'yan', .1, 0, -.7, { flip: true, lean: 3 * ramp(t, K.hand, K.hand + .4) });
    dar(t);
    const k = ramp(t, K.hand + .1, K.hand + 1.0); P.bottle.visible = true;
    P.bottle.position.set(mix(.32, .82, k), mix(.78, .72, k) + Math.sin(Math.PI * k) * .08, mix(-.62, -1.45, k)); return { coc: 3 };
  });
  shot(at(188.3), 'ev', 'night', (t, u, d) => {
    camK(u / d, [1.5, 1.2, 3.1, 1.6, .75, -1.8], [1.5, 1.16, 2.7, 1.6, .75, -1.8], 42);
    put(C.d, 'ates_basinda', 2.55, 0, -1.7, { squash: 1 + .008 * Math.sin(t * 2.2) });
    const sit = t >= at(189.9);
    put(A, sit ? 'dinlenme' : 'yan', sit ? .78 : .5, 0, -1.8, { flip: !sit }); return { coc: 3 };
  });
  shot(at(191.7), 'ev', 'night', (t, u) => { bust(C.dh, t < at(194.4) ? 'bas_sefkatli' : 'bas_bilge', 2.55, .7, -1.7, { off: -.12, push: .12, u: u / 4.9 }); return { coc: 9 }; });
  shot(at(196.6), 'ev', 'night', (t, u, d) => {
    camK(u / d, [-1.75, 1.35, .95, -3.3, .78, .95], [-2.0, 1.2, .9, -3.3, .76, .9], 46);
    put(A, 'on', -3.05, .78, 1.75, { lean: 90 }); return { coc: 3, dim: true };
  });
  // memories: the shard, the change, the voice
  shot(at(200.5), 'maden', 'in', (t, u, d) => {
    cur.light = mineLamp; cur.isDir = false; cur.g = 'ani'; cur.tint = CT.ani;
    cam(mix(13.95, 14.02, u / d), .33, mix(.55, .3, u / d), 14.22, .14, -.25, 28);
    put(A, 'avlanma', 14.0, 0, -.3); return { coc: 11 };
  });
  shot(at(202.7), 'orman', 'night', (t, u, d) => {
    cur.g = 'ani'; cur.tint = CT.ani;
    cam(-3.0, .45, mix(4.0, 3.5, u / d), -3.0, 1.35, 0, 44);
    put(S1, 'kukreme', -3.0, 0, 0, { squash: 1 + .025 * Math.sin(t * 30) }); return { coc: 2 };
  });
  shot(at(204.6), 'orman', 'night', (t, u) => { cur.g = 'ani'; cur.tint = CT.ani; bust(C.s1h, 'ilk_uyanis', -3.0, 1.5, 0, { push: .2, u: u / 1.5 }); return { coc: 9 }; });
  for (const m of [at(200.5), at(202.7), at(204.6), at(206.1)]) flash(m, .6, .1, [255, 200, 190]);
  shot(at(206.1), 'ev', 'night', (t, u, d) => {
    camK(u / d, [-1.85, 1.3, .95, -3.3, .78, .9], [-2.1, 1.2, .9, -3.3, .76, .88], 42);
    put(A, 'on', -3.05, .78, 1.75, { lean: 90 }); return { coc: 6, dim: true };
  });
  K.power = at(211.6);
  const candleW = V(OX.ev - .35, 1.02, -1.24);
  shot(at(208.1), 'ev', 'night', (t, u, d) => {
    camK(u / d, [-.25, 1.3, 2.7, -.3, 1.5, -2.4], [-.28, 1.42, 1.9, -.3, 1.55, -2.4], 42);
    put(A, 'on', -.3, 0, -2.35, { squash: 1 + .01 * Math.sin(t * 3) });
    A.castFrom(candleW, false); A.caster.visible = t < K.power;
    if (t >= K.power) { put(C.s6sh, 'on', -.3, 0, -2.35); C.s6sh.mesh.visible = false; C.s6sh.shadow.visible = false; C.s6sh.castFrom(candleW, false); }
    return { coc: 2.5, dim: true, candle: true, chest: ramp(t, at(209.8), at(211.0)) };
  });
  flash(K.power, .25, .08, [255, 120, 90]);
  BLACK.push([DUR - 1.9, DUR - .5, DUR + 1, DUR + 2]);
}

// ================================================================ SOUND CUES (mix.py)
function buildCues() {
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, w] of [['hook', 0], ['home', 4.4], ['mine', 22.4], ['shard', 31.9], ['pain', 59.2], ['wake', 66.3], ['road', 80.7], ['threat', 87.3],
    ['change', 107.6], ['fight', 129.1], ['silence', 151.0], ['return', 166.8], ['house', 171.7], ['night', 196.6], ['end', 208.1]]) cue(w ? at(w) : 0, 'section', { name: n });
  for (const f of FX) {
    if (f.k === 'ring' && f.r >= 1.4) cue(f.t, 'boom', { g: Math.min(1, f.r / 3) });
    else if (f.k === 'spark' && f.set === 'maden') cue(f.t, 'pick');
    else if (f.k === 'spark') cue(f.t, 'hit');
    else if (f.k === 'slash') cue(f.t - .05, 'slash');
    else if (f.k === 'dust' && f.s >= 1.2) cue(f.t, 'thud');
  }
  for (const s of SHOTS) if (s.set === 'orman' && s.t > 128 && s.t < 151) cue(s.t - .1, 'whoosh', { g: .4 });
  cue(at(32.5), 'shimmer', { dur: 2.5 }); cue(at(47.2), 'shimmer', { dur: 2.2 }); cue(at(56.1), 'sink');
  cue(at(88.1), 'growl', { dur: 2.0 }); cue(at(88.1), 'rustle', { dur: 2.6 }); cue(at(91.0), 'growl', { dur: 2.4 }); cue(at(92.5), 'growl', { dur: 1.3, g: 1.2 });
  cue(at(97.7), 'growl', { dur: .8 }); cue(at(116.6), 'roar', { dur: 1.8 }); cue(at(203.0), 'roar', { dur: 1.2, g: .5 });
  cue(at(109.4), 'rumble', { dur: at(116.6) - at(109.4) }); cue(at(125.0), 'echo', { dur: 1.75 }); cue(at(171.9), 'door');
  for (const [a, b, s] of HEART) cue(a, 'heart', { dur: b - a, g: s });
  cue(K.became - .05, 'boom', { g: 1 });
}

// ================================================================ FRAME
function useSet(set, mood, scene) {
  const grp = set === 'giris' ? 'maden' : set;
  for (const k in SETS) SETS[k].g.visible = k === grp;
  const key = set + '/' + mood;
  if (key !== cur.key) {
    cur.key = key;
    const env = set === 'maden' ? SETS.maden.inside : set === 'giris' ? SETS.maden.outside : SETS[set].mood(mood);
    scene.background = env.bg; scene.fog = env.fog;
  }
  cur.set = set; cur.ox = OX[set]; cur.g = KEY[key]; cur.tint = CT[cur.g];
  cur.light = set === 'koy' ? SUN : set === 'orman' ? V(22, -40, -12) : set === 'giris' ? V(20, -10, -24) : set === 'ev' ? V(OX.ev + 1.7, .9, -1.6) : V(413, 1.95, -.8);
  cur.isDir = set === 'koy' || set === 'orman' || set === 'giris';
}
export function frame(t, ctx) {
  TT = t; CAM = ctx.cam;
  let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1].t <= t) i++;
  const S = SHOTS[i], d = (SHOTS[i + 1]?.t ?? DUR) - S.t, u = t - S.t;
  for (const k of cards) k.hide();
  P.pick.visible = false; P.bottle.visible = false; P.shard.visible = false; P.shardGlow.material.opacity = 0;
  P.chest.material.opacity = 0; P.eyes.forEach(e => e.material.opacity = 0); P.candleL.visible = false; P.candle.visible = false;
  SETS.ev.at.door.rotation.y = 0; C.a.caster.visible = true;
  useSet(S.set, S.mood, ctx.scene);
  // the forest: bushes shake while the goblins growl
  if (S.set === 'orman') {
    const sh = lin(t, at(88.0), at(88.4)) * (1 - lin(t, at(92.4), at(93.0)));
    P.bushes.forEach((b, k) => { const x = b.position.x; b.rotation.z = x > 1 && x < 6.5 ? Math.sin(t * 38 + k * 2) * .07 * sh : 0; });
  }
  const o = S.f(t, u, d) || {};
  if (S.set === 'orman') {                                       // hide front trees between the camera and what it looks at
    const cz = CAM.position.z, lk = cur.look, cx = CAM.position.x - cur.ox;
    for (const m of P.front) { const z = m.position.z, kz = (z - lk[2]) / Math.max(.01, cz - lk[2]), xl = mix(lk[0], cx, kz);
      m.visible = !(z < cz + .5 && kz > 0 && Math.abs(m.position.x - xl) < 2.2); }
  }
  // the mine's props through time: stones pulled from the niche, the glimmer, the shard, the dropped pick
  if (S.set === 'maden') {
    const md = SETS.maden.at, t0 = K.clear, mem = t > 190;
    md.stones.forEach((s, k) => { const dt = Math.max(0, t - (t0 + k * .2)), dh = Math.min(dt, .45);
      s.position.copy(s.userData.home).addScaledVector(s.userData.v, dh * 1.4);
      s.position.y = Math.max(.04, s.userData.home.y + s.userData.v.y * dh * 1.4 - 4.9 * dh * dh); });
    const glim = ramp(t, at(32.2), at(33.4)) * (t < at(46.0) ? 1 : 0) * (.8 + .2 * Math.sin(t * 5));
    md.glim.material.opacity = mem ? 0 : glim; md.redLight.intensity = mem ? 1.5 : glim * 2.5;
    let sp = null, lines = 0, gl = 0, sc = 1;
    if (mem) { sp = [14.22, .14, -.25]; lines = 1; gl = .8; }
    else if (t < at(46.0)) { sp = [14.34, .23, -.5]; gl = glim * .6; }
    else if (t < at(49.9)) { const k = ramp(t, at(46.0), at(46.4)); sp = mixV([14.34, .23, -.5], [14.22, .14, -.25], k); lines = ramp(t, K.lines, K.lines + 1.0); gl = .2 + lines * .7; }
    else if (t < K.sank + .22) {
      const k = ramp(t, K.slip, K.chest), shk = t > at(55) ? Math.sin(t * 40) * .006 : 0, s = ramp(t, K.sank, K.sank + .2);
      sp = mixV([14.18, .64, -.2], [13.9, 1.2, -.18], k); sp[0] += shk + Math.sin(t * 3) * .01 * k; sp[1] += Math.sin(t * 2.5) * .015 * k;
      sp[2] -= s * .14; lines = 1; gl = 1 - s * .5; sc = 1 - s;
    }
    if (sp) { P.shard.visible = sc > .01; P.shard.position.set(...sp); P.shard.scale.setScalar(sc);
      P.shard.rotation.set(.3, t * (t > at(46.4) ? .9 : 0) + .4, .2); P.shardM.emissiveIntensity = lines * (2.6 + .8 * Math.sin(t * 9));
      P.shardGlow.position.set(...sp); P.shardGlow.material.opacity = gl; P.shardGlow.scale.setScalar(.25 + gl * .35); }
    if (t > at(36.0) && !mem) { P.pick.visible = true; P.pick.position.set(13.15, 0, -1.25); P.pick.rotation.set(-.3, 0, .1); }
    if (t > at(35.4) && t < at(36.0)) { const k = ramp(t, at(35.5), at(36.0)); P.pick.visible = true;
      P.pick.position.set(mix(13.82, 13.15, k), mix(.86, 0, k), mix(-.28, -1.25, k)); P.pick.rotation.set(-.3 * k, 0, mix(-1.0, .1, k)); }
    if (t > at(55) && t < at(62.7)) {                                          // the shard's light in his chest
      const s = ramp(t, K.sank, K.sank + .1) * (1 - .7 * ramp(t, K.sank + .3, at(58)));
      P.chest.position.set(OX.maden + 13.9, 1.2, -.12); P.chest.material.opacity = s * (.8 + .2 * Math.sin(t * 8)); P.chest.scale.setScalar(.35 + s * .5);
    }
  }
  // the first change: the red light in his chest, the dark smoke
  P.darkOn = () => 0;
  if (S.set === 'orman' && t > at(109.0) && t < at(121.6)) {
    P.tx.set(OX.orman - 3.05, 0, .05); const k = ramp(t, at(109.4), at(112.2)) * (1 - ramp(t, at(119), at(121.6)) * .6);
    P.darkOn = () => k;
    if (t < K.tr) { P.chest.position.set(OX.orman - 3.05, .72, .12); P.chest.material.opacity = k * (.6 + .4 * Math.abs(Math.sin(t * 6))); P.chest.scale.setScalar(.4 + k * .5); }
  }
  if (S.set === 'orman' && t > at(154.3) && t < at(158.5)) { P.tx.set(OX.orman + 7.9, 0, .05); const k = 1 - ramp(t, at(155.2), at(158.5)); P.darkOn = () => k * .8; }
  if (o.eyes) P.eyes.forEach((e, k) => { e.position.set(OX.orman - 3.0 + (k ? .085 : -.085), 1.735, .06); e.material.opacity = o.eyes * (.85 + .15 * Math.sin(t * 7)); e.scale.setScalar(.09); });
  // the house at night: the fire low; the candle for the last shot; the light in his chest
  if (S.set === 'ev') {
    const fl = SETS.ev.fireLight; SETS.ev.frame(t);
    fl.intensity = o.candle ? 1.8 : o.dim ? 3.2 : cur.g === 'evnight' ? 8 : 5;
    if (o.candle) { P.candle.visible = true; P.candleL.visible = true; const f = 1 + Math.sin(t * 23) * .06 + Math.sin(t * 37) * .04 + (Math.abs(t - K.power) < .15 ? -.5 : 0);
      P.candleL.intensity = 7 * f; P.candleFl.scale.set(1, f, 1); }
    if (o.chest) { P.chest.position.set(OX.ev - .3, 1.2, -2.25); P.chest.material.opacity = o.chest * (.55 + .25 * Math.sin(t * 4)); P.chest.scale.setScalar(.45); }
  } else for (const s of Object.values(SETS)) if (s.g.visible) s.frame(t);
  P.embers.update(t); P.dark.update(t); P.motes.update(t);
  const g = GR[cur.g];
  return { focus: o.focus ?? cur.dist, coc: o.coc ?? 2, ...g, ...(o.vignette ? { vignette: o.vignette } : {}), ...(o.sat ? { sat: o.sat } : {}), blur: o.blur || 0, ink: .7 };
}

// ================================================================ 2D EFFECTS
export function underlay(g, t, ctx) {
  const { W, H } = ctx, s = H / 1080, pxm = d => H / (2 * d * Math.tan(CAM.fov * Math.PI / 360));
  g.save();
  for (const f of FX) {
    const dt = t - f.t; if (dt < 0 || dt > f.life) continue;
    if (f.k === 'flash') { const a = f.a * Math.exp(-dt / f.d); g.fillStyle = `rgba(${f.c[0]},${f.c[1]},${f.c[2]},${a})`; g.fillRect(0, 0, W, H); continue; }
    if (f.set !== cur.set) continue;
    const p = proj(f.p); if (!p) continue;
    const X = p[0] * W, Y = p[1] * H, m = pxm(p[2]), k = dt / f.life;
    if (f.k === 'ring') {
      g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(255,150,110,${(1 - k) * .55})`; g.lineWidth = 10 * s * (1 - k);
      g.beginPath(); g.ellipse(X, Y, m * f.r * (.2 + k), m * f.r * (.2 + k) * .45, 0, 0, 6.29); g.stroke(); g.globalCompositeOperation = 'source-over';
    } else if (f.k === 'dust') {
      for (let i = 0; i < 14; i++) { const a = (hash(i, f.t) - .5) * Math.PI, r = m * f.s * (.15 + .6 * Math.sqrt(k)) * (.5 + hash(i, 2));
        const x = X + Math.sin(a) * r * 1.6, y = Y - Math.abs(Math.cos(a)) * r * .5 - k * m * .25, rr = m * f.s * (.1 + .25 * k) * (.6 + hash(i, 3));
        const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(120,108,96,${.35 * (1 - k)})`); gr.addColorStop(1, 'rgba(120,108,96,0)');
        g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    } else if (f.k === 'spark') {
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (let i = 0; i < f.n; i++) { const a = hash(i, f.t * 3) * 6.28, l0 = m * (.05 + k * .5) * (.5 + hash(i, 4)), l1 = l0 + m * .08 * (1 - k);
        g.strokeStyle = `rgba(255,${190 + 60 * hash(i, 5) | 0},120,${1 - k})`; g.lineWidth = 3 * s;
        g.beginPath(); g.moveTo(X + Math.cos(a) * l0, Y + Math.sin(a) * l0 + k * k * m * .3); g.lineTo(X + Math.cos(a) * l1, Y + Math.sin(a) * l1 + k * k * m * .3); g.stroke(); }
      g.globalCompositeOperation = 'source-over';
    } else if (f.k === 'blood') {
      for (let i = 0; i < f.n; i++) { const sp = (.6 + hash(i, 6)) * m * 1.6, a = Math.atan2(f.dir[1], f.dir[0]) + (hash(i, 7) - .5) * 1.4;
        const x = X + Math.cos(a) * sp * dt, y = Y + Math.sin(a) * sp * dt + 4.9 * m * dt * dt, r = (2 + 4 * hash(i, 8)) * s * (1 - k * .5);
        g.fillStyle = `rgba(${120 + 40 * hash(i, 9) | 0},8,10,${1 - k * k})`; g.beginPath(); g.ellipse(x, y, r, r * 1.3, a, 0, 6.29); g.fill(); }
    } else if (f.k === 'slash') {
      const grow = Math.min(1, k / .35), fade = 1 - Math.max(0, (k - .35) / .65), R = m * f.r, a1 = mix(f.a0, f.a1, grow);
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      const col = f.c === 'red' ? [255, 60, 40] : [230, 240, 255];
      for (const [w, al] of [[22, .25], [9, .6], [3.5, 1]]) {
        g.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},${al * fade})`; g.lineWidth = w * s * f.w;
        g.beginPath(); g.arc(X, Y, R, f.a0, a1); g.stroke(); }
      g.globalCompositeOperation = 'source-over';
    }
  }
  // the heartbeat: a red pulse at the edges
  for (const [a, b, st] of HEART) {
    if (t < a || t > b) continue;
    const ph = (t - a) % .86, p = Math.exp(-ph * 9) + (ph > .2 ? .6 * Math.exp(-Math.abs(ph - .24) * 12) : 0), e = ramp(t, a, a + .3) * (1 - ramp(t, b - .3, b));
    const gr = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .62); gr.addColorStop(0, 'rgba(160,0,0,0)'); gr.addColorStop(1, `rgba(150,0,0,${st * p * e})`);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  // memories: dark red edges and a faint flicker
  if (t > at(200.5) && t < at(206.1)) {
    const gr = g.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, W * .6); gr.addColorStop(0, 'rgba(40,0,0,0)'); gr.addColorStop(1, 'rgba(30,0,0,.75)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = `rgba(0,0,0,${.12 * hash(Math.floor(t * 30), 11)})`; g.fillRect(0, 0, W, H);
  }
  // the title over the village
  { const a = ramp(t, at(4.4) + .3, at(4.4) + 1.0) * (1 - ramp(t, at(6.7) - .5, at(6.7))); if (a > 0) {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 18 * s;
    g.fillStyle = `rgba(255,244,228,${a})`; g.font = `700 ${120 * s}px "Cinzel", "Trajan Pro", "Times New Roman", serif`;
    g.letterSpacing = `${18 * s}px`; g.fillText('ARKHAIN', W / 2, H * .36);
    g.font = `600 ${38 * s}px "Times New Roman", serif`; g.letterSpacing = `${10 * s}px`; g.fillText('PART  I', W / 2, H * .47); g.letterSpacing = '0px'; g.shadowBlur = 0; } }
  // black: the collapse, the eyes opening, the end
  for (const [a, b, c, d] of BLACK) {
    const k = t < a || t > d ? 0 : t < b ? ramp(t, a, b) : t < c ? 1 : 1 - ramp(t, c, d);
    if (k > 0) { g.fillStyle = `rgba(0,0,0,${k})`; g.fillRect(0, 0, W, H); }
  }
  const e0 = K.eyes; if (t > e0 - .1 && t < e0 + 1.6) {                         // eyelids: open, close once, open
    const o = t < e0 + .45 ? ramp(t, e0, e0 + .45) * .45 : t < e0 + .75 ? mix(.45, .1, ramp(t, e0 + .45, e0 + .7)) : mix(.1, 1, ramp(t, e0 + .75, e0 + 1.5));
    const h = (H / 2 + 40 * s) * (1 - o), soft = 60 * s;
    for (const top of [true, false]) {
      const gr = g.createLinearGradient(0, top ? 0 : H, 0, top ? h + soft : H - h - soft);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(h / (h + soft), 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, top ? 0 : H - h - soft, W, h + soft);
    }
  }
  g.restore();
}
