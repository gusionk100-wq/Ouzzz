// Kat 8 (The 8th Floor) — an English horror short in the egg-head style. Fiction, the user's own script.
// Neighbours complain about the 8th floor of a seven-storey building. At 2:40 AM something is dragged across his
// ceiling. On the roof: a door marked 8, a narrow hallway, a room of photographs of the residents, his own with
// "TOMORROW" under it. The door slams, a man with a bloody knife: "You're finally here." A woman screams from a cell,
// the killer's phone: TARGET 8: HAS ENTERED. The photos are the missing. "Your photograph has been hanging here for a
// week." He moved in a week ago. "Because I'm the one who rented you this apartment."
// Sets: APT (x 0: the living room of bodrum/ayna/foto/gazete at night, his front door; also a sepia "1 WEEK AGO")
//       BUILDING (x 200: a seven-storey block from the street; on its roof the "8th floor": a long penthouse with a
//       door marked 8, a hallway with a cell, and the photo room with a spy desk). No hard cuts: glides; whip pans
//       between the sets (16 blurred passes: keep them few).
import * as THREE from 'three';
import { stoneTex, woodTex, carpetTex, tileTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D, holedWall } from '/engine/src/vista.js';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, beam, glow, addBlend } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';

export const NAME = 'kat8';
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


// ---------------------------------------------------------------- THE PHOTO WALL (drawn: 2240 x 840 px = 5.6 x 2.1 m)
const HERO = { cloth: '#4a8aa0', hair: '#2a2a30', short: true };
const RES = [                                   // the residents: cloth, hair, short hair?
  ['#c84a5a', '#6a3a2a', false], ['#5a8ad8', '#2a2430', true], ['#e8a040', '#8a5a3a', false], ['#7aa85a', '#3a2a24', true],
  ['#a85ac8', '#c89a5a', false], ['#e86a8a', '#2a2430', false], ['#4aa8a0', '#5a3a2a', true], ['#d8c050', '#4a3428', true],
];
function room(g, w, h, wall, floor) { g.fillStyle = D(wall); g.fillRect(0, 0, w, h); g.fillStyle = D(floor); g.fillRect(0, h * .74, w, h * .26); }
// one snapshot: kind = sleep | eat | leave | window | stairs | tv, who = [cloth, hair, short]
function snap(g, w, h, kind, who) {
  const [cloth, hair, short] = who, o = { age: 3, cloth, hair, short, expr: 'flat' };
  if (kind === 'sleep') {
    room(g, w, h, '#2a3260', '#3a3a6a'); g.fillStyle = D('#e8e4f4'); g.fillRect(w * .08, h * .52, w * .84, h * .2); g.fillStyle = D('#6a7ad0'); g.fillRect(w * .3, h * .5, w * .62, h * .2);
    g.save(); g.translate(w * .14, h * .56); g.rotate(-Math.PI / 2); person(g, 0, w * .55, w * .75, { ...o, expr: 'flat' }); g.restore();
    g.fillStyle = D('#6a7ad0'); g.fillRect(w * .34, h * .5, w * .58, h * .2);
  } else if (kind === 'eat') {
    room(g, w, h, '#d8c890', '#a87a50'); person(g, w * .5, h * .98, h * .72, o);
    g.fillStyle = D('#8a5a3a'); g.fillRect(w * .05, h * .66, w * .9, h * .08); g.fillStyle = D('#ffffff'); g.beginPath(); g.ellipse(w * .5, h * .65, w * .16, h * .035, 0, 0, 6.29); g.fill();
  } else if (kind === 'leave') {
    room(g, w, h, '#a8a0b8', '#6a6478'); g.fillStyle = D('#7a4a3a'); g.fillRect(w * .55, h * .2, w * .34, h * .56); g.fillStyle = D('#1e1a28'); g.fillRect(w * .6, h * .24, w * .26, h * .52);
    person(g, w * .38, h * .98, h * .7, o); g.fillStyle = D('#5a4a3a'); g.fillRect(w * .12, h * .64, w * .16, h * .14);
  } else if (kind === 'window') {
    g.fillStyle = D('#262a4a'); g.fillRect(0, 0, w, h); g.fillStyle = D('#f0d890'); g.fillRect(w * .15, h * .15, w * .7, h * .6);
    g.save(); g.beginPath(); g.rect(w * .15, h * .15, w * .7, h * .6); g.clip(); person(g, w * .5, h * 1.05, h * .78, o); g.restore();
    g.strokeStyle = D('#3a3450'); g.lineWidth = 6; g.strokeRect(w * .15, h * .15, w * .7, h * .6); g.beginPath(); g.moveTo(w * .5, h * .15); g.lineTo(w * .5, h * .75); g.stroke();
  } else if (kind === 'stairs') {
    room(g, w, h, '#8a8a9a', '#5a5a6a'); g.fillStyle = D('#6a6a7a'); for (let i = 0; i < 6; i++) g.fillRect(w * (.1 + i * .14), h * (.8 - i * .1), w * .9, h * .1);
    person(g, w * .55, h * .88, h * .65, o);
  } else {   // tv
    room(g, w, h, '#3a4a7a', '#2a2a4a'); g.fillStyle = D('#5a4a6a'); g.fillRect(w * .1, h * .62, w * .8, h * .2);
    person(g, w * .5, h * 1.0, h * .62, { ...o, expr: 'flat' }); g.fillStyle = D('#5a4a6a'); g.fillRect(w * .1, h * .74, w * .8, h * .1);
  }
}
const PW = 2240, PHH = 840, PSCALE = 400;      // px per metre
const COLS = 12, ROWS = 4, CELLW = 176, CELLH = 196, PIW = 130, PIH = 150;
const SLEEP = 14, EAT = 16, LEAVE = 18, HIS = 30;
const KINDS = ['sleep', 'eat', 'leave', 'window', 'stairs', 'tv'];
const cell = i => { const c = i % COLS, r = Math.floor(i / COLS); return [52 + c * CELLW + (hash(i, 1) - .5) * 18 + CELLW / 2, 40 + r * CELLH + (hash(i, 2) - .5) * 12 + PIH / 2]; };
function pinned(g, x, y, w, h, rot, draw, label, labelCol = '#2a2430') {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-w / 2 + 5, -h / 2 + 6, w, h + 26);
  g.fillStyle = D('#f4efe4'); g.fillRect(-w / 2, -h / 2, w, h + 26);
  g.save(); g.beginPath(); g.rect(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14); g.clip(); g.translate(-w / 2 + 7, -h / 2 + 7); draw(g, w - 14, h - 14); g.restore();
  if (label) { g.fillStyle = D(labelCol); g.font = `900 ${label.length > 6 ? 17 : 20}px "Comic Sans MS", "Arial Black", sans-serif`; g.textAlign = 'center'; g.fillText(label, 0, h / 2 + 19); }
  g.fillStyle = D('#d02a2a'); g.beginPath(); g.arc(0, -h / 2 + 4, 7, 0, 6.29); g.fill();
  g.restore();
}
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
// k = how many carry a MISSING stamp (0..1), m = the "LAST SEEN: ELM TOWER" lines, hi = the red ring round his photo
function drawWall(g, w, h, k = 0, m = 0, hi = 0) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D('#5a4e5a')); gr.addColorStop(1, D('#3e3644')); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { g.fillStyle = D('#2a2230', .15); g.beginPath(); g.ellipse(hash(i, 3) * w, hash(i, 4) * h, 30 + hash(i, 5) * 80, 10 + hash(i, 6) * 40, 0, 0, 6.29); g.fill(); }
  // red string between some photos
  g.strokeStyle = D('#b02020', .8); g.lineWidth = 3; g.beginPath(); for (const i of [2, 15, 27, 30, 41, 33, 20, 9]) { const [x, y] = cell(i); g.lineTo(x, y - PIH / 2 + 4); } g.stroke();
  for (let i = 0; i < COLS * ROWS; i++) {
    const [x, y] = cell(i), rot = (hash(i, 7) - .5) * .12, his = i === HIS;
    const kind = i === SLEEP ? 'sleep' : i === EAT ? 'eat' : i === LEAVE ? 'leave' : his ? 'window' : KINDS[Math.floor(hash(i, 8) * 6)];
    const who = his ? [HERO.cloth, HERO.hair, true] : RES[Math.floor(hash(i, 9) * RES.length)];
    pinned(g, x, y, PIW, PIH, rot, (g2, w2, h2) => snap(g2, w2, h2, kind, who), his ? 'TOMORROW' : DAYS[i % 7], his ? '#d01818' : '#2a2430');
    if (!his && i / (COLS * ROWS) < k) {
      g.save(); g.translate(x, y); g.rotate(-.35 + rot); g.strokeStyle = D('#d01818'); g.lineWidth = 5; g.strokeRect(-58, -18, 116, 34);
      g.fillStyle = D('#d01818'); g.font = '900 25px "Arial Black", sans-serif'; g.textAlign = 'center'; g.fillText('MISSING', 0, 8); g.restore();
    }
    if (!his && m > 0) { g.save(); g.globalAlpha = m; g.fillStyle = D('#d01818'); g.fillRect(x - PIW / 2, y + PIH / 2 + 30, PIW, 20); g.fillStyle = D('#ffffff'); g.font = '900 13px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('LAST SEEN: ELM TOWER', x, y + PIH / 2 + 45); g.restore(); }
  }
  if (hi > 0) { const [x, y] = cell(HIS); g.strokeStyle = D('#ff2a2a'); g.lineWidth = 7; g.beginPath(); g.ellipse(x, y + 14, 92, 120, 0, -1.6, -1.6 + 6.4 * hi); g.stroke(); }
}
// the side wall: only him, for months (before he ever moved in)
const HIS_DATES = ['MAR 2', 'MAR 19', 'APR 4', 'APR 30', 'MAY 12', 'JUN 1', 'JUN 23', 'JUL 9', 'AUG 2', 'AUG 28', 'SEP 15', 'OCT 7', 'NOV 1', 'NOV 20', 'DEC 3'];
function drawSide(g, w, h) {
  g.fillStyle = D('#4a4250'); g.fillRect(0, 0, w, h);
  HIS_DATES.forEach((d, i) => { const c = i % 5, r = Math.floor(i / 5), x = 120 + c * 200 + (hash(i, 11) - .5) * 20, y = 120 + r * 240;
    pinned(g, x, y, 140, 160, (hash(i, 12) - .5) * .14, (g2, w2, h2) => snap(g2, w2, h2, KINDS[(i * 5 + 1) % 6], [HERO.cloth, HERO.hair, true]), d, '#d01818'); });
}
// a CCTV monitor: a grey room seen from a corner, a resident, REC, the flat number
function drawCCTV(g, w, h, apt, kind, fi) {
  g.fillStyle = D('#1a1e24'); g.fillRect(0, 0, w, h);
  g.save(); g.beginPath(); g.rect(10, 10, w - 20, h - 20); g.clip(); g.translate(10, 10); snap(g, w - 20, h - 20, kind, RES[apt.length % RES.length]); g.restore();
  const im = g.getImageData(10, 10, w - 20, h - 20), d = im.data;      // grey, a little green
  for (let i = 0; i < d.length; i += 4) { const v = d[i] * .3 + d[i + 1] * .55 + d[i + 2] * .15; d[i] = v * .85; d[i + 1] = v; d[i + 2] = v * .85; }
  g.putImageData(im, 10, 10);
  g.fillStyle = 'rgba(255,255,255,.06)'; for (let y = 10; y < h - 10; y += 4) g.fillRect(10, y, w - 20, 1);
  g.fillStyle = D('#ffffff'); g.font = '700 22px "Courier New", monospace'; g.textAlign = 'left'; g.fillText('APT ' + apt, 22, 38);
  if (fi % 30 < 18) { g.fillStyle = D('#ff3030'); g.beginPath(); g.arc(w - 70, 30, 8, 0, 6.29); g.fill(); g.fillStyle = D('#ffffff'); g.fillText('REC', w - 58, 38); }
}
// sticky notes on his front door
const NOTES = [['NOISE FROM THE', '8TH FLOOR AGAIN!!', '- 6A'], ['STOP DRAGGING', 'FURNITURE AT 2AM', '- 5C'], ['TELL YOUR 8TH', 'FLOOR NEIGHBOR', 'TO STOP!'], ['8TH FLOOR =', 'NOISE EVERY', 'NIGHT >:(']];
function drawNote(g, w, h, i) {
  g.fillStyle = D(['#f8e070', '#f8a0b8', '#a8e0f8', '#c8f0a0'][i % 4]); g.fillRect(0, 0, w, h);
  g.fillStyle = D('#2a2430'); g.font = '900 30px "Comic Sans MS", "Arial Black", sans-serif'; g.textAlign = 'center';
  NOTES[i % 4].forEach((s, k) => g.fillText(s, w / 2, 62 + k * 46));
}
// phone screens: the killer's notification
function drawPhone(c, w, h, mode, k) {
  const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, D('#1a1a2a')); bg.addColorStop(1, D('#2a1420'));
  c.fillStyle = bg; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = D('#ffffff'); c.font = '700 54px Arial, sans-serif'; c.fillText('2:41', w / 2, 90);
  if (mode === 'target' && k > 0) {
    const y = 170 + (1 - Math.min(1, k * 3)) * -60;
    c.globalAlpha = Math.min(1, k * 3); c.fillStyle = D('#3a1a24'); c.beginPath(); c.roundRect(14, y, w - 28, 230, 18); c.fill();
    c.strokeStyle = D('#ff3040'); c.lineWidth = 4; c.stroke();
    c.fillStyle = D('#ff3040'); c.font = '900 30px "Arial Black", sans-serif'; c.fillText('● ELM TOWER', w / 2, y + 40);
    c.fillStyle = D('#ffffff'); c.font = '900 44px "Arial Black", sans-serif'; c.fillText('TARGET 8:', w / 2, y + 108); c.fillText('HAS ENTERED', w / 2, y + 168);
    c.globalAlpha = 1;
  }
}
function phone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(.085, .17, .012), flat('#2c3456')); body.userData.noShadow = true; g.add(body);
  g.scr = screenCard(.076, .155, 320, drawPhone, { gain: 1.3 }); g.scr.position.z = .0065; g.add(g.scr);
  g.traverse(o => { if (o.isMesh) o.layers.set(1); });
  return g;
}

// ---------------------------------------------------------------- APT extras: notes on the door, the clock, a pendant lamp
const MA = V(-.75, 0, -3.15);                 // him by his front door
const MC = V(.35, 0, -1.75);                  // him under the ceiling
const CLK = V(.15, .9, -3.6);                 // the alarm clock on the sideboard
const PEND = V(.35, 2.9, -1.9);               // where the pendant hangs from
function buildApt(scene) {
  const g = sets.house.g;
  dyn.notes = NOTES.map((_, i) => { const n = screenCard(.2, .2, 300, (gg, w, h) => drawNote(gg, w, h, i), { gain: 1.0 }); n.paint('0');
    n.position.set(.22 + (i % 2) * .48 + (hash(i, 3) - .5) * .05, 1.62 - Math.floor(i / 2) * .3, .055); n.rotation.z = (hash(i, 4) - .5) * .3; dyn.door.add(n); return n; });
  dyn.heldNote = screenCard(.2, .2, 300, (gg, w, h) => drawNote(gg, w, h, 2), { gain: 1.0, layer: 1 }); dyn.heldNote.paint('0'); scene.add(dyn.heldNote);
  // the alarm clock: red digits
  box(.22, .1, .08, flat('#2a2a3a'), CLK.x, .9, CLK.z, g);
  dyn.clock = screenCard(.19, .075, 380, (gg, w, h) => { gg.fillStyle = '#120808'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#ff3030'; gg.font = '900 112px "Courier New", monospace'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('2:40', w / 2 - 20, h / 2 + 6); gg.font = '700 34px Arial'; gg.fillText('AM', w - 44, h / 2 + 30); }, { gain: 1.6 });
  dyn.clock.paint('0'); dyn.clock.position.set(CLK.x, .9, CLK.z + .041); g.add(dyn.clock);
  // a pendant lamp that swings when something is dragged above
  dyn.pend = new THREE.Group(); dyn.pend.position.copy(PEND); g.add(dyn.pend);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .5, 6), flat('#2a2a3a')); cord.position.y = -.25; dyn.pend.add(cord);
  const sh = new THREE.Mesh(new THREE.ConeGeometry(.16, .14, 20, 1, true), new THREE.MeshLambertMaterial({ color: '#d8c8a8', side: THREE.DoubleSide })); sh.position.y = -.55; dyn.pend.add(sh);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.04, 12, 8), new THREE.MeshBasicMaterial({ color: HDR(2.6, 2.0, 1.2) })); bulb.position.y = -.6; bulb.userData.noShadow = true; dyn.pend.add(bulb);
  dyn.pendL = new THREE.PointLight('#ffc880', 0, 5, 1.4); dyn.pendL.position.y = -.65; dyn.pend.add(dyn.pendL);
  // moving boxes (the flashback)
  dyn.boxes = new THREE.Group(); g.add(dyn.boxes);
  for (const [x, z, s, r] of [[-.2, -2.6, .5, .2], [-.25, -2.6, .38, -.3], [.4, -3.1, .45, .1]]) { const b = box(s, s * .7, s * .8, flat('#c8a070'), x, s * .35, z, dyn.boxes); b.rotation.y = r; if (x === -.25) b.position.y = .35 + s * .35; box(s * .02, s * .71, s * .81, flat('#e8d8a8'), x, b.position.y, z, dyn.boxes).rotation.y = r; }
  shadows(dyn.boxes);
}

// ---------------------------------------------------------------- BUILDING (x 200): seven floors below y 0, the roof at y 0
const B0 = V(200, 0, 0);
const DOOR8 = V(200, 0, -2);                  // the door marked 8 (front of the penthouse)
const HALL = [-2, -11];                       // the hallway runs from z -2 to z -11, x -.75 .. .75
const RM = { x0: -3.2, x1: 3.2, z0: -11, z1: -17.2 };   // the photo room
const CELL = V(201.55, 0, -3.8);              // the woman in the cell
const KD = V(202.4, 0, -16.5), K1 = V(201.35, 0, -15.1);   // the killer: in the dark corner, one step out
const KH = V(200.05, 0, -10.7);               // the killer at the room's mouth (later)
const WALLZ = -17.05;                         // the photo wall's face
function facadeTex(seed) {
  const [c, g] = cv(512, 672), R = rng(seed);
  g.fillStyle = D('#5a5a7a'); g.fillRect(0, 0, 512, 672);
  for (let f = 0; f < 7; f++) {
    g.fillStyle = D('#4a4a68'); g.fillRect(0, f * 96 + 90, 512, 6);
    for (let k = 0; k < 6; k++) { const lit = R() < .35; g.fillStyle = D(lit ? (R() < .5 ? '#f8d890' : '#f0c070') : '#2a2e52'); g.fillRect(18 + k * 82, f * 96 + 24, 52, 52); g.fillStyle = D('#7a7a98'); g.fillRect(16 + k * 82, f * 96 + 76, 56, 6); }
  }
  return tx(c);
}
function buildBuilding(scene) {
  const g = new THREE.Group(); g.position.copy(B0); scene.add(g);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(80, 80, 90, 48, 1, true), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, color: HDR(.95, .95, 1.05) })); drum.position.y = 0; drum.userData.noShadow = true; g.add(drum);
  // the street and the block: 16 x 24 m, seven floors of 3 m, top at y 0
  const street = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), flat('#2a2c44')); street.rotation.x = -Math.PI / 2; street.position.y = -21; g.add(street);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(200, 8), flat('#4a4a62')); side.rotation.x = -Math.PI / 2; side.position.set(0, -20.98, 10); g.add(side);
  const blk = new THREE.Mesh(new THREE.BoxGeometry(16, 21, 24), [painted(facadeTex(3)), painted(facadeTex(4)), flat('#4a4a62'), flat('#4a4a62'), painted(facadeTex(5)), painted(facadeTex(6))]);
  blk.position.set(0, -10.5, -6); g.add(blk);
  box(16.4, .25, .4, flat('#6a6a88'), 0, -14.7, 6.2, g); box(3.2, .2, 1.4, flat('#6a6a88'), 0, -18.2, 6.6, g);    // ledge, canopy
  box(2.2, 2.8, .2, flat('#2a2440'), 0, -19.6, 6.02, g);                                                           // the entrance
  dyn.sign = screenCard(5, .9, 1000, (gg, w, h) => { gg.fillStyle = '#2a2440'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#ffd890'; gg.font = '900 120px Georgia, serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('ELM TOWER', w / 2, h / 2 + 6); }, { gain: 1.5 });
  dyn.sign.paint('0'); dyn.sign.position.set(0, -17.3, 6.75); g.add(dyn.sign);
  // neighbours: dark blocks with a few lit windows
  for (const [x, h, z] of [[-17, 15, -4], [17, 18, -8], [-30, 24, -20], [30, 12, -2]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(14, h, 16), painted(facadeTex(10 + x))); b.position.set(x, -21 + h / 2, z); b.material.color = HDR(.55, .55, .65); g.add(b); }
  // floor numbers beside the facade (they light up one by one as the camera climbs)
  dyn.floors = [];
  for (let f = 0; f < 7; f++) { const n = screenCard(2.4, 2.4, 200, (gg, w, h) => { gg.clearRect(0, 0, w, h); gg.fillStyle = '#ffffff'; gg.strokeStyle = '#2a1a2c'; gg.lineWidth = 14; gg.font = '900 150px "Arial Black", sans-serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.strokeText(String(f + 1), w / 2, h / 2 + 8); gg.fillText(String(f + 1), w / 2, h / 2 + 8); }, { add: false, gain: 1.4, layer: 1 });
    n.material.transparent = true; n.paint('0'); n.position.set(B0.x - 6.4, -21 + f * 3 + 1.5, 6.35); scene.add(n); dyn.floors.push(n); }
  // the roof: parapet, a water tank, an access hut, vents
  const roofM = flat('#5a5670');
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(16, 24), painted(stoneTex({ base: '#5a5670', rep: [6, 9] }))); roof.rotation.x = -Math.PI / 2; roof.position.set(0, .001, -6); g.add(roof);
  for (const [w, d, x, z] of [[16, .3, 0, 5.85], [16, .3, 0, -17.85], [.3, 24, -7.85, -6], [.3, 24, 7.85, -6]]) box(w, .9, d, flat('#6a6684'), x, .45, z, g);
  const tank = cyl(1.1, 1.1, 2, flat('#7a6a5a'), -5, 2.4, 2.5, g, 20); for (const [x, z] of [[-5.6, 1.9], [-4.4, 1.9], [-5.6, 3.1], [-4.4, 3.1]]) box(.12, 1.4, .12, flat('#4a4050'), x, .7, z, g); void tank;
  box(2.2, 2.6, 2.2, flat('#6a6684'), 5.6, 1.3, 3.6, g); box(.05, 2, .9, flat('#3a3448'), 4.48, 1, 3.6, g);   // the access hut and its door
  for (const [x, z] of [[4.5, -4], [5.5, -9], [-5, -8]]) { box(1, .7, 1, flat('#7a7896'), x, .35, z, g); cyl(.25, .25, .25, flat('#5a5870'), x, .82, z, g, 12); }
  dyn.hutL = new THREE.PointLight('#ffd090', 1.4, 5, 1.4); dyn.hutL.position.set(4.3, 2.3, 3.6); g.add(dyn.hutL);
  { const bb = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: HDR(2.6, 2.0, 1.1) })); bb.position.set(4.42, 2.25, 3.6); bb.userData.noShadow = true; g.add(bb); }
  // ---- the "8th floor": a long penthouse on the roof (hallway + photo room), dark brick outside, raw concrete inside
  const pen = new THREE.Group(); g.add(pen); dyn.pen = pen;
  const outM = painted(stoneTex({ base: '#4a4458', rep: [3, 1] })), inM = flat('#5e5668'), flM = flat('#3e3846'), ceilM = flat('#2e2a36');
  const H = 2.5;
  // hallway walls (x = +-.8), with a hole on the right for the cell
  box(.15, H, 9, outM, -.85, H / 2, -6.5, pen);
  box(.15, H, 1.1, outM, .85, H / 2, -2.55, pen); box(.15, H, 6.4, outM, .85, H / 2, -7.8, pen); box(.15, .5, 1.5, outM, .85, H - .25, -3.85, pen);
  box(1.85, .15, 9, outM, 0, H + .07, -6.5, pen);                                                     // hallway roof
  box(1.6, .02, 9, flM, 0, .01, -6.5, pen);
  // front wall with the door opening (.9 x 2.1)
  box(.5, H, .15, outM, -.7, H / 2, -2, pen); box(.5, H, .15, outM, .7, H / 2, -2, pen); box(.9, .4, .15, outM, 0, H - .2, -2, pen);
  const hinge = new THREE.Group(); hinge.position.set(-.45, 0, -2 + .02); pen.add(hinge); dyn.door8 = hinge;
  box(.9, 2.1, .05, flat('#5a3a3a'), .45, 1.05, 0, hinge);
  const eight = screenCard(.5, .6, 300, (gg, w, h) => { gg.fillStyle = '#5a3a3a'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#e8e0d0'; gg.font = '900 300px "Arial Black", sans-serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.globalAlpha = .9; gg.fillText('8', w / 2, h / 2 + 14); }, { gain: 1.0 });
  eight.paint('0'); eight.position.set(.45, 1.5, .03); hinge.add(eight); dyn.eight = eight;
  cyl(.03, .03, .08, flat('#c8a050'), .8, 1.02, .05, hinge, 10).rotation.x = Math.PI / 2;
  // the cell: a niche on the right, behind bars
  box(1.4, H, .15, inM, 1.55, H / 2, -3.05, pen); box(1.4, H, .15, inM, 1.55, H / 2, -4.65, pen); box(.15, H, 1.75, inM, 2.3, H / 2, -3.85, pen); box(1.6, .15, 1.75, ceilM, 1.55, H + .07, -3.85, pen);
  for (let k = 0; k < 11; k++) cyl(.015, .015, 2.0, flat('#8a8aa0'), .86, 1.0, -3.15 - k * .14, pen, 6);
  box(.04, .05, 1.5, flat('#8a8aa0'), .86, 2.0, -3.85, pen); box(.04, .05, 1.5, flat('#8a8aa0'), .86, .05, -3.85, pen);
  // the photo room
  const { x0, x1, z0, z1 } = RM, RW = x1 - x0, RD = z0 - z1;
  box(.15, 2.8, RD, outM, x0, 1.4, (z0 + z1) / 2, pen); box(.15, 2.8, RD, outM, x1, 1.4, (z0 + z1) / 2, pen);
  box(RW, 2.8, .15, outM, 0, 1.4, z1, pen);
  box((RW - 1.6) / 2, 2.8, .15, outM, x0 + (RW - 1.6) / 4, 1.4, z0, pen); box((RW - 1.6) / 2, 2.8, .15, outM, x1 - (RW - 1.6) / 4, 1.4, z0, pen); box(1.6, .3, .15, outM, 0, 2.65, z0, pen);
  box(RW + .2, .15, RD + .2, outM, 0, 2.87, (z0 + z1) / 2, pen);
  box(RW, .02, RD, flM, 0, .012, (z0 + z1) / 2, pen);
  // the walls of photos
  dyn.wall = screenCard(5.6, 2.1, PW, drawWall, { gain: 1.0 }); dyn.wall.paint('0', 0, 0, 0); dyn.wall.position.set(0, 1.45, WALLZ + 6 * 0 + .04); dyn.wall.material = new THREE.MeshLambertMaterial({ map: dyn.wall.material.map }); pen.add(dyn.wall);
  dyn.wall.position.z = z1 + .09;
  dyn.side = screenCard(2.4, 1.6, 1100, drawSide, { gain: 1.0 }); dyn.side.paint('0'); dyn.side.material = new THREE.MeshLambertMaterial({ map: dyn.side.material.map });
  dyn.side.position.set(x0 + .09, 1.45, -13.6); dyn.side.rotation.y = Math.PI / 2; pen.add(dyn.side);
  // the spy desk: three monitors on the right wall
  box(.6, .06, 2.6, flat('#4a3a32'), 2.8, .78, -14.3, pen); for (const z of [-13.1, -15.5]) box(.05, .78, .05, flat('#3a2e2a'), 2.6, .39, z, pen);
  dyn.mons = [['3B', 'sleep', -13.55], ['5A', 'tv', -14.3], ['7C', 'eat', -15.05]].map(([apt, kind, z]) => {
    box(.08, .46, .66, flat('#1e1e28'), 2.95, 1.12, z, pen);
    const m = screenCard(.6, .4, 420, (gg, w, h, fi) => drawCCTV(gg, w, h, apt, kind, fi), { gain: 1.25 }); m.paint('0', 0); m.position.set(2.9, 1.12, z); m.rotation.y = -Math.PI / 2; pen.add(m); return m; });
  dyn.monL = new THREE.PointLight('#a8d8b8', 1.2, 3, 1.5); dyn.monL.position.set(2.4, 1.2, -14.3); pen.add(dyn.monL);
  // a chair, a rope, bags in the dark corner
  box(.45, .45, .45, flat('#3a3040'), 2.2, .23, -14.3, pen); box(.45, .5, .06, flat('#3a3040'), 2.42, .7, -14.3, pen);
  for (const [x, z] of [[-2.4, -16.4], [-2, -16.6]]) box(.5, .35, .4, flat('#2e2a38'), x, .18, z, pen);
  // lights inside: a flickering bulb in the hallway, a red bulb in the room (the key, shadows)
  const bulb = (x, y, z, c) => { const b = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshBasicMaterial({ color: c })); b.position.set(x, y, z); b.userData.noShadow = true; pen.add(b); return b; };
  dyn.hallBulb = bulb(0, 2.35, -7, HDR(2.4, 2.1, 1.4)); dyn.hallL = new THREE.PointLight('#ffe0b0', 2.2, 6, 1.4); dyn.hallL.position.set(0, 2.25, -7); pen.add(dyn.hallL);
  dyn.cellL = new THREE.PointLight('#c8d0ff', .8, 2.5, 1.5); dyn.cellL.position.set(1.6, 2.2, -3.85); pen.add(dyn.cellL);
  dyn.redBulb = bulb(0, 2.55, -13.8, HDR(3, .6, .5));
  dyn.redL = pointKey('#ff5040', 7, [B0.x, 2.45, -13.8], { far: 10, size: 1024 }); scene.add(dyn.redL);
  dyn.fillR = new THREE.PointLight('#8070c0', 1.2, 8, 1.2); dyn.fillR.position.set(B0.x - 1, 2, -12); scene.add(dyn.fillR);
  // the moon on the roof, the flashlight
  dyn.moonB = keySpot('#a8b8ff', 2.4, [B0.x - 16, 26, 18], [B0.x, 0, -6], .55, { near: 10, far: 60, size: 2048 }); scene.add(dyn.moonB); scene.add(dyn.moonB.target);
  dyn.torch = new THREE.SpotLight('#fff0c8', 0, 14, .32, .5, 1.2); dyn.torch.castShadow = false; scene.add(dyn.torch); scene.add(dyn.torch.target);
  dyn.outGlow = glow(scene, [B0.x, 1.2, -1.3], '#8aa0ff', 1.6, .55);
  sets.bld = { g };
  shadows(g);
  dyn.mons.forEach(m => m.castShadow = false); dyn.wall.castShadow = false; dyn.side.castShadow = false;
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { hat: 'hair', hairColor: HERO.hair, cloth: HERO.cloth, clothDark: '#2f6070', height: 1.76 },
  killer: { hat: 'hood', hatBack: true, hatColor: '#2e2a3a', cloth: '#34303e', clothDark: '#22202c', scar: true, mustache: '#2a2026', height: 1.86 },
  landlord: { hat: 'hair', hairColor: '#2a2026', cloth: '#7a5a8a', clothDark: '#5a4068', buttons: '#e8d8a8', scar: true, mustache: '#2a2026', height: 1.86 },
  woman: { hat: 'long', hatBack: true, hairColor: '#6a3a2a', cloth: '#b89aa8', clothDark: '#8a6a7a', height: 1.64, headW: 262, headH: 250 },
};

// ---------------------------------------------------------------- WORDS (by index into voice/words.json)
// 0 A 4 complaints 11 8th 15 seven-story 17 building 18 But 21 no 24 Every 28 2:40 30 he 31 heard 35 dragged 38 ceiling
// 39 One 46 rooftop 48 discovered 50 door 56 There 59 number 60 8 64 He 65 opened 69 found 73 hallway 74 At 79 hallway
// 83 room 84 Inside 85 dozens 87 photographs 93 They 97 residents 98 Sleeping 99 eating 100 leaving 103 Then 105 spotted
// 107 photograph 109 himself 110 But 114 date 116 underneath 118 TOMORROW 119 Suddenly 122 slammed 124 behind 126 A
// 128 stepped 132 darkness 133 holding 135 bloody 136 knife 137 You're 139 here 142 The 144 tried 146 escape 147 but
// 149 woman 150 screamed 157 hallway 158 Just 161 killer's 162 phone 165 notification 166 The 169 TARGET 172 ENTERED
// 173 The 175 realized 180 watching 186 But 189 horror 194 The 195 photographs 198 missing 200 And 203 place 211 this
// 214 The 218 using 220 secret 225 spy 228 abduct 231 Just 238 escape 239 the 241 said 245 Your 246 photograph 249 hanging
// 254 The 256 froze 257 He 259 moved 265 week 267 So 272 found 279 The 281 smiled 282 Because 287 rented 290 apartment
// 291 Thats 292 why
let T, TE;
const NOCAP = typeof location !== 'undefined' && /[?&]nocap=1/.test(location.search);
const fit = (wv, fov) => wv / 2 / (Math.tan(fov * Math.PI / 360) * .5625);
const photoW = i => { const [x, y] = cell(i); return V(B0.x + (x / PW - .5) * 5.6, 1.45 + (.5 - y / PHH) * 2.1, RM.z1 + .1); };
const cuP = (i, wv = .62, fov = 38, dy = 0) => { const p = photoW(i).add(V(0, dy, 0)); return { pos: [p.x, p.y + .02, p.z + fit(wv, fov)], look: [p.x, p.y, p.z], fov }; };
const P = (x, y, z) => [B0.x + x, y, z];


// ---------------------------------------------------------------- CAMERA (glides; whip pans between the sets)
const MR = V(199.4, 0, -14.6), MS = V(200.3, 0, -13.3), MH2 = V(200, 0, -6.7), MD = V(200.05, 0, -2.75);
const KH2 = V(200, 0, -6.0), PHK = V(200.2, 1.2, -10.48), LL = V(-1.55, 0, -3.55), ML = V(-.55, 0, -3.0);
function cameraPath() {
  const keys = [
    // his front door, covered in notes; him with one in his hand
    { t: 0, pos: [-1.5, 1.48, -2.55], look: [-1.55, 1.42, -3.98], fov: 46, creep: .15, drift: .01 },
    { t: T(8), dur: 1.0, pos: [-.25, 1.5, -1.05], look: [-.85, 1.38, -3.4], fov: 46, creep: .15, drift: .02 },
    // whip to the building; climb the facade past the floor numbers; above the roof: nothing
    { t: T(15) + .15, dur: .4, move: 'whip', pos: P(1.5, -19.2, 34), look: P(0, -12, 6), fov: 58, creep: .05, drift: .02 },
    { t: T(23) + .3, dur: 2.5, pos: P(0, 8.5, 17), look: P(0, -.5, -2), fov: 54, creep: .1, drift: .02 },
    // 2:40 AM: the clock, then him under the ceiling, looking up
    { t: T(26) + .1, dur: .4, move: 'whip', pos: [CLK.x + .04, 1.02, CLK.z + .42], look: [CLK.x, .9, CLK.z], fov: 40, creep: .15, drift: .004 },
    { t: T(31) + .1, dur: .9, pos: [MC.x + .7, .85, MC.z + 2.0], look: [MC.x - .05, 1.95, MC.z - .5], fov: 54, creep: .12, drift: .01 },
    // the roof at night: him with a flashlight; a door he has never seen; the 8
    { t: T(39) + .3, dur: .4, move: 'whip', pos: P(2.5, 1.55, 7.2), look: P(3.6, 1.3, 2.8), fov: 50, creep: .12, drift: .02 },
    { t: T(50), dur: 1.4, pos: P(4.6, 1.75, 5.0), look: P(0, 1.2, -2), fov: 50, creep: .1, drift: .02 },
    { t: T(59) + .1, dur: 1.0, pos: P(-.55, 1.55, .85), look: P(.1, 1.5, -2), fov: 40, creep: .12, drift: .006 },
    // through the door: the hallway, the room at its end
    { t: T(73) + .3, dur: 2.4, pos: P(0, 1.6, -2.9), look: P(0, 1.4, -11), fov: 56, creep: .1, drift: .01 },
    { t: T(83) + .2, dur: 1.4, pos: P(.1, 1.6, -8.6), look: P(0, 1.3, -15), fov: 56, creep: .1, drift: .01 },
    { t: T(87) + .1, dur: 1.4, pos: P(.7, 1.6, -11.9), look: P(-.1, 1.42, -17), fov: 60, creep: .12, drift: .01 },
    // the residents: sleeping, eating, leaving; his photo; TOMORROW
    { t: T(98) + .1, dur: .6, ...cuP(SLEEP), creep: .15, drift: .004 },
    { t: T(99) + .05, dur: .45, ...cuP(EAT), creep: .15, drift: .004 },
    { t: T(100) + .05, dur: .45, ...cuP(LEAVE), creep: .15, drift: .004 },
    { t: T(107), dur: .9, ...cuP(HIS, .72), creep: .15, drift: .004 },
    { t: T(116), dur: .6, ...cuP(HIS, .5, 38, -.13), creep: .2, drift: .003 },
    // the door slams far behind him; the killer steps out of the dark; "You're finally here"
    { t: T(122) + .1, dur: .45, move: 'whip', pos: P(.9, 1.55, -15.4), look: P(-.1, 1.45, -2), fov: 46, creep: .12, drift: .01 },
    { t: T(128), dur: .8, pos: P(.2, 1.6, -12.3), look: P(1.45, 1.35, -15.5), fov: 48, creep: .12, drift: .01 },
    { t: T(137), dur: .7, pos: P(.75, 1.72, -13.55), look: [K1.x, 1.66, K1.z], fov: 40, creep: .15, drift: .005 },
    // he runs; a woman screams from the cell at the other end
    { t: T(143) + .2, dur: .45, move: 'whip', pos: P(0, 1.6, -12.6), look: P(0, 1.3, -3), fov: 50, creep: .1, drift: .01 },
    { t: T(150), dur: .6, pos: P(-.55, 1.5, -3.9), look: [CELL.x, 1.45, CELL.z], fov: 44, creep: .15, drift: .006 },
    // the killer's phone: TARGET 8: HAS ENTERED
    { t: T(162), dur: 1.1, pos: P(.25, 1.45, -9.95), look: PHK.toArray(), fov: 42, creep: .12, drift: .004 },
    { t: T(169), dur: .6, pos: P(.19, 1.3, -10.24), look: PHK.toArray(), fov: 38, creep: .15, drift: .002 },
    // he understands: watched for a long time
    { t: T(175), dur: .8, pos: P(.3, 1.6, -8.1), look: P(0, 1.55, -6.7), fov: 42, creep: .1, drift: .006 },
    { t: T(186) + .2, dur: 1.2, pos: P(.15, 1.6, -7.55), look: P(0, 1.55, -6.7), fov: 40, creep: .12, drift: .004 },
    // the photos: the missing; last seen at Elm Tower
    { t: T(196) + .1, dur: .5, move: 'whip', pos: P(.4, 1.55, -13.2), look: P(0, 1.4, -17), fov: 52, creep: .1, drift: .01 },
    { t: T(203), dur: .9, ...cuP(17, 1.05), creep: .15, drift: .005 },
    // the spy desk: monitors on every flat
    { t: T(218), dur: 1.0, pos: P(1.3, 1.45, -14.3), look: P(2.9, 1.15, -14.3), fov: 50, creep: .12, drift: .006 },
    { t: T(228), dur: .8, pos: P(.9, 1.35, -14.3), look: P(2.9, 1.15, -14.3), fov: 36, creep: .15, drift: .004 },
    // at the door, about to escape; the killer behind him: "Your photograph has been hanging here for a week."
    { t: T(234), dur: .5, move: 'whip', pos: P(-.5, 1.6, -3.65), look: [MD.x, 1.5, MD.z], fov: 48, creep: .1, drift: .006 },
    { t: T(245), dur: .6, pos: P(.3, 1.72, -4.4), look: [KH2.x, 1.66, KH2.z], fov: 40, creep: .12, drift: .004 },
    { t: T(256), dur: .5, pos: P(-.25, 1.6, -3.75), look: [MD.x, 1.55, MD.z], fov: 38, creep: .12, drift: .004 },
    { t: T(265), dur: 2.0, pos: P(-.15, 1.58, -3.45), look: [MD.x, 1.55, MD.z], fov: 36, creep: .1, drift: .003 },
    { t: T(281), dur: .6, pos: P(.25, 1.72, -4.7), look: [KH2.x, 1.66, KH2.z], fov: 38, creep: .15, drift: .003 },
    // "Because I'm the one who rented you this apartment." — one week ago, at his front door
    { t: T(282) + .25, dur: .4, move: 'whip', pos: [-1.0, 1.5, -.6], look: [-1.0, 1.35, -3.3], fov: 52, creep: .12, drift: .01 },
    { t: T(291), dur: 1.0, pos: [-1.15, 1.72, -2.5], look: [LL.x, 1.68, LL.z], fov: 38, creep: .12, drift: .004 },
  ];
  for (let i = 1; i < keys.length; i++) if (keys[i].t <= keys[i - 1].t) throw new Error('camera keys out of order at ' + i);
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(T(35) + .1, .5); cp.kick(T(37) + .2, .4); cp.kick(T(118), .6); cp.kick(T(122) + .05, 1.0); cp.kick(T(135), .5); cp.kick(T(150), .5); cp.kick(T(169), .6); cp.kick(T(256), .6);
  return cp;
}
// whip midpoints: the phase changes there
const WHIPS = () => [T(15) - .05, T(26) - .1, T(39) + .1, T(282) + .05];

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  W = wordTimes(ctx.words); groups = groupWords(ctx.words);
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#141a36');
  buildHouse(scene); buildApt(scene); buildBuilding(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.arm = new Arm3D(scene, cast.man); dyn.karm = new Arm3D(scene, cast.killer);
  dyn.phoneK = phone(); scene.add(dyn.phoneK);
  dyn.moonBeam = beam(scene, [-4.1, 1.7, WIN.z], [-.8, 0, -1.6], { r0: .5, r1: 1.4, color: '#a8c0ff', strength: .14 });
  smokes.dust = new Smoke(scene, { color: '#d8d0e8', maxPoints: 120, H: ctx.H, near: .2 });
  smokes.dust.wisps.push({ n: 50, size: .012, alpha: .8, speed: .5, on: () => dyn.dust, path: (u, t, i) =>
    [MC.x + (hash(i, 1) - .5) * 2.4, 2.88 - u * 2.6, MC.z + (hash(i, 2) - .5) * 2.0 + Math.sin(u * 4 + i) * .03] });
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['ext', 15], ['night', 24], ['roof', 39], ['hall', 69], ['photos', 84], ['slam', 119], ['scream', 142], ['phone', 158],
    ['truth', 186], ['spy', 214], ['last', 231], ['end', 282]]) cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIPS()) cue(w - .2, 'whoosh');
  cue(T(31), 'drag', { dur: T(39) - T(31) - .2 }); cue(T(28), 'click');
  cue(T(39) + .4, 'wind', { dur: T(73) - T(39) }); cue(T(65), 'creak', { dur: 1.2 });
  cue(T(73), 'steps', { dur: T(87) - T(73) }); cue(T(84), 'rise', { dur: T(87) - T(84) + .5, g: .5 });
  for (const i of [98, 99, 100]) cue(T(i), 'click', { g: .6 });
  cue(T(107), 'rise', { dur: T(118) - T(107), g: .6 }); cue(T(118), 'boom', { g: .8 });
  cue(T(122) + .05, 'slam'); cue(T(128), 'heart', { dur: T(142) - T(128) }); cue(T(135), 'blade'); cue(T(135) + .05, 'boom', { g: .7 });
  cue(T(144), 'steps', { dur: 1.4, g: 1.3 }); cue(T(150), 'scream', { dur: 1.3 });
  cue(T(162) + .3, 'ping'); cue(T(169), 'boom', { g: .9 });
  cue(T(196), 'rise', { dur: T(200) - T(196), g: .6 }); cue(T(198), 'boom', { g: .7 });
  cue(T(218), 'tape', { dur: T(231) - T(218) });
  cue(T(245), 'heart', { dur: T(282) - T(245) }); cue(T(256), 'boom', { g: .8 });
  cue(T(281), 'rise', { dur: T(282) - T(281) + .3, g: .8 }); cue(T(287), 'boom', { g: 1.1 });
}

// ---------------------------------------------------------------- PER FRAME
const GRADE = { apt: [1.02, .99, 1.0], ext: [.95, .98, 1.08], bld: [.97, .97, 1.04], in: [1.04, .96, .98], flash: [1.1, .99, .8] };
const focusOn = (cam, p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
const walkTo = (t, t0, t1, a, b) => a.clone().lerp(b, S(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))));
const bob = (t, t0, t1, f = 9) => t > t0 && t < t1 ? -Math.abs(Math.sin(t * f)) * 10 : 0;
export function frame(t, ctx) {
  const { cam, env } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const [w1, w2, w3, w4] = WHIPS();
  const phase = t < w1 ? 'apt' : t < w2 ? 'ext' : t < w3 ? 'apt2' : t < w4 ? (t < T(69) ? 'roof' : 'in') : 'flash';
  dyn.phase = phase;
  const A = i => T(i) - 2 / FPS, fi = Math.floor(t * FPS);
  const grade = GRADE[phase === 'apt2' ? 'apt' : phase === 'roof' ? 'bld' : phase];
  const tint = [1, 1, 1].map((v, i) => [1, .99, .98][i] / grade[i]);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  for (const c of Object.values(cast)) c.hide();
  dyn.arm.hide(); dyn.karm.hide(); dyn.heldNote.visible = dyn.phoneK.visible = false; dyn.dust = false;
  dyn.candle.scale.set(1, 1 + .15 * Math.sin(t * 19) * Math.sin(t * 7.3), 1);
  const home = phase === 'apt' || phase === 'apt2' || phase === 'flash', bld = phase === 'ext' || phase === 'roof' || phase === 'in';
  // lights by place
  dyn.lampL.intensity = phase === 'apt' || phase === 'flash' ? 8 : 0; dyn.lampL.castShadow = phase === 'apt' || phase === 'flash'; dyn.lampGlow.visible = dyn.lampL.intensity > 0;
  dyn.shadeM.color.copy(dyn.lampL.intensity > 0 ? HDR(2.4, 1.75, .95) : HDR(.5, .42, .36));
  dyn.moon.intensity = home ? 2.0 : 0; dyn.moon.castShadow = home;
  dyn.scL.intensity = home ? 2.4 : 0; dyn.sconceGlow.visible = home;
  dyn.pendL.intensity = phase === 'apt2' ? 3.2 : 0;
  dyn.moonB.intensity = bld ? (phase === 'in' ? 1.6 : 2.4) : 0; dyn.moonB.castShadow = phase === 'ext' || phase === 'roof';
  const inside = phase === 'in';
  dyn.redL.intensity = inside ? 7 * (.92 + .08 * Math.sin(t * 13)) : 0; dyn.redL.castShadow = inside;
  const fl = hash(fi >> 1, 3) < .12 ? .2 : 1;                                         // the hallway bulb flickers
  dyn.hallL.intensity = bld ? 2.2 * fl : 0; dyn.hallBulb.material.color.copy(HDR(2.4 * fl, 2.1 * fl, 1.4 * fl));
  dyn.fillR.intensity = inside ? 1.2 : 0; dyn.monL.intensity = inside ? 1.2 : 0; dyn.cellL.intensity = inside ? .8 : 0; dyn.hutL.intensity = bld ? 1.4 : 0;
  dyn.hemi.intensity = phase === 'ext' ? 1.5 : phase === 'roof' ? .85 : inside ? .55 : phase === 'apt2' ? .8 : 1.1;
  dyn.hemi.color.set(phase === 'flash' ? '#c8b8a0' : '#7c8cf0');
  dyn.torch.intensity = 0;
  dyn.outGlow.visible = inside && t < T(122) + .1;
  dyn.pen.visible = t > T(39);
  dyn.boxes.visible = phase === 'flash';
  dyn.notes.forEach(n => n.visible = phase !== 'flash');
  dyn.door.rotation.y = phase === 'flash' ? -1.25 : 0;
  dyn.moonBeam.material.uniforms.uT.value = t;
  // the 8th-floor doors
  dyn.door8.rotation.y = t < T(122) + .05 ? 1.7 * S(lin(t, T(65), T(67) + .3)) : 1.7 * (1 - lin(t, T(122) + .05, T(122) + .2));
  dyn.floors.forEach((n, f) => { n.visible = phase === 'ext'; n.material.opacity = lin(t, T(16) + f * .3, T(16) + f * .3 + .25); });
  // the wall: TOMORROW ringed; MISSING stamps; LAST SEEN
  const k = lin(t, T(198) - .2, T(200)), m = lin(t, T(209), T(211) + .3), hi = lin(t, T(117), T(118) + .3);
  if (inside) { dyn.wall.paint(`${Math.round(k * 24)}-${Math.round(m * 8)}-${Math.round(hi * 8)}`, k, m, hi); dyn.mons.forEach(mn => mn.paint(fi >> 3, fi)); }
  let look;
  const man = cast.man, kil = cast.killer;
  if (phase === 'apt') {
    // at his front door: notes everywhere, one in his hand
    man.show(); man.place(MA.x, 0, MA.z, cam, tint);
    man.draw({ expr: t > A(18) ? 'worried' : 'angry', look: -.35, lookY: .2, gazeX: -.5, gazeY: .4, brow: .5, blink: bl(1, A(8)), armL: [14, 20], noArmR: true, lit: 1, shade: '#d4d0ee', rim: { color: '#ffc880', a: .3 } });
    const hp = man.toWorld(170, 520, .16);
    dyn.heldNote.visible = true; dyn.heldNote.position.copy(hp).add(V(0, .08, 0)); dyn.heldNote.lookAt(cam.position); dyn.heldNote.rotateZ(.15);
    dyn.arm.set(1, hp.clone().add(V(0, -.02, .01)), { sag: .05, tint });
    man.castFrom(V(LAMP.x, 1.3, LAMP.z));
    look = t < T(6) ? focusOn(cam, V(BD.x, 1.4, -3.95), 4, .3) : focusOn(cam, V(MA.x, 1.5, MA.z), 3, .8);
    Object.assign(look, { sat: 1.08, lift: [.09, .08, .14], bloom: .8, vignette: .36 });
  } else if (phase === 'ext') {
    look = { focus: 20, coc: 0, range: 40, sat: 1.05, lift: [.06, .07, .16], bloom: 1.0, vignette: .4 };
  } else if (phase === 'apt2') {
    // 2:40 AM: something heavy dragged across the ceiling; the lamp swings, dust falls
    const drag = t > T(31) - .2;
    dyn.dust = drag;
    dyn.pend.rotation.z = drag ? .14 * Math.sin((t - T(31)) * 3.1) * Math.min(1, (t - T(31) + .2) * 1.5) : 0; dyn.pend.rotation.x = drag ? .05 * Math.sin((t - T(31)) * 2.3) : 0;
    man.show(); man.place(MC.x, 0, MC.z, cam, tint);
    man.draw({ expr: t > A(35) ? 'surprised' : 'worried', look: .1, lookY: -.6, gazeX: .1, gazeY: -1, brow: 1, sweat: t > A(35) ? 1 : 0, blink: bl(2, A(31), A(35)), armL: [14, 20], armR: [14, 20], lit: 1, shade: '#c8d0f0', rim: { color: '#ffc880', a: .35 } });
    man.castFrom(V(PEND.x, 2.2, PEND.z));
    look = t < T(30) ? focusOn(cam, CLK, 5, .15) : focusOn(cam, V(MC.x, 1.5, MC.z), 3, .9);
    Object.assign(look, { sat: 1.05, lift: [.07, .07, .15], bloom: .9, vignette: .42 });
  } else if (phase === 'roof') {
    // the roof: out of the access hut with a flashlight, across to the door marked 8; he opens it
    const p0 = V(203.6, 0, 2.8), p1 = V(200.45, 0, -.45);
    const p = walkTo(t, T(48) - .2, T(56), p0, p1);
    const back = t > T(48) - .2;
    man.show(); man.place(p.x, 0, p.z, cam, tint);
    const reach = t > T(64) && t < T(67) + .4;
    man.draw({ expr: t > A(59) ? 'worried' : 'focused', back, look: -.4, lookY: 0, gazeX: -.6, brow: .6, blink: bl(3, A(48), A(59)), armL: [14, 20], armR: reach ? [14, 20] : [62, 6], propR: reach ? null : 'flashlight', noArmR: reach,
      bob: bob(t, T(48) - .2, T(56)), lit: 1, shade: '#c8d0f4', rim: { color: '#a8b8ff', a: .45 } });
    if (reach) dyn.arm.set(1, dyn.door8.localToWorld(V(.8, 1.02, .06)), { sag: .05, tint });
    man.castFrom(V(B0.x - 16, 26, 18));
    const hand = man.toWorld(150, 560, .2);
    dyn.torch.position.copy(hand); dyn.torch.target.position.copy(t < T(48) ? V(201, .3, 0) : V(200, 1.2, -2)); dyn.torch.intensity = reach ? 0 : 6;
    look = t > T(59) ? focusOn(cam, V(200, 1.5, -2), 4, .4) : focusOn(cam, V(p.x, 1.5, p.z), 3, 1.2);
    Object.assign(look, { sat: 1.05, lift: [.06, .07, .16], bloom: .95, vignette: .42 });
  } else if (phase === 'in') {
    // ---- the man
    let mp, back = true, md = { expr: 'worried', look: 0, lookY: 0, brow: .8, sweat: t > A(107) ? 1 : 0, armL: [14, 20], armR: [14, 20], lit: 1, shade: '#d8c8e0', rim: { color: '#ff6a5a', a: .4 } };
    if (t < T(119) - .3) {
      mp = t < T(83) + .2 ? walkTo(t, T(69), T(83) + .2, V(200.4, 0, -.45), V(200, 0, -10.4)) : walkTo(t, T(83) + .2, T(87), V(200, 0, -10.4), MR);
      md.bob = bob(t, T(69), T(87));
    } else if (t < T(144)) { mp = t < T(126) ? walkTo(t, T(119) - .3, T(119) + .3, MR, MS) : walkTo(t, T(126), T(128), MS, V(199.5, 0, -13.6)); }
    else if (t < T(231)) { mp = walkTo(t, T(144), T(149), V(199.5, 0, -13.6), MH2); md.bob = bob(t, T(144), T(149), 14); back = t < T(173);
      if (!back) Object.assign(md, { expr: 'surprised', look: 0, lookY: 0, sweat: 1, brow: 1, blink: bl(4, A(175), A(189)) }); }
    else { mp = walkTo(t, T(231), T(234), MH2, MD); back = t < T(244); md.bob = bob(t, T(231), T(234), 14);
      if (!back) Object.assign(md, { expr: t > A(256) ? 'surprised' : 'worried', look: 0, sweat: 1, brow: 1, lid: 0, blink: t > A(256) && t < T(279) ? 0 : bl(5, A(245), A(256), A(279)) }); }
    md.back = back;
    man.show(); man.place(mp.x, 0, mp.z, cam, tint); man.draw(md); man.castFrom(V(B0.x, 2.45, -13.8));
    // ---- the killer: out of the dark corner, then at the room's mouth with his phone, then behind the man
    if (t > T(126) - .4 && !(t > T(194) && t < T(232))) {
      let kp, kmd = { expr: 'smug', look: -.2, lookY: .1, brow: -.2, armL: [60, 70], propL: 'knifeB', armR: [14, 20], blink: bl(6, A(137), A(281)), lit: 1, shade: '#c8b8d0', rim: { color: '#ff5040', a: .5 } };
      let kt = tint;
      if (t < T(150)) { kp = walkTo(t, T(127), T(132), KD, K1); const d = .2 + .8 * ramp(t, T(127), T(132)); kt = tint.map(v => v * d); kmd.bob = bob(t, T(127), T(132), 6); }
      else if (t < T(232)) { kp = KH; kmd.noArmR = true; kmd.expr = t > A(169) ? 'smug' : 'neutral'; kmd.look = .1; kmd.lookY = .5; kmd.gazeY = .9; }
      else kp = KH2;
      if (t > T(137) && t < TE(139) + .1 || t > T(245) && t < TE(253) + .1) kmd.mouth = flap(env, t);
      if (t > A(281)) { kmd.expr = 'grin'; kmd.mouth = t > T(282) ? flap(env, t) : 0; }
      kil.show(); kil.place(kp.x, 0, kp.z, cam, kt); kil.draw(kmd); kil.castFrom(V(B0.x, 2.45, -13.8));
      if (kmd.noArmR) {
        dyn.phoneK.visible = true; dyn.phoneK.position.copy(PHK); dyn.phoneK.lookAt(V(200.2, 1.45, -9.9)); dyn.phoneK.rotateX(.15);
        dyn.phoneK.scr.paint(`${Math.round(Math.max(0, t - T(165) + .2) * 12)}`, 'target', Math.max(0, t - T(165) + .2));
        dyn.karm.set(1, PHK.clone().add(V(0, -.085, -.01)), { sag: .05, tint });
      }
    }
    // ---- the woman in the cell: she screams
    if (t > T(146)) {
      const w = cast.woman, scream = t > A(150) && t < T(158), sh = scream ? Math.sin(t * 47) * .012 : 0;
      w.show(); w.place(CELL.x + sh, 0, CELL.z, cam, tint);
      w.draw({ expr: scream ? 'surprised' : 'worried', mouth: scream ? 1 : 0, look: -.4, brow: 1, sweat: 1, armL: [80, 40], armR: [80, 40], blink: scream ? 0 : bl(7, A(158)), lit: 1, shade: '#c8d0f0', rim: { color: '#c8d0ff', a: .4 } });
      w.castFrom(V(201.6, 2.2, -3.85));
    }
    const onWall = (t > T(98) - .2 && t < T(119)) || (t > T(200) && t < T(214));
    look = onWall ? focusOn(cam, V(cam.position.x, cam.position.y, RM.z1), 4, .2) : (t > T(162) - .3 && t < T(173)) ? focusOn(cam, PHK, 5, .12) : { focus: 4, coc: 0, range: 8 };
    Object.assign(look, { sat: 1.12, lift: [.08, .05, .1], bloom: 1.0, vignette: .46 });
  } else {
    // one week ago: the landlord hands him the keys
    cast.landlord.show(); cast.landlord.place(LL.x, 0, LL.z, cam, tint);
    cast.landlord.draw({ expr: t > A(291) ? 'grin' : 'smile', look: .35, gazeX: .5, mouth: t < TE(290) ? flap(env, t) : 0, armL: [14, 20], armR: [48, 40], propR: 'keys', blink: bl(8, A(291)), lit: 1, shade: '#e0d0c0', rim: { color: '#ffc880', a: .3 } });
    cast.landlord.castFrom(V(LAMP.x, 1.3, LAMP.z));
    man.show(); man.place(ML.x, 0, ML.z, cam, tint);
    man.draw({ expr: 'smile', look: -.5, gazeX: -.8, armL: [14, 20], armR: [40, 30], blink: bl(9), lit: 1, shade: '#e0d0c0', rim: { color: '#ffc880', a: .3 } });
    man.castFrom(V(LAMP.x, 1.3, LAMP.z));
    look = focusOn(cam, V(LL.x, 1.6, LL.z), 3, .8);
    Object.assign(look, { sat: .38, lift: [.12, .09, .05], bloom: .9, vignette: .5 });
  }
  for (const s of Object.values(smokes)) s.update(t);
  look.tint = grade;
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (t >= T(122) + .05 && t < T(122) + .05 + 2 / FPS) ? .3 : (t >= T(287) && t < T(287) + 2 / FPS) ? .3 : 0;
  look.captions = false;
  return look;
}

// "8TH FLOOR?", "1 WEEK AGO", the captions, a SUBSCRIBE button at the end
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const label = (txt, y, a = 1, col = 'rgba(245,240,255,.95)', size = 56) => {
    g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.font = `900 ${size * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(20,14,30,.6)'; g.fillText(txt, Wd / 2 + 4 * s, y + 4 * s); g.fillStyle = col; g.fillText(txt, Wd / 2, y); g.restore();
  };
  if (dyn.phase === 'ext' && t > T(18)) label('8TH FLOOR?', 300 * s, (t - T(18)) / .25, '#ffd84a', 84);
  if (dyn.phase === 'flash') label('1 WEEK AGO', 260 * s, (t - T(282) - .1) / .3);
  drawCaption(g, groups, t, Wd, H);
  const t0 = TE(292) + .15;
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
