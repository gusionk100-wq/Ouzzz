// Bodrum (The Basement) — an English horror short in the egg-head style. Fiction, the user's own script.
// A man gets voice messages from his wife, dead three years ("don't open the basement door tonight"); knocks on the
// basement door; the police call from outside: they just found her body. Then her voice, from the basement:
// "Who did you just let into the house?"
// Sets: HOUSE (x≈0, a night living room with the basement door) · BASEMENT (x≈100, stone cellar, stairs up to the door;
// also shown as a "3 years ago" memory with a sepia grade) · OUTSIDE (x≈200, the house front, a police car).
// Every cue is pinned to a word of voice/words.json (W('word', n) = start of the n-th match).
// Light, per set (one key you can see, warm against cool, real cast shadows):
//   house     the table lamp (warm, shadows) against the moon through the window (cool spot) and teal wallpaper
//   basement  the bare bulb (warm, swings, shadows) against a cold blue cellar window
//   outside   the moon (cool spot, shadows) against the warm porch light and windows; red/blue police flashes
import * as THREE from 'three';
import { stoneTex, woodTex, carpetTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D, holedWall } from '/engine/src/vista.js';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, beam, glow, addBlend } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';

export const NAME = 'bodrum';
export const FPS = 30;
export let DUR = 57;   // recomputed in setup() from the last word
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

// ---------------------------------------------------------------- PROPS
// a phone: dark body, a screen card drawn per state (on layer 1 so the world ink skips it)
function phone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(.085, .17, .012), flat('#2c3456')); body.userData.noShadow = true; g.add(body);
  g.scr = screenCard(.074, .15, 300, drawPhone, { gain: 1.25 }); g.scr.position.z = .0065; g.add(g.scr);
  g.traverse(o => { if (o.isMesh) o.layers.set(1); });
  return g;
}
function drawPhone(c, w, h, mode, k, fi) {
  const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, D('#1a2a5a')); bg.addColorStop(1, D('#2a1e4a'));
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = D('#dfe8ff'); c.font = '700 22px Arial, sans-serif'; c.fillText('11:47 PM', w / 2, 28);
  const avatar = (y, col) => { c.fillStyle = D(col); c.beginPath(); c.arc(w / 2, y, 62, 0, 6.29); c.fill();
    c.fillStyle = D('#f4f2fa'); c.beginPath(); c.ellipse(w / 2, y + 6, 34, 30, 0, 0, 6.29); c.fill();
    c.fillStyle = D('#8a3a2a'); c.beginPath(); c.ellipse(w / 2, y - 12, 38, 20, 0, Math.PI, 0); c.fill(); };
  const wave = (y, p, col, cry) => {
    for (let i = 0; i < 26; i++) {
      const x = 30 + i * ((w - 60) / 25), a = (.25 + .75 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * .6 + 1))) * (cry ? 1 + .5 * Math.sin(i + fi * .7) : 1);
      c.fillStyle = D(i / 25 < p ? col : '#5a6a9a'); c.fillRect(x - 3, y - a * 34, 6, a * 68);
    }
  };
  if (mode === 'msg' || mode === 'msg2') {
    avatar(140, '#b84a6a');
    c.fillStyle = D('#ffffff'); c.font = '900 34px "Arial Black", sans-serif'; c.fillText('Anna ♥', w / 2, 236);
    c.fillStyle = D('#ff8aa8'); c.font = '700 22px Arial, sans-serif'; c.fillText(mode === 'msg2' ? 'NEW VOICE MESSAGE' : 'VOICE MESSAGE', w / 2, 270);
    c.fillStyle = D('#26386e'); c.beginPath(); c.roundRect(18, 310, w - 36, 120, 22); c.fill();
    wave(370, k, '#7fefff', mode === 'msg2' && k > 0);
    c.fillStyle = D('#7fefff'); c.beginPath(); if (k > 0 && k < 1) { c.fillRect(w / 2 - 22, 470, 14, 44); c.fillRect(w / 2 + 8, 470, 14, 44); } else { c.moveTo(w / 2 - 18, 466); c.lineTo(w / 2 + 24, 492); c.lineTo(w / 2 - 18, 518); c.fill(); }
    c.fillStyle = D('#9fb0d8'); c.font = '700 20px Arial, sans-serif'; c.fillText(mode === 'msg2' ? 'just now' : 'last seen 3 years ago', w / 2, 560);
  } else if (mode === 'call' || mode === 'police') {
    c.fillStyle = D('#5a9a7a'); c.beginPath(); c.arc(w / 2, 150, 62, 0, 6.29); c.fill();
    c.fillStyle = D('#ffffff'); c.font = '900 36px "Arial Black", sans-serif'; c.fillText(mode === 'police' ? '911' : 'UNKNOWN', w / 2, 150);
    c.font = '700 24px Arial, sans-serif'; c.fillText(mode === 'police' ? 'Calling...' : '00:' + String(Math.floor(k)).padStart(2, '0'), w / 2, 250);
    c.fillStyle = D('#e8485a'); c.beginPath(); c.arc(w / 2, 500, 40, 0, 6.29); c.fill();
  } else if (mode === 'ring') {
    const p = 1 + .12 * Math.sin(fi * 1.3);
    c.fillStyle = D('#3a4a7a'); c.beginPath(); c.arc(w / 2, 170, 70 * p, 0, 6.29); c.fill();
    c.fillStyle = D('#dfe8ff'); c.font = '900 80px "Arial Black", sans-serif'; c.fillText('?', w / 2, 172);
    c.fillStyle = D('#ffffff'); c.font = '900 30px "Arial Black", sans-serif'; c.fillText('UNKNOWN', w / 2, 290); c.fillText('NUMBER', w / 2, 330);
    c.fillStyle = D('#9fb0d8'); c.font = '700 22px Arial, sans-serif'; c.fillText('incoming call', w / 2, 372);
    c.fillStyle = D('#e8485a'); c.beginPath(); c.arc(w * .28, 500, 38, 0, 6.29); c.fill();
    c.fillStyle = D('#3ad07a'); c.beginPath(); c.arc(w * .72, 500, 38 * p, 0, 6.29); c.fill();
  }
}
// the photo of the wife on the sideboard: a little egg-head with auburn hair, a black ribbon over the corner
function drawPhoto(c, w, h) {
  c.fillStyle = D('#c8a060'); c.fillRect(0, 0, w, h);
  c.fillStyle = D('#7aa0c8'); c.fillRect(22, 22, w - 44, h - 44);
  const gr = c.createLinearGradient(0, 22, 0, h - 22); gr.addColorStop(0, D('#9ac0e0')); gr.addColorStop(1, D('#6a8aa8')); c.fillStyle = gr; c.fillRect(22, 22, w - 44, h - 44);
  const cx = w / 2, cy = h * .46;
  c.fillStyle = D('#8a3a2a'); c.beginPath(); c.ellipse(cx, cy + 20, 92, 120, 0, 0, 6.29); c.fill();
  c.fillStyle = D('#4a9a7a'); c.beginPath(); c.ellipse(cx, h - 22, 110, 90, 0, Math.PI, 0); c.fill();
  c.fillStyle = D('#ffffff'); c.beginPath(); c.ellipse(cx, cy, 78, 70, 0, 0, 6.29); c.fill(); c.strokeStyle = D('#2a1a2c'); c.lineWidth = 6; c.stroke();
  c.fillStyle = D('#8a3a2a'); c.beginPath(); c.ellipse(cx, cy - 40, 80, 36, 0, Math.PI, 0); c.fill();
  c.fillStyle = D('#2a1a2c'); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * 24, cy + 2, 9, 11, 0, 0, Math.PI); c.fill(); c.fillRect(cx + s * 24 - 12, cy - 1, 24, 4); }
  c.lineWidth = 5; c.beginPath(); c.arc(cx, cy + 26, 18, .2, Math.PI - .2); c.stroke();
  c.fillStyle = D('#f2e8d0'); c.font = '700 26px Georgia, serif'; c.textAlign = 'center'; c.fillText('ANNA  1988 – 2023', cx, h - 40);
  c.fillStyle = D('#1e1a2a'); c.beginPath(); c.moveTo(w - 110, 0); c.lineTo(w - 60, 0); c.lineTo(w, 60); c.lineTo(w, 110); c.closePath(); c.fill();
  c.strokeStyle = D('#c8a060', .0); c.strokeStyle = D('#8a6a3a'); c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
}
// the thing: a tall, hunched shadow with long arms and two pale eyes (a drawn card like the cast, layer 1)
function figureCanvas() {
  const [c, g] = cv(512, 1024);
  g.fillStyle = D('#120e22'); g.strokeStyle = D('#3a2e5e'); g.lineWidth = 8; g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(256, 60); g.bezierCurveTo(330, 60, 350, 150, 330, 210);                 // head
  g.bezierCurveTo(400, 240, 420, 320, 410, 420); g.bezierCurveTo(420, 560, 440, 700, 452, 820);   // right arm to the knuckles
  g.quadraticCurveTo(440, 850, 420, 820); g.bezierCurveTo(400, 700, 380, 560, 360, 470);
  g.lineTo(350, 1000); g.lineTo(280, 1000); g.lineTo(262, 720); g.lineTo(240, 720); g.lineTo(222, 1000); g.lineTo(152, 1000); g.lineTo(150, 470);
  g.bezierCurveTo(130, 560, 110, 700, 92, 820); g.quadraticCurveTo(72, 850, 60, 820); g.bezierCurveTo(72, 700, 92, 560, 102, 420);
  g.bezierCurveTo(92, 320, 112, 240, 182, 210); g.bezierCurveTo(162, 150, 182, 60, 256, 60); g.closePath(); g.fill(); g.stroke();
  for (const [x0, y0] of [[452, 820], [60, 820]]) for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + k * 14, y0 + 60); g.lineWidth = 10; g.stroke(); }
  return c;
}

// ---------------------------------------------------------------- HOUSE (x = 0)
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
  for (const s of [-1, 1]) { const cu = box(.08, 1.7, .32, flat('#b8506a'), -3.86, 1.45, WIN.z + s * .78, g); cu.userData.noShadow = true; }
  box(.1, .05, 2.1, flat('#5a3a32'), -3.86, 2.32, WIN.z, g);
  // the sideboard with the photo and a candle; the side table with the lamp; an armchair
  box(1.5, .82, .48, painted(woodTex({ base: '#6a4232', plank: 64, rep: [1, 1] })), .55, .41, -3.7, g); box(1.56, .05, .52, flat('#4a2e28'), .55, .845, -3.7, g);
  dyn.photo = screenCard(.38, .48, 400, drawPhoto, { gain: 1.0 }); dyn.photo.paint(1); dyn.photo.position.set(.35, 1.12, -3.62); dyn.photo.rotation.x = -.12; g.add(dyn.photo);
  box(.4, .5, .02, flat('#8a6a3a'), .35, 1.12, -3.64, g).rotation.x = -.12;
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
  const moon = keySpot('#9fb4ff', 2.2, [-9, 4.6, -1.0], [0, 0, -1.6], .32, { near: 3, far: 20, size: 2048 }); L.add(moon); L.add(moon.target);
  const sc = new THREE.PointLight('#ffc070', 3.2, 4.5, 1.3); sc.position.set(-.55, 1.95, -3.7); L.add(sc);
  const cl = new THREE.PointLight('#ffb060', 1.2, 2.2, 1.6); cl.position.set(.95, 1.2, -3.45); L.add(cl);
  dyn.copL = [new THREE.PointLight('#ff3040', 0, 7, 1.2), new THREE.PointLight('#3060ff', 0, 7, 1.2)];
  dyn.copL.forEach((l, i) => { l.position.set(-3.6, 1.6, WIN.z + (i ? .4 : -.4)); L.add(l); });
  dyn.phoneL = new THREE.PointLight('#8fd8ff', 0, 1.4, 2); L.add(dyn.phoneL);
  scene.add(L); sets.house = { g, L };
  shadows(g);
  view.castShadow = false; dyn.photo.castShadow = false;
}

// ---------------------------------------------------------------- BASEMENT (x = 100)
const BX = 100, BULB = V(101.0, 2.35, -.4), STEP0 = V(99.2, 0, .4);
const stepPos = k => V(STEP0.x, k * .2, STEP0.z - k * .26);   // k = 0 floor .. 13 top
function buildBasement(scene) {
  const g = new THREE.Group(); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), painted(stoneTex({ base: '#6a6e8e', bw: 128, bh: 128, rep: [5, 5] }))); floor.rotation.x = -Math.PI / 2; floor.position.set(BX, 0, -1); g.add(floor);
  const wallM = (w) => painted(stoneTex({ base: '#7a82a8', bw: 128, bh: 64, rep: [w / 1.6, 3.2 / .8] }));
  const wall = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 3.2), wallM(w)); m.position.set(x, 1.6, z); m.rotation.y = ry; g.add(m); };
  wall(8, BX, -4.2, 0); wall(8, BX - 3.2, -.5, Math.PI / 2); wall(8, BX + 3.4, -.5, -Math.PI / 2); wall(8, BX, 3.5, Math.PI);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8, 9), flat('#3a3456')); ceil.rotation.x = Math.PI / 2; ceil.position.set(BX, 3.2, -.5); g.add(ceil);
  for (let i = 0; i < 6; i++) box(7, .18, .16, flat('#6a4a3a'), BX, 3.1, -3.8 + i * 1.3, g);       // beams
  // the stairs: up the left wall to a door at the top
  const wood = flat('#a0704a'), wood2 = flat('#7a5038');
  for (let k = 1; k <= 13; k++) { const p = stepPos(k); box(1.0, .05, .3, wood, p.x, p.y, p.z, g); box(1.0, .2, .03, wood2, p.x, p.y - .1, p.z + .14, g); }
  const sTop = stepPos(13);
  box(1.1, .08, 1.0, wood, sTop.x, sTop.y, sTop.z - .55, g);
  for (const dx of [.52]) { const len = Math.hypot(13 * .2, 13 * .26); const r = box(.06, .06, len + .4, wood2, STEP0.x + dx, 1.3 + .95, STEP0.z - 13 * .13, g); r.rotation.x = Math.atan2(13 * .2, 13 * .26); for (let k = 1; k <= 13; k += 3) { const p = stepPos(k); box(.04, .95, .04, wood2, p.x + dx, p.y + .47, p.z, g); } }
  box(1.0, 2.1, .06, painted(woodTex({ base: '#8a5a3e', plank: 128, vertical: true })), sTop.x, sTop.y + 1.05, -4.17, g);   // the door at the top (closed)
  dyn.bDoorLight = new THREE.Mesh(new THREE.PlaneGeometry(.9, .05), new THREE.MeshBasicMaterial({ color: HDR(2.2, 1.6, .9) })); dyn.bDoorLight.position.set(sTop.x, sTop.y + .06, -4.13); g.add(dyn.bDoorLight);
  // shelves with jars on the right wall, boxes, an old trunk
  const R = rng(55);
  for (const y of [.6, 1.2, 1.8]) { box(.4, .04, 3, wood2, BX + 3.2, y, -1.6, g); for (let i = 0; i < 7; i++) { const c = ['#c8a050', '#b85a4a', '#5a9a7a', '#d8d0b8'][Math.floor(R() * 4)]; cyl(.07, .07, .18 + R() * .1, flat(c), BX + 3.15, y + .12, -2.9 + i * .4 + R() * .1, g, 12); } }
  for (const [x, z, s] of [[102.2, -3.4, .6], [102.6, -2.8, .45], [101.6, -3.6, .5]]) box(s, s * .8, s, flat(shade('#a08060', .8 + R() * .3)), x, s * .4, z, g);
  box(1.0, .5, .55, flat('#5a4a6a'), 100.6, .25, -3.7, g);
  // the cold window high on the back wall
  box(.9, .45, .1, flat('#3a3456'), 101.6, 2.6, -4.16, g);
  const wv = new THREE.Mesh(new THREE.PlaneGeometry(.8, .35), new THREE.MeshBasicMaterial({ color: HDR(.7, .95, 1.8) })); wv.position.set(101.6, 2.6, -4.1); g.add(wv);
  for (let i = 0; i < 4; i++) box(.03, .4, .03, flat('#2a2440'), 101.3 + i * .2, 2.6, -4.06, g);
  // the bare bulb on its wire
  dyn.bulbG = new THREE.Group(); dyn.bulbG.position.set(BULB.x, 3.2, BULB.z); g.add(dyn.bulbG);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 3.2 - BULB.y), flat('#2a2440')); wire.position.y = -(3.2 - BULB.y) / 2; wire.userData.noShadow = true; dyn.bulbG.add(wire);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), new THREE.MeshBasicMaterial({ color: HDR(3.4, 2.6, 1.3) })); bulb.position.y = -(3.2 - BULB.y) - .04; bulb.userData.noShadow = true; dyn.bulbG.add(bulb); dyn.bulb = bulb;
  dyn.bulbGlow = glow(scene, BULB.toArray(), '#ffc070', .7, .6);
  // the lantern she dropped
  dyn.lantern = new THREE.Group(); g.add(dyn.lantern);
  cyl(.09, .09, .2, new THREE.MeshBasicMaterial({ color: HDR(1.6, 1.1, .5) }), 0, 0, 0, dyn.lantern, 12); cyl(.11, .11, .04, flat('#5a3a28'), 0, .12, 0, dyn.lantern, 12); cyl(.11, .11, .04, flat('#5a3a28'), 0, -.12, 0, dyn.lantern, 12);
  dyn.lantern.position.set(99.4, .11, 1.2); dyn.lantern.rotation.z = Math.PI / 2 - .1;
  // lights: the bulb is the key; a cold window light; a weak violet fill
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#7a86e8', '#2e2850', 1.1));
  dyn.bulbL = pointKey('#ffc070', 6, BULB.toArray(), { far: 12 }); L.add(dyn.bulbL);
  const cold = keySpot('#7fa0ff', 1.4, [101.6, 3.2, -6], [100.4, 0, 0], .6, { near: 1, far: 12, size: 1024 }); L.add(cold); L.add(cold.target);
  dyn.lantL = new THREE.PointLight('#ffb060', 0, 4, 1.4); L.add(dyn.lantL);
  scene.add(L); sets.basement = { g, L };
  shadows(g);
  wv.castShadow = false;
}

// ---------------------------------------------------------------- OUTSIDE (x = 200)
const OX = 200, CAR = V(203.6, 0, -.3), COP = V(201.1, 0, -2.2), COP2 = V(198.5, 0, -4.1), SHEET = V(197.0, 0, -5.4), MOONDIR = V(.35, -.45, .82).normalize();
function buildOutside(scene) {
  const g = new THREE.Group(); scene.add(g);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), painted(carpetTex({ base: '#3c5a6a', band: '#4a6a72', rows: 1, rep: [8, 4] }))); lawn.rotation.x = -Math.PI / 2; lawn.position.set(OX, 0, -8); g.add(lawn);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(40, 7), painted(stoneTex({ base: '#4a4e6e', bw: 256, bh: 256, rep: [10, 2] }))); road.rotation.x = -Math.PI / 2; road.position.set(OX, .01, 1.5); g.add(road);
  box(40, .16, .2, flat('#a8aec8'), OX, .08, -1.9, g);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 6), painted(stoneTex({ base: '#9a98b0', bw: 128, bh: 128, rep: [1, 4] }))); path.rotation.x = -Math.PI / 2; path.position.set(OX, .012, -5); g.add(path);
  // the house: a siding box, a roof, windows lit warm, the porch and its lamp
  const hz = -9.5;
  const hm = new THREE.Mesh(new THREE.BoxGeometry(11, 5.6, 6), [0, 1, 2, 3, 4, 5].map(i => painted(sidingTex({ rep: [i < 2 ? 6 / 2 : 11 / 2, 5.6 / 2] })))); hm.position.set(OX, 2.8, hz - 3); g.add(hm);
  const roofShape = new THREE.Shape(); roofShape.moveTo(-6.2, 0); roofShape.lineTo(0, 2.6); roofShape.lineTo(6.2, 0); roofShape.closePath();
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape, { depth: 7, bevelEnabled: false }), flat('#5a3a5a')); roof.position.set(OX, 5.6, hz - 6.5); g.add(roof);
  const winM = new THREE.MeshBasicMaterial({ color: HDR(1.9, 1.35, .7) }), dark = new THREE.MeshBasicMaterial({ color: D('#26305e') }), trim = flat('#e8e0d0');
  for (const [x, y, lit] of [[-3.5, 1.6, true], [3.5, 1.6, false], [-3.5, 4.1, false], [3.5, 4.1, true], [0, 4.1, false]]) {
    box(1.5, 1.4, .12, trim, OX + x, y, hz + .02, g);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.2), lit ? winM : dark); w.position.set(OX + x, y, hz + .09); w.userData.noShadow = true; g.add(w);
    box(.06, 1.2, .04, trim, OX + x, y, hz + .1, g); box(1.3, .06, .04, trim, OX + x, y, hz + .1, g);
  }
  box(1.3, 2.3, .12, trim, OX, 1.15, hz + .02, g); box(1.05, 2.1, .1, flat('#8a3a4a'), OX, 1.05, hz + .06, g);
  box(3.4, .25, 1.6, flat('#8a88a8'), OX, .12, hz + .8, g); box(3.6, .12, 1.8, flat('#5a3a5a'), OX, 2.75, hz + .8, g);
  for (const s of [-1, 1]) box(.14, 2.5, .14, trim, OX + s * 1.6, 1.4, hz + 1.55, g);
  const porchBulb = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), new THREE.MeshBasicMaterial({ color: HDR(3, 2.2, 1.1) })); porchBulb.position.set(OX + .95, 2.25, hz + .2); porchBulb.userData.noShadow = true; g.add(porchBulb);
  dyn.porchGlow = glow(scene, porchBulb.position.toArray(), '#ffc070', .8, .6);
  // a fence, bushes, a tree
  for (let x = -10; x <= 10; x += .5) if (Math.abs(x) > 1) box(.1, .9, .06, flat('#d8d4e8'), OX + x, .45, -2.6, g);
  for (const s of [-1, 1]) box(9.2, .07, .05, flat('#d8d4e8'), OX + s * 5.6, .65, -2.6, g);
  const R = rng(77);
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.5 + R() * .3, 12, 8), flat(shade('#3a6a6a', .8 + R() * .3))); b.position.set(OX + (i < 5 ? -1 : 1) * (2 + (i % 5) * .9), .4, hz + .6); b.scale.y = .8; g.add(b); }
  cyl(.2, .28, 3, flat('#5a4048'), OX + 6, 1.5, -6, g, 10);
  for (const [dx, dy, r] of [[0, 3.6, 1.5], [-.8, 3.1, 1.1], [.9, 3.2, 1.1]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), flat('#2e5060')); b.position.set(OX + 6 + dx, dy, -6); g.add(b); }
  // the police car: a sedan in profile (extruded side shape), dark windows, a navy stripe with POLICE, hubcaps,
  // glowing headlights, a red / blue light bar on the roof
  const cg = new THREE.Group(); cg.position.copy(CAR); cg.rotation.y = -.38; g.add(cg);
  const prof = new THREE.Shape(); [[-2.2, .3], [2.2, .3], [2.25, .62], [2.15, .86], [1.25, .96], [.62, 1.46], [-.95, 1.48], [-1.5, 1.0], [-2.2, .92], [-2.28, .6]].forEach(([x, y], i) => i ? prof.lineTo(x, y) : prof.moveTo(x, y)); prof.closePath();
  const bodyG = new THREE.ExtrudeGeometry(prof, { depth: 1.76, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2, curveSegments: 4 }); bodyG.translate(0, 0, -.88);
  cg.add(new THREE.Mesh(bodyG, flat('#e8ecf8')));
  const winS = new THREE.Shape(); [[1.12, 1.0], [.58, 1.4], [-.9, 1.42], [-1.36, 1.0]].forEach(([x, y], i) => i ? winS.lineTo(x, y) : winS.moveTo(x, y)); winS.closePath();
  const winM2 = flat('#2a3462');
  for (const s2 of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.ShapeGeometry(winS), winM2); w.position.z = s2 * .93; if (s2 < 0) w.rotation.y = Math.PI, w.scale.x = -1; w.userData.noShadow = true; cg.add(w);
    box(.06, .44, .01, flat('#e8ecf8'), -.18, 1.2, s2 * .935, cg);                                   // the door pillar
    box(4.3, .2, .02, flat('#24306a'), 0, .62, s2 * .93, cg);                                          // the stripe
    const lab = screenCard(1.3, .2, 512, (c, w2, h2) => { c.clearRect(0, 0, w2, h2); c.fillStyle = D('#ffffff'); c.font = '900 64px "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('POLICE', w2 / 2, h2 / 2 + 3); }, { gain: 1.0 });
    lab.material.transparent = true; lab.material.alphaTest = .1; lab.paint(1); lab.position.set(-.2, .62, s2 * .945); if (s2 < 0) lab.rotation.y = Math.PI; cg.add(lab);
    for (const x of [-1.1, .75]) box(.16, .03, .02, flat('#8a90b0'), x, .86, s2 * .935, cg);         // door handles
  }
  for (const [a, b] of [[-1.42, .84], [1.42, .84], [-1.42, -.84], [1.42, -.84]]) {
    const w = cyl(.34, .34, .24, flat('#2c2a40'), a, .34, b, cg, 20); w.rotation.x = Math.PI / 2;
    const hc = cyl(.18, .18, .02, flat('#c8cce0'), a, .34, b + Math.sign(b) * .125, cg, 16); hc.rotation.x = Math.PI / 2; hc.userData.noShadow = true;
  }
  const headM = new THREE.MeshBasicMaterial({ color: HDR(2.6, 2.4, 1.8) }), tailM = new THREE.MeshBasicMaterial({ color: HDR(2.2, .3, .3) });
  for (const z of [-.6, .6]) { box(.04, .14, .32, headM, 2.27, .72, z, cg).userData.noShadow = true; box(.04, .12, .28, tailM, -2.31, .76, z, cg).userData.noShadow = true; }
  box(.1, .1, 1.7, flat('#3a3e58'), 2.3, .42, 0, cg); box(.1, .1, 1.7, flat('#3a3e58'), -2.33, .42, 0, cg);   // bumpers
  box(1.0, .06, .5, flat('#2a2c40'), -.2, 1.53, 0, cg);
  dyn.bar = [new THREE.MeshBasicMaterial({ color: HDR(3, .3, .4) }), new THREE.MeshBasicMaterial({ color: HDR(.4, .8, 3.2) })];
  dyn.barM = [box(.46, .16, .44, dyn.bar[0], -.45, 1.64, 0, cg), box(.46, .16, .44, dyn.bar[1], .05, 1.64, 0, cg)];
  dyn.barM.forEach(m => m.userData.noShadow = true);
  const cp = CAR.clone().add(V(-.2, 1.75, 0));
  dyn.barGlow = [glow(scene, cp.clone().add(V(-.25, 0, 0)).toArray(), '#ff3a50', 1.2, .8), glow(scene, cp.clone().add(V(.25, 0, 0)).toArray(), '#4a7aff', 1.2, .8)];
  // the sheet on the lawn, police tape on posts
  const sheet = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), flat('#e8e8f4')); sheet.scale.set(.95, .22, .42); sheet.position.copy(SHEET).add(V(0, .1, 0)); sheet.rotation.y = .3; g.add(sheet);
  const posts = [V(195.4, 0, -4.0), V(198.8, 0, -3.6), V(199.0, 0, -6.8), V(195.2, 0, -7.0)];
  posts.forEach(p => box(.06, .9, .06, flat('#c8c0a8'), p.x, .45, p.z, g));
  const tapeM = flat('#f0c838');
  for (let i = 0; i < 4; i++) { const a = posts[i], b = posts[(i + 1) % 4], len = a.distanceTo(b); const t = box(len, .08, .01, tapeM, (a.x + b.x) / 2, .82, (a.z + b.z) / 2, g); t.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); t.userData.noShadow = true; }
  // sky dome and moon
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 24), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false })); sky.position.set(OX, -14, 0); sky.userData.noShadow = true; g.add(sky);
  const moonP = V(OX, 0, -6).addScaledVector(MOONDIR, -120);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(6, 40), new THREE.MeshBasicMaterial({ color: HDR(1.7, 1.8, 2.1), fog: false })); moon.position.copy(moonP); moon.lookAt(OX, 2, 0); g.add(moon);
  dyn.moonGlow = glow(scene, moonP.toArray(), '#9fb0ff', 40, .5); dyn.moonGlow.material.fog = false;
  // lights: the moon (cool key, shadows), the porch and windows (warm), the light bar (red / blue)
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#7c88f0', '#34305e', .9));
  const mpos = V(OX, 0, -4).addScaledVector(MOONDIR, -50);
  const ml = keySpot('#a8b8ff', 2.0, mpos.toArray(), [OX, 0, -4], .4, { near: 20, far: 90, size: 4096 }); L.add(ml); L.add(ml.target);
  const pl = new THREE.PointLight('#ffb060', 6, 7, 1.3); pl.position.set(OX + .95, 2.1, hz + .8); L.add(pl);
  const wl = new THREE.PointLight('#ffb060', 3, 5, 1.4); wl.position.set(OX - 3.5, 1.6, hz + 1.2); L.add(wl);
  dyn.carL = [new THREE.PointLight('#ff3040', 0, 10, 1.2), new THREE.PointLight('#3a60ff', 0, 10, 1.2)];
  dyn.carL.forEach((l, i) => { l.position.copy(cp).add(V(i ? .3 : -.3, .6, -1.4)); L.add(l); });
  dyn.torch = new THREE.SpotLight('#fff0c8', 0, 9, .32, .5, 1.2); dyn.torch.castShadow = false; L.add(dyn.torch); L.add(dyn.torch.target);
  scene.add(L); sets.outside = { g, L };
  shadows(g);
  sky.castShadow = sky.receiveShadow = false; moon.castShadow = false; lawn.castShadow = false; road.castShadow = false;
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { hat: 'hair', hairColor: '#4a3428', cloth: '#d89a3a', clothDark: '#a8702a', buttons: '#7a4a28', pocket: true, height: 1.76 },
  wife: { hat: 'long', hatBack: true, hairColor: '#9a4030', cloth: '#4a9a7a', clothDark: '#2f6a5a', height: 1.64, headW: 262, headH: 250 },
  cop: { hat: 'police', hatColor: '#2c3a6a', cloth: '#3a4a82', clothDark: '#26305e', buttons: '#f0c455', pocket: true, height: 1.8 },
  cop2: { hat: 'police', hatColor: '#2c3a6a', cloth: '#3a4a82', clothDark: '#26305e', buttons: '#f0c455', mustache: true, height: 1.72 },
};

// ---------------------------------------------------------------- CAMERA (seconds come from words)
const MH = V(M.x, 1.52, M.z);   // the man's face
function cameraPath() {
  const t = W;
  const PH = phoneHeld();
  const keys = [
    // hook: the voice message on his phone -> whip: her photo with the black ribbon -> her years -> him, scoffing
    { t: 0, pos: [PH.x + .3, PH.y + .22, PH.z + 1.45], look: [PH.x - .12, PH.y + .18, PH.z - .2], fov: 44, creep: .3, drift: .03 },
    { t: t('dead') - .05, dur: .3, move: 'whip', pos: [.35, 1.2, -2.95], look: [.35, 1.12, -3.62], fov: 46, creep: .3, drift: .03 },
    { t: t('died') + .3, dur: 1.3, pos: [.5, 1.2, -2.75], look: [.5, 1.04, -3.62], fov: 50, creep: .3, drift: .04 },
    { t: t('first') - .05, dur: .3, move: 'whip', pos: [1.25, 1.45, 1.6], look: [-.3, 1.3, -2.2], fov: 50, creep: .25 },
    { t: t('played') + .1, dur: 1.0, pos: [.62, 1.45, .25], look: [.3, 1.38, -1.2], fov: 46, creep: .3 },
    // her voice: the basement door, pushing in
    { t: t('Please') - .08, dur: .3, move: 'whip', pos: [-.6, 1.25, -.8], look: [-1.55, 1.05, -4], fov: 50, creep: .45, drift: .03 },
    { t: t('froze') - .06, move: 'cut', pos: [.45, 1.52, -.35], look: [.35, 1.5, -1.2], fov: 46, creep: .35, drift: .03 },
    // three years ago: she goes down to the basement with a lantern; then only the lantern
    { t: t('His', 2) - .02, dur: .34, move: 'whip', pos: [101.3, 1.35, 3.0], look: [99.4, 1.2, -1.6], fov: 54, creep: .25 },
    { t: t('Her', 2) + .05, dur: 1.0, pos: [100.2, .75, 2.6], look: [99.4, .3, .9], fov: 48, creep: .3 },
    // he calls the police; another message; she is crying
    { t: t('immediately') - .12, dur: .34, move: 'whip', pos: [1.35, 1.5, 1.2], look: [.1, 1.32, -1.6], fov: 50, creep: .27 },
    { t: t('another') - .2, dur: .8, pos: [PH.x + .3, PH.y + .22, PH.z + 1.45], look: [PH.x - .12, PH.y + .18, PH.z - .2], fov: 44, creep: .3, drift: .03 },
    { t: t('crying') - .15, dur: .8, pos: [.5, 1.55, -.3], look: [.35, 1.48, -1.2], fov: 44, creep: .3, drift: .03 },
    // "He's coming upstairs": the basement now, dark, something on the stairs
    { t: t('Hes') - .08, dur: .3, move: 'whip', pos: [101.6, 1.0, 3.2], look: [99.4, 1.4, -1.2], fov: 52, creep: .3 },
    // footsteps: low past the door gap toward him; then the door; the knocks
    { t: t('Suddenly') - .05, dur: .3, move: 'whip', pos: [-1.0, .35, -2.6], look: [.3, 1.1, -1.1], fov: 54, creep: .25 },
    { t: t('Then') + .05, dur: .9, pos: [-.85, 1.35, -1.2], look: [-1.55, 1.05, -4], fov: 50, creep: .22, drift: .02 },
    // the knife, slowly toward the door (over his side)
    { t: t('grabbed') - .1, dur: .6, pos: [1.6, 1.35, .3], look: [-.6, 1.2, -2.8], fov: 50, creep: .28 },
    // the phone rings: insert; he answers
    { t: t('phone', 1) - .12, dur: .34, move: 'whip', pos: [-.15, 1.4, -1.05], look: [-.62, 1.32, -2.35], fov: 46, creep: .3 },
    { t: t('answered') - .05, dur: .6, pos: [-.25, 1.55, -1.45], look: [-.75, 1.5, -2.45], fov: 46, creep: .3 },
    // outside: the police car, the officer whispering into his phone
    { t: t('A', 4) - .1, dur: .34, move: 'whip', pos: [199.6, 1.9, 6.0], look: [202.5, 1.2, -1.2], fov: 58, creep: .25 },
    { t: t('Whatever') - .05, dur: 1.0, pos: [200.5, 1.6, -.4], look: [201.1, 1.45, -2.2], fov: 46, creep: .32 },
    // back in: confused, the door behind him is open a crack
    { t: t('Confused') - .08, dur: .3, move: 'whip', pos: [.05, 1.5, -.9], look: [-1.05, 1.25, -3.2], fov: 50, creep: .3 },
    // outside: the sheet on the lawn
    { t: t('Because') - .1, dur: .3, move: 'whip', pos: [199.4, 1.9, -.6], look: [197.9, .7, -5.0], fov: 52, creep: .3 },
    // he drops the phone; the door; her voice; the reveal
    { t: t('dropped') - .1, dur: .3, move: 'whip', pos: [-.1, .32, -.6], look: [-.62, .68, -2.4], fov: 60, creep: .25 },
    { t: t('And', 2) - .05, dur: .5, pos: [-2.1, 1.4, -1.5], look: [-1.5, 1.1, -4.2], fov: 48, creep: .3, drift: .02 },
    { t: t('Who') - .12, dur: .34, move: 'whip', pos: [.6, 1.55, .35], look: [-.75, 1.62, -2.6], fov: 48, creep: .35, drift: .03 },
  ];
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(t('dead') + .1, .6); cp.kick(t('froze') - .04, 1.0); cp.kick(t('found', 1) + .05, .6);
  for (const k of KNOCKS()) cp.kick(k, 1.1);
  cp.kick(t('NOT') + .02, .6); cp.kick(t('body', 2) + .05, .8); cp.kick(t('dropped') + .5, .7); cp.kick(t('let') + .02, 1.0);
  return cp;
}
const KNOCKS = () => [W('knocks') + .02, W('hit') + .04, W('basement', 4) + .12];
const KM = () => V(-.75, 0, -2.45);                     // where he stands with the knife
const phoneHeld = () => V(M.x + .2, 1.16, M.z + .32);    // the phone in his right hand, at chest height

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  W = wordTimes(ctx.words); groups = groupWords(ctx.words);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + .7) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#141a36');
  dyn.fog = new THREE.Fog('#232a5a', 20, 120);
  buildHouse(scene); buildBasement(scene); buildOutside(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.arm = new Arm3D(scene, cast.man); dyn.copArm = new Arm3D(scene, cast.cop);
  dyn.phone = phone(); scene.add(dyn.phone);
  dyn.copPhone = phone(); scene.add(dyn.copPhone);
  // the thing
  const ft = new THREE.CanvasTexture(figureCanvas()); ft.colorSpace = THREE.SRGBColorSpace;
  const fg = new THREE.PlaneGeometry(1.05, 2.1); fg.translate(0, 1.05, 0);
  dyn.fig = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map: ft, transparent: true, alphaTest: .05, side: THREE.DoubleSide })); dyn.fig.layers.set(1); scene.add(dyn.fig);
  dyn.figCaster = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map: ft, alphaTest: .5, colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); dyn.figCaster.castShadow = true; scene.add(dyn.figCaster);
  (scene.userData.shadowOnly ||= []).push(dyn.figCaster);
  dyn.eyes = [0, 1].map(() => { const e = new THREE.Mesh(new THREE.CircleGeometry(.028, 16), new THREE.MeshBasicMaterial({ color: HDR(2.4, 2.4, 2.9) })); e.scale.y = .55; e.layers.set(1); scene.add(e); return e; });
  // dust in the bulb light and the moon beam, the lantern's glow
  smokes.dust = new Smoke(scene, { color: '#f0e6d8', maxPoints: 400, H: ctx.H, additive: true, near: .8 });
  smokes.dust.wisps.push({ n: 160, size: .015, alpha: .45, speed: .02, on: () => dyn.where === 'basement', path: (u, t, i) =>
    [BX + (hash(i, 1) - .2) * 3.2 + Math.sin(t * .4 + i) * .1, .3 + hash(i, 2) * 2.6 + (u - .5) * .3, -2.5 + hash(i, 3) * 4] });
  smokes.dust.wisps.push({ n: 120, size: .012, alpha: .4, speed: .02, on: () => dyn.where === 'house', path: (u, t, i) => {
    const k = hash(i, 1); return [-3.6 + k * 3.4 + Math.sin(t * .3 + i) * .05, 1.9 - k * 1.5 + (hash(i, 2) - .5) * .7 + (u - .5) * .2, -1.4 + (hash(i, 3) - .5) * 1.2 - k * .2]; } });
  dyn.moonBeam = beam(scene, [-4.1, 1.7, WIN.z], [-.8, 0, -1.6], { r0: .5, r1: 1.4, color: '#a8c0ff', strength: .16 });
  dyn.lantGlow = glow(scene, [0, 0, 0], '#ffc070', .5, .7);
  dyn.cam = cameraPath();
  // sound cues for this story's own mix (stories/bodrum/mix.py)
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  const T = W;
  for (const [n, w] of [['hook', 0], ['msg', T('Please', 1)], ['memory', T('His', 2)], ['dread', T('immediately')], ['basement', T('Hes')], ['knock', T('Suddenly')], ['call', T('phone', 1)], ['outside', T('A', 4)], ['reveal', T('Because')], ['end', T('And', 2)]]) cue(w, 'section', { name: n });
  for (const w of [['dead', 1], ['first', 1], ['Please', 1], ['His', 2], ['immediately', 1], ['Hes', 1], ['Suddenly', 1], ['phone', 1], ['A', 4], ['Confused', 1], ['Because', 1], ['dropped', 1], ['Who', 1]]) cue(T(...w) - .15, 'whoosh');
  cue(.05, 'buzz', { dur: .9 }); cue(T('another') - .05, 'buzz', { dur: .8 });
  cue(T('Please', 1) - .3, 'tape', { dur: T('froze') - T('Please', 1) + .2 }); cue(T('Hes') - .2, 'tape', { dur: 2.2 });
  cue(T('froze') - .04, 'boom'); cue(T('His', 2), 'drone', { dur: T('immediately') - T('His', 2) });
  cue(T('Hes') - .1, 'creak', { dur: 2.2 }); cue(T('footsteps'), 'steps', { dur: T('Then') - T('footsteps') });
  for (const k of KNOCKS()) cue(k - .03, 'knock');
  cue(T('grabbed') + .1, 'blade'); cue(T('rang'), 'ring', { dur: T('answered') - T('rang') + .1 });
  cue(T('A', 4), 'siren', { dur: T('Confused') - T('A', 4) + .3 }); cue(T('Because'), 'siren', { dur: T('dropped') - T('Because'), g: .6 });
  cue(T('Confused') - .1, 'creak', { dur: 1.2, g: .6 });
  cue(T('body', 2) + .05, 'boom'); cue(T('dropped') + .48, 'thud');
  cue(T('And', 2) - .1, 'heart', { dur: T('Who') - T('And', 2) + .2 }); cue(T('Who') - .05, 'rise', { dur: T('let') - T('Who') + .1 }); cue(T('let') + .02, 'boom', { g: 1.1 });
}

// ---------------------------------------------------------------- PER FRAME
const vis = (set, on) => { sets[set].g.visible = on; sets[set].L.visible = on; };
const SHADE = { house: '#d4d0ee', basement: '#cfcbe8', mem: '#e2d6c8', outside: '#d0cff0' };
export function frame(t, ctx) {
  const { cam, env, scene } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const where = cam.position.x < 50 ? 'house' : cam.position.x < 150 ? 'basement' : 'outside';
  const T = W, A = (w, n) => W(w, n) - 2 / FPS;
  const mem = where === 'basement' && t < T('immediately');
  const gk = mem ? 'mem' : where;
  dyn.where = where;
  for (const s of ['house', 'basement', 'outside']) vis(s, s === where);
  scene.fog = where === 'outside' ? dyn.fog : null;
  for (const c of Object.values(cast)) c.hide();
  dyn.arm.hide(); dyn.copArm.hide(); dyn.phone.visible = dyn.copPhone.visible = false;
  dyn.fig.visible = dyn.figCaster.visible = false; dyn.eyes.forEach(e => e.visible = false);
  dyn.lampGlow.visible = dyn.moonBeam.visible = dyn.sconceGlow.visible = where === 'house'; dyn.bulbGlow.visible = where === 'basement'; dyn.lantGlow.visible = false;
  dyn.moonGlow.visible = dyn.porchGlow.visible = where === 'outside'; dyn.barGlow.forEach(b => b.visible = where === 'outside');
  dyn.phoneL.intensity = 0;
  const tint = FACE[gk].map((v, i) => v / GRADE[gk][i]);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  const fi = Math.floor(t * FPS);
  const flashA = Math.floor(t * 5) % 2 === 0;                     // police: red / blue alternate 5 times a second
  let look;

  if (where === 'house') {
    // ---- the house: candle, lamp, door, light under it
    dyn.candle.scale.set(1, 1 + .15 * Math.sin(t * 19) * Math.sin(t * 7.3), 1);
    const crack = ramp(t, T('Confused') - .3, T('Confused') + .9) * .32 + ramp(t, T('And', 2) - .2, T('Who') - .3) * .35;
    dyn.door.rotation.y = -crack * (1 + .03 * Math.sin(t * 2));
    const knock = KNOCKS().reduce((v, k) => Math.max(v, t > k && t < k + .25 ? Math.exp(-(t - k) * 18) : 0), 0);
    dyn.door.position.z = -3.99 + knock * .025;
    const steps = t > T('footsteps') - .2 && t < T('grabbed');
    const gapK = steps ? .7 + .3 * Math.sin(t * 9) * (Math.sin(t * 3.1) > 0 ? 1 : .2) : t > T('Suddenly') ? .35 : 0;
    dyn.gap.material.opacity = gapK;
    dyn.below.intensity = crack > .02 ? 6 * crack : 0;
    const cops = t > T('Confused') - .4;
    dyn.copL[0].intensity = cops ? (flashA ? 3 : 0) : 0; dyn.copL[1].intensity = cops ? (flashA ? 0 : 3) : 0;
    // ---- the man
    let mp = M.clone(), md, ph = null, phMode = null, phK = 0, ear = false;
    const play1 = lin(t, T('played') + .3, T.end('tonight') + .1), play2 = lin(t, T('time') - .1, T.end('hide') + .1);
    if (t < T('immediately') - .1) {
      const scoff = t > A('first') && t < A('played'), heard = t > A('heard', 1) + .4, froze = t > A('froze');
      md = { expr: froze ? 'surprised' : heard ? 'worried' : scoff ? 'smug' : 'neutral', lid: scoff ? .25 : 0, look: .15, lookY: .35, gazeY: .6, brow: froze ? 1 : 0,
        blink: bl(1, A('first'), A('played'), A('heard', 1) + .4, A('froze')), armL: [14, 20], noArmR: true, tilt: froze ? 0 : 0 };
      if (t > A('Please') && !froze) { md.look = -.4; md.lookY = 0; md.gazeY = 0; md.gazeX = -.6; }
      ph = phoneHeld(); phMode = 'msg'; phK = play1;
    } else if (t < T('another') - .25) {
      md = { expr: 'worried', look: .3, lookY: 0, sweat: .6, blink: bl(2, A('immediately')), armL: [14, 20], noArmR: true };
      ear = true; phMode = 'police';
    } else if (t < T('Suddenly') - .05) {
      const cry = t > A('crying');
      md = { expr: 'worried', look: .15, lookY: .35, gazeY: .6, brow: cry ? 1 : .4, sweat: cry ? 1 : .4, blink: bl(3, A('another'), A('crying')), armL: [14, 20], noArmR: true };
      ph = phoneHeld(); phMode = 'msg2'; phK = play2;
    } else if (t < T('grabbed') - .1) {
      md = { expr: 'surprised', look: -.8, lookY: .05, gazeX: -1, brow: 1, sweat: .8, blink: bl(4, A('Suddenly'), A('knocks')), armL: [14, 20], armR: [14, 20] };
      if (t > A('knocks')) md.expr = 'surprised';
      mp = M.clone().lerp(V(.1, 0, -1.4), ramp(t, A('Suddenly'), A('footsteps')));
    } else if (t < T('dropped') + .4) {
      const walk = ramp(t, A('slowly'), A('rang') - .1);
      mp = V(.1, 0, -1.4).lerp(KM(), walk);
      const rang = t > A('rang');
      md = { expr: rang ? 'worried' : 'focused', look: rang ? .4 : -.7, lookY: 0, gazeX: rang ? .3 : -.9, brow: .3, sweat: 1, blink: bl(5, A('grabbed'), A('rang'), A('Confused'), A('body', 2)),
        armL: [60, 70], propL: 'knife', armR: [14, 20], bob: walk > 0 && walk < 1 ? -Math.abs(Math.sin(t * 5)) * 8 : 0, lean: walk > 0 && walk < 1 ? -3 : 0 };
      if (t > A('body', 2)) { md.expr = 'surprised'; md.brow = 1; md.look = .2; }
      if (rang) { md.noArmR = true; md.armR = undefined; ph = KM().add(V(.18, 1.18, .3)); phMode = 'ring'; }
      if (t > A('answered')) { ear = true; ph = null; phMode = 'call'; }
      if (t > T('dropped') + .1) { ear = false; ph = null; md.noArmR = false; md.armR = [40, 25]; md.expr = 'surprised'; md.brow = 1; md.look = -.1; md.lookY = .4; md.gazeY = .9; }
    } else {
      mp = KM();
      const who = t > A('Who');
      md = { expr: who ? 'surprised' : 'worried', look: who ? .1 : -.5, lookY: 0, gazeX: who ? .2 : -.8, brow: 1, sweat: 1, blink: bl(6, A('And', 2), A('Who')), armL: [60, 70], propL: 'knife', armR: [24, 30] };
      if (who) { md.lid = 0; }
    }
    cast.man.show(); cast.man.place(mp.x, 0, mp.z, cam, tint);
    cast.man.draw({ ...md, lit: 1, shade: SHADE.house, rim: { color: '#ffc880', a: .35 } });
    cast.man.castFrom(V(LAMP.x, 1.3, LAMP.z));
    if (ear) { ph = cast.man.toWorld(118, 175, .06); }
    if (ph) {
      const shake = phMode === 'ring' ? Math.sin(t * 70) * .004 : 0;
      dyn.phone.visible = true; dyn.phone.position.copy(ph).add(V(shake, 0, 0));
      dyn.phone.lookAt(cam.position); if (ear) dyn.phone.rotateY(-1.2);
      dyn.phone.scr.paint(`${phMode}-${Math.round(phK * 25)}-${phMode === 'ring' || phMode === 'msg2' ? fi % 20 : 0}-${phMode === 'call' ? Math.floor(t - T('answered')) : 0}`, phMode, phMode === 'call' ? t - T('answered') : phK, fi);
      dyn.arm.set(1, ph.clone().add(V(0, -.07, -.01)), { sag: .05, tint });
      dyn.phoneL.position.copy(ph).add(V(0, 0, .12)); dyn.phoneL.intensity = ear ? 0 : 1.6;
    }
    // the dropped phone: slips from his ear, tumbles to the floor in front of the lens, bounces once, lies lit
    if (t > T('dropped') + .1) {
      const t0 = T('dropped') + .1, tl = t0 + .38, p0 = cast.man.toWorld(118, 175, .06), p1 = V(-.5, .012, -1.95);
      const k = lin(t, t0, tl), hop = t > tl ? Math.max(0, Math.sin(Math.min(1, (t - tl) / .2) * Math.PI)) * .07 : 0;
      dyn.phone.visible = true;
      dyn.phone.position.set(lerpN(p0.x, p1.x, k), lerpN(p0.y, p1.y, k * k) + hop + (k >= 1 ? .006 : 0), lerpN(p0.z, p1.z, k));
      const flatK = t > tl + .2 ? 1 : k;
      dyn.phone.rotation.set(-Math.PI / 2 * flatK + (1 - flatK) * Math.sin(k * 9) * .8, .4 + (1 - flatK) * k * 4, (1 - flatK) * k * 2);
      dyn.phone.scr.paint('drop', 'call', 14, 0);
      dyn.phoneL.position.copy(dyn.phone.position).add(V(0, .15, 0)); dyn.phoneL.intensity = 2.2;
    }
    // the thing behind him, at the end
    if (t > A('Who') - .05) {
      const k = ramp(t, A('Who') - .05, A('let'));
      const fp = V(-1.25, 0, -3.25 + .25 * k);
      dyn.fig.visible = dyn.figCaster.visible = true; dyn.fig.position.copy(fp); dyn.fig.scale.set(1, 1 + .02 * Math.sin(t * 2), 1);
      dyn.fig.rotation.y = Math.atan2(cam.position.x - fp.x, cam.position.z - fp.z); dyn.figCaster.position.copy(fp); dyn.figCaster.rotation.y = Math.atan2(LAMP.x - fp.x, LAMP.z - fp.z);
      const eyesOn = t > A('let') - .1 || hash(fi, 2) < .0;
      dyn.eyes.forEach((e, i) => { e.visible = eyesOn; const r = dyn.fig.rotation.y, dx = (i ? 1 : -1) * .09; e.position.set(fp.x + Math.cos(r) * dx + Math.sin(r) * .02, 1.86, fp.z - Math.sin(r) * dx + Math.cos(r) * .02); e.rotation.y = r; });
    }
    const focusOn = (p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
    if (t < T('dead') - .1 || (t > T('another') - .1 && t < T('crying') - .2)) look = focusOn(phoneHeld(), 7, .3);
    else if (t < T('first')) look = focusOn(V(.35, 1.1, -3.62), 5, .6);
    else if (t > T('Please', 1) && t < T('froze') - .1) look = focusOn(V(-1.55, 1.0, -4), 4, 1.2);
    else if (t > T('Suddenly') && t < T('Then')) look = focusOn(MH.clone().setY(1.3), 5, 1.4);
    else if (t > T('phone', 1) && t < T('answered') - .1) look = focusOn(KM().add(V(.18, 1.18, .3)), 7, .3);
    else if (t > T('Confused') && t < T('Because')) look = focusOn(V(-1.55, 1.1, -4), 4, 1.5);
    else if (t > T('Who')) look = focusOn(V(-1.25, 1.8, -3.1), 4, 1.6);
    else look = { focus: 4, coc: 0, range: 6 };
    Object.assign(look, { sat: 1.12, lift: [.09, .08, .16], bloom: .85, vignette: .3 + (t > T('Suddenly') ? .1 : 0) });
  } else if (where === 'basement') {
    // ---- the cellar: the bulb swings (present), the wife goes down (memory), the thing climbs (present)
    const sw = mem ? .05 * Math.sin(t * 1.4) : .28 * Math.sin(t * 2.6);
    dyn.bulbG.rotation.z = sw; dyn.bulbG.rotation.x = sw * .3;
    const bp = V(BULB.x + Math.sin(sw) * (3.2 - BULB.y), BULB.y + .04, BULB.z + Math.sin(sw * .3) * (3.2 - BULB.y) * .3);
    dyn.bulbL.position.copy(bp); dyn.bulbGlow.position.copy(bp);
    const flick = !mem && hash(fi, 7) < .08 ? .35 : 1;
    dyn.bulbL.intensity = (mem ? 9 : 7) * flick; dyn.bulb.material.color.copy(HDR(3.4 * flick, 2.6 * flick, 1.3 * flick));
    dyn.bDoorLight.visible = true;
    dyn.lantern.visible = mem && t > T('never') - .3;
    dyn.lantL.intensity = 0;
    if (mem && t < T('never') - .3) {
      const k = ramp(t, T('His', 2) - .1, T('earlier') + .3), step = 12 - k * 11.5;
      const p = stepPos(Math.max(0, step)); const sp = Math.max(0, step);
      cast.wife.show(); cast.wife.place(p.x + .05, p.y + .02, p.z, cam, tint);
      cast.wife.draw({ expr: 'neutral', look: .3, lookY: .5, gazeY: .7, blink: bl(8), armL: [14, 20], armR: [60, 40], propR: 'lantern', bob: (sp % 1) < .5 ? -6 : 0, lit: 1, shade: SHADE.mem, rim: { color: '#ffc070', a: .3 } });
      cast.wife.castFrom(bp);
      const lh = cast.wife.hand(1, 0, 70) || V(p.x, p.y + 1, p.z);
      dyn.lantL.position.copy(lh); dyn.lantL.intensity = 3; dyn.lantGlow.visible = true; dyn.lantGlow.position.copy(lh); dyn.lantGlow.scale.setScalar(.5);
    } else if (dyn.lantern.visible) {
      dyn.lantL.position.set(99.4, .3, 1.2); dyn.lantL.intensity = 1.2 * (1 - lin(t, T('found', 1), T('immediately')));
    }
    if (!mem) {
      // the thing climbs: from the floor up toward the door
      const k = ramp(t, T('Hes') - .3, T('Suddenly')), step = k * 9;
      const p = stepPos(step);
      dyn.fig.visible = dyn.figCaster.visible = true; dyn.fig.position.set(p.x + .05, p.y, p.z); dyn.fig.scale.setScalar(1);
      dyn.fig.rotation.y = Math.atan2(cam.position.x - p.x, cam.position.z - p.z) + .4;
      dyn.figCaster.position.copy(dyn.fig.position); dyn.figCaster.rotation.y = Math.atan2(bp.x - p.x, bp.z - p.z);
      dyn.fig.position.y += Math.abs(Math.sin(step * Math.PI)) * .03;
    }
    const focusOn = (p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
    look = mem ? (t > T('Her', 2) ? focusOn(V(99.4, .2, 1.2), 5, 1) : { focus: 4, coc: 0, range: 6 }) : focusOn(V(99.3, 1.6, -.6), 3, 2);
    Object.assign(look, mem ? { sat: .55, lift: [.12, .1, .1], bloom: .9, vignette: .42, contrast: 1.05 } : { sat: 1.05, lift: [.07, .07, .16], bloom: .9, vignette: .38 });
  } else {
    // ---- outside: the light bar, the officer on the phone, the second one with a torch at the sheet
    dyn.bar[0].color.copy(flashA ? HDR(3.4, .35, .45) : HDR(.6, .1, .15)); dyn.bar[1].color.copy(flashA ? HDR(.15, .25, .7) : HDR(.45, .85, 3.6));
    dyn.carL[0].intensity = flashA ? 5 : 0; dyn.carL[1].intensity = flashA ? 0 : 6;
    dyn.barGlow[0].visible = flashA; dyn.barGlow[1].visible = !flashA;
    const talk = (t > T('Sir') - .1 && t < T.end('basement', 5) + .1) || (t > T('Because') - .1 && t < T.end('body', 2) + .1);
    cast.cop.show(); cast.cop.place(COP.x, 0, COP.z, cam, tint);
    const grim = t > A('Because');
    cast.cop.draw({ expr: grim ? 'worried' : 'focused', mouth: talk ? flap(env, t) * .6 : 0, look: grim ? -.4 : .25, lookY: .05, brow: t > A('NOT') ? .8 : 0, blink: bl(9, A('Whatever'), A('Because')),
      armL: [14, 20], noArmR: true, lit: -1, shade: SHADE.outside, rim: { color: flashA ? '#ff4050' : '#4a7aff', a: .4 } });
    cast.cop.castFrom(V(OX, 0, -4).addScaledVector(MOONDIR, -50));
    const ep = cast.cop.toWorld(118, 175, .06);
    dyn.copPhone.visible = true; dyn.copPhone.position.copy(ep); dyn.copPhone.lookAt(cam.position); dyn.copPhone.rotateY(-1.2); dyn.copPhone.scr.paint('cop', 'call', 3, 0);
    dyn.copArm.set(1, ep.clone().add(V(0, -.07, -.01)), { sag: .05, tint });
    cast.cop2.show(); cast.cop2.place(COP2.x, 0, COP2.z, cam, tint);
    cast.cop2.draw({ expr: 'worried', look: -.6, lookY: .5, gazeY: .8, blink: bl(10), armL: [14, 20], armR: [70, 10], propR: 'flashlight', lit: -1, shade: SHADE.outside, rim: { color: flashA ? '#ff4050' : '#4a7aff', a: .35 } });
    cast.cop2.castFrom(V(OX, 0, -4).addScaledVector(MOONDIR, -50));
    const th = cast.cop2.hand(1, 0, -30) || V(COP2.x, 1.2, COP2.z);
    dyn.torch.position.copy(th); dyn.torch.target.position.copy(SHEET); dyn.torch.intensity = 2.5;
    const focusOn = (p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
    look = t > T('Because') - .1 ? focusOn(V(197.2, .4, -5.2), 4, 2.2) : t > T('Whatever') - .1 ? focusOn(COP.clone().setY(1.5), 6, 1.2) : focusOn(COP.clone().setY(1.4), 3, 2.5);
    Object.assign(look, { sat: 1.15, lift: [.08 + (flashA ? .02 : 0), .08, .16 + (flashA ? 0 : .02)], bloom: .95, vignette: .32 });
  }
  for (const s of Object.values(smokes)) s.update(t);
  dyn.moonBeam.material.uniforms.uT.value = t;
  look.tint = GRADE[gk];
  if (where === 'outside') look.tint = flashA ? [1.04, .97, 1.0] : [.97, .98, 1.06];
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (t >= T('froze') - .04 && t < T('froze') - .04 + 2 / FPS) ? .35 : (t >= T('let') && t < T('let') + 2 / FPS) ? .3 : 0;
  look.captions = false;
  dyn.mem = mem; dyn.gk = gk;
  return look;
}
const GRADE = { house: [1, .98, 1.02], basement: [.96, .98, 1.05], mem: [1.1, 1.0, .86], outside: [1, .98, 1.03] };
const FACE = { house: [1, .99, .98], basement: [.97, .97, 1], mem: [1, .97, .9], outside: [.97, .97, 1] };

// the memory's film look ("3 YEARS AGO"), then the one-word captions on top
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx;
  if (dyn.mem) {
    const s = Wd / 1080, fi = Math.floor(t * FPS);
    g.save();
    for (let i = 0; i < 3; i++) if (hash(fi, i + 3) < .5) { g.fillStyle = 'rgba(255,240,210,.18)'; g.fillRect(hash(fi, i + 9) * Wd, 0, 2 * s, H); }
    for (let i = 0; i < 40; i++) { g.fillStyle = hash(fi * 40 + i, 1) < .5 ? 'rgba(255,240,220,.25)' : 'rgba(40,30,30,.25)'; g.fillRect(hash(fi * 40 + i, 2) * Wd, hash(fi * 40 + i, 3) * H, 3 * s, 3 * s); }
    g.font = `900 ${50 * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(40,24,20,.55)'; g.fillText('3 YEARS AGO', Wd / 2 + 4 * s, 260 * s + 4 * s);
    g.fillStyle = 'rgba(255,240,215,.92)'; g.fillText('3 YEARS AGO', Wd / 2, 260 * s);
    g.restore();
  }
  drawCaption(g, groups, t, Wd, H);
}
