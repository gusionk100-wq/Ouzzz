// Deniz (The Deep) — an English horror short in the egg-head style. Fiction, the user's own script.
// They send a man eleven kilometres down in a steel ball because the cameras keep dying at the same spot. At the bottom
// something hits the glass: a black creature, long fingers, red eyes. The outside microphone picks up HIS voice from it:
// "Everything is fine. Bring me up." His radio is dead. The crew pull him up; on deck he runs to the two men, "Run!",
// and it is already standing behind them. "Where are you running?"
// One world, no hard cuts: the SHIP floats at sea level (deck y 0, sea y -2), the DEEP is straight below it (the ball
// at y -38.5, the seabed at y -40), so the lowering is one long glide down through the surface. Whips: up / down / inside.
// The ball: an outer steel shell (front faces) and an inner painted shell (back faces), both with a window hole. Hide the
// outer shell and a camera outside sees straight into the ball (a cutaway): the near half of the inner shell is culled.
import * as THREE from 'three';
import { woodTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D } from '/engine/src/vista.js';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, beam, glow, addBlend } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';

export const NAME = 'deniz';
export const FPS = 30;
export let DUR = 60;   // recomputed in setup() from the last word
export const CUES = [];

const S = smoother;
const ramp = (t, a, b) => S(Math.max(0, Math.min(1, (t - a) / (b - a))));
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const hash = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
let groups;
let cast = {}, smokes = {}, dyn = {};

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
// a thin cylinder from a to b (cables), re-aimed every frame
function rope(r, m, g) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8), m); c.userData.noShadow = true; g.add(c);
  c.span = (a, b) => { c.position.copy(a).lerp(b, .5); c.scale.set(1, Math.max(.001, a.distanceTo(b)), 1); c.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); };
  return c;
}

// ---------------------------------------------------------------- PLACES
const SEA = -2.0;                         // the sea surface
const SD = V(0, 1.6, -2.2);               // the ball on deck (in its cradle)
const SC = V(0, -38.5, -6);               // the ball at the bottom
const BED = SC.y - 1.5;                   // the seabed under it
const R = 1.5, RI = 1.42, WA = .34;        // outer / inner radius, the window's angular radius
const PIV = V(0, 0, -3.7), ALEN = 5.9;    // the A-frame's hinge on the stern and its height
const CON = V(-2.6, 0, 1.6);              // the console (monitors, speaker) on the port side, facing +x
const C1 = V(-.62, 0, 2.9), C2 = V(.62, 0, 2.9), CR = V(0, 0, 4.35);   // the two men; the creature behind them
const CC1 = V(-1.75, 0, 1.05), CC2 = V(-1.75, 0, 2.2);                     // the two men at the console
const MD = V(1.7, 0, .2);                 // him on deck before the dive

// ---------------------------------------------------------------- PAINTED TEXTURES
function skyTex() {
  const [c, g] = cv(2048, 1024), Rn = rng(5);
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, D('#060a1c')); gr.addColorStop(.42, D('#14204a')); gr.addColorStop(.5, D('#2a3a6e')); gr.addColorStop(.52, D('#0a1226')); gr.addColorStop(1, D('#050812'));
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
  for (let k = 0; k < 700; k++) { const y = Rn() * 470; g.globalAlpha = .3 + Rn() * .7; g.fillStyle = '#ffffff'; g.fillRect(Rn() * 2048, y, 1.5 + Rn() * 1.5, 1.5 + Rn() * 1.5); }
  g.globalAlpha = 1;
  // the moon and a thin cloud band
  g.fillStyle = D('#f4f0dc'); g.beginPath(); g.arc(560, 250, 34, 0, 6.29); g.fill();
  const mg = g.createRadialGradient(560, 250, 30, 560, 250, 160); mg.addColorStop(0, 'rgba(200,210,255,.35)'); mg.addColorStop(1, 'rgba(200,210,255,0)'); g.fillStyle = mg; g.fillRect(380, 80, 360, 360);
  g.fillStyle = D('#1c2850'); for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(300 + k * 190, 360 + Math.sin(k) * 30, 160, 16, 0, 0, 6.29); g.fill(); }
  return tx(c);
}
function seaTex() {
  const [c, g] = cv(512, 512), Rn = rng(9);
  g.fillStyle = D('#12284a'); g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 140; k++) {
    const x = Rn() * 512, y = Rn() * 512, w = 30 + Rn() * 70;
    g.strokeStyle = Rn() < .5 ? D('#2a4a7a') : D('#0a1a34'); g.lineWidth = 3 + Rn() * 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 8, x + w, y); g.stroke();
  }
  return tx(c, [60, 60]);
}
function sandTex() {
  const [c, g] = cv(512, 512), Rn = rng(3);
  g.fillStyle = D('#5a5a6a'); g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 400; k++) { g.fillStyle = Rn() < .5 ? D('#4a4a5a') : D('#6a6a7a'); g.beginPath(); g.ellipse(Rn() * 512, Rn() * 512, 2 + Rn() * 8, 1 + Rn() * 4, Rn() * 3, 0, 6.29); g.fill(); }
  for (let k = 0; k < 30; k++) { g.strokeStyle = D('#4a4a5c'); g.lineWidth = 3; const y = Rn() * 512; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y - 12, 340, y + 12, 512, y); g.stroke(); }
  return tx(c, [14, 14]);
}
// the ball's shells: steel with rivet rings (outer) or painted green-grey panels (inner); a clear hole for the window
function shellTex(inner) {
  const W = inner ? 1024 : 2048, H = W / 2, [c, g] = cv(W, H);
  g.fillStyle = inner ? D('#8a9a8a') : D('#6a7a8c'); g.fillRect(0, 0, W, H);
  const seam = inner ? D('#5a6a5a') : D('#3a4656'), riv = inner ? D('#b8c4b4') : D('#a8b4c4');
  g.strokeStyle = seam; g.lineWidth = W / 512;
  for (const v of [.22, .38, .62, .78]) { g.beginPath(); g.moveTo(0, v * H); g.lineTo(W, v * H); g.stroke();
    g.fillStyle = riv; for (let x = 0; x < W; x += W / 96) { g.beginPath(); g.arc(x, v * H + W / 300, W / 400, 0, 6.29); g.fill(); } }
  for (let k = 0; k < 8; k++) { const x = (k + .5) * W / 8; g.beginPath(); g.moveTo(x, .22 * H); g.lineTo(x, .78 * H); g.stroke(); }
  if (!inner) { const Rn = rng(4); for (let k = 0; k < 60; k++) { g.fillStyle = 'rgba(40,30,30,.18)'; g.beginPath(); g.ellipse(Rn() * W, Rn() * H, 10 + Rn() * 40, 4 + Rn() * 10, 0, 0, 6.29); g.fill(); } }
  // the window: a round hole at the front (+z = u .25, the equator)
  const rx = WA / (2 * Math.PI) * W, ry = WA / Math.PI * H;
  g.fillStyle = inner ? D('#4a5248') : D('#2a323e'); g.beginPath(); g.ellipse(.25 * W, H / 2, rx * 1.22, ry * 1.22, 0, 0, 6.29); g.fill();
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(.25 * W, H / 2, rx, ry, 0, 0, 6.29); g.fill(); g.globalCompositeOperation = 'source-over';
  const t = tx(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function deckTex() { return woodTex({ base: '#6a6458', plank: 48, seed: 7, rep: [3, 6] }); }

// ---------------------------------------------------------------- THE CREATURE (a drawn card, 600 x 1200 px = 1.2 x 2.4 m)
const CW = 600, CH = 1200, CHT = 2.4, NECK = [300, 250];
const EYES = [[268, 150], [332, 150]];
function drawCreature(g, w, h, { pose = 'stand', tilt = 0, mouth = 0, wet = 0, glow: eg = 1 }) {
  g.clearRect(0, 0, w, h);
  const ink = '#06050a', fill = '#0c0a14', rim = '#3a3a5e';
  g.lineJoin = 'round'; g.lineCap = 'round';
  const limb = (pts, wd) => { g.strokeStyle = rim; g.lineWidth = wd + 8; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    g.strokeStyle = fill; g.lineWidth = wd; g.stroke(); };
  const hand = (x, y, ang, spread = .5, len = 120) => {      // a small palm and four very long, thin fingers
    g.fillStyle = fill; g.strokeStyle = rim; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, 22, 26, ang, 0, 6.29); g.fill(); g.stroke();
    for (let k = 0; k < 4; k++) {
      const a = ang + (k - 1.5) * spread * .45, L = len * (k === 0 || k === 3 ? .82 : 1);
      const ex = x + Math.sin(a) * L, ey = y - Math.cos(a) * L, mx = x + Math.sin(a) * L * .55 + Math.cos(a) * 8, my = y - Math.cos(a) * L * .55 + Math.sin(a) * 8;
      g.strokeStyle = rim; g.lineWidth = 13; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
      g.strokeStyle = fill; g.lineWidth = 7; g.stroke();
      g.fillStyle = D('#c8c8d8'); g.beginPath(); g.arc(ex, ey, 3, 0, 6.29); g.fill();        // a pale claw tip
    }
  };
  // legs: long, thin, knees a little bent
  limb([[270, 640], [250, 900], [262, 1180]], 26); limb([[330, 640], [352, 900], [338, 1180]], 26);
  // torso: thin, hunched, ribs
  g.fillStyle = fill; g.strokeStyle = rim; g.lineWidth = 6;
  g.beginPath(); g.moveTo(232, 290); g.bezierCurveTo(212, 420, 236, 560, 262, 660); g.lineTo(338, 660); g.bezierCurveTo(364, 560, 388, 420, 368, 290);
  g.quadraticCurveTo(300, 262, 232, 290); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = '#1e1c30'; g.lineWidth = 5; for (let k = 0; k < 5; k++) { const y = 360 + k * 34; g.beginPath(); g.moveTo(252, y); g.quadraticCurveTo(300, y + 12, 348, y); g.stroke(); }
  // arms
  if (pose === 'stand') { limb([[240, 300], [205, 520], [186, 760]], 22); limb([[360, 300], [395, 520], [414, 760]], 22); hand(186, 770, Math.PI + .08, .45, 150); hand(414, 770, Math.PI - .08, .45, 150); }
  else if (pose === 'glass') { limb([[240, 300], [140, 380], [150, 200]], 22); limb([[360, 300], [460, 380], [450, 200]], 22); hand(152, 190, -.25, .9, 150); hand(448, 190, .25, .9, 150); }
  else if (pose === 'slap') { limb([[240, 300], [205, 520], [186, 760]], 22); hand(186, 770, Math.PI + .08, .45, 150); limb([[360, 300], [450, 300], [380, 120]], 22); hand(382, 110, .1, 1.0, 165); }
  // the head: long, a little pointed, tilted
  g.save(); g.translate(...NECK); g.rotate(tilt); g.translate(-NECK[0], -NECK[1]);
  g.strokeStyle = fill; g.lineWidth = 40; g.beginPath(); g.moveTo(300, 290); g.lineTo(300, 220); g.stroke();
  g.fillStyle = fill; g.strokeStyle = rim; g.lineWidth = 6;
  g.beginPath(); g.moveTo(300, 22); g.bezierCurveTo(372, 30, 384, 150, 360, 210); g.quadraticCurveTo(334, 262, 300, 266); g.quadraticCurveTo(266, 262, 240, 210); g.bezierCurveTo(216, 150, 228, 30, 300, 22); g.closePath(); g.fill(); g.stroke();
  // eyes: red, glowing
  for (const [ex, ey] of EYES) {
    const gr = g.createRadialGradient(ex, ey, 2, ex, ey, 34); gr.addColorStop(0, `rgba(255,40,30,${.55 * eg})`); gr.addColorStop(1, 'rgba(255,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(ex, ey, 34, 0, 6.29); g.fill();
    g.fillStyle = '#ff1a10'; g.beginPath(); g.ellipse(ex, ey, 15, 11, (ex - 300) * .012, 0, 6.29); g.fill();
    g.fillStyle = `rgba(255,${200 * eg},${150 * eg},1)`; g.beginPath(); g.ellipse(ex, ey, 6, 4, 0, 0, 6.29); g.fill();
  }
  // the mouth: a thin slit that opens into a black hole with pale needle teeth
  const mo = Math.min(1, mouth);
  g.fillStyle = '#000000'; g.strokeStyle = '#2a2236'; g.lineWidth = 3;
  g.beginPath(); g.ellipse(300, 218, 30 + 10 * mo, 3 + 26 * mo, 0, 0, 6.29); g.fill(); g.stroke();
  if (mo > .15) { g.fillStyle = D('#d8d8e0'); for (let k = -3; k <= 3; k++) { const x = 300 + k * 8.5, y0 = 218 - (3 + 26 * mo) * Math.cos(k * .3); g.beginPath(); g.moveTo(x - 3, y0); g.lineTo(x + 3, y0); g.lineTo(x, y0 + 10 * mo); g.closePath(); g.fill();
    const y1 = 218 + (3 + 26 * mo) * Math.cos(k * .3); g.beginPath(); g.moveTo(x - 3, y1); g.lineTo(x + 3, y1); g.lineTo(x, y1 - 9 * mo); g.closePath(); g.fill(); } }
  g.restore();
  // wet: pale highlights running down the body
  if (wet > 0) {
    g.globalAlpha = wet * .55; g.strokeStyle = D('#8ab0d8'); g.lineWidth = 3;
    for (const [x, y, l] of [[244, 330, 140], [356, 340, 120], [300, 420, 90], [262, 700, 160], [338, 720, 140], [196, 560, 120], [404, 560, 110]]) {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y + l); g.stroke(); g.fillStyle = D('#a8c8e8'); g.beginPath(); g.arc(x + 2, y + l + 5, 4, 0, 6.29); g.fill(); }
    g.globalAlpha = 1;
  }
}
class Creature {
  constructor(scene) {
    const [c, g] = cv(CW, CH); this.c = c; this.g = g; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(CW / CH * CHT, CHT); geo.translate(0, CHT / 2, 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: .05, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.layers.set(1); scene.add(this.mesh);
    this.eyes = EYES.map(() => glow(scene, [0, 0, 0], '#ff2010', .3, 1));
    this.key = ''; this.p = {};
  }
  hide() { this.mesh.visible = false; for (const e of this.eyes) e.visible = false; }
  draw(p) { const k = JSON.stringify(p, (a, v) => typeof v === 'number' ? Math.round(v * 30) / 30 : v); if (k !== this.key) { this.key = k; drawCreature(this.g, CW, CH, p); this.tex.needsUpdate = true; } this.p = p; }
  place(x, y, z, cam, { tint = 1, scale = 1, glowK = 1 } = {}) {
    this.mesh.visible = true; this.mesh.position.set(x, y, z); this.mesh.scale.setScalar(scale);
    this.mesh.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z); this.mat.color.setScalar(tint);
    const tl = this.p.tilt || 0;
    EYES.forEach(([ex, ey], i) => {
      const dx = ex - NECK[0], dy = ey - NECK[1], rx = NECK[0] + dx * Math.cos(tl) - dy * Math.sin(tl), ry = NECK[1] + dx * Math.sin(tl) + dy * Math.cos(tl);
      const p = this.toWorld(rx, ry, .03); const e = this.eyes[i]; e.position.copy(p); e.visible = glowK > 0.01;
      e.material.opacity = glowK; e.scale.setScalar(.075 * scale * (.8 + .4 * glowK));
    });
  }
  toWorld(px, py, lift = 0) {
    const s = CHT / CH * this.mesh.scale.x, ry = this.mesh.rotation.y, m = this.mesh.position;
    const lx = (px - CW / 2) * s, ly = (CH - py) * s;
    return V(m.x + Math.cos(ry) * lx + Math.sin(ry) * lift, m.y + ly, m.z - Math.sin(ry) * lx + Math.cos(ry) * lift);
  }
}

// ---------------------------------------------------------------- SHIP (sea level)
function buildShip(scene) {
  const g = new THREE.Group(); scene.add(g);
  dyn.sky = new THREE.Mesh(new THREE.SphereGeometry(80, 48, 24), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false }));
  dyn.sky.position.set(0, -6, 0); scene.add(dyn.sky);
  dyn.seaTex = seaTex();
  dyn.sea = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshLambertMaterial({ map: dyn.seaTex, side: THREE.DoubleSide }));
  dyn.sea.rotation.x = -Math.PI / 2; dyn.sea.position.y = SEA; dyn.sea.userData.noShadow = true; scene.add(dyn.sea);
  // the hull and the deck
  const hullM = flat('#3a2a34');
  box(7.2, 2.9, 13.4, hullM, 0, -1.45, 2.3, g);
  box(7.24, .22, 13.44, flat('#d8d4cc'), 0, -.35, 2.3, g);
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(7, 13.2), painted(deckTex())); deck.rotation.x = -Math.PI / 2; deck.position.set(0, .002, 2.3); g.add(deck);
  // rails: posts and a top bar on both sides and the stern corners
  const railM = flat('#d8d8d0');
  for (const s of [-1, 1]) {
    for (let z = -4.2; z < 8.8; z += 1.1) cyl(.03, .03, 1.0, railM, s * 3.5, .5, z, g, 8);
    box(.06, .06, 13.2, railM, s * 3.5, 1.0, 2.3, g); box(.04, .04, 13.2, railM, s * 3.5, .55, 2.3, g);
    box(1.3, .06, .06, railM, s * 2.85, 1.0, -4.38, g); box(1.3, .04, .04, railM, s * 2.85, .55, -4.38, g);
  }
  // the deckhouse at the bow: white, a lit window, a door
  box(6.6, 3.2, 3.6, flat('#d8dce0'), 0, 1.6, 7.0, g); box(6.8, .14, 3.8, flat('#9aa0a8'), 0, 3.25, 7.0, g);
  for (const x of [-2.2, 2.2]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .7), new THREE.MeshBasicMaterial({ color: HDR(1.1, .85, .55) })); w.position.set(x, 2.1, 5.19); g.add(w); w.userData.noShadow = true; }
  box(.95, 2.0, .06, flat('#6a7480'), .4, 1.0, 5.2, g); cyl(.03, .03, .05, flat('#c8c8c8'), .78, 1.0, 5.24, g, 8);
  cyl(.12, .12, 1.6, flat('#d8dce0'), -1.8, 4.05, 7.4, g, 12);                  // a mast with a red light
  dyn.mastL = glow(scene, [-1.8, 4.9, 7.4], '#ff3020', .5, .9);
  // the cradle for the ball
  for (const x of [-.8, .8]) box(.22, .3, 2.2, flat('#c89a2a'), x, .15, SD.z, g);
  // the console: a desk with three monitors and a speaker (port side, facing +x)
  box(.7, .95, 2.0, flat('#4a5260'), CON.x, .475, CON.z, g); box(.8, .05, 2.1, flat('#2a2e36'), CON.x, .975, CON.z, g);
  dyn.mons = [];
  for (let k = 0; k < 3; k++) {
    const z = CON.z - .62 + k * .62;
    box(.06, .42, .56, flat('#1a1c22'), CON.x - .1, 1.25, z, g); box(.04, .22, .06, flat('#1a1c22'), CON.x - .12, 1.05, z, g);
    const m = screenCard(.5, .36, 320, drawMonitor, { gain: 1.25 }); m.rotation.y = Math.PI / 2; m.position.set(CON.x - .066, 1.25, z); g.add(m); dyn.mons.push(m);
  }
  box(.1, .2, .26, flat('#2a2a30'), CON.x + .1, 1.1, CON.z + 1.15, g);      // the speaker box
  dyn.spk = screenCard(.2, .14, 160, drawSpeaker, { gain: 1.1 }); dyn.spk.rotation.y = Math.PI / 2; dyn.spk.position.set(CON.x + .152, 1.1, CON.z + 1.15); g.add(dyn.spk);
  // the winch: a drum on a frame, the cable runs to the A-frame's top
  dyn.WINCH = V(0, .55, -.2 - 0);
  box(.9, .9, .12, flat('#c89a2a'), 2.6, .45, -1.15, g); box(.9, .9, .12, flat('#c89a2a'), 2.6, .45, .35, g);
  dyn.drum = new THREE.Group(); dyn.drum.position.set(2.6, .55, -.4); g.add(dyn.drum);
  { const d = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, 1.3, 24), painted(drumTex())); d.rotation.x = Math.PI / 2; dyn.drum.add(d); }
  // the A-frame: two yellow legs on a hinge at the stern, a beam and a sheave at the top
  dyn.aframe = new THREE.Group(); dyn.aframe.position.copy(PIV); g.add(dyn.aframe);
  const yel = flat('#e8b020');
  for (const x of [-2.0, 2.0]) { box(.26, ALEN, .26, yel, x, ALEN / 2, 0, dyn.aframe); box(.5, .3, .5, flat('#5a5a60'), x, .15, 0, g).position.z = PIV.z; }
  box(4.26, .32, .32, yel, 0, ALEN, 0, dyn.aframe);
  cyl(.2, .2, .12, flat('#5a5a60'), 0, ALEN - .3, 0, dyn.aframe, 20).rotation.z = Math.PI / 2;
  // deck lights on the A-frame, the cables
  const cab = flat('#2a2a2e');
  dyn.cableA = rope(.025, cab, scene); dyn.cableB = rope(.025, cab, scene);
  const L = new THREE.Group(); scene.add(L);
  dyn.flood = keySpot('#ffe0b0', 7, [0, 6.2, 3.5], [0, 0, -1], .75, { far: 30 }); L.add(dyn.flood, dyn.flood.target);
  dyn.flood2 = new THREE.PointLight('#ffd8a0', 3, 14, 1.2); dyn.flood2.position.set(0, 3.6, 5.0); L.add(dyn.flood2);
  dyn.aft = new THREE.PointLight('#ffd8a0', 10, 12, 1.1); dyn.aft.position.set(1.5, 5.0, -8.5); L.add(dyn.aft);
  dyn.ship = g; dyn.shipL = L;
  shadows(g);
}
function drumTex() { const [c, g] = cv(256, 128); g.fillStyle = D('#3a3a40'); g.fillRect(0, 0, 256, 128); g.strokeStyle = D('#1a1a1e'); g.lineWidth = 3; for (let x = 0; x < 256; x += 7) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, 128); g.stroke(); } return tx(c); }
// a monitor: the seafloor under a lamp, a camera label; dead = static + SIGNAL LOST
function drawMonitor(g, w, h, n, dead, seed) {
  if (!dead) {
    const gr = g.createRadialGradient(w / 2, h * .7, 10, w / 2, h * .7, w * .7); gr.addColorStop(0, '#4a6a6a'); gr.addColorStop(1, '#06121a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(160,190,190,.5)'; for (let k = 0; k < 40; k++) g.fillRect(hash(k, n) * w, hash(k, n + 3) * h, 2, 2);
    g.fillStyle = '#2a3a3a'; g.beginPath(); g.ellipse(w * .3 + n * 30, h * .8, 40, 12, 0, 0, 6.29); g.fill();
    g.fillStyle = '#ff3030'; g.beginPath(); g.arc(18, 18, 6, 0, 6.29); g.fill();
  } else {
    const id = g.createImageData(w, h); let s = seed * 7919 + 1;
    for (let i = 0; i < id.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = (s >> 16) & 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v * .85; id.data[i + 3] = 255; }
    g.putImageData(id, 0, 0);
    g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(0, h * .38, w, h * .24);
    g.fillStyle = '#ff3a30'; g.font = '900 34px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SIGNAL LOST', w / 2, h / 2 + 2);
  }
  g.fillStyle = '#e8f0f0'; g.font = '700 22px "DejaVu Sans Mono", monospace'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(`CAM ${n}  10,994 m`, 34, 8);
  g.strokeStyle = '#000000'; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
}
function drawSpeaker(g, w, h, on) {
  g.fillStyle = '#2a2a30'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#121216'; for (let y = 14; y < h - 8; y += 12) for (let x = 14; x < w - 40; x += 12) { g.beginPath(); g.arc(x, y, 3.5, 0, 6.29); g.fill(); }
  g.fillStyle = on ? '#40ff60' : '#1a3a1e'; g.beginPath(); g.arc(w - 20, 20, 8, 0, 6.29); g.fill();
}

// ---------------------------------------------------------------- THE BALL (moves: deck -> sea -> bottom -> deck)
function buildBall(scene) {
  const b = new THREE.Group(); scene.add(b); dyn.ball = b;
  // real holes and an inward-facing inner shell (the character pass's depth copy ignores alpha and draws front faces only)
  dyn.outer = new THREE.Mesh(holedSphere(R, 160, 100, false), painted(shellTex(false)));
  dyn.inner = new THREE.Mesh(holedSphere(RI, 160, 100, true), painted(shellTex(true)));
  b.add(dyn.outer, dyn.inner); dyn.outer.castShadow = true; dyn.inner.receiveShadow = true; dyn.inner.userData.noShadow = true;
  const steel = flat('#4a5664'), dark = flat('#20262e');
  // the window: a thick bolted rim, a faint glass, the crack
  const wz = R * Math.cos(WA), wr = R * Math.sin(WA);
  const wg = new THREE.Group(); b.add(wg); dyn.win = wg;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(wr, .07, 12, 40), steel); rim.position.set(0, 0, wz + .02); wg.add(rim);
  for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; const bt = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), flat('#a8b4c0')); bt.position.set(Math.cos(a) * (wr + .02), Math.sin(a) * (wr + .02), wz + .09); wg.add(bt); }
  { const ir = new THREE.Mesh(new THREE.TorusGeometry(RI * Math.sin(WA), .05, 10, 40), flat('#3a4238')); ir.position.set(0, 0, RI * Math.cos(WA) - .01); wg.add(ir); }
  const glass = new THREE.Mesh(new THREE.CircleGeometry(wr, 40), new THREE.MeshBasicMaterial({ color: '#a8d0e8', transparent: true, opacity: .06, depthWrite: false }));
  glass.position.set(0, 0, wz - .02); glass.layers.set(1); glass.renderOrder = 5; glass.userData.noShadow = true; wg.add(glass);
  dyn.crack = screenCard(wr * 2, wr * 2, 400, drawCrack, { add: true, gain: 1.2, layer: 1 }); dyn.crack.paint('0'); dyn.crack.position.set(0, 0, wz - .01); dyn.crack.renderOrder = 6; wg.add(dyn.crack);
  // the hatch on top (a lid on a hinge), the cable eye, two lamps and the microphone
  cyl(.42, .46, .12, steel, 0, R - .02, 0, b, 28);
  dyn.lid = new THREE.Group(); dyn.lid.position.set(0, R + .06, -.42); b.add(dyn.lid);
  cyl(.44, .44, .08, flat('#5a6878'), 0, .04, .42, dyn.lid, 28); box(.05, .14, .3, dark, 0, .14, .42, dyn.lid);
  cyl(.03, .03, .4, dark, 0, R + .34, 0, b, 8); { const e = new THREE.Mesh(new THREE.TorusGeometry(.1, .025, 8, 20), dark); e.position.set(0, R + .55, 0); b.add(e); }
  dyn.lamps = [];
  for (const s of [-1, 1]) {
    const d = V(s * .55, -.42, .72).normalize().multiplyScalar(R);
    const h = cyl(.09, .11, .22, dark, d.x, d.y, d.z, b, 16); h.lookAt(d.clone().multiplyScalar(2)); h.rotateX(Math.PI / 2);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.08, 16), new THREE.MeshBasicMaterial({ color: HDR(3, 2.8, 2.4) })); lens.position.copy(d.clone().multiplyScalar(1.075)); lens.lookAt(d.clone().multiplyScalar(3)); b.add(lens);
    dyn.lamps.push(lens);
  }
  const md = V(.62, .58, .55).normalize(); dyn.MIC = md.clone().multiplyScalar(R + .12);
  { const st = cyl(.025, .025, .3, dark, 0, 0, 0, b, 8); st.position.copy(md.clone().multiplyScalar(R + .1)); st.quaternion.setFromUnitVectors(V(0, 1, 0), md);
    const hd = cyl(.06, .05, .2, flat('#2a2a30'), 0, 0, 0, b, 16); hd.position.copy(md.clone().multiplyScalar(R + .3)); hd.quaternion.setFromUnitVectors(V(0, 1, 0), md);
    const gr = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 10), flat('#6a6a72')); gr.position.copy(md.clone().multiplyScalar(R + .42)); b.add(gr); dyn.MIC = gr.position.clone(); }
  // inside: a floor plate, a seat, gauges, the radio on the left wall, a cage lamp
  const fy = -1.0;
  { const f = new THREE.Mesh(new THREE.CircleGeometry(Math.sqrt(RI * RI - fy * fy) - .02, 40), flat('#4a5048')); f.rotation.x = -Math.PI / 2; f.position.y = fy; b.add(f); f.receiveShadow = true; }
  dyn.radio = new THREE.Group(); dyn.radio.position.set(-1.12, .05, -.32); dyn.radio.rotation.y = Math.PI / 2 - .25; b.add(dyn.radio);
  box(.36, .24, .14, flat('#3a4a3a'), 0, 0, 0, dyn.radio);
  dyn.radioFace = screenCard(.34, .22, 300, drawRadio, { gain: 1.1 }); dyn.radioFace.position.set(0, 0, .072); dyn.radio.add(dyn.radioFace);
  dyn.handset = box(.07, .22, .06, flat('#1a1a1e'), 0, 0, 0, b); dyn.HS0 = V(-1.0, .05, -.05);
  const gauges = screenCard(.5, .2, 300, (c, w, h) => { c.fillStyle = '#2a3028'; c.fillRect(0, 0, w, h); for (let k = 0; k < 3; k++) { const x = 52 + k * 98; c.fillStyle = '#e8e4d0'; c.beginPath(); c.arc(x, h / 2, 38, 0, 6.29); c.fill(); c.strokeStyle = '#1a1a1a'; c.lineWidth = 4; c.stroke(); c.beginPath(); c.moveTo(x, h / 2); c.lineTo(x + 26 * Math.cos(-.8 - k), h / 2 + 26 * Math.sin(-.8 - k)); c.stroke(); } }, { gain: 1.0 });
  gauges.paint('0'); gauges.position.set(1.05, .25, -.6); gauges.rotation.y = -Math.PI / 2 + .55; b.add(gauges);
  dyn.cage = new THREE.Mesh(new THREE.SphereGeometry(.08, 12, 8), new THREE.MeshBasicMaterial({ color: HDR(3, 2.5, 1.8) })); dyn.cage.position.set(0, 1.12, -.5); b.add(dyn.cage);
  dyn.inL = new THREE.PointLight('#ffd8a0', 5, 5, 1.2); dyn.inL.position.set(0, .95, -.2); b.add(dyn.inL);
  dyn.lampL = new THREE.SpotLight('#e0f0ff', 30, 14, .5, .6, 1.2); dyn.lampL.position.set(0, -.4, 1.6); dyn.lampL.target.position.set(0, -1.6, 6); b.add(dyn.lampL, dyn.lampL.target);
  dyn.beams = [-1, 1].map(s => beam(scene, [0, 0, 0], [0, 0, 1], { r0: .08, r1: 1.4, color: '#c8e0ff', strength: .16 }));
  b.traverse(o => { if (o.isMesh && o !== dyn.inner && o.material.isMeshLambertMaterial && o !== dyn.outer) { o.castShadow = false; o.receiveShadow = true; } });
}
function holedSphere(r, ws, hs, inward) {
  const g0 = new THREE.SphereGeometry(r, ws, hs).toNonIndexed(), P = g0.attributes.position.array, N = g0.attributes.normal.array, U = g0.attributes.uv.array;
  const p = [], n = [], u = [], cw = Math.cos(WA);
  for (let i = 0; i < P.length / 9; i++) {
    const cz = (P[i * 9 + 2] + P[i * 9 + 5] + P[i * 9 + 8]) / 3 / r, cx = (P[i * 9] + P[i * 9 + 3] + P[i * 9 + 6]) / 3 / r, cy = (P[i * 9 + 1] + P[i * 9 + 4] + P[i * 9 + 7]) / 3 / r;
    if (cz / Math.hypot(cx, cy, cz) > cw) continue;
    const ord = inward ? [0, 2, 1] : [0, 1, 2];
    for (const v of ord) { const j = i * 3 + v; p.push(P[j * 3], P[j * 3 + 1], P[j * 3 + 2]); const s = inward ? -1 : 1; n.push(N[j * 3] * s, N[j * 3 + 1] * s, N[j * 3 + 2] * s); u.push(U[j * 2], U[j * 2 + 1]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  return g;
}
function drawCrack(g, w, h, k) {
  g.fillStyle = '#000000'; g.fillRect(0, 0, w, h); if (k === '0') return;
  g.strokeStyle = '#5a6a80'; g.lineWidth = 2; g.lineCap = 'round';
  const cx = w * .62, cy = h * .4, Rn = rng(8);
  for (let a = 0; a < 9; a++) { const an = a / 9 * 6.28 + Rn() * .4; let x = cx, y = cy; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 5; s++) { x += Math.cos(an + (Rn() - .5) * .8) * (16 + Rn() * 22); y += Math.sin(an + (Rn() - .5) * .8) * (16 + Rn() * 22); g.lineTo(x, y); } g.stroke(); }
  g.beginPath(); g.arc(cx, cy, 14, 0, 6.29); g.stroke();
}
function drawRadio(g, w, h, on, talk) {
  g.fillStyle = '#4a5a48'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1a2018'; g.fillRect(16, 16, 150, h - 32);
  g.fillStyle = on ? '#9aff7a' : '#203a20'; g.font = '700 30px "DejaVu Sans Mono", monospace'; g.textBaseline = 'middle'; g.fillText(on ? 'CH 16' : '', 30, h / 2);
  for (let k = 0; k < 2; k++) { g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(205 + k * 55, h / 2, 20, 0, 6.29); g.fill(); }
  g.fillStyle = on ? (talk ? '#ff4030' : '#40ff50') : '#2a1a1a'; g.beginPath(); g.arc(w - 18, 18, 8, 0, 6.29); g.fill();
}

// ---------------------------------------------------------------- THE DEEP (below the ship)
function buildDeep(scene) {
  const g = new THREE.Group(); scene.add(g); dyn.deep = g;
  dyn.bed = new THREE.Group(); g.add(dyn.bed);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), painted(sandTex())); f.rotation.x = -Math.PI / 2; dyn.bed.add(f); f.receiveShadow = true;
  const Rn = rng(21);
  for (let k = 0; k < 40; k++) { const r = .15 + Rn() * .7, a = Rn() * 6.28, d = 3 + Rn() * 14; const s = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), flat(Rn() < .5 ? '#3a3a48' : '#4a4a58')); s.scale.y = .5; s.position.set(Math.cos(a) * d, r * .2, Math.sin(a) * d); dyn.bed.add(s); }
  // a dead camera rig lying on the floor (the "same spot"), its red light out
  box(.5, .3, .4, flat('#c8a020'), -2.1, .15, 1.4, dyn.bed).rotation.y = .5; cyl(.1, .1, .2, flat('#1a1a1a'), -1.9, .2, 1.7, dyn.bed, 12).rotation.x = Math.PI / 2;
  box(.5, .3, .4, flat('#c8a020'), 2.6, .15, -1.2, dyn.bed).rotation.y = -.8;
  dyn.bed.position.set(SC.x, BED, SC.z);
  // the soda can: sinks in the lamp light, then the pressure folds it
  dyn.can = new THREE.Group(); scene.add(dyn.can);
  { const [c, cg] = cv(256, 128); cg.fillStyle = D('#d82a2a'); cg.fillRect(0, 0, 256, 128); cg.fillStyle = '#ffffff'; cg.font = '900 italic 46px Arial, sans-serif'; cg.textBaseline = 'middle'; cg.fillText('SODA', 70, 64); cg.fillStyle = D('#f0f0f0'); cg.fillRect(0, 0, 256, 10); cg.fillRect(0, 118, 256, 10);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.033, .033, .12, 24, 6), new THREE.MeshLambertMaterial({ map: tx(c) })); dyn.can.add(m); dyn.canM = m;
    dyn.canPos = m.geometry.attributes.position.array.slice(); }
  dyn.puff = new Smoke(scene, { color: '#8a8a9a', maxPoints: 200, H: 1920 });
  dyn.puff.wisps.push({ n: 120, size: .5, alpha: .28, speed: .35, on: t => dyn.puffOn, path: (u, t, i) => { const a = hash(i) * 6.28, r = 1.2 + u * 2.6 * (.5 + hash(i, 2)); return [SC.x + Math.cos(a) * r, BED + .2 + u * .5 * hash(i, 3), SC.z + Math.sin(a) * r]; } });
  smokes.puff = dyn.puff;
  // marine snow around the ball: dist(t) streams it upward while the ball sinks
  smokes.snow = new Smoke(scene, { color: '#c8d8e8', maxPoints: 500, H: 1920, additive: true, near: .3 });
  smokes.snow.wisps.push({ n: 420, size: .016, alpha: .9, speed: .06, on: () => dyn.snowOn, path: (u, t, i) => {
    const c = dyn.ball.position, span = 9, y = ((hash(i, 1) * span + dyn.snowD) % span) - span / 2;
    return [c.x + (hash(i, 2) - .5) * 8, c.y + y, c.z + (hash(i, 3) - .5) * 8 + 1]; } });
  // drips from the creature on deck
  smokes.drip = new Smoke(scene, { color: '#a8c8f0', maxPoints: 120, H: 1920, additive: true });
  smokes.drip.wisps.push({ n: 18, size: .012, alpha: .7, speed: .7, on: () => dyn.dripOn, path: (u, t, i) => { const p = dyn.cr.toWorld(200 + hash(i) * 200, 600 + hash(i, 2) * 300, .05); return [p.x, p.y - u * Math.min(p.y, .9), p.z]; } });
  const L = new THREE.Group(); scene.add(L);
  dyn.fill = new THREE.PointLight('#8a9ac0', 6, 14, 1.0); L.add(dyn.fill);
  dyn.deepL = L;
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { hat: 'hair', hairColor: '#3a2a22', cloth: '#3a5a9a', clothDark: '#26406e', height: 1.76 },
  crew1: { hat: 'hair', hairColor: '#1e1e24', beard: '#2a2226', beardLen: .55, cloth: '#e07a30', clothDark: '#a8521c', height: 1.8 },
  crew2: { hat: 'hood', hatBack: true, hatColor: '#2a3a5a', cloth: '#e07a30', clothDark: '#a8521c', glasses: true, height: 1.72 },
};

// ---------------------------------------------------------------- WORDS (by index into voice/words.json)
// 0 They 5 deepest 9 ocean 10 Eleven 13 Where 15 pressure 17 crush 19 car 22 soda 23 can 24 Why 27 man 29 Because
// 31 cameras 33 dying 37 spot 38 Every 39 single 40 time 41 So 43 built 45 steel 46 ball 48 lowered 52 dark
// 53 At 54 six 57 lights 60 flicker 61 At 62 eleven 66 bottom 67 something 68 hit 70 glass 71 A 72 black 73 creature
// 76 fingers 78 glowing 79 red 80 eyes 81 He 82 screamed 84 pushed 89 wall 90 Then 92 outside 93 microphone 97 voice
// 98 His 100 voice 104 creature 105 "Everything 107 fine 108 Bring 110 up 111 He 112 grabbed 114 radio 115 shouting
// 116 "No 117 That's 119 me 120 Don't 123 up 124 But 126 radio 128 dead 129 Only 130 static 131 The 132 crew 136 voice
// 139 pulled 141 up 142 On 144 deck 146 opened 148 hatch 149 He 150 jumped 153 ran 156 two 157 men 158 screaming
// 159 "Run 160 But 163 turned 164 around 165 it 168 standing 169 behind 170 them 171 Black 172 Dripping 173 wet 174 Red
// 175 eyes 176 It 177 tilted 179 head 181 said 184 voice 185 "Where 188 running
let T, TE;
const THUMB = typeof location !== 'undefined' && /[?&]thumb=1/.test(location.search);
const NOCAP = typeof location !== 'undefined' && /[?&]nocap=1/.test(location.search);

// the ball's path: on the bottom (hook), on deck, lifted out over the stern and lowered, the deep, pulled up, on deck
const OUTB = -.44, INB = .0;            // A-frame tilt (radians about x): out over the sea / upright over the cradle
function rigAt(t) {
  // returns { a: A-frame tilt, pos: ball centre, phase }
  if (t < T(24) - .25) return { a: OUTB, pos: SC.clone(), deep: true };
  if (t < T(45)) return { a: INB, pos: SD.clone() };
  if (t < T(48)) { const k = ramp(t, T(45), T(48)), a = lerpN(INB, OUTB, k), top = topOf(a);
    return { a, pos: V(0, lerpN(SD.y, top.y - 2.9, S(Math.min(1, k / .35))), lerpN(SD.z, top.z, S(k))) }; }
  if (t < T(53)) { const top = topOf(OUTB); return { a: OUTB, pos: V(0, lerpN(top.y - 2.9, -9, S(lin(t, T(48), T(53)))), top.z) }; }
  if (t < T(131) - .25) return { a: OUTB, pos: SC.clone(), deep: true };
  if (t < T(141)) { const top = topOf(OUTB); return { a: OUTB, pos: V(0, lerpN(-4.5, top.y - 2.9, S(lin(t, T(138), T(141)))), top.z) }; }
  if (t < T(142) + .4) { const k = ramp(t, T(141), T(142) + .4), a = lerpN(OUTB, INB, k), top = topOf(OUTB); return { a, pos: V(0, lerpN(top.y - 2.9, SD.y, k), lerpN(top.z, SD.z, k)) }; }
  return { a: INB, pos: SD.clone() };
}
function topOf(a) { return V(0, PIV.y + ALEN * Math.cos(a) - .3, PIV.z - ALEN * Math.sin(-a)); }

// where he is inside the ball (local coordinates, the card's feet on the floor plate at y -1.0)
const IN_FLOOR = -1.0, IN_SCALE = .78;

// ---------------------------------------------------------------- CAMERA
function cameraPath() {
  const sc = SC.toArray(), at = (dx, dy, dz) => [SC.x + dx, SC.y + dy, SC.z + dz];
  const cf = at(0, .06, 1.95 + 0);            // the creature's face, outside the window
  const keys = [
    // hook: the ball on the bottom, its lamps in the dark; push in to his face in the window
    { t: 0, pos: at(3.6, .6, 6.2), look: at(0, -.2, 0), fov: 50, creep: .1, drift: .01 },
    { t: T(10), dur: 1.4, pos: at(.9, .2, 3.2), look: at(0, .02, 0), fov: 42, creep: .12, drift: .003 },
    // the soda can sinks through the lamp light and folds
    { t: T(15), dur: .9, pos: at(.9, -.5, 3.9), look: at(.15, -.52, 3.2), fov: 38, creep: .1, drift: .002 },
    // up to the ship: him on deck beside the ball
    { t: T(24), dur: .45, move: 'whip', pos: [3.4, 1.7, 3.9], look: [1.1, 1.35, -.6], fov: 52, creep: .1, drift: .005 },
    // the console: three cameras, three dead screens
    { t: T(29) + .1, dur: .9, pos: [-.7, 1.45, 1.6], look: [CON.x, 1.25, CON.z], fov: 46, creep: .1, drift: .002 },
    // the steel ball; his face in the window; the A-frame lifts it out over the stern
    { t: T(41) + .1, dur: 1.0, pos: [1.2, 1.6, 2.7], look: [0, 1.65, -2.2], fov: 50, creep: .1, drift: .004 },
    { t: T(47), dur: .45, move: 'whip', pos: [2.2, 3.2, -11.5], look: [0, 2.3, -4.6], fov: 56, creep: .06, drift: .002 },
    // down through the surface with it
    { t: T(51), dur: 1.1, pos: [2.4, -3.4, -11.6], look: [0, -5.6, -6.2], fov: 58, creep: .06, drift: .002 },
    // six kilometres: the ball alone in the dark, the lights flicker
    { t: T(53) + .1, dur: .45, move: 'whip', pos: at(3.0, 1.4, 3.6), look: at(0, -.2, 0), fov: 52, creep: .1, drift: .004 },
    // the bottom comes up
    { t: T(62), dur: 1.4, pos: at(3.4, -.7, 3.4), look: at(0, -.9, 0), fov: 52, creep: .08, drift: .003 },
    // inside, over his shoulder to the window: something hits it
    { t: T(67), dur: .4, move: 'whip', pos: at(-.95, .42, -2.55), look: at(.05, .05, 1.45), fov: 50, creep: .12, drift: .002 },
    // the creature at the glass: fingers, eyes
    { t: T(75), dur: 1.0, pos: at(-.35, .16, -.3), look: at(0, .1, 1.5), fov: 50, creep: .1, drift: .001 },
    { t: T(78), dur: .8, pos: at(-.05, .14, .35), look: at(0, .12, 1.6), fov: 42, creep: .1, drift: .001 },
    // he screams and backs against the wall (seen from the front, the shell cut away)
    { t: T(81) + .05, dur: .4, move: 'whip', pos: at(.7, .1, 3.3), look: at(.15, -.05, -.3), fov: 46, creep: .1, drift: .002 },
    // outside: the microphone; then its face, talking in his voice
    { t: T(90), dur: .4, move: 'whip', pos: at(2.05, 1.25, 2.6), look: at(.95, .75, 1.0), fov: 46, creep: .1, drift: .002 },
    { t: T(98), dur: 1.2, pos: at(.95, .25, 4.3), look: at(0, .08, 1.95), fov: 42, creep: .1, drift: .002 },
    // inside: the radio
    { t: T(111), dur: .4, move: 'whip', pos: at(.55, .2, 3.0), look: at(-.45, 0, -.35), fov: 44, creep: .1, drift: .002 },
    { t: T(125), dur: 1.0, pos: at(.15, .12, 2.15), look: at(-.7, .05, -.35), fov: 42, creep: .1, drift: .001 },
    // up: the crew at the console hear "his" voice; the winch; the ball out of the water
    { t: T(131), dur: .45, move: 'whip', pos: [1.3, 1.6, 1.7], look: [-1.75, 1.4, 1.6], fov: 50, creep: .1, drift: .003 },
    { t: T(139), dur: .7, pos: [5.0, 2.4, 1.2], look: [0, 1.4, -4.4], fov: 58, creep: .06, drift: .002 },
    // the hatch opens; he jumps out and runs to them
    { t: T(144), dur: 1.0, pos: [1.8, 4.6, .4], look: [0, 2.9, -2.1], fov: 50, creep: .08, drift: .002 },
    { t: T(149) + .2, dur: .9, pos: [4.6, 2.0, 1.6], look: [0, 1.3, .6], fov: 56, creep: .06, drift: .003 },
    { t: T(157), dur: .8, pos: [2.0, 1.6, 3.9], look: [-.1, 1.4, 1.6], fov: 50, creep: .08, drift: .002 },
    // they turn: it is standing behind them
    { t: T(163), dur: 1.0, pos: [.8, 2.2, -.7], look: [0, 1.6, 4.3], fov: 54, creep: .08, drift: .002 },
    { t: T(171), dur: .7, pos: [.15, .5, 2.2], look: [0, 1.75, 4.35], fov: 62, creep: .1, drift: .002 },
    { t: T(172), dur: .6, pos: [.35, 1.45, 3.1], look: [0, 1.45, 4.35], fov: 50, creep: .1, drift: .001 },
    { t: T(174), dur: .6, pos: [.05, 2.12, 2.85], look: [0, 2.12, 4.35], fov: 40, creep: .1, drift: .001 },
    { t: T(177), dur: .9, pos: [.25, 1.95, 2.3], look: [0, 2.0, 4.35], fov: 46, creep: .08, drift: .001 },
    { t: TE(188) + .2, dur: 1.4, pos: [.05, 2.08, 3.0], look: [0, 2.1, 4.35], fov: 40, creep: .06, drift: .001 },
  ];
  for (let i = 1; i < keys.length; i++) if (keys[i].t <= keys[i - 1].t) throw new Error('camera keys out of order at ' + i);
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(T(68) + .05, .7); cp.kick(T(82), .3); cp.kick(T(66) - .1, .35);
  cp.kick(TE(188) + .7, .4); cp.kick(TE(188) + 1.0, .3);
  return cp;
}
const WHIPS = () => [T(24) - .2, T(47) - .2, T(53) - .1, T(67) - .2, T(81) - .15, T(90) - .2, T(111) - .2, T(131) - .2];

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  groups = groupWords(ctx.words);
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 2.7) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#0a1226');
  scene.fog = new THREE.Fog('#0e1830', 30, 120);
  buildShip(scene); buildBall(scene); buildDeep(scene);
  dyn.hemi = new THREE.HemisphereLight('#7c8cf0', '#2a2440', .9); scene.add(dyn.hemi);
  dyn.moon = new THREE.DirectionalLight('#9fb0f0', .6); dyn.moon.position.set(-8, 20, 6); scene.add(dyn.moon);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.cr = new Creature(scene);
  dyn.arm = new Arm3D(scene, cast.man);
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['ship', 24], ['lower', 41], ['deep', 53], ['hit', 67], ['voice', 90], ['radio', 111], ['up', 131], ['deck', 142], ['behind', 160], ['end', 176]])
    cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIPS()) cue(w - .2, 'whoosh');
  cue(0, 'drone', { dur: T(24), g: .8 });
  cue(T(22) + .1, 'crush', { g: 1 });
  cue(T(24), 'sea', { dur: T(52) - T(24) });
  cue(T(33) - .1, 'static', { dur: .6, g: .6 }); cue(T(39), 'static', { dur: .5, g: .6 }); cue(T(40), 'static', { dur: .8, g: .6 });
  cue(T(45), 'creak', { dur: 1.6 }); cue(T(50) + .4, 'splash', { g: .9 });
  cue(T(51), 'drone', { dur: T(131) - T(51), g: 1 });
  cue(T(57), 'buzz', { dur: T(61) - T(57), g: .5 });
  cue(T(66) - .1, 'boom', { g: .7 }); cue(T(68) + .05, 'thud', { g: 1.2 }); cue(T(68) + .05, 'glass', { g: .8 });
  cue(T(71), 'rise', { dur: T(78) - T(71) + .3, g: .7 }); cue(T(78) + .1, 'boom', { g: 1 });
  cue(T(81), 'heart', { dur: T(111) - T(81) });
  cue(T(124) + .2, 'static', { dur: T(131) - T(124) - .2, g: .8 });
  cue(T(131), 'sea', { dur: T(160) - T(131) });
  cue(T(139), 'creak', { dur: T(142) - T(139) + .4 });
  cue(T(146), 'hatch', { g: .9 }); cue(T(150), 'thud', { g: .5 }); cue(T(151) + .3, 'steps', { dur: 1.6 });
  cue(T(163) + .2, 'boom', { g: 1.3 }); cue(T(163) + .2, 'rise', { dur: T(171) - T(163), g: .6 });
  cue(T(172), 'drip', { dur: TE(188) + 2 - T(172) });
  cue(TE(188) + .55, 'claugh', { dur: 2.0, g: 1 });
}

// ---------------------------------------------------------------- PER FRAME
const focusOn = (cam, p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
const walkTo = (t, t0, t1, a, b) => a.clone().lerp(b, S(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))));
const bob = (t, t0, t1, f = 11) => t > t0 && t < t1 ? -Math.abs(Math.sin(t * f)) * 10 : 0;
export function frame(t, ctx) {
  const { cam, env } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  for (const c of Object.values(cast)) c.hide();
  dyn.arm.hide(); dyn.cr.hide();
  const under = cam.position.y < SEA - .05, deepT = cam.position.y < -20;
  // ---- the rig: A-frame, ball, cables
  const rg = rigAt(t);
  dyn.aframe.rotation.x = rg.a;
  dyn.ball.position.copy(rg.pos);
  const top = topOf(rg.a);
  dyn.cableA.span(V(2.6, .87, -.4), top); dyn.cableB.span(top, rg.pos.clone().add(V(0, R + .55, 0)));
  dyn.cableA.visible = !rg.deep; dyn.cableB.visible = true;
  if (rg.deep) dyn.cableB.span(rg.pos.clone().add(V(0, 30, 0)), rg.pos.clone().add(V(0, R + .55, 0)));
  dyn.drum.rotation.z = t > T(48) && t < T(53) ? -t * 6 : t > T(138) && t < T(142) ? t * 6 : 0;
  dyn.lid.rotation.x = -2.0 * ramp(t, T(146), T(148));
  // ---- which shells: the outer shell hides for the cutaways (camera inside or looking in from outside)
  const cut = (t > T(67) - .2 && t < T(90) - .2 && !(t > T(81) - .15 && t < T(81))) || (t > T(111) - .2 && t < T(131) - .2);
  dyn.outer.visible = !cut;
  dyn.win.visible = !((t > T(81) - .15 && t < T(90) - .2) || (t > T(111) - .2 && t < T(131) - .2));
  dyn.crack.paint(t > T(68) + .05 && t < T(131) ? '1' : '0');
  // ---- world: sky / sea / fog / lights by where the camera is
  dyn.sky.visible = !under; dyn.ship.visible = true;
  dyn.seaTex.offset.set(t * .004, t * .01);
  if (!under) { scene(ctx).fog.color.set('#0e1830'); scene(ctx).fog.near = 30; scene(ctx).fog.far = 120; scene(ctx).background.set('#0a1226'); }
  else if (!deepT) { scene(ctx).fog.color.set('#0c2c4c'); scene(ctx).fog.near = 1; scene(ctx).fog.far = 22; scene(ctx).background.set('#0c2c4c'); }
  else { scene(ctx).fog.color.set('#020810'); scene(ctx).fog.near = 1.5; scene(ctx).fog.far = 13; scene(ctx).background.set('#020810'); }
  dyn.hemi.color.set(under ? '#3a5a8a' : '#7c8cf0'); dyn.hemi.groundColor.set(under ? '#0a0a18' : '#2a2440'); dyn.hemi.intensity = deepT ? .8 : under ? 1.3 : .9;
  dyn.fill.visible = under; dyn.fill.position.copy(cam.position).add(V(.3, .8, 0));
  dyn.moon.visible = !under; dyn.flood.visible = dyn.flood2.visible = dyn.aft.visible = !under;
  dyn.bed.position.y = rg.deep && t > T(53) && t < T(66) ? lerpN(BED - 40, BED, S(lin(t, T(61), T(66))) ** .6) : BED;
  dyn.deep.visible = deepT;
  // the ball's lamps: on in the water, flicker at six kilometres and after the hit
  let lampK = rg.pos.y < SEA ? 1 : 0;
  const flick = (a, b) => t > a && t < b ? (hash(Math.floor(t * 15)) < .45 ? .1 : 1) : 1;
  lampK *= flick(T(57), T(61)) * flick(T(68), T(70));
  dyn.lampL.intensity = 30 * lampK; for (const l of dyn.lamps) l.material.color.setRGB(3 * lampK + .2, 2.8 * lampK + .2, 2.4 * lampK + .2);
  dyn.beams.forEach((b, i) => { const s = i ? 1 : -1, d = V(s * .55, -.42, .72).normalize(), a = rg.pos.clone().add(d.clone().multiplyScalar(R + .05)), e = a.clone().add(V(s * .35, -.7, 1).normalize().multiplyScalar(5));
    b.position.copy(a).lerp(e, .5); b.quaternion.setFromUnitVectors(V(0, 1, 0), a.clone().sub(e).normalize()); b.visible = lampK > .5 && under; });
  const inK = (t < T(24) || (t > T(41) && t < T(150))) ? flick(T(57), T(61)) * flick(T(68), T(70)) : 0;
  dyn.inL.intensity = 5 * inK; dyn.cage.material.color.setRGB(3 * inK + .1, 2.5 * inK + .1, 1.8 * inK + .1);
  // ---- snow and the silt puff
  dyn.snowOn = under;
  dyn.snowD = .15 * t + (t > T(48) && t < T(131) ? 5.5 * Math.min(T(66), Math.max(0, t - T(48)) + T(48)) - 5.5 * T(48) - (t > T(62) ? 2.5 * (Math.min(t, T(66)) - T(62)) ** 2 / (T(66) - T(62)) : 0) : 0);
  dyn.puffOn = (t > T(66) - .1 && t < T(70)) || t < T(2);
  // ---- the soda can: sinks, folds at "soda can"
  dyn.can.visible = t > T(13) - .5 && t < T(24);
  if (dyn.can.visible) {
    const k = ramp(t, T(22), T(22) + .25);
    dyn.can.position.set(SC.x + .15, SC.y - .45 - .12 * lin(t, T(13), T(24)), SC.z + 3.2); dyn.can.rotation.set(.2, t * .4, .15);
    const p = dyn.canM.geometry.attributes.position, o = dyn.canPos;
    for (let i = 0; i < p.count; i++) { const x = o[i * 3], y = o[i * 3 + 1], z = o[i * 3 + 2], a = Math.atan2(z, x), w = 1 - k * (.55 + .35 * Math.sin(a * 3 + y * 40));
      p.array[i * 3] = x * w; p.array[i * 3 + 1] = y * (1 - .45 * k); p.array[i * 3 + 2] = z * w * (1 - .25 * k * Math.cos(a * 2)); }
    p.needsUpdate = true;
  }
  // ---- the monitors die one by one; the speaker lights when "his" voice comes up
  const dead = [t > T(33) + .1, t > T(39), t > T(40)];
  dyn.mons.forEach((m, i) => m.paint(dead[i] ? 'd' + Math.floor(t * 12) : 'a', i + 1, dead[i], Math.floor(t * 12) + i));
  dyn.spk.paint(t > T(131) && t < T(139) && flap(env, t) > 0 ? '1' : '0', t > T(131) && t < T(139) && flap(env, t) > 0);
  const radioOn = t < T(126) + .2, talking = t > T(115) && t < T(124);
  dyn.radioFace.paint((radioOn ? 'on' : 'off') + (talking ? 't' : ''), radioOn, talking);
  // ---- him
  const man = cast.man, b = dyn.ball.position;
  let mp = null, md = { expr: 'neutral', look: 0, lookY: 0, armL: [14, 20], armR: [14, 20], blink: bl(1), lit: 1, shade: '#d4d0ee', rim: { color: '#ffd8a0', a: .3 } }, tint = [1, 1, 1], sc = 1;
  dyn.handset.position.copy(dyn.HS0).add(b); dyn.handset.rotation.set(0, 0, 0); dyn.handset.visible = true;
  const inside = (t < T(24) - .25) || (t > T(41) - .2 && t < T(150));
  if (t > T(24) - .25 && t < T(41) - .2) {                         // on deck, before the dive
    mp = MD; md.look = -.55; md.gazeX = -.8; md.lookY = .2; md.expr = 'worried';
    if (t > T(29)) mp = null;
  } else if (inside) {
    sc = IN_SCALE; let lp = V(.38, IN_FLOOR, .2);                   // looking out of the window
    md.shade = '#c8c4e0'; md.rim = { color: '#ffd8a0', a: .45 };
    const k = Math.max(.15, inK); tint = [k * .9 + .1, k * .85 + .1, k * .8 + .15];
    if (t < T(24)) { lp = V(0, IN_FLOOR - .15, .5); md.expr = 'worried'; }
    else if (t < T(67)) { lp = V(0, IN_FLOOR - .15, .5); md.expr = t > T(57) ? 'worried' : 'neutral'; md.look = t > T(57) ? .3 : 0; }
    else if (t < T(81)) { md.back = true; if (t > T(73)) md.lean = -4; }
    else if (t < T(111)) {
      lp = walkTo(t, T(84), T(86) + .2, V(.2, IN_FLOOR, .25), V(.2, IN_FLOOR, -.75));
      md.expr = 'surprised'; md.brow = 1; md.blink = 0; md.sweat = 1; md.armL = [60, 80]; md.armR = [60, 80];
      if (t < T(90)) md.mouth = t > T(82) && t < TE(82) + .5 ? .9 + .1 * Math.sin(t * 40) : 0;
      if (t > T(90)) { md.expr = 'worried'; md.armL = [14, 20]; md.armR = [14, 20]; md.look = .1; }
    } else if (t < T(131)) {
      lp = walkTo(t, T(111), T(112) + .1, V(.2, IN_FLOOR, -.75), V(-.42, IN_FLOOR, -.3));
      md.look = -.4; md.gazeX = -.6; md.expr = t > T(126) ? 'worried' : 'angry'; md.sweat = 1; md.brow = 1;
      if (t > T(112)) md.phone = 1;
      if (t > T(115) && t < TE(123) + .1) { md.mouth = flap(env, t) * 1.0; md.expr = 'angry'; }
      if (t > T(126)) md.look = -.15;
    } else {
      lp = V(.0, IN_FLOOR, .1); md.expr = 'worried'; md.sweat = 1;
      if (t > T(149)) { const k = ramp(t, T(150), T(150) + .45); lp = V(0, lerpN(IN_FLOOR, R - .45, k), lerpN(.1, -.05, k)); md.expr = 'surprised'; md.armL = [150, 30]; md.armR = [150, 30]; }
    }
    mp = b.clone().add(lp);
  }
  if (t > T(150) + .45) {                                          // out: hops down, runs to them, "Run!"
    sc = 1; tint = [1, 1, 1]; md.shade = '#d4d0ee'; md.rim = { color: '#ffd8a0', a: .3 };
    const hop = ramp(t, T(150) + .45, T(151) + .25);
    const p0 = V(0, SD.y + R - .45, SD.z - .05), p1 = V(.3, 0, -.25), p2 = V(-.35, 0, 1.3);
    if (hop < 1) { mp = p0.clone().lerp(p1, hop); mp.y += Math.sin(hop * Math.PI) * .6; md.armL = [150, 30]; md.armR = [150, 30]; md.expr = 'surprised'; }
    else { mp = walkTo(t, T(151) + .25, T(156), p1, p2); md.bob = bob(t, T(151) + .25, T(156)); md.expr = 'surprised'; md.sweat = 1; md.brow = 1; md.look = 0;
      if (t > T(158) - .1 && t < TE(159) + .3) { md.mouth = flap(env, t) * 1.0 + .2; md.armL = [100, 40]; md.armR = [100, 40]; }
      if (t > T(160)) { md.expr = 'surprised'; md.blink = 0; md.mouth = 0; } }
    md.blink = 0;
  }
  if (mp) {
    man.show(); man.place(mp.x, mp.y, mp.z, cam, tint, sc); man.draw(md);
    man.castFrom(inside && t < T(150) + .45 ? b.clone().add(V(0, .95, -.2)) : V(0, 6.2, 3.5));
    if (md.phone) { const hp = man.toWorld(122, 260, .12); dyn.handset.position.copy(hp); dyn.handset.rotation.set(0, 0, .3); dyn.arm.set(1, hp.clone().add(V(0, -.05, .01)), { sag: .03, tint }); }
  }
  // ---- the two men: at the console, then near the ball; they turn around
  const crewOn = !deepT && t > T(131) - .3;
  if (crewOn) {
    for (const [k, c] of [[0, cast.crew1], [1, cast.crew2]]) {
      const cd = { expr: 'worried', look: 0, lookY: 0, armL: [14, 20], armR: [14, 20], blink: bl(4 + k), lit: 1, shade: '#d4d0ee', rim: { color: '#ffd8a0', a: .3 } };
      let p;
      if (t < T(142)) { p = k ? CC2 : CC1; cd.look = -.7; cd.gazeX = -1; cd.expr = k ? 'focused' : 'worried'; if (t > T(139)) cd.armR = [60, 40]; }
      else {
        p = k ? C2 : C1; cd.look = k ? -.3 : .3; cd.lookY = -.1;
        if (t > T(153)) cd.expr = 'surprised';
        if (t > T(163) - .1) { cd.back = true; }
        if (t > T(171)) { cd.back = true; }
      }
      c.show(); c.place(p.x, 0, p.z, cam); try { c.draw(cd); } catch (e) { console.error('DBG', e.message, e.stack); } c.castFrom(V(0, 6.2, 3.5));
    }
  }
  // ---- the creature
  const cr = dyn.cr;
  let crOn = false;
  if (rg.deep && t > T(68) && t < T(131) - .25 && !(t > T(81) - .15 && t < T(90) - .2) && !(t > T(111) - .2)) {
    const pose = t < T(70) + .3 ? 'slap' : 'glass';
    const mo = t > T(105) && t < TE(110) + .1 ? flap(env, t) * .9 : t > T(98) && t < T(105) ? .1 : 0;
    cr.draw({ pose, tilt: t > T(98) ? .12 * Math.sin(t * .8) : 0, mouth: mo, glow: ramp(t, T(78), T(80)) * .8 + .2 });
    const k = t < T(71) ? 1 : ramp(t, T(71), T(73));
    const z = pose === 'slap' ? 1.75 : 1.82;
    cr.place(b.x + .02, b.y - 1.98 + .02 * Math.sin(t * 1.3), b.z + z, cam, { tint: .35 + .65 * k * Math.max(.3, lampK), glowK: t < T(71) ? .2 : k * (ramp(t, T(78), T(80)) * .8 + .25) });
    crOn = true;
  }
  if (!deepT && t > T(163) && t < DUR + 1) {                         // on deck, behind them
    const lt = TE(188) + .55, laugh = t > lt ? Math.min(1, (t - lt) / .2) : 0;
    const mo = t > T(185) - .1 && t < TE(188) + .1 ? flap(env, t) * .9 + .1 : laugh ? .7 + .3 * Math.abs(Math.sin((t - lt) * 13)) : 0;
    const tilt = ramp(t, T(177), T(179) + .2) * .42 + (laugh ? .05 * Math.sin((t - lt) * 13) : 0);
    cr.draw({ pose: 'stand', tilt, mouth: mo, wet: 1, glow: t > T(174) ? 1 : .7 });
    cr.place(CR.x, 0, CR.z, cam, { tint: .95, glowK: t > T(174) ? 1 + .4 * laugh : .7 });
    crOn = true;
  }
  dyn.dripOn = !deepT && t > T(163) && crOn;
  // ---- the look of the frame
  let look;
  if (t < T(15)) look = focusOn(cam, b.clone().add(V(0, 0, 1.4)), 3, .6);
  else if (t < T(24)) look = focusOn(cam, dyn.can.position, 6, .12);
  else if (t < T(29)) look = focusOn(cam, V(MD.x, 1.5, MD.z), 3, .8);
  else if (t < T(41)) look = focusOn(cam, V(CON.x, 1.25, CON.z), 4, .5);
  else if (t < T(53)) look = { focus: 6, coc: 1, range: 20 };
  else if (t < T(67)) look = focusOn(cam, b, 2, 2);
  else if (t < T(81)) look = focusOn(cam, b.clone().add(V(0, .1, 1.6)), 3, .5);
  else if (t < T(90)) look = focusOn(cam, mp || b, 3, .6);
  else if (t < T(98)) look = focusOn(cam, b.clone().add(dyn.MIC), 4, .25);
  else if (t < T(111)) look = focusOn(cam, b.clone().add(V(0, .1, 1.9)), 3, .4);
  else if (t < T(131)) look = focusOn(cam, mp || b, 3, .5);
  else if (t < T(139)) look = focusOn(cam, V(CON.x, 1.3, CON.z + .6), 3, .8);
  else if (t < T(163)) look = { focus: 5, coc: 1, range: 20 };
  else look = focusOn(cam, V(CR.x, 1.9, CR.z), 3, .7);
  Object.assign(look, { sat: 1.05, lift: under ? [.02, .05, .09] : [.06, .06, .11], bloom: 1.0, vignette: .5 });
  look.tint = under ? [.86, .98, 1.1] : [1, 1, 1];
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (t >= T(68) + .05 && t < T(68) + .05 + 2 / FPS) ? .25 : (t >= T(163) + .2 && t < T(163) + .2 + 2 / FPS) ? .18 : 0;
  look.captions = false;
  return look;
}
function scene(ctx) { return ctx.scene; }

// the depth gauge, radio static, the captions, a SUBSCRIBE button at the end
function depthAt(t) {
  if (t < T(24) - .25) return 10994;
  if (t > T(50) && t < T(53)) return 1200 * S(lin(t, T(50), T(53)));
  if (t >= T(53) && t < T(61)) return 6000 + 180 * lin(t, T(53), T(61));
  if (t >= T(61) && t < T(66)) return lerpN(6180, 10994, S(lin(t, T(61), T(66))));
  if (t >= T(66) && t < T(131) - .25) return 10994;
  return -1;
}
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const dpt = depthAt(t);
  if (dpt >= 0 && t > .3) {
    const txt = Math.round(dpt).toLocaleString('en-US') + ' m';
    g.save(); g.font = `800 ${58 * s}px "DejaVu Sans Mono", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const y = H * .1, w = g.measureText(txt).width + 80 * s;
    g.fillStyle = 'rgba(4,10,20,.55)'; g.beginPath(); g.roundRect(Wd / 2 - w / 2, y - 52 * s, w, 104 * s, 16 * s); g.fill();
    g.strokeStyle = 'rgba(120,200,255,.6)'; g.lineWidth = 3 * s; g.stroke();
    g.fillStyle = '#8ad8ff'; g.font = `700 ${22 * s}px "DejaVu Sans", sans-serif`; g.fillText('DEPTH', Wd / 2, y - 30 * s);
    g.fillStyle = dpt > 10000 ? '#ff6050' : '#e8f8ff'; g.font = `800 ${48 * s}px "DejaVu Sans Mono", monospace`; g.fillText(txt, Wd / 2, y + 12 * s);
    g.restore();
  }
  if (t > T(126) + .2 && t < T(131) - .2) {                           // the dead radio: a hiss of static over the picture
    g.save(); g.globalAlpha = .1 + .05 * Math.sin(t * 30);
    for (let k = 0; k < 1400; k++) { const v = hash(k, Math.floor(t * 30)) * 255; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(hash(k, 7 + Math.floor(t * 30)) * Wd, hash(k + 3, Math.floor(t * 30)) * H, 6 * s, 3 * s); }
    g.restore();
  }
  drawCaption(g, groups, t, Wd, H);
  const t0 = TE(188) + 1.1;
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
