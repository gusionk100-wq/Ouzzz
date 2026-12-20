// gecmis2: the second Short for the long video ("What if your SON remembered his past life?", 1080x1920, ~49 s), built on gecmis_uzun's sets. Original header: gecmis_uzun ("What If You Were Born Remembering Your Past Life?", the LONG 16:9 video, ~332 s). Built from the Short `gecmis`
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
import { drawBadge, drawPart2 } from '/engine/src/engage.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, card, hash } from '/stories/misir/lib.js';
import { babyCard, screenCard, eggFace, drawMonitor } from '/stories/iq/sets.js';
import { D } from '/engine/src/vista.js';
import { rng, woodTex } from '/engine/src/paint.js';

export const NAME = 'gecmis2';
export const FPS = 30;
export const SIZE = [1080, 1920];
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
  kid3s: { hat: 'hair', hairColor: '#5a3a22', cloth: '#f0c83a', clothDark: '#c09a1a', body: 'sit', height: .72 },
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
  const st = X.st, h = X.hosp, hm = X.home, ln = X.lane, rm = X.room;
  const bx = h + WARM[0], bz = WARM[1], kb = hm + KBED[0], kz = KBED[1];
  const k = [
    // the hook: the boy sits up in bed and hums; close, pushing in
    K(0, [kb - .85, .8, kz - .6], [kb + .05, 1.0, kz - .25], 54, { creep: .18 }),
    K(1.45, [kb - 1.0, 1.2, kz + .3], [kb + .05, 1.08, kz - .25], 46, { move: 'whip', dur: .35, creep: .3 }),
    // you tucking him in: the two-shot
    K(T(8) + .5, [kb - 3.4, 1.45, kz + .6], [kb - .2, 1.05, kz + .62], 60, { dur: .9, creep: .06 }),
    // "where did you hear that?": on you; his smile
    K(T(29) - .1, [kb - 2.1, 1.6, kz + 1.75], [kb - .45, 1.5, kz + 1.0], 48, { dur: .7, creep: .08 }),
    K(T(34) + .1, [kb - 1.05, .95, kz + .2], [kb + .05, .8, kz - .25], 48, { dur: .7, creep: .1 }),
    // "I used to sing it to my daughter": Daniel singing to little Lily (sepia)
    W_(T(39), [rm + .9, 1.25, 3.4], [rm + 1.3, .8, .8], 52, { creep: .1 }),
    // "He's three. He doesn't have a daughter.": back on you, frozen
    W_(T(44), [kb - 2.0, 1.62, kz + 1.7], [kb - .45, 1.55, kz + 1.0], 46, { creep: .12 }),
    K(T(51), [kb - 1.05, .95, kz + .2], [kb + .05, .8, kz - .25], 48, { dur: .8, creep: .1 }),
    // a house with a red door: 14 Willow Lane at night
    W_(T(61), [ln + 1.2, 1.6, 6.5], [ln + .1, 1.4, -2.6], 52, { creep: .12 }),
    K(T(70), [ln + .4, 1.5, 1.2], [ln, 1.35, -3.0], 46, { dur: 1.0, creep: .08 }),
    // you laugh; your phone (the insert)
    W_(T(73), [kb - 2.6, 1.6, kz + 1.9], [kb - .45, 1.4, kz + 1.0], 50, { creep: .06 }),
    K(T(75), [kb - 2.6, 1.6, kz + 1.9], [kb - .45, 1.4, kz + 1.0], 50, { dur: .3 }),
    // he walked down his stairs... never seen again
    W_(T(87), [st + .6, 2.9, 3.6], [st + 1.8, 3.2, -.5], 52, { creep: .1 }),
    // (black) the night your son was born
    K(T(99), [bx + .05, 1.5, bz + 1.3], [bx, 1.15, bz], 44, { move: 'cut', creep: .12 }),
    // four years later: he wakes up screaming
    W_(T(116), [kb - 1.4, 1.0, kz + 1.4], [kb, .85, kz - .3], 50, { creep: .08 }),
    K(T(123) + .2, [kb - 3.3, 1.45, kz + .45], [kb - .2, 1.0, kz + .35], 54, { dur: .8, creep: .05 }),
    // "Dad... I know who did it."
    K(T(132), [kb - 2.0, 1.0, kz + .05], [kb + .05, 1.18, kz - .25], 46, { dur: .7, creep: .06 }),
  ];
  for (const x of k) if (x.move === 'whip') WHIP.push(x.t - (x.dur ?? .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .06 });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.5) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#0a0c18');
  scene.fog = new THREE.Fog('#0a0c18', 30, 120);
  buildStairs(scene); buildHosp(scene); buildHome(scene); buildLane(scene); buildHome2(scene); buildLane2(scene); buildRoom(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.cam = cameraPath();
  for (const k of [T(44), T(99), T(116)]) dyn.cam.kick(k, .3);
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['hook', 0], ['warm', T(8)], ['flash', T(36)], ['boy', T(44)], ['night', T(61)], ['news', T(73)], ['flash', T(87)], ['boy', T(99)], ['night', T(116)], ['flash', T(132)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'lullaby', { dur: T(29) }); cue(0, 'sting'); cue(.15, 'thunder', { g: .5 }); cue(1.42, 'thunder', { g: .4 }); cue(T(36), 'sting'); cue(T(39), 'lullaby', { dur: T(44) - T(39), g: .7 }); cue(T(44), 'heart', { dur: T(51) - T(44) });
  cue(T(60), 'chime'); cue(T(61), 'rain', { dur: T(73) - T(61) }); cue(T(61) + .1, 'thunder', { g: .5 }); cue(T(70), 'sting');
  cue(T(74), 'laugh', { g: .3 }); cue(T(76), 'click'); cue(T(80), 'pin'); cue(T(83), 'sting');
  cue(T(87), 'thunder', { g: .6 }); cue(T(89), 'steps', { dur: T(96) - T(89), g: .7 }); cue(T(96), 'thud', { n: 1 });
  cue(T(99) + .1, 'beep'); cue(T(103), 'heart', { dur: T(109) - T(103) }); cue(T(107), 'sting'); cue(T(110) + .25, 'click');
  cue(T(116), 'scream', { g: .6 }); cue(T(123) + .2, 'steps', { dur: 1.0 }); cue(T(127), 'heart', { dur: T(138) - T(127) }); cue(T(137), 'sting'); cue(T(138), 'pin');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale, 0); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .05; }
function holdInFront(obj, cam, d, drop = 0, rz = 0) {
  const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  obj.position.copy(cam.position).add(fwd.multiplyScalar(d)).add(up.multiplyScalar(-drop)); obj.quaternion.copy(cam.quaternion); obj.rotateZ(rz);
}
export function frame(t, ctx) {
  const { cam, scene } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const inR = (a, b) => t >= a && t < b;
  const sx = cam.position.x, where = sx < 50 ? 'st' : sx < 150 ? 'hosp' : sx < 250 ? 'home' : sx < 350 ? 'lane' : 'room';
  for (const [n, s] of Object.entries(SETS)) { s.g.visible = s.L.visible = n === where; }
  dyn.baby.visible = where === 'hosp'; dyn.phone.visible = false; dyn.key.visible = dyn.keyGlow.visible = false;
  dyn.porchGlow.visible = dyn.streetGlow.visible = where === 'lane'; dyn.car.visible = false;
  dyn.bedGlow.visible = where === 'home'; dyn.flame.visible = dyn.cake.visible = false;
  for (const m of dyn.motes) m.visible = false;
  if (THUMB) cp.moving = 0;
  cam.updateMatrixWorld();
  for (const c of Object.values(cast)) c.hide();
  let look = { focus: 3, coc: 2.0, range: 1.4, sat: 1.1, lift: [.03, .03, .05], bloom: .8, vignette: .35, tint: [1.0, 1.0, 1.0] };
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1); c.draw({ lit: -1, ...p }); return c; };
  const focusOn = (x, y, z, coc = 2.2, range = .9) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const bl = seed => blinkAt(t, seed, [], FPS);
  const talk = (a, b, f = 15) => t > a && t < b ? (Math.sin(t * f) > 0 ? .8 : .15) : 0;
  const sepia = () => { look.tint = [1.12, .98, .78]; look.sat = .55; look.vignette = .6; look.lift = [.06, .04, .02]; };

  if (where === 'home') {
    const hm = X.home, kb = hm + KBED[0], kz = KBED[1], late = t > T(110);
    scene.background.set('#0a0c18'); scene.fog.color.set('#0a0c18'); scene.fog.near = 30; scene.fog.far = 120;
    // a warm, bright bedtime (the opening), darker four years later
    dyn.homeL.intensity = late ? .8 : 2.2; dyn.homeHemi.intensity = late ? .35 : .6; dyn.bedLamp.intensity = late ? 2.2 : 4.5; dyn.bedGlow.material.opacity = late ? .5 : .75;
    dyn.homeWin.material.map = dyn.hillsNight;
    dyn.walls.forEach(m => m.visible = false); dyn.paper.paint(60, 1, true);
    const youX = kb - .45, youZ = kz + 1.0;
    if (!late) {
      const up = 1, hum = t < T(29);
      const hk = t < T(8), rock = hk ? .05 * Math.sin(t * 7) : 0;
      if (hk) { const fl = Math.max(0, t > .15 && t < .5 ? 1 - (t - .15) / .35 : 0, t > 1.42 && t < 1.8 ? 1 - (t - 1.42) / .38 : 0); look.flash = .45 * fl; dyn.homeL.intensity += 4 * fl;
        if ((t > .7 && t < .95) || (t > 2.3 && t < 2.62)) { look.tint = [1.2, .95, .68]; look.sat = .25; look.vignette = .7; } }
      put('kid3s', kb + .05 + rock, .38 - .2 * (1 - up), kz - .25, { expr: hk ? 'stare' : t > T(34) && t < T(36) ? 'smile' : t > T(36) && t < TE(43) ? 'talk' : hum ? 'smile' : 'stare', lid: hk ? 0 : hum ? .55 : 0, look: hk ? -.9 : -.5, lookY: .1, blink: bl(6), mouth: hum ? .2 + .12 * Math.sin(t * 5) : talk(T(36), TE(43), 9) });
      const froze = t > T(44), phone = t > T(75);
      put('dad', youX, 0, youZ, { expr: phone ? (t > T(83) ? 'surprised' : 'focused') : t > T(73) ? 'laugh' : froze ? 'surprised' : t > T(29) ? 'worried' : 'smile',
        look: phone ? -.1 : .6, lookY: phone ? .55 : .35, blink: froze && !phone ? 0 : bl(8), mouth: talk(T(29), TE(33)) + (t > T(73) && t < T(75) ? .7 : 0), sweat: froze && !phone ? 1 : 0,
        armR: phone ? [70, 40] : t < T(10) + 1.5 ? [55 + 10 * Math.sin(t * 3), 30] : undefined, propR: phone ? 'phone' : undefined });
      if (inR(T(75) + .3, T(87) - .2)) { dyn.phone.visible = true; const q = ramp(t, T(75) + .3, T(75) + .7);
        holdInFront(dyn.phone, cam, .3, .14 * (1 - q) - .005, -.04 + .01 * Math.sin(t * 2)); const m = t > T(83) - .1 ? 'news' : 'map'; dyn.screen.paint(m, m);
        focusOn(dyn.phone.position.x, dyn.phone.position.y, dyn.phone.position.z, 2.6, .25); }
      else focusOn(...(cam.position.distanceTo(V(kb, .8, kz)) < 1.8 ? [kb, .8, kz - .25] : [youX, 1.4, youZ]), 1.8, 1.4);
    } else {
      // four years later: he wakes up screaming; you run in; he grabs your arm and whispers
      const run = ramp(t, T(123) + .2, T(125)), grab = t > T(127);
      put('kid7', kb + .05, .38, kz - .25, { expr: t < T(123) ? 'surprised' : 'stare', mouth: t < T(123) + .4 ? 1 : talk(T(132), TE(137), 8) * .5, look: -.5, lookY: grab ? .2 : 0, blink: t < T(126) ? 0 : bl(9), sweat: 1, armL: grab ? [100, 20] : undefined });
      put('dad', lerp(kb - 3.2, kb - .45, run), 0, lerp(kz + 1.8, kz + .75, run), { expr: 'worried', look: .8, lookY: .3, blink: bl(8), sweat: 1, bob: run > 0 && run < 1 ? -Math.abs(Math.sin(t * 9)) * 10 : 0 });
      focusOn(kb, .85, kz - .25, 1.8, 1.4);
      if (t > T(132)) { look.vignette = .75; look.sat = .8; }
    }
    look.tint = late ? [.82, .86, 1.1] : [1.08, 1.0, .9]; look.bloom = .9;
  }

  if (where === 'room') {
    const rm = X.room;
    scene.background.set('#0a0c18'); scene.fog.color.set('#0a0c18'); scene.fog.near = 30; scene.fog.far = 120;
    dyn.roomL.intensity = 1.4; dyn.roomLamp.intensity = 5; dyn.roomHemi.intensity = .3; dyn.roomWin.material.color.copy(HDR(.12, .14, .32)); dyn.letter.visible = false;
    put('lilyBed', rm + 1.6, .3, .75, { expr: 'smile', lid: .4 + .5 * ramp(t, T(40), T(44)), look: -.5, blink: bl(14) });
    put('danielSit', rm + .7, 0, 1.15, { expr: 'smile', lid: .3, look: .7, lookY: .2, blink: bl(2), mouth: .2 + .15 * Math.sin(t * 4) });
    focusOn(rm + 1.2, .8, 1.0, 1.6, 1.4); sepia();
  }

  if (where === 'lane') {
    const lx = X.lane;
    scene.background.set('#070a16'); scene.fog.color.set('#0a0e1c'); scene.fog.near = 6; scene.fog.far = 26;
    rainAt(t, true, cam.position.x, cam.position.z - 3);
    dyn.doorPivot.rotation.y = 0; dyn.hallL.intensity = 0;
    focusOn(lx, 1.3, -3, 1.8, 2.0);
    look.tint = [.88, .92, 1.12]; look.sat = .9; look.vignette = .55;
  } else dyn.rain.visible = false;

  if (where === 'st') {
    scene.background.set('#06070e'); scene.fog.color.set('#06070e'); scene.fog.near = 6; scene.fog.far = 18;
    const fl = (a) => t > a && t < a + .35 ? (Math.sin((t - a) * 60) > 0 ? 1 : .3) * (1 - (t - a) / .35) : 0;
    const L = Math.max(fl(T(87) + .2), fl(T(94)));
    dyn.stWin.material.color.setRGB(.12 + 2.2 * L, .14 + 2.2 * L, .3 + 2.4 * L); dyn.stMoon.intensity = 3 + 22 * L; dyn.stHemi.intensity = 1.4 + 1.5 * L; dyn.stLamp.intensity = 5;
    const k = ramp(t, T(89), T(96)), x = lerp(2.6, .2, k), y = stepTop(x);
    put('daniel', X.st + x, y, -.45, { expr: 'neutral', look: -.6, lookY: .4, blink: bl(2), bob: -Math.abs(Math.sin(t * 7)) * 8 * (k > 0 && k < 1) });
    const grow = ramp(t, T(92), T(96)); dyn.shadowFig.visible = grow > 0; dyn.shadowFig.position.set(X.st + 3.6 - grow * 1.2, ST.land + 1.0, -1.13); dyn.shadowFig.scale.setScalar(.8 + grow * .6);
    focusOn(X.st + x, y + 1.2, -.45, 1.8, 1.4);
    look.tint = [.85, .9, 1.15]; look.sat = .6; look.vignette = .7; look.lift = [.01, .01, .04];
  }

  if (where === 'hosp') {
    scene.background.set('#e8f0ee'); scene.fog.color.set('#e8f0ee'); scene.fog.near = 30; scene.fog.far = 120;
    const bx = X.hosp + WARM[0], bz = WARM[1];
    dyn.hospL.intensity = 3.2; dyn.warmL.intensity = .6;
    dyn.baby.set(t > T(100) ? 1 : 0, 'calm', t > T(102) ? Math.sin(t * 2.6) * .9 : 0, 0);
    dyn.baby.position.set(bx, 1.21, bz + .02); dyn.baby.rotation.set(-.35, 0, 0);
    dyn.baby.lookAt(cam.position.x, 1.21 + (cam.position.y - 1.21) * .3, cam.position.z);
    dyn.mon.paint(Math.floor(t * 12), t, 'baby');
    put('doc', bx - .72, 0, bz + .15, { expr: 'surprised', look: .55, lookY: .3, blink: bl(3), tilt: 8, armR: [60, 30] });
    put('nurse', bx + .75, 0, bz + .1, { expr: 'worried', look: -.55, lookY: .3, blink: bl(4), tilt: -6 });
    focusOn(bx, 1.2, bz, 1.6, .8);
    if (t < T(99) + .6) look.flash = Math.max(0, 1 - (t - T(99)) / .6);
    look.tint = [1.0, 1.0, .98]; look.bloom = .45;
  }

  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (t > T(96) && t < T(99) + .05) { g.save(); g.globalAlpha = Math.min(1, (t - T(96)) * 4); g.fillStyle = '#000'; g.fillRect(0, 0, Wd, H); g.restore(); }
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#0c1424'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.35 - .35 * Math.min(1, k * 5), a: Math.min(1, k * 10, (1 - k) * 4) }; };
  const win = (a, b, fi = 6, fo = 5) => t > a && t < b ? Math.min(1, (t - a) * fi, (b - t) * fo) : 0;
  const Y = H * .22;
  const stamp = (text, a, b, size = 76, col = '#ffffff') => { if (t > a && t < b) txt(text, Wd * .5, Y, size, col, win(a, b)); };
  const slam = (text, t0, size = 120, col = '#ff4a3a', dur = 1.6) => { const p = pop(t0, dur); if (p) txt(text, Wd * .5, Y, size * p.sc, col, p.a, -.05); };
  // the title on frame 0
  { const a = t < T(8) ? 1 : Math.max(0, 1 - (t - T(8)) * 4); if (a > 0) { const sc = t < .15 ? 1.25 - t / .15 * .25 : 1;
    txt('WHAT IF YOUR SON', Wd * .5, H * .155, 70 * sc, '#ffffff', a); txt('REMEMBERED HIS', Wd * .5, H * .205, 70 * sc, '#ffffff', a); txt('PAST LIFE?', Wd * .5, H * .265, 104 * sc, '#ff4a3a', a); } }
  // humming: music notes over the bed
  if (t < T(29)) { const a = Math.min(1, (T(29) - t) * 3); for (let i = 0; i < 5; i++) { const u = (t * (t < T(8) ? .7 : .32) + i / 5) % 1; txt(i % 2 ? '♪' : '♫', Wd * (.3 + .1 * i + .03 * Math.sin(t * 2 + i)), H * (.62 - .25 * u), 76, '#ffd23a', a * Math.sin(u * Math.PI)); } }
  stamp('"I used to sing it to my daughter."', T(36), T(44) - .1, 52, '#ffe0a8');
  stamp("HE'S THREE.", T(44), T(51), 96, '#ffffff');
  stamp('"My name was DANIEL."', T(56), T(61) - .1, 64, '#ffd23a');
  slam('14 WILLOW LANE', T(70), 100, '#ff4a3a', 2.2);
  slam("IT'S REAL", T(82), 130, '#ff4a3a', 1.8);
  stamp('NEVER SEEN AGAIN', T(95), T(99) + .4, 80, '#ff4a3a');
  if (t > T(102) && t < T(109)) { const a = win(T(102), T(109)); txt('VANISHED: MARCH 3', Wd * .5, H * .27, 64, '#ff4a3a', a); txt('YOUR SON BORN: MARCH 3', Wd * .5, H * .32, 64, '#ffd23a', Math.min(a, (t - T(105)) * 5)); }
  stamp('4 YEARS LATER', T(116), T(120), 92, '#ffd23a');
  if (t > T(132) && t < T(138)) txt('"Dad… I know who did it."', Wd * .5, Y, 66, '#ffe0a8', win(T(132), T(138)));
  // like
  { const a0 = T(109), a1 = T(116), clk = T(110) + .25; if (t > a0 && t < a1) {
    const k = Math.min(1, (t - a0) * 4, (a1 - t) * 5), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .3); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#0c1424'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#0c1424'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore(); } }
  // the age counter (top right)
  { const mem = inT(T(39), T(44)) || inT(T(61), T(73)) || inT(T(87), T(99));
    const age = mem ? null : t < T(99) ? 'AGE 3' : t < T(116) ? 'DAY 1' : 'AGE 7';
    const w = 300 * s, x0 = Wd * .95 - w, y0 = H * .045;
    g.save(); g.fillStyle = 'rgba(12,20,36,.82)'; g.beginPath(); g.roundRect(x0, y0, w, 92 * s, 24 * s); g.fill();
    g.font = `900 ${42 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = age ? '#ffd23a' : '#ff4a3a'; g.fillText(age || 'DANIEL, 34', x0 + w / 2, y0 + 48 * s); g.restore(); }
  drawBadge(g, Wd, H, 'WHAT IF #15');
  drawPart2(g, t, T(138), Wd, H, { text: 'FULL STORY', sub: 'ON MY CHANNEL', y: .2 });
  function inT(a, b) { return t > a && t < b; }
}
