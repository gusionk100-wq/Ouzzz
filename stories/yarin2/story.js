// Yarin 2 ("A text from tomorrow", What If #4, PART 2: the viewers chose PHONE) — the user's own plot.
// He keeps the door shut; HE keeps knocking, breaks the door, walks in with a metal rod with a light on the tip (it
// erases memories: never shown or said). The phone: "Get away from him. NOW." He points it at his head; they fight; he
// wins, takes the rod and runs out into the rain. HE does not chase him, only smiles in the doorway. "We must meet. NOW!!"
// The viewers vote MEET or CHECK. Same LOOK, house, phone and porch as PART 1 (stories/yarin/story.js); new: the broken
// door + splinters, the rod (Arm3D-held, spot light + beam), the yard (facade, fence, trees, a lamp), the fight.
// No hard cuts: glides and two whips.
import * as THREE from 'three';
import { woodTex, carpetTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D, holedWall } from '/engine/src/vista.js';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow, addBlend } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';
import { drawBadge, drawCta, drawPoll, drawPart2 } from '/engine/src/engage.js';

export const NAME = 'yarin2';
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
  const hinge = new THREE.Group(); hinge.position.set(BD.x - .49, 0, -3.99); g.add(hinge); dyn.door = hinge;
  const leafM = painted(woodTex({ base: '#8a5a3e', plank: 128, vertical: true, rep: [1, 1] }));
  const leaf = box(.98, 2.15, .05, leafM, .49, 1.075, 0, hinge);
  for (const [y, hgt] of [[1.55, .8], [.55, .8]]) box(.7, hgt, .02, flat('#9a6a4a'), .49, y, .035, hinge);
  dyn.knob = cyl(.035, .035, .08, flat('#e8b84a'), .86, 1.02, .06, hinge, 12); dyn.knob.rotation.x = Math.PI / 2;
  void leaf;
  // the porch behind the door: boards, two posts, a roof plank, a lamp; the yard and the fog beyond
  const por = new THREE.Group(); g.add(por);
  const pb = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), painted(woodTex({ base: '#6a5a5a', plank: 64, rep: [2, 2] }))); pb.rotation.x = -Math.PI / 2; pb.position.set(BD.x, .004, -4.9); por.add(pb);
  for (const x of [-1.15, 1.15]) box(.12, 2.6, .12, flat('#e8dcc0'), BD.x + x, 1.3, -5.75, por);
  box(2.5, .14, 1.84, flat('#4a4458'), BD.x, 2.66, -4.98, por);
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

// ---------------------------------------------------------------- THE PHONE: a chat with "Me" (Part 1's three messages, then two new)
// states: n messages shown (the oldest scroll off the top), hi = the newest bubble is red, clock = the status-bar time
const MSG = [['Don\'t take the bus.', 'Tomorrow, 8:14 AM'], ['Don\'t open the door for me.', 'Tomorrow, 9:02 PM'], ['He\'s lying.', 'Tomorrow, 9:04 PM'],
  ['Get away from him. NOW.', 'Tomorrow, 9:06 PM'], ['We must meet. NOW!!', 'Tomorrow, 9:11 PM']];
function drawChat(g, w, h, n = 3, hi = 0, clock = '9:05 PM') {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D('#10142a')); gr.addColorStop(1, D('#1c1838')); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.textBaseline = 'middle'; g.textAlign = 'center';
  g.fillStyle = D('#ffffff'); g.font = '700 26px Arial, sans-serif'; g.fillText(clock, w / 2, 30);
  g.fillStyle = D('#1e2448'); g.fillRect(0, 56, w, 120);
  g.fillStyle = D('#ffffff'); g.beginPath(); g.arc(w / 2, 104, 34, 0, 6.29); g.fill();
  g.fillStyle = D('#2a2a30'); g.beginPath(); g.ellipse(w / 2, 84, 32, 16, 0, Math.PI, 0); g.fill();
  g.fillStyle = D(INK); for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * 10, 104, 4, 0, 6.29); g.fill(); }
  g.fillStyle = D('#ffffff'); g.font = '900 30px Arial, sans-serif'; g.fillText('Me', w / 2, 158);
  g.font = '900 40px Arial, sans-serif'; g.textAlign = 'left';
  const lay = MSG.slice(0, n).map(([txt, when]) => {
    const words = txt.split(' '), lines = []; let cur = '';
    for (const wd of words) { const tryL = cur ? cur + ' ' + wd : wd; if (g.measureText(tryL).width > w - 120 && cur) { lines.push(cur); cur = wd; } else cur = tryL; }
    lines.push(cur); return { lines, when, bh: 30 + lines.length * 50 };
  });
  let first = 0; const room = h - 200 - 20;
  while (first < n - 1 && lay.slice(first).reduce((a, m) => a + m.bh + 74, 0) > room) first++;
  let y = 200;
  g.save(); g.beginPath(); g.rect(0, 180, w, h - 180); g.clip();
  for (let i = first; i < n; i++) {
    const { lines, when, bh } = lay[i], red = hi > 0 && i === n - 1;
    g.font = '900 40px Arial, sans-serif';
    const bw = Math.min(w - 50, 40 + Math.max(...lines.map(l => g.measureText(l).width)));
    g.fillStyle = red ? D('#ffd2d2') : D('#e8eaf4'); g.beginPath(); g.roundRect(24, y, bw, bh, 26); g.fill();
    if (red) { g.strokeStyle = D('#ff3b3b'); g.lineWidth = 5; g.stroke(); }
    g.fillStyle = D('#14101c'); lines.forEach((l, k) => g.fillText(l, 44, y + 40 + k * 50));
    g.font = (red ? '900 26px' : '700 24px') + ' Arial, sans-serif'; g.fillStyle = red ? D('#ff3b3b') : D('#9aa0c8');
    g.fillText('Sent: ' + when, 30, y + bh + 26);
    y += bh + 74;
  }
  g.restore();
}
function phone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(.085, .17, .012), flat('#2c3456')); body.userData.noShadow = true; g.add(body);
  g.scr = screenCard(.076, .155, 480, drawChat, { gain: 1.25 }); g.scr.position.z = .0065; g.add(g.scr);
  g.traverse(o => { if (o.isMesh) o.layers.set(1); });
  return g;
}
// ---------------------------------------------------------------- RAIN over the porch and the yard
function buildRain(scene) {
  const N = 900, pos = new Float32Array(N * 6);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineBasicMaterial({ color: '#9ab4e8', transparent: true, opacity: .55 });
  dyn.rain = new THREE.LineSegments(geo, m); dyn.rain.frustumCulled = false; dyn.rain.layers.set(1); scene.add(dyn.rain);
}
function rainAt(t) {
  const a = dyn.rain.geometry.attributes.position.array, N = a.length / 6;
  for (let i = 0; i < N; i++) {
    const x = -1 + (hash(i, 1) - .5) * 11, z = -4.3 - hash(i, 2) * 11, y = 3.4 - ((t * 7 + hash(i, 3) * 3.4) % 3.4);
    a.set([x, y, z, x - .02, y - .28, z], i * 6);
  }
  dyn.rain.geometry.attributes.position.needsUpdate = true;
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { hat: 'hair', hairColor: '#2a2a30', cloth: '#4a8aa0', clothDark: '#2f6070', height: 1.76 },
  copy: { hat: 'hair', hairColor: '#1c1c24', cloth: '#3a6a80', clothDark: '#24485a', height: 1.76 },   // HIM, soaked: same clothes, darker
};
// ---------------------------------------------------------------- THE YARD behind the front door: the house front, fence, trees, a lamp
function sidingTex() {
  const [c, g] = cv(256, 256);
  g.fillStyle = D('#5a6688'); g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) { g.fillStyle = D('#6a76a0'); g.fillRect(0, y, 256, 22); g.fillStyle = D('#3e4866'); g.fillRect(0, y + 28, 256, 4); }
  return tx(c);
}
function litWindowTex() {
  const [c, g] = cv(256, 256);
  g.fillStyle = D('#ffcf80'); g.fillRect(0, 0, 256, 256);
  const gr = g.createRadialGradient(128, 150, 20, 128, 150, 180); gr.addColorStop(0, D('#fff0c0')); gr.addColorStop(1, D('#e89a50')); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = D('#7a3a4a'); g.fillRect(0, 0, 60, 256); g.fillRect(196, 0, 60, 256);
  g.fillStyle = D('#e8dcc0'); g.fillRect(122, 0, 12, 256); g.fillRect(0, 122, 256, 12);
  g.strokeStyle = D('#e8dcc0'); g.lineWidth = 16; g.strokeRect(8, 8, 240, 240);
  return tx(c);
}
function buildYard(scene) {
  const g = new THREE.Group(); scene.add(g);
  // the front of the house, seen from the yard: siding with the door hole, a lit window, the roof edge
  const front = holedWall(8.4, 2.9, [-BD.x - .48, .005, -BD.x + .48, 2.12], painted(sidingTex()));
  front.material.map.repeat.set(1, 1.2); front.rotation.y = Math.PI; front.position.set(0, 0, -4.08); g.add(front);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0), new THREE.MeshBasicMaterial({ map: litWindowTex(), color: HDR(1.1, 1.1, 1.1) }));
  win.rotation.y = Math.PI; win.position.set(.9, 1.55, -4.09); win.userData.noShadow = true; g.add(win);
  dyn.winGlow = glow(scene, [.9, 1.55, -4.2], '#ffc070', 1.6, .35);
  box(9.2, .35, 2.2, flat('#3a3450'), 0, 3.05, -4.0, g);              // the roof edge
  box(9.2, .12, .14, flat('#e8dcc0'), 0, 2.86, -4.12, g);             // a white fascia
  for (const x of [-4.15, 4.15]) box(.16, 2.9, .16, flat('#e8dcc0'), x, 1.45, -4.12, g);
  // the ground: wet dark grass, a stone path from the porch steps
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), flat('#2e4a3a')); grass.rotation.x = -Math.PI / 2; grass.position.set(-1, -.012, -17.8); g.add(grass);
  for (let k = 0; k < 7; k++) { const st = new THREE.Mesh(new THREE.CircleGeometry(.26, 12), flat('#8a8aa0')); st.rotation.x = -Math.PI / 2; st.scale.y = .7; st.position.set(BD.x + .35 * k / 6 + (k % 2) * .08, -.005, -6.1 - k * .75); g.add(st); }
  box(2.3, .2, .5, flat('#6a5a5a'), BD.x, .1, -5.95, g);              // the porch step
  // a picket fence far back, trees, a street lamp
  const fM = flat('#c8c0d8');
  for (let x = -9; x <= 7; x += .45) box(.09, 1.0, .05, fM, x, .5, -15.5, g);
  for (const y of [.35, .78]) box(16.2, .07, .04, fM, -1, y, -15.48, g);
  const R = rng(21);
  for (let i = 0; i < 9; i++) {
    const x = -9 + i * 2.1 + R() * .8, z = -17 - R() * 4, hgt = 3 + R() * 2.5;
    cyl(.12, .16, hgt * .45, flat('#3a2a2a'), x, hgt * .22, z, g, 8);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1 + R() * .6, hgt, 9), flat('#1e3a34')); cone.position.set(x, hgt * .45 + hgt / 2 - .3, z); g.add(cone);
  }
  for (const [x, z] of [[3.2, -9.5], [-5.4, -8.2]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.7, 12, 9), flat('#24443a')); b.scale.y = .7; b.position.set(x, .4, z); g.add(b); }
  cyl(.06, .08, 3.6, flat('#3a3a4a'), 3.4, 1.8, -13.2, g, 8); box(.5, .08, .1, flat('#3a3a4a'), 3.2, 3.6, -13.2, g);
  { const b = cyl(.12, .16, .14, new THREE.MeshBasicMaterial({ color: HDR(2.4, 2.6, 3.0) }), 3.0, 3.5, -13.2, g, 12); b.userData.noShadow = true; }
  dyn.lampGlow2 = glow(scene, [3.0, 3.45, -13.2], '#cfe0ff', 1.2, .6);
  const L = new THREE.Group(); scene.add(L);
  dyn.yardL = new THREE.PointLight('#bcd0ff', 7, 16, 1.2); dyn.yardL.position.set(3.0, 3.3, -13.0); L.add(dyn.yardL);
  dyn.yardFill = new THREE.HemisphereLight('#6a7ad0', '#203028', .6); L.add(dyn.yardFill);
  sets.yard = { g, L }; shadows(g);
}

// ---------------------------------------------------------------- THE ROD: a metal shaft, a black grip, a head with a cold light
function buildRod(scene) {
  const g = new THREE.Group(); scene.add(g); dyn.rod = g;
  const shaft = cyl(.016, .016, .72, flat('#a8aec0'), 0, 0, .3, g, 10); shaft.rotation.x = Math.PI / 2;
  const grip = cyl(.024, .024, .2, flat('#1e1e26'), 0, 0, -.02, g, 10); grip.rotation.x = Math.PI / 2;
  const head = cyl(.038, .03, .1, flat('#5a6070'), 0, 0, .68, g, 14); head.rotation.x = Math.PI / 2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.036, .008, 8, 18), flat('#c8d0e0')); ring.position.z = .73; g.add(ring);
  dyn.lensM = new THREE.MeshBasicMaterial({ color: HDR(2.6, 3.0, 3.6) });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(.032, 18), dyn.lensM); lens.position.z = .732; g.add(lens);
  g.traverse(o => { if (o.isMesh) { o.userData.noShadow = true; o.layers.set(1); } });
  dyn.rodGlow = glow(scene, [0, 0, 0], '#cfe4ff', .35, .9);
  const bm = addBlend(new THREE.MeshBasicMaterial({ color: '#a8ccff', transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide }));
  const bg = new THREE.ConeGeometry(.28, 2.0, 24, 1, true); bg.rotateX(-Math.PI / 2); bg.translate(0, 0, 1.0);
  dyn.beam = new THREE.Mesh(bg, bm); dyn.beam.position.z = .74; dyn.beam.layers.set(1); g.add(dyn.beam);
  dyn.rodL = new THREE.SpotLight('#cfe4ff', 0, 7, .32, .6, 1.2); dyn.rodL.position.set(0, 0, .75); g.add(dyn.rodL);
  const tgt = new THREE.Object3D(); tgt.position.set(0, 0, 3); g.add(tgt); dyn.rodL.target = tgt;
}
// grip = where the hand is, aim = a world point the light points at
function setRod(t, grip, aim, on = 1) {
  const r = dyn.rod; r.visible = true; r.position.copy(grip); r.lookAt(aim);
  const fl = on * (.82 + .18 * Math.sin(t * 37) * Math.sin(t * 13.3));
  dyn.rodL.intensity = 5 * fl; dyn.beam.material.opacity = .09 * fl; dyn.lensM.color.setRGB(2.6 * fl + .2, 3.0 * fl + .2, 3.6 * fl + .2);
  const tip = new THREE.Vector3(0, 0, .74).applyMatrix4(r.updateMatrixWorld() || r.matrixWorld);
  dyn.rodGlow.position.copy(tip); dyn.rodGlow.material.opacity = .9 * fl; dyn.rodGlow.visible = true;
  return tip;
}

// ---------------------------------------------------------------- SPLINTERS when the door breaks
function buildSplinters(scene) {
  const R = rng(5), m = flat('#8a5a3e');
  dyn.spl = [];
  for (let i = 0; i < 22; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(.025 + R() * .03, .1 + R() * .14, .02), m); b.userData.noShadow = true; scene.add(b);
    dyn.spl.push({ b, o: V(BD.x + (R() - .5) * .8, .5 + R() * 1.5, -3.95), v: V((R() - .5) * 2.4, .4 + R() * 2.2, 1.4 + R() * 2.6), s: V(R() * 20, R() * 20, R() * 20) });
  }
}

// ---------------------------------------------------------------- WORDS (by index into voice/words.json)
// 0 What 6 controlling 8 story 9 In 10 Part 11 1 12 you 13 chose 15 phone 16 So 18 didn't 19 open 21 door 22 But
// 25 stop 26 knocking 27 Then 29 door 30 broke 31 He 32 walked 33 in 34 holding 35 something 36 A 37 metal 38 rod
// 39 with 43 flashlight 46 tip 47 My 48 phone 49 buzzed 50 Get 51 away 54 NOW 55 He 56 pointed 60 head 61 I
// 62 grabbed 64 We 65 fought 66 Somehow 67 I 68 won 69 I 70 took 72 rod 74 ran 75 out 78 rain 79 He 80 didn't
// 81 chase 83 He 85 smiled 86 Why 89 chase 91 Then 93 phone 94 buzzed 95 again 96 We 98 meet 99 NOW 100 So
// 101 what 104 do 105 Meet 106 whoever's 107 texting 109 or 110 find 113 this 114 thing 115 does 116 Comment
// 117 below 118 MEET 119 or 120 CHECK 121 You 122 decide 125 next
let T, TE;
const NOCAP = typeof location !== 'undefined' && /[?&]nocap=1/.test(location.search);

const MSIDE = V(-.72, 0, -3.35);             // beside the door, phone in hand (where PART 1 ended)
const MB = V(-.45, 0, -2.3);                 // he backs away from the door
const CIN = V(-1.3, 0, -3.0);                // HIM inside, after the door breaks
const POR = V(BD.x, 0, -4.7);                // HIM on the porch
const DIN = V(BD.x, 0, -3.55), DOUT = V(BD.x, 0, -5.3);
const DOORW = V(BD.x, 0, -3.62);             // HIM in the doorway, smiling
const Y1 = V(-.5, 0, -8.6);                  // him in the yard, in the rain
const POVof = m => ({ ph: m.clone().add(V(-.55, 1.3, -.2)), cam: m.clone().add(V(-.77, 1.62, -.06)) });
const KNOCKS = () => { const a = []; for (let t = .12; t < T(22); t += .62) a.push(t); for (let t = T(22) + .1; t < T(30) - .15; t += .34) a.push(t); return a; };
const TB = () => T(30) + .02;                 // the door breaks
const TF = () => T(66) + .5;                  // HE falls
const FIGHT = () => [T(63) - .05, T(64) + .05, T(65), T(65) + .35, T(66) + .1];

// ---------------------------------------------------------------- CAMERA
function cameraPath() {
  const p1 = POVof(MSIDE), pb = POVof(MB), py = POVof(Y1);
  const up = (v, k = .06) => v.clone().add(V(0, k, 0)).toArray();
  const WIDE = { pos: [.4, 1.65, -12.2], look: [-1.15, 1.35, -6.5], fov: 50 };
  const keys = [
    // PART 1's last shot: the door, him beside it; it shakes under the knocks
    { t: 0, pos: [-1.1, 1.5, -.75], look: [-1.05, 1.25, -3.9], fov: 55, creep: .12, drift: .003 },
    // "In Part 1, you chose the phone": the chat
    { t: T(9) + .5, dur: .6, pos: p1.cam.toArray(), look: up(p1.ph), fov: 40, creep: .1, drift: .002 },
    // "So I didn't open the door": he backs away
    { t: T(16) + .3, dur: .6, pos: [-2.5, 1.6, -.6], look: [-.75, 1.3, -2.75], fov: 52, creep: .1, drift: .003 },
    // "But he didn't stop knocking": the door jumps
    { t: T(22) + .2, dur: .5, pos: [-2.2, 1.35, -2.4], look: [BD.x + .2, 1.15, -4], fov: 46, creep: .1, drift: .002 },
    // "Then the door broke": wide
    { t: T(27) + .1, dur: .45, pos: [-2.6, 1.55, -.9], look: [-1.3, 1.2, -3.8], fov: 54, creep: .08, drift: .002 },
    // "He walked in, holding something": toward HIM
    { t: T(33) + .3, dur: .7, pos: [-2.3, 1.55, -1.3], look: [-1.35, 1.35, -3.5], fov: 50, creep: .1, drift: .002 },
    // "A metal rod… with some kind of flashlight on the tip": the rod
    { t: T(36) + .1, dur: .45, pos: [-2.75, 1.6, -1.05], look: [-1.2, 1.6, -2.8], fov: 42, creep: .1, drift: .001 },
    // "My phone buzzed: Get away from him. NOW."
    { t: T(47) + .1, dur: .5, pos: pb.cam.toArray(), look: up(pb.ph), fov: 40, creep: .1, drift: .002 },
    // "He pointed it at my head. I grabbed it.": both, side on
    { t: T(55) + .1, dur: .45, pos: [-2.25, 1.5, -1.05], look: [-.85, 1.4, -2.65], fov: 58, creep: .08, drift: .002 },
    // "We fought."
    { t: T(64), dur: .5, pos: [-2.2, 1.5, -1.1], look: [-.85, 1.35, -2.65], fov: 56, creep: .1, drift: .002 },
    // "Somehow… I won.": him standing over HIM
    { t: T(67) + .2, dur: .5, pos: [-2.4, 1.9, -1.0], look: [-.6, .6, -2.7], fov: 54, creep: .1, drift: .002 },
    // "I took the rod and ran out into the rain": behind him, out through the door
    { t: T(70), dur: .45, pos: [BD.x + .05, 1.6, -1.2], look: [BD.x, 1.3, -7], fov: 54, creep: .05, drift: .001 },
    { t: T(78), dur: 1.3, pos: [BD.x + .05, 1.65, -5.1], look: [-.6, 1.2, -9.5], fov: 54, creep: .05, drift: .001 },
    // "He didn't chase me. He just smiled.": turn around: HIM in the doorway
    { t: T(79) + .05, dur: .4, move: 'whip', pos: [BD.x + .3, 1.55, -6.9], look: [BD.x, 1.45, -3.6], fov: 48, creep: .08, drift: .001 },
    { t: T(83) + .1, dur: .6, pos: [BD.x + .15, 1.55, -5.7], look: [BD.x, 1.5, -3.62], fov: 40, creep: .08, drift: .001 },
    // "Why didn't he chase me?": his face in the rain
    { t: T(86) + .05, dur: .4, move: 'whip', pos: [Y1.x + .3, 1.5, Y1.z + 1.8], look: [Y1.x, 1.4, Y1.z], fov: 44, creep: .1, drift: .002 },
    // "Then my phone buzzed again: We must meet. NOW!!"
    { t: T(91) + .3, dur: .35, move: 'whip', pos: py.cam.toArray(), look: up(py.ph), fov: 40, creep: .1, drift: .002 },
    // "So what do I do?": wide, the house behind him; the phone; the rod
    { t: T(100) + .1, dur: .8, ...WIDE, creep: .08, drift: .003 },
    { t: T(105) + .05, dur: .45, pos: py.cam.toArray(), look: up(py.ph), fov: 40, creep: .1, drift: .002 },
    { t: T(109) + .1, dur: .45, pos: [Y1.x + 1.0, 1.1, Y1.z + 1.25], look: [Y1.x, .8, Y1.z + .2], fov: 32, creep: .1, drift: .001 },
    { t: T(116) + .1, dur: .7, ...WIDE, creep: .06, drift: .002 },
    { t: TE(125) + 1.4, dur: 3.2, pos: [.3, 1.6, -11.3], look: [-.9, 1.35, -6.5], fov: 50, creep: .05, drift: .001 },
  ];
  for (let i = 1; i < keys.length; i++) if (keys[i].t <= keys[i - 1].t) throw new Error('camera keys out of order at ' + i);
  const cp = new CamPath(keys, { fps: FPS });
  for (const k of KNOCKS()) cp.kick(k, k > T(22) ? .2 : .12);
  cp.kick(TB(), .7); for (const k of FIGHT()) cp.kick(k, .35); cp.kick(TF() + .25, .45);
  return cp;
}
const WHIPS = () => [T(79) + .05, T(86) + .05, T(91) + .3];

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  groups = groupWords(ctx.words);
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#141a36');
  scene.fog = new THREE.Fog('#232a52', 7, 30);
  buildHouse(scene); buildYard(scene); buildRain(scene); buildRod(scene); buildSplinters(scene);
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ map: nightWindowTex(), fog: false })); p.rotation.y = Math.PI / 2; p.position.set(-5.2, 1.6, WIN.z); sets.house.g.add(p); }
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.arm = new Arm3D(scene, cast.man); dyn.armL = new Arm3D(scene, cast.man); dyn.carm = new Arm3D(scene, cast.copy);
  dyn.phone = phone(); scene.add(dyn.phone);
  dyn.feet = [-1, 1].map(sg => { const f = new THREE.Mesh(new THREE.PlaneGeometry(.13, .13), new THREE.MeshBasicMaterial({ color: '#0a0608' })); f.rotation.x = -Math.PI / 2; f.position.set(BD.x + sg * .13, .01, -3.91); f.layers.set(1); scene.add(f); return f; });
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['chose', 9], ['knock', 22], ['break', 30], ['rod', 31], ['msg', 47], ['fight', 55], ['run', 69], ['smile', 79], ['meet', 91], ['choice', 100], ['end', 121]])
    cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIPS()) cue(w - .25, 'whoosh');
  for (const k of KNOCKS()) cue(k, 'knock', { g: k > T(22) ? 1.2 : .9 });
  cue(0, 'rain', { dur: T(74), g: .5 }); cue(T(74), 'rain', { dur: DUR - T(74), g: 1.3 });
  cue(TB(), 'slam', { g: 1.2 }); cue(TB(), 'crash', { g: .55 }); cue(TB() + .05, 'boom', { g: .6 });
  cue(T(31), 'steps', { dur: T(35) - T(31) + .3 }); cue(T(35), 'hum', { dur: T(69) - T(35), g: .7 }); cue(T(69), 'hum', { dur: DUR - T(69), g: .5 });
  cue(T(49) - .2, 'buzz', { dur: .9 }); cue(T(55), 'heart', { dur: T(69) - T(55) });
  cue(T(61), 'whoosh'); for (const k of FIGHT()) { cue(k - .08, 'whoosh'); cue(k, 'thud', { g: 1 }); }
  cue(TF() + .25, 'thud', { g: 1.3 }); cue(TF() + .25, 'boom', { g: .5 });
  for (let t = T(70) + .05; t < T(78) + .3; t += .26) cue(t, 'thud', { g: .35 });
  cue(T(83) + .1, 'boom', { g: .55 }); cue(T(94) - .2, 'buzz', { dur: .9 }); cue(T(94) + .1, 'ping', { g: .6 });
  cue(T(116), 'rise', { dur: T(121) - T(116), g: .6 }); cue(T(121), 'boom', { g: .7 });
}

// ---------------------------------------------------------------- PER FRAME
const focusOn = (cam, p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
const walkTo = (t, t0, t1, a, b) => a.clone().lerp(b, S(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))));
const bob = (t, t0, t1, f = 9) => t > t0 && t < t1 ? -Math.abs(Math.sin(t * f)) * 10 : 0;
function runPath(t, t0, t1, pts) {        // constant speed along a polyline
  const seg = pts.slice(1).map((p, i) => p.distanceTo(pts[i])), tot = seg.reduce((a, b) => a + b, 0);
  let d = lin(t, t0, t1) * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) return pts[i].clone().lerp(pts[i + 1], d / seg[i]); d -= seg[i]; }
  return pts[pts.length - 1].clone();
}
const backOut = u => { const c = 1.9; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const tint = [1, 1, 1];
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  for (const c of Object.values(cast)) c.hide();
  dyn.arm.hide(); dyn.armL.hide(); dyn.carm.hide(); dyn.phone.visible = false; dyn.rod.visible = false; dyn.rodGlow.visible = false; dyn.rodL.intensity = 0;
  const outside = cam.position.z < -4.1;
  sets.house.L.visible = true; sets.yard.L.visible = true;
  dyn.candle.scale.set(1, 1 + .15 * Math.sin(t * 19) * Math.sin(t * 7.3), 1);
  rainAt(t);
  // the front door: jumps on every knock, then breaks inward and hangs off its hinge
  const tb = TB(); let dr = 0;
  for (const k of KNOCKS()) { const u = t - k; if (u > 0 && u < .14) dr += (k > T(22) ? .03 : .018) * Math.sin(u * 80) * (1 - u / .14); }
  if (t >= tb) { const u = lin(t, tb, tb + .32); dr = -1.72 * backOut(u); dyn.door.rotation.z = .07 * u; dyn.door.position.y = -.03 * u; }
  else { dyn.door.rotation.z = 0; dyn.door.position.y = 0; }
  dyn.door.rotation.y = dr;
  dyn.gap.material.opacity = t < tb ? .8 : 0; dyn.feet.forEach(f => { f.visible = t < tb; });
  for (const s of dyn.spl) {
    const u = Math.max(0, t - tb); s.b.visible = t >= tb;
    if (!s.b.visible) continue;
    const tl = (s.v.y + Math.sqrt(s.v.y ** 2 + 2 * 4.9 * 2 * (s.o.y - .02))) / 9.8, uu = Math.min(u, tl);
    s.b.position.set(s.o.x + s.v.x * uu, Math.max(.02, s.o.y + s.v.y * uu - 4.9 * uu * uu), s.o.z + s.v.z * uu);
    s.b.rotation.set(s.s.x * uu, s.s.y * uu, u >= tl ? Math.PI / 2 : s.s.z * uu);
  }
  // the sconce flickers on the heavy knocks
  dyn.scL.intensity = 3.2 * (1 - .5 * KNOCKS().some(k => t > k && t < k + .06) * (t > T(22)));
  const man = cast.man, copy = cast.copy;
  // ---- him
  let mp = MSIDE, md = { expr: 'worried', back: false, look: -.3, lookY: 0, gazeX: -.6, armL: [14, 20], armR: [14, 20], blink: bl(1), lit: 1, shade: '#d4d0ee', rim: { color: '#ffc880', a: .3 }, sweat: 1 };
  let holdPhone = t < T(55) - .25 || t > T(91) - .1, holdRod = t > T(67) - .15;
  if (t > T(16) - .1) { mp = walkTo(t, T(16) - .1, T(21) + .3, MSIDE, MB); md.bob = bob(t, T(16) - .1, T(21) + .3, 6); }
  if (t > T(22) && t < T(31)) { md.expr = 'surprised'; md.brow = 1; }
  if (t > T(31)) { md.expr = 'surprised'; md.gazeX = -.7; md.look = -.4; }
  if (t > T(36) && t < T(47)) { md.expr = 'worried'; md.lookY = .3; }
  if (t > T(47) && t < T(55)) { md.expr = 'surprised'; md.lookY = .6; md.gazeX = 0; md.look = 0; }
  if (t > T(55)) { md.expr = 'surprised'; md.brow = 1; md.gazeX = -.8; md.rim = { color: '#cfe4ff', a: .8 }; }
  const fighting = t > T(61) && t < TF() + .3;
  if (fighting) { md.expr = 'angry'; md.lean = 9 * Math.sin(t * 11); }
  if (t > TF() + .3) { md.expr = 'focused'; md.lean = 0; md.gazeX = -.5; md.lookY = -.4; md.bob = -Math.abs(Math.sin(t * 5)) * 4; }
  if (t > T(70)) {
    mp = runPath(t, T(69) + .05, T(78) + .2, [MB, DIN, DOUT, Y1]); md.back = t < T(78) + .2; md.bob = bob(t, T(69), T(78) + .2, 14); md.expr = 'surprised'; md.gazeX = 0;
  }
  if (t > T(78) + .35) { mp = Y1; md.expr = 'worried'; md.look = .2; md.lookY = 0; md.gazeX = 0; md.rim = { color: '#bcd0ff', a: .6 }; md.shade = '#c8c8ea'; }
  if (t > T(91)) { md.lookY = .6; }
  if (t > T(100)) { md.lookY = .1; md.look = .3; }
  if (holdPhone) md.noArmR = true;
  if (holdRod) md.noArmL = true;
  const mpos = fighting ? mp.clone().lerp(CIN, .18).add(V(.05 * Math.sin(t * 13), 0, .05 * Math.sin(t * 9 + 1))) : mp;
  man.show(); man.place(mpos.x, 0, mpos.z, cam, tint); man.draw(md);
  man.castFrom(outside ? V(3.0, 3.3, -13) : V(LAMP.x, 1.3, LAMP.z));
  const manHead = man.toWorld(0, 230);
  if (holdPhone) {
    const p = POVof(mp).ph;
    dyn.phone.visible = true; dyn.phone.position.copy(p); dyn.phone.lookAt(cam.position);
    const n = t < T(49) ? 3 : t < T(94) ? 4 : 5, hi = (t > T(49) && t < T(55)) || t > T(94) ? 1 : 0, clock = t < T(49) ? '9:05 PM' : t < T(94) ? '9:06 PM' : '9:11 PM';
    dyn.phone.scr.paint(`${n}${hi}${clock}`, n, hi, clock);
    dyn.arm.set(1, p.clone().add(V(0, -.08, .01)), { sag: .05, tint });
  }
  // ---- HIM: outside (hidden by the door), walks in with the rod, points it, fights, falls; then in the doorway, smiling
  let cpos = null, cd = { expr: 'stare', look: 0, lookY: -.05, armL: [14, 20], armR: [14, 20], blink: bl(3), lit: 1, shade: '#a8b8d8', rim: { color: '#9ab4ff', a: .5 }, sweat: 1, brow: 0 };
  let fall = 0, copyRod = t > tb - .1 && t < T(67) - .15;
  if (t > tb - .1 && t < T(79) - .3) {
    cpos = walkTo(t, T(31) - .1, T(35) + .3, POR, CIN); cd.bob = bob(t, T(31) - .1, T(35) + .3, 7);
    if (t > T(55)) { cd.expr = 'focused'; cd.brow = 1; }
    if (fighting) { cd.expr = 'angry'; cd.lean = -9 * Math.sin(t * 11 + .7); cpos = cpos.clone().lerp(MB, .18).add(V(.05 * Math.sin(t * 12 + 2), 0, .04 * Math.sin(t * 10))); }
    if (t > TF()) { fall = S(lin(t, TF(), TF() + .3)); cd.expr = 'surprised'; cd.lean = 0; }
    if (t > TF() + .3) { cd.expr = 'neutral'; cd.blink = 1; }
  } else if (t >= T(79) - .3) {
    cpos = DOORW; cd.expr = 'stare'; cd.tilt = 7; cd.blink = 0; cd.rim = { color: '#ffd090', a: .7 }; cd.shade = '#b0b4d0';
  }
  if (cpos) {
    if (copyRod) cd.noArmR = true;
    copy.show(); copy.place(cpos.x, fall ? .2 * fall : 0, cpos.z, cam, tint);
    if (fall) { copy.mesh.rotation.y *= 1 - fall; copy.mesh.rotation.z = -fall * Math.PI / 2; copy.caster.rotation.copy(copy.mesh.rotation); copy.shadow.visible = false; }
    else copy.mesh.rotation.z = 0;
    copy.draw(cd); copy.castFrom(V(BD.x, 2.4, -4.75));
    if (copyRod) {
      const sh = copy.shoulder(1), toMan = V(mp.x - cpos.x, 0, mp.z - cpos.z).normalize();
      let grip = sh.clone().add(V(0, -.42, 0)).add(toMan.clone().multiplyScalar(.18)), aim = grip.clone().add(toMan.clone().multiplyScalar(.45)).add(V(0, -.55, 0));
      if (t > T(36) - .3 && t < T(47)) { grip = sh.clone().add(V(0, -.25, 0)).add(toMan.clone().multiplyScalar(.22)); aim = grip.clone().add(V(0, .8, 0)).add(toMan.clone().multiplyScalar(.25)); }
      if (t > T(55) + .1) { grip = sh.clone().add(V(0, -.12, 0)).add(toMan.clone().multiplyScalar(.3)); aim = manHead; }
      if (fighting) { grip = cpos.clone().lerp(mpos, .45).setY(1.05 + .12 * Math.sin(t * 9)); aim = grip.clone().add(V(.5 * Math.sin(t * 7), .5 * Math.sin(t * 5.3 + 1), .4)); }
      const tip = setRod(t, grip, aim);
      dyn.carm.set(1, grip, { sag: .05, tint });
      if (t > T(61) - .05) {        // his hand grabs the shaft
        const midR = grip.clone().lerp(tip, .45), side = man.shoulder(-1).distanceTo(midR) < man.shoulder(1).distanceTo(midR) ? -1 : 1;
        if (side === 1 && holdPhone) {} else { (side === 1 ? dyn.arm : dyn.armL).set(side, midR, { sag: .05, tint }); }
        if (side === -1) md.noArmL = true; else md.noArmR = true; man.draw(md);
      }
    }
  }
  if (holdRod) {
    const sh = man.shoulder(-1);
    let grip = sh.clone().add(V(0, -.45, 0)), aim = grip.clone().add(V(-.15, -.45, .45));
    if (t > T(70) && t < T(78) + .35) aim = grip.clone().add(V(0, -.3, -.6));
    if (t > T(109) - .3 && t < T(116)) aim = grip.clone().add(V(-.2, -.1, .6));
    setRod(t, grip, aim, t < T(70) ? 1 : .9);
    dyn.armL.set(-1, grip, { sag: .05, tint });
  }
  // close-ups of the rod: the camera's aim slides onto the tip
  for (const [a, b] of [[T(36) - .35, T(47) - .2], [T(109) - .35, T(116) - .15]]) {
    if (t > a && t < b && dyn.rod.visible) {
      const k = S(Math.min(lin(t, a, a + .4), lin(t, b, b - .3))), tip = t < T(60) ? dyn.rodGlow.position.clone().lerp(cast.copy.toWorld(0, 260), .5) : dyn.rodGlow.position.clone();
      const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
      const cur = cam.position.clone().add(fwd.multiplyScalar(cam.position.distanceTo(tip)));
      cam.lookAt(cur.lerp(tip.add(V(0, .05, 0)), k)); cam.updateMatrixWorld();
    }
  }
  // ---- the look of the frame
  let look;
  const phoneShot = holdPhone && ((t > T(9) + .3 && t < T(16)) || (t > T(47) && t < T(55)) || (t > T(91) + .2 && t < T(100)) || (t > T(105) && t < T(109)));
  if (phoneShot) look = focusOn(cam, dyn.phone.position, 5, .1);
  else if (t > T(79) && t < T(86)) look = focusOn(cam, DOORW.clone().setY(1.5), 3, .6);
  else if (t > T(36) - .1 && t < T(47) || t > T(109) && t < T(116)) look = focusOn(cam, dyn.rodGlow.position, 4, .15);
  else look = focusOn(cam, V(mp.x, 1.45, mp.z), 3, .8);
  Object.assign(look, { sat: 1.06, lift: [.08, .07, .13], bloom: .95, vignette: .42 });
  look.tint = [1, 1, 1];
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = t >= tb && t < tb + 2 / FPS ? .45 : 0;
  look.captions = false;
  return look;
}

// ---------------------------------------------------------------- OVERLAY: stamps, captions, the standard engagement overlays
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const stamp = (text, col, a = 1, y = .15) => {
    g.save(); g.globalAlpha = a; g.font = `900 ${68 * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12 * s; g.strokeStyle = '#1a1020'; g.strokeText(text, Wd / 2, H * y); g.fillStyle = col; g.fillText(text, Wd / 2, H * y); g.restore();
  };
  if (t > T(12) && t < T(21)) stamp('YOU CHOSE: PHONE', '#5aa8ff', Math.min(1, (t - T(12)) * 5, (T(21) - t) * 5));
  // the first seconds: point new viewers at PART 1 (the related-video link under the video)
  if (t < 3.4) {
    const a = Math.min(1, t * 6, (3.4 - t) * 4), yb = H * .835 + 10 * s * Math.sin(t * 9);
    g.save(); g.globalAlpha = a; g.font = `900 ${54 * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const txt = 'WATCH PART 1 FIRST', tw = g.measureText(txt).width + 70 * s;
    g.fillStyle = '#ff2e4d'; g.beginPath(); g.roundRect(Wd / 2 - tw / 2, yb - 46 * s, tw, 92 * s, 46 * s); g.fill();
    g.fillStyle = '#fff'; g.fillText(txt, Wd / 2, yb + 3 * s);
    g.beginPath(); g.moveTo(Wd / 2 - 34 * s, yb + 62 * s); g.lineTo(Wd / 2 + 34 * s, yb + 62 * s); g.lineTo(Wd / 2, yb + 104 * s); g.closePath(); g.fill(); g.restore();
  }
  drawBadge(g, Wd, H, 'WHAT IF #4 · PART 2');
  drawCta(g, t, TE(85) + .05, Wd, H, 'Follow, Part 3 is your choice');
  const hiM = t > T(105) && t < T(108) + .3 ? 1 : t > T(118) && t < T(119) ? 1 : 0, hiC = t > T(109) + .2 && t < T(116) ? 1 : t > T(120) && t < TE(120) + .3 ? 1 : 0;
  drawPoll(g, t, T(100), T(121) - .1, Wd, H, 'What should I do?', { a: 'MEET', b: 'CHECK', icons: ['phone', 'rod'], colors: ['#3a7bd5', '#2a9a7a'], hi: [hiM, hiC], arrow: t > T(116) });
  drawPart2(g, t, T(121), Wd, H, { text: 'PART 3 = YOUR CHOICE', sub: 'FOLLOW', y: .19 });
  drawCaption(g, groups, t, Wd, H);
}

// shared with PART 3 (stories/yarin3): the same house, yard, rain, rod and phone, built into this module's dyn / sets
export { buildHouse, buildYard, buildRain, rainAt, buildRod, setRod, phone, drawChat, MSG, dyn as y2dyn, sets as y2sets, BD, LAMP, WIN, nightWindowTex, screenCard, keySpot, pointKey, shadows, cv, tx, box, cyl, HDR };
