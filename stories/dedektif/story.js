// Dedektif ("What if you were a detective… and one of these four isn't human?", What If #5) — the user's own idea, a
// game Short: four suspects in a cold line-up room; ten seconds; the viewer comments the number. The answer comes in the
// next video: NUMBER 3. The clue: it is freezing, everyone's breath fogs in the air, except number 3's. Red herrings:
// 1 sweats, 2 never blinks (he blinks ONCE, in the wide shot at "Five seconds"), 4 smiles at you, 3 looks at the door.
// End: the lights go out; when they come back the line-up is empty; a whip around: one of them stands right behind
// you (a dark silhouette with short hair: it could be 2 or 3), red eyes. No hard cuts: glides and whips only.
// One set: the LINE-UP room (x 0): a height chart on the back wall, number plates, a swinging bulb (the key light, so
// the shadows sway on the chart), a door on the right wall, a dark one-way mirror and a red EXIT sign behind the camera.
import * as THREE from 'three';
import { painted, flat, rng, shade } from '/engine/src/paint.js';
import { D } from '/engine/src/vista.js';
import { Toon, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';
import { drawBadge, drawCta } from '/engine/src/engage.js';

export const NAME = 'dedektif';
export const FPS = 30;
export let DUR = 36;   // recomputed in setup() from the last word
export const CUES = [];

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const hash = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
let groups, T, TE;
const cast = {}, dyn = {};
const NOCAP = typeof location !== 'undefined' && /[?&]nocap=1/.test(location.search);

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tx(c, rep = [1, 1]) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
const box = (w, h, d, m, x, y, z, g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const cyl = (r0, r1, h, m, x, y, z, g, seg = 24) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); g.add(b); return b; };
function plane(w, h, m, x, y, z, g, ry = 0) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); return p; }
const glowM = (r, g, b) => new THREE.MeshBasicMaterial({ color: HDR(r, g, b) });
function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (/Box|Cylinder/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}

// ---------------------------------------------------------------- TEXTURES
// the height chart: pale blue-grey, a line every 2 inches, a thick one and a label every foot; 6.4 m x 3 m
const FT = .3048;
function chartTex() {
  const [c, g] = cv(2048, 960), px = 960 / 3, R = rng(5);
  g.fillStyle = '#56636f'; g.fillRect(0, 0, 2048, 960);
  for (let k = 0; k < 90; k++) { g.globalAlpha = .08; g.fillStyle = R() < .5 ? '#3a4652' : '#7a8894'; g.beginPath(); g.ellipse(R() * 2048, R() * 960, 40 + R() * 160, 20 + R() * 80, 0, 0, 6.29); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 1; i <= 54; i++) {
    const y = 960 - i * FT / 6 * px, foot = i % 6 === 0, half = i % 3 === 0;
    g.fillStyle = foot ? '#e4eaee' : half ? '#aab6c0' : '#84929e'; g.fillRect(0, y - (foot ? 3 : 1), 2048, foot ? 6 : half ? 3 : 2);
    if (foot) { g.font = '900 46px "Arial Black", sans-serif'; g.textBaseline = 'bottom'; for (const x of [18, 1960]) g.fillText(`${i / 6}'`, x, y - 8); }
    else if (half) { g.font = '700 26px Arial, sans-serif'; g.textBaseline = 'bottom'; for (const x of [22, 1970]) g.fillText(`${Math.floor(i / 6)}'6"`, x, y - 6); }
  }
  // a few dirty hand marks and scuffs at shoulder height
  for (let k = 0; k < 26; k++) { g.globalAlpha = .1 + R() * .1; g.fillStyle = '#4a4a50'; g.beginPath(); g.ellipse(200 + R() * 1650, 960 - (1.1 + R() * .5) * px, 6 + R() * 18, 3 + R() * 8, R() * 3, 0, 6.29); g.fill(); }
  g.globalAlpha = 1;
  return tx(c);
}
function concreteTex(base = '#6e7a78', seed = 7, rep = [1, 1]) {
  const [c, g] = cv(512, 512), R = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 160; k++) { g.globalAlpha = .08; g.fillStyle = shade(base, .8 + R() * .4); g.beginPath(); g.ellipse(R() * 512, R() * 512, 10 + R() * 60, 6 + R() * 40, R() * 3, 0, 6.29); g.fill(); }
  g.globalAlpha = .18; g.fillStyle = shade(base, .7); for (let k = 0; k < 6; k++) { const x = R() * 512; g.fillRect(x, 0, 2 + R() * 4, 512); }   // water streaks
  g.globalAlpha = 1; return tx(c, rep);
}
// the floor: dark concrete, a yellow tape line in front of the row, the numbers 1-4 painted at their feet
function floorTex() {
  const [c, g] = cv(1024, 1024), R = rng(9), m = 1024 / 6.4;
  g.fillStyle = '#4a5052'; g.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 220; k++) { g.globalAlpha = .07; g.fillStyle = R() < .5 ? '#2e3436' : '#68706e'; g.beginPath(); g.ellipse(R() * 1024, R() * 1024, 10 + R() * 70, 6 + R() * 40, R() * 3, 0, 6.29); g.fill(); }
  g.globalAlpha = 1;
  const Z = z => (z + 2.75) * m, X = x => (x + 3.2) * m;          // world -> canvas (the plane spans x -3.2..3.2, z -2.75..3.65)
  g.fillStyle = '#d8b030'; g.fillRect(X(-2.6), Z(-1.62), X(2.6) - X(-2.6), 9);
  g.font = '900 64px "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  SX.forEach((x, i) => { g.fillStyle = 'rgba(232,232,220,.8)'; g.fillText(String(i + 1), X(x), Z(-1.85)); });
  return tx(c);
}
function plateTex(n) {
  const [c, g] = cv(256, 256);
  g.fillStyle = '#16181c'; g.beginPath(); g.roundRect(8, 8, 240, 240, 26); g.fill();
  g.strokeStyle = '#d8dce4'; g.lineWidth = 8; g.stroke();
  g.fillStyle = '#f2f2ea'; g.font = '900 190px "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 128, 140);
  return tx(c);
}
function badgeTex() {
  const [c, g] = cv(512, 512);
  g.translate(256, 256);
  const shield = () => { g.beginPath(); g.moveTo(0, -210); g.quadraticCurveTo(120, -200, 180, -150); g.quadraticCurveTo(200, 40, 0, 220); g.quadraticCurveTo(-200, 40, -180, -150); g.quadraticCurveTo(-120, -200, 0, -210); g.closePath(); };
  shield(); g.fillStyle = '#d8a83a'; g.fill(); g.lineWidth = 16; g.strokeStyle = '#6a4a1a'; g.stroke();
  g.save(); g.scale(.78, .78); shield(); g.lineWidth = 10; g.strokeStyle = '#f4d47a'; g.stroke(); g.restore();
  g.fillStyle = '#2a3a6a'; g.beginPath(); g.ellipse(0, -10, 92, 92, 0, 0, 6.29); g.fill(); g.lineWidth = 8; g.strokeStyle = '#f4d47a'; g.stroke();
  g.fillStyle = '#f4d47a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 30 : 70; g.lineTo(Math.cos(a) * r, -10 + Math.sin(a) * r); } g.closePath(); g.fill();
  g.font = '900 40px "Arial Black", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#5a3a10'; g.fillText('POLICE', 0, -128); g.font = '900 30px "Arial Black", sans-serif'; g.fillText('DETECTIVE', 0, 128); g.fillText('4117', 0, 166);
  const t = tx(c); return t;
}
function stainTex() {
  const [c, g] = cv(256, 256), R = rng(3);
  for (let k = 0; k < 18; k++) { g.fillStyle = `rgba(30,18,20,${.05 + R() * .08})`; g.beginPath(); g.ellipse(128 + (R() - .5) * 120, 128 + (R() - .5) * 120, 20 + R() * 60, 12 + R() * 40, R() * 3, 0, 6.29); g.fill(); }
  return tx(c);
}

// ---------------------------------------------------------------- THE ROOM
const SX = [-1.65, -.55, .55, 1.65], SZ = -2.2, BZ = -2.75, FZ = 3.65, WX = 3.2;
const HGT = [1.7, 1.76, 1.8, 1.72];
const HY = i => HGT[i] * .86;                  // head centre (approx., for the camera keys)
const BADGE = V(.08, .006, -1.15), FIG = V(.02, 0, 2.55), DOOR = V(WX, 0, -.55), EXIT = V(-1.3, 2.45, FZ - .06);
const BULB_TOP = V(0, 3.0, .2), CORD = .72;
function buildRoom(scene) {
  const g = new THREE.Group(); scene.add(g);
  const fl = plane(6.4, 6.4, painted(floorTex()), 0, 0, (BZ + FZ) / 2, g); fl.rotation.x = -Math.PI / 2; fl.userData.noShadow = true;
  plane(6.4, 3, painted(chartTex()), 0, 1.5, BZ, g);
  const side = painted(concreteTex('#6a7674', 7, [2, 1]));
  plane(6.4, 3, side, -WX, 1.5, (BZ + FZ) / 2, g, Math.PI / 2);
  plane(6.4, 3, side, WX, 1.5, (BZ + FZ) / 2, g, -Math.PI / 2);
  plane(6.4, 3, painted(concreteTex('#5e6a6a', 8, [2, 1])), 0, 1.5, FZ, g, Math.PI);
  const ceil = plane(6.4, 6.4, flat('#3a4042'), 0, 3, (BZ + FZ) / 2, g); ceil.rotation.x = Math.PI / 2;
  // number plates over the heads
  SX.forEach((x, i) => { const p = plane(.34, .34, new THREE.MeshLambertMaterial({ map: plateTex(i + 1) }), x, 2.36, BZ + .015, g); p.userData.noShadow = true; });
  // the badge on the floor, a dark stain around it
  const st = plane(1.1, 1.1, new THREE.MeshBasicMaterial({ map: stainTex(), transparent: true, depthWrite: false }), BADGE.x, .003, BADGE.z, g); st.rotation.x = -Math.PI / 2;
  dyn.badge = plane(.2, .2, new THREE.MeshLambertMaterial({ map: badgeTex(), transparent: true, alphaTest: .4 }), BADGE.x, BADGE.y, BADGE.z, g);
  dyn.badge.rotation.set(-Math.PI / 2, 0, .5); dyn.badge.userData.noShadow = true;
  // the door on the right wall: a steel slab, a small wire-glass window lit from the corridor
  const dg = new THREE.Group(); dg.position.set(WX - .03, 0, DOOR.z); dg.rotation.y = -Math.PI / 2; g.add(dg);
  box(1.0, 2.1, .05, flat('#4a5a58'), 0, 1.05, 0, dg);
  for (const [w, h, x, y] of [[1.14, .07, 0, 2.13], [.07, 2.14, -.54, 1.07], [.07, 2.14, .54, 1.07]]) box(w, h, .08, flat('#2e3436'), x, y, 0, dg);
  const win = plane(.26, .34, glowM(1.3, 1.25, 1.05), 0, 1.62, .03, dg); win.userData.noShadow = true;
  const wire = plane(.26, .34, (() => { const [c, q] = cv(128, 168); q.strokeStyle = 'rgba(40,40,40,.8)'; q.lineWidth = 2; for (let k = -168; k < 168; k += 18) { q.beginPath(); q.moveTo(k, 0); q.lineTo(k + 168, 168); q.stroke(); q.beginPath(); q.moveTo(k + 168, 0); q.lineTo(k, 168); q.stroke(); } return new THREE.MeshBasicMaterial({ map: tx(c), transparent: true }); })(), 0, 1.62, .035, dg);
  wire.userData.noShadow = true;
  cyl(.03, .03, .16, flat('#c8ccd0'), .38, 1.0, .06, dg).rotation.x = Math.PI / 2;
  // the front wall (behind the camera): the dark one-way mirror and a red EXIT sign over a doorway
  const mir = plane(3.0, 1.3, new THREE.MeshLambertMaterial({ color: '#1a2026' }), .6, 1.55, FZ - .02, g, Math.PI); mir.userData.noShadow = true;
  box(3.1, .07, .06, flat('#3a4044'), .6, .87, FZ - .03, g); box(3.1, .07, .06, flat('#3a4044'), .6, 2.23, FZ - .03, g);
  plane(.9, 2.05, glowM(.06, .02, .02), EXIT.x, 1.03, FZ - .02, g, Math.PI).userData.noShadow = true;       // the dark doorway
  box(.42, .16, .06, glowM(2.2, .25, .2), EXIT.x, EXIT.y, EXIT.z, g).userData.noShadow = true;
  // the bulb on its cord, a tin shade
  dyn.pend = new THREE.Group(); dyn.pend.position.copy(BULB_TOP); g.add(dyn.pend);
  cyl(.005, .005, CORD, flat('#1a1a1a'), 0, -CORD / 2, 0, dyn.pend, 4);
  const sh = new THREE.Mesh(new THREE.ConeGeometry(.2, .14, 24, 1, true), flat('#2e3a36', { side: THREE.DoubleSide })); sh.position.set(0, -CORD + .02, 0); dyn.pend.add(sh); sh.userData.noShadow = true;
  dyn.bulbM = glowM(2.2, 2.1, 1.8);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 12), dyn.bulbM); bulb.position.set(0, -CORD - .03, 0); dyn.pend.add(bulb); bulb.userData.noShadow = true;
  // a radiator-less, empty room: a bench by the left wall
  box(1.6, .06, .4, flat('#5a5048'), -WX + .25, .45, 1.2, g); for (const z of [.55, 1.85]) box(.06, .45, .36, flat('#2e2a28'), -WX + .25, .225, z, g);
  shadows(g);
  // LIGHTS: the swinging bulb is the key (a spot down onto the row), a cold fill, the corridor through the door, the EXIT
  dyn.key = new THREE.SpotLight('#eef2ff', 4.2, 0, 1.15, .55, 0);
  dyn.key.castShadow = true; dyn.key.shadow.mapSize.set(2048, 2048); dyn.key.shadow.camera.near = .3; dyn.key.shadow.camera.far = 14; dyn.key.shadow.bias = -.0006; dyn.key.shadow.normalBias = .03; dyn.key.shadow.radius = 3;
  scene.add(dyn.key, dyn.key.target); dyn.key.target.position.set(0, .9, SZ);
  dyn.hemi = new THREE.HemisphereLight('#b8c8e8', '#2a2e36', .9); scene.add(dyn.hemi);
  dyn.fill = new THREE.PointLight('#c8d8ff', 1.2, 9, 1.3); dyn.fill.position.set(0, 2.2, 2.6); scene.add(dyn.fill);
  dyn.doorL = new THREE.PointLight('#fff0d0', .9, 3, 1.6); dyn.doorL.position.set(WX - .4, 1.7, DOOR.z); scene.add(dyn.doorL);
  dyn.exitL = new THREE.PointLight('#ff3030', 1.4, 4.5, 1.4); dyn.exitL.position.set(EXIT.x, 2.2, FZ - .5); scene.add(dyn.exitL);
  dyn.bulbGlow = glow(scene, [0, 0, 0], '#e8f0ff', .7, .8);
  dyn.exitGlow = glow(scene, [EXIT.x, EXIT.y, EXIT.z - .05], '#ff3a2a', .8, .7);
  dyn.winGlow = glow(scene, [WX - .06, 1.62, DOOR.z], '#fff2d8', .5, .45);
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  s1: { hat: null, cloth: '#d0743a', clothDark: '#9a4a22', height: HGT[0], bodyW: 214, headW: 290 },                         // bald, heavy, sweating
  s2: { hat: 'hair', hairColor: '#18161e', cloth: '#4a6aa8', clothDark: '#2e4878', height: HGT[1] },                         // never blinks
  s3: { hat: 'hair', hairColor: '#8a8a94', cloth: '#5a7a52', clothDark: '#3a5434', height: HGT[2], glasses: true },         // looks at the door (no breath)
  s4: { hat: 'hood', hatBack: true, hatColor: '#b8323a', cloth: '#b8323a', clothDark: '#7a1e26', height: HGT[3] },           // smiles at you
  fig: { hat: 'hair', hairColor: '#08080c', cloth: '#121016', clothDark: '#060508', height: 1.78, shade: '#2a2636' },      // behind you
};
const SUS = ['s1', 's2', 's3', 's4'];
const EYE_DX = 28, EYE_Y = 196;                // the figure's eyes in design px (for the glows)

// ---------------------------------------------------------------- WORDS (index into voice/words.json)
// 5 detective 10 four 12 human 13 The 15 detective 23 badge 24 Only 26 badge 27 You 29 ten 31 It's 32 freezing 36 look
// 38 Number(1) 41 sweating 42 In 44 cold 45 Number(2) 48 blinked 50 Or 52 he 53 Number(3) 59 door 60 Waiting 62 someone
// 63 Number(4) 66 smiling 67 At 68 you 69 Five 71 Something 76 breathe 77 Three 78 Two 79 The 80 lights 82 out 83 When
// 86 back 87 one 93 behind 94 you 95 Which 96 number 97 Comment 99 Subscribe 102 answer 108 video
const BLINK2 = () => T(70) + .35;            // number 2's only blink (the wide shot at "Five seconds")
function lightLevel(t, fi) {                  // 0..1: the room's lights (on at the start, flicker in the countdown, out, back)
  if (t < .42) return t < .08 ? 0 : hash(fi, 1) > .45 ? 1 : .08;
  if (t > T(82) + .03 && t < T(86) - .32) return 0;
  if (t >= T(86) - .32 && t < T(86) + .12) return hash(fi, 2) > .5 ? 1 : .05;
  if (t > T(69) && t < T(82)) return hash(fi, 3) > .88 ? .25 : 1;
  return 1;
}
const dark = t => t > T(82) + .03 && t < T(86) + .12;
const empty = t => t > T(86) - .35;          // the row is gone once the lights come back

// ---------------------------------------------------------------- CAMERA (whips and glides only)
function cameraPath() {
  const face = (i, d = 1.75, fov = 46, dx = 0, dy = 0) => ({ pos: [SX[i] + dx, HY(i) + dy, SZ + d], look: [SX[i], HY(i) - .04 + dy * .5, SZ], fov });
  const keys = [
    // the lights snap on: the whole line-up, pushing in
    { t: 0, pos: [0, 1.62, 3.4], look: [0, 1.3, SZ - .3], fov: 70, creep: .3, drift: .02 },
    { t: T(6) + .1, dur: 1.6, pos: [0, 1.5, 2.6], look: [0, 1.3, SZ - .3], fov: 66, creep: .3, drift: .02 },
    // the last detective: down to his badge on the floor
    { t: T(13) + .15, dur: .9, pos: [BADGE.x + .45, .95, BADGE.z + 1.1], look: [BADGE.x, 0, BADGE.z], fov: 46, creep: .3, drift: .01 },
    { t: T(24) + .1, dur: .8, pos: [BADGE.x + .14, .5, BADGE.z + .42], look: [BADGE.x, 0, BADGE.z - .02], fov: 40, creep: .35, drift: .004 },
    // ten seconds: whip up to the row
    { t: T(27) + .05, dur: .32, move: 'whip', pos: [0, 1.6, 2.3], look: [0, 1.4, SZ - .3], fov: 54, creep: .3, drift: .02 },
    // freezing: low along the row from the right, the breath in the cold air
    { t: T(31) + .1, dur: .9, pos: [2.5, 1.42, .15], look: [-1.2, 1.36, SZ - .1], fov: 44, creep: .3, drift: .015 },
    { t: T(35) + .1, dur: 1.0, pos: [2.1, 1.44, -.45], look: [-1.4, 1.36, SZ - .1], fov: 42, creep: .3, drift: .01 },
    // one by one
    { t: T(38) + .05, dur: .32, move: 'whip', ...face(0, 1.75, 46, .25), creep: .3, drift: .01 },
    { t: T(42) + .1, dur: .7, ...face(0, 1.3, 40, .12), creep: .35, drift: .006 },
    { t: T(45) + .05, dur: .5, ...face(1, 1.75, 46, .2), creep: .3, drift: .01 },
    { t: T(50) + .1, dur: .7, ...face(1, 1.05, 34, .05, .04), creep: .4, drift: .004 },
    { t: T(53) + .05, dur: .5, ...face(2, 1.75, 46, -.2), creep: .3, drift: .01 },
    { t: T(59) + .05, dur: .3, move: 'whip', pos: [1.7, 1.55, .85], look: [WX, 1.4, DOOR.z - .1], fov: 44, creep: .3, drift: .01 },
    { t: T(60) + .2, dur: .45, move: 'whip', ...face(2, 1.4, 42, -.12), creep: .35, drift: .006 },
    { t: T(63) + .05, dur: .5, ...face(3, 1.75, 46, -.25), creep: .3, drift: .01 },
    { t: T(67) + .05, dur: .5, ...face(3, 1.1, 36, -.08, -.04), creep: .4, drift: .004 },
    // five seconds: the whole row again; then a slow pass along the mouths (who doesn't breathe?)
    { t: T(69) + .05, dur: .32, move: 'whip', pos: [0, 1.55, 2.0], look: [0, 1.38, SZ - .3], fov: 54, creep: .3, drift: .02 },
    { t: T(71) + .2, dur: .7, pos: [-2.2, 1.42, -.25], look: [-1.55, 1.38, SZ], fov: 46, creep: .2, drift: .004 },
    { t: T(77) - .3, dur: 1.4, pos: [2.2, 1.42, -.25], look: [1.55, 1.38, SZ], fov: 46, creep: .2, drift: .004 },
    // three, two
    { t: T(77) + .05, dur: .3, move: 'whip', pos: [0, 1.5, 1.4], look: [0, 1.38, SZ - .3], fov: 52, creep: .3, drift: .02 },
    { t: T(78) + .05, dur: .3, move: 'whip', pos: [0, 1.48, .6], look: [0, 1.38, SZ - .3], fov: 50, creep: .35, drift: .01 },
    // dark; the lights come back on an empty row; then a whip around: behind you
    { t: T(86), dur: .6, pos: [0, 1.56, 1.9], look: [0, 1.3, SZ - .3], fov: 54, creep: .3, drift: .01 },
    { t: T(92), dur: 1.3, pos: [0, 1.52, 1.25], look: [0, 1.3, SZ - .3], fov: 50, creep: .3, drift: .01 },
    { t: T(93) + .05, dur: .25, move: 'whip', pos: [0, 1.52, 1.1], look: [3.0, 1.42, 1.1], fov: 50, creep: .2, drift: 0 },
    { t: T(93) + .3, dur: .22, move: 'whip', pos: [.05, 1.52, 1.0], look: [FIG.x, 1.47, FIG.z], fov: 46, creep: .3, drift: .004 },
    { t: TE(108) + 1.55, dur: TE(108) + 1.55 - T(93) - .5, pos: [.04, 1.52, 1.35], look: [FIG.x, 1.49, FIG.z], fov: 40, creep: .2, drift: .002 },
  ];
  for (let i = 1; i < keys.length; i++) {
    if (keys[i].t <= keys[i - 1].t) throw new Error('camera keys out of order at ' + i);
    if (keys[i].t - (keys[i].dur || 0) < keys[i - 1].t - 1e-6) throw new Error('camera key ' + i + ' starts before key ' + (i - 1) + ' ends');
  }
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(.1, .5); cp.kick(T(12) + .2, .5); cp.kick(T(26) + .05, .5); cp.kick(T(41) + .1, .3); cp.kick(T(68) + .05, .5);
  cp.kick(T(77) + .05, .4); cp.kick(T(78) + .05, .5); cp.kick(T(86) - .05, .6); cp.kick(T(93) + .32, .9);
  return cp;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  groups = groupWords(ctx.words);
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#0c0e12');
  buildRoom(scene);
  for (const k of [...SUS, 'fig']) cast[k] = new Toon(LOOK[k], scene);
  // breath: a soft white puff from each mouth every few seconds; NOT from number 3
  dyn.mouth = SUS.map(() => V());
  dyn.breath = new Smoke(scene, { color: '#eef4ff', maxPoints: 400, H: ctx.H, near: .35 });
  [0, 1, 3].forEach((i, j) => {
    const P = 2.3 + j * .37, ph = j * .31;
    dyn.breath.wisps.push({ n: 44, size: .16, alpha: .95, speed: .9, seed: j,
      on: () => dyn.breathOn,
      fade: t => Math.max(0, Math.sin(2 * Math.PI * (t / P + ph))) ** 1.5,
      path: (u, t, k) => { const m = dyn.mouth[i], c = dyn.camXZ;
        const dx = c.x - m.x, dz = c.z - m.z, n = Math.hypot(dx, dz) || 1;
        const sd = j === 1 ? -1 : 1, sx = dz / n * sd, sz = -dx / n * sd;      // out to the side (screen right/left), a little forward, rising
        const r = .015 + u * .07, d = .05 + u * .3;
        return [m.x + sx * d + dx / n * u * .08 + Math.sin(k * 2.1) * r, m.y - .02 + u * .16 + Math.cos(k * 1.7) * r * .6, m.z + sz * d + dz / n * u * .08 + Math.cos(k * 2.9) * r]; } });
  });
  dyn.camXZ = V();
  dyn.eyes = [0, 1].map(() => glow(scene, [0, -5, 0], '#ff2a1a', .1, .9));
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['hook', 0], ['badge', T(13)], ['timer', T(27)], ['one', T(38)], ['two', T(45)], ['three', T(53)], ['four', T(63)],
    ['five', T(69)], ['dark', T(79)], ['behind', T(86)], ['end', T(95)]]) cue(t, 'section', { name: n });
  cue(.06, 'fluor', { dur: .45 }); cue(.1, 'boom', { g: .6 });
  cue(0, 'hum', { dur: T(82) + .05, g: .35 }); cue(T(86) - .3, 'fluor', { dur: .5 }); cue(T(86) + .1, 'hum', { dur: DUR - T(86), g: .3 });
  for (const i of [27, 38, 59, 60, 69, 77, 78]) cue(T(i) - .12, 'whoosh');
  cue(T(93) + .02, 'whoosh', { g: 1.2 });
  cue(T(12) + .2, 'boom', { g: .5 }); cue(T(24), 'rise', { dur: .7, g: .4 }); cue(T(26) + .05, 'boom', { g: .6 });
  cue(T(31) + .1, 'wind', { dur: 3.2, g: .4 });
  cue(T(59) + .05, 'creak', { dur: .9, g: .5 });
  cue(T(67) + .05, 'sting', { g: .5 }); cue(T(68) + .05, 'boom', { g: .5 });
  for (const [t, n] of ticks()) cue(t, 'tick', { g: n <= 3 ? 1.2 : .8 });
  cue(T(69), 'heart', { dur: T(82) - T(69) });
  cue(T(82) + .03, 'thud', { g: .9 }); cue(T(82) + .05, 'boom', { g: .7 });
  cue(T(86) + .05, 'rise', { dur: T(93) - T(86) + .25, g: .6 });
  cue(T(93) + .32, 'boom', { g: 1.1 }); cue(T(93) + .3, 'sting', { g: .9 });
  cue(T(99) + .7, 'click', { g: .8 });
}
// the countdown: 10 on "ten", 5 on "Five", 3 and 2 on the words, 1 just before the lights go, 0 when they go
function ticks() {
  const r = [[T(29), 10]], a = T(29), b = T(69);
  for (let k = 1; k <= 4; k++) r.push([a + (b - a) * k / 5, 10 - k]);
  r.push([T(69), 5], [(T(69) + T(77)) / 2 + .4, 4], [T(77), 3], [T(78), 2], [T(78) + .75, 1], [T(82) + .03, 0]);
  return r;
}
function countAt(t) { let n = null, t0 = 0; for (const [a, k] of ticks()) if (t >= a) { n = k; t0 = a; } return [n, t0]; }

// ---------------------------------------------------------------- PER FRAME
const GRADE = [.93, .98, 1.08];
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const fi = Math.floor(t * FPS);
  const lv = lightLevel(t, fi), on = lv > .5;
  dyn.camXZ.copy(cam.position);
  // the bulb swings; the key light hangs from it, so the shadows on the height chart sway
  const sw = .16 * Math.sin(t * 1.55) + .03 * Math.sin(t * 3.7);
  dyn.pend.rotation.z = sw;
  const bp = V(BULB_TOP.x + Math.sin(sw) * (CORD + .03), BULB_TOP.y - Math.cos(sw) * (CORD + .03), BULB_TOP.z);
  dyn.key.position.copy(bp).add(V(0, -.04, 0)); dyn.key.intensity = 4.2 * lv;
  dyn.bulbGlow.position.copy(bp); dyn.bulbGlow.visible = lv > .1; dyn.bulbM.color.copy(lv > .1 ? HDR(2.2, 2.1, 1.8) : HDR(.08, .08, .08));
  dyn.hemi.intensity = .9 * lv + .03; dyn.fill.intensity = 1.2 * lv; dyn.doorL.intensity = .9 * lv;
  dyn.winGlow.visible = lv > .1;
  dyn.exitL.intensity = dark(t) ? 2.2 : 1.4;
  // the suspects
  const tint = [1, 1, 1].map((v, i) => v / GRADE[i]);
  const A = i => T(i) - 2 / FPS;
  dyn.breathOn = on && !empty(t);
  SUS.forEach((k, i) => {
    const c = cast[k];
    if (empty(t)) { c.hide(); return; }
    c.show(); c.place(SX[i], 0, SZ, cam, tint);
    const lit = SX[i] < bp.x ? 1 : -1;
    const base = { lit, shade: '#c8cce4', rim: { color: '#dfe8ff', a: .25 }, armL: [6, 4], armR: [6, 4] };
    let p;
    if (i === 0) p = { ...base, expr: 'worried', sweat: 1, brow: .6, look: -.1, gazeX: .1, blink: blinkAt(t, 1, [A(42)], FPS), mouth: t > A(42) && t < T(44) ? .25 : 0 };
    else if (i === 1) { const b = t - BLINK2(); p = { ...base, expr: 'focused', lid: .05, look: .05, blink: b > 0 && b < 4 / FPS ? (b < 1 / FPS || b > 3 / FPS ? .5 : 1) : 0 }; }
    else if (i === 2) {                     // looks at the door most of the time, back to the front now and then
      const door = t < T(5) || (t > T(53) - .2 && t < T(63)) || Math.sin(t * .9) > -.4;
      p = { ...base, expr: 'neutral', look: door ? .75 : .1, gazeX: door ? 1 : .2, lookY: .05, blink: blinkAt(t, 3, [], FPS) };
    } else p = { ...base, expr: t > A(66) ? 'grin' : 'smug', look: -.08, gazeX: -.1, blink: blinkAt(t, 4, [A(67)], FPS) };
    c.draw(p); c.castFrom(bp);
    dyn.mouth[i].copy(c.toWorld(0, 262, .05));
  });
  // the one behind you: in the dark, rimmed by the red EXIT light, red eyes
  if (t > T(86) - .35) {
    const f = cast.fig; f.show(); f.place(FIG.x, 0, FIG.z, cam, [.16, .12, .15]);
    const k = Math.min(1, (t - T(93) - .3) / .5);
    f.draw({ expr: 'stare', red: Math.max(0, k), look: 0, lit: -1, shade: '#1a1622', rim: { color: '#ff5040', a: .9, w: 18 }, armL: [6, 4], armR: [6, 4], blink: 0 });
    f.castFrom(V(EXIT.x, 2, FZ));
    dyn.eyes.forEach((e, j) => { e.visible = k > 0; e.position.copy(f.toWorld((j ? 1 : -1) * EYE_DX, EYE_Y, .03)); e.material.opacity = .9 * Math.max(0, k) * (.85 + .15 * Math.sin(t * 9 + j)); });
  } else { cast.fig.hide(); dyn.eyes.forEach(e => e.visible = false); }
  dyn.breath.update(t);
  const look = { focus: 3, coc: 0, range: 6, sat: .86, lift: [.05, .06, .09], bloom: .85, vignette: .46, tint: GRADE, contrast: 1.08 };
  if (t > T(13) && t < T(27)) Object.assign(look, { focus: cam.position.distanceTo(BADGE), coc: 4, range: .5 });
  if (dark(t) && lv < .1) Object.assign(look, { tint: [.5, .32, .34], vignette: .7, bloom: 1.1 });
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (t >= T(93) + .3 && t < T(93) + .3 + 2 / FPS) ? .22 : 0;
  look.captions = false;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
// the series badge, the countdown, frost creeping in from the corners, the CTA, the 1-2-3-4 panel, SUBSCRIBE
function frost(g, Wd, H, a) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  for (const [x, y] of [[0, 0], [Wd, 0], [0, H], [Wd, H]]) {
    const r = Wd * .62, gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(230,244,255,.85)'); gr.addColorStop(.35, 'rgba(210,232,255,.35)'); gr.addColorStop(1, 'rgba(210,232,255,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const R = rng(17); g.strokeStyle = 'rgba(245,250,255,.55)'; g.lineWidth = 2 * Wd / 1080;
  for (let k = 0; k < 70; k++) {
    const cx = R() < .5 ? 0 : Wd, cy = R() < .5 ? 0 : H, ang = R() * Math.PI / 2, d = R() * Wd * .32;
    const x = cx + (cx ? -1 : 1) * Math.cos(ang) * d, y = cy + (cy ? -1 : 1) * Math.sin(ang) * d, L = 14 + R() * 30;
    for (let j = 0; j < 3; j++) { const b = j * Math.PI / 3 + R(); g.beginPath(); g.moveTo(x - Math.cos(b) * L, y - Math.sin(b) * L); g.lineTo(x + Math.cos(b) * L, y + Math.sin(b) * L); g.stroke(); }
  }
  g.restore();
}
function timer(g, t, Wd, H, s) {
  const [n, t0] = countAt(t);
  if (n === null || t > T(86) + .1) return;
  const pop = 1 + .22 * Math.max(0, 1 - (t - t0) / .22), low = n <= 3;
  const off = n === 0 && Math.floor(t * 6) % 2;
  if (off) return;
  const bw = 300 * s * pop, bh = 118 * s * pop, x = Wd / 2 - bw / 2, y = H * .125 - bh / 2;
  g.save();
  g.fillStyle = 'rgba(8,6,12,.78)'; g.beginPath(); g.roundRect(x, y, bw, bh, 24 * s); g.fill();
  g.lineWidth = 6 * s; g.strokeStyle = low ? '#ff3a3a' : '#ffd23a'; g.stroke();
  g.font = `900 ${84 * s * pop}px "Courier New", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = low ? '#ff4a4a' : '#ffffff'; g.shadowColor = low ? '#ff2020' : 'rgba(0,0,0,0)'; g.shadowBlur = 18 * s;
  g.fillText(`0:${String(n).padStart(2, '0')}`, Wd / 2, y + bh / 2 + 4 * s);
  g.restore();
}
function whoPanel(g, t, t0, Wd, H, s) {
  if (t < t0) return;
  const k = Math.min(1, (t - t0) / .3), y = H * .2;
  g.save(); g.globalAlpha = k;
  g.font = `900 ${62 * s}px "Segoe UI Black", "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 12 * s; g.strokeStyle = 'rgba(10,6,12,.9)'; g.strokeText('WHO IS IT?', Wd / 2, y); g.fillStyle = '#ffffff'; g.fillText('WHO IS IT?', Wd / 2, y);
  for (let i = 0; i < 4; i++) {
    const kk = Math.max(0, Math.min(1, (t - t0 - .12 * i) / .25)), pop = kk < 1 ? kk * (1 + .3 * Math.sin(kk * Math.PI)) : 1 + .05 * Math.sin((t - t0) * 5 + i);
    const cx = Wd / 2 + (i - 1.5) * 190 * s, cy = y + 140 * s, r = 66 * s * pop;
    if (kk <= 0) continue;
    g.fillStyle = 'rgba(10,6,12,.5)'; g.beginPath(); g.arc(cx + 5 * s, cy + 7 * s, r, 0, 6.29); g.fill();
    g.fillStyle = '#16181c'; g.beginPath(); g.arc(cx, cy, r, 0, 6.29); g.fill(); g.lineWidth = 7 * s; g.strokeStyle = '#ffd23a'; g.stroke();
    g.fillStyle = '#ffffff'; g.font = `900 ${80 * s * pop}px "Arial Black", sans-serif`; g.fillText(String(i + 1), cx, cy + 5 * s);
  }
  const c = Math.max(0, Math.min(1, (t - T(97)) / .3));
  if (c > 0) { g.globalAlpha = k * c; g.strokeStyle = 'rgba(10,6,12,.9)'; g.lineJoin = 'round'; g.font = `900 ${46 * s}px "Segoe UI Black", "Arial Black", sans-serif`; g.fillStyle = '#ffd23a'; g.lineWidth = 10 * s; g.strokeText('COMMENT THE NUMBER', Wd / 2, y + 262 * s); g.fillText('COMMENT THE NUMBER', Wd / 2, y + 262 * s); }
  g.restore();
}
function subscribe(g, t, t0, Wd, H, s) {
  if (t < t0) return;
  const k = Math.min(1, (t - t0) / .35), tap = t0 + .75, done = t > tap + .08;
  const pop = k < 1 ? 1 + .25 * Math.sin(k * Math.PI) : 1 + .04 * Math.sin((t - t0) * 6) - (Math.abs(t - tap) < .1 ? .08 : 0);
  const bw = 470 * s * pop, bh = 108 * s * pop, x = Wd / 2 - bw / 2, y = H * .82 - bh / 2;
  g.save(); g.globalAlpha = Math.min(1, k * 1.5);
  g.fillStyle = 'rgba(20,10,20,.45)'; g.beginPath(); g.roundRect(x + 6 * s, y + 8 * s, bw, bh, 22 * s); g.fill();
  g.fillStyle = done ? '#5a5a66' : '#e8283a'; g.beginPath(); g.roundRect(x, y, bw, bh, 22 * s); g.fill();
  g.strokeStyle = '#2a1a2c'; g.lineWidth = 6 * s; g.stroke();
  g.fillStyle = '#ffffff'; g.font = `900 ${50 * s * pop}px "Segoe UI Black", "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(done ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', Wd / 2, y + bh / 2 + 2 * s);
  // a hand cursor slides in and taps
  const m = Math.min(1, Math.max(0, (t - t0 - .15) / .5)), ease = 1 - (1 - m) ** 3;
  const hx = Wd / 2 + 120 * s + (1 - ease) * 260 * s, hy = y + bh * .7 + (1 - ease) * 200 * s, press = Math.abs(t - tap) < .1 ? 8 * s : 0;
  g.translate(hx, hy + press); g.scale(s * 1.3, s * 1.3);
  g.fillStyle = '#ffffff'; g.strokeStyle = '#1a1a22'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 52); g.lineTo(13, 41); g.lineTo(23, 64); g.lineTo(32, 60); g.lineTo(22, 38); g.lineTo(38, 38); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Wd / 1080;
  if (!dark(t) || lightLevel(t, Math.floor(t * FPS)) > .1) frost(g, Wd, H, .32 * ramp(t, T(31), T(38)) * (empty(t) ? .6 : 1));
  drawBadge(g, Wd, H, 'WHAT IF #5');
  if (NOCAP) return;
  timer(g, t, Wd, H, s);
  drawCta(g, t, T(71) + .1, Wd, H, 'Rewatch… the clue is there', { heart: false, y: .19, dur: 1.8 });
  whoPanel(g, t, T(95), Wd, H, s);
  subscribe(g, t, T(99), Wd, H, s);
  drawCaption(g, groups, t, Wd, H);
}
