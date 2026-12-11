// Ay (What if the Moon disappeared tonight?) — an English "what if" short in the egg-head style. The user's own script.
// Sets: BEACH (x 0: night sea, a tide post, the Moon, a wolf on a rock, birds, baby turtles), TOWN (x 300: a street that
// freezes, then burns) and SPACE (x 600: Earth, the Moon on a gravity tether, the wobble, the 90-degree tilt).
// No hard cuts: glides and whips.
import * as THREE from 'three';
import { stoneTex, woodTex, carpetTex, tileTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D, holedWall } from '/engine/src/vista.js';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, beam, glow, addBlend } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';

export const NAME = 'ay';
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

const INK = '#2a1a2c';
const XT = 300, XS = 600;
const SL = .06, ySand = z => SL * z;                         // the beach rises inland (+z)

// ---------------------------------------------------------------- TEXTURES
function nightSkyTex() {
  const [c, g] = cv(2048, 1024), R = rng(9);
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, D('#05071e')); gr.addColorStop(.3, D('#0d1442')); gr.addColorStop(.47, D('#24306e')); gr.addColorStop(.5, D('#3a4a8a')); gr.addColorStop(.52, D('#141a40')); gr.addColorStop(1, D('#0a0c22'));
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 1600; i++) { g.globalAlpha = .3 + R() * .7; g.fillStyle = R() < .15 ? D('#ffe6c8') : D('#eef2ff'); g.beginPath(); g.arc(R() * 2048, R() * 500, .6 + R() * 1.6, 0, 6.29); g.fill(); }
  g.globalAlpha = 1; g.fillStyle = D('#121a3a');                              // far headlands on the horizon
  for (let x = 0; x < 2048; x += 4) { const h = Math.max(0, 30 * Math.sin(x * .004 + 1) + 14 * Math.sin(x * .017)); g.fillRect(x, 512 - h, 5, h + 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function seaTex() {
  const [c, g] = cv(512, 512), R = rng(3);
  g.fillStyle = D('#1c3a78'); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) { const x = R() * 512, y = R() * 512, w = 30 + R() * 70; g.strokeStyle = D(R() < .5 ? '#3a64b0' : '#14306a', .9); g.lineWidth = 3 + R() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 8, x + w, y); g.stroke(); }
  return tx(c, [26, 18]);
}
function sandTex() {
  const [c, g] = cv(512, 512), R = rng(5);
  g.fillStyle = D('#c8a878'); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2500; i++) { g.fillStyle = D(R() < .5 ? '#b8986a' : '#d8bc8c', .7); g.fillRect(R() * 512, R() * 512, 2 + R() * 3, 2 + R() * 3); }
  for (let i = 0; i < 18; i++) { g.strokeStyle = D('#a88a60', .5); g.lineWidth = 3; const y = R() * 512; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y - 14, 340, y + 14, 512, y); g.stroke(); }
  return tx(c, [12, 6]);
}
function moonTex(face = false) {
  const S2 = 512, [c, g] = cv(S2, S2), R = rng(11), x = S2 / 2, r = 236;
  const gr = g.createRadialGradient(x - 60, x - 60, 20, x, x, r); gr.addColorStop(0, D('#fffbe8')); gr.addColorStop(1, D('#e2dcc0'));
  g.fillStyle = gr; g.beginPath(); g.arc(x, x, r, 0, 6.29); g.fill();
  g.save(); g.beginPath(); g.arc(x, x, r, 0, 6.29); g.clip();
  for (const [cx, cy, cr] of [[180, 170, 52], [330, 150, 30], [300, 330, 64], [150, 330, 34], [380, 260, 24], [230, 250, 20], [120, 240, 22], [260, 420, 28]]) {
    g.fillStyle = D('#c8c0a0'); g.beginPath(); g.arc(cx, cy, cr, 0, 6.29); g.fill();
    g.strokeStyle = D('#b0a888'); g.lineWidth = 5; g.stroke();
  }
  g.restore();
  g.strokeStyle = D(INK); g.lineWidth = 9; g.beginPath(); g.arc(x, x, r, 0, 6.29); g.stroke();
  if (face) {
    g.lineCap = 'round'; g.strokeStyle = D(INK); g.lineWidth = 14;
    for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 70, x - 10, 30, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    g.beginPath(); g.arc(x, x + 40, 70, .35, Math.PI - .35); g.stroke();
    g.fillStyle = D('#f0a0a0', .6); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 120, x + 50, 34, 20, 0, 0, 6.29); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Earth: an equirectangular painting. locked = the far future: the sunward half scorched, the other half ice
function earthTex(locked = false) {
  const [c, g] = cv(1024, 512), R = rng(locked ? 23 : 21);
  if (!locked) {
    g.fillStyle = D('#2a6ac8'); g.fillRect(0, 0, 1024, 512);
    const blob = (x, y, w, h, col) => { g.fillStyle = D(col); g.beginPath(); for (let k = 0; k <= 24; k++) { const a = k / 24 * 6.283, rr = 1 + .25 * Math.sin(a * 3 + x) + .15 * Math.sin(a * 5 + y); const px = x + Math.cos(a) * w * rr, py = y + Math.sin(a) * h * rr; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.fill(); };
    for (const [x, y, w, h] of [[200, 170, 90, 70], [250, 300, 50, 90], [520, 160, 80, 60], [560, 290, 60, 90], [760, 170, 130, 70], [850, 340, 60, 40], [420, 120, 40, 30]]) { blob(x, y, w, h, '#4a9a4a'); blob(x + 10, y + 5, w * .5, h * .4, '#a89058'); }
    g.fillStyle = D('#f4f8ff'); g.fillRect(0, 0, 1024, 34); g.fillRect(0, 478, 1024, 34);
    for (let i = 0; i < 40; i++) { g.fillStyle = D('#ffffff', .5); g.beginPath(); g.ellipse(R() * 1024, 60 + R() * 390, 30 + R() * 60, 6 + R() * 8, 0, 0, 6.29); g.fill(); }
  } else {
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, D('#e86a2a')); gr.addColorStop(.42, D('#d8a050')); gr.addColorStop(.5, D('#8a8a9a')); gr.addColorStop(.58, D('#d8e4f4')); gr.addColorStop(1, D('#f4f8ff'));
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    g.strokeStyle = D('#8a3a1a', .7); g.lineWidth = 3; for (let i = 0; i < 70; i++) { const x = R() * 1024, y = R() * 200; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 60, y + (R() - .5) * 40); g.lineTo(x + (R() - .5) * 80, y + (R() - .5) * 60); g.stroke(); }
    g.fillStyle = D('#a8c0e0', .6); for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(R() * 1024, 300 + R() * 200, 20 + R() * 50, 6 + R() * 10, 0, 0, 6.29); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function spaceTex() {
  const [c, g] = cv(2048, 1024), R = rng(31);
  g.fillStyle = D('#04040e'); g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 2600; i++) { g.globalAlpha = .25 + R() * .75; g.fillStyle = R() < .2 ? D('#ffe0c0') : R() < .4 ? D('#c0d0ff') : D('#ffffff'); g.beginPath(); g.arc(R() * 2048, R() * 1024, .5 + R() * 1.5, 0, 6.29); g.fill(); }
  g.globalAlpha = .15; for (let i = 0; i < 8; i++) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 220); gr.addColorStop(0, D(['#6a3a9a', '#2a4a9a', '#9a3a6a'][i % 3])); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(R() * 2048, R() * 1024); g.fillStyle = gr; g.fillRect(-220, -220, 440, 440); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function spriteTex(w, h, draw) { const [c, g] = cv(w, h); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// a wolf sitting, head up, howling at nothing; a question mark over it
function drawWolf(g, w, h) {
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = D(INK); g.lineWidth = 7;
  const body = '#6a6e88', light = '#9aa0b8';
  g.fillStyle = D(body);
  g.beginPath(); g.moveTo(150, 470); g.bezierCurveTo(120, 380, 160, 270, 230, 240); g.bezierCurveTo(300, 260, 330, 360, 330, 470); g.closePath(); g.fill(); g.stroke();   // sitting body
  g.beginPath(); g.moveTo(320, 450); g.quadraticCurveTo(420, 440, 410, 360); g.quadraticCurveTo(400, 420, 330, 420); g.fill(); g.stroke();    // tail
  g.beginPath(); g.ellipse(250, 200, 62, 54, -.4, 0, 6.29); g.fill(); g.stroke();                                // head
  g.beginPath(); g.moveTo(270, 170); g.lineTo(350, 128); g.lineTo(300, 205); g.closePath(); g.fill(); g.stroke(); // snout up
  for (const [x, y] of [[205, 160], [245, 140]]) { g.beginPath(); g.moveTo(x - 18, y + 14); g.lineTo(x - 6, y - 40); g.lineTo(x + 18, y + 6); g.closePath(); g.fill(); g.stroke(); }
  g.fillStyle = D(light); g.beginPath(); g.ellipse(250, 330, 34, 70, 0, 0, 6.29); g.fill();
  g.fillStyle = D(INK); g.beginPath(); g.arc(262, 185, 8, 0, 6.29); g.fill();
  g.lineWidth = 9; for (const x of [190, 280]) { g.beginPath(); g.moveTo(x, 420); g.lineTo(x, 478); g.stroke(); }
  g.fillStyle = D('#ffe060'); g.strokeStyle = D(INK); g.lineWidth = 8; g.font = '900 150px Arial, sans-serif'; g.textAlign = 'center';
  g.strokeText('?', 380, 140); g.fillText('?', 380, 140);
}
function drawBird(g, w, h, flap = 0) {
  g.strokeStyle = D('#e8ecff'); g.lineWidth = 9; g.lineCap = 'round';
  const y = h / 2, a = 20 + flap * 26;
  g.beginPath(); g.moveTo(8, y - a); g.quadraticCurveTo(w * .3, y - 10, w / 2, y + 6); g.quadraticCurveTo(w * .7, y - 10, w - 8, y - a); g.stroke();
}
function drawTurtle(g, w, h) {
  g.lineCap = 'round'; g.strokeStyle = D(INK); g.lineWidth = 5; const x = w / 2, y = h / 2;
  g.fillStyle = D('#5a8a5a');
  for (const [dx, dy] of [[-30, -28], [30, -28], [-30, 30], [30, 30]]) { g.beginPath(); g.ellipse(x + dx, y + dy, 16, 10, Math.atan2(dy, dx), 0, 6.29); g.fill(); g.stroke(); }
  g.beginPath(); g.ellipse(x, y - 52, 14, 18, 0, 0, 6.29); g.fill(); g.stroke();                    // head (toward -v = forward)
  g.fillStyle = D('#3a6a4a'); g.beginPath(); g.ellipse(x, y, 34, 40, 0, 0, 6.29); g.fill(); g.stroke();
  g.strokeStyle = D('#8ab88a'); g.lineWidth = 3; g.beginPath(); g.moveTo(x - 20, y - 14); g.lineTo(x + 20, y - 14); g.moveTo(x - 22, y + 12); g.lineTo(x + 22, y + 12); g.moveTo(x, y - 38); g.lineTo(x, y + 38); g.stroke();
}
function drawPost(g, w, h) {
  g.fillStyle = D('#8a6a4a'); g.fillRect(0, 0, w, h);
  g.fillStyle = D('#f2ead8'); g.font = '900 34px Arial, sans-serif'; g.textAlign = 'center';
  for (let k = 0; k < 9; k++) { const y = 40 + k * 60; g.fillRect(8, y, w - 16, 6); }
  g.fillStyle = D('#ff5a4a'); g.fillText('HIGH', w / 2, 150); g.fillStyle = D('#ffd84a'); g.fillText('LOW', w / 2, 400);
}

// ---------------------------------------------------------------- BEACH (x 0)
const MOON = V(5, 16, -60), POST = V(1.7, 0, -1.4), ROCK = V(-3.6, 0, 1.2);
function buildBeach(scene) {
  const g = new THREE.Group(); scene.add(g);
  const drum = new THREE.Mesh(new THREE.SphereGeometry(75, 48, 24), new THREE.MeshBasicMaterial({ map: nightSkyTex(), side: THREE.BackSide, fog: false }));
  drum.position.y = 0; drum.userData.noShadow = true; g.add(drum); dyn.drumM = drum.material;
    dyn.seaM = new THREE.MeshLambertMaterial({ map: seaTex(), emissive: '#0a1430' });
  dyn.sea = new THREE.Mesh(new THREE.PlaneGeometry(160, 100), dyn.seaM); dyn.sea.rotation.x = -Math.PI / 2; dyn.sea.position.set(0, 0, -40); dyn.sea.userData.noShadow = true; g.add(dyn.sea);
  // the moon's path on the water
  { const [c, gg] = cv(128, 512), R = rng(8); for (let i = 0; i < 260; i++) { const y = R() * 512, k = y / 512; gg.fillStyle = `rgba(255,248,220,${.15 + .6 * k})`; gg.fillRect(64 - (20 + 40 * k) * R(), y, 10 + 40 * R() * k, 3); }
    dyn.pathM = addBlend(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, color: HDR(1.2, 1.2, 1.2) }));
    dyn.path = new THREE.Mesh(new THREE.PlaneGeometry(6, 78), dyn.pathM); dyn.path.rotation.x = -Math.PI / 2; dyn.path.position.set(3.6, .02, -40); dyn.path.layers.set(1); g.add(dyn.path); }
  // the sand: a slope rising inland
  const sg = new THREE.PlaneGeometry(70, 40, 70, 40); sg.rotateX(-Math.PI / 2); sg.translate(0, 0, 14);
  const p = sg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, ySand(p.getZ(i))); sg.computeVertexNormals();
  const sand = new THREE.Mesh(sg, painted(sandTex())); g.add(sand);
  // the tide post
  { const m = screenCard(.16, 1.8, 96, drawPost, { gain: .9 }); m.paint('0'); m.position.set(POST.x, .2, POST.z); g.add(m); m.layers.set(0);
    box(.18, 1.8, .14, flat('#6a4a32'), POST.x, .2, POST.z - .08, g); }
  // a rock for the wolf, two palms, a few shells
  { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(.8, 0), flat('#5a5a6a')); r.scale.set(1.3, .7, 1); r.position.set(ROCK.x, ySand(ROCK.z) + .25, ROCK.z); g.add(r); }
  for (const [x, z, lean] of [[-6, 6, .25], [5.5, 8, -.2]]) {
    const pg = new THREE.Group(); pg.position.set(x, ySand(z), z); g.add(pg);
    let px = 0, py = 0;
    for (let k = 0; k < 8; k++) { const s = cyl(.13 - k * .008, .15 - k * .008, .55, flat(k % 2 ? '#7a5a3a' : '#8a6a44'), px, py + .27, 0, pg, 10); s.rotation.z = -lean * .5; px += lean * .18; py += .52; }
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, lf = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6), flat(k % 2 ? '#2a6a3a' : '#357a45')); lf.scale.set(1.3, .1, .32); lf.position.set(px + Math.cos(a) * 1.0, py - .2, Math.sin(a) * 1.0); lf.rotation.y = -a; lf.rotation.z = -.35; pg.add(lf); }
  }
  // the Moon: a drawn disc, a halo
  dyn.moonTex = moonTex(false); dyn.moonFace = moonTex(true);
  dyn.moonM = new THREE.SpriteMaterial({ map: dyn.moonTex, fog: false, color: HDR(.92, .92, .9), transparent: true, alphaTest: .05 });
  dyn.moon = new THREE.Sprite(dyn.moonM); dyn.moon.position.copy(MOON); dyn.moon.scale.setScalar(12); g.add(dyn.moon);
  dyn.moonGlow = glow(scene, [MOON.x, MOON.y, MOON.z + 1], '#c8d4ff', 26, .35);
  // the wolf
  dyn.wolf = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(460, 500, drawWolf), color: new THREE.Color(.85, .88, 1.0), transparent: true, alphaTest: .1 }));
  dyn.wolf.center.set(.5, 0); dyn.wolf.scale.set(1.15, 1.25, 1); dyn.wolf.position.set(ROCK.x, ySand(ROCK.z) + .72, ROCK.z); g.add(dyn.wolf);
  // birds, turtles
  const bt = [0, 1].map(f => spriteTex(128, 64, (gg, w, h) => drawBird(gg, w, h, f)));
  dyn.birds = []; for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bt[0], transparent: true, alphaTest: .1 })); s.scale.set(.5, .25, 1); s.userData.tex = bt; g.add(s); dyn.birds.push(s); }
  const tt = spriteTex(128, 160, drawTurtle);
  dyn.turtles = []; const R = rng(55);
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.36, .45), new THREE.MeshBasicMaterial({ map: tt, transparent: true, alphaTest: .4, color: new THREE.Color(.8, .85, .95) })); m.rotation.x = -Math.PI / 2; m.userData = { x: -1.6 + R() * 3.2, z: -1.2 + R() * 1.4, sp: .35 + R() * .25, wig: R() * 6, a: (R() - .5) * .8 }; m.userData.noShadow = true; g.add(m); dyn.turtles.push(m); }
  const L = new THREE.Group(); scene.add(L);
  dyn.moonL = keySpot('#b8c4ff', 1.6, [MOON.x * .2, 14, -18], [0, 0, 2], .5, { near: 4, far: 50 }); L.add(dyn.moonL, dyn.moonL.target);
  sets.beach = { g, L };
  shadows(g); sand.castShadow = false;
}

// ---------------------------------------------------------------- TOWN (x 300): freezes, then burns
function houseTex(base, seed) {
  const [c, g] = cv(256, 256), R = rng(seed);
  g.fillStyle = D(base); g.fillRect(0, 0, 256, 256);
  for (const [x, y] of [[40, 50], [150, 50], [40, 150]]) { g.fillStyle = D('#3a3a5a'); g.fillRect(x, y, 64, 64); g.strokeStyle = D('#f2ead8'); g.lineWidth = 6; g.strokeRect(x, y, 64, 64); g.beginPath(); g.moveTo(x + 32, y); g.lineTo(x + 32, y + 64); g.stroke(); }
  g.fillStyle = D(shade(base, .55)); g.fillRect(156, 140, 56, 116); g.strokeStyle = D(INK); g.lineWidth = 4; g.strokeRect(156, 140, 56, 116);
  void R; return tx(c);
}
function crackTex() {
  const [c, g] = cv(512, 512), R = rng(77);
  g.fillStyle = D('#a8784a'); g.fillRect(0, 0, 512, 512);
  g.strokeStyle = D('#5a3a22'); g.lineWidth = 4;
  for (let i = 0; i < 60; i++) { let x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - .5) * 90; y += (R() - .5) * 90; g.lineTo(x, y); } g.stroke(); }
  return tx(c, [10, 10]);
}
function townSky(burn) {
  const [c, g] = cv(1024, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  if (burn) { gr.addColorStop(0, D('#b8301a')); gr.addColorStop(.5, D('#f08a3a')); gr.addColorStop(1, D('#ffc070')); }
  else { gr.addColorStop(0, D('#8a9ab8')); gr.addColorStop(.5, D('#c8d4e4')); gr.addColorStop(1, D('#e8eef4')); }
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildTown(scene) {
  const g = new THREE.Group(); scene.add(g);
  dyn.tsky = [townSky(false), townSky(true)];
  dyn.tdomeM = new THREE.MeshBasicMaterial({ map: dyn.tsky[0], side: THREE.BackSide, fog: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), dyn.tdomeM); dome.position.set(XT, 0, 0); g.add(dome);
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), painted(stoneTex({ base: '#8a8a90', bw: 128, bh: 128, rep: [20, 20] }))); gm.rotation.x = -Math.PI / 2; gm.position.set(XT, 0, 0); g.add(gm);
  dyn.snowG = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), flat('#f0f4fa')); dyn.snowG.rotation.x = -Math.PI / 2; dyn.snowG.position.set(XT, .01, 0); g.add(dyn.snowG);
  dyn.crackG = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), painted(crackTex())); dyn.crackG.rotation.x = -Math.PI / 2; dyn.crackG.position.set(XT, .012, 0); g.add(dyn.crackG);
  dyn.snowCaps = []; const cols = ['#e8a0a0', '#a0c8e8', '#e8d890', '#a8d8a8', '#d0a8e0', '#f0c0a0'];
  let k = 0;
  for (const side of [-1, 1]) for (let z = -16; z <= 4; z += 4.2) {
    const x = XT + side * 4.3, col = cols[k % 6];
    const hm = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3, 3.6), painted(houseTex(col, k))); hm.position.set(x, 1.5, z); hm.rotation.y = -side * Math.PI / 2; g.add(hm);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 3.8, 3), flat(shade(col, .6))); roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.position.set(x, 3.5, z); roof.scale.set(1, 1, .75); g.add(roof);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 3.9, 3), flat('#f8fbff')); cap.rotation.copy(roof.rotation); cap.position.set(x, 3.56, z); cap.scale.set(1, 1, .75); g.add(cap); dyn.snowCaps.push(cap);
    k++;
  }
  // a tree and a lamp post
  cyl(.12, .16, 1.8, flat('#6a4a32'), XT + 1.8, .9, -3, g, 10);
  dyn.leaves = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 10), flat('#3a8a4a')); dyn.leaves.position.set(XT + 1.8, 2.3, -3); g.add(dyn.leaves);
  cyl(.05, .06, 3.2, flat('#2a2a34'), XT - 1.9, 1.6, -1.5, g, 8); box(.3, .2, .3, flat('#ffe8b0'), XT - 1.9, 3.25, -1.5, g);
  // the sun of the burning year
  dyn.sun = new THREE.Sprite(addBlend(new THREE.SpriteMaterial({ map: spriteTex(256, 256, (gg, w, h) => { const gr = gg.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(.3, 'rgba(255,220,120,1)'); gr.addColorStop(.36, 'rgba(255,160,60,.6)'); gr.addColorStop(1, 'rgba(255,100,20,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, w, h); }), fog: false, depthWrite: false })));
  dyn.sun.position.set(XT + 6, 16, -45); dyn.sun.scale.setScalar(26); g.add(dyn.sun);
  const L = new THREE.Group(); scene.add(L);
  dyn.townSun = new THREE.DirectionalLight('#dfe8ff', 1.2); dyn.townSun.position.set(XT + 8, 14, -10); dyn.townSun.target.position.set(XT, 0, 0); dyn.townSun.castShadow = true;
  dyn.townSun.shadow.mapSize.set(2048, 2048); Object.assign(dyn.townSun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 }); dyn.townSun.shadow.bias = -.0006;
  L.add(dyn.townSun, dyn.townSun.target);
  sets.town = { g, L };
  shadows(g);
}

// ---------------------------------------------------------------- SPACE (x 600)
const E = V(XS, 0, 0), OU = V(.75, 0, .66).multiplyScalar(1.7), OV = V(0, 1, 0).multiplyScalar(1.7);
function buildSpace(scene) {
  const g = new THREE.Group(); scene.add(g);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.MeshBasicMaterial({ map: spaceTex(), side: THREE.BackSide, fog: false })); sky.position.copy(E); g.add(sky);
  dyn.tilt = new THREE.Group(); dyn.tilt.position.copy(E); g.add(dyn.tilt);
  dyn.earth = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshLambertMaterial({ map: earthTex(false), emissive: '#0a1430' })); dyn.tilt.add(dyn.earth);
  dyn.earth2M = new THREE.MeshLambertMaterial({ map: earthTex(true), transparent: true, opacity: 0, emissive: '#1a2238' });
  dyn.earth2 = new THREE.Mesh(new THREE.SphereGeometry(1.004, 64, 32), dyn.earth2M); dyn.tilt.add(dyn.earth2);
  dyn.coverM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
  dyn.cover = new THREE.Mesh(new THREE.SphereGeometry(1.008, 48, 24), dyn.coverM); dyn.tilt.add(dyn.cover);
  { const a = cyl(.014, .014, 2.9, new THREE.MeshBasicMaterial({ color: HDR(1.3, 1.3, 1.4) }), 0, 0, 0, dyn.tilt, 8); a.userData.noShadow = true; }
  const atm = glow(scene, [E.x, E.y, E.z], '#6aa8ff', 3.0, .35); void atm;
  dyn.smoon = new THREE.Mesh(new THREE.SphereGeometry(.27, 32, 16), new THREE.MeshLambertMaterial({ map: moonTex(false) })); g.add(dyn.smoon);
  // the gravity tether: a glowing striped tube
  { const [c, gg] = cv(64, 256); for (let y = 0; y < 256; y += 32) { gg.fillStyle = 'rgba(140,220,255,1)'; gg.fillRect(0, y, 64, 18); }
    dyn.tetT = new THREE.CanvasTexture(c); dyn.tetT.wrapS = dyn.tetT.wrapT = THREE.RepeatWrapping; dyn.tetT.repeat.set(1, 6);
    dyn.tetM = addBlend(new THREE.MeshBasicMaterial({ map: dyn.tetT, transparent: true, depthWrite: false, color: HDR(1.4, 1.6, 1.8) }));
    dyn.tether = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1, 8, 1, true), dyn.tetM); dyn.tether.layers.set(1); g.add(dyn.tether); }
  dyn.ssun = new THREE.Sprite(addBlend(new THREE.SpriteMaterial({ map: spriteTex(256, 256, (gg, w, h) => { const gr = gg.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(.25, 'rgba(255,230,150,1)'); gr.addColorStop(.32, 'rgba(255,190,90,.5)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, w, h); }), depthWrite: false })));
  dyn.ssun.position.set(E.x + 34, 6, 20); dyn.ssun.scale.setScalar(16); g.add(dyn.ssun);
  const L = new THREE.Group(); scene.add(L);
  dyn.sunL = new THREE.DirectionalLight('#fff4e0', 2.6); dyn.sunL.position.set(E.x + 34, 6, 20); dyn.sunL.target.position.copy(E); L.add(dyn.sunL, dyn.sunL.target);
  sets.space = { g, L };
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { hat: 'hair', hairColor: '#2a2a30', cloth: '#3a9a8a', clothDark: '#2a6a60', height: 1.76 },
};

// ---------------------------------------------------------------- WORDS (by index into voice/words.json)
// 0 What 3 Moon 4 disappeared 5 tonight 6 At 8 nothing 10 happen 11 You 14 notice 15 until 17 looked 20 ocean 21 The 22 tides
// 24 stop 25 The 26 water 28 rise 30 fall 31 anymore 32 But 36 scary 37 part 38 The 39 Moon 42 holding 43 Earth 44 steady
// 46 billions 48 years 49 Without 50 it 52 planet 56 wobble 57 Slowly 59 first 60 Then 61 more 63 more 64 Seasons 67 crazy
// 68 One 69 year 71 city 73 freeze 74 The 75 next 78 burn 79 And 81 nights 82 They 85 darker 88 humans 91 seen 92 No
// 93 moonlight 94 Only 95 black 96 Animals 98 hunt 101 Moon 104 lost 105 Birds 107 fly 109 circles 110 Turtles 112 crawl
// 114 wrong 115 way 116 And 117 millions 119 years 122 Earth 124 tilt 126 far 129 sun 130 never 131 sets 133 one 134 side
// 135 And 136 never 137 rises 140 other 141 So 142 next 143 time 145 see 147 Moon 148 say 149 thank 150 you
let T, TE;
const THUMB = typeof location !== 'undefined' && /[?&]thumb=1/.test(location.search);
const NOCAP = typeof location !== 'undefined' && /[?&]nocap=1/.test(location.search);
const MB = V(0, 0, 4.2), MT = V(XT, 0, 1.6);

// ---------------------------------------------------------------- CAMERA
function cameraPath() {
  const mf = ySand(MB.z) + 1.56;
  const keys = [
    // the beach, the Moon; it vanishes
    { t: 0, pos: [-.9, 1.45, 8.4], look: [1.8, 5.0, -40], fov: 56, creep: .1, drift: .01 },
    // "At first, nothing would happen": his face
    { t: T(7) + .2, dur: 1.2, pos: [.4, mf + .05, 6.5], look: [MB.x, mf, MB.z], fov: 48, creep: .12, drift: .004 },
    // the ocean; the tide post; the tides stop
    { t: T(17) + .1, dur: 1.2, pos: [.9, 1.15, 2.6], look: [POST.x, .35, POST.z - 1.0], fov: 50, creep: .1, drift: .004 },
    { t: T(25), dur: 1.0, pos: [1.15, .9, 1.6], look: [POST.x, .3, POST.z], fov: 46, creep: .1, drift: .003 },
    // "But that's not the scary part"
    { t: T(32) + .2, dur: .9, pos: [-.4, mf + .05, 6.5], look: [MB.x, mf, MB.z], fov: 46, creep: .12, drift: .003 },
    // space: the Moon holds Earth steady
    { t: T(38), dur: .4, move: 'whip', pos: [XS + .2, .9, 7.8], look: [XS + .3, .1, 0], fov: 40, creep: .1, drift: .004 },
    // without it: the wobble, slow, then more and more; the seasons go crazy
    { t: T(52), dur: 1.4, pos: [XS, .5, 5.4], look: [XS, 0, 0], fov: 42, creep: .1, drift: .003 },
    { t: T(64) + .2, dur: 1.2, pos: [XS + .3, .3, 4.0], look: [XS, 0, 0], fov: 44, creep: .12, drift: .003 },
    // the town: freezing
    { t: T(68), dur: .4, move: 'whip', pos: [XT + .9, 1.75, 6.6], look: [XT, 1.5, -4], fov: 52, creep: .1, drift: .005 },
    { t: T(72), dur: 1.0, pos: [XT + .3, 1.65, 3.5], look: [MT.x, 1.55, MT.z], fov: 50, creep: .1, drift: .003 },
    // burning
    { t: T(74) + .1, dur: .4, move: 'whip', pos: [XT - .9, 1.4, 6.4], look: [XT + .6, 3.2, -8], fov: 56, creep: .1, drift: .004 },
    // the nights: no Moon, only black
    { t: T(79), dur: .4, move: 'whip', pos: [-1.6, 1.6, 9.0], look: [1.0, 4.0, -30], fov: 56, creep: .08, drift: .006 },
    { t: T(93), dur: 3.0, pos: [-1.2, 1.55, 7.6], look: [1.0, 4.2, -30], fov: 54, creep: .08, drift: .004 },
    // the animals: the wolf, the birds, the turtles
    { t: T(96) + .2, dur: 1.0, pos: [-2.5, 1.25, 4.4], look: [ROCK.x, 1.2, ROCK.z], fov: 50, creep: .1, drift: .003 },
    { t: T(105) + .1, dur: 1.0, pos: [.2, 1.3, 6.4], look: [0, 4.6, -2], fov: 56, creep: .1, drift: .004 },
    { t: T(110), dur: 1.0, pos: [.2, 1.6, 2.9], look: [0, .05, .6], fov: 50, creep: .1, drift: .003 },
    // space again: millions of years; Earth tilts all the way; one side always day, the other always night
    { t: T(116), dur: .4, move: 'whip', pos: [XS, .4, 5.2], look: [XS, 0, 0], fov: 44, creep: .1, drift: .003 },
    { t: T(129), dur: 1.6, pos: [XS + 3.0, .7, 2.2], look: [XS, 0, 0], fov: 46, creep: .08, drift: .002 },
    { t: T(135), dur: 1.6, pos: [XS + .3, .6, 3.9], look: [XS, 0, 0], fov: 46, creep: .06, drift: .002 },
    { t: T(139), dur: 1.6, pos: [XS - 3.0, .5, 2.3], look: [XS, 0, 0], fov: 46, creep: .06, drift: .002 },
    // the beach: the Moon is back; thank you
    { t: T(141), dur: .4, move: 'whip', pos: [.65, 1.0, 8.4], look: [2.4, 7.0, -60], fov: 56, creep: .08, drift: .004 },
  ];
  for (let i = 1; i < keys.length; i++) if (keys[i].t <= keys[i - 1].t) throw new Error('camera keys out of order at ' + i);
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(T(5) - .05, .35); cp.kick(T(50), .4); cp.kick(T(141) + .45, .3);
  return cp;
}
const WHIPS = () => [T(38) - .2, T(68) - .2, T(74) - .1, T(79) - .2, T(116) - .2, T(141) - .2];

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  groups = groupWords(ctx.words);
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.8) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#05071e');
  buildBeach(scene); buildTown(scene); buildSpace(scene);
  dyn.hemi = new THREE.HemisphereLight('#7c8cf0', '#3a3060', 1.0); scene.add(dyn.hemi);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  smokes.snow = new Smoke(scene, { color: '#ffffff', maxPoints: 500, H: ctx.H, near: .3 });
  smokes.snow.wisps.push({ n: 420, size: .05, alpha: .9, speed: .12, on: t => t > T(67) && t < T(74) + .1, path: (u, t, i) =>
    [XT - 6 + hash(i, 1) * 12 + Math.sin(t + i) * .2, 6 - u * 6.5, -8 + hash(i, 2) * 15] });
  smokes.heat = new Smoke(scene, { color: '#3a2a2a', maxPoints: 200, H: ctx.H });
  smokes.heat.wisps.push({ n: 120, size: 2.2, alpha: .25, speed: .05, on: t => t > T(74) && t < T(79), path: (u, t, i) =>
    [XT - 8 + hash(i, 3) * 16 + u * 2, 3 + u * 14, -20 - hash(i, 4) * 15] });
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['tides', 15], ['space', 38], ['wobble', 49], ['town', 68], ['burn', 74], ['night', 79], ['animals', 96], ['future', 116], ['end', 141]])
    cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIPS()) cue(w - .2, 'whoosh');
  cue(0, 'wind', { dur: T(38), g: .35 });
  cue(T(4), 'rise', { dur: T(5) - T(4) + .1, g: .7 }); cue(T(5) - .05, 'boom', { g: .9 });
  cue(T(22), 'thud', { g: .5 }); cue(T(49), 'rise', { dur: .7, g: .7 }); cue(T(50), 'boom', { g: 1.0 });
  cue(T(60), 'drone', { dur: T(68) - T(60), g: .8 });
  cue(T(68), 'wind', { dur: T(74) - T(68), g: 1.0 }); cue(T(74) + .1, 'fire', { dur: T(79) - T(74), g: .8 });
  cue(T(79), 'heart', { dur: T(96) - T(79) }); cue(T(94), 'boom', { g: .6 });
  cue(T(96), 'wind', { dur: T(116) - T(96), g: .35 });
  cue(T(122), 'rise', { dur: T(126) - T(122), g: .8 }); cue(T(126), 'boom', { g: .9 });
  cue(T(141) + .4, 'ping', { g: .6 });
}

// ---------------------------------------------------------------- PER FRAME
const focusOn = (cam, p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const A = i => T(i) - 2 / FPS;
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  for (const c of Object.values(cast)) c.hide();
  const set = cam.position.x > XS - 150 ? 'space' : cam.position.x > XT - 150 ? 'town' : 'beach';
  // ---- the Moon: gone at "tonight", back at "So"
  const pop = (a) => { const u = (t - a) / .3; return u < 0 ? 1 : u > 1 ? 0 : (u < .3 ? 1 + .3 * u / .3 : 1.09 * (1 - (u - .3) / .7)); };
  const back = t > T(141) + .3 ? Math.min(1, (t - T(141) - .3) / .35) : 0;
  const mk = t < T(141) ? pop(T(5) - .05) : back < 1 ? back * (1 + .15 * Math.sin(back * Math.PI)) : 1;
  dyn.moon.scale.setScalar(12 * Math.max(.001, mk)); dyn.moon.visible = mk > .01; dyn.moonGlow.visible = mk > .01;
  dyn.moonM.map = t > T(149) - .1 ? dyn.moonFace : dyn.moonTex;
  const moonOn = mk > .5;
  dyn.pathM.opacity = moonOn ? 1 : 0; dyn.path.visible = moonOn;
  // ---- the sea: tides (sped up) until "stop", then dead still
  const stop = T(22) + .3, tt = Math.min(t, stop);
  const wl = .16 * Math.sin(tt * 2.4 - .64 - stop * 2.4 + 6.283 * 3);
  dyn.sea.position.y = wl; dyn.path.position.y = wl + .02;
  dyn.seaM.map.offset.set(tt * .02, tt * .05);
  dyn.sunL.visible = set === 'space'; dyn.townSun.visible = set === 'town'; dyn.moonL.visible = set === 'beach';
  // ---- light by set and moment
  const night = t > T(79) && t < T(141);
  const black = night ? ramp(t, T(94) - .1, T(95)) * (1 - ramp(t, T(96), T(96) + .5)) : 0;
  if (set === 'beach') {
    dyn.hemi.color.set('#7c8cf0'); dyn.hemi.groundColor.set('#3a3060');
    dyn.hemi.intensity = moonOn ? .95 : night ? (t > T(96) ? .85 : lerpN(.55, .4, ramp(t, T(79), T(85)))) : .75;
    dyn.moonL.intensity = moonOn ? 1.6 : .15;
    dyn.drumM.color.copy(moonOn ? HDR(1, 1, 1) : night ? HDR(.55, .55, .65) : HDR(.8, .8, .9));
  } else if (set === 'town') {
    const burn = t > T(74);
    dyn.tdomeM.map = dyn.tsky[burn ? 1 : 0];
    dyn.hemi.color.set(burn ? '#ffc890' : '#e8f0ff'); dyn.hemi.groundColor.set(burn ? '#8a4a2a' : '#8a90a8'); dyn.hemi.intensity = burn ? 1.0 : 1.1;
    dyn.townSun.color.set(burn ? '#ffb070' : '#dfe8ff'); dyn.townSun.intensity = burn ? 2.4 : 1.0;
    dyn.snowG.visible = !burn; dyn.crackG.visible = burn; for (const c of dyn.snowCaps) c.visible = !burn;
    dyn.leaves.material.color.set(burn ? '#8a6a2a' : '#e8eef6'); dyn.sun.visible = burn;
  } else {
    dyn.hemi.color.set('#4a5a9a'); dyn.hemi.groundColor.set('#101020'); dyn.hemi.intensity = .25;
  }
  // ---- space: the Moon on its tether; the wobble; the tilt
  const ang = (t - T(38)) * .5 + .3, mp = E.clone().addScaledVector(OU, Math.cos(ang)).addScaledVector(OV, Math.sin(ang));
  const sm = t < T(116) ? pop(T(50)) : 0;
  dyn.smoon.position.copy(mp); dyn.smoon.scale.setScalar(Math.max(.001, sm)); dyn.smoon.visible = sm > .01;
  const tetA = t < T(50) ? 1 : 0;
  { const a = E.clone(), b = mp, d = b.clone().sub(a), L = d.length(); dyn.tether.position.copy(a).addScaledVector(d, .5); dyn.tether.scale.set(1, L, 1);
    dyn.tether.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); dyn.tether.visible = tetA > 0; dyn.tetT.offset.y = -t * 1.5; }
  const amp = t < T(50) ? 0 : t < T(116) ? lerpN(.08, .55, ramp(t, T(57), T(63))) + .35 * ramp(t, T(64), T(66)) : 0;
  const wf = t < T(64) ? 1.6 : 3.2;
  const tiltF = t > T(116) ? ramp(t, T(122), T(126) + .4) : 0;
  dyn.tilt.rotation.set(amp * Math.cos(t * wf), 0, lerpN(-.41, -Math.PI / 2, tiltF) + amp * Math.sin(t * wf));
  const spin = t > T(126) + .4 ? (T(126) + .4) * .5 + (t - T(126) - .4) * .5 : t * .5;
  dyn.earth.rotation.y = spin; dyn.earth2.rotation.y = spin;
  dyn.earth2M.opacity = t > T(116) ? ramp(t, T(124), T(128)) : 0;
  const crazy = t > T(64) && t < T(68) ? Math.abs(Math.sin((t - T(64)) * 6)) : 0;
  dyn.coverM.color.set(Math.sin((t - T(64)) * 3) > 0 ? '#f4f8ff' : '#ff7a2a'); dyn.coverM.opacity = .35 * crazy;
  // ---- him
  const man = cast.man;
  let md = null, mpos = MB;
  if (set === 'beach' && !(t > T(17) && t < T(32) - .5) && !(t > T(96) && t < T(116)) && !(t > T(79) && t < T(96))) {
    md = { expr: 'neutral', look: 0, lookY: 0, armL: [14, 20], armR: [14, 20], blink: bl(1), lit: 1, shade: '#c8ccf0', rim: { color: '#c8d4ff', a: .3 } };
    if (t < T(6)) { md.back = true; }
    else if (t < T(17)) { md.look = .5 * Math.sin((t - T(6)) * 1.6); md.gazeX = md.look * 1.6; md.expr = t < T(11) ? 'neutral' : 'smile'; md.armL = [40, 60]; md.armR = [40, 60]; if (t > T(8) && t < T(11)) { md.armL = [55, 95]; md.armR = [55, 95]; } }
    else if (t < T(38)) { md.expr = 'worried'; md.brow = .8; md.look = -.2; md.gazeX = -.4; md.lookY = -.1; }
    else { md.back = true; md.lookY = -.6; if (t > T(148) - .1) { md.armR = [165 + 15 * Math.sin(t * 12), 25]; } }
    mpos = MB;
  }
  if (set === 'town') {
    const burn = t > T(74);
    md = { expr: 'worried', look: .1, lookY: 0, armL: burn ? [14, 20] : [60, 125], armR: burn ? [150, 120] : [60, 125], blink: bl(2), lit: 1, shade: burn ? '#f0c8a8' : '#c8d8f0', rim: { color: burn ? '#ffb070' : '#ffffff', a: .3 } };
    if (!burn) { md.lean = 2.5 * Math.sin(t * 40); md.brow = .7; }
    else { md.expr = 'surprised'; md.sweat = 1; md.lookY = -.3; md.gazeY = -.5; }
    mpos = MT;
  }
  if (md) { man.show(); const y = set === 'beach' ? ySand(mpos.z) : 0; man.place(mpos.x, y, mpos.z, cam, set === 'town' ? (t > T(74) ? [1.05, .92, .82] : [.88, .94, 1.08]) : [.85, .88, 1.0]); man.draw(md); man.castFrom(set === 'town' ? dyn.townSun.position : V(MOON.x * .2, 14, -18)); }
  // ---- the animals
  dyn.wolf.visible = t > T(96) - .5 && t < T(116);
  const bw = t > T(104) && t < T(116);
  dyn.birds.forEach((b, i) => {
    b.visible = bw; const a = t * (1.1 + i * .05) + i * .7, r = 1.6 + (i % 3) * .5;
    b.position.set(Math.cos(a) * r, 4.4 + Math.sin(a * 2 + i) * .3 + (i % 3) * .3, -2 + Math.sin(a) * r * .6);
    b.material.map = b.userData.tex[Math.floor(t * 8 + i) % 2];
  });
  dyn.turtles.forEach(tu => {
    const u = tu.userData, on = t > T(109) && t < T(116); tu.visible = on;
    const d = on ? (t - T(109)) * u.sp : 0;
    const x = u.x + Math.sin(u.a) * d, z = u.z + Math.cos(u.a) * d;
    tu.position.set(x, ySand(z) + .012, z); tu.rotation.z = Math.PI + u.a + .15 * Math.sin(t * 9 + u.wig);   // heading inland, away from the sea
  });
  for (const s of Object.values(smokes)) s.update(t);
  // ---- the look of the frame
  let look;
  if (set === 'space') look = { focus: cam.position.distanceTo(E), coc: 2, range: 2 };
  else if (set === 'town') look = focusOn(cam, V(MT.x, 1.5, MT.z), 2, 1.5);
  else if (t > T(17) && t < T(32)) look = focusOn(cam, V(POST.x, .4, POST.z), 3, 1.0);
  else if (t > T(96) && t < T(105)) look = focusOn(cam, V(ROCK.x, 1.1, ROCK.z), 3, .8);
  else if (t > T(109) && t < T(116)) look = focusOn(cam, V(0, .1, .6), 3, .8);
  else if (t < T(6) || t > T(141) || (t > T(79) && t < T(96)) || (t > T(104) && t < T(110))) look = { focus: 20, coc: 1, range: 40 };
  else look = focusOn(cam, V(MB.x, 1.7, MB.z), 3, .8);
  Object.assign(look, { sat: 1.1, lift: [.04, .04, .08], bloom: 1.0, vignette: .38 });
  const k = 1 - .85 * black;
  look.tint = set === 'town' ? (t > T(74) ? [1.06, .98, .9] : [.95, 1.0, 1.08]) : [k, k, k * 1.02];
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (t >= T(5) - .05 && t < T(5) - .05 + 2 / FPS) ? .3 : (t >= T(50) && t < T(50) + 2 / FPS) ? .25 : (t >= T(141) + .3 && t < T(141) + .3 + 2 / FPS) ? .2 : 0;
  look.captions = false;
  return look;
}

// the captions, a SUBSCRIBE button at the end
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  drawCaption(g, groups, t, Wd, H);
  const t0 = TE(150) + .15;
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
