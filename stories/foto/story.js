// Foto (The Photos) — an English horror short in the egg-head style. Fiction, the user's own script.
// A woman burns every photo of herself. Last month, in an old album, she saw a tall figure in the background of her
// childhood photos; in the photo of the day she was born it held her in its arms; later it stood farther away, then
// came closer every year. Yesterday's selfie: it stood right behind her, arms wide open. That's why.
// One set: HOUSE (the night living room of `bodrum` / `ayna`) with a table, the album and loose photos, and a metal bin
// that burns. The photos are drawn canvases (egg-head people, the dark figure) on cards lying on the table: the camera
// glides from photo to photo. No hard cuts: whips and glides only.
// Light: present = the fire in the bin (warm key, flickers, shadows) against the moon (cool); last month = the table
// lamp (warm) against the moon; yesterday = the phone's cold light on her face.
import * as THREE from 'three';
import { stoneTex, woodTex, carpetTex, tileTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D, holedWall } from '/engine/src/vista.js';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, beam, glow, addBlend } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';

export const NAME = 'foto';
export const FPS = 30;
export let DUR = 34;   // recomputed in setup() from the last word
export const CUES = [];

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const hash = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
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
    if (/Box|Cylinder|Extrude|Lathe|Torus|Sphere|Shape/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
function keySpot(color, intensity, pos, target, angle, { size = 2048, near = 1, far = 60, penumbra = .35, decay = 0 } = {}) {
  const l = new THREE.SpotLight(color, intensity, 0, angle, penumbra, decay);
  l.position.set(...pos); l.target.position.set(...target); l.castShadow = true;
  l.shadow.mapSize.set(size, size); l.shadow.camera.near = near; l.shadow.camera.far = far; l.shadow.bias = -.0006; l.shadow.normalBias = .03; l.shadow.radius = 3;
  return l;
}
function pointKey(color, intensity, pos, { distance = 0, decay = 1, near = .1, far = 14, size = 1024 } = {}) {
  const l = new THREE.PointLight(color, intensity, distance, decay); l.position.set(...pos); l.castShadow = true;
  l.shadow.mapSize.set(size, size); l.shadow.camera.near = near; l.shadow.camera.far = far; l.shadow.bias = -.002; l.shadow.normalBias = .04; l.shadow.radius = 4;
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

// ---------------------------------------------------------------- PAINTED TEXTURES (light fills, thin dark outlines)
// teal damask wallpaper: pale stripes with small cream medallions; one tile = .6 m x .6 m
function damaskTex({ base = '#6f9aa2', rep = [1, 1] } = {}) {
  const S2 = 512, [c, g] = cv(S2, S2), R = rng(12);
  g.fillStyle = base; g.fillRect(0, 0, S2, S2);
  for (let k = 0; k < 120; k++) { g.globalAlpha = .1; g.fillStyle = shade(base, .88 + R() * .24); g.beginPath(); g.ellipse(R() * S2, R() * S2, 20 + R() * 50, 10 + R() * 30, R() * 3, 0, 6.29); g.fill(); }
  g.globalAlpha = 1;
  g.fillStyle = shade(base, 1.12); g.fillRect(0, 0, 60, S2); g.fillRect(256, 0, 60, S2);
  g.fillStyle = shade(base, .8); g.fillRect(58, 0, 3, S2); g.fillRect(314, 0, 3, S2);
  const med = (x, y, s) => {
    g.fillStyle = D('#e8e0c4'); g.strokeStyle = shade(base, .62); g.lineWidth = 3;
    g.beginPath(); g.moveTo(x, y - 44 * s); g.bezierCurveTo(x + 34 * s, y - 20 * s, x + 30 * s, y + 20 * s, x, y + 44 * s); g.bezierCurveTo(x - 30 * s, y + 20 * s, x - 34 * s, y - 20 * s, x, y - 44 * s); g.fill(); g.stroke();
    g.fillStyle = shade(base, 1.05); g.beginPath(); g.ellipse(x, y, 10 * s, 16 * s, 0, 0, 6.29); g.fill(); g.stroke();
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(x + sx * 14 * s, y + 30 * s); g.quadraticCurveTo(x + sx * 40 * s, y + 40 * s, x + sx * 46 * s, y + 16 * s); g.stroke(); }
  };
  med(158, 128, 1); med(414, 384, 1); med(158, 384 + 256, 1); med(414, 128 - 256, 1); med(414, 128 + 256 + 256, 1);
  return tx(c, rep);
}
function sidingTex({ base = '#8a9cc4', rep = [1, 1] } = {}) {
  const S2 = 512, [c, g] = cv(S2, S2), R = rng(21);
  g.fillStyle = base; g.fillRect(0, 0, S2, S2);
  for (let y = 0; y < S2; y += 64) {
    g.fillStyle = shade(base, .94 + R() * .1); g.fillRect(0, y, S2, 64);
    g.fillStyle = shade(base, 1.14); g.fillRect(0, y + 4, S2, 5);
    g.fillStyle = shade(base, .66); g.fillRect(0, y + 60, S2, 4);
  }
  return tx(c, rep);
}
function skyTex() {
  const [c, g] = cv(1024, 1024), R = rng(9);
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, D('#070b30')); gr.addColorStop(.32, D('#141c5a')); gr.addColorStop(.47, D('#33407e')); gr.addColorStop(.5, D('#4a5a96')); gr.addColorStop(.56, D('#202650')); gr.addColorStop(1, D('#1a1838'));
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 600; i++) { g.globalAlpha = .3 + R() * .7; g.fillStyle = R() < .2 ? D('#ffe6c8') : D('#eef2ff'); g.beginPath(); g.arc(R() * 1024, R() * 470, .6 + R() * 1.4, 0, 6.29); g.fill(); }
  // tree line on the horizon
  g.globalAlpha = 1; g.fillStyle = D('#18204a');
  for (let x = 0; x < 1024; x += 6) { const h = 14 + 22 * Math.abs(Math.sin(x * .021)) + 12 * Math.abs(Math.sin(x * .07 + 1)); g.fillRect(x, 512 - h, 7, h + 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function nightWindowTex() {   // what the house window shows: moon, trees, a fence
  const [c, g] = cv(512, 512), R = rng(4);
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, D('#15205a')); gr.addColorStop(.7, D('#3a4a8e')); gr.addColorStop(1, D('#26305e'));
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 120; i++) { g.fillStyle = D('#eef2ff', .3 + R() * .6); g.beginPath(); g.arc(R() * 512, R() * 300, .8 + R() * 1.2, 0, 6.29); g.fill(); }
  g.fillStyle = D('#f4f6ff'); g.beginPath(); g.arc(360, 130, 46, 0, 6.29); g.fill();
  g.fillStyle = D('#1c2450'); for (let x = 0; x < 512; x += 4) { const h = 70 + 50 * Math.abs(Math.sin(x * .03)) + 30 * Math.abs(Math.sin(x * .11)); g.fillRect(x, 512 - h, 5, h); }
  g.fillStyle = D('#2c3466'); for (let x = 10; x < 512; x += 40) g.fillRect(x, 430, 14, 82); g.fillRect(0, 450, 512, 10);
  return tx(c);
}
// heavy curtain: deep violet folds (never pure black), thin lighter crests
function curtainTex() {
  const [c, g] = cv(256, 512);
  g.fillStyle = D('#2a2040'); g.fillRect(0, 0, 256, 512);
  for (let x = 0; x < 256; x += 32) { const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, D('#1c1630')); gr.addColorStop(.5, D('#3e3060')); gr.addColorStop(1, D('#1c1630')); g.fillStyle = gr; g.fillRect(x, 0, 32, 512); }
  g.fillStyle = D('#4a3a6e'); g.fillRect(0, 0, 256, 18);
  return tx(c);
}
// bathroom tiles: square pale mint tiles, thin grout, a darker band with small diamonds at the height of the sink
const M = V(.35, 0, -1.2), BD = V(-1.55, 0, -4), LAMP = V(2.15, 1.28, -3.35), WIN = V(-3.98, 1.55, -1.4);
function buildHouse(scene) {
  const g = new THREE.Group(); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), painted(woodTex({ base: '#9a6a48', plank: 64, rep: [4, 4] }))); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0); g.add(floor);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), painted(carpetTex({ base: '#8a3a4a', band: '#e0b060', rows: 3 }))); rug.rotation.x = -Math.PI / 2; rug.position.set(.4, .006, -1.6); g.add(rug);
  const wp = (w, h) => painted(damaskTex({ rep: [w / .6, h / .6] }));
  // back wall with the basement door opening
  const wph = () => painted(damaskTex({ rep: [1 / .6, 1 / .6] }));     // ShapeGeometry uv = metres
  const back = holedWall(8.4, 2.9, [BD.x - .48, .005, BD.x + .48, 2.12], wph()); back.position.set(0, 0, -4); g.add(back);
  // left wall with the window
  const left = holedWall(8, 2.9, [-WIN.z - .55, .95, -WIN.z + .55, 2.15], wph()); left.rotation.y = Math.PI / 2; left.position.set(-4, 0, 0); g.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(8, 2.9), wp(8, 2.9)); right.rotation.y = -Math.PI / 2; right.position.set(4, 1.45, 0); g.add(right);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.9), wp(8.4, 2.9)); front.rotation.y = Math.PI; front.position.set(0, 1.45, 4); g.add(front);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), flat('#5a5a7e')); ceil.rotation.x = Math.PI / 2; ceil.position.y = 2.9; g.add(ceil);
  // wainscot: wood panels below a chair rail, PROUD of every wall; a skirting board
  const wain = (w, rep) => painted(woodTex({ base: '#7a4e3a', plank: 96, vertical: true, rep }));
  const rail = flat('#d8c8a8'), skirt = flat('#5a3a32');
  const strips = [[[-4.2, -2.03], -4, 0], [[-1.07, 4.2], -4, 0]];
  for (const [[x0, x1], z] of strips) { const w = x1 - x0, m = new THREE.Mesh(new THREE.BoxGeometry(w, .9, .04), wain(w, [w / 1.2, 1])); m.position.set((x0 + x1) / 2, .45, z + .03); g.add(m); box(w, .07, .07, rail, (x0 + x1) / 2, .93, z + .05, g); box(w, .14, .05, skirt, (x0 + x1) / 2, .07, z + .06, g); }
  for (const [z0, z1] of [[-4, WIN.z - .7], [WIN.z + .7, 4]]) { const w = z1 - z0, m = new THREE.Mesh(new THREE.BoxGeometry(.04, .9, w), wain(w, [w / 1.2, 1])); m.position.set(-3.97, .45, (z0 + z1) / 2); g.add(m); box(.07, .07, w, rail, -3.95, .93, (z0 + z1) / 2, g); }
  { const m = new THREE.Mesh(new THREE.BoxGeometry(.04, .9, 8), wain(8, [8 / 1.2, 1])); m.position.set(3.97, .45, 0); g.add(m); box(.07, .07, 8, rail, 3.95, .93, 0, g); }
  box(8.4, .1, .1, flat('#d8c8a8'), 0, 2.85, -3.96, g);   // crown moulding
  box(.12, .18, .06, flat('#c8a050'), -.55, 1.85, -3.95, g); { const sh = cyl(.06, .1, .16, new THREE.MeshBasicMaterial({ color: HDR(2.6, 1.9, 1.0) }), -.55, 2.0, -3.85, g, 16); sh.userData.noShadow = true; }
  dyn.sconceGlow = glow(scene, [-.55, 2.0, -3.84], '#ffc070', .45, .5);
  // the basement door: a frame, a hinged leaf (hinge on the left), a brass knob; behind it a dark stairwell going down
  const frameM = flat('#e8dcc0');
  box(.1, 2.2, .12, frameM, BD.x - .53, 1.1, -3.96, g); box(.1, 2.2, .12, frameM, BD.x + .53, 1.1, -3.96, g); box(1.16, .12, .12, frameM, BD.x, 2.18, -3.96, g);
  const hinge = new THREE.Group(); hinge.position.set(BD.x - .47, 0, -3.99); g.add(hinge); dyn.door = hinge;
  const leafM = painted(woodTex({ base: '#8a5a3e', plank: 128, vertical: true, rep: [1, 1] }));
  const leaf = box(.93, 2.1, .05, leafM, .465, 1.05, 0, hinge);
  for (const [y, hgt] of [[1.55, .8], [.55, .8]]) box(.7, hgt, .02, flat('#9a6a4a'), .465, y, .035, hinge);
  dyn.knob = cyl(.035, .035, .08, flat('#e8b84a'), .82, 1.02, .06, hinge, 12); dyn.knob.rotation.x = Math.PI / 2;
  void leaf;
  // the stairwell behind: dark navy walls, steps going down, a cold light from below
  const sw = new THREE.Group(); g.add(sw);
  const navy = flat('#2a2c56');
  box(.06, 2.9, 3, navy, BD.x - .55, 1.45, -5.5, sw); box(.06, 2.9, 3, navy, BD.x + .55, 1.45, -5.5, sw); box(1.2, 2.9, .06, navy, BD.x, 1.45, -7, sw);
  for (let i = 0; i < 6; i++) box(1.04, .18, .3, flat(shade('#5a4a5a', 1 - i * .1)), BD.x, -.09 - i * .18, -4.25 - i * .28, sw);
  dyn.below = new THREE.PointLight('#6a8aff', 0, 4, 1.5); dyn.below.position.set(BD.x, -.6, -5.2); g.add(dyn.below);
  // the light under the door: a thin glowing strip on the floor
  dyn.gap = new THREE.Mesh(new THREE.PlaneGeometry(.9, .12), addBlend(new THREE.MeshBasicMaterial({ color: HDR(1.2, .9, .5), transparent: true, opacity: 0 }))); dyn.gap.rotation.x = -Math.PI / 2; dyn.gap.position.set(BD.x, .008, -3.9); dyn.gap.layers.set(1); g.add(dyn.gap);
  // the window: frame, mullions, a night view behind, curtains
  box(.12, .1, 1.3, frameM, -3.95, .9, WIN.z, g); box(.12, .1, 1.3, frameM, -3.95, 2.2, WIN.z, g);
  box(.12, 1.3, .1, frameM, -3.95, 1.55, WIN.z - .6, g); box(.12, 1.3, .1, frameM, -3.95, 1.55, WIN.z + .6, g);
  box(.05, 1.2, .05, frameM, -3.97, 1.55, WIN.z, g); box(.05, .05, 1.1, frameM, -3.97, 1.55, WIN.z, g);
  const view = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: nightWindowTex(), color: HDR(1.15, 1.15, 1.2) })); view.rotation.y = Math.PI / 2; view.position.set(-4.4, 1.55, WIN.z); view.userData.noShadow = true; g.add(view);
  dyn.curt = [-1, 1].map(s => { const cu = box(.08, 1.7, 1, painted(curtainTex()), -3.84, 1.45, WIN.z + s * .78, g); cu.scale.z = .32; cu.userData.noShadow = true; cu.userData.side = s; return cu; });
  box(.1, .05, 2.1, flat('#5a3a32'), -3.86, 2.32, WIN.z, g);
  // the sideboard with the photo and a candle; the side table with the lamp; an armchair
  box(1.5, .82, .48, painted(woodTex({ base: '#6a4232', plank: 64, rep: [1, 1] })), .55, .41, -3.7, g); box(1.56, .05, .52, flat('#4a2e28'), .55, .845, -3.7, g);
  cyl(.035, .035, .2, flat('#f2ead8'), .95, .97, -3.6, g, 12);
  dyn.candle = new THREE.Mesh(new THREE.ConeGeometry(.022, .07, 10), new THREE.MeshBasicMaterial({ color: HDR(3.2, 2.0, .7) })); dyn.candle.position.set(.95, 1.11, -3.6); dyn.candle.userData.noShadow = true; g.add(dyn.candle);
  cyl(.06, .08, .03, flat('#c8b890'), .95, .86, -3.6, g, 12);
  for (let i = 0; i < 3; i++) box(.14 + i * .02, .2 - i * .03, .1, flat(['#4a7ab0', '#c8a050', '#5a9a7a'][i]), 1.05 + i * .17 - .05, .95 - i * .015, -3.78, g);
  box(.6, .6, .5, flat('#5a3a32'), LAMP.x, .3, LAMP.z, g); cyl(.07, .1, .5, flat('#d8c8a8'), LAMP.x, .85, LAMP.z, g, 16);
  const shadeM = new THREE.MeshBasicMaterial({ color: HDR(2.4, 1.75, .95), side: THREE.DoubleSide }); dyn.shadeM = shadeM;
  const lsh = cyl(.16, .26, .3, shadeM, LAMP.x, 1.25, LAMP.z, g, 24); lsh.material = shadeM; lsh.userData.noShadow = true;
  dyn.lampGlow = glow(scene, [LAMP.x, 1.25, LAMP.z], '#ffc070', .9, .55);
  const ac = new THREE.Group(); ac.position.set(2.75, 0, -1.6); ac.rotation.y = -.7; g.add(ac);
  const acM = flat('#4a6aa0');
  box(.95, .42, .85, acM, 0, .25, 0, ac); box(.95, .8, .2, acM, 0, .75, -.36, ac); for (const s of [-1, 1]) box(.16, .3, .85, flat('#3a5a8a'), s * .46, .55, 0, ac);
  // a picture frame on the right wall and a clock: pattern up high, away from heads
  box(.03, .7, .9, flat('#8a6a3a'), 3.96, 1.75, -2.2, g); { const p = new THREE.Mesh(new THREE.PlaneGeometry(.78, .58), painted(nightWindowTex())); p.rotation.y = -Math.PI / 2; p.position.set(3.94, 1.75, -2.2); g.add(p); }
  cyl(.2, .2, .05, flat('#f2ead8'), 2.6, 2.2, -3.95, g, 24).rotation.x = Math.PI / 2;
  // lights: the lamp is the key (warm point, shadows); the moon through the window (cool spot); a low blue fill
  const L = new THREE.Group();
  dyn.hemi = new THREE.HemisphereLight('#7c8cf0', '#3a3060', 1.15); L.add(dyn.hemi);
  dyn.lampL = pointKey('#ffc880', 9, [LAMP.x, 1.3, LAMP.z + .1], { far: 12 }); L.add(dyn.lampL);
  dyn.moon = keySpot('#9fb4ff', 2.2, [-9, 4.6, -1.0], [0, 0, -1.6], .32, { near: 3, far: 20, size: 2048 }); L.add(dyn.moon); L.add(dyn.moon.target);
  const sc = dyn.scL = new THREE.PointLight('#ffc070', 3.2, 4.5, 1.3); sc.position.set(-.55, 1.95, -3.7); L.add(sc);
  const cl = new THREE.PointLight('#ffb060', 1.2, 2.2, 1.6); cl.position.set(.95, 1.2, -3.45); L.add(cl);
    scene.add(L); sets.house = { g, L };
  shadows(g);
  view.castShadow = false;
}

// ---------------------------------------------------------------- THE PHOTOS (drawn canvases, 360 x 480, portrait)
const INK = '#2a1a2c', HAIR = '#8a3a2a';
// a small egg-head person standing at (x, y = feet), s px tall. age 0 = a baby bundle, 1 = toddler, 2 = child, 3 = adult
function person(g, x, y, s, { age = 3, cloth = '#4a9a8a', expr = 'smile', hat = null, look = 0 } = {}) {
  const lw = Math.max(1.5, s * .018);
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = D(INK);
  const hw = s * (age >= 3 ? .3 : .36), hh = hw * .93, hy = y - s + hh * .55;
  // hair behind (long, auburn)
  g.fillStyle = D(HAIR); g.beginPath(); g.ellipse(x, hy + hh * (age >= 3 ? .55 : .2), hw * .62, hh * (age >= 3 ? 1.05 : .6), 0, 0, 6.29); g.fill();
  // legs, body, arms
  const by0 = hy + hh * .45, by1 = y - s * .3;
  g.lineWidth = lw * 1.4; g.beginPath(); g.moveTo(x - s * .05, by1); g.lineTo(x - s * .06, y); g.moveTo(x + s * .05, by1); g.lineTo(x + s * .06, y); g.stroke();
  g.lineWidth = lw * 1.4; g.beginPath(); g.moveTo(x - s * .12, by0 + s * .05); g.lineTo(x - s * .2, by1); g.moveTo(x + s * .12, by0 + s * .05); g.lineTo(x + s * .2, by1); g.stroke();
  g.fillStyle = D(cloth); g.lineWidth = lw; g.beginPath(); g.roundRect(x - s * .13, by0, s * .26, by1 - by0, s * .05); g.fill(); g.stroke();
  // head
  g.fillStyle = D('#ffffff'); g.lineWidth = lw * 1.2; g.beginPath(); g.ellipse(x, hy, hw / 2, hh / 2, 0, 0, 6.29); g.fill(); g.stroke();
  g.fillStyle = D(HAIR); g.beginPath(); g.ellipse(x, hy - hh * .3, hw * .5, hh * .24, 0, Math.PI, 0); g.fill();
  face(g, x + look * hw * .08, hy, hw, expr, lw);
  if (hat === 'party') { g.fillStyle = D('#e86a8a'); g.beginPath(); g.moveTo(x - hw * .2, hy - hh * .4); g.lineTo(x + hw * .05, hy - hh * 1.05); g.lineTo(x + hw * .25, hy - hh * .38); g.closePath(); g.fill(); g.lineWidth = lw; g.stroke(); }
}
function face(g, x, y, hw, expr, lw) {
  g.fillStyle = D(INK); g.strokeStyle = D(INK);
  const ex = hw * .14, ey = y - hw * .02, er = hw * .055;
  for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * ex, ey, er, 0, Math.PI); g.fill(); g.lineWidth = lw * .8; g.beginPath(); g.moveTo(x + s * ex - er * 1.2, ey); g.lineTo(x + s * ex + er * 1.2, ey); g.stroke(); }
  g.lineWidth = lw; g.beginPath();
  if (expr === 'smile') g.arc(x, y + hw * .1, hw * .12, .3, Math.PI - .3);
  else if (expr === 'flat') { g.moveTo(x - hw * .08, y + hw * .2); g.lineTo(x + hw * .08, y + hw * .2); }
  else if (expr === 'scared') { g.ellipse(x, y + hw * .2, hw * .05, hw * .07, 0, 0, 6.29); }
  g.stroke();
}
// a baby: a white bundle with a tiny egg face
function baby(g, x, y, s) {
  g.fillStyle = D('#f2eef8'); g.strokeStyle = D(INK); g.lineWidth = Math.max(1.5, s * .03);
  g.beginPath(); g.ellipse(x, y, s * .55, s * .32, -.2, 0, 6.29); g.fill(); g.stroke();
  g.fillStyle = D('#ffffff'); g.beginPath(); g.ellipse(x - s * .3, y - s * .06, s * .2, s * .18, 0, 0, 6.29); g.fill(); g.stroke();
  g.fillStyle = D(INK); for (const d of [-.08, .06]) { g.beginPath(); g.arc(x - s * .3 + d * s, y - s * .07, s * .02, 0, 6.29); g.fill(); }
}
// the figure: tall, thin, dark violet (never black), long arms, two small pale eyes. pose: 'stand' | 'hold' | 'open'
function figure(g, x, y, s, pose = 'stand', alpha = 1) {
  g.save(); g.globalAlpha = alpha;
  g.fillStyle = D('#1a1430'); g.strokeStyle = D('#3e3266'); g.lineWidth = Math.max(1.2, s * .012); g.lineJoin = 'round'; g.lineCap = 'round';
  const hw = s * .13, top = y - s, sh = top + s * .2;
  g.beginPath(); g.ellipse(x, top + hw * .75, hw * .55, hw * .8, 0, 0, 6.29); g.fill(); g.stroke();            // head
  g.beginPath(); g.moveTo(x - s * .09, sh); g.quadraticCurveTo(x - s * .11, y - s * .45, x - s * .07, y); g.lineTo(x + s * .07, y); g.quadraticCurveTo(x + s * .11, y - s * .45, x + s * .09, sh); g.closePath(); g.fill(); g.stroke();
  g.lineWidth = Math.max(2, s * .035); g.strokeStyle = D('#1a1430');
  const arm = (sgn, pts) => { g.beginPath(); g.moveTo(x + sgn * s * .08, sh + s * .03); for (const [a, b] of pts) g.lineTo(x + sgn * a * s, top + b * s); g.stroke(); };
  if (pose === 'stand') { arm(-1, [[.14, .55], [.15, .78]]); arm(1, [[.14, .55], [.15, .78]]); }
  if (pose === 'hold') { arm(-1, [[.16, .4], [.02, .45]]); arm(1, [[.18, .42], [.04, .48]]); }
  if (pose === 'open') { arm(-1, [[.2, .24], [.33, .13]]); arm(1, [[.2, .24], [.33, .13]]); }
  g.fillStyle = D('#e8eaff'); for (const s2 of [-1, 1]) { g.beginPath(); g.ellipse(x + s2 * hw * .22, top + hw * .7, hw * .09, hw * .05, 0, 0, 6.29); g.fill(); }
  g.restore();
}
function photoFrame(g, w, h, stamp, draw) {
  g.fillStyle = D('#f4efe4'); g.fillRect(0, 0, w, h);
  const m = 18, ih = h - m - 64;
  g.save(); g.beginPath(); g.rect(m, m, w - 2 * m, ih); g.clip(); g.translate(m, m); draw(g, w - 2 * m, ih); g.restore();
  // a soft vignette and a warm fade: an old print
  const vg = g.createRadialGradient(w / 2, m + ih / 2, ih * .2, w / 2, m + ih / 2, ih * .75); vg.addColorStop(0, 'rgba(255,240,210,0)'); vg.addColorStop(1, 'rgba(60,30,20,.28)'); g.fillStyle = vg; g.fillRect(m, m, w - 2 * m, ih);
  g.fillStyle = D('#ff8a3a'); g.font = '700 20px "Courier New", monospace'; g.textAlign = 'right'; g.fillText(stamp, w - m - 8, m + ih - 10);
  g.strokeStyle = D('#c8c0b0'); g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
}
const sky = (g, w, h, a, b, y = .6) => { const gr = g.createLinearGradient(0, 0, 0, h * y); gr.addColorStop(0, D(a)); gr.addColorStop(1, D(b)); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
const ground = (g, w, h, c, y) => { g.fillStyle = D(c); g.fillRect(0, h * y, w, h * (1 - y)); g.strokeStyle = D(shade(c, .8)); g.lineWidth = 2; g.beginPath(); g.moveTo(0, h * y); g.lineTo(w, h * y); g.stroke(); };
const trees = (g, w, h, y, col = '#3a7a5a') => { for (let i = 0; i < 7; i++) { const x = i * w / 6 + (i % 2) * 14; g.fillStyle = D('#6a4a3a'); g.fillRect(x - 4, h * y - 30, 8, 30); g.fillStyle = D(i % 2 ? col : shade(col, 1.15)); g.beginPath(); g.ellipse(x, h * y - 52, 30, 34, 0, 0, 6.29); g.fill(); g.strokeStyle = D(shade(col, .7)); g.lineWidth = 2; g.stroke(); } };
// k = how far the figure has come toward the camera in the "every year" photos (0 far .. 1 right behind her)
const PHOTOS = {
  me: ['2019', (g, w, h) => { sky(g, w, h, '#a8c8e8', '#d8e8f0', 1); person(g, w * .5, h * 1.55, h * 1.45, { age: 3, cloth: '#4a9a8a', expr: 'smile' }); }],
  park: ["'02", (g, w, h) => { sky(g, w, h, '#8ab8e8', '#cfe4f4'); trees(g, w, h, .55); ground(g, w, h, '#7ab85a', .55); figure(g, w * .8, h * .58, h * .32); person(g, w * .38, h * .93, h * .5, { age: 2, cloth: '#e8a040' }); }],
  cake: ["'03", (g, w, h) => {
    g.fillStyle = D('#e8d8b0'); g.fillRect(0, 0, w, h); g.fillStyle = D('#5a4a6a'); g.fillRect(w * .62, h * .18, w * .3, h * .55); g.strokeStyle = D('#8a6a4a'); g.lineWidth = 6; g.strokeRect(w * .62, h * .18, w * .3, h * .55);
    figure(g, w * .77, h * .73, h * .52);
    ground(g, w, h, '#b07a50', .73);
    person(g, w * .33, h * .98, h * .5, { age: 2, cloth: '#7a8ad8', hat: 'party' });
    g.fillStyle = D('#f4f0f8'); g.fillRect(w * .48, h * .78, w * .34, h * .1); g.strokeStyle = D(INK); g.lineWidth = 2; g.strokeRect(w * .48, h * .78, w * .34, h * .1); g.fillStyle = D('#e86a8a'); g.fillRect(w * .48, h * .8, w * .34, h * .02);
    for (let i = 0; i < 4; i++) { g.fillStyle = D('#f0d040'); g.fillRect(w * .52 + i * w * .07, h * .73, 4, h * .05); g.fillStyle = D('#ffb040'); g.beginPath(); g.arc(w * .52 + i * w * .07 + 2, h * .72, 4, 0, 6.29); g.fill(); } }],
  born: ['DAY 1', (g, w, h) => {
    g.fillStyle = D('#bcd8c8'); g.fillRect(0, 0, w, h); g.fillStyle = D('#e8f0f4'); g.fillRect(w * .08, h * .1, w * .3, h * .25); g.strokeStyle = D('#8aa0a8'); g.lineWidth = 4; g.strokeRect(w * .08, h * .1, w * .3, h * .25);
    ground(g, w, h, '#a8b8c0', .8); g.fillStyle = D('#f4f4fa'); g.fillRect(w * .02, h * .62, w * .36, h * .14); g.strokeStyle = D(INK); g.lineWidth = 2; g.strokeRect(w * .02, h * .62, w * .36, h * .14);
    figure(g, w * .58, h * .95, h * .82, 'hold'); baby(g, w * .58, h * .47, h * .12); }],
  y2: ["'97", (g, w, h) => { sky(g, w, h, '#f0c890', '#f8e0c0'); g.fillStyle = D('#6a9ad8'); g.fillRect(0, h * .45, w, h * .12); ground(g, w, h, '#f0dca0', .57); figure(g, w * .82, h * .5, h * .1); person(g, w * .4, h * .95, h * .42, { age: 1, cloth: '#e86a6a' }); }],
  y3: ["'98", (g, w, h) => { sky(g, w, h, '#a8d0f0', '#e0f0f8'); trees(g, w, h, .5, '#4a8a6a'); ground(g, w, h, '#8ac870', .5); figure(g, w * .15, h * .46, h * .07); person(g, w * .55, h * .95, h * .45, { age: 1, cloth: '#f0c040' }); }],
  y4: ["'99", (g, w, h) => { sky(g, w, h, '#c0c8e0', '#e8ecf4'); ground(g, w, h, '#f4f6fa', .52); for (let i = 0; i < 40; i++) { g.fillStyle = D('#ffffff'); g.beginPath(); g.arc((i * 73) % w, (i * 131) % (h * .5), 3, 0, 6.29); g.fill(); } figure(g, w * .88, h * .5, h * .05); person(g, w * .42, h * .95, h * .47, { age: 2, cloth: '#c84a5a' }); }],
  y10: ["'06", (g, w, h) => { sky(g, w, h, '#90b8e0', '#d8e8f4'); g.fillStyle = D('#d8a878'); g.fillRect(0, h * .2, w, h * .4); g.strokeStyle = D('#8a6a4a'); g.lineWidth = 2; for (let i = 0; i < 6; i++) g.strokeRect(i * w / 6 + 8, h * .26, w / 6 - 16, h * .1); ground(g, w, h, '#8a8aa0', .6); figure(g, w * .78, h * .72, h * .38); person(g, w * .38, h * .97, h * .58, { age: 2, cloth: '#5a8ad8' }); }],
  y16: ["'12", (g, w, h) => { sky(g, w, h, '#e8a080', '#f8d8b0'); trees(g, w, h, .55, '#6a7a5a'); ground(g, w, h, '#9aa870', .55); figure(g, w * .72, h * .92, h * .72); person(g, w * .36, h * 1.05, h * .7, { age: 3, cloth: '#8a5aa8' }); }],
  y22: ["'18", (g, w, h) => { g.fillStyle = D('#d8c8d8'); g.fillRect(0, 0, w, h); g.fillStyle = D('#f0e0b0'); g.fillRect(w * .1, h * .1, w * .25, h * .3); figure(g, w * .62, h * 1.12, h * 1.05); person(g, w * .45, h * 1.18, h * .95, { age: 3, cloth: '#4a9a8a', expr: 'flat' }); }],
};
function drawPhoto(g, w, h, key, burn = 0) {
  const [stamp, draw] = PHOTOS[key];
  photoFrame(g, w, h, stamp, draw);
  if (burn > 0) {                                     // charring creeps in from the bottom corner, a glowing rim
    const r = burn * Math.hypot(w, h) * .9, cx = w * .85, cy = h * 1.02;
    g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(cx, cy, r * .82, 0, 6.29); g.fill(); g.restore();
    const gr = g.createRadialGradient(cx, cy, r * .78, cx, cy, r); gr.addColorStop(0, 'rgba(255,150,40,1)'); gr.addColorStop(.25, 'rgba(70,30,30,.95)'); gr.addColorStop(1, 'rgba(70,30,30,0)');
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 6.29); g.fill(); g.restore();
  }
}
// yesterday's selfie on her phone: her face close, the figure right behind her, arms wide open
function drawSelfie(g, w, h, k) {
  g.fillStyle = D('#101428'); g.fillRect(0, 0, w, h);
  g.fillStyle = D('#dfe8ff'); g.font = '700 26px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('Yesterday  11:52 PM', w / 2, 44);
  const y0 = 70, ph = h - 170;
  g.save(); g.beginPath(); g.rect(0, y0, w, ph); g.clip(); g.translate(0, y0);
  g.fillStyle = D('#5a5a7e'); g.fillRect(0, 0, w, ph); g.fillStyle = D('#46466a'); g.fillRect(0, ph * .7, w, ph * .3);
  g.fillStyle = D('#f0d8a0'); g.fillRect(w * .08, ph * .12, w * .12, ph * .2);
  figure(g, w * .5, ph * 1.02, ph * .82, 'open', .55 + .45 * k);
  person(g, w * .5, ph * 1.78, ph * 1.25, { age: 3, cloth: '#4a9a8a', expr: 'smile', look: -.2 });
  g.restore();
  g.fillStyle = D('#ffffff'); g.beginPath(); g.arc(w / 2, h - 52, 30, 0, 6.29); g.fill();
}

// ---------------------------------------------------------------- TABLE, ALBUM, PHOTOS, BIN, PHONE, THE FIGURE
const TOP = .76, PW = .18, PH = .24;
const B = V(1.05, 0, -1.45);                  // the bin
const WF = V(.62, 0, -1.75);                  // her, at the bin
const WT = V(-.6, 0, -3.1);                   // her, behind the table
const WS = V(-2.45, 0, -1.05);                // her, by the window, with the phone (yesterday)
const FIG = V(-.2, 0, -2.75);                 // the figure behind her at the end
const SPOT = {                                // where each print lies on the table (x, z, turn)
  park: [-1.37, -2.38, .02], cake: [-.93, -2.38, -.03], born: [-.42, -2.45, .1],
  y2: [-1.5, -1.98, .03], y3: [-1.24, -1.98, -.04], y4: [-.98, -1.98, .02], y10: [-.72, -1.98, -.03], y16: [-.46, -1.98, .04], y22: [-.2, -1.98, -.02],
};
const SP = k => V(SPOT[k][0], TOP + .012, SPOT[k][1]);
function photoCard(key) {
  const m = screenCard(PW, PH, 360, (g, w, h, burn) => { g.clearRect(0, 0, w, h); drawPhoto(g, w, h, key, burn); }, { gain: 1.05 });
  m.material.transparent = true; m.material.alphaTest = .05; m.paint('0', 0);
  return m;
}
function buildProps(scene) {
  const g = new THREE.Group(); sets.house.g.add(g);
  // the table
  const wood = painted(woodTex({ base: '#8a5a40', plank: 64, rep: [2, 1] }));
  box(2.1, .05, 1.0, wood, -.75, TOP - .025, -2.25, g);
  for (const [x, z] of [[-1.72, -2.68], [.22, -2.68], [-1.72, -1.82], [.22, -1.82]]) box(.06, TOP - .05, .06, flat('#5a3a2e'), x, (TOP - .05) / 2, z, g);
  // the album, open: two pages on a dark cover
  box(.9, .03, .6, flat('#5a2e3a'), -1.15, TOP + .015, -2.38, g);
  box(.42, .008, .54, flat('#f2ead8'), -1.37, TOP + .034, -2.38, g); box(.42, .008, .54, flat('#efe6d2'), -.93, TOP + .034, -2.38, g);
  // the prints
  dyn.cards = {};
  for (const k of Object.keys(SPOT)) {
    const c = photoCard(k); c.rotation.set(-Math.PI / 2, 0, SPOT[k][2]); c.position.copy(SP(k)); if (['park', 'cake'].includes(k)) c.position.y += .03; g.add(c); dyn.cards[k] = c;
  }
  // a box of loose prints at the table's end
  box(.3, .12, .22, flat('#c8a070'), .05, TOP + .06, -2.55, g);
  // the bin: dark metal, ash, flames (HDR cones), its own flickering light
  const bin = new THREE.Group(); bin.position.copy(B); g.add(bin);
  const binM = flat('#5a5e7a');
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(.2, .16, .46, 24, 1, true), binM); wall.position.y = .23; wall.material.side = THREE.DoubleSide; bin.add(wall);
  cyl(.16, .16, .02, flat('#2e2a3a'), 0, .01, 0, bin, 24); cyl(.18, .18, .04, flat('#3a2e34'), 0, .3, 0, bin, 24);
  for (const y of [.12, .34]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.19 - (.34 - y) * .08, .008, 6, 32), flat('#7a7e9a')); r.rotation.x = Math.PI / 2; r.position.y = y; bin.add(r); }
  dyn.flames = [];
  for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.05 + hash(i, 1) * .04, .22 + hash(i, 2) * .18, 10), new THREE.MeshBasicMaterial({ color: i % 2 ? HDR(2.2, 1.0, .3) : HDR(2.4, 1.5, .5) })); const a = i * 2.4, r = i ? .08 : 0; f.position.set(Math.cos(a) * r, .42, Math.sin(a) * r); f.userData.noShadow = true; f.userData.base = f.position.y; bin.add(f); dyn.flames.push(f); }
  dyn.fireGlow = glow(scene, [B.x, .62, B.z], '#ff9a40', .55, .5);
  dyn.fireL = pointKey('#ff9a50', 7, [B.x, .75, B.z], { far: 12 }); sets.house.L.add(dyn.fireL);
  dyn.phoneL = new THREE.PointLight('#9fd8ff', 0, 1.5, 2); sets.house.L.add(dyn.phoneL);
  shadows(g);
  for (const c of Object.values(dyn.cards)) c.castShadow = false;
  dyn.flames.forEach(f => f.castShadow = false);
  // the print she holds over the fire (two of them, one after the other)
  dyn.held = photoCard('me'); dyn.held.layers.set(1); scene.add(dyn.held);
  dyn.drop = photoCard('me'); dyn.drop.layers.set(1); scene.add(dyn.drop);
  // the phone (yesterday): dark body, the selfie on its screen
  dyn.phone = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(.085, .17, .012), flat('#2c3456')); dyn.phone.add(body);
  dyn.phone.scr = screenCard(.076, .155, 520, drawSelfie, { gain: 1.0 }); dyn.phone.scr.position.z = .0065; dyn.phone.add(dyn.phone.scr);
  dyn.phone.traverse(o => { if (o.isMesh) o.layers.set(1); }); scene.add(dyn.phone);
  // the figure in the room at the end: a drawn card, arms wide open, two pale eyes
  const [fc, fg] = cv(700, 1024); figure(fg, 350, 1010, 1000, 'open');
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(1.5, 2.2); geo.translate(0, 1.1, 0);
  dyn.fig = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: ft, transparent: true, alphaTest: .05, side: THREE.DoubleSide, color: HDR(.9, .9, 1) })); dyn.fig.layers.set(1); scene.add(dyn.fig);
  dyn.figEyes = glow(scene, [0, 0, 0], '#c8d0ff', .12, .8);
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  woman: { hat: 'long', hatBack: true, hairColor: HAIR, cloth: '#4a9a8a', clothDark: '#2f6a5a', height: 1.66, headW: 262, headH: 250 },
};

// ---------------------------------------------------------------- WORDS (by index into voice/words.json)
// 2 burned 4 photo 7 one 9 one. 10 Last 13 looking 17 album 19 noticed 21 In 23 childhood 26 tall 27 figure 31 background
// 32 She 33 checked 36 The 38 figure. 39 She 40 found 43 first 45 Taken 47 day 50 born. 51 The 52 figure... 54 holding
// 58 arms. 59 In 61 photos 64 it 68 farther 70 But 71 every 72 year... 74 came 75 closer 77 Shaking 79 opened 80 yesterday's
// 81 selfie 82 It 84 standing 86 behind 88 Arms 89 wide 90 open 91 As 95 ready 97 hold 100 That's 101 why...
let T, TE;
const NOCAP = typeof location !== 'undefined' && /[?&]nocap=1/.test(location.search);
const over = (k, h = .5, back = .14, fov = 36) => { const p = SP(k); return { pos: [p.x, TOP + h, p.z + back], look: [p.x, TOP, p.z - .005], fov }; };
const phonePos = () => V(WS.x + .2, 1.2, WS.z + .3);

// ---------------------------------------------------------------- CAMERA (whips and glides only)
function cameraPath() {
  const ph = phonePos();
  const keys = [
    // now: a print over the fire -> whip into the flames -> her face in the firelight
    { t: 0, pos: [B.x - .15, 1.42, B.z + 1.75], look: [B.x - .32, 1.08, B.z - .25], fov: 50, creep: .3, drift: .02 },
    { t: T(4) - .05, dur: .3, move: 'whip', pos: [B.x + .04, 1.32, B.z + .42], look: [B.x, .42, B.z], fov: 50, creep: .35, drift: .01 },
    { t: T(7) - .1, dur: .3, move: 'whip', pos: [WF.x + .25, 1.48, WF.z + 1.75], look: [WF.x + .1, 1.3, WF.z], fov: 48, creep: .3, drift: .015 },
    // last month: the table, the lamp on, the album
    { t: T(10) - .1, dur: .34, move: 'whip', pos: [-.2, 1.62, -.45], look: [-.7, 1.0, -2.6], fov: 52, creep: .25, drift: .02 },
    { t: T(19) + .1, dur: 1.0, pos: [-1.15, 1.45, -1.62], look: [-1.15, TOP, -2.4], fov: 46, creep: .3, drift: .01 },
    // the childhood print; push to the figure
    { t: T(21) + .1, dur: .6, ...over('park'), creep: .3, drift: .005 },
    { t: T(27) + .5, dur: 1.0, pos: [SP('park').x + .035, TOP + .3, SP('park').z + .06], look: [SP('park').x + .035, TOP, SP('park').z - .04], fov: 34, creep: .35, drift: .004 },
    // another: the same figure
    { t: T(33), dur: .6, ...over('cake'), creep: .3, drift: .005 },
    { t: T(38) + .1, dur: .6, pos: [SP('cake').x + .03, TOP + .3, SP('cake').z + .05], look: [SP('cake').x + .03, TOP, SP('cake').z - .04], fov: 34, creep: .35, drift: .004 },
    // the first photo: the day she was born; the figure holds her
    { t: T(40) + .1, dur: .6, ...over('born'), creep: .3, drift: .005 },
    { t: T(54), dur: 1.2, pos: [SP('born').x + .012, TOP + .36, SP('born').z + .08], look: [SP('born').x + .012, TOP, SP('born').z - .02], fov: 34, creep: .4, drift: .004 },
    // the years after: farther, then closer again (a glide along the row)
    { t: T(59) + .1, dur: .6, pos: [SP('y3').x, TOP + .62, SP('y3').z + .2], look: [SP('y3').x, TOP, SP('y3').z], fov: 44, creep: .25, drift: .01 },
    { t: T(70) + .1, dur: 1.1, pos: [SP('y16').x, TOP + .62, SP('y16').z + .2], look: [SP('y16').x, TOP, SP('y16').z], fov: 44, creep: .25, drift: .01 },
    { t: T(75) + .1, dur: .6, ...over('y22', .42, .12, 36), creep: .35, drift: .004 },
    // yesterday: by the window with her phone; push into the selfie
    { t: T(77) - .1, dur: .34, move: 'whip', pos: [WS.x + .75, 1.5, WS.z + 1.25], look: [WS.x + .05, 1.38, WS.z], fov: 46, creep: .3, drift: .015 },
    { t: T(81) + .1, dur: .7, pos: [ph.x + .02, ph.y + .02, ph.z + .34], look: [ph.x, ph.y, ph.z], fov: 40, creep: .3, drift: .003 },
    { t: T(88), dur: 1.0, pos: [ph.x + .01, ph.y + .02, ph.z + .3], look: [ph.x, ph.y + .012, ph.z], fov: 40, creep: .4, drift: .002 },
    // that's why: back at the fire, the room behind her
    { t: T(100) - .1, dur: .34, move: 'whip', pos: [WF.x + .55, 1.45, WF.z + 2.3], look: [WF.x - .2, 1.3, WF.z - .6], fov: 52, creep: .3, drift: .015 },
  ];
  for (let i = 1; i < keys.length; i++) if (keys[i].t <= keys[i - 1].t) throw new Error('camera keys out of order at ' + i);
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(T(27) + .1, .4); cp.kick(T(38) + .05, .5); cp.kick(T(52) + .2, .6); cp.kick(T(84) + .1, .6); cp.kick(T(100) + .3, .7);
  return cp;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  W = wordTimes(ctx.words); groups = groupWords(ctx.words);
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#141a36');
  buildHouse(scene); buildProps(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.arm = new Arm3D(scene, cast.woman);
  smokes.embers = new Smoke(scene, { color: '#ffb060', maxPoints: 200, H: ctx.H, additive: true, near: .3 });
  smokes.embers.wisps.push({ n: 60, size: .01, alpha: .9, speed: .35, on: () => dyn.phase === 'now', path: (u, t, i) =>
    [B.x + (hash(i, 1) - .5) * .25 + Math.sin(u * 6 + i) * .05, .45 + u * 1.4, B.z + (hash(i, 2) - .5) * .25 + Math.cos(u * 5 + i) * .05] });
  smokes.smoke = new Smoke(scene, { color: '#b9adb8', maxPoints: 200, H: ctx.H, near: .5 });
  smokes.smoke.wisps.push({ n: 80, size: .5, alpha: .22, speed: .12, on: () => dyn.phase === 'now', path: (u, t, i) =>
    [B.x + Math.sin(u * 4 + i * .3) * .08 * (1 + u * 2), .6 + u * 1.8, B.z + Math.cos(u * 3 + i * .2) * .08 * (1 + u * 2)] });
  dyn.moonBeam = beam(scene, [-4.1, 1.7, WIN.z], [-.8, 0, -1.6], { r0: .5, r1: 1.4, color: '#a8c0ff', strength: .16 });
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['memory', 10], ['born', 51], ['years', 59], ['selfie', 77], ['reveal', 82], ['end', 100]]) cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const i of [4, 7, 10, 77, 100]) cue(T(i) - .15, 'whoosh');
  for (const i of [21, 33, 40, 59, 70]) cue(T(i), 'rise', { dur: .5, g: .4 });
  cue(0, 'fire', { dur: T(10) + .3 }); cue(T(100) - .1, 'fire', { dur: 2.2 });
  cue(T(27) + .1, 'boom', { g: .5 }); cue(T(38) + .05, 'boom', { g: .6 }); cue(T(52) + .2, 'boom', { g: .9 });
  cue(T(52), 'heart', { dur: T(59) - T(52) }); cue(T(79), 'click'); cue(T(82), 'rise', { dur: T(86) - T(82) + .3 }); cue(T(86) + .05, 'boom', { g: 1.0 });
  cue(T(91), 'heart', { dur: T(100) - T(91) }); cue(T(100) + .3, 'boom', { g: 1.1 });
}

// ---------------------------------------------------------------- PER FRAME
const SHADE = '#d4d0ee';
const GRADE = { now: [1.03, .98, .98], mem: [1, .98, 1.02], yest: [.96, .99, 1.06] };
const FACE = { now: [1, .98, .96], mem: [1, .99, .98], yest: [.97, .98, 1] };
const focusOn = (cam, p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const phase = t < T(10) - .12 || t >= T(100) - .2 ? 'now' : t < T(77) - .12 ? 'mem' : 'yest';
  dyn.phase = phase;
  const A = i => T(i) - 2 / FPS, fi = Math.floor(t * FPS);
  const tint = FACE[phase].map((v, i) => v / GRADE[phase][i]);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  cast.woman.hide(); dyn.arm.hide(); dyn.held.visible = dyn.drop.visible = dyn.phone.visible = dyn.fig.visible = dyn.figEyes.visible = false;
  dyn.candle.scale.set(1, 1 + .15 * Math.sin(t * 19) * Math.sin(t * 7.3), 1);
  // lights by phase: the fire now, the lamp last month, the phone yesterday
  const fire = phase === 'now', lamp = phase === 'mem';
  const fl = .8 + .2 * Math.sin(t * 17) * Math.sin(t * 6.3) + .1 * (hash(fi, 4) - .5);
  dyn.fireL.intensity = fire ? 7 * fl : 0; dyn.fireGlow.visible = fire; dyn.fireGlow.scale.setScalar(.55 * fl);
  dyn.flames.forEach((f, i) => { f.visible = fire; f.scale.set(1, .8 + .4 * Math.abs(Math.sin(t * (9 + i) + i)), 1); f.position.y = f.userData.base + .06 * f.scale.y; f.rotation.z = .15 * Math.sin(t * 7 + i); });
  dyn.lampL.intensity = lamp ? 9 : 0; dyn.lampGlow.visible = lamp; dyn.shadeM.color.copy(lamp ? HDR(2.4, 1.75, .95) : HDR(.5, .42, .36));
  dyn.scL.intensity = lamp ? 3.2 : 1.2; dyn.sconceGlow.visible = lamp;
  dyn.hemi.intensity = fire ? .8 : lamp ? 1.15 : .85;
  dyn.phoneL.intensity = 0;
  dyn.fireL.castShadow = fire; dyn.lampL.castShadow = lamp;          // an unlit point light still renders 6 shadow maps
  let look;
  if (phase === 'now') {
    // her at the bin: a print burns in her hand, she lets it fall, takes the next
    const end = t > T(100) - .3;
    const drop1 = T(7) + .05, drop2 = T(9) + .1;
    cast.woman.show(); cast.woman.place(WF.x, 0, WF.z, cam, tint);
    const md = { expr: end ? 'worried' : 'focused', look: end ? .15 : .55, lookY: end ? 0 : .5, gazeX: end ? 0 : .7, gazeY: end ? 0 : .8, brow: end ? .5 : .2, lid: end ? 0 : .15,
      blink: bl(1, drop1, T(100)), armL: [14, 20], noArmR: !end, lit: 1, shade: SHADE, rim: { color: '#ff9a50', a: .45 } };
    cast.woman.draw(md); cast.woman.castFrom(V(B.x, .75, B.z));
    if (!end) {
      const hp = V(B.x - .12, 1.0, B.z + .02);
      const sinceTake = t < drop1 ? t + 1.2 : t < drop2 ? t - drop1 : t - drop2;
      const burn = Math.min(.55, sinceTake * .3);
      dyn.held.visible = true; dyn.held.position.copy(hp).add(V(0, .1, 0)); dyn.held.lookAt(cam.position); dyn.held.rotateZ(-.25);
      dyn.held.paint(`h${Math.round(burn * 30)}-${t < drop1 ? 0 : t < drop2 ? 1 : 2}`, burn);
      if (t > drop2 + .9) dyn.held.visible = false;
      dyn.arm.set(1, dyn.held.visible ? hp.clone().add(V(0, .0, .01)) : cast.woman.toWorld(90, 600), { sag: .05, tint });
      // the print that falls: tumbles into the flames and curls away
      for (const d0 of [drop1, drop2]) if (t > d0 && t < d0 + .7) {
        const k = (t - d0) / .7; dyn.drop.visible = true;
        dyn.drop.position.set(B.x - .12 + .1 * k, 1.1 - .7 * k * k, B.z + .02); dyn.drop.rotation.set(-k * 1.2, .4, k * 2);
        dyn.drop.paint(`d${Math.round(k * 20)}`, .5 + k * .5);
      }
    }
    // the figure in the dark behind her, at the very end
    if (end) {
      const k = ramp(t, T(100) + .2, T(101) + .4);
      dyn.fig.visible = true; dyn.fig.position.copy(FIG); dyn.fig.rotation.y = Math.atan2(cam.position.x - FIG.x, cam.position.z - FIG.z);
      dyn.fig.material.opacity = k; dyn.fig.material.transparent = true;
      dyn.figEyes.visible = k > .6; dyn.figEyes.position.set(FIG.x, 2.13, FIG.z + .02);
    }
    look = t < T(4) - .05 ? focusOn(cam, V(B.x - .12, 1.1, B.z), 5, .5) : end ? focusOn(cam, V(FIG.x, 1.5, FIG.z), 4, 1.6) : { focus: 4, coc: 0, range: 6 };
    Object.assign(look, { sat: 1.12, lift: [.1, .07, .13], bloom: 1.0, vignette: .42 });
  } else if (phase === 'mem') {
    // last month: behind the table, turning the album's pages, then frozen
    cast.woman.show(); cast.woman.place(WT.x, 0, WT.z, cam, tint);
    const saw = t > A(19);
    cast.woman.draw({ expr: saw ? (t > A(52) ? 'surprised' : 'worried') : 'neutral', look: .1, lookY: .6, gazeY: 1, brow: saw ? .8 : 0, sweat: t > A(52) ? .8 : 0, blink: bl(2, A(19), A(52)),
      armL: [30, 60], armR: [30, 60], lit: 1, shade: SHADE, rim: { color: '#ffc880', a: .3 } });
    cast.woman.castFrom(V(LAMP.x, 1.3, LAMP.z));
    look = t < T(21) ? { focus: 4, coc: 0, range: 6 } : focusOn(cam, V(cam.position.x, TOP, cam.position.z - .1), 4, .12);
    Object.assign(look, { sat: 1.08, lift: [.09, .08, .15], bloom: .85, vignette: .34 + (t > T(51) ? .1 : 0) });
  } else {
    // yesterday: by the window, the phone in her right hand, its cold light on her face
    const ph = phonePos();
    cast.woman.show(); cast.woman.place(WS.x, 0, WS.z, cam, tint);
    cast.woman.draw({ expr: t > A(84) ? 'surprised' : 'worried', look: .2, lookY: .4, gazeY: .8, brow: .8, sweat: 1, blink: bl(3, A(79), A(84)), armL: [14, 20], noArmR: true, lit: 1, shade: '#c8d4f4', rim: { color: '#9fd8ff', a: .4 } });
    cast.woman.castFrom(V(-9, 4.6, -1.0));
    const shake = Math.sin(t * 43) * .0025 + Math.sin(t * 29) * .002;
    dyn.phone.visible = true; dyn.phone.position.copy(ph).add(V(shake, shake * .6, 0)); dyn.phone.lookAt(cam.position);
    const k = ramp(t, T(82), T(88));
    dyn.phone.scr.paint(Math.round(k * 20), k);
    dyn.arm.set(1, ph.clone().add(V(0, -.095, -.02)), { sag: .05, tint });
    dyn.phoneL.position.copy(ph).add(V(0, .05, .15)); dyn.phoneL.intensity = 1.8;
    look = t > T(81) ? focusOn(cam, ph, 5, .2) : { focus: 4, coc: 0, range: 6 };
    Object.assign(look, { sat: 1.05, lift: [.07, .08, .17], bloom: .9, vignette: .4 });
  }
  for (const s of Object.values(smokes)) s.update(t);
  dyn.moonBeam.material.uniforms.uT.value = t;
  look.tint = GRADE[phase];
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (t >= T(86) + .05 && t < T(86) + .05 + 2 / FPS) ? .25 : (t >= T(100) + .3 && t < T(100) + .3 + 2 / FPS) ? .3 : 0;
  look.captions = false;
  return look;
}

// "LAST MONTH" / "YESTERDAY", the captions, a SUBSCRIBE button at the end
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Wd / 1080;
  if (NOCAP) return;
  const lab = dyn.phase === 'mem' ? 'LAST MONTH' : dyn.phase === 'yest' && t < T(81) ? 'YESTERDAY' : null;
  if (lab) {
    g.save(); g.font = `900 ${50 * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(20,14,30,.55)'; g.fillText(lab, Wd / 2 + 4 * s, 264 * s); g.fillStyle = 'rgba(245,240,255,.95)'; g.fillText(lab, Wd / 2, 260 * s); g.restore();
  }
  drawCaption(g, groups, t, Wd, H);
  const t0 = TE(101) + .15;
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
