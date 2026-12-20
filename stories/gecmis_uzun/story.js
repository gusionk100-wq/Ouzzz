// gecmis_uzun ("What If You Were Born Remembering Your Past Life?", the LONG 16:9 video, ~332 s). Built from the Short `gecmis`
// (its helpers and four sets are copied in) plus three new sets. Only the set the camera is in is visible, with its own lights:
//   STAIRS (x 0)   Daniel's house at night: the staircase, lightning, the shadow; the fall; the argument with Mark.
//   HOSP   (x 100) the delivery room: the newborn who does not cry; later he cries ("woke up crying ... as a baby").
//   HOME   (x 200) your house: rug + window onto the hills, the kids' table and the wall of drawings, your bed, the birthday cake.
//   LANE   (x 300) 14 Willow Lane: midnight rain (the red door, the third stone, Lily) or a sunny dream (little Lily in the garden);
//                  the road in front, dad's car drives up.
//   ROOM   (x 400) Daniel's bedroom upstairs: the window, the floorboards (the third one lifts), his desk with the papers, Lily's
//                  little bed (the lullaby memory). Night (memories) or dusty day (now).
//   CLASS  (x 500) the classroom: the teacher shows your parents the drawing.
//   LAKE   (x 600) the lake behind Mark's house at night: police lights, a car pulled up out of the water, Mark arrested.
// Words by index T(i). No hard cuts (whips and glides); black beats are overlays.
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow } from '/engine/src/fx.js';
import { drawBadge, drawCta } from '/engine/src/engage.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, card, hash } from '/stories/misir/lib.js';
import { babyCard, screenCard, eggFace, drawMonitor } from '/stories/iq/sets.js';
import { D } from '/engine/src/vista.js';
import { rng, woodTex } from '/engine/src/paint.js';

export const NAME = 'gecmis_uzun';
export const FPS = 30;
export const SIZE = [1920, 1080];
export const CAPTION = { y: .86 };
export let DUR = 334;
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
const K9 = { hat: 'hair', hairColor: '#5a3a22', boots: '#f2f2f2' };
export const LOOK = {
  daniel: { hat: 'hair', hairColor: '#4a2e1e', cloth: '#5a6a8a', clothDark: '#3a4664', pocket: true, height: 1.78 },
  danielSit: { hat: 'hair', hairColor: '#4a2e1e', cloth: '#5a6a8a', clothDark: '#3a4664', body: 'sit', height: 1.4 },
  mark: { hat: 'hair', hairColor: '#1a1210', cloth: '#7a2e24', clothDark: '#521c16', beard: '#1a1210', beardLen: .5, height: 1.84 },
  doc: { hat: 'hair', hairColor: '#8a8a90', cloth: '#f2f4f8', clothDark: '#c8ccd8', glasses: true, height: 1.76 },
  nurse: { hat: 'long', hatBack: true, hairColor: '#2a1a14', cloth: '#5ac0b8', clothDark: '#3a8a84', height: 1.62 },
  mom: { hat: 'long', hatBack: true, hairColor: '#7a4a2a', cloth: '#e88aa8', clothDark: '#b85a7a', height: 1.66 },
  momSit: { hat: 'long', hatBack: true, hairColor: '#7a4a2a', cloth: '#e88aa8', clothDark: '#b85a7a', body: 'sit', height: 1.3 },
  momBed: { hat: 'long', hatBack: true, hairColor: '#7a4a2a', cloth: '#bcd8f0', clothDark: '#8aa8c8', body: 'sit', height: 1.3 },
  dad: { hat: 'hair', hairColor: '#2a1a14', cloth: '#3a8a5a', clothDark: '#266040', height: 1.8 },
  teacher: { hat: 'bob', hatBack: true, hairColor: '#c88a3a', cloth: '#c8a040', clothDark: '#987420', glasses: true, height: 1.7 },
  tod: { hat: 'hair', hairColor: '#5a3a22', cloth: '#f0c83a', clothDark: '#c09a1a', height: .82 },
  kid3: { hat: 'hair', hairColor: '#5a3a22', cloth: '#5ac07a', clothDark: '#3a8a54', height: .92 },
  kid4: { ...K9, cloth: '#e85a4a', clothDark: '#b03a2e', height: 1.02 },
  kid4s: { hat: 'hair', hairColor: '#5a3a22', cloth: '#e85a4a', clothDark: '#b03a2e', body: 'sit', height: .85 },
  kid7: { hat: 'hair', hairColor: '#5a3a22', cloth: '#f0f0f8', clothDark: '#b8b8c8', body: 'sit', height: 1.0 },
  kid9: { ...K9, cloth: '#2a5ab8', clothDark: '#1a3a84', pocket: true, height: 1.3 },
  kid9k: { hat: 'hair', hairColor: '#5a3a22', cloth: '#2a5ab8', clothDark: '#1a3a84', body: 'sit', height: 1.02 },
  kid10: { ...K9, cloth: '#8a5ad8', clothDark: '#5e3aa0', height: 1.38 },
  lily: { hat: 'long', hatBack: true, hairColor: '#e0a850', cloth: '#8a6ad8', clothDark: '#5e44a0', necklace: '#ffd24a', height: 1.66 },
  lilySit: { hat: 'long', hatBack: true, hairColor: '#e0a850', cloth: '#8a6ad8', clothDark: '#5e44a0', necklace: '#ffd24a', body: 'sit', height: 1.3 },
  lilyKid: { hat: 'long', hatBack: true, hairColor: '#f0c060', cloth: '#ffd0e0', clothDark: '#e0a0b8', skirt: '#ff8ab0', boots: '#ffffff', height: .95 },
  lilyBed: { hat: 'long', hatBack: true, hairColor: '#f0c060', cloth: '#ffd0e0', clothDark: '#e0a0b8', body: 'sit', height: .8 },
  cop1: { hat: 'police', cloth: '#1a2a5a', clothDark: '#101a3a', height: 1.8 },
  cop2: { hat: 'police', cloth: '#1a2a5a', clothDark: '#101a3a', glasses: true, height: 1.74 },
};
const X = { st: 0, hosp: 100, home: 200, lane: 300, room: 400, cls: 500, lake: 600 };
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
  const L1 = dyn.hospL = new THREE.PointLight('#f4fbff', 3.2, 14, 1); L1.position.set(x0, 2.7, 0); L1.castShadow = true; L1.shadow.mapSize.set(1024, 1024); L1.shadow.bias = -.002; L1.shadow.normalBias = .04;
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
  dyn.homeWin = plane(1.3, 1.1, new THREE.MeshBasicMaterial({ color: HDR(1.25, 1.4, 1.55) }), x0 - 1.6, 1.55, -2.78, g);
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
  const L1 = dyn.homeL = new THREE.PointLight('#fff0d8', 5, 13, 1); L1.position.set(x0, 2.6, .3); L1.castShadow = true; L1.shadow.mapSize.set(1024, 1024); L1.shadow.bias = -.002; L1.shadow.normalBias = .04;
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
  dyn.laneGrass = plane(40, 40, painted(grass), x0, 0, 0, g, { rx: -Math.PI / 2 });
  // the night sky behind (a big dark plane) with a moon glow
  dyn.laneSky = plane(80, 30, new THREE.MeshBasicMaterial({ color: HDR(.05, .07, .16), fog: false }), x0, 10, -18, g);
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


// ---------------------------------------------------------------- additions to HOME and LANE
function hillsTex(night) {
  const [c, g] = cv(512, 420), gr = g.createLinearGradient(0, 0, 0, 420);
  gr.addColorStop(0, night ? '#0a1030' : '#7ab8ec'); gr.addColorStop(1, night ? '#2a3264' : '#e0f0ff'); g.fillStyle = gr; g.fillRect(0, 0, 512, 420);
  if (night) { const R = rng(4); g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) g.fillRect(R() * 512, R() * 200, 2, 2); g.fillStyle = '#f0f2ff'; g.beginPath(); g.arc(380, 80, 26, 0, 6.29); g.fill(); }
  for (const [y, col, a] of [[250, night ? '#1a2a3a' : '#7aa870', 60], [300, night ? '#14202a' : '#5a9a5a', 40]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, 420);
    for (let x = 0; x <= 512; x += 16) g.lineTo(x, y - a * Math.sin(x / 512 * Math.PI * 2 + y)); g.lineTo(512, 420); g.fill(); }
  // a tiny house with a red dot of a door on the far hill (where she is)
  g.fillStyle = night ? '#3a3040' : '#e8dcc0'; g.fillRect(150, 196, 26, 18); g.fillStyle = night ? '#2a2030' : '#7a4a3a'; g.beginPath(); g.moveTo(146, 196); g.lineTo(163, 184); g.lineTo(180, 196); g.fill();
  g.fillStyle = '#d0201a'; g.fillRect(160, 204, 6, 10);
  return tx(c);
}
const KBED = [2.55, .7];                // your bed (x, z): along the right wall, head toward -z
function buildHome2(scene) {
  const { g, L } = SETS.home, x0 = X.home;
  dyn.hillsDay = hillsTex(false); dyn.hillsNight = hillsTex(true);
  dyn.homeWin.material = new THREE.MeshBasicMaterial({ map: dyn.hillsDay });
  // your bed: frame, mattress, pillow, a blanket; a bedside lamp (night)
  box(1.0, .3, 2.0, flat('#c89a6a'), x0 + KBED[0], .15, KBED[1], g); box(.94, .14, 1.94, flat('#ffffff'), x0 + KBED[0], .37, KBED[1], g);
  box(1.0, .7, .08, flat('#a87a4a'), x0 + KBED[0], .35, KBED[1] - 1.0, g); box(.6, .1, .35, flat('#f4f4ff'), x0 + KBED[0], .48, KBED[1] - .75, g);
  box(.96, .1, 1.3, flat('#5a8ad8'), x0 + KBED[0], .46, KBED[1] + .32, g);
  box(.4, .5, .4, flat('#a87a4a'), x0 + KBED[0] - .7, .25, KBED[1] - 1.0, g); cyl(.1, .14, .24, flat('#ffe0a0'), x0 + KBED[0] - .7, .62, KBED[1] - 1.0, g, 14);
  dyn.bedLamp = new THREE.PointLight('#ffc070', 0, 4, 1.4); dyn.bedLamp.position.set(x0 + KBED[0] - .7, .9, KBED[1] - .8); L.add(dyn.bedLamp);
  dyn.bedGlow = glow(scene, [x0 + KBED[0] - .7, .66, KBED[1] - .95], '#ffc070', .4, 0);
  // the birthday cake on the kids' table, its candle flame
  dyn.cake = new THREE.Group(); g.add(dyn.cake);
  cyl(.16, .16, .14, flat('#f8d8e0'), x0 + KT[0] + .25, .57, KT[1] + .05, dyn.cake, 24); cyl(.17, .17, .03, flat('#f4a8c0'), x0 + KT[0] + .25, .65, KT[1] + .05, dyn.cake, 24);
  for (const dx of [-.06, 0, .06]) cyl(.008, .008, .07, flat('#5ab0e8'), x0 + KT[0] + .25 + dx, .7, KT[1] + .05, dyn.cake, 6);
  dyn.flame = glow(scene, [x0 + KT[0] + .25, .76, KT[1] + .05], '#ffc070', .16, 0);
}
function buildLane2(scene) {
  const { g } = SETS.lane, x0 = X.lane;
  // the road in front of the fence and dad's car
  const asph = (() => { const [c, gg] = cv(256, 256); gg.fillStyle = D('#3a3a42'); gg.fillRect(0, 0, 256, 256); const R = rng(6); for (let i = 0; i < 500; i++) { gg.fillStyle = D(R() < .5 ? '#46464e' : '#2e2e36'); gg.fillRect(R() * 256, R() * 256, 3, 3); }
    gg.fillStyle = '#e8e0c0'; gg.fillRect(0, 124, 80, 8); gg.fillRect(128, 124, 80, 8); return tx(c, [12, 1]); })();
  plane(60, 3.2, painted(asph), x0, .012, 5.6, g, { rx: -Math.PI / 2 });
  dyn.car = makeCar(scene, '#7a9ad0'); dyn.carL = new THREE.PointLight('#fff2c0', 0, 8, 1.2); scene.add(dyn.carL);
  dyn.roadL = new THREE.PointLight('#ffc070', 5, 12, 1.2); dyn.roadL.position.set(x0 - 3.0, 3.3, 3.6); SETS.lane.L.add(dyn.roadL);
}
function makeCar(scene, col) {
  const car = new THREE.Group(); scene.add(car);
  const paint = flat(col), dark = flat('#2a2a30'), glassM = new THREE.MeshLambertMaterial({ color: '#2a3a5a' });
  box(4.4, .7, 1.9, paint, 0, .68, 0, car); box(2.5, .6, 1.8, glassM, .15, 1.33, 0, car); box(2.6, .08, 1.84, paint, .15, 1.66, 0, car);
  for (const [x, z] of [[-1.45, .85], [-1.45, -.85], [1.45, .85], [1.45, -.85]]) { const w = cyl(.36, .36, .24, dark, x, .36, z, car, 16); w.rotation.x = Math.PI / 2; }
  box(.06, .16, .5, flat('#fff2c0'), -2.21, .82, .55, car); box(.06, .16, .5, flat('#fff2c0'), -2.21, .82, -.55, car);
  box(.06, .16, .4, flat('#ff3a3a'), 2.21, .85, .6, car); box(.06, .16, .4, flat('#ff3a3a'), 2.21, .85, -.6, car);
  car.door = new THREE.Group(); car.door.position.set(-.6, 0, .96); car.add(car.door); box(1.1, .95, .05, paint, .55, .95, 0, car.door);
  car.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return car;
}

// ---------------------------------------------------------------- ROOM (x 400): Daniel's bedroom upstairs
const BOARDS = 9, BW = .34;              // floorboards along x from the window wall (x -2.2): the third board = index 2
function buildRoom(scene) {
  const { g, L } = newSet(scene, 'room'), x0 = X.room;
  room(g, x0, 4.6, 4.4, 2.6, (w, h) => painted(stripeTex('#d8c8e0', '#cebedb', [w / 1.4, 1])), flat('#5a3a26'), flat('#efe8f0'));
  // the floor: separate boards running along z; the third one from the window (left wall) can lift
  dyn.boards = [];
  for (let i = 0; i < 14; i++) { const x = x0 - 2.3 + BW / 2 + i * BW, m = flat(i % 2 ? '#8a5e3e' : '#7e5436');
    if (i !== 2) { dyn.boards.push(box(BW - .012, .04, 4.4, m, x, .02, 0, g)); continue; }
    box(BW - .012, .04, 2.0, m, x, .02, -1.2, g); box(BW - .012, .04, 1.1, m, x, .02, 1.65, g);
    dyn.board3 = box(BW - .012, .04, .9, m, x, .02, .6, g); }
  // the hole under it, the letter in it
  box(BW - .04, .01, .86, flat('#140c08'), x0 - 2.3 + BW / 2 + 2 * BW, .001, .6, g);
  dyn.letter = box(.2, .012, .14, flat('#f4ecd8'), x0 - 2.3 + BW / 2 + 2 * BW, .01, .55, g);
  // the window on the left wall, the bed (back), Lily's little bed (right), the desk with papers (right back)
  dyn.roomWin = plane(1.1, 1.2, new THREE.MeshBasicMaterial({ color: HDR(.2, .24, .5) }), x0 - 2.28, 1.45, .6, g, { ry: Math.PI / 2 });
  for (const [w, h, dz, dy] of [[1.2, .07, 0, .6], [1.2, .07, 0, -.6], [.07, 1.2, -.55, 0], [.07, 1.2, .55, 0]]) { const b = box(.05, h, w > .5 ? w : .07, flat('#f4f0e8'), x0 - 2.26, 1.45 + dy, .6 + dz, g); if (w < .5) b.scale.z = 1; }
  box(1.5, .45, 2.0, flat('#8a6a8a'), x0 - .3, .25, -1.2, g); box(1.5, .8, .08, flat('#6a4a5a'), x0 - .3, .4, -2.2, g); box(1.0, .12, .4, flat('#ffffff'), x0 - .3, .52, -1.9, g);
  box(.8, .3, 1.4, flat('#f0c8d8'), x0 + 1.6, .18, 1.0, g); box(.8, .55, .06, flat('#e8a8c0'), x0 + 1.6, .3, .3, g); box(.76, .08, .9, flat('#ff9ac0'), x0 + 1.6, .36, 1.25, g);
  box(1.1, .05, .6, flat('#6a4a2e'), x0 + 1.5, .76, -1.85, g); for (const sx of [-.5, .5]) box(.05, .74, .55, flat('#5a3a22'), x0 + 1.5 + sx, .37, -1.85, g);
  dyn.ledger = screenCard(.42, .3, 400, drawLedger, { gain: 1.0 }); dyn.ledger.paint(1); dyn.ledger.rotation.x = -Math.PI / 2; dyn.ledger.position.set(x0 + 1.5, .79, -1.8); g.add(dyn.ledger);
  dyn.roomL = new THREE.PointLight('#fff0d8', 4, 10, 1); dyn.roomL.position.set(x0, 2.4, .4); dyn.roomL.castShadow = true; dyn.roomL.shadow.mapSize.set(1024, 1024); dyn.roomL.shadow.bias = -.002;
  dyn.roomLamp = new THREE.PointLight('#ffc070', 0, 4, 1.3); dyn.roomLamp.position.set(x0 + 1.0, .9, .6);
  dyn.roomHemi = new THREE.HemisphereLight('#f4f0ff', '#6a5040', .8);
  L.add(dyn.roomL, dyn.roomLamp, dyn.roomHemi);
  // dust motes in the sunbeam (now)
  dyn.motes = []; const R = rng(14); for (let i = 0; i < 40; i++) { const m = glow(scene, [0, 0, 0], '#fff4d8', .025 + R() * .02, 0); m.userData.p = [R(), R(), R(), R()]; dyn.motes.push(m); }
  shadows(g);
}
function drawLedger(g, w, h) {
  g.fillStyle = '#f4f0e0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b8c8e0'; g.lineWidth = 2; for (let y = 50; y < h; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.fillStyle = '#1a1a2a'; g.font = `800 ${w * .06}px "DejaVu Sans", sans-serif`; g.fillText('MOORE FAMILY ACCOUNT', w * .06, 36);
  g.font = `600 ${w * .045}px "DejaVu Sans Mono", monospace`;
  const rows = [['Jan', '- 12,000'], ['Mar', '- 30,000'], ['Jun', '- 48,000'], ['Sep', '- 70,000'], ['Dec', '- 80,000']];
  rows.forEach(([m, v], i) => { g.fillStyle = '#1a1a2a'; g.fillText(m, w * .08, 74 + i * 26); g.fillStyle = '#c8201a'; g.fillText(v, w * .5, 74 + i * 26); });
  g.strokeStyle = '#c8201a'; g.lineWidth = 6; g.beginPath(); g.ellipse(w * .62, h * .86, w * .3, h * .09, -.05, 0, 6.29); g.stroke();
  g.fillStyle = '#c8201a'; g.font = `900 ${w * .07}px "DejaVu Sans", sans-serif`; g.fillText('MISSING: $240,000', w * .36, h * .89);
}

// ---------------------------------------------------------------- CLASS (x 500)
function buildClass(scene) {
  const { g, L } = newSet(scene, 'cls'), x0 = X.cls;
  room(g, x0, 6, 5, 3, (w, h) => painted(stripeTex('#f0e8c8', '#e8dcb8', [w / 1.6, 1])), painted(woodTex({ base: '#b08a5a', plank: 48, rep: [4, 4] })), flat('#f4f0e8'));
  const board = screenCard(2.6, 1.0, 800, (c, w, h) => { c.fillStyle = D('#2a5a44'); c.fillRect(0, 0, w, h); c.strokeStyle = D('#8a6a4a'); c.lineWidth = 18; c.strokeRect(0, 0, w, h);
    c.fillStyle = '#e8f0e8'; c.font = '700 70px "Comic Sans MS", "DejaVu Sans", sans-serif'; c.fillText('A  B  C', 60, 110); c.fillText('1 + 1 = 2', 60, 220); c.fillText('☀', 600, 160); }, { gain: 1.0 });
  board.paint(0); board.position.set(x0 - .6, 1.7, -2.47); g.add(board);
  // tiny desks + chairs, the teacher's desk with the drawing laid on it
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const x = x0 - 2.0 + c * 1.1, z = .4 + r * 1.1; box(.6, .04, .45, flat('#e8b040'), x, .5, z, g); box(.5, .48, .04, flat('#c89030'), x, .25, z - .2, g); box(.32, .04, .32, flat('#4a90e0'), x, .3, z + .4, g); }
  box(1.4, .06, .7, flat('#8a6a4a'), x0 + 1.4, .76, -1.0, g); for (const sx of [-.62, .62]) box(.06, .74, .6, flat('#6a4a2e'), x0 + 1.4 + sx, .37, -1.0, g);
  dyn.clsPaper = screenCard(.42, .3, 512, (c, w, h) => drawKid(c, w, h, 1, true, 3), { gain: 1.0 }); dyn.clsPaper.paint(1); dyn.clsPaper.rotation.x = -Math.PI / 2; dyn.clsPaper.position.set(x0 + 1.35, .795, -.95); g.add(dyn.clsPaper);
  // children's drawings on the side wall (suns, cats) and one with a red door, pinned apart
  for (let i = 0; i < 6; i++) { const m = screenCard(.38, .28, 200, (c, w, h, s) => { c.fillStyle = '#fbf8ef'; c.fillRect(0, 0, w, h); const R = rng(s); c.lineWidth = 6;
      for (let k = 0; k < 6; k++) { c.strokeStyle = ['#e0201a', '#2a6ae0', '#3aa04a', '#ffd23a'][k % 4]; c.beginPath(); c.arc(R() * w, R() * h, 10 + R() * 30, 0, 6.29); c.stroke(); } }, { gain: 1.0 });
    m.paint(i, i + 30); m.position.set(x0 + 1.0 + (i % 3) * .5, 1.9 - Math.floor(i / 3) * .4, -2.47); g.add(m); }
  plane(1.3, 1.1, new THREE.MeshBasicMaterial({ map: hillsTex(false) }), x0 - 2.98, 1.6, .4, g, { ry: Math.PI / 2 });
  const L1 = new THREE.PointLight('#fff4e0', 4.5, 13, 1); L1.position.set(x0, 2.7, .3); L1.castShadow = true; L1.shadow.mapSize.set(1024, 1024); L1.shadow.bias = -.002;
  L.add(L1, new THREE.HemisphereLight('#fff8e8', '#a89070', .9));
  shadows(g);
}

// ---------------------------------------------------------------- LAKE (x 600): the lake behind Mark's old house, at night
function buildLake(scene) {
  const { g, L } = newSet(scene, 'lake'), x0 = X.lake;
  plane(60, 20, flat('#1a2a1a'), x0, 0, 9, g, { rx: -Math.PI / 2 });
  dyn.lakeWater = plane(60, 30, new THREE.MeshLambertMaterial({ color: '#2a4a70' }), x0, -.15, -14, g, { rx: -Math.PI / 2 });
  box(60, .4, 1.2, flat('#3a3226'), x0, -.15, -.6, g);                 // the muddy shore edge
  plane(90, 30, new THREE.MeshBasicMaterial({ color: HDR(.04, .06, .14), fog: false }), x0, 10, -30, g);
  for (let i = 0; i < 18; i++) { const x = x0 - 25 + i * 3, z = -26 - (i % 3) * 2; cyl(.15, .2, 3, flat('#141e14'), x, 1.5, z, g, 6); const c = cyl(.1, 1.3, 3.2, flat('#0e1a10'), x, 3.6, z, g, 8); }
  // Mark's old house across the grass (dark, one lit window)
  box(5, 3, 4, flat('#2a2a34'), x0 + 7, 1.5, 4, g); const rf = box(5.4, .2, 4.4, flat('#1a1418'), x0 + 7, 3.3, 4, g); rf.rotation.z = .1;
  plane(.8, .8, new THREE.MeshBasicMaterial({ color: HDR(.9, .6, .25) }), x0 + 4.48, 1.8, 4, g, { ry: -Math.PI / 2 });
  // the police car, the tow truck's cable, the car being pulled out (rises at "where to look")
  dyn.cop = makeCar(scene, '#f4f4f8'); dyn.cop.position.set(x0 + 2.6, 0, 2.2); dyn.cop.rotation.y = .5;
  dyn.lightBar = []; for (const [dz, col] of [[-.3, '#ff2a2a'], [.3, '#2a6aff']]) { const m = box(.25, .12, .45, new THREE.MeshBasicMaterial({ color: col }), 0, 1.76, dz, dyn.cop); dyn.lightBar.push(m); }
  dyn.copR = new THREE.PointLight('#ff2a2a', 0, 14, 1.2); dyn.copB = new THREE.PointLight('#2a6aff', 0, 14, 1.2);
  dyn.copR.position.set(x0 + 2.6, 2.4, 1.8); dyn.copB.position.set(x0 + 2.6, 2.4, 2.6);
  dyn.sunk = makeCar(scene, '#5a5048'); dyn.sunk.rotation.y = Math.PI / 2 + .2;
  dyn.cable = cyl(.02, .02, 1, flat('#1a1a1a'), 0, 0, 0, g, 6);
  dyn.lakeKey = new THREE.PointLight('#8aa8ff', 10, 30, 1); dyn.lakeKey.position.set(x0 - 2, 6, 6);
  dyn.flood = new THREE.SpotLight('#f4f8ff', 60, 30, .5, .5, 1); dyn.flood.position.set(x0 - 3, 4, 3); dyn.flood.target.position.set(x0 + .5, 0, -3); scene.add(dyn.flood.target);
  L.add(dyn.copR, dyn.copB, dyn.lakeKey, dyn.flood, new THREE.HemisphereLight('#6a7aaa', '#141a14', 1.3));
  shadows(g);
}

// ---------------------------------------------------------------- the inserts held in front of the camera
function drawInsert(g, w, h, mode, k = 1) {
  if (mode === 'drawing') { drawKid(g, w, h, k, true, 3); return; }
  if (mode === 'drawingOld') { drawKid(g, w, h, 1, true, 3); g.fillStyle = 'rgba(240,230,200,.35)'; g.fillRect(0, 0, w, h); return; }
  if (mode === 'letter') {
    g.fillStyle = '#efe4c8'; g.fillRect(0, 0, w, h); const R = rng(8); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(120,90,50,${R() * .12})`; g.fillRect(R() * w, R() * h, 3 + R() * 9, 2 + R() * 5); }
    g.strokeStyle = 'rgba(140,110,70,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h * .5); g.lineTo(w, h * .52); g.stroke();
    g.fillStyle = '#1a1a3a'; g.font = `italic 600 ${w * .07}px "DejaVu Serif", serif`; g.textAlign = 'left';
    const lines = ["If you're reading this,", "I didn't leave.", '', 'Ask Mark.', '', '              — Daniel'];
    lines.slice(0, Math.ceil(k * lines.length)).forEach((l, i) => g.fillText(l, w * .1, h * .2 + i * h * .12));
    return;
  }
  if (mode === 'card') {
    g.fillStyle = '#fdf6ec'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8b0c0'; g.lineWidth = 14; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#f0c040'; g.beginPath(); g.arc(w * .82, h * .22, w * .07, 0, 6.29); g.fill(); g.fillStyle = '#fdf6ec'; g.beginPath(); g.arc(w * .85, h * .2, w * .065, 0, 6.29); g.fill();   // a little moon
    g.fillStyle = '#3a2a4a'; g.textAlign = 'center'; g.font = `italic 700 ${w * .075}px "DejaVu Serif", serif`;
    g.fillText('Goodnight, little moon.', w / 2, h * .5); if (k > .5) g.fillText('Thank you, Dad.', w / 2, h * .66);
    return;
  }
}

// ---------------------------------------------------------------- CAMERA
function cameraPath() {
  const st = X.st, h = X.hosp, hm = X.home, ln = X.lane, rm = X.room, cl = X.cls, lk = X.lake;
  const bx = h + WARM[0], bz = WARM[1], s3 = STONES[2][1], kb = hm + KBED[0];
  const k = [
    // 0: the fall (frame() drives the camera until 1.25), then the red door at midnight
    K(0, [st - 2.25, .57, 2.2], [st - 2.6, .32, .25], 48),
    W_(T(9) + .1, [ln + 2.4, 1.55, 2.6], [ln + .2, 1.15, -2.6], 44, { creep: .08 }),
    K(T(30) - .1, [ln + 1.15, 1.0, -1.25], [ln + .55, .82, -2.05], 38, { dur: .9, creep: .06, drift: .02 }),
    K(T(39), [ln + 1.9, 1.5, .4], [ln + .1, 1.3, -3.1], 44, { dur: .8, creep: .06 }),
    K(T(44) + .2, [ln + .45, 1.5, -1.0], [ln - .05, 1.5, -3.35], 36, { dur: .7, creep: .06 }),
    // "how did a nine-year-old end up here?": pull back through the rain (the rewind)
    K(T(63), [ln + 1.2, 3.0, 8.5], [ln, 1.3, -3.0], 48, { dur: 3.2, creep: .02, drift: .02 }),
    // the night you were born
    W_(T(74) + .1, [bx + .05, 1.55, bz + 1.4], [bx, 1.15, bz], 40, { creep: .1 }),
    K(T(88), [bx + .05, 1.4, bz + .95], [bx, 1.18, bz], 36, { dur: .8, creep: .06 }),
    // the dark staircase: Daniel on the landing, the shadow comes
    W_(T(112), [st + .2, 2.4, 4.2], [st + 2.2, 3.2, -.6], 46, { creep: .1, drift: .04 }),
    K(T(117), [st + 1.8, 3.5, 2.4], [st + 2.3, 3.5, -.5], 40, { dur: .8, creep: .1 }),
    // healthy, perfect: the room, mom and dad
    W_(T(120), [h - .4, 1.7, 4.4], [h - .7, 1.05, -.8], 46, { creep: .06 }),
    // the dream: a sunny 14 Willow Lane, a little girl laughing in the garden
    W_(T(132), [ln + 4.0, 2.2, 7.5], [ln + .6, 1.4, -2.4], 46, { creep: .1 }),
    K(T(148), [ln + 2.5, 1.0, 3.5], [ln + 1.4, .7, .9], 40, { dur: 1.0, creep: .08 }),
    // "who is she?": back on the baby
    W_(T(156), [bx + .05, 1.5, bz + 1.2], [bx, 1.15, bz], 38, { creep: .1 }),
    // the first word: the toddler on the rug, mom kneeling
    W_(T(170), [hm - 1.0, 1.05, 3.0], [hm - 1.1, .65, -.2], 44, { creep: .05 }),
    K(T(178), [hm - .85, .78, 1.6], [hm - .95, .6, -.1], 38, { dur: .6, creep: .06 }),
    K(T(180), [hm - 1.0, 1.05, 3.0], [hm - 1.1, .65, -.2], 44, { dur: .7, creep: .05 }),
    // "you point at the window, toward the hills": over your shoulder to the window
    K(T(189) + .2, [hm - .7, .95, 1.6], [hm - 1.6, 1.4, -2.78], 46, { dur: 1.0, creep: .08 }),
    // by three: humming on the rug, dad comes in and freezes
    W_(T(203), [hm - .6, 1.05, 2.3], [hm - .95, .75, -.2], 44, { creep: .05 }),
    K(T(225) - .2, [hm - .1, 1.55, 2.5], [hm - .2, 1.3, -.3], 40, { dur: .7, creep: .06 }),
    // the memory: Daniel singing to little Lily at bedtime
    W_(T(244), [rm + 1.0, 1.25, 3.4], [rm + 1.4, .8, .8], 42, { creep: .08 }),
    // the drawings start
    W_(T(258), [hm + KT[0] - .2, 1.3, KT[1] + 3.3], [hm + KT[0] + .3, 1.1, KT[1] - .6], 46, { creep: .06 }),
    K(T(278) - .1, [hm + KT[0] - .05, 1.12, KT[1] + .25], [hm + KT[0] - .05, .5, KT[1] + .04], 36, { dur: .8, creep: .03, drift: .01 }),
    // the teacher calls your parents in; the drawing on her desk; the address
    W_(T(288), [cl + .8, 1.6, 3.2], [cl + 1.1, 1.1, -1.0], 46, { creep: .06 }),
    K(T(303), [cl + 1.35, 1.25, -.75], [cl + 1.35, .79, -.96], 36, { dur: .9, creep: .03, drift: .01 }),
    K(T(318) - .1, [cl + 1.35, 1.08, -.8], [cl + 1.35, .79, -.92], 34, { dur: .6, creep: .03, drift: .01 }),
    // that night: you asleep, mom on the edge of the bed with her phone (insert)
    W_(T(322), [kb - 1.9, 1.25, KBED[1] + .5], [kb - .2, .65, KBED[1] + .2], 44, { creep: .06 }),
    K(T(336), [kb - 1.1, 1.15, KBED[1] + 1.4], [kb - .4, .9, KBED[1]], 40, { dur: .7 }),
    // the next morning: she sits on your bed and asks
    K(T(356), [kb - 1.8, 1.2, KBED[1] + 2.6], [kb - .1, .75, KBED[1] - .2], 44, { dur: 1.2, creep: .06 }),
    K(T(372), [kb - .9, .95, KBED[1] + 1.4], [kb + .05, .8, KBED[1] - .3], 38, { dur: .8, creep: .06 }),
    // "walked down the stairs of that house... everything went black" (Daniel going down; black at T(405))
    W_(T(391) + .2, [st + .6, 2.9, 3.0], [st + 1.8, 3.2, -.5], 44, { creep: .1 }),
    // "you woke up crying in a hospital" (the black beat hides the swap)
    K(T(406) + .3, [bx + .05, 1.45, bz + 1.1], [bx, 1.15, bz], 38, { move: 'cut', creep: .12 }),
    // mom cries, dad goes quiet (back home, by the bed)
    W_(T(418), [kb - 2.2, 1.45, KBED[1] + 3.0], [kb - .6, 1.0, KBED[1] - .3], 44, { creep: .06 }),
    // dad searches: his phone (insert) at the table
    W_(T(434), [hm + .3, 1.5, 2.6], [hm + .6, 1.15, -.6], 44, { creep: .05 }),
    K(T(443), [hm + .3, 1.5, 2.6], [hm + .6, 1.15, -.6], 44, { dur: .3 }),
    // "the exact night you were born": dad looks at you
    K(T(489) - .1, [hm + .9, 1.1, 1.4], [hm + 1.05, .9, -.55], 40, { dur: .7, creep: .06 }),
    K(T(511), [hm + 1.05, .95, .9], [hm + 1.05, .82, -.55], 34, { dur: 1.2, creep: .08 }),
    // at seven: the stairs again, the argument; Mark
    W_(T(545), [st + .3, 2.6, 5.2], [st + 2.3, 3.2, -.6], 46, { creep: .08 }),
    K(T(562), [st + 2.0, 3.4, 3.4], [st + 2.6, 3.4, -.5], 44, { dur: 1.0, creep: .08 }),
    K(T(580), [st + 3.0, 3.55, 1.9], [st + 3.15, 3.55, -.5], 36, { dur: .8, creep: .08 }),
    // the papers in his desk
    W_(T(582) + .2, [rm + .9, 1.6, -.1], [rm + 1.5, .9, -1.8], 42, { creep: .06 }),
    K(T(589) - .2, [rm + 1.5, 1.22, -1.55], [rm + 1.5, .79, -1.8], 36, { dur: .7, creep: .03, drift: .01 }),
    // "going to the police in the morning": the landing again; Mark steps in
    W_(T(597), [st + 2.6, 3.3, 3.0], [st + 2.7, 3.4, -.5], 42, { creep: .1 }),
    // you wake up screaming
    W_(T(619), [kb - 1.4, 1.1, KBED[1] + 2.2], [kb, .85, KBED[1] - .4], 42, { creep: .06 }),
    K(T(623) + .2, [kb - 2.4, 1.5, KBED[1] + 3.2], [kb - .5, 1.05, KBED[1] - .3], 46, { dur: .8, creep: .05 }),
    K(T(637), [kb - 1.1, 1.05, KBED[1] + 1.6], [kb - .1, .95, KBED[1] - .3], 38, { dur: .7, creep: .06 }),
    K(T(653), [kb - 2.1, 1.7, KBED[1] + 2.5], [kb - .4, 1.35, KBED[1] - .2], 46, { dur: .8, creep: .06 }),
    // two years later: the car drives up, you get out and walk up the path
    W_(T(667), [ln - 1.5, 1.7, 11.0], [ln - 4.0, .9, 5.6], 46, { creep: .05 }),
    K(T(682), [ln + 2.2, 1.5, 9.0], [ln + .3, .9, 2.5], 46, { dur: 1.2, creep: .05 }),
    // "that's where we came in": the red door, the key
    K(T(698), [ln + 2.4, 1.55, 2.6], [ln + .2, 1.15, -2.6], 44, { dur: 1.2, creep: .08 }),
    K(T(708), [ln + 1.15, 1.0, -1.25], [ln + .55, .82, -2.05], 38, { dur: .8, creep: .06, drift: .02 }),
    // where did the key come from: the third stone (the moment before)
    W_(T(719), [ln + .5, 1.0, s3 + 2.4], [ln + .45, .4, s3], 42, { creep: .06 }),
    K(T(735), [ln + .6, 1.1, s3 + 2.6], [ln + .5, .8, s3], 42, { dur: .7, creep: .06 }),
    // Lily opens the door; 22; grown up without a father
    W_(T(741), [ln + 1.9, 1.5, .4], [ln + .1, 1.3, -3.1], 44, { creep: .06 }),
    K(T(749), [ln + .4, 1.5, -1.0], [ln - .05, 1.5, -3.35], 36, { dur: .8, creep: .06 }),
    K(T(765), [ln + 2.2, 1.4, .8], [ln + .2, 1.1, -2.6], 46, { dur: 1.0, creep: .06 }),
    // you say it: on you from the door side; "goodnight, little moon"
    K(T(776), [ln - .3, 1.1, -3.1], [ln + .6, .95, -2.2], 42, { dur: .8, creep: .06 }),
    // her knees give out: she sits on the step, stares; "Dad?"
    K(T(795) + .2, [ln - 1.4, 1.0, -.6], [ln + .1, .8, -2.6], 44, { dur: .8, creep: .06 }),
    K(T(809), [ln - .5, 1.0, -1.2], [ln - .05, .95, -2.6], 40, { dur: .8, creep: .06 }),
    // "where is Daniel?": the night of the argument, Daniel hides the letter under the floorboard
    W_(T(844), [rm + .2, 1.6, 3.0], [rm - 1.0, 1.0, .5], 46, { creep: .06 }),
    // Lily takes you upstairs (now, dusty, sunlight)
    W_(T(865), [rm + .6, 1.6, 3.0], [rm - .9, .8, .2], 46, { creep: .05 }),
    K(T(872), [rm - .5, 1.25, 2.0], [rm - 1.2, .3, .6], 42, { dur: .8, creep: .05 }),
    // the police reopen the case: the lake at night
    W_(T(892), [lk - 3.0, 2.0, 7.5], [lk, .8, -3.0], 46, { creep: .06 }),
    K(T(905), [lk - 1.0, 1.4, 4.0], [lk + .5, .5, -4.0], 42, { dur: 1.2, creep: .06 }),
    K(T(914), [lk - .6, 1.5, 7.4], [lk + .5, 1.1, 3.8], 42, { dur: 1.0, creep: .06 }),
    // not too late for Lily: on the porch in the sun
    W_(T(924), [ln + 1.6, 1.1, .6], [ln + .2, .85, -2.5], 42, { creep: .06 }),
    // forgetting: your room, the wall of drawings comes down; the old drawing
    W_(T(930), [hm + KT[0] - .2, 1.35, KT[1] + 3.5], [hm + KT[0] + .3, 1.2, KT[1] - .6], 46, { creep: .05 }),
    K(T(960), [hm + KT[0] + .1, 1.0, KT[1] + 1.6], [hm + KT[0], .8, KT[1]], 40, { dur: .9, creep: .05 }),
    // the birthday, the card
    W_(T(984), [hm + KT[0] - .1, 1.25, KT[1] + 2.6], [hm + KT[0] + .1, .85, KT[1]], 42, { creep: .05 }),
    K(T(1006), [hm + KT[0] + .1, 1.1, KT[1] + 2.0], [hm + KT[0] + .05, .95, KT[1] + .2], 36, { dur: .8, creep: .06 }),
    // the end: the red door at midnight again, pulling back
    W_(T(1014), [ln + 1.4, 1.6, 4.5], [ln, 1.3, -3.0], 44, { creep: .04 }),
    K(T(1053), [ln + 2.4, 2.8, 10.0], [ln, 1.5, -3.0], 46, { dur: 8.0 }),
  ];
  for (const x of k) if (x.move === 'whip') WHIP.push(x.t - (x.dur ?? .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .08, drift: .06 });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#0a0c18');
  scene.fog = new THREE.Fog('#0a0c18', 30, 120);
  buildStairs(scene); buildHosp(scene); buildHome(scene); buildLane(scene);
  buildHome2(scene); buildLane2(scene); buildRoom(scene); buildClass(scene); buildLake(scene);
  dyn.ins = screenCard(.32, .24, 640, drawInsert, { gain: 1.05, layer: 1 }); dyn.ins.userData.noShadow = true; scene.add(dyn.ins);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.cam = cameraPath();
  for (const k of [FALL1, T(43), T(406) + .3, T(581), T(743), T(795) + .2]) dyn.cam.kick(k, .3);
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['hook', 0], ['night', T(9)], ['flash', T(57)], ['boy', T(74)], ['flash', T(112)], ['warm', T(120)], ['beach', T(132)], ['boy', T(156)],
    ['warm', T(170)], ['choice', T(224)], ['warm', T(258)], ['class', T(288)], ['night', T(322)], ['choice', T(356)], ['flash', T(391)], ['boy', T(406)],
    ['news', T(434)], ['choice', T(495)], ['flash', T(545)], ['night', T(619)], ['warm', T(661)], ['night', T(667)], ['choice', T(741)], ['warm', T(792)],
    ['flash', T(844)], ['news', T(892)], ['beach', T(924)], ['class2', T(930)], ['warm', T(984)], ['night', T(1014)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  // the hook
  cue(0, 'thunder', { g: 1.2 }); cue(.05, 'fall', { g: 1.1 }); cue(FALL1 - .05, 'thud', { n: 3 }); cue(2.0, 'thunder', { g: .6 });
  // midnight at the red door
  cue(T(9), 'rain', { dur: T(74) - T(9) }); cue(T(30), 'glint'); cue(T(41), 'creak'); cue(T(47), 'sting'); cue(T(51), 'heart', { dur: TE(56) - T(51) + 1 });
  cue(T(64), 'whoosh', { g: .6 }); cue(T(70), 'sting');
  // birth
  cue(T(74) + .3, 'beep'); cue(T(84), 'heart', { dur: 4 }); cue(T(103), 'sting'); cue(T(112), 'thunder', { g: .7 }); cue(T(116), 'steps', { dur: TE(119) - T(116) + .4, g: .8 }); cue(T(119), 'creak');
  cue(T(132), 'birds', { dur: T(156) - T(132) }); cue(T(148), 'laugh', { g: .4 }); cue(T(156), 'sting');
  // childhood
  cue(T(179), 'chime'); cue(T(183), 'laugh', { g: .35 }); cue(T(206), 'lullaby', { dur: T(224) - T(206) }); cue(T(224), 'sting'); cue(T(244), 'lullaby', { dur: T(258) - T(244) });
  cue(T(258), 'scratch', { dur: T(288) - T(258) }); cue(T(318), 'sting'); cue(T(339), 'click'); cue(T(343), 'pin'); cue(T(352), 'sting');
  cue(T(383), 'chime'); cue(T(390), 'chime'); cue(T(392), 'steps', { dur: T(405) - T(392), g: .7 }); cue(T(405), 'thud', { n: 1 }); cue(T(406) + .3, 'cry', { dur: 3.5 });
  cue(T(443), 'click'); cue(T(459), 'sting'); cue(T(485), 'heart', { dur: TE(494) - T(485) + 1.5 }); cue(T(492), 'sting');
  cue(T(533) + .25, 'click');
  // the argument
  cue(T(545), 'thunder', { g: .7 }); cue(T(570), 'shout', { g: .4 }); cue(T(581), 'thunder', { g: 1 }); cue(T(581), 'sting'); cue(T(589), 'paper');
  cue(T(609), 'steps', { dur: 2.2, g: .8 }); cue(T(617), 'thud', { n: 1 });
  cue(T(619) + .1, 'scream', { g: .6 }); cue(T(623) + .2, 'steps', { dur: 1.0 }); cue(T(637), 'heart', { dur: 4 }); cue(T(661), 'sting');
  // two years later
  cue(T(667), 'engine', { dur: T(680) + .6 - T(667) }); cue(T(667), 'rain', { dur: T(844) - T(667) }); cue(T(682), 'click'); cue(T(683), 'steps', { dur: T(698) - T(683) });
  cue(T(722) + .3, 'scratch', { dur: .8 }); cue(T(726), 'glint'); cue(T(741), 'creak'); cue(T(743), 'heart', { dur: T(776) - T(743) });
  cue(T(792), 'lullaby', { dur: 4.5 }); cue(T(795) + .2, 'thud', { n: 1 }); cue(T(818), 'sting'); cue(T(819), 'pin');
  // the letter, the lake
  cue(T(844), 'lullaby', { dur: 1.5, g: .5 }); cue(T(852), 'creak'); cue(T(872), 'creak'); cue(T(880), 'paper'); cue(T(883), 'sting');
  cue(T(892), 'siren', { dur: T(924) - T(892), g: .5 }); cue(T(905), 'splash'); cue(T(914), 'sting');
  // forgetting, the card
  cue(T(924), 'birds', { dur: T(930) - T(924) }); cue(T(951), 'whoosh', { g: .4 }); cue(T(954), 'whoosh', { g: .4 }); cue(T(957), 'whoosh', { g: .4 });
  cue(T(990), 'knock'); cue(T(996), 'paper'); cue(T(1000), 'lullaby', { dur: 4 }); cue(T(1006), 'sting');
  cue(T(1014), 'rain', { dur: DUR - T(1014) }); cue(T(1014), 'thunder', { g: .5 }); cue(T(1039) + .4, 'click');
}

// ---------------------------------------------------------------- PER FRAME
const FALL0 = -.25, FALL1 = 1.5;
function fallAt(k) {
  const x = lerp(1.5, -2.6, k), y = stepTop(x) + .25 * Math.abs(Math.sin(k * Math.PI * 4)) * (1 - k);
  const rz = 1.2 + k * 3.51, cy = y + lerp(.95, .32, ramp(k, .7, 1));
  return { x: X.st + x + Math.sin(rz) * .89, y: cy - Math.cos(rz) * .89, rz, cx: X.st + x, cy };
}
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale, 0); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .05; }
// lying on the side along z (head toward -z), the card facing -x
function lieZ(toon, x, y, z, cam, tint) { toon.place(x, y, z, cam, tint, 1, 0); toon.mesh.rotation.set(0, -Math.PI / 2, Math.PI / 2); toon.caster.rotation.copy(toon.mesh.rotation); toon.shadow.visible = false; }
function holdInFront(obj, cam, d, drop = 0, rz = 0) {
  const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  obj.position.copy(cam.position).add(fwd.multiplyScalar(d)).add(up.multiplyScalar(-drop)); obj.quaternion.copy(cam.quaternion); obj.rotateZ(rz);
}
export function frame(t, ctx) {
  const { cam, scene } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const inR = (a, b) => t >= a && t < b;
  if (t < FALL1) { const k = lin(t, FALL0, FALL1), fp = fallAt(k);
    cam.position.set(fp.cx + .35, fp.cy + .25, 2.5 - .3 * k); cam.lookAt(fp.cx, fp.cy, .25); cam.rotateZ(.14 * Math.sin(Math.PI * k)); cam.fov = 52 - k * 4; cam.updateProjectionMatrix(); }
  const sx = cam.position.x, where = sx < 50 ? 'st' : sx < 150 ? 'hosp' : sx < 250 ? 'home' : sx < 350 ? 'lane' : sx < 450 ? 'room' : sx < 550 ? 'cls' : 'lake';
  for (const [n, s] of Object.entries(SETS)) { s.g.visible = s.L.visible = n === where; }
  dyn.baby.visible = where === 'hosp'; dyn.phone.visible = false; dyn.ins.visible = false; dyn.key.visible = where === 'lane'; dyn.keyGlow.visible = where === 'lane';
  dyn.porchGlow.visible = dyn.streetGlow.visible = where === 'lane'; dyn.car.visible = where === 'lane';
  dyn.cop.visible = dyn.sunk.visible = where === 'lake'; dyn.cable.visible = false; dyn.flood.target.visible = false;
  dyn.bedGlow.visible = dyn.flame.visible = where === 'home';
  for (const m of dyn.motes) m.visible = where === 'room';
  if (THUMB) cp.moving = 0;
  cam.updateMatrixWorld();
  for (const c of Object.values(cast)) c.hide();
  let look = { focus: 3, coc: 2.0, range: 1.4, sat: 1.1, lift: [.03, .03, .05], bloom: .8, vignette: .35, tint: [1.0, 1.0, 1.0] };
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1);
    if (o.rz) { c.mesh.rotation.z = o.rz; c.caster.rotation.z = o.rz; c.shadow.visible = false; }
    if (o.lie) lieZ(c, x, y, z, cam, o.tint || [1, 1, 1]);
    c.draw({ lit: -1, ...p }); return c; };
  const focusOn = (x, y, z, coc = 2.2, range = .9) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const bl = seed => blinkAt(t, seed, [], FPS);
  const talk = (a, b, f = 15) => t > a && t < b ? (Math.sin(t * f) > 0 ? .8 : .15) : 0;
  const behind = z => cam.position.z > z + .3;
  const sepia = () => { look.tint = [1.12, .98, .78]; look.sat = .55; look.vignette = .6; look.lift = [.06, .04, .02]; };
  const insert = (mode, a, b, k = 1, d = .34) => { if (!inR(a, b)) return false; dyn.ins.visible = true; const q = ramp(t, a, a + .4);
    holdInFront(dyn.ins, cam, d - .03 * lin(t, a, b), .2 * (1 - q), -.03 + .01 * Math.sin(t * 2)); dyn.ins.paint(mode + Math.round(k * 12), mode, k); focusOn(dyn.ins.position.x, dyn.ins.position.y, dyn.ins.position.z, 2.6, .2); return true; };

  // ============================================================ STAIRS
  if (where === 'st') {
    scene.background.set('#06070e'); scene.fog.color.set('#06070e'); scene.fog.near = 6; scene.fog.far = 18;
    const fl = (a) => t > a && t < a + .35 ? (Math.sin((t - a) * 60) > 0 ? 1 : .3) * (1 - (t - a) / .35) : 0;
    const L = Math.max(fl(-.1), fl(.55), fl(2.0), fl(T(112) + .2), fl(T(115)), fl(T(545) + .1), fl(T(581) - .05), fl(T(609)));
    dyn.stWin.material.color.setRGB(.12 + 2.2 * L, .14 + 2.2 * L, .3 + 2.4 * L); dyn.stMoon.intensity = 3 + 22 * L; dyn.stHemi.intensity = .9 + 1.5 * L;
    dyn.shadowFig.visible = false; dyn.stLamp.intensity = t < 4 ? 6 : 5; dyn.stHemi.intensity += .5;
    if (t < 4) {
      const k = lin(t, FALL0, FALL1), f = fallAt(k), down = k >= 1;
      put('daniel', f.x, f.y + (down ? 0 : .15), .25, { expr: down ? 'neutral' : 'surprised', lid: down ? 1 : 0, mouth: down ? 0 : 1, armL: down ? [100, 20] : [150 + 30 * Math.sin(t * 20), 40], armR: down ? [80, 20] : [160 + 20 * Math.cos(t * 18), 30], sweat: down ? 0 : 1 }, { rz: f.rz });
      dyn.shadowFig.visible = true; dyn.shadowFig.position.set(X.st + 3.4, ST.land + 1.2, -1.13); dyn.shadowFig.scale.setScalar(1.1);
      focusOn(f.cx, f.cy, .25, 1.6, 2.0);
    } else if (t < T(130)) {
      // the last memory: the landing, footsteps behind him
      const grow = ramp(t, T(116), TE(119));
      dyn.shadowFig.visible = true; dyn.shadowFig.position.set(X.st + 3.6 - grow * .5, ST.land + 1.1 + grow * .2, -1.13); dyn.shadowFig.scale.setScalar(.8 + grow * .7);
      const turn = t > T(118);
      put('daniel', X.st + 2.2, ST.land, -.5, { expr: turn ? 'surprised' : 'worried', look: turn ? .9 : -.3, lookY: turn ? -.1 : .35, blink: turn ? 0 : bl(2), sweat: turn ? 1 : 0, mouth: turn ? .6 : 0 });
      focusOn(X.st + 2.2, ST.land + 1.4, -.5, 1.8, 1.4);
    } else if (t < T(500)) {
      // "one night you walked down the stairs of that house... and then everything went black"
      const k = ramp(t, T(392), T(405)), x = lerp(2.6, 0, k), y = stepTop(x);
      put('daniel', X.st + x, y, -.45, { expr: 'neutral', look: -.6, lookY: .4, blink: bl(2), bob: -Math.abs(Math.sin(t * 7)) * 8 * (k > 0 && k < 1) });
      const grow = ramp(t, T(399), T(405)); dyn.shadowFig.visible = grow > 0; dyn.shadowFig.position.set(X.st + 3.6 - grow * 1.2, ST.land + 1.0, -1.13); dyn.shadowFig.scale.setScalar(.8 + grow * .6);
      focusOn(X.st + x, y + 1.2, -.45, 1.8, 1.4);
    } else {
      // the argument on the landing: Daniel and (in the dark) Mark; then "never made it to the morning"
      const rev = t > T(581) - .05, end = t > T(609);
      const fight = t > T(562) && t < T(582), dTalk = talk(T(568), T(574)) + talk(T(597), T(608)), mTalk = talk(T(563), T(568)) + talk(T(574), T(580));
      put('daniel', X.st + 2.15, ST.land, -.45, { expr: end ? 'surprised' : fight ? 'angry' : 'worried', look: end ? .9 : .7, lookY: .1, blink: bl(2), mouth: dTalk, sweat: end ? 1 : 0, armR: fight ? [70 + 20 * Math.sin(t * 5), 30] : undefined, propR: t > T(597) && t < T(609) ? 'paper' : undefined });
      put('mark', X.st + 3.15, ST.land, -.5, { expr: end ? 'stare' : 'angry', look: -.8, lookY: .1, blink: bl(12), mouth: mTalk, armL: end ? [130, 40] : undefined }, { tint: rev ? [1, 1, 1] : [.12, .12, .18] });
      if (end) { const grow = ramp(t, T(609), T(616)); dyn.shadowFig.visible = true; dyn.shadowFig.position.set(X.st + 3.2 - grow * .6, ST.land + 1.2, -1.13); dyn.shadowFig.scale.setScalar(1 + grow * .7); }
      focusOn(X.st + (t > T(575) && t < T(597) ? 3.15 : 2.15), ST.land + 1.4, -.5, 1.8, 1.4);
    }
    look.tint = [.85, .9, 1.15]; look.sat = .8; look.vignette = .65; look.lift = [.01, .01, .04];
    if (t > 4) { look.sat = .6; look.vignette = .7; }
  }

  // ============================================================ HOSPITAL
  if (where === 'hosp') {
    scene.background.set('#e8f0ee'); scene.fog.color.set('#e8f0ee'); scene.fog.near = 30; scene.fog.far = 120;
    const bx = X.hosp + WARM[0], bz = WARM[1], night = inR(T(156) - 1, T(170)), cry = t > T(400);
    dyn.hospL.intensity = night ? .5 : 3.2; dyn.warmL.intensity = night ? 1.6 : .6;
    const lk = night ? -.8 : t > T(88) ? Math.sin(t * 2.6) * .9 : Math.sin(t * 1.4) * .4;
    dyn.baby.set(cry ? 0 : 1, cry ? 'cry' : 'calm', lk, 0);
    dyn.baby.position.set(bx, 1.21, bz + .02); dyn.baby.rotation.set(-.35, 0, 0);
    dyn.baby.lookAt(cam.position.x, 1.21 + (cam.position.y - 1.21) * .3, cam.position.z);
    dyn.mon.paint(Math.floor(t * 12), t, 'baby');
    if (t < T(112)) {
      // the night you were born: no cry; the doctor and the nurse lean in, puzzled
      const puzzled = t > T(84);
      put('doc', bx - .72, 0, bz + .15, { expr: puzzled ? 'surprised' : 'smile', look: .55, lookY: .3, blink: bl(3), tilt: puzzled ? 8 : 4, armR: [60, 30] });
      put('nurse', bx + .75, 0, bz + .1, { expr: puzzled ? 'worried' : 'smile', look: -.55, lookY: .3, blink: bl(4), tilt: -6, armL: puzzled ? [140, 30] : undefined });
      put('momBed', X.hosp + BED[0], .55, BED[1] - .2, { expr: puzzled ? 'worried' : 'smile', look: .5, blink: bl(5), sweat: 1 });
      focusOn(bx, 1.2, bz, 1.6, .8);
    } else if (t < T(140)) {
      // "healthy", "perfect": the doctor, dad, mom in bed
      put('doc', X.hosp - .1, 0, -.1, { expr: 'smile', look: -.6, blink: bl(3), mouth: talk(T(120), T(124)), armR: [50, 30] });
      put('dad', X.hosp - 1.0, 0, -.8, { expr: 'grin', look: .4, blink: bl(8), mouth: talk(T(125), T(129)) });
      put('momBed', X.hosp + BED[0], .55, BED[1] - .2, { expr: 'smile', look: .6, blink: bl(5) });
      focusOn(X.hosp - .7, 1.2, -.6, 1.6, 1.6);
    } else if (night) {
      focusOn(bx, 1.2, bz, 1.6, .8);
    } else {
      // you woke up crying in a hospital, as a baby
      put('nurse', bx + .75, 0, bz + .1, { expr: 'smile', look: -.55, lookY: .3, blink: bl(4), tilt: -6 });
      focusOn(bx, 1.2, bz, 1.6, .8);
      if (t < T(406) + .9) look.flash = Math.max(0, 1 - (t - T(406) - .3) / .6);
    }
    look.tint = night ? [.75, .82, 1.1] : [1.0, 1.0, .98]; look.bloom = .45; if (night) { look.vignette = .65; look.sat = .8; }
  }

  // ============================================================ HOME
  if (where === 'home') {
    const hm = X.home, kb = hm + KBED[0], kz = KBED[1];
    const night = inR(T(322) - 1, T(356) - .2) || inR(T(612), T(667));
    scene.background.set(night ? '#0a0c18' : '#f4e8d8'); scene.fog.color.set(night ? '#0a0c18' : '#f4e8d8'); scene.fog.near = 30; scene.fog.far = 120;
    dyn.homeL.intensity = night ? .55 : 5; dyn.homeHemi.intensity = night ? .3 : .9; dyn.bedLamp.intensity = night ? 2.4 : 0; dyn.bedGlow.material.opacity = night ? .55 : 0;
    dyn.homeWin.material.map = night ? dyn.hillsNight : dyn.hillsDay;
    dyn.cake.visible = dyn.flame.visible = t > T(984) - 1; dyn.flame.material.opacity = .7 + .2 * Math.sin(t * 17);
    dyn.walls.forEach(m => m.visible = t > T(278));
    dyn.paper.paint(60, 1, true);
    if (t < T(203)) {
      // the first word; "who's Lily, sweetie?"; you point at the window
      const said = t > T(179), point = t > T(189);
      put('tod', hm - 1.0, 0, -.1, { expr: said && !point ? 'talk' : point ? 'stare' : 'smile', look: point ? -.6 : said ? 0 : .3, lookY: point ? .4 : 0, blink: point ? 0 : bl(6), mouth: talk(T(179), TE(179)), armL: point ? [150, 10] : [140, 30] });
      put('mom', hm - 1.75, 0, .15, { expr: t > T(183) ? 'laugh' : said ? 'surprised' : 'grin', look: point ? -.5 : .5, lookY: .3, blink: bl(7), tilt: 10, mouth: talk(T(170), T(176)) + talk(T(183), TE(187)) }, { scale: .9 });
      focusOn(hm - 1.0, .7, -.1, 1.6, 1.4);
    } else if (t < T(244)) {
      // by three: humming on the rug; dad hears it and freezes
      const dadIn = ramp(t, T(214), T(219)), froze = t > T(222);
      put('kid3', hm - 1.0, 0, -.1, { expr: froze && t > T(238) ? 'stare' : 'smile', look: froze ? .6 : .2, lookY: .3, lid: t < T(224) ? .6 : 0, blink: bl(6), mouth: t < T(224) ? .2 + .1 * Math.sin(t * 4) : 0, armR: [40 + 10 * Math.sin(t * 2), 30] });
      put('dad', lerp(hm + 1.6, hm - .1, dadIn), 0, lerp(.4, -.3, dadIn), { expr: froze ? 'surprised' : 'smile', look: -.8, lookY: .3, blink: froze ? 0 : bl(8), mouth: talk(T(225), TE(237)), bob: dadIn > 0 && dadIn < 1 ? -Math.abs(Math.sin(t * 8)) * 8 : 0, propR: 'mug' });
      focusOn(hm - .6, 1.0, -.2, 1.6, 1.6);
    } else if (t < T(322) - 1) {
      // the drawings start: at the kids' table, the wall fills up; the drawing, close
      const k = lin(t, T(278) - .2, T(287));
      dyn.paper.paint(Math.round(k * 60), k, true);
      const n = Math.round(lerp(1, 28, ramp(t, T(262), T(278))));
      dyn.walls.forEach((m, i) => m.visible = i < n);
      put('kid4', hm + KT[0] - .05, 0, KT[1] + .55, { expr: 'focused', look: 0, lookY: .7, blink: bl(9), propR: 'pen', armR: [40 + 20 * Math.sin(t * 9), 30], tilt: 6 });
      focusOn(hm + KT[0], .6, KT[1], 1.6, 1.0);
    } else if (t < T(434)) {
      // that night: asleep; mom with the phone (the insert) | the next morning she asks, you tell her everything | mom cries
      dyn.walls.forEach(m => m.visible = true);
      if (night) put('kid4', kb - .05, .62, kz + .28, { expr: 'neutral', lid: 1, look: 0 }, { lie: true });
      else put('kid4s', kb + .05, .38, kz - .25, { expr: t > T(418) ? 'worried' : t > T(372) ? 'talk' : 'neutral', look: -.6, lookY: .1, blink: bl(9), mouth: talk(T(372), TE(390), 9) });
      const cry = t > T(418);
      put('momSit', kb - (night ? .75 : .9), 0, kz + (night ? 1.3 : .45), { expr: cry ? 'worried' : night ? 'focused' : 'smile', look: night ? .1 : .7, lookY: night ? .55 : .2, blink: bl(7), propR: night ? 'phone' : undefined, armR: night ? [70, 40] : undefined, mouth: talk(T(369), TE(371)) + (cry ? .3 : 0), sweat: cry ? 1 : 0, lid: cry ? .5 : 0 });
      if (cry) put('dad', kb - 1.9, 0, kz - .5, { expr: 'neutral', look: .7, blink: bl(8), lid: .3 });
      if (!insert('m', T(336) + .2, T(356) - .3)) focusOn(kb - .4, .9, kz, 1.6, 1.4);
      else { dyn.ins.visible = false; dyn.phone.visible = true; holdInFront(dyn.phone, cam, .27, -.005, -.04 + .01 * Math.sin(t * 2)); dyn.screen.paint('map', 'map'); }
    } else if (t < T(560)) {
      // dad searches (the phone); the date; he looks at you differently
      dyn.walls.forEach(m => m.visible = true);
      const momX = hm + .5, kidX = hm + 1.05, kidZ = -.55, lookAt = t > T(489);
      put('dad', momX, 0, -.6, { expr: t > T(472) ? 'surprised' : t > T(459) ? 'worried' : 'focused', look: lookAt ? .9 : -.1, lookY: lookAt ? .25 : .55, blink: lookAt ? 0 : bl(8), propR: lookAt ? undefined : 'phone', armR: lookAt ? undefined : [70, 40], sweat: t > T(485) ? 1 : 0 });
      put('kid4', kidX, 0, kidZ, { expr: lookAt ? 'stare' : 'neutral', look: lookAt ? -.3 : -.6, blink: lookAt ? 0 : bl(9), propL: 'paper', armL: [60, 30] });
      if (inR(T(443) + .2, T(485) - .2)) { dyn.phone.visible = true; const q = ramp(t, T(443) + .2, T(443) + .6);
        holdInFront(dyn.phone, cam, .27 - .03 * lin(t, T(443), T(485)), .16 * (1 - q) - .005, -.04 + .01 * Math.sin(t * 2)); dyn.screen.paint('news', 'news');
        focusOn(dyn.phone.position.x, dyn.phone.position.y, dyn.phone.position.z, 2.6, .25); }
      else focusOn(lookAt ? kidX : momX, .9, -.6, 1.6, 1.2);
      if (lookAt) { look.vignette = .55; look.sat = .9; }
    } else if (t < T(900)) {
      // you wake up screaming; your parents run in; dad holds you
      const run = ramp(t, T(623) + .2, T(625)), hold = ramp(t, T(645), T(647));
      put('kid7', kb + .05, .38, kz - .25, { expr: t < T(623) ? 'surprised' : t > T(645) ? 'worried' : 'stare', mouth: t < T(623) + .6 ? 1 : talk(T(637), TE(644), 9), look: -.5, blink: t < T(625) ? 0 : bl(9), sweat: 1, lid: t > T(653) ? .3 : 0 });
      put('dad', lerp(kb - 3.0, kb - .75 + .2 * hold, run), 0, lerp(kz + 1.6, kz - .1, run), { expr: t > T(653) ? 'focused' : 'worried', look: .8, blink: bl(8), armR: hold > 0 ? [100 + 40 * hold, 30] : undefined, armL: hold > 0 ? [100 + 40 * hold, 30] : undefined, mouth: talk(T(661), TE(666)), bob: run > 0 && run < 1 ? -Math.abs(Math.sin(t * 9)) * 10 : 0 });
      put('mom', lerp(kb - 3.4, kb - 1.7, run), 0, lerp(kz + 2.0, kz + .8, run), { expr: 'worried', look: .8, blink: bl(7), sweat: 1 }, { scale: .95 });
      focusOn(kb - .3, 1.0, kz, 1.6, 1.4);
    } else if (t < T(984) - .5) {
      // by ten: the drawings fade one by one; the old drawing is just a house
      const fadeN = Math.round(lerp(28, 0, ramp(t, T(947), T(960))));
      dyn.walls.forEach((m, i) => m.visible = i < fadeN);
      put('kid10', hm + KT[0] - .55, 0, KT[1] + .75, { expr: t > T(977) ? 'neutral' : 'focused', look: .4, lookY: t > T(960) ? .5 : -.2, blink: bl(13), propL: t > T(960) ? 'paper' : undefined, armL: t > T(960) ? [70, 30] : undefined });
      if (!insert('drawingOld', T(966), T(984) - .6)) focusOn(hm + KT[0] - .4, 1.0, KT[1] + .6, 1.6, 1.4);
      look.sat = lerp(1.1, .7, ramp(t, T(947), T(960)));
    } else {
      // the birthday: the cake, the card
      dyn.walls.forEach(m => m.visible = false);
      const card = t > T(990) + .6;
      put('kid10', hm + KT[0] + .05, 0, KT[1] + .6, { expr: t > T(1006) ? 'stare' : card ? 'focused' : 'grin', look: t > T(1006) ? 0 : .2, lookY: card ? .4 : .1, blink: bl(13), propL: card ? 'paper' : undefined, armL: card ? [70, 30] : undefined });
      put('mom', hm + KT[0] - .75, 0, KT[1] - .1, { expr: 'smile', look: .6, blink: bl(7) }, { scale: .92 });
      put('dad', hm + KT[0] + .85, 0, KT[1] - .15, { expr: t > T(1003) ? 'worried' : 'smile', look: -.6, blink: bl(8) }, { scale: .92 });
      if (!insert('card', T(996) - .1, T(1006) - .2, t > T(1003) ? 1 : 0)) focusOn(hm + KT[0], .9, KT[1] + .4, 1.6, 1.4);
    }
    look.tint = night ? [.8, .85, 1.12] : [1.03, 1.0, .96];
    if (night) { look.vignette = .6; look.sat = .85; look.bloom = .7; }
  }

  // ============================================================ LANE
  if (where === 'lane') {
    const lx = X.lane, s3 = STONES[2], day = inR(T(130), T(156) + .5) || inR(T(920), T(930) + .5);
    scene.background.set(day ? '#a8d0f0' : '#070a16'); scene.fog.color.set(day ? '#cfe4f4' : '#0a0e1c'); scene.fog.near = day ? 14 : 6; scene.fog.far = day ? 60 : 26;
    dyn.laneSky.material.color.copy(day ? HDR(.55, .78, 1.15) : HDR(.05, .07, .16));
    dyn.laneMoon.intensity = day ? 0 : 7; dyn.laneKey.intensity = day ? 5 : 3.5; dyn.laneKey.color.set(day ? '#fff4e0' : '#ffb870');
    dyn.laneHemi.intensity = day ? 2.4 : .8; dyn.laneHemi.color.set(day ? '#fff8e8' : '#5a68a8'); dyn.laneHemi.groundColor.set(day ? '#6a8a5a' : '#1a2018');
    dyn.porchGlow.visible = dyn.streetGlow.visible = !day;
    rainAt(t, !day, cam.position.x, cam.position.z - 3);
    // the door: opens at the opening's "opens", then at "the woman who opens the door"; open again in the sunny "now"
    const op = Math.max(ramp(t, T(41), T(43) + .3) * (t < T(64) ? 1 : 0), ramp(t, T(741), T(743)) * (t < T(1000) ? 1 : 0), inR(T(920), T(931)) ? 1 : 0);
    dyn.doorPivot.rotation.y = op * 1.45; dyn.hallL.intensity = op * 5;
    // the third stone: lifted in the flashback
    const lift = inR(T(713), T(741)) ? ramp(t, T(722), T(725)) : 0;
    dyn.stones[2].position.set(lx + s3[0] + .32 * lift, .035 + .12 * Math.sin(Math.PI * Math.min(1, lift)) + .02 * lift, s3[1] + .05 * lift); dyn.stones[2].rotation.z = -1.1 * lift;
    // dad's car on the road
    const drive = ramp(t, T(667), T(680) + .4);
    dyn.car.position.set(lerp(lx - 13, lx - 2.4, 1 - (1 - drive) ** 2), 0, 5.6); dyn.car.rotation.y = Math.PI; dyn.car.door.rotation.y = t > T(682) ? -ramp(t, T(682), T(682) + .5) * 1.0 : 0;
    dyn.car.visible = t > T(660) && t < T(1000); dyn.carL.intensity = dyn.car.visible && t < T(698) ? 6 : 0; dyn.carL.position.set(dyn.car.position.x + 3, 1.0, 5.6);
    let keyP = null;
    if (t < T(130)) {
      // midnight: you at the red door, the key; Lily
      const kp = [lx + .6, -2.2];
      keyP = V(kp[0] - .1, .78, kp[1] + .22);
      put('kid9', kp[0], 0, kp[1], { expr: 'stare', look: 0, lookY: 0, blink: bl(10), armR: [80, 40], back: behind(kp[1]) });
      if (op > .2) { const pale = ramp(t, T(47), T(48) + .3);
        put('lily', lx - .05, 0, DOOR[1] - .35, { expr: t > T(51) ? 'stare' : 'neutral', look: .2, lookY: .55, blink: t > T(47) ? 0 : bl(11), mouth: talk(T(51), TE(56), 9) * .6, sweat: pale > .5 ? 1 : 0 }, { tint: [1 - .15 * pale, 1 - .08 * pale, 1 + .02 * pale] }); }
      focusOn(...(t > T(43) ? [lx, 1.5, DOOR[1] - .35] : [kp[0], .8, kp[1]]), 1.8, 1.2);
      if (t > T(57)) { const r = ramp(t, T(64), T(74)); look.sat = .9 - .5 * r; look.tint = [.9 + .2 * r, .92 + .05 * r, 1.1 - .2 * r]; }
    } else if (day && t < T(400)) {
      // the dream: a sunny Willow Lane, a little girl laughing in the garden
      const hop = Math.abs(Math.sin(t * 4.2));
      put('lilyKid', lx + 1.4 + .3 * Math.sin(t * .8), hop * .12, .9, { expr: 'laugh', look: .3, blink: bl(14), mouth: .6 + .3 * Math.sin(t * 9), armL: [150, 20], armR: [150, 20] });
      focusOn(lx + 1.4, .7, .9, 1.6, 1.6);
    } else if (t < T(741)) {
      // two years later: the car, you get out and walk up the path; the key; (flashback) the third stone
      if (inR(T(713), T(741))) {
        const youX = lx + .5, youZ = s3[1] - .4;
        keyP = t < T(725) ? V(lx + s3[0], .07, s3[1]) : V(youX - .05, .55 + .05 * Math.sin(t * 2), youZ + .25);
        put('kid9k', youX, 0, youZ, { expr: t > T(725) ? 'stare' : 'focused', look: t > T(730) ? .2 : -.4, lookY: t < T(730) ? .7 : -.1, blink: bl(10), armR: t > T(719) && t < T(725) ? [30 + 25 * Math.sin(t * 8), 30] : [100, 40], armL: [20, 20] });
        focusOn(youX, .5, youZ, 1.6, 1.0); look.tint = [1.05, .95, .85]; look.sat = .7;
      } else {
        const out = t > T(682) + .4, w = ramp(t, T(683), T(697));
        const path = [[lx - 2.6, 4.5], [lx - .2, 4.2], [lx + .05, 3.0], [lx + .1, .5], [lx + .6, -2.2]];
        const seg = w * (path.length - 1), i = Math.min(path.length - 2, Math.floor(seg)), f = seg - i;
        const kp = t > T(697) ? path[4] : [lerp(path[i][0], path[i + 1][0], f), lerp(path[i][1], path[i + 1][1], f)];
        if (out) { put('kid9', kp[0], 0, kp[1], { expr: 'stare', look: 0, blink: bl(10), armR: [80, 40], bob: w > 0 && w < 1 ? -Math.abs(Math.sin(t * 8)) * 10 : 0, back: behind(kp[1]) });
          if (t > T(697)) keyP = V(kp[0] - .1, .78, kp[1] + .22); }
        focusOn(kp[0], .9, kp[1], 1.8, 1.6);
      }
    } else if (t < T(920)) {
      // Lily opens; "Goodnight, little moon"; she sits on the step; "Dad?"
      const kp = [lx + .55, -1.75], sit = t > T(795) + .2;
      keyP = t < T(795) ? V(kp[0] - .1, .78, kp[1] + .22) : null;
      if (THUMB) { const c = put('kid9', kp[0], 0, kp[1], { expr: 'stare', look: 0, lookY: 0, blink: 0, armR: [125, 25] }); const hp = c.hand(1); keyP = hp ? hp.clone().add(V(0, .06, .05)) : V(kp[0] + .3, 1.0, kp[1] + .1); } else
      put('kid9', kp[0], 0, kp[1], { expr: t > T(776) && t < TE(794) ? 'talk' : 'stare', look: -.2, lookY: sit ? .4 : -.4, blink: t > T(776) ? 0 : bl(10), mouth: talk(T(792), TE(794), 7) * .5, armR: t < T(795) ? [80, 40] : [40, 30], back: behind(kp[1]) });
      if (!sit) put('lily', lx - .05, 0, DOOR[1] - .35, { expr: t > T(792) ? 'surprised' : 'stare', look: .3, lookY: .5, blink: t > T(790) ? 0 : bl(11), sweat: 1, mouth: t > T(792) ? .4 : 0 }, { tint: [.86, .92, 1.02] });
      else put('lilySit', lx - .05, .16, DOOR[1] + .45, { expr: t > T(818) ? 'talk' : 'stare', look: .35, lookY: -.3, blink: t > T(818) ? bl(11) : 0, mouth: talk(T(818), TE(818), 8), sweat: 1, armL: [60, 30] }, { tint: [.86, .92, 1.02] });
      focusOn(...(t > T(776) && t < T(795) ? [kp[0], 1.0, kp[1]] : [lx, sit ? 1.0 : 1.5, DOOR[1] - .2]), 1.8, 1.2);
    } else if (day) {
      // not too late for Lily: the two of you on the step in the sun
      put('lilySit', lx - .1, .16, DOOR[1] + .45, { expr: 'smile', look: .5, blink: bl(11), armL: [40, 30] });
      put('kid9k', lx + .55, .0, DOOR[1] + .75, { expr: 'smile', look: -.5, blink: bl(10) });
      focusOn(lx + .2, .9, DOOR[1] + .5, 1.6, 1.2);
    } else {
      // the end: midnight again, you at the red door with the key
      const kp = [lx + .6, -2.2]; keyP = V(kp[0] - .1, .78, kp[1] + .22);
      put('kid9', kp[0], 0, kp[1], { expr: 'stare', blink: bl(10), armR: [80, 40], back: behind(kp[1]) });
      focusOn(lx, 1.3, -2.5, 1.8, 2.0);
    }
    dyn.key.visible = !!keyP; dyn.keyGlow.visible = !!keyP;
    if (keyP) { dyn.key.position.copy(keyP); dyn.key.rotation.set(0, t * .8, .3); dyn.keyGlow.position.copy(keyP); dyn.keyGlow.material.opacity = .55 + .25 * Math.sin(t * 6); }
    if (day) { look.tint = [1.08, 1.02, .9]; look.bloom = .7; look.vignette = .5; look.lift = [.06, .05, .03]; if (t < T(160)) look.sat = .85; }
    else if (!(t > T(57) && t < T(74))) { look.tint = [.88, .92, 1.12]; look.sat = .9; look.vignette = .55; }
    if (t > T(9) && t < T(9) + .3) look.flash = .35 * (1 - (t - T(9)) / .3);
  } else dyn.rain.visible = false;

  // ============================================================ ROOM (Daniel's bedroom)
  if (where === 'room') {
    const rm = X.room, now = t > T(865) - .5;
    scene.background.set('#0a0c18'); scene.fog.color.set('#0a0c18'); scene.fog.near = 30; scene.fog.far = 120;
    dyn.roomL.intensity = now ? 4 : 1.4; dyn.roomLamp.intensity = now ? 0 : 5; dyn.roomHemi.intensity = now ? .8 : .25;
    dyn.roomWin.material.color.copy(now ? HDR(1.5, 1.4, 1.1) : HDR(.12, .14, .32));
    for (const m of dyn.motes) { const [a, b, c, d] = m.userData.p; m.visible = now; m.position.set(rm - 1.7 + a * 1.4 + .1 * Math.sin(t * .3 + d * 6), .4 + ((b * 2 + t * .05) % 2), .1 + c * 1.1); m.material.opacity = .5 * (.5 + .5 * Math.sin(t + d * 9)); }
    const b3 = dyn.board3, bx = b3.position.x;
    let up = 0, letterUp = 0;
    if (inR(T(844), T(865))) { up = ramp(t, T(850), T(852)) * (1 - ramp(t, T(861), T(863))); letterUp = 1 - ramp(t, T(855), T(859)); }
    if (now) { up = ramp(t, T(872), T(875)); letterUp = ramp(t, T(880), T(881) + .3); }
    b3.position.y = .02 + .14 * up; b3.rotation.z = -.5 * up; b3.position.x = bx;
    dyn.letter.position.set(bx, .01 + letterUp * .45, .55); dyn.letter.visible = !(now && t < T(874));
    if (t < T(300)) {
      // the memory: Daniel sings to little Lily at bedtime
      put('lilyBed', rm + 1.6, .3, .75, { expr: 'smile', lid: .4 + .5 * ramp(t, T(248), T(256)), look: -.5, blink: bl(14) });
      put('danielSit', rm + .7, 0, 1.15, { expr: 'smile', lid: .3, look: .7, lookY: .2, blink: bl(2), mouth: .2 + .15 * Math.sin(t * 4) });
      focusOn(rm + 1.2, .8, 1.0, 1.6, 1.4); sepia();
    } else if (t < T(700)) {
      // the papers in his desk
      put('daniel', rm + 1.0, 0, -1.25, { expr: t > T(589) ? 'surprised' : 'focused', look: .7, lookY: .5, blink: bl(2), propR: 'paper', armR: [60, 30], sweat: t > T(592) ? 1 : 0 });
      focusOn(rm + 1.5, .8, -1.8, 1.6, 1.0); sepia();
    } else if (!now) {
      // the night of the argument: he hides a letter under the floorboard
      put('daniel', bx + .55, 0, .55, { expr: 'worried', look: -.7, lookY: .7, blink: bl(2), armL: [60 + 40 * up, 30], propL: letterUp > .3 ? 'paper' : undefined, tilt: 10 });
      focusOn(bx, .3, .6, 1.6, 1.0); sepia();
    } else {
      // now: Lily takes you upstairs; the third board; the letter
      put('lily', rm - .2, 0, .1, { expr: t > T(880) ? 'surprised' : 'worried', look: -.6, lookY: .6, blink: bl(11) });
      put('kid9k', bx - .45, 0, .9, { expr: t > T(880) ? 'stare' : 'focused', look: -.6, lookY: .6, blink: bl(10), armL: [40 + 40 * up, 30], propL: letterUp > .5 ? 'paper' : undefined });
      if (!insert('letter', T(883) - .1, T(892) - .25, ramp(t, T(883), T(891)))) focusOn(bx, .4, .6, 1.6, 1.2);
      look.tint = [1.06, 1.0, .9]; look.bloom = 1.0; look.sat = .9;
    }
  }

  // ============================================================ CLASS
  if (where === 'cls') {
    const cl = X.cls;
    scene.background.set('#f4e8d8'); scene.fog.color.set('#f4e8d8'); scene.fog.near = 30; scene.fog.far = 120;
    put('teacher', cl + 1.45, 0, -1.65, { expr: t > T(310) ? 'worried' : 'focused', look: -.3, lookY: .3, blink: bl(15), mouth: talk(T(288), T(300)) + talk(T(303), T(310)), armR: t > T(300) ? [50, 30] : undefined });
    put('mom', cl + .45, 0, -.45, { expr: t > T(318) ? 'surprised' : 'worried', look: .7, blink: bl(7) }, { scale: .95 });
    put('dad', cl + 2.4, 0, -.4, { expr: t > T(318) ? 'surprised' : 'neutral', look: -.7, blink: bl(8) }, { scale: .95 });
    focusOn(cl + 1.4, 1.0, -1.2, 1.6, 1.6);
    if (t > T(303) - .5) focusOn(cl + 1.35, .8, -.95, 2.4, .4);
    look.tint = [1.03, 1.0, .96];
  }

  // ============================================================ LAKE
  if (where === 'lake') {
    const lk = X.lake;
    scene.background.set('#04060e'); scene.fog.color.set('#04060e'); scene.fog.near = 10; scene.fog.far = 40;
    const ph = Math.floor(t * 4) % 2; dyn.copR.intensity = ph ? 18 : 2; dyn.copB.intensity = ph ? 2 : 18;
    dyn.lightBar[0].material.color.copy(ph ? HDR(2.5, .3, .3) : HDR(.4, .05, .05)); dyn.lightBar[1].material.color.copy(ph ? HDR(.08, .15, .6) : HDR(.3, .6, 2.5));
    const rise = ramp(t, T(905), T(913));
    dyn.sunk.position.set(lk + .5, lerp(-2.2, -.35, rise), -3.6); dyn.sunk.rotation.set(lerp(.5, .15, rise), Math.PI / 2 + .2, 0);
    
    put('cop1', lk - 2.2, 0, -.2, { expr: 'focused', look: .6, blink: bl(16), back: behind(.2) });
    const arr = t > T(912);
    put('mark', lk + .6, 0, 3.8, { expr: arr ? 'worried' : 'stare', look: -.3, lookY: .3, blink: bl(12), sweat: arr ? 1 : 0, armL: arr ? [20, 10] : undefined, armR: arr ? [20, 10] : undefined });
    if (arr) put('cop2', lk - .05, 0, 4.0, { expr: 'focused', look: .7, blink: bl(17), armR: [90, 20] });
    focusOn(...(t > T(913) ? [lk + .6, 1.1, 3.8] : [lk + .5, .4, -3.6]), 1.8, 2.0);
    look.tint = [.85, .9, 1.12]; look.sat = .9; look.vignette = .6; look.bloom = 1.1;
  }

  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  const blackA = Math.max(t > T(405) && t < T(406) + .3 ? Math.min(1, (t - T(405)) * 6) : 0, t > T(616) && t < T(619) + .15 ? Math.min(1, (t - T(616)) * 2, (T(619) + .15 - t) * 8) : 0);
  if (blackA > 0) { g.save(); g.globalAlpha = blackA; g.fillStyle = '#000'; g.fillRect(0, 0, Wd, H); g.restore(); }
  // the rewind (9 years earlier): scan lines + a jittering REW mark
  if (t > T(64) && t < T(74) + .1) { const a = Math.min(1, (t - T(64)) * 3, (T(74) + .1 - t) * 6); g.save(); g.globalAlpha = a * .35; g.fillStyle = '#ffffff';
    for (let i = 0; i < 9; i++) { const y = ((t * 900 + i * 173) % (H + 40)) - 20; g.fillRect(0, y, Wd, 3 * s); } g.restore();
    if (!NOCAP) { g.save(); g.globalAlpha = a; g.fillStyle = '#ffffff'; g.font = `900 ${64 * s}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('◀◀ REW', Wd * .05, H * .82 - (Math.floor(t * 4) % 2) * 2 * s); g.restore(); } }
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#0c1424'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.35 - .35 * Math.min(1, k * 5), a: Math.min(1, k * 10, (1 - k) * 4) }; };
  const win = (a, b, fi = 6, fo = 5) => t > a && t < b ? Math.min(1, (t - a) * fi, (b - t) * fo) : 0;
  const Y = H * .2;
  const stamp = (text, a, b, size = 84, col = '#ffffff', y = Y) => { if (t > a && t < b) txt(text, Wd * .5, y, size, col, win(a, b)); };
  const slam = (text, t0, size = 120, col = '#ff4a3a', dur = 1.6, y = Y, rot = -.04) => { const p = pop(t0, dur); if (p) txt(text, Wd * .5, y, size * p.sc, col, p.a, rot); };
  // the title, slammed in on frame 0 (shakes with the fall)
  { const a = t < T(9) ? 1 : Math.max(0, 1 - (t - T(9)) * 4); if (a > 0) { const sh = t < FALL1 ? Math.sin(t * 70) * 6 : 0, sc = t < .15 ? 1.25 - t / .15 * .25 : 1;
    g.save(); g.translate(sh * s, 0); txt('WHAT IF YOU WERE BORN', Wd * .5, H * .14, 76 * sc, '#ffffff', a); txt('REMEMBERING YOUR', Wd * .5, H * .225, 76 * sc, '#ffffff', a); txt('PAST LIFE?', Wd * .5, H * .335, 120 * sc, '#ff4a3a', a); g.restore(); } }
  stamp('00:00', T(13), T(16) + .6, 110, '#ff4a3a');
  stamp('A KEY NOBODY GAVE YOU', T(30), T(39), 80, '#ffd23a');
  stamp('"Where did you get that key?"', T(51), TE(56) + .3, 72, '#ffe0a8');
  { const a = win(T(70), T(80)); if (a > 0) txt('9 YEARS EARLIER', Wd * .5, Y, 96, '#ffd23a', a); }
  stamp("HE DOESN'T CRY", T(86), T(95), 90, '#ffd23a');
  stamp('FOOTSTEPS…', T(117), T(120), 96, '#ff4a3a');
  stamp('WHO IS SHE?', T(156), T(163), 96, '#ffffff');
  slam('"LILY."', T(179), 150, '#ff8ac0');
  stamp('"Who\'s Lily, sweetie?"', T(183), T(189), 72, '#ffe0a8');
  { if (t > T(208) && t < T(224)) { const a = win(T(208), T(224)); for (let i = 0; i < 5; i++) { const u = ((t - T(208)) * .35 + i / 5) % 1; txt(i % 2 ? '♪' : '♫', Wd * (.36 + .07 * i + .03 * Math.sin(t * 2 + i)), H * (.62 - .4 * u), 70, '#ffd23a', a * Math.sin(u * Math.PI)); } } }
  stamp('"Where did you hear it?"', T(233), T(238), 72, '#ffe0a8');
  stamp('AGAIN. AND AGAIN.', T(274), T(278), 90, '#ffd23a');
  slam('14 WILLOW LANE', T(318), 120, '#ff4a3a', 2.4);
  slam("IT'S REAL", T(344), 130, '#ff4a3a', 1.8);
  stamp('"Who lived there?"', T(369), T(372), 76, '#ffe0a8');
  slam('DANIEL', T(383), 130, '#ffd23a', 1.1); slam('LILY', T(390), 130, '#ff8ac0', 1.1);
  stamp('NOT YET.', T(432), T(434) + .2, 96, '#ffffff');
  slam('"LOCAL FATHER DISAPPEARS"', T(462), 84, '#ff4a3a', 2.4);
  stamp('NO BODY. NO GOODBYE.', T(468), T(472), 84, '#ffffff');
  stamp('CAR: NEVER FOUND', T(473), T(485) - .2, 84, '#ffd23a');
  if (t > T(486) && t < T(495)) { const a = win(T(486), T(495)); txt('VANISHED: MARCH 3', Wd * .5, H * .17, 80, '#ff4a3a', a); txt('YOU WERE BORN: MARCH 3', Wd * .5, H * .27, 80, '#ffd23a', Math.min(a, (t - T(490)) * 5)); }
  stamp('CAREFUL.', T(505), T(506) + .4, 100, '#ffffff');
  stamp('YOU WERE THERE.', T(527), T(532), 90, '#ff4a3a');
  stamp('TWO MEN', T(562), T(564) + .4, 90, '#ffffff');
  slam('MARK.', T(581), 150, '#ff4a3a', 1.4);
  stamp('MISSING: $240,000', T(590), T(597) - .2, 84, '#ff4a3a');
  stamp('"I think my brother…"', T(638), TE(644) + .5, 76, '#ffe0a8');
  stamp('"Then we\'re going to find out."', T(661), T(667) - .1, 72, '#ffe0a8');
  stamp('2 YEARS LATER', T(667), T(672), 96, '#ffd23a');
  stamp('MIDNIGHT.', T(704), T(708), 110, '#ff4a3a');
  stamp('THE THIRD STONE', T(723), T(729), 90, '#ffd23a');
  stamp("SHE'S 22", T(757), T(762), 100, '#ffd23a');
  if (t > T(792) && t < T(795) + .2) txt('"Goodnight, little moon."', Wd * .5, Y, 82, '#ffe0a8', win(T(792), T(795) + .2));
  slam('"DAD?"', T(818), 150, '#ffe0a8', 1.4);
  // comment prompt: could you say yes?
  if (t > T(819) && t < T(831)) { const a = win(T(819), T(831), 4, 4), bounce = 1 + .04 * Math.sin(t * 6);
    g.save(); g.globalAlpha = a; g.translate(Wd * .5, H * .2); g.scale(bounce * s, bounce * s);
    g.fillStyle = 'rgba(12,20,36,.88)'; g.beginPath(); g.roundRect(-520, -80, 1040, 160, 40); g.fill(); g.strokeStyle = '#ffd23a'; g.lineWidth = 8; g.stroke();
    g.font = `900 58px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('💬 COULD YOU SAY "YES"?', 0, 4); g.restore(); }
  stamp('WHERE IS DANIEL?', T(836), T(844), 96, '#ffd23a');
  stamp('THIRD BOARD FROM THE WINDOW', T(869), T(874), 76, '#ffd23a');
  stamp('ARRESTED', T(916), T(923), 120, '#ff4a3a');
  stamp('BY AGE 10…', T(944), T(950), 96, '#ffffff');
  stamp('THE SONG', T(951), T(954), 84, '#ffffff'); stamp('THE STAIRS', T(954), T(957), 84, '#ffffff'); stamp("LILY'S FACE", T(957), T(960), 84, '#ffffff');
  stamp('NO RETURN ADDRESS', T(993), T(996) - .1, 84, '#ffd23a');
  // the end: the question, comment, subscribe + Part 2
  if (t > T(1024) && t < T(1039)) { const a = win(T(1024), T(1039), 4, 4);
    txt('FIND THEM?', Wd * .3, H * .2, 96, '#2ecc71', Math.min(a, (t - T(1024)) * 4)); txt('OR FORGET?', Wd * .7, H * .2, 96, '#ff4757', Math.min(a, (t - T(1032)) * 4));
    if (t > T(1037)) txt('COMMENT 👇', Wd * .5, H * .33, 80, '#ffffff', Math.min(a, (t - T(1037)) * 5)); }
  if (t > T(1039)) { const k = Math.min(1, (t - T(1039)) / .35);
    txt('PART 2:', Wd * .5, H * .15, 70, '#ffffff', k); txt('BORN REMEMBERING THE FUTURE', Wd * .5, H * .25, 84, '#ffd23a', Math.min(k, (t - T(1045)) * 4));
    const t0 = T(1052), kk = Math.min(1, Math.max(0, (t - t0) / .35)), pp = kk < 1 ? 1 + .25 * Math.sin(kk * Math.PI) : 1 + .04 * Math.sin((t - t0) * 6);
    if (t > t0) { const bw = 460 * s * pp, bh = 112 * s * pp, x = Wd / 2 - bw / 2, y = H * .5 - bh / 2;
      g.save(); g.globalAlpha = Math.min(1, kk * 1.5); g.fillStyle = 'rgba(20,10,20,.45)'; g.beginPath(); g.roundRect(x + 6 * s, y + 8 * s, bw, bh, 20 * s); g.fill();
      g.fillStyle = '#e8283a'; g.beginPath(); g.roundRect(x, y, bw, bh, 20 * s); g.fill(); g.strokeStyle = '#2a1a2c'; g.lineWidth = 6 * s; g.stroke();
      g.fillStyle = '#ffffff'; g.font = `900 ${54 * s * pp}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SUBSCRIBE', Wd / 2, y + bh / 2 + 2 * s); g.restore(); } }
  // like (where it gets dark)
  { const a0 = T(532), a1 = T(545), clk = T(536) + .25; if (t > a0 && t < a1) {
    const k = Math.min(1, (t - a0) * 4, (a1 - t) * 5), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .22); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#0c1424'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#0c1424'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore(); } }
  // the age counter (top right): DANIEL, 34 in his memories
  { const mem = t < T(9) || inT(T(112), T(120)) || inT(T(244), T(258)) || inT(T(391), T(406) + .3) || inT(T(545), T(619)) || inT(T(844), T(865));
    const reAge = Math.round(9 * (1 - ramp(t, T(64), T(74))));
    const age = mem ? null : t < T(74) ? `AGE ${reAge}` : t < T(170) ? 'DAY 1' : t < T(203) ? 'AGE 1' : t < T(258) ? 'AGE 3' : t < T(545) ? 'AGE 4' : t < T(667) ? 'AGE 7' : t < T(930) ? 'AGE 9' : 'AGE 10';
    const w = 300 * s, x0 = Wd * .955 - w, y0 = H * .045;
    g.save(); g.fillStyle = 'rgba(12,20,36,.82)'; g.beginPath(); g.roundRect(x0, y0, w, 86 * s, 24 * s); g.fill();
    g.font = `900 ${40 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = age ? '#ffd23a' : '#ff4a3a'; g.fillText(age || 'DANIEL, 34', x0 + w / 2, y0 + 45 * s); g.restore(); }
  drawBadge(g, Wd, H, 'WHAT IF #15');
  drawCta(g, t, T(698) - .2, Wd, H, 'Follow, Part 2 is the FUTURE', { y: .2 });
  function inT(a, b) { return t > a && t < b; }
}
