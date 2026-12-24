// drop: a test of the flat 2D side-view look (a game-like panel): flat unlit layers with parallax, the camera
// side-on and tracking, characters in profile, a monster card, a hit, a poof and an item drop in its tier colour.
import * as THREE from 'three';
import { Toon } from '/engine/src/toon.js';
import { alive, talkBody, walk, run, react } from '/engine/src/alive.js';
import { drawItem, TIERS } from '/engine/src/items.js';
import { V, HDR, cv } from '/stories/misir/lib.js';
export const NAME = 'drop';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 5;
export const CUES = [];
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const SM = k => k * k * (3 - 2 * k);
const SETS = {}, dyn = {}, cast = {};
function canvasPlane(w, h, pw, draw, { gain = 1, alpha = true } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); draw(g, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), side: THREE.DoubleSide, transparent: alpha, alphaTest: alpha ? .05 : 0 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.userData.noShadow = true; return mesh;
}
const flatM = c => new THREE.MeshBasicMaterial({ color: c });
function layer(scene, z, color, draw, w = 40, h = 12, y = 3) {        // a flat painted layer at depth z
  const m = canvasPlane(w, h, 2400, (g, W, H) => { g.fillStyle = color; draw(g, W, H); }, { alpha: true }); m.position.set(0, y, z); scene.add(m); return m; }
function spikes(g, W, H, n, top, len, col, R) { g.fillStyle = col; for (let i = 0; i < n; i++) { const x = (i + R()) / n * W, w = W / n * (.6 + R() * .5), l = len * (.5 + R() * .7);
  g.beginPath(); if (top) { g.moveTo(x - w / 2, 0); g.lineTo(x + w / 2, 0); g.lineTo(x + (R() - .5) * w * .3, l); } else { g.moveTo(x - w / 2, H); g.lineTo(x + w / 2, H); g.lineTo(x + (R() - .5) * w * .3, H - l); } g.fill(); } }
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// the monster: a flat goblin-slime card facing left
function monsterCard() {
  const [c, g] = cv(600, 600); dyn.monC = c; dyn.monG = g;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .05 })); m.userData.noShadow = true; dyn.monT = t; return m; }
function drawMonster(k, hurt, mouth) {                                 // k = idle phase
  const g = dyn.monG; g.clearRect(0, 0, 600, 600); g.save(); g.translate(300, 560);
  const sq = 1 + Math.sin(k) * .04; g.scale(1 / sq, sq);
  g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#120c20';
  const body = hurt > 0 ? '#ffffff' : '#5ab84a';
  g.fillStyle = body; g.beginPath(); g.moveTo(-200, 0); g.bezierCurveTo(-230, -260, -120, -420, 20, -400); g.bezierCurveTo(170, -380, 230, -240, 200, 0); g.closePath(); g.fill(); g.stroke();
  for (const [x, h] of [[-120, 70], [-30, 90], [70, 80]]) { g.beginPath(); g.moveTo(x - 30, -390 + (x + 30) * .05); g.lineTo(x, -390 - h + Math.abs(x) * .1); g.lineTo(x + 30, -395); g.fillStyle = hurt > 0 ? '#fff' : '#3a8a3a'; g.fill(); g.stroke(); }   // spikes
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-90, -250, 52, 60, 0, 0, 6.29); g.fill(); g.stroke();                    // one big eye looking left
  g.fillStyle = '#120c20'; g.beginPath(); g.arc(-110, -245, 22, 0, 6.29); g.fill();
  g.lineWidth = 16; g.beginPath(); g.moveTo(-160, -330); g.lineTo(-30, -300); g.stroke();                                    // angry brow
  g.fillStyle = '#3a0c18'; g.lineWidth = 12; g.beginPath(); g.moveTo(-190, -130); g.quadraticCurveTo(-60, -120 + mouth * 60, 60, -150); g.quadraticCurveTo(-60, -40 - mouth * 40, -190, -130); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const x = -170 + i * 45; g.beginPath(); g.moveTo(x, -134 + i * -3); g.lineTo(x + 14, -100); g.lineTo(x + 28, -138 - i * 3); g.fill(); }
  g.restore(); dyn.monT.needsUpdate = true; }
export async function setup(ctx) {
  const { scene } = ctx; scene.background = new THREE.Color('#3e3466'); scene.add(new THREE.HemisphereLight('#ffffff', '#c8c0e0', 3.0));
  const R = rnd(7);
  layer(scene, -6, '#3e3466', (g, W, H) => { g.fillRect(0, 0, W, H); spikes(g, W, H, 26, true, H * .45, '#6e5ea8', R); spikes(g, W, H, 30, false, H * .3, '#62549a', R);
    g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 60; i++) g.fillRect(R() * W, R() * H * .6, 3, 3); }, 60, 16, 4);
  layer(scene, -3, '#000', (g, W, H) => { spikes(g, W, H, 18, true, H * .35, '#8a7abe', R); }, 40, 10, 4.6);
  // the floor: a flat ledge with a light top line
  const fl = canvasPlane(40, 1.6, 2400, (g, W, H) => { g.fillStyle = '#5a4c7e'; g.fillRect(0, 0, W, H); g.fillStyle = '#a898c8'; g.fillRect(0, 0, W, 10); g.fillStyle = '#5a4c7a'; g.fillRect(0, 34, W, 6); g.fillRect(0, 70, W, 4); }, { alpha: false });
  fl.position.set(0, -.8, -.3); scene.add(fl);
  // the stone door on the right
  const door = canvasPlane(2.8, 3.4, 900, (g, W, H) => { g.fillStyle = '#4a4466'; g.fillRect(0, 0, W, H); g.strokeStyle = '#2a2440'; g.lineWidth = 10;
    for (let y = 0; y < H; y += 90) for (let x = (y / 90) % 2 * 70; x < W; x += 140) g.strokeRect(x, y, 140, 90);
    g.fillStyle = '#2e2a44'; g.beginPath(); g.moveTo(W * .2, H); g.lineTo(W * .2, H * .4); g.arc(W * .5, H * .4, W * .3, Math.PI, 0); g.lineTo(W * .8, H); g.fill();
    g.fillStyle = '#e8b830'; for (let a = Math.PI; a <= 2 * Math.PI + .01; a += .26) { g.beginPath(); g.arc(W * .5 + Math.cos(a) * W * .27, H * .4 + Math.sin(a) * W * .27, 8, 0, 6.29); g.fill(); } }, { alpha: false });
  door.position.set(3.9, 1.0, -.6); scene.add(door);
  // characters
  cast.you = new Toon({ hat: 'hair', hairColor: '#2a1a10', cloth: '#d8402a', clothDark: '#a02a1a', boots: '#3a2a20', height: 1.5, pocket: false }, scene);
  cast.pal = new Toon({ hat: 'hood', hatBack: true, hatColor: '#3a3a6a', cloth: '#4a4a8a', clothDark: '#33336a', boots: '#2a2a3a', height: 1.3 }, scene);
  dyn.mon = monsterCard(); scene.add(dyn.mon);
  // a canvas for the dropped item (drawn with items.js) + its shine
  const [ic, ig] = cv(512, 512); dyn.itC = ig; dyn.itT = new THREE.CanvasTexture(ic); dyn.itT.colorSpace = THREE.SRGBColorSpace;
  dyn.item = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), new THREE.MeshBasicMaterial({ map: dyn.itT, transparent: true, depthWrite: false })); dyn.item.renderOrder = 6; scene.add(dyn.item);
  dyn.poof = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(.18, 16), new THREE.MeshBasicMaterial({ color: '#e8e4f0', transparent: true })); m.renderOrder = 5; scene.add(m); dyn.poof.push(m); }
}
// ---------------------------------------------------------------- per frame
const PANEL = [.29, .71];                                            // the game panel: y from .29 to .71 of the frame
const HIT = 1.7, POOF = 1.95;
export function frame(t, ctx) {
  const { cam } = ctx;
  const walkK = SM(lin(t, 0, 1.1)), dash = SM(lin(t, 1.35, 1.62)), toItem = SM(lin(t, 3.2, 3.9));
  const yx = -3.0 + 1.8 * walkK + 1.5 * dash + .5 * toItem;
  // the camera keeps zooming: in on a face or the item, out for the action (keys: t, x, y, distance; .3 s eased moves)
  const Z = [[0, yx + 1.2, .85, 4.2], [.85, 2.1, .95, 2.0], [1.3, .6, .85, 4.0], [1.68, 1.3, .9, 3.0], [2.0, 1.4, .85, 4.1], [2.55, 1.7, .5, 1.7], [3.25, .45, 1.2, 1.9], [3.9, 0, .85, 3.8]];
  let zi = 0; while (zi < Z.length - 1 && t >= Z[zi + 1][0]) zi++;
  const A = zi > 0 ? Z[zi - 1] : Z[0], B = Z[zi], e = SM(lin(t, B[0], B[0] + .32)), mix = (i) => A[i] + (B[i] - A[i]) * e;
  let camX = mix(1), camY = mix(2), d = mix(3);
  if (zi === 0) camX = yx + 1.2;                                            // the opening shot follows you
  d *= 1 - .03 * Math.sin(t * 1.7);                                         // a slow breathing zoom on top
  const kick = t > HIT && t < HIT + .3 ? Math.sin((t - HIT) * 60) * .06 * (1 - (t - HIT) / .3) : 0;
  cam.position.set(camX + kick, camY, d); cam.lookAt(camX + kick * .5, camY, 0); cam.fov = 65; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  // you
  const swing = t > 1.45 && t < 1.95 ? (t < HIT ? lin(t, 1.45, HIT) : 1 - lin(t, HIT, 1.95)) : 0;
  const c = cast.you; c.show(); c.turnTo(Math.PI / 2); c.place(yx, 0, 0, cam, [1, 1, 1], 1, 0);
  const moving = (walkK > 0 && walkK < 1) || (toItem > 0 && toItem < 1);
  const q = alive(t, 3.1, { expr: t > POOF + .3 ? 'smile' : 'focused', blink: 0, armR: [40 + 120 * swing, 40 - 30 * swing], propR: 'sword' },
    talkBody(t, 0, 3.1), moving ? walk(t, 1.9, 3.1) : {}, dash > 0 && dash < 1 ? run(t, 2.8, 3.1) : {}, react(t, POOF + .3, 'pop', .8));
  c.draw({ lit: -1, ...q });
  // your friend
  const p = cast.pal; p.show(); p.turnTo(Math.PI / 2); p.place(yx - 1.1 + .2 * dash, 0, -.05, cam, [1, 1, 1], 1, 0);
  p.draw({ lit: -1, ...alive(t, 7.7, { expr: t > HIT ? 'surprised' : 'worried', blink: 0 }, talkBody(t, 0, 7.7), moving ? walk(t, 1.9, 7.7) : {}, react(t, HIT, 'shock', .9)) });
  // the monster
  const alive_ = t < POOF; dyn.mon.visible = alive_;
  if (alive_) { const hurt = t > HIT && t < HIT + .2 ? 1 : 0, roar = t > .9 && t < 1.4 ? Math.sin(lin(t, .9, 1.4) * Math.PI) : 0;
    drawMonster(t * 4, hurt, roar); const sh = t > HIT ? Math.sin(t * 80) * .05 : 0, fall = t > HIT ? SM(lin(t, HIT, POOF)) : 0;
    dyn.mon.position.set(2.1 + sh + .25 * fall, .74 - .1 * fall, 0); dyn.mon.scale.set(1 + .15 * fall, 1 - .3 * fall, 1); }
  // poof
  dyn.poof.forEach((m, i) => { const k = lin(t, POOF - .05, POOF + .6 + i * .02); m.visible = k > 0 && k < 1; if (!m.visible) return;
    const a = i / 14 * Math.PI * 2, r = .2 + .7 * SM(k); m.position.set(2.2 + Math.cos(a) * r, .6 + Math.sin(a) * r * .8 + k * .3, .1); m.scale.setScalar(1.4 * (1 - k * .6)); m.material.opacity = 1 - k; });
  // the item: pops up, arcs, bounces, floats and shines, then flies to you
  const k0 = lin(t, POOF + .05, POOF + .75); dyn.item.visible = t > POOF + .05 && t < 4.3;
  if (dyn.item.visible) {
    let ix = 2.2 - .5 * k0, iy = .6 + Math.sin(k0 * Math.PI) * 1.1 + (1 - k0) * .1;
    if (k0 >= 1) { const b = lin(t, POOF + .75, POOF + 1.1); iy = .35 + Math.abs(Math.sin(b * Math.PI)) * .25 * (1 - b) + (b >= 1 ? .06 * Math.sin(t * 3) : 0); }
    const fly = SM(lin(t, 3.95, 4.3)); ix = ix + (yx + .1 - ix) * fly; iy = iy + (.9 - iy) * fly;
    dyn.item.position.set(ix, iy + .1, .2); const s = 1 - .7 * fly; dyn.item.scale.setScalar(s);
    const g = dyn.itC; g.clearRect(0, 0, 512, 512); drawItem(g, 'sword', 256, 256, 330, { tier: 'purple', glow: .9 + .1 * Math.sin(t * 6), rot: k0 < 1 ? k0 * 9 : Math.sin(t * 2) * .08 }); dyn.itT.needsUpdate = true;
  }
  return { coc: 0, focus: d, bloom: .25, vignette: 0, sat: 1.05, lift: [0, 0, 0], tint: [1, 1, 1] };
}
// ---------------------------------------------------------------- overlay: the panel, title, counter, captions
export function overlay(g, t, ctx) {
  const { W, H } = ctx, s = W / 1080, y0 = H * PANEL[0], y1 = H * PANEL[1];
  g.fillStyle = '#0c0a12'; g.fillRect(0, 0, W, y0); g.fillRect(0, y1, W, H - y1);
  if (t > HIT && t < HIT + .08) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(0, y0, W, y1 - y0); }
  const txt = (str, x, y, size, col = '#fff6e0', a = 1) => { g.save(); g.globalAlpha = a; g.font = `900 ${size * s}px "Arial Black", Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = size * s * .22; g.strokeStyle = '#120c20'; g.strokeText(str, x, y); g.fillStyle = col; g.fillText(str, x, y); g.restore(); };
  txt('EVERY MONSTER', W / 2, H * .14, 84); txt('DROPS AN ITEM', W / 2, H * .195, 84, '#ffd23a');
  // the counter inside the panel, top-left like a game HUD
  const n = t > 4.25 ? 1 : 0, bump = t > 4.25 ? 1 + .4 * Math.max(0, 1 - (t - 4.25) * 4) : 1;
  g.save(); g.translate(30 * s, y0 + 30 * s); g.fillStyle = 'rgba(12,10,18,.75)'; g.beginPath(); g.roundRect(0, 0, 300 * s, 70 * s, 18 * s); g.fill();
  drawItem(g, 'chest', 42 * s, 35 * s, 54 * s); g.font = `900 ${38 * s * bump}px "Arial Black", Arial`; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(`ITEMS: ${n}`, 80 * s, 37 * s); g.restore();
  // the drop label
  const lk = lin(t, POOF + .75, POOF + .95), la = t > POOF + .75 && t < 3.95 ? Math.min(1, lk * 3) : 0;
  if (la > 0) { const sc = 1.4 - .4 * SM(lk); txt('EPIC SWORD', W / 2, y0 + (y1 - y0) * .22, 64 * sc, `rgb(${TIERS.purple.glow.join(',')})`, la); }
  // captions in the panel's bottom band (word timings come later from the voice)
  const cap = t < 1.3 ? 'IN THIS TOWN, MONSTERS RUN THE NIGHT.' : t < POOF + .3 ? 'BUT EVERY ONE I KILL…' : 'LEAVES SOMETHING BEHIND.';
  g.fillStyle = 'rgba(12,10,18,.55)'; g.fillRect(0, y1 - 84 * s, W, 84 * s); txt(cap, W / 2, y1 - 42 * s, 40);
}
