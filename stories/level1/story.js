// level1: "Every monster I kill drops an item" Ep. 1 (16:9 long video test, 3:12). Flat 2D side view in a muted palette:
// FOREST (x 0: the opening flash-forward and the fight), HOUSE (x 100: Mom's sick room), MARKET (x 200: the weapon stall),
// EDGE (x 300: the road out of town, a notice board, the forest sign, and our front door for the ending).
// Characters are Toon cards (short legs, no ears); goblins are canvas cards from engine/src/monsters.js; drops come from items.js.
import * as THREE from 'three';
import { Toon } from '/engine/src/toon.js';
import { CamPath } from '/engine/src/camera.js';
import { alive, talkBody, walk, run, react } from '/engine/src/alive.js';
import { drawItem, TIERS } from '/engine/src/items.js';
import { goblin, nameplate } from '/engine/src/monsters.js';
import { V, HDR, cv } from '/stories/misir/lib.js';

export const NAME = 'level1';
export const FPS = 30;
export const SIZE = [1920, 1080];
export const CAPTION = { y: .885, size: 64 };
export let DUR = 192;
export const CUES = [];
export const WORDS = 'voice/words_caps.json';
// flags for cut-down videos that import this story (level1s): opening title, end overlays, a camera hook after the camera is set
export const OPT = { title: true, end: true, camHook: null };
const Q = new URLSearchParams(location.search), NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const SM = k => k * k * (3 - 2 * k);
const ramp = (t, a, b) => SM(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
let T = i => 0, TE = i => 0;
const SETS = {}, dyn = {}, cast = {};
const FX = 0, HX = 100, MX = 200, EX = 300;
const FRONT = 0, RIGHT = Math.PI / 2, LEFT = -Math.PI / 2;

function canvasPlane(w, h, pw, draw, { alpha = true } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); draw(g, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, transparent: alpha, alphaTest: alpha ? .05 : 0 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.userData.noShadow = true; return mesh; }
function dynPlane(w, h, pw, ph, order = 6) {               // a plane with a canvas we redraw per frame
  const [c, g] = cv(pw, ph), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.renderOrder = order; m.userData.noShadow = true; m.visible = false; return { m, g, t, c }; }
function newSet(scene, name, x0) { const g = new THREE.Group(); scene.add(g); SETS[name] = { g, x0 }; return g; }
function layer(G, x, z, y, w, h, draw, pw = 2400) { const m = canvasPlane(w, h, pw, draw); m.position.set(x, y, z); G.add(m); return m; }
const ink = '#2a2018';
function house(g, x, y, w, h, wall = '#d8ccb4', roof = '#8a5a3e') {          // a little flat house for the far layers
  g.fillStyle = wall; g.fillRect(x - w / 2, y - h, w, h); g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(x - w / 2, y - h, w, h);
  g.fillStyle = roof; g.beginPath(); g.moveTo(x - w * .62, y - h); g.lineTo(x, y - h - h * .7); g.lineTo(x + w * .62, y - h); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#6a4630'; g.fillRect(x + w * .08, y - h * .55, w * .24, h * .55); g.fillRect(x - w * .36, y - h * .78, w * .2, h * .22); }
function tree(g, x, y, h, trunk, leaf, R) {
  g.fillStyle = trunk; g.fillRect(x - h * .04, y - h * .55, h * .08, h * .55);
  g.fillStyle = leaf; for (let k = 0; k < 3; k++) { const w = h * (.42 - k * .1), yy = y - h * .35 - k * h * .2; g.beginPath(); g.moveTo(x - w / 2, yy); g.lineTo(x, yy - h * .36); g.lineTo(x + w / 2, yy); g.closePath(); g.fill(); } }
function ground(G, x, color, top, R, w = 70) {
  const fl = canvasPlane(w, 2.4, 2400, (g, W, H) => { g.fillStyle = color; g.fillRect(0, 0, W, H); g.fillStyle = top; g.fillRect(0, 0, W, 10);
    g.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 140; i++) g.fillRect(R() * W, 18 + R() * (H - 30), 14 + R() * 16, 4); }, { alpha: false });
  fl.position.set(x, -1.2, -.3); G.add(fl); return fl; }

// ---------------------------------------------------------------- FOREST (x 0)
const TREE_X = FX - 2.6;                                    // the tree you back up against
function buildForest(scene) {
  const G = newSet(scene, 'forest', FX), R = rnd(11);
  layer(G, FX, -16, 5, 140, 30, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#a8b4ac'); gr.addColorStop(1, '#d4d4c0'); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
  layer(G, FX, -12, 3.6, 110, 9, (g, W, H) => { for (let i = 0; i < 70; i++) tree(g, (i + R() * .5) / 70 * W, H, H * (.6 + R() * .4), '#b0b6a6', '#b4bca8', R); });
  layer(G, FX, -7, 2.8, 80, 7, (g, W, H) => { for (let i = 0; i < 46; i++) tree(g, (i + R() * .6) / 46 * W, H, H * (.6 + R() * .4), '#a0a48e', '#9cac88', R); });
  layer(G, FX, -3.5, 2.6, 60, 6, (g, W, H) => { for (let i = 0; i < 18; i++) tree(g, (i + R() * .7) / 18 * W, H, H * (.55 + R() * .3), '#8e8a70', '#86986e', R); });
  ground(G, FX, '#8a7a58', '#a8986e', R);
  // the big tree (trunk + crown) behind you
  layer(G, TREE_X, -.6, 2.6, 2.6, 5.6, (g, W, H) => { g.fillStyle = '#5a4630'; g.strokeStyle = ink; g.lineWidth = 8;
    g.beginPath(); g.moveTo(W * .36, H); g.lineTo(W * .4, H * .3); g.lineTo(W * .6, H * .3); g.lineTo(W * .66, H); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#4a3826'; g.lineWidth = 5; for (const x of [.45, .52, .58]) { g.beginPath(); g.moveTo(W * x, H * .4); g.lineTo(W * (x + .01), H * .95); g.stroke(); }
    g.fillStyle = '#4e6a42'; g.strokeStyle = ink; g.lineWidth = 8; for (const [cx, cy, r] of [[.5, .2, .36], [.24, .3, .24], [.78, .3, .24]]) { g.beginPath(); g.arc(W * cx, H * cy, W * r, 0, 6.29); g.fill(); g.stroke(); } }, 900);
  dyn.gash = layer(G, TREE_X + .25, -.55, 1.55, .5, .5, (g, W, H) => { g.strokeStyle = '#d8c8a0'; g.lineWidth = 14; g.beginPath(); g.moveTo(W * .2, H * .3); g.lineTo(W * .8, H * .7); g.stroke(); }, 200);
  dyn.gash.visible = false;
  // bushes the goblins come out of
  dyn.bushes = [];
  for (const [bx, z, s] of [[FX + 2.4, -.5, 1], [FX + 4.4, -.45, 1.1], [FX + 6.2, -.5, .9], [FX - 5.5, -.6, 1.2], [FX + 13.5, -.6, 1.3]]) {
    const b = layer(G, bx, z, .32 * s, 1.6 * s, .9 * s, (g, W, H) => { g.fillStyle = '#5a7a46'; g.strokeStyle = ink; g.lineWidth = 7;
      g.beginPath(); g.moveTo(W * .05, H); for (const [cx, cy, r] of [[.2, .55, .2], [.42, .35, .26], [.66, .4, .24], [.85, .6, .16]]) g.arc(W * cx, H * cy, W * r, Math.PI, 0); g.lineTo(W * .95, H); g.closePath(); g.fill(); g.stroke(); }, 500);
    b.userData.home = b.position.clone(); dyn.bushes.push(b); }
  // falling leaves (they freeze with time)
  const [lc, lg] = cv(64, 64); lg.fillStyle = '#a8a060'; lg.strokeStyle = ink; lg.lineWidth = 4; lg.beginPath(); lg.ellipse(32, 32, 26, 12, .5, 0, 6.29); lg.fill(); lg.stroke();
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; dyn.leaves = [];
  for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.09, .09), new THREE.MeshBasicMaterial({ map: lt, transparent: true, alphaTest: .1, side: THREE.DoubleSide })); m.renderOrder = 4; G.add(m); dyn.leaves.push(m); }
}
// ---------------------------------------------------------------- HOUSE (x 100): one room seen from the side
const BED_X = HX - .9, DOOR_X = HX + 3.6, TABLE_X = HX + 1.3;
function buildHouse(scene) {
  const G = newSet(scene, 'house', HX), R = rnd(5);
  dyn.wallDay = layer(G, HX, -1.6, 1.6, 16, 5, (g, W, H) => { g.fillStyle = '#c8b494'; g.fillRect(0, 0, W, H); g.strokeStyle = '#a8946e'; g.lineWidth = 6; for (let x = 0; x < W; x += 80) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    g.fillStyle = '#8a6a48'; g.fillRect(0, H * .9, W, H * .1); });
  dyn.win = layer(G, HX + .4, -1.55, 2.1, 1.2, 1.0, (g, W, H) => { g.fillStyle = '#6a4a30'; g.fillRect(0, 0, W, H); g.fillStyle = '#c8d8dc'; g.fillRect(W * .1, H * .1, W * .8, H * .8); g.fillStyle = '#6a4a30'; g.fillRect(W * .47, 0, W * .06, H); g.fillRect(0, H * .47, W, H * .06); }, 400);
  dyn.winN = layer(G, HX + .4, -1.54, 2.1, 1.2, 1.0, (g, W, H) => { g.fillStyle = '#6a4a30'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a3048'; g.fillRect(W * .1, H * .1, W * .8, H * .8); g.fillStyle = '#e8e4c8'; g.beginPath(); g.arc(W * .72, H * .3, 14, 0, 6.29); g.fill(); g.fillStyle = '#6a4a30'; g.fillRect(W * .47, 0, W * .06, H); g.fillRect(0, H * .47, W, H * .06); }, 400);
  ground(G, HX, '#7a5a3e', '#9a7654', R, 30);
  // the bed (side view): frame, mattress, blanket over Mom drawn on a front layer
  layer(G, BED_X, -.7, .42, 2.6, .9, (g, W, H) => { g.fillStyle = '#7a5434'; g.strokeStyle = ink; g.lineWidth = 7; g.fillRect(W * .02, H * .1, W * .06, H * .9); g.strokeRect(W * .02, H * .1, W * .06, H * .9);
    g.fillRect(W * .92, H * .35, W * .06, H * .65); g.strokeRect(W * .92, H * .35, W * .06, H * .65); g.fillRect(W * .02, H * .55, W * .96, H * .16); g.strokeRect(W * .02, H * .55, W * .96, H * .16);
    g.fillStyle = '#e8e0cc'; g.fillRect(W * .08, H * .42, W * .84, H * .14); g.strokeRect(W * .08, H * .42, W * .84, H * .14); g.fillStyle = '#f4f0e4'; g.beginPath(); g.ellipse(W * .17, H * .4, W * .08, H * .08, 0, 0, 6.29); g.fill(); g.stroke(); }, 900);
  dyn.blanket = layer(G, BED_X + .2, .32, .58, 1.7, .56, (g, W, H) => { g.fillStyle = '#8a9ab0'; g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.moveTo(W * .02, H * .92); g.quadraticCurveTo(W * .02, H * .1, W * .2, H * .1); g.quadraticCurveTo(W * .3, H * .14, W * .4, H * .2);
    g.quadraticCurveTo(W * .7, H * .12, W * .96, H * .5); g.lineTo(W * .96, H * .9); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = '#6a7a90'; g.lineWidth = 5; for (const x of [.3, .55, .8]) { g.beginPath(); g.moveTo(W * x, H * .25); g.lineTo(W * x, H * .85); g.stroke(); } }, 700);
  dyn.blanket.visible = false;
  dyn.momBed = dynPlane(2.4, .94, 1024, 401, 5); dyn.momBed.m.position.set(BED_X - .0, .62, -.3); G.add(dyn.momBed.m);
  // a stool with the cup, the table, the door, a shelf
  layer(G, BED_X + 1.65, -.6, .3, .5, .6, (g, W, H) => { g.fillStyle = '#7a5434'; g.strokeStyle = ink; g.lineWidth = 6; g.fillRect(W * .1, H * .2, W * .8, H * .12); g.strokeRect(W * .1, H * .2, W * .8, H * .12); g.fillRect(W * .2, H * .3, W * .1, H * .7); g.fillRect(W * .7, H * .3, W * .1, H * .7); }, 200);
  dyn.cup = layer(G, BED_X + 1.65, -.55, .68, .16, .18, (g, W, H) => { g.fillStyle = '#d8d0c0'; g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.moveTo(W * .15, H * .1); g.lineTo(W * .85, H * .1); g.lineTo(W * .75, H * .95); g.lineTo(W * .25, H * .95); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#8ab8d8'; g.fillRect(W * .2, H * .18, W * .6, H * .12); }, 100);
  layer(G, TABLE_X, -.7, .42, 1.4, .85, (g, W, H) => { g.fillStyle = '#7a5434'; g.strokeStyle = ink; g.lineWidth = 7; g.fillRect(0, H * .02, W, H * .14); g.strokeRect(0, H * .02, W, H * .14); g.fillRect(W * .08, H * .16, W * .08, H * .84); g.fillRect(W * .84, H * .16, W * .08, H * .84); }, 500);
  layer(G, DOOR_X, -1.5, 1.05, 1.1, 2.1, (g, W, H) => { g.fillStyle = '#6a4a30'; g.strokeStyle = ink; g.lineWidth = 8; g.fillRect(W * .05, 0, W * .9, H); g.strokeRect(W * .05, 0, W * .9, H);
    g.strokeStyle = '#5a3c26'; g.lineWidth = 5; for (const x of [.3, .5, .7]) { g.beginPath(); g.moveTo(W * x, H * .04); g.lineTo(W * x, H * .96); g.stroke(); } g.fillStyle = '#c8a050'; g.beginPath(); g.arc(W * .8, H * .55, 10, 0, 6.29); g.fill(); }, 400);
  layer(G, HX + 2.0, -1.5, 2.3, 1.4, .5, (g, W, H) => { g.fillStyle = '#7a5434'; g.fillRect(0, H * .8, W, H * .2); for (let i = 0; i < 5; i++) { g.fillStyle = ['#a8705a', '#8a9a6a', '#c8b07a', '#7a8aa0', '#b88a5a'][i]; g.fillRect(W * (.06 + i * .19), H * (.3 + (i % 2) * .1), W * .12, H * (.5 - (i % 2) * .1)); } }, 400);
  // the healing light (a big red glow that fills the room)
  dyn.redGlow = dynPlane(9, 5, 256, 256, 7); dyn.redGlow.m.position.set(BED_X - .05, 1.1, .6); G.add(dyn.redGlow.m);
  { const g = dyn.redGlow.g, gr = g.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, 'rgba(255,120,90,.95)'); gr.addColorStop(.4, 'rgba(255,70,50,.5)'); gr.addColorStop(1, 'rgba(255,60,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); dyn.redGlow.t.needsUpdate = true; }
  // the night table: the three drops lying on it
  dyn.tableItems = [];
  for (const [name, tier, dx] of [['sword', 'white', -.35], ['boots', 'green', .1], ['pouch', 'white', .45]]) {
    const d = dynPlane(.5, .5, 256, 256, 6); d.m.position.set(TABLE_X + dx, 1.0, -.5); G.add(d.m); drawItem(d.g, name, 128, 128, 190, { tier, glow: .6 }); d.t.needsUpdate = true; dyn.tableItems.push(d.m); }
}
// Mom lying in bed, seen from the side: head on the pillow facing up, hair on the pillow, the blanket over her up to the neck
// o: { sick 0..1, eyes 'shut' | 'half' | 'open', smile 0..1, breath (rate), hand 0..1 (her hand out on the blanket), night }
function drawMomBed(D, t, o) {
  const g = D.g; g.clearRect(0, 0, 1024, 401); g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = ink;
  const hx = 190, hy = 168, rx = 112, ry = 124, sick = o.sick || 0;
  // hair spread on the pillow, behind the head
  g.fillStyle = '#5a3a2a'; g.lineWidth = 9; g.beginPath(); g.moveTo(hx + 30, hy - ry + 6); g.bezierCurveTo(hx - 150, hy - 150, hx - 190, hy + 40, hx - 120, hy + 150);
  g.quadraticCurveTo(hx - 40, hy + 150, hx + 10, hy + 110); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = '#7a5440'; g.lineWidth = 4; for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(hx - 40 - k * 30, hy - 90 + k * 10); g.quadraticCurveTo(hx - 120 - k * 10, hy - 10, hx - 90 - k * 10, hy + 110); g.stroke(); }
  // the head (white egg, the face looks up)
  const skin = `rgb(${Math.round(255 - 30 * sick)},${Math.round(255 - 8 * sick)},${Math.round(255 - 40 * sick)})`;
  g.strokeStyle = ink; g.lineWidth = 10; g.fillStyle = skin; g.beginPath(); g.ellipse(hx, hy, rx, ry, -.25, 0, 6.29); g.fill(); g.stroke();
  // the face, on the upper side of the head (profile turned up)
  const ex = hx + 34, ey = hy - 58;
  g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 8;
  if (o.eyes === 'open') { g.beginPath(); g.ellipse(ex, ey, 11, 15, 0, 0, 6.29); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 3, ey - 5, 4, 0, 6.29); g.fill(); g.fillStyle = ink; }
  else if (o.eyes === 'half') { g.beginPath(); g.moveTo(ex - 18, ey - 2); g.lineTo(ex + 18, ey - 4); g.stroke(); g.beginPath(); g.ellipse(ex, ey + 3, 10, 7, 0, 0, Math.PI); g.fill(); }
  else { g.beginPath(); g.moveTo(ex - 18, ey); g.quadraticCurveTo(ex, ey + 12, ex + 18, ey - 2); g.stroke(); }
  g.lineWidth = 7; g.beginPath(); g.moveTo(ex - 22, ey - 30 + sick * 6); g.quadraticCurveTo(ex, ey - 40 - (o.smile || 0) * 4, ex + 22, ey - 32 - sick * 6); g.stroke();   // brow (worried when sick)
  const mx = hx + 78, my = hy - 36, sm = o.smile || 0; g.lineWidth = 7; g.beginPath(); g.moveTo(mx - 14, my - 10); g.quadraticCurveTo(mx + 6 - sm * 14, my - 2 + sm * 4, mx + 10, my + 16); g.stroke();   // mouth near the chin, curving up into a smile
  if (sm > .3) { g.fillStyle = `rgba(255,140,150,${.45 * sm})`; g.beginPath(); g.ellipse(hx + 40, hy - 10, 26, 16, -.3, 0, 6.29); g.fill(); }
  if (sick > .3) { g.globalAlpha = sick; g.fillStyle = '#9fd4ff'; g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.moveTo(hx - 50, hy - 112); g.quadraticCurveTo(hx - 70, hy - 82, hx - 50, hy - 76); g.quadraticCurveTo(hx - 30, hy - 82, hx - 50, hy - 112); g.fill(); g.stroke(); g.globalAlpha = 1; }
  // the blanket over her, from the neck to the feet, breathing
  const br = Math.sin(t * (o.breath || 3)) * 5;
  g.fillStyle = o.night ? '#6a7890' : '#8a9ab0'; g.strokeStyle = ink; g.lineWidth = 9; g.beginPath(); g.moveTo(hx + 70, 401);
  g.lineTo(hx + 70, hy + 62); g.quadraticCurveTo(hx + 90, 170 - br, 420, 150 - br); g.quadraticCurveTo(560, 140 - br * .5, 680, 176); g.quadraticCurveTo(820, 188, 900, 150); g.quadraticCurveTo(950, 130, 990, 170); g.lineTo(1010, 401); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = o.night ? '#e0dcd0' : '#f4f0e4'; g.beginPath(); g.moveTo(hx + 66, hy + 62); g.quadraticCurveTo(hx + 90, 160 - br, 400, 150 - br); g.lineTo(400, 178 - br); g.quadraticCurveTo(hx + 92, 190 - br, hx + 70, hy + 92); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke();   // the sheet's folded edge
  g.strokeStyle = '#6a7a90'; g.lineWidth = 5; for (const x of [520, 700, 860]) { g.beginPath(); g.moveTo(x, 200); g.quadraticCurveTo(x + 10, 290, x - 6, 380); g.stroke(); }
  // her hand out on the blanket (to take the stone)
  if (o.hand > 0) { const k = o.hand, ax = 470, ay = 150 - br; g.strokeStyle = ink; g.lineWidth = 16; g.beginPath(); g.moveTo(300, 176 - br); g.quadraticCurveTo(400, 150 - br - 20 * k, ax, ay - 10 * k); g.stroke();
    g.strokeStyle = '#a89a7a'; g.lineWidth = 9; g.beginPath(); g.moveTo(300, 176 - br); g.quadraticCurveTo(400, 150 - br - 20 * k, ax - 20, ay - 8 * k); g.stroke();
    g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.arc(ax + 6, ay - 12 * k, 20, 0, 6.29); g.fill(); g.stroke(); }
  g.restore(); D.t.needsUpdate = true; }
// ---------------------------------------------------------------- MARKET (x 200)
const STALL_X = MX + 2.2;
function buildMarket(scene) {
  const G = newSet(scene, 'market', MX), R = rnd(8);
  layer(G, MX, -16, 5, 140, 30, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#b8c0c0'); gr.addColorStop(1, '#dcd8c8'); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
  layer(G, MX, -9, 2.6, 90, 6, (g, W, H) => { for (let i = 0; i < 24; i++) house(g, (i + .5) / 24 * W, H, 70 + R() * 20, 64 + R() * 18, ['#d8ccb4', '#cfc0a4', '#e0d4bc'][i % 3], ['#8a5a3e', '#7a5040', '#96664a'][i % 3]); });
  layer(G, MX, -4, 1.7, 40, 3.4, (g, W, H) => {                // the row of stalls with striped awnings
    for (let i = 0; i < 12; i++) { const x = (i + .5) / 12 * W, w = W / 12 * .8, cols = [['#c86a4a', '#f0e4c8'], ['#5a8a7a', '#f0e4c8'], ['#c8a04a', '#f0e4c8']][i % 3];
      g.fillStyle = '#8a6a48'; g.fillRect(x - w / 2, H * .3, 10, H * .7); g.fillRect(x + w / 2 - 10, H * .3, 10, H * .7);
      for (let k = 0; k < 6; k++) { g.fillStyle = cols[k % 2]; g.fillRect(x - w / 2 + k * w / 6, H * .2, w / 6, H * .14); } g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(x - w / 2, H * .2, w, H * .14);
      g.fillStyle = '#9a7654'; g.fillRect(x - w / 2, H * .7, w, H * .3); g.strokeRect(x - w / 2, H * .7, w, H * .3);
      for (let k = 0; k < 4; k++) { g.fillStyle = ['#c84a3a', '#e8c04a', '#6a9a4a', '#d88a3a'][(i + k) % 4]; g.beginPath(); g.arc(x - w / 3 + k * w / 4.5, H * .68, 12, 0, 6.29); g.fill(); } } });
  ground(G, MX, '#c4b494', '#d8caa8', R);
  // the weapon stall: posts, an awning, a rack of swords, the counter in front of the merchant
  layer(G, STALL_X, -.9, 1.35, 3.0, 2.7, (g, W, H) => { g.strokeStyle = ink; g.lineWidth = 8; g.fillStyle = '#7a5434'; g.fillRect(W * .04, H * .12, W * .05, H * .88); g.fillRect(W * .91, H * .12, W * .05, H * .88);
    for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#e8dcc0' : '#8a4a3a'; g.fillRect(W * .02 + k * W * .12, H * .06, W * .12, H * .12); } g.strokeRect(W * .02, H * .06, W * .96, H * .12);
    g.fillStyle = '#5a4430'; g.fillRect(W * .15, H * .3, W * .7, H * .05);
    for (let k = 0; k < 7; k++) { const x = W * (.2 + k * .1); g.fillStyle = k === 6 ? '#a88a6a' : '#c8ccd4'; g.fillRect(x - 6, H * .34, 12, H * .32); g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(x - 6, H * .34, 12, H * .32); g.fillStyle = '#8a6a3a'; g.fillRect(x - 18, H * .32, 36, 8); }
    g.font = `900 ${H * .07}px Arial`; g.textAlign = 'center'; g.fillStyle = '#3a2a1a'; g.fillText('WEAPONS', W * .5, H * .27); }, 900);
  layer(G, STALL_X, .25, .42, 2.6, .84, (g, W, H) => { g.fillStyle = '#8a6440'; g.strokeStyle = ink; g.lineWidth = 8; g.fillRect(0, H * .08, W, H * .92); g.strokeRect(0, H * .08, W, H * .92);
    g.fillStyle = '#6a4a30'; g.fillRect(0, 0, W, H * .12); g.strokeRect(0, 0, W, H * .12); g.strokeStyle = '#6a4a30'; g.lineWidth = 5; for (const x of [.25, .5, .75]) { g.beginPath(); g.moveTo(W * x, H * .15); g.lineTo(W * x, H); g.stroke(); } }, 800);
  // a chicken
  dyn.chicken = dynPlane(.5, .5, 256, 256, 3); dyn.chicken.m.position.set(MX, .25, .3); G.add(dyn.chicken.m);
}
function drawChicken(g, t) { g.clearRect(0, 0, 256, 256); g.save(); g.translate(128, 230); g.lineJoin = 'round'; g.strokeStyle = ink; g.lineWidth = 7; const b = Math.abs(Math.sin(t * 10)) * 6;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 14, -40); g.lineTo(s * 16 + Math.sin(t * 10 + s) * 8, -4); g.strokeStyle = '#d8a030'; g.lineWidth = 6; g.stroke(); } g.strokeStyle = ink; g.lineWidth = 7;
  g.translate(0, -b); g.fillStyle = '#f4f0e4'; g.beginPath(); g.ellipse(0, -80, 66, 48, 0, 0, 6.29); g.fill(); g.stroke(); g.beginPath(); g.ellipse(-54, -130, 30, 34, 0, 0, 6.29); g.fill(); g.stroke();
  g.fillStyle = '#d84a3a'; g.beginPath(); g.ellipse(-58, -168, 14, 10, 0, 0, 6.29); g.fill(); g.fillStyle = '#e8b030'; g.beginPath(); g.moveTo(-82, -134); g.lineTo(-104, -126); g.lineTo(-82, -120); g.fill(); g.stroke();
  g.fillStyle = ink; g.beginPath(); g.arc(-64, -136, 5, 0, 6.29); g.fill(); g.fillStyle = '#e8e0d0'; g.beginPath(); g.moveTo(50, -100); g.lineTo(84, -126); g.lineTo(70, -80); g.closePath(); g.fill(); g.stroke(); g.restore(); }
// ---------------------------------------------------------------- EDGE (x 300): the road out of town, the board, the sign; our front door
const SIGN_X = EX + 3.2, BOARD_X = EX - .6, FRONT_X = EX - 8;
function buildEdge(scene) {
  const G = newSet(scene, 'edge', EX), R = rnd(3);
  layer(G, EX, -16, 5, 160, 30, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#b4bcbc'); gr.addColorStop(1, '#dcd8c8'); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
  layer(G, EX, -11, 3.2, 110, 8, (g, W, H) => { g.fillStyle = '#b4aa94'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += W / 18) g.lineTo(x, H * (.3 + R() * .35)); g.lineTo(W, H); g.fill(); });
  layer(G, EX, -6.5, 2.2, 80, 5, (g, W, H) => { g.fillStyle = '#8e8e6c'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, H * (.45 + .1 * Math.sin(x / W * 11))); g.lineTo(W, H); g.fill();
    for (let i = 0; i < 18; i++) { const x = W * (.02 + i * .028); if (x > W * .53) break; house(g, x, H * (.8 + .05 * Math.sin(i)), 52, 44); }
    for (let i = 0; i < 40; i++) tree(g, W * (.56 + i * .011) + R() * 10, H * .98, H * (.55 + R() * .4), '#4a4a3a', '#46583e', R); });   // the dark forest on the right
  ground(G, EX, '#c4b494', '#d8caa8', R, 80);
  // the notice board (goblins = gold)
  layer(G, BOARD_X, -.7, 1.0, 1.5, 2.0, (g, W, H) => { g.fillStyle = '#7a5434'; g.strokeStyle = ink; g.lineWidth = 8; g.fillRect(W * .12, H * .5, W * .08, H * .5); g.fillRect(W * .8, H * .5, W * .08, H * .5);
    g.fillRect(W * .04, H * .04, W * .92, H * .56); g.strokeRect(W * .04, H * .04, W * .92, H * .56); g.fillStyle = '#efe4c8'; g.fillRect(W * .16, H * .1, W * .68, H * .44); g.strokeRect(W * .16, H * .1, W * .68, H * .44);
    g.save(); g.translate(W * .38, H * .48); g.scale(.17, .17); goblin(g, { pose: 'idle' }); g.restore();
    g.font = `900 ${H * .08}px Arial`; g.textAlign = 'center'; g.fillStyle = '#3a2a1a'; g.fillText('=', W * .58, H * .34); drawItem(g, 'coin', W * .72, H * .32, H * .14); }, 600);
  // the forest sign
  layer(G, SIGN_X, -.5, .85, 1.6, 1.7, (g, W, H) => { g.fillStyle = '#7a5434'; g.strokeStyle = ink; g.lineWidth = 8; g.fillRect(W * .46, H * .3, W * .08, H * .7); g.strokeRect(W * .46, H * .3, W * .08, H * .7);
    g.beginPath(); g.moveTo(W * .04, H * .06); g.lineTo(W * .84, H * .06); g.lineTo(W * .98, H * .2); g.lineTo(W * .84, H * .34); g.lineTo(W * .04, H * .34); g.closePath(); g.fill(); g.stroke();
    g.font = `900 ${H * .1}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f0e4c8'; g.fillText('FOREST', W * .46, H * .16); g.font = `900 ${H * .055}px Arial`; g.fillText('NEVER GO ALONE', W * .46, H * .27); }, 600);
  // our house front (for the ending) with the door, and goblin tracks on the road
  layer(G, FRONT_X, -.8, 1.4, 4.0, 2.9, (g, W, H) => { g.fillStyle = '#d8ccb4'; g.strokeStyle = ink; g.lineWidth = 8; g.fillRect(W * .06, H * .3, W * .88, H * .7); g.strokeRect(W * .06, H * .3, W * .88, H * .7);
    g.fillStyle = '#8a5a3e'; g.beginPath(); g.moveTo(0, H * .32); g.lineTo(W * .5, 0); g.lineTo(W, H * .32); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#6a4a30'; g.fillRect(W * .58, H * .52, W * .2, H * .48); g.strokeRect(W * .58, H * .52, W * .2, H * .48); g.fillStyle = '#c8d8dc'; g.fillRect(W * .18, H * .5, W * .22, H * .2); g.strokeRect(W * .18, H * .5, W * .22, H * .2); }, 900);
  dyn.tracks = [];
  const [tc, tg] = cv(128, 128); tg.fillStyle = 'rgba(50,34,20,.9)'; tg.beginPath(); tg.ellipse(64, 76, 26, 34, 0, 0, 6.29); tg.fill(); for (const [x, y] of [[40, 30], [64, 22], [88, 30]]) { tg.beginPath(); tg.ellipse(x, y, 9, 13, 0, 0, 6.29); tg.fill(); }
  const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace; const RT = rnd(21);
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.36, .36), new THREE.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false })); m.rotation.x = -1.25; m.rotation.z = RT() * .6 - .3;
    m.position.set(FRONT_X + .8 + i * .22 + (RT() - .5) * .3, .06, .2 + (RT() - .5) * .9); m.userData.k = i / 40; m.renderOrder = 2; m.visible = false; G.add(m); dyn.tracks.push(m); }
}
// ---------------------------------------------------------------- goblin cards, item drops, poofs
const GW = 1.5, GH = 1.5;                                            // goblin plane (world m); canvas 600x600, feet at (300, 590)
function goblinCard(scene) {
  const [c, g] = cv(600, 600), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .05, side: THREE.DoubleSide }));
  m.geometry.translate(0, GH / 2 - GH * 10 / 600, 0); m.userData.noShadow = true; m.renderOrder = 3; scene.add(m);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(.32, 24), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .18, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.scale.set(1, .35, 1); scene.add(sh);
  return { m, g, t, sh, key: '' }; }
// pose a goblin: x, y (feet), z, dir (-1 faces left = default, 1 faces right), pose, size, extra { rot, white, squash }
function putGob(G, t, x, y, z, dir, pose, size = 1, o = {}) {
  G.m.visible = G.sh.visible = true; G.m.position.set(x, y, z); G.m.rotation.set(0, 0, o.rot || 0); const sq = o.squash || 0;
  G.m.scale.set(size * dir * -1 * (1 + sq * .25), size * (1 - sq * .25), 1);
  G.sh.position.set(x, .01, z); G.sh.scale.set(size * (1 - Math.min(.6, y * .5)), .35, 1);
  const tt = o.frozen != null ? o.frozen : t, key = pose + (o.white ? 'w' : '') + Math.round(tt * 30);
  if (key !== G.key) { G.key = key; G.g.clearRect(0, 0, 600, 600); G.g.save(); G.g.translate(300, 590); G.g.scale(.86, .86); goblin(G.g, { pose: o.white ? 'hurt' : pose, t: tt }); G.g.restore(); G.t.needsUpdate = true; } }
function hideGob(G) { G.m.visible = G.sh.visible = false; }
function itemPlane(scene) { const d = dynPlane(.62, .62, 320, 320, 6); scene.add(d.m); d.key = ''; return d; }
function putItem(d, name, tier, x, y, z, size, t, rot = 0, glow = 1) {
  d.m.visible = true; d.m.position.set(x, y, z); d.m.scale.setScalar(size); const key = name + tier + Math.round(t * 15) + Math.round(rot * 20);
  if (key !== d.key) { d.key = key; d.g.clearRect(0, 0, 320, 320); drawItem(d.g, name, 160, 160, 200, { tier, rot, glow: glow * (.85 + .15 * Math.sin(t * 6)) }); d.t.needsUpdate = true; } }
// a drop: pops out of the kill at (x, y), arcs to x + dx, bounces, hovers; at tf flies to the hero
function dropPos(t, D, hero) {
  const k = lin(t, D.t0, D.t0 + .6); let x = D.x + D.dx * k, y = D.y + Math.sin(k * Math.PI) * (D.up ?? 1.0);
  if (k >= 1) { const b = lin(t, D.t0 + .6, D.t0 + .95); y = D.y * 0 + .38 + Math.abs(Math.sin(b * Math.PI)) * .22 * (1 - b) + (b >= 1 ? .06 * Math.sin(t * 3 + D.x) : 0); }
  if (D.tf && hero) { const f = SM(lin(t, D.tf, D.tf + .35)); x = lerp(x, hero[0], f); y = lerp(y, hero[1], f); return { x, y, s: 1 - .75 * f, spin: k < 1 ? k * 8 : Math.sin(t * 2) * .1, gone: t > D.tf + .35 }; }
  return { x, y, s: 1, spin: k < 1 ? k * 8 : Math.sin(t * 2) * .1, gone: false }; }
function poofs(scene, n = 3) { const P = []; for (let j = 0; j < n; j++) { const arr = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(.16, 14), new THREE.MeshBasicMaterial({ color: '#efe9df', transparent: true, depthWrite: false })); m.renderOrder = 5; m.visible = false; scene.add(m); arr.push(m); } P.push(arr); } return P; }
function poofAt(arr, t, t0, x, y, z, col = '#efe9df') { arr.forEach((m, i) => { const k = lin(t, t0, t0 + .55 + i * .02); m.visible = t > t0 && k < 1; if (!m.visible) return;
  const a = i / 12 * Math.PI * 2, r = .15 + .65 * SM(k); m.position.set(x + Math.cos(a) * r, y + Math.sin(a) * r * .8 + k * .25, z + .05); m.scale.setScalar(1.3 * (1 - k * .6)); m.material.opacity = 1 - k; m.material.color.set(col); }); }
function hidePoof(arr) { arr.forEach(m => m.visible = false); }
// ---------------------------------------------------------------- setup
export async function setup(ctx) {
  const { scene, words } = ctx; T = i => words[i].start; TE = i => words[i].end; DUR = TE(596) + 2.9;
  scene.background = new THREE.Color('#c8ccc4'); scene.add(new THREE.HemisphereLight('#ffffff', '#c8c0e0', 3.0));
  scene.userData.alphaDepth = true;
  buildForest(scene); buildHouse(scene); buildMarket(scene); buildEdge(scene);
  const L = { legs: .42, ears: false, headW: 310, headH: 290, pocket: false };
  cast.you = new Toon({ ...L, hat: 'hair', hairColor: '#4a2e1a', cloth: '#7a8450', clothDark: '#58603a', boots: '#4a3626', height: 1.9, bodyW: 236, collar: false, cowl: '#9a6a40', clasp: '#c8a050', sash: '#4a3222', strap: '#6a4a2e', hem: true }, scene);
  cast.pal = new Toon({ ...L, hat: 'helm', cloth: '#6a3a3a', clothDark: '#4a2828', boots: '#3a2e24', height: 1.95, bodyW: 246, collar: false, armor: '#9aa2ac', sash: '#4a3222', hem: true }, scene);
  cast.mom = new Toon({ ...L, hat: 'long', hatBack: true, hairColor: '#5a3a2a', cloth: '#a89a7a', clothDark: '#86785a', boots: '#4a3a30', height: 1.8, bodyW: 226, collar: false, neckTrim: '#7a5a3a', sash: '#6a4a3a' }, scene);
  cast.healer = new Toon({ ...L, hat: 'hood', hatBack: true, hatColor: '#5a4a3a', cloth: '#6a5a48', clothDark: '#4a3e30', boots: '#3a2e24', height: 1.95, bodyW: 240, collar: false, beard: '#e0dcd4', trim: '#c8b080', sash: '#3a2a1a', strap: '#8a6a40' }, scene);
  cast.seller = new Toon({ ...L, hat: 'hair', hairColor: '#8a8a8a', cloth: '#8a5a3a', clothDark: '#6a4028', boots: '#3a2e24', height: 1.95, bodyW: 300, collar: false, beard: '#7a7a7a', apron: true, sash: '#3a2a1a' }, scene);
  dyn.gobs = [0, 1, 2, 3].map(() => goblinCard(scene));
  dyn.items = Array.from({ length: 12 }, () => itemPlane(scene));
  dyn.poofs = poofs(scene, 4);
  dyn.blade = dynPlane(.9, .9, 256, 256, 4); scene.add(dyn.blade.m);             // the snapped-off rusty blade
  { const g = dyn.blade.g; g.save(); g.translate(128, 128); g.rotate(Math.PI / 2); g.strokeStyle = ink; g.lineWidth = 6; g.fillStyle = '#a88a6a'; g.beginPath(); g.moveTo(-12, 100); g.lineTo(-14, -40); g.quadraticCurveTo(-26, -90, -4, -118); g.lineTo(6, -112); g.quadraticCurveTo(-8, -70, 12, -30); g.lineTo(12, 80); g.lineTo(2, 96); g.closePath(); g.fill(); g.stroke(); g.restore(); dyn.blade.t.needsUpdate = true; }
  dyn.spark = dynPlane(.9, .9, 256, 256, 8); scene.add(dyn.spark.m);
  { const g = dyn.spark.g; g.translate(128, 128); g.fillStyle = '#fff6c8'; g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 40 : 120; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); dyn.spark.t.needsUpdate = true; }
  dyn.slash = dynPlane(1.8, 1.8, 256, 256, 8); scene.add(dyn.slash.m);
  { const g = dyn.slash.g; g.translate(128, 128); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineCap = 'round'; for (const [w, r] of [[18, 100], [8, 84]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, -1.9, .5); g.stroke(); } dyn.slash.t.needsUpdate = true; }
  dyn.coins = Array.from({ length: 6 }, () => { const d = dynPlane(.22, .22, 128, 128, 6); scene.add(d.m); drawItem(d.g, 'coin', 64, 64, 120); d.t.needsUpdate = true; return d; });
  dyn.shards = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(.05, 3), new THREE.MeshBasicMaterial({ color: '#ff5a4a', transparent: true, depthWrite: false })); m.renderOrder = 8; m.visible = false; scene.add(m); return m; });
  dyn.sparkles = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.12, .12), new THREE.MeshBasicMaterial({ map: dyn.spark.t, transparent: true, depthWrite: false })); m.renderOrder = 8; m.visible = false; scene.add(m); return m; });
  // sound cues
  const S = (at, type, o = {}) => CUES.push({ t: +at.toFixed(2), type, ...o });
  S(0, 'boom', { v: .9 }); S(0, 'whoosh');
  for (const k of OPEN_KILLS) { S(k.t - .08, 'whoosh', { v: .6 }); S(k.t, 'thud', { v: .7 }); S(k.t + .05, 'pop', { v: .6 }); S(k.t + .45, 'ding', { v: .5 }); }
  S(T(20) + .4, 'bonk', { v: .5 }); S(T(26), 'whoosh'); S(T(33), 'whoosh'); S(T(33) + .2, 'sting', { v: .6 }); S(T(44), 'cough', { v: .4 }); S(T(55) - .3, 'ding', { v: .5 });
  S(T(58) + .2, 'click', { v: .5 }); S(T(74), 'whoosh'); S(T(75) + .2, 'steps', { v: .4 }); S(T(100) + .2, 'laugh', { v: .6 }); S(T(116), 'chime', { v: .35 });
  S(T(129) - .3, 'whoosh'); S(T(129), 'sparkle', { v: .4 }); S(T(143) - .3, 'whoosh'); S(T(144), 'sting', { v: .5 }); S(T(155) - .3, 'whoosh');
  S(T(161), 'steps', { v: .4 }); S(T(162) - .3, 'whoosh'); S(T(166) - .3, 'whoosh'); S(T(181), 'scratch', { v: .6 }); S(T(189), 'thud', { v: .6 });
  S(T(203) + .2, 'ding', { v: .5 }); S(T(210), 'pop', { v: .6 }); S(T(214), 'pop', { v: .4 }); S(T(217), 'whoosh'); S(T(218), 'whoosh', { v: .4 }); S(T(219), 'whoosh');
  S(T(224), 'thud', { v: .6 }); S(T(231), 'laugh', { v: .7 }); S(T(236), 'scratch', { v: .5 }); S(T(242) + .1, 'scratch', { v: .5 }); for (const i of [244, 246, 248]) S(T(i), 'pop', { v: .55 });
  S(T(251), 'thud', { v: .5 }); S(T(266), 'whoosh'); S(T(277), 'snap', { v: .9 }); S(T(282), 'whoosh', { v: .5 }); S(T(295), 'whoosh'); S(T(299), 'freeze', { v: .8 });
  S(T(318), 'shimmer', { v: .6 }); for (const i of [328, 333, 338]) S(T(i), 'click', { v: .5 }); S(T(345), 'chime', { v: .6 }); S(T(346), 'choirhit', { v: .6 }); S(T(361), 'unfreeze', { v: .8 });
  S(T(366), 'whoosh'); S(T(369), 'thud', { v: .7 }); S(T(381), 'whoosh'); S(T(382), 'thud', { v: .8 }); S(T(388), 'pop', { v: .7 }); S(T(402), 'ding', { v: .4 }); S(T(405), 'whoosh', { v: .5 });
  S(T(406) + .3, 'glint', { v: .7 }); for (const i of [414, 415, 416]) S(T(i), 'sparkle', { v: .35 }); S(T(436), 'steps', { v: .5 }); S(T(438), 'gallop', { v: .3 });
  S(T(443), 'thud', { v: .7 }); S(T(444), 'ding', { v: .6 }); S(T(452), 'thud', { v: .7 }); S(T(454), 'ding', { v: .6 }); S(T(462), 'heart', { v: .6 }); S(T(471), 'heart', { v: .6 });
  S(T(473), 'chime', { v: .5 }); S(T(485), 'whoosh'); S(T(503), 'shatter', { v: .8 }); S(T(505), 'shimmer', { v: .7 }); S(T(530), 'chime', { v: .4 });
  S(T(531) - .3, 'whoosh'); S(T(535), 'pop', { v: .5 }); S(T(537), 'pop', { v: .5 }); S(T(546), 'sting', { v: .5 }); S(T(562), 'whisper', { v: .4 });
  S(T(565) - .3, 'whoosh'); S(T(571), 'growl', { v: .5 }); S(T(576), 'sting', { v: .7 }); S(T(581), 'shimmer', { v: .6 }); S(T(590), 'sting', { v: .6 }); S(TE(596) + .1, 'ding', { v: .5 });
  CUES.push({ t: 0, type: 'section', name: 'big' }, { t: T(33) - .2, type: 'section', name: 'warm' }, { t: T(179) - .3, type: 'section', name: 'tense' },
    { t: T(298), type: 'section', name: 'night' }, { t: T(361), type: 'section', name: 'chase' }, { t: T(485), type: 'section', name: 'warm' }, { t: T(565) - .3, type: 'section', name: 'tense' }, { t: TE(596), type: 'section', name: 'end' });
}
// the opening flash-forward: goblins rush in and get cut one after another; every kill drops loot that flies to you
const OX = FX + 20;
const OPEN_KILLS = [{ t: .25, n: 'helmet', tier: 'white' }, { t: 1.25, n: 'ring', tier: 'green' }, { t: 2.3, n: 'chest', tier: 'blue' }, { t: 3.2, n: 'sword', tier: 'purple' },
  { t: 4.0, n: 'shield', tier: 'red' }, { t: 4.9, n: 'stone', tier: 'red' }, { t: 6.05, n: 'boots', tier: 'green' }, { t: 6.55, n: 'amulet', tier: 'black' }, { t: 7.05, n: 'axe', tier: 'blue' }];
// ---------------------------------------------------------------- timeline helpers
const pw = (t, keys) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, SM(lin(t, a, b))); } return keys[keys.length - 1][1]; };
let KEYS = [];
function camAt(t) {
  let i = 0; while (i < KEYS.length - 1 && t >= KEYS[i + 1][0]) i++;
  const B = KEYS[i], A = i > 0 ? KEYS[i - 1] : B, e = SM(lin(t, B[0], B[0] + (B[4] ?? .35))), v = (K, j) => typeof K[j] === 'function' ? K[j](t) : K[j];
  return [lerp(v(A, 1), v(B, 1), e), lerp(v(A, 2), v(B, 2), e), lerp(v(A, 3), v(B, 3), e)]; }
// world time during the fight: it stops while the panel is open
let TF = 0, TU = 0;
const wt = t => t < TF ? t : t < TU ? TF : t - (TU - TF);
let SEC = [];                                                             // section starts
const PH = {};
function buildTimeline() {
  TF = T(300) - .25; TU = T(361) + .3;
  PH.house1 = T(33) - .25; PH.market = T(75) - .2; PH.edge = T(129) - .3; PH.house2 = T(155) - .3; PH.forest = T(179) - .3; PH.house3 = T(485) + .35; PH.front = T(565) - .3;
  const hx = t => heroX(t), J = (t, a) => t;
  const BX = BED_X;
  KEYS = [
    // the opening flash-forward (forest arena at OX)
    [0, OX + .15, 1.45, 2.9, .01], [.5, OX + 1.2, 1.15, 5.6, .3], [1.15, OX + .9, 1.3, 4.2, .25], [1.6, OX + 1.4, 1.05, 6.2, .3], [2.25, OX + 1.0, 1.25, 4.4, .25], [2.7, OX + 1.5, 1.1, 6.4, .3],
    [3.15, OX + 1.0, 1.0, 3.8, .2], [3.55, OX + 1.4, 1.2, 5.8, .3], [3.95, OX + 1.0, 1.0, 3.9, .2], [4.4, OX + 1.4, 1.2, 6.0, .3], [4.85, OX + 1.1, .9, 3.6, .2], [5.4, OX + .6, 1.1, 2.8, .3],
    [6.0, OX + 1.6, 1.2, 6.8, .25], [7.6, OX + 2.0, 1.25, 7.6, .4], [8.1, OX + 5.9, 1.25, 5.4, .45], [9.4, OX + .1, 1.45, 3.0, .35], [10.2, OX + .3, 1.35, 4.6, .9],
    // HOUSE: Mom sick, the healer, 20 gold
    [PH.house1, BX - .5, .95, 3.2, .4], [T(43), BX + .1, 1.0, 4.6, .5], [T(49), BX + 2.75, 1.45, 3.6, .45], [T(54), BX + 2.85, 1.5, 2.7, .3], [T(55), BX + 1.9, 1.25, 6.2, .4],
    [T(58), BX + 1.95, 1.5, 3.0, .3], [T(61), t => heroX(t) + .3, 1.3, 5.6, .5],
    // MARKET
    [PH.market, t => heroX(t) + 1.2, 1.2, 7.2, .4], [T(88), STALL_X, 1.55, 3.6, .45], [T(93), STALL_X + .45, 1.6, 2.6, .3], [T(94), STALL_X + .35, 1.55, 2.3, .25], [T(95), STALL_X - .5, 1.35, 4.8, .4],
    [T(100), STALL_X + .25, 1.55, 3.0, .35], [T(102), STALL_X - .6, 1.3, 4.8, .4], [T(112), STALL_X - .2, 1.3, 4.2, .4], [T(116), STALL_X - 1.4, .7, 4.6, .4], [T(121), STALL_X - 1.4, 1.45, 3.0, .35], [T(126), STALL_X - 1.4, 1.45, 2.3, .3],
    // EDGE: the notice board, the sign, walking into the forest
    [PH.edge, BOARD_X, 1.35, 2.7, .4], [T(133), BOARD_X + .7, 1.2, 5.6, .45], [T(136), BOARD_X + 2.4, 1.15, 5.6, .6], [T(142), SIGN_X, 1.25, 2.6, .4],
    [T(149), t => Math.max(SIGN_X + .2, heroX(t)) + 1.0, 1.3, 7.6, .5],
    // HOUSE: Mom asleep, the cup, the promise
    [PH.house2, BX + .7, 1.0, 4.6, .4], [T(161), BX + 1.0, 1.0, 4.0, .4], [T(171), BX + 1.5, 1.45, 3.0, .35],
    // FOREST: the fight
    [PH.forest, t => heroX(t) + 1.0, 1.2, 7.0, .4], [T(182), FX + .2, 1.1, 5.4, .3], [T(188), FX + .95, .8, 2.7, .25], [T(189), FX + .95, .85, 2.1, .2], [T(190), FX + .5, 1.0, 4.0, .25],
    [T(193), FX + .65, .7, 2.1, .3], [T(203), FX + .95, 1.3, 3.4, .4], [T(212), FX - .95, 1.6, 3.6, .35], [T(216), FX - .1, 1.1, 5.0, .3], [T(221), FX + .3, 1.0, 3.6, .3], [T(229), FX + .95, .95, 2.6, .25],
    [T(232), FX + 1.6, 1.15, 6.4, .35], [T(241), FX + 2.0, 1.2, 7.6, .35], [T(244), t => gobX(0, t), 1.25, 3.0, .2], [T(246), t => gobX(1, t), 1.25, 3.0, .2], [T(248), t => gobX(2, t), 1.45, 3.6, .2],
    [T(250), FX - .5, 1.2, 6.4, .4], [T(256), FX + .4, 1.0, 5.0, .3], [T(258), t => heroX(t) + .35, 1.15, 2.7, .3], [T(261), t => heroX(t) + .1, 1.45, 2.5, .3],
    [T(263), FX - .7, 1.2, 5.6, .35], [T(269), FX - 1.5, 1.4, 3.4, .3], [T(275), FX - 1.55, 1.35, 3.0, .15], [T(280), FX - .9, .45, 2.8, .35], [T(286), t => heroX(t) + .25, 1.25, 2.6, .3], [T(291), t => heroX(t) + .2, 1.3, 2.0, .3],
    [T(294), FX - 1.2, 1.3, 4.6, .3],
    // the freeze + the panel
    [T(301), FX - .6, 1.1, 2.9, 1.2], [T(307), FX - 1.3, 1.9, 3.6, .8], [T(311), t => heroX(t) + .05, 1.45, 2.5, .6], [T(318), FX - 1.0, 1.35, 4.8, 1.4],
    [T(354), t => heroX(t) + .05, 1.45, 2.6, .5], [T(361), FX - 1.3, 1.2, 4.4, .4],
    // time again: duck, the tree, the swing, the drop
    [T(367), FX - 2.0, 1.0, 3.4, .25], [T(372), FX - 1.0, 1.0, 4.4, .3], [T(381), FX - 1.3, 1.1, 3.6, .2], [T(386), FX - 1.7, .75, 3.4, .35], [T(389), FX - 1.5, 1.0, 4.6, .4],
    [T(402), FX - 1.8, .6, 3.0, .3], [T(404), FX - 1.45, 2.3, 3.8, .3], [T(406) + .2, FX - 1.45, .8, 2.7, .3], [T(414), FX - 1.45, .78, 2.2, .2], [T(415), FX - 1.45, .76, 1.9, .2], [T(416), FX - 1.45, .76, 1.65, .2],
    [T(417), FX - 1.0, 1.15, 5.0, .4], [T(425), FX + .3, 1.0, 5.0, .4], [T(433), t => heroX(t) + .2, 1.4, 3.0, .3], [T(436), FX + .6, 1.15, 5.2, .3],
    // the chase
    [T(438), t => heroX(t) + 1.6, 1.15, 6.0, .4], [T(442), t => heroX(t) + 1.0, 1.0, 4.6, .3], [T(444), t => dropX('boots', t), .6, 2.6, .35], [T(451), t => heroX(t) + 1.4, 1.1, 5.4, .35],
    [T(455), t => dropX('pouch', t), .6, 2.6, .35], [T(461), t => dropX('stone', t), .6, 2.3, .35], [T(464), t => dropX('stone', t), .62, 1.7, 2.2], [T(473), t => dropX('stone', t) - .3, .8, 3.6, .5],
    [T(480), t => heroX(t) + .3, 1.2, 3.6, .4],
    // HOUSE: the stone
    [PH.house3, t => heroX(t) + .4, 1.2, 5.0, .4], [T(494), BX + .9, .95, 3.2, .4], [T(502), BX + .7, .95, 2.6, .25], [T(505), HX, 1.35, 7.2, .5], [T(511), BX + .2, 1.0, 4.4, .6],
    [T(515), BX - .45, .9, 3.0, .6], [T(529), BX - .5, .88, 2.4, .9],
    [T(531) - .25, TABLE_X + .5, 1.15, 4.6, .4], [T(535), TABLE_X, 1.0, 2.8, .35], [T(537), TABLE_X + .1, 1.0, 2.5, .3], [T(539), TABLE_X + .5, 1.2, 4.0, .4], [T(542), TABLE_X + 1.15, 1.6, 3.0, .35],
    [T(548), TABLE_X + .9, 1.3, 5.0, 1.2], [T(557), TABLE_X + 1.15, 1.45, 3.0, .4], [T(562), TABLE_X + 1.15, 1.45, 2.4, .3],
    // the front door, the tracks
    [PH.front, FRONT_X + .9, 1.25, 4.4, .4], [T(569), FRONT_X + 2.0, .45, 3.0, .45], [T(576), FRONT_X + 4.6, 1.7, 11.5, .9], [T(579), FRONT_X + .85, 1.45, 2.8, .45],
    [T(590), FRONT_X + 1.6, 1.3, 5.0, .5], [TE(596) + .1, FRONT_X + 2.4, 1.4, 7.0, 1.2],
  ];
  for (let i = 1; i < KEYS.length; i++) if (KEYS[i][0] <= KEYS[i - 1][0]) console.error('CAM KEY ORDER', i, KEYS[i - 1][0], KEYS[i][0]);
}
// ---------------------------------------------------------------- where everyone is (functions of t)
function heroX(t) {
  if (t < PH.house1) return OX;
  if (t < PH.market) return pw(t, [[T(61), BED_X + 1.95], [T(74), DOOR_X - .3]]);
  if (t < PH.edge) return pw(t, [[PH.market, STALL_X - 4.2], [T(87), STALL_X - 1.4]]);
  if (t < PH.house2) return pw(t, [[PH.edge, BOARD_X + 1.3], [T(149) - .2, BOARD_X + 1.3], [PH.house2 + .2, SIGN_X + 3.8]]);
  if (t < PH.forest) return BED_X + 1.5;
  if (t < PH.house3) { const w = wt(t);
    if (t < T(250)) return pw(t, [[PH.forest, FX - 3.6], [T(182), FX - 1.0], [T(217), FX - 1.0], [T(217) + .25, FX - .5], [T(217) + .7, FX - 1.0], [T(219), FX - 1.0], [T(219) + .25, FX - .45], [T(224) + .3, FX - .9]]);
    if (t < T(366)) return pw(w, [[T(250), FX - .9], [T(255), TREE_X + .55]]);
    if (t < T(438)) return pw(t, [[T(366) + .6, TREE_X + .55], [T(373), FX - .6], [T(381), FX - .6], [T(381) + .25, FX - 1.0], [T(389), FX - 1.0], [T(389) + .5, FX - .3], [T(431), FX - .3], [T(432) + .2, FX - 1.05]]);
    return pw(t, [[T(438), FX - 1.05], [T(442), CH[0] - .9], [T(451), CH[1] - .9], [T(478), CH[1] - .9]]); }
  if (t < PH.front) return pw(t, [[PH.house3, DOOR_X - .2], [T(494), BED_X + .95], [T(531) - .3, BED_X + .95], [T(531), TABLE_X + 1.15]]);
  return FRONT_X + .75;
}
const CH = [FX + 7.0, FX + 10.0];                               // where the 2nd and 3rd goblin are caught in the chase
// goblins in the fight: 0 = the first (small), 1 = from the bushes, 2 = the biggest
function gobX(i, t) {
  const w = wt(t);
  if (i === 0) { if (t < T(366)) return pw(w, [[T(182), FX + 2.4], [T(182) + .55, FX + .95], [T(217) + .1, FX + .95], [T(217) + .35, FX + 1.6], [T(219), FX + .95], [T(250), FX + .95], [T(255), FX + .3]]);
    if (t < T(436)) return pw(t, [[T(366), FX + .3], [T(372), FX + .9]]); return pw(t, [[T(436), FX + .9], [T(436) + 1.2, FX + 4.5], [T(451), CH[1]]]); }
  if (i === 1) { if (t < T(366)) return pw(w, [[T(234), FX + 4.4], [T(234) + .6, FX + 1.8], [T(250), FX + 1.8], [T(255), FX + 1.2]]);
    if (t < T(436)) return pw(t, [[T(366), FX + 1.2], [T(372), FX + 1.6]]); return pw(t, [[T(436), FX + 1.6], [T(442), CH[0]]]); }
  // the biggest: from the bushes, the first jump (snap), back, the second jump (frozen), the landing, the tree, the fall
  return pw(w, [[T(242), FX + 6.2], [T(242) + .7, FX + 2.7], [T(250), FX + 2.7], [T(255), FX + 2.0], [T(266), FX + 2.0], [T(267) + .3, TREE_X + 1.25], [T(279), TREE_X + 1.25], [T(280) + .3, FX - .2],
    [T(295), FX - .2], [TF + .55, TREE_X + 1.7], [TF + 1.0, TREE_X + 1.45], [TF + .55 + (T(369) - TU), TREE_X + .95]]); }
function gobY(i, t) { if (i !== 2) return 0; const w = wt(t);
  const j1 = lin(w, T(266), T(267) + .3), j2 = lin(w, T(295), TF + 1.0); return Math.sin(j1 * Math.PI) * .9 * (j1 > 0 && j1 < 1) + (j2 > 0 && j2 < 1 ? Math.sin(j2 * Math.PI) * 1.15 : 0); }
// drops in the fight (t0 = when it pops out)
let DROPS = {};
function buildDrops() {
  DROPS = {
    coins: { t0: T(402) - .15 },
    sword: { name: 'sword', tier: 'white', t0: T(406) },
    boots: { name: 'boots', tier: 'green', x: CH[0] + .1, y: .5, dx: .5, t0: T(444) - .25, tf: T(451) - .1 },
    pouch: { name: 'pouch', tier: 'white', x: CH[1] + .1, y: .5, dx: -.25, t0: T(454) - .1, tf: T(478) },
    stone: { name: 'stone', tier: 'red', x: CH[1] + .1, y: .5, dx: .55, t0: T(461) - .3, tf: T(480) },
  }; }
function dropX(n, t) { const D = DROPS[n], p = dropPos(t, D, null); return p.x; }
// ---------------------------------------------------------------- per frame
const INAME = { helmet: 'HELMET', ring: 'RING', chest: 'CHESTPLATE', sword: 'SWORD', shield: 'SHIELD', stone: 'HEALING STONE', boots: 'BOOTS', amulet: 'AMULET', axe: 'AXE', pouch: 'GOLD POUCH' };
let LABELS = [];
let built = false, PLATES = [], HUD = { n: 0, bumpT: -9 }, CAMREF = null;
function lieToon(c, x, y, z, cam, tint) { c.place(x, y, z, cam, tint, 1); c.mesh.rotation.set(0, 0, Math.PI / 2); c.caster.rotation.copy(c.mesh.rotation); c.shadow.visible = false; }
function standToon(c) { c.mesh.rotation.z = 0; c.caster.rotation.z = 0; }
const seedOf = n => ({ you: 3.1, pal: 7.7, mom: 5.3, healer: 9.1, seller: 2.7 })[n] || 1;
export function frame(t, ctx) {
  const { cam } = ctx;
  if (!built) { built = true; buildTimeline(); buildDrops(); }
  CAMREF = cam; PLATES = []; LABELS = [];
  const loot = (x, y, z, n, tier, a) => LABELS.push({ p: new THREE.Vector3(x, y, z), name: INAME[n] || n.toUpperCase(), tier, a });
  const sec = t < PH.house1 ? 'open' : t < PH.market ? 'house1' : t < PH.edge ? 'market' : t < PH.house2 ? 'edge' : t < PH.forest ? 'house2' : t < PH.house3 ? 'forest' : t < PH.front ? 'house3' : 'front';
  // camera: keyed glides, a slow breathing zoom on top, kicks on hits
  let [cx, cy, d] = camAt(t);
  d *= 1 - .025 * Math.sin(t * 1.7);
  let kick = 0; for (const h of HITS()) { const k = t - h; if (k > 0 && k < .3) kick += Math.sin(k * 60) * .07 * (1 - k / .3); }
  if (THUMB) { cx = OX + .55; cy = 1.3; d = 4.2; }
  cam.position.set(cx + kick, cy + kick * .4, d); cam.lookAt(cx + kick * .5, cy, 0); cam.fov = 36; if (OPT.camHook) OPT.camHook(t, cam, [cx, cy, d]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  for (const k in SETS) SETS[k].g.visible = Math.abs(cam.position.x - SETS[k].x0) < 50;
  for (const k in cast) cast[k].hide(); dyn.gobs.forEach(hideGob); dyn.items.forEach(d => d.m.visible = false); dyn.poofs.forEach(hidePoof);
  dyn.coins.forEach(d => d.m.visible = false); dyn.shards.forEach(m => m.visible = false); dyn.sparkles.forEach(m => m.visible = false);
  dyn.momBed.m.visible = false; dyn.blade.m.visible = dyn.spark.m.visible = dyn.slash.m.visible = dyn.chicken.m.visible = dyn.redGlow.m.visible = false; dyn.gash.visible = false;
  dyn.tableItems.forEach(m => m.visible = false); dyn.tracks.forEach(m => m.visible = false); dyn.cup.visible = false;
  const night = sec === 'house3' && t > T(531) - .3;
  dyn.winN.visible = night; dyn.win.visible = !night;
  let tint = [1, 1, 1], sat = .94, bloom = .15, look = {};
  const put = (name, x, z, face, p, parts = [], o = {}) => { const c = cast[name]; c.show(); const fk = frontK(name, t); c.turnTo(face == null ? null : lerp(face, 0, fk)); c.place(x, o.y || 0, z, cam, o.tint || tint, 1, 0); standToon(c);
    const sd = seedOf(name); c.draw({ lit: -1, ...alive(t, sd, { blink: 0, ...p }, talkBody(t, p.mouth || 0, sd), ...parts) }); return c; };
  const talk = (a, b, sp = 11) => t > a && t < b ? Math.max(0, Math.sin(t * sp)) * .7 : 0;
  const plate = (wx, wy, wz, level, name, hp = 1, a = 1, bump = -9, col) => PLATES.push({ p: new THREE.Vector3(wx, wy, wz), level, name, hp, a, bump, col });
  const heroPlate = (x, y = 2.25) => plate(x, y, 0, 1, 'ARKHAIN', 1, 1, T(214), '#ffffff');
  const hx = heroX(t);
  // -------------------------------------------- the opening flash-forward
  if (sec === 'open') {
    HUD.label = 'LOOT'; let n = 0, swing = 0;
    OPEN_KILLS.forEach((k, i) => { const G = dyn.gobs[i % 3]; const run0 = k.t - .75;
      if (t > run0 && t < k.t + .14) { const x = lerp(OX + 4.2, OX + 1.05, SM(lin(t, run0, k.t))); putGob(G, t, x, 0, .05 + (i % 2) * .1, -1, t > k.t - .25 ? 'attack' : 'idle', 1, { white: t > k.t, squash: t > k.t ? .5 : 0 });
        if (t > k.t - .5) plate(x, 1.55, 0, 5, 'GOBLIN', t > k.t ? 0 : 1, 1); }
      const P = dyn.poofs[i % 4]; if (t > k.t + .1 && t < k.t + .8) poofAt(P, t, k.t + .1, OX + 1.1, .55, .1);
      const D = { x: OX + 1.1, y: .6, dx: -.35, up: .8, t0: k.t + .12, tf: k.t + .75 }, p = dropPos(t, D, [OX + .15, .95]);
      if (t > D.t0 && !p.gone) { putItem(dyn.items[i % 12], k.n, k.tier, p.x, p.y, .3, 1.35 * p.s, t, p.spin); const la = Math.min(1, (t - D.t0) * 6, (D.tf + .2 - t) * 6); if (la > 0) loot(p.x, p.y + .5, .3, k.n, k.tier, la); }
      if (t > D.tf + .35) n++;
      const sw = lin(t, k.t - .22, k.t + .12); if (sw > 0 && sw < 1) swing = Math.max(swing, Math.sin(sw * Math.PI));
      if (t > k.t - .06 && t < k.t + .12) { dyn.slash.m.visible = true; dyn.slash.m.position.set(OX + .8, 1.0, .25); dyn.slash.m.rotation.z = -.4; dyn.slash.m.material.opacity = 1 - lin(t, k.t - .06, k.t + .12); } });
    HUD.n = n;
    // the other hunter: his goblin drops nothing
    const pt = T(21) + .25;
    put('pal', OX + 5.6, -.15, RIGHT, { expr: t > pt + .3 ? 'surprised' : 'focused', propR: 'sword', armR: [40 + 120 * Math.sin(lin(t, pt - .25, pt + .1) * Math.PI), 40] }, [react(t, pt + .4, 'shock', .8)]);
    if (t > pt - .9 && t < pt + .14) { const x = lerp(OX + 9, OX + 6.6, SM(lin(t, pt - .9, pt))); putGob(dyn.gobs[3], t, x, 0, -.1, -1, 'attack', 1, { white: t > pt }); plate(x, 1.55, 0, 5, 'GOBLIN', t > pt ? 0 : 1); }
    poofAt(dyn.poofs[3], t, pt + .1, OX + 6.6, .55, 0);
    const smug = t > T(24) - .2;
    const OF = smug ? { expr: 'smug' } : fightFace(t, 'angry', swing, OPEN_KILLS.map(k => [k.t + .05, 'won']));
    put('you', OX, 0, THUMB ? RIGHT * .55 : RIGHT, { ...(THUMB ? { expr: 'grin', blink: 0 } : OF), propR: 'wsword', armR: [40 + 130 * swing, 40 - 30 * swing], lean: swing * 6 }, [react(t, T(24), 'pop', .8)], {});
    if (t > T(26)) { const k = lin(t, T(26), PH.house1); tint = [1 - .1 * k, 1 - .05 * k, 1 - .25 * k]; sat = .94 - .6 * k; look.rewind = k; }
  }
  // -------------------------------------------- HOUSE: Mom, the healer
  const momTint = (hp) => [lerp(.86, 1, hp), lerp(.94, 1, hp), lerp(.82, 1, hp)];
  if (sec === 'house1' || sec === 'house2' || sec === 'house3') {
    let hp = 0, smile = false, asleep = sec === 'house2';
    if (sec === 'house3') { hp = SM(lin(t, T(505), T(520))); smile = t > T(529); }
    dyn.momBed.m.visible = true; dyn.momBed.m.material.color.setRGB(...(night ? [.85, .86, .97] : [1, 1, 1]));
    const eyes = asleep || night ? 'shut' : sec === 'house3' && t > T(515) ? 'open' : sec === 'house3' && t > T(505) ? 'half' : sec === 'house1' && t > T(36) ? 'half' : 'shut';
    drawMomBed(dyn.momBed, t, { sick: 1 - hp, eyes, smile: SM(lin(t, T(529) - .2, T(530))) * (sec === 'house3' ? 1 : 0), breath: sec === 'house3' && t > T(511) ? 1.8 : 3.4, night,
      hand: sec === 'house3' && t > T(494) - .3 && t < T(531) - .3 ? SM(lin(t, T(494) - .3, T(494) + .3)) : 0 });
    if (sec === 'house3' && t > T(503) && t < T(531) - .3) plate(BED_X - .75, 1.25, -.3, 1, 'MOM', .12 + .88 * hp, 1, T(505), '#ff8a7a');
    dyn.cup.visible = sec !== 'house1' && (sec !== 'house2' || t > T(164));
  }
  if (sec === 'house1') {
    const leave = t > T(61); const p = { expr: t > T(58) ? 'worried' : 'worried', look: leave ? 0 : -.4, armR: t > T(58) && t < T(61) ? [70, 110] : undefined };
    put('you', hx, 0, leave ? RIGHT : LEFT, p, leave && t < T(74) ? [walk(t, 1.9, 3.1)] : [react(t, T(60), 'slump', 1.5)]);
    put('healer', BED_X + 2.95, -.15, LEFT, { expr: 'neutral', mouth: talk(T(54), TE(57), 10), look: -.3, armR: t > T(54) && t < T(58) ? [100, 90] : undefined }, [react(t, T(55), 'nod', .8)]);
  }
  if (sec === 'house2') {
    const reach = SM(lin(t, T(161), T(164))) * (1 - SM(lin(t, T(168), T(170))));
    put('you', hx, .1, LEFT, { expr: t > T(171) ? 'focused' : 'worried', look: -.4, armR: [40 + 60 * reach, 40 + 40 * reach], lean: 6 * reach }, [react(t, T(173), 'nod', .9)]);
  }
  if (sec === 'house3') {
    if (t < T(531) - .3) {
      const reach = SM(lin(t, T(494), T(497))), broke = t > T(503);
      put('you', hx, .1, LEFT, { expr: t > T(529) ? 'smile' : broke ? 'surprised' : 'worried', look: -.4, armR: [40 + 70 * reach, 40 + 30 * reach], lean: 5 * reach, propR: reach > .5 && !broke ? 'stoneR' : undefined },
        t < T(494) ? [run(t, 2.6, 3.1)] : [react(t, T(503), 'shock', .7)]);
      if (broke) { const k = lin(t, T(503), T(503) + .7);
        dyn.shards.forEach((m, i) => { m.visible = k < 1; const a = i / 14 * 6.28; m.position.set(BED_X - .08 + Math.cos(a) * k * 1.2, .82 + Math.sin(a) * k * .9 - k * k * .5, .5); m.rotation.z = k * 9 + i; m.material.opacity = 1 - k; });
        const g = SM(lin(t, T(503), T(505) + .3)) * (1 - .7 * SM(lin(t, T(511), T(515)))); dyn.redGlow.m.visible = g > 0; dyn.redGlow.m.material.opacity = g; dyn.redGlow.m.scale.setScalar(.6 + .6 * g);
        bloom = .15 + .5 * g; tint = [1 + .12 * g, 1 - .08 * g, 1 - .1 * g]; look.red = g; }
    } else {
      tint = [.88, .88, .97];
      const ti = [T(535), T(537), T(538) + .2]; dyn.tableItems.forEach((m, i) => { m.visible = t > ti[i]; const pop = 1 + .4 * Math.max(0, 1 - (t - ti[i]) * 4); m.scale.setScalar(pop); m.material.color.setRGB(1, 1, 1); });
      const front = t > T(558);
      put('you', hx, .2, front ? FRONT : LEFT, { expr: t > T(562) ? 'focused' : t > T(546) ? 'smug' : 'stare', look: front ? 0 : -.3, shush: SM(lin(t, T(562) - .2, T(562) + .3)), noArmR: t > T(562) - .2 }, [react(t, T(546), 'nod', .9)]);
      if (t > T(545)) heroPlate(hx, 2.25);
    }
  }
  // -------------------------------------------- MARKET
  if (sec === 'market') {
    const paid = t > T(110), walking = t < T(87);
    put('you', hx, .1, RIGHT, { expr: t > T(126) ? 'angry' : t > T(121) ? 'focused' : t > T(101) ? 'worried' : 'neutral', look: .3, propR: paid ? 'rusty' : undefined,
      armR: t > T(104) && t < T(111) ? [90, 90] : undefined }, walking ? [walk(t, 1.9, 3.1)] : [react(t, T(101), 'slump', 1.2)]);
    const hold = t > T(89) - .3 && !paid;
    put('seller', STALL_X + .35, -.4, LEFT, { expr: t > T(100) && t < T(112) ? 'laugh' : t > T(112) ? 'smug' : 'neutral', look: -.3, mouth: talk(T(112), TE(120), 12), propR: hold ? 'rusty' : undefined, armR: hold ? [120, 70] : undefined },
      [react(t, T(101), 'laugh', 1.6)]);
    for (let i = 0; i < 3; i++) { const k = lin(t, T(104) + i * .12, T(104) + .7 + i * .12); const d = dyn.coins[i]; d.m.visible = k > 0 && k < 1;
      d.m.position.set(lerp(hx + .45, STALL_X + .1, k), 1.05 + Math.sin(k * Math.PI) * .5, .4); }
    const ck = lin(t, T(115), T(125) + .5); dyn.chicken.m.visible = ck > 0 && ck < 1;
    if (dyn.chicken.m.visible) { dyn.chicken.m.position.set(lerp(STALL_X + 2.2, STALL_X - 3.2, ck), .25, .55); drawChicken(dyn.chicken.g, t); dyn.chicken.t.needsUpdate = true; }
  }
  // -------------------------------------------- EDGE: the board, the sign
  if (sec === 'edge') {
    const go = t > T(149) - .2;
    put('you', hx, .2, go ? RIGHT : LEFT, { expr: go ? 'angry' : t > T(142) ? 'worried' : 'focused', look: go ? .2 : -.3, propR: 'rusty' }, go ? [walk(t, 1.9, 3.1)] : [(t < T(143) + 1 ? react(t, T(143), 'shake', 1) : {})]);
  }
  // -------------------------------------------- FOREST: the fight
  if (sec === 'forest') {
    const w = wt(t), frozen = t > TF && t < TU;
    if (frozen) { const k = SM(lin(t, TF, TF + .6)) * (1 - SM(lin(t, TU - .3, TU))); sat = .94 - .75 * k; tint = [1 - .15 * k, 1 - .05 * k, 1 + .12 * k]; look.freeze = k; }
    // leaves
    dyn.leaves.forEach((m, i) => { const ph = (w * .12 + i * .137) % 1; m.position.set(FX - 4 + (i * 1.71) % 9 + Math.sin(w * 1.3 + i) * .3, 3.2 - ph * 3.3, -.3 + (i % 5) * .2); m.rotation.z = w * 2 + i; });
    // bushes shake when a goblin comes out
    dyn.bushes.forEach((b, i) => { const at = [T(182) - .2, T(234), T(242)][i] ?? -9, k = lin(t, at, at + .6); b.position.x = b.userData.home.x + (k > 0 && k < 1 ? Math.sin(k * 40) * .05 * (1 - k) : 0); });
    // you
    const sn = T(277), dk = SM(lin(t, T(366) - .1, T(366) + .2)) * (1 - SM(lin(t, T(371), T(372) + .3)));
    const grab = t > T(374), hasW = t > T(432) + .3;
    let prop = 'rusty'; if (t > sn) prop = 'hilt'; if (grab) prop = 'shard'; if (hasW) prop = 'wsword';
    const sw = (a, b) => { const k = lin(t, a, b); return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    const swing = Math.max(sw(T(217) - .1, T(218)), sw(T(219), T(224) + .2), sw(T(381), T(382) + .4), sw(CHK[0] - .3, CHK[0] + .1), sw(CHK[1] - .3, CHK[1] + .1));
    const block = frozen ? 1 : SM(lin(w, T(269), T(270))) * (1 - SM(lin(w, T(279), T(281))));
    const face = t > T(381) - .5 && t < T(433) ? LEFT : RIGHT, running = t > T(438) && t < T(451) + .3 && !(Math.abs(t - CHK[0]) < .35);
    let ex = t < T(182) ? 'focused' : t < T(203) ? 'surprised' : t < T(250) ? 'angry' : t < T(298) ? 'worried' : t < T(354) ? 'surprised' : t < T(361) ? 'worried' : t < T(404) ? 'angry' : t < T(425) ? 'surprised' : t < T(464) ? 'angry' : 'stare';
    if (t > T(258) && t < T(263)) ex = 'worried';
    const inFight = (t > T(216) && t < T(298)) || (t > T(361) && t < T(452));
    const FF = inFight ? fightFace(t, ex, swing, [[T(224), 'hit'], [sn, 'hit'], [T(369), 'hit'], [T(382) + .1, 'won'], [CHK[0] + .1, 'won'], [CHK[1] + .1, 'won']]) : { expr: ex };
    put('you', hx, 0, face, { ...FF, look: face === LEFT ? -.3 : .3, propR: prop, armR: [40 + 120 * Math.max(swing, block * .9), 40 - 30 * swing + 40 * block], lean: 6 * swing, squash: .55 * dk + (t > T(373) && t < T(375) ? .45 : 0),
      sweat: t > T(256) && t < T(361) ? 1 : 0, propL: t > T(480) ? 'stoneR' : undefined },
      t < T(182) || running ? [t < T(182) ? walk(t, 1.9, 3.1) : run(t, 2.8, 3.1)] : [(t < T(250) + 1.2 ? react(t, T(250), 'shake', 1.2) : {}), react(t, sn, 'shock', .8), react(t, T(404) + .3, 'shock', .8)]);
    if (t > T(212) && t < T(250)) heroPlate(hx);
    // goblins
    const alive0 = t < CHK[1] + .12, alive1 = t < CHK[0] + .12, alive2 = t < T(386) + .5;
    const runAway = t > T(436);
    if (t > T(182) - .3 && alive0) { const x = gobX(0, t), hit = t > T(224) && t < T(224) + .15, laugh = w > T(231) - .1 && w < T(232) + .2, dead = t > CHK[1];
      putGob(dyn.gobs[0], frozen ? TF : t, x, 0, .08, runAway ? 1 : -1, dead ? 'hurt' : laugh ? 'laugh' : (w > T(217) - .3 && w < T(224) + .5) ? 'attack' : 'idle', .95, { white: hit || dead, frozen: frozen ? TF : null, squash: dead ? .5 : 0 });
      if (t > T(207)) plate(x, 1.5, 0, 5, 'GOBLIN', t > T(224) ? .82 : 1, 1, T(210)); }
    if (t > T(234) && alive1) { const x = gobX(1, t), dead = t > CHK[0];
      putGob(dyn.gobs[1], frozen ? TF : t, x, 0, -.25, runAway ? 1 : -1, dead ? 'hurt' : 'idle', 1.0, { white: dead, frozen: frozen ? TF : null, squash: dead ? .5 : 0 });
      if (t > T(244) - .1) plate(x, 1.55, -.25, 5, 'GOBLIN', 1, 1, T(246)); }
    if (t > T(242) && alive2) { const x = gobX(2, t), y = gobY(2, t), j = (w > T(266) && w < T(281)) || (w > T(295) && w < TF + 2.8), hit = t > T(382) && t < T(382) + .2, fall = SM(lin(t, T(386) - .2, T(386) + .3));
      putGob(dyn.gobs[2], frozen ? TF : t, x, y, .22, -1, fall > 0 || hit ? 'hurt' : j ? 'attack' : 'idle', 1.28, { white: hit || fall > 0, frozen: frozen ? TF : null, rot: -fall * 1.45 });
      if (t > T(247) && fall === 0) plate(x, 1.95 + y, .22, 5, 'GOBLIN', t > T(382) ? .1 : 1, 1, T(248)); }
    if (t > T(386) + .5) poofAt(dyn.poofs[2], t, T(386) + .5, TREE_X + .5, .3, .25);
    if (t > CHK[0]) poofAt(dyn.poofs[1], t, CHK[0] + .1, CH[0] + .1, .55, 0);
    if (t > CHK[1]) poofAt(dyn.poofs[0], t, CHK[1] + .1, CH[1] + .1, .55, 0);
    // the snap: the blade spins into the grass, lies there, you grab it
    const bk = lin(t, sn, sn + 1.4);
    if (t > sn && !grab) { dyn.blade.m.visible = true; const x = lerp(TREE_X + 1.25, FX - .6, bk), y = bk < 1 ? 1.25 + Math.sin(bk * Math.PI) * .9 - bk * 1.2 : .06; dyn.blade.m.position.set(x, Math.max(.06, y), .3); dyn.blade.m.rotation.z = bk < 1 ? bk * 16 : .1; }
    if (t > sn && t < sn + .22) { dyn.spark.m.visible = true; dyn.spark.m.position.set(TREE_X + 1.1, 1.3, .4); dyn.spark.m.scale.setScalar(1 + lin(t, sn, sn + .22) * .8); }
    if (t > T(224) && t < T(224) + .2) { dyn.spark.m.visible = true; dyn.spark.m.position.set(FX + .7, 1.0, .3); dyn.spark.m.scale.setScalar(.6); }
    dyn.gash.visible = t > T(369); dyn.gash.position.set(TREE_X + .2, 1.0, -.55);
    if (t > T(369) && t < T(369) + .2) { dyn.spark.m.visible = true; dyn.spark.m.position.set(TREE_X + .3, 1.0, .1); dyn.spark.m.scale.setScalar(.7); }
    for (const h of [T(382), CHK[0], CHK[1]]) if (t > h - .06 && t < h + .14) { dyn.slash.m.visible = true; const hx2 = h === T(382) ? hx - .4 : hx + .5; dyn.slash.m.position.set(hx2, 1.0, .3); dyn.slash.m.scale.x = h === T(382) ? -1 : 1; dyn.slash.m.material.opacity = 1 - lin(t, h - .06, h + .14); }
    // the first drop: coins, then the white sword falls from the air and sticks in the ground
    const c0 = DROPS.coins.t0; dyn.coins.forEach((d, i) => { const k = lin(t, c0 + i * .05, c0 + .6 + i * .05); d.m.visible = t > c0 + i * .05 && t < T(433);
      d.m.position.set(TREE_X + .7 + (i - 2.5) * .26 * k, .1 + Math.sin(k * Math.PI) * (.6 + (i % 3) * .2), .4 + i * .02); d.m.rotation.z = k * 6; });
    const st = T(406), fk = lin(t, st - .5, st);
    if (t > st - .5 && t < T(432) + .3) { const y = fk < 1 ? lerp(4.2, .62, fk * fk) : .62; putItem(dyn.items[0], 'sword', 'white', FX - 1.45, y, .32, 1.6, t, Math.PI * 1.25, 1);
      if (fk >= 1) dyn.sparkles.forEach((m, i) => { const ph = (t * .8 + i * .1) % 1; m.visible = t > T(414); m.position.set(FX - 1.45 + Math.cos(i * 2.4) * .35, .4 + ph * 1.0, .4); m.scale.setScalar(Math.sin(ph * Math.PI) * 1.4); }); }
    if (t > st && t < T(425)) loot(FX - 1.45, 1.55, .32, 'sword', 'white', Math.min(1, (t - st) * 5, (T(425) - t) * 5));
    for (const n of ['boots', 'pouch', 'stone']) { const D = DROPS[n]; if (t < D.t0) continue; const p = dropPos(t, D, n === 'boots' ? [hx, 1.0] : null);
      if (n !== 'boots' && t > D.tf) continue; if (p.gone) continue; const pulse = n === 'stone' && t > T(464) ? 1 + .08 * Math.max(0, Math.sin(t * 7.5)) ** 8 : 1;
      { const lt = { boots: [D.t0 + .3, T(451) - .2], pouch: [D.t0 + .3, T(461) - .3], stone: [D.t0 + .3, T(464) + .4] }[n]; if (t > lt[0] && t < lt[1]) loot(p.x, p.y + .55, .35, n, D.tier, Math.min(1, (t - lt[0]) * 5, (lt[1] - t) * 5)); }
      putItem(dyn.items[{ boots: 1, pouch: 2, stone: 3 }[n]], n, D.tier, p.x, p.y, .35, (n === 'stone' ? 1.0 : 1.2) * p.s * pulse, t, p.spin, n === 'stone' && t > T(464) ? 1.4 : 1); }
    HUD.label = 'DROPS'; HUD.n = (t > st) + (t > DROPS.boots.t0 + .3) + (t > DROPS.pouch.t0 + .3);
  }
  // -------------------------------------------- FRONT: the tracks
  if (sec === 'front') {
    const rv = lin(t, T(571), T(578));
    dyn.tracks.forEach(m => m.visible = m.userData.k < rv * 1.05);
    put('you', hx, .25, t > T(569) && t < T(579) ? RIGHT : FRONT, { expr: t > T(576) ? 'surprised' : 'worried', look: .3, lookY: t > T(569) && t < T(576) ? .5 : 0, propR: 'wsword' }, [react(t, T(576), 'shock', .9)]);
  }
  if (sec !== 'open' && sec !== 'forest') HUD.label = 'DROPS';
  if (sec !== 'open' && sec !== 'forest') HUD.n = t > PH.house3 ? 3 : 0;
  // a whip blur between sets is handled by the engine's motion blur; we add a little desaturation on the move
  return { captions: !NOCAP, coc: 0, focus: d, bloom, vignette: 0, sat, lift: [0, 0, 0], tint, ...look };
}
let CHK = [0, 0];
// the hero's face in a fight: yells on swings, shock when hit or when the sword snaps, a grin when a hit lands, and between them it keeps moving
function fightFace(t, base, swing, ev) {
  const R = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };
  const bl = (t * .47 + R(Math.floor(t * .47)) * .3) % 1 < .06 ? 1 : 0;
  if (swing > .35) return { expr: 'angry', mouth: .5 + .3 * swing, brow: 1, blink: 0 };
  for (const [at, kind] of ev) { const k = t - at; if (k > 0 && k < .7) return kind === 'won' ? { expr: k < .35 ? 'grin' : 'smug', mouth: 0, blink: 0 } : { expr: 'surprised', mouth: .6 * (1 - k / .7), brow: -1, blink: 0 }; }
  const seq = ['focused', base, 'angry', 'worried', base, 'focused'], i = Math.floor(t * 1.15 + R(Math.floor(t * 1.15)) * .5) % seq.length;
  return { expr: seq[i], mouth: Math.max(0, Math.sin(t * 7.3)) * .12, brow: Math.sin(t * 2.1) * .6, lid: Math.sin(t * 1.3) * .08, blink: bl, gazeX: Math.sin(t * 1.7) * .4 }; }
// when a character turns to the camera: thinking (the narrator's own lines) and talking
let FRONTS = null;
function frontK(name, t) {
  if (!FRONTS) FRONTS = { you: [[T(24) - .3, T(26)], [T(58) - .2, T(61)], [T(121) - .2, T(129)], [T(136), TE(141)], [T(171) - .2, TE(178)], [T(212), TE(215)], [T(256), TE(262)], [T(286), TE(293)],
      [T(311), T(361)], [T(417), TE(424)], [T(531) - .3, T(565)], [T(579), 999]],
    healer: [[T(49), TE(57)]], seller: [[T(100), TE(120)]], pal: [] };
  let k = 0; for (const [a, b] of FRONTS[name] || []) k = Math.max(k, SM(lin(t, a, a + .3)) * (1 - SM(lin(t, b, b + .3)))); return k; }
let _hits = null;
function HITS() { if (_hits) return _hits; CHK = [T(442) + .1, T(451) + .1]; _hits = [...OPEN_KILLS.map(k => k.t), T(224), T(277), T(369), T(382), T(386), CHK[0], CHK[1], T(406)]; return _hits; }
// ---------------------------------------------------------------- overlay
const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
export function overlay(g, t, ctx) {
  const { W, H } = ctx, s = Math.min(W, H) / 1080;
  if (!built) return;
  const P = (t0, dur, fade = .25) => { const k = t - t0; if (k < 0 || k > dur) return null; return { a: Math.min(1, k / .12, (dur - k) / fade), sc: 1 + .35 * Math.max(0, 1 - k * 6), k }; };
  const txt = (str, x, y, size, col = '#ffffff', a = 1, rot = 0, stroke = '#140c1c') => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = size * s * .24; g.strokeStyle = stroke; g.strokeText(str, 0, 0); g.fillStyle = col; g.fillText(str, 0, 0); g.restore(); };
  const sec = t < PH.house1 ? 'open' : t < PH.market ? 'house1' : t < PH.edge ? 'market' : t < PH.house2 ? 'edge' : t < PH.forest ? 'house2' : t < PH.house3 ? 'forest' : t < PH.front ? 'house3' : 'front';
  // full-frame effects
  if (sec === 'open' && t > T(26)) { const k = lin(t, T(26), PH.house1); g.save(); g.globalAlpha = .25 * k; g.fillStyle = '#d8c8a0'; g.fillRect(0, 0, W, H); g.globalAlpha = .5 * k; g.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) { const y = ((t * 900 + i * 197) % H); g.fillRect(0, y, W, 3 * s); } g.restore(); txt('◀◀  REWIND', W * .5, H * .2, 70, '#ffffff', Math.min(1, k * 3) * (.6 + .4 * Math.sin(t * 12))); }
  for (const h of HITS()) if (t > h && t < h + .07) { g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(0, 0, W, H); }
  if (t > TF && t < TF + .5) { const k = lin(t, TF, TF + .5); g.save(); g.strokeStyle = `rgba(200,230,255,${1 - k})`; g.lineWidth = 30 * s * (1 - k); g.beginPath(); g.arc(W / 2, H / 2, k * W * .8, 0, 6.29); g.stroke(); g.restore(); }
  if (t > TU - .1 && t < TU + .4) { const k = lin(t, TU - .1, TU + .4); g.save(); g.strokeStyle = `rgba(255,240,200,${1 - k})`; g.lineWidth = 30 * s * (1 - k); g.beginPath(); g.arc(W / 2, H / 2, (1 - k) * W * .8, 0, 6.29); g.stroke(); g.restore(); }
  if (sec === 'house3' && t > T(503) && t < T(516)) { const k = SM(lin(t, T(503), T(505))) * (1 - SM(lin(t, T(511), T(516)))); g.save(); g.globalAlpha = .35 * k; const gr = g.createRadialGradient(W * .4, H * .5, 10, W * .4, H * .5, W * .8); gr.addColorStop(0, '#ff6a50'); gr.addColorStop(1, 'rgba(200,30,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore(); }
  // level plates over heads
  if (!THUMB) for (const p of PLATES) { const v = p.p.clone().project(CAMREF); if (v.z > 1) continue; const x = (v.x * .5 + .5) * W, y = (-v.y * .5 + .5) * H; const b = 1 + .4 * Math.max(0, 1 - (t - p.bump) * 4) * (t > p.bump ? 1 : 0);
    nameplate(g, x, y, s * 1.45 * b, { level: p.level, name: p.name, hp: p.hp, color: p.col }); }
  // the skill panel (the freeze) and its second-slot glow at the end
  const panelA = sec === 'forest' ? SM(lin(t, T(318), T(321))) * (1 - SM(lin(t, T(354) - .3, T(354)))) : sec === 'front' ? SM(lin(t, T(579), T(581))) * (1 - SM(lin(t, T(590) - .3, T(590) + .1))) : 0;
  if (panelA > 0) drawPanel(g, t, W, H, s, panelA, sec === 'front');
  // healing stone card
  { const p = P(T(473), TE(484) - T(473) + .5); if (p) drawStoneCard(g, t, W, H, s, p.a); }
  // pops
  const pops = [
    [T(33), 2.2, '3 DAYS EARLIER', H * .2, 84, '#ffd23a', -.03],
    [T(54), 1.0, 'MEDICINE', H * .2, 80, '#9ad8ff', 0], [T(55), 1.6, '20 GOLD', H * .2, 96, '#ffd23a', .03], [T(58), 1.6, 'I HAD: 3', H * .2, 90, '#ff6a5a', -.03],
    [T(93), .7, 'RUSTY', H * .2, 80, '#d8a070', -.04], [T(94), .7, 'BENT', H * .2, 80, '#d8a070', .04], [T(95), 1.2, 'OLDER THAN ME', H * .2, 74, '#d8a070', 0],
    [T(142), 3.2, 'NEVER GO ALONE', H * .2, 78, '#ff6a5a', -.02],
    [T(188), .8, 'SMALL', H * .2, 84, '#ffffff', -.04], [T(189), .7, 'GREEN', H * .2, 84, '#9ad86a', .04], [T(190), .8, 'FAST', H * .2, 90, '#ffd23a', -.04],
    [T(256), .9, '3 GOBLINS', H * .2, 80, '#9ad86a', -.03], [T(258), 1.1, '1 RUSTY SWORD', H * .2, 74, '#d8a070', .03], [T(261), 1.2, '0 CHANCES', H * .2, 88, '#ff5a4a', -.03],
    [T(277), 1.0, 'SNAP!', H * .22, 110, '#ffffff', -.08],
    [T(414), .7, 'WHITE', H * .2, 82, '#ffffff', -.03], [T(415), .8, 'CLEAN', H * .2, 82, '#ffffff', .03], [T(416), 1.0, 'SHINING', H * .2, 88, '#fff6c8', -.02],
    [T(531), 1.2, 'NIGHT 1', H * .2, 80, '#c8d8ff', 0], [T(535), .9, '3 GOBLINS', H * .2, 80, '#9ad86a', -.03], [T(537), 1.0, '3 DROPS', H * .2, 88, '#ffd23a', .03], [T(539), 1.2, 'EVERY SINGLE ONE', H * .2, 74, '#ffffff', 0],
    [T(546), 2.6, 'STILL LEVEL 1?!', H * .2, 84, '#ff6a5a', -.03], [T(558), 2.6, 'RULE #1: NOBODY CAN KNOW', H * .2, 66, '#ffffff', 0],
    [T(565), 1.3, 'NEXT MORNING', H * .2, 80, '#ffd23a', 0], [T(576), .9, 'LOTS OF THEM', H * .2, 80, '#ff5a4a', .03],
  ];
  for (const [t0, dur, str, y, size, col, rot] of pops) { const p = P(t0, dur); if (p) txt(str, W / 2, y, size * p.sc, col, p.a, rot); }
  // loot labels: the tier and the name in the tier's colour, over the item
  for (const L of LABELS) { const v = L.p.clone().project(CAMREF); if (v.z > 1) continue; const x = (v.x * .5 + .5) * W, y = Math.max(H * .12, (-v.y * .5 + .5) * H), T0 = TIERS[L.tier];
    const col = L.tier === 'black' ? '#f0c040' : `rgb(${T0.glow.join(',')})`, st = L.tier === 'black' ? '#000000' : '#140c1c';
    txt(T0.name, x, y - 46 * s, 34, col, L.a, 0, st); txt(L.name, x, y, 58, col, L.a, 0, st); }
  { const p = P(T(21) + .4, 1.5); if (p) txt('NO DROP', W * .62, H * .3, 70 * p.sc, '#b8b8b8', p.a, .05); }
  // the HUD counter (top-left)
  if (!NOCAP) { const n = HUD.n || 0; if (HUD.last !== n) { HUD.last = n; HUD.bumpT = t; } const bump = 1 + .4 * Math.max(0, Math.min(1, 1 - (t - HUD.bumpT) * 4));
    g.save(); g.translate(40 * s, 34 * s); g.fillStyle = 'rgba(12,10,18,.72)'; g.beginPath(); g.roundRect(0, 0, 330 * s, 80 * s, 22 * s); g.fill();
    drawItem(g, 'chest', 46 * s, 40 * s, 60 * s); g.font = `900 ${40 * s * bump}px ${FONT}`; g.fillStyle = n ? '#ffd23a' : '#fff'; g.textBaseline = 'middle'; g.fillText(`${HUD.label || 'DROPS'}: ${n}`, 88 * s, 42 * s); g.restore(); }
  // the EP badge (top-right)
  if (!NOCAP) { g.save(); g.translate(W - 40 * s, 34 * s); g.fillStyle = '#e8302a'; g.strokeStyle = '#140c1c'; g.lineWidth = 6 * s; g.beginPath(); g.roundRect(-170 * s, 0, 170 * s, 80 * s, 22 * s); g.fill(); g.stroke();
    g.font = `900 ${44 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('EP. 1', -85 * s, 42 * s); g.restore(); }
  // the title on frame 0
  if (t < 2.9 && !NOCAP && OPT.title) { const a = Math.min(1, (2.9 - t) * 4), sc = 1 + .08 * Math.max(0, 1 - t * 3);
    txt('EVERY KILL', W * .5, H * .16, 104 * sc, '#ffd23a', a, -.02); txt('DROPS LOOT', W * .5, H * .29, 120 * sc, '#ff8a2a', a, .02); }
  // the end: what happens next / comment for part 2, then LIKE + SUBSCRIBE
  if (OPT.end && t > T(590) - .1) { const k = Math.min(1, (t - T(590) + .1) * 5), b = 1 + .3 * Math.max(0, 1 - (t - T(590)) * 4);
    g.save(); g.globalAlpha = .45 * k; g.fillStyle = '#0c0a14'; g.fillRect(0, 0, W, H); g.restore();
    txt('WHAT HAPPENS NEXT?', W * .5, H * .3, 96 * b, '#ffd23a', k, -.02);
    if (t > T(593) - .1) { const k2 = Math.min(1, (t - T(593) + .1) * 5), b2 = 1 + .3 * Math.max(0, 1 - (t - T(593)) * 4), bob = Math.sin(t * 4) * 6 * s;
      g.save(); g.globalAlpha = k2; g.translate(W * .5, H * .48 + bob); g.scale(b2 * s, b2 * s); g.fillStyle = '#ffffff'; g.strokeStyle = '#140c1c'; g.lineWidth = 10;
      g.beginPath(); g.roundRect(-420, -80, 840, 150, 50); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-40, 68); g.lineTo(0, 126); g.lineTo(40, 68); g.closePath(); g.fill(); g.stroke(); g.fillRect(-36, 60, 72, 14);
      g.fillStyle = '#140c1c'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COMMENT FOR PART 2 👇', 0, -4); g.restore(); }
    const e0 = TE(596) + .1;
    if (t > e0) { const k3 = Math.min(1, (t - e0) * 5), clk = e0 + .7, cl = t > clk, pp = cl ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
      g.save(); g.globalAlpha = k3; g.translate(W * .36, H * .72); g.scale(pp * s, pp * s); g.fillStyle = cl ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#140c1c'; g.lineWidth = 10;
      g.beginPath(); g.roundRect(-200, -60, 400, 120, 60); g.fill(); g.stroke(); g.fillStyle = cl ? '#fff' : '#140c1c'; g.font = `900 56px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore();
      const c2 = e0 + 1.3, cl2 = t > c2, p2 = cl2 ? 1 + .2 * Math.max(0, 1 - (t - c2) * 4) : 1;
      g.save(); g.globalAlpha = k3; g.translate(W * .64, H * .72); g.scale(p2 * s, p2 * s); g.fillStyle = cl2 ? '#5a5a66' : '#e8302a'; g.strokeStyle = '#140c1c'; g.lineWidth = 10;
      g.beginPath(); g.roundRect(-250, -60, 500, 120, 60); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `900 52px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cl2 ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 4); g.restore(); } }
}
function drawPanel(g, t, W, H, s, a, end) {
  const pw2 = 1060 * s, ph = 400 * s, x0 = W / 2 - pw2 / 2, y0 = H * .1;
  g.save(); g.globalAlpha = a; const sc = .9 + .1 * a; g.translate(W / 2, y0 + ph / 2); g.scale(sc, sc); g.translate(-W / 2, -(y0 + ph / 2));
  g.fillStyle = 'rgba(14,20,40,.86)'; g.strokeStyle = '#9ad8ff'; g.lineWidth = 6 * s; g.beginPath(); g.roundRect(x0, y0, pw2, ph, 26 * s); g.fill(); g.stroke();
  g.font = `900 ${46 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#9ad8ff'; g.fillText('SKILLS', W / 2, y0 + 50 * s);
  const show = [0, end ? 0 : T(325), end ? 0 : T(331), end ? 0 : T(336)];
  for (let i = 0; i < 4; i++) { const sx = x0 + 40 * s + i * 250 * s, sy = y0 + 95 * s, sw = 230 * s, sh = 270 * s;
    const lit = i === 0 && (end || t > T(345)), glow2 = end && i === 1 && t > T(581);
    g.save(); if (lit || glow2) { g.shadowColor = glow2 ? '#ffd23a' : '#9ad8ff'; g.shadowBlur = (30 + 20 * Math.sin(t * 6)) * s; }
    g.fillStyle = lit ? 'rgba(60,110,170,.9)' : glow2 ? `rgba(150,110,30,${.6 + .3 * Math.sin(t * 7)})` : 'rgba(40,46,70,.9)'; g.strokeStyle = lit ? '#cfeaff' : glow2 ? '#ffd23a' : '#5a6488'; g.lineWidth = 5 * s;
    g.beginPath(); g.roundRect(sx, sy, sw, sh, 18 * s); g.fill(); g.stroke(); g.restore();
    g.fillStyle = '#fff'; g.font = `900 ${30 * s}px ${FONT}`; g.fillText(`${i + 1}`, sx + 26 * s, sy + 28 * s);
    if (i > 0 && t > show[i]) { const pp = 1 + .4 * Math.max(0, 1 - (t - show[i]) * 4); g.font = `900 ${70 * s * pp}px ${FONT}`; g.fillStyle = glow2 ? '#ffd23a' : '#8a94b8'; g.fillText('????', sx + sw / 2, sy + sh / 2); }
    if (i === 0) { if (lit) { drawItem(g, 'chest', sx + sw / 2, sy + 90 * s, 110 * s, { tier: 'blue', glow: 1 });
        if (end || t > T(348)) { g.fillStyle = '#ffffff'; g.font = `900 ${30 * s}px ${FONT}`; g.fillText('ITEM DROP', sx + sw / 2, sy + 180 * s); g.font = `900 ${52 * s}px ${FONT}`; g.fillStyle = '#ffd23a'; g.fillText('100%', sx + sw / 2, sy + 230 * s); } }
      else { g.font = `900 ${70 * s}px ${FONT}`; g.fillStyle = '#5a6488'; g.fillText('?', sx + sw / 2, sy + sh / 2); } } }
  if (!end && t > T(346)) { const pp = 1 + .3 * Math.max(0, 1 - (t - T(346)) * 4); g.font = `900 ${44 * s * pp}px ${FONT}`; g.fillStyle = '#ffd23a'; g.lineWidth = 10 * s; g.strokeStyle = '#140c1c'; g.lineJoin = 'round';
    g.strokeText('SKILL UNLOCKED!', W / 2, y0 + ph + 46 * s); g.fillText('SKILL UNLOCKED!', W / 2, y0 + ph + 46 * s); }
  g.restore(); }
function drawStoneCard(g, t, W, H, s, a) {
  const cw = 760 * s, ch = 220 * s, x0 = W / 2 - cw / 2, y0 = H * .1;
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(30,10,14,.86)'; g.strokeStyle = '#ff6a5a'; g.lineWidth = 6 * s; g.beginPath(); g.roundRect(x0, y0, cw, ch, 26 * s); g.fill(); g.stroke();
  drawItem(g, 'stone', x0 + 120 * s, y0 + ch / 2, 150 * s * (1 + .06 * Math.max(0, Math.sin(t * 7.5)) ** 8), { tier: 'red', glow: 1 });
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `900 ${30 * s}px ${FONT}`; g.fillStyle = '#ff8a7a'; g.fillText('MYTHIC', x0 + 230 * s, y0 + 58 * s);
  g.font = `900 ${56 * s}px ${FONT}`; g.fillStyle = '#ffffff'; g.fillText('HEALING STONE', x0 + 230 * s, y0 + 108 * s);
  if (t > T(480)) { g.font = `900 ${32 * s}px ${FONT}`; g.fillStyle = '#ffd0c8'; g.fillText('Break it to restore health', x0 + 230 * s, y0 + 162 * s); }
  g.restore(); }
