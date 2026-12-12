// Düşünce (What if you could hear everyone's thoughts?) — an English "what if" short in the egg-head style, a LOOP:
// the voice ends on "So", and the last frame (his face, close up, in the cabin at night) IS the first frame, so the
// replay reads "So… what if you woke up one morning…" with no visible seam. No hard cuts (whips and glides), no button.
// Sets: BEDROOM (x 0, morning / night), KITCHEN (x 100), CLASSROOM (x 200), STREET (x 300, a crowd), CABIN (x 400, inside,
//       a window with a real hole onto the dark forest) and FOREST (x 420, the path, the cabin from outside).
// Thoughts are drawn bubbles (sprites on the card layer) that pop over heads, through walls, in the crowd.
import * as THREE from 'three';
import { woodTex, tileTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D, holedWall } from '/engine/src/vista.js';
import { Toon, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';

export const NAME = 'dusunce';
export const FPS = 30;
export let DUR = 52;   // recomputed in setup(): ends right after the last word ("So"), for the loop
export const CUES = [];

const S = smoother;
const ramp = (t, a, b) => S(Math.max(0, Math.min(1, (t - a) / (b - a))));
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const hash = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
let groups;
let cast = {}, dyn = {};

function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (/Box|Cylinder|Extrude|Lathe|Torus|Sphere|Shape|Cone/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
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
const plane = (w, h, m, x, y, z, ry, g) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); return p; };
function screenCard(w, h, pw, draw, { gain = 1.1, layer = 0 } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.layers.set(layer); mesh.userData.noShadow = true;
  let key = null;
  mesh.paint = (k, ...a) => { if (k === key) return; key = k; draw(g, c.width, c.height, ...a); t.needsUpdate = true; };
  return mesh;
}
const room = (g, cx, w, d, h, wallM, floorM, ceilM) => {     // back wall at z -d/2, side walls, floor, ceiling
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorM); f.rotation.x = -Math.PI / 2; f.position.set(cx, 0, 0); g.add(f);
  plane(w, h, wallM(w, h), cx, h / 2, -d / 2, 0, g);
  plane(d, h, wallM(d, h), cx - w / 2, h / 2, 0, Math.PI / 2, g);
  plane(d, h, wallM(d, h), cx + w / 2, h / 2, 0, -Math.PI / 2, g);
  const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilM); c.rotation.x = Math.PI / 2; c.position.set(cx, h, 0); g.add(c);
};
function stripeTex(a, b, rep = [1, 1]) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 26, 256); return tx(c, rep); }
function skyTex(kind) {                       // a window view: morning / night / day (cabin)
  const [c, g] = cv(256, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256);
  if (kind === 'morning') { gr.addColorStop(0, D('#8ac4f0')); gr.addColorStop(1, D('#ffe0b0')); }
  else { gr.addColorStop(0, D('#0a1030')); gr.addColorStop(1, D('#1a2450')); }
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  if (kind === 'morning') { g.fillStyle = D('#fff4d0'); g.beginPath(); g.arc(70, 190, 30, 0, 6.29); g.fill(); g.fillStyle = D('#6aa070'); for (let x = -20; x < 280; x += 50) { g.beginPath(); g.arc(x, 250, 40, 0, 6.29); g.fill(); } g.fillStyle = D('#c8a8a0'); g.fillRect(150, 150, 60, 110); }
  else { g.fillStyle = '#ffffff'; const R = rng(3); for (let k = 0; k < 40; k++) g.fillRect(R() * 256, R() * 180, 2, 2); g.fillStyle = D('#e8ecf8'); g.beginPath(); g.arc(190, 60, 18, 0, 6.29); g.fill(); g.fillStyle = D('#202a50'); g.fillRect(0, 200, 256, 56); for (let x = 0; x < 256; x += 40) g.fillRect(x + 8, 150 + (x % 3) * 12, 22, 60); }
  return tx(c);
}
function windowOn(g, x, y, z, ry, w, h, tex) {   // a painted window: frame, sill, a view
  const v = plane(w, h, new THREE.MeshBasicMaterial({ map: tex }), x, y, z, ry, g); v.userData.noShadow = true;
  const fr = flat('#f4f0e8'), s = Math.sin(ry), c = Math.cos(ry), off = .02;
  const bar = (bw, bh, dx, dy) => { const b = box(bw, bh, .05, fr, x + c * dx + s * off, y + dy, z - s * dx + c * off, g); b.rotation.y = ry; };
  bar(w + .1, .06, 0, h / 2); bar(w + .1, .06, 0, -h / 2); bar(.06, h, -w / 2, 0); bar(.06, h, w / 2, 0); bar(.04, h, 0, 0); bar(w, .04, 0, 0);
  return v;
}

// ---------------------------------------------------------------- THOUGHT BUBBLES (sprites, drawn once)
function drawBubble(g, w, h, text, { tint = '#ffffff', ink = '#2a1a2c', red = false } = {}) {
  g.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h * .4, rx = w * .44, ry = h * .32;
  g.fillStyle = red ? '#ff3a30' : tint; g.strokeStyle = ink; g.lineWidth = 9; g.lineJoin = 'round';
  g.beginPath();                                                   // a cloud: bumps around an ellipse
  const n = 11;
  for (let k = 0; k <= n; k++) { const a = k / n * 6.283, a2 = (k + .5) / n * 6.283; const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry, mx = cx + Math.cos(a2) * rx * 1.18, my = cy + Math.sin(a2) * ry * 1.25;
    if (!k) g.moveTo(x, y); else g.quadraticCurveTo(cx + Math.cos(a - .5 / n * 6.283) * rx * 1.18, cy + Math.sin(a - .5 / n * 6.283) * ry * 1.25, x, y); }
  g.closePath(); g.fill(); g.stroke();
  for (const [x, y, r] of [[w * .3, h * .82, 16], [w * .22, h * .93, 10]]) { g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); g.stroke(); }
  g.fillStyle = red ? '#ffffff' : ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = text.split('\n'); let fs = lines.length > 2 ? 46 : lines.length > 1 ? 54 : 64;
  g.font = `900 ${fs}px "Arial Black", "DejaVu Sans", sans-serif`;
  while (Math.max(...lines.map(l => g.measureText(l).width)) > rx * 1.75 && fs > 24) { fs -= 2; g.font = `900 ${fs}px "Arial Black", "DejaVu Sans", sans-serif`; }
  lines.forEach((l, i) => g.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * fs * 1.1));
}
class Bubble {
  constructor(scene, text, opt = {}) {
    const [c, g] = cv(512, 384); this.c = c; this.g = g; this.opt = opt; this.text = null;
    this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, alphaTest: .05, depthWrite: true, fog: false }));
    this.sp.layers.set(1); this.sp.visible = false; scene.add(this.sp); this.setText(text);
  }
  setText(s) { if (s === this.text) return; this.text = s; drawBubble(this.g, 512, 384, s, this.opt); this.tex.needsUpdate = true; }
}

// ---------------------------------------------------------------- SETS
const BX = 0, KX = 100, SX = 200, TX = 300, CX = 400, FX = 420;
const BED = V(-1.25, 0, -1.05);                 // where he sits up in bed (the card's feet sink into the mattress)
const MOM = V(KX + .35, 0, -1.05), MK = V(KX - .55, 0, .55);
const MS = V(SX, -.32, .25), FR = V(SX + .85, -.32, .25), K2 = V(SX - .85, -.32, .25), K3 = V(SX - .4, -.32, 1.45), K4 = V(SX + .5, -.32, 1.45), TEA = V(SX + 1.25, 0, -1.55);
const MC = V(CX - .4, 0, .85);                  // him in the cabin (the loop close-up)
const WIN = V(CX + .45, 1.55, -1.5);            // the cabin window (centre)

function buildBedroom(scene) {
  const g = new THREE.Group(); scene.add(g);
  room(g, BX, 4.2, 4.2, 2.7, (w, h) => painted(stripeTex('#c8d8e8', '#b8cce0', [w / 1.2, 1])), painted(woodTex({ base: '#a87a50', plank: 64, rep: [3, 3] })), flat('#f0ece4'));
  dyn.bWinM = windowOn(g, BX + .7, 1.55, -2.09, 0, 1.1, 1.0, skyTex('morning'));
  dyn.bSkyM = skyTex('morning'); dyn.bSkyN = skyTex('night');
  // the bed against the left wall: frame, mattress, a pillow, the blanket over his legs
  box(1.15, .35, 2.1, flat('#6a4a3a'), BED.x, .175, -1.05 + .55, g); box(1.15, .9, .08, flat('#6a4a3a'), BED.x, .45, -2.06, g);
  box(1.08, .18, 2.0, flat('#f0ecf4'), BED.x, .44, -.5, g);
  box(.7, .14, .35, flat('#ffffff'), BED.x, .6, -1.75, g);
  box(1.12, .14, 1.35, flat('#5a8ad0'), BED.x, .6, -.2, g);
  box(.45, .5, .4, flat('#8a6a4a'), BED.x + .85, .25, -1.8, g);
  dyn.clockB = screenCard(.2, .1, 200, (c, w, h, s) => { c.fillStyle = '#101010'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff3020'; c.font = '700 64px "DejaVu Sans Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, w / 2, h / 2 + 3); }, { gain: 1.4 });
  dyn.clockB.position.set(BED.x + .85, .56, -1.59); g.add(dyn.clockB); box(.22, .12, .1, flat('#2a2a2a'), BED.x + .85, .56, -1.65, g);
  box(.9, 1.9, .5, flat('#c8a880'), BX + 1.6, .95, -1.6, g);                   // a wardrobe
  const L = new THREE.Group(); scene.add(L);
  dyn.bSun = pointKey('#ffe8c0', 10, [BX + .7, 2.2, -1.2], { far: 10 }); L.add(dyn.bSun);
  dyn.bFill = new THREE.PointLight('#c8d8ff', 3, 8, 1); dyn.bFill.position.set(BX + .5, 2.2, 1.5); L.add(dyn.bFill);
  dyn.bed = { g, L }; shadows(g);
}
function buildKitchen(scene) {
  const g = new THREE.Group(); scene.add(g);
  room(g, KX, 4.4, 4.2, 2.7, (w, h) => painted(stripeTex('#f0e0b8', '#e8d4a8', [w / 1.4, 1])), painted(tileTex({ a: '#d86a4a', b: '#f4ecdc', ink: '#5a3a2a', rep: [8, 8] })), flat('#f4f0e8'));
  plane(4.4, .9, painted(tileTex({ a: '#4a9ad0', b: '#f2f2f0', rep: [12, 2.5] })), KX, 1.35, -2.09, 0, g);
  windowOn(g, KX - 1.1, 1.65, -2.08, 0, .9, .8, skyTex('morning'));
  box(3.2, .9, .6, flat('#7aa07a'), KX + .2, .45, -1.8, g); box(3.3, .05, .65, flat('#e8e4dc'), KX + .2, .925, -1.8, g);
  box(.8, 1.9, .7, flat('#e8ecf0'), KX + 1.7, .95, -1.7, g);
  box(1.2, .05, .8, flat('#b08a5a'), KX - .2, .75, .0, g); for (const [x, z] of [[-.7, -.3], [.3, -.3], [-.7, .3], [.3, .3]]) cyl(.03, .03, .73, flat('#8a6a4a'), KX + x, .365, z, g, 8);
  cyl(.05, .05, .1, flat('#ffffff'), KX - .1, .83, .1, g, 16); cyl(.05, .05, .1, flat('#ffffff'), KX - .4, .83, -.1, g, 16);
  // the bills on the table
  const bills = screenCard(.3, .2, 300, (c, w, h) => { c.fillStyle = '#f4f0e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#c82a2a'; c.font = '900 40px Arial'; c.fillText('PAST DUE', 20, 60); c.fillStyle = '#555'; for (let k = 0; k < 5; k++) c.fillRect(20, 90 + k * 20, 200 + (k % 2) * 40, 8); }, { gain: 1.0 });
  bills.paint('0'); bills.rotation.x = -Math.PI / 2; bills.rotation.z = .3; bills.position.set(KX + .15, .78, .1); g.add(bills);
  const L = new THREE.Group(); scene.add(L);
  dyn.kL = pointKey('#fff0d0', 9, [KX, 2.4, .6], { far: 10 }); L.add(dyn.kL);
  dyn.kitchen = { g, L }; shadows(g);
}
function buildClass(scene) {
  const g = new THREE.Group(); scene.add(g);
  room(g, SX, 5.6, 5.2, 3, (w, h) => painted(stripeTex('#e8e0c0', '#ddd4b0', [w / 1.6, 1])), painted(woodTex({ base: '#b08a5a', plank: 48, rep: [4, 4] })), flat('#f0ece4'));
  const board = screenCard(3.0, 1.1, 900, (c, w, h) => { c.fillStyle = D('#2a5a44'); c.fillRect(0, 0, w, h); c.strokeStyle = D('#8a6a4a'); c.lineWidth = 20; c.strokeRect(0, 0, w, h);
    c.fillStyle = '#e8f0e8'; c.font = '700 84px "Comic Sans MS", "DejaVu Sans", sans-serif'; c.fillText('MATH TEST', 60, 120); c.font = '600 52px "DejaVu Sans", sans-serif'; c.fillText('No talking.', 60, 220); c.fillText('x² + 3x = 10', 520, 220); }, { gain: 1.0 });
  board.paint('0'); board.position.set(SX + .4, 1.6, -2.57); g.add(board);
  box(.7, .9, .2, flat('#ffffff'), SX - 2.2, 1.7, -2.56, g).material = new THREE.MeshBasicMaterial({ color: HDR(1.1, 1.1, 1.05) });  // a window glow
  for (const [x, z] of [[MS.x, MS.z], [FR.x, FR.z], [K2.x, K2.z], [K3.x, K3.z], [K4.x, K4.z]]) { box(.7, .05, .5, flat('#c8a070'), x, .72, z - .42, g); for (const sx of [-.3, .3]) box(.04, .7, .04, flat('#6a6a72'), x + sx, .35, z - .42, g); box(.7, .4, .03, flat('#b89060'), x, .5, z - .66, g); }
  box(1.2, .8, .6, flat('#8a5a3a'), SX + 1.6, .4, -1.9, g);                           // the teacher's desk
  dyn.test = screenCard(.3, .4, 360, drawTest, { gain: 1.0 }); dyn.test.rotation.x = -Math.PI / 2; dyn.test.position.set(MS.x - .05, .748, MS.z - .45); g.add(dyn.test);
  const L = new THREE.Group(); scene.add(L);
  dyn.sL = pointKey('#fff4e0', 11, [SX, 2.8, .2], { far: 12 }); L.add(dyn.sL);
  dyn.cls = { g, L }; shadows(g);
}
function drawTest(c, w, h, k) {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.font = '700 30px Arial'; c.fillText('TEST', 20, 40);
  for (let i = 0; i < 4; i++) { const y = 90 + i * 100; c.font = '600 22px Arial'; c.fillText(`${i + 1}.`, 20, y); c.fillStyle = '#888'; c.fillRect(54, y - 14, 220, 8);
    for (let j = 0; j < 4; j++) { c.strokeStyle = '#555'; c.lineWidth = 2; c.beginPath(); c.arc(70 + j * 60, y + 30, 12, 0, 6.29); c.stroke(); c.fillStyle = '#222'; c.font = '600 16px Arial'; c.fillText('ABCD'[j], 64 + j * 60, y + 36); }
    if (k > i) { const ans = [1, 0, 3, 2][i]; c.fillStyle = '#1a3ad0'; c.beginPath(); c.arc(70 + ans * 60, y + 30, 11, 0, 6.29); c.fill(); }
    c.fillStyle = '#222'; }
}
function folk(g, w, h, [cloth, hair]) {
  const x = w / 2, s = h * .96, y = h - 4, hw = s * .3, hh = hw * .93, hy = y - s + hh * .55;
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = D('#2a1a2c'); const lw = 3;
  const by0 = hy + hh * .45, by1 = y - s * .3;
  g.lineWidth = lw * 2.2; g.beginPath(); g.moveTo(x - s * .05, by1); g.lineTo(x - s * .06, y); g.moveTo(x + s * .05, by1); g.lineTo(x + s * .06, y); g.stroke();
  g.beginPath(); g.moveTo(x - s * .12, by0 + s * .05); g.lineTo(x - s * .17, by1); g.moveTo(x + s * .12, by0 + s * .05); g.lineTo(x + s * .17, by1); g.stroke();
  g.fillStyle = D(cloth); g.lineWidth = lw; g.beginPath(); g.roundRect(x - s * .13, by0, s * .26, by1 - by0, s * .05); g.fill(); g.stroke();
  g.fillStyle = D('#f0f0f8'); g.lineWidth = lw * 1.2; g.beginPath(); g.ellipse(x, hy, hw / 2, hh / 2, 0, 0, 6.29); g.fill(); g.stroke();
  g.fillStyle = D(hair); g.beginPath(); g.ellipse(x, hy - hh * .3, hw * .5, hh * .24, 0, Math.PI, 0); g.fill();
  g.fillStyle = D('#1a1020'); for (const sg of [-1, 1]) { g.beginPath(); g.ellipse(x + sg * hw * .14, hy - hw * .02, hw * .065, hw * .08, 0, 0, 6.29); g.fill(); }
  g.strokeStyle = D('#2a1a2c'); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - hw * .07, hy + hw * .2); g.lineTo(x + hw * .07, hy + hw * .2); g.stroke();
}
function facadeTex(base, seed) {
  const [c, g] = cv(512, 1024), R = rng(seed); g.fillStyle = D(base); g.fillRect(0, 0, 512, 1024);
  for (let y = 40; y < 900; y += 110) for (let x = 30; x < 500; x += 120) { g.fillStyle = R() < .3 ? D('#ffe0a0') : D('#3a4a6a'); g.fillRect(x, y, 70, 70); g.strokeStyle = D(shade(base, .6)); g.lineWidth = 6; g.strokeRect(x, y, 70, 70); }
  g.fillStyle = D(shade(base, .7)); g.fillRect(0, 920, 512, 104); g.fillStyle = D('#ffd890'); g.fillRect(60, 940, 160, 80); g.fillRect(300, 940, 160, 80);
  return tx(c);
}
const CROWD = [['#d85a4a', '#2a1a10'], ['#4a7ad8', '#e8c070'], ['#5aa86a', '#1a1a1a'], ['#e8a040', '#6a3a20'], ['#9a5ac8', '#2a2a2a'], ['#3ab0b0', '#c84a2a'], ['#c8c8c8', '#4a3a2a'], ['#e86a9a', '#1a1a1a']];
function buildStreet(scene) {
  const g = new THREE.Group(); scene.add(g);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(14, 40), flat('#5a5a66')); gr.rotation.x = -Math.PI / 2; gr.position.set(TX, 0, -8); g.add(gr);
  for (const s of [-1, 1]) { box(2.2, .12, 40, flat('#a8a4a0'), TX + s * 3.6, .06, -8, g);
    for (let k = 0; k < 6; k++) { const z = 4 - k * 6, h = 9 + hash(k, s + 3) * 8; const b = box(3, h, 5.8, painted(facadeTex(['#c87a5a', '#8aa0c8', '#d8b87a', '#a07ab0'][(k + (s > 0 ? 2 : 0)) % 4], k * 7 + s)), TX + s * 6.2, h / 2, z, g); } }
  // the far crowd: flat cut-outs
  const R = rng(9); dyn.crowd = [];
  for (let k = 0; k < 60; k++) {
    const [c, cg] = cv(128, 288); folk(cg, 128, 288, CROWD[k % CROWD.length]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.55, 1.24), new THREE.MeshBasicMaterial({ map: tx(c), transparent: true, alphaTest: .1 }));
    const x = TX + (R() - .5) * 7.5, z = -3 - R() * 16; m.position.set(x, .62 * (1 + R() * .15), z); m.layers.set(1); g.add(m); dyn.crowd.push(m);
  }
  const L = new THREE.Group(); scene.add(L);
  dyn.tSun = new THREE.DirectionalLight('#fff0d8', 2.2); dyn.tSun.position.set(TX + 6, 14, 8); dyn.tSun.target.position.set(TX, 0, -4); L.add(dyn.tSun, dyn.tSun.target);
  dyn.street = { g, L }; shadows(g);
}
function buildCabin(scene) {
  const g = new THREE.Group(); scene.add(g);
  const wood = (w, h) => painted(woodTex({ base: '#8a5a3a', plank: 80, rep: [w / 2, h / 2] }));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), painted(woodTex({ base: '#6a4a30', plank: 64, rep: [2, 2] }))); f.rotation.x = -Math.PI / 2; f.position.set(CX, 0, 0); g.add(f);
  const bw = holedWall(3.4, 2.6, [WIN.x - CX - .42, WIN.y - .4, WIN.x - CX + .42, WIN.y + .4], painted(woodTex({ base: '#8a5a3a', plank: 80, rep: [.5, .5] })));
  bw.position.set(CX, 0, -1.7); g.add(bw);
  plane(3.4, 2.6, wood(3.4, 2.6), CX - 1.7, 1.3, 0, Math.PI / 2, g); plane(3.4, 2.6, wood(3.4, 2.6), CX + 1.7, 1.3, 0, -Math.PI / 2, g);
  plane(3.4, 2.6, wood(3.4, 2.6), CX, 1.3, 1.7, Math.PI, g);
  { const c = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), flat('#5a3a24')); c.rotation.x = Math.PI / 2; c.position.set(CX, 2.6, 0); g.add(c); }
  // the window frame (the opening is real) and a dark glass
  const fr = flat('#3a2418');
  for (const [w, h, dx, dy] of [[.94, .07, 0, .43], [.94, .07, 0, -.43], [.07, .86, -.44, 0], [.07, .86, .44, 0]]) box(w, h, .1, fr, WIN.x + dx, WIN.y + dy, -1.7, g);
  { const gl = new THREE.Mesh(new THREE.PlaneGeometry(.84, .8), new THREE.MeshBasicMaterial({ color: '#8ab0d0', transparent: true, opacity: .07, depthWrite: false })); gl.position.set(WIN.x, WIN.y, -1.69); gl.layers.set(1); g.add(gl); }
  // a bed, a table with an oil lamp, a rug
  box(.95, .4, 1.9, flat('#6a4430'), CX - 1.15, .2, -.6, g); box(.9, .14, 1.8, flat('#c8b89a'), CX - 1.15, .45, -.6, g); box(.95, .1, 1.0, flat('#8a2a2a'), CX - 1.15, .55, -.2, g);
  box(.7, .05, .5, flat('#7a5030'), CX + 1.2, .75, .6, g); for (const [x, z] of [[-.3, -.2], [.3, -.2], [-.3, .2], [.3, .2]]) box(.05, .73, .05, flat('#5a3a24'), CX + 1.2 + x, .365, .6 + z, g);
  cyl(.06, .08, .06, flat('#8a6a2a'), CX + 1.2, .8, .6, g, 16);
  dyn.lampGlass = cyl(.05, .05, .14, new THREE.MeshBasicMaterial({ color: HDR(2.4, 1.6, .7) }), CX + 1.2, .9, .6, g, 16); dyn.lampGlass.userData.noShadow = true;
  dyn.lampGlow = glow(scene, [CX + 1.2, .92, .6], '#ffb060', .8, .7);
  { const rug = new THREE.Mesh(new THREE.CircleGeometry(.8, 32), flat('#7a3a3a')); rug.rotation.x = -Math.PI / 2; rug.position.set(CX + .1, .005, .2); g.add(rug); }
  // outside the window: dark trees, ground, a sky plane
  const og = new THREE.Group(); g.add(og);
  { const gr = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), flat('#1a2a1a')); gr.rotation.x = -Math.PI / 2; gr.position.set(CX, 0, -12); og.add(gr); }
  og.visible = false;                       // the 3D yard read as broken blocks through the small window: a drawn backdrop instead
  { const c = document.createElement('canvas'); c.width = 512; c.height = 400; const x2 = c.getContext('2d');
    x2.fillStyle = '#fff'; x2.fillRect(0, 0, 512, 400);
    const R2 = rng(9); x2.fillStyle = '#2a3a30';
    for (let k = 0; k < 22; k++) { const tx0 = R2() * 540 - 14, w = 40 + R2() * 50, top = 70 + R2() * 120; x2.beginPath(); x2.moveTo(tx0, top); x2.lineTo(tx0 + w / 2, 400); x2.lineTo(tx0 - w / 2, 400); x2.fill(); }
    x2.fillStyle = '#1c2a22'; x2.fillRect(0, 330, 512, 70);
    dyn.cabSky = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.03), new THREE.MeshBasicMaterial({ map: tx(c), color: '#101a34', fog: false }));
    dyn.cabSky.position.set(WIN.x, WIN.y + .1, -2.7); g.add(dyn.cabSky); }
  const R = rng(5);
  for (let k = 0; k < 26; k++) { const x = CX + (R() - .5) * 14, z = -6 - R() * 10, h = 3 + R() * 3; cyl(.08, .12, h * .4, flat('#2a1a14'), x, h * .2, z, og, 8);
    const c = new THREE.Mesh(new THREE.ConeGeometry(.9 + R() * .5, h, 10), flat('#1e3a26')); c.position.set(x, h * .4 + h / 2 - .2, z); og.add(c); }
  // whoever is outside: a dark head just above the sill, two faint eyes
  dyn.lurk = new THREE.Group(); g.add(dyn.lurk);
  { const hd = new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 14), flat('#06060a')); hd.scale.set(1, 1.15, 1); dyn.lurk.add(hd);
    dyn.lurkEyes = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), new THREE.MeshBasicMaterial({ color: HDR(2.2, 2.2, 2.0) })); e.position.set(s * .07, .03, .18); dyn.lurk.add(e); return e; }); }
  dyn.lurk.position.set(WIN.x + .12, WIN.y - .62, -2.15);
  const L = new THREE.Group(); scene.add(L);
  dyn.cLamp = pointKey('#ffb060', 6, [CX + 1.2, 1.05, .6], { far: 8, decay: 1.3 }); L.add(dyn.cLamp);
  dyn.cDay = new THREE.PointLight('#e8f0ff', 0, 8, 1); dyn.cDay.position.set(WIN.x, WIN.y, -1.2); L.add(dyn.cDay);
  dyn.cMoon = new THREE.PointLight('#8aa0e0', 2, 8, 1.2); dyn.cMoon.position.set(WIN.x, WIN.y + .2, -2.4); L.add(dyn.cMoon);
  dyn.cabin = { g, L }; shadows(g);
}
function buildForest(scene) {
  const g = new THREE.Group(); scene.add(g);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), flat('#4a7a3a')); gr.rotation.x = -Math.PI / 2; gr.position.set(FX, 0, -10); g.add(gr);
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 60), flat('#8a7050')); p.rotation.x = -Math.PI / 2; p.rotation.z = Math.PI / 2; p.position.set(FX, .01, 0); g.add(p); }
  // the cabin
  box(3.2, 2.4, 3.0, painted(woodTex({ base: '#7a4a2a', plank: 64, rep: [2, 2] })), FX, 1.2, -5, g);
  { const r = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.4, 4), flat('#3a2a22')); r.rotation.y = Math.PI / 4; r.position.set(FX, 3.1, -5); r.scale.set(1, 1, .9); g.add(r); }
  box(.6, 1.2, .05, flat('#4a2a1a'), FX - .6, .6, -3.48, g); box(.6, .5, .05, new THREE.MeshBasicMaterial({ color: HDR(1.2, .9, .5) }), FX + .7, 1.5, -3.48, g);
  const R = rng(13);
  for (let k = 0; k < 140; k++) { const a = R() * 6.28, d = 4 + R() * 30, x = FX + Math.cos(a) * d, z = -5 + Math.sin(a) * d; if (Math.abs(z) < 1.6 && Math.abs(x - FX) < 30) continue;
    const h = 3 + R() * 4; cyl(.1, .15, h * .4, flat('#5a3a24'), x, h * .2, z, g, 8);
    const c = new THREE.Mesh(new THREE.ConeGeometry(1 + R() * .6, h, 10), flat(R() < .5 ? '#2a6a3a' : '#3a7a40')); c.position.set(x, h * .4 + h / 2 - .2, z); g.add(c); }
  const L = new THREE.Group(); scene.add(L);
  dyn.fSun = new THREE.DirectionalLight('#fff0d0', 2.0); dyn.fSun.position.set(FX + 8, 16, 6); dyn.fSun.target.position.set(FX, 0, -4); dyn.fSun.castShadow = true;
  dyn.fSun.shadow.mapSize.set(2048, 2048); Object.assign(dyn.fSun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 }); L.add(dyn.fSun, dyn.fSun.target);
  dyn.forest = { g, L }; shadows(g);
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { hat: 'hair', hairColor: '#2a2026', cloth: '#4a9a6a', clothDark: '#2e6a48', height: 1.74 },
  mom: { hat: 'long', hatBack: true, hairColor: '#6a3a2a', cloth: '#c86a8a', clothDark: '#8a4a62', height: 1.66, earrings: true },
  friend: { hat: 'hair', hairColor: '#c8782a', cloth: '#e8b83a', clothDark: '#b08a20', height: 1.72 },
  kid2: { hat: 'long', hatBack: true, hairColor: '#1a1a1a', cloth: '#5a9ad8', clothDark: '#3a6aa0', height: 1.64 },
  kid3: { hat: 'hair', hairColor: '#4a3020', cloth: '#d85a5a', clothDark: '#a03a3a', glasses: true, height: 1.7 },
  kid4: { hat: 'hair', hairColor: '#e8d080', cloth: '#9a6ac8', clothDark: '#6a4a90', height: 1.7 },
  teacher: { hat: 'hair', hairColor: '#8a8a8a', cloth: '#6a6a9a', clothDark: '#4a4a70', glasses: true, height: 1.78 },
  p1: { hat: 'hair', hairColor: '#1a1a1a', cloth: '#3a4a6a', clothDark: '#2a3248', height: 1.8 },
  p2: { hat: 'long', hatBack: true, hairColor: '#c8a060', cloth: '#d87a4a', clothDark: '#a05030', height: 1.66 },
  p3: { hat: 'hair', hairColor: '#5a3a2a', cloth: '#5aa86a', clothDark: '#3a7a4a', glasses: true, height: 1.76 },
  p4: { hat: 'hood', hatBack: true, hatColor: '#3a3a44', cloth: '#3a3a44', clothDark: '#24242c', height: 1.74 },
};

// ---------------------------------------------------------------- WORDS (index into voice/words.json)
// 0 What 3 woke 6 morning 9 hear 10 everyone's 11 thoughts 12 and 14 couldn't 15 turn 17 off 18 At 19 first 21 amazing
// 22 You 26 friends 27 really 28 think 29 You 31 every 32 answer 35 test 36 So 39 problem 40 It 41 never 42 stops
// 43 Not 46 second 47 Your 48 mom 49 smiles 52 but 55 head 56 she's 57 worried 59 money 60 Your 61 best 62 friend
// 63 laughs 66 joke 67 but 69 thinking 71 wasn't 72 funny 73 Then 75 walk 76 outside 77 And 79 whole 80 city
// 82 screaming 85 head 86 Millions 88 voices 89 Hungry 90 Angry 91 Scared 92 You 94 sleep 95 You 97 think 98 You
// 103 anymore 104 So 106 run 107 Far 110 everyone 111 A 112 cabin 115 forest 116 No 117 people 119 miles 120 And
// 121 finally 122 silence 123 For 124 three 126 days 127 Then 130 fourth 131 night 132 you 133 hear 135 single
// 136 thought 137 Very 138 close 139 Right 140 outside 142 window 143 "I 144 know 145 he 146 can 147 hear 148 me
// 149 So
let T, TE;
const NOCAP = typeof location !== 'undefined' && /[?&]nocap=1/.test(location.search);
const THUMB = typeof location !== 'undefined' && /[?&]thumb=1/.test(location.search);

// ---------------------------------------------------------------- CAMERA
const CU = () => ({ pos: [MC.x + .1, 1.5, MC.z - 1.85], look: [MC.x, 1.47, MC.z], fov: 40, creep: 0, drift: 0 });   // the loop close-up
function cameraPath() {
  const keys = [
    { t: 0, ...CU() },
    // he wakes up: the bedroom, morning; the thoughts start coming through the walls
    { t: T(3) + .35, dur: .4, move: 'whip', pos: [BX + .75, 1.45, 1.6], look: [BED.x + .1, 1.0, BED.z], fov: 52, creep: .1, drift: .004 },
    { t: T(12), dur: 1.4, pos: [BX - .2, 1.3, .9], look: [BED.x, 1.15, BED.z], fov: 48, creep: .1, drift: .003 },
    // school: amazing; the friends; the test
    { t: T(18), dur: .4, move: 'whip', pos: [SX + .1, 1.45, -1.75], look: [SX + .2, .95, .5], fov: 56, creep: .1, drift: .004 },
    { t: T(29) + .1, dur: .8, pos: [SX - 1.35, 1.85, 1.35], look: [SX + .75, 1.25, -1.25], fov: 54, creep: .08, drift: .003 },
    { t: T(36), dur: .35, move: 'whip', pos: [SX + .05, 1.45, -1.65], look: [SX, 1.05, .3], fov: 50, creep: .12, drift: .003 },
    { t: T(43), dur: 1.0, pos: [SX + .05, 1.35, -1.35], look: [SX, 1.15, .25], fov: 44, creep: .1, drift: .002 },
    // the kitchen: mom smiles, worries about money
    { t: T(47), dur: .4, move: 'whip', pos: [KX + .5, 1.55, 2.4], look: [KX + .1, 1.25, -1.0], fov: 52, creep: .1, drift: .003 },
    { t: T(56), dur: .9, pos: [KX + .55, 1.62, .85], look: [MOM.x, 1.6, MOM.z], fov: 48, creep: .1, drift: .002 },
    // the best friend laughs
    { t: T(60), dur: .4, move: 'whip', pos: [SX + .55, 1.45, -2.0], look: [SX + .6, 1.2, .25], fov: 56, creep: .1, drift: .002 },
    // outside: the city screams
    { t: T(73), dur: .4, move: 'whip', pos: [TX + .3, 1.6, 6.8], look: [TX, 1.4, -2], fov: 52, creep: .1, drift: .004 },
    { t: T(80), dur: 1.4, pos: [TX + 2.2, 3.3, 5.6], look: [TX, 1.5, -1.5], fov: 60, creep: .06, drift: .003 },
    { t: T(87), dur: 1.0, pos: [TX + .25, 1.55, 3.3], look: [TX, 1.45, .7], fov: 50, creep: .1, drift: .002 },
    // night: can't sleep, can't think
    { t: T(92), dur: .4, move: 'whip', pos: [BX + .7, 1.4, 1.5], look: [BED.x + .1, 1.0, BED.z], fov: 52, creep: .1, drift: .003 },
    { t: T(98), dur: .7, pos: [BX - .4, 1.3, .55], look: [BED.x, 1.2, BED.z], fov: 46, creep: .1, drift: .002 },
    // he runs; the cabin in the forest; no people for miles
    { t: T(104), dur: .4, move: 'whip', pos: [FX + 1.5, 1.3, 5.0], look: [FX, 1.0, 0], fov: 54, creep: .06, drift: .003 },
    { t: T(111) + .1, dur: 1.0, pos: [FX + 5, 3.2, 8], look: [FX, 1.3, -5], fov: 54, creep: .05, drift: .003 },
    { t: T(119), dur: 2.0, pos: [FX + 7, 15, 15], look: [FX, 0, -5], fov: 60, creep: .04, drift: .002 },
    // inside: finally silence; three days pass at the window
    { t: T(120) + .3, dur: .45, move: 'whip', pos: [MC.x + .55, 1.5, MC.z + 1.75], look: [MC.x, 1.25, MC.z], fov: 50, creep: .06, drift: .002 },
    { t: T(123) + .2, dur: 1.0, pos: [CX + 1.2, 1.45, 1.3], look: [WIN.x - .2, 1.35, -1.6], fov: 58, creep: .05, drift: .002 },
    // the fourth night: he hears one thought; the window
    { t: T(127) + .3, dur: .9, pos: [CX + 1.05, 1.6, -.95], look: [MC.x, 1.35, MC.z], fov: 52, creep: .08, drift: .002 },
    { t: T(137), dur: 1.0, pos: [MC.x + .55, 1.62, MC.z + .5], look: [WIN.x, 1.45, -1.7], fov: 46, creep: .08, drift: .001 },
    { t: T(141), dur: 1.4, pos: [WIN.x - .1, 1.52, -.35], look: [WIN.x + .05, 1.42, -1.9], fov: 44, creep: .06, drift: .001 },
    // "So": back to his face, the first frame
    { t: T(149) + .32, dur: .4, move: 'whip', ...CU() },
  ];
  for (let i = 1; i < keys.length; i++) if (keys[i].t <= keys[i - 1].t) throw new Error('camera keys out of order at ' + i);
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(T(89), .35); cp.kick(T(90), .35); cp.kick(T(91), .35); cp.kick(T(132) + .1, .3);
  return cp;
}
const WHIPS = () => [T(3) - .05, T(18) - .4, T(36) - .35, T(47) - .4, T(60) - .4, T(73) - .4, T(92) - .4, T(104) - .4, T(120) - .15, T(149) - .08];

// the thoughts: [from, to, text, where, opts]
function thoughtList() {
  const L = [];
  const add = (t0, t1, text, pos, o = {}) => L.push({ t0, t1, text, pos: pos.clone ? pos : V(...pos), s: o.s || .55, red: o.red, live: o.live });
  // morning: through the walls
  const bw = [[BX - 1.8, 1.9, -1.6, 'ugh... Monday'], [BX + 1.2, 2.2, -1.9, 'where are\nmy keys?'], [BX - .3, 2.3, -1.9, "I'm so late"], [BX + 1.8, 1.6, -.6, 'coffee...'], [BX - 1.9, 1.3, .3, 'did I lock\nthe door?'], [BX + .2, 2.35, -.8, 'I hate\nthis job'], [BX + 1.5, 2.3, .6, 'is he\nawake?']];
  bw.forEach(([x, y, z, s], i) => add(T(9) + i * .22, T(18) - .4, s, [x, y, z], { s: .5 }));
  // school: friends, the answers, then everyone
  add(T(24), T(36), 'his hair\nlooks weird', [FR.x + .15, 1.95, FR.z - .2]);
  add(T(26) - .1, T(36), 'I copied his\nhomework lol', [K2.x - .1, 1.85, K2.z - .2]);
  add(T(30), T(36), '1-B  2-A\n3-D  4-C', [TEA.x - .15, 2.25, TEA.z], { s: .62 });
  const cl = ['so bored', 'lunch yet?', 'I hate math', 'she looked\nat me!', 'so hungry', 'what is x??', 'I want\nto go home', 'is he\ncheating?', 'my mom will\nkill me', '...', 'phone?', 'zzz', 'why me'];
  cl.forEach((s, i) => { const a = i / cl.length * 6.28; add(T(40) + i * .18, T(47) - .35, s, [SX + Math.cos(a) * (1.1 + (i % 3) * .3), 1.6 + (i % 4) * .28, .2 + Math.sin(a) * .9], { s: .45 }); });
  // the kitchen
  add(T(52), T(60) - .4, 'how do we\npay rent??', [MOM.x + .2, 2.15, MOM.z]);
  add(T(57), T(60) - .4, '$$$', [MOM.x - .45, 2.45, MOM.z + .1], { s: .38 });
  // the best friend
  add(T(67), T(73) - .4, 'not funny.\nat all.', [FR.x - .3, 1.85, FR.z - .3], { s: .45 });
  // the street: everyone, then the three big ones
  const st = ['late AGAIN', 'I hate\nmy boss', 'help', 'move!!', 'rent...', 'nobody\nlikes me', 'so tired', 'why me', 'idiot', 'is it\nraining?', 'I miss her', 'cancer?', 'run', 'hurry', 'my feet', 'stop\nstaring', 'money', 'lies', 'scared', 'alone'];
  st.forEach((s, i) => add(T(78) + i * .17, T(92) - .4, s, [TX + (hash(i, 1) - .5) * 6, 1.9 + hash(i, 2) * 1.6, -1 - hash(i, 3) * 9], { s: .55 + hash(i, 4) * .3 }));
  add(T(89), T(92) - .4, 'HUNGRY', [TX - .35, 2.05, 1.5], { s: .38, red: true });
  add(T(90), T(92) - .4, 'ANGRY', [TX + .4, 1.85, 1.45], { s: .38, red: true });
  add(T(91), T(92) - .4, 'SCARED', [TX + .05, 2.35, 1.3], { s: .38, red: true });
  // night: the neighbours never stop
  const nt = ['...', "can't sleep\neither", 'tomorrow...', 'what was\nthat noise?', 'I hate her', 'zzz', 'did I say\nsomething?', 'more\nmoney'];
  nt.forEach((s, i) => add(T(93) + i * .3, T(104) - .4, s, [BX - 1.9 + (i % 4) * 1.15, 1.7 + (i % 2) * .5, -1.9 + (i % 3) * .2], { s: .48 }));
  // the fourth night: one thought, outside the window
  add(T(137), DUR + 1, '...', [WIN.x + .05, WIN.y + .08, -2.05], { s: .4, live: true });
  return L;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  groups = groupWords(ctx.words);
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + .04) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#0a0e1c');
  scene.fog = new THREE.Fog('#c8d8ec', 40, 120);
  buildBedroom(scene); buildKitchen(scene); buildClass(scene); buildStreet(scene); buildCabin(scene); buildForest(scene);
  dyn.hemi = new THREE.HemisphereLight('#e8ecff', '#6a5a4a', 1.0); scene.add(dyn.hemi);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.thoughts = thoughtList().map(b => Object.assign(b, { bub: new Bubble(scene, b.text, { red: b.red }) }));
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['wake', -1], ['school', 18], ['problem', 36], ['mom', 47], ['friend', 60], ['city', 73], ['night', 92], ['run', 104], ['silence', 120], ['fourth', 127], ['end', 143]])
    cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIPS()) cue(w - .15, 'whoosh');
  cue(T(9), 'murmur', { dur: T(18) - T(9), g: .5 });
  cue(T(40), 'murmur', { dur: T(47) - T(40), g: .7 });
  cue(T(77), 'murmur', { dur: T(92) - T(77), g: 1.2 }); cue(T(80), 'rise', { dur: T(89) - T(80), g: .6 });
  for (const i of [89, 90, 91]) cue(T(i), 'boom', { g: .6 });
  cue(T(92), 'murmur', { dur: T(104) - T(92), g: .55 }); cue(T(92), 'ring', { dur: T(104) - T(92), g: .5 });
  cue(T(104), 'steps', { dur: T(111) - T(104) });
  cue(T(111), 'birds', { dur: T(120) - T(111) });
  cue(T(127), 'crickets', { dur: DUR - T(127) });
  cue(T(132) + .1, 'boom', { g: .5 }); cue(T(137), 'heart', { dur: DUR - T(137) });
  cue(T(143), 'whisper', { dur: TE(148) - T(143) + .2, g: 1 });
}

// ---------------------------------------------------------------- PER FRAME
const focusOn = (cam, p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
const walkTo = (t, t0, t1, a, b) => a.clone().lerp(b, S(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))));
const bob = (t, t0, t1, f = 11) => t > t0 && t < t1 ? -Math.abs(Math.sin(t * f)) * 10 : 0;
const near = (cam, x) => Math.abs(cam.position.x - x) < 30;
export function frame(t, ctx) {
  const { cam, env } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  for (const c of Object.values(cast)) c.hide();
  const cx = cam.position.x;
  const where = cx < 50 ? 'bed' : cx < 150 ? 'kit' : cx < 250 ? 'cls' : cx < 350 ? 'st' : cx < 410 ? 'cab' : 'for';
  const loopEnd = t < T(3) + .05 || t > T(149);                     // the cabin at night, as at the very end
  // ---- lights and world per set
  for (const [k, s] of Object.entries({ bed: dyn.bed, kit: dyn.kitchen, cls: dyn.cls, st: dyn.street, cab: dyn.cabin, for: dyn.forest })) s.L.visible = k === where;
  dyn.cabin.g.visible = where === 'cab'; dyn.forest.g.visible = where === 'for';   // the two sets are only 20 m apart: never let one show inside the other
  const night = where === 'bed' && t > T(91);
  dyn.bWinM.material.map = night ? dyn.bSkyN : dyn.bSkyM; dyn.bSun.intensity = night ? 0 : 10; dyn.bFill.color.set(night ? '#4a5aa0' : '#c8d8ff'); dyn.bFill.intensity = night ? 2.2 : 3;
  dyn.clockB.paint(night ? 'n' : 'm', night ? '3:12' : '7:00');
  // the cabin: day/night cycle for "three whole days", then the fourth night
  let day = 0;
  if (t > T(122) && t < T(127) + .2) day = Math.max(0, Math.sin((t - T(122) + .2) / (T(127) + .2 - T(122)) * Math.PI * 3)) ;
  if (t > T(120) && t < T(122)) day = .6;
  dyn.cDay.intensity = 6 * day; dyn.cLamp.intensity = 6 * (1 - day) * (1 + .06 * Math.sin(t * 17) * hash(Math.floor(t * 8))); dyn.cabSky.material.color.set('#101a34').lerp(new THREE.Color('#7aa8d8'), day);
  dyn.lampGlow.visible = where === 'cab' && day < .5; dyn.lampGlass.material.color.setRGB(2.4 * (1 - day) + .3, 1.6 * (1 - day) + .3, .7 * (1 - day) + .3);
  const lurkK = loopEnd ? 0 : ramp(t, T(141), T(143));
  dyn.lurk.visible = lurkK > .01; dyn.lurk.position.y = WIN.y - .75 + .18 * lurkK;
  for (const e of dyn.lurkEyes) e.visible = t > T(144);
  // hemisphere + fog per set
  const H = { bed: night ? ['#3a4a80', '#1a1a30', .55] : ['#fff4e0', '#8a7a6a', 1.0], kit: ['#fff4e0', '#8a7a6a', 1.0], cls: ['#fff8ec', '#8a7a6a', 1.0], st: ['#d8e4ff', '#8a8a7a', 1.1], cab: ['#' + new THREE.Color('#3a4a7a').lerp(new THREE.Color('#d8e4ff'), day).getHexString(), '#' + new THREE.Color('#1a1420').lerp(new THREE.Color('#6a5a4a'), day).getHexString(), lerpN(.45, .8, day)], for: ['#d8ecff', '#6a8a4a', 1.0] }[where];
  dyn.hemi.color.set(H[0]); dyn.hemi.groundColor.set(H[1]); dyn.hemi.intensity = H[2];
  ctx.scene.fog.color.set(where === 'for' ? '#c8dcec' : where === 'cab' ? '#0a1020' : '#c8d8ec'); ctx.scene.fog.near = where === 'cab' ? 4 : 30; ctx.scene.fog.far = where === 'cab' ? 18 : 120;
  ctx.scene.background.set(where === 'for' ? '#9ac4ec' : where === 'st' ? '#a8c8ec' : '#0a0e1c');
  dyn.test.paint('k' + Math.floor(lin(t, T(30), T(35)) * 4.99), Math.floor(lin(t, T(30), T(35)) * 4.99));
  // ---- him
  const man = cast.man;
  let mp = null, md = { expr: 'neutral', look: 0, lookY: 0, armL: [14, 20], armR: [14, 20], blink: bl(1), lit: 1, shade: '#d4d0ee', rim: { color: '#ffd8a0', a: .3 } };
  const holdHead = () => { md.armL = [158, 40]; md.armR = [158, 40]; };
  if (where === 'cab' && (loopEnd || t > T(120))) {
    mp = MC.clone(); md.shade = '#c8c4e8'; md.rim = { color: '#ffb060', a: .4 }; md.lit = 1;
    if (loopEnd) { md.expr = 'surprised'; md.blink = 0; md.look = .05; md.lookY = .05; md.brow = 1; md.sweat = 1; }
    else if (t < T(127)) { md.expr = 'smile'; md.blink = t < T(123) ? 1 : bl(1); md.look = .3; }
    else { md.expr = t > T(132) ? 'surprised' : 'neutral'; md.look = t > T(132) ? .15 : -.3; md.blink = t > T(132) ? 0 : md.blink; md.sweat = t > T(139) ? 1 : 0; md.brow = t > T(132) ? 1 : 0;
      if (t > T(137) - .3 && t < T(149)) md.back = true; }
  } else if (where === 'bed') {
    mp = V(BED.x, -.32, BED.z);
    if (!night) { const up = ramp(t, T(3) + .4, T(5)); mp.y = lerpN(-.62, -.32, up); md.expr = t < T(9) ? 'neutral' : t < T(12) ? 'surprised' : 'worried'; md.blink = t < T(4) ? 1 : md.blink; md.look = .25;
      if (t > T(12) + .2) holdHead(); }
    else { md.expr = t > T(95) ? 'worried' : 'neutral'; md.lid = .1; md.blink = 0; md.sweat = 1; md.look = .3; if (t > T(95)) holdHead(); md.look = t > T(98) ? .1 : .3; }
  } else if (where === 'cls') {
    mp = MS.clone();
    if (t < T(36)) { md.expr = t < T(29) ? 'smug' : 'proud'; md.look = t < T(29) ? .4 : -.2; md.lookY = t > T(29) ? .6 : 0; if (t > T(29) + .1 && t < T(36)) md.back = true; }
    else if (t < T(47)) { md.expr = 'worried'; md.sweat = t > T(43) ? 1 : 0; if (t > T(41)) holdHead(); }
    else { md.expr = 'worried'; md.look = .5; md.gazeX = .8; }
  } else if (where === 'kit') { mp = MK; md.back = true; }
  else if (where === 'st') { mp = walkTo(t, T(73), T(80), V(TX + .1, 0, 3.6), V(TX, 0, .7)); md.bob = bob(t, T(73), T(80)); md.expr = t < T(77) ? 'neutral' : 'worried'; if (t > T(82)) { holdHead(); md.expr = 'surprised'; md.sweat = 1; md.blink = 0; } }
  else if (where === 'for') { mp = walkTo(t, T(104), T(111), V(FX + 4.5, 0, .1), V(FX - 6, 0, .1)); md.bob = bob(t, T(104), T(111), 15); md.expr = 'worried'; md.look = -.8; md.armL = [50, 60]; md.armR = [40, 70]; md.lean = -6; if (t > T(111)) mp = V(FX - .3, 0, -3.1); }
  if (mp) { man.show(); man.place(mp.x, mp.y, mp.z, cam); man.draw(md); man.castFrom(V(mp.x + 1, 2.6, mp.z + 1)); }
  // ---- everyone else
  const put = (c, p, d) => { c.show(); c.place(p.x, p.y, p.z, cam); c.draw(Object.assign({ expr: 'neutral', look: 0, lookY: 0, armL: [14, 20], armR: [14, 20], lit: 1, shade: '#d4d0ee', rim: { color: '#ffd8a0', a: .25 } }, d)); c.castFrom(V(p.x, 2.8, p.z + 1)); };
  if (where === 'kit') put(cast.mom, MOM, { expr: t > T(52) ? 'smile' : 'smile', look: -.3, blink: bl(2), lid: .1 });
  if (where === 'cls') {
    const laughing = t > T(60) && t < T(73);
    put(cast.friend, FR, { expr: laughing ? (t < T(67) ? 'laugh' : 'neutral') : 'neutral', look: -.4, blink: bl(3), mouth: laughing && t < T(67) ? .4 + .3 * Math.abs(Math.sin(t * 14)) : 0 });
    put(cast.kid2, K2, { look: .3, blink: bl(4), expr: t > T(40) ? 'focused' : 'neutral' });
    put(cast.kid3, K3, { look: .1, blink: bl(5), expr: 'focused' }); put(cast.kid4, K4, { look: -.2, blink: bl(6) });
    put(cast.teacher, TEA, { look: -.4, blink: bl(7), expr: 'focused', armR: [40, 60] });
  }
  if (where === 'st') {
    const P = [[cast.p1, V(TX - 1.2, 0, -1.0), -.3], [cast.p2, V(TX + 1.3, 0, -.4), .4], [cast.p3, V(TX - 2.0, 0, -3.2), .2], [cast.p4, V(TX + 2.2, 0, -2.6), -.2]];
    P.forEach(([c, p, lk], i) => { const q = p.clone(); q.z += Math.sin(t * .7 + i) * .3; put(c, q, { look: lk, blink: bl(8 + i), expr: t > T(88) ? ['angry', 'worried', 'focused', 'angry'][i] : 'neutral', bob: bob(t, 0, 99, 9 + i) }); });
    dyn.crowd.forEach((m, i) => { m.position.z += Math.sin(t * .9 + i) * .002; m.lookAt(cam.position.x, m.position.y, cam.position.z); });
  }
  // ---- thoughts
  for (const b of dyn.thoughts) {
    const on = t > b.t0 && t < b.t1 && !loopEnd;
    b.bub.sp.visible = on;
    if (!on) continue;
    const k = Math.min(1, (t - b.t0) / .18), pop = k < 1 ? 1.15 * Math.sin(k * Math.PI / 2) : 1 + .03 * Math.sin((t - b.t0) * 3 + b.t0);
    b.bub.sp.position.copy(b.pos); b.bub.sp.position.y += .03 * Math.sin(t * 1.4 + b.t0 * 3);
    b.bub.sp.scale.set(b.s * 1.33 * pop, b.s * pop, 1);
    if (b.live) {                                                 // the last thought: rises, then is typed word by word
      b.bub.sp.position.y = b.pos.y - .3 * (1 - ramp(t, T(137), T(140)));
      const words = ['I', 'know', 'he', 'can', 'hear', 'me.']; let n = 0; for (let i = 0; i < 6; i++) if (t >= T(143 + i)) n = i + 1;
      b.bub.setText(n ? words.slice(0, n).join(' ').replace('I know he', 'I know he') : '...');
      if (n >= 3) b.bub.setText(words.slice(0, 2).join(' ') + '\n' + words.slice(2, n).join(' '));
    }
  }
  // ---- the look of the frame
  let look;
  if (where === 'cab') look = focusOn(cam, t > T(137) - .3 && !loopEnd ? V(WIN.x, WIN.y, -1.9) : V(MC.x, 1.47, MC.z), 3, .6);
  else if (where === 'st') look = t > T(80) && t < T(87) ? { focus: 6, coc: 1, range: 30 } : focusOn(cam, V(TX, 1.5, mp ? mp.z : 0), 2, 1.5);
  else if (where === 'for') look = { focus: 8, coc: .5, range: 40 };
  else look = focusOn(cam, mp ? V(mp.x, 1.3, mp.z) : V(cx, 1.2, 0), 2, 1.5);
  Object.assign(look, { sat: 1.08, lift: where === 'cab' ? [lerpN(.03, .06, day), lerpN(.03, .05, day), .08] : [.06, .05, .08], bloom: .9, vignette: where === 'cab' ? .5 : .32 });
  look.tint = where === 'cab' ? [lerpN(.95, 1, day), lerpN(.97, 1, day), lerpN(1.06, 1, day)] : [1, 1, 1];
  look.blur = cp.moving > .15 ? 16 : 0;
  look.captions = false;
  return look;
}

// captions; "DAY 1..3", "NIGHT 4" stamps; no button (it is a loop)
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  let stamp = null;
  if (t > T(123) && t < T(127)) stamp = 'DAY ' + Math.min(3, 1 + Math.floor((t - T(123)) / ((T(127) - T(123)) / 3)));
  if (t > T(127) + .1 && t < T(133)) stamp = 'NIGHT 4';
  if (stamp) {
    g.save(); g.font = `900 ${64 * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12 * s; g.strokeStyle = '#1a1020'; g.strokeText(stamp, Wd / 2, H * .14); g.fillStyle = stamp.startsWith('N') ? '#ff5a4a' : '#ffe070'; g.fillText(stamp, Wd / 2, H * .14); g.restore();
  }
  drawCaption(g, groups, t, Wd, H);
}
