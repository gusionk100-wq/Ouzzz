// Gazete (The Newspaper) — an English horror short in the egg-head style. Fiction, the user's own script.
// A man finds tomorrow's newspaper on his doorstep: his own name, "found dead", his house, his clothes, the airport.
// The police laugh; he drives for the airport; his phone rings from his own number: "Don't go to the airport." He
// brakes. On the passenger seat, another paper: "Man survives tomorrow's predicted death", with a photo of him in his
// car and someone behind him. He turns: nobody. The photo now shows an empty driver's seat. "His body was never found."
// Sets: HOUSE (x 0, the living room of bodrum / ayna / foto, early morning: a dawn window, the lamp on)
//       CAR (x 100, a night road: the car's cabin open to the camera, the road and posts slide past, an airport sign).
// No hard cuts: glides inside a set, whip pans between sets (whips are 16 blurred passes: keep them few).
import * as THREE from 'three';
import { stoneTex, woodTex, carpetTex, tileTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D, holedWall } from '/engine/src/vista.js';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, beam, glow, addBlend } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';

export const NAME = 'gazete';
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
  const view = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: dawnWindowTex(), color: HDR(1.2, 1.15, 1.1) })); view.rotation.y = Math.PI / 2; view.position.set(-4.4, 1.55, WIN.z); view.userData.noShadow = true; g.add(view);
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

// ---------------------------------------------------------------- THE NEWSPAPERS (drawn canvases, 880 x 1200)
const NAME_ = 'DANIEL WARD', SWEATER = '#d8a030';
function dawnWindowTex() {   // early morning through the window: a pale pink-blue sky, a low sun, the fence
  const [c, g] = cv(512, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, D('#5a6aa8')); gr.addColorStop(.55, D('#e8a8a0')); gr.addColorStop(.75, D('#f8d8a0')); gr.addColorStop(1, D('#8a7a9a'));
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = D('#fff0c8'); g.beginPath(); g.arc(330, 360, 40, 0, 6.29); g.fill();
  g.fillStyle = D('#6a5a7e'); for (let x = 0; x < 512; x += 4) { const h = 60 + 40 * Math.abs(Math.sin(x * .03)) + 20 * Math.abs(Math.sin(x * .11)); g.fillRect(x, 512 - h, 5, h); }
  g.fillStyle = D('#8a7a9a'); for (let x = 10; x < 512; x += 40) g.fillRect(x, 430, 14, 82); g.fillRect(0, 450, 512, 10);
  return tx(c);
}
function textLines(g, x, y, w, n, lh = 24, seed = 1) {
  const R = rng(seed); g.fillStyle = D('#8a8494');
  for (let i = 0; i < n; i++) { const lw = i % 6 === 5 ? w * (.3 + R() * .4) : w * (.9 + R() * .1); g.fillRect(x, y + i * lh, lw, 9); }
}
function sentence(g, x, y, s, size = 26, color = '#2a2430', weight = 700) { g.fillStyle = D(color); g.font = `${weight} ${size}px Georgia, serif`; g.textAlign = 'left'; g.fillText(s, x, y); }
function masthead(g, w) {
  g.fillStyle = D('#f2ecdc'); g.fillRect(0, 0, w, 1200);
  g.fillStyle = D('#1e1a24'); g.font = '900 78px Georgia, serif'; g.textAlign = 'center'; g.fillText('The Daily Chronicle', w / 2, 96);
  g.fillRect(30, 120, w - 60, 4); g.fillRect(30, 172, w - 60, 2);
  g.font = '700 26px Georgia, serif'; g.fillText('FRIDAY, DECEMBER 11, 2026', w / 2, 158);
  g.textAlign = 'left'; g.font = '700 20px Georgia, serif'; g.fillText('VOL. CXII  No. 344', 34, 158); g.textAlign = 'right'; g.fillText('$1.50', w - 34, 158); g.textAlign = 'left';
}
function photoBox(g, x, y, w, h, draw) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore(); g.strokeStyle = D('#1e1a24'); g.lineWidth = 3; g.strokeRect(x, y, w, h); }
const house = (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D('#a8b8d0')); gr.addColorStop(1, D('#d8dce8')); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = D('#8a9a8a'); g.fillRect(0, h * .78, w, h * .22);
  g.fillStyle = D('#c8c4d8'); g.fillRect(w * .2, h * .38, w * .6, h * .42); g.strokeStyle = D('#3a3440'); g.lineWidth = 3; g.strokeRect(w * .2, h * .38, w * .6, h * .42);
  g.fillStyle = D('#6a5a7a'); g.beginPath(); g.moveTo(w * .14, h * .4); g.lineTo(w * .5, h * .14); g.lineTo(w * .86, h * .4); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = D('#8a4a4a'); g.fillRect(w * .45, h * .58, w * .1, h * .22); g.fillStyle = D('#f0e0a0'); g.fillRect(w * .27, h * .48, w * .12, h * .1); g.fillRect(w * .61, h * .48, w * .12, h * .1);
};
const portrait = (g, w, h) => { g.fillStyle = D('#c8ccd8'); g.fillRect(0, 0, w, h); person(g, w * .5, h * 1.45, h * 1.35, { age: 3, cloth: SWEATER, expr: 'flat', hair: '#4a3428', short: true, glasses: true }); };
const airport = (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D('#7a8ab0')); gr.addColorStop(1, D('#c8c8d8')); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = D('#5a6070'); g.fillRect(0, h * .7, w, h * .3); g.fillStyle = D('#e8e8f0'); for (let x = 10; x < w; x += 60) g.fillRect(x, h * .84, 30, 4);
  g.fillStyle = D('#a8b0c8'); g.fillRect(w * .1, h * .35, w * .8, h * .35); g.strokeStyle = D('#3a3440'); g.lineWidth = 2; for (let x = w * .1; x < w * .9; x += 24) { g.beginPath(); g.moveTo(x, h * .35); g.lineTo(x, h * .7); g.stroke(); }
  g.fillStyle = D('#2a2430'); g.font = '900 26px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('AIRPORT', w / 2, h * .3);
  g.strokeStyle = D('#d02020'); g.lineWidth = 7; g.beginPath(); g.moveTo(w * .62, h * .74); g.lineTo(w * .76, h * .9); g.moveTo(w * .76, h * .74); g.lineTo(w * .62, h * .9); g.stroke();
};
// the photo in the second paper: him at the wheel, seen through the windshield; someone in the back seat (k = 0), or
// nobody at all and an empty seat (k = 1)
const carPhoto = (g, w, h, empty) => {
  g.fillStyle = D('#3a3c5a'); g.fillRect(0, 0, w, h);
  g.fillStyle = D('#5a5c7e'); g.fillRect(w * .05, h * .08, w * .9, h * .62);                 // the cabin through the glass
  g.fillStyle = D('#4a3e5a'); g.fillRect(w * .1, h * .3, w * .3, h * .45); g.fillRect(w * .6, h * .3, w * .3, h * .45);   // seat backs
  if (!empty) { figure(g, w * .26, h * .72, h * .7, 'stand'); person(g, w * .25, h * 1.25, h * 1.0, { age: 3, cloth: SWEATER, expr: 'smile', hair: '#4a3428', short: true, glasses: true }); }
  g.strokeStyle = D('#1e1a24'); g.lineWidth = 12; g.beginPath(); g.arc(w * .25, h * .98, w * .17, Math.PI * 1.1, Math.PI * 1.9); g.stroke();   // the wheel
  g.fillStyle = D('#2a2a40'); g.fillRect(0, h * .78, w, h * .22);                                // the dashboard
  g.fillStyle = D('#8ad0ff'); g.fillRect(w * .42, h * .82, w * .16, h * .05);
};
function drawPaperA(g, w, h, k1 = 0, k2 = 0) {
  masthead(g, w);
  if (k1 > 0) { g.save(); g.strokeStyle = D('#d01818'); g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.ellipse(w / 2, 149, 270, 34, -.02, -1.6, -1.6 + 6.4 * k1); g.stroke(); g.restore(); }
  if (k2 > 0) { g.fillStyle = D('#ffe04a', .55); g.fillRect(w / 2 - 300, 205, 600 * k2, 82); }
  g.fillStyle = D('#1e1a24'); g.font = '900 84px Georgia, serif'; g.textAlign = 'center'; g.fillText(NAME_, w / 2, 270); g.fillText('FOUND DEAD', w / 2, 360);
  g.font = 'italic 700 30px Georgia, serif'; g.fillText('Local man, 41, discovered at the airport parking lot', w / 2, 410);
  photoBox(g, 34, 440, 400, 300, house); sentence(g, 34, 772, 'The Ward home on Elm Street.', 20, '#4a4450', 400);
  photoBox(g, 470, 440, 376, 300, portrait); sentence(g, 470, 772, 'Ward, last seen in a mustard sweater.', 20, '#4a4450', 400);
  sentence(g, 34, 830, 'Daniel Ward left his house on Elm Street', 27); sentence(g, 34, 864, 'before dawn, wearing his mustard sweater', 27); sentence(g, 34, 898, 'and his glasses. His body was found at', 27);
  photoBox(g, 470, 800, 376, 230, airport); sentence(g, 470, 1060, 'Airport parking lot, Level 2.', 20, '#4a4450', 400);
  sentence(g, 34, 932, 'the airport parking lot, Level 2.', 27, '#a01818', 900);
  textLines(g, 34, 960, 400, 9, 24, 3); textLines(g, 470, 1080, 376, 4, 24, 5);
}
// k = how far the photo has changed (0: him + someone behind, 1: an empty seat); m = the last sentence
function drawPaperB(g, w, h, k = 0, m = 0) {
  masthead(g, w);
  g.fillStyle = D('#1e1a24'); g.font = '900 64px Georgia, serif'; g.textAlign = 'center'; g.fillText('MAN SURVIVES', w / 2, 256); g.fillText("TOMORROW'S", w / 2, 326); g.fillText('PREDICTED DEATH', w / 2, 396);
  photoBox(g, 60, 430, w - 120, 470, (g2, w2, h2) => { carPhoto(g2, w2, h2, false); if (k > 0) { g2.globalAlpha = k; carPhoto(g2, w2, h2, true); g2.globalAlpha = 1; } });
  sentence(g, 60, 930, 'Ward in his car on Airport Road.', 22, '#4a4450', 400);
  textLines(g, 60, 962, w - 120, 6, 24, 7);
  if (m > 0) { g.globalAlpha = m; g.fillStyle = D('#a01818'); g.font = '900 50px Georgia, serif'; g.textAlign = 'center'; g.fillText('His body was never found.', w / 2, 1140); g.globalAlpha = 1; }
}

// ---------------------------------------------------------------- PROPS: the papers, the phone, the suitcase
const MH = V(-1.8, 0, -1.3), NH = V(1.2, 0, 2.4).normalize(), RH = V(NH.z, 0, -NH.x);   // him in the house; toward the camera; screen right
const HP = MH.clone().addScaledVector(NH, .34).add(V(0, 1.08, 0));                       // the paper he holds
const PW_ = .44, PH_ = .6;
function paperCard(draw) {
  const m = screenCard(PW_, PH_, 880, draw, { gain: 1.0 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(PW_, PH_), flat('#d8d0c0', { side: THREE.BackSide })); m.add(back);
  return m;
}
function phone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(.085, .17, .012), flat('#2c3456')); body.userData.noShadow = true; g.add(body);
  g.scr = screenCard(.074, .15, 300, drawPhone, { gain: 1.2 }); g.scr.position.z = .0065; g.add(g.scr);
  g.traverse(o => { if (o.isMesh) o.layers.set(1); });
  return g;
}
function drawPhone(c, w, h, mode, k, fi) {
  const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, D('#1a2a5a')); bg.addColorStop(1, D('#2a1e4a'));
  c.fillStyle = bg; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle';
  const big = (s, y, col = '#ffffff', sz = 34) => { c.fillStyle = D(col); c.font = `900 ${sz}px "Arial Black", sans-serif`; c.fillText(s, w / 2, y); };
  const small = (s, y, col = '#9fb0d8', sz = 22) => { c.fillStyle = D(col); c.font = `700 ${sz}px Arial, sans-serif`; c.fillText(s, w / 2, y); };
  if (mode === 'nav') {
    c.fillStyle = D('#2a3a5a'); c.fillRect(0, 0, w, h); c.strokeStyle = D('#6a8ad8'); c.lineWidth = 18; c.beginPath(); c.moveTo(w * .5, h); c.lineTo(w * .5, h * .55); c.quadraticCurveTo(w * .5, h * .35, w * .8, h * .28); c.stroke();
    c.fillStyle = D('#3ad07a'); c.beginPath(); c.arc(w * .5, h * .8, 14, 0, 6.29); c.fill();
    big('AIRPORT', 70, '#ffffff', 30); small('18 min', 108, '#ffd84a', 24);
  } else if (mode === 'police') {
    c.fillStyle = D('#3a5aa8'); c.beginPath(); c.arc(w / 2, 150, 62, 0, 6.29); c.fill(); big('911', 152);
    big('POLICE', 260, '#ffffff', 30); small('00:' + String(Math.floor(k)).padStart(2, '0'), 300);
    if (fi > 0) for (let i = 0; i < 3; i++) { const a = (fi * .4 + i) % 3; big('HA', 380 + i * 50, '#ffd84a', 28 + 6 * Math.sin(a)); }
  } else if (mode === 'ring') {
    const p = 1 + .12 * Math.sin(fi * 1.3);
    c.fillStyle = D('#c8a040'); c.beginPath(); c.arc(w / 2, 150, 62 * p, 0, 6.29); c.fill();
    c.fillStyle = D('#ffffff'); c.beginPath(); c.ellipse(w / 2, 146, 34, 30, 0, 0, 6.29); c.fill(); c.strokeStyle = D('#2a1a2c'); c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.arc(w / 2 + s * 12, 144, 8, 0, 6.29); c.stroke(); }
    big('DANIEL', 252, '#ffffff', 30); big('WARD', 290, '#ffffff', 30); small('(555) 014-2290', 330, '#ffd84a', 22); small('this is your number', 362, '#ff8a8a', 18);
    c.fillStyle = D('#e8485a'); c.beginPath(); c.arc(w * .28, 500, 38, 0, 6.29); c.fill();
    c.fillStyle = D('#3ad07a'); c.beginPath(); c.arc(w * .72, 500, 38 * p, 0, 6.29); c.fill();
  } else if (mode === 'call') {
    big('DANIEL WARD', 170, '#ffffff', 26); small('00:' + String(Math.floor(k)).padStart(2, '0'), 210);
    for (let i = 0; i < 24; i++) { const x = 30 + i * ((w - 60) / 23), a = .2 + .8 * Math.abs(Math.sin(i * 1.7 + fi * .5) * Math.sin(i * .6 + fi * .23)); c.fillStyle = D('#7fefff'); c.fillRect(x - 3, 330 - a * 40, 6, a * 80); }
    c.fillStyle = D('#e8485a'); c.beginPath(); c.arc(w / 2, 500, 40, 0, 6.29); c.fill();
  }
}
function suitcase() {
  const g = new THREE.Group();
  box(.46, .62, .22, flat('#4a6aa8'), 0, .36, 0, g); box(.48, .04, .24, flat('#2e4a82'), 0, .36, 0, g);
  for (const s of [-1, 1]) box(.03, .64, .23, flat('#2e4a82'), s * .2, .36, 0, g);
  box(.04, .1, .03, flat('#2a2a40'), -.09, .72, 0, g); box(.04, .1, .03, flat('#2a2a40'), .09, .72, 0, g); box(.22, .035, .035, flat('#2a2a40'), 0, .77, 0, g);
  for (const s of [-1, 1]) cyl(.025, .025, .03, flat('#1e1a24'), s * .17, .025, 0, g, 10).rotation.z = Math.PI / 2;
  box(.2, .12, .005, flat('#e8d8a0'), .08, .5, .112, g);
  return g;
}
function buildProps(scene) {
  dyn.paperA = paperCard((g, w, h, k1, k2) => drawPaperA(g, w, h, k1, k2)); dyn.paperA.paint('0', 0, 0); dyn.paperA.traverse(o => o.layers.set(1)); scene.add(dyn.paperA);
  dyn.phoneH = phone(); scene.add(dyn.phoneH);
  dyn.case = suitcase(); dyn.case.position.set(MH.x + .55, 0, MH.z + .25); dyn.case.rotation.y = .5; sets.house.g.add(dyn.case); shadows(dyn.case);
}

// ---------------------------------------------------------------- CAR (x 100): an open cabin seen from the hood, a night road
const C = V(100, 0, 0);
void 0;
const DR = V(100.4, 0, -.12);                 // the driver (his card)
const P2 = V(99.6, .88, -.26), TILT = 1.0;    // the paper on the passenger seat: centre, tilt back from upright
const WH = V(100.4, 1.05, .44);               // the steering wheel
const PHC = V(100.0, 1.14, .66);              // the phone on its dash mount
const ROADV = 15;
function roadTex() {
  const [c, g] = cv(256, 1024), R = rng(5);
  g.fillStyle = D('#3a3c52'); g.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 900; i++) { g.fillStyle = D(R() < .5 ? '#44465e' : '#33354a'); g.fillRect(R() * 256, R() * 1024, 3, 3); }
  g.fillStyle = D('#e8e0b0'); g.fillRect(124, 0, 8, 420); g.fillRect(124, 512, 8, 420);
  g.fillStyle = D('#d8d8e8'); g.fillRect(8, 0, 6, 1024); g.fillRect(242, 0, 6, 1024);
  return tx(c, [1, 12]);
}
function signTex() {
  const [c, g] = cv(512, 256);
  g.fillStyle = D('#2a7a5a'); g.fillRect(0, 0, 512, 256); g.strokeStyle = D('#f0f0f0'); g.lineWidth = 8; g.strokeRect(12, 12, 488, 232);
  g.fillStyle = D('#ffffff'); g.font = '900 78px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('AIRPORT', 256, 118);
  g.font = '700 50px Arial, sans-serif'; g.fillText('2 MILES  ↑', 256, 200);
  return tx(c);
}
function buildCar(scene) {
  const g = new THREE.Group(); g.position.copy(C); scene.add(g);
  // the world around: a night sky drum, a road, grass, posts, trees, lamps (the scenery slides, the car stays)
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(70, 70, 60, 48, 1, true), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, color: HDR(.9, .9, 1) })); drum.position.y = 12; drum.userData.noShadow = true; g.add(drum);
  dyn.road = new THREE.Mesh(new THREE.PlaneGeometry(7, 160), new THREE.MeshLambertMaterial({ map: roadTex() })); dyn.road.rotation.x = -Math.PI / 2; dyn.road.position.set(-.4, .01, 0); g.add(dyn.road);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(140, 160), flat('#26304a')); grass.rotation.x = -Math.PI / 2; grass.position.y = -.01; g.add(grass);
  dyn.scen = [];
  const post = () => { const p = new THREE.Group(); box(.08, .9, .08, flat('#d8d8e8'), 0, .45, 0, p); box(.09, .1, .09, flat('#ff6a4a'), 0, .82, 0, p); return p; };
  const tree = s => { const p = new THREE.Group(); cyl(.12, .16, 1.2, flat('#4a3a3e'), 0, .6, 0, p, 8); const c = new THREE.Mesh(new THREE.ConeGeometry(1.1 * s, 3 * s, 10), flat('#2a4a4e')); c.position.y = 1.2 + 1.5 * s; p.add(c); return p; };
  const lamp = () => { const p = new THREE.Group(); cyl(.06, .08, 5, flat('#5a5e7a'), 0, 2.5, 0, p, 8); box(1.2, .08, .1, flat('#5a5e7a'), -.6, 5, 0, p); const h = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), new THREE.MeshBasicMaterial({ color: HDR(3, 2.2, 1.2) })); h.position.set(-1.15, 4.92, 0); h.userData.noShadow = true; p.add(h); return p; };
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { const o = post(); o.position.x = s * 3.6 - .4; g.add(o); dyn.scen.push({ o, z0: i * 12 + (s > 0 ? 6 : 0), span: 168 }); }
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, o = tree(.8 + hash(i, 3) * .7); o.position.x = s * (7 + hash(i, 4) * 12) - .4; g.add(o); dyn.scen.push({ o, z0: i * 6.5, span: 169 }); }
  dyn.lamps = [];
  for (let i = 0; i < 4; i++) { const o = lamp(); o.position.x = 3.3; o.rotation.y = 0; g.add(o); const e = { o, z0: i * 42, span: 168 }; dyn.scen.push(e); dyn.lamps.push(e); }
  { const o = new THREE.Group(); for (const s of [-1, 1]) cyl(.07, .07, 4.2, flat('#8a8ea8'), s * 1.6, 2.1, 0, o, 8);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), new THREE.MeshBasicMaterial({ map: signTex(), color: HDR(1.1, 1.1, 1.1), side: THREE.DoubleSide })); sg.position.y = 4.4; sg.userData.noShadow = true; o.add(sg);
    o.position.x = 3.9; g.add(o); dyn.sign = o; }
  // the car: a dark teal body, the cabin open (no glass), seats, a dashboard with a glowing cluster, the wheel
  const body = flat('#2f5a6e'), bodyD = flat('#24465a'), inner = flat('#3a3452'), seatM = flat('#4a4060'), seatD = flat('#3a3250');
  const car = new THREE.Group(); g.add(car); dyn.car = car;
  box(1.86, .2, 4.4, bodyD, 0, .35, -.4, car);                                       // the lower body (the cabin stays open above it)
  box(1.84, .3, 1.5, body, 0, .88, 1.5, car);                                         // the hood
  for (const s of [-1, 1]) box(.08, .92, 2.6, body, s * .9, .71, -.55, car);         // doors up to the sill
  box(1.84, .3, .7, body, 0, .88, -2.2, car);                                         // the trunk
  box(1.7, .22, .3, flat('#2a2a42'), 0, 1.05, .78, car);                              // the dashboard
  box(.5, .08, .04, new THREE.MeshBasicMaterial({ color: HDR(.6, 1.2, 1.9) }), .4, 1.1, .63, car).userData.noShadow = true;   // the cluster glow
  for (const s of [-1, 1]) { const p = box(.06, .7, .06, body, s * .86, 1.35, .62, car); p.rotation.x = -.5; }       // A-pillars
  for (const s of [-1, 1]) box(.06, .62, .06, body, s * .86, 1.4, -1.7, car);         // C-pillars
  dyn.roof = box(1.78, .05, 2.05, flat('#26405a'), 0, 1.69, -.75, car);                           // the roof
  dyn.top = [dyn.roof, box(1.7, .05, .06, body, 0, 1.66, .3, car), box(.18, .06, .03, flat('#8a8ea8'), 0, 1.58, .26, car)];   // roof, windshield header, mirror
  box(1.7, .05, .7, inner, 0, .4, -.4, car);
  for (const x of [-.4, .4]) { box(.52, .16, .6, seatM, x, .62, -.25, car); box(.52, .72, .13, seatD, x, 1.06, -.6, car).rotation.x = -.12; box(.3, .18, .1, seatD, x, 1.52, -.66, car); }
  box(1.5, .16, .55, seatM, 0, .62, -1.25, car); box(1.5, .66, .14, seatD, 0, 1.0, -1.58, car).rotation.x = -.15;   // the back seat
  box(.22, .3, .9, inner, 0, .68, -.1, car);                                          // the console
  dyn.wheel = new THREE.Mesh(new THREE.TorusGeometry(.18, .025, 8, 28), flat('#1e1a2c')); dyn.wheel.position.copy(WH).sub(C); dyn.wheel.rotation.x = -.35; car.add(dyn.wheel);
  cyl(.03, .03, .3, flat('#1e1a2c'), WH.x - C.x, WH.y - .06, WH.z + .14, car, 8).rotation.x = -1.2;
  // rear lights (they flare on the brake)
  dyn.brake = [-1, 1].map(s => { const m = box(.3, .1, .04, new THREE.MeshBasicMaterial({ color: HDR(1.4, .2, .2) }), s * .7, .92, -2.57, car); m.userData.noShadow = true; return m; });
  dyn.brakeGlow = glow(scene, [C.x, .95, -2.7], '#ff3030', .0, 1.2);
  // the phone on its dash mount, facing the driver's seat a little
  dyn.phoneC = phone(); dyn.phoneC.position.copy(PHC); dyn.phoneC.rotation.set(-.35, Math.PI + .25, 0); scene.add(dyn.phoneC);
  box(.04, .08, .04, flat('#1e1a24'), PHC.x - C.x, PHC.y - .1, PHC.z + .03 - C.z, car);
  // the paper on the passenger seat
  dyn.paperB = paperCard((gg, w, h, k, m) => drawPaperB(gg, w, h, k, m)); dyn.paperB.paint('0', 0, 0);
  dyn.paperB.position.copy(P2); dyn.paperB.rotation.set(-TILT, 0, .04); scene.add(dyn.paperB);
  // lights: a cool moon from above, the dashboard on his face, a warm street lamp that passes
  const L = new THREE.Group(); scene.add(L);
  dyn.carMoon = keySpot('#9fb4ff', 2.0, [C.x - 6, 12, 7], [C.x, .8, -.5], .32, { near: 4, far: 30, size: 2048 }); L.add(dyn.carMoon); L.add(dyn.carMoon.target);
  dyn.dome = new THREE.PointLight('#ffd0a0', 0, 3, 1.4); dyn.dome.position.set(C.x, 1.6, -.9); L.add(dyn.dome);
  dyn.dash = new THREE.PointLight('#7fb0ff', 2.0, 3.2, 1.3); dyn.dash.position.set(C.x + .2, 1.2, .55); L.add(dyn.dash);
  dyn.passL = new THREE.PointLight('#ffb060', 0, 14, 1.2); L.add(dyn.passL);
  sets.car = { g, L };
  shadows(car);
  dyn.scen.forEach(e => e.o.traverse(o => { o.castShadow = false; }));
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { hat: 'hair', hairColor: '#4a3428', glasses: true, cloth: SWEATER, clothDark: '#a8761e', buttons: '#7a4a28', height: 1.78 },
};

// ---------------------------------------------------------------- WORDS (by index into voice/words.json)
// 0 This 4 newspaper 7 But 11 newspaper 13 tomorrow's 15 At 18 laughed 19 Until 24 name 29 The 34 die 36 Terrified 42 It
// 45 house 47 clothes 51 exact 55 body 59 He 61 called 64 But 66 laughed 69 explained 71 So 73 decided 77 He 78 packed
// 82 drove 86 Then 88 phone 90 It 94 number 95 He 96 answered 97 A 100 whispered 101 Don't 105 airport 106 That's
// 111 He 112 slammed 115 Then 120 passenger 122 There 125 newspaper 126 But 130 headline 135 Man 140 He 141 smiled
// 142 Until 146 photograph 150 It 157 And 158 someone 161 behind 163 He 165 turned 167 Nobody 170 But 173 looked
// 178 The 179 photograph 181 changed 182 Now 186 empty 189 And 191 article 195 sentence 196 His 199 never 200 found
let T, TE;
const NOCAP = typeof location !== 'undefined' && /[?&]nocap=1/.test(location.search);
// a point on paper A (canvas px 880 x 1200) in the world, and a camera square on to it
const paperA = (u, v) => HP.clone().addScaledVector(RH, (u / 880 - .5) * PW_).add(V(0, (.5 - v / 1200) * PH_, 0));
const fit = (wv, fov) => wv / 2 / (Math.tan(fov * Math.PI / 360) * .5625);   // distance that shows wv metres across (9:16)
const cuA = (u, v, wv, fov = 36) => { const p = paperA(u, v), dist = fit(wv, fov); return { pos: p.clone().addScaledVector(NH, dist).toArray(), look: p.toArray(), fov }; };
const NB = V(0, Math.sin(TILT), Math.cos(TILT)), UB = V(0, Math.cos(TILT), -Math.sin(TILT));
const paperB = (u, v) => P2.clone().add(V((u / 880 - .5) * PW_, 0, 0)).addScaledVector(UB, (.5 - v / 1200) * PH_);
const cuB = (u, v, wv, fov = 36) => { const p = paperB(u, v), dist = fit(wv, fov); return { pos: p.clone().addScaledVector(NB, dist).toArray(), look: p.toArray(), fov }; };
const atMan = (dist, y = 1.5, ly = 1.42, fov = 42, side = 0) => ({ pos: MH.clone().addScaledVector(NH, dist).addScaledVector(RH, side).setY(y).toArray(), look: [MH.x, ly, MH.z], fov });
const FACE_Y = 1.44;                          // his face in the car (the card stands .25 m low)
const CF = { pos: [100.22, 1.52, 2.0], look: [100.36, 1.3, -.1], fov: 44 };

// ---------------------------------------------------------------- CAMERA (glides; one whip pan from the house to the car)
function cameraPath() {
  const keys = [
    // morning: he reads the paper by the window
    { t: 0, ...atMan(1.85, 1.52, 1.42, 44), creep: .15, drift: .03 },
    { t: T(11), dur: 1.0, ...cuA(440, 150, .42), creep: .2, drift: .006 },               // the date
    { t: T(18), dur: .7, ...atMan(1.55, 1.58, 1.52, 42), creep: .2, drift: .02 },          // he laughs
    { t: T(24), dur: .9, ...cuA(440, 300, .46), creep: .2, drift: .006 },                 // his name
    { t: T(34), dur: 1.0, ...cuA(440, 320, .38, 36), creep: .25, drift: .004 },           // FOUND DEAD
    { t: T(38), dur: .8, ...atMan(1.3, 1.62, 1.56, 40), creep: .2, drift: .01 },         // terrified
    { t: T(45), dur: .7, ...cuA(234, 600, .27), creep: .3, drift: .005 },                 // his house
    { t: T(47) + .1, dur: .5, ...cuA(658, 600, .27), creep: .3, drift: .005 },            // his clothes
    { t: T(52), dur: .6, ...cuA(620, 900, .34), creep: .25, drift: .005 },                // the airport
    { t: T(61), dur: .7, ...atMan(1.8, 1.58, 1.5, 44, .1), creep: .1, drift: .02 },     // the police
    { t: T(73) + .2, dur: 1.2, ...atMan(2.3, 1.38, 1.0, 50, .45), creep: .25, drift: .03 },   // he packs
    // whip pan to the car on the night road
    { t: T(82) + .15, dur: .4, move: 'whip', ...CF, creep: .3, drift: .02 },
    { t: T(88), dur: .8, pos: [100.1, 1.3, .4], look: [PHC.x, PHC.y, PHC.z], fov: 40, creep: .2, drift: .004 },   // the phone rings
    { t: T(94), dur: .6, pos: [100.07, 1.25, .47], look: [PHC.x, PHC.y, PHC.z], fov: 38, creep: .2, drift: .003 },   // his own number
    { t: T(97), dur: .6, pos: [100.3, 1.5, 1.7], look: [DR.x, FACE_Y, DR.z], fov: 40, creep: .08, drift: .006 },    // the voice
    { t: T(120), dur: .9, pos: [99.75, 1.5, .8], look: [P2.x, P2.y, P2.z], fov: 46, creep: .3, drift: .01 },        // the passenger seat
    { t: T(125), dur: .7, ...cuB(440, 600, .5, 40), creep: .3, drift: .005 },
    { t: T(130), dur: .6, ...cuB(440, 320, .42), creep: .1, drift: .004 },
    { t: T(141), dur: .6, pos: [100.28, 1.5, 1.65], look: [DR.x, FACE_Y, DR.z], fov: 40, creep: .15, drift: .006 },   // he smiles
    { t: T(146), dur: .7, ...cuB(440, 665, .42), creep: .15, drift: .004 },               // the photograph
    { t: T(161), dur: 1.0, ...cuB(270, 620, .24, 34), creep: .2, drift: .003 },           // someone behind him
    { t: T(165), dur: .7, pos: [99.85, 1.55, 1.75], look: [100.25, 1.18, -.7], fov: 50, creep: .3, drift: .01 },     // he turns: nobody
    { t: T(173), dur: .7, ...cuB(440, 665, .42), creep: .15, drift: .004 },               // back to the photo
    { t: T(186), dur: .8, ...cuB(270, 620, .26, 34), creep: .2, drift: .003 },           // an empty driver's seat
    { t: T(192), dur: .7, ...cuB(440, 1110, .44), creep: .15, drift: .003 },              // the last sentence
    { t: TE(200) + 1.1, dur: 1.3, pos: [100.2, 1.45, 2.05], look: [100.36, 1.15, -.2], fov: 44, creep: .3, drift: .01 },   // the seat is empty
  ];
  for (let i = 1; i < keys.length; i++) if (keys[i].t <= keys[i - 1].t) throw new Error('camera keys out of order at ' + i);
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(T(34), .5); cp.kick(T(112), 1.0); cp.kick(T(161), .6); cp.kick(T(186) - .2, .5);
  return cp;
}

// ---------------------------------------------------------------- SETUP
const roadDist = t => { const tb = T(112), k = Math.min(1, Math.max(0, (t - tb) / .9)); return ROADV * Math.min(t, tb) + ROADV * .9 * (k - k * k / 2); };
export async function setup(ctx) {
  W = wordTimes(ctx.words); groups = groupWords(ctx.words);
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.7) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#141a36');
  buildHouse(scene); buildProps(scene); buildCar(scene);
  dyn.moon.color.set('#ffc0a0'); dyn.moon.intensity = 2.6;          // a low dawn sun through the window
  dyn.hemi.color.set('#a8a4e8'); dyn.hemi.groundColor.set('#4a3a5e');
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.armL = new Arm3D(scene, cast.man); dyn.armR = new Arm3D(scene, cast.man);
  dyn.sunBeam = beam(scene, [-4.1, 1.7, WIN.z], [-.8, 0, -1.6], { r0: .5, r1: 1.4, color: '#ffc8a0', strength: .16 });
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['paper', 19], ['police', 59], ['drive', 82], ['call', 86], ['brake', 111], ['second', 122], ['turn', 157], ['end', 170]]) cue(i < 0 ? 0 : T(i), 'section', { name: n });
  cue(T(82) - .2, 'whoosh');
  cue(.1, 'paper'); cue(T(36), 'paper', { g: .7 }); cue(T(122) + .2, 'paper', { g: .6 });
  cue(T(11), 'rise', { dur: T(13) - T(11) + .2, g: .5 }); cue(T(24), 'rise', { dur: .6, g: .5 }); cue(T(34), 'boom', { g: .6 });
  cue(T(59) + .3, 'ring', { dur: 1.2 }); cue(T(66), 'laugh', { dur: 1.6 });
  cue(T(78), 'zip', { dur: .5 });
  cue(T(82), 'engine', { dur: T(112) - T(82) + .3 });
  cue(T(88) - .3, 'buzz', { dur: T(96) - T(88) + .3 }); cue(T(96), 'click');
  cue(T(100), 'whisper', { dur: TE(110) - T(100) + .2 });
  cue(T(112), 'screech', { dur: 1.1 }); cue(T(112) + .9, 'thud');
  cue(T(146), 'rise', { dur: T(158) - T(146), g: .6 }); cue(T(161), 'boom', { g: 1.0 });
  cue(T(163), 'heart', { dur: T(178) - T(163) }); cue(T(178), 'rise', { dur: T(181) - T(178) + .3, g: .7 }); cue(T(186) - .2, 'boom', { g: .8 });
  cue(TE(200) + .1, 'boom', { g: 1.1 });
}

// ---------------------------------------------------------------- PER FRAME
const GRADE = { house: [1.04, .99, .96], car: [.95, .98, 1.07] };
const focusOn = (cam, p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const phase = t < T(82) - .05 ? 'house' : 'car';
  dyn.phase = phase;
  const A = i => T(i) - 2 / FPS, fi = Math.floor(t * FPS), man = cast.man;
  const tint = [1, 1, 1].map((v, i) => [1, .99, .98][i] / GRADE[phase][i]);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  dyn.armL.hide(); dyn.armR.hide(); dyn.paperA.visible = dyn.phoneH.visible = false; dyn.haXY = null;
  dyn.candle.scale.set(1, 1 + .15 * Math.sin(t * 19) * Math.sin(t * 7.3), 1);
  const house = phase === 'house';
  dyn.lampL.intensity = house ? 7 : 0; dyn.lampL.castShadow = house; dyn.moon.intensity = house ? 2.6 : 0; dyn.moon.castShadow = house;
  dyn.carMoon.intensity = house ? 0 : 2.0; dyn.carMoon.castShadow = !house; dyn.dash.intensity = house ? 0 : 3.5; dyn.dome.intensity = house ? 0 : 3.2; if (dyn.top) dyn.top.forEach(m => m.visible = cam.position.y < 1.63);
  dyn.hemi.intensity = house ? 1.15 : 1.05; dyn.hemi.color.set(house ? '#a8a4e8' : '#6a7ad8');
  dyn.sunBeam.material.uniforms.uT.value = t;
  let look;
  if (house) {
    man.show(); man.place(MH.x, 0, MH.z, cam, tint);
    const laugh = t > A(15) && t < A(19), scared = t > A(19), call = t > A(59) && t < A(71), pack = t > A(71);
    const talk = call && t > A(69) ? flap(ctx.env, t) : 0;
    const md = { expr: laugh ? 'laugh' : call ? 'worried' : pack ? 'focused' : scared ? (t > A(29) ? 'surprised' : 'worried') : 'neutral',
      look: call ? .25 : 0, lookY: (call || pack) ? 0 : .55, gazeY: (call || pack) ? 0 : .9, brow: scared ? .8 : 0, sweat: t > A(36) ? .9 : 0,
      mouth: talk, blink: bl(1, A(15), A(19), A(29), A(59), A(71)), lit: 1, shade: '#d8d0e8', rim: { color: '#ffc8a0', a: .4 } };
    const shake = scared && !call && !pack ? Math.sin(t * 41) * .003 + Math.sin(t * 27) * .002 : 0;
    if (!call && !pack) {
      // both hands on the paper
      md.noArmL = md.noArmR = true;
      dyn.paperA.visible = true; dyn.paperA.position.copy(HP).add(V(shake, shake * .5, 0)); dyn.paperA.rotation.set(0, Math.atan2(NH.x, NH.z), 0);
      dyn.paperA.paint(`${Math.round(lin(t, T(13), T(14) + .4) * 16)}-${Math.round(lin(t, T(24) - .1, T(24) + .5) * 16)}`, lin(t, T(13), T(14) + .4), lin(t, T(24) - .1, T(24) + .5));
      man.draw(md);
      dyn.armL.set(-1, dyn.paperA.position.clone().addScaledVector(RH, -.2).add(V(0, -.04, .0)), { sag: .07, tint });
      dyn.armR.set(1, dyn.paperA.position.clone().addScaledVector(RH, .2).add(V(0, -.04, .0)), { sag: .07, tint });
    } else if (call) {
      // the phone at his ear, the paper hanging from the other hand
      md.noArmR = true; md.armL = [14, 20];
      man.draw(md);
      const ph = man.toWorld(150, 190, .07);
      dyn.phoneH.visible = true; dyn.phoneH.position.copy(ph); dyn.phoneH.lookAt(cam.position); dyn.phoneH.rotateZ(-.3);
      const k = t - T(61); dyn.phoneH.scr.paint(`p${Math.floor(k)}-${t > T(66) ? fi : 0}`, 'police', Math.max(0, k), t > T(66) ? fi : 0);
      dyn.armR.set(1, ph.clone().add(V(0, -.07, 0)), { sag: .06, tint });
      if (t > T(66) - .1 && t < T(71)) { const sp = ph.clone().project(cam); dyn.haXY = [(sp.x + 1) / 2, (1 - sp.y) / 2, t - T(66) + .1]; }
    } else {
      // packed: his hand on the suitcase handle
      md.noArmR = true; md.armL = [14, 20];
      man.draw(md);
      const lift = ramp(t, T(78), T(80)) * .06;
      dyn.case.position.y = lift;
      dyn.armR.set(1, dyn.case.localToWorld(V(0, .77, 0)), { sag: .04, tint });
    }
    if (!pack) dyn.case.visible = t > T(59); else dyn.case.visible = true;
    man.castFrom(V(-9, 4.6, -1.0));
    const onPaper = (t > T(11) - .1 && t < T(15)) || (t > T(24) - .2 && t < T(36)) || (t > T(45) - .3 && t < T(59));
    look = onPaper ? focusOn(cam, HP, 4, .15) : focusOn(cam, V(MH.x, 1.45, MH.z), 3, .6);
    Object.assign(look, { sat: 1.1, lift: [.1, .08, .12], bloom: .8, vignette: .34 + (scared ? .06 : 0) });
  } else {
    // in the car: hands on the wheel, the road and the posts slide past; then he brakes
    const d = roadDist(t), mov = t < T(112) + .9;
    dyn.road.material.map.offset.y = -d / (160 / 12);
    for (const e of dyn.scen) e.o.position.z = ((((e.z0 - d) % e.span) + e.span) % e.span) - 80;
    dyn.sign.position.z = 34 - Math.max(0, roadDist(t) - roadDist(T(100)));
    let near = null; for (const e of dyn.lamps) if (Math.abs(e.o.position.z) < 12 && (!near || Math.abs(e.o.position.z) < Math.abs(near.o.position.z))) near = e;
    dyn.passL.intensity = near ? 6 * (1 - Math.abs(near.o.position.z) / 12) : 0; if (near) dyn.passL.position.set(C.x + 2.15, 4.8, near.o.position.z);
    const br = t > T(112) ? Math.max(0, 1 - (t - T(112) - 2.5) / 2) : 0;
    dyn.brakeGlow.scale.setScalar(br * 1.1); dyn.brakeGlow.visible = br > 0;
    dyn.brake.forEach(m => m.material.color.copy(HDR(1.4 + br * 2.5, .2 + br * .3, .2 + br * .3)));
    dyn.car.position.y = mov ? .005 * Math.sin(t * 13) + .003 * Math.sin(t * 29) : 0;
    dyn.car.rotation.x = t > T(112) ? -.035 * Math.sin(Math.min(1, (t - T(112)) / 1.1) * Math.PI) : 0;
    // the phone: navigation, then it rings (his own number), then the call
    const mode = t < T(86) ? 'nav' : t < T(96) ? 'ring' : 'call';
    dyn.phoneC.scr.paint(`${mode}${mode === 'nav' ? '' : mode === 'ring' ? fi : Math.floor((t - T(96)) * 2) + '-' + (fi >> 1)}`, mode, Math.max(0, t - T(96)), fi);
    // paper B: the photo changes, the last sentence appears
    const k = ramp(t, T(179), T(181) + .2), m = lin(t, T(195) - .4, T(196));
    dyn.paperB.paint(`${Math.round(k * 20)}-${Math.round(m * 12)}`, k, m);
    const onB = (t > T(122) && t < T(140)) || (t > T(142) + .2 && t < T(165) - .4) || t > T(173) - .3 && t < TE(200) + .2;
    const gone = t > T(189) || (onB && cam.position.y > 1.63);
    if (!gone) {
      man.show(); man.place(DR.x, -.12 + dyn.car.position.y, DR.z, cam, tint);
      const turned = t > A(165) && t < A(170);
      const ex = t < A(86) ? 'neutral' : t < A(98) ? 'worried' : t < A(140) ? 'surprised' : t < A(142) ? 'smile' : 'worried';
      const md = { expr: ex, back: turned, look: t > A(115) && t < A(140) ? -.6 : t > A(146) ? -.5 : t > A(86) && t < A(97) ? -.4 : 0,
        lookY: t > A(115) && t < A(140) || t > A(146) ? .5 : t > A(86) && t < A(97) ? .3 : 0, brow: t > A(97) ? .8 : 0, sweat: t > A(97) && !(t > A(140) && t < A(142)) ? 1 : 0,
        blink: bl(2, A(86), A(98), A(140), A(142), A(165), A(170)), lit: 1, shade: '#c8d0f0', rim: { color: '#7fb0ff', a: .45 } };
      if (!turned) { md.noArmL = md.noArmR = true; }
      man.draw(md); man.castFrom(V(C.x - 6, 12, 7));
      if (!turned) {
        dyn.armL.set(-1, WH.clone().add(V(-.15, .02, -.02)), { sag: .05, tint });
        dyn.armR.set(1, WH.clone().add(V(.15, .02, -.02)), { sag: .05, tint });
      }
    } else man.hide();
    dyn.dome.position.set(gone ? C.x + .35 : C.x, gone ? 1.5 : 1.6, gone ? .2 : -.9); if (gone) dyn.dome.intensity = 6;
    const onPh = t > T(86) && t < T(97) - .3;
    look = onB ? focusOn(cam, P2, 4, .15) : onPh ? focusOn(cam, PHC, 5, .15) : focusOn(cam, V(DR.x, FACE_Y, DR.z), 3, .7);
    Object.assign(look, { sat: 1.08, lift: [.06, .07, .15], bloom: .9, vignette: .42 });
  }
  look.tint = GRADE[phase];
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (t >= T(161) && t < T(161) + 2 / FPS) ? .25 : (t >= TE(200) + .1 && t < TE(200) + .1 + 2 / FPS) ? .2 : 0;
  look.captions = false;
  return look;
}

// "TODAY: DEC 10", the police laughing, the captions, a SUBSCRIBE button at the end
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const label = (txt, y, a = 1, col = 'rgba(245,240,255,.95)') => {
    g.save(); g.globalAlpha = a; g.font = `900 ${50 * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(20,14,30,.55)'; g.fillText(txt, Wd / 2 + 4 * s, y + 4 * s); g.fillStyle = col; g.fillText(txt, Wd / 2, y); g.restore();
  };
  if (t > T(11) + .2 && t < T(15) - .1) label('TODAY: THURSDAY, DEC 10', 260 * s, Math.min(1, (t - T(11) - .2) / .25, (T(15) - .1 - t) / .2));
  if (dyn.haXY) {
    let [u, v, k] = dyn.haXY; u = Math.min(.62, Math.max(.2, u)); v = Math.min(.5, Math.max(.3, v));
    for (let i = 0; i < 3; i++) {
      const a = k - i * .35; if (a < 0) continue;
      const x = u * Wd + (110 + i * 70) * s, y = v * H - (40 + a * 220) * s, sz = (54 + 8 * Math.sin(a * 12)) * s;
      g.save(); g.globalAlpha = Math.min(1, a * 4, (2 - a) * 2); g.translate(x, y); g.rotate(.2 * Math.sin(a * 5 + i));
      g.font = `900 ${sz}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 9 * s; g.strokeStyle = '#2a1a2c'; g.strokeText('HA', 0, 0); g.fillStyle = '#ffd84a'; g.fillText('HA', 0, 0); g.restore();
    }
  }
  drawCaption(g, groups, t, Wd, H);
  const t0 = TE(200) + .15;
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
