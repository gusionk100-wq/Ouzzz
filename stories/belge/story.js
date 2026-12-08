// Belge (The Certificate) — an English thriller short in the egg-head style, in two parts rendered as ONE video
// (the user cuts it at "Follow for Part 2"; part 2 opens on "The man slowly turned toward the door" and stands alone).
// A man gets his own death certificate for tomorrow 9:43 AM; a woman on the number says leave, no police; at the
// station they show him CCTV of himself killing everyone tomorrow; lights out; "It's an order"; three knocks.
// Part 2: an officer with his face; a second certificate (the woman's name, "SUBJECT 48: SUCCESSFUL"); 47 versions
// in a lab; the TV goes live: the lobby, every officer down, "him" holding a little girl's hand; she turns: his face.
// Sets (x): HOUSE 0 · CALLER 100 (the woman's dark room) · STREET 200 (station front) · LOBBY 300 (also the CCTV view)
//   · ROOM 400 (interrogation) · LAB 500 (the pods).
// Every cue is pinned to a word INDEX of voice/words.json (T(i) = start of word i): many words repeat here.
// Glitch rules kept on purpose: no flash frames, no whip past a bright lamp or window, cuts between sets, no camera
// looking straight down (lookAt is singular there), no coplanar faces.
import * as THREE from 'three';
import { woodTex, stoneTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D } from '/engine/src/vista.js';
import { Toon, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';

export const NAME = 'belge';
export const FPS = 30;
export let DUR = 193;
export const CUES = [];

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const hash = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
let WD, groups, T, TE;
let cast = {}, dyn = {}, sets = {};

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tx(c, rep = [1, 1]) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
const box = (w, h, d, m, x, y, z, g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const cyl = (r0, r1, h, m, x, y, z, g, seg = 24) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); g.add(b); return b; };
const ball = (r, m, x, y, z, g) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); b.position.set(x, y, z); g.add(b); return b; };
const plane = (w, h, m, x, y, z, g, ry = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); return p; };
const glowM = (r, g, b) => new THREE.MeshBasicMaterial({ color: HDR(r, g, b) });
function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (/Box|Cylinder|Sphere|Cone/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
function spot(color, intensity, pos, target, angle, { penumbra = .45, size = 2048 } = {}) {
  const l = new THREE.SpotLight(color, intensity, 0, angle, penumbra, 0);
  l.position.set(...pos); l.target.position.set(...target); l.castShadow = true;
  l.shadow.mapSize.set(size, size); l.shadow.camera.near = .5; l.shadow.camera.far = 30; l.shadow.bias = -.0006; l.shadow.normalBias = .03; l.shadow.radius = 4;
  return l;
}
// a card painted once (or repainted by key) on a canvas
function paintCard(w, h, pw, draw, { basic = true, gain = 1 } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); const t = tx(c);
  const m = basic ? new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain) }) : new THREE.MeshLambertMaterial({ map: t });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.userData.noShadow = true;
  let key = null;
  mesh.paint = (k, ...a) => { if (k === key) return; key = k; g.setTransform(1, 0, 0, 1, 0, 0); draw(g, c.width, c.height, ...a); t.needsUpdate = true; };
  return mesh;
}
function wallTex(base, { stripe = null, seed = 3, rep = [4, 2] } = {}) {
  const [c, g] = cv(256, 256), R = rng(seed);
  g.fillStyle = D(base); g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 500; k++) { g.fillStyle = D(shade(base, .94 + R() * .1)); g.fillRect(R() * 256, R() * 256, 3, 3); }
  if (stripe) { g.fillStyle = D(stripe); for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 22, 256); }
  return tx(c, rep);
}
function tileFloor(a, b, rep) {
  const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128);
  g.strokeStyle = D(shade(a, .7)); g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128); return tx(c, rep);
}

// ---------------------------------------------------------------- THE CERTIFICATES
// a portrait of him, the way the style draws a head: white egg, dark hair cap, dot eyes, flat mouth, a scar
function mugshot(g, x, y, w, h, { hair = '#3a2a24', scar = true } = {}) {
  g.save(); g.fillStyle = '#c8ccd8'; g.fillRect(x, y, w, h);
  g.fillStyle = '#2e3048'; g.beginPath(); g.ellipse(x + w / 2, y + h * 1.02, w * .42, h * .32, 0, Math.PI, 0); g.fill();
  const cx = x + w / 2, cy = y + h * .46, r = w * .32;
  g.fillStyle = '#ffffff'; g.strokeStyle = '#2a1a2c'; g.lineWidth = w * .03; g.beginPath(); g.ellipse(cx, cy, r, r * .93, 0, 0, 6.29); g.fill(); g.stroke();
  g.fillStyle = hair; g.beginPath(); g.ellipse(cx, cy - r * .45, r * 1.0, r * .55, 0, Math.PI, 0); g.fill(); g.stroke();
  g.fillStyle = '#2a1a2c'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * r * .3, cy + r * .02, r * .07, r * .11, 0, 0, 6.29); g.fill(); }
  g.lineWidth = w * .025; g.beginPath(); g.moveTo(cx - r * .2, cy + r * .4); g.lineTo(cx + r * .2, cy + r * .4); g.stroke();
  if (scar) { g.strokeStyle = '#c86a7a'; g.lineWidth = w * .03; g.beginPath(); g.moveTo(cx - r * .62, cy + r * .02); g.lineTo(cx - r * .45, cy + r * .3); g.stroke(); }
  g.strokeStyle = '#2a1a2c'; g.lineWidth = w * .02; g.strokeRect(x, y, w, h); g.restore();
}
function drawCertificate(g, w, h, { name, photo, bottom = '', hair } = {}) {
  const u = w / 1000;
  g.fillStyle = '#f3ecd8'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#5a4a3a'; g.lineWidth = 10 * u; g.strokeRect(24 * u, 24 * u, w - 48 * u, h - 48 * u);
  g.strokeStyle = '#9a8a6a'; g.lineWidth = 3 * u; g.strokeRect(40 * u, 40 * u, w - 80 * u, h - 80 * u);
  g.fillStyle = '#2a2230'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 ${34 * u}px Georgia, serif`; g.fillText('DEPARTMENT OF VITAL RECORDS', w / 2, 100 * u);
  g.font = `900 ${66 * u}px Georgia, serif`; g.fillText('CERTIFICATE OF DEATH', w / 2, 175 * u);
  g.strokeStyle = '#2a2230'; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(120 * u, 220 * u); g.lineTo(w - 120 * u, 220 * u); g.stroke();
  // the seal
  g.strokeStyle = '#8a2a2a'; g.lineWidth = 6 * u; g.beginPath(); g.arc(w - 170 * u, 330 * u, 70 * u, 0, 6.29); g.stroke();
  g.beginPath(); g.arc(w - 170 * u, 330 * u, 52 * u, 0, 6.29); g.stroke(); g.fillStyle = '#8a2a2a'; g.font = `900 ${26 * u}px Georgia, serif`; g.fillText('SEAL', w - 170 * u, 332 * u);
  if (photo) mugshot(g, 80 * u, 260 * u, 220 * u, 270 * u, { hair, scar: photo === 'man' });
  g.textAlign = 'left'; g.fillStyle = '#5a5060'; g.font = `700 ${26 * u}px Georgia, serif`;
  const row = (y, label, value, col = '#1a1420', size = 46) => {
    g.fillStyle = '#6a6070'; g.font = `700 ${24 * u}px Georgia, serif`; g.fillText(label, 340 * u, y * u);
    g.fillStyle = col; g.font = `900 ${size * u}px "Courier New", monospace`; g.fillText(value, 340 * u, (y + 44) * u);
    g.strokeStyle = '#b8ac90'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(340 * u, (y + 72) * u); g.lineTo(w - 70 * u, (y + 72) * u); g.stroke();
  };
  row(430, 'NAME OF DECEASED', name, '#1a1420', 52);
  row(560, 'DATE OF DEATH', 'DEC 10, 2026');
  row(690, 'TIME OF DEATH', '09:43 AM', '#a82020', 64);
  row(820, 'CAUSE OF DEATH', '— — —');
  g.fillStyle = '#6a6070'; g.font = `700 ${24 * u}px Georgia, serif`; g.fillText('IN CASE OF ERROR CALL', 80 * u, 1000 * u);
  g.fillStyle = '#1a1420'; g.font = `900 ${44 * u}px "Courier New", monospace`; g.fillText('555-0148', 80 * u, 1046 * u);
  g.strokeStyle = '#2a3a8a'; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(600 * u, 1050 * u); g.bezierCurveTo(650 * u, 990 * u, 700 * u, 1080 * u, 760 * u, 1020 * u); g.bezierCurveTo(800 * u, 990 * u, 830 * u, 1060 * u, 900 * u, 1030 * u); g.stroke();
  g.fillStyle = '#6a6070'; g.font = `700 ${22 * u}px Georgia, serif`; g.fillText('REGISTRAR', 640 * u, 1090 * u);
  if (bottom) { g.fillStyle = '#1a1420'; g.font = `900 ${30 * u}px "Courier New", monospace`; g.textAlign = 'center'; g.fillText(bottom, w / 2, 1170 * u); }
}
const CERT_W = .3, CERT_H = .3 * 1240 / 1000;
function certificate(opts) {
  const m = paintCard(CERT_W, CERT_H, 1000, (g, w, h) => drawCertificate(g, w, h, opts), { basic: false });
  m.paint(1); m.material.color.setScalar(.8); m.rotation.x = -Math.PI / 2; m.material.side = THREE.DoubleSide; return m;
}

// ---------------------------------------------------------------- HOUSE (x 0): his living room at night
const HX = 0, TABLE = V(HX, 0, -.9);
function buildHouse(scene) {
  const g = new THREE.Group(); scene.add(g);
  const fl = plane(10, 8, painted(woodTex({ base: '#8a5a3e', plank: 64, rep: [5, 4] })), HX, 0, 0, g); fl.rotation.x = -Math.PI / 2;
  plane(10, 3.2, painted(wallTex('#4a5a6a', { stripe: '#44546a' })), HX, 1.6, -2.4, g);
  for (const s of [-1, 1]) plane(6, 3.2, painted(wallTex('#4a5a6a', { stripe: '#44546a' })), HX + s * 3, 1.6, .5, g, -s * Math.PI / 2);
  plane(10, 8, flat('#3a4452'), HX, 3.2, 0, g).rotation.x = Math.PI / 2;
  const wood = painted(woodTex({ base: '#6a4430', plank: 96 })), dark = flat('#4a3024');
  // the table, two chairs, a lamp; the envelope and the certificate on it
  box(1.3, .05, .8, wood, TABLE.x, .76, TABLE.z, g);
  for (const [x, z] of [[-.6, -.35], [.6, -.35], [-.6, .35], [.6, .35]]) box(.05, .74, .05, dark, TABLE.x + x, .37, TABLE.z + z, g);
  for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(TABLE.x + s * .95, 0, TABLE.z - .05); g.add(c); box(.42, .04, .42, wood, 0, .46, 0, c); box(.04, .5, .42, wood, s * .2, .72, 0, c); for (const [x, z] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) box(.035, .46, .035, dark, x, .23, z, c); }
  cyl(.08, .1, .04, flat('#c8a050'), TABLE.x + .45, .8, TABLE.z - .2, g); cyl(.012, .012, .32, flat('#c8a050'), TABLE.x + .45, .97, TABLE.z - .2, g, 6);
  const shade0 = new THREE.Mesh(new THREE.CylinderGeometry(.1, .17, .16, 24, 1, true), flat('#e8d8b0', { side: THREE.DoubleSide })); shade0.position.set(TABLE.x + .45, 1.17, TABLE.z - .2); g.add(shade0);
  ball(.04, glowM(1.6, 1.35, .9), TABLE.x + .45, 1.12, TABLE.z - .2, g).userData.noShadow = true;
  const env = paintCard(.24, .14, 256, (c, w, h) => { c.fillStyle = '#e8dcc0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a89878'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(w / 2, h * .55); c.lineTo(w, 0); c.stroke(); c.fillStyle = '#8a2a2a'; c.beginPath(); c.arc(w / 2, h * .55, 10, 0, 6.29); c.fill(); }, { basic: false });
  env.paint(1); env.rotation.set(-Math.PI / 2, 0, .4); env.position.set(TABLE.x - .32, .787, TABLE.z + .05); g.add(env);
  dyn.cert1 = certificate({ name: 'MICHAEL REED', photo: 'man' }); dyn.cert1.position.set(TABLE.x + .02, .787, TABLE.z + .12); dyn.cert1.rotation.z = -.06; g.add(dyn.cert1);
  // a front door (left), a window with the night (back), a wall clock, a sofa, a picture
  box(.95, 2.1, .06, painted(woodTex({ base: '#5a3a2a', plank: 128, vertical: true })), HX - 2.0, 1.05, -2.37, g);
  ball(.035, flat('#d8b860'), HX - 1.62, 1.02, -2.32, g);
  const win = plane(1.1, 1.2, new THREE.MeshBasicMaterial({ map: (() => { const [c, q] = cv(256, 280); const gr = q.createLinearGradient(0, 0, 0, 280); gr.addColorStop(0, D('#0e1430')); gr.addColorStop(1, D('#24305a')); q.fillStyle = gr; q.fillRect(0, 0, 256, 280); q.fillStyle = D('#e8ecf8'); q.beginPath(); q.arc(190, 60, 26, 0, 6.29); q.fill(); for (let k = 0; k < 30; k++) q.fillRect(hash(k) * 256, hash(k, 1) * 200, 2, 2); q.fillStyle = D('#121a30'); q.fillRect(0, 210, 256, 70); for (let k = 0; k < 9; k++) q.fillRect(k * 30, 170 + hash(k, 2) * 40, 22, 60); return tx(q); })() }), HX + 1.4, 1.65, -2.39, g);
  win.userData.noShadow = true;
  for (const [w, h, x, y] of [[1.22, .06, 0, .63], [1.22, .06, 0, -.63], [.06, 1.3, -.58, 0], [.06, 1.3, .58, 0], [.04, 1.2, 0, 0]]) box(w, h, .05, flat('#e8e2d8'), HX + 1.4 + x, 1.65 + y, -2.37, g);
  dyn.clockH = paintCard(.36, .36, 256, (c, w, h, hr, mn) => {
    c.clearRect(0, 0, w, h); c.fillStyle = '#f4f0e6'; c.strokeStyle = '#2a1a2c'; c.lineWidth = 12; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 8, 0, 6.29); c.fill(); c.stroke();
    c.fillStyle = '#2a1a2c'; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.29; c.fillRect(w / 2 + Math.sin(a) * w * .38 - 3, h / 2 - Math.cos(a) * h * .38 - 3, 6, 6); }
    c.lineCap = 'round'; const hand = (a, l, wd, col) => { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.sin(a) * l, h / 2 - Math.cos(a) * l); c.stroke(); };
    hand((hr % 12 + mn / 60) / 12 * 6.29, w * .22, 12, '#2a1a2c'); hand(mn / 60 * 6.29, w * .34, 8, '#2a1a2c');
  });
  dyn.clockH.material.transparent = true; dyn.clockH.position.set(HX - .5, 2.25, -2.38); g.add(dyn.clockH);
  const sofa = new THREE.Group(); sofa.position.set(HX + 2.1, 0, -1.6); sofa.rotation.y = -.5; g.add(sofa);
  const sm = flat('#7a4a5a'); box(1.6, .42, .7, sm, 0, .21, 0, sofa); box(1.6, .5, .18, sm, 0, .62, -.28, sofa); for (const s of [-1, 1]) box(.18, .58, .7, sm, s * .79, .29, 0, sofa);
  const pic = paintCard(.5, .4, 256, (c, w, h) => { c.fillStyle = '#4a3424'; c.fillRect(0, 0, w, h); c.fillStyle = '#8ab0d0'; c.fillRect(14, 14, w - 28, h - 28); c.fillStyle = '#5a8a5a'; c.beginPath(); c.moveTo(14, h - 14); c.lineTo(w * .4, h * .4); c.lineTo(w * .7, h * .7); c.lineTo(w - 14, h * .35); c.lineTo(w - 14, h - 14); c.fill(); }, { basic: false });
  pic.paint(1); pic.position.set(HX + 2.98, 1.6, -1.2); pic.rotation.y = -Math.PI / 2; g.add(pic);
  // light: the table lamp (key, warm, shadows), moonlight from the window, a cool fill
  const L = new THREE.Group(); scene.add(L);
  L.add(new THREE.HemisphereLight('#8a9ac8', '#3a2a24', .55));
  const key = spot('#ffe6c8', 1.7, [TABLE.x + .9, 2.6, TABLE.z + 1.6], [TABLE.x, .9, TABLE.z], .7); L.add(key, key.target);
  const lamp = new THREE.PointLight('#ffc880', .9, 3.2, 1.6); lamp.position.set(TABLE.x + .45, 1.1, TABLE.z - .2); L.add(lamp);
  const moon = new THREE.DirectionalLight('#8aa0e0', .45); moon.position.set(HX + 1.5, 2.5, -3); L.add(moon);
  shadows(g); fl.castShadow = false;
  sets.house = { g, L, key };
}

// ---------------------------------------------------------------- CALLER (x 100): the woman's dark room
const CX = 100, WOMAN = V(CX, 0, -.9);
function buildCaller(scene) {
  const g = new THREE.Group(); scene.add(g);
  const fl = plane(8, 6, painted(woodTex({ base: '#4a3a3a', plank: 64, rep: [4, 3] })), CX, 0, 0, g); fl.rotation.x = -Math.PI / 2;
  plane(8, 3, painted(wallTex('#2e3248')), CX, 1.5, -2.0, g);
  // a board of pinned papers and red string behind her
  const board = paintCard(1.8, 1.1, 1024, (c, w, h) => {
    c.fillStyle = '#6a4e3a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a2a1e'; c.lineWidth = 18; c.strokeRect(0, 0, w, h);
    const R = rng(4), pts = [];
    for (let k = 0; k < 14; k++) { const x = 60 + R() * (w - 180), y = 50 + R() * (h - 160), pw = 90 + R() * 60, ph = 110 + R() * 40; pts.push([x + pw / 2, y + 12]);
      c.save(); c.translate(x + pw / 2, y + ph / 2); c.rotate((R() - .5) * .2); c.fillStyle = k % 4 === 0 ? '#e8e0c8' : '#f4efe2'; c.fillRect(-pw / 2, -ph / 2, pw, ph);
      if (k % 4 === 0) mugshot(c, -pw / 2 + 10, -ph / 2 + 10, pw - 20, ph - 30, { scar: true }); else { c.fillStyle = '#8a8496'; for (let l = 0; l < 5; l++) c.fillRect(-pw / 2 + 10, -ph / 2 + 14 + l * 18, pw - 24 - (l % 2) * 20, 5); }
      c.restore(); c.fillStyle = '#d83a3a'; c.beginPath(); c.arc(x + pw / 2, y + 12, 8, 0, 6.29); c.fill(); }
    c.strokeStyle = '#c82a2a'; c.lineWidth = 4; c.beginPath(); for (let k = 0; k < pts.length; k++) { const [x, y] = pts[(k * 5) % pts.length]; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  }, { basic: false });
  board.paint(1); board.position.set(CX - .1, 1.65, -1.98); g.add(board);
  // blinds: stripes of moonlight on the wall (a painted card, cool)
  const blinds = paintCard(1.2, 1.4, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(150,170,230,.22)'; for (let y = 0; y < h; y += 28) c.fillRect(0, y, w, 14); });
  blinds.paint(1); blinds.material.transparent = true; blinds.material.depthWrite = false; blinds.position.set(CX + 1.6, 1.5, -1.97); g.add(blinds);
  // her desk with a closed laptop, files, a mug
  box(1.4, .05, .7, painted(woodTex({ base: '#4a3428', plank: 96 })), CX + .2, .74, -1.35, g);
  for (const [x, z] of [[-.65, -.3], [.65, -.3], [-.65, .3], [.65, .3]]) box(.05, .72, .05, flat('#2a1e18'), CX + .2 + x, .36, -1.35 + z, g);
  box(.34, .02, .24, flat('#3a3e4a'), CX + .45, .775, -1.3, g);
  for (let k = 0; k < 3; k++) box(.24, .02, .32, flat(['#c8b888', '#a89868', '#d8c898'][k]), CX - .15, .775 + k * .02, -1.32, g);
  cyl(.04, .035, .1, flat('#8a2a2a'), CX + .7, .815, -1.5, g);
  const L = new THREE.Group(); scene.add(L);
  L.add(new THREE.HemisphereLight('#4a5a9a', '#1a1420', .45));
  const key = spot('#8aa0f0', 1.6, [CX + 2.2, 2.4, 1.2], [CX, 1.1, -1], .6); L.add(key, key.target);   // moonlight through the blinds
  dyn.phoneL = new THREE.PointLight('#bfe0ff', 1.4, 1.4, 1.6); L.add(dyn.phoneL);                              // her phone on her face
  shadows(g); fl.castShadow = false;
  sets.caller = { g, L, key };
}

// ---------------------------------------------------------------- STREET (x 200): the station at night
const SX = 200, CAR_STOP = V(SX - .6, 0, .4);
function car(body = '#4a5a7a') {
  const c = new THREE.Group(), m = flat(body);
  box(1.9, .42, .86, m, 0, .38, 0, c); box(1.0, .36, .8, m, -.1, .76, 0, c);
  box(.96, .3, .82, new THREE.MeshLambertMaterial({ color: '#1a2030' }), -.1, .76, 0, c).scale.set(1.02, .8, 1.01);
  for (const [x, z] of [[-.6, .43], [.6, .43], [-.6, -.43], [.6, -.43]]) { const w = cyl(.18, .18, .12, flat('#1a1a22'), x, .18, z, c, 16); w.rotation.x = Math.PI / 2; }
  for (const z of [-.28, .28]) ball(.06, glowM(1.6, 1.5, 1.1), .95, .42, z, c).userData.noShadow = true;
  for (const z of [-.3, .3]) box(.03, .07, .14, glowM(1.4, .2, .2), -.96, .44, z, c).userData.noShadow = true;
  return c;
}
function buildStreet(scene) {
  const g = new THREE.Group(); scene.add(g);
  const fl = plane(30, 14, flat('#7a7e8c'), SX, 0, 1, g); fl.rotation.x = -Math.PI / 2;
  box(30, .14, 2.0, flat('#8a8e9a'), SX, .07, -2.0, g);                                       // the sidewalk
  for (let x = -12; x < 12; x += 2) box(.9, .01, .1, flat('#c8c0a0'), SX + x, .005, 1.4, g).userData.noShadow = true;   // road marks
  // the station: a brick block with lit windows, steps, a door, a POLICE sign
  const st = new THREE.Group(); st.position.set(SX, 0, -3.0); g.add(st);
  box(9, 5, 2, painted(stoneTex({ base: '#9a7a70', bw: 64, bh: 32, rep: [6, 4] })), 0, 2.5, -1, st);
  for (let k = 0; k < 4; k++) for (const y of [1.4, 3.4]) { if (k === 1 && y < 2) continue; plane(1.0, 1.1, glowM(.55, .5, .38), -3 + k * 2, y, .01, st).userData.noShadow = true; box(1.1, .08, .12, flat('#3a3434'), -3 + k * 2, y - .6, .05, st); }
  box(1.4, 2.2, .1, flat('#2a3040'), -1, 1.1, .02, st); plane(1.2, 1.9, glowM(.35, .38, .48), -1, 1.05, .08, st).userData.noShadow = true;
  for (let k = 0; k < 3; k++) box(2.2, .14, .35, flat('#7a7a86'), -1, .07 + k * .14, .55 - k * .3, st);
  const sign = paintCard(2.2, .5, 1024, (c, w, h) => { c.fillStyle = '#1a2a5a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8ecff'; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#ffffff'; c.font = '900 150px "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('POLICE', w / 2, h / 2 + 6); }, { gain: 1.2 });
  sign.paint(1); sign.position.set(-1, 2.6, .06); st.add(sign);
  // a parked police car with a slow light bar
  const pc = car('#e8ecf4'); pc.position.set(SX + 2.6, 0, .2); pc.rotation.y = Math.PI; g.add(pc);
  box(1.92, .12, .88, flat('#1a2a5a'), 0, .5, 0, pc);
  dyn.barR = box(.2, .08, .18, glowM(1.2, .1, .1), 0, .98, -.15, pc); dyn.barB = box(.2, .08, .18, glowM(.1, .2, 1.2), 0, .98, .15, pc);
  dyn.barR.userData.noShadow = dyn.barB.userData.noShadow = true;
  // his car, driving in
  dyn.car = car('#c8a040'); g.add(dyn.car);
  // street lamps
  for (const x of [-8, -4.5, 4.5]) { cyl(.05, .06, 3.2, flat('#2a2e3a'), SX + x, 1.6, -1.3, g, 8); ball(.14, glowM(1.6, 1.4, 1.0), SX + x, 3.25, -1.3, g).userData.noShadow = true; }
  const L = new THREE.Group(); scene.add(L);
  L.add(new THREE.HemisphereLight('#6a7ac0', '#2a2a34', 1.5));
  const key3 = new THREE.PointLight('#ffe0b0', 3, 8, 1); key3.position.set(SX - 8, 3.1, -1.1); L.add(key3);
  const key = spot('#ffe0b0', 2.0, [SX - 4.5, 3.2, -1.0], [SX - 1, 0, -.5], .9); L.add(key, key.target);
  const key2 = new THREE.PointLight('#ffe0b0', 3, 8, 1); key2.position.set(SX + 4.5, 3.1, -1.1); L.add(key2);
  dyn.barLR = new THREE.PointLight('#ff3030', 0, 5, 1.6); dyn.barLR.position.set(SX + 2.6, 1.3, .1); L.add(dyn.barLR);
  dyn.barLB = new THREE.PointLight('#3050ff', 0, 5, 1.6); dyn.barLB.position.set(SX + 2.6, 1.3, .3); L.add(dyn.barLB);
  shadows(g); fl.castShadow = false;
  sets.street = { g, L, key };
}

// ---------------------------------------------------------------- LOBBY (x 300): the front desk; the CCTV view
const LX = 300, DESK = V(LX + .6, 0, -1.5), ENTRY = V(LX - 1.8, 0, .2), CCTV = { pos: [LX + 2.6, 2.75, 2.2], look: [LX - .3, .6, -.9] };
function buildLobby(scene) {
  const g = new THREE.Group(); scene.add(g);
  const fl = plane(12, 9, painted(tileFloor('#9aa0a8', '#82888f', [8, 6])), LX, 0, .5, g); fl.rotation.x = -Math.PI / 2;
  plane(12, 3.2, painted(wallTex('#b8c0b0', { seed: 7 })), LX, 1.6, -2.8, g);
  for (const s of [-1, 1]) plane(9, 3.2, painted(wallTex('#b8c0b0', { seed: 7 })), LX + s * 3.6, 1.6, .5, g, -s * Math.PI / 2);
  plane(12, 9, flat('#d8dcd8'), LX, 3.2, .5, g).rotation.x = Math.PI / 2;
  box(12, .9, .06, flat('#5a6a7a'), LX, .45, -2.77, g);                                        // wainscot
  // the front desk
  const dm = painted(woodTex({ base: '#5a4a40', plank: 96 }));
  box(2.6, 1.1, .5, dm, DESK.x, .55, DESK.z + .5, g); box(2.7, .06, .62, flat('#3a3434'), DESK.x, 1.13, DESK.z + .5, g);
  box(.5, .32, .04, flat('#2a2e3a'), DESK.x - .5, 1.32, DESK.z + .4, g).rotation.y = .3;       // a monitor
  // notice board, a bench, the glass entrance doors (left wall), ceiling lights
  const nb = paintCard(1.2, .8, 512, (c, w, h) => { c.fillStyle = '#7a5a3a'; c.fillRect(0, 0, w, h); for (let k = 0; k < 6; k++) { c.fillStyle = ['#f4efe2', '#f0e8a0', '#e8e0f0'][k % 3]; c.fillRect(20 + (k % 3) * 160, 20 + Math.floor(k / 3) * 160, 130, 140); c.fillStyle = '#5a5a6a'; for (let l = 0; l < 4; l++) c.fillRect(32 + (k % 3) * 160, 46 + Math.floor(k / 3) * 160 + l * 22, 100, 6); } c.fillStyle = '#c82a2a'; c.font = '900 34px Arial'; c.fillText('WANTED', 34, 78); mugshot(c, 30, 90, 110, 66, { scar: true }); }, { basic: false });
  nb.paint(1); nb.position.set(LX - 1.6, 1.7, -2.77); g.add(nb);
  const bench = new THREE.Group(); bench.position.set(LX - 1.0, 0, -2.35); g.add(bench); box(1.6, .06, .4, dm, 0, .46, 0, bench); for (const x of [-.7, .7]) box(.06, .44, .36, flat('#3a3434'), x, .22, 0, bench);
  plane(1.6, 2.3, new THREE.MeshLambertMaterial({ color: '#28344a', transparent: true, opacity: .85 }), LX - 3.57, 1.15, .4, g, Math.PI / 2);
  for (let k = 0; k < 3; k++) { const p = plane(.5, 1.3, glowM(1.4, 1.45, 1.5), LX - 1.6 + k * 1.6, 3.19, -.6, g); p.rotation.x = Math.PI / 2; }
  dyn.lobbyDoor = box(1.0, 2.1, .06, flat('#4a5464'), LX + 2.2, 1.05, -2.76, g);
  const L = new THREE.Group(); scene.add(L);
  L.add(new THREE.HemisphereLight('#e8f0ff', '#6a6a70', 1.0));
  const key = spot('#f0f4ff', 2.0, [LX + .2, 3.1, .6], [LX, 0, -.8], 1.0); L.add(key, key.target);
  shadows(g); fl.castShadow = false;
  sets.lobby = { g, L, key };
}

// ---------------------------------------------------------------- ROOM (x 400): the interrogation room
const RX = 400, RTAB = V(RX, 0, -1.0), RDOOR = V(RX - 1.3, 0, -2.3), TVP = V(RX + .55, 2.35, -1.9);
function buildRoom(scene) {
  const g = new THREE.Group(); scene.add(g);
  const fl = plane(8, 7, painted(tileFloor('#6a6e74', '#5e6268', [6, 5])), RX, 0, .5, g); fl.rotation.x = -Math.PI / 2;
  plane(8, 3, painted(wallTex('#8a9088', { seed: 11 })), RX, 1.5, -2.4, g);
  for (const s of [-1, 1]) plane(7, 3, painted(wallTex('#8a9088', { seed: 11 })), RX + s * 2.6, 1.5, .5, g, -s * Math.PI / 2);
  plane(8, 7, flat('#6a6e68'), RX, 3, .5, g).rotation.x = Math.PI / 2;
  // the one-way mirror (right wall)
  plane(2.2, 1.0, new THREE.MeshLambertMaterial({ color: '#2a3038' }), RX + 2.58, 1.55, -.9, g, -Math.PI / 2);
  box(.04, .08, 2.3, flat('#5a5e66'), RX + 2.57, 1.02, -.9, g); box(.04, .08, 2.3, flat('#5a5e66'), RX + 2.57, 2.08, -.9, g);
  // the door (back wall, left) that opens inward; the corridor light behind it
  plane(1.0, 2.1, glowM(.7, .68, .6), RDOOR.x, 1.05, -2.42, g).userData.noShadow = true;       // the doorway's light (hidden by the door until it opens)
  dyn.door = new THREE.Group(); dyn.door.position.set(RDOOR.x - .5, 0, -2.36); g.add(dyn.door);
  box(1.0, 2.1, .06, flat('#4a5260'), .5, 1.05, 0, dyn.door); box(.3, .36, .07, new THREE.MeshLambertMaterial({ color: '#1a2028' }), .5, 1.55, .003, dyn.door);
  ball(.035, flat('#c8c8d0'), .88, 1.0, .05, dyn.door);
  for (const [w, h, x, y] of [[1.16, .08, 0, 2.14], [.08, 2.14, -.54, 1.07], [.08, 2.14, .54, 1.07]]) box(w, h, .1, flat('#3a3e46'), RDOOR.x + x, y, -2.36, g);
  // the table, two chairs (his: facing the door side)
  box(1.4, .05, .85, flat('#7a7e86'), RTAB.x, .76, RTAB.z, g);
  for (const [x, z] of [[-.65, -.38], [.65, -.38], [-.65, .38], [.65, .38]]) box(.05, .74, .05, flat('#3a3e46'), RTAB.x + x, .37, RTAB.z + z, g);
  dyn.chairs = [];
  for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(RTAB.x + s * 1.0, 0, RTAB.z); g.add(c); box(.42, .04, .42, flat('#4a4e56'), 0, .46, 0, c); box(.04, .48, .42, flat('#4a4e56'), s * .2, .72, 0, c); for (const [x, z] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) box(.03, .46, .03, flat('#2a2e36'), x, .23, z, c); dyn.chairs.push(c); }
  // the certificates on the table (his, then the second one)
  dyn.cert2 = certificate({ name: 'SARAH COLE', photo: 'woman', hair: '#2a1a1e', bottom: 'SUBJECT 48: SUCCESSFUL' }); dyn.cert2.position.set(RTAB.x + .05, .787, RTAB.z + .12); g.add(dyn.cert2);
  // the hanging lamp
  cyl(.006, .006, .9, flat('#2a2a2a'), RTAB.x, 2.55, RTAB.z, g, 4);
  const shade1 = new THREE.Mesh(new THREE.ConeGeometry(.26, .2, 24, 1, true), flat('#3a4030', { side: THREE.DoubleSide })); shade1.position.set(RTAB.x, 2.02, RTAB.z); g.add(shade1);
  dyn.bulb = ball(.05, glowM(1.6, 1.4, 1.0), RTAB.x, 1.96, RTAB.z, g); dyn.bulb.userData.noShadow = true;
  // the TV on a wall bracket (upper right of the back wall)
  box(.9, .56, .08, flat('#1a1a22'), TVP.x, TVP.y, TVP.z, g); box(.1, .3, .3, flat('#2a2a30'), TVP.x, TVP.y + .3, TVP.z - .15, g);
  dyn.tv = paintCard(.82, .48, 512, (c, w, h, on, live, tt) => drawTV(c, w, h, on, live, tt)); dyn.tv.position.set(TVP.x, TVP.y, TVP.z + .045); g.add(dyn.tv);
  // a small red emergency lamp over the door (on after the lights go out)
  dyn.emerg = box(.16, .08, .06, glowM(.25, .05, .05), RDOOR.x, 2.3, -2.36, g); dyn.emerg.userData.noShadow = true;
  const L = new THREE.Group(); scene.add(L);
  dyn.roomHemi = new THREE.HemisphereLight('#c8d0c8', '#3a3a3a', 1.0); L.add(dyn.roomHemi);
  dyn.roomKey = spot('#ffe8c0', 3.0, [RTAB.x, 1.94, RTAB.z], [RTAB.x, 0, RTAB.z], 1.15, { penumbra: .6 }); L.add(dyn.roomKey, dyn.roomKey.target);
  dyn.roomRed = new THREE.PointLight('#ff3a3a', 0, 6, 1.4); dyn.roomRed.position.set(RDOOR.x, 2.2, -2.0); L.add(dyn.roomRed);
  dyn.doorL = new THREE.PointLight('#e8ecff', 0, 4, 1.6); dyn.doorL.position.set(RDOOR.x, 1.4, -1.9); L.add(dyn.doorL);
  dyn.manPhoneL = new THREE.PointLight('#bfe0ff', 0, 1.3, 1.6); L.add(dyn.manPhoneL);
  dyn.tableL = new THREE.PointLight('#e8ecff', 0, 2.6, 1.4); dyn.tableL.position.set(RTAB.x - .6, 1.7, RTAB.z + .6); L.add(dyn.tableL);   // part 2: light from the open door on the table
  shadows(g); fl.castShadow = false;
  sets.room = { g, L, key: dyn.roomKey };
}
// what the TV shows: nothing, a grey CCTV still of the lobby (recording), or the live lobby (officers down, the two figures)
function drawTV(c, w, h, on, live, tt) {
  c.fillStyle = '#0a0c10'; c.fillRect(0, 0, w, h);
  if (!on) return;
  c.fillStyle = live ? '#2a3a32' : '#3a3c40'; c.fillRect(0, 0, w, h);
  c.fillStyle = live ? '#44584a' : '#5a5c60'; c.beginPath(); c.moveTo(0, h * .55); c.lineTo(w, h * .45); c.lineTo(w, h); c.lineTo(0, h); c.fill();   // the floor
  c.fillStyle = live ? '#1e2a24' : '#2a2c30'; c.fillRect(w * .62, h * .3, w * .3, h * .22);                                                   // the desk
  const fig = (x, y, sc, lying) => { c.save(); c.translate(x, y); c.fillStyle = '#e8ece8'; c.strokeStyle = '#101410'; c.lineWidth = 2;
    if (lying) { c.fillRect(-18 * sc, -4 * sc, 30 * sc, 8 * sc); c.beginPath(); c.arc(-24 * sc, 0, 7 * sc, 0, 6.29); c.fill(); }
    else { c.fillRect(-5 * sc, -26 * sc, 10 * sc, 26 * sc); c.beginPath(); c.arc(0, -32 * sc, 8 * sc, 0, 6.29); c.fill(); } c.restore(); };
  if (live) { for (const [x, y] of [[.2, .8], [.42, .9], [.7, .75], [.85, .88]]) fig(w * x, h * y, 1.6, true); fig(w * .5, h * .72, 1.6, false); fig(w * .56, h * .74, 1.05, false); }
  for (let y = 0; y < h; y += 4) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, y, w, 2); }
  c.fillStyle = live ? '#ff4a4a' : '#ffffff'; c.font = '900 26px monospace'; c.fillText(live ? '● LIVE' : '● REC', 14, 34);
  c.fillStyle = '#e8e8e8'; c.font = '700 20px monospace'; c.fillText('CAM 02 LOBBY', w - 170, 30);
}

// ---------------------------------------------------------------- LAB (x 500): 47 pods
const BX = 500, POD_N = 24;   // two rows of 24 pods (47 + one empty: his, number 48)
function buildLab(scene) {
  const g = new THREE.Group(); scene.add(g);
  const fl = plane(10, 40, flat('#1e2630'), BX, 0, -12, g); fl.rotation.x = -Math.PI / 2;
  for (let k = 0; k < 20; k++) { const s = plane(.08, 40, glowM(.2, .7, .8), BX + (k % 2 ? -1.0 : 1.0), .003, -12, g); s.rotation.x = -Math.PI / 2; s.userData.noShadow = true; if (k > 1) break; }
  plane(10, 6, flat('#1a2028'), BX, 3, -12, g).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) plane(40, 4, flat('#222a34'), BX + s * 3.2, 2, -12, g, -s * Math.PI / 2);
  // the far wall: a big screen with the world
  dyn.world = paintCard(3.2, 1.8, 1024, (c, w, h, k) => drawWorld(c, w, h, k)); dyn.world.position.set(BX, 1.8, -30); g.add(dyn.world);
  plane(10, 4, flat('#1a2028'), BX, 2, -30.02, g);
  // pods: a base, a glass tube, a cap, a light ring, a number; the clone cards are added in setup (shared texture)
  const glass = new THREE.MeshLambertMaterial({ color: '#9adcf0', transparent: true, opacity: .22, depthWrite: false });
  dyn.pods = [];
  for (let i = 0; i < POD_N * 2; i++) {
    const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), p = new THREE.Group(); p.position.set(BX + side * 1.9, 0, -1.5 - row * 1.15); g.add(p);
    cyl(.42, .46, .2, flat('#3a4450'), 0, .1, 0, p); cyl(.42, .42, .16, flat('#3a4450'), 0, 2.42, 0, p);
    const tube = cyl(.38, .38, 2.2, glass, 0, 1.3, 0, p, 32); tube.userData.noShadow = true; tube.renderOrder = 2;
    const ring = cyl(.44, .44, .04, glowM(.3, 1.2, 1.4), 0, .22, 0, p); ring.userData.noShadow = true;
    const num = paintCard(.3, .14, 256, (c, w, h, n, red) => { c.fillStyle = red ? '#5a1010' : '#0e2a34'; c.fillRect(0, 0, w, h); c.fillStyle = red ? '#ff6a6a' : '#7ae8ff'; c.font = '900 92px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n).padStart(2, '0'), w / 2, h / 2 + 4); });
    num.paint('c', i + 1, false); num.position.set(0, .12, .47); p.add(num);
    p.rotation.y = -side * Math.PI / 2;
    dyn.pods.push({ g: p, ring, num, n: i + 1 });
  }
  const L = new THREE.Group(); scene.add(L);
  L.add(new THREE.HemisphereLight('#7ad0e8', '#101820', .7));
  const key = spot('#bff0ff', 2.0, [BX, 3.0, 1.5], [BX, 0, -8], .55); L.add(key, key.target);
  dyn.labRed = new THREE.PointLight('#ff3a3a', 0, 14, 1.2); dyn.labRed.position.set(BX, 2.6, -8); L.add(dyn.labRed);
  shadows(g); fl.castShadow = false;
  sets.lab = { g, L, key };
}
function drawWorld(c, w, h, k) {   // a world map; red spreads from the centre as k goes 0 -> 1
  c.fillStyle = '#06141c'; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(80,200,230,.25)'; c.lineWidth = 2; for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  const blobs = [[.2, .32, .12, .16], [.27, .64, .06, .16], [.48, .3, .07, .1], [.52, .55, .08, .17], [.7, .34, .16, .14], [.83, .7, .06, .07]];
  for (const [x, y, rx, ry] of blobs) { c.fillStyle = '#2a8aa0'; c.beginPath(); c.ellipse(w * x, h * y, w * rx, h * ry, 0, 0, 6.29); c.fill(); }
  if (k > 0) { c.save(); c.beginPath(); c.arc(w * .52, h * .45, w * .62 * k, 0, 6.29); c.clip(); c.fillStyle = '#ff2a2a'; for (const [x, y, rx, ry] of blobs) { c.beginPath(); c.ellipse(w * x, h * y, w * rx, h * ry, 0, 0, 6.29); c.fill(); } c.restore();
    c.fillStyle = '#ff4a4a'; c.font = `900 ${h * .1}px monospace`; c.textAlign = 'center'; c.fillText('GLOBAL EVENT: ' + Math.round(k * 100) + '%', w / 2, h * .93); }
  c.fillStyle = '#7ae8ff'; c.font = `900 ${h * .07}px monospace`; c.textAlign = 'left'; c.fillText('PROJECT VERSIONS', 24, h * .1);
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { hat: 'hair', hairColor: '#3a2a24', cloth: '#5a6478', clothDark: '#3a4258', scar: true, height: 1.76, buttons: '#c8ccd8' },
  woman: { hat: 'long', hatBack: true, hairColor: '#2a1a1e', cloth: '#4a3a5a', clothDark: '#30263e', glasses: true, height: 1.66, headW: 262, headH: 250 },
  sgt: { hat: 'police', cloth: '#2c3a6a', clothDark: '#1e284a', buttons: '#e8c860', mustache: '#4a3a30', height: 1.74 },
  cop1: { hat: 'police', cloth: '#2c3a6a', clothDark: '#1e284a', buttons: '#e8c860', height: 1.78 },
  cop2: { hat: 'police', cloth: '#2c3a6a', clothDark: '#1e284a', buttons: '#e8c860', glasses: true, height: 1.72 },
  cop3: { hat: 'police', cloth: '#2c3a6a', clothDark: '#1e284a', buttons: '#e8c860', height: 1.7, headW: 268 },
  double: { hat: 'police', cloth: '#2c3a6a', clothDark: '#1e284a', buttons: '#e8c860', scar: true, hairColor: '#3a2a24', height: 1.76 },
  girl: { hat: 'long', hatBack: true, hairColor: '#3a2a24', cloth: '#c8c8d8', clothDark: '#9a9ab0', scar: true, height: 1.12, headW: 250, headH: 236, collar: false },
  clone: { hat: 'hair', hairColor: '#3a2a24', cloth: '#d8dce8', clothDark: '#a8b0c4', scar: true, height: 1.76, collar: false },
};

// ---------------------------------------------------------------- CAMERA (seconds come from word indices)
// shorthand: a shot of a point p from a distance d (dx/dy offsets), fov
const shot = (p, d, { dx = 0, dy = 0, fov = 44, lookDy = 0 } = {}) => ({ pos: [p.x + dx * 2, p.y + dy, p.z + d * 2 + .6], look: [p.x + dx * .3, p.y + lookDy - .12, p.z], fov });
const MANH = V(TABLE.x - .15, 1.55, TABLE.z - .45);         // his head, standing behind the table at home
const CERT = V(TABLE.x + .02, .79, TABLE.z + .12);
const WOMH = V(WOMAN.x, 1.48, WOMAN.z);
const RMAN = V(RTAB.x - 1.0, 0, RTAB.z), RCOP = V(RTAB.x + 1.0, 0, RTAB.z);
function cameraPath() {
  const certShot = (dx, dz, h = .36, fov = 40) => ({ pos: [CERT.x + dx, CERT.y + h, CERT.z + dz + .35 * h + .05], look: [CERT.x + dx, CERT.y, CERT.z + dz], fov });
  const roomMan = (d = 1.5, dx = .3, fov = 42, dy = 0) => ({ pos: [RMAN.x + dx * 2, 1.4 + dy, RMAN.z + d * 2 + .6], look: [RMAN.x, 1.3 + dy * .5, RMAN.z], fov });
  const roomCop = (d = 1.5, dx = -.3, fov = 42, dy = 0) => ({ pos: [RCOP.x + dx * 2, 1.42 + dy, RCOP.z + d * 2 + .6], look: [RCOP.x, 1.32 + dy * .5, RCOP.z], fov });
  const roomWide = { pos: [RX + .2, 1.8, RTAB.z + 4.6], look: [RX, 1.1, RTAB.z - .4], fov: 54 };
  const cert2Shot = (dz, h = .36, fov = 40, dx = 0) => ({ pos: [RTAB.x + .05 + dx, .79 + h, RTAB.z + .12 + dz + .35 * h + .05], look: [RTAB.x + .05 + dx, .79, RTAB.z + .12 + dz], fov });
  const lab = (z, { dx = 0, y = 1.5, fov = 50, look = null } = {}) => ({ pos: [BX + dx, y, z], look: look || [BX, 1.25, z - 4], fov });
  const cctv = { pos: CCTV.pos, look: CCTV.look, fov: 58, creep: .05, drift: 0 };
  const caller = (d = 1.2, dx = .25, fov = 42) => ({ pos: [WOMH.x + dx * 2, WOMH.y - .05, WOMH.z + d * 2 + .6], look: [WOMH.x, WOMH.y - .2, WOMH.z], fov });
  const keys = [
    // PART 1 ------------------------------------------------------------------------------------------------
    { t: 0, ...shot(V(TABLE.x - .1, 1.15, TABLE.z - .3), 2.4, { dx: .3, fov: 46 }), creep: .3, drift: .05 },                    // him at the table with the paper
    { t: T(4) - .1, dur: .3, move: 'whip', ...certShot(0, .0, .8, 40), creep: .35, drift: .02 },                               // "death certificate"
    { t: T(13) - .1, dur: .32, move: 'whip', pos: [HX - .5, 2.1, -1.2], look: [HX - .5, 2.2, -2.38], fov: 40, creep: .3, drift: .02 },   // the clock: tomorrow
    { t: T(14) - .1, dur: .32, move: 'whip', ...shot(MANH, 1.5, { dx: .25, fov: 42, lookDy: -.1 }), creep: .3 },               // a sick joke
    { t: T(26) - .1, dur: .3, move: 'whip', ...certShot(0, -.01, .55, 40), creep: .3, drift: .02 },                           // the document
    { t: T(32) - .15, dur: .5, ...certShot(.04, .0, .3, 40), creep: .3, drift: .01 },                                         // his name
    { t: T(34) - .15, dur: .5, ...certShot(-.08, -.06, .3, 40), creep: .3, drift: .01 },                                     // his photograph
    { t: T(38) - .15, dur: .5, ...certShot(.04, .08, .3, 40), creep: .3, drift: .01 },                                       // the time
    { t: T(42) - .1, dur: .6, ...certShot(-.02, .085, .28, 38), creep: .45, drift: 0 },                                        // 9:43 AM
    { t: T(46) - .08, move: 'cut', ...shot(MANH, 1.2, { dx: -.2, fov: 40, lookDy: -.08 }), creep: .35 },                      // terrified
    { t: T(55) - .05, move: 'cut', ...caller(1.5, .3, 44), creep: .3, drift: .03 },                                          // a woman answered
    { t: T(68) - .08, dur: .9, ...caller(.95, .1, 40), creep: .35, drift: .02 },                                              // she whispers
    { t: T(77) - .05, move: 'cut', ...shot(MANH, 1.4, { dx: .3, fov: 42, lookDy: -.08 }), creep: .3 },                       // he told her
    { t: T(81) - .05, move: 'cut', ...caller(1.1, -.2, 42), creep: .32, drift: .02 },                                         // deep breath, listen
    { t: T(97) - .08, move: 'cut', ...shot(MANH, 1.0, { dx: -.15, fov: 40, lookDy: -.08 }), creep: .38 },                    // whatever happens
    { t: T(100) - .05, move: 'cut', ...caller(.85, .05, 38), creep: .4, drift: 0 },                                           // do not contact the police
    { t: T(105) - .05, move: 'cut', pos: [SX - 4.6, 1.3, 4.6], look: [SX - 6.5, .6, .4], fov: 50, creep: 0, drift: 0 },
    { t: T(105) + .3, dur: 3.5, pos: [SX - 1.8, 1.4, 5.0], look: [SX - .8, .9, 0], fov: 50, creep: .2 },                  // the station, his car arrives
    { t: T(118) - .08, dur: 1.0, pos: [SX - 1.6, 1.3, 2.4], look: [SX - 1.0, 1.4, -2.8], fov: 50, creep: .3 },                 // something was wrong
    { t: T(123) - .05, move: 'cut', pos: [LX - 2.5, 1.55, 2.6], look: [LX + .1, 1.2, -1.2], fov: 48, creep: .3 },              // they recognised him
    { t: T(128) - .05, move: 'cut', ...roomWide, creep: .25 },                                                                // into a room
    { t: T(140) - .1, dur: .32, move: 'whip', pos: [RX + .5, 1.9, -.3], look: [TVP.x, TVP.y - .05, TVP.z], fov: 56, creep: .35 },   // the recording
    { t: T(142) - .05, move: 'cut', ...cctv },                                                                                // CCTV: entering
    { t: T(152) - .05, move: 'cut', pos: [LX - 1.9, 2.3, 2.3], look: [LX - .3, 1.0, -.5], fov: 46, creep: .1, drift: 0 },       // CCTV 2: the weapon
    { t: T(163) - .05, move: 'cut', ...roomMan(1.0, .1, 38), creep: .4 },                                                    // his face: killing
    { t: T(168) - .05, move: 'cut', ...cctv },                                                                                // CCTV: all down
    { t: T(170) - .05, move: 'cut', ...roomWide, creep: .3 },                                                                // he jumps up
    { t: T(178) - .05, move: 'cut', ...roomMan(1.0, .15, 38, .05), creep: .45 },                                             // THAT'S NOT ME
    { t: T(181) - .1, dur: .32, move: 'whip', ...roomCop(1.3, -.25, 40), creep: .3 },                                        // we know
    { t: T(194) - .1, dur: .8, ...roomCop(1.0, -.15, 38), creep: .35 },
    { t: T(197) - .05, move: 'cut', ...roomWide, creep: .25 },                                                               // the lights go out
    { t: T(205) - .05, move: 'cut', ...roomMan(1.1, .2, 40), creep: .35 },                                                   // his phone rings
    { t: T(214) - .05, move: 'cut', ...caller(.95, .15, 40), creep: .35 },                                                    // she whispers again
    { t: T(226) - .05, move: 'cut', ...roomMan(.95, -.1, 38), creep: .4 },
    { t: T(233) - .05, move: 'cut', ...caller(1.1, .1, 40), creep: .2 },                                                    // isn't a prediction
    { t: T(246) - .05, move: 'cut', ...roomMan(.85, .05, 36), creep: .5 },                                                   // it's an order
    { t: T(257) - .05, move: 'cut', pos: [RX + 1.2, 1.5, .3], look: [RDOOR.x, 1.15, RDOOR.z], fov: 44, creep: .32, drift: .02 },   // the door
    { t: T(266) - .05, move: 'cut', ...roomWide, creep: .25 },                                                               // follow for part 2: both of them in the red dark
    // PART 2 ------------------------------------------------------------------------------------------------
    { t: T(277) - .05, move: 'cut', pos: [RMAN.x + .7, 1.5, RMAN.z + 2.7], look: [RMAN.x - .2, 1.3, RMAN.z - .6], fov: 42, creep: .3 },    // he turns to the door
    { t: T(286) - .05, move: 'cut', pos: [RX - .1, 1.8, RTAB.z + 4.4], look: [RX - .6, 1.1, RDOOR.z + .4], fov: 50, creep: .25 },       // an officer enters
    { t: T(294) - .05, move: 'cut', ...roomCop(1.0, -.15, 38), creep: .4 },                                                 // his face
    { t: T(303) - .05, move: 'cut', ...roomCop(.55, -.05, 34, .08), creep: .45, drift: 0 },                                   // same eyes
    { t: T(305) - .05, move: 'cut', pos: [RCOP.x - .25, 1.52, RCOP.z + 1.5], look: [RCOP.x - .08, 1.46, RCOP.z], fov: 34, creep: .45, drift: 0 },   // same scars
    { t: T(307) - .05, move: 'cut', ...roomMan(1.0, .2, 38), creep: .4 },                                                    // same voice
    { t: T(311) - .05, move: 'cut', ...cert2Shot(0, .8, 40), creep: .35, drift: .02 },                                     // another certificate
    { t: T(324) - .08, dur: .5, ...cert2Shot(0, .3, 40, .04), creep: .3, drift: .01 },                                            // the name
    { t: T(331) - .05, move: 'cut', ...caller(1.3, .3, 44), creep: .3 },                                                     // the woman
    { t: T(340) - .05, move: 'cut', ...roomCop(1.2, -.2, 40), creep: .32 },                                                  // you need to understand
    { t: T(351) - .05, move: 'cut', ...lab(1.5, { y: 1.6, fov: 52 }), creep: .25, drift: 0 },                                // 47 versions
    { t: T(355) - .1, dur: 2.0, ...lab(-6, { y: 1.45, fov: 50 }), creep: .2, drift: 0 },                                     // the same path
    { t: T(362) - .05, move: 'cut', ...roomMan(1.1, .25, 40), creep: .35 },                                                  // couldn't believe
    { t: T(375) - .05, move: 'cut', ...lab(-2, { dx: -.9, y: 1.4, fov: 46, look: [BX + 1.9, 1.3, -4.8] }), creep: .3, drift: 0 },   // the experiment
    { t: T(393) - .1, dur: 3.5, ...lab(-12, { dx: .9, y: 1.4, fov: 46, look: [BX - 1.9, 1.3, -14.6] }), creep: .2, drift: 0 },
    { t: T(408) - .05, move: 'cut', pos: [BX, 1.8, -26], look: [BX, 1.8, -30], fov: 44, creep: .3, drift: 0 },                 // a global disaster
    { t: T(410) - .05, move: 'cut', ...lab(1.0, { y: 1.8, fov: 50 }), creep: .25, drift: 0 },                                // every version caused it
    { t: T(416) - .05, move: 'cut', ...roomCop(1.1, -.25, 40), creep: .35 },                                                 // tomorrow
    { t: T(424) - .05, move: 'cut', ...cert2Shot(0, .8, 40), creep: .3, drift: .02 },                                         // the second certificate
    { t: T(436) - .1, dur: .9, ...cert2Shot(.16, .32, 40), creep: .35, drift: 0 },                                           // the bottom line
    { t: T(448) - .1, dur: .6, ...cert2Shot(.165, .3, 38), creep: .4, drift: 0 },                                           // SUBJECT 48
    { t: T(451) - .05, move: 'cut', ...roomMan(1.1, .2, 40), creep: .35 },                                                   // he looked up
    { t: T(454) - .05, move: 'cut', ...roomCop(.95, -.15, 38), creep: .4 },                                                  // smiling
    { t: T(468) - .05, move: 'cut', pos: [RX + .15, 1.95, -.2], look: [TVP.x, TVP.y - .1, TVP.z], fov: 58, creep: .3 },   // the TV turns on
    { t: T(474) - .05, move: 'cut', ...cctv },                                                                                // live: the station
    { t: T(489) - .1, dur: 2.5, pos: [LX + 1.6, 2.4, 1.5], look: [LX - .1, .8, -.6], fov: 46, creep: .1, drift: 0 },           // him in the middle
    { t: T(508) - .1, dur: 2.0, pos: [LX + .3, 1.9, 2.6], look: [LX + .2, .75, -.5], fov: 46, creep: .1, drift: 0 },             // the girl's hand
    { t: T(515) - .05, move: 'cut', ...roomCop(1.0, -.1, 38, .02), creep: .2 },                                              // the officer leans: whisper
    { t: T(528) - .05, move: 'cut', ...roomMan(1.0, .2, 38), creep: .4 },                                                    // he looks at the screen again
    { t: T(535) - .05, move: 'cut', pos: [LX + .9, 1.6, 2.2], look: [LX + .4, .85, -.5], fov: 38, creep: .15, drift: 0 },    // CCTV: the girl turns
    { t: T(546) - .1, dur: .5, pos: [LX + .5, 1.1, .45], look: [LX + .42, .9, -.5], fov: 36, creep: .2, drift: 0 },          // his face
    { t: T(548) + .3, move: 'cut', ...roomMan(.9, .1, 36), creep: .45 },                                                    // follow: his horror
  ];
  // a glide key here gives its START time; CamPath wants the end
  for (const k of keys) { if (k.dur && k.move !== 'whip') k.t += k.dur; if (k.creep > .3) k.creep = .3; }
  for (let i = 1; i < keys.length; i++) if (keys[i].t <= keys[i - 1].t || (keys[i].dur && keys[i].t - keys[i].dur < keys[i - 1].t)) console.log('CAMERA KEY ORDER', i, keys[i - 1].t.toFixed(2), keys[i].t.toFixed(2));
  const cp = new CamPath(keys, { fps: FPS, drift: .04 });
  for (const i of [46, 171, 180, 204, 248, 289, 351, 450, 547]) cp.kick(T(i) + .03, .5);
  for (const k of KNOCKS()) cp.kick(k, .45);
  return cp;
}
const KNOCKS = () => [T(263) + .25, T(263) + .62, T(264) + .55];

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words;
  T = i => ws[i].start; TE = i => ws[i].end;
  groups = groupWords(ws);
  DUR = Math.ceil((ws[ws.length - 1].end + 1.2) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#10141c');
  buildHouse(scene); buildCaller(scene); buildStreet(scene); buildLobby(scene); buildRoom(scene); buildLab(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  // the clones: one drawing (eyes shut, asleep), shared by many cards in the pods
  cast.clone.draw({ expr: 'neutral', blink: 1, armL: [6, 4], armR: [6, 4], lit: 1, shade: '#c8e0e8' });
  cast.clone.hide();
  const cm = cast.clone.mesh;
  dyn.clones = dyn.pods.map(p => {
    if (p.n === 48) return null;                                   // number 48 is empty: that one is him
    const m = new THREE.Mesh(cm.geometry, new THREE.MeshBasicMaterial({ map: cast.clone.tex, alphaTest: .4, side: THREE.DoubleSide, color: HDR(.75, .95, 1.0) }));
    m.userData.noShadow = true;   // world layer: the depth-only pass would hide a layer-1 card behind the glass
    m.scale.setScalar(.92); m.position.set(0, .2, .02); p.g.add(m); return m;
  });
  dyn.cam = cameraPath();
  // sound cues for stories/belge/mix.py
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', 0], ['doc', 26], ['call', 55], ['warn', 81], ['drive', 105], ['station', 123], ['tape', 142], ['scream', 170], ['dark', 197], ['order', 233], ['door', 257], ['follow', 266],
                        ['p2', 277], ['face', 294], ['cert2', 311], ['versions', 351], ['lab', 375], ['disaster', 408], ['subject', 424], ['smile', 454], ['live', 468], ['girl', 535], ['end', 548]]) cue(T(i), 'section', { name: n });
  for (const i of [4, 13, 14, 26, 140, 181]) cue(T(i) - .15, 'whoosh');
  cue(T(4) + .1, 'paper'); cue(T(311) + .3, 'paper'); cue(T(13), 'tick', { dur: 3 });
  cue(T(48), 'dial', { dur: 1.2 }); cue(T(55) - .3, 'ring', { dur: .6 });
  cue(T(105) + .2, 'engine', { dur: 3.5 }); cue(T(116), 'siren', { dur: 6 }); cue(T(118) - .4, 'doorslam');
  cue(T(142), 'tape', { dur: T(170) - T(142) }); cue(T(152) + .1, 'boom', { g: .6 }); cue(T(167), 'boom', { g: .7 }); cue(T(168) + .6, 'boom', { g: .6 });
  cue(T(171) + .05, 'chair'); cue(T(178), 'boom');
  cue(T(204) - .05, 'powerdown'); cue(T(206), 'ring', { dur: 1.6 }); cue(T(246) - .05, 'boom');
  for (const k of KNOCKS()) cue(k - .03, 'knock', { g: 1.2 });
  cue(T(266), 'rise', { dur: 1.0 });
  cue(T(289) - .5, 'creak', { dur: 1.2 }); cue(T(289) + .2, 'steps', { dur: 1.4 }); cue(T(300), 'boom', { g: .6 });
  cue(T(351), 'boom', { g: .7 }); cue(T(351) + .2, 'hum', { dur: T(362) - T(351) }); cue(T(375), 'hum', { dur: T(416) - T(375) });
  cue(T(411), 'alarm', { dur: T(416) - T(411) }); cue(T(450), 'boom', { g: .8 });
  cue(T(472) - .1, 'tvon'); cue(T(474), 'tape', { dur: T(515) - T(474) }); cue(T(535), 'tape', { dur: T(548) - T(535) }); cue(T(547), 'boom'); cue(T(548) + .2, 'rise', { dur: 1.2 });
}

// ---------------------------------------------------------------- PER FRAME
const SETS = ['house', 'caller', 'street', 'lobby', 'room', 'lab'];
const where = x => x < 50 ? 'house' : x < 150 ? 'caller' : x < 250 ? 'street' : x < 350 ? 'lobby' : x < 450 ? 'room' : 'lab';
const blink = (t, seed, ...sw) => blinkAt(t, seed, sw, FPS);
function lieFlat(toon, x, z, ang, cam, tint, scale = 1) {   // flat on the floor, face up (seen from the high CCTV camera)
  toon.place(x, .03, z, cam, tint, scale); toon.mesh.rotation.order = 'XYZ'; toon.mesh.rotation.set(-Math.PI / 2, 0, ang);
  toon.caster.rotation.copy(toon.mesh.rotation); toon.shadow.visible = false; toon.caster.visible = false;
}
export function frame(t, ctx) {
  const { cam, env } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const w = where(cam.position.x);
  for (const s of SETS) { sets[s].g.visible = s === w; sets[s].L.visible = s === w; }
  for (const c of Object.values(cast)) { c.hide(); c.mesh.rotation.z = 0; }
  const m = flap(env, t);
  const tint = [1, 1, 1];
  const fd = cam.position.distanceTo(cp.look);
  const P2 = T(277);
  let look = { focus: 3, coc: 0, range: 6 };
  dyn.cctv = null;
  const speakMan = (t > T(77) && t < T(81)) || (t > T(178) - .1 && t < T(181)) || (t > T(370) - .1 && t < T(375));   // his own lines
  const speakCop = (t > T(188) - .1 && t < T(197)) || (t > T(344) - .1 && t < T(362)) || (t > T(458) - .1 && t < T(468)) || (t > T(521) - .1 && t < T(528));
  const speakWoman = (t > T(71) - .1 && t < T(77)) || (t > T(88) - .1 && t < T(105)) || (t > T(216) - .1 && t < T(233)) || (t > T(240) - .1 && t < T(249));
  if (w === 'house') {
    const hr = t < T(13) ? 23 : 23, mn = 51 + Math.floor(t / 4) % 8;
    dyn.clockH.paint(`${hr}:${mn}`, hr, mn);
    const c = cast.man; c.show(); c.place(TABLE.x - .15, 0, TABLE.z - .45, cam, tint); c.castFrom(sets.house.key.position);
    const p = { expr: 'focused', mouth: speakMan ? m : 0, look: .1, lookY: .6, gazeY: 1, armL: [40, 70], armR: [40, 70], lit: 1, propR: 'paper', rim: { color: '#ffd8a0', a: .25 } };
    if (t > T(14) && t < T(26)) { p.expr = 'smug'; p.lookY = .2; p.gazeY = .3; }
    if (t > T(42)) { p.expr = 'worried'; p.sweat = lin(t, T(42), T(46)); }
    if (t > T(46)) { p.expr = 'surprised'; p.propR = 'phone'; p.armR = [150, 140]; p.armL = [20, 10]; p.lookY = 0; p.gazeY = 0; p.look = -.2; }
    if (t > T(77)) { p.expr = 'worried'; }
    if (t > T(97)) { p.expr = 'surprised'; p.brow = 1; }
    p.blink = blink(t, 2, T(14), T(42), T(46), T(77), T(97));
    c.draw(p);
    look = { focus: fd, coc: fd < 1 ? 2 : 3, range: fd < 1 ? .3 : 1 };
    Object.assign(look, { sat: 1.05, lift: [.05, .05, .09], bloom: .6, vignette: .35, tint: [1.03, .99, .95] });
  } else if (w === 'caller') {
    tint.splice(0, 3, .64, .66, .76);
    const c = cast.woman; c.show(); c.place(WOMAN.x, 0, WOMAN.z, cam, tint); c.castFrom(sets.caller.key.position);
    const p = { expr: 'worried', mouth: speakWoman ? m * .8 : 0, look: -.15, lookY: .1, armL: [14, 10], armR: [150, 140], propR: 'phone', lit: 1, shade: '#b8c0e0', rim: { color: '#bfe0ff', a: .35 } };
    if (t < T(65)) { p.expr = 'focused'; }
    if (t > T(66) && t < T(71)) { p.expr = 'surprised'; p.mouth = 0; }
    if (t > T(331) - .1) { p.expr = 'neutral'; p.mouth = 0; p.look = .3; p.armR = [14, 10]; p.propR = null; p.lookY = .5; p.gazeY = 1; }   // part 2: unaware, reading
    p.blink = blink(t, 5, T(66), T(81), T(214), T(233));
    c.draw(p);
    const ph = c.hand(1); if (ph) { dyn.phoneL.position.copy(ph).add(V(.08, .05, .15)); dyn.phoneL.intensity = p.propR ? .6 : 0; }
    look = { focus: fd, coc: 3, range: .6, sat: .9, lift: [.03, .04, .09], bloom: .5, vignette: .45, tint: [.92, .97, 1.08] };
  } else if (w === 'street') {
    const k = ramp(t, T(105), T(111) + .6), x = CAR_STOP.x - 9 * (1 - k);
    dyn.car.position.set(x, 0, CAR_STOP.z); dyn.car.rotation.y = 0;
    const ph = Math.sin(t * 5.2);                                             // the light bar: a slow, smooth swap (no strobe)
    dyn.barR.material.color.setRGB(.3 + .9 * Math.max(0, ph), .05, .05); dyn.barB.material.color.setRGB(.05, .1, .3 + .9 * Math.max(0, -ph));
    dyn.barLR.intensity = 1.2 * Math.max(0, ph); dyn.barLB.intensity = 1.2 * Math.max(0, -ph);
    if (t > T(116) + .3) { const c = cast.man; c.show(); const wk = lin(t, T(116) + .3, T(123)); c.place(CAR_STOP.x + .4 + wk * .4, 0, CAR_STOP.z - .7 - wk * 1.0, cam, tint, 1); c.castFrom(sets.street.key.position);
      c.draw({ expr: 'worried', look: -.3, lookY: -.2, armL: [14 + Math.sin(t * 8) * 10, 10], armR: [14 - Math.sin(t * 8) * 10, 10], lit: -1, bob: Math.abs(Math.sin(t * 8)) * -6, blink: blink(t, 3) }); }
    look = { focus: 4, coc: 1.5, range: 3, sat: 1.0, lift: [.03, .04, .1], bloom: .8, vignette: .4, tint: [.94, .97, 1.06] };
  } else if (w === 'lobby') {
    // three uses: he walks in (they recognise him); the recording (tomorrow: "he" with a weapon); the live feed (all down, him + the girl)
    const rec = t > T(142) - .2 && t < T(170), live = t > T(474) - .2;
    const cops = [['sgt', DESK.x - .3, DESK.z - .05], ['cop1', DESK.x + .55, DESK.z - .15], ['cop2', LX - .2, -2.0], ['cop3', LX + 1.7, -.4]];
    if (!rec && !live) {
      for (const [n, x, z] of cops) { const c = cast[n]; c.show(); c.place(x, 0, z, cam, tint); c.castFrom(sets.lobby.key.position);
        c.draw({ expr: t > T(125) - .1 ? 'surprised' : 'neutral', look: -.5, lookY: 0, gazeX: -1, armL: [14, 10], armR: [14, 10], lit: 1, blink: blink(t, n.length, T(125)) }); }
      const c = cast.man; c.show(); c.place(ENTRY.x + .5, 0, ENTRY.z - .3, cam, tint); c.castFrom(sets.lobby.key.position);
      c.draw({ expr: 'worried', look: .5, armL: [14, 10], armR: [14, 10], lit: 1, blink: blink(t, 4) });
      look = { focus: cam.position.distanceTo(V(DESK.x, 1.3, DESK.z)), coc: 2, range: 1.5, sat: 1.0, lift: [.05, .05, .07], bloom: .55, vignette: .3, tint: [.98, 1.0, 1.02] };
    } else if (rec) {
      // the double in his clothes walks in, raises a weapon; the officers drop (no flashes, no blood)
      const walk = lin(t, T(147), T(152)), x = ENTRY.x + walk * 1.5, z = ENTRY.z - walk * .7;
      const c = cast.man; c.show(); c.place(x, 0, z, cam, tint); c.castFrom(sets.lobby.key.position);
      const armed = t > T(160) - .1;
      c.draw({ expr: armed ? 'angry' : 'neutral', look: .5, armR: armed ? [95, 0] : [14 + Math.sin(t * 8) * 8, 10], propR: armed ? 'gun' : null, armL: [14, 10], lit: 1, bob: walk < 1 && walk > 0 ? Math.abs(Math.sin(t * 8)) * -6 : 0, blink: 0 });
      for (const [i, [n, x0, z0]] of cops.entries()) {
        const c2 = cast[n]; c2.show(); const down = t > T(167) + .35 * i;
        if (down) lieFlat(c2, x0 + (i % 2 ? .3 : -.3), z0 + .55, i % 2 ? 1.3 : -1.6, cam, tint);
        else { c2.place(x0, 0, z0, cam, tint); c2.castFrom(sets.lobby.key.position); }
        c2.draw({ expr: t > T(160) ? 'surprised' : 'neutral', look: -.5, armL: t > T(160) ? [150, 30] : [14, 10], armR: t > T(160) ? [150, 30] : [14, 10], blink: down ? 1 : 0, lit: 1 });
      }
      dyn.cctv = { live: false, clock: 9 * 3600 + 41 * 60 + 7 + (t - T(142)) * 1 };
      look = { focus: 4, coc: 0, range: 6, sat: 0, lift: [.08, .08, .08], bloom: .3, vignette: .55, tint: [1, 1, 1] };
    } else {
      // live: every officer on the floor; "him" (the clone) in the middle holding the girl's hand; she turns at the end
      for (const [i, [n, x0, z0]] of cops.entries()) { const c2 = cast[n]; c2.show(); lieFlat(c2, x0 + (i % 2 ? .3 : -.3), z0 + .55, i % 2 ? 1.3 : -1.6, cam, tint); c2.draw({ expr: 'neutral', blink: 1, armL: [80, 10], armR: [30, 10], lit: 1 }); }
      const c = cast.man; c.show(); c.place(LX - .05, 0, -.55, cam, tint); c.castFrom(sets.lobby.key.position);
      c.draw({ expr: 'neutral', look: .2, armR: [28, 0], armL: [14, 10], lit: 1, blink: blink(t, 9) });
      const g = cast.girl; g.show(); g.place(LX + .42, 0, -.5, cam, tint); g.castFrom(sets.lobby.key.position);
      const turn = ramp(t, T(538), T(542) + .2), back = turn < .45;
      g.draw({ expr: 'neutral', back, look: back ? 0 : (1 - turn) * .8, lookY: 0, armL: [32, 0], armR: [14, 10], lit: 1, blink: 0, lid: .1 });
      dyn.cctv = { live: true, clock: 23 * 3600 + 58 * 60 + 12 + (t - T(474)) };
      look = { focus: cam.position.distanceTo(V(LX + .2, .9, -.5)), coc: t > T(535) ? 2 : 0, range: 1.5, sat: .12, lift: [.06, .09, .07], bloom: .3, vignette: .55, tint: [.92, 1.06, .95] };
    }
  } else if (w === 'room') {
    const dark = t > TE(204) - .05;                                       // every light went out
    const ek = ramp(t, TE(204) + .8, TE(204) + 2.2), emerg = ek > 0;            // a red emergency light fades in after the blackout
    const mixv = (a, b) => a.map((v, i) => v + (b[i] - v) * ek);
    if (dark) tint.splice(0, 3, ...mixv([.62, .66, .78], [.8, .6, .63]));
    const doorOpen = ramp(t, T(287) - .4, T(289) + .2);
    dyn.door.rotation.y = -doorOpen * 1.6;
    dyn.bulb.material.color.copy(dark ? HDR(.08, .07, .06) : HDR(1.6, 1.4, 1.0));
    dyn.roomKey.intensity = dark ? 0 : 3.0; dyn.roomHemi.intensity = dark ? .22 + .13 * ek : 1.0;
    dyn.roomRed.intensity = 1.6 * ek; dyn.emerg.material.color.setRGB(.25 + 1.35 * ek, .05 + .15 * ek, .05 + .15 * ek);
    dyn.doorL.intensity = doorOpen * 1.2; dyn.tableL.intensity = doorOpen * 1.4;
    const tvOn = (t > T(140) - .3 && t < T(170)) || t > T(472) - .05, tvLive = t > T(472) - .05;
    const tvFade = tvLive ? lin(t, T(472) - .05, T(472) + .35) : 1;
    dyn.tv.paint(`${tvOn}-${tvLive}-${Math.floor(t * 6)}-${Math.round(tvFade * 6)}`, tvOn, tvLive, t);
    dyn.tv.material.color.setScalar(tvOn ? .4 + .8 * tvFade : 1);
    dyn.cert2.visible = t > T(313) + .3;
    // him: sits (behind his chair) on the left; jumps up; the phone; turns to the door
    const c = cast.man; c.show();
    const up = t > T(171) + .1, stood = up ? 1 : 0;
    dyn.chairs[0].rotation.z = up && t < P2 ? .35 * Math.min(1, (t - T(171) - .1) * 6) : 0;
    c.place(RMAN.x + .05, 0, RMAN.z + .05, cam, tint); c.castFrom(dark ? V(RDOOR.x, 2, -1.8) : dyn.roomKey.position);
    const p = { expr: 'worried', mouth: speakMan ? m : 0, look: .5, lookY: 0, armL: [14, 10], armR: [14, 10], lit: 1, rim: dark ? { color: ek > .5 ? '#ff6a6a' : '#bfe0ff', a: .45 } : { color: '#ffe8c0', a: .2 } };
    if (t < T(170)) { p.look = .6; p.lookY = -.3; p.gazeX = 1; p.gazeY = -1; p.expr = t > T(147) ? 'worried' : 'focused'; if (t > T(163)) p.expr = 'surprised'; }
    else if (t < T(181)) { p.expr = t > T(177) ? 'angry' : 'surprised'; p.armL = [60, 30]; p.armR = [60, 30]; p.brow = 1; if (t > T(178) - .1) { p.armL = [110, 20]; p.armR = [110, 20]; p.mouth = Math.max(.6, m); } }
    else if (t < T(197)) { p.expr = 'worried'; p.look = .6; }
    else if (t < T(205)) { p.expr = 'surprised'; p.look = 0; p.lookY = -.3; p.gazeY = -1; }
    else if (t < T(257)) { p.expr = t > T(246) ? 'surprised' : 'worried'; p.propR = 'phone'; p.armR = [150, 140]; p.look = -.1; p.sweat = 1; }
    else if (t < P2) { p.expr = 'surprised'; p.look = -.8; p.gazeX = -1; p.brow = 1; }
    else if (t < T(294)) { p.expr = 'worried'; p.look = -.8 * ramp(t, T(279), T(281)); p.gazeX = -1; }
    else if (t < T(424)) { p.expr = t > T(362) ? 'surprised' : 'worried'; p.look = .6; p.sweat = .8; }
    else if (t < T(451)) { p.expr = 'focused'; p.look = .3; p.lookY = .7; p.gazeY = 1; }
    else if (t < T(528)) { p.expr = t > T(458) ? 'surprised' : 'worried'; p.look = t > T(468) && t < T(515) ? .9 : .6; p.lookY = t > T(468) && t < T(515) ? -.3 : 0; p.sweat = 1; }
    else { p.expr = 'surprised'; p.look = .9; p.lookY = -.3; p.gazeX = 1; p.gazeY = -1; p.brow = 1; p.sweat = 1; if (t > T(547)) { p.look = .2; p.gazeX = 0; p.gazeY = 0; p.lookY = 0; } }
    p.blink = blink(t, 7, T(163), T(170), T(197), T(205), T(246), P2, T(294), T(362), T(451), T(528));
    if (p.expr === 'surprised' && t > T(528)) p.blink = 0;
    c.draw(p);
    if (p.propR === 'phone') { const ph = c.hand(1); if (ph) { dyn.manPhoneL.position.copy(ph).add(V(.06, .05, .15)); dyn.manPhoneL.intensity = .5; } } else dyn.manPhoneL.intensity = 0;
    // part 1: the interrogator; part 2: the double (enters through the door, sits opposite)
    if (t < P2) {
      const k = cast.cop1; k.show(); k.place(RCOP.x - .05, 0, RCOP.z + .05, cam, tint); k.castFrom(dyn.roomKey.position);
      k.draw({ expr: t > T(188) - .1 ? 'smug' : 'neutral', mouth: speakCop ? m : 0, look: -.6, gazeX: -1, armL: t > T(137) && t < T(142) ? [100, 20] : [14, 10], armR: [14, 10], lit: -1, blink: blink(t, 11, T(188)), lid: .15 });
    } else if (t > T(287) - .3) {
      const k = cast.double; k.show();
      const walk = lin(t, T(289) - .2, T(294) - .3), x = RDOOR.x + .2 + (RCOP.x - .05 - RDOOR.x - .2) * walk, z = RDOOR.z + .5 + (RCOP.z + .05 - RDOOR.z - .5) * walk;
      k.place(x, 0, z, cam, tint); k.castFrom(V(RDOOR.x, 2, -1.8));
      const lean = t > T(517) && t < T(528) ? 1 : 0;
      const q = { expr: 'neutral', mouth: speakCop ? m : 0, look: -.6, gazeX: -1, armL: [14, 10], armR: [14, 10], lit: -1, rim: { color: '#ff6a6a', a: .45 }, blink: blink(t, 13, T(294), T(454)), bob: walk > 0 && walk < 1 ? Math.abs(Math.sin(t * 8)) * -5 : 0 };
      if (t > T(313) - .2 && t < T(319)) { q.armL = [70, 30]; }
      if (t > T(454) - .1 && t < T(468)) q.expr = 'smug';
      if (lean) q.expr = 'smug';
      k.draw(q);
    }
    // lighting / grade
    look = { focus: fd, coc: fd < 1 ? 2 : fd < 4 ? 3 : 1, range: fd < 1 ? .3 : 1 };
    Object.assign(look, dark ? { sat: .9 + .1 * ek, lift: mixv([.02, .03, .07], [.06, .02, .03]), bloom: .5, vignette: .55 - .05 * ek, tint: mixv([.92, .97, 1.08], [1.08, .95, .95]) }
                                : { sat: 1.0, lift: [.05, .05, .05], bloom: .55, vignette: .38, tint: [1.02, 1.0, .96] });
  } else {
    // the lab: pods light up; at "every version eventually caused it" they turn red one by one; the world map goes red
    const red0 = T(411);
    for (const p of dyn.pods) {
      const red = t > red0 + (p.n - 1) * .045 && p.n !== 48;
      p.ring.material.color.copy(red ? HDR(1.4, .15, .15) : p.n === 48 ? HDR(.4, .4, .45) : HDR(.3, 1.2, 1.4));
      p.num.paint((red ? 'r' : 'c') + p.n, p.n, red);
    }
    dyn.labRed.intensity = t > red0 ? 2.5 * lin(t, red0, red0 + 1.5) : 0;
    dyn.world.paint(Math.round(lin(t, T(408), T(410) + .5) * 40), lin(t, T(408), T(410) + .5));
    look = { focus: 4, coc: 1.5, range: 3, sat: 1.05, lift: [.03, .06, .08], bloom: .75, vignette: .4, tint: [.95, 1.0, 1.05] };
  }
  look.blur = cp.moving > .15 ? 14 : 0;
  look.flash = 0;
  look.captions = false;
  dyn.t = t; dyn.w = w;
  return look;
}

// ---------------------------------------------------------------- OVERLAY: CCTV frame, captions, FOLLOW buttons
const hms = s => { s = Math.floor(s); const h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, x = s % 60; return [h, m, x].map(v => String(v).padStart(2, '0')).join(':'); };
function followButton(g, Wd, H, s, t, t0, label) {
  const k = Math.min(1, (t - t0) / .35), pop = k < 1 ? 1 + .25 * Math.sin(k * Math.PI) : 1 + .03 * Math.sin((t - t0) * 6);
  const bw = 440 * s * pop, bh = 104 * s * pop, x = Wd / 2 - bw / 2, y = H * .84 - bh / 2;
  g.save(); g.globalAlpha = Math.min(1, k * 1.5);
  g.fillStyle = 'rgba(10,6,20,.45)'; g.beginPath(); g.roundRect(x + 6 * s, y + 8 * s, bw, bh, 22 * s); g.fill();
  g.fillStyle = '#e8283a'; g.beginPath(); g.roundRect(x, y, bw, bh, 22 * s); g.fill(); g.strokeStyle = '#2a1a2c'; g.lineWidth = 6 * s; g.stroke();
  g.fillStyle = '#ffffff'; g.font = `900 ${54 * s * pop}px "Segoe UI Black", "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FOLLOW', Wd / 2, y + bh / 2 + 2 * s);
  if (label) { g.font = `900 ${44 * s}px "Segoe UI Black", "Arial Black", sans-serif`; g.lineJoin = 'round'; g.strokeStyle = '#140c1c'; g.lineWidth = 10 * s; g.strokeText(label, Wd / 2, y - 46 * s); g.fillStyle = '#ffd24a'; g.fillText(label, Wd / 2, y - 46 * s); }
  g.restore();
}
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Wd / 1080;
  if (dyn.cctv) {
    const c = dyn.cctv;
    g.save();
    for (let y = 0; y < H; y += 6 * s) { g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(0, y, Wd, 2.5 * s); }
    const R = rng(Math.floor(t * FPS) + 3); g.fillStyle = 'rgba(255,255,255,.06)'; for (let k = 0; k < 160; k++) g.fillRect(R() * Wd, R() * H, 2 * s, 2 * s);   // fine grain
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 5 * s; const m = 50 * s, L = 70 * s;
    for (const [x, y, sx, sy] of [[m, m, 1, 1], [Wd - m, m, -1, 1], [m, H - m, 1, -1], [Wd - m, H - m, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * L); g.lineTo(x, y); g.lineTo(x + sx * L, y); g.stroke(); }
    g.font = `900 ${46 * s}px monospace`; g.textBaseline = 'top'; g.textAlign = 'left';
    g.fillStyle = c.live ? '#ff4040' : '#ffffff'; g.fillText(c.live ? '● LIVE' : '● REC', 80 * s, 90 * s);
    g.fillStyle = '#ffffff'; g.font = `700 ${36 * s}px monospace`; g.textAlign = 'right'; g.fillText('CAM 02  LOBBY', Wd - 80 * s, 96 * s);
    g.textAlign = 'left'; g.fillText((c.live ? '12/09/2026  ' : '12/10/2026  ') + hms(c.clock), 80 * s, H - 150 * s);
    g.restore();
  }
  drawCaption(g, groups, t, Wd, H);
  if (t > T(266) && t < T(277) - .05) followButton(g, Wd, H, s, t, T(266), 'PART 2');
  if (t > T(548)) followButton(g, Wd, H, s, t, T(548), null);
}
