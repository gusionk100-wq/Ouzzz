// Yarin ("A text from tomorrow", What If #4, PART 1) — an English horror short in the egg-head style. The user's own script.
// A message from himself, sent tomorrow, saves him from a bus crash. That night: "Don't open the door for me." A knock:
// through the peephole, HIM, soaking wet: "I'm the one who sent the messages." The phone: "He's lying." The viewers vote.
// Sets: HOUSE (x 0, kayip's living room at night; the front door, a porch in the rain) and STREET (x 100, a morning road,
// a bus stop, the bridge where the bus crashes). No hard cuts: glides and four whips.
// PART 2 MUST reuse this file's LOOK, sets and props (see SENARYO.md).
import * as THREE from 'three';
import { woodTex, carpetTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D, holedWall } from '/engine/src/vista.js';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow, addBlend } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';
import { drawBadge, drawCta, drawPoll, drawPart2 } from '/engine/src/engage.js';

export const NAME = 'yarin';
export const FPS = 30;
export let DUR = 40;   // recomputed in setup() from the last word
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
const BD = V(-1.55, 0, -4), LAMP = V(2.15, 1.28, -3.35), WIN = V(-3.98, 1.55, -1.4);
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

const INK = '#2a1a2c';

// ---------------------------------------------------------------- THE PHONE: a chat with "Me"
// states: n messages shown, hi = the first timestamp turns red, clock = the status-bar time
const MSG = [['Don\'t take the bus.', 'Tomorrow, 8:14 AM'], ['Don\'t open the door for me.', 'Tomorrow, 9:02 PM'], ['He\'s lying.', 'Tomorrow, 9:04 PM']];
function drawChat(g, w, h, n = 1, hi = 0, clock = '11:52 PM') {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D('#10142a')); gr.addColorStop(1, D('#1c1838')); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.textBaseline = 'middle'; g.textAlign = 'center';
  g.fillStyle = D('#ffffff'); g.font = '700 26px Arial, sans-serif'; g.fillText(clock, w / 2, 30);
  // header: a round avatar with HIS face, the contact "Me"
  g.fillStyle = D('#1e2448'); g.fillRect(0, 56, w, 120);
  g.fillStyle = D('#ffffff'); g.beginPath(); g.arc(w / 2, 104, 34, 0, 6.29); g.fill();
  g.fillStyle = D('#2a2a30'); g.beginPath(); g.ellipse(w / 2, 84, 32, 16, 0, Math.PI, 0); g.fill();
  g.fillStyle = D(INK); for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * 10, 104, 4, 0, 6.29); g.fill(); }
  g.fillStyle = D('#ffffff'); g.font = '900 30px Arial, sans-serif'; g.fillText('Me', w / 2, 158);
  let y = 210;
  for (let i = 0; i < n; i++) {
    const [txt, when] = MSG[i];
    g.font = '900 40px Arial, sans-serif'; g.textAlign = 'left';
    const words = txt.split(' '), lines = []; let cur = '';
    for (const wd of words) { const tryL = cur ? cur + ' ' + wd : wd; if (g.measureText(tryL).width > w - 120 && cur) { lines.push(cur); cur = wd; } else cur = tryL; }
    lines.push(cur);
    const bh = 30 + lines.length * 50, bw = Math.min(w - 50, 40 + Math.max(...lines.map(l => g.measureText(l).width)));
    g.fillStyle = D('#e8eaf4'); g.beginPath(); g.roundRect(24, y, bw, bh, 26); g.fill();
    g.fillStyle = D('#14101c'); lines.forEach((l, k) => g.fillText(l, 44, y + 40 + k * 50));
    const red = i === 0 && hi > 0;
    g.font = (red ? '900 28px' : '700 24px') + ' Arial, sans-serif'; g.fillStyle = red ? D('#ff3b3b') : D('#9aa0c8');
    g.fillText('Sent: ' + when, 30, y + bh + 26);
    if (red) { g.strokeStyle = D('#ff3b3b'); g.lineWidth = 4; g.beginPath(); g.roundRect(20, y + bh + 6, g.measureText('Sent: ' + when).width + 22, 42, 12); g.stroke(); }
    y += bh + 74;
  }
}
function phone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(.085, .17, .012), flat('#2c3456')); body.userData.noShadow = true; g.add(body);
  g.scr = screenCard(.076, .155, 480, drawChat, { gain: 1.25 }); g.scr.position.z = .0065; g.add(g.scr);
  g.traverse(o => { if (o.isMesh) o.layers.set(1); });
  return g;
}

// ---------------------------------------------------------------- THE STREET (x 100): a morning road, a bus stop, the bridge
const SX = 100;
function windowsTex(base, seed) {
  const [c, g] = cv(256, 512), R = rng(seed);
  g.fillStyle = D(base); g.fillRect(0, 0, 256, 512);
  for (let y = 24; y < 500; y += 64) for (let x = 20; x < 240; x += 58) { g.fillStyle = D(R() < .2 ? '#f4e8b0' : '#5a7aa8'); g.fillRect(x, y, 36, 40); g.strokeStyle = D(shade(base, .6)); g.lineWidth = 4; g.strokeRect(x, y, 36, 40); }
  return tx(c);
}
function roadTex() {
  const [c, g] = cv(256, 1024);
  g.fillStyle = D('#4a4a56'); g.fillRect(0, 0, 256, 1024);
  g.fillStyle = D('#f0e8d0'); for (let y = 0; y < 1024; y += 128) g.fillRect(124, y, 8, 64);
  g.fillStyle = D('#e8e8f0'); g.fillRect(6, 0, 6, 1024); g.fillRect(244, 0, 6, 1024);
  return tx(c, [1, 12]);
}
function busSide(g, w, h) {
  g.fillStyle = D('#f0b030'); g.fillRect(0, 0, w, h);
  g.fillStyle = D('#d04030'); g.fillRect(0, h * .62, w, h * .08);
  g.fillStyle = D('#2a3a5a'); for (let x = 30; x < w - 60; x += 90) g.fillRect(x, h * .14, 74, h * .36);
  g.strokeStyle = D('#3a2a20'); g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
}
function buildStreet(scene) {
  const g = new THREE.Group(); scene.add(g);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 80), flat('#8aa86a')); ground.rotation.x = -Math.PI / 2; ground.position.set(SX, -.01, -10); g.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(7, 80), painted(roadTex())); road.rotation.x = -Math.PI / 2; road.position.set(SX, 0, -10); g.add(road);
  for (const s of [-1, 1]) { box(2.6, .14, 80, flat('#c8c0b0'), SX + s * 4.8, .07, -10, g); box(.12, .16, 80, flat('#e8e0d0'), SX + s * 3.54, .08, -10, g); }
  // buildings on both sides
  const R = rng(17), cols = ['#c8a08a', '#9ab0c8', '#d8c8a0', '#a8c0a0', '#c89a9a', '#b0a8c8'];
  for (const s of [-1, 1]) for (let z = 26; z > -46; z -= 7.5) {
    const hgt = 7 + R() * 9, dep = 6, col = cols[Math.floor(R() * cols.length)];
    const m = new THREE.MeshLambertMaterial({ map: windowsTex(col, Math.floor(R() * 999)) }); m.map.repeat.set(2, hgt / 4);
    box(7, hgt, dep, m, SX + s * (6.6 + dep / 2), hgt / 2, z, g);
  }
  // the bus stop on his side: pole, sign, bench
  cyl(.04, .04, 2.6, flat('#5a5a6a'), SX + 4.1, 1.3, -1.5, g, 8);
  { const sg = screenCard(.55, .4, 220, (c2, w2, h2) => { c2.fillStyle = D('#1a5aa8'); c2.fillRect(0, 0, w2, h2); c2.fillStyle = D('#ffffff'); c2.font = '900 70px Arial, sans-serif'; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText('BUS', w2 / 2, h2 / 2 + 4); }, { gain: 1 }); sg.paint('0'); sg.position.set(SX + 4.1, 2.45, -1.5); sg.rotation.y = -Math.PI / 2; g.add(sg); }
  box(1.4, .08, .4, flat('#8a5a3a'), SX + 5.6, .55, -1.5, g); for (const d of [-.6, .6]) box(.06, .5, .3, flat('#5a5a6a'), SX + 5.6, .3, -1.5 + d * 0 + d * 0, g);
  // street lamps
  for (let z = 14; z > -46; z -= 12) { cyl(.06, .08, 4.6, flat('#4a4a5a'), SX + 3.9, 2.3, z, g, 8); box(.9, .08, .14, flat('#4a4a5a'), SX + 3.5, 4.55, z, g); }
  // the bridge: the road goes on as a deck over a gap, rails, two towers
  const deckM = flat('#7a7a88'), railM = flat('#c83a2a');
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(7, 40), painted(roadTex())); deck.material.map.repeat.set(1, 6); deck.rotation.x = -Math.PI / 2; deck.position.set(SX, .02, -70); g.add(deck);
  box(7.6, .7, 40, deckM, SX, -.36, -70, g);
  dyn.rails = [];
  for (const s of [-1, 1]) { for (let z = -50; z > -90; z -= 1.2) box(.08, 1.0, .08, railM, SX + s * 3.7, .5, z, g); dyn.rails.push(box(.1, .1, 40, railM, SX + s * 3.7, 1.0, -70, g)); }
  for (const s of [-1, 1]) { box(.7, 14, .7, railM, SX + s * 4.2, 7, -56, g); }
  box(9, .7, .7, railM, SX, 13.5, -56, g); box(9, .5, .5, railM, SX, 10, -56, g);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(200, 60), flat('#4a7ab8')); river.rotation.x = -Math.PI / 2; river.position.set(SX, -4, -80); g.add(river);
  // the broken rail at the crash (hidden until the crash)
  dyn.brokenRail = box(.1, .1, 3, railM, SX + 4.6, .5, -52, g); dyn.brokenRail.rotation.y = .9; dyn.brokenRail.rotation.z = .4;
  // the bus: a box body with painted sides, wheels; driving, then crashed
  const bus = new THREE.Group(); g.add(bus); dyn.bus = bus;
  const sideT = (() => { const [c, cg] = cv(1024, 300); busSide(cg, 1024, 300); return tx(c); })();
  const yel = flat('#f0b030'), sideM = new THREE.MeshLambertMaterial({ map: sideT });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.0, 10), [sideM, sideM, yel, yel, flat('#2a3a5a'), yel]); body.position.y = 1.85; bus.add(body);
  for (const [x, z] of [[-1.2, 3.4], [1.2, 3.4], [-1.2, -3.4], [1.2, -3.4]]) { const wh = cyl(.5, .5, .3, flat('#1e1e24'), x, .5, z, bus, 16); wh.rotation.z = Math.PI / 2; }
  // the police car at the crash, with a light bar
  const pc = new THREE.Group(); pc.position.set(SX - 1.6, 0, -43); pc.rotation.y = .5; g.add(pc); dyn.police = pc;
  box(1.8, .8, 4.2, flat('#f2f2f6'), 0, .65, 0, pc); box(1.6, .6, 2.0, flat('#1e2440'), 0, 1.35, -.2, pc); box(1.82, .2, 4.22, flat('#1e2440'), 0, .7, 0, pc);
  dyn.barR = box(.5, .14, .3, new THREE.MeshBasicMaterial({ color: HDR(2.5, .2, .2) }), -.3, 1.72, -.2, pc); dyn.barB = box(.5, .14, .3, new THREE.MeshBasicMaterial({ color: HDR(.2, .4, 2.6) }), .3, 1.72, -.2, pc);
  for (const [x, z] of [[-.85, 1.3], [.85, 1.3], [-.85, -1.3], [.85, -1.3]]) { const wh = cyl(.34, .34, .22, flat('#1e1e24'), x, .34, z, pc, 14); wh.rotation.z = Math.PI / 2; }
  const L = new THREE.Group(); scene.add(L);
  dyn.sun = new THREE.DirectionalLight('#fff0d8', 3.2); dyn.sun.position.set(SX + 20, 30, 15); dyn.sun.target.position.set(SX, 0, -10); dyn.sun.castShadow = true;
  dyn.sun.shadow.mapSize.set(2048, 2048); Object.assign(dyn.sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 90 }); dyn.sun.shadow.bias = -.0006; L.add(dyn.sun, dyn.sun.target);
  dyn.dayHemi = new THREE.HemisphereLight('#dce8ff', '#9a9a7a', 1.7); L.add(dyn.dayHemi);
  dyn.sirR = new THREE.PointLight('#ff2a2a', 0, 18, 1.2); dyn.sirB = new THREE.PointLight('#2a5aff', 0, 18, 1.2); L.add(dyn.sirR, dyn.sirB);
  dyn.faceR = new THREE.PointLight('#ff3a3a', 0, 6, 1.2); dyn.faceB = new THREE.PointLight('#3a6aff', 0, 6, 1.2); L.add(dyn.faceR, dyn.faceB);
  sets.street = { g, L }; shadows(g);
}

// ---------------------------------------------------------------- RAIN on the porch, drops on HIM at the door
function buildRain(scene) {
  const N = 420, pos = new Float32Array(N * 6);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineBasicMaterial({ color: '#9ab4e8', transparent: true, opacity: .55 });
  dyn.rain = new THREE.LineSegments(geo, m); dyn.rain.frustumCulled = false; dyn.rain.layers.set(1); scene.add(dyn.rain);
  dyn.drops = [];
  for (let i = 0; i < 7; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.006, 8, 6), new THREE.MeshBasicMaterial({ color: HDR(1.2, 1.4, 1.8) })); d.layers.set(1); scene.add(d); dyn.drops.push(d); }
}
function rainAt(t) {
  const a = dyn.rain.geometry.attributes.position.array, N = a.length / 6;
  for (let i = 0; i < N; i++) {
    const x = BD.x + (hash(i, 1) - .5) * 7, z = -6.0 - hash(i, 2) * 7, y = 3.2 - ((t * 7 + hash(i, 3) * 3.2) % 3.2);
    a.set([x, y, z, x - .02, y - .28, z], i * 6);
  }
  dyn.rain.geometry.attributes.position.needsUpdate = true;
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { hat: 'hair', hairColor: '#2a2a30', cloth: '#4a8aa0', clothDark: '#2f6070', height: 1.76 },
  copy: { hat: 'hair', hairColor: '#1c1c24', cloth: '#3a6a80', clothDark: '#24485a', height: 1.76 },   // HIM, soaked: same clothes, darker
};

// ---------------------------------------------------------------- WORDS (by index into voice/words.json)
// 0 What 3 phone 4 buzzed 5 and 7 message 10 you 11 sent 12 tomorrow 13 It 15 Don't 18 bus 19 You 20 laugh 21 Until
// 24 when 27 sent 28 8:14 29 AM 30 Tomorrow 31 So 33 next 34 morning 35 you 36 walk 37 At 38 8:14 39 sirens 40 The
// 41 bus 42 never 43 reaches 45 bridge 46 You 48 saved 51 life 52 That 53 night 55 second 56 message 57 Don't 58 open
// 60 door 62 me 63 At 64 9 65 PM 66 someone 67 knocks 68 Through 70 peephole 71 it's 72 you 73 Soaking 74 wet
// 75 Please 76 Let 78 in 79 I'm 81 one 83 sent 85 messages 86 Your 87 phone 88 buzzes 89 He's 90 lying 91 So 92 who
// 95 trust 96 The 97 phone 98 or 100 one 103 door 104 Comment 105 below 106 PHONE 108 DOOR 109 You 110 decide 113 next
let T, TE;
const NOCAP = typeof location !== 'undefined' && /[?&]nocap=1/.test(location.search);

const MP = V(-.55, 0, -1.7);                 // him in the room with the phone
const MDOOR = V(-1.42, 0, -3.4);             // at the door, eye to the peephole
const MSIDE = V(-.72, 0, -3.35);             // beside the door, phone in hand
const CP = V(-1.52, 0, -5.25);               // HIM outside on the porch
const POVof = m => ({ ph: m.clone().add(V(-.55, 1.3, -.2)), cam: m.clone().add(V(-.77, 1.62, -.06)) });
const W0 = V(SX + 4.6, 0, 2.5), W1 = V(SX + 4.6, 0, -4.6);     // his walk on the sidewalk
const CRASH = V(SX + 2.6, 0, -51);

// ---------------------------------------------------------------- CAMERA
function cameraPath() {
  const p0 = POVof(MP), p1 = POVof(MSIDE);
  const CUm = (m, dx = .3, d = 1.85, fov = 42) => ({ pos: [m.x + dx, 1.5, m.z + d], look: [m.x, 1.4, m.z], fov });
  const keys = [
    // night: his phone buzzes; the message; he laughs; the timestamp; "Tomorrow."
    { t: 0, ...CUm(MP, .35, 2.4, 46), creep: .12, drift: .004 },
    { t: T(5) + .1, dur: .8, pos: p0.cam.toArray(), look: p0.ph.toArray(), fov: 44, creep: .1, drift: .002 },
    { t: T(19), dur: .5, ...CUm(MP, .25, 1.9, 42), creep: .12, drift: .002 },
    { t: T(21) + .1, dur: .6, pos: p0.cam.toArray(), look: p0.ph.toArray(), fov: 42, creep: .1, drift: .002 },
    { t: T(28) + .1, dur: .5, pos: p0.cam.toArray(), look: p0.ph.clone().add(V(0, -.035, 0)).toArray(), fov: 26, creep: .1, drift: .001 },
    { t: T(30), dur: .45, ...CUm(MP, .2, 1.75, 40), creep: .14, drift: .002 },
    // the next morning: he walks; the bus passes him
    { t: T(31) + .3, dur: .4, move: 'whip', pos: [SX + 5.6, 1.75, 6.2], look: [SX + 3.6, 1.3, -18], fov: 52, creep: .1, drift: .006 },
    { t: T(37), dur: 1.4, pos: [SX + 5.3, 1.7, 3.2], look: [SX + 3.8, 1.35, -18], fov: 50, creep: .08, drift: .004 },
    // sirens: the bridge
    { t: T(39) + .25, dur: .4, move: 'whip', pos: [SX + 6.5, 3.2, -31], look: [SX + 1.8, 1.2, -50], fov: 44, creep: .08, drift: .004 },
    { t: T(45), dur: 1.4, pos: [SX + 5.6, 2.6, -36], look: [SX + 2.2, 1.2, -51], fov: 44, creep: .08, drift: .003 },
    // his face: he just saved his own life
    { t: T(46) + .1, dur: .4, move: 'whip', pos: [W1.x - .25, 1.52, W1.z - 1.9], look: [W1.x, 1.42, W1.z], fov: 42, creep: .12, drift: .002 },
    // that night: the second message
    { t: T(52) + .2, dur: .4, move: 'whip', pos: [.7, 1.6, 1.3], look: [-.8, 1.3, -2.4], fov: 50, creep: .1, drift: .004 },
    { t: T(56), dur: .9, pos: p0.cam.toArray(), look: p0.ph.toArray(), fov: 42, creep: .1, drift: .002 },
    // 9 PM: the knock; the door
    { t: T(63) + .2, dur: .8, pos: [.5, 1.62, -.4], look: [-1.3, 1.25, -3.8], fov: 50, creep: .1, drift: .004 },
    { t: T(68), dur: .9, pos: [-.85, 1.66, -2.25], look: [-1.5, 1.55, -4], fov: 46, creep: .1, drift: .002 },
    // through the peephole: HIM, soaking wet, under the porch light
    { t: T(71), dur: .5, pos: [BD.x + .02, 1.6, -4.04], look: [CP.x, 1.38, CP.z], fov: 78, creep: .05, drift: .001 },
    { t: T(73) + .1, dur: .8, pos: [BD.x + .02, 1.6, -4.04], look: [CP.x, 1.42, CP.z], fov: 60, creep: .08, drift: .001 },
    // "I'm the one who sent the messages": his face inside
    { t: T(79) + .1, dur: .35, move: 'whip', pos: [-.35, 1.55, -2.55], look: [MDOOR.x, 1.42, MDOOR.z], fov: 44, creep: .12, drift: .002 },
    // the phone: "He's lying."
    { t: T(86) + .2, dur: .7, pos: p1.cam.toArray(), look: p1.ph.toArray(), fov: 42, creep: .1, drift: .002 },
    // who do you trust? wide; the phone; the door
    { t: T(91) + .1, dur: .9, pos: [.9, 1.72, .4], look: [-1.0, 1.2, -3.6], fov: 52, creep: .08, drift: .003 },
    { t: T(97), dur: .7, pos: [-1.05, 1.45, -2.75], look: [MSIDE.x - .36, 1.3, MSIDE.z - .2], fov: 18, creep: .1, drift: .002 },
    { t: T(100), dur: .8, pos: [-2.55, 1.6, -.9], look: [BD.x, 1.15, -4], fov: 56, creep: .1, drift: .002 },
    { t: TE(113) + 1.4, dur: 3.2, pos: [-2.25, 1.55, -1.7], look: [BD.x, 1.15, -4], fov: 50, creep: .05, drift: .001 },
  ];
  for (let i = 1; i < keys.length; i++) if (keys[i].t <= keys[i - 1].t) throw new Error('camera keys out of order at ' + i);
  const cp = new CamPath(keys, { fps: FPS });
  for (const k of [0, .3, .6]) cp.kick(T(66) + k, .3);
  cp.kick(T(39), .5); cp.kick(T(98) + .3, .25);
  return cp;
}
const WHIPS = () => [T(31) + .3, T(39) + .25, T(46) + .1, T(52) + .2];

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  groups = groupWords(ctx.words);
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#141a36');
  scene.fog = new THREE.Fog('#232a52', 7, 46);
  buildHouse(scene); buildStreet(scene); buildRain(scene);
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ map: nightWindowTex(), fog: false })); p.rotation.y = Math.PI / 2; p.position.set(-5.2, 1.6, WIN.z); sets.house.g.add(p); }
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.arm = new Arm3D(scene, cast.man);
  dyn.phone = phone(); scene.add(dyn.phone);
  smokes.crash = new Smoke(scene, { color: '#5a5a66', maxPoints: 160, H: ctx.H, near: .2 });
  smokes.crash.wisps.push({ n: 70, size: 2.4, alpha: .22, speed: .5, on: t => t > T(39), path: (u, t, i) =>
    [CRASH.x + (hash(i, 1) - .5) * 2 + u * 2, 1 + u * 9, CRASH.z + (hash(i, 2) - .5) * 3 - u * 2] });
  dyn.feet = [-1, 1].map(sg => { const f = new THREE.Mesh(new THREE.PlaneGeometry(.13, .13), new THREE.MeshBasicMaterial({ color: '#0a0608' })); f.rotation.x = -Math.PI / 2; f.position.set(BD.x + sg * .13, .01, -3.91); f.layers.set(1); scene.add(f); return f; });   // his feet outside, in the light under the door
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['tomorrow', 21], ['street', 31], ['crash', 39], ['night', 52], ['knock', 63], ['peep', 68], ['lying', 86], ['choice', 91], ['end', 109]])
    cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIPS()) cue(w - .25, 'whoosh');
  cue(T(3) - .1, 'buzz', { dur: .9 }); cue(T(28), 'boom', { g: .4 });
  cue(T(31) + .3, 'birds', { dur: T(39) - T(31) }); cue(T(33), 'engine', { dur: 5.5, g: 1.4 });
  cue(T(38), 'siren', { dur: T(52) - T(38), g: 1.6 }); cue(T(39) + .2, 'crash');
  cue(T(52) + .2, 'rain', { dur: DUR - T(52) }); cue(T(55), 'buzz', { dur: .9 });
  for (const k of [0, .3, .6]) cue(T(66) + k, 'knock');
  cue(T(70), 'heart', { dur: T(91) - T(70) }); cue(T(86) - .1, 'buzz', { dur: .9 }); cue(T(89), 'boom', { g: .5 });
  cue(T(98) + .3, 'knock', { g: .7 }); cue(T(104), 'rise', { dur: T(109) - T(104), g: .6 }); cue(T(109), 'boom', { g: .7 });
}

// ---------------------------------------------------------------- PER FRAME
const focusOn = (cam, p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
const walkTo = (t, t0, t1, a, b) => a.clone().lerp(b, S(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))));
const bob = (t, t0, t1, f = 9) => t > t0 && t < t1 ? -Math.abs(Math.sin(t * f)) * 10 : 0;
export function frame(t, ctx) {
  const { cam, env } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const A = i => T(i) - 2 / FPS;
  const tint = [1, 1, 1];
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  for (const c of Object.values(cast)) c.hide();
  dyn.arm.hide(); dyn.phone.visible = false;
  const where = cam.position.x > 50 ? 'street' : 'house';
  sets.house.L.visible = where === 'house'; sets.street.L.visible = where === 'street';
  ctx.scene.background.set(where === 'street' ? '#a8c8ec' : '#141a36');
  ctx.scene.fog.color.set(where === 'street' ? '#c8dcec' : '#232a52'); ctx.scene.fog.near = where === 'street' ? 30 : 7; ctx.scene.fog.far = where === 'street' ? 140 : 46;
  dyn.candle.scale.set(1, 1 + .15 * Math.sin(t * 19) * Math.sin(t * 7.3), 1);
  const night2 = t > T(52);
  dyn.rain.visible = where === 'house'; rainAt(t);
  // the front door: shivers on the knocks; the peephole shot looks through it
  let dr = 0;
  for (const k of [0, .3, .6]) { const u = t - T(66) - k; if (u > 0 && u < .12) dr += .012 * Math.sin(u * 80) * (1 - u / .12); }
  { const u = t - T(98) - .3; if (u > 0 && u < .12) dr += .012 * Math.sin(u * 80) * (1 - u / .12); }
  dyn.door.rotation.y = dr;
  const peep = where === 'house' && cam.position.z < -3.92;
  dyn.door.visible = !peep;
  dyn.gap.material.opacity = .8; dyn.feet.forEach(f => { f.visible = t > T(66) && !peep; });
  // the street: the bus drives past him, then it is wrecked at the bridge; the sirens
  const crashed = t > T(39) + .1;
  if (!crashed) { const z = lerpN(14, -48, lin(t, T(34) - .2, T(39) + .1)); dyn.bus.position.set(SX + 1.8, 0, z); dyn.bus.rotation.set(0, 0, 0); }
  else { dyn.bus.position.copy(CRASH).add(V(0, .3, 0)); dyn.bus.rotation.set(-.08, .62, .16); }
  dyn.brokenRail.visible = crashed; dyn.police.visible = crashed;
  const flash = Math.floor(t * 6) % 2;
  dyn.barR.visible = crashed && flash === 0; dyn.barB.visible = crashed && flash === 1;
  dyn.sirR.position.copy(dyn.police.position).add(V(0, 2.2, 0)); dyn.sirB.position.copy(dyn.sirR.position);
  dyn.sirR.intensity = crashed && flash === 0 ? 10 : 0; dyn.sirB.intensity = crashed && flash === 1 ? 10 : 0;
  const onFace = t > T(38) && t < T(52) ? 1 : 0;
  dyn.faceR.position.set(W1.x - .6, 1.8, W1.z - 2.4); dyn.faceB.position.set(W1.x + .6, 1.8, W1.z - 2.4);
  dyn.faceR.intensity = onFace * (flash === 0 ? 3.5 : 0); dyn.faceB.intensity = onFace * (flash === 1 ? 3.5 : 0);
  const man = cast.man, copy = cast.copy;
  // ---- him
  let mp = MP, md = { expr: 'neutral', back: false, look: 0, lookY: 0, armL: [14, 20], armR: [14, 20], blink: bl(1), lit: 1, shade: '#d4d0ee', rim: { color: '#ffc880', a: .3 } };
  let holdPhone = t < T(31) + .1 || (t > T(52) && t < T(63) + .4) || (t > T(86) - .4 && t < T(100) - .2);
  if (t < T(5)) { md.expr = t < T(3) ? 'neutral' : 'surprised'; md.look = .2; md.lookY = .5; }
  else if (t < T(19)) { md.expr = 'focused'; md.lookY = .6; }
  else if (t < T(21)) { md.expr = 'laugh'; md.lookY = .2; }
  else if (t < T(30)) { md.expr = t > A(28) ? 'surprised' : 'focused'; md.lookY = .6; }
  else if (t < T(31) + .3) { md.expr = 'worried'; md.sweat = 1; md.lookY = .3; }
  if (where === 'street') {
    holdPhone = false;
    mp = walkTo(t, T(31), T(38), W0, W1); md.bob = bob(t, T(31), T(38)); md.back = t < T(39) + .2; md.expr = 'surprised'; md.sweat = t > T(46) ? 1 : 0; md.brow = 1;
    md.lit = 1; md.shade = '#e4e0f4'; md.rim = { color: t > T(39) ? (flash ? '#6a8aff' : '#ff5a5a') : '#fff0d0', a: .5 };
  } else if (t > T(52)) {
    md.expr = 'worried'; md.lookY = .4;
    if (t > T(57)) { md.expr = 'surprised'; md.sweat = 1; md.brow = 1; }
    if (t >= T(63)) { mp = walkTo(t, T(63), T(66) - .2, MP, MDOOR); md.bob = bob(t, T(63), T(66) - .2); md.back = t > T(64); }
    if (t >= T(79) - .2) { md.back = false; md.expr = 'worried'; md.look = -.3; md.lookY = .1; md.sweat = 1; }
    if (t >= T(86) - .6) { mp = walkTo(t, T(86) - .6, T(86) + .3, MDOOR, MSIDE); md.expr = 'surprised'; md.lookY = .6; md.look = 0; }
    if (t >= T(91)) { md.expr = 'worried'; md.lookY = 0; md.look = -.5; md.gazeX = -.7; }
  }
  if (holdPhone) md.noArmR = true;
  man.show(); man.place(mp.x, 0, mp.z, cam, tint); man.draw(md);
  man.castFrom(where === 'street' ? V(mp.x + 10, 20, mp.z + 8) : V(LAMP.x, 1.3, LAMP.z));
  if (holdPhone) {
    const P = POVof(mp).ph, buzz = [T(3) - .1, T(55), T(86) - .1].some(b => t > b && t < b + .8) ? .004 * Math.sin(t * 90) : 0;
    const p = P.clone().add(V(buzz, 0, 0));
    dyn.phone.visible = true; dyn.phone.position.copy(p); dyn.phone.lookAt(cam.position);
    const n = t < T(3) ? 0 : t < T(55) ? 1 : t < T(89) ? 2 : 3, hi = t > A(28) && t < T(52) ? 1 : 0, clock = t < T(52) ? '11:52 PM' : '9:04 PM';
    dyn.phone.scr.paint(`${n}${hi}${clock}`, n, hi, clock);
    dyn.arm.set(1, p.clone().add(V(0, -.08, .01)), { sag: .05, tint });
  }
  // ---- HIM on the porch (seen through the peephole)
  if (where === 'house' && t > T(66) && t < T(91)) {
    const talk = t > T(75) && t < TE(85) + .1;
    const cd = { expr: talk ? 'worried' : 'stare', look: 0, lookY: -.05, armL: talk ? [60, 40] : [14, 20], armR: talk ? [60, 40] : [14, 20], blink: bl(3), lit: 1,
      shade: '#a8b8d8', rim: { color: '#9ab4ff', a: .5 }, sweat: 1, mouth: talk ? flap(env, t) : 0, brow: talk ? 1 : 0 };
    copy.show(); copy.place(CP.x, 0, CP.z, cam, tint); copy.draw(cd); copy.castFrom(V(BD.x, 2.4, -4.75));
  }
  dyn.drops.forEach(d => { d.visible = false; });
  // ---- the look of the frame
  let look;
  if (holdPhone && (t > T(5) && t < T(19) || t > T(21) && t < T(30) || t > T(56) && t < T(63) || t > T(86) + .2 && t < T(91))) look = focusOn(cam, dyn.phone.position, 5, .1);
  else if (peep) look = { focus: 1, coc: 0, range: 10 };
  else if (where === 'street' && t > T(39) + .2 && t < T(46)) look = focusOn(cam, CRASH.clone().setY(1.5), 2, 8);
  else look = focusOn(cam, V(mp.x, 1.45, mp.z), 3, .6);
  for (const s of Object.values(smokes)) s.update(t);
  Object.assign(look, { sat: 1.06, lift: where === 'street' ? [.05, .05, .07] : [.08, .07, .13], bloom: .9, vignette: where === 'street' ? .3 : .42 });
  look.tint = where === 'street' && t > T(39) ? (flash ? [.97, .98, 1.06] : [1.06, .97, .97]) : [1, 1, 1];
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = t >= T(39) + .2 && t < T(39) + .2 + 2 / FPS ? .3 : 0;
  look.captions = false;
  dyn.peep = peep;
  return look;
}

// ---------------------------------------------------------------- OVERLAY: peephole mask, stamps, captions, the standard engagement overlays
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (dyn.peep) {        // a round fisheye hole, black around it, a dark ring
    g.save(); const r = Wd * .56, cx = Wd / 2, cy = H * .42;
    g.fillStyle = '#05040a'; g.beginPath(); g.rect(0, 0, Wd, H); g.arc(cx, cy, r, 0, 6.29, true); g.fill('evenodd');
    const gr = g.createRadialGradient(cx, cy, r * .7, cx, cy, r); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.85)');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 6.29); g.fill(); g.restore();
  }
  if (NOCAP) return;
  let stamp = null, col = '#ffe070';
  if (t > T(31) + .3 && t < T(37)) stamp = 'NEXT MORNING';
  if (t > T(37) && t < T(46)) { stamp = '8:14 AM'; col = '#ff5a4a'; }
  if (t > T(63) && t < T(68)) { stamp = '9:00 PM'; col = '#ff5a4a'; }
  if (stamp) {
    g.save(); g.font = `900 ${68 * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12 * s; g.strokeStyle = '#1a1020'; g.strokeText(stamp, Wd / 2, H * .15); g.fillStyle = col; g.fillText(stamp, Wd / 2, H * .15); g.restore();
  }
  drawBadge(g, Wd, H, 'WHAT IF #4 · PART 1');
  drawCta(g, t, TE(51) + .05, Wd, H, 'Follow, it gets worse');
  const hiP = t > T(96) && t < T(98) + .2 ? 1 : t > T(106) && t < T(107) ? 1 : 0, hiD = t > T(98) + .2 && t < T(104) ? 1 : t > T(108) && t < TE(108) + .3 ? 1 : 0;
  drawPoll(g, t, T(91), T(109) - .1, Wd, H, 'Who do you trust?', { a: 'PHONE', b: 'DOOR', icons: ['phone', 'door'], colors: ['#3a7bd5', '#8a5a3a'], hi: [hiP, hiD], arrow: t > T(104) });
  drawPart2(g, t, T(109), Wd, H, { text: 'PART 2 = YOUR CHOICE', sub: 'FOLLOW' });
  drawCaption(g, groups, t, Wd, H);
}
