// kilik ("What if you could steal anyone's face?") — What If #12, a standalone vertical Short (~50 s) that ends inside the story and
// closes with the same vote as #11 (A fly / B talk to animals). Two sets: BUS (x 0, a bright city bus: you tap a woman, then a man with a
// mustache, and become them; a mirror turns you back) and DOCKS (x 200, night: a warehouse with a door, a guard, a white van, your
// sister inside; you steal the scar man's face, talk your way in, point at the real one: "He's the fake!", run out, a car mirror turns
// you back). A morph = the card squashes, a purple swirl, BOOM, the copy card stretches out. Words by index T(i). No hard cuts.
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow } from '/engine/src/fx.js';
import { drawBadge, drawCta, drawPoll } from '/engine/src/engage.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey, skyDome } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'kilik';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 50;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {}, SETS = {};

const L_WOMAN = { hat: 'long', hatBack: true, hairColor: '#c8702a', cloth: '#e86aa0', clothDark: '#b04a78', height: 1.7 };
const L_MAN = { hat: 'hair', hairColor: '#6a4a2a', cloth: '#e8a030', clothDark: '#b07818', mustache: '#4a2e1a', height: 1.8 };
const L_SCAR = { hat: 'hair', hairColor: '#1a1a1a', cloth: '#2e2e36', clothDark: '#1a1a20', scar: true, mustache: '#1a1a1a', boots: '#1a1a1a', height: 1.86 };
export const LOOK = {
  you: { hat: 'hair', hairColor: '#4a2a1a', cloth: '#e04a3a', clothDark: '#a8302a', pocket: true, boots: '#f2f2f2', height: 1.5 },
  sister: { hat: 'long', hatBack: true, hairColor: '#4a2a1a', cloth: '#f2c230', clothDark: '#c09018', boots: '#f2f2f2', height: 1.18 },
  woman: L_WOMAN, youW: L_WOMAN, man: L_MAN, youM: L_MAN, scar: L_SCAR, youS: L_SCAR,
  guard: { hat: 'hood', hatBack: true, hatColor: '#3a3a44', cloth: '#4a4a56', clothDark: '#2a2a34', boots: '#1a1a1a', height: 1.96 },
  old: { hat: 'fedora', hairColor: '#d8d0c0', cloth: '#5a6a8a', clothDark: '#3a4a64', glasses: true, height: 1.72 },
};
const BX = 0, DX = 200;
// bus (the aisle runs along z, the camera at the front looks back)
const YB0 = [BX - .05, .2], WOM = [BX + .6, -.5], MAN = [BX - .6, -.9], MIR = V(BX - 1.22, 1.55, 1.7), YBM = [BX - .75, 1.25], OLD = [BX + .75, -2.3];
// docks
const YOU0 = [DX + 2.3, -.2], SC0 = [DX + .8, -3.85], SC1 = [DX - .95, -1.35], YT = [DX - .45, -.75], YG = [DX + 1.05, -3.0], GU = [DX + 1.85, -3.45];
const CAR = [DX + 4.4, 1.2], CMIR = V(CAR[0] - .74, 1.05, CAR[1] + .9);
const SC2 = [DX + .2, -2.75], SIS = [DX + .8, -5.6], YE = [CMIR.x - .1, CAR[1] + 1.45], SISE = [CMIR.x + .45, CAR[1] + 1.6];

// ---------------------------------------------------------------- the timeline
let MORPH = [];                       // [t, fromKey, toKey]
function face(t) { let k = 'you'; for (const [m, , to] of MORPH) if (t >= m) k = to; return k; }
function morphK(t) { let best = { d: 9, sx: 1, sy: 1, fl: 0, sw: 0 }; for (const [m] of MORPH) { const d = t - m; if (Math.abs(d) < Math.abs(best.d)) best.d = d; }
  const d = best.d, a = Math.abs(d), k = Math.max(0, 1 - a / .2);
  return { sx: 1 - .55 * k, sy: 1 + .35 * k, fl: Math.max(0, 1 - a / .16), sw: d > -.35 && d < .8 ? 1 - Math.max(0, d) / .8 : 0 }; }

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 46, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 46, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
function cameraPath() {
  const k = [
    // hook: on the bus, you tap the woman, BOOM, she screams at herself
    K(0, [BX + .3, 1.55, 3.85], [BX + .25, 1.0, -.3], 50, { creep: .03 }),
    K(.6, [BX + .3, 1.5, 3.4], [BX + .3, 1.0, -.3], 54, { dur: .5 }),
    K(T(11) - .2, [BX + .2, 1.48, 3.55], [BX + .1, 1.0, -.45], 56, { dur: T(11) - .9 }),
    // the man with the mustache
    W_(T(12), [BX + .6, 1.5, 3.2], [BX - .3, 1.0, -.6], 54),
    W_(T(22), [BX - .05, 1.35, 2.05], [BX - .05, 1.15, .2], 44, { creep: .1 }),
    // the mirror by the front door
    W_(T(25), [BX + .5, 1.45, 3.4], [BX - .8, 1.2, 1.2], 50),
    K(T(31) + .3, [BX + .35, 1.4, 3.3], [BX - .6, 1.1, 1.1], 46, { dur: T(31) - T(26) }),
    // the docks at night: you under the lamp with your phone
    W_(T(32), [DX + 1.7, 1.55, 2.3], [YOU0[0], 1.05, YOU0[1]], 50, { creep: .05 }),
    W_(T(53), [YOU0[0] + .15, 1.25, YOU0[1] + 2.2], [YOU0[0], 1.05, YOU0[1]], 44, { creep: .1 }),
    // the warehouse: the scar man steps out to make a call
    W_(T(60), [DX + .4, 1.65, 3.5], [DX - .1, 1.1, -2.4], 54, { creep: .04 }),
    // you tap his shoulder: now there are two of him
    W_(T(72), [DX - .1, 1.45, 1.9], [DX - .7, 1.05, -1.1], 52),
    K(T(83) - .3, [DX - .4, 1.45, 1.75], [DX - .7, 1.1, -1.05], 50, { dur: T(82) - T(77) }),
    // past the guard
    W_(T(83), [DX + .4, 1.5, 1.4], [DX + 1.2, 1.1, -3.1], 50),
    W_(T(88), [DX + 1.25, 1.4, -.55], [DX + 1.45, 1.15, -3.25], 48, { creep: .06 }),
    // the door, your sister inside
    W_(T(98), [DX + .45, 1.35, -2.2], [SIS[0], .75, SIS[1]], 46, { creep: .08 }),
    // the real one walks back in
    W_(T(103), [DX + .55, 1.6, 1.5], [DX + .55, 1.1, -2.9], 54),
    // the guard looks at you, then at him
    W_(T(110), [DX + .62, 1.4, .35], [DX + .62, 1.2, -3.0], 50, { creep: .08 }),
    // you point; the fight; you run out with her
    W_(T(125), [DX + 2.4, 1.7, 4.0], [DX + 1.2, 1.0, -1.5], 54, { creep: .04 }),
    // the car mirror
    W_(T(134), [CMIR.x - .35, 1.45, CAR[1] + 4.4], [CMIR.x, 1.0, CAR[1] + 1.2], 50, { creep: .06 }),
    // she laughs through her tears
    W_(T(145), [YE[0] + .3, 1.25, YE[1] + 2.5], [YE[0] + .3, .95, YE[1]], 48, { creep: .08 }),
    K(DUR, [YE[0] + .3, 1.5, YE[1] + 3.2], [YE[0] + .3, .95, YE[1]], 52, { dur: DUR - T(155) - .5 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- textures and props
function screenCard(w, h, pw, draw, { gain = 1.1, layer = 0 } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.layers.set(layer); mesh.userData.noShadow = true;
  let key = null;
  mesh.paint = (k, ...a) => { if (k === key) return; key = k; draw(g, c.width, c.height, ...a); t.needsUpdate = true; };
  return mesh;
}
const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
function cityTex() {
  const [c, g] = cv(1024, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#7ac0f4'); gr.addColorStop(1, '#d8f0ff'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
  const R = rng(4), cols = ['#f0b8a0', '#c8d8e8', '#f4e0a8', '#d8e8c0', '#e8d8f0', '#e8c8a0'];
  for (let x = 0; x < 1024;) { const w = 60 + R() * 90, h = 90 + R() * 140; g.fillStyle = cols[Math.floor(R() * 6)]; g.fillRect(x, 256 - h, w - 6, h);
    g.fillStyle = '#9ac8e8'; for (let y = 256 - h + 14; y < 240; y += 28) for (let xx = x + 8; xx < x + w - 20; xx += 22) g.fillRect(xx, y, 12, 14); x += w; }
  g.fillStyle = '#4aa050'; for (let x = 0; x < 1024; x += 128) { g.beginPath(); g.arc(x + 40, 230, 26, 0, 6.29); g.fill(); }
  const t = tx(c, [2, 1]); return t;
}
function concreteTex() { const [c, g] = cv(256, 256); g.fillStyle = D('#5a5a62'); g.fillRect(0, 0, 256, 256); const R = rng(6);
  for (let k = 0; k < 900; k++) { g.fillStyle = D(R() < .5 ? '#64646c' : '#4e4e56', .7); g.fillRect(R() * 256, R() * 256, 2, 2); }
  g.strokeStyle = D('#46464e'); g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); return tx(c, [14, 10]); }
function metalTex(col) { const [c, g] = cv(256, 256); g.fillStyle = D(col); g.fillRect(0, 0, 256, 256); g.fillStyle = D(shade(col, .8)); for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 8, 256); return tx(c, [6, 1]); }
function drawSign(g, w, h) { g.fillStyle = D('#1a1a22'); g.fillRect(0, 0, w, h); g.strokeStyle = '#f2c230'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = '#f2c230'; g.font = `900 ${h * .55}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DOCK 7', w / 2, h / 2 + 3); }
function makeSwirl(scene, H, color = '#c88aff') {
  const sm = new Smoke(scene, { color, maxPoints: 700, H, additive: true }), c = { x: 0, y: 0, z: 0, s: 0, h: 1.6 };
  for (let k = 0; k < 6; k++) sm.wisps.push({ n: 80, size: .05, alpha: 1, seed: k, speed: .8, on: () => c.s > .01, fade: () => c.s,
    path: (u, t) => { const a = u * 9 + t * 7 + k * 1.047, r = (.55 - .3 * u) * (.7 + .3 * c.s); return [c.x + Math.cos(a) * r, c.y + u * c.h, c.z + Math.sin(a) * r]; } });
  const gl = glow(scene, [0, 0, 0], color, 1, 0), fl = glow(scene, [0, 0, 0], '#ffffff', 1, 0);
  return { sm, set(x, y, z, st, h = 1.6) { c.x = x; c.y = y; c.z = z; c.h = h; c.s = st.sw;
    gl.position.set(x, y + h * .55, z); gl.scale.setScalar(.9 + st.sw * .3 + st.fl * .5); gl.material.opacity = Math.min(.6, st.sw * .3 + st.fl * .5);
    fl.position.set(x, y + h * .6, z); fl.scale.setScalar(.25 + st.fl * .7); fl.material.opacity = st.fl * .6; },
    off() { c.s = 0; gl.material.opacity = 0; fl.material.opacity = 0; } };
}

// ---------------------------------------------------------------- the sets
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
function car(g, col) {
  const c = new THREE.Group(); g.add(c);
  box(3.4, .62, 1.7, flat(col), 0, .55, 0, c); box(1.9, .58, 1.5, flat(shade(col, .85)), .15, 1.15, 0, c);
  box(1.92, .42, 1.42, flat('#3a4a5a'), .15, 1.16, 0, c);
  for (const x of [-1.1, 1.1]) for (const s of [-1, 1]) { const w = cyl(.32, .32, .22, flat('#1a1a1e'), x, .32, s * .78, c, 14); w.rotation.x = Math.PI / 2; }
  for (const s of [-1, 1]) box(.04, .14, .3, new THREE.MeshBasicMaterial({ color: HDR(1.6, 1.5, 1.2) }), -1.71, .65, s * .55, c);
  return c;
}
function buildBus(scene) {
  const { g, L } = newSet(scene, 'bus');
  plane(2.7, 10, flat('#7a7e86'), BX, 0, -1, g, { rx: -Math.PI / 2 });
  plane(.5, 10, flat('#f2c230'), BX, .004, -1, g, { rx: -Math.PI / 2 });
  for (const s of [-1, 1]) {
    box(.08, 1.0, 10, flat('#2a6ad8'), BX + s * 1.35, .5, -1, g); box(.08, .4, 10, flat('#2a6ad8'), BX + s * 1.35, 2.2, -1, g);
    const w = plane(10, 1.0, new THREE.MeshBasicMaterial({ map: cityTex(), color: HDR(1.1, 1.1, 1.1) }), BX + s * 1.39, 1.5, -1, g, { ry: -s * Math.PI / 2 }); w.userData.noShadow = true; (dyn.win ||= []).push(w);
    for (let z = -5.5; z < 2.6; z += 1.0) { if (z > .5 && s < 0) continue; box(.85, .45, .5, flat('#2a4a9a'), BX + s * .82, .45, z, g); box(.85, .6, .1, flat('#2a4a9a'), BX + s * .82, .85, z - .22, g); }
    for (let z = -5; z < 0; z += 2) cyl(.025, .025, 2.4, flat('#f2c230'), BX + s * .38, 1.2, z, g, 8);
  }
  plane(2.7, 10, flat('#e8eaee'), BX, 2.4, -1, g, { rx: Math.PI / 2 });
  plane(2.7, 2.4, flat('#2a6ad8'), BX, 1.2, -6, g);
  const ws = plane(2.7, 1.4, new THREE.MeshBasicMaterial({ color: HDR(1.2, 1.3, 1.4) }), BX, 1.6, 4.0, g, { ry: Math.PI }); ws.userData.noShadow = true;
  for (let z = -5; z < 3; z += 1.2) { const s = box(.6, .03, .12, new THREE.MeshBasicMaterial({ color: HDR(1.5, 1.5, 1.5) }), BX, 2.38, z, g); s.userData.noShadow = true; }
  // the round mirror by the front door
  const mr = new THREE.Mesh(new THREE.CircleGeometry(.2, 24), new THREE.MeshBasicMaterial({ color: HDR(1.35, 1.45, 1.6) })); mr.position.copy(MIR).add(V(.02, 0, 0)); mr.rotation.y = Math.PI / 2; g.add(mr);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.2, .025, 8, 28), flat('#2a2a32')); rim.position.copy(mr.position); rim.rotation.y = Math.PI / 2; g.add(rim);
  dyn.busMir = mr;
  L.add(pointKey('#fff8ec', 5, [BX, 2.2, 0], { far: 12 }), new THREE.HemisphereLight('#f4fbff', '#c8c0b0', 1.5));
  shadows(g);
}
function buildDocks(scene) {
  const { g, L } = newSet(scene, 'dock');
  const sky = skyDome(80, [[0, '#060a20'], [.55, '#121a3a'], [.85, '#24305a'], [1, '#3a3a5a']], { stars: 300 }); sky.position.set(DX, -2, 0); g.add(sky);
  plane(40, 12, painted(concreteTex()), DX, 0, -1.5, g, { rx: -Math.PI / 2 });
  box(40, .5, .3, flat('#4a4a52'), DX, -.25, 4.55, g);
  const wat = plane(80, 40, new THREE.MeshLambertMaterial({ color: '#0e1a34' }), DX, -.6, 24, g, { rx: -Math.PI / 2 }); wat.userData.noShadow = true;
  for (const x of [-3, 1, 5]) cyl(.18, .22, .5, flat('#2a2a30'), DX + x, .25, 4.1, g, 12);
  // the warehouse: a corrugated front with a door hole, a room behind it
  const wm = painted(metalTex('#6a7a6a')), z0 = -4;
  box(4.15, 4, .2, wm, DX + .15 - 2.075, 2, z0, g); box(4.0, 4, .2, wm, DX + 1.45 + 2.0, 2, z0, g); box(1.3, 1.7, .2, wm, DX + .8, 3.15, z0, g);
  for (const x of [.1, 1.5]) box(.1, 2.35, .26, flat('#3a3a40'), DX + x, 1.17, z0, g);
  const sg = screenCard(1.3, .4, 400, drawSign, { gain: 1.2 }); sg.position.set(DX + .8, 2.7, z0 + .12); g.add(sg); sg.paint(1);
  dyn.door = new THREE.Group(); dyn.door.position.set(DX + .15, 0, z0 + .02); g.add(dyn.door); box(1.3, 2.3, .06, flat('#8a5a3a'), .65, 1.15, 0, dyn.door);
  plane(4, 4, flat('#3a3028'), DX + .8, .004, -6, g, { rx: -Math.PI / 2 });
  plane(4, 3.2, flat('#6a5848'), DX + .8, 1.6, -7.9, g);
  for (const s of [-1, 1]) plane(4, 3.2, flat('#5a4a3c'), DX + .8 + s * 1.9, 1.6, -6, g, { ry: -s * Math.PI / 2 });
  plane(4, 4, flat('#2a2420'), DX + .8, 3.2, -6, g, { rx: Math.PI / 2 });
  box(.5, .05, .45, flat('#5a4a3a'), SIS[0], .45, SIS[1] - .1, g); box(.5, .5, .05, flat('#5a4a3a'), SIS[0], .7, SIS[1] - .32, g);
  for (const [x, z] of [[-.9, -6.8], [2.3, -7.0]]) box(.9, .9, .9, flat('#a87a48'), DX + .8 + x, .45, z, g);
  const inL = new THREE.PointLight('#ffb870', 4, 7, 1); inL.position.set(DX + .8, 2.6, -5.8); L.add(inL);
  // crates, a container, the white van, the lamp, the parked car
  for (const [x, z, s] of [[3.6, -3.2, 1], [4.5, -3.0, .8], [3.9, -3.3, .7]]) box(s, s, s, flat('#a87a48'), DX + x, s / 2 + (s < .75 ? .8 : 0), z, g);
  box(6, 2.6, 2.4, painted(metalTex('#b84a3a')), DX - 6.5, 1.3, -3.5, g);
  const van = new THREE.Group(); van.position.set(DX - 2.6, 0, -2.35); g.add(van);
  box(3.2, 2.0, 1.9, flat('#e8eaee'), .4, 1.25, 0, van); box(1.2, 1.4, 1.85, flat('#e8eaee'), -1.8, .95, 0, van); box(.05, .7, 1.6, flat('#3a4a5a'), -2.42, 1.3, 0, van);
  for (const x of [-1.6, 1.3]) for (const s of [-1, 1]) { const w = cyl(.34, .34, .22, flat('#1a1a1e'), x, .34, s * .9, van, 14); w.rotation.x = Math.PI / 2; }
  cyl(.06, .08, 4.2, flat('#2a2a30'), DX + 2.95, 2.1, -.95, g, 8); box(.5, .12, .3, flat('#2a2a30'), DX + 2.75, 4.2, -.95, g);
  const lampL = pointKey('#ffd8a0', 7, [DX + 2.6, 3.9, -.9], { far: 14 }); L.add(lampL);
  dyn.lampGlow = glow(scene, [DX + 2.6, 4.08, -.9], '#ffd8a0', .9, .6);
  const c = car(g, '#c8283a'); c.position.set(CAR[0], 0, CAR[1]);
  box(.06, .14, .2, flat('#1a1a1e'), CMIR.x, CMIR.y, CMIR.z - .1, g);
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(.18, .12), new THREE.MeshBasicMaterial({ color: HDR(1.2, 1.3, 1.45) })); cm.position.copy(CMIR).add(V(0, 0, .01)); g.add(cm);
  L.add(new THREE.HemisphereLight('#6a7ab8', '#2a2a34', 1.7));
  const dl = new THREE.PointLight('#ffe0b0', 6, 10, 1); dl.position.set(DX + .8, 3.1, -3.3); L.add(dl); dyn.doorGlow = glow(scene, [DX + .8, 3.15, -3.75], '#ffe0b0', .5, .7);
  const moon = new THREE.DirectionalLight('#9ab0ff', .7); moon.position.set(DX - 10, 30, 20); moon.target.position.set(DX, 0, 0); L.add(moon, moon.target);
  shadows(g);
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.2) * FPS) / FPS;
  MORPH = [[.5, 'you', 'youW'], [T(19) + .05, 'youW', 'youM'], [T(29) + .05, 'youM', 'you'], [T(76), 'you', 'youS'], [T(140), 'youS', 'you']];
  const { scene } = ctx;
  scene.background = new THREE.Color('#121a3a');
  buildBus(scene); buildDocks(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.tap = new Arm3D(scene, cast.you); dyn.tapW = new Arm3D(scene, cast.youW); dyn.tapM = new Arm3D(scene, cast.youM); dyn.tapS = new Arm3D(scene, cast.youS);
  dyn.grab = new Arm3D(scene, cast.guard); dyn.hold = new Arm3D(scene, cast.sister);
  dyn.sw = makeSwirl(scene, ctx.H);
  dyn.cloud = glow(scene, [0, 0, 0], '#e8e0d0', 1.6, 0); dyn.cloud2 = glow(scene, [0, 0, 0], '#ffffff', 1.0, 0);
  dyn.cam = cameraPath();
  for (const [m] of MORPH) dyn.cam.kick(m, .2);

  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['beach', 0], ['news', T(32)], ['boy', T(72)], ['night', T(118)], ['warm', T(140)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  for (const [m] of MORPH) { cue(m - .05, 'tpout'); cue(m, 'boom', { g: .5 }); }
  cue(0, 'engine', { dur: T(32) }); cue(.25, 'click'); cue(T(14), 'click'); cue(T(27), 'click'); cue(T(74), 'click'); cue(T(137), 'click');
  cue(1.0, 'scream'); cue(T(20), 'gasp');
  cue(T(32), 'waves', { dur: DUR - T(32) }); cue(T(32), 'hum', { dur: DUR - T(32), g: .5 });
  cue(T(41), 'sting', { g: .5 }); cue(T(60), 'creak'); cue(T(94), 'creak'); cue(T(98), 'heart', { dur: T(103) - T(98) });
  cue(T(103), 'sting', { g: .6 }); cue(T(110), 'heart', { dur: T(118) - T(110) });
  cue(T(123), 'shout'); for (let k = 0; k < 6; k++) cue(T(125) + k * .55, 'thud', { g: .6 });
  cue(T(145), 'chime'); cue(T(150) + .3, 'laugh');
  cue(T(128) + 1.0, 'click'); cue(T(160) + .25, 'click'); cue(T(163) + .1, 'pin');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale, 0); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = y > -.05; }
function gaze(cam, x, z, tx_, tz) {
  const vx = tx_ - x, vz = tz - z, cx = cam.position.x - x, cz = cam.position.z - z, n = Math.hypot(vx, vz) || 1, m = Math.hypot(cx, cz) || 1;
  const dot = (vx * cx + vz * cz) / n / m, ry = Math.atan2(cx, cz), side = (vx * Math.cos(ry) - vz * Math.sin(ry)) / n;
  return { back: dot < -.25, look: Math.max(-1, Math.min(1, side * 1.3)) };
}
const whereIs = x => x < 100 ? 'bus' : 'dock';
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  if (THUMB) { cam.position.set(DX + .75, 1.38, -.15); cam.lookAt(DX + .75, 1.2, -3.0); cam.fov = 48; cam.updateProjectionMatrix(); cp.moving = 0; }
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) { s.g.visible = s.L.visible = n === where; }
  for (const c of Object.values(cast)) c.hide();
  for (const a of [dyn.tap, dyn.tapW, dyn.tapM, dyn.tapS, dyn.grab, dyn.hold]) a.hide();
  dyn.sw.off(); dyn.cloud.material.opacity = dyn.cloud2.material.opacity = 0;
  const MK = morphK(t), FK = face(t);
  let look = { focus: 4, coc: 2.0, range: 1.4, sat: 1.15, lift: [.04, .04, .06], bloom: 1.0, vignette: .32, tint: [1.02, 1.0, .97] };
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1);
    if (o.sx) { c.mesh.scale.x *= o.sx; c.mesh.scale.y *= o.sy; }
    if (o.fall) { c.mesh.rotation.z = o.fall; c.caster.visible = false; c.shadow.visible = false; }
    c.draw({ lit: -1, ...p }); return c; };
  const focusOn = (x, y, z, coc = 2.4, range = .8) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const bl = seed => blinkAt(t, seed, [], FPS);
  // "you", whoever you look like right now; the morph squashes and stretches the card
  const ARM = { you: dyn.tap, youW: dyn.tapW, youM: dyn.tapM, youS: dyn.tapS };
  const me = (x, z, p, h = 1.6) => { const c = put(FK, x, 0, z, p, { sx: MK.sx, sy: MK.sy }); dyn.sw.set(x, 0, z, MK, h); return c; };
  const tapTo = (c, target, t0, t1) => { if (t < t0 || t > t1) return false; const k = ramp(t, t0, t0 + .25) * (1 - ramp(t, t1 - .2, t1)); const rest = c.toWorld(90, 560, .05); ARM[FK].set(1, rest.lerp(target, k), { sag: .03 }); return true; };

  // ================================================================ BUS
  if (where === 'bus') {
    for (const w of dyn.win) w.material.map.offset.x = (t * .35) % 1;
    const hook = t < T(11);
    // the woman: sees herself, screams; then stares
    const wSees = t > .9;
    put('woman', WOM[0], 0, WOM[1], { expr: wSees ? 'surprised' : 'neutral', look: wSees ? -.5 : -.2, blink: wSees ? 0 : bl(6), mouth: t > 1.05 && t < 2.7 ? 1 : 0,
      armL: t > 1.0 && t < 2.7 ? [150, 30] : undefined, armR: t > 1.0 && t < 2.7 ? [150, 30] : undefined, sweat: t > 2.7 ? 1 : 0 }, { fall: t > 2.4 && t < T(11) ? -Math.PI / 2 * Math.min(1, ramp(t, 2.4, 2.85) ** 1.6) * 0 : 0 });
    const mSees = t > T(19) + .4;
    put('man', MAN[0], 0, MAN[1], { expr: mSees ? 'surprised' : 'neutral', look: mSees ? .5 : .3, blink: mSees ? 0 : bl(7), mouth: mSees && t < T(22) ? .8 : 0, sweat: mSees ? 1 : 0 });
    put('old', OLD[0], 0, OLD[1], { expr: t > 1.2 ? 'surprised' : 'neutral', look: -.4, blink: bl(8) });
    // you: tap the woman (hook), become her; tap the man, become him; walk to the mirror, touch it, back to you
    let yp = YB0, yLook = .3, yExpr = 'smug';
    if (t > T(25)) { const k = ramp(t, T(25), T(27)); yp = [lerp(YB0[0], YBM[0], k), lerp(YB0[1], YBM[1], k)]; yLook = -.6; }
    if (t > T(29) + .3) { yExpr = 'grin'; yLook = .1; }
    if (t > T(19) + .3 && t < T(25)) { yExpr = 'grin'; yLook = .2; }
    const c = me(yp[0], yp[1], { expr: hook && t < .5 ? 'focused' : yExpr, look: yLook, blink: bl(2), noArmR: t < 2.0 || (t > T(13) && t < T(20)) || (t > T(26) && t < T(29) + .4) });
    tapTo(c, cast.woman.toWorld(-90, 380, .1), .0, .75) || tapTo(c, cast.man.toWorld(90, 380, .1), T(13), T(19) + .3) || tapTo(c, MIR.clone(), T(26) + .2, T(29) + .35);
    focusOn(yp[0], 1, yp[1], 1.6, 1.6);
  }
  // ================================================================ DOCKS
  else {
    // the scar man: out of the door to the van, on the phone; back in; grabbed by the guard
    let sp = SC0, sBack = true, sLook = 0, sExpr = 'angry', sProp, sBob = 0, sVis = t > T(60) - .3;
    if (t < T(66)) { const k = ramp(t, T(60), T(66)); sp = [lerp(SC0[0], SC1[0], k), lerp(SC0[1], SC1[1], k)]; sBack = false; sLook = gaze(cam, sp[0], sp[1], SC1[0], SC1[1]).look; sBob = k > 0 && k < 1 ? -Math.abs(Math.sin(t * 9)) * 14 : 0; sProp = 'phone'; }
    else if (t < T(103)) { sp = SC1; sBack = false; sLook = -.85; sProp = 'phone'; sExpr = 'neutral'; }
    else if (t < T(123)) { const k = ramp(t, T(103), T(108)); sp = [lerp(SC1[0], SC2[0], k), lerp(SC1[1], SC2[1], k)]; sBack = false; sBob = k > 0 && k < 1 ? -Math.abs(Math.sin(t * 9)) * 14 : 0; sExpr = t > T(110) ? 'surprised' : 'angry'; sLook = t > T(110) ? .6 : .3; }
    else { sp = [SC2[0] + Math.sin(t * 17) * .05, SC2[1]]; sBack = false; sExpr = 'angry'; sBob = Math.sin(t * 21) * 10; }
    const fighting = t > T(123) + .2;
    if (sVis) put('scar', sp[0], 0, sp[1], { expr: sExpr, back: sBack, look: sLook, blink: bl(11), bob: sBob, propR: sProp, armR: sProp ? [150, 150] : undefined, tilt: fighting ? Math.sin(t * 15) * 8 : 0 });
    // the guard
    let gp = GU, gLook = 0, gExpr = 'neutral';
    if (t > T(88) && t < T(110)) gLook = gaze(cam, GU[0], GU[1], YG[0], YG[1]).look;
    if (t > T(110)) { gExpr = 'surprised'; gLook = t < T(115) ? gaze(cam, GU[0], GU[1], YG[0], YG[1]).look : gaze(cam, GU[0], GU[1], SC2[0], SC2[1]).look; }
    if (t > T(123)) { const k = ramp(t, T(123), T(124) + .2); gp = [lerp(GU[0], SC2[0] + .55, k), lerp(GU[1], SC2[1] - .15, k)]; gExpr = 'angry'; }
    const guard = put('guard', gp[0] + (fighting ? Math.sin(t * 19) * .05 : 0), 0, gp[1], { expr: gExpr, look: gLook, blink: bl(12), noArmR: t > T(123) + .3, tilt: fighting ? Math.sin(t * 13) * 7 : 0, bob: fighting ? Math.sin(t * 23) * 10 : 0 });
    if (t > T(123) + .3) dyn.grab.set(1, cast.scar.toWorld(60, 400, .1), { sag: .02 });
    if (fighting && t < T(140)) { const fc = V(SC2[0] + .3, .9, SC2[1] + .1); dyn.cloud.position.copy(fc); dyn.cloud.scale.setScalar(1.5 + Math.sin(t * 9) * .2); dyn.cloud.material.opacity = .35 * ramp(t, T(123) + .2, T(124) + .4);
      dyn.cloud2.position.copy(fc).add(V(Math.sin(t * 11) * .3, Math.cos(t * 7) * .2, .1)); dyn.cloud2.scale.setScalar(.8); dyn.cloud2.material.opacity = .3 * ramp(t, T(123) + .2, T(124)); }
    // the door
    dyn.door.rotation.y = 1.5 * ramp(t, T(94) + .1, T(97));
    // your sister: crying on the chair; follows you out; laughs
    let ip = SIS, iExpr = 'worried', iSweat = 1, iBob = 0, iLook = 0;
    if (t > T(125)) { const k = ramp(t, T(125) + .4, T(133)); ip = [lerp(SIS[0], SISE[0], k), lerp(SIS[1], SISE[1], k)]; iBob = k > 0 && k < 1 ? -Math.abs(Math.sin(t * 11)) * 16 : 0; iLook = .5; }
    if (t > T(140) + .3) { iExpr = 'surprised'; iLook = -.5; }
    if (t > T(145)) { iExpr = 'laugh'; iSweat = .8; iBob = -Math.abs(Math.sin(t * 9)) * 10; }
    if (t > T(94)) put('sister', ip[0], 0, ip[1], { expr: iExpr, look: iLook, blink: bl(14), sweat: iSweat, bob: iBob, noArmR: t > T(125) + .4 && t < T(133) });
    // you: under the lamp with your phone; sneak up; become him; to the guard; point; run out with her; the car mirror; back
    let yp = YOU0, yExpr = 'worried', yLook = -.2, yProp, yBob = 0, yArmL, noR = false;
    if (t < T(60)) { yProp = t < T(53) ? 'phone' : undefined; yExpr = t > T(53) ? 'focused' : 'worried'; }
    if (t > T(60) && t < T(72)) { yp = YOU0; yExpr = 'focused'; yLook = -.6; }
    if (t > T(72)) { const k = ramp(t, T(72), T(74)); yp = [lerp(YOU0[0], YT[0], k), lerp(YOU0[1], YT[1], k)]; yBob = k > 0 && k < 1 ? -Math.abs(Math.sin(t * 10)) * 12 : 0; yExpr = 'focused'; yLook = -.5; }
    if (t > T(76)) { yExpr = 'smug'; yLook = -.3; }
    if (t > T(83)) { const k = ramp(t, T(83), T(87)); yp = [lerp(YT[0], YG[0], k), lerp(YT[1], YG[1], k)]; yBob = k > 0 && k < 1 ? -Math.abs(Math.sin(t * 9)) * 12 : 0; yLook = .5; yExpr = 'smug'; }
    if (t > T(98)) { yExpr = 'worried'; yLook = -.2; }
    if (t > T(110)) { yExpr = 'neutral'; yLook = .5; yBob = 0; }
    if (t > T(118) && t < T(125)) { yExpr = 'angry'; yLook = -.6; yArmL = [95, 5]; }
    if (t > T(125)) { const k1 = ramp(t, T(125), T(126) + .3), k2 = ramp(t, T(126) + .3, T(133)); yp = k2 > 0 ? [lerp(SIS[0], YE[0], k2), lerp(SIS[1] + .45, YE[1], k2)] : [lerp(YG[0], SIS[0], k1), lerp(YG[1], SIS[1] + .45, k1)];
      yBob = (k1 > 0 && k1 < 1) || (k2 > 0 && k2 < 1) ? -Math.abs(Math.sin(t * 11)) * 16 : 0; yExpr = 'focused'; yLook = .4; }
    if (t > T(134)) { yp = YE; yExpr = 'focused'; yLook = -.3; noR = t > T(136) - .2 && t < T(140) + .35; }
    if (t > T(140) + .3) { yExpr = t > T(150) ? 'laugh' : 'smile'; yLook = .5; }
    const c = me(yp[0], yp[1], { expr: yExpr, look: yLook, blink: bl(2), propR: yProp, armR: yProp ? [150, 150] : undefined, bob: yBob, armL: yArmL, noArmR: noR || (t > T(72) + .5 && t < T(76) + .3) });
    tapTo(c, sVis ? cast.scar.toWorld(-80, 380, .1) : V(0, 0, 0), T(73), T(76) + .3) || tapTo(c, CMIR.clone(), T(136), T(140) + .35);
    if (t > T(125) + .4 && t < T(133)) dyn.hold.set(1, c.toWorld(-110, 560, .05), { sag: .04 });
    // lights
    dyn.lampGlow.material.opacity = .55;
    if (t < T(60)) focusOn(YOU0[0], 1, YOU0[1], 1.8, 1.4);
    else if (t > T(98) && t < T(103)) focusOn(SIS[0], .8, SIS[1], 1.8, .8);
    else if (t > T(125)) focusOn(yp[0], 1, yp[1], 1.4, 2.4);
    else focusOn(yp[0], 1, yp[1], 1.6, 2.0);
    look.tint = [.94, .98, 1.1]; look.sat = 1.05; look.vignette = .45; look.lift = [.05, .05, .09];
    if (t > T(140)) { look.tint = [1.02, .98, 1.0]; look.bloom = 1.1; }
  }
  if (MK.fl > 0) look.flash = .2 * MK.fl;
  dyn.sw.sm.update(t);
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
function drawPhotoCard(g, Wd, H, s, a) {
  const w = 520 * s, h = 760 * s, x = Wd / 2 - w / 2, y = H * .2;
  g.save(); g.globalAlpha = a; g.fillStyle = '#16161e'; g.strokeStyle = '#120c20'; g.lineWidth = 8 * s; g.beginPath(); g.roundRect(x, y, w, h, 50 * s); g.fill(); g.stroke();
  const px = x + 26 * s, py = y + 90 * s, pw = w - 52 * s, ph = 470 * s;
  const gr = g.createLinearGradient(0, py, 0, py + ph); gr.addColorStop(0, '#0a1030'); gr.addColorStop(1, '#2a2a3a'); g.fillStyle = gr; g.fillRect(px, py, pw, ph);
  g.fillStyle = '#3a3a42'; g.fillRect(px, py + ph * .72, pw, ph * .28);
  // the van
  g.fillStyle = '#e8eaee'; g.fillRect(px + pw * .08, py + ph * .38, pw * .55, ph * .34); g.fillRect(px + pw * .6, py + ph * .48, pw * .18, ph * .24);
  g.fillStyle = '#1a1a1e'; for (const u of [.2, .66]) { g.beginPath(); g.arc(px + pw * u, py + ph * .73, pw * .055, 0, 6.29); g.fill(); }
  // the man with the scar
  const mx = px + pw * .84, my = py + ph * .42;
  g.fillStyle = '#2e2e36'; g.fillRect(mx - pw * .06, my + pw * .1, pw * .12, ph * .26);
  g.fillStyle = '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 4 * s; g.beginPath(); g.ellipse(mx, my, pw * .09, pw * .1, 0, 0, 6.29); g.fill(); g.stroke();
  g.fillStyle = '#1a1a1a'; g.beginPath(); g.ellipse(mx, my - pw * .06, pw * .09, pw * .045, 0, Math.PI, 0); g.fill();
  g.strokeStyle = '#c86a7a'; g.lineWidth = 5 * s; g.beginPath(); g.moveTo(mx - pw * .05, my - pw * .02); g.lineTo(mx - pw * .01, my + pw * .05); g.stroke();
  g.fillStyle = '#1a1a1a'; g.fillRect(mx - pw * .04, my + pw * .045, pw * .08, pw * .015);
  g.font = `900 ${34 * s}px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.fillText('SISTER ❤', Wd / 2, y + 60 * s);
  g.font = `700 ${30 * s}px Arial`; g.fillStyle = '#ff6a6a'; g.fillText('Last seen 9:14 PM', Wd / 2, py + ph + 70 * s);
  g.fillStyle = '#bbbbbb'; g.fillText('No reply…', Wd / 2, py + ph + 120 * s);
  g.restore();
}
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.35 - .35 * Math.min(1, k * 5), a: Math.min(1, k * 10, (1 - k) * 4) }; };
  if (t > .2 && t < T(11) - .1) { const a = Math.min(1, (t - .2) * 8, (T(11) - .1 - t) * 5), sc = 1 + .25 * Math.max(0, 1 - (t - .2) * 6);
    txt('WHAT IF YOU COULD', Wd * .5, H * .16, 72 * sc, '#ffffff', a); txt("STEAL ANYONE'S FACE?", Wd * .5, H * .225, 74 * sc, '#d8a8ff', a); }
  for (const [m] of MORPH) { const p = pop(m, .9); if (p) txt('BOOM!', Wd * .5, H * .35, 130 * p.sc, '#d8a8ff', p.a, -.08); }
  if (t > 1.05 && t < 2.6) txt('AAAH!', Wd * .74, H * .42, 80, '#ff6a8a', Math.min(1, (t - 1.05) * 8, (2.6 - t) * 5), .15);
  if (t > T(22) && t < T(25) - .1) txt('+ MUSTACHE', Wd * .5, H * .62, 70, '#ffd23a', Math.min(1, (t - T(22)) * 6, (T(25) - .1 - t) * 5), -.05);
  if (t > T(32) && t < T(41)) txt('11:48 PM', Wd * .5, H * .17, 80, '#ff6a6a', Math.min(1, (t - T(32)) * 5, (T(41) - t) * 5));
  if (t > T(41) - .1 && t < T(53)) drawPhotoCard(g, Wd, H, s, Math.min(1, (t - T(41) + .1) * 5, (T(53) - t) * 5));
  if (t > T(88) && t < T(94)) txt('"BOSS SAYS LET HER GO."', Wd * .5, H * .6, 60, '#ffffff', Math.min(1, (t - T(88)) * 6, (T(94) - t) * 5));
  if (t > T(110) && t < T(118)) { const a = Math.min(1, (t - T(110)) * 5, (T(118) - t) * 5);
    txt('WHICH ONE IS REAL?', Wd * .5, H * .17, 84, '#ffd23a', a); txt('Could YOU tell? Comment 👇', Wd * .5, H * .225, 48, '#ffffff', a); }
  if (t > T(120) && t < T(125)) txt('"HE\'S THE FAKE!"', Wd * .5, H * .6, 76, '#ff5050', Math.min(1, (t - T(120)) * 6, (T(125) - t) * 5), -.04);
  for (let k = 0; k < 4; k++) { const p = pop(T(125) + .2 + k * .7, .55); if (p) txt(['POW!', 'BAM!', 'POW!', 'BONK!'][k], Wd * (k % 2 ? .3 : .68), H * (.42 + (k % 2) * .06), 90 * p.sc, '#ffd23a', p.a, k % 2 ? -.2 : .2); }
  if (t > T(150) && t < T(155)) txt('"YOUR MUSTACHE WAS SO UGLY."', Wd * .5, H * .3, 52, '#ffe0a8', Math.min(1, (t - T(150)) * 6, (T(155) - t) * 5));
  // the face you're wearing (top right)
  { const k = face(t), name = { you: 'YOU', youW: 'LADY', youM: 'BUS MAN', youS: 'SCAR MAN' }[k], col = { you: '#5af0c0', youW: '#ff8ac0', youM: '#ffb040', youS: '#ff5050' }[k];
    const w = 330 * s, x0 = Wd * .95 - w, y0 = H * .045, p = MORPH.some(([m]) => t > m && t < m + .25) ? 1.15 : 1;
    g.save(); g.translate(x0 + w / 2, y0 + 46 * s); g.scale(p, p); g.fillStyle = 'rgba(18,12,32,.8)'; g.beginPath(); g.roundRect(-w / 2, -46 * s, w, 92 * s, 24 * s); g.fill();
    g.font = `900 ${30 * s}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('FACE:', -w / 2 + 20 * s, 2 * s);
    g.textAlign = 'right'; g.fillStyle = col; g.fillText(name, w / 2 - 20 * s, 2 * s); g.restore(); }
  drawBadge(g, Wd, H, 'WHAT IF #12');
  drawCta(g, t, T(103), Wd, H, 'Follow, you pick the next What If', { y: .27 });
  // the like button: at ~70 % (the escape) and on the spoken ask
  const like = (a0, a1, clk) => { if (t < a0 || t > a1) return;
    const k = Math.min(1, (t - a0) * 4, (a1 - t) * 5), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .26); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore();
    if (!clicked) { const cx = Wd * .5 + (1 - S(lin(t, a0, clk))) * 220 * s + 120 * s, cy = H * .26 + 60 * s; g.save(); g.globalAlpha = k; g.fillStyle = '#fff'; g.strokeStyle = '#120c20'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 70 * s); g.lineTo(cx + 18 * s, cy + 54 * s); g.lineTo(cx + 34 * s, cy + 84 * s); g.lineTo(cx + 46 * s, cy + 78 * s); g.lineTo(cx + 30 * s, cy + 48 * s); g.lineTo(cx + 52 * s, cy + 48 * s); g.closePath(); g.fill(); g.stroke(); g.restore(); } };
  like(T(128), T(134) - .2, T(128) + 1.0);
  like(T(155), T(163), T(160) + .25);
  const hiA = t > T(169) && t < T(173) ? 1 : t > T(180) && t < TE(180) + .2 ? 1 : 0, hiB = t > T(173) && t < T(179) ? 1 : t > T(182) && t < TE(182) + .2 ? 1 : 0;
  drawPoll(g, t, T(163) + .1, DUR + 1, Wd, H, 'NEXT WHAT IF? COMMENT A OR B', { a: 'FLY', b: 'ANIMALS', colors: ['#e05a3a', '#2a9ad8'], hi: [hiA, hiB], arrow: t > T(179), y: .2 });
}
