// gecmis ("What if you were born remembering your past life?") — a vertical cliffhanger Short (~56 s) that sends viewers to the long
// video. Four small sets side by side, only the one the camera is in is visible (with its own lights):
//   STAIRS (x 0)   Daniel's house at night: a staircase, lightning in the window, a shadow on the wall. The hook: he falls.
//   HOSP   (x 100) the delivery room: the warmer with the newborn (you) who does not cry, the doctor, the nurse, mom in bed.
//   HOME   (x 200) your house: the rug (first word), the kids' table with the drawings (a wall of red doors), mom's phone.
//   LANE   (x 300) 14 Willow Lane at midnight in the rain: a garden path of stones, the house with the RED door; Lily opens it.
// Words by index T(i). No hard cuts: whips and glides; the opening is a fall, a black beat, a white flash into the hospital.
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow } from '/engine/src/fx.js';
import { drawBadge, drawCta, drawPart2 } from '/engine/src/engage.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, card, hash } from '/stories/misir/lib.js';
import { babyCard, screenCard, eggFace, drawMonitor } from '/stories/iq/sets.js';
import { D } from '/engine/src/vista.js';
import { rng, woodTex } from '/engine/src/paint.js';

export const NAME = 'gecmis';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 56;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {};
const FONT = '"Arial Black", "Segoe UI Black", sans-serif';

export const LOOK = {
  daniel: { hat: 'hair', hairColor: '#4a2e1e', cloth: '#5a6a8a', clothDark: '#3a4664', pocket: true, height: 1.78 },
  doc: { hat: 'hair', hairColor: '#8a8a90', cloth: '#f2f4f8', clothDark: '#c8ccd8', glasses: true, collar: true, height: 1.76 },
  nurse: { hat: 'long', hatBack: true, hairColor: '#2a1a14', cloth: '#5ac0b8', clothDark: '#3a8a84', height: 1.62 },
  mom: { hat: 'long', hatBack: true, hairColor: '#7a4a2a', cloth: '#e88aa8', clothDark: '#b85a7a', height: 1.66 },
  momSit: { hat: 'long', hatBack: true, hairColor: '#7a4a2a', cloth: '#bcd8f0', clothDark: '#8aa8c8', body: 'sit', height: 1.3 },
  dad: { hat: 'hair', hairColor: '#2a1a14', cloth: '#3a8a5a', clothDark: '#266040', height: 1.8 },
  tod: { hat: 'hair', hairColor: '#5a3a22', cloth: '#f0c83a', clothDark: '#c09a1a', height: .82 },
  kid4: { hat: 'hair', hairColor: '#5a3a22', cloth: '#e85a4a', clothDark: '#b03a2e', boots: '#f2f2f2', height: 1.02 },
  kid9: { hat: 'hair', hairColor: '#5a3a22', cloth: '#2a5ab8', clothDark: '#1a3a84', boots: '#f2f2f2', pocket: true, height: 1.3 },
  kid9k: { hat: 'hair', hairColor: '#5a3a22', cloth: '#2a5ab8', clothDark: '#1a3a84', body: 'sit', height: 1.02 },
  lily: { hat: 'long', hatBack: true, hairColor: '#e0a850', cloth: '#8a6ad8', clothDark: '#5e44a0', necklace: '#ffd24a', height: 1.66 },
};
const X = { st: 0, hosp: 100, home: 200, lane: 300 };
export const SETS = {};

// ---------------------------------------------------------------- helpers
const K = (t, p, l, fov = 46, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 46, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
function stripeTex(a, b, rep = [1, 1], wd = 26) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, wd, 256); return tx(c, rep); }
function tileTex(a, b, rep) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); return tx(c, rep); }
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
function room(g, cx, w, d, h, wallM, floorM, ceilM, front = false) {
  plane(w, d, floorM, cx, 0, 0, g, { rx: -Math.PI / 2 });
  plane(w, h, wallM(w, h), cx, h / 2, -d / 2, g);
  plane(d, h, wallM(d, h), cx - w / 2, h / 2, 0, g, { ry: Math.PI / 2 });
  plane(d, h, wallM(d, h), cx + w / 2, h / 2, 0, g, { ry: -Math.PI / 2 });
  if (front) plane(w, h, wallM(w, h), cx, h / 2, d / 2, g, { ry: Math.PI });
  if (ceilM) plane(w, d, ceilM, cx, h, 0, g, { rx: Math.PI / 2 });
}

// the drawing: a 4-year-old's house with a red door; k (0..1) how much is drawn, addr: the address under it
function drawKid(g, w, h, k = 1, addr = true, seed = 1) {
  const R = rng(seed);
  g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, w, h);
  const j = (v, a = 6) => v + (R() - .5) * a;
  g.lineCap = 'round'; g.lineJoin = 'round';
  const step = (n) => k * 6 >= n;
  // sky scribble + sun
  if (step(.2)) { g.strokeStyle = '#7ab8f0'; g.lineWidth = 10; for (let y = 30; y < h * .25; y += 22) { g.beginPath(); g.moveTo(10, y); for (let x = 10; x < w * Math.min(1, k * 6); x += 40) g.lineTo(x, y + (x / 40 % 2) * 10); g.stroke(); }
    g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(w * .85, h * .12, w * .07, 0, 6.29); g.fill(); }
  // the house: walls, roof, crooked chimney
  const hx = w * .2, hy = h * .34, hw = w * .6, hh = h * .36;
  if (step(1)) { g.strokeStyle = '#3a2a2a'; g.lineWidth = 9; g.fillStyle = '#f0d8a8'; g.beginPath(); g.moveTo(j(hx), j(hy)); g.lineTo(j(hx + hw), j(hy)); g.lineTo(j(hx + hw), j(hy + hh)); g.lineTo(j(hx), j(hy + hh)); g.closePath(); g.fill(); g.stroke(); }
  if (step(2)) { g.fillStyle = '#7a4a3a'; g.beginPath(); g.moveTo(hx - 20, hy); g.lineTo(hx + hw / 2, hy - h * .16); g.lineTo(hx + hw + 20, hy); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#5a5a6a'; g.beginPath(); g.moveTo(hx + hw * .72, hy - h * .08); g.lineTo(hx + hw * .76, hy - h * .17); g.lineTo(hx + hw * .84, hy - h * .15); g.lineTo(hx + hw * .82, hy - h * .05); g.closePath(); g.fill(); g.stroke(); }
  // two windows
  if (step(3)) for (const fx of [.12, .64]) { g.fillStyle = '#9ad0f0'; g.fillRect(hx + hw * fx, hy + hh * .15, hw * .24, hh * .26); g.strokeRect(hx + hw * fx, hy + hh * .15, hw * .24, hh * .26);
    g.beginPath(); g.moveTo(hx + hw * (fx + .12), hy + hh * .15); g.lineTo(hx + hw * (fx + .12), hy + hh * .41); g.stroke(); }
  // the RED door
  if (step(4)) { g.fillStyle = '#e0201a'; g.beginPath(); g.roundRect(hx + hw * .4, hy + hh * .45, hw * .2, hh * .55, [30, 30, 0, 0]); g.fill(); g.stroke();
    g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(hx + hw * .56, hy + hh * .75, 7, 0, 6.29); g.fill(); }
  // grass, stones on a path
  if (step(4.5)) { g.strokeStyle = '#3aa04a'; g.lineWidth = 8; for (let x = 6; x < w; x += 18) { g.beginPath(); g.moveTo(x, h * .73); g.lineTo(x + 6, h * .69); g.stroke(); }
    g.fillStyle = '#a8a8b0'; g.strokeStyle = '#3a2a2a'; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(w * .5 + (i % 2 ? 10 : -10), h * (.74 + i * .035), 26 + i * 6, 9 + i * 2, 0, 0, 6.29); g.fill(); g.stroke(); } }
  // the address, in shaky letters
  if (addr && step(5)) { g.fillStyle = '#2a2aa8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${w * .075}px "Comic Sans MS", "DejaVu Sans", sans-serif`;
    g.save(); g.translate(w * .5, h * .89); g.rotate(-.03); g.fillText('14 WILOW LANE', 0, 0); g.font = `700 ${w * .095}px "Comic Sans MS", "DejaVu Sans", sans-serif`; g.fillText('HOME', 0, h * .075); g.restore(); }
}
// the phone's screen: 'map' (search result: the house + a pin), 'news' (LOCAL FATHER VANISHES + Daniel), 'off'
function drawPhone(g, w, h, mode = 'map') {
  g.fillStyle = '#0c0e14'; g.fillRect(0, 0, w, h);
  if (mode === 'off') return;
  g.fillStyle = '#f4f6fa'; g.fillRect(0, h * .06, w, h * .94);
  g.fillStyle = '#e8ebf2'; g.beginPath(); g.roundRect(w * .05, h * .09, w * .9, h * .06, h * .03); g.fill();
  g.fillStyle = '#5a6070'; g.font = `600 ${w * .055}px "DejaVu Sans", sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText(mode === 'map' ? '🔍 14 Willow Lane' : '🔍 Daniel, 14 Willow Lane', w * .1, h * .12);
  if (mode === 'map') {
    // a photo of the real house (the same red door)
    const px = w * .05, py = h * .19, pw = w * .9, ph = h * .36;
    const gr = g.createLinearGradient(0, py, 0, py + ph); gr.addColorStop(0, '#8ac0e8'); gr.addColorStop(1, '#d8ecf8'); g.fillStyle = gr; g.fillRect(px, py, pw, ph);
    g.fillStyle = '#5a9a4a'; g.fillRect(px, py + ph * .78, pw, ph * .22);
    g.fillStyle = '#e8dcc0'; g.fillRect(px + pw * .2, py + ph * .3, pw * .6, ph * .5);
    g.fillStyle = '#6a3a2e'; g.beginPath(); g.moveTo(px + pw * .14, py + ph * .3); g.lineTo(px + pw * .5, py + ph * .08); g.lineTo(px + pw * .86, py + ph * .3); g.fill();
    g.fillStyle = '#5a5a66'; g.fillRect(px + pw * .66, py + ph * .1, pw * .06, ph * .14);
    g.fillStyle = '#9ad0f0'; g.fillRect(px + pw * .26, py + ph * .38, pw * .14, ph * .14); g.fillRect(px + pw * .6, py + ph * .38, pw * .14, ph * .14);
    g.fillStyle = '#d0201a'; g.fillRect(px + pw * .45, py + ph * .5, pw * .1, ph * .3);
    g.fillStyle = '#1a1a22'; g.font = `800 ${w * .075}px "DejaVu Sans", sans-serif`; g.fillText('14 Willow Lane', w * .07, h * .62);
    g.fillStyle = '#5a6070'; g.font = `600 ${w * .05}px "DejaVu Sans", sans-serif`; g.fillText('House · 2 towns away · 38 km', w * .07, h * .67);
    // the map strip with the pin
    g.fillStyle = '#e4ecd8'; g.fillRect(w * .05, h * .72, w * .9, h * .22);
    g.strokeStyle = '#ffffff'; g.lineWidth = w * .03; g.beginPath(); g.moveTo(w * .05, h * .9); g.bezierCurveTo(w * .4, h * .8, w * .5, h * .9, w * .95, h * .76); g.stroke();
    g.strokeStyle = '#ffd88a'; g.lineWidth = w * .02; g.beginPath(); g.moveTo(w * .3, h * .72); g.lineTo(w * .36, h * .94); g.stroke();
    g.fillStyle = '#e8302a'; g.beginPath(); g.arc(w * .62, h * .8, w * .05, Math.PI, 0); g.lineTo(w * .62, h * .87); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w * .62, h * .8, w * .02, 0, 6.29); g.fill();
  } else {
    g.fillStyle = '#c8201a'; g.fillRect(w * .05, h * .18, w * .26, h * .035); g.fillStyle = '#fff'; g.font = `800 ${w * .045}px "DejaVu Sans", sans-serif`; g.fillText('LOCAL NEWS', w * .07, h * .198);
    g.fillStyle = '#1a1a22'; g.font = `900 ${w * .092}px "DejaVu Sans", sans-serif`; g.fillText('LOCAL FATHER', w * .06, h * .27); g.fillText('VANISHES', w * .06, h * .33);
    g.fillStyle = '#5a6070'; g.font = `600 ${w * .048}px "DejaVu Sans", sans-serif`; g.fillText('"No trace, no goodbye," police say', w * .06, h * .38);
    // his photo
    g.fillStyle = '#c8d4e0'; g.fillRect(w * .05, h * .42, w * .9, h * .33);
    eggFace(g, w * .5, h * .56, w * .17, { skin: '#ffffff', hair: '#4a2e1e', cloth: '#5a6a8a' });
    g.fillStyle = '#1a1a22'; g.font = `800 ${w * .06}px "DejaVu Sans", sans-serif`; g.fillText('Daniel Moore, 34', w * .06, h * .8);
    g.fillStyle = '#c8201a'; g.font = `900 ${w * .062}px "DejaVu Sans", sans-serif`; g.fillText('Last seen: MARCH 3', w * .06, h * .86);
    g.fillStyle = '#8a90a0'; g.font = `600 ${w * .045}px "DejaVu Sans", sans-serif`; g.fillText('14 Willow Lane · 9 years ago', w * .06, h * .91);
  }
}

// ---------------------------------------------------------------- STAIRS (x 0)
// a straight flight rising along +x against the back wall (z -1.1): bottom step at x -1.9 (y 0), the landing at x 1.6..3.4 (y 2.4)
const ST = { x0: -1.9, run: .3, rise: .2, n: 12, land: 2.4 };
const stepTop = x => Math.max(0, Math.min(ST.land, Math.ceil((x - ST.x0) / ST.run) * ST.rise));
function buildStairs(scene) {
  const { g, L } = newSet(scene, 'st'), x0 = X.st;
  const wall = painted(stripeTex('#3a3448', '#343044', [5, 1], 20)), wood = painted(woodTex({ base: '#5a3a26', plank: 48, rep: [3, 3] }));
  plane(12, 8, painted(woodTex({ base: '#4a3020', plank: 64, rep: [5, 4] })), x0, 0, 0, g, { rx: -Math.PI / 2 });
  plane(12, 6, wall, x0, 3, -1.15, g);
  plane(8, 6, wall, x0 - 4.5, 3, 1, g, { ry: Math.PI / 2 });
  for (let i = 0; i < ST.n; i++) { const x = ST.x0 + i * ST.run + ST.run / 2, h = (i + 1) * ST.rise; box(ST.run, h, 1.1, wood, x0 + x, h / 2, -.6, g); box(ST.run + .02, .03, 1.12, flat('#7a5236'), x0 + x, h + .015, -.6, g); }
  box(1.9, .12, 1.1, wood, x0 + 2.5, ST.land - .06, -.6, g); box(1.9, ST.land - .12, 1.1, flat('#2a2030'), x0 + 2.5, (ST.land - .12) / 2, -.6, g);
  // the banister along the open side (z -.05)
  for (let i = 0; i < ST.n; i += 2) { const x = ST.x0 + i * ST.run + ST.run / 2; cyl(.025, .025, .85, flat('#6a4430'), x0 + x, (i + 1) * ST.rise + .42, -.08, g, 8); }
  const rail = box(Math.hypot(ST.n * ST.run, ST.land) + .1, .06, .07, flat('#6a4430'), x0 + ST.x0 + ST.n * ST.run / 2, ST.land / 2 + .87, -.08, g); rail.rotation.z = Math.atan2(ST.land, ST.n * ST.run);
  // the window by the landing (lightning), a picture frame, a sconce
  dyn.stWin = plane(1.0, 1.4, new THREE.MeshBasicMaterial({ color: HDR(.12, .14, .3) }), x0 + 2.6, ST.land + 1.4, -1.14, g);
  for (const [w, h, dx, dy] of [[1.1, .07, 0, .7], [1.1, .07, 0, -.7], [.07, 1.4, -.52, 0], [.07, 1.4, .52, 0], [.05, 1.4, 0, 0]]) box(w, h, .05, flat('#1a1622'), x0 + 2.6 + dx, ST.land + 1.4 + dy, -1.12, g);
  box(.6, .45, .03, flat('#6a4a2a'), x0 - .6, 2.1, -1.13, g); plane(.5, .35, flat('#8aa0b8'), x0 - .6, 2.1, -1.11, g);
  // the shadow on the wall: someone coming up behind him (a dark silhouette card that grows)
  dyn.shadowFig = card(1.6, 2.6, 400, (c, w, h) => { c.fillStyle = 'rgba(8,4,14,.88)'; c.filter = 'blur(6px)';
    c.beginPath(); c.ellipse(w * .5, h * .2, w * .22, h * .14, 0, 0, 6.29); c.fill();
    c.beginPath(); c.moveTo(w * .22, h * .34); c.lineTo(w * .78, h * .34); c.lineTo(w * .86, h); c.lineTo(w * .14, h); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(w * .76, h * .38); c.lineTo(w * .98, h * .62); c.lineTo(w * .92, h * .66); c.lineTo(w * .7, h * .46); c.fill(); }, { layer: 0 });
  dyn.shadowFig.position.set(x0 + 3.3, ST.land + 1.1, -1.13); g.add(dyn.shadowFig);
  dyn.stLamp = new THREE.PointLight('#ffb870', 3.2, 9, 1.2); dyn.stLamp.position.set(x0 - .5, 2.6, 1.2);
  dyn.stMoon = new THREE.PointLight('#7a9aff', 4, 12, 1.2); dyn.stMoon.position.set(x0 + 2.6, ST.land + 1.4, .4); dyn.stMoon.castShadow = true; dyn.stMoon.shadow.mapSize.set(1024, 1024); dyn.stMoon.shadow.bias = -.002;
  dyn.stHemi = new THREE.HemisphereLight('#6a70a8', '#2a2030', .9);
  L.add(dyn.stLamp, dyn.stMoon, dyn.stHemi);
  shadows(g);
}

// ---------------------------------------------------------------- HOSP (x 100)
const WARM = [.2, -.6];                 // the baby warmer (x, z), its bed at y .95
const BED = [-1.8, -1.6];
function buildHosp(scene) {
  const { g, L } = newSet(scene, 'hosp'), x0 = X.hosp;
  room(g, x0, 7, 6, 3, (w, h) => painted(stripeTex('#cfeee2', '#c2e4d8', [w / 1.4, 1], 18)), painted(tileTex('#e8ecf0', '#dde2e8', [7, 6])), flat('#f4f6f8'));
  for (const xx of [-1.6, 1.6]) { const l = box(1.1, .04, .5, new THREE.MeshBasicMaterial({ color: HDR(1.5, 1.5, 1.45) }), x0 + xx, 2.98, -.6, g); l.userData.noShadow = true; }
  // the warmer: a cart with a padded tray and a heat lamp over it
  box(.9, .06, .6, flat('#d8dce4'), x0 + WARM[0], .9, WARM[1], g); box(.86, .08, .56, flat('#ffffff'), x0 + WARM[0], .95, WARM[1], g);
  for (const sx of [-.4, .4]) for (const sz of [-.26, .26]) cyl(.02, .02, .9, flat('#a8b0bc'), x0 + WARM[0] + sx, .45, WARM[1] + sz, g, 8);
  cyl(.03, .03, 1.9, flat('#a8b0bc'), x0 + WARM[0] - .5, .95, WARM[1] - .3, g, 8); box(.8, .06, .06, flat('#a8b0bc'), x0 + WARM[0] - .12, 1.88, WARM[1] - .3, g);
  const lamp = box(.5, .08, .3, new THREE.MeshBasicMaterial({ color: HDR(1.0, .6, .4) }), x0 + WARM[0] + .15, 1.82, WARM[1] - .1, g); lamp.userData.noShadow = true;
  // mom's bed (back left), a pillow, a blanket
  box(1.0, .5, 2.0, flat('#e8ecf2'), x0 + BED[0], .45, BED[1], g); box(1.0, .5, .08, flat('#a8b0bc'), x0 + BED[0], .7, BED[1] - 1.0, g);
  box(.8, .14, .4, flat('#ffffff'), x0 + BED[0], .77, BED[1] - .75, g); box(1.02, .12, 1.2, flat('#8ab8e0'), x0 + BED[0], .76, BED[1] + .35, g);
  // the monitor on a pole, a window, a clock
  cyl(.02, .02, 1.6, flat('#a8b0bc'), x0 + 1.9, .8, -2.4, g, 8); box(.5, .36, .05, flat('#2a2e38'), x0 + 1.9, 1.6, -2.36, g);
  dyn.mon = screenCard(.46, .32, 300, drawMonitor, { gain: 1.3 }); dyn.mon.position.set(x0 + 1.9, 1.6, -2.33); g.add(dyn.mon);
  plane(1.4, 1.0, new THREE.MeshBasicMaterial({ color: HDR(.2, .24, .46) }), x0 + .6, 1.8, -2.98, g);
  for (const [w, h, dx, dy] of [[1.5, .06, 0, .5], [1.5, .06, 0, -.5], [.06, 1.0, -.7, 0], [.06, 1.0, .7, 0]]) box(w, h, .05, flat('#f4f4f4'), x0 + .6 + dx, 1.8 + dy, -2.96, g);
  const ck = card(.4, .4, 200, (c, w, h) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(w / 2, h / 2, w * .46, 0, 6.29); c.fill(); c.strokeStyle = '#2a2a33'; c.lineWidth = 10; c.stroke();
    c.lineWidth = 9; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2, h * .14); c.moveTo(w / 2, h / 2); c.lineTo(w * .62, h * .3); c.stroke(); }, { layer: 0 }); ck.position.set(x0 - .8, 2.3, -2.97); g.add(ck);
  dyn.baby = babyCard('#f8d8e0', .42); dyn.baby.material.color.setRGB(.82, .82, .82); dyn.baby.layers.set(1); scene.add(dyn.baby);
  const L1 = new THREE.PointLight('#f4fbff', 3.2, 14, 1); L1.position.set(x0, 2.7, 0); L1.castShadow = true; L1.shadow.mapSize.set(1024, 1024); L1.shadow.bias = -.002; L1.shadow.normalBias = .04;
  dyn.warmL = new THREE.PointLight('#ffb080', .6, 3, 1.5); dyn.warmL.position.set(x0 + WARM[0] + .15, 1.6, WARM[1]);
  L.add(L1, dyn.warmL, new THREE.HemisphereLight('#f4fff8', '#b8c8c0', .7));
  shadows(g);
}

// ---------------------------------------------------------------- HOME (x 200)
const KT = [1.2, -.9];                  // the kids' table (x, z), top at y .5
const DRAW = [];                        // the drawings on the back wall: [x, y, seed]
function buildHome(scene) {
  const { g, L } = newSet(scene, 'home'), x0 = X.home;
  room(g, x0, 7, 5.6, 2.8, (w, h) => painted(stripeTex('#f0dcc0', '#e8d2b4', [w / 1.4, 1])), painted(woodTex({ base: '#a87a50', plank: 64, rep: [4, 4] })), flat('#f4ece0'));
  plane(2.4, 1.8, flat('#7ab0d8'), x0 - 1.2, .006, -.2, g, { rx: -Math.PI / 2 });                      // the rug
  // the window (day) on the back wall, left
  plane(1.3, 1.1, new THREE.MeshBasicMaterial({ color: HDR(1.25, 1.4, 1.55) }), x0 - 1.6, 1.55, -2.78, g);
  for (const [w, h, dx, dy] of [[1.4, .06, 0, .55], [1.4, .06, 0, -.55], [.06, 1.1, -.65, 0], [.06, 1.1, .65, 0], [.04, 1.1, 0, 0]]) box(w, h, .05, flat('#f4f0e8'), x0 - 1.6 + dx, 1.55 + dy, -2.76, g);
  // the sofa (left), a lamp
  box(.85, .42, 2.0, flat('#5a7aa8'), x0 - 3.0, .21, .3, g); box(.25, .45, 2.0, flat('#4a6a98'), x0 - 3.3, .65, .3, g);
  // the kids' table + two small chairs, crayons, paper stack
  box(1.0, .05, .7, flat('#f0c060'), x0 + KT[0], .48, KT[1], g); for (const sx of [-.44, .44]) for (const sz of [-.3, .3]) box(.05, .46, .05, flat('#e0a040'), x0 + KT[0] + sx, .23, KT[1] + sz, g);
  box(.34, .04, .34, flat('#4aa0e0'), x0 + KT[0], .28, KT[1] + .6, g); for (const sx of [-.15, .15]) box(.04, .28, .04, flat('#3a80c0'), x0 + KT[0] + sx, .14, KT[1] + .75, g);
  const CR = ['#e0201a', '#2a6ae0', '#3aa04a', '#ffd23a', '#e87a3a'];
  for (let i = 0; i < 5; i++) { const c = cyl(.012, .012, .12, flat(CR[i]), x0 + KT[0] + .3 + i * .03, .52, KT[1] - .18 + (i % 2) * .05, g, 6); c.rotation.z = Math.PI / 2; c.rotation.y = .3 * i; }
  dyn.paper = screenCard(.42, .3, 512, (c, w, h, k, a) => drawKid(c, w, h, k, a, 3), { gain: 1.0 }); dyn.paper.rotation.x = -Math.PI / 2; dyn.paper.position.set(x0 + KT[0] - .05, .508, KT[1] + .05); g.add(dyn.paper);
  // the wall of drawings above the table (shown one by one: "every single day")
  dyn.walls = []; const R = rng(11);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { const m = screenCard(.34, .25, 200, (cc, w, h, s) => drawKid(cc, w, h, 1, false, s), { gain: 1.0 }); m.paint(r * 7 + c, r * 7 + c + 5);
    m.position.set(x0 + .1 + c * .4 + (R() - .5) * .05, 1.1 + r * .33 + (R() - .5) * .04, -2.77 + (r * 7 + c) * .0004); m.rotation.z = (R() - .5) * .12; g.add(m); dyn.walls.push(m); }
  // a door (right wall), a shelf with toys
  box(.06, 2.1, 1.0, flat('#7a4a2a'), x0 + 3.47, 1.05, 1.4, g);
  box(1.2, .04, .3, flat('#8a6a4a'), x0 + 2.8, 1.2, -2.62, g); for (let i = 0; i < 4; i++) box(.14, .14, .14, flat(CR[i]), x0 + 2.4 + i * .26, 1.29, -2.62, g);
  const L1 = new THREE.PointLight('#fff0d8', 5, 13, 1); L1.position.set(x0, 2.6, .3); L1.castShadow = true; L1.shadow.mapSize.set(1024, 1024); L1.shadow.bias = -.002; L1.shadow.normalBias = .04;
  dyn.homeHemi = new THREE.HemisphereLight('#fff4e8', '#a88a6a', .9);
  L.add(L1, dyn.homeHemi);
  shadows(g);
  // mom's phone (a 3D slab with a drawn screen), held in front of the camera for the close-ups
  dyn.phone = new THREE.Group(); scene.add(dyn.phone);
  const body = new THREE.Mesh(new THREE.BoxGeometry(.075, .155, .009), flat('#1a1a22')); dyn.phone.add(body);
  dyn.screen = screenCard(.068, .145, 420, drawPhone, { gain: 1.15, layer: 1 }); dyn.screen.position.z = .0052; dyn.phone.add(dyn.screen);
  dyn.phone.traverse(o => { if (o.isMesh) o.userData.noShadow = true; });
}

// ---------------------------------------------------------------- LANE (x 300): 14 Willow Lane at midnight
const DOOR = [0, -3.0];                 // the red door's centre (x) and the facade's plane (z)
const STONES = [[.05, 2.2], [-.08, 1.35], [.06, .5], [-.05, -.35], [.04, -1.2], [-.02, -2.05]];    // the path (x, z), the THIRD one is STONES[2]
function buildLane(scene) {
  const { g, L } = newSet(scene, 'lane'), x0 = X.lane;
  const grass = (() => { const [c, gg] = cv(256, 256); gg.fillStyle = D('#1e3a26'); gg.fillRect(0, 0, 256, 256); const R = rng(3); for (let i = 0; i < 900; i++) { gg.fillStyle = D(R() < .5 ? '#284a30' : '#16301e'); gg.fillRect(R() * 256, R() * 256, 2, 6); } return tx(c, [10, 10]); })();
  plane(40, 40, painted(grass), x0, 0, 0, g, { rx: -Math.PI / 2 });
  // the night sky behind (a big dark plane) with a moon glow
  plane(80, 30, new THREE.MeshBasicMaterial({ color: HDR(.05, .07, .16), fog: false }), x0, 10, -18, g);
  // the facade: siding, the door hole (1.0 x 2.1) at DOOR[0]
  const sid = painted(stripeTex('#c8c0b0', '#b8b0a0', [1, 12], 10));
  const fz = DOOR[1], fx = x0 + DOOR[0];
  box(3.5, 3.2, .2, sid, fx - 2.25, 1.6, fz, g); box(3.5, 3.2, .2, sid, fx + 2.25, 1.6, fz, g); box(1.0, 1.1, .2, sid, fx, 2.65, fz, g);
  const roof = flat('#4a2a24'); const r1 = box(8.4, .14, 2.4, roof, fx, 3.65, fz + .1, g); r1.rotation.x = -.35;
  // the porch: a step, two posts, a little roof, the lamp
  box(2.2, .16, 1.1, flat('#7a7a82'), fx, .08, fz + .65, g);
  for (const sx of [-1.0, 1.0]) box(.1, 2.5, .1, flat('#e8e4dc'), fx + sx, 1.25, fz + 1.15, g);
  const pr = box(2.4, .08, 1.4, flat('#3a2420'), fx, 2.55, fz + .62, g); pr.rotation.x = -.18;
  box(.16, .26, .1, flat('#2a2a2a'), fx + .78, 2.0, fz + .14, g);
  dyn.porchGlow = glow(scene, [fx + .78, 2.0, fz + .3], '#ffc070', .55, .9);
  // windows: left dark, right a faint warm glow
  for (const [sx, lit] of [[-2.0, false], [2.0, true]]) { plane(1.0, 1.1, new THREE.MeshBasicMaterial({ color: lit ? HDR(.7, .45, .2) : HDR(.06, .07, .12) }), fx + sx, 1.6, fz + .11, g);
    for (const [w, h, dx, dy] of [[1.1, .07, 0, .55], [1.1, .07, 0, -.55], [.07, 1.1, -.5, 0], [.07, 1.1, .5, 0], [.05, 1.1, 0, 0]]) box(w, h, .05, flat('#f0ece4'), fx + sx + dx, 1.6 + dy, fz + .13, g); }
  // the door frame and the RED door on a hinge (left side), opening inward (-z)
  for (const [w, h, dx, dy] of [[1.16, .08, 0, 2.12], [.08, 2.16, -.54, 1.06], [.08, 2.16, .54, 1.06]]) box(w, h, .26, flat('#f0ece4'), fx + dx, dy, fz, g);
  dyn.doorPivot = new THREE.Group(); dyn.doorPivot.position.set(fx - .5, 0, fz - .02); g.add(dyn.doorPivot);
  box(1.0, 2.08, .07, flat('#c81a16'), .5, 1.04, 0, dyn.doorPivot);
  for (const [w, h, y] of [[.7, .7, 1.5], [.7, .7, .6]]) box(w, h, .02, flat('#a81410'), .5, y, .045, dyn.doorPivot);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.04, 12, 10), flat('#ffd24a')); knob.position.set(.86, 1.0, .07); dyn.doorPivot.add(knob);
  box(.1, .12, .02, flat('#ffd24a'), .5, 1.75, .05, dyn.doorPivot);   // the "14"
  // inside: a warm hallway behind the door (seen when it opens)
  { const hm = flat('#f0d0a0'); plane(1.6, 2.4, hm, fx, 1.2, fz - 3.1, g); plane(3, 2.4, hm, fx - .8, 1.2, fz - 1.6, g, { ry: Math.PI / 2 }); plane(3, 2.4, hm, fx + .8, 1.2, fz - 1.6, g, { ry: -Math.PI / 2 });
    plane(1.6, 3, flat('#a87a50'), fx, .01, fz - 1.6, g, { rx: -Math.PI / 2 }); plane(1.6, 3, hm, fx, 2.4, fz - 1.6, g, { rx: Math.PI / 2 }); }
  dyn.hallL = new THREE.PointLight('#ffc888', 0, 5, 1.2); dyn.hallL.position.set(fx, 2.0, fz - 1.2);
  // the garden path: flat stones; the third one lifts (dyn.stone3), the key under it
  dyn.stones = STONES.map(([sx, sz], i) => { const s = cyl(.26, .28, .07, flat(i === 2 ? '#9a9aa4' : '#8a8a94'), x0 + sx, .035, sz, g, 18); s.scale.z = .75; return s; });
  dyn.key = new THREE.Group(); scene.add(dyn.key);
  { const gold = new THREE.MeshLambertMaterial({ color: '#ffd24a', emissive: '#6a4a00' }); const ring = new THREE.Mesh(new THREE.TorusGeometry(.022, .007, 8, 18), gold); dyn.key.add(ring);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(.008, .06, .006), gold); sh.position.y = -.05; dyn.key.add(sh);
    for (const [y, w] of [[-.07, .018], [-.055, .012]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, .008, .006), gold); b.position.set(.009 + w / 2 - .004, y, 0); dyn.key.add(b); } }
  dyn.keyGlow = glow(scene, [0, 0, 0], '#ffe08a', .25, 0);
  // fence, hedges, a streetlamp, trees
  for (let i = -8; i <= 8; i++) { if (Math.abs(i) < 1) continue; box(.08, .8, .06, flat('#d8d4cc'), x0 + i * .5, .4, 3.6, g); }
  box(8.4, .06, .04, flat('#d8d4cc'), x0 - 4.5 + 4.2 - .2, .7, 3.6, g).position.x = x0;
  for (const sx of [-3.6, 3.6]) { const h = cyl(.9, 1.0, 1.0, flat('#18301e'), x0 + sx, .5, -1.5, g, 14); h.scale.z = 2.2; }
  cyl(.05, .06, 3.6, flat('#2a2a30'), x0 - 3.0, 1.8, 3.2, g, 8); dyn.streetGlow = glow(scene, [x0 - 3.0, 3.6, 3.2], '#ffc070', .8, .9);
  dyn.laneKey = new THREE.PointLight('#ffb870', 3.5, 9, 1.3); dyn.laneKey.position.set(fx + .7, 2.0, fz + 1.2); dyn.laneKey.castShadow = true; dyn.laneKey.shadow.mapSize.set(1024, 1024); dyn.laneKey.shadow.bias = -.002;
  dyn.laneMoon = new THREE.PointLight('#8aa8ff', 7, 20, 1); dyn.laneMoon.position.set(x0 + 2, 5, 4);
  dyn.laneHemi = new THREE.HemisphereLight('#5a68a8', '#1a2018', .8);
  L.add(dyn.laneKey, dyn.laneMoon, dyn.laneHemi, dyn.hallL);
  shadows(g);
  // rain
  const N = 1200, pos = new Float32Array(N * 6), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  dyn.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#9ab4e8', transparent: true, opacity: .5 })); dyn.rain.frustumCulled = false; dyn.rain.layers.set(1); scene.add(dyn.rain);
}
function rainAt(t, on, cx, cz) {
  dyn.rain.visible = on; if (!on) return;
  const a = dyn.rain.geometry.attributes.position.array, N = a.length / 6;
  for (let i = 0; i < N; i++) { const x = cx + (hash(i, 1) - .5) * 9, z = cz + (hash(i, 2) - .5) * 9, y = 4 - ((t * 7 + hash(i, 3) * 4) % 4); a.set([x, y, z, x - .02, y - .26, z], i * 6); }
  dyn.rain.geometry.attributes.position.needsUpdate = true;
}

// ---------------------------------------------------------------- CAMERA
function cameraPath() {
  const st = X.st, h = X.hosp, hm = X.home, ln = X.lane;
  const k = [
    // the hook: Daniel falls down the stairs (the camera low at the foot of the flight, rolling with the fall)
    K(0, [st - 1.6, .7, 3.4], [st + .2, 1.5, -.6], 54, { creep: .25, drift: .06 }),
    // (black beat, then the white flash) the hospital: the newborn's eyes snap open, a close-up
    K(1.25, [h + WARM[0] + .05, 1.5, WARM[1] + 1.05], [h + WARM[0], 1.14, WARM[1]], 42, { move: 'cut', creep: .15 }),
    // pull back: the doctor and the nurse lean in, puzzled; mom in bed
    K(T(14) + .1, [h + WARM[0] - .1, 1.6, WARM[1] + 4.4], [h + WARM[0] - .1, 1.15, WARM[1] - .2], 52, { dur: 1.2, creep: .05 }),
    // "you just look around": in again on the baby, eyes darting
    K(T(18), [h + WARM[0] + .05, 1.55, WARM[1] + 1.2], [h + WARM[0], 1.14, WARM[1]], 42, { dur: .8, creep: .05 }),
    // the dark staircase: Daniel on the landing, the shadow behind him on the wall (whip in)
    W_(T(25) + .05, [st + .9, 2.2, 3.4], [st + 2.4, 3.3, -.6], 52, { creep: .12, drift: .04 }),
    // "footsteps behind you": push in on his face as the shadow grows
    K(T(30) + .2, [st + 2.1, 3.4, 2.2], [st + 2.4, 3.55, -.4], 44, { dur: 1.0, creep: .1 }),
    // your first word: the toddler on the rug, mom + dad kneeling (whip to the house)
    W_(T(33), [hm - 1.2, 1.0, 3.3], [hm - 1.2, .75, -.3], 50, { creep: .06 }),
    K(T(38) + .1, [hm - .95, .78, 1.5], [hm - .95, .62, -.2], 44, { dur: .6, creep: .06 }),
    K(T(40), [hm - 1.2, 1.1, 3.6], [hm - 1.2, .85, -.3], 52, { dur: .7, creep: .04 }),
    // at four: the kids' table, the wall of drawings fills
    W_(T(47), [hm + KT[0] + .1, 1.2, KT[1] + 3.2], [hm + KT[0] + .4, 1.05, KT[1] - .5], 52, { creep: .08 }),
    // the drawing from above, drawn step by step; the address
    K(T(57) - .1, [hm + KT[0] - .05, 1.18, KT[1] + .2], [hm + KT[0] - .05, .5, KT[1] + .04], 40, { dur: .8, creep: .04, drift: .01 }),
    K(T(70) - .1, [hm + KT[0] - .05, .92, KT[1] + .17], [hm + KT[0] - .05, .5, KT[1] + .1], 38, { dur: .6, creep: .04, drift: .01 }),
    // mom looks it up: a two-shot, then the phone (an insert held in front of the camera)
    K(T(74) - .05, [hm + .2, 1.45, 2.4], [hm + .4, 1.1, -.6], 50, { dur: .7, creep: .05 }),
    K(T(76) + .2, [hm + .2, 1.45, 2.4], [hm + .4, 1.1, -.6], 50, { dur: .3 }),
    // "his name was Daniel": the news; "the exact night you were born": mom looks at you, you stare back
    K(T(99) - .1, [hm + 1.05, .95, 1.4], [hm + 1.05, .78, -.5], 44, { dur: .7, creep: .08 }),
    // NOW YOU'RE NINE: midnight at 14 Willow Lane (whip), the garden path, you kneel at the third stone
    W_(T(105), [ln + 1.4, 1.6, 6.0], [ln + .1, 1.3, -2.6], 50, { creep: .1 }),
    K(T(110) + .1, [ln + .9, .9, STONES[2][1] + 2.0], [ln + .15, .35, STONES[2][1]], 46, { dur: 1.0, creep: .06 }),
    K(T(119), [ln + .25, .95, STONES[2][1] + 2.0], [ln + .42, .4, STONES[2][1]], 44, { dur: .7, creep: .05, drift: .03 }),
    // "you just knew": your face, up close, the key in your hand
    K(T(129), [ln + .35, 1.05, STONES[2][1] + 2.6], [ln + .3, .95, STONES[2][1]], 44, { dur: .6, creep: .06 }),
    // hit like: on the red door, from behind you
    K(T(132), [ln + 1.0, 1.7, .6], [ln + .1, 1.2, -3.0], 50, { dur: .9, creep: .12 }),
    // the door opens: Lily in the doorway, looking down at the key
    K(T(142) + .1, [ln + .2, 1.45, -.5], [ln - .05, 1.35, -3.3], 48, { dur: .6, creep: .08 }),
    K(T(152), [ln + .1, 1.5, -1.25], [ln - .05, 1.5, -3.35], 42, { dur: .6, creep: .06 }),
    // you look up and whisper: on you (from the door side), then both
    K(T(160), [ln - .3, 1.1, -3.1], [ln + .6, .95, -2.2], 46, { dur: .6, creep: .08 }),
    K(T(167), [ln - .25, 1.05, -3.0], [ln + .6, 1.0, -2.2], 40, { dur: .5, creep: .1 }),
    // her face at "it's me", then hold on the two of them to the end
    K(T(169) + .25, [ln + .05, 1.5, -1.4], [ln - .05, 1.5, -3.35], 40, { move: 'whip', dur: .35, creep: .06 }),
    K(T(172) + .6, [ln - .9, 1.2, .3], [ln + .25, 1.45, -2.8], 50, { dur: .9, creep: .1 }),
  ];
  for (const x of k) if (x.move === 'whip') WHIP.push(x.t - (x.dur ?? .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .06 });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.3) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#0a0c18');
  scene.fog = new THREE.Fog('#0a0c18', 30, 120);
  buildStairs(scene); buildHosp(scene); buildHome(scene); buildLane(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.cam = cameraPath();
  for (const k of [.92, T(142), T(169) + .25]) dyn.cam.kick(k, .3);
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['hook', 0], ['boy', 1.25], ['news', T(25)], ['warm', T(33)], ['choice', T(74)], ['flash', T(99)], ['night', T(105)], ['boy', T(139)], ['flash', T(169)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'thunder', { g: 1.2 }); cue(.05, 'fall', { g: 1.1 }); cue(.92, 'thud', { n: 3 }); cue(1.0, 'beep'); cue(1.25, 'sting');
  cue(1.3, 'heart', { dur: 2.5 }); cue(T(25), 'thunder', { g: .7 }); cue(T(29), 'steps', { dur: TE(32) - T(29) + .3, g: .8 }); cue(T(31), 'creak');
  cue(T(39), 'chime'); cue(T(47), 'scratch', { dur: TE(73) - T(47) }); cue(T(70), 'sting'); cue(T(79), 'pin'); cue(T(90), 'click'); cue(T(100), 'heart', { dur: 3.0 }); cue(T(103), 'sting');
  cue(T(105), 'rain', { dur: DUR - T(105) }); cue(T(105) + .1, 'thunder', { g: .6 }); cue(T(111), 'scratch', { dur: .8 }); cue(T(114) + .1, 'glint');
  cue(T(132) + .7, 'click'); cue(T(139), 'creak'); cue(T(139) + .3, 'heart', { dur: TE(169) - T(139) }); cue(T(169) + .25, 'sting'); cue(T(177), 'pin');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale, 0); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .05; }
export function frame(t, ctx) {
  const { cam, scene } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const sx = cam.position.x, where = sx < 50 ? 'st' : sx < 150 ? 'hosp' : sx < 250 ? 'home' : 'lane';
  for (const [n, s] of Object.entries(SETS)) { s.g.visible = s.L.visible = n === where; }
  dyn.baby.visible = where === 'hosp'; dyn.phone.visible = false; dyn.key.visible = where === 'lane'; dyn.keyGlow.visible = where === 'lane';
  dyn.porchGlow.visible = dyn.streetGlow.visible = where === 'lane';
  // the hook's camera: low at the foot of the stairs, it follows Daniel's fall and rolls with it
  const FALL0 = -.25, FALL1 = .92;
  if (t < 1.25) { const k = lin(t, FALL0, FALL1); const fp = fallAt(k);
    cam.position.set(fp.cx + .4, fp.cy + .5 - .2 * k, 3.6 - .4 * k); cam.lookAt(fp.cx, fp.cy, .25); cam.rotateZ(-.12 + .24 * k); cam.fov = 52 - k * 4; cam.updateProjectionMatrix(); }
  if (THUMB) cp.moving = 0;
  cam.updateMatrixWorld();
  for (const c of Object.values(cast)) c.hide();
  let look = { focus: 3, coc: 2.0, range: 1.4, sat: 1.1, lift: [.03, .03, .05], bloom: 1.0, vignette: .35, tint: [1.0, 1.0, 1.0] };
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1);
    if (o.rz) { c.mesh.rotation.z = o.rz; c.caster.rotation.z = o.rz; c.shadow.visible = false; }
    c.draw({ lit: -1, ...p }); return c; };
  const focusOn = (x, y, z, coc = 2.2, range = .9) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const bl = seed => blinkAt(t, seed, [], FPS);
  const talk = (a, b, f = 15) => t > a && t < b ? (Math.sin(t * f) > 0 ? .8 : .15) : 0;

  if (where === 'st') {
    scene.background.set('#06070e'); scene.fog.color.set('#06070e'); scene.fog.near = 6; scene.fog.far = 18;
    // lightning: two hits in the hook, one at "dark staircase"
    const fl = (a) => t > a && t < a + .35 ? (Math.sin((t - a) * 60) > 0 ? 1 : .3) * (1 - (t - a) / .35) : 0;
    const L = Math.max(fl(-.1), fl(.55), fl(T(25) + .2), fl(T(28) + .1));
    dyn.stWin.material.color.setRGB(.12 + 2.2 * L, .14 + 2.2 * L, .3 + 2.4 * L); dyn.stMoon.intensity = 3 + 22 * L; dyn.stHemi.intensity = .9 + 1.5 * L;
    if (t < 1.25) {
      // the fall: tumbling down the flight, arms flung out
      const k = lin(t, FALL0, FALL1), f = fallAt(k);
      put('daniel', f.x, f.y + .15, .25, { expr: 'surprised', mouth: 1, armL: [150 + 30 * Math.sin(t * 20), 40], armR: [160 + 20 * Math.cos(t * 18), 30], sweat: 1 }, { rz: f.rz });
      dyn.shadowFig.visible = true; dyn.shadowFig.position.set(X.st + 3.4, ST.land + 1.2, -1.13); dyn.shadowFig.scale.setScalar(1.1);
      focusOn(f.cx, f.cy, .25, 1.6, 2.0);
      if (t > .92) look.flash = 0;
    } else {
      // on the landing; the shadow grows on the wall behind him as the footsteps come
      const grow = ramp(t, T(29), TE(32));
      dyn.shadowFig.visible = true; dyn.shadowFig.position.set(X.st + 3.6 - grow * .5, ST.land + 1.1 + grow * .2, -1.13); dyn.shadowFig.scale.setScalar(.8 + grow * .7);
      const turn = t > T(31) + .1;
      put('daniel', X.st + 2.2, ST.land, -.5, { expr: turn ? 'surprised' : 'worried', look: turn ? .9 : -.3, lookY: turn ? -.1 : .35, blink: turn ? 0 : bl(2), sweat: turn ? 1 : 0, mouth: turn ? .6 : 0 });
      focusOn(X.st + 2.2, ST.land + 1.4, -.5, 1.8, 1.4);
    }
    look.tint = [.85, .9, 1.15]; look.sat = .8; look.vignette = .65; look.lift = [.01, .01, .04];
  }

  if (where === 'hosp') {
    scene.background.set('#e8f0ee'); scene.fog.color.set('#e8f0ee'); scene.fog.near = 30; scene.fog.far = 120;
    const bx = X.hosp + WARM[0], bz = WARM[1];
    // the newborn: eyes snap open at 1.35, look around
    const open = t > 1.38, lk = t > T(15) ? Math.sin(t * 2.6) * .9 : t > 2.2 ? Math.sin(t * 1.4) * .4 : 0;
    dyn.baby.set(open ? 1 : 0, 'calm', lk, 0);
    dyn.baby.position.set(bx, 1.21, bz + .02); dyn.baby.rotation.set(-.35, 0, 0);
    dyn.baby.lookAt(cam.position.x, 1.21 + (cam.position.y - 1.21) * .3, cam.position.z);
    dyn.mon.paint(Math.floor(t * 12), t, 'baby');
    // the doctor (left of the warmer) and the nurse (right), leaning in; mom sitting up in bed behind
    const puzzled = t > T(9);
    put('doc', bx - .72, 0, bz + .15, { expr: puzzled ? 'surprised' : 'smile', look: .55, lookY: .3, blink: bl(3), tilt: puzzled ? 8 : 4, armR: [60, 30] });
    put('nurse', bx + .75, 0, bz + .1, { expr: puzzled ? 'worried' : 'smile', look: -.55, lookY: .3, blink: bl(4), tilt: -6, armL: puzzled ? [140, 30] : undefined });
    put('momSit', X.hosp + BED[0], .55, BED[1] - .2, { expr: puzzled ? 'worried' : 'smile', look: .5, blink: bl(5), sweat: 1 });
    focusOn(bx, 1.2, bz, t < T(14) || t > T(18) ? 1.6 : 2.2, .8);
    if (t > 1.25 && t < 1.55) look.flash = 1 - (t - 1.25) / .3;
    look.tint = [1.0, 1.0, .98]; look.bloom = .5;
  }

  if (where === 'home') {
    scene.background.set('#f4e8d8'); scene.fog.color.set('#f4e8d8'); scene.fog.near = 30; scene.fog.far = 120;
    const hm = X.home;
    if (t < T(47) - .2) {
      // the first word: the toddler on the rug; mom and dad kneel ("say mama!"), then look at each other
      const said = t > T(39);
      put('tod', hm - 1.0, 0, -.1, { expr: said ? 'talk' : 'smile', look: said ? 0 : .3, blink: bl(6), mouth: talk(T(39), TE(39)), armL: [140, 30] });
      put('mom', hm - 1.75, 0, .15, { expr: said ? 'surprised' : 'grin', look: said ? (t > T(41) ? .9 : .4) : .5, lookY: .3, blink: bl(7), tilt: 10, mouth: talk(T(33), T(36)) }, { scale: .9 });
      put('dad', hm - .3, 0, .2, { expr: said ? 'surprised' : 'smile', look: said ? (t > T(41) ? -.9 : -.4) : -.5, lookY: .3, blink: bl(8), tilt: -8 }, { scale: .9 });
      focusOn(hm - 1.0, .7, -.1, 1.6, 1.4);
    } else if (t < T(74) - .3) {
      // at four: you at the kids' table, drawing; the wall fills up behind you
      const k = lin(t, T(57) - .2, T(73));
      dyn.paper.paint(Math.round(k * 60), k, true);
      const n = Math.round(lerp(2, 28, ramp(t, T(47), T(57))));
      dyn.walls.forEach((m, i) => m.visible = i < n);
      put('kid4', hm + KT[0] - .05, 0, KT[1] + .55, { expr: 'focused', look: 0, lookY: .7, blink: bl(9), propR: 'pen', armR: [40 + 20 * Math.sin(t * 9), 30], tilt: 6 });
      focusOn(hm + KT[0], .6, KT[1], 1.6, 1.0);
      if (t > T(70)) { look.vignette = .5; }
    } else {
      // mom looks it up (phone); the news; she looks at you (the drawing in your hands)
      dyn.walls.forEach(m => m.visible = true); dyn.paper.paint(60, 1, true);
      const ins = (t > T(76) + .2 && t < T(99) - .3);
      const momX = hm + .5, momZ = -.6, kidX = hm + 1.05, kidZ = -.55;
      put('mom', momX, 0, momZ, { expr: t > T(94) ? 'surprised' : t > T(79) ? 'worried' : 'focused', look: t > T(99) ? .9 : -.1, lookY: t < T(99) ? .55 : .2, blink: t > T(99) ? 0 : bl(7), propR: 'phone', armR: [70, 40], sweat: t > T(99) ? 1 : 0 });
      put('kid4', kidX, 0, kidZ, { expr: t > T(99) ? 'stare' : 'neutral', look: t > T(99) ? 0 : -.6, blink: t > T(99) ? 0 : bl(9), propL: 'paper', armL: [60, 30] });
      if (ins) {
        // the phone in front of the camera: the map, then the news
        dyn.phone.visible = true;
        const q = ramp(t, T(76) + .2, T(76) + .6), fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
        dyn.phone.position.copy(cam.position).add(fwd.multiplyScalar(.27)).add(up.multiplyScalar(-.16 * (1 - q) + .005)); dyn.phone.quaternion.copy(cam.quaternion); dyn.phone.rotateZ(-.04 + .01 * Math.sin(t * 2));
        dyn.screen.paint(t > T(90) - .15 ? 'news' : 'map', t > T(90) - .15 ? 'news' : 'map');
        focusOn(dyn.phone.position.x, dyn.phone.position.y, dyn.phone.position.z, 2.6, .25);
      } else focusOn(t > T(99) ? kidX : momX, .9, momZ, 1.6, 1.2);
      if (t > T(99)) { look.vignette = .55; look.sat = .9; }
    }
    look.tint = [1.03, 1.0, .96];
  }

  if (where === 'lane') {
    scene.background.set('#070a16'); scene.fog.color.set('#0a0e1c'); scene.fog.near = 6; scene.fog.far = 26;
    rainAt(t, true, X.lane + .3, 0);
    const lx = X.lane, s3 = STONES[2];
    // the third stone lifts; the key glints under it; you hold it up
    const lift = ramp(t, T(113), T(116));
    dyn.stones[2].position.set(lx + s3[0] + .32 * lift, .035 + .12 * Math.sin(Math.PI * Math.min(1, lift)) + .02 * lift, s3[1] + .05 * lift); dyn.stones[2].rotation.z = -1.1 * lift;
    const kneel = t < T(129) - .2;
    const youX = lx + .5, youZ = s3[1] + .1;
    // the door: opens at "opens" (inward), the hall light comes on
    const op = ramp(t, T(141) - .1, T(142) + .3);
    dyn.doorPivot.rotation.y = op * 1.45; dyn.hallL.intensity = op * 5;
    const atDoor = t > T(132);
    const kPos = atDoor ? [lx + .6, -2.2] : kneel ? [youX, youZ] : [lx + .3, s3[1] + .05];
    const walk = atDoor && t < T(139);
    const kp = walk ? [lerp(lx + .3, kPos[0], ramp(t, T(132), T(138))), lerp(s3[1] + .05, kPos[1], ramp(t, T(132), T(138)))] : kPos;
    // the key: under the stone, in your hand
    let keyP;
    if (t < T(116)) keyP = V(lx + s3[0], .07, s3[1]);
    else if (kneel) { const c = cast.kid9k; keyP = V(youX - .05, .55 + .05 * Math.sin(t * 2), youZ + .25); }
    else keyP = V(kp[0] - .1, .78, kp[1] + .22);
    dyn.key.position.copy(keyP); dyn.key.rotation.set(0, t * .8, .3);
    dyn.keyGlow.position.copy(keyP); dyn.keyGlow.material.opacity = t > T(114) ? .55 + .25 * Math.sin(t * 6) : 0;
    if (kneel) put('kid9k', youX, 0, youZ, { expr: t > T(116) ? 'stare' : 'focused', look: t > T(122) ? .2 : -.4, lookY: t < T(122) ? .7 : -.1, blink: bl(10), armR: t > T(110) && t < T(116) ? [30 + 25 * Math.sin(t * 8), 30] : [100, 40], armL: [20, 20] });
    else put('kid9', kp[0], 0, kp[1], { expr: t > T(160) ? 'talk' : 'stare', look: t > T(160) ? -.1 : 0, lookY: t > T(160) ? -.5 : 0, blink: t > T(160) ? 0 : bl(10), mouth: talk(T(167), TE(169), 9) * .5, armR: [80, 40], bob: walk ? -Math.abs(Math.sin(t * 9)) * 10 : 0, back: t > T(132) && t < T(160) });
    // Lily in the doorway (inside, on the threshold)
    if (op > .2) { const pale = ramp(t, T(152), T(154) + .3);
      put('lily', lx - .05, 0, DOOR[1] - .35, { expr: t > T(169) + .25 ? 'surprised' : t > T(152) ? 'stare' : 'neutral', look: 0, lookY: .55, blink: t > T(150) ? 0 : bl(11), mouth: talk(T(155), TE(159)) + (t > T(169) + .25 ? .6 : 0), sweat: pale > .5 ? 1 : 0, armL: t > T(169) + .25 ? [150, 30] : undefined },
        { tint: [1 - .15 * pale, 1 - .08 * pale, 1 + .02 * pale] }); }
    focusOn(...(t > T(139) && (t < T(160) || t > T(169) + .2) ? [lx, 1.5, DOOR[1] - .35] : [kp[0], .8, kp[1]]), 1.8, 1.2);
    look.tint = [.88, .92, 1.12]; look.sat = .9; look.vignette = .55;
    if (t > T(105) && t < T(105) + .3) look.flash = .35 * (1 - (t - T(105)) / .3);
  } else dyn.rain.visible = false;

  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}
// the fall: k 0..1 from the landing edge down to the foot of the flight; the card tumbles (rz) as it goes
function fallAt(k) {
  const x = lerp(1.5, -1.7, k), y = stepTop(x) + .25 * Math.abs(Math.sin(k * Math.PI * 4)) * (1 - k);
  const rz = 1.2 + k * 4.4, cy = y + .95;                       // keep the card's middle above the steps
  return { x: X.st + x + Math.sin(rz) * .89, y: cy - Math.cos(rz) * .89, rz, cx: X.st + x, cy };
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  // black beat after the fall (with the monitor's flat line), then the white flash (look.flash in the hospital)
  if (t > .92 && t < 1.3) { g.save(); g.globalAlpha = t < 1.0 ? (t - .92) / .08 : 1; g.fillStyle = '#000'; g.fillRect(0, 0, Wd, H);
    g.globalAlpha = 1; g.strokeStyle = '#3aff8a'; g.lineWidth = 6 * s; g.shadowColor = '#3aff8a'; g.shadowBlur = 20 * s; g.beginPath();
    for (let x = 0; x <= Wd; x += 8) { const u = x / Wd, b = u > .44 && u < .52 && t > 1.0 ? Math.sin((u - .44) / .08 * Math.PI * 2) * 140 * s : 0; x ? g.lineTo(x, H * .45 - b) : g.moveTo(x, H * .45 - b); } g.stroke(); g.restore(); }
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#0c1424'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.35 - .35 * Math.min(1, k * 5), a: Math.min(1, k * 10, (1 - k) * 4) }; };
  const win = (a, b, fi = 6, fo = 5) => t > a && t < b ? Math.min(1, (t - a) * fi, (b - t) * fo) : 0;
  // the title, slammed in on frame 0 (shakes with the fall)
  { const a = t < T(9) ? 1 : Math.max(0, 1 - (t - T(9)) * 4); if (a > 0) { const sh = t < .92 ? Math.sin(t * 70) * 6 : 0, sc = t < .15 ? 1.25 - t / .15 * .25 : 1;
    g.save(); g.translate(sh * s, 0); txt('WHAT IF YOU WERE BORN', Wd * .5, H * .155, 62 * sc, '#ffffff', a); txt('REMEMBERING YOUR', Wd * .5, H * .203, 62 * sc, '#ffffff', a); txt('PAST LIFE?', Wd * .5, H * .262, 96 * sc, '#ff4a3a', a); g.restore(); } }
  if (t > T(11) && t < T(18)) txt("HE DOESN'T CRY", Wd * .5, H * .3, 74, '#ffd23a', win(T(11), T(18)));
  if (t > T(30) - .1 && t < T(33)) txt('FOOTSTEPS…', Wd * .5, H * .3, 80, '#ff4a3a', win(T(30) - .1, T(33)));
  { const p = pop(T(39), 1.6); if (p) txt('"LILY."', Wd * .5, H * .3, 130 * p.sc, '#ff8ac0', p.a, -.05); }
  if (t > T(41) && t < T(47) - .2) txt('WHO IS LILY?', Wd * .5, H * .3, 84, '#ffffff', win(T(41), T(47) - .2));
  if (t > T(53) && t < T(57) - .2) txt('EVERY. SINGLE. DAY.', Wd * .5, H * .3, 76, '#ffd23a', win(T(53), T(57) - .2));
  { const p = pop(T(79) + .05, 1.6); if (p) txt("IT'S REAL", Wd * .5, H * .3, 120 * p.sc, '#ff4a3a', p.a, -.06); }
  if (t > T(96) && t < T(99) - .3) txt('VANISHED: MARCH 3', Wd * .5, H * .3, 74, '#ff4a3a', win(T(96), T(99) - .3));
  if (t > T(99) && t < T(105) - .1) { const a = win(T(99), T(105) - .1); txt('VANISHED: MARCH 3', Wd * .5, H * .27, 64, '#ff4a3a', a); txt('YOU WERE BORN: MARCH 3', Wd * .5, H * .32, 64, '#ffd23a', Math.min(a, (t - T(102)) * 5)); }
  if (t > T(108) && t < T(112)) txt('00:00', Wd * .5, H * .3, 120, '#ff4a3a', win(T(108), T(112)));
  if (t > T(117) && t < T(123)) txt('THE THIRD STONE', Wd * .5, H * .3, 78, '#ffd23a', win(T(117), T(123)));
  if (t > T(123) && t < T(132)) txt('NOBODY TOLD YOU', Wd * .5, H * .3, 78, '#ffffff', win(T(123), T(132)));
  if (t > T(155) && t < T(160)) txt('"Where did you get that?"', Wd * .5, H * .3, 64, '#ffe0a8', win(T(155), T(160)));
  // the age counter (top right): ?? in Daniel's scenes, then 0, 1, 4, 9
  { const age = t < 1.25 || (t > T(25) - .2 && t < T(33)) ? null : t < T(33) ? 'DAY 1' : t < T(47) ? 'AGE 1' : t < T(105) ? 'AGE 4' : 'AGE 9';
    const w = 300 * s, x0 = Wd * .95 - w, y0 = H * .045;
    g.save(); g.fillStyle = 'rgba(12,20,36,.82)'; g.beginPath(); g.roundRect(x0, y0, w, 92 * s, 24 * s); g.fill();
    g.font = `900 ${42 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = age ? '#ffd23a' : '#ff4a3a'; g.fillText(age || 'DANIEL, 34', x0 + w / 2, y0 + 48 * s); g.restore(); }
  drawBadge(g, Wd, H, 'WHAT IF #15');
  drawCta(g, t, T(123) - .2, Wd, H, 'Follow, the full story is on the channel', { y: .25 });
  // like (before the door)
  { const a0 = T(132), a1 = T(139), clk = T(133) + .25; if (t > a0 && t < a1) {
    const k = Math.min(1, (t - a0) * 4, (a1 - t) * 5), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .3); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#0c1424'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#0c1424'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore(); } }
  // the end: the full story
  if (t > T(169) + .3 && t < T(170)) txt('"Lily… it\'s me."', Wd * .5, H * .3, 72, '#ffe0a8', win(T(169) + .3, T(170)));
  drawPart2(g, t, T(177), Wd, H, { text: 'FULL STORY', sub: 'ON MY CHANNEL', y: .2 });
}
