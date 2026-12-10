// Ayna (The Mirror) — an English horror short in the egg-head style. Fiction, the user's own script.
// A man takes every mirror out of his house and blacks out the windows; his wife thinks he is losing his mind.
// Three days earlier his reflection began to move on its own (smiled, waved, pointed behind him). Tonight it stands in
// the bare bathroom wall where the mirror used to hang, without him, raises a finger to its lips: "Tomorrow, I'll take
// your place." That's why.
// Sets: HOUSE (x≈0, the night living room of `bodrum`, without the phone and photo; the basement door is now a hall door)
//       BATH (x≈100, tiled bathroom: sink, the mirror, and behind the mirror's opening a shallow "mirror room" where the
//       reflection card stands, flipped). No hard cuts: every set change is a whip pan, every shot change a glide or whip.
// Light: house = table lamp (warm key, shadows) against the moon (cool), later only the lamp (curtains shut)
//        bath (memory) = the vanity bulb over the mirror (warm key) against a cold window; bath (tonight) = his flashlight
//        (warm spot) against the cold window; the mirror room has its own cold-green light.
import * as THREE from 'three';
import { stoneTex, woodTex, carpetTex, tileTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D, holedWall } from '/engine/src/vista.js';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, beam, glow, addBlend } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';

export const NAME = 'ayna';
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
function bathTileTex({ base = '#bfe0d8', rep = [1, 1], band = false } = {}) {
  const [c, g] = cv(256, 256), R = rng(31);
  for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) { g.fillStyle = shade(base, .95 + R() * .08); g.fillRect(x, y, 64, 64); }
  if (band) { g.fillStyle = D('#5a8aa8'); g.fillRect(0, 96, 256, 64); g.fillStyle = D('#e8eef0'); g.strokeStyle = D('#3a5a7a'); g.lineWidth = 2.5;
    for (let x = 32; x < 256; x += 64) { g.beginPath(); g.moveTo(x, 104); g.lineTo(x + 20, 128); g.lineTo(x, 152); g.lineTo(x - 20, 128); g.closePath(); g.fill(); g.stroke(); } }
  g.strokeStyle = shade(base, .74); g.lineWidth = 2;
  for (let k = 0; k <= 256; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); }
  return tx(c, rep);
}
// the man's carried mirror: wooden back to the camera (he will not look into it)
function carriedMirror() {
  const g = new THREE.Group();
  const back = new THREE.Mesh(new THREE.BoxGeometry(.5, .72, .04), painted(woodTex({ base: '#c08a5a', plank: 96, vertical: true }))); g.add(back);
  const fr = flat('#d8b860');
  for (const [w, h, x, y] of [[.56, .05, 0, .37], [.56, .05, 0, -.37], [.05, .78, .27, 0], [.05, .78, -.27, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .06), fr); b.position.set(x, y, 0); g.add(b); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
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
  const shadeM = new THREE.MeshBasicMaterial({ color: HDR(2.4, 1.75, .95), side: THREE.DoubleSide });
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
  L.add(new THREE.HemisphereLight('#7c8cf0', '#3a3060', 1.15));
  dyn.lampL = pointKey('#ffc880', 9, [LAMP.x, 1.3, LAMP.z + .1], { far: 12 }); L.add(dyn.lampL);
  dyn.moon = keySpot('#9fb4ff', 2.2, [-9, 4.6, -1.0], [0, 0, -1.6], .32, { near: 3, far: 20, size: 2048 }); L.add(dyn.moon); L.add(dyn.moon.target);
  const sc = new THREE.PointLight('#ffc070', 3.2, 4.5, 1.3); sc.position.set(-.55, 1.95, -3.7); L.add(sc);
  const cl = new THREE.PointLight('#ffb060', 1.2, 2.2, 1.6); cl.position.set(.95, 1.2, -3.45); L.add(cl);
    scene.add(L); sets.house = { g, L };
  shadows(g);
  view.castShadow = false;
}
// what is left after the mirrors went: paler wallpaper where they hung, a nail in each; the covered stack of mirrors
const STACK = V(1.45, 0, -2.25);
function houseExtras(scene) {
  const g = new THREE.Group(); scene.add(g);
  const pale = painted(damaskTex({ base: '#c2dcd8', rep: [1, 1] }));
  for (const [x, y, w, h] of [[-2.9, 1.75, .62, .9], [2.35, 1.62, .5, .66]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pale); p.position.set(x, y, -3.985); g.add(p);
    box(.03, .03, .05, flat('#4a3a3a'), x, y + h / 2 - .06, -3.96, g);
  }
  for (const [z, y, w, h] of [[.15, 1.72, .7, 1.0], [1.15, 1.55, .45, .6]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pale); p.rotation.y = -Math.PI / 2; p.position.set(3.985, y, z); g.add(p);
    box(.05, .03, .03, flat('#4a3a3a'), 3.96, y + h / 2 - .06, z, g);
  }
  // the stack: frames leaning on the armchair side, a sheet thrown over them
  for (let i = 0; i < 4; i++) { const b = box(.55 + i * .05, .8 - i * .06, .04, flat(['#d8b860', '#8a5a3e', '#c8c0d8', '#a07a4a'][i]), STACK.x + i * .02, .42, STACK.z - i * .06, g); b.rotation.x = -.18; }
  const sheet = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), flat('#dcdcec')); sheet.scale.set(.42, .9, .32); sheet.position.set(STACK.x + .03, 0, STACK.z - .08); g.add(sheet);
  dyn.carry = carriedMirror(); scene.add(dyn.carry);
  sets.house.g.add(g);
  shadows(g);
}

// ---------------------------------------------------------------- BATH (x = 100)
const BX = 100, MW = .74, MH0 = 1.08, MH1 = 2.02, MZ = -2;            // the mirror's opening in the back wall
const REF = V(100, 0, -2.85);                                           // where the reflection stands, behind the wall
function buildBath(scene) {
  const g = new THREE.Group(); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), painted(tileTex({ a: '#8aa0c8', b: '#e4e0ee', ink: '#4a5a7a', rep: [6, 6] }))); floor.rotation.x = -Math.PI / 2; floor.position.set(BX, 0, .5); g.add(floor);
  const tileM = (w, h) => painted(bathTileTex({ rep: [w / .6, h / .6] }));
  const back = holedWall(5, 2.8, [-MW / 2, MH0, MW / 2, MH1], painted(bathTileTex({ rep: [1 / .6, 1 / .6] }))); back.position.set(BX, 0, MZ); g.add(back);
  const wall = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.8), tileM(w, 2.8)); m.position.set(x, 1.4, z); m.rotation.y = ry; g.add(m); };
  wall(5, BX - 2.5, .5, Math.PI / 2); wall(5, BX + 2.5, .5, -Math.PI / 2); wall(5, BX, 3, Math.PI);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), flat('#5a6488')); ceil.rotation.x = Math.PI / 2; ceil.position.set(BX, 2.8, .5); g.add(ceil);
  // a patterned band at sink height, proud of the walls
  const bandM = (w) => painted(bathTileTex({ rep: [w / .6, 1], band: true }));
  for (const [x0, x1] of [[-2.5, -MW / 2 - .15], [MW / 2 + .15, 2.5]]) { const w = x1 - x0, b = new THREE.Mesh(new THREE.BoxGeometry(w, .15, .02), bandM(w)); b.position.set(BX + (x0 + x1) / 2, .95, MZ + .02); g.add(b); }
  box(5, .1, .05, flat('#e8eef2'), BX, .05, MZ + .03, g);
  // the sink cabinet and basin, a tap, a soap, a towel ring
  box(.86, .8, .46, flat('#6a88b8'), BX, .4, MZ + .25, g); box(.9, .05, .5, flat('#eef0f6'), BX, .82, MZ + .25, g);
  const basin = cyl(.22, .17, .1, flat('#f4f6fa'), BX, .88, MZ + .26, g, 24); void basin;
  cyl(.02, .02, .18, flat('#c8ccd8'), BX, .95, MZ + .08, g, 10); box(.03, .03, .12, flat('#c8ccd8'), BX, 1.03, MZ + .13, g);
  box(.1, .05, .06, flat('#e88aa8'), BX + .32, .87, MZ + .15, g);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.12, .015, 8, 24), flat('#c8ccd8')); ring.position.set(BX + 1.0, 1.3, MZ + .03); g.add(ring);
  box(.2, .4, .03, flat('#e8a85a'), BX + 1.0, 1.12, MZ + .05, g);
  // the mirror frame (memory only) and the vanity bar with three bulbs
  dyn.frame = new THREE.Group(); g.add(dyn.frame);
  const fr = flat('#d8c890');
  for (const [w, h, x, y] of [[MW + .14, .07, 0, MH1 + .035], [MW + .14, .07, 0, MH0 - .035], [.07, MH1 - MH0, MW / 2 + .035, (MH0 + MH1) / 2], [.07, MH1 - MH0, -MW / 2 - .035, (MH0 + MH1) / 2]]) box(w, h, .05, fr, BX + x, y, MZ + .025, dyn.frame);
  box(.9, .06, .1, flat('#c8ccd8'), BX, 2.2, MZ + .05, dyn.frame);
  dyn.bulbs = [-.3, 0, .3].map(x => { const b = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), new THREE.MeshBasicMaterial({ color: HDR(2.2, 1.7, .9) })); b.position.set(BX + x, 2.16, MZ + .1); b.userData.noShadow = true; dyn.frame.add(b); return b; });
  dyn.vanGlow = glow(scene, [BX, 2.16, MZ + .12], '#ffc070', .4, .35);
  // tonight: the bare spot where the mirror hung, paler tiles, four screw holes; it fades to show what stands behind
  dyn.patch = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH1 - MH0), new THREE.MeshLambertMaterial({ map: bathTileTex({ base: '#d6ece6', rep: [MW / .6, (MH1 - MH0) / .6] }), transparent: true }));
  dyn.patch.position.set(BX, (MH0 + MH1) / 2, MZ + .004); dyn.patch.userData.noShadow = true; g.add(dyn.patch);
  dyn.screws = new THREE.Group(); g.add(dyn.screws);
  for (const [x, y] of [[-.42, MH1 + .05], [.42, MH1 + .05], [-.42, MH0 - .05], [.42, MH0 - .05]]) box(.025, .025, .02, flat('#3a3a4a'), BX + x, y, MZ + .01, dyn.screws);
  // the cold window high on the right wall
  box(.06, .7, .9, flat('#e8eef2'), BX + 2.47, 2.0, -.6, g);
  const wv = new THREE.Mesh(new THREE.PlaneGeometry(.8, .6), new THREE.MeshBasicMaterial({ color: HDR(.6, .85, 1.7) })); wv.rotation.y = -Math.PI / 2; wv.position.set(BX + 2.43, 2.0, -.6); wv.userData.noShadow = true; g.add(wv);
  box(.04, .6, .03, flat('#e8eef2'), BX + 2.42, 2.0, -.6, g);
  // the mirror room behind the wall: the same tiles, a little colder, a door at its back (the bathroom door, reflected)
  const mr = new THREE.Group(); g.add(mr);
  const mt = (w, h) => painted(bathTileTex({ base: '#a8ccd0', rep: [w / .6, h / .6] }));
  const mm = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mt(w, h)); m.position.set(x, y, z); m.rotation.y = ry; mr.add(m); };
  mm(2.4, 2.8, BX, 1.4, -4.2, 0); mm(2.2, 2.8, BX - 1.2, 1.4, -3.1, Math.PI / 2); mm(2.2, 2.8, BX + 1.2, 1.4, -3.1, -Math.PI / 2);
  const mf = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.2), painted(tileTex({ a: '#7a90b8', b: '#d4d4e4', ink: '#4a5a7a', rep: [2.4, 2.2] }))); mf.rotation.x = -Math.PI / 2; mf.position.set(BX, 0, -3.1); mr.add(mf);
  box(.8, 2.0, .04, flat('#6a88b8'), BX + .55, 1.0, -4.17, mr); cyl(.03, .03, .06, flat('#e8c860'), BX + .25, 1.0, -4.12, mr, 10).rotation.x = Math.PI / 2;
  const mc = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.2), flat('#4a5478')); mc.rotation.x = Math.PI / 2; mc.position.set(BX, 2.8, -3.1); mr.add(mc);
  // a faint glare on the glass (memory only): two thin diagonal streaks
  dyn.glare = screenCard(MW, MH1 - MH0, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(w * .15, h); c.lineTo(w * .32, h); c.lineTo(w * .7, 0); c.lineTo(w * .53, 0); c.fill(); c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(w * .42, h); c.lineTo(w * .47, h); c.lineTo(w * .85, 0); c.lineTo(w * .8, 0); c.fill(); }, { add: true, gain: 1, layer: 1 });
  dyn.glare.paint(1); dyn.glare.position.set(BX, (MH0 + MH1) / 2, MZ + .006); g.add(dyn.glare);
  // lights: the vanity bulbs (warm key, memory) or his flashlight (tonight); the cold window; a weak blue fill; the
  // mirror room's own cold light
  const L = new THREE.Group();
  dyn.bathHemi = new THREE.HemisphereLight('#7a88e8', '#2e2c52', 1.0); L.add(dyn.bathHemi);
  dyn.vanL = pointKey('#ffc880', 4, [BX, 2.1, MZ + .45], { far: 10 }); L.add(dyn.vanL);
  const cold = keySpot('#8fb0ff', 1.3, [BX + 5, 3.2, -.6], [BX - .5, 0, -.8], .6, { near: 1, far: 14, size: 1024 }); L.add(cold); L.add(cold.target);
  dyn.mirL = new THREE.PointLight('#a0e0d0', 2.2, 4, 1.4); dyn.mirL.position.set(BX - .4, 2.2, -3.3); L.add(dyn.mirL);
  dyn.torch = new THREE.SpotLight('#ffe8b8', 0, 12, .3, .55, 1.1); dyn.torch.castShadow = true; dyn.torch.shadow.mapSize.set(1024, 1024); dyn.torch.shadow.bias = -.001; L.add(dyn.torch); L.add(dyn.torch.target);
  scene.add(L); sets.bath = { g, L };
  shadows(g);
  wv.castShadow = false; dyn.patch.castShadow = false;
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { hat: 'hair', hairColor: '#3a2a2a', cloth: '#5a86c0', clothDark: '#3a5a8a', buttons: '#e8d8b0', pocket: true, height: 1.76 },
  wife: { hat: 'long', hatBack: true, hairColor: '#4a2a3a', cloth: '#c86a7a', clothDark: '#8a4458', height: 1.64, headW: 262, headH: 250 },
};

// ---------------------------------------------------------------- WORDS (by index into voice/words.json)
// 2 removed 4 mirror 7 house 8 He 10 covered 12 windows 15 curtains 16 His(wife) 24 But 30 Three 37 reflection 38 move
// 40 At 44 smiled 47 wasn't 49 Then 52 waving 53 Yesterday 55 pointed 56 behind 58 Tonight 59 looked 64 wall 65 His
// 68 standing 70 But 72 wasn't 73 It 74 slowly 75 raised 80 lips 81 And 82 whispered 83 Tomorrow 87 place 88 That's 89 why
let T, TE;
const NOCAP = typeof location !== 'undefined' && /[?&]nocap=1/.test(location.search);   // render.mjs --nocap (thumbnails)
const WMAN = V(-3.15, 0, -.75);   // the man at the window, closing the curtains
const RM = V(100, 0, -1.25);     // the man at the sink (memory)
const DOOR = V(98.75, 0, .9);      // the man in the doorway (tonight)

// ---------------------------------------------------------------- CAMERA (no hard cuts: whips and glides only)
function cameraPath() {
  const keys = [
    // hook: him carrying a mirror (its back to us) -> whip: the pale marks where mirrors hung -> whip: the covered stack
    { t: 0, pos: [M.x + .35, 1.5, M.z + 2.45], look: [M.x - .05, 1.0, M.z - .2], fov: 50, creep: .3, drift: .03 },
    { t: T(4) - .02, dur: .3, move: 'whip', pos: [2.0, 1.62, .1], look: [4, 1.66, .55], fov: 52, creep: .35, drift: .03 },
    { t: T(7) - .05, dur: .3, move: 'whip', pos: [M.x + 1.25, 1.5, M.z + 1.55], look: [M.x + .6, .95, M.z - .7], fov: 52, creep: .3, drift: .03 },
    // the window: black curtains slide shut
    { t: T(10) - .1, dur: .3, move: 'whip', pos: [-1.7, 1.55, .9], look: [-3.7, 1.45, -1.25], fov: 52, creep: .3, drift: .03 },
    // his wife in the hall door, over his shoulder
    { t: T(16) - .08, dur: .3, move: 'whip', pos: [-.45, 1.55, .6], look: [-.75, 1.3, -2.4], fov: 52, creep: .3, drift: .02 },
    // but he knew: his face
    { t: T(24) - .08, dur: .3, move: 'whip', pos: [M.x + .15, 1.5, M.z + 1.55], look: [M.x, 1.38, M.z], fov: 46, creep: .3, drift: .02 },
    // three days earlier: the bathroom, over his shoulder into the mirror
    { t: T(30) - .1, dur: .34, move: 'whip', pos: [100.72, 1.6, .35], look: [99.98, 1.5, -2.6], fov: 46, creep: .3, drift: .02 },
    // at first it smiled: from the side, both faces
    { t: T(40) + .3, dur: 1.0, pos: [99.0, 1.55, .3], look: [100.06, 1.45, -1.97], fov: 56, creep: .3, drift: .015 },
    // then it waved: closer on the glass
    { t: T(49) + .2, dur: .8, pos: [99.12, 1.57, .05], look: [100.1, 1.47, -2.0], fov: 54, creep: .3, drift: .015 },
    // yesterday it pointed behind him
    { t: T(53) - .08, dur: .3, move: 'whip', pos: [101.0, 1.52, .3], look: [99.94, 1.42, -1.97], fov: 56, creep: .3, drift: .015 },
    // tonight: dark, from behind him in the doorway, his flashlight on the bare wall
    { t: T(58) - .1, dur: .34, move: 'whip', pos: [99.0, 1.62, 2.35], look: [99.9, 1.35, -1.8], fov: 50, creep: .25, drift: .02 },
    // his reflection was standing there: push in
    { t: T(65) + .4, dur: 1.0, pos: [100.55, 1.52, .55], look: [100, 1.45, -2.3], fov: 48, creep: .3, drift: .02 },
    // but he wasn't: low and wide, the empty floor in front of it, him far back at the door
    { t: T(70) - .08, dur: .3, move: 'whip', pos: [100.55, .95, .7], look: [100, 1.12, -1.8], fov: 60, creep: .3, drift: .015 },
    // finger to its lips: slow push on the reflection
    { t: T(73) + .3, dur: .9, pos: [100.04, 1.6, -1.05], look: [100, 1.58, -2.8], fov: 42, creep: .35, drift: .015 },
    { t: T(81) + .2, dur: .9, pos: [100.02, 1.62, -1.45], look: [100, 1.6, -2.8], fov: 40, creep: .45, drift: .01 },
    // that's why: back home, the dark room, him at the lamp
    { t: T(88) - .1, dur: .34, move: 'whip', pos: [M.x + .25, 1.45, M.z + 1.45], look: [M.x + .05, 1.3, M.z], fov: 48, creep: .3, drift: .02 },
  ];
  for (let i = 1; i < keys.length; i++) if (keys[i].t <= keys[i - 1].t) throw new Error('camera keys out of order at ' + i);
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(T(38) + .05, .5); cp.kick(T(56) + .05, .7); cp.kick(T(65) + .15, .6); cp.kick(T(83) + .02, .5);
  return cp;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  W = wordTimes(ctx.words); groups = groupWords(ctx.words);
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#141a36');
  buildHouse(scene); houseExtras(scene); buildBath(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  cast.refl = new Toon(LOOK.man, scene);
  dyn.armL = new Arm3D(scene, cast.man); dyn.armR = new Arm3D(scene, cast.man);
  smokes.dust = new Smoke(scene, { color: '#f0e6d8', maxPoints: 300, H: ctx.H, additive: true, near: .8 });
  smokes.dust.wisps.push({ n: 120, size: .012, alpha: .4, speed: .02, on: () => dyn.where === 'house' && !dyn.dark, path: (u, t, i) => {
    const k = hash(i, 1); return [-3.6 + k * 3.4 + Math.sin(t * .3 + i) * .05, 1.9 - k * 1.5 + (hash(i, 2) - .5) * .7 + (u - .5) * .2, -1.4 + (hash(i, 3) - .5) * 1.2 - k * .2]; } });
  smokes.dust.wisps.push({ n: 120, size: .012, alpha: .45, speed: .02, on: () => dyn.where === 'bath' && dyn.tonight, path: (u, t, i) => {
    const k = hash(i, 1), a = DOOR.clone().setY(1.25), b = V(BX, 1.55, MZ), p = a.lerp(b, .15 + k * .8);
    return [p.x + (hash(i, 2) - .5) * .5 * k + Math.sin(t * .4 + i) * .03, p.y + (hash(i, 3) - .5) * .5 * k + (u - .5) * .1, p.z]; } });
  dyn.moonBeam = beam(scene, [-4.1, 1.7, WIN.z], [-.8, 0, -1.6], { r0: .5, r1: 1.4, color: '#a8c0ff', strength: .16 });
  dyn.torchBeam = beam(scene, [98.98, 1.18, .95], [BX + .05, 1.45, MZ + .05], { r0: .04, r1: .5, color: '#ffe8b8', strength: .2 });
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['wife', 16], ['memory', 30], ['tonight', 58], ['reveal', 65], ['whisper', 81], ['end', 88]]) cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const i of [4, 7, 10, 16, 24, 30, 53, 58, 70, 88]) cue(T(i) - .15, 'whoosh');
  cue(T(12), 'curtain', { dur: TE(15) - T(12) + .3 }); cue(T(7) + .3, 'thud', { g: .5 });
  cue(T(30), 'drone', { dur: T(58) - T(30) }); cue(T(38) + .05, 'boom', { g: .6 }); cue(T(56) + .05, 'boom', { g: .8 });
  cue(T(58) + .1, 'click'); cue(T(65) + .1, 'rise', { dur: T(68) - T(65) + .5 }); cue(T(68) + .1, 'boom', { g: 1.0 });
  cue(T(73), 'heart', { dur: T(81) - T(73) }); cue(T(83) - .05, 'rise', { dur: TE(87) - T(83) }); cue(TE(87) + .02, 'boom', { g: 1.1 });
}

// ---------------------------------------------------------------- PER FRAME
const vis = (set, on) => { sets[set].g.visible = on; sets[set].L.visible = on; };
const SHADE = { house: '#d4d0ee', mem: '#e2d6c8', bath: '#cfd0ec' };
const GRADE = { house: [1, .98, 1.02], mem: [1.08, 1.0, .88], bath: [.95, .99, 1.05] };
const FACE = { house: [1, .99, .98], mem: [1, .97, .9], bath: [.97, .98, 1] };
const focusOn = (cam, p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
export function frame(t, ctx) {
  const { cam, env } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const where = cam.position.x < 50 ? 'house' : 'bath';
  const tonight = where === 'bath' && t > T(58) - .2, mem = where === 'bath' && !tonight;
  const gk = mem ? 'mem' : where;
  const A = i => T(i) - 2 / FPS;
  dyn.where = where; dyn.tonight = tonight; dyn.mem = mem; dyn.gk = gk;
  vis('house', where === 'house'); vis('bath', where === 'bath');
  for (const c of Object.values(cast)) c.hide();
  dyn.armL.hide(); dyn.armR.hide(); dyn.carry.visible = false;
  dyn.lampGlow.visible = dyn.sconceGlow.visible = where === 'house'; dyn.vanGlow.visible = mem; dyn.torchBeam.visible = false;
  const tint = FACE[gk].map((v, i) => v / GRADE[gk][i]);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  let look;

  if (where === 'house') {
    dyn.candle.scale.set(1, 1 + .15 * Math.sin(t * 19) * Math.sin(t * 7.3), 1);
    // the curtains close over "windows ... curtains"; then the moon is gone
    const shut = ramp(t, T(12) - .1, TE(15) + .2);
    dyn.curt.forEach(cu => { const s = cu.userData.side; cu.scale.z = lerpN(.32, .62, shut); cu.position.z = WIN.z + s * lerpN(.78, .31, shut); });
    dyn.dark = shut > .5;
    dyn.moon.intensity = 2.2 * (1 - shut); dyn.moonBeam.visible = shut < .95; dyn.moonBeam.material.uniforms.uT.value = t;
    dyn.moonBeam.material.uniforms.uStrength && (dyn.moonBeam.material.uniforms.uStrength.value = .16 * (1 - shut));
    let md, mp = M.clone(), back = false;
    if (t < T(10) - .12) {
      // carrying the mirror, its back to us; over "house." he sets it on the covered stack
      const put = ramp(t, T(7) - .05, T(7) + .55);
      mp = M.clone().lerp(V(STACK.x - .55, 0, STACK.z + .55), ramp(t, 0, T(7)) * .7);
      md = { expr: 'worried', look: put > .3 ? .5 : .1, lookY: .2, gazeY: .3, brow: .4, sweat: .5, blink: bl(1, T(7)), noArmL: put < 1, noArmR: put < 1, armL: [12, 8], armR: [12, 8] };
      cast.man.show(); cast.man.place(mp.x, 0, mp.z, cam, tint);
      const c0 = cast.man.toWorld(0, 640, .16), c1 = V(STACK.x + .04, .5, STACK.z + .05);
      const mc = c0.clone().lerp(c1, put);
      if (put < 1) {
        dyn.carry.visible = true; dyn.carry.position.copy(mc); dyn.carry.rotation.set(-.18 * put, cast.man.mesh.rotation.y, 0);
        const side = new THREE.Vector3(Math.cos(cast.man.mesh.rotation.y), 0, -Math.sin(cast.man.mesh.rotation.y));
        dyn.armL.set(-1, mc.clone().addScaledVector(side, -.27).add(V(0, -.05, .02)), { sag: .04, tint });
        dyn.armR.set(1, mc.clone().addScaledVector(side, .27).add(V(0, -.05, .02)), { sag: .04, tint });
      }
    } else if (t < T(16) - .1) {
      // at the window, pulling the curtains shut
      mp = WMAN; const pull = ramp(t, T(12) - .1, TE(15) + .2);
      md = { expr: 'focused', look: -.8, lookY: 0, gazeX: -1, brow: .3, sweat: .6, blink: bl(2, T(10)), armL: [150 - 60 * pull, -20], armR: [40, 60] };
    } else if (t < T(24) - .1) {
      back = true; md = { back: true, armL: [12, 8], armR: [12, 8] };
    } else if (t < T(88) - .2) {
      md = { expr: 'worried', look: -.55, lookY: 0, gazeX: -1, brow: .6, sweat: .9, lid: 0, blink: bl(3, T(24), T(26)), armL: [12, 8], armR: [12, 8] };
    } else {
      // that's why: wide eyes into the lens, the dark room
      md = { expr: 'surprised', look: 0, lookY: 0, gazeX: 0, brow: 1, sweat: 1, blink: bl(4, T(88)), armL: [24, 30], armR: [24, 30] };
    }
    if (t >= T(10) - .12) { cast.man.show(); cast.man.place(mp.x, 0, mp.z, cam, tint); }
    cast.man.draw({ ...md, lit: 1, shade: SHADE.house, rim: { color: '#ffc880', a: .35 } });
    cast.man.castFrom(V(LAMP.x, 1.3, LAMP.z));
    void back;
    // his wife in the hall door: arms crossed, one brow up
    if (t > T(16) - .3 && t < T(24) + .2) {
      const wp = V(-1.45, 0, -3.5);
      cast.wife.show(); cast.wife.place(wp.x, 0, wp.z, cam, tint);
      cast.wife.draw({ expr: t > A(21) ? 'worried' : 'focused', look: .3, lookY: .1, gazeX: .5, brow: t > A(21) ? .6 : .2, lid: t > A(21) ? 0 : .1, blink: bl(5, A(21)), armL: [30, 115], armR: [34, 105], lit: 1, shade: SHADE.house, rim: { color: '#ffc880', a: .3 } });
      cast.wife.castFrom(V(LAMP.x, 1.3, LAMP.z));
    }
    if (t < T(4) - .05) look = focusOn(cam, cast.man.toWorld(0, 300), 4, 1.2);
    else if (t < T(7) - .1) look = focusOn(cam, V(3.98, 1.65, .5), 4, 1.5);
    else if (t > T(16) - .1 && t < T(24) - .1) look = focusOn(cam, V(-1.45, 1.5, -3.5), 6, 1.2);
    else look = { focus: 4, coc: 0, range: 6 };
    Object.assign(look, { sat: 1.1, lift: [.09, .08, .16], bloom: .85, vignette: .3 + .14 * shut });
  } else {
    // ---- the bathroom: memory (mirror, bulbs on) or tonight (bare wall, his flashlight)
    dyn.frame.visible = mem; dyn.glare.visible = mem; dyn.screws.visible = tonight;
    dyn.vanL.intensity = mem ? 4 : 0; dyn.bathHemi.intensity = mem ? 1.0 : .7;
    const open = tonight ? ramp(t, T(65) - .1, T(68)) : 1;           // the bare patch fades: the reflection is there
    dyn.patch.visible = tonight && open < 1; dyn.patch.material.opacity = 1 - open;
    dyn.mirL.intensity = mem ? 1.6 : 2.6 * open;
    // the man
    let mp, md;
    if (mem) {
      mp = RM.clone();
      const side = t > T(40) + .2;                                     // from the side we see his face
      const turned = t > A(56) + .1;
      if (!side) md = { back: true, armL: [12, 8], armR: [12, 8] };
      else md = { expr: turned ? 'surprised' : t > A(49) ? 'surprised' : 'neutral', look: turned ? -.2 : .75, lookY: 0, gazeX: turned ? -.4 : 1, brow: t > A(44) ? .7 : 0, sweat: t > A(49) ? .8 : 0,
        blink: bl(6, A(44), A(49), A(56)), armL: [12, 8], armR: [12, 8], lit: 1 };
      cast.man.show(); cast.man.place(mp.x, 0, mp.z, cam, tint);
      cast.man.draw({ lit: 1, ...md, shade: SHADE.mem, rim: { color: '#ffc880', a: .3 } });
      cast.man.castFrom(V(BX, 2.1, MZ + .45));
    } else {
      mp = DOOR.clone();
      md = { expr: t > A(68) ? 'surprised' : 'worried', look: .4, lookY: 0, gazeX: .8, brow: t > A(65) ? 1 : .5, sweat: 1, blink: bl(7, A(65), A(68)), armL: [12, 8], armR: [62, 6], propR: 'flashlight', lit: 1 };
      cast.man.show(); cast.man.place(mp.x, 0, mp.z, cam, tint);
      cast.man.draw({ ...md, shade: SHADE.bath, rim: { color: '#ffe0a8', a: .25 } });
      const th = cast.man.hand(1, 0, -24) || V(DOOR.x, 1.2, DOOR.z);
      dyn.torch.position.copy(th); dyn.torch.target.position.set(BX + .05, 1.45, MZ); dyn.torch.intensity = 9;
      dyn.torchBeam.visible = true;
      cast.man.castFrom(V(BX + 5, 3.2, -.6));
    }
    if (!tonight) dyn.torch.intensity = 0;
    // the reflection: the man flipped, behind the glass
    const rd = { flip: true, lit: -1, shade: SHADE.mem, armL: [12, 8], armR: [12, 8], rim: { color: '#a0e0d0', a: .25 } };
    if (mem) {
      Object.assign(rd, { expr: 'neutral', look: .1, lookY: 0, gazeX: 0, blink: bl(6, A(44), A(49), A(56)) });
      if (t > A(38)) { rd.look = .35; rd.gazeX = .6; }                                  // move independently: it turns its head
      if (t > A(44)) { rd.expr = 'grin'; rd.look = .1; rd.gazeX = 0; }                // it smiles
      if (t > A(49)) { rd.expr = 'smile'; rd.armR = [150, 25 + 30 * Math.sin((t - T(49)) * 11)]; }   // it waves
      if (t > A(53)) { rd.expr = 'smug'; rd.lid = .3; rd.armR = [100, 0]; rd.look = .4; }        // it points behind him
      if (NOCAP && t > A(53)) { rd.expr = 'grin'; rd.lid = 0; rd.look = .2; }                   // thumbnail: it grins at him
    } else {
      Object.assign(rd, { expr: 'smug', lid: .35, look: 0, lookY: 0, gazeX: 0, blink: bl(8, A(73), A(81)), shade: SHADE.bath });
      if (t > A(73)) { const k = ramp(t, T(74), TE(80)); rd.noArmR = true; rd.shush = k; rd.expr = k > .9 ? 'smug' : 'neutral'; rd.lid = .45; }
      if (t > A(83) - .1) { rd.shush = 0; rd.noArmR = false; rd.armR = [12, 8]; rd.expr = 'grin'; rd.lid = .1; }
      if (t > A(83) - .1 && t < TE(87) + .1) rd.mouth = flap(env, t) * .9;
      if (t > TE(87) + .1) { rd.expr = 'grin'; rd.mouth = .2; }
    }
    if (mem || open > .02) {
      cast.refl.show();
      const rp = mem ? V(RM.x, 0, MZ - (RM.z - MZ)) : REF;
      cast.refl.place(rp.x, 0, rp.z, cam, tint.map(v => v * (mem ? .98 : 1)));
      // the card must face the viewer through the glass: mirror the camera's angle about the wall
      cast.refl.draw(rd); cast.refl.castFrom(V(BX - .4, 2.2, -3.3));
    }
    if (mem) look = t < T(40) + .2 ? focusOn(cam, V(BX, 1.55, -2.7), 4, 1.4) : focusOn(cam, V(BX, 1.5, -2.2), 3, 2);
    else if (t > T(73)) look = focusOn(cam, V(BX, 1.6, REF.z), 5, 1);
    else look = { focus: 4, coc: 0, range: 6 };
    Object.assign(look, mem ? { sat: .62, lift: [.1, .09, .1], bloom: .55, vignette: .4, contrast: 1.05 } : { sat: 1.0, lift: [.06, .07, .15], bloom: .95, vignette: .45 });
  }
  for (const s of Object.values(smokes)) s.update(t);
  look.tint = GRADE[gk];
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (t >= T(68) + .1 && t < T(68) + .1 + 2 / FPS) ? .25 : (t >= TE(87) && t < TE(87) + 2 / FPS) ? .3 : 0;
  look.captions = false;
  return look;
}

// "3 DAYS EARLIER" / "YESTERDAY" over the old film look, the captions, a SUBSCRIBE button at the end
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Wd / 1080, fi = Math.floor(t * FPS);
  if (dyn.mem && !NOCAP) {
    g.save();
    for (let i = 0; i < 3; i++) if (hash(fi, i + 3) < .5) { g.fillStyle = 'rgba(255,240,210,.16)'; g.fillRect(hash(fi, i + 9) * Wd, 0, 2 * s, H); }
    for (let i = 0; i < 40; i++) { g.fillStyle = hash(fi * 40 + i, 1) < .5 ? 'rgba(255,240,220,.22)' : 'rgba(40,30,30,.22)'; g.fillRect(hash(fi * 40 + i, 2) * Wd, hash(fi * 40 + i, 3) * H, 3 * s, 3 * s); }
    const txt = t > T(53) - .1 ? 'YESTERDAY' : '3 DAYS EARLIER';
    g.font = `900 ${50 * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(40,24,20,.55)'; g.fillText(txt, Wd / 2 + 4 * s, 264 * s); g.fillStyle = 'rgba(255,240,215,.92)'; g.fillText(txt, Wd / 2, 260 * s);
    g.restore();
  } else if (dyn.tonight && t < T(65) && !NOCAP) {
    g.save(); g.font = `900 ${50 * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = 1 - lin(t, T(64), T(65));
    g.fillStyle = 'rgba(10,14,40,.55)'; g.fillText('TONIGHT', Wd / 2 + 4 * s, 264 * s); g.fillStyle = 'rgba(235,240,255,.95)'; g.fillText('TONIGHT', Wd / 2, 260 * s); g.restore();
  }
  if (NOCAP) return;                              // thumbnail stills: no captions, no labels, no button
  drawCaption(g, groups, t, Wd, H);
  const t0 = TE(89) + .15;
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
