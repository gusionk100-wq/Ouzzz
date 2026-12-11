// Kayip (The Missing) — an English horror short in the egg-head style. Fiction, the user's own script.
// His girlfriend vanished two years ago. Last night she knocked on his door, wearing the necklace he gave her.
// "I was only gone for one night." His phone: two years ago today, the same face. She never blinks.
// "You shouldn't have let me in." Her eyes turn red. Outside the window: hundreds of the missing, backs turned.
// "They've been looking for me too." Every one of them turns toward his window.
// One set: HOUSE (the living room of bodrum/ayna/foto/gazete/kat8 at night; his front door opens onto a porch;
// the left window looks onto a foggy yard full of people). No hard cuts: glides; whips (16 blurred passes) are few.
import * as THREE from 'three';
import { stoneTex, woodTex, carpetTex, tileTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D, holedWall } from '/engine/src/vista.js';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, beam, glow, addBlend } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';

export const NAME = 'kayip';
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
  // the porch behind the door: boards, two posts, a roof plank, a lamp; the yard and the fog beyond
  const por = new THREE.Group(); g.add(por);
  const pb = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), painted(woodTex({ base: '#6a5a5a', plank: 64, rep: [2, 2] }))); pb.rotation.x = -Math.PI / 2; pb.position.set(BD.x, .004, -4.9); por.add(pb);
  for (const x of [-1.15, 1.15]) box(.12, 2.6, .12, flat('#e8dcc0'), BD.x + x, 1.3, -5.75, por);
  box(2.5, .14, 1.9, flat('#4a4458'), BD.x, 2.66, -4.95, por);
  { const b = cyl(.05, .07, .1, new THREE.MeshBasicMaterial({ color: HDR(2.6, 2.1, 1.3) }), BD.x, 2.54, -4.75, por, 12); b.userData.noShadow = true; }
  dyn.porchL = new THREE.PointLight('#ffd090', 3.2, 4.5, 1.6); dyn.porchL.position.set(BD.x, 2.4, -4.75); por.add(dyn.porchL);
  dyn.porchGlow = glow(scene, [BD.x, 2.5, -4.75], '#ffd090', .5, .6);
    // the light under the door: a thin glowing strip on the floor
  dyn.gap = new THREE.Mesh(new THREE.PlaneGeometry(.9, .12), addBlend(new THREE.MeshBasicMaterial({ color: HDR(1.2, .9, .5), transparent: true, opacity: 0 }))); dyn.gap.rotation.x = -Math.PI / 2; dyn.gap.position.set(BD.x, .008, -3.9); dyn.gap.layers.set(1); g.add(dyn.gap);
  // the window: frame, mullions, a night view behind, curtains
  box(.12, .1, 1.3, frameM, -3.95, .9, WIN.z, g); box(.12, .1, 1.3, frameM, -3.95, 2.2, WIN.z, g);
  box(.12, 1.3, .1, frameM, -3.95, 1.55, WIN.z - .6, g); box(.12, 1.3, .1, frameM, -3.95, 1.55, WIN.z + .6, g);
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
}

const INK = '#2a1a2c', HAIR = '#8a3a2a';
// a small egg-head person standing at (x, y = feet), s px tall. age 0 = a baby bundle, 1 = toddler, 2 = child, 3 = adult
function person(g, x, y, s, { age = 3, cloth = '#4a9a8a', expr = 'smile', hat = null, look = 0, hair = HAIR, short = false, glasses = false } = {}) {
  const lw = Math.max(1.5, s * .018);
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = D(INK);
  const hw = s * (age >= 3 ? .3 : .36), hh = hw * .93, hy = y - s + hh * .55;
  // hair behind (long, auburn)
  if (!short) { g.fillStyle = D(hair); g.beginPath(); g.ellipse(x, hy + hh * (age >= 3 ? .55 : .2), hw * .62, hh * (age >= 3 ? 1.05 : .6), 0, 0, 6.29); g.fill(); }
  // legs, body, arms
  const by0 = hy + hh * .45, by1 = y - s * .3;
  g.lineWidth = lw * 1.4; g.beginPath(); g.moveTo(x - s * .05, by1); g.lineTo(x - s * .06, y); g.moveTo(x + s * .05, by1); g.lineTo(x + s * .06, y); g.stroke();
  g.lineWidth = lw * 1.4; g.beginPath(); g.moveTo(x - s * .12, by0 + s * .05); g.lineTo(x - s * .2, by1); g.moveTo(x + s * .12, by0 + s * .05); g.lineTo(x + s * .2, by1); g.stroke();
  g.fillStyle = D(cloth); g.lineWidth = lw; g.beginPath(); g.roundRect(x - s * .13, by0, s * .26, by1 - by0, s * .05); g.fill(); g.stroke();
  // head
  g.fillStyle = D('#ffffff'); g.lineWidth = lw * 1.2; g.beginPath(); g.ellipse(x, hy, hw / 2, hh / 2, 0, 0, 6.29); g.fill(); g.stroke();
  g.fillStyle = D(hair); g.beginPath(); g.ellipse(x, hy - hh * .3, hw * .5, hh * .24, 0, Math.PI, 0); g.fill();
  face(g, x + look * hw * .08, hy, hw, expr, lw);
  if (glasses) { g.strokeStyle = D(INK); g.lineWidth = lw * .8; for (const sg of [-1, 1]) { g.beginPath(); g.arc(x + look * hw * .08 + sg * hw * .14, hy - hw * .02, hw * .1, 0, 6.29); g.stroke(); } }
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
function phone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(.085, .17, .012), flat('#2c3456')); body.userData.noShadow = true; g.add(body);
  g.scr = screenCard(.076, .155, 320, drawPhone, { gain: 1.3 }); g.scr.position.z = .0065; g.add(g.scr);
  g.traverse(o => { if (o.isMesh) o.layers.set(1); });
  return g;
}

// ---------------------------------------------------------------- HER (drawn): long auburn hair, a pale blue dress, the ruby necklace
const HER = { cloth: '#9ab8d8', hair: '#7a3a2a' };
function herPhoto(g, w, h, bg = '#e8d8b8') {
  g.fillStyle = D(bg); g.fillRect(0, 0, w, h);
  g.fillStyle = D(shade(bg, .85)); g.fillRect(0, h * .78, w, h * .22);
  const s = h * 2.2, x = w * .5, y = h * 1.95;
  person(g, x, y, s, { age: 3, cloth: HER.cloth, hair: HER.hair, expr: 'smile' });
  // the necklace: a gold chain and a red drop at the chest
  const hw = s * .3, hy = y - s + hw * .93 * .55, by0 = hy + hw * .93 * .45;
  g.strokeStyle = D('#e8c050'); g.lineWidth = Math.max(1.5, s * .006); g.beginPath(); g.moveTo(x - s * .07, by0 + s * .005); g.quadraticCurveTo(x, by0 + s * .07, x + s * .07, by0 + s * .005); g.stroke();
  g.fillStyle = D('#d01838'); g.strokeStyle = D('#8a6a20'); g.lineWidth = Math.max(1, s * .004); g.beginPath(); g.ellipse(x, by0 + s * .062, s * .014, s * .02, 0, 0, 6.29); g.fill(); g.stroke();
}
// the MISSING poster (420 x 600 px = .42 x .6 m)
function drawPoster(g, w, h) {
  g.fillStyle = D('#f2eee2'); g.fillRect(0, 0, w, h);
  g.fillStyle = D('#d01818'); g.font = '900 78px "Arial Black", sans-serif'; g.textAlign = 'center'; g.fillText('MISSING', w / 2, 86);
  g.save(); g.beginPath(); g.rect(50, 112, w - 100, 300); g.clip(); g.translate(50, 112); herPhoto(g, w - 100, 300); g.restore();
  g.strokeStyle = D('#2a1a2c'); g.lineWidth = 3; g.strokeRect(50, 112, w - 100, 300);
  g.fillStyle = D('#2a1a2c'); g.font = '900 30px Arial, sans-serif'; g.fillText('HAVE YOU SEEN HER?', w / 2, 456);
  g.font = '700 22px Arial, sans-serif'; g.fillText('LAST SEEN: DECEMBER 10, 2024', w / 2, 494);
  g.fillText('WEARING A RED NECKLACE', w / 2, 526);
  g.fillStyle = D('#d01818'); g.font = '900 24px Arial, sans-serif'; g.fillText('CALL 555-0142', w / 2, 568);
}
// newspaper clippings
function drawClip(g, w, h, head, sub) {
  g.fillStyle = D('#e6dfcc'); g.fillRect(0, 0, w, h);
  g.fillStyle = D('#2a2430'); g.font = '700 16px Georgia, serif'; g.textAlign = 'left'; g.fillText('THE DAILY COURIER', 14, 26);
  g.fillRect(14, 34, w - 28, 3);
  g.font = '900 30px Georgia, serif'; let y = 72; for (const ln of head) { g.fillText(ln, 14, y); y += 34; }
  g.font = 'italic 17px Georgia, serif'; g.fillText(sub, 14, y + 4);
  g.fillStyle = D('#8a8478'); for (let k = 0; y + 30 + k * 16 < h - 10; k++) g.fillRect(14, y + 26 + k * 16, (w - 28) * (k % 4 === 3 ? .6 : 1), 6);
}
// his phone: the lock screen, then a memory from two years ago today
function drawPhone(g, w, h, k = 0) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D('#2a3070')); gr.addColorStop(1, D('#5a3a6a')); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = D('#ffffff');
  g.font = '600 30px Arial, sans-serif'; g.fillText('Friday, December 11', w / 2, 70);
  g.font = '300 120px Arial, sans-serif'; g.fillText('2:13', w / 2, 160);
  if (k > 0) {
    const y = 250 + (1 - Math.min(1, k * 3)) * 40; g.globalAlpha = Math.min(1, k * 3);
    g.fillStyle = 'rgba(240,240,255,.92)'; g.beginPath(); g.roundRect(16, y, w - 32, 330, 22); g.fill();
    g.fillStyle = D('#5a4a7a'); g.font = '700 20px Arial, sans-serif'; g.fillText('MEMORIES', w / 2, y + 28);
    g.fillStyle = D('#2a2430'); g.font = '900 25px Arial, sans-serif'; g.fillText('2 YEARS AGO TODAY', w / 2, y + 60);
    g.save(); g.beginPath(); g.roundRect(34, y + 84, w - 68, 230, 12); g.clip(); g.translate(34, y + 84); herPhoto(g, w - 68, 230, '#c8d8a8'); g.restore();
    g.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- THE YARD (outside the left window) and THE MISSING
function grassTex() {
  const S2 = 512, [c, g] = cv(S2, S2), R = rng(31);
  g.fillStyle = D('#1e3038'); g.fillRect(0, 0, S2, S2);
  for (let i = 0; i < 2600; i++) { g.strokeStyle = D(R() < .5 ? '#2a4248' : '#16262e', .8); g.lineWidth = 2; const x = R() * S2, y = R() * S2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 6, y - 6 - R() * 8); g.stroke(); }
  return tx(c, [60, 60]);
}
const FOLK = [
  ['#7a5a8a', '#2a2026', true], ['#5a7a9a', '#6a4a2a', false], ['#8a6a4a', '#1e1a24', true], ['#6a8a6a', '#8a5a3a', false],
  ['#9a5a5a', '#3a2a24', true], ['#5a5a7a', '#c8a06a', false], ['#7a7a8a', '#4a3a30', true], ['#4a6a7a', '#2a2430', false],
];
// one of the missing, 128 x 288 px: front = pale face and two dark sockets (the glow is a separate plane), back = hair
function folk(g, w, h, [cloth, hair, short], front) {
  const x = w / 2, s = h * .96, y = h - 4, hw = s * .3, hh = hw * .93, hy = y - s + hh * .55;
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = D(INK); const lw = 3;
  if (!short) { g.fillStyle = D(hair); g.beginPath(); g.ellipse(x, hy + hh * .55, hw * .62, hh * 1.05, 0, 0, 6.29); g.fill(); }
  const by0 = hy + hh * .45, by1 = y - s * .3;
  g.lineWidth = lw * 2.2; g.beginPath(); g.moveTo(x - s * .05, by1); g.lineTo(x - s * .06, y); g.moveTo(x + s * .05, by1); g.lineTo(x + s * .06, y); g.stroke();
  g.beginPath(); g.moveTo(x - s * .12, by0 + s * .05); g.lineTo(x - s * .17, by1); g.moveTo(x + s * .12, by0 + s * .05); g.lineTo(x + s * .17, by1); g.stroke();
  g.fillStyle = D(cloth); g.lineWidth = lw; g.beginPath(); g.roundRect(x - s * .13, by0, s * .26, by1 - by0, s * .05); g.fill(); g.stroke();
  g.fillStyle = D('#e8eaf4'); g.lineWidth = lw * 1.2; g.beginPath(); g.ellipse(x, hy, hw / 2, hh / 2, 0, 0, 6.29); g.fill(); g.stroke();
  if (front) {
    g.fillStyle = D(hair); g.beginPath(); g.ellipse(x, hy - hh * .3, hw * .5, hh * .24, 0, Math.PI, 0); g.fill();
    g.fillStyle = D('#1a1020'); for (const sg of [-1, 1]) { g.beginPath(); g.ellipse(x + sg * hw * .14, hy - hw * .02, hw * .065, hw * .08, 0, 0, 6.29); g.fill(); }
    g.strokeStyle = D(INK); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - hw * .07, hy + hw * .2); g.lineTo(x + hw * .07, hy + hw * .2); g.stroke();
  } else { g.fillStyle = D(hair); g.beginPath(); g.ellipse(x, hy - hh * .02, hw * .5, hh * .5, 0, Math.PI * (short ? .92 : .75), Math.PI * (short ? 2.08 : 2.25)); g.fill(); if (!short) { g.fillRect(x - hw * .5, hy, hw, hh * .9); } }
}
const FW = 128, FH = 288;
function buildYard(scene) {
  const g = new THREE.Group(); scene.add(g); sets.yard = g;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshLambertMaterial({ map: grassTex() })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.02; g.add(ground);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(90, 90, 90, 48, 1, true), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, color: HDR(.9, .9, 1.0), fog: false })); drum.userData.noShadow = true; g.add(drum);
  // a picket fence along the far side of the yard, a road lamp beyond it
  const fm = new THREE.MeshLambertMaterial({ color: '#8a8aa0' });
  for (let z = -16; z <= 14; z += .32) box(.04, .95, .1, fm, -13, .47, z, g);
  box(.04, .07, 30, fm, -13, .75, -1, g); box(.04, .07, 30, fm, -13, .3, -1, g);
  for (const [x, z] of [[-17, -6], [-17, 7]]) { box(.12, 4.2, .12, flat('#3a3a4a'), x, 2.1, z, g); const b = cyl(.18, .1, .2, new THREE.MeshBasicMaterial({ color: HDR(2.4, 2.1, 1.5) }), x + .3, 4.1, z, g, 12); b.userData.noShadow = true; glow(scene, [x + .3, 4.0, z], '#ffd8a0', 1.2, .5); }
  for (const [x, z] of [[-17, -6], [-17, 7]]) { const l = new THREE.PointLight('#ffd0a0', 6, 14, 1.4); l.position.set(x + .3, 3.9, z); g.add(l); }
  const yl = dyn.yardMoon = new THREE.DirectionalLight('#9fb0ff', .9); yl.position.set(-20, 30, 20); g.add(yl);
  // the missing: back and front textures, a glow plane for the eyes
  const texs = FOLK.map(f => [false, true].map(fr => { const [c, cg] = cv(FW, FH); folk(cg, FW, FH, f, fr); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }));
  const [ec, eg] = cv(FW, FH); { const x = FW / 2, s = FH * .96, hw = s * .3, hy = FH - 4 - s + hw * .93 * .55;
    for (const sg of [-1, 1]) { const gr = eg.createRadialGradient(x + sg * hw * .14, hy - hw * .02, 0, x + sg * hw * .14, hy - hw * .02, hw * .1); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(220,235,255,.8)'); gr.addColorStop(1, 'rgba(200,220,255,0)'); eg.fillStyle = gr; eg.fillRect(0, 0, FW, FH); } }
  const eyeT = new THREE.CanvasTexture(ec);
  dyn.folk = [];
  const R = rng(77), add = (x, z, far = false) => {
    const v = Math.floor(R() * FOLK.length), hgt = 1.55 + R() * .3;
    const mats = texs[v].map(t => new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .3, color: new THREE.Color(.62, .66, .86) }));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(hgt * FW / FH, hgt), mats[0]); m.geometry.translate(0, hgt / 2, 0); m.position.set(x, -.02, z); m.userData.noShadow = true;
    const em = new THREE.MeshBasicMaterial({ map: eyeT, transparent: true, depthWrite: false, color: HDR(2.2, 2.3, 2.6), fog: false }); addBlend(em);
    const e = new THREE.Mesh(m.geometry, em); e.position.z = .01; e.visible = false; m.add(e);
    g.add(m); dyn.folk.push({ m, e, mats, em, delay: R() * .5 + (far ? .2 : 0), sway: R() * 6.28, far });
  };
  // in front of the left window: a fan of people out to the fence and beyond it
  for (let i = 0; i < 330; i++) { const d = 3.2 + Math.pow(R(), .8) * 40, x = -4 - d, z = WIN.z + (R() - .5) * d * .95; if (Math.abs(x + 13) < .4) continue; add(x, z); }
  // far behind the porch, in the fog: a few, standing still (seen when the door opens)
  for (let i = 0; i < 9; i++) add(BD.x + (R() - .5) * 26, -26 - R() * 14, true);
  if (THUMB) for (let i = 0; i < 70; i++) { const d = 3 + Math.pow(R(), .7) * 22; add(BD.x + (R() - .5) * d * .9, -4.7 - d, true); }
}

// ---------------------------------------------------------------- THE POSTER WALL (left of the door) and the extras
const POS = V(-2.85, 1.58, -3.975);
function buildExtras(scene) {
  const g = sets.house.g;
  dyn.poster = screenCard(.42, .6, 420, drawPoster, { gain: 1.0 }); dyn.poster.paint('0'); dyn.poster.position.copy(POS); dyn.poster.rotation.z = .02; g.add(dyn.poster);
  const clips = [[['SEARCH FOR', 'MISSING WOMAN', 'CALLED OFF'], 'Police: "No trace of her"', -3.5, 1.95, .3, .34, -.05], [['NO LEADS IN', 'DISAPPEARANCE'], 'Six months later', -3.45, 1.28, .32, .26, .04], [['VOLUNTEERS', 'SEARCH WOODS'], 'Day 3', -2.3, 2.12, .24, .2, .06]];
  for (const [head, sub, x, y, w, h, r] of clips) { const c = screenCard(w, h, 360, (gg, ww, hh) => drawClip(gg, ww, hh, head, sub), { gain: .95 }); c.paint('0'); c.position.set(x, y, -3.978); c.rotation.z = r; g.add(c); }
  // pins
  for (const [x, y] of [[POS.x, POS.y + .28], [-3.5, 2.1], [-3.45, 1.4], [-2.3, 2.21]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), flat('#d02a2a')); p.position.set(x, y, -3.965); g.add(p); }
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { hat: 'hair', hairColor: '#2a2a30', cloth: '#4a8aa0', clothDark: '#2f6070', height: 1.76 },
  her: { hat: 'long', hatBack: true, hairColor: HER.hair, cloth: HER.cloth, clothDark: '#6a88a8', necklace: '#d01838', collar: false, height: 1.64, headW: 262, headH: 250 },
};

// ---------------------------------------------------------------- WORDS (by index into voice/words.json)
// 0 My 1 girlfriend 2 disappeared 4 two 5 years 6 but 7 last 9 she 10 suddenly 11 knocked 14 door 15 The 16 police
// 18 searched 20 but 22 found 24 When 26 opened 28 door 29 she 31 standing 33 wearing 36 necklace 39 given 41 before
// 43 disappeared 44 I 45 hugged 48 asked 50 she'd 52 She 53 smiled 55 said 56 I 59 gone 61 one 62 night 63 I 64 thought
// 67 confused 68 But 69 something 70 strange 74 checked 76 date 79 phone 80 She 81 hadn't 82 aged 84 single 85 day
// 86 We 87 talked 88 until 90 noticed 93 blinked 94 once 95 Then 97 grabbed 99 hand 101 whispered 102 You 103 shouldn't
// 107 in 108 Suddenly 110 eyes 111 turned 112 completely 113 red 114 I 115 stumbled 116 backward 118 looked 121 window
// 122 Hundreds 124 missing 125 people 127 standing 128 outside 129 Then 131 smiled 133 said 134 They've 136 looking
// 139 too 140 And 141 every 143 person 144 outside 145 suddenly 146 turned 147 toward 149 window
let T, TE;
const THUMB = typeof location !== 'undefined' && /[?&]thumb=1/.test(location.search);
const NOCAP = typeof location !== 'undefined' && /[?&]nocap=1/.test(location.search);

// where they stand
const M0 = V(-1.25, 0, -2.6), MK = V(-1.05, 0, -3.3), MB = V(-.7, 0, -3.25);           // him: in the room, at the knob, stepped back
const G0 = V(-1.45, 0, -4.7), GH = V(-1.43, 0, -3.4), MH = V(-1.4, 0, -2.95);             // her on the porch; the hug
const HIM = V(-2.2, 0, -2.6), GF = V(-1.0, 0, -3.3), GF2 = V(-1.38, 0, -3.12), GF3 = V(-1.32, 0, -3.14);          // apart; she leans in
const MW = V(-3.35, 0, -.5), GW = V(-2.45, 0, -1.75);                                     // him at the window; her behind him
const KNOB = V(-1.2, 1.02, -3.93);
const HP = V(-1.72, 1.05, -2.9);                                                         // where she takes his hand

// ---------------------------------------------------------------- CAMERA (glides; two whip pans at the end)
const OUT = [-14, 1.0, -1.4];                                // looking out of the left window
function cameraPath() {
  const keys = [
    // the poster: MISSING; then back to the door: she knocks
    { t: 0, pos: [-2.85, 1.56, -2.98], look: [-2.85, 1.55, -3.98], fov: 44, creep: .12, drift: .006 },
    { t: T(9), dur: 1.0, pos: [-1.9, 1.6, -.8], look: [-1.55, 1.25, -4], fov: 50, creep: .1, drift: .01 },
    // "The police had searched everywhere": his face by the door
    { t: T(18) + .1, dur: 1.0, pos: [-.5, 1.6, -3.55], look: [-1.25, 1.52, -2.6], fov: 52, creep: .12, drift: .006 },
    // he opens the door: over his shoulder; she is there; the necklace; the same necklace on the poster
    { t: T(28), dur: 1.1, pos: [-1.95, 1.62, -2.0], look: [-1.45, 1.45, -4.7], fov: 46, creep: .1, drift: .006 },
    { t: T(33), dur: 1.3, pos: [-1.5, 1.5, -3.15], look: [-1.45, 1.43, -4.75], fov: 42, creep: .12, drift: .004 },
    { t: T(36) + .15, dur: .8, pos: [-1.45, 1.22, -4.05], look: [-1.45, 1.16, -4.7], fov: 38, creep: .12, drift: .002 },
    { t: T(43) + .25, dur: .7, pos: [-2.85, 1.66, -3.4], look: [-2.85, 1.66, -3.975], fov: 36, creep: .12, drift: .002 },
    // the hug; she talks; his face
    { t: T(46), dur: .9, pos: [-.35, 1.5, -1.75], look: [-1.55, 1.38, -3.15], fov: 46, creep: .1, drift: .005 },
    { t: T(53), dur: 1.0, pos: [-.5, 1.45, -2.05], look: [-1.0, 1.43, -3.3], fov: 48, creep: .1, drift: .004 },
    { t: T(64), dur: 1.0, pos: [-1.25, 1.58, -2.1], look: [-2.2, 1.48, -2.6], fov: 48, creep: .1, drift: .004 },
    // through his eyes: the phone, the date, a memory from two years ago; then her face above it
    { t: T(69), dur: .4, move: 'whip', pos: [-2.02, 1.62, -2.66], look: [-1.8, 1.3, -2.8], fov: 46, creep: .1, drift: .002 },
    { t: T(77), dur: 1.4, pos: [-1.97, 1.56, -2.69], look: [-1.8, 1.3, -2.8], fov: 40, creep: .1, drift: .002 },
    { t: T(81), dur: .9, pos: [-2.0, 1.56, -2.68], look: [-1.0, 1.43, -3.3], fov: 52, creep: .1, drift: .002 },
    // they talk; she never blinks; she takes his hand; she leans in; the eyes
    { t: T(93), dur: 1.4, pos: [-1.98, 1.48, -2.69], look: [-1.0, 1.45, -3.3], fov: 30, creep: .15, drift: .002 },
    { t: T(97) + .1, dur: .45, pos: [-2.0, 1.52, -2.66], look: [-1.55, 1.25, -3.02], fov: 64, creep: .1, drift: .002 },
    { t: T(102), dur: .9, pos: [-2.05, 1.5, -2.66], look: [-1.32, 1.45, -3.14], fov: 58, creep: .12, drift: .002 },
    { t: T(110), dur: 1.4, pos: [-2.0, 1.47, -2.69], look: [-1.32, 1.46, -3.14], fov: 46, creep: .15, drift: .002 },
    // he stumbles back to the window; through it: hundreds of the missing, backs turned
    { t: T(115), dur: .4, move: 'whip', pos: [-1.0, 1.55, -.9], look: [-2.8, 1.3, -1.9], fov: 50, creep: .1, drift: .006 },
    { t: T(121) + .3, dur: .9, pos: [-2.3, 1.62, -.35], look: [-4.0, 1.5, -1.4], fov: 50, creep: .1, drift: .006 },
    { t: T(124), dur: 1.0, pos: [-3.35, 1.6, -1.4], look: OUT, fov: 56, creep: .08, drift: .004 },
    { t: T(128) + .3, dur: 1.4, pos: [-3.7, 1.58, -1.4], look: OUT, fov: 54, creep: .08, drift: .003 },
    // "They've been looking for me too." — then every one of them turns
    { t: T(130), dur: .4, move: 'whip', pos: [-3.4, 1.47, -1.2], look: [-2.45, 1.43, -1.75], fov: 40, creep: .12, drift: .003 },
    { t: T(139), dur: 2.4, pos: [-3.25, 1.46, -1.3], look: [-2.45, 1.43, -1.75], fov: 40, creep: .12, drift: .002 },
    { t: T(140) + .1, dur: .4, move: 'whip', pos: [-3.5, 1.6, -1.4], look: OUT, fov: 52, creep: .08, drift: .003 },
    { t: TE(149) + 1.0, dur: 4.0, pos: [-3.85, 1.58, -1.4], look: OUT, fov: 46, creep: .05, drift: .002 },
  ];
  for (let i = 1; i < keys.length; i++) if (keys[i].t <= keys[i - 1].t) throw new Error('camera keys out of order at ' + i);
  const cp = new CamPath(keys, { fps: FPS });
  for (const k of [0, .32, .64]) cp.kick(T(11) + k, .3);
  cp.kick(T(97), .4); cp.kick(T(113), .8); cp.kick(T(122), .4); cp.kick(T(146), .7);
  return cp;
}
const WHIPS = () => [T(69) - .2, T(115) - .2, T(130) - .2, T(140) - .1];

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  groups = groupWords(ctx.words);
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#141a36');
  scene.fog = new THREE.Fog('#232a52', 7, 46);
  buildHouse(scene); buildExtras(scene); buildYard(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.arm = new Arm3D(scene, cast.man); dyn.harm = new Arm3D(scene, cast.her);
  dyn.phone = phone(); scene.add(dyn.phone);
  dyn.redL = new THREE.PointLight('#ff2020', 0, 2.2, 1.5); scene.add(dyn.redL);
  dyn.moonBeam = beam(scene, [-4.1, 1.7, WIN.z], [-.8, 0, -1.6], { r0: .5, r1: 1.4, color: '#a8c0ff', strength: .12 });
  smokes.mist = new Smoke(scene, { color: '#c8d0f0', maxPoints: 160, H: ctx.H, near: .2 });
  smokes.mist.wisps.push({ n: 90, size: .9, alpha: .07, speed: .02, on: () => true, path: (u, t, i) =>
    [-6 - hash(i, 1) * 30, .2 + hash(i, 2) * .8, WIN.z + (hash(i, 3) - .5) * 26 + u * 2] });
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['knock', 9], ['open', 24], ['talk', 52], ['phone', 68], ['stare', 86], ['red', 108], ['window', 114], ['crowd', 122], ['her', 129], ['end', 140]])
    cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIPS()) cue(w - .2, 'whoosh');
  for (const k of [0, .32, .64]) cue(T(11) + k, 'knock');
  cue(T(26) + .05, 'creak', { dur: 1.1 }); cue(T(26) + .3, 'wind', { dur: 4.5, g: .6 });
  cue(T(79), 'ping'); cue(T(80), 'boom', { g: .6 });
  cue(T(86), 'heart', { dur: T(108) - T(86) }); cue(T(97), 'thud', { g: .5 });
  cue(T(102), 'whisper', { dur: TE(107) - T(102) + .2 });
  cue(T(110), 'rise', { dur: T(113) - T(110) + .1, g: .8 }); cue(T(113), 'boom', { g: 1.0 });
  cue(T(115), 'steps', { dur: 1.0, g: 1.2 }); cue(T(122), 'boom', { g: .8 }); cue(T(122), 'wind', { dur: T(129) - T(122) });
  cue(T(140), 'rise', { dur: T(146) - T(140), g: 1.0 }); cue(T(146) + .05, 'boom', { g: 1.2 }); cue(T(146) + .05, 'wind', { dur: 3 });
}

// ---------------------------------------------------------------- PER FRAME
const focusOn = (cam, p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
const walkTo = (t, t0, t1, a, b) => a.clone().lerp(b, S(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))));
const bob = (t, t0, t1, f = 9) => t > t0 && t < t1 ? -Math.abs(Math.sin(t * f)) * 10 : 0;
export function frame(t, ctx) {
  const { cam, env } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const A = i => T(i) - 2 / FPS, fi = Math.floor(t * FPS);
  const tint = [1, 1, 1];
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  for (const c of Object.values(cast)) c.hide();
  dyn.arm.hide(); dyn.harm.hide(); dyn.phone.visible = false;
  dyn.candle.scale.set(1, 1 + .15 * Math.sin(t * 19) * Math.sin(t * 7.3), 1);
  dyn.moonBeam.material.uniforms.uT.value = t;
  const red = THUMB ? 1 : lin(t, T(110), T(113) + .1);
  // the lamp stutters when her eyes go red
  const stut = t > T(113) && t < T(113) + .5 ? (hash(fi, 5) < .5 ? .25 : 1) : 1;
  dyn.lampL.intensity = 8 * stut * (1 - .35 * red); dyn.lampGlow.visible = stut > .5;
  dyn.shadeM.color.copy(stut > .5 ? HDR(2.4, 1.75, .95) : HDR(.6, .45, .3));
  dyn.gap.material.opacity = t < T(26) ? .8 : 0;
  dyn.porchL.intensity = 3.2; dyn.hemi.intensity = 1.0;
  // the front door: three knocks (a shiver), then it opens outward
  let dr = 1.7 * S(lin(t, T(26) + .05, T(28) + .4));
  for (const k of [0, .32, .64]) { const u = t - T(11) - k; if (u > 0 && u < .12) dr += .012 * Math.sin(u * 80) * (1 - u / .12); }
  dyn.door.rotation.y = dr;
  // the missing: backs to the house, then they turn toward the window
  for (const f of dyn.folk) {
    f.m.lookAt(cam.position.x, f.m.position.y, cam.position.z);
    const u = THUMB && f.far ? 1 : Math.min(1, Math.max(0, (t - T(145) - f.delay) / .32));
    f.m.scale.x = Math.max(.04, Math.abs(Math.cos(u * Math.PI)));
    f.m.material = f.mats[u >= .5 ? 1 : 0]; f.e.visible = u >= .5;
    if (u >= .5) { const d = f.m.position.distanceTo(cam.position), k = (THUMB && f.far ? 1 : Math.min(1, (t - T(145) - f.delay - .16) / .4)) * Math.max(.15, 1 - d / 50); f.em.color.copy(HDR(1.3 * k, 1.4 * k, 1.6 * k)); }
  }
  const man = cast.man, her = cast.her;
  // ---- him
  let mp = M0, md = { expr: 'worried', back: true, look: 0, lookY: 0, brow: .6, armL: [14, 20], armR: [14, 20], blink: bl(1), lit: 1, shade: '#d4d0ee', rim: { color: '#ffc880', a: .3 } };
  if (t < T(18) - .4) { md.back = !(t > T(15) && t < T(18)); md.expr = 'neutral'; }
  if (t > T(15) - .4 && t < T(24) - .6) { md.back = false; md.expr = 'worried'; md.look = .45; md.gazeX = .7; md.lookY = -.1; }
  if (t >= T(20) && t < T(28)) mp = walkTo(t, T(20), T(24) - .1, M0, MK), md.bob = bob(t, T(20), T(24) - .1);
  let reach = false;
  if (t >= T(24) - .6 && t < T(28)) { md.back = true; reach = t > T(24) - .1 && t < T(26) + .5; }
  if (t >= T(28)) mp = walkTo(t, T(28), T(29) + .3, MK, MB);
  if (t >= T(41)) mp = walkTo(t, T(41), T(44), MB, MH), md.back = true;
  if (t >= T(51)) mp = walkTo(t, T(51), T(52) + .4, MH, HIM);
  if (t >= T(52)) { md.back = false; md.look = .5; md.gazeX = .7; md.expr = t > A(63) ? 'worried' : 'neutral'; }
  if (t >= T(86) - .45) { md.back = false; md.look = .55; md.gazeX = .7; md.expr = t > A(90) ? 'worried' : 'neutral'; md.sweat = t > A(93) ? 1 : 0; }
  if (t >= T(108)) { md.expr = 'surprised'; md.sweat = 1; md.brow = 1; md.blink = t > A(113) ? 0 : md.blink; }
  if (t >= T(114)) { mp = walkTo(t, T(114), T(118), HIM, MW); md.bob = bob(t, T(114), T(118), 13); md.back = t > T(116) + .3; md.lean = t < T(116) ? -6 : 0; }
  const phoneOn = t > T(69) - .2 && t < T(86) - .2;
  if (phoneOn) md.noArmR = true;
  if (reach) md.noArmR = true;
  const grab = t > T(97) && t < T(108);
  if (grab) md.noArmR = true;
  man.show(); man.place(mp.x, 0, mp.z, cam, tint); man.draw(md); man.castFrom(V(LAMP.x, 1.3, LAMP.z));
  if (reach) dyn.arm.set(1, t < T(26) + .05 ? KNOB : dyn.door.localToWorld(V(.82, 1.02, .06)), { sag: .05, tint });
  if (phoneOn) {
    const up = ramp(t, T(80) - .1, T(81)), p = V(-1.8, 1.3, -2.8).lerp(V(-1.84, 1.29, -2.78), up);
    dyn.phone.visible = true; dyn.phone.position.copy(p); dyn.phone.lookAt(cam.position);
    dyn.phone.scr.paint(`${Math.round(Math.max(0, t - T(79) + .1) * 12)}`, Math.max(0, t - T(79) + .1));
    dyn.arm.set(1, p.clone().add(V(0, -.08, .01)), { sag: .05, tint });
  }
  // ---- her
  let gp = null, gd = { expr: 'stare', look: 0, lookY: 0, armL: [14, 20], armR: [14, 20], blink: 0, lit: 1, shade: '#dcd4ee', rim: { color: '#ffd090', a: .35 }, red };
  if (t > T(26)) gp = G0;
  if (t >= T(41)) gp = walkTo(t, T(41), T(44), G0, GH);
  if (t >= T(44) && t < T(51)) { gd.armL = [70, 60]; gd.armR = [70, 60]; gd.look = .1; }
  if (t >= T(51)) gp = walkTo(t, T(51), T(52) + .4, GH, GF), gd.look = -.45, gd.gazeX = -.7;
  if (t > T(56) && t < TE(62) + .1) gd.mouth = flap(env, t);
  if (t >= T(86) && t < T(90)) gd.mouth = flap(env, t) * .6;
  if (t >= T(95) - .2) gp = walkTo(t, T(95) - .2, T(97), GF, GF2);
  if (t >= T(80) && t < T(118)) { gd.look = 0; gd.gazeX = 0; }
  if (t >= T(101) - .3) gp = walkTo(t, T(101) - .3, T(102), GF2, GF3);
  if (t > T(102) && t < TE(107) + .1) gd.mouth = flap(env, t) * .7;
  if (t >= T(118)) { gp = walkTo(t, T(118), T(124), GF3, GW); gd.lean = 0; gd.look = -.3; gd.gazeX = -.5; }
  if (t > T(129) && t < TE(139) + .1) { gd.mouth = t > T(134) ? flap(env, t) : 0; }
  if (grab) { gd.noArmL = true; }
  if (gp) {
    her.show(); her.place(gp.x, 0, gp.z, cam, tint); her.draw(gd); her.castFrom(t < T(41) ? V(BD.x, 2.4, -4.75) : V(LAMP.x, 1.3, LAMP.z));
    if (grab) {
      const k = ramp(t, T(97) - .05, T(97) + .12);
      const hand = HP.clone().add(V(.04, .01, 0)), from = her.toWorld(-140, 560, .1);
      dyn.harm.set(-1, from.lerp(hand, k), { sag: .05, tint });
      dyn.arm.set(1, HP.clone().add(V(-.03, -.01, .02)), { sag: .05, tint });
    }
    const face = her.toWorld(0, 188, .05);
    dyn.redL.position.copy(face).add(V(0, 0, .15)); dyn.redL.intensity = 1.6 * red;
  }
  // ---- the look of the frame
  let look;
  if (t < T(9) - .3) look = focusOn(cam, POS, 4, .25);
  else if (t < T(36)) look = focusOn(cam, t < T(24) ? V(mp.x, 1.5, mp.z) : G0.clone().setY(1.4), 3, .8);
  else if (t < T(44)) look = t < T(41) + .3 ? focusOn(cam, G0.clone().setY(1.12), 5, .1) : focusOn(cam, POS, 5, .1);
  else if (phoneOn && t < T(80) + .2) look = focusOn(cam, dyn.phone.position, 5, .1);
  else if (t >= T(122) && t < T(129) || t > T(140) + .1) look = { focus: 12, coc: 1.2, range: 30 };
  else look = focusOn(cam, gp ? gp.clone().setY(1.43) : V(mp.x, 1.5, mp.z), 3, .6);
  Object.assign(look, { sat: 1.06, lift: [.08, .07, .13], bloom: .9 + .4 * red, vignette: .4 + .1 * red });
  for (const s of Object.values(smokes)) s.update(t);
  look.tint = t > T(108) ? [1 + .06 * red, 1 - .04 * red, 1 - .04 * red] : [1, 1, 1];
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (t >= T(113) && t < T(113) + 2 / FPS) ? .25 : (t >= T(146) + .05 && t < T(146) + .05 + 2 / FPS) ? .2 : 0;
  look.captions = false;
  return look;
}

// the captions, a SUBSCRIBE button at the end
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  drawCaption(g, groups, t, Wd, H);
  const t0 = TE(149) + .15;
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
