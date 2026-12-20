// sualti ("What if you could breathe underwater… forever?") — What If #14, a standalone vertical Short (~60 s; the viewers' vote A from
// #13). The rule: you can breathe underwater as long as you never blink. One world (x 0): a lake under a cliff (the hook: you dive off
// the cliff, through a school of fish, and nap on the bottom; a fish loses a staring contest to you) and, down the same water, a road
// bridge: a car smashes through the railing and sinks; you jump. Underwater the doors are jammed and the girl in the back is out of air:
// you turn your back to the window and kick it with both heels, so the glass flies away from your eyes. Up with both, the crowd on the
// bridge cheers, "You never blinked," and you finally blink. Water surface y 0, bottom y BOT. Words by index T(i). No hard cuts.
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow, shaft } from '/engine/src/fx.js';
import { drawBadge, drawCta, drawPoll } from '/engine/src/engage.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, skyDome } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'sualti';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 60;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {};

export const LOOK = {
  you: { hat: 'hair', hairColor: '#2a1a14', cloth: '#ff8a2a', clothDark: '#c85e14', pocket: true, boots: '#f2f2f2', height: 1.5 },
  girl: { hat: 'long', hatBack: true, hairColor: '#e0a040', cloth: '#f07ab0', clothDark: '#c04a84', boots: '#f2f2f2', height: 1.05 },
  dad: { hat: 'hair', hairColor: '#5a3a24', cloth: '#3a6ad8', clothDark: '#24489a', glasses: true, height: 1.75 },
  woman: { hat: 'long', hatBack: true, hairColor: '#c8702a', cloth: '#2aa8a0', clothDark: '#1a7872', height: 1.7 },
  old: { hat: 'fedora', hairColor: '#d8d0c0', cloth: '#5a6a8a', clothDark: '#3a4a64', glasses: true, height: 1.72 },
  man: { hat: 'hair', hairColor: '#2a1a14', cloth: '#3aa070', clothDark: '#267050', height: 1.8 },
  kid: { hat: 'hair', hairColor: '#d8a040', cloth: '#d84a4a', clothDark: '#9a2a2a', height: 1.2 },
  mom: { hat: 'long', hatBack: true, hairColor: '#3a2418', cloth: '#8a5ad8', clothDark: '#5e3aa0', height: 1.68 },
  teen: { hat: 'hood', hatBack: true, hatColor: '#3a3a4a', cloth: '#3a3a4a', clothDark: '#24242e', height: 1.6 },
};
const BOT = -6.5, DY = 6.5;                       // the lake / river bottom, the bridge deck's top
const NAP = [-30.2, BOT, 0];                      // where you lie on the bottom (soles; head toward +x)
const CLIFF = -40;
const DSPL = 1.35;                                // the dive hits the water                                // the cliff's face
const CAR = [12.5, BOT + .05, 8.0];               // the sunk car (centre of its floor), length along x, front toward -x
const GAP = [12.0, 2.3];                          // the broken railing (x, z)
const CROWD = [['woman', 9.4, 1.75, .4, 1], ['old', 10.3, 1.9, .3, 2], ['kid', 13.7, 1.95, -.3, 3], ['man', 14.5, 1.8, -.4, 4], ['mom', 15.4, 1.75, -.5, 5], ['teen', 8.5, 1.8, .5, 6]];

// ---------------------------------------------------------------- the timeline
// you: a position, the card's roll (rz, about the soles) and a few states
function youPath(t) {
  // the hook: mid-air off the cliff, into the lake at SPL, a glide through the fish, down to the bottom, roll onto your back
  const SPL = DSPL, G1 = DSPL + 1.1, L1 = T(7) + .45;
  if (t < SPL) { const k = .14 + .86 * t / SPL; return { x: lerp(-39.5, -34.6, k), y: 11.6 + 3.4 * k - 13.6 * k * k, z: .2, rz: -.35 - 2.45 * Math.pow(k, 1.25), dive: true, air: true }; }
  if (t < G1) { const k = S(lin(t, SPL, G1)); return { x: lerp(-34.6, -32.4, k), y: lerp(1.4, BOT + 1.0, Math.sqrt(k)), z: lerp(.2, 0, k), rz: lerp(-2.8, -1.95, k), dive: true, swim: true }; }
  if (t < T(46) - .3) { const k = S(lin(t, G1, L1)); return { x: lerp(-32.4, NAP[0], k), y: lerp(BOT + 1.0, NAP[1] + .22, k), z: lerp(0, NAP[2], k), rz: lerp(-1.95, -Math.PI / 2, k), lying: t > L1 - .2 }; }
  // the bridge: walking home along the front sidewalk; stop at the crash; run to the gap; jump
  if (t < T(65)) { const k = S(lin(t, T(46) - .3, T(52) + .2)); const x = lerp(5.0, 9.6, k); return { x, y: DY, z: 1.55, rz: 0, walk: k > 0 && k < 1, bridge: true }; }
  const J0 = T(66) - .1, J1 = T(66) + .55;
  if (t < J0) { const k = S(lin(t, T(65), J0)); return { x: lerp(9.6, GAP[0] - .2, k), y: DY, z: lerp(1.55, 2.25, k), rz: 0, walk: true, bridge: true }; }
  if (t < J1) { const k = lin(t, J0, J1); return { x: lerp(GAP[0] - .2, 12.2, k), y: DY + 1.0 * Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k) + (0 - DY) * k * k - .3 * k, z: lerp(2.25, 6.8, k), rz: lerp(0, 2.9, S(k)), dive: true, air: true }; }
  if (t < T(67)) return { x: 12.2, y: lerp(-.3, -2.5, lin(t, J1, T(67))), z: 6.8, rz: 2.9, dive: true, swim: true };
  // underwater at the car: at the window; the door; the question; turn; kick; pull them out; swim up
  const W = [CAR[0] + .2, CAR[1] + .55, CAR[2] + 1.75];
  if (t < T(109)) return { x: W[0] + Math.sin(t * 1.3) * .05, y: W[1] + Math.sin(t * 1.7) * .06, z: W[2], rz: 0, swim: true, under: true };
  if (t < T(115)) { const k = S(lin(t, T(111), T(113) + .2)); return { x: lerp(W[0], CAR[0] + .9, k), y: lerp(W[1], CAR[1] + 1.25, k), z: lerp(W[2], CAR[2] + 1.35, k), rz: lerp(0, Math.PI / 2, k), turn: k, under: true }; }
  if (t < T(140)) { const kk = lin(t, T(115), T(115) + .25), back = lin(t, T(115) + .25, T(115) + .9); const z = CAR[2] + 1.35 - .3 * Math.sin(Math.PI * kk) * (1 - back);
    return { x: CAR[0] + .9 + .15 * back, y: CAR[1] + 1.25, z, rz: Math.PI / 2, kick: kk, turn: 1, under: true }; }
  const U0 = T(145) - .3, U1 = T(156);
  if (t < U0) { const k = S(lin(t, T(140), T(140) + .8)); return { x: lerp(CAR[0] + .9, CAR[0] + .4, k), y: lerp(CAR[1] + 1.25, CAR[1] + .8, k), z: lerp(CAR[2] + 1.35, CAR[2] + 2.2, k), rz: lerp(Math.PI / 2, 0, k), under: true, pull: true }; }
  if (t < U1) { const k = lin(t, U0, U1); return { x: CAR[0] + .4, y: lerp(CAR[1] + .8, -1.0, S(k) * .3 + k * .7), z: CAR[2] + 2.2, rz: 0, under: true, up: true, carry: true }; }
  const k = S(lin(t, U1, U1 + .5));
  return { x: CAR[0] + .4, y: lerp(-1.0, -.82, k) + Math.sin(t * 2.2) * .03, z: CAR[2] + 2.2, rz: 0, surface: true, carry: t < T(162) };
}
// the car: driving, crashing, flying, sinking, resting
function carAt(t) {
  const C0 = T(52) - .4, HIT = T(55) + .25, SPL = T(60) + .1, REST = T(66) + .8;
  if (t < C0) return { x: 40, y: DY, z: -.9, yaw: 0, pitch: 0, roll: 0, hide: true };
  if (t < HIT) { const k = lin(t, C0, HIT), x = lerp(32, GAP[0] + .4, k), z = lerp(-.9, 1.6, S(lin(k, .55, 1))); return { x, y: DY, z, yaw: -.55 * S(lin(k, .55, 1)), pitch: 0, roll: 0 }; }
  if (t < SPL) { const k = lin(t, HIT, SPL); return { x: lerp(GAP[0] + .4, CAR[0], k), y: DY + 1.0 * k - (DY + 1.0) * k * k, z: lerp(1.6, CAR[2] - .3, k), yaw: lerp(-.55, -1.2, k), pitch: lerp(0, -.75, k), roll: lerp(0, .25, k), fly: true }; }
  if (t < REST) { const k = lin(t, SPL, REST); return { x: CAR[0], y: lerp(-.4, BOT + .05, Math.pow(k, .8)) + (k < .3 ? .3 * Math.sin(k * 20) * (.3 - k) : 0), z: lerp(CAR[2] - .3, CAR[2], k), yaw: lerp(-1.2, 0, S(k)), pitch: lerp(-.75, 0, S(k)), roll: lerp(.25, 0, k), sink: true }; }
  return { x: CAR[0], y: CAR[1] + Math.sin(t * .8) * .02, z: CAR[2], yaw: 0, pitch: Math.sin(t * .6) * .01, roll: 0, rest: true };
}

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 46, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 46, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
function cameraPath() {
  const nx = NAP[0] + 1.3, ny = BOT + .35;         // your face, lying on the bottom
  const k = [
    // the hook: the follow camera dives with you (frame()); then the nap on the bottom
    K(0, [-37.5, 11.0, 5.6], [-38.9, 12.2, .2], 58),
    K(DSPL + .5, [nx - .7, BOT + 1.2, 3.4], [nx - .5, BOT + .4, 0], 50, { dur: .3 }),
    K(T(7) + .8, [nx - .7, BOT + 1.2, 3.4], [nx - .5, BOT + .4, 0], 50, { dur: .9, creep: .05 }),
    // the fish stares; you stare back (face to face: the fish above your face)
    K(T(20), [nx - .1, BOT + .85, 2.6], [nx, BOT + .55, 0], 44, { dur: .8, creep: .05 }),
    // the rule: closer on your eyes
    K(T(23) + .2, [nx, BOT + .72, 2.3], [nx, BOT + .5, 0], 42, { dur: .7, creep: .04 }),
    // easy: the staring contest
    K(T(35) + .1, [nx - .1, BOT + .85, 2.9], [nx, BOT + .55, 0], 46, { dur: .7, creep: .05 }),
    // the bridge: walking home (a whip up out of the lake)
    W_(T(46), [6.6, DY + 1.45, 6.3], [8.4, DY + .9, 1.4], 50, { creep: .05 }),
    // the car comes, the crash
    K(T(52) + .2, [5.6, DY + 2.2, 8.6], [12.5, DY + .4, 1.0], 54, { dur: .9, creep: .03 }),
    // it falls; it hits the river; it sinks
    K(T(59), [7.6, 3.4, 15.5], [12.2, .2, 7.6], 54, { dur: .9, creep: .04 }),
    // you jump: from the water, looking up at the gap
    K(T(65) - .1, [9.4, 1.1, 14.5], [11.6, 4.0, 4.6], 58, { dur: .6, creep: .04 }),
    // underwater: the driver
    W_(T(67) + .05, [CAR[0] - .7, CAR[1] + 1.55, CAR[2] + 2.75], [CAR[0] - .55, CAR[1] + 1.35, CAR[2] + .3], 46, { creep: .05 }),
    // the girl in the back
    K(T(72), [CAR[0] + .9, CAR[1] + 1.45, CAR[2] + 2.55], [CAR[0] + .9, CAR[1] + 1.3, CAR[2] + .4], 44, { dur: .8, creep: .05 }),
    // the doors won't open: you and the car
    K(T(83), [CAR[0] + 1.7, CAR[1] + 1.4, CAR[2] + 4.1], [CAR[0] + .3, CAR[1] + 1.05, CAR[2] + 1.2], 50, { dur: .8, creep: .04 }),
    // how? close on your eyes
    K(T(92), [CAR[0] + .3, CAR[1] + 1.75, CAR[2] + 4.3], [CAR[0] + .2, CAR[1] + 1.6, CAR[2] + 1.75], 44, { dur: .8, creep: .04 }),
    // turn your back, kick: from the side
    K(T(109), [CAR[0] + 1.1, CAR[1] + 1.6, CAR[2] + 5.0], [CAR[0] + .2, CAR[1] + 1.3, CAR[2] + 1.3], 50, { dur: .9, creep: .03 }),
    // the glass explodes behind you; your eyes never close
    K(T(120) + .1, [CAR[0] + .5, CAR[1] + 1.5, CAR[2] + 4.4], [CAR[0] + .15, CAR[1] + 1.35, CAR[2] + 1.3], 50, { dur: .6, creep: .04 }),
    // pull them out
    K(T(140), [CAR[0] + 1.9, CAR[1] + 1.5, CAR[2] + 5.0], [CAR[0] + .4, CAR[1] + 1.1, CAR[2] + 2.0], 54, { dur: .9 }),
    // the swim up: the follow camera (frame())
    // air: at the surface
    W_(T(156), [CAR[0] + .5, .55, CAR[2] + 4.6], [CAR[0] + .4, .25, CAR[2] + 2.2], 50, { creep: .05 }),
    // the crowd on the bridge cheers
    K(T(162), [12.0, DY + 1.5, 6.6], [12.0, DY + 1.25, 1.8], 58, { dur: 1.0, creep: .03 }),
    // "you never blinked": the three of you
    K(T(170) - .1, [CAR[0] + .45, .6, CAR[2] + 4.0], [CAR[0] + .4, .3, CAR[2] + 2.2], 46, { dur: 1.0, creep: .05 }),
    // and you finally blink: in
    K(T(175), [CAR[0] + .35, .55, CAR[2] + 3.3], [CAR[0] + .3, .4, CAR[2] + 2.2], 40, { dur: .9, creep: .03 }),
    // like, the vote: pull out to the bridge
    K(T(184), [CAR[0] + 1.0, 2.2, CAR[2] + 8.0], [CAR[0] - .2, 1.6, CAR[2]], 56, { dur: 2.0, creep: .03 }),
    K(DUR, [CAR[0] + 1.2, 2.6, CAR[2] + 9.0], [CAR[0] - .2, 2.0, CAR[2]], 58, { dur: DUR - T(184) - .5 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}
// follow windows: [t0, t1, offset from you, look offset, fov]
let FOLLOW = [];

// ---------------------------------------------------------------- textures and props
const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
function waterTex() { const [c, g] = cv(512, 512); g.fillStyle = D('#2a7a9a'); g.fillRect(0, 0, 512, 512); const R = rng(8);
  for (let k = 0; k < 520; k++) { const x = R() * 512, y = R() * 512, w = 20 + R() * 60; g.strokeStyle = D(R() < .5 ? '#6ac8e0' : '#1a5a7a', .7); g.lineWidth = 2 + R() * 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 6, x + w, y); g.stroke(); }
  return tx(c, [40, 40]); }
function sandTex() { const [c, g] = cv(256, 256); g.fillStyle = D('#c8b48a'); g.fillRect(0, 0, 256, 256); const R = rng(4);
  for (let k = 0; k < 1600; k++) { g.fillStyle = D(R() < .5 ? '#d8c49a' : '#a8946a', .7); g.fillRect(R() * 256, R() * 256, 2, 2); }
  for (let k = 0; k < 14; k++) { g.strokeStyle = D('#b8a47a', .6); g.lineWidth = 3; g.beginPath(); const y = R() * 256; g.moveTo(0, y); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x / 20 + k) * 5); g.stroke(); }
  return tx(c, [24, 24]); }
function rockTex() { const [c, g] = cv(256, 256); g.fillStyle = D('#7a6a5e'); g.fillRect(0, 0, 256, 256); const R = rng(5);
  for (let k = 0; k < 300; k++) { g.fillStyle = D(R() < .5 ? '#8a7a6c' : '#64564c', .8); const x = R() * 256, y = R() * 256; g.fillRect(x, y, 8 + R() * 30, 4 + R() * 10); }
  return tx(c, [4, 6]); }
function asphaltTex() { const [c, g] = cv(256, 256); g.fillStyle = D('#4a4a52'); g.fillRect(0, 0, 256, 256); const R = rng(6);
  for (let k = 0; k < 900; k++) { g.fillStyle = D(shade('#4a4a52', R() < .5 ? 1.12 : .88), .7); g.fillRect(R() * 256, R() * 256, 2, 2); } return tx(c, [16, 2]); }
// a fish, side view, facing right (dir 1) or left; big = the staring one
function fishTex(col, dir, big = false) {
  const [c, g] = cv(256, 160); g.translate(dir > 0 ? 0 : 256, 0); g.scale(dir > 0 ? 1 : -1, 1);
  g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#2a1a2a';
  g.fillStyle = shade(col, .85); g.beginPath(); g.moveTo(52, 80); g.lineTo(10, 40); g.lineTo(18, 80); g.lineTo(10, 120); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(120, 34); g.quadraticCurveTo(140, 8, 170, 30); g.fill(); g.stroke();
  g.fillStyle = col; g.beginPath(); g.ellipse(132, 80, 92, 50, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.strokeStyle = shade(col, .75); g.lineWidth = 5; for (const x of [96, 122]) { g.beginPath(); g.arc(x, 80, 40, -.9, .9); g.stroke(); }
  g.strokeStyle = '#2a1a2a'; g.lineWidth = 8;
  const er = big ? 26 : 18; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(186, 66, er, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#1a1020'; g.beginPath(); g.arc(big ? 184 : 190, 66, er * .5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(big ? 180 : 186, 61, er * .17, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(206, 100); g.quadraticCurveTo(214, 104, 220, 96); g.stroke();
  const t = tx(c); return t;
}
function makeFish(scene) {
  const cols = ['#ff9a2a', '#ffd23a', '#4ac8f0', '#f07ab0'], mats = cols.map(c => [-1, 1].map(d => new THREE.SpriteMaterial({ map: fishTex(c, d), alphaTest: .5, fog: true })));
  const list = [];
  for (let i = 0; i < 54; i++) { const ci = i % 4, s = new THREE.Sprite(mats[ci][1]); const sz = .16 + (i * 37 % 11) / 11 * .16; s.scale.set(sz * 1.6, sz, 1); s.layers.set(1); scene.add(s);
    list.push({ s, ci, sz, r: 1.1 + (i * 53 % 17) / 17 * 1.6, a0: i * 2.39, h: ((i * 29 % 13) / 13 - .5) * 2.2, w: .9 + (i % 5) * .12 }); }
  const bigM = [-1, 1].map(d => new THREE.SpriteMaterial({ map: fishTex('#ff9a2a', d, true), alphaTest: .5, fog: true }));
  const big = new THREE.Sprite(bigM[1]); big.scale.set(.75, .47, 1); big.layers.set(1); scene.add(big);
  return { list, mats, big, bigM };
}
// a sedan: body, cabin on pillars, glass (layer 1), seats, wheels, lights. Local origin = the floor's centre; front toward -x.
function makeCar(scene) {
  const car = new THREE.Group(); scene.add(car);
  const paint = flat('#d83a3a'), dark = flat('#2a2a30'), chrome = flat('#c8c8d0');
  box(4.6, .75, 2.0, paint, 0, .72, 0, car);                         // the body below the windows
  box(1.1, .3, 1.94, paint, -1.76, 1.2, 0, car); box(.96, .3, 1.94, paint, 1.84, 1.2, 0, car);   // hood, trunk
  box(2.6, .08, 1.9, paint, .2, 2.12, 0, car);                       // the roof
  for (const [x, z] of [[-1.05, .92], [-1.05, -.92], [.2, .94], [.2, -.94], [1.45, .92], [1.45, -.92]]) box(.1, 1.0, .08, paint, x, 1.6, z, car);
  for (const [x, z] of [[-1.55, .85], [-1.55, -.85], [1.55, .85], [1.55, -.85]]) { const w = cyl(.38, .38, .26, dark, x, .38, z, car, 16); w.rotation.x = Math.PI / 2; }
  box(.06, .16, .5, flat('#fff2c0'), -2.31, .88, .6, car); box(.06, .16, .5, flat('#fff2c0'), -2.31, .88, -.6, car);
  box(.06, .16, .4, flat('#ff3a3a'), 2.31, .9, .65, car); box(.06, .16, .4, flat('#ff3a3a'), 2.31, .9, -.65, car);
  for (const x of [-.45, .85]) box(.18, .05, .05, chrome, x, 1.0, 1.02, car);                  // door handles
  box(.6, .5, 1.7, flat('#5a4a44'), -.15, .95, 0, car); box(.12, .7, 1.7, flat('#5a4a44'), .12, 1.35, 0, car);   // front seat
  box(.6, .5, 1.8, flat('#5a4a44'), 1.15, .95, 0, car); box(.12, .75, 1.8, flat('#5a4a44'), 1.45, 1.38, 0, car);   // back seat
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(.2, .035, 8, 20), dark); wheel.position.set(-.75, 1.35, .45); wheel.rotation.y = Math.PI / 2 + .5; car.add(wheel);
  // glass: the near side (z +.95) front + rear, the far side, windscreen, back window
  const gm = new THREE.MeshBasicMaterial({ color: '#bfefff', transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide });
  const glass = (w, h, x, y, z, ry = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gm); p.position.set(x, y, z); p.rotation.y = ry; p.layers.set(1); p.renderOrder = 5; p.userData.noShadow = true; car.add(p); return p; };
  const gFront = glass(1.15, .8, -.42, 1.62, .95), gRear = glass(1.15, .8, .83, 1.62, .95);
  glass(1.15, .8, -.42, 1.62, -.95); glass(1.15, .8, .83, 1.62, -.95);
  glass(1.8, .8, -1.11, 1.62, 0, Math.PI / 2); glass(1.8, .75, 1.55, 1.62, 0, Math.PI / 2);
  // the rear glass's streaks (shown until it breaks)
  const [sc, sg] = cv(128, 96); sg.strokeStyle = 'rgba(255,255,255,.8)'; sg.lineWidth = 4; sg.beginPath(); sg.moveTo(20, 80); sg.lineTo(60, 20); sg.moveTo(50, 86); sg.lineTo(84, 36); sg.stroke();
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .76), new THREE.MeshBasicMaterial({ map: tx(sc), transparent: true, opacity: .5, depthWrite: false })); streak.position.set(.83, 1.62, .955); streak.layers.set(1); streak.renderOrder = 6; car.add(streak);
  const sF = streak.clone(); sF.position.x = -.42; car.add(sF);
  return { car, gRear, streak, gFront };
}

// ---------------------------------------------------------------- the world
function tree(g, x, z, h = 5, r = 1.4) { cyl(.16, .22, h * .55, flat('#6a4a2e'), x, h * .27, z, g, 10);
  for (const [dx, dy, dz, s] of [[0, .72, 0, 1], [-.5, .6, .2, .7], [.5, .62, -.1, .75]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r * s, 14, 10), flat(['#3a8a44', '#4a9a4a', '#2e7a3e'][Math.floor(Math.abs(x * 7 + dx * 3)) % 3])); m.position.set(x + dx * r, h * dy, z + dz * r); g.add(m); } }
function buildWorld(scene) {
  const g = new THREE.Group(); scene.add(g);
  dyn.sky = skyDome(150, [[0, '#5a8ae0'], [.55, '#f0a8a0'], [.85, '#ffc888'], [1, '#ffe0a8']]); dyn.sky.position.set(0, -10, 0); g.add(dyn.sky);
  // water surface (both sides), bottom
  dyn.waterTex = waterTex();
  dyn.water = plane(420, 420, new THREE.MeshBasicMaterial({ map: dyn.waterTex, side: THREE.DoubleSide }), 0, 0, 0, g, { rx: -Math.PI / 2 }); dyn.water.userData.noShadow = true;
  plane(420, 420, painted(sandTex()), 0, BOT, 0, g, { rx: -Math.PI / 2 });
  // the far bank and its trees
  box(420, 4, 30, painted((() => { const [c, gg] = cv(64, 64); gg.fillStyle = '#5aa04a'; gg.fillRect(0, 0, 64, 64); return tx(c); })()), 0, -1.2, -48, g);
  for (let i = 0; i < 46; i++) tree(g, -90 + i * 4.1, -36 - (i % 3) * 3, 5 + (i % 4), 1.6);
  // the cliff on the lake's west side (its face at x CLIFF)
  const rk = painted(rockTex());
  box(14, 11 - BOT, 26, rk, CLIFF - 7, (11 + BOT) / 2, -4, g);
  box(8, 4, 18, rk, CLIFF - 1.5, BOT + 2, 3, g);
  box(14, .5, 26, flat('#5aa04a'), CLIFF - 7, 11.25, -4, g);
  { const top = new THREE.Group(); top.position.y = 11.5; g.add(top); for (const [x, z] of [[-44, -8], [-46, 2], [-50, -12], [-44.5, 6], [-49, 5]]) tree(top, x, z, 5, 1.4); }
  // rocks and weeds on the bottom
  const R = rng(12);
  for (let i = 0; i < 70; i++) { const x = -48 + R() * 80, z = -10 + R() * 22, s = .2 + R() * .6; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), flat(R() < .5 ? '#7a7a6a' : '#5a6a5a')); m.position.set(x, BOT + s * .4, z); g.add(m); }
  dyn.weeds = [];
  for (let i = 0; i < 60; i++) { const x = -46 + R() * 74, z = -8 + R() * 16; if (Math.abs(x - NAP[0] - .8) < 1.6 && Math.abs(z) < 1.2) continue; if (Math.abs(x - CAR[0]) < 3 && Math.abs(z - CAR[2]) < 2.5) continue;
    const h = .6 + R() * 1.4, m = new THREE.Mesh(new THREE.ConeGeometry(.08, h, 5), flat(R() < .5 ? '#3a9a5a' : '#2a7a4a')); m.position.set(x, BOT + h / 2, z); g.add(m); dyn.weeds.push([m, R() * 6]); }
  // the bridge: deck, front/back railings, pillars, lamps (the front railing has a breakable section at the gap)
  const L0 = 46, MX = 13;
  box(L0, .6, 5.2, flat('#8a8a94'), MX, DY - .3, 0, g);
  plane(L0, 3.2, painted(asphaltTex()), MX, DY + .005, -.3, g, { rx: -Math.PI / 2 });
  for (let x = MX - L0 / 2; x < MX + L0 / 2; x += 3) plane(1.4, .12, flat('#f2f2e8'), x, DY + .01, -.3, g, { rx: -Math.PI / 2 });
  plane(L0, 1.0, flat('#b8b4ac'), MX, DY + .02, 1.95, g, { rx: -Math.PI / 2 });
  dyn.railBreak = new THREE.Group(); g.add(dyn.railBreak);
  for (const zr of [2.45, -2.45]) {
    for (let x = MX - L0 / 2 + .5; x < MX + L0 / 2; x += 1.0) { const inGap = zr > 0 && Math.abs(x - GAP[0]) < 1.6; box(.08, 1.0, .08, flat('#3a4a5a'), x, DY + .5, zr, inGap ? dyn.railBreak : g); }
    if (zr > 0) { box(GAP[0] - 1.6 - (MX - L0 / 2), .1, .1, flat('#3a4a5a'), (MX - L0 / 2 + GAP[0] - 1.6) / 2, DY + 1.0, zr, g); box(MX + L0 / 2 - (GAP[0] + 1.6), .1, .1, flat('#3a4a5a'), (GAP[0] + 1.6 + MX + L0 / 2) / 2, DY + 1.0, zr, g); box(3.2, .1, .1, flat('#3a4a5a'), GAP[0], DY + 1.0, zr, dyn.railBreak); }
    else box(L0, .1, .1, flat('#3a4a5a'), MX, DY + 1.0, zr, g);
  }
  dyn.bent = new THREE.Group(); g.add(dyn.bent); dyn.bent.visible = false;
  { const b1 = box(1.4, .1, .1, flat('#3a4a5a'), GAP[0] - 2.1, DY + .7, 2.9, dyn.bent); b1.rotation.set(0, -.6, -.5); const b2 = box(1.2, .1, .1, flat('#3a4a5a'), GAP[0] + 2.0, DY + .6, 2.8, dyn.bent); b2.rotation.set(0, .7, .55); }
  for (const x of [-5, 31]) { box(2.0, DY + 7, 3.0, flat('#7a7a84'), x, (DY + BOT) / 2 - .5, 0, g); }
  for (const x of [-6, 4, 22, 32]) { cyl(.07, .09, 4.2, flat('#2a2a30'), x, DY + 2.1, 2.45, g, 8); dyn['lamp' + x] = glow(scene, [x, DY + 4.2, 2.45], '#ffe0b0', .8, .55); }
  // light shafts under water
  dyn.shafts = [];
  for (const [x, z, w] of [[-33, -1, 2.2], [-29, 1.5, 1.6], [-26, -2, 2.0], [10, 6, 2.0], [14.5, 9, 1.6], [12, 3, 2.4], [16, 5.5, 1.8]]) dyn.shafts.push(shaft(scene, [x, -.1, z], [x + 1.5, BOT, z + .6], w, '#c8f4ff', .16));
  dyn.hemi = new THREE.HemisphereLight('#fff0e0', '#5a6a70', 1.8); scene.add(dyn.hemi);
  dyn.sun = new THREE.DirectionalLight('#ffe0c0', 1.6); dyn.sun.position.set(30, 40, 30); dyn.sun.target.position.set(0, 0, 0); scene.add(dyn.sun, dyn.sun.target);
  shadows(g);
  return g;
}
// bubbles: a stream from a moving point (src() -> [x,y,z] or null)
function bubbles(sm, src, seed, n = 30, rate = .7, size = .05) {
  sm.wisps.push({ n, size, alpha: .9, seed, speed: rate, on: () => !!src(),
    path: (u, t, i) => { const p = src(); if (!p) return [0, -999, 0]; const h = u * 2.4; return [p[0] + Math.sin(u * 13 + i + seed) * .08 * (1 + u * 2), p[1] + h, p[2] + Math.cos(u * 11 + i * 1.7) * .08 * (1 + u * 2)]; } });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.2) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#f0c0a0');
  scene.fog = new THREE.Fog('#f0c8a8', 60, 260);
  buildWorld(scene);
  dyn.fish = makeFish(scene);
  const c = makeCar(scene); Object.assign(dyn, { car: c.car, gRear: c.gRear, streak: c.streak });
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.aR = new Arm3D(scene, cast.you); dyn.aL = new Arm3D(scene, cast.you);
  // glass shards: small triangles flying out of the rear window
  dyn.shards = [];
  const sgm = new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: .85, side: THREE.DoubleSide });
  const R = rng(21);
  for (let i = 0; i < 46; i++) { const gm = new THREE.BufferGeometry(), s = .05 + R() * .09; gm.setAttribute('position', new THREE.Float32BufferAttribute([0, s, 0, -s * .8, -s * .6, 0, s * .9, -s * .4, 0], 3));
    const m = new THREE.Mesh(gm, sgm); m.layers.set(1); scene.add(m);
    const a = R() * Math.PI * 2, sp = .6 + R() * 1.6; dyn.shards.push({ m, v: [Math.cos(a) * sp * .8, Math.sin(a) * sp * .7, -(.4 + R() * 1.4)], o: [(R() - .5) * .9, (R() - .5) * .6], spin: [R() * 9, R() * 9] }); }
  // bubbles: yours (you breathe water), hers, the dad's, the car's
  dyn.bub = new Smoke(scene, { color: '#e8fbff', maxPoints: 1400, H: ctx.H, additive: true });
  dyn.src = {};
  bubbles(dyn.bub, () => dyn.src.you, 1, 34, .55, .045); bubbles(dyn.bub, () => dyn.src.girl, 2, 30, .8, .05); bubbles(dyn.bub, () => dyn.src.car, 3, 40, .9, .07);
  bubbles(dyn.bub, () => dyn.src.car2, 4, 30, .7, .06); bubbles(dyn.bub, () => dyn.src.dad, 5, 16, .5, .04);
  // the splash: white spray thrown up in a ring (dyn.spl = { t0, p, s })
  dyn.splash = new Smoke(scene, { color: '#ffffff', maxPoints: 900, H: ctx.H });
  for (let k = 0; k < 18; k++) dyn.splash.wisps.push({ n: 14, size: .16, alpha: .9, seed: k, speed: 0, on: () => !!dyn.spl,
    path: (u, t, i) => { const s = dyn.spl; if (!s) return [0, -999, 0]; const q = (t - s.t0) - u * .25; if (q < 0 || q > 1.1) return [0, -999, 0];
      const a = k / 18 * Math.PI * 2, r = (.3 + q * 1.8) * s.s; return [s.p[0] + Math.cos(a) * r, Math.max(0, (4.2 * q - 4.9 * q * q) * 2.0 * s.s), s.p[2] + Math.sin(a) * r * .8]; } });
  dyn.splGlow = glow(scene, [0, 0, 0], '#ffffff', 2.5, 0);
  dyn.carBub = glow(scene, [0, 0, 0], '#ffffff', 1.2, 0);
  dyn.cam = cameraPath();
  FOLLOW = [
    [0, T(7) - .2, null],                                     // the dive: off the cliff, into the lake, through the fish (a custom path in frame())
    [T(145) - .4, T(156) - .05, [.9, .2, 3.3], [0, .0, 0], 54],  // the swim up with the two of them
  ];
  for (const k of [.8, T(55) + .25, T(60) + .1, T(115) + .25]) dyn.cam.kick(k, .25);
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['hook', 0], ['beach', T(7) - .2], ['warm', T(35)], ['news', T(46)], ['boy', T(67)], ['choice', T(92)], ['flash', T(115) + .25], ['news', T(140)], ['warm', T(156)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'wind', { dur: DSPL, g: 1.6 }); cue(DSPL - .02, 'splash', { g: 1 }); cue(DSPL + .05, 'uw', { dur: T(46) - DSPL - .05 });
  cue(T(7), 'bubble'); cue(T(27) + .2, 'bubble'); cue(T(29), 'gasp'); cue(T(43) + .2, 'whoosh');
  cue(T(46), 'traffic', { dur: T(65) - T(46), g: .7 }); cue(T(46), 'steps', { dur: T(52) - T(46) });
  cue(T(52) - .4, 'engine', { dur: 2.0 }); cue(T(54) - .1, 'skid'); cue(T(55) + .25, 'crash', { g: 1 }); cue(T(55) + .35, 'scream');
  cue(T(60) + .1, 'splash', { g: 1.3 }); cue(T(62), 'bubble'); cue(T(65), 'steps', { dur: .7 }); cue(T(66) + .5, 'splash', { g: .9 });
  cue(T(67), 'uw', { dur: T(156) - T(67) }); cue(T(72), 'knock', { g: .8 }); cue(T(76), 'knock', { g: .8 }); cue(T(80), 'knock', { g: .7 });
  cue(T(84), 'lock'); cue(T(85) + .3, 'lock'); cue(T(87), 'heart', { dur: T(115) - T(87) });
  cue(T(111), 'whoosh'); cue(T(115) + .25, 'glass', { g: 1.2 }); cue(T(115) + .3, 'shatter'); cue(T(115) + .25, 'thud', { g: .8 });
  cue(T(140), 'bubble'); cue(T(148), 'heart', { dur: T(156) - T(148) }); cue(T(156), 'splash', { g: .8 }); cue(T(156) + .05, 'gasp');
  cue(T(157) + .1, 'cough'); cue(T(162), 'crowd', { dur: T(179) - T(162), g: 1.2 }); cue(T(170), 'shimmer'); cue(T(178) + .1, 'chime');
  cue(T(140) + .7, 'click'); cue(T(184) + .25, 'click'); cue(T(187) + .1, 'pin');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale, 0); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = y < .3 && y > -.5; }
export function frame(t, ctx) {
  const { cam, scene } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const Y = youPath(t);
  // the dive: the camera falls beside you, follows you under, and settles by your head
  if (t < T(7) + .8) {
    const w = 1 - S(lin(t, T(7) - .1, T(7) + .8));
    const c = V(Y.x - Math.sin(Y.rz || 0) * .75, Y.y + Math.cos(Y.rz || 0) * .75, Y.z);   // the card's middle
    const k = S(lin(t, DSPL - .1, DSPL + .6));
    const p = V(c.x + lerp(1.2, .9, k), c.y + lerp(-.7, .35, k), c.z + lerp(5.4, 3.6, k)), l = V(c.x + lerp(.3, .2, k), c.y + lerp(-.1, -.2, k), c.z);
    if (w > 0) { const curL = new THREE.Vector3(); cam.getWorldDirection(curL); curL.multiplyScalar(4).add(cam.position);
      cam.position.lerp(p, w); cam.lookAt(curL.lerp(l, w)); cam.fov = lerp(cam.fov, 58, w); cam.updateProjectionMatrix(); }
  }
  for (const [a, b, off, lo, fov] of FOLLOW) {
    if (!off || t < a - .4 || t > b + .4) continue;
    const w = S(lin(t, a - .4, a)) * (1 - S(lin(t, b, b + .4)));
    const tp = V(Y.x + off[0], Y.y + 1.0 + off[1], Y.z + off[2]), tl = V(Y.x + lo[0], Y.y + .9 + lo[1], Y.z + lo[2]);
    const curL = new THREE.Vector3(); cam.getWorldDirection(curL); curL.multiplyScalar(5).add(cam.position);
    cam.position.lerp(tp, w); cam.lookAt(curL.lerp(tl, w)); cam.fov = lerp(cam.fov, fov, w); cam.updateProjectionMatrix();
  }
  if (THUMB) cp.moving = 0;
  cam.updateMatrixWorld();
  const under = cam.position.y < -.02;
  // ---- world by where the camera is: above (sunset) or under (blue fog, light shafts, bright surface)
  if (under) { scene.fog.color.set('#2a8aa8'); scene.fog.near = .5; scene.fog.far = 24; scene.background.set('#2a8aa8'); dyn.water.material.color.set(HDR(1.5, 1.8, 1.9)); }
  else { scene.fog.color.set('#f0c8a8'); scene.fog.near = 60; scene.fog.far = 260; scene.background.set('#f0c0a0'); dyn.water.material.color.set(HDR(1.0, 1.05, 1.1)); }
  dyn.sky.visible = !under;
  for (const s of dyn.shafts) s.visible = under;
  dyn.hemi.color.set(under ? '#bff4ff' : '#fff0e0'); dyn.hemi.groundColor.set(under ? '#3a6a7a' : '#5a6a70'); dyn.hemi.intensity = under ? 2.0 : 1.8; dyn.sun.intensity = under ? .7 : 1.6;
  dyn.waterTex.offset.set(t * .01, t * .006);
  for (const [m, ph] of dyn.weeds) m.rotation.z = Math.sin(t * 1.2 + ph) * .18;
  for (const c of Object.values(cast)) c.hide();
  dyn.aR.hide(); dyn.aL.hide();
  dyn.src = {};
  let look = { focus: 4, coc: 2.0, range: 1.4, sat: 1.15, lift: [.04, .04, .06], bloom: 1.0, vignette: .3, tint: [1.03, 1.0, .97] };
  if (under) { look.tint = [.9, 1.02, 1.08]; look.sat = 1.12; look.lift = [.03, .07, .09]; look.vignette = .38; }
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1);
    if (o.rz) { c.mesh.rotation.z = o.rz; c.caster.rotation.z = o.rz; c.shadow.visible = false; }
    if (o.sx) { c.mesh.scale.x *= o.sx; c.mesh.scale.y *= o.sy; }
    c.draw({ lit: -1, ...p }); return c; };
  const focusOn = (x, y, z, coc = 2.4, range = .8) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const bl = seed => blinkAt(t, seed, [], FPS);
  // where the card's head is, for a card rolled by rz about its soles (height h): ~.8 h up the card
  const headAt = (x, y, z, rz, h) => [x - Math.sin(rz) * h * .78, y + Math.cos(rz) * h * .78, z];

  // ---- the car
  const C = carAt(t);
  dyn.car.visible = !C.hide;
  dyn.car.position.set(C.x, C.y, C.z); dyn.car.rotation.set(C.roll, C.yaw, C.pitch, 'YXZ');
  const broken = t > T(115) + .25;
  dyn.gRear.visible = !broken; dyn.streak.visible = !broken;
  dyn.railBreak.visible = t < T(55) + .25; dyn.bent.visible = !dyn.railBreak.visible;
  if (C.sink || C.rest) { const tp = dyn.car.localToWorld(V(.3, 2.2, 0)); dyn.src.car = t < T(140) ? [tp.x, tp.y, tp.z] : null; if (C.sink) dyn.src.car2 = [tp.x - 1, tp.y, tp.z + .4]; }

  // ---- the splash
  dyn.spl = null; dyn.splGlow.material.opacity = 0;
  for (const [t0, p, s] of [[DSPL, [-34.2, 0, .2], 1], [T(60) + .1, [CAR[0], 0, CAR[2] - .3], 1.6], [T(66) + .55, [12.2, 0, 6.8], .9], [T(156), [CAR[0] + .4, 0, CAR[2] + 2.2], .8]])
    if (t > t0 - .05 && t < t0 + 1.4 && !under) { dyn.spl = { t0, p, s }; dyn.splGlow.position.set(p[0], .5, p[2]); dyn.splGlow.scale.setScalar(2.5 * s * (1 + (t - t0))); dyn.splGlow.material.opacity = .8 * Math.max(0, 1 - (t - t0) / .7); }
  dyn.splash.update(t);

  // ---- fish: a school that swirls around a centre; the big one stares at you, then gives up and leaves
  const F = dyn.fish, camR = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
  let fc = null, fr = 1;
  if (t < T(46)) { const k = 0; fc = t < DSPL + 1.1 ? V(Y.x + .9, Y.y + .1, Y.z - 1.3) : V(NAP[0] + .2, BOT + 2.2, -2.6); fr = t < DSPL + 1.1 ? 1.1 : 1.6; }
  else if (t > T(67) && t < T(156)) { fc = V(CAR[0] - 3.5, CAR[1] + 3.0, CAR[2] - 4); fr = 1.3; }
  for (const f of F.list) {
    f.s.visible = !!fc && under;
    if (!f.s.visible) continue;
    const a = f.a0 + t * f.w, r = f.r * fr, p = V(fc.x + Math.cos(a) * r, fc.y + f.h * .6 + Math.sin(a * 2) * .15, fc.z + Math.sin(a) * r * .8);
    const v = V(-Math.sin(a), 0, Math.cos(a) * .8), dir = v.dot(camR) > 0 ? 1 : 0;
    f.s.position.copy(p); f.s.material = F.mats[f.ci][dir];
  }
  { const b = F.big, fx = NAP[0] + 1.3, on = t > T(15) - .6 && t < T(45) + .8 && under;
    b.visible = on;
    if (on) { const k = ramp(t, T(15) - .6, T(15) + .3), gone = ramp(t, T(43) + .1, T(45) + .8);
      const x = lerp(fx - 1.6, fx - .1, k) + gone * 2.6 + (t > T(36) && t < T(43) ? Math.sin(t * 5) * .02 : 0);
      b.position.set(x, BOT + 1.08 + gone * .9 + Math.sin(t * 2) * .03, .2 - gone * 1.5); b.material = F.bigM[gone > 0 ? 0 : 0];
      const sh = t > T(41) && t < T(43) + .1 ? 1 + .08 * Math.sin(t * 40) : 1; b.scale.set(-.7 * sh, .44 * sh, 1); } }
  // ---- you
  const yh = LOOK.you.height;
  if (t < T(46) - .3 || Y.under || Y.surface || (Y.dive && !Y.bridge && t > T(46))) {
    // the hook / the lake / the river
    let ex = 'grin', mouth = 0, arms = {}, blink = 0, sweat = 0, tilt = 0;
    if (Y.dive && Y.air) { ex = 'grin'; arms = { armL: [170, 10], armR: [170, 10] }; }
    else if (Y.swim) { ex = 'grin'; arms = { armL: [165, 20], armR: [165, 20] }; }
    if (Y.lying) { ex = t > T(15) ? 'stare' : 'smile'; arms = { armL: [165, 60], armR: [165, 60] };
      if (t > T(27) && t < T(35)) { const q = lin(t, T(27), T(28) + .2); blink = t < T(29) ? .45 * Math.sin(Math.PI * q) : 0; if (t > T(29)) { ex = 'surprised'; mouth = 1; sweat = 1; arms = { armR: [150, 40], armL: [150, 40] }; } }
      if (t > T(35)) { ex = 'stare'; arms = { armL: [165, 60], armR: [165, 60] }; }
      if (t > T(43) + .1) ex = 'grin'; }
    if (Y.under) {
      ex = t < T(72) ? 'surprised' : t < T(92) ? 'worried' : t < T(109) ? 'stare' : 'focused';
      arms = t < T(83) ? { armL: [60, 30] } : t < T(92) ? { noArmR: true } : t < T(109) ? {} : { armL: [140, 30], armR: [140, 30] };
      if (t > T(115) + .25 && t < T(140)) { ex = 'stare'; arms = { armL: [150, 40], armR: [150, 40] }; }
      if (t > T(129)) ex = 'grin';
      if (Y.pull || Y.carry) { ex = 'focused'; arms = { noArmR: true, noArmL: true }; }
      if (Y.up && t > T(148)) { ex = 'stare'; sweat = 1; tilt = Math.sin(t * 7) * 3; }
      if (Y.turn > 0 && Y.turn < 1 && t < T(115)) arms = { armL: [150, 30], armR: [150, 30] };
    }
    if (Y.surface) { ex = t < T(162) ? 'stare' : 'grin'; arms = { noArmR: true, noArmL: true }; if (t > T(170)) ex = 'smile'; if (t > T(178) + .05) { ex = 'laugh'; }
      blink = t > T(178) + .05 && t < T(178) + .45 ? 1 : 0; sweat = t < T(178) ? 1 : 0; if (t > T(162)) arms = { armL: [150, 30] }; }
    const back = Y.turn > .45 && t < T(140) && Y.turn < 1 && false;
    const c = put('you', Y.x, Y.y, Y.z, { expr: ex, look: Y.lying ? (t > T(15) - .3 && t < T(43) + .3 ? .7 : 0) : Y.under ? -.3 : .1, lookY: Y.lying ? -.3 : 0, blink, mouth, sweat, tilt, back, ...arms }, { rz: Y.rz });
    if (Y.lying) c.mesh.rotation.y = 0, c.caster.rotation.y = 0;
    if (under) { const h = headAt(Y.x, Y.y, Y.z, Y.rz, yh); if (!(t > T(27) && t < T(29))) dyn.src.you = Y.lying ? [h[0] + .1, h[1] + .1, h[2] + .15] : [h[0], h[1] - .2, h[2] + .1]; }
    if (t > T(29) && t < T(34)) { const h = headAt(Y.x, Y.y, Y.z, Y.rz, yh); dyn.src.girl = [h[0], h[1], h[2] + .1]; }
    focusOn(...headAt(Y.x, Y.y, Y.z, Y.rz, yh), 1.6, 2.0);
  } else {
    // the bridge
    const crash = t > T(55) + .1;
    const ex = t < T(52) + .1 ? 'smile' : t < T(65) ? 'surprised' : 'focused';
    put('you', Y.x, Y.y, Y.z, { expr: ex, look: t < T(52) + .1 ? .5 : .5, blink: 0, mouth: crash && t < T(60) ? 1 : 0, bob: Y.walk ? -Math.abs(Math.sin(t * 9)) * 10 : 0, armL: crash && t < T(64) ? [150, 30] : undefined, armR: crash && t < T(64) ? [150, 30] : undefined }, { rz: Y.dive ? Y.rz : 0 });
    focusOn(Y.x, Y.y + 1.0, Y.z, 1.6, 2.4);
  }

  // ---- the car's people: the dad slumped at the wheel; the girl in the back
  const inCar = t > T(52) - .4 && t < T(140) + .9;
  const W2 = (lx, ly, lz) => dyn.car.localToWorld(V(lx, ly, lz));
  let gPos = null, dPos = null;
  if (inCar) { const d = W2(-.45, .25, .42), g = W2(.85, .55, .45); dPos = [d.x, d.y, d.z]; gPos = [g.x, g.y, g.z]; }
  if (t > T(140)) {
    // pulled out: the girl first, then the dad; then carried up by you
    const k1 = S(lin(t, T(140), T(140) + .8)), k2 = S(lin(t, T(141) + .2, T(143) + .2));
    const gIn = W2(.85, .55, .45), dIn = W2(-.45, .25, .42);
    const gOut = V(Y.x + .45, Y.y - .15, Y.z + .05), dOut = V(Y.x - .55, Y.y - .35, Y.z - .05);
    gPos = t < T(140) + .9 ? [lerp(gIn.x, gOut.x, k1), lerp(gIn.y, gOut.y, k1), lerp(gIn.z, gOut.z, k1)] : [gOut.x, gOut.y, gOut.z];
    dPos = [lerp(dIn.x, dOut.x, k2), lerp(dIn.y, dOut.y, k2), lerp(dIn.z, dOut.z, k2)];
    if (Y.surface) { gPos = [Y.x + .5, -.62 + Math.sin(t * 2.2 + 1) * .03, Y.z + .1]; dPos = [Y.x - .62, -1.0 + Math.sin(t * 2.2 + 2) * .03, Y.z - .05]; }
  }
  if (dPos && (under || Y.surface || t < T(60))) {
    const alive = t > T(157), out = t > T(141) + .2;
    put('dad', ...dPos, { expr: alive ? (t > T(160) ? 'smile' : 'worried') : 'neutral', blink: alive ? bl(8) : 1, tilt: alive ? (t < T(160) ? Math.sin(t * 14) * 6 : 0) : out ? 10 : 24, look: -.3, lookY: alive ? 0 : .5,
      mouth: t > T(157) + .1 && t < T(160) ? (Math.sin(t * 16) > 0 ? 1 : .2) : 0, armL: out && !alive ? [20, 10] : undefined, noArmR: Y.carry && !alive }, { rz: out && !alive && Y.carry ? -.35 : 0 });
    if (alive && Y.surface && t > T(162)) cast.dad.draw({ lit: -1, expr: 'grin', blink: bl(8), look: .4, armR: [150, 30] });
  }
  if (gPos && (under || Y.surface || t < T(60))) {
    let ex = 'worried', mouth = 0, arms = {}, tilt = 0;
    if (t > T(72) - .6 && t < T(115) + .3) { const hit = Math.abs(Math.sin(t * 6)); ex = t < T(87) ? 'surprised' : 'worried'; arms = { armL: [120 + 30 * hit, 30], armR: [110 + 30 * hit, 30] }; mouth = t < T(87) ? 1 : .3; tilt = Math.sin(t * 6) * 4; }
    if (t > T(87) && t < T(115)) { arms = { armL: [40, 20], armR: [150, 30] }; tilt = Math.sin(t * 3) * 3; }
    if (t > T(115) + .3 && t < T(140)) { ex = 'surprised'; arms = { armL: [150, 30], armR: [150, 30] }; }
    if (t > T(140)) { ex = 'worried'; arms = { armL: [150, 20] }; }
    if (Y.surface) { ex = t > T(160) ? 'smile' : 'worried'; arms = {}; if (t > T(170)) ex = 'talk'; if (t > T(175)) ex = 'smile'; }
    put('girl', ...gPos, { expr: ex, look: t > T(170) && Y.surface ? .6 : .3, blink: bl(9), mouth: t > T(170) && t < T(175) ? .35 : mouth, tilt, sweat: t < T(156) ? 1 : 0, ...arms });
    if (under && t > T(67)) dyn.src.girl = t < T(140) ? [gPos[0] + .05, gPos[1] + .9, gPos[2] + .15] : null;
  }
  if (under && dPos && t < T(140)) dyn.src.dad = [dPos[0], dPos[1] + 1.35, dPos[2] + .1];
  // your hands: the door handle; then the two of them
  if (Y.under && t > T(83) && t < T(92)) { const h = W2(-.45, 1.0, 1.04), tug = Math.sin(t * 9) * .04; dyn.aR.set(1, V(h.x + tug, h.y, h.z + .06), { sag: .02 }); }
  if ((Y.pull && t > T(140) + .4) || Y.carry) {
    const gc = cast.girl, dc = cast.dad;
    if (gc.mesh.visible) dyn.aR.set(1, gc.toWorld(0, 330, .05), { sag: .03 });
    if (dc.mesh.visible && t > T(141) + .6) dyn.aL.set(-1, dc.toWorld(0, 330, .05), { sag: .03 });
  }
  // ---- the crowd on the bridge: screaming at the crash, cheering at the end
  if (t > T(52) + .1) for (const [n, x, z, lk, seed] of CROWD) {
    const cheer = t > T(162) - .3, scared = t > T(55) + .2 && t < T(156);
    const gx = t > T(158) ? 12 + (x - 12) * .42 : x;
    put(n, gx, DY, z, { expr: cheer ? 'laugh' : scared ? 'surprised' : 'neutral', look: lk, lookY: cheer || scared ? .4 : 0, blink: cheer ? 0 : bl(seed), mouth: scared && t < T(60) ? 1 : 0,
      armL: cheer ? [160 + 10 * Math.sin(t * 9 + seed), 20] : scared ? [150, 30] : undefined, armR: cheer ? [160 + 10 * Math.sin(t * 8 + seed * 2), 20] : undefined,
      bob: cheer ? -Math.abs(Math.sin(t * 8 + seed)) * 14 : 0 });
  }

  // ---- glass shards: out of the rear window, slow in the water
  const st = t - (T(115) + .25);
  for (const s of dyn.shards) {
    s.m.visible = st > 0 && st < 3.2 && under;
    if (!s.m.visible) continue;
    const dr = (1 - Math.exp(-st * 1.6)) / 1.6, o = W2(.83 + s.o[0], 1.62 + s.o[1], .95);
    s.m.position.set(o.x + s.v[0] * dr, o.y + s.v[1] * dr - .15 * st * st, o.z + s.v[2] * dr * .6);
    s.m.rotation.set(st * s.spin[0], st * s.spin[1], 0);
  }
  dyn.carBub.material.opacity = 0;
  if (st > 0 && st < .7 && under) { const o = W2(.83, 1.62, .95); dyn.carBub.position.copy(o); dyn.carBub.scale.setScalar(.6 + st * 1.5); dyn.carBub.material.opacity = .5 * (1 - st / .7); }
  dyn.bub.update(t);

  // ---- grade
  if (t > T(27) + .9 && t < T(34)) { look.tint = [.8, .95, 1.15]; look.sat = .7; look.vignette = .6; }
  if (t > T(101) && t < T(109)) { look.sat = .55; look.vignette = .55; }
  if (Y.up && t > T(148)) { const p = .5 + .5 * Math.sin(t * 7); look.tint = [1.12 + .06 * p, .95, .95]; look.vignette = .5 + .15 * p; }
  if (t > T(115) + .25 && t < T(115) + .45) look.flash = .25;
  if (t > T(156) - .05 && t < T(156) + .2) look.flash = .2;
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#0c1424'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.35 - .35 * Math.min(1, k * 5), a: Math.min(1, k * 10, (1 - k) * 4) }; };
  const win = (a, b, fi = 6, fo = 5) => t > a && t < b ? Math.min(1, (t - a) * fi, (b - t) * fo) : 0;
  // the title on the first frame
  { const a = t < T(7) ? 1 : Math.max(0, 1 - (t - T(7)) * 4); if (a > 0) { const sc = 1 + .05 * Math.sin(Math.min(1, t * 2) * Math.PI);
    txt('WHAT IF YOU COULD', Wd * .5, H * .155, 64 * sc, '#ffffff', a); txt('BREATHE UNDERWATER?', Wd * .5, H * .208, 70 * sc, '#5ae0ff', a); } }
  { const p = pop(DSPL, .9); if (p) txt('SPLASH!', Wd * .5, H * .36, 120 * p.sc, '#bff4ff', p.a, -.06); }
  if (t > T(7) + .3 && t < T(15)) txt('Zzz…', Wd * .64, H * .33, 70, '#ffffff', win(T(7) + .3, T(15)), -.08);
  if (t > T(23) && t < T(27) + .2) txt('RULE: NEVER BLINK', Wd * .5, H * .17, 78, '#ffd23a', win(T(23), T(27) + .2));
  if (t > T(29) && t < T(35)) { const a = win(T(29), T(35)); txt('BLINK = 💧 LUNGS FILL', Wd * .5, H * .17, 66, '#ff5a5a', a); }
  if (t > T(36) && t < T(43) + .1) { const a = win(T(36), T(43) + .1); txt('STARING CONTEST', Wd * .5, H * .17, 76, '#ffffff', a); txt('YOU  vs  🐟', Wd * .5, H * .225, 64, '#5ae0ff', a); }
  { const p = pop(T(43) + .15, 1.4); if (p) txt('🐟 GAVE UP', Wd * .5, H * .3, 96 * p.sc, '#ffd23a', p.a, .05); }
  { const p = pop(T(55) + .25, 1.0); if (p) txt('CRASH!', Wd * .5, H * .3, 130 * p.sc, '#ff5a5a', p.a, -.07); }
  { const p = pop(T(60) + .1, 1.0); if (p) txt('SPLASH!', Wd * .5, H * .3, 120 * p.sc, '#bff4ff', p.a, .06); }
  { const p = pop(T(65) + .1, .9); if (p) txt('JUMP!', Wd * .5, H * .3, 120 * p.sc, '#ffd23a', p.a, -.05); }
  { const p = pop(T(84), .9); if (p) txt('LOCKED', Wd * .5, H * .3, 110 * p.sc, '#ff5a5a', p.a, .05); }
  if (t > T(92) && t < T(101)) { const a = win(T(92), T(101)); txt('SMASH THE WINDOW…', Wd * .5, H * .17, 66, '#ffffff', a); txt('WITHOUT BLINKING?', Wd * .5, H * .225, 74, '#ffd23a', a); }
  if (t > T(101) && t < T(109)) txt('ANY BLINK = DROWN', Wd * .5, H * .17, 76, '#ff5a5a', win(T(101), T(109)));
  if (t > T(111) && t < T(115) + .2) txt('BACK TO THE GLASS', Wd * .5, H * .17, 70, '#5ae0ff', win(T(111), T(115) + .2));
  { const p = pop(T(115) + .25, 1.1); if (p) txt('SMASH!', Wd * .5, H * .3, 140 * p.sc, '#ffffff', p.a, -.07); }
  if (t > T(125) && t < T(129)) txt('EYES STILL OPEN 👁', Wd * .5, H * .17, 70, '#5ae0ff', win(T(125), T(129)));
  if (t > T(129) && t < T(140)) { const a = win(T(129), T(140)); txt('Would YOU think of that?', Wd * .5, H * .17, 62, '#ffd23a', a); txt('Comment 👇', Wd * .5, H * .225, 56, '#ffffff', a); }
  if (t > T(145) - .3 && t < T(156)) { const m = Math.max(0, Math.round(10 * (1 - lin(t, T(145) - .3, T(156))))); txt(`▲ ${m} M`, Wd * .5, H * .17, 90, '#ffffff', win(T(145) - .3, T(156))); }
  if (t > T(148) && t < T(152)) txt('EYES BURNING', Wd * .5, H * .24, 58, '#ff5a5a', win(T(148), T(152)));
  for (const i of [152, 154]) { const p = pop(T(i), .8); if (p) txt("DON'T BLINK", Wd * .5, H * .3, 110 * p.sc, '#ff3a3a', p.a, i === 152 ? -.06 : .06); }
  { const p = pop(T(156), 1.0); if (p) txt('AIR!', Wd * .5, H * .3, 140 * p.sc, '#ffffff', p.a, .05); }
  if (t > T(170) && t < T(175)) txt('"You never blinked."', Wd * .5, H * .3, 66, '#ffe0a8', win(T(170), T(175)));
  // the blink counter (top right): 0 the whole video, 1 at the end
  if (t > T(23)) {
    const n = t > T(178) + .1 ? 1 : 0, flash = n && t < T(178) + .8, w = 330 * s, x0 = Wd * .95 - w, y0 = H * .045, a = Math.min(1, (t - T(23)) * 5);
    g.save(); g.globalAlpha = a; g.translate(x0 + w / 2, y0 + 46 * s); if (flash) g.scale(1 + .15 * (1 - (t - T(178) - .1) / .7), 1 + .15 * (1 - (t - T(178) - .1) / .7));
    g.fillStyle = 'rgba(12,20,36,.82)'; g.beginPath(); g.roundRect(-w / 2, -46 * s, w, 92 * s, 24 * s); g.fill();
    g.font = `900 ${40 * s}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('👁', -w / 2 + 18 * s, 4 * s);
    g.font = `900 ${34 * s}px ${FONT}`; g.textAlign = 'right'; g.fillStyle = n ? '#ffd23a' : '#5ae0ff'; g.fillText(`BLINKS: ${n}`, w / 2 - 20 * s, 3 * s); g.restore(); }
  // her air (left, under the badge)
  if (t > T(87) && t < T(140) + .5) {
    const air = Math.max(.06, 1 - lin(t, T(87), T(140)) * .94), a = win(T(87), T(140) + .5), w = 300 * s, x0 = Wd * .05, y0 = H * .045;
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(12,20,36,.82)'; g.beginPath(); g.roundRect(x0, y0, w, 92 * s, 24 * s); g.fill();
    g.font = `900 ${28 * s}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('HER AIR', x0 + 18 * s, y0 + 30 * s);
    g.fillStyle = '#2a3448'; g.beginPath(); g.roundRect(x0 + 18 * s, y0 + 52 * s, w - 36 * s, 22 * s, 11 * s); g.fill();
    g.fillStyle = air < .3 && Math.sin(t * 12) > 0 ? '#ff3a3a' : air < .3 ? '#ff8a5a' : '#5ae0ff'; g.beginPath(); g.roundRect(x0 + 18 * s, y0 + 52 * s, (w - 36 * s) * air, 22 * s, 11 * s); g.fill(); g.restore(); }
  drawBadge(g, Wd, H, 'WHAT IF #14', t > T(87) && t < T(140) + .5 ? { y: .1 } : {});
  drawCta(g, t, T(35) + .1, Wd, H, 'Follow, you pick the next What If', { y: .27 });
  const like = (a0, a1, clk) => { if (t < a0 || t > a1) return;
    const k = Math.min(1, (t - a0) * 4, (a1 - t) * 5), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .26); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#0c1424'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#0c1424'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore();
    if (!clicked) { const cx = Wd * .5 + (1 - S(lin(t, a0, clk))) * 220 * s + 120 * s, cy = H * .26 + 60 * s; g.save(); g.globalAlpha = k; g.fillStyle = '#fff'; g.strokeStyle = '#0c1424'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 70 * s); g.lineTo(cx + 18 * s, cy + 54 * s); g.lineTo(cx + 34 * s, cy + 84 * s); g.lineTo(cx + 46 * s, cy + 78 * s); g.lineTo(cx + 30 * s, cy + 48 * s); g.lineTo(cx + 52 * s, cy + 48 * s); g.closePath(); g.fill(); g.stroke(); g.restore(); } };
  like(T(140), T(145) - .4, T(140) + .7);
  like(T(179), T(187), T(184) + .25);
  const hiA = t > T(190) && t < T(196) ? 1 : t > T(202) && t < TE(202) + .2 ? 1 : 0, hiB = t > T(196) && t < T(201) ? 1 : t > T(204) && t < TE(204) + .2 ? 1 : 0;
  drawPoll(g, t, T(187) + .1, DUR + 1, Wd, H, 'NEXT WHAT IF? COMMENT A OR B', { a: 'ANIMALS', b: 'NO SLEEP', colors: ['#e0a030', '#7a5ad8'], hi: [hiA, hiB], arrow: t > T(201), y: .2 });
}
