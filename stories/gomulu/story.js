// Gömülü (Buried) — an English horror short in the egg-head style. Fiction, the user's own script.
// A man declared dead wakes in his sealed coffin; someone digs, whispers "You're not supposed to wake up yet", stops;
// three knocks come from BENEATH him; he digs through the floor and finds another coffin with his name on it and a
// recording of his own voice: "don't let them bury you twice". It loops: the last line is the first.
// Sets: CEMETERY (x≈0) is a diorama: the graveyard on top, a cut face of the earth below (z = 0) that shows the
//   coffin (and the one under it) like a cross-section · HOSPITAL (x≈200, "3 DAYS EARLIER").
// Every cue is pinned to a word of voice/words.json (W('word', n) = start of the n-th match).
// Light, per set (one key you can see, warm against cool, real cast shadows):
//   cemetery  the moon (cool spot from the front, shadows) against two warm lanterns on posts and the digger's lantern;
//             underground: his phone on his chest (cold white) against the warm wood
//   hospital  the surgical lamp over the bed (warm spot, shadows) against mint tiles and the monitor's glow
import * as THREE from 'three';
import { stoneTex, woodTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D } from '/engine/src/vista.js';
import { Toon, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow, addBlend } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';

export const NAME = 'gomulu';
export const FPS = 30;
export let DUR = 66;
export const CUES = [];

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const hash = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const PLUMC = '#2a1a2c';
let W, groups;
let cast = {}, sets = {}, smokes = {}, dyn = {};

function wordTimes(words) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const f = (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w + ' #' + n); };
  f.end = (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.end; throw new Error('word not found: ' + w); };
  return f;
}
function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (/Box|Cylinder|Extrude|Lathe|Torus|Sphere/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
function keySpot(color, intensity, pos, target, angle, { size = 2048, near = 1, far = 60, penumbra = .35, decay = 0 } = {}) {
  const l = new THREE.SpotLight(color, intensity, 0, angle, penumbra, decay);
  l.position.set(...pos); l.target.position.set(...target); l.castShadow = true;
  l.shadow.mapSize.set(size, size); l.shadow.camera.near = near; l.shadow.camera.far = far; l.shadow.bias = -.0006; l.shadow.normalBias = .03; l.shadow.radius = 3;
  return l;
}
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tx(c, rep = [1, 1]) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
const box = (w, h, d, m, x, y, z, g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const cyl = (r0, r1, h, m, x, y, z, g, seg = 32) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); g.add(b); return b; };
function screenCard(w, h, pw, draw, { add = false, gain = 1.3, layer = 0 } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), transparent: add, depthWrite: !add, side: THREE.DoubleSide });
  if (add) addBlend(m);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.layers.set(layer); mesh.userData.noShadow = true;
  let key = null;
  mesh.paint = (k, ...a) => { if (k === key) return; key = k; draw(g, c.width, c.height, ...a); t.needsUpdate = true; };
  return mesh;
}
const shapeOf = pts => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
const rectPath = (x0, y0, x1, y1) => { const p = new THREE.Path(); p.moveTo(x0, y0); p.lineTo(x0, y1); p.lineTo(x1, y1); p.lineTo(x1, y0); p.closePath(); return p; };

// ---------------------------------------------------------------- PAINTED TEXTURES
// the cut face of the earth: x -8..8, y -3.6..0 painted 2048 x 460 (8 cm = 1 px-ish x 10), layers, stones, roots, the
// grave shaft's loose fill. Light fills, thin dark-tint outlines.
const FX0 = -8, FX1 = 8, FY0 = -3.6;
function earthTex() {
  const Wd = 2560, Ht = Math.round(2560 * (-FY0) / (FX1 - FX0)), [c, g] = cv(Wd, Ht), R = rng(31);
  const X = x => (x - FX0) / (FX1 - FX0) * Wd, Y = y => -y / (-FY0) * Ht;
  const layers = [[0, '#5a7a5a'], [-.12, '#8a5e4a'], [-.75, '#a07658'], [-1.5, '#8a8aa8'], [-2.3, '#9a7a62'], [-3.0, '#7a7c9a'], [-3.6, '#7a7c9a']];
  for (let i = 0; i < layers.length - 1; i++) {
    const [y0, col] = layers[i], y1 = layers[i + 1][0];
    g.fillStyle = D(col); g.beginPath(); g.moveTo(0, Y(y0));
    for (let x = 0; x <= Wd; x += 40) g.lineTo(x, Y(y0) + (i ? Math.sin(x * .004 + i) * 10 : 0));
    g.lineTo(Wd, Y(y1) + 14); g.lineTo(0, Y(y1) + 14); g.closePath(); g.fill();
    g.strokeStyle = D(shade(col, .72)); g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= Wd; x += 40) { const yy = Y(y0) + (i ? Math.sin(x * .004 + i) * 10 : 0); x ? g.lineTo(x, yy) : g.moveTo(x, yy); } if (i) g.stroke();
    for (let k = 0; k < 220; k++) { g.globalAlpha = .18; g.fillStyle = D(shade(col, .85 + R() * .3)); g.beginPath(); g.ellipse(R() * Wd, Y(y0) + R() * (Y(y1) - Y(y0)), 6 + R() * 26, 3 + R() * 10, R() * 3, 0, 6.29); g.fill(); }
    g.globalAlpha = 1;
  }
  // grass lip on top
  g.fillStyle = D('#4f8a5a'); for (let x = 0; x < Wd; x += 7) { const h = 8 + R() * 16; g.fillRect(x, 0, 5, h); }
  // the grave shaft: loose darker fill with clods, from the surface to the coffin
  const sx0 = X(-1.08), sx1 = X(1.08);
  g.fillStyle = D('#6a4a3e'); g.fillRect(sx0, Y(-.05), sx1 - sx0, Y(-1.42) - Y(-.05));
  for (let k = 0; k < 160; k++) { g.fillStyle = D(R() < .5 ? '#7e5a48' : '#5a3e34'); g.beginPath(); g.ellipse(sx0 + R() * (sx1 - sx0), Y(-.1) + R() * (Y(-1.4) - Y(-.1)), 6 + R() * 16, 4 + R() * 10, R() * 3, 0, 6.29); g.fill(); }
  g.strokeStyle = D('#4a3028'); g.lineWidth = 4; g.strokeRect(sx0, Y(-.05), sx1 - sx0, Y(-1.42) - Y(-.05));
  // stones: pale blue-grey ovals with a thin outline
  for (let k = 0; k < 70; k++) {
    const x = R() * Wd, y = Y(-.3 - R() * 3.2); if (x > X(-1.3) && x < X(1.3) && y < Y(-2.75)) continue;
    const r = 8 + R() * 22; g.fillStyle = D(shade('#b8bcd8', .85 + R() * .25)); g.strokeStyle = D('#5a5c7a'); g.lineWidth = 3;
    g.beginPath(); g.ellipse(x, y, r * 1.4, r, R() * 3, 0, 6.29); g.fill(); g.stroke();
  }
  // roots from the grass
  g.strokeStyle = D('#c8a070'); g.lineCap = 'round';
  for (let k = 0; k < 26; k++) { let x = R() * Wd, y = Y(-.1); if (x > sx0 - 20 && x < sx1 + 20) continue; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) { x += (R() - .5) * 40; y += 12 + R() * 22; g.lineTo(x, y); } g.stroke(); }
  // a few old bones and a worm, far from the coffins
  g.fillStyle = D('#efe6d0'); g.strokeStyle = D('#7a6a5a'); g.lineWidth = 3;
  for (const [x, y, a] of [[-5.2, -2.6, .4], [4.6, -1.9, -.3], [6.1, -3.1, 1.2]]) { g.save(); g.translate(X(x), Y(y)); g.rotate(a); g.beginPath(); g.roundRect(-30, -5, 60, 10, 5); g.fill(); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 32, -5, 7, 0, 6.29); g.arc(s * 32, 5, 7, 0, 6.29); g.fill(); } g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.repeat.set(1 / (FX1 - FX0), 1 / -FY0); t.offset.set(-FX0 / (FX1 - FX0), 1);
  return t;
}
function liningTex() {   // tufted cream satin with buttons
  const [c, g] = cv(512, 256), R = rng(5);
  g.fillStyle = D('#e8dcc8'); g.fillRect(0, 0, 512, 256);
  g.strokeStyle = D('#c8b89a'); g.lineWidth = 3;
  for (let y = 0; y <= 256; y += 64) for (let x = (y / 64 % 2) * 32; x <= 512; x += 64) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 32, y + 32); g.moveTo(x, y); g.lineTo(x - 32, y + 32); g.stroke();
    g.fillStyle = D('#a89878'); g.beginPath(); g.arc(x, y, 5, 0, 6.29); g.fill();
  }
  for (let k = 0; k < 40; k++) { g.globalAlpha = .12; g.fillStyle = D('#ffffff'); g.beginPath(); g.ellipse(R() * 512, R() * 256, 30, 10, R() * 3, 0, 6.29); g.fill(); }
  g.globalAlpha = 1;
  return tx(c, [2, 1]);
}
// the back wall of his coffin, scratched (k 0..1) and stained red where his hands bled
function drawScratches(c, w, h, k, blood) {
  c.clearRect(0, 0, w, h);
  const R = rng(9), n = Math.round(26 * k);
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = w * (.12 + R() * .55), y = h * (.12 + R() * .3), len = h * (.25 + R() * .45), a = (R() - .5) * .5;
    for (let j = 0; j < 4; j++) {
      c.strokeStyle = D(i < n * blood ? '#b8323a' : '#5a3a2a', .9); c.lineWidth = i < n * blood ? 7 : 4;
      c.beginPath(); c.moveTo(x + j * 14, y); c.lineTo(x + j * 14 + Math.sin(a) * len, y + Math.cos(a) * len); c.stroke();
    }
  }
}
function skyTex() {
  const [c, g] = cv(1024, 1024), R = rng(9);
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, D('#0a0e34')); gr.addColorStop(.3, D('#1a2262')); gr.addColorStop(.44, D('#3e3e8a')); gr.addColorStop(.49, D('#a05a7a')); gr.addColorStop(.52, D('#2a2a56')); gr.addColorStop(1, D('#1a1838'));
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 600; i++) { g.globalAlpha = .3 + R() * .7; g.fillStyle = R() < .2 ? D('#ffe6c8') : D('#eef2ff'); g.beginPath(); g.arc(R() * 1024, R() * 450, .6 + R() * 1.4, 0, 6.29); g.fill(); }
  g.globalAlpha = 1; g.fillStyle = D('#161c46');
  for (let x = 0; x < 1024; x += 6) { const h = 10 + 18 * Math.abs(Math.sin(x * .025)) + 10 * Math.abs(Math.sin(x * .08 + 1)); g.fillRect(x, 512 - h, 7, h + 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function grassTex() {
  const [c, g] = cv(512, 512), R = rng(3);
  g.fillStyle = D('#4a6a62'); g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 900; k++) { g.fillStyle = D(shade('#4a6a62', .8 + R() * .45)); const x = R() * 512, y = R() * 512; g.fillRect(x, y, 3, 8 + R() * 8); }
  for (let k = 0; k < 30; k++) { g.fillStyle = D(['#e8e0c8', '#c8a0d8', '#f0d070'][k % 3]); g.beginPath(); g.arc(R() * 512, R() * 512, 4, 0, 6.29); g.fill(); }
  return tx(c, [10, 10]);
}
function tileTex2({ base = '#a8d8c8', rep = [1, 1] } = {}) {
  const [c, g] = cv(256, 256), R = rng(2);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = D(shade(base, .94 + R() * .1)); g.fillRect(i * 64, j * 64, 64, 64); }
  g.fillStyle = D(shade(base, .7)); for (let i = 0; i <= 4; i++) { g.fillRect(i * 64 - 1.5, 0, 3, 256); g.fillRect(0, i * 64 - 1.5, 256, 3); }
  g.fillStyle = D(shade(base, 1.12)); for (let i = 0; i < 4; i++) { g.fillRect(i * 64 + 4, 0, 3, 256); }
  return tx(c, rep);
}

// ---------------------------------------------------------------- PROPS
// a coffin seen in cross-section: back, lid, floor (5 boards that can break), two ends, a front panel that can be
// removed (the cut), satin lining on the back wall, brass handles on the front
function coffin({ name = null, scratches = false } = {}) {
  const g = new THREE.Group(), wood = painted(woodTex({ base: '#8a5236', plank: 96, rep: [2, 1] })), dark = flat('#5a3428'), inner = flat('#c8a882');
  const L = 2.0, H = .58, Dp = .72;
  box(L, H, .04, wood, 0, H / 2, -Dp + .02, g);                                   // back
  const lin = new THREE.Mesh(new THREE.PlaneGeometry(L - .1, H - .12), painted(liningTex())); lin.position.set(0, H / 2, -Dp + .045); g.add(lin);
  g.lid = box(L + .08, .06, Dp + .04, wood, 0, H + .03, -Dp / 2, g);
  box(L + .02, .02, .05, flat('#c8a050'), 0, H + .07, -.02, g).userData.noShadow = true;
  g.boards = [];
  for (let i = 0; i < 5; i++) g.boards.push(box(L / 5 - .006, .05, Dp, i % 2 ? wood : painted(woodTex({ base: '#7a4a32', plank: 96 })), -L / 2 + L / 10 + i * L / 5, .025, -Dp / 2, g));
  for (const s of [-1, 1]) box(.05, H, Dp, wood, s * (L / 2 - .025), H / 2, -Dp / 2, g);
  box(L - .1, .02, Dp - .08, inner, 0, .06, -Dp / 2, g);
  const pillow = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 10), flat('#efe6d6')); pillow.scale.set(1.2, .35, 1.4); pillow.position.set(-.72, .12, -Dp / 2); g.add(pillow);
  // the front panel (visible while the coffin is above ground or not yet "cut")
  g.front = new THREE.Group(); g.add(g.front);
  box(L, H, .04, wood, 0, H / 2, -.02, g.front);
  for (const x of [-.6, .6]) { const h = box(.3, .05, .05, flat('#c8a050'), x, H * .45, .02, g.front); h.userData.noShadow = true; }
  if (scratches) {
    g.scr = screenCard(L - .14, H - .14, 1024, drawScratches, { gain: 1 }); g.scr.material.transparent = true; g.scr.material.depthWrite = false;
    g.scr.position.set(0, H / 2, -Dp + .05); g.add(g.scr);
  }
  if (name) {
    g.plate = screenCard(.62, .12, 512, (c, w, h) => {
      c.fillStyle = D('#d8b050'); c.fillRect(0, 0, w, h); c.strokeStyle = D('#7a5a20'); c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = D('#3a2410'); c.font = '900 44px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, w / 2, h / 2 + 2);
    }, { gain: 1.05 });
    g.plate.paint(1); g.plate.position.set(0, H + .03, .036); g.add(g.plate);
  }
  return g;
}
function phone() {
  const g = new THREE.Group();
  box(.085, .012, .17, flat('#2c3456'), 0, 0, 0, g).userData.noShadow = true;
  const s = new THREE.Mesh(new THREE.PlaneGeometry(.074, .15), new THREE.MeshBasicMaterial({ color: HDR(2.2, 2.4, 2.8) })); s.rotation.x = -Math.PI / 2; s.position.y = .007; g.add(s); g.scr = s;
  g.traverse(o => { if (o.isMesh) o.layers.set(1); });
  return g;
}
function recorder() {   // an old cassette recorder: two turning reels, a red light
  const g = new THREE.Group();
  box(.46, .2, .2, flat('#4a4e6e'), 0, .1, 0, g); box(.42, .04, .16, flat('#2c2e46'), 0, .22, 0, g);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(.3, .11), flat('#d8d4e8')); win.position.set(0, .11, .101); g.add(win);
  g.reels = [-.08, .08].map(x => { const r = new THREE.Group(); r.position.set(x, .11, .104); g.add(r); const d = new THREE.Mesh(new THREE.CircleGeometry(.038, 20), flat('#2c2e46')); r.add(d);
    for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(.012, .05), flat('#e8e4f4')); s.rotation.z = k * Math.PI / 3; s.position.z = .001; r.add(s); } return r; });
  g.led = new THREE.Mesh(new THREE.CircleGeometry(.016, 12), new THREE.MeshBasicMaterial({ color: HDR(1.7, .35, .3) })); g.led.position.set(.18, .17, .102); g.add(g.led);
  for (let k = 0; k < 4; k++) box(.05, .03, .03, flat('#c8cce0'), -.15 + k * .07, .245, .04, g);
  return g;
}
function headstone(name) {
  const g = new THREE.Group();
  const sh = new THREE.Shape(); sh.moveTo(-.38, 0); sh.lineTo(.38, 0); sh.lineTo(.38, .7); sh.absarc(0, .7, .38, 0, Math.PI, false); sh.lineTo(-.38, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }); geo.translate(0, 0, -.07);
  g.add(new THREE.Mesh(geo, flat('#a8acc8')));
  box(.95, .14, .34, flat('#8a8eaa'), 0, .07, 0, g);
  if (name) {
    const card = screenCard(.6, .66, 512, (c, w, h) => {
      c.clearRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = D('#3a3c5a');
      c.font = '900 50px Georgia, serif'; c.fillText('DANIEL', w / 2, h * .22); c.fillText('HAYES', w / 2, h * .36);
      c.font = '700 40px Georgia, serif'; c.fillText('1987 – 2026', w / 2, h * .52);
      c.font = 'italic 700 34px Georgia, serif'; c.fillText('Rest in peace', w / 2, h * .7);
      c.strokeStyle = D('#3a3c5a'); c.lineWidth = 6; c.beginPath(); c.moveTo(w / 2, h * .8); c.lineTo(w / 2, h * .95); c.moveTo(w / 2 - 26, h * .85); c.lineTo(w / 2 + 26, h * .85); c.stroke();
    }, { gain: 1.0 });
    card.material.transparent = true; card.material.alphaTest = .1; card.paint(1); card.position.set(0, .62, .1); g.add(card);
  }
  return g;
}
function lanternPost(g, x, z) {
  cyl(.04, .05, 1.9, flat('#2c2a40'), x, .95, z, g, 10); box(.3, .04, .04, flat('#2c2a40'), x + .13, 1.88, z, g);
  const cage = new THREE.Group(); cage.position.set(x + .26, 1.66, z); g.add(cage);
  box(.2, .04, .2, flat('#2c2a40'), 0, .17, 0, cage); box(.16, .03, .16, flat('#2c2a40'), 0, -.15, 0, cage);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(.13, .26, .13), new THREE.MeshBasicMaterial({ color: HDR(3.0, 2.0, .9) })); fl.userData.noShadow = true; cage.add(fl);
  return V(x + .26, 1.66, z);
}

// ---------------------------------------------------------------- CEMETERY (x = 0): the graveyard on top, the cut below
const C1Y = -2.0, C2Y = -2.66, LANT = [], MOONP = V(-7, 11, 10);
const DIG = V(1.55, 0, -1.05), SON = { wife: [-.35, 0, -1.75], son: [.45, 0, -1.6], old: [1.35, 0, -2.05], gran: [-1.25, 0, -2.15] };
function buildCemetery(scene) {
  const g = new THREE.Group(); scene.add(g);
  // the ground's top: a shape (x, -z) with the grave pit cut out
  const top = shapeOf([[-16, 0], [16, 0], [16, 34], [-16, 34]]); top.holes.push(rectPath(-1.08, .05, 1.08, .75));
  const gt = grassTex(); gt.repeat.set(1 / 3, 1 / 3);
  const ground = new THREE.Mesh(new THREE.ShapeGeometry(top), painted(gt)); ground.rotation.x = -Math.PI / 2; g.add(ground);
  // the cut face (z = 0) with the two coffin openings
  const face = shapeOf([[FX0, FY0], [FX1, FY0], [FX1, 0], [FX0, 0]]);
  face.holes.push(rectPath(-1.0, C1Y, 1.0, C1Y + .64)); face.holes.push(rectPath(-1.0, C2Y, 1.0, C2Y + .6));
  const fm = new THREE.Mesh(new THREE.ShapeGeometry(face), painted(earthTex())); g.add(fm); dyn.face = fm;
  // earth that hides the lower coffin until "beneath him"
  dyn.patch = new THREE.Mesh(new THREE.PlaneGeometry(2.16, .72), flat('#9a7a62')); dyn.patch.position.set(0, C2Y + .33, .05); g.add(dyn.patch);
  const pm = painted(stoneTex({ base: '#9a7a62', bw: 64, bh: 32 })); dyn.patch.material = pm;
  // a thin band under the cut, like a diorama's base
  box(16.2, .12, .5, flat('#3a3456'), 0, FY0 - .06, -.2, g);
  // the pit's walls, the fill (after the burial), the mound with flowers
  const pitM = flat('#6a4a3e');
  box(2.16, 1.42, .04, pitM, 0, -.71, -.77, g); for (const s of [-1, 1]) box(.04, 1.42, .72, pitM, s * 1.1, -.71, -.41, g);
  dyn.fill = box(2.14, 1.4, .68, flat('#7a5a48'), 0, -.72, -.41, g);
  dyn.mound = new THREE.Group(); g.add(dyn.mound);
  const md = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), painted(stoneTex({ base: '#7a5a48', bw: 32, bh: 32, rep: [3, 1] }))); md.scale.set(1.1, .22, .4); md.position.set(0, 0, -.41); dyn.mound.add(md);
  const R = rng(14);
  for (let i = 0; i < 14; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), flat(['#e8e0f0', '#d84a6a', '#f0c050', '#c8a0e8'][i % 4])); f.position.set(-.55 + R() * 1.1, .17 + R() * .04, -.3 - R() * .2); f.userData.noShadow = true; dyn.mound.add(f); }
  // the dirt pile beside the grave (while digging) and the shovel left in it
  dyn.pile = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), flat('#7a5a48')); dyn.pile.scale.set(.6, .35, .5); dyn.pile.position.set(2.05, 0, -.55); g.add(dyn.pile);
  dyn.shovel = new THREE.Group(); g.add(dyn.shovel);
  cyl(.02, .02, 1.1, flat('#8a5a3a'), 0, .55, 0, dyn.shovel, 8); box(.2, .26, .02, flat('#a8aec8'), 0, -.06, 0, dyn.shovel); box(.16, .03, .03, flat('#8a5a3a'), 0, 1.1, 0, dyn.shovel);
  dyn.shovel.position.set(1.95, .25, -.5); dyn.shovel.rotation.set(.1, .4, -.18);
  dyn.digLamp = new THREE.Group(); g.add(dyn.digLamp);
  box(.16, .03, .16, flat('#2c2a40'), 0, 0, 0, dyn.digLamp); const df = new THREE.Mesh(new THREE.BoxGeometry(.12, .2, .12), new THREE.MeshBasicMaterial({ color: HDR(3, 2, .9) })); df.position.y = .12; df.userData.noShadow = true; dyn.digLamp.add(df); box(.16, .03, .16, flat('#2c2a40'), 0, .24, 0, dyn.digLamp);
  dyn.digLamp.position.set(1.3, .02, -.15);
  // his headstone and the others, crosses, dead trees, a fence, a church far off
  dyn.stone = headstone(true); dyn.stone.position.set(-1.45, 0, -.42); dyn.stone.rotation.y = .5; g.add(dyn.stone);
  for (let i = 0; i < 22; i++) {
    const x = (R() - .5) * 22, z = -2.8 - R() * 14; if (Math.abs(x) < 2.6 && z > -4) continue;
    if (R() < .3) { const cr = new THREE.Group(); cr.position.set(x, 0, z); g.add(cr); box(.1, 1.1, .1, flat('#9a9eba'), 0, .55, 0, cr); box(.5, .1, .1, flat('#9a9eba'), 0, .8, 0, cr); cr.rotation.z = (R() - .5) * .2; }
    else { const h = headstone(false); h.position.set(x, 0, z); h.scale.setScalar(.8 + R() * .4); h.rotation.set(0, (R() - .5) * .4, (R() - .5) * .15); g.add(h); }
  }
  for (const [x, z, s] of [[-4.2, -4.5, 1.2], [4.6, -6, 1], [-7, -10, 1.4]]) {
    const tr = new THREE.Group(); tr.position.set(x, 0, z); tr.scale.setScalar(s); g.add(tr);
    cyl(.1, .18, 2.6, flat('#4a3a48'), 0, 1.3, 0, tr, 8);
    for (const [a, y, l] of [[.7, 1.9, 1.1], [-.8, 2.2, .9], [.3, 2.5, .8], [-.4, 1.6, .7]]) { const b = cyl(.03, .06, l, flat('#4a3a48'), Math.sin(a) * l / 2, y + Math.cos(a) * l / 2, 0, tr, 6); b.rotation.z = -a; }
  }
  for (let x = -14; x <= 14; x += .35) box(.04, 1.3, .04, flat('#2c2a40'), x, .65, -16, g);
  box(28, .05, .05, flat('#2c2a40'), 0, 1.2, -16, g); box(28, .05, .05, flat('#2c2a40'), 0, .3, -16, g);
  const ch = new THREE.Group(); ch.position.set(3, 0, -34); g.add(ch);
  box(7, 5, 5, flat('#3a3a6a'), 0, 2.5, 0, ch); box(2, 9, 2, flat('#3a3a6a'), -2.5, 4.5, 0, ch);
  const sp = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3, 4), flat('#2e2e58')); sp.position.set(-2.5, 10.5, 0); sp.rotation.y = Math.PI / 4; ch.add(sp);
  const cw = new THREE.Mesh(new THREE.PlaneGeometry(.8, 1.4), new THREE.MeshBasicMaterial({ color: HDR(1.8, 1.2, .6) })); cw.position.set(1, 2.6, 2.52); ch.add(cw);
  // the coffins: his (scratches on the back wall), and the one under it (his name)
  dyn.c1 = coffin({ scratches: true }); dyn.c1.position.set(0, C1Y, 0); g.add(dyn.c1);
  dyn.c2 = coffin({ name: 'DANIEL HAYES' }); dyn.c2.position.set(0, C2Y, 0); g.add(dyn.c2);
  dyn.rec = recorder(); dyn.rec.position.set(.35, .06, -.42); dyn.c2.add(dyn.rec);
  dyn.phone = phone(); scene.add(dyn.phone);
  // the hand out of the grave (hook and loop)
  dyn.hand = new THREE.Group(); g.add(dyn.hand);
  const hm = new THREE.MeshBasicMaterial({ color: PLUMC });
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(.055, .06, .5, 14), flat('#3a4068')); sleeve.position.y = .25; dyn.hand.add(sleeve);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.058, .058, .05, 14), flat('#f0eef8')); cuff.position.y = .5; dyn.hand.add(cuff);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(.065, 16, 12), hm); palm.scale.set(1, 1.1, .6); palm.position.y = .58; dyn.hand.add(palm);
  for (let k = 0; k < 5; k++) { const a = (k - 2) * .38 + (k === 0 ? -.35 : 0), len = k === 0 ? .08 : .12;
    const f = new THREE.Mesh(new THREE.CylinderGeometry(.016, .018, len, 8), hm); f.position.set(Math.sin(a) * (.06 + len / 2), .6 + Math.cos(a) * (.05 + len / 2), 0); f.rotation.z = -a; dyn.hand.add(f);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), hm); tip.position.set(Math.sin(a) * (.06 + len), .6 + Math.cos(a) * (.05 + len), 0); dyn.hand.add(tip); }
  dyn.hand.traverse(o => { if (o.isMesh) o.userData.noShadow = true; });
  dyn.hand.position.set(-.15, 0, -.38);
  // lanterns on posts (warm pools), sky, moon
  LANT.push(lanternPost(g, -2.9, -1.1), lanternPost(g, 2.7, -2.4));
  dyn.lantGlow = LANT.map(p => glow(scene, p.toArray(), '#ffc070', .9, .6));
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 24), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false })); sky.position.set(0, -14, -10); sky.userData.noShadow = true; g.add(sky);
  const md2 = V(-.4, .35, -1).normalize(), moonP = md2.multiplyScalar(130).add(V(0, 0, -10));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(6, 40), new THREE.MeshBasicMaterial({ color: HDR(1.7, 1.8, 2.1), fog: false })); moon.position.copy(moonP); moon.lookAt(0, 2, 0); g.add(moon);
  dyn.moonGlow = glow(scene, moonP.toArray(), '#9fb0ff', 40, .5); dyn.moonGlow.material.fog = false;
  // lights: the moon (from the front, so the cut face is lit too), the lanterns, a weak violet fill; under the ground
  // his phone (cold) and the recorder's red light
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#7c88f0', '#3a3060', 1.0));
  const ml = keySpot('#a8b8ff', 1.9, MOONP.toArray(), [0, -1.2, -1.5], .55, { near: 4, far: 40, size: 4096 }); L.add(ml); L.add(ml.target);
  for (const p of LANT) { const l = new THREE.PointLight('#ffb060', 7, 8, 1.3); l.position.copy(p); L.add(l); }
  dyn.digL = new THREE.PointLight('#ffb060', 0, 5, 1.4); L.add(dyn.digL);
  dyn.phoneL = new THREE.PointLight('#cfe4ff', 0, 1.6, 1.6); L.add(dyn.phoneL);
  dyn.recL = new THREE.PointLight('#ff8050', 0, 1.2, 1.6); dyn.recL.position.set(.53, C2Y + .25, -.2); L.add(dyn.recL);
  dyn.c1L = new THREE.PointLight('#8a9aff', 1.2, 1.8, 1.6); dyn.c1L.position.set(0, C1Y + .4, .5); L.add(dyn.c1L);
  dyn.c2L = new THREE.PointLight('#8a9aff', 0, 1.8, 1.6); dyn.c2L.position.set(0, C2Y + .35, .5); L.add(dyn.c2L);
  scene.add(L); sets.cemetery = { g, L };
  shadows(g);
  sky.castShadow = sky.receiveShadow = false; moon.castShadow = false; ground.castShadow = false; fm.castShadow = false; dyn.patch.castShadow = false;
}

// ---------------------------------------------------------------- HOSPITAL (x = 200, "3 days earlier")
const HX = 200, BED = V(200, 0, -.6);
function buildHospital(scene) {
  const g = new THREE.Group(); scene.add(g);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(8, 7), painted(tileTex2({ base: '#8a92b8', rep: [8, 7] }))); fl.rotation.x = -Math.PI / 2; fl.position.set(HX, 0, -.5); g.add(fl);
  const wall = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 3), painted(tileTex2({ base: '#a8d8c8', rep: [w / .6, 3 / .6] }))); m.position.set(x, 1.5, z); m.rotation.y = ry; g.add(m); };
  wall(8, HX, -3, 0); wall(7, HX - 4, -.5, Math.PI / 2); wall(7, HX + 4, -.5, -Math.PI / 2);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8, 7), flat('#d8dcef')); ceil.rotation.x = Math.PI / 2; ceil.position.set(HX, 3, -.5); g.add(ceil);
  // a band PROUD of the walls, a rail, a clock, a cross sign
  box(8, .18, .04, flat('#4a8ab0'), HX, 1.0, -2.97, g); box(8, .05, .06, flat('#e8ecf8'), HX, 1.12, -2.96, g);
  cyl(.24, .24, .05, flat('#f4f4fa'), HX + 1.6, 2.3, -2.96, g, 24).rotation.x = Math.PI / 2;
  const sign = new THREE.Group(); sign.position.set(HX - 1.8, 2.2, -2.96); g.add(sign); box(.12, .4, .03, flat('#d84a5a'), 0, 0, 0, sign); box(.4, .12, .03, flat('#d84a5a'), 0, 0, 0, sign);
  // the bed: a frame, a mattress, a pillow; the sheet that is pulled over his face
  const metal = flat('#c8ccdf');
  box(2.2, .08, 1.0, metal, BED.x, .5, BED.z, g); for (const [a, b] of [[-1, -.45], [1, -.45], [-1, .45], [1, .45]]) cyl(.03, .03, .5, metal, BED.x + a, .25, BED.z + b, g, 8);
  box(.06, .5, 1.0, metal, BED.x - 1.1, .8, BED.z, g); box(.06, .3, 1.0, metal, BED.x + 1.1, .7, BED.z, g);
  box(2.1, .16, .92, flat('#e8ecf8'), BED.x, .62, BED.z, g);
  const pil = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 10), flat('#f4f4fa')); pil.scale.set(1, .4, 1.4); pil.position.set(BED.x - .78, .76, BED.z); g.add(pil);
  { const [c, gg] = cv(512, 256); gg.fillStyle = D('#a8cce8'); gg.strokeStyle = D('#4a6a9a'); gg.lineWidth = 8;
    gg.beginPath(); gg.moveTo(0, 256); gg.lineTo(0, 120); for (let x = 0; x <= 512; x += 16) gg.lineTo(x, 110 - 40 * Math.exp(-(((x - 60) / 50) ** 2)) - 22 * Math.exp(-(((x - 260) / 90) ** 2)) - 30 * Math.exp(-(((x - 470) / 40) ** 2)) + 4 * Math.sin(x * .1)); gg.lineTo(512, 256); gg.closePath(); gg.fill(); gg.stroke();
    gg.strokeStyle = D('#7a9ac8'); gg.lineWidth = 4; for (const x of [140, 220, 330, 400]) { gg.beginPath(); gg.moveTo(x, 120); gg.quadraticCurveTo(x + 20, 180, x - 10, 250); gg.stroke(); }
    const t2 = new THREE.CanvasTexture(c); t2.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.PlaneGeometry(1, .5); geo.translate(.5, 0, 0);
    dyn.sheet = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t2, color: HDR(.95, .95, 1), transparent: true, alphaTest: .1 })); dyn.sheet.position.set(0, .88, BED.z + .2); dyn.sheet.userData.noShadow = true; g.add(dyn.sheet); }
  // the monitor on its stand
  cyl(.03, .03, 1.3, metal, HX + 1.55, .65, -1.4, g, 8); box(.5, .05, .5, metal, HX + 1.55, .03, -1.4, g);
  box(.6, .46, .08, flat('#3a3e58'), HX + 1.55, 1.48, -1.4, g);
  dyn.mon = screenCard(.52, .38, 512, (c, w, h, flat0, fi) => {
    c.fillStyle = D('#0c1a2a'); c.fillRect(0, 0, w, h);
    c.strokeStyle = D(flat0 ? '#ff5a6a' : '#6ff0a8'); c.lineWidth = 6; c.beginPath();
    for (let x = 0; x < w; x += 4) { const ph = ((x + fi * 12) % 170) / 170; let y = h * .55; if (!flat0 && ph > .4 && ph < .5) y -= Math.sin((ph - .4) / .1 * Math.PI) * h * .35 * (ph < .45 ? 1 : -.4); x ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke(); c.fillStyle = D(flat0 ? '#ff5a6a' : '#6ff0a8'); c.font = '900 64px "Arial Black", sans-serif'; c.textAlign = 'right'; c.fillText(flat0 ? '0' : '62', w - 20, 74);
  }, { gain: 1.35 });
  dyn.mon.position.set(HX + 1.55, 1.48, -1.355); dyn.mon.rotation.y = -.35; g.add(dyn.mon);
  // the surgical lamp over the bed: the visible key
  cyl(.02, .02, .5, metal, BED.x, 2.75, BED.z, g, 8);
  cyl(.42, .5, .12, flat('#d8dcef'), BED.x, 2.45, BED.z, g); const disc = new THREE.Mesh(new THREE.CircleGeometry(.38, 32), new THREE.MeshBasicMaterial({ color: HDR(2.6, 2.4, 2.0) })); disc.rotation.x = Math.PI / 2; disc.position.set(BED.x, 2.38, BED.z); g.add(disc);
  // an IV stand
  cyl(.02, .02, 1.9, metal, HX - 1.4, .95, -1.4, g, 8); const bag = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 8), new THREE.MeshLambertMaterial({ color: '#d8f0ff', transparent: true, opacity: .8 })); bag.scale.set(1, 1.4, .5); bag.position.set(HX - 1.4, 1.75, -1.4); g.add(bag);
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#a0b8ff', '#4a4a70', 1.0));
  const k = keySpot('#ffe2b0', 3.0, [BED.x, 2.36, BED.z], [BED.x, 0, BED.z - .1], .75, { near: .4, far: 6 }); L.add(k); L.add(k.target);
  dyn.monL = new THREE.PointLight('#6ff0a8', 2, 3, 1.5); dyn.monL.position.set(HX + 1.4, 1.5, -1.0); L.add(dyn.monL);
  scene.add(L); sets.hospital = { g, L };
  shadows(g);
  dyn.mon.castShadow = false;
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { hat: 'hair', hairColor: '#4a3428', cloth: '#3a4068', clothDark: '#262a4a', buttons: '#d8d0e8', collar: true, height: 1.76 },
  wife: { hat: 'long', hatBack: true, hairColor: '#4a2a24', cloth: '#3a3048', clothDark: '#2a2236', height: 1.64, headW: 262, headH: 250 },
  son: { hat: 'hair', hairColor: '#6a4a30', cloth: '#3a3e5a', clothDark: '#2a2c44', height: 1.22, headW: 250, headH: 236 },
  old: { hat: 'hair', hairColor: '#b8b8c8', cloth: '#2e3046', clothDark: '#22243a', glasses: true, mustache: '#b8b8c8', height: 1.7 },
  gran: { hat: 'long', hatBack: true, hairColor: '#c8c8d8', cloth: '#4a3a5a', clothDark: '#322640', glasses: true, height: 1.56, headW: 262, headH: 250 },
  digger: { hat: 'hood', hatBack: true, hatColor: '#3a3048', cloth: '#3a3048', clothDark: '#262036', height: 1.78, collar: false },
  doc: { hat: 'hair', hairColor: '#8a8aa0', cloth: '#f0f2f8', clothDark: '#b8c0d8', glasses: true, buttons: '#8a92b8', pocket: true, height: 1.74 },
};

// ---------------------------------------------------------------- CAMERA (seconds come from words)
const FACEP = V(-.4, C1Y + .32, -.35);    // his face, lying in the coffin
function cameraPath() {
  const t = W;
  const keys = [
    // hook: a hand out of his grave -> down through the earth to the coffin -> his eyes
    { t: 0, pos: [.35, .8, 1.45], look: [-.3, .58, -.4], fov: 46, creep: .3, drift: .03 },
    { t: t('human') + .05, dur: .6, pos: [0, -1.35, 2.3], look: [0, -1.72, -.35], fov: 50, creep: .3 },
    { t: t('history') + .3, dur: .3, move: 'whip', roll: 90, pos: [-.4, -1.68, .78], look: [-.4, -1.68, -.35], fov: 42, creep: .3, drift: .02 },
    // he escaped his own funeral: out of the grave, in front of them all
    { t: t('escaped') - .1, dur: .32, move: 'whip', pos: [.6, 1.4, 3.6], look: [.1, 1.0, -1.4], fov: 50, creep: .27 },
    // three days earlier: the hospital
    { t: t('Three', 1) - .1, dur: .34, move: 'whip', pos: [200.6, 1.9, 2.7], look: [200, .95, -.8], fov: 50, creep: .27 },
    { t: t('dead', 1) - .2, dur: .9, pos: [200.3, 1.8, 1.8], look: [199.6, 1.12, -.7], fov: 48, creep: .3 },
    // the funeral: the coffin goes down; then the whole cut: him under the earth
    { t: t('family') - .18, dur: .34, move: 'whip', pos: [.3, 1.7, 4.1], look: [0, 1.05, -1.3], fov: 52, creep: .25 },
    { t: t('sealed') - .1, dur: 1.0, pos: [0, .2, 4.0], look: [0, -.8, -.5], fov: 52, creep: .25 },
    { t: t('problem') - .2, dur: .9, pos: [.2, -.6, 4.4], look: [0, -1.2, -.5], fov: 50, creep: .25 },
    // he wasn't dead: his eyes open
    { t: t('wasnt') - .05, move: 'cut', roll: 90, pos: [-.4, -1.68, .74], look: [-.4, -1.68, -.35], fov: 40, creep: .35, drift: .02 },
    { t: t('underground') - .1, dur: 1.0, pos: [.1, .9, 7.5], look: [0, -.9, -.6], fov: 50, creep: .25 },
    { t: t('barely') - .1, dur: .3, move: 'whip', roll: 90, pos: [-.35, -1.68, .7], look: [-.35, -1.68, -.35], fov: 40, creep: .3, drift: .02 },
    { t: t('screamed') - .1, dur: .3, move: 'whip', roll: 90, pos: [-.05, -1.68, 1.9], look: [-.05, -1.7, -.35], fov: 50, creep: .3 },
    // nobody could hear him: the empty graveyard at night
    { t: t('Nobody', 2) - .1, dur: .34, move: 'whip', pos: [2.6, 1.5, 4.2], look: [-.2, .6, -3.2], fov: 52, creep: .25 },
    // someone digging
    { t: t('suddenly') - .05, dur: .8, pos: [0, -.7, 3.0], look: [0, -1.2, -.4], fov: 52, creep: .3 },
    { t: t('Someone') - .1, dur: .32, move: 'whip', pos: [3.4, 1.25, 1.9], look: [1.4, 1.0, -.8], fov: 50, creep: .27 },
    { t: t('stopped', 1) - .1, dur: .32, move: 'whip', roll: 90, pos: [-.4, -1.68, .74], look: [-.4, -1.68, -.35], fov: 40, creep: .3, drift: .02 },
    { t: t('few') - .08, dur: .32, move: 'whip', pos: [2.6, 1.35, 1.05], look: [1.5, 1.3, -1.05], fov: 46, creep: .3 },
    { t: t('digging', 2) - .08, dur: .8, pos: [2.3, .75, 1.5], look: [1.6, .35, -.5], fov: 48, creep: .28 },
    // three knocks, he freezes; the knocks come from beneath
    { t: t('Then', 2) - .08, dur: .3, move: 'whip', roll: 90, pos: [-.05, -1.68, 1.9], look: [-.05, -1.72, -.35], fov: 50, creep: .3 },
    { t: t('froze') - .04, move: 'cut', roll: 90, pos: [-.4, -1.68, .72], look: [-.4, -1.68, -.35], fov: 40, creep: .35 },
    { t: t('Because', 1) - .02, dur: .3, move: 'whip', pos: [0, -2.0, 3.0], look: [0, -2.2, -.4], fov: 50, creep: .3 },
    // he digs through the floor; breaks through
    { t: t('desperately') - .05, dur: .3, move: 'whip', roll: 90, pos: [0, -1.85, 1.9], look: [0, -1.85, -.35], fov: 50, creep: .3 },
    { t: t('found') - .08, dur: .3, move: 'whip', pos: [0, -2.2, 2.2], look: [0, -2.4, -.35], fov: 50, creep: .3 },
    { t: t('name') - .2, dur: .5, pos: [0, -2.05, 2.1], look: [0, -2.05, 0], fov: 38, creep: .35, drift: .02 },
    // the recording
    { t: t('inside', 3) - .05, dur: .5, pos: [.35, -2.45, .95], look: [.35, -2.55, -.4], fov: 44, creep: .3, drift: .02 },
    { t: t('Whatever') - .06, move: 'cut', roll: 90, pos: [-.4, -1.68, .76], look: [-.4, -1.68, -.35], fov: 42, creep: .35, drift: .02 },
    // the loop: the hand out of his grave again
    { t: t('Because', 2) - .1, dur: .34, move: 'whip', pos: [.35, .8, 1.45], look: [-.3, .58, -.4], fov: 46, creep: .3, drift: 0 },
  ];
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(t('escaped') + .05, .6); cp.kick(t('dead', 1) + .05, .5); cp.kick(t('wasnt') + .02, .8); cp.kick(t('dead', 2) + .02, .6);
  for (const w of ['screamed', 'kicked', 'scratched']) cp.kick(t(w) + .02, .9);
  for (const k of KNOCKS()) cp.kick(k, 1.1);
  cp.kick(t('froze') - .02, .8); cp.kick(t('beneath') + .02, 1.0); cp.kick(t('broke') + .25, 1.0); cp.kick(t('name') + .05, .5); cp.kick(t('twice') + .02, .9);
  return cp;
}
const KNOCKS = () => [W('knocks', 1) + .02, W('knocks', 1) + .36, W('from', 1) + .2];

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  W = wordTimes(ctx.words); groups = groupWords(ctx.words);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + .7) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#141a3a');
  dyn.fog = new THREE.Fog('#2a2e62', 14, 70);
  buildCemetery(scene); buildHospital(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  // dirt that falls when he is buried, dust when he scratches, splinters when the floor breaks; fog on the graves
  smokes.dirt = new Smoke(scene, { color: '#8a6a52', maxPoints: 500, H: ctx.H });
  smokes.dirt.wisps.push({ n: 120, size: .03, alpha: .9, speed: .5, on: t => (t > W('suddenly') - .2 && t < W('digging', 2) + .2), path: (u, t, i) =>
    [(hash(i, 1) - .5) * 1.8, -.05 - u * 1.3, -.1 - hash(i, 2) * .55] });
  smokes.dust = new Smoke(scene, { color: '#e8d8c0', maxPoints: 400, H: ctx.H, near: .3 });
  smokes.dust.wisps.push({ n: 90, size: .02, alpha: .6, speed: .25, on: t => (t > W('screamed') && t < W('Nobody', 2)) || (t > W('desperately') && t < W('found') + .6) || KNOCKS().some(k => t > k && t < k + .5), path: (u, t, i) =>
    [(hash(i, 1) - .5) * 1.8, C1Y + .05 + u * .45 + Math.sin(t * 3 + i) * .02, -.1 - hash(i, 2) * .6] });
  smokes.mist = new Smoke(scene, { color: '#c8cce8', maxPoints: 300, H: ctx.H, near: 1.5 });
  smokes.mist.wisps.push({ n: 120, size: .7, alpha: .12, speed: .02, on: () => dyn.where === 'cemetery', path: (u, t, i) =>
    [(hash(i, 1) - .5) * 14 + Math.sin(t * .2 + i) * .4, .15 + hash(i, 2) * .25, -1.5 - hash(i, 3) * 12] });
  dyn.cam = cameraPath();
  // sound cues for this story's own mix (stories/gomulu/mix.py)
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  const T = W;
  for (const [n, w] of [['hook', 0], ['hospital', T('Three', 1)], ['funeral', T('family')], ['wake', T('wasnt')], ['panic', T('screamed')], ['night', T('Nobody', 2)], ['dig', T('Someone')], ['knock', T('Then', 2)], ['beneath', T('Because', 1)], ['reveal', T('found')], ['voice', T('Whatever')], ['end', T('Because', 2)]]) cue(w, 'section', { name: n });
  for (const w of [['escaped', 1], ['Three', 1], ['family', 1], ['screamed', 1], ['Nobody', 2], ['Someone', 1], ['stopped', 1], ['few', 1], ['Then', 2], ['Because', 2]]) cue(T(...w) - .15, 'whoosh');
  cue(T('Three', 1) + .3, 'beep', { dur: T('dead', 1) - T('Three', 1) }); cue(T('dead', 1), 'flat', { dur: 2.0 });
  cue(T('coffin', 1) - .2, 'thud'); cue(T('wasnt') - .02, 'boom'); cue(T('woke'), 'breath', { dur: T('screamed') - T('woke') });
  for (const w of ['screamed', 'kicked', 'scratched']) cue(T(w) + .02, 'knock', { g: .8 });
  cue(T('scratched') + .2, 'scratch', { dur: 2.2 }); cue(T('Nobody', 2), 'wind', { dur: T('Someone') - T('Nobody', 2) + 1 });
  cue(T('suddenly') + .3, 'dig', { dur: T('digging', 2) - T('suddenly') });
  for (const k of KNOCKS()) cue(k - .03, 'knock', { g: 1.2 });
  cue(T('froze') - .02, 'boom', { g: .7 }); cue(T('beneath') + .02, 'boom'); cue(T('desperately'), 'scratch', { dur: 2.6 }); cue(T('broke') + .25, 'crack');
  cue(T('inside', 3) + .3, 'tape', { dur: T('Because', 2) - T('inside', 3) - .3 }); cue(T('twice') + .05, 'boom'); cue(T('Because', 2) - .05, 'rise', { dur: 1.2 });
}

// ---------------------------------------------------------------- PER FRAME
const vis = (set, on) => { sets[set].g.visible = on; sets[set].L.visible = on; };
const SHADE = { cemetery: '#d0cff0', under: '#d6cfe8', hospital: '#d8e0f0' };
function lie(toon, x, y, z, cam, tint, scale) {   // a card lying on its back, head toward -x, still facing the camera
  toon.place(x, y, z, cam, tint, scale); toon.mesh.rotation.y = 0; toon.mesh.rotation.z = Math.PI / 2; toon.caster.rotation.copy(toon.mesh.rotation); toon.shadow.visible = false;
}
function stand(toon, ...a) { toon.place(...a); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = true; }
export function frame(t, ctx) {
  const { cam, env, scene } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const where = cam.position.x < 100 ? 'cemetery' : 'hospital';
  const under = where === 'cemetery' && cam.position.y < -.3;
  const gk = where === 'hospital' ? 'hospital' : under ? 'under' : 'cemetery';
  const T = W, A = (w, n) => W(w, n) - 2 / FPS;
  dyn.where = where;
  for (const s of ['cemetery', 'hospital']) vis(s, s === where);
  scene.fog = where === 'cemetery' && !under ? dyn.fog : null;
  for (const c of Object.values(cast)) c.hide();
  dyn.phone.visible = false; dyn.moonGlow.visible = where === 'cemetery'; dyn.lantGlow.forEach(g => g.visible = where === 'cemetery');
  const tint = FACE[gk].map((v, i) => v / GRADE[gk][i]);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  const fi = Math.floor(t * FPS);
  let look;

  if (where === 'cemetery') {
    const funeral = t > T('family') - .3 && t < T('wasnt');
    const hook = t < T('escaped') - .1, escape = t > T('escaped') - .3 && t < T('Three', 1), loop = t > T('Because', 2) - .2;
    // the coffin: on its way down during the funeral, then in the ground
    const down = ramp(t, T('buried') - .1, T('coffin', 1) + .5);
    const cy = funeral ? lerpN(.12, C1Y, down) : C1Y;
    dyn.c1.position.y = cy; dyn.c1.front.visible = funeral && down < .98;
    dyn.c1.lid.position.y = .58 + .03;
    // the pit is open for the funeral and the escape; filled and heaped otherwise; dug a little while digging
    const pitOpen = (funeral && down < 1) || escape;
    dyn.fill.visible = !pitOpen; dyn.mound.visible = !pitOpen && !(t > T('Someone') - .3 && t < T('Then', 2));
    const digging = t > T('suddenly') - .2 && t < T('Then', 2) + .5;
    dyn.pile.visible = digging; dyn.shovel.visible = t > T('digging', 2) - .1 && t < T('Then', 2) + .5;
    dyn.digLamp.visible = t > T('digging', 2) - .1 && t < T('Then', 2) + .5; dyn.digL.position.set(1.3, .3, -.1); dyn.digL.intensity = dyn.digLamp.visible ? 4 : 0;
    // scratches and blood on his coffin's back wall
    const sk = lin(t, T('scratched'), T('bleeding') + .4), bk = lin(t, T('hands'), T('bleeding') + .4);
    dyn.c1.scr.visible = t > T('scratched');
    if (dyn.c1.scr.visible) dyn.c1.scr.paint(`${Math.round(sk * 26)}-${Math.round(bk * 10)}`, sk, bk);
    // the floor: shakes with the knocks, breaks at "broke"
    const knock = KNOCKS().reduce((v, k) => Math.max(v, t > k && t < k + .25 ? Math.exp(-(t - k) * 18) : 0), 0);
    const broke = t > T('broke') + .25;
    dyn.c1.boards.forEach((b, i) => { b.visible = !(broke && (i === 1 || i === 2)); b.position.y = .025 + knock * .03 * (i % 2 ? 1 : -1); b.rotation.z = (i === 1 || i === 2) && t > T('broke') - .3 && !broke ? Math.sin(t * 50) * .05 : 0; });
    // the lower coffin: hidden in the earth until "beneath", its front opened at "inside"
    dyn.patch.visible = t < T('beneath') + .02;
    dyn.c2.front.visible = t < T('inside', 3) + .1; dyn.c2.plate.visible = t > T('found') - .1;
    dyn.c2L.intensity = t > T('beneath') ? 2.6 : 0;
    const playing = t > T('voice', 2) - .3;
    dyn.rec.reels.forEach((r, i) => r.rotation.z = playing ? -t * 6 - i : 0); dyn.rec.led.visible = playing || fi % 30 < 15;
    dyn.recL.intensity = t > T('inside', 3) ? .35 : 0;
    // the hand out of the grave
    const hk = hook ? ramp(t, 0, .9) : loop ? ramp(t, T('Because', 2) + .1, T('Because', 2) + 1.2) : 0;
    dyn.hand.visible = hk > 0; dyn.hand.position.y = -.32 + .5 * hk; dyn.hand.rotation.z = Math.sin(t * 7) * .08 * hk;
    // ---- him
    const inCoffin = !escape && !(funeral && down < .02) && t > 0;
    const phoneOn = t > T('wasnt') + .4 && t < T('Because', 2) - .2;
    if (escape) {
      cast.man.show(); stand(cast.man, .85, 0, -.32, cam, tint);
      cast.man.draw({ expr: 'smug', lid: .2, look: -.3, soot: .7, blink: bl(1), armL: [14, 20], armR: [14, 20], lit: -1, shade: SHADE.cemetery, rim: { color: '#ffb060', a: .25 } });
      cast.man.castFrom(MOONP);
    } else if (inCoffin) {
      cast.man.show(); lie(cast.man, .7, cy + .32, -.36, cam, tint, .76);
      const awake = t > A('wasnt') + .05 || hook, panic = t > A('screamed') && t < A('Nobody', 2), listen = t > A('stopped', 1) && t < A('Then', 2);
      const frozen = t > A('froze') && t < A('desperately'), digF = t > A('desperately') && t < A('found'), found = t > A('found');
      const scream = panic && t < A('kicked') + .5;
      let md = { expr: 'neutral', blink: 1, look: 0, lookY: 0, armL: [8, 6], armR: [8, 6] };
      if (awake) {
        md = { expr: 'surprised', look: -.3, lookY: 0, brow: .6, blink: bl(2, A('wasnt') + .05, A('screamed'), A('stopped', 1), A('froze'), A('found'), A('Whatever')), armL: [14, 20], armR: [14, 20], sweat: t > T('barely') ? 1 : 0 };
        if (hook) md.expr = 'worried';
        if (t > A('barely') && t < A('screamed')) { md.expr = 'worried'; md.mouth = .4 + .3 * Math.abs(Math.sin(t * 9)); }
        if (panic) { md.expr = scream ? 'surprised' : 'angry'; md.mouth = scream ? .9 : 0; md.armR = [100 + Math.sin(t * 22) * 14, 20 + Math.sin(t * 17) * 10]; md.armL = [60 + Math.sin(t * 19) * 10, 40]; md.brow = 1; }
        if (listen) { md.expr = 'focused'; md.gazeX = .9; md.look = .4; md.armR = [14, 20]; md.armL = [14, 20]; }
        if (t > A('Youre') && t < A('Then', 2)) { md.expr = 'worried'; md.gazeX = 0; md.gazeY = -1; md.brow = 1; }
        if (t > A('Then', 2) && !frozen) { md.expr = 'worried'; md.gazeY = 1; }
        if (frozen) { md.expr = 'surprised'; md.gazeY = 1; md.gazeX = 0; md.brow = 1; }
        if (digF) { md.expr = 'angry'; md.armL = [120 + Math.sin(t * 24) * 16, 30 + Math.sin(t * 15) * 10]; md.armR = [14, 20]; md.gazeY = .8; }
        if (found) { md.expr = 'surprised'; md.gazeY = 1; md.lookY = .4; md.armL = [14, 20]; }
        if (t > A('Whatever')) { md.expr = 'surprised'; md.gazeY = 0; md.lookY = 0; md.look = 0; md.brow = 1; }
      }
      cast.man.draw({ ...md, lit: 1, shade: SHADE.under, rim: { color: phoneOn ? '#cfe4ff' : '#ffb060', a: phoneOn ? .35 : .15 } });
      // his phone on his chest (his left hand holds it when he digs)
      if (phoneOn) {
        dyn.phone.visible = true; dyn.phone.position.set(.05, cy + .44, -.25); dyn.phone.rotation.set(0, 0, .1);
        dyn.phoneL.position.set(.05, cy + .52, -.1); dyn.phoneL.intensity = 1.3 * (hash(fi, 4) < .03 ? .5 : 1);
      }
    }
    dyn.phoneL.intensity = phoneOn && inCoffin ? dyn.phoneL.intensity : 0;
    dyn.c1L.intensity = phoneOn ? .6 : 1.1;
    // ---- the mourners at the funeral (and at the escape, shocked)
    if (funeral || escape) {
      for (const [k, p] of Object.entries(SON)) {
        const c = cast[k]; c.show(); c.place(...p, cam, tint);
        const shock = escape, cry = funeral && t > A('buried');
        c.draw({ expr: shock ? 'surprised' : cry ? 'worried' : 'neutral', look: (p[0] < 0 ? .3 : -.3), lookY: shock ? 0 : .4, gazeY: shock ? 0 : .7, brow: shock ? 1 : .2, sweat: shock ? .8 : 0, lid: cry ? .3 : 0,
          blink: bl(3 + k.length, A('buried')), armL: k === 'wife' && cry ? [70, 110] : [14, 20], armR: k === 'old' && cry ? [40, 80] : [14, 20], propR: k === 'gran' ? 'lantern' : undefined, lit: -1, shade: SHADE.cemetery, rim: { color: '#ffb060', a: .25 } });
        c.castFrom(MOONP);
      }
    }
    // ---- the digger (with the lantern) from "someone" to "digging stopped"
    if (t > T('Someone') - .3 && t < T('digging', 2) - .1) {
      const whisper = t > T('Youre') - .1 && t < T.end('yet') + .1, lean = t > A('few');
      cast.digger.show(); cast.digger.place(DIG.x, 0, DIG.z, cam, tint, 1, lean ? .18 : 0);
      const dig = !lean;
      cast.digger.draw({ expr: whisper ? 'smug' : 'focused', lid: .25, mouth: whisper ? flap(env, t) * .6 : 0, look: -.6, lookY: .5, gazeY: .8,
        blink: bl(9, A('few')), armR: dig ? [40 + Math.sin(t * 6) * 30, 60] : [14, 20], propR: dig ? 'shovel' : undefined, armL: [40, 40], propL: 'lantern',
        bob: dig ? Math.abs(Math.sin(t * 6)) * -10 : 0, lit: 1, shade: SHADE.cemetery, rim: { color: '#ffb060', a: .4 } });
      cast.digger.castFrom(MOONP);
      const lh = cast.digger.hand(-1, 0, 60);
      if (lh) { dyn.digL.position.copy(lh); dyn.digL.intensity = 5; }
    }
    const focusOn = (p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
    if (hook || loop) look = focusOn(V(-.3, .45, -.4), 5, .8);
    else if (cam.position.distanceTo(FACEP) < 1.3) look = focusOn(FACEP, 6, .4);
    else if (t > T('name') - .2 && t < T('inside', 3)) look = focusOn(V(0, -2.05, 0), 6, .3);
    else if (t > T('inside', 3) && t < T('Whatever')) look = focusOn(V(.35, -2.55, -.42), 5, .5);
    else if (t > T('few') - .1 && t < T('digging', 2)) look = focusOn(DIG.clone().setY(1.5), 5, 1);
    else look = { focus: 4, coc: 0, range: 6 };
    Object.assign(look, under ? { sat: 1.1, lift: [.08, .07, .15], bloom: .9, vignette: .4 } : { sat: 1.15, lift: [.09, .08, .17], bloom: .9, vignette: .3 });
  } else {
    // ---- the hospital: the monitor goes flat at "dead", the doctor shakes his head, the sheet goes over his face
    const flat0 = t > T('dead', 1) - .05;
    dyn.mon.paint(flat0 ? 'flat' : 'b' + (fi % 15), flat0, fi);
    dyn.monL.color.set(flat0 ? '#ff5a6a' : '#6ff0a8');
    const cover = ramp(t, T('after') - .1, T('accident') + .4);
    const x1 = BED.x + 1.05, x0 = lerpN(BED.x + .05, BED.x - 1.0, cover);
    dyn.sheet.scale.x = -(x1 - x0); dyn.sheet.position.x = x1;
    cast.man.show(); lie(cast.man, BED.x + .9, .86, BED.z + .12, cam, tint, .8);
    cast.man.draw({ expr: 'neutral', blink: 1, armL: [8, 6], armR: [8, 6], lit: 1, shade: SHADE.hospital, rim: { color: '#ffe2b0', a: .2 } });
    cast.doc.show(); cast.doc.place(BED.x - .15, 0, BED.z - 1.0, cam, tint);
    const shake = t > A('declared') && t < A('dead', 1) + .6 ? Math.sin((t - T('declared')) * 14) * .6 : 0;
    cast.doc.draw({ expr: t > A('declared') ? 'worried' : 'focused', look: shake - .2, lookY: .4, gazeY: .7, lid: .2, blink: bl(12, A('declared')), armL: [14, 20], armR: cover > 0 && cover < 1 ? [70, 40] : [14, 20], propL: 'scroll',
      lit: 1, shade: SHADE.hospital, rim: { color: '#ffe2b0', a: .25 } });
    cast.doc.castFrom(V(BED.x, 2.36, BED.z));
    look = t > T('dead', 1) - .3 ? { focus: cam.position.distanceTo(V(BED.x - .5, .95, BED.z)), coc: 5, range: 1 } : { focus: 4, coc: 0, range: 6 };
    Object.assign(look, { sat: .95, lift: [.1, .1, .15], bloom: .85, vignette: .32 });
  }
  for (const s of Object.values(smokes)) s.update(t);
  look.tint = GRADE[gk];
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (t >= T('wasnt') - .02 && t < T('wasnt') - .02 + 2 / FPS) ? .35 : (t >= T('beneath') && t < T('beneath') + 2 / FPS) ? .3 : (t >= T('broke') + .25 && t < T('broke') + .25 + 2 / FPS) ? .3 : 0;
  look.captions = false;
  dyn.gk = gk; dyn.t = t;
  return look;
}
const GRADE = { cemetery: [1, .98, 1.03], under: [1.02, .98, 1.0], hospital: [.98, 1.0, 1.02] };
const FACE = { cemetery: [.97, .97, 1], under: [.98, .97, .98], hospital: [.98, 1, 1] };

// "3 DAYS EARLIER" over the hospital; the captions; a SUBSCRIBE button at the end
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Wd / 1080;
  if (dyn.gk === 'hospital') {
    g.save(); g.font = `900 ${50 * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(20,24,40,.55)'; g.fillText('3 DAYS EARLIER', Wd / 2 + 4 * s, 264 * s); g.fillStyle = 'rgba(240,246,255,.95)'; g.fillText('3 DAYS EARLIER', Wd / 2, 260 * s); g.restore();
  }
  drawCaption(g, groups, t, Wd, H);
  const t0 = W('Because', 2) + .2;
  if (t > t0) {
    const k = Math.min(1, (t - t0) / .35), pop = k < 1 ? 1 + .25 * Math.sin(k * Math.PI) : 1 + .04 * Math.sin((t - t0) * 6);
    const bw = 420 * s * pop, bh = 104 * s * pop, x = Wd / 2 - bw / 2, y = H * .82 - bh / 2;
    g.save(); g.globalAlpha = Math.min(1, k * 1.5);
    g.fillStyle = 'rgba(20,10,20,.45)'; g.beginPath(); g.roundRect(x + 6 * s, y + 8 * s, bw, bh, 20 * s); g.fill();
    g.fillStyle = '#e8283a'; g.beginPath(); g.roundRect(x, y, bw, bh, 20 * s); g.fill();
    g.strokeStyle = '#2a1a2c'; g.lineWidth = 6 * s; g.stroke();
    g.fillStyle = '#ffffff'; g.font = `900 ${50 * s * pop}px "Segoe UI Black", "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SUBSCRIBE', Wd / 2, y + bh / 2 + 2 * s);
    g.restore();
  }
}
