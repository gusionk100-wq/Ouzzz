// kapi ("In this town, everyone opens the door at 3 a.m. Everyone but me.") — In This Town #5, Part 1, a vertical Short (~63 s).
// Three knocks at 3 a.m. on every door; everyone who opens comes back smiling (Sam, the teacher, the mailman, Mom). Tonight the
// voice outside is Sam's, but Sam is upstairs laughing: the one outside is the real Sam, knocking to warn you. You run, every
// window in town lights up with a smiling face. Ends on "Follow for Part 2" (drawPart2, no loop).
// Sets: HOUSE (x 0: a two-storey hall, front door with a hinge and peephole, red "3:00" clock, stairs to a landing, a kitchen
// table that is also the morning breakfast) and STREET (x 100: night street, two rows of houses, doors that shake, windows that
// light with smiling faces). OPENING RULE: frame 0 = your face at the door, knocks shaking it, splinters flying at the lens.
import * as THREE from 'three';
import { Toon, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { drawBadge, drawPart2 } from '/engine/src/engage.js';
import { alive, talkBody, walk, run, react } from '/engine/src/alive.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'kapi';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 63;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {}, SETS = {};

const ADULT = (cloth, hair, o = {}) => ({ hat: 'hair', hairColor: hair, cloth, clothDark: shade(cloth, .72), boots: '#3a3a44', height: 1.66, ...o });
const SAM = { hat: 'hair', hairColor: '#6a3a1a', cloth: '#e8a03a', clothDark: '#b8781a', boots: '#f2f2f2', height: 1.52 };
export const LOOK = {
  you: { hat: 'hair', hairColor: '#2a1a12', cloth: '#4a7ad8', clothDark: '#2a52a8', pocket: true, boots: '#f2f2f2', height: 1.44 },
  sam: SAM, real: { ...SAM, cloth: '#a8825a', clothDark: '#7a5a3a', hairColor: '#4a2a14' },
  mom: ADULT('#c84a6a', '#5a2a18', { hat: 'long', hatBack: true }),
  teacher: ADULT('#4a9a7a', '#3a2a1a', { glasses: true }),
  mail: ADULT('#3a5a9a', '#3a2a1a', { hat: 'police', hatColor: '#2a3a6a', beard: true, beardLen: .3 }),
  n1: ADULT('#8a6ac8', '#1a1a1a'), n2: ADULT('#d8a03a', '#a8702a', { hat: 'long', hatBack: true }),
};
const HX = 0, SX = 100;
const DOOR = [HX + .45, -2.5];                                   // the front door (centre x, wall z)
const YOU_D = [HX - .3, -1.75], YOU_K = [HX - 3.05, .75], SAM_K = [HX - 2.1, -.55], TABLE = [HX - 2.1, .05];
const LAND = [HX + 2.9, 2.6, -1.95], MOM_H = [HX + 1.7, .95], STAIR_SAM = [HX + 2.9, 1.25, .25];
const REAL = [SX, -2.75], REAL2 = [SX, -3.3];
const FAKES = [['n1', SX - 4.8], ['teacher', SX - 2.4], ['mom', SX], ['mail', SX + 2.4], ['n2', SX + 4.8]];

function splinterTex() { const [c, g] = cv(64, 32); g.fillStyle = '#6a4228'; g.beginPath(); g.moveTo(0, 14); g.lineTo(64, 8); g.lineTo(60, 22); g.lineTo(4, 26); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function dustTex() { const [c, g] = cv(64, 64); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(220,210,190,.9)'); gr.addColorStop(1, 'rgba(220,210,190,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function winFace(seed) { const [c, g] = cv(128, 160); const R = rng(seed); g.fillStyle = '#ffd88a'; g.fillRect(0, 0, 128, 160);
  const gr = g.createRadialGradient(64, 60, 10, 64, 80, 110); gr.addColorStop(0, 'rgba(255,250,220,.9)'); gr.addColorStop(1, 'rgba(200,120,40,.6)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 160);
  const hx = 64 + (R() - .5) * 18, hy = 72; g.fillStyle = '#f4f0ea'; g.strokeStyle = '#1a1018'; g.lineWidth = 4;
  g.beginPath(); g.ellipse(hx, hy, 30, 36, 0, 0, 6.29); g.fill(); g.stroke(); g.beginPath(); g.roundRect(hx - 26, hy + 30, 52, 60, 14); g.fillStyle = ['#c84a6a', '#4a9a7a', '#8a6ac8', '#d8a03a', '#3a5a9a'][seed % 5]; g.fill(); g.stroke();
  g.fillStyle = '#1a1018'; g.beginPath(); g.arc(hx - 10, hy - 6, 4.5, 0, 6.29); g.arc(hx + 10, hy - 6, 4.5, 0, 6.29); g.fill();
  g.lineWidth = 4; g.beginPath(); g.arc(hx, hy + 6, 15, .15, Math.PI - .15); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(hx, hy + 6, 13, .25, Math.PI - .25); g.fill();
  g.strokeStyle = '#3a2a1a'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 154); g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 160); g.moveTo(0, 80); g.lineTo(128, 80); g.globalAlpha = .35; g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const sprite = (scene, map, w, h, gain = 1.0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: HDR(gain, gain, gain), side: THREE.DoubleSide, transparent: true, depthWrite: false }));
  m.layers.set(1); m.userData.noShadow = true; m.renderOrder = 5; m.visible = false; scene.add(m); return m; };

function canvasPlane(w, h, pw, draw, { gain = 1, alpha = true } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); draw(g, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), side: THREE.DoubleSide, transparent: alpha, alphaTest: alpha ? .05 : 0 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.userData.noShadow = true; return mesh;
}
function heartTex() { const [c, g] = cv(128, 128); g.fillStyle = '#ff5a9a'; g.strokeStyle = '#ffffff'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(64, 110); g.bezierCurveTo(10, 70, 6, 30, 36, 22); g.bezierCurveTo(52, 18, 62, 30, 64, 40); g.bezierCurveTo(66, 30, 76, 18, 92, 22); g.bezierCurveTo(122, 30, 118, 70, 64, 110); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(42, 42, 10, 6, -.6, 0, 6.29); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function tileTex(a, b, n = 8) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); return tx(c, [n, n]); }
function sunView() { const [c, g] = cv(512, 384); const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#6ab8f4'); gr.addColorStop(1, '#d8f0ff'); g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
  g.fillStyle = '#5aa84a'; g.fillRect(0, 290, 512, 94); g.fillStyle = '#4a9a3a'; for (const x of [60, 200, 380, 470]) { g.beginPath(); g.arc(x, 270, 50, 0, 6.29); g.fill(); }
  g.fillStyle = '#fff8d0'; g.beginPath(); g.arc(400, 80, 34, 0, 6.29); g.fill(); return tx(c); }
function nightView() { const [c, g] = cv(256, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0a1030'); gr.addColorStop(1, '#2a3a6a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const R = rng(9); g.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) g.fillRect(R() * 256, R() * 200, 2, 2); g.fillStyle = '#f4f0d8'; g.beginPath(); g.arc(190, 60, 22, 0, 6.29); g.fill(); return tx(c); }
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
const room = (g, x, w, d, h, wallZ, wallM, floorM, ceilM, sideM) => {
  plane(w, d, floorM, x, 0, wallZ + d / 2, g, { rx: -Math.PI / 2 });
  plane(w, h, wallM, x, h / 2, wallZ, g);
  for (const s of [-1, 1]) plane(d, h, sideM || wallM, x + s * w / 2, h / 2, wallZ + d / 2, g, { ry: -s * Math.PI / 2 });
  plane(w, d, ceilM, x, h, wallZ + d / 2, g, { rx: Math.PI / 2 });
};
// STREET (x 0): a bright little town street

// HOUSE (x 0): a two-storey hall, the front door in the back wall
function buildHouse(scene) {
  const { g, L } = newSet(scene, 'house'), x = HX, wz = -2.5, Hh = 4.6, wallM = painted(tileTex('#5a4a5a', '#54445a', 6)), wood = flat('#7a5236');
  plane(8, 7, painted(tileTex('#6a4a34', '#5e4230', 10)), x, 0, wz + 3.5, g, { rx: -Math.PI / 2 });
  plane(8, 7, flat('#3a3040'), x, Hh, wz + 3.5, g, { rx: Math.PI / 2 });
  for (const s of [-1, 1]) plane(7, Hh, wallM, x + s * 4, Hh / 2, wz + 3.5, g, { ry: -s * Math.PI / 2 });
  plane(8, Hh, wallM, x, Hh / 2, wz + 7, g, { ry: Math.PI });
  const d0 = DOOR[0] - .5, d1 = DOOR[0] + .5;
  plane(d0 + 4, Hh, wallM, x + (d0 - 4) / 2, Hh / 2, wz, g); plane(4 - d1, Hh, wallM, x + (d1 + 4) / 2, Hh / 2, wz, g); plane(1, Hh - 2.2, wallM, x + DOOR[0], (Hh + 2.2) / 2, wz, g);
  box(.12, 2.3, .12, wood, x + d0 - .06, 1.15, wz + .02, g); box(.12, 2.3, .12, wood, x + d1 + .06, 1.15, wz + .02, g); box(1.24, .12, .12, wood, x + DOOR[0], 2.26, wz + .02, g);
  const out = plane(2.4, 3.2, new THREE.MeshBasicMaterial({ map: nightView(), color: HDR(.55, .6, .8) }), x + DOOR[0], 1.4, wz - 1.4, g); out.userData.noShadow = true;
  // the door on a hinge at its left edge
  dyn.door = new THREE.Group(); dyn.door.position.set(x + d0, 0, wz + .03); g.add(dyn.door);
  const dm = box(1.0, 2.2, .06, flat('#6a3a24'), .5, 1.1, 0, dyn.door);
  for (const [py, ph] of [[1.55, .7], [.6, .8]]) box(.7, ph, .02, flat('#5a2e1c'), .5, py, .04, dyn.door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.04, 10, 8), flat('#d8b060')); knob.position.set(.86, 1.05, .07); dyn.door.add(knob);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(.025, 12), new THREE.MeshBasicMaterial({ color: '#0a0a10' })); hole.position.set(.5, 1.5, .045); dyn.door.add(hole);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.025, .04, 16), new THREE.MeshBasicMaterial({ color: '#d8b060' })); ring.position.set(.5, 1.5, .046); dyn.door.add(ring);
  // the clock, the window
  const clock = canvasPlane(.62, .26, 400, (c, w, h) => { c.fillStyle = '#100808'; c.beginPath(); c.roundRect(0, 0, w, h, h * .15); c.fill(); c.font = `900 ${h * .72}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ff2a2a'; c.fillText('3:00', w / 2, h * .55); }, { gain: 1.6, alpha: false });
  clock.position.set(x - 1.05, 2.2, wz + .03); g.add(clock); dyn.clock = clock;
  dyn.winNight = nightView(); dyn.winDay = sunView();
  dyn.win = plane(1.1, 1.3, new THREE.MeshBasicMaterial({ map: dyn.winNight, color: HDR(1, 1, 1) }), x - 2.7, 1.65, wz + .02, g); dyn.win.userData.noShadow = true;
  box(1.25, .08, .1, wood, x - 2.7, .98, wz + .05, g); box(1.25, .08, .06, wood, x - 2.7, 2.32, wz + .03, g); box(.06, 1.3, .06, wood, x - 2.7, 1.65, wz + .04, g);
  // stairs up the right wall to a landing
  for (let i = 0; i < 11; i++) { const y = (i + 1) * .2364, z = 2.2 - i * .3; box(1.1, y, .3, flat(i % 2 ? '#6a4630' : '#704a32'), x + 2.9, y / 2, z, g); }
  box(1.1, .12, 1.4, flat('#6a4630'), x + 2.9, 2.54, -1.85, g); box(1.1, 2.48, .2, flat('#4a3424'), x + 2.9, 1.24, -2.4, g);
  for (let i = 0; i < 12; i++) { const z = 2.2 - i * .3, y = (i + 1) * .2364; cyl(.02, .02, .8, wood, x + 2.37, y + .4, z, g, 5); }
  const rail = box(.06, .06, 3.9, wood, x + 2.37, 2.05, .55, g); rail.rotation.x = Math.atan2(2.6, 3.3);
  // the kitchen table + breakfast
  box(1.5, .06, .85, flat('#b88a5a'), TABLE[0], .74, TABLE[1], g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.05, .72, .05, flat('#8a6440'), TABLE[0] + sx * .66, .36, TABLE[1] + sz * .36, g);
  for (const bx of [-.35, .35]) { const b = cyl(.11, .07, .07, flat('#f4f0ea'), TABLE[0] + bx, .81, TABLE[1], g, 14); }
  box(.4, .05, .3, flat('#d8402a'), TABLE[0], .79, TABLE[1] - .25, g);
  // a family photo frame + coats by the door
  box(.5, .4, .03, flat('#3a2a1a'), x - 1.9, 2.0, wz + .02, g);
  dyn.hemiH = new THREE.HemisphereLight('#5a6aa8', '#1a1420', .6);
  dyn.lamp = pointKey('#ffd8a0', 3.2, [x - .6, 3.4, .6], { far: 8 }); dyn.red = pointKey('#ff2a2a', 1.2, [x - 1.05, 2.1, wz + .5], { far: 3 });
  dyn.sunH = new THREE.DirectionalLight('#fff0c8', 0); dyn.sunH.position.set(x - 5, 6, -6); dyn.sunH.target.position.set(x - 2, 0, 0);
  dyn.doorKey = pointKey('#ffb890', 1.6, [x + DOOR[0] - .4, 1.8, wz + 1.2], { far: 3.5 }); L.add(dyn.doorKey);
  dyn.spill = pointKey('#e8f0ff', 0, [x + DOOR[0], 1.4, wz - .3], { far: 6 });
  L.add(dyn.hemiH, dyn.lamp, dyn.red, dyn.sunH, dyn.sunH.target, dyn.spill);
  shadows(g);
}
// STREET (x 100): night, two rows of houses
function nFacade(col, seed) { const [c, g] = cv(256, 320); g.fillStyle = col; g.fillRect(0, 0, 256, 320); const R = rng(seed);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) { g.fillStyle = '#d8d0c8'; g.fillRect(34 + k * 120, 40 + r * 120, 70, 84); g.fillStyle = '#141a2e'; g.fillRect(40 + k * 120, 46 + r * 120, 58, 72); }
  g.fillStyle = shade(col, .55); for (let y = 8; y < 300; y += 18) g.fillRect(0, y, 256, 2); g.fillStyle = shade(col, .5); g.fillRect(0, 300, 256, 20); return tx(c); }
function buildStreet(scene) {
  const { g, L } = newSet(scene, 'street'), x = SX;
  plane(60, 30, flat('#1a1c26'), x, 0, 0, g, { rx: -Math.PI / 2 });
  plane(60, 1.6, flat('#4a4a54'), x, .01, -3.6, g, { rx: -Math.PI / 2 }); plane(60, 1.6, flat('#4a4a54'), x, .01, 5.0, g, { rx: -Math.PI / 2 });
  const moon = new THREE.Mesh(new THREE.CircleGeometry(1.4, 32), new THREE.MeshBasicMaterial({ color: HDR(1.6, 1.6, 1.5) })); moon.position.set(x + 7, 10, -18); g.add(moon);
  const cols = ['#6a5a7a', '#5a6a7a', '#7a5a5a', '#5a7a6a', '#7a6a4a', '#6a5a6a', '#4a5a7a'];
  dyn.wins = []; dyn.sdoors = [];
  const wf = [0, 1, 2, 3, 4, 5, 6, 7].map(winFace);
  for (const [row, fz, rot] of [[0, -4.34, 0], [1, 6.84, Math.PI]]) for (let i = -6; i <= 6; i++) {
    const w = 2.3, h = 3.4 + ((i * 37 + row * 11) % 5 + 5) % 5 * .3, hx = x + i * 2.4, col = cols[(i + 7 + row * 3) % cols.length], bz = fz + (row ? 1.26 : -1.26);
    box(w, h, 2.5, flat(shade(col, .8)), hx, h / 2, bz, g);
    const f = plane(w, h, painted(nFacade(col, i + 20 + row * 40)), hx, h / 2, fz, g, { ry: rot }); f.userData.noShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 1.1, 4), flat(shade(col, .45))); roof.position.set(hx, h + .55, bz); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, .9); g.add(roof);
    const sgn = row ? -1 : 1;
    const door = plane(.78, 1.6, flat('#8a5232'), hx, .8, fz + sgn * .012, g, { ry: rot }); door.userData.noShadow = true; dyn.sdoors.push({ m: door, x: hx, row, z: fz + sgn * .012 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: HDR(2.0, 1.7, 1.1) })); lamp.position.set(hx + .55, 1.9, fz + sgn * .1); g.add(lamp);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) {
      const u = (69 + k * 120) / 256, v = (82 + r * 120) / 320, wx = hx + sgn * (-w / 2 + u * w), wy = h - v * h;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 58 / 256, h * 72 / 320), new THREE.MeshBasicMaterial({ map: wf[(i + 6 + r * 3 + k * 5 + row) & 7], color: new THREE.Color(0, 0, 0) }));
      m.position.set(wx, wy, fz + sgn * .015); m.rotation.y = rot; m.userData.noShadow = true; g.add(m); dyn.wins.push({ m, x: wx, row, r });
    } }
  L.add(new THREE.HemisphereLight('#7a8ac8', '#2a2a38', 2.6));
  const moonL = new THREE.DirectionalLight('#9ab0ff', 1.8); moonL.position.set(x + 6, 9, 6); moonL.target.position.set(x, 0, -3); L.add(moonL, moonL.target);
  L.add(pointKey('#ffc880', 2.2, [x + .55, 2.0, -3.6], { far: 5 }), pointKey('#ffc880', 1.4, [x - 4.25, 2.0, -3.6], { far: 5 }), pointKey('#ffc880', 1.4, [x + 4.85, 2.0, -3.6], { far: 5 }));
  shadows(g);
}

// ---------------------------------------------------------------- knocks
let KNOCKS = [];
const knockAmp = t => { let a = 0; for (const k of KNOCKS) { const u = t - k; if (u >= 0 && u < .35) a = Math.max(a, Math.exp(-u * 14)); } return a; };

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 50, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 50, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
const face = (t, [x, z], d = 2.1, fov = 48, o = {}) => W_(t, [x + .1, 1.5, z + d], [x, 1.52, z], fov, { creep: .07, ...o });
function cameraPath() {
  const k = [
    // OPENING: your face at the shaking door, pushing in
    K(0, [YOU_D[0] + .12, 1.52, YOU_D[1] + 2.1], [YOU_D[0] + .22, 1.52, YOU_D[1]], 48, { creep: 0 }),
    K(1.5, [YOU_D[0] + .14, 1.52, YOU_D[1] + 1.7], [YOU_D[0] + .2, 1.52, YOU_D[1]], 46, { dur: 1.5 }),
    // three knocks on every door in town
    W_(T(13) - .05, [SX + .3, 2.0, 3.4], [SX, 1.3, -4.3], 62, { creep: .03 }),
    // 211 nights: you in the dark hall
    W_(T(22) - .05, [HX + .9, 1.75, 1.9], [YOU_D[0] + .2, 1.25, YOU_D[1]], 56, { creep: .05 }),
    // Sam opened, once
    W_(T(30) - .05, [HX - .2, 1.55, 1.4], [DOOR[0], 1.35, DOOR[1]], 54, { creep: .05 }),
    // breakfast
    W_(T(35) - .05, [SAM_K[0] - .35, 1.5, 2.65], [SAM_K[0] - .45, 1.25, -.2], 54, { creep: .04 }),
    face(T(44) - .05, SAM_K, 2.0),
    K(T(52), [SAM_K[0] + .05, 1.25, SAM_K[1] + 1.65], [SAM_K[0] + .1, 1.15, SAM_K[1]], 50, { dur: T(52) - T(47) }),
    // everyone who opened came back smiling
    W_(T(56) - .05, [SX + .2, 1.8, 3.6], [SX, 1.3, -3.9], 66, { creep: .04 }),
    W_(T(67) - .05, [SX - 2.3, 1.55, -1.7], [SX - 2.4, 1.5, -3.9], 50, { creep: .05 }),
    W_(T(69) - .05, [SX + 2.5, 1.55, -1.7], [SX + 2.4, 1.5, -3.9], 50, { creep: .05 }),
    W_(T(71) - .05, [SX + .1, 1.55, -1.75], [SX, 1.5, -3.9], 50, { creep: .05 }),
    // tonight: the bat, the walk to the door
    W_(T(73) - .05, [HX + 1.1, 1.55, 2.4], [HX - .85, 1.25, 0], 56, { creep: .03 }),
    K(T(87), [HX + .55, 1.55, 1.2], [YOU_D[0] + .1, 1.3, YOU_D[1]], 54, { dur: T(87) - T(79) }),
    K(T(88) + .1, [YOU_D[0] + .3, 1.52, YOU_D[1] + 1.95], [YOU_D[0] + .1, 1.55, YOU_D[1]], 47, { dur: T(88) + .1 - T(87) }),
    // Sam upstairs, laughing
    W_(T(98) - .05, [LAND[0] - 1.1, 3.75, .25], [LAND[0], 3.95, LAND[2]], 54, { creep: .05 }),
    // the peephole: the real Sam
    W_(T(107) - .05, [SX, 1.45, -4.15], [SX, 1.38, REAL[1]], 76, { creep: .04 }),
    // he was knocking to warn you
    W_(T(123) - .05, [SX + .35, 1.5, -1.1], [SX, 1.45, REAL2[1]], 50, { creep: .05 }),
    // "they're already inside"
    W_(T(141) - .05, [YOU_D[0] + .3, 1.52, YOU_D[1] + 1.9], [YOU_D[0] + .1, 1.55, YOU_D[1]], 47, { creep: .06 }),
    // behind you: Mom smiling
    W_(T(144) - .05, [HX - .9, 1.7, -1.0], [MOM_H[0] + .5, 1.6, MOM_H[1]], 56, { creep: .03 }),
    K(T(149) + .1, [HX + .15, 1.55, .05], [MOM_H[0], 1.55, MOM_H[1]], 50, { dur: T(149) + .1 - T(146) }),
    // you open the door
    W_(T(152) - .05, [HX + .05, 1.6, .9], [DOOR[0], 1.35, DOOR[1]], 56, { creep: .04 }),
    // run: every window lights up
    W_(T(156) - .05, [SX + 3.6, 1.45, .4], [SX + .5, 1.35, -2.6], 58, { creep: 0 }),
    K(T(166), [SX + 6.2, 1.7, 1.6], [SX + 2.0, 1.9, -3.6], 62, { dur: T(166) - T(157) }),
    K(TE(175) + 1.5, [SX + 6.8, 3.0, 4.0], [SX + 1.0, 2.2, -4.0], 64, { dur: TE(175) + 1.5 - T(167) }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  KNOCKS = [0, .42, .84, T(13) + .05, T(13) + .4, T(13) + .75, T(88), T(88) + .3, T(88) + .6];
  const { scene } = ctx;
  scene.background = new THREE.Color('#0a0e1e');
  buildHouse(scene); buildStreet(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  const st = splinterTex(), dt = dustTex();
  dyn.spl = []; for (let i = 0; i < 26; i++) dyn.spl.push(sprite(scene, i % 3 ? st : dt, i % 3 ? .07 : .16, i % 3 ? .035 : .16, .9));
  dyn.cam = cameraPath();
  for (const k of [0, T(88), T(141), T(156)]) dyn.cam.kick(k, .18);

  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['tense', 0], ['class', T(35)], ['tense', T(56)], ['chase', T(152)], ['end', T(172)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh', { g: .6 });
  cue(0, 'thunder', { g: .9 });
  for (const k of KNOCKS) cue(k, 'knock', { g: k < 1 ? .9 : .7 });
  cue(T(22), 'tick', { dur: T(30) - T(22), g: .35 }); cue(T(32), 'creak', { g: .6 }); cue(T(33), 'wind', { dur: 2, g: .4 });
  cue(T(43), 'sting', { g: .35 }); cue(T(51), 'sting', { g: .4 }); cue(T(56), 'drone', { dur: T(73) - T(56) });
  cue(T(80), 'cloth', { g: .4 }); cue(T(79), 'steps', { dur: T(87) - T(79), g: .35 }); cue(T(93), 'breath', { g: .4 });
  cue(T(99), 'sting', { g: .55 }); cue(T(104), 'laugh', { g: .25 }); cue(T(107), 'heart', { dur: T(123) - T(107) });
  cue(T(135), 'whisper', { g: .5 }); cue(T(143), 'sting', { g: .6 }); cue(T(147) + .1, 'creak', { g: .75 }); cue(T(149), 'drone', { dur: T(152) - T(149) });
  cue(T(153), 'creak', { g: .6 }); cue(T(156), 'steps', { dur: T(167) - T(156), g: .55 }); cue(T(156), 'heart', { dur: T(172) - T(156) });
  for (let i = 0; i < 8; i++) cue(T(161) + i * .32, 'click', { g: .35 });
  cue(T(170), 'sting', { g: .55 }); cue(T(172), 'thunder', { g: .5 });
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale, 0); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .25; }
const whereIs = x => x < 50 ? 'house' : 'street';
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) s.g.visible = s.L.visible = n === where;
  for (const c of Object.values(cast)) c.hide();
  for (const m of dyn.spl) m.visible = false;
  let look = { focus: 4, coc: 1.6, range: 2.0, sat: 1.05, lift: [.02, .02, .04], bloom: .55, vignette: .42, tint: [.92, .95, 1.08] };
  const seedOf = n => n.length * 1.7 + n.charCodeAt(0) * .13 + n.charCodeAt(n.length - 1) * .07;
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name];
    if (name !== 'you' && Math.hypot(cam.position.x - x, cam.position.z - z) < .9) return c;
    c.show(); stand(c, x + (o.shiver ? Math.sin(t * 53) * .006 : 0), y, z, cam, o.tint || [1, 1, 1], o.scale || 1);
    const sd = seedOf(name), parts = [talkBody(t, p.mouth || 0, sd)];
    if (o.walk) parts.push(walk(t, o.walk === true ? 1.7 : o.walk, sd));
    if (o.run) parts.push(run(t, 2.8, sd));
    for (const r of (o.react || [])) parts.push(react(t, r[0], r[1], r[2] || 1));
    const q = alive(t, sd, p, ...parts); c.draw({ lit: -1, ...q }); c.bob = q.bob || 0; return c; };
  const bl = seed => blinkAt(t, seed);
  const focusOn = (x, y, z, coc = 1.6, range = 1.6) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const talk = (a, b, sp = 11) => t > a && t < b ? Math.max(0, Math.sin(t * sp)) * .7 : 0;
  const ka = knockAmp(t);

  // ================================================================ HOUSE
  if (where === 'house') {
    const morning = t > T(35) - .3 && t < T(56), flash = t > T(30) - .3 && t < T(35) - .3;
    dyn.hemiH.color.set(morning ? '#fff4e0' : '#5a6aa8'); dyn.hemiH.groundColor.set(morning ? '#b89a7a' : '#1a1420'); dyn.hemiH.intensity = morning ? 1.5 : 1.0; dyn.clock.visible = !morning;
    dyn.lamp.intensity = morning ? 0 : 3.2; dyn.red.intensity = morning ? 0 : 1.2 * (.85 + .15 * Math.sin(t * 3)); dyn.sunH.intensity = morning ? 1.1 : 0;
    dyn.win.material.map = morning ? dyn.winDay : dyn.winNight;
    // the door: knocks shake it; it opens for Sam (flashback) and for you at the end
    const open = flash ? ramp(t, T(32) - .2, T(33) + .2) : t > T(152) ? ramp(t, T(153), T(154) + .2) : 0;
    dyn.door.rotation.y = open * 1.5 + ka * .012 * Math.sin(t * 90); dyn.door.position.z = DOOR[1] + .03 + ka * .02;
    dyn.spill.intensity = flash ? open * 6 : open * 1.2;
    if (morning) {
      put('sam', SAM_K[0], 0, SAM_K[1], { expr: 'stare', look: -.3, blink: 0, propL: 'spoon', armL: [t > T(47) ? 115 + 12 * Math.sin(t * 5) : 70, 70], mouth: 0 }, { react: [[T(43), 'nod', .8]] });
      put('you', YOU_K[0], 0, YOU_K[1], { expr: t > T(51) ? 'surprised' : 'worried', look: .5, blink: bl(2) }, { react: [[T(51), 'pop', .5]] });
      look = { ...look, tint: [1.05, 1.0, .94], vignette: .2, sat: 1.12, lift: [.03, .03, .02] };
      focusOn(SAM_K[0], 1.3, SAM_K[1], 1.0, 2.4);
    } else if (flash) {
      put('sam', DOOR[0] - .05, 0, DOOR[1] + 1.05, { back: true, look: 0, armR: open < .5 ? [100, 80] : undefined }, { react: [[T(33), 'shock', .5]] });
      look = { ...look, sat: .35, tint: [.95, 1.0, 1.1], vignette: .55 };
      focusOn(DOOR[0], 1.3, DOOR[1] + 1, 1.0, 2.0);
    } else {
      const walking = t > T(79) && t < T(87), wk = ramp(t, T(79), T(87)), batT = t > T(73);
      const yx = batT && t < T(87) ? lerp(HX - .9, YOU_D[0], wk) : YOU_D[0], yz = batT && t < T(87) ? lerp(.4, YOU_D[1], wk) : YOU_D[1];
      const youOut = t > T(154) + .3;
      if (!youOut) put('you', t > T(152) ? lerp(YOU_D[0], DOOR[0], ramp(t, T(152), T(154))) : yx, 0, yz,
        { expr: t > T(141) ? (t > T(149) ? 'surprised' : 'worried') : t > T(98) ? 'surprised' : 'worried', look: t > T(144) && t < T(152) ? .8 : t > T(152) ? 0 : .35, back: t > T(152) - .1,
          blink: bl(2), sweat: t > T(141) ? 1 : 0, propR: batT && t > T(80) ? 'bat' : undefined, armR: batT && t > T(80) ? [45, 35] : undefined, lookY: t < T(30) && t > T(22) ? -.3 : 0 },
        { walk: walking, react: [[.05, 'shock', .5], [T(13) + .05, 'pop', .4], [T(88), 'shock', .5], [T(101), 'pop', .5], [T(143), 'shock', .5], [T(149), 'pop', .5]] });
      if (t > T(98) && t < T(107)) put('sam', LAND[0], LAND[1], LAND[2], { expr: t > T(104) ? 'laugh' : 'stare', look: -.5, blink: 0, mouth: t > T(104) ? .4 + .3 * Math.sin(t * 16) : 0 }, { react: [[T(104), 'laugh', 1.8]] });
      if (t > T(144) - .2) { put('mom', MOM_H[0], 0, MOM_H[1], { expr: 'stare', look: -.6, blink: 0, red: ramp(t, T(150), T(151)) * .35 }, { react: [[T(149), 'nod', .8]] });
        put('sam', STAIR_SAM[0], STAIR_SAM[1], STAIR_SAM[2], { expr: 'stare', look: -.6, blink: 0, red: ramp(t, T(150), T(151)) * .35 }); }
      focusOn(YOU_D[0], 1.4, YOU_D[1], 1.2, 1.8);
      if (t > T(98) && t < T(107)) focusOn(LAND[0], 3.9, LAND[2], 1.0, 2);
      if (t > T(144) && t < T(152)) focusOn(MOM_H[0], 1.5, MOM_H[1], 1.2, 1.6);
      if (t > T(73) && t < T(86)) focusOn(yx, 1.3, yz, 1.0, 2.4);
    }
  }
  // ================================================================ STREET
  else {
    for (const d of dyn.sdoors) { const a = d.row === 0 && t < T(30) ? ka : 0; d.m.position.z = d.z + a * .03 * Math.sin(t * 80 + d.x); d.m.scale.x = 1; }
    const ourDoor = dyn.sdoors.find(d => d.row === 0 && Math.abs(d.x - SX) < .1); if (t > T(153)) { ourDoor.m.material = ourDoor.m.material.clone(); ourDoor.m.material.color.set('#e8c890'); }
    // windows: dark until the run, then they light one by one, near to far
    for (const w of dyn.wins) { const t0 = T(161) + (w.row ? 1.2 : 0) + Math.abs(w.x - (SX + 3)) * .09 + w.r * .12, k = t > T(159) ? ramp(t, t0, t0 + .25) : 0;
      w.m.material.color.setRGB(k * 1.35 + .02, k * 1.25 + .02, k * 1.05 + .03); }
    if (t > T(56) - .3 && t < T(73)) for (const [n, fx] of FAKES) put(n, fx, 0, -3.85, { expr: 'stare', look: 0, blink: 0, red: 0 }, { react: [[T(67) + (fx - SX) * .1, 'nod', .8]] });
    if (t > T(107) - .3 && t < T(152)) { const near = ramp(t, T(122), T(123) - .1);
      put('real', SX, 0, lerp(REAL[1], REAL2[1], near), { expr: t > T(141) ? 'worried' : 'worried', look: 0, blink: bl(5), sweat: 1, mouth: talk(T(135), TE(143), 9) * .6, armR: t > T(107) && t < T(123) ? [140, 40] : undefined },
        { tint: [.82, .78, .74], shiver: true, react: [[T(113), 'slump', .9]] }); }
    if (t > T(156) - .3) { const rk = ramp(t, T(156), T(167));
      put('you', lerp(SX + .2, SX + 4.6, rk), 0, -2.2, { expr: 'worried', look: .8, blink: bl(2), propR: 'bat', armR: [45, 35] }, { run: rk < 1 });
      put('real', lerp(SX - .4, SX + 4.0, rk), 0, -2.55, { expr: 'worried', look: .8, blink: bl(5), sweat: 1 }, { run: rk < 1, tint: [.82, .78, .74] });
      put('mom', SX, 0, -3.95, { expr: 'stare', look: .4, blink: 0, red: .35 });
      look.vignette = .5; }
    focusOn(cam.position.x, 1.4, cam.position.z - 2.5, 1.0, 3);
    if (t > T(107) - .05 && t < T(152)) focusOn(SX, 1.4, REAL[1], 1.2, 1.6);
    if (t > T(156)) focusOn(SX + 2, 1.3, -2.3, .8, 3);
  }
  // splinters + dust flying at the lens on every knock (house, close to the door)
  if (where === 'house') { const f = V(), r = V(), u = V(); cam.getWorldDirection(f); r.crossVectors(f, cam.up).normalize(); u.crossVectors(r, f).normalize();
    dyn.spl.forEach((m, i) => { const R = rng(i * 31 + 7); let kt = -1; for (const k of KNOCKS) if (t >= k && t - k < .9) kt = k; if (kt < 0 || i % 3 !== Math.round(kt * 7) % 3 && i > 17) return;
      const a = (t - kt) / .9, d = lerp(1.6, .25, a) + R() * .3; m.visible = true; m.material.opacity = (1 - a) * .9;
      m.position.copy(cam.position).addScaledVector(f, d).addScaledVector(r, (i % 2 ? 1 : -1) * (.16 + R() * .3 + a * .3) * d).addScaledVector(u, (R() - .3) * .6 * d);
      m.quaternion.copy(cam.quaternion); m.rotateZ(R() * 6 + t * (R() - .5) * 8); }); }
  if (t < .2) look.lift = [.2 * (1 - t / .2), .2 * (1 - t / .2), .26 * (1 - t / .2)];
  if (cp.moving > .15) look.blur = 16;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (t > .02 && t < .28) { g.save(); g.globalAlpha = .45 * (1 - (t - .02) / .26); g.fillStyle = '#eef4ff'; g.fillRect(0, 0, Wd, H); g.restore(); }   // lightning
  // the peephole
  if (t > T(107) - .05 && t < T(123) - .05) { g.save(); const cx = Wd / 2, cy = H * .42, r = Wd * .47; g.beginPath(); g.rect(0, 0, Wd, H); g.arc(cx, cy, r, 0, 6.29, true); g.fillStyle = '#050508'; g.fill('evenodd');
    const gr = g.createRadialGradient(cx, cy, r * .7, cx, cy, r); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 6.29); g.fill(); g.restore(); }
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { if (a <= 0) return; g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#0a0612'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.3 - .3 * Math.min(1, k * 5), a: Math.min(1, k * 12, (1 - k) * 4) }; };
  const pill = (label, y, col, border, p = 1) => { g.save(); g.translate(Wd * .5, y); g.scale(p * s, p * s); g.font = `900 58px ${FONT}`; const w = g.measureText(label).width + 64;
    g.fillStyle = 'rgba(14,8,20,.88)'; g.beginPath(); g.roundRect(-w / 2, -44, w, 88, 44); g.fill(); g.lineWidth = 6; g.strokeStyle = border; g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(label, 0, 4); g.restore(); };
  if (t < T(13) - .2) { const a = Math.min(1, (T(13) - .2 - t) * 5);
    txt('IN THIS TOWN,', Wd * .5, H * .135, 70, '#ffffff', a); txt('NEVER OPEN THE DOOR 🚪', Wd * .5, H * .185, 60, '#ff4a4a', a); }
  // the counter: night 211, then night 212 tonight
  if (t < T(30) - .2) pill('🚪 NIGHT 211', H * .245, '#ff6a6a', '#ff4a4a', 1 + .25 * Math.max(0, 1 - (t - T(22)) * 4) * (t > T(22) ? 1 : 0));
  if (t > T(73) && t < T(107) - .2) pill('🚪 NIGHT 212', H * .245, '#ff6a6a', '#ff4a4a', 1 + .3 * Math.max(0, 1 - (t - T(73)) * 4));
  for (const k of KNOCKS) { const p = pop(k, .55); if (p) { const i = KNOCKS.indexOf(k) % 3; txt('KNOCK', Wd * (.28 + i * .22), H * (.33 + (i % 2) * .04), 72 * p.sc, '#ffd23a', p.a, (i - 1) * .12); } }
  { const p = pop(T(34), 1.1); if (p) txt('ONCE.', Wd * .5, H * .25, 110 * p.sc, '#ffffff', p.a, -.04); }
  { const p = pop(T(51), 1.6); if (p) txt('LEFT HAND?!', Wd * .5, H * .25, 92 * p.sc, '#ffd23a', p.a, .04); }
  { const p = pop(T(99), 1.5); if (p) txt('UPSTAIRS?!', Wd * .5, H * .25, 96 * p.sc, '#ff4a4a', p.a, -.04); }
  drawBadge(g, Wd, H, 'IN THIS TOWN #5');
  drawPart2(g, t, T(172) - .1, Wd, H, { y: .27 });
}
