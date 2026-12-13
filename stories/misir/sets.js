// misir/sets.js — the nine sets of "What if you ruled Ancient Egypt" (16:9). Each set lives far from the others in x.
// PALACE x 0 · TEMPLE x 200 · VALLEY x 400 · NILE x 600 · BATTLE x 800 · LAB x 1000 · EMBALM x 1200 · JUDGE x 1400 · TOMB x 1600
import * as THREE from 'three';
import { rng, shade, stoneTex } from '/engine/src/paint.js';
import { D, holedWall } from '/engine/src/vista.js';
import { glow, addBlend } from '/engine/src/fx.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, keySpot, pointKey, card, skyDome, PAL, glyph, glyphColumn, lotusBand, wallFigure, featherShape, crowdCard } from './lib.js';

export const X = { pal: 0, tem: 200, val: 400, nil: 600, bat: 800, lab: 1000, emb: 1200, jud: 1400, tmb: 1600 };
const emis = (r, g, b) => new THREE.MeshBasicMaterial({ color: HDR(r, g, b) });

// ------------------------------------------------------------------ textures
function floorTiles({ a = '#e8d2a0', b = '#d4b47e', line = '#a8865a', rep = [1, 1] } = {}) {
  const [c, g] = cv(512, 512); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = D((x + y) % 2 ? a : b); g.fillRect(x * 256, y * 256, 256, 256); }
  const R = rng(3); for (let i = 0; i < 160; i++) { g.globalAlpha = .08; g.fillStyle = D(shade(a, .8 + R() * .3)); g.beginPath(); g.ellipse(R() * 512, R() * 512, 10 + R() * 40, 6 + R() * 20, R() * 3, 0, 6.29); g.fill(); }
  g.globalAlpha = 1; g.strokeStyle = D(line); g.lineWidth = 3; g.strokeRect(1.5, 1.5, 509, 509); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke();
  return tx(c, rep);
}
function starCeil(rep) { const [c, g] = cv(256, 256); g.fillStyle = D('#24306a'); g.fillRect(0, 0, 256, 256);
  g.fillStyle = D(PAL.gold); for (const [x, y] of [[40, 50], [170, 30], [110, 130], [220, 160], [60, 210], [180, 230]]) { g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 6 : 15, a = k * Math.PI / 5 - Math.PI / 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); }
  return tx(c, rep); }
// a painted wall: dado, registers of profile figures, hieroglyph columns, a lotus frieze on top. kind picks the scene
export function muralTex(w, h, kind = 'court', { seed = 4, ground = PAL.cream, night = false } = {}) {
  const PXM = 128, [c, g] = cv(Math.min(4096, Math.round(w * PXM)), Math.min(2048, Math.round(h * PXM))), W2 = c.width, H2 = c.height, R = rng(seed);
  g.fillStyle = D(ground); g.fillRect(0, 0, W2, H2);
  for (let i = 0; i < 300; i++) { g.globalAlpha = .06; g.fillStyle = D(shade(ground, .82 + R() * .2)); g.beginPath(); g.ellipse(R() * W2, R() * H2, 20 + R() * 80, 10 + R() * 40, 0, 0, 6.29); g.fill(); } g.globalAlpha = 1;
  const dado = H2 * .18; g.fillStyle = D('#b8583a'); g.fillRect(0, H2 - dado, W2, dado); g.fillStyle = D('#2e3a6a'); g.fillRect(0, H2 - dado, W2, dado * .12);
  for (let x = 0; x < W2; x += 60) { g.fillStyle = D(['#efc24a', '#3aa8a0', '#2e56b0'][(x / 60) % 3]); g.fillRect(x + 6, H2 - dado * .82, 48, dado * .14); }
  lotusBand(g, 0, 0, W2, H2 * .08);
  const ink = '#6a4a3a', top = H2 * .12, bot = H2 - dado - H2 * .04;
  if (kind === 'court') {
    for (let x = 60; x < W2; x += 520) {
      glyphColumn(g, x, top, 46, Math.floor((bot - top) / 48), D(ink), seed + x);
      const reg = (bot - top) / 2;
      for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) wallFigure(g, x + 110 + k * 90, top + r * reg + reg * .12, reg * .82, { col: [PAL.cream, '#e8b090', '#a8d0c8', '#f0d080'][(k + r) % 4], dir: 1, hat: k % 2 ? 'wig' : null, arms: k === 0 ? 'up' : 'down', dress: (k + r) % 3 === 0 });
    }
  } else if (kind === 'sun') {                       // the winged sun disc behind the throne
    const cx = W2 / 2, cy = H2 * .4, r = H2 * .14;
    g.fillStyle = D('#3a5ab8'); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(cx + s * r * .8, cy - r * .2 + k * r * .25); g.quadraticCurveTo(cx + s * r * 3.4, cy - r * .8 + k * r * .3, cx + s * r * (4.6 - k * .5), cy - r * .3 + k * r * .35); g.lineTo(cx + s * r * .8, cy + k * r * .25); g.closePath(); g.fillStyle = D(['#2e56b0', '#3aa8a0', '#efc24a', '#c8583a'][k]); g.fill(); g.strokeStyle = D(ink); g.lineWidth = 3; g.stroke(); }
    g.fillStyle = D('#e84a2a'); g.beginPath(); g.arc(cx, cy, r, 0, 6.29); g.fill(); g.stroke();
    for (const s of [-1, 1]) { glyphColumn(g, cx + s * W2 * .32 - 23, top, 46, Math.floor((bot - top) / 48), D(ink), seed + s); }
  } else if (kind === 'maat') {                      // the goddess Ma'at, kneeling, wings spread, a feather on her head
    const cx = W2 * .5, cy = bot - H2 * .05, s = (bot - top) * .8;
    g.fillStyle = D('#efc24a'); for (const sd of [-1, 1]) for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(cx + sd * s * .1, cy - s * .55 + k * s * .05); g.quadraticCurveTo(cx + sd * s * .6, cy - s * .9 + k * s * .1, cx + sd * s * (1.1 - k * .08), cy - s * .45 + k * s * .1); g.lineTo(cx + sd * s * .1, cy - s * .45 + k * s * .06); g.closePath(); g.fillStyle = D(['#2e56b0', '#3aa8a0', '#efc24a', '#c8583a', '#2e56b0'][k]); g.fill(); g.strokeStyle = D(ink); g.lineWidth = 3; g.stroke(); }
    wallFigure(g, cx, cy - s * .9, s * .9, { col: '#e84a3a', dress: true, hat: 'wig', arms: 'forward' });
    featherShape(g, cx + s * .02, cy - s * .98, s * .26, '#ffffff', ink);
    glyphColumn(g, 50, top, 46, Math.floor((bot - top) / 48), D(ink), seed + 1); glyphColumn(g, W2 - 96, top, 46, Math.floor((bot - top) / 48), D(ink), seed + 2);
  } else if (kind === 'battle') {                    // the giant king in his chariot, shooting tiny enemies (Kadesh, as he told it)
    const base = bot, s = (bot - top) * .95;
    g.strokeStyle = D(ink); g.lineWidth = 4;
    // chariot + horses
    g.fillStyle = D('#efc24a'); g.beginPath(); g.ellipse(W2 * .42, base - s * .14, s * .14, s * .14, 0, 0, 6.29); g.fill(); g.stroke();
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(W2 * .42, base - s * .14); g.lineTo(W2 * .42 + Math.cos(a) * s * .13, base - s * .14 + Math.sin(a) * s * .13); g.stroke(); }
    g.fillStyle = D('#c8583a'); g.fillRect(W2 * .36, base - s * .4, s * .22, s * .2); g.strokeRect(W2 * .36, base - s * .4, s * .22, s * .2);
    g.fillStyle = D(PAL.cream); g.beginPath(); g.ellipse(W2 * .6, base - s * .42, s * .2, s * .1, -.2, 0, 6.29); g.fill(); g.stroke();
    for (const lx of [-.12, -.04, .08, .14]) { g.beginPath(); g.moveTo(W2 * .6 + lx * s, base - s * .36); g.lineTo(W2 * .6 + lx * s * 1.4, base); g.stroke(); }
    g.beginPath(); g.moveTo(W2 * .72, base - s * .46); g.quadraticCurveTo(W2 * .78, base - s * .66, W2 * .76, base - s * .72); g.stroke();
    g.fillStyle = D(PAL.cream); g.beginPath(); g.ellipse(W2 * .78, base - s * .7, s * .07, s * .04, -.6, 0, 6.29); g.fill(); g.stroke();
    wallFigure(g, W2 * .44, base - s * 1.18, s * .9, { col: PAL.cream, hat: 'nemes', arms: 'bow' });
    g.beginPath(); g.arc(W2 * .44 + s * .4, base - s * .9, s * .2, -1.2, 1.2); g.stroke();
    // tiny enemies falling under the hooves
    for (let k = 0; k < 16; k++) { const ex = W2 * (.66 + (k % 8) * .04), ey = base - s * (.05 + Math.floor(k / 8) * .26 + R() * .05);
      g.save(); g.translate(ex, ey); g.rotate((R() - .5) * 2.4); wallFigure(g, 0, -s * .12, s * .22, { col: '#d8c8a0', dir: -1, arms: R() > .5 ? 'up' : 'down' }); g.restore(); }
    glyphColumn(g, W2 * .08, top, 46, Math.floor((bot - top) / 48), D(ink), 7); glyphColumn(g, W2 * .14, top, 46, Math.floor((bot - top) / 48), D(ink), 8);
  } else if (kind === 'couple') {                    // a boy king on a throne and his queen touching his shoulder
    const base = bot, s = (bot - top) * .9;
    g.fillStyle = D('#efc24a'); g.strokeStyle = D(ink); g.lineWidth = 4; g.fillRect(W2 * .38, base - s * .5, s * .3, s * .5); g.strokeRect(W2 * .38, base - s * .5, s * .3, s * .5);
    wallFigure(g, W2 * .44, base - s * .98, s * .9, { col: PAL.cream, hat: 'nemes', arms: 'forward' });
    wallFigure(g, W2 * .62, base - s * .98, s * .92, { col: '#f6f0e0', hat: 'wig', dress: true, arms: 'forward', dir: -1 });
    g.fillStyle = D('#e84a2a'); g.beginPath(); g.arc(W2 * .53, top + s * .14, s * .08, 0, 6.29); g.fill(); g.stroke();
    for (let k = 0; k < 9; k++) { const a = Math.PI * (.2 + k * .075); g.beginPath(); g.moveTo(W2 * .53, top + s * .14); g.lineTo(W2 * .53 + Math.cos(a) * s * .5, top + s * .14 + Math.sin(a) * s * .5); g.stroke(); }
  }
  if (night) { g.globalCompositeOperation = 'multiply'; g.fillStyle = D('#7a86c8'); g.fillRect(0, 0, W2, H2); g.globalCompositeOperation = 'source-over'; }
  return tx(c);
}
function columnTex(seed = 1) {
  const [c, g] = cv(512, 1024); g.fillStyle = D('#ecd6a8'); g.fillRect(0, 0, 512, 1024);
  for (let y = 0; y < 1024; y += 128) { g.fillStyle = D('#d8bc88'); g.fillRect(0, y + 124, 512, 4); }
  for (let k = 0; k < 4; k++) glyphColumn(g, 40 + k * 128, 120, 40, 18, D('#7a5a4a'), seed + k);
  for (const [y, col] of [[40, PAL.lapis], [62, PAL.gold], [84, PAL.ochre], [930, PAL.ochre], [952, PAL.gold], [974, PAL.lapis]]) { g.fillStyle = D(col); g.fillRect(0, y, 512, 18); }
  return tx(c);
}
function capitalTex() { const [c, g] = cv(512, 256); g.fillStyle = D('#3aa8a0'); g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = D(x % 128 ? '#2e56b0' : PAL.gold); g.beginPath(); g.moveTo(x + 32, 250); g.quadraticCurveTo(x + 64, 120, x + 32, 6); g.quadraticCurveTo(x, 120, x + 32, 250); g.fill(); g.strokeStyle = D('#1e3a5a'); g.lineWidth = 3; g.stroke(); }
  return tx(c); }
function sandTex({ base = '#e2bf82', rep = [1, 1], seed = 9 } = {}) {
  const [c, g] = cv(512, 512), R = rng(seed); g.fillStyle = D(base); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { g.strokeStyle = D(shade(base, .86), .55); g.lineWidth = 2; const y = R() * 512, x = R() * 512; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40, y - 8, x + 90, y); g.stroke(); }
  for (let i = 0; i < 400; i++) { g.fillStyle = D(shade(base, .8 + R() * .35), .5); g.fillRect(R() * 512, R() * 512, 2, 2); }
  return tx(c, rep);
}
function rockTex({ base = '#c89a62', rep = [1, 1], seed = 11 } = {}) {
  const [c, g] = cv(512, 512), R = rng(seed); g.fillStyle = D(base); g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 36 + R() * 30) { g.fillStyle = D(shade(base, .9 + R() * .2)); g.fillRect(0, y, 512, 20 + R() * 30); g.strokeStyle = D(shade(base, .72)); g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + (R() - .5) * 8); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = D(shade(base, .7), .7); g.lineWidth = 2; const x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 30, y + 20 + R() * 40); g.stroke(); }
  return tx(c, rep);
}
function fieldTex(dry = false) {
  const [c, g] = cv(1024, 1024), R = rng(dry ? 2 : 1);
  g.fillStyle = D(dry ? '#b8955a' : '#4a3a34'); g.fillRect(0, 0, 1024, 1024);
  for (let r = 0; r < 8; r++) for (let q = 0; q < 6; q++) {
    const x = q * 172 + 8, y = r * 128 + 8, w = 160, h = 116;
    if (dry) { g.fillStyle = D(['#c8a464', '#b89a5a', '#d0b070'][(r + q) % 3]); g.fillRect(x, y, w, h); g.strokeStyle = D('#8a6a3a'); g.lineWidth = 2; for (let k = 0; k < 7; k++) { g.beginPath(); const sx = x + R() * w, sy = y + R() * h; g.moveTo(sx, sy); g.lineTo(sx + (R() - .5) * 50, sy + (R() - .5) * 40); g.lineTo(sx + (R() - .5) * 60, sy + (R() - .5) * 50); g.stroke(); }
      for (let k = 0; k < 10; k++) { g.strokeStyle = D('#a07a3a'); g.beginPath(); const sx = x + 10 + k * 15, sy = y + h - 10; g.moveTo(sx, sy); g.lineTo(sx + 4, sy - 14); g.stroke(); } }
    else { g.fillStyle = D(['#6ab04a', '#88c050', '#5a9a40', '#a8c860'][(r * 3 + q) % 4]); g.fillRect(x, y, w, h); g.strokeStyle = D('#3a7a30'); g.lineWidth = 2; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(x + 8 + k * 17, y + 6); g.lineTo(x + 8 + k * 17, y + h - 6); g.stroke(); } }
  }
  return tx(c);
}
function waterTex() { const [c, g] = cv(512, 512), R = rng(4); g.fillStyle = D('#3a7ab8'); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { g.strokeStyle = D('#8ac0e8', .7); g.lineWidth = 2.5; const x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 18, y - 6, x + 36, y); g.stroke(); }
  return tx(c, [6, 6]); }
function linenTex() { const [c, g] = cv(256, 256); g.fillStyle = D('#efe2c4'); g.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 64) { g.fillStyle = D('#d8c49a'); g.fillRect(x, 0, 6, 256); g.fillStyle = D('#c8583a'); g.fillRect(x + 20, 0, 4, 256); } return tx(c); }
function labWallTex() { const [c, g] = cv(512, 512); g.fillStyle = D('#c8d8e8'); g.fillRect(0, 0, 512, 512); g.strokeStyle = D('#9ab0c8'); g.lineWidth = 3; for (let x = 0; x <= 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } g.fillStyle = D('#7a9ac0'); g.fillRect(0, 380, 512, 10); return tx(c); }
function plasterTex() { const [c, g] = cv(512, 512), R = rng(6); g.fillStyle = D('#d8c8a8'); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 200; i++) { g.globalAlpha = .1; g.fillStyle = D(shade('#d8c8a8', .8 + R() * .3)); g.beginPath(); g.ellipse(R() * 512, R() * 512, 10 + R() * 40, 6 + R() * 20, 0, 0, 6.29); g.fill(); } g.globalAlpha = 1;
  for (let k = 0; k < 14; k++) { const x = 40 + (k % 5) * 100 + R() * 20, y = 60 + Math.floor(k / 5) * 150 + R() * 20; g.strokeStyle = D('#8a6a5a'); g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 30, 20, 0, 0, 6.29); g.stroke(); glyph(g, 'eye', x - 16, y - 16, 32, D('#8a6a5a')); }
  return tx(c); }

// ------------------------------------------------------------------ props (shared)
export function throne(g, x, y, z, s = 1) {
  const gold = flat('#e8b840'), lap = flat('#2e56b0');
  const t = new THREE.Group(); t.position.set(x, y, z); t.scale.setScalar(s); g.add(t);
  box(.9, .12, .7, gold, 0, .5, 0, t); box(.9, 1.1, .1, gold, 0, 1.05, -.32, t); box(.7, .8, .03, lap, 0, 1.05, -.26, t);
  for (const sx of [-1, 1]) { box(.08, .4, .6, gold, sx * .45, .72, 0, t); for (const sz of [-1, 1]) box(.08, .5, .08, gold, sx * .38, .25, sz * .28, t); }
  { const sun = cyl(.16, .16, .03, emis(2.2, 1.4, .5), 0, 1.4, -.25, t); sun.rotation.x = Math.PI / 2; sun.userData.noShadow = true; }
  return t;
}
function lionBed(g, x, y, z, len = 1.9, rotY = 0) {
  const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = rotY; g.add(b);
  const gold = flat('#e0b048'), cloth = flat('#f4ead0');
  box(len, .08, .8, gold, 0, .55, 0, b); box(len - .1, .1, .72, cloth, 0, .63, 0, b);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.08, .55, .08, gold, sx * (len / 2 - .1), .27, sz * .32, b);
  box(.08, .5, .8, gold, len / 2, .85, 0, b); box(.06, .3, .3, gold, len / 2 + .06, 1.15, .22, b);
  return b;
}
export function brazier(g, x, y, z, { light = 4, color = '#ffb060', cast = false } = {}) {
  const b = new THREE.Group(); b.position.set(x, y, z); g.add(b);
  cyl(.05, .07, 1.0, flat('#7a5a3a'), 0, .5, 0, b, 10); cyl(.28, .14, .18, flat('#b88a3a'), 0, 1.06, 0, b, 16);
  const fl = new THREE.Mesh(new THREE.ConeGeometry(.16, .42, 10), emis(3.3, 1.9, .5)); fl.position.set(0, 1.32, 0); fl.userData.noShadow = true; b.add(fl);
  const L = pointKey(color, light, [0, 1.55, 0], { cast, far: 18 }); L.decay = 1.2; b.add(L);
  b.flame = fl; b.light = L; b.base = light;
  b.glow = glow(g, [x, y + 1.36, z], '#ffb060', .5, .7);
  return b;
}
function palm(g, x, y, z, h = 5, seed = 1) {
  const p = new THREE.Group(); p.position.set(x, y, z); g.add(p); const R = rng(seed);
  const tr = cyl(.1, .16, h, flat('#8a6a4a'), 0, h / 2, 0, p, 8); tr.rotation.z = (R() - .5) * .12;
  const leafM = flat('#4a8a3a', { side: THREE.DoubleSide });
  for (let k = 0; k < 8; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .42), leafM); l.position.set(0, h, 0); l.rotation.set(0, k * Math.PI / 4, -.35 - R() * .2); l.geometry.translate(1.05, 0, 0); p.add(l); }
  return p;
}
function pyramid(g, x, y, z, base, hgt, { cap = true, door = false } = {}) {
  const geo = new THREE.ConeGeometry(base / Math.SQRT2, hgt, 4, 1); geo.rotateY(Math.PI / 4);
  const p = new THREE.Mesh(geo, flat('#f0e2c0')); p.position.set(x, y + hgt / 2, z); g.add(p);
  if (cap) { const c = new THREE.Mesh(new THREE.ConeGeometry(base / Math.SQRT2 * .08, hgt * .08, 4), emis(2.4, 1.8, .7)); c.geometry.rotateY(Math.PI / 4); c.position.set(x, y + hgt * .96, z); c.userData.noShadow = true; g.add(c); }
  if (door) { const d = plane(1.3, 1.7, new THREE.MeshBasicMaterial({ color: '#1a1430' }), x, y + 1.6, z + base / 2 - (1.6 / hgt) * base / 2 + .06, g); d.rotation.x = -Math.atan2(base / 2, hgt); }
  return p;
}
function jar(g, x, y, z, head) {
  const j = new THREE.Group(); j.position.set(x, y, z); g.add(j);
  const body = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.09, .01], [.12, .12], [.11, .26], [.08, .3]].map(p => new THREE.Vector2(...p)), 18), flat('#e8dcc0')); j.add(body);
  const lid = new THREE.Group(); lid.position.y = .3; j.add(lid); j.lid = lid;
  const hc = card(.22, .22, 128, (g2, w, h) => {
    g2.lineWidth = 4; g2.strokeStyle = D('#3a2a3a');
    const col = { man: '#f4f0e8', baboon: '#c8a070', jackal: '#3a3050', falcon: '#5a7aa8' }[head];
    g2.fillStyle = D(col); g2.beginPath(); g2.ellipse(w / 2, h * .55, w * .3, h * .3, 0, 0, 6.29); g2.fill(); g2.stroke();
    if (head === 'jackal') { g2.beginPath(); g2.moveTo(w * .32, h * .35); g2.lineTo(w * .36, h * .05); g2.lineTo(w * .46, h * .3); g2.moveTo(w * .54, h * .3); g2.lineTo(w * .64, h * .05); g2.lineTo(w * .68, h * .35); g2.fill(); g2.stroke(); }
    if (head === 'falcon') { g2.fillStyle = D('#efc24a'); g2.beginPath(); g2.moveTo(w * .7, h * .5); g2.lineTo(w * .86, h * .6); g2.lineTo(w * .7, h * .66); g2.fill(); g2.stroke(); }
    g2.fillStyle = D('#3a2a3a'); g2.beginPath(); g2.arc(w * .42, h * .5, 5, 0, 6.29); g2.arc(w * .58, h * .5, 5, 0, 6.29); g2.fill();
  }, { lit: true, layer: 0 });
  hc.position.y = .1; lid.add(hc);
  return j;
}

// ------------------------------------------------------------------ PALACE (x 0): throne hall, day / dawn / night
export function buildPalace(scene) {
  const X0 = X.pal, g = new THREE.Group(); g.position.x = X0; scene.add(g); const P = { g };
  plane(18, 16, painted(floorTiles({ rep: [9, 8] })), 0, 0, 0, g, { rx: -Math.PI / 2 });
  plane(4.4, 7, painted(floorTiles({ a: '#c8583a', b: '#b84a30', line: '#7a2a20', rep: [2, 3.5] })), 0, .005, -1, g, { rx: -Math.PI / 2 });
  plane(18, 7.5, painted(muralTex(18, 7.5, 'court', { seed: 4 })), 0, 3.75, -8, g);
  const left = plane(16, 7.5, painted(muralTex(16, 7.5, 'court', { seed: 7 })), -9, 3.75, 0, g, { ry: Math.PI / 2 });
  plane(16, 7.5, painted(muralTex(16, 7.5, 'court', { seed: 9 })), 9, 3.75, 0, g, { ry: -Math.PI / 2 });
  plane(18, 7.5, painted(muralTex(18, 7.5, 'court', { seed: 12 })), 0, 3.75, 8, g, { ry: Math.PI });
  plane(18, 16, painted(starCeil([6, 5])), 0, 7.5, 0, g, { rx: Math.PI / 2 });
  void left;
  // the winged sun panel behind the throne, proud of the wall
  P.sun = plane(7, 3.4, painted(muralTex(7, 3.4, 'sun', { seed: 5 })), 0, 4.1, -7.9, g);
  box(7.3, .12, .12, flat('#e8b840'), 0, 5.86, -7.88, g); box(7.3, .12, .12, flat('#e8b840'), 0, 2.36, -7.88, g);
  // the couple relief (Tutankhamun and his queen), a gold panel on the left wall
  P.couple = plane(3.2, 2.2, painted(muralTex(3.2, 2.2, 'couple', { ground: '#f0d890', seed: 15 })), -8.92, 2.6, -3.5, g, { ry: Math.PI / 2 });
  // columns: shaft, lotus capital, abacus
  const colM = painted(columnTex(2)), capM = painted(capitalTex());
  for (const cx of [-5.2, -2.8, 2.8, 5.2]) for (const cz of [-4.6, -1.2, 2.2, 5.6]) {
    cyl(.42, .46, 6.2, colM, cx, 3.1, cz, g, 24); const cp = cyl(.72, .44, .9, capM, cx, 6.65, cz, g, 24); void cp; box(1.2, .25, 1.2, flat('#d8bc88'), cx, 7.22, cz, g);
    box(1.1, .15, 1.1, flat('#d8bc88'), cx, .075, cz, g);
  }
  // the dais and the throne
  box(5, .2, 2.8, flat('#d8bc88'), 0, .1, -6.4, g); box(4.4, .2, 2.4, flat('#e8d0a0'), 0, .3, -6.5, g); box(3.8, .2, 2.0, flat('#d8bc88'), 0, .5, -6.6, g);
  P.throne = throne(g, 0, .6, -6.7, 1.15);
  P.braz = [brazier(g, -2.6, 0, -5.6, { light: 3.2, cast: true }), brazier(g, 2.6, 0, -5.6, { light: 3.2 }), brazier(g, -6.8, 0, 3, { light: 2.2 }), brazier(g, 6.8, 0, 3, { light: 2.2 })];
  // a bier for the dead father (left side) and the king's bed (right side)
  P.bier = lionBed(g, -6.2, 0, -2.5, 2.0, 0);
  P.bed = lionBed(g, 6.3, 0, -3.0, 2.0, Math.PI);
  { const can = new THREE.Group(); can.position.set(6.3, 0, -3); g.add(can); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(.04, .04, 2.6, flat('#e0b048'), sx * 1.0, 1.3, sz * .45, can, 8);
    const cl = plane(2.2, 1.0, flat('#f4ead0', { side: THREE.DoubleSide, transparent: true, opacity: .85 }), 0, 2.62, 0, can, { rx: -Math.PI / 2 }); cl.userData.noShadow = true; }
  // the table of the magicians (night): a low table, candles, the small wax king
  P.magic = new THREE.Group(); P.magic.position.set(-5.8, 0, 4.2); g.add(P.magic);
  box(1.4, .08, .8, flat('#8a6a4a'), 0, .62, 0, P.magic); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.06, .6, .06, flat('#6a4a3a'), sx * .6, .3, sz * .32, P.magic);
  P.candles = []; for (const [cx, cz] of [[-.5, -.2], [.5, -.25], [-.3, .25], [.45, .22]]) { cyl(.03, .03, .2, flat('#f4ead0'), cx, .76, cz, P.magic, 8); const f = new THREE.Mesh(new THREE.ConeGeometry(.025, .07, 8), emis(3.4, 2.2, .8)); f.position.set(cx, .9, cz); f.userData.noShadow = true; P.magic.add(f); P.candles.push(f); }
  P.candleL = pointKey('#ffb070', 0, [-5.8, 1.3, 4.2], { far: 10 }); g.add(P.candleL);
  P.wax = card(.24, .34, 160, (g2, w, h) => { g2.fillStyle = D('#e8d8a0'); g2.strokeStyle = D('#8a6a3a'); g2.lineWidth = 4;
    g2.beginPath(); g2.ellipse(w / 2, h * .22, w * .26, h * .16, 0, 0, 6.29); g2.fill(); g2.stroke(); g2.beginPath(); g2.roundRect(w * .3, h * .36, w * .4, h * .5, 8); g2.fill(); g2.stroke();
    g2.fillStyle = D('#5a4a3a'); g2.beginPath(); g2.arc(w * .42, h * .22, 3, 0, 6.29); g2.arc(w * .58, h * .22, 3, 0, 6.29); g2.fill();
    g2.strokeStyle = D('#3a2a5a'); g2.lineWidth = 3; for (let k = 0; k < 3; k++) { g2.beginPath(); g2.moveTo(w * .2, h * (.45 + k * .12)); g2.lineTo(w * .8, h * (.5 + k * .12)); g2.stroke(); }
  }, { lit: true, layer: 1 }); P.wax.position.set(0, .83, 0); P.magic.add(P.wax);
  // light: the sun through high windows (left wall), a cool sky fill; the moon at night
  P.sunL = keySpot('#ffd9a0', 2.4, [X0 - 16, 14, 2], [X0, 0, -3], .55, { far: 50 }); scene.add(P.sunL); scene.add(P.sunL.target);
  P.moon = keySpot('#7a90ff', 0, [X0 - 14, 12, 6], [X0, 0, -2], .6, { far: 50 }); scene.add(P.moon); scene.add(P.moon.target);
  P.hemi = new THREE.HemisphereLight('#9ab0ff', '#7a5a4a', .9); P.hemi.position.set(X0, 8, 0); scene.add(P.hemi);
  P.lights = [P.sunL, P.moon, P.hemi];
  shadows(g); return P;
}

// ------------------------------------------------------------------ TEMPLE (x 200): sanctuary at dawn; the Ma'at wall, the Kadesh relief, the altar, the sun in the door
export function buildTemple(scene) {
  const X0 = X.tem, g = new THREE.Group(); g.position.x = X0; scene.add(g); const P = { g };
  plane(14, 16, painted(floorTiles({ a: '#dcc49a', b: '#ceb486', rep: [7, 8] })), 0, 0, 0, g, { rx: -Math.PI / 2 });
  const wallM = painted(stoneTex({ base: '#e2c898', bw: 160, bh: 80, rep: [1 / 2, 1 / 1] }));
  const back = holedWall(14, 8, [-1.3, 0, 1.3, 4.2], wallM); back.position.set(0, 0, -7); g.add(back);
  box(3.4, .5, .6, flat('#d8bc88'), 0, 4.45, -6.9, g); for (const sx of [-1, 1]) box(.5, 4.2, .6, flat('#d8bc88'), sx * 1.55, 2.1, -6.9, g);
  P.maat = plane(9, 6, painted(muralTex(9, 6, 'maat', { seed: 21 })), 6.95, 3.4, -1.5, g, { ry: -Math.PI / 2 });
  P.relief = plane(12, 6.2, painted(muralTex(12, 6.2, 'battle', { seed: 22, ground: '#e8d2a4' })), -6.95, 3.5, -.5, g, { ry: Math.PI / 2 });
  plane(14, 8, painted(muralTex(14, 8, 'court', { seed: 23 })), 0, 4, 8, g, { ry: Math.PI });
  plane(14, 16, painted(starCeil([5, 6])), 0, 8, 0, g, { rx: Math.PI / 2 });
  for (const cx of [-4.2, 4.2]) for (const cz of [-3.5, 1, 5]) { cyl(.5, .55, 7.2, painted(columnTex(cx + cz)), cx, 3.6, cz, g, 24); cyl(.8, .52, .8, painted(capitalTex()), cx, 7.6, cz, g, 24); }
  // altar with offerings, a basin, the statue of Ra (a falcon-headed god card)
  box(1.8, 1.0, 1.0, painted(stoneTex({ base: '#e8d4a8', bw: 64, bh: 32 })), 0, .5, -4.6, g); box(2.0, .1, 1.2, flat('#d8bc88'), 0, 1.05, -4.6, g);
  P.offer = new THREE.Group(); P.offer.position.set(0, 1.1, -4.6); g.add(P.offer);
  for (const [x, c2] of [[-.5, '#d8a050'], [-.2, '#c87a3a'], [.15, '#e8c070']]) { const l = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), flat(c2)); l.scale.set(1, .6, .8); l.position.set(x, .08, 0); P.offer.add(l); }
  for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), flat(['#e84a6a', '#f4ead0', '#3aa8d0'][k % 3])); f.position.set(.4 + (k % 3) * .1, .1 + Math.floor(k / 3) * .1, .05 * k - .1); P.offer.add(f); }
  P.basin = new THREE.Group(); P.basin.position.set(-2.4, 0, -3.2); g.add(P.basin);
  cyl(.18, .22, .8, flat('#d8bc88'), 0, .4, 0, P.basin, 14); cyl(.5, .3, .22, flat('#c8a878'), 0, .9, 0, P.basin, 20); { const w = cyl(.46, .46, .02, flat('#5aa8d8'), 0, .98, 0, P.basin, 20); w.userData.noShadow = true; }
  P.ra = card(1.7, 3.2, 512, (g2, w, h) => {
    const s = h; g2.lineWidth = 7; g2.strokeStyle = D('#3a2a3a'); g2.lineJoin = 'round';
    g2.fillStyle = D(PAL.gold); g2.beginPath(); g2.roundRect(w * .3, h * .9, w * .4, h * .1, 8); g2.fill(); g2.stroke();
    g2.fillStyle = D('#f4ead0'); g2.beginPath(); g2.moveTo(w * .36, h * .36); g2.lineTo(w * .64, h * .36); g2.lineTo(w * .66, h * .9); g2.lineTo(w * .34, h * .9); g2.closePath(); g2.fill(); g2.stroke();
    g2.fillStyle = D('#2e56b0'); g2.fillRect(w * .34, h * .58, w * .32, h * .05);
    g2.fillStyle = D('#4a6aa8'); g2.beginPath(); g2.ellipse(w * .5, h * .27, w * .17, h * .08, 0, 0, 6.29); g2.fill(); g2.stroke();
    g2.fillStyle = D(PAL.gold); g2.beginPath(); g2.moveTo(w * .64, h * .26); g2.lineTo(w * .8, h * .29); g2.lineTo(w * .64, h * .31); g2.fill(); g2.stroke();
    g2.fillStyle = '#fff'; g2.beginPath(); g2.ellipse(w * .56, h * .25, w * .05, h * .018, 0, 0, 6.29); g2.fill(); g2.fillStyle = D('#3a2a3a'); g2.beginPath(); g2.arc(w * .57, h * .25, w * .02, 0, 6.29); g2.fill();
    g2.fillStyle = D('#e8402a'); g2.beginPath(); g2.arc(w * .5, h * .1, w * .15, 0, 6.29); g2.fill(); g2.stroke();
    g2.strokeStyle = D(PAL.gold); g2.lineWidth = 6; g2.beginPath(); g2.moveTo(w * .36, h * .45); g2.lineTo(w * .18, h * .55); g2.moveTo(w * .18, h * .4); g2.lineTo(w * .18, h * .9); g2.stroke(); void s;
  }, { lit: true, layer: 0 });
  P.ra.position.set(2.6, 1.6, -5.6); P.ra.rotation.y = -.35; g.add(P.ra);
  P.braz = [brazier(g, -2.0, 0, -5.4, { light: 2.6 }), brazier(g, 2.0, 0, -5.4, { light: 2.6 })];
  // outside the door: a dawn sky and the sun on the horizon
  P.sky = skyDome(60, [[0, '#2a3a8a'], [.55, '#e8906a'], [.75, '#ffd8a0'], [1, '#e8b07a']]); P.sky.position.set(0, -2, -20); g.add(P.sky);
  plane(60, 30, painted(sandTex({ rep: [12, 6] })), 0, -.02, -22, g, { rx: -Math.PI / 2 });
  P.sunDisc = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40), emis(3.4, 2.4, 1.2)); P.sunDisc.position.set(0, 1.2, -30); P.sunDisc.userData.noShadow = true; g.add(P.sunDisc);
  P.sunGlow = glow(g, [0, 1.2, -29.8], '#ffb070', 5, 1.0);
  P.sunL = keySpot('#ffc890', 3.2, [X0, 3.0, -26], [X0, 0, -2], .3, { far: 60 }); scene.add(P.sunL); scene.add(P.sunL.target);
  P.hemi = new THREE.HemisphereLight('#8aa0ff', '#6a4a3a', .75); scene.add(P.hemi);
  P.lights = [P.sunL, P.hemi];
  shadows(g); P.sky.castShadow = P.sky.receiveShadow = false;
  return P;
}

// ------------------------------------------------------------------ VALLEY (x 400): the Valley of the Kings, the tomb door, workers; pyramids beyond the valley mouth
export function buildValley(scene) {
  const X0 = X.val, g = new THREE.Group(); g.position.x = X0; scene.add(g); const P = { g };
  P.sky = skyDome(78, [[0, '#4a7ad8'], [.7, '#9ac0f0'], [1, '#f0d8a8']], { haze: '#f0d8b0' }); g.add(P.sky);
  P.skyN = skyDome(77, [[0, '#0e1240'], [.75, '#2a3478'], [1, '#4a4a8a']], { stars: 260 }); P.skyN.visible = false; g.add(P.skyN);
  plane(160, 160, painted(sandTex({ rep: [40, 40] })), 0, 0, -20, g, { rx: -Math.PI / 2 });
  // the cliffs: two walls of stepped rock forming a valley that opens toward -z (the pyramids far away)
  const rockM = painted(rockTex({ rep: [3, 2] })), R = rng(5);
  for (const sx of [-1, 1]) for (let k = 0; k < 9; k++) {
    const zz = 6 - k * 4.2, hgt = 7 + R() * 5, wd = 4 + R() * 3;
    box(wd, hgt, 4.6, rockM, sx * (6 + wd / 2 + R() * 1.5 + k * .45), hgt / 2, zz, g);
    box(wd * .7, hgt * .4, 3.6, rockM, sx * (6 + wd * .6 + k * .45), hgt + hgt * .2 - .2, zz + R(), g);
  }
  box(30, 14, 6, rockM, 0, 7, 12, g);                                  // the back of the valley behind the camera
  // the tomb door, cut into the left cliff face: a frame, a dark stairwell
  P.door = new THREE.Group(); P.door.position.set(-6.2, 0, -3); g.add(P.door);
  box(.4, 3.2, .6, flat('#d8b880'), -1.2, 1.6, 0, P.door); box(.4, 3.2, .6, flat('#d8b880'), 1.2, 1.6, 0, P.door); box(2.8, .5, .6, flat('#d8b880'), 0, 3.4, 0, P.door);
  { const d = plane(2.0, 3.2, new THREE.MeshBasicMaterial({ color: '#160f28' }), 0, 1.6, .02, P.door); d.userData.noShadow = true; }
  P.door.rotation.y = Math.PI / 2;
  // stair steps going down in front of the door, rubble heaps, baskets, a ramp of planks
  for (let k = 0; k < 4; k++) box(1.8, .12, .5, flat('#d0b07a'), -5.6 + k * .5, .06 + k * .0, -3, g);
  P.rubble = []; for (const [x, z, s] of [[-3.6, -6.2, 1.4], [-2.6, .6, 1.0], [3.2, -2, 1.2]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), flat('#d8b47a')); m.scale.set(1, .5, 1); m.position.set(x, 0, z); g.add(m); P.rubble.push(m); }
  for (const [x, z] of [[-4.2, -1.2], [-3.8, -4.4], [2.2, -3.6]]) cyl(.26, .2, .26, flat('#c89a5a'), x, .13, z, g, 14);
  // the workers: three crowd cards
  P.workers = [crowdCard(5, 1.5, { n: 6, rows: 1, pose: 'dig', palette: ['#f3ecd8', '#e8dcc0'], hats: ['cap', null], seed: 4, dir: -1 }),
               crowdCard(4, 1.5, { n: 5, rows: 1, pose: 'carry', palette: ['#f3ecd8', '#e8d8b0'], hats: ['cap', null], seed: 6, dir: 1 })];
  P.workers[0].position.set(-3.4, .75, -4.6); P.workers[0].rotation.y = .9; g.add(P.workers[0]);
  P.workers[1].position.set(-1.2, .75, -.4); P.workers[1].rotation.y = .4; g.add(P.workers[1]);
  // the pyramids far beyond the valley mouth, and one near pyramid for the robbers' night
  P.pyr = [pyramid(g, -18, 0, -95, 40, 26), pyramid(g, 14, 0, -110, 34, 22), pyramid(g, 40, 0, -100, 22, 14)];
  P.near = new THREE.Group(); P.near.position.set(28, 0, -40); g.add(P.near);
  pyramid(P.near, 0, 0, 0, 26, 17, { door: true });
  P.robbers = crowdCard(3, 1.4, { n: 3, rows: 1, pose: 'carry', palette: ['#5a4a3a', '#4a3a3a'], hats: ['hood'], seed: 8 });
  P.robbers.position.set(0, .7, 12.4); P.near.add(P.robbers);
  P.torch = pointKey('#ffa050', 0, [28.8, 1.6, -27.4], { far: 14 }); g.add(P.torch);
  P.torchFl = new THREE.Mesh(new THREE.ConeGeometry(.12, .3, 8), emis(3.4, 1.9, .5)); P.torchFl.position.set(28.8, 1.6, -27.4); P.torchFl.userData.noShadow = true; g.add(P.torchFl);
  P.gold = []; for (let k = 0; k < 14; k++) { const c2 = cyl(.07, .07, .02, emis(1.6, 1.1, .3), 26.6 + (k % 5) * .35, .02, -27.2 + Math.floor(k / 5) * .3, g, 10); c2.userData.noShadow = true; P.gold.push(c2); }
  // the procession (embalm section's end): a coffin on poles
  P.coffin = new THREE.Group(); P.coffin.position.set(-2.4, 0, -3); g.add(P.coffin);
  box(2.0, .5, .7, flat('#e8b840'), 0, 1.3, 0, P.coffin); box(1.8, .1, .6, flat('#2e56b0'), 0, 1.58, 0, P.coffin);
  for (const sz of [-1, 1]) box(3.0, .06, .06, flat('#7a5a3a'), 0, 1.06, sz * .32, P.coffin);
  P.bearers = crowdCard(3.2, 1.5, { n: 4, rows: 1, pose: 'carry', palette: ['#f3ecd8'], hats: [null, 'wig'], seed: 9 }); P.bearers.position.set(0, .75, .05); P.coffin.add(P.bearers);
  P.sunL = keySpot('#ffe0b0', 3.0, [X0 + 30, 40, 20], [X0, 0, -6], .5, { far: 120, size: 2048 }); scene.add(P.sunL); scene.add(P.sunL.target);
  P.moon = keySpot('#8090ff', 0, [X0 - 20, 30, 10], [X0 + 20, 0, -30], .7, { far: 120 }); scene.add(P.moon); scene.add(P.moon.target);
  P.hemi = new THREE.HemisphereLight('#a8c0ff', '#b08a5a', .9); scene.add(P.hemi);
  P.lights = [P.sunL, P.moon, P.hemi, P.torch];
  shadows(g); for (const s of [P.sky, P.skyN]) s.castShadow = s.receiveShadow = false;
  return P;
}

// ------------------------------------------------------------------ NILE (x 600): fields, the river (rising / low), the king's kiosk, columns that rise, a gold heap
export function buildNile(scene) {
  const X0 = X.nil, g = new THREE.Group(); g.position.x = X0; scene.add(g); const P = { g };
  P.sky = skyDome(70, [[0, '#4a86e0'], [.75, '#a8d0f8'], [1, '#f4e0b0']], { haze: '#f0e0c0' }); g.add(P.sky);
  P.skyR = skyDome(69, [[0, '#3a0e1e'], [.6, '#a82a2a'], [1, '#f0702a']]); P.skyR.visible = false; g.add(P.skyR);
  P.fieldG = plane(80, 30, painted(fieldTex(false)), 0, 0, 12, g, { rx: -Math.PI / 2 }); P.fieldG.material.map.repeat.set(5, 2);
  P.fieldD = plane(80, 30, painted(fieldTex(true)), 0, .004, 12, g, { rx: -Math.PI / 2 }); P.fieldD.material.map.repeat.set(5, 2); P.fieldD.material.transparent = true; P.fieldD.material.opacity = 0;
  plane(80, 40, painted(sandTex({ rep: [16, 8] })), 0, 0, -38, g, { rx: -Math.PI / 2 });
  // the river channel (z -3 .. -18), its bed (cracked mud), the water plane that rises and falls
  P.bed = plane(80, 15, painted(fieldTex(true)), 0, -.8, -10.5, g, { rx: -Math.PI / 2 }); P.bed.material.map.repeat.set(6, 1.5);
  for (const sz of [-1, 1]) { const bk = box(80, .8, .6, flat('#7a5a3a'), 0, -.4, sz > 0 ? -2.8 : -18.2, g); void bk; }
  P.water = plane(80, 50, painted(waterTex(), { transparent: true, opacity: .92 }), 0, -.3, -4, g, { rx: -Math.PI / 2 }); P.water.userData.noShadow = true;
  // palms, far bank, a temple on the far bank, pyramids on the horizon
  for (const [x, z, h] of [[-12, 3, 5.5], [-9, 5, 4.6], [10, 4, 5.2], [13, 2, 6], [-16, -22, 6], [-4, -24, 5], [7, -21, 5.5], [18, -23, 6]]) palm(g, x, 0, z, h, x + z);
  pyramid(g, -24, 0, -60, 26, 17); pyramid(g, 6, 0, -66, 22, 14);
  { const tp = new THREE.Group(); tp.position.set(16, 0, -28); g.add(tp); box(8, 5, 1.4, painted(stoneTex({ base: '#e8d0a0', bw: 96, bh: 48 })), 0, 2.5, 0, tp); for (const sx of [-1, 1]) { const py = box(2.6, 7, 2, flat('#e2c898'), sx * 3.2, 3.5, .4, tp); py.scale.x = 1; } }
  // the king's kiosk on the near bank: a raised platform, four columns, a roof
  P.kiosk = new THREE.Group(); P.kiosk.position.set(4.5, 0, 1.6); g.add(P.kiosk);
  box(3.4, .9, 3.0, painted(stoneTex({ base: '#e8d4a8', bw: 64, bh: 32 })), 0, .45, 0, P.kiosk);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(.12, .14, 2.8, painted(columnTex(sx + sz)), sx * 1.4, 2.3, sz * 1.2, P.kiosk, 16);
  box(3.6, .2, 3.2, flat('#3aa8a0'), 0, 3.8, 0, P.kiosk); box(3.7, .12, 3.3, flat(PAL.gold), 0, 3.66, 0, P.kiosk);
  // columns of a new temple that rise out of the ground; the gold heap on an altar
  P.newCols = []; for (let k = 0; k < 4; k++) { const c2 = cyl(.55, .6, 6, painted(columnTex(10 + k)), -9 + k * 2.2, 3, -.5, g, 20); c2.geometry.translate(0, 3, 0); c2.position.y = 0; P.newCols.push(c2); }
  P.altar = box(1.2, .8, .9, painted(stoneTex({ base: '#e8d4a8', bw: 64, bh: 32 })), 1.8, .4, 3.6, g);
  P.heap = new THREE.Mesh(new THREE.ConeGeometry(.55, .6, 20), new THREE.MeshLambertMaterial({ color: '#f0c040', emissive: '#6a4a10' })); P.heap.position.set(1.8, .8, 3.6); P.heap.geometry.translate(0, .3, 0); g.add(P.heap);
  // the crowd in front of the kiosk: two cards that swap their pose (work, sad, angry, cheer)
  P.crowd = crowdCard(7, 1.6, { n: 8, rows: 2, pose: 'stand', palette: ['#f3ecd8', '#e8d8b0', '#d8e4d0'], hats: [null, 'cap', 'wig'], seed: 12, dir: 1 });
  P.crowd.position.set(-1.2, .8, 6.2); P.crowd.rotation.y = .15; g.add(P.crowd);
  P.crowd2 = crowdCard(6, 1.5, { n: 7, rows: 2, pose: 'stand', palette: ['#f3ecd8', '#e0c8a0'], hats: [null, 'cap'], seed: 14, dir: 1 });
  P.crowd2.position.set(-5.6, .75, 5.0); P.crowd2.rotation.y = .45; g.add(P.crowd2);
  P.sunL = keySpot('#fff0c8', 3.0, [X0 - 30, 36, 24], [X0, 0, 0], .5, { far: 120 }); scene.add(P.sunL); scene.add(P.sunL.target);
  P.hemi = new THREE.HemisphereLight('#a8c8ff', '#9a8a5a', 1.0); scene.add(P.hemi);
  P.lights = [P.sunL, P.hemi];
  shadows(g); for (const s of [P.sky, P.skyR, P.water]) s.castShadow = s.receiveShadow = false;
  return P;
}

// ------------------------------------------------------------------ BATTLE (x 800): desert at sunset, the chariot, two horses, the enemy army, arrows, dust
export function horseCard(pose = 0) {
  return card(2.2, 1.7, 700, (g2, w, h, k = 0) => {
    const ink = D('#2a1a2c'), body = D('#f0e6d4'); g2.lineWidth = 7; g2.strokeStyle = ink; g2.lineJoin = 'round'; g2.lineCap = 'round';
    const leg = (x, ph) => { const a = Math.sin(k * 6.28 + ph) * .5; g2.beginPath(); g2.moveTo(x, h * .55); g2.lineTo(x + Math.sin(a) * h * .2, h * .78); g2.lineTo(x + Math.sin(a * 1.5) * h * .24, h * .97); g2.stroke(); };
    leg(w * .3, 0); leg(w * .36, 3.1); leg(w * .62, 1.6); leg(w * .68, 4.7);
    g2.fillStyle = body; g2.beginPath(); g2.ellipse(w * .5, h * .5, w * .25, h * .14, 0, 0, 6.29); g2.fill(); g2.stroke();
    g2.beginPath(); g2.moveTo(w * .68, h * .44); g2.quadraticCurveTo(w * .76, h * .2, w * .82, h * .16); g2.lineTo(w * .96, h * .3); g2.lineTo(w * .9, h * .36); g2.lineTo(w * .78, h * .3); g2.lineTo(w * .74, h * .52); g2.closePath(); g2.fill(); g2.stroke();
    g2.fillStyle = D('#c8402a'); g2.beginPath(); g2.moveTo(w * .78, h * .14); g2.lineTo(w * .74, h * .02); g2.lineTo(w * .84, h * .12); g2.fill(); g2.stroke();   // plume
    g2.fillStyle = ink; g2.beginPath(); g2.arc(w * .86, h * .22, 6, 0, 6.29); g2.fill();
    g2.strokeStyle = D('#5a3a4a'); g2.beginPath(); g2.moveTo(w * .26, h * .44); g2.quadraticCurveTo(w * .14, h * .5, w * .16, h * .7); g2.stroke();   // tail
    g2.fillStyle = D('#2e56b0'); g2.fillRect(w * .4, h * .38, w * .2, h * .06);
  });
}
export function buildBattle(scene) {
  const X0 = X.bat, g = new THREE.Group(); g.position.x = X0; scene.add(g); const P = { g };
  P.sky = skyDome(78, [[0, '#3a3a8a'], [.5, '#c86a6a'], [.8, '#f8a860'], [1, '#ffd890']]); g.add(P.sky);
  plane(200, 200, painted(sandTex({ base: '#e0b070', rep: [50, 50] })), 0, 0, 0, g, { rx: -Math.PI / 2 });
  for (const [x, z, r] of [[-30, -40, 12], [10, -50, 16], [40, -35, 10], [-50, 10, 14], [45, 20, 12]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), flat('#e8b878')); d.scale.y = .25; d.position.set(x, 0, z); g.add(d); }
  P.sunDisc = new THREE.Mesh(new THREE.CircleGeometry(4, 40), emis(3.4, 2.2, 1.0)); P.sunDisc.position.set(-40, 6, -60); P.sunDisc.lookAt(new THREE.Vector3(0, 2, 0)); P.sunDisc.userData.noShadow = true; g.add(P.sunDisc);
  // the chariot: a group that drives along x
  P.char = new THREE.Group(); g.add(P.char);
  const red = flat('#c8402a'), gold = flat('#e8b840');
  box(1.1, .08, .8, gold, 0, .72, 0, P.char); box(.06, .6, .8, red, .55, 1.0, 0, P.char); for (const sz of [-1, 1]) box(1.1, .5, .05, red, 0, .98, sz * .4, P.char);
  P.wheels = []; for (const sz of [-1, 1]) { const wg = new THREE.Group(); wg.position.set(-.1, .55, sz * .5); P.char.add(wg); const t = new THREE.Mesh(new THREE.TorusGeometry(.5, .04, 8, 28), gold); wg.add(t);
    for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1, 6), gold); s.rotation.z = k * Math.PI / 6; wg.add(s); } P.wheels.push(wg); }
  box(2.4, .06, .06, flat('#7a5a3a'), 1.6, .8, 0, P.char);
  P.horses = [horseCard(), horseCard()]; for (const [i, h] of P.horses.entries()) { h.position.set(2.5, .85, i ? -.45 : .45); P.char.add(h); }
  // the bow (3D), held by an Arm3D in story.js
  P.bow = new THREE.Group(); scene.add(P.bow);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(.55, .025, 6, 24, Math.PI * .9), flat('#8a5a2a')); arc.rotation.z = Math.PI / 2 - Math.PI * .45; P.bow.add(arc);
  const str = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1.08, 4), flat('#f4ead0')); str.position.x = -.08; P.bow.add(str); P.bowArc = arc;
  // the enemy army (two cards, closing in), arrows, dust
  P.army = [crowdCard(9, 1.8, { n: 10, rows: 2, pose: 'march', palette: ['#8a7a6a', '#a8987a', '#6a7a8a'], hats: ['helmet'], seed: 31, dir: -1, spear: true }),
            crowdCard(9, 1.8, { n: 10, rows: 2, pose: 'march', palette: ['#8a7a6a', '#7a6a5a', '#6a7a8a'], hats: ['helmet'], seed: 33, dir: 1, spear: true })];
  for (const a of P.army) g.add(a);
  P.arrows = []; for (let k = 0; k < 16; k++) { const a = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .8, 5), flat('#5a3a2a')); a.rotation.z = Math.PI / 2; a.userData.noShadow = true; g.add(a); P.arrows.push(a); }
  P.sunL = keySpot('#ffb880', 3.2, [X0 - 40, 10, -55], [X0, 0, 0], .45, { far: 140 }); scene.add(P.sunL); scene.add(P.sunL.target);
  P.hemi = new THREE.HemisphereLight('#8a90ff', '#c08a5a', .95); scene.add(P.hemi);
  P.lights = [P.sunL, P.hemi];
  shadows(g); P.sky.castShadow = P.sky.receiveShadow = false;
  return P;
}

// ------------------------------------------------------------------ LAB (x 1000): 2012, a CT scanner, the mummy, the scan on a monitor; a museum desk with the papyrus
export function mummyCard(len = 1.8, { mask = false, open = 0 } = {}) {
  return card(len, len * .36, 900, (g2, w, h) => {
    const ink = D('#4a3a3a'); g2.lineWidth = 6; g2.strokeStyle = ink; g2.lineJoin = 'round';
    g2.fillStyle = D('#d8c49a'); g2.beginPath(); g2.ellipse(w * .5, h * .55, w * .46, h * .34, 0, 0, 6.29); g2.fill(); g2.stroke();
    g2.beginPath(); g2.ellipse(w * .87, h * .5, w * .11, h * .4, 0, 0, 6.29); g2.fill(); g2.stroke();
    g2.strokeStyle = D('#a8946a'); g2.lineWidth = 3; for (let k = 0; k < 22; k++) { const x = w * (.08 + k * .04); g2.beginPath(); g2.moveTo(x, h * .25); g2.lineTo(x + w * .03, h * .85); g2.stroke(); }
    if (mask) { g2.fillStyle = D(PAL.gold); g2.strokeStyle = ink; g2.lineWidth = 5; g2.beginPath(); g2.ellipse(w * .87, h * .5, w * .1, h * .38, 0, 0, 6.29); g2.fill(); g2.stroke();
      g2.fillStyle = D(PAL.lapis); for (let k = 0; k < 5; k++) g2.fillRect(w * .8, h * (.18 + k * .14), w * .14, h * .05); }
    void open;
  }, { lit: true, layer: 0 });
}
export function scanCard() {
  return card(1.6, 1.0, 640, (g2, w, h, cut = 0, zoom = 0) => {
    g2.fillStyle = '#0a1830'; g2.fillRect(0, 0, w, h);
    g2.save(); const z = 1 + zoom * .8; g2.translate(w * .5, h * (.5 + zoom * .14)); g2.scale(z, z); g2.translate(-w * .5, -h * .5);
    g2.strokeStyle = '#6ac8ff'; g2.lineWidth = 3; g2.fillStyle = 'rgba(120,200,255,.25)';
    g2.beginPath(); g2.ellipse(w * .5, h * .3, w * .14, h * .2, 0, 0, 6.29); g2.fill(); g2.stroke();                       // skull
    g2.beginPath(); g2.ellipse(w * .44, h * .28, w * .03, h * .04, 0, 0, 6.29); g2.ellipse(w * .56, h * .28, w * .03, h * .04, 0, 0, 6.29); g2.stroke();
    for (let k = 0; k < 6; k++) { g2.beginPath(); g2.roundRect(w * .47, h * (.5 + k * .065), w * .06, h * .05, 4); g2.fill(); g2.stroke(); }   // the neck bones
    g2.beginPath(); g2.moveTo(w * .3, h * .9); g2.quadraticCurveTo(w * .5, h * .82, w * .7, h * .9); g2.stroke();
    if (cut > 0) { g2.strokeStyle = '#ff3040'; g2.lineWidth = 7; g2.shadowColor = '#ff3040'; g2.shadowBlur = 14; g2.beginPath(); g2.moveTo(w * .36, h * .6); g2.lineTo(w * (.36 + .28 * cut), h * .6 + h * .02 * cut); g2.stroke(); g2.shadowBlur = 0; }
    g2.restore();
    g2.fillStyle = '#6ac8ff'; g2.font = `bold ${h * .06}px monospace`; g2.fillText('CT  SCAN  2012', w * .05, h * .1); g2.fillText('SLICE 214/600', w * .66, h * .1);
    g2.strokeStyle = 'rgba(106,200,255,.3)'; g2.lineWidth = 1; for (let x = 0; x < w; x += 40) { g2.beginPath(); g2.moveTo(x, 0); g2.lineTo(x, h); g2.stroke(); }
  }, { gain: 1.4, layer: 0, alpha: false });
}
export function papyrusCard() {
  return card(1.2, .7, 720, (g2, w, h) => {
    g2.fillStyle = D('#e8d4a0'); g2.fillRect(0, 0, w, h); const R = rng(9);
    for (let y = 0; y < h; y += 8) { g2.strokeStyle = D('#d8c08a', .6); g2.lineWidth = 2; g2.beginPath(); g2.moveTo(0, y); g2.lineTo(w, y + 2); g2.stroke(); }
    g2.strokeStyle = D('#3a2a2a'); g2.lineWidth = 3;
    for (let r = 0; r < 7; r++) for (let x = 30; x < w - 30; x += 18 + R() * 14) { const y = 50 + r * 60; g2.beginPath(); g2.moveTo(x, y); g2.quadraticCurveTo(x + 6, y - 12 * R(), x + 10, y + 8 * R()); g2.stroke(); }
    g2.fillStyle = D('#c83a2a'); g2.fillRect(30, 30, 80, 10);
  }, { lit: true, layer: 0, alpha: false });
}
export function buildLab(scene) {
  const X0 = X.lab, g = new THREE.Group(); g.position.x = X0; scene.add(g); const P = { g };
  plane(16, 14, painted(floorTiles({ a: '#d8e0e8', b: '#c8d4e0', line: '#9aa8b8', rep: [8, 7] })), 0, 0, 0, g, { rx: -Math.PI / 2 });
  const wm = painted(labWallTex()); wm.map.repeat.set(4, 1);
  plane(16, 4, wm, 0, 2, -7, g); plane(14, 4, wm.clone(), -8, 2, 0, g, { ry: Math.PI / 2 }); plane(14, 4, wm.clone(), 8, 2, 0, g, { ry: -Math.PI / 2 }); plane(16, 4, wm.clone(), 0, 2, 7, g, { ry: Math.PI });
  plane(16, 14, flat('#e8eef4'), 0, 4, 0, g, { rx: Math.PI / 2 });
  for (let k = 0; k < 4; k++) { const p = plane(1.6, .5, emis(2.4, 2.6, 2.8), -3 + k * 2, 3.98, -1, g, { rx: Math.PI / 2 }); p.userData.noShadow = true; }
  // the scanner: a white ring on a base, the table that slides through
  P.ring = new THREE.Group(); P.ring.position.set(1.2, 0, -3); g.add(P.ring);
  box(1.0, 1.0, 2.6, flat('#f0f2f6'), 0, .5, 0, P.ring);
  { const t = new THREE.Mesh(new THREE.TorusGeometry(.95, .32, 16, 40), flat('#f4f6fa')); t.rotation.y = Math.PI / 2; t.position.y = 1.35; t.scale.set(1, 1, 1.4); P.ring.add(t); }
  { const t = new THREE.Mesh(new THREE.TorusGeometry(.66, .04, 8, 40), emis(.6, 1.6, 2.6)); t.rotation.y = Math.PI / 2; t.position.set(.0, 1.35, 0); t.userData.noShadow = true; P.ring.add(t); }
  box(3.6, .7, .6, flat('#d8dee6'), -1.8, .35, 0, P.ring);
  P.table = new THREE.Group(); P.table.position.set(-1.8, .76, 0); P.ring.add(P.table);
  box(2.4, .08, .55, flat('#c8d0dc'), 0, 0, 0, P.table);
  P.mummy = mummyCard(1.9); P.mummy.rotation.x = -Math.PI / 2; P.mummy.position.set(0, .12, 0); P.table.add(P.mummy);
  // the monitor
  P.mon = new THREE.Group(); P.mon.position.set(-2.2, 0, -5.6); g.add(P.mon);
  box(.08, 1.4, .08, flat('#5a6a7a'), 0, .7, 0, P.mon); box(1.8, 1.15, .08, flat('#3a4656'), 0, 1.9, 0, P.mon);
  P.scan = scanCard(); P.scan.position.set(0, 1.9, .05); P.mon.add(P.scan);
  // the museum desk with the trial papyrus and a lamp
  P.desk = new THREE.Group(); P.desk.position.set(-5, 0, 1.5); g.add(P.desk);
  box(2.2, .08, 1.1, flat('#6a5a4a'), 0, .8, 0, P.desk); for (const sx of [-1, 1]) box(.08, .8, 1.0, flat('#5a4a3a'), sx * 1.0, .4, 0, P.desk);
  P.pap = papyrusCard(); P.pap.rotation.x = -Math.PI / 2; P.pap.position.set(0, .85, 0); P.desk.add(P.pap);
  P.lampL = pointKey('#fff0d0', 2.2, [-5.2, 1.9, 1.6], { far: 8 }); g.add(P.lampL);
  { const sh = cyl(.06, .22, .2, flat('#3a4a5a'), -.3, 1.8, .1, P.desk, 16); void sh; const b = cyl(.06, .06, .04, emis(3, 2.8, 2.4), -.3, 1.7, .1, P.desk, 12); b.userData.noShadow = true; }
  P.key = pointKey('#e8f0ff', 3.0, [X0 + 1, 3.6, -1], { far: 16, size: 2048 }); scene.add(P.key);
  P.hemi = new THREE.HemisphereLight('#c8d8ff', '#8a9ab0', 1.0); scene.add(P.hemi);
  P.lights = [P.key, P.hemi];
  shadows(g); return P;
}

// ------------------------------------------------------------------ EMBALM (x 1200): a linen tent by night; the table, jars, natron, linen rolls, torches
export function buildEmbalm(scene) {
  const X0 = X.emb, g = new THREE.Group(); g.position.x = X0; scene.add(g); const P = { g };
  plane(16, 14, painted(sandTex({ base: '#d8b07a', rep: [6, 6] })), 0, 0, 0, g, { rx: -Math.PI / 2 });
  const lm = painted(linenTex()); lm.map.repeat.set(6, 1);
  plane(14, 5, lm, 0, 2.5, -6, g); plane(12, 5, lm.clone(), -7, 2.5, 0, g, { ry: Math.PI / 2 }); plane(12, 5, lm.clone(), 7, 2.5, 0, g, { ry: -Math.PI / 2 }); plane(14, 5, lm.clone(), 0, 2.5, 6, g, { ry: Math.PI });
  { const roof = new THREE.Mesh(new THREE.ConeGeometry(10, 3, 4, 1, true), flat('#e8d8b8', { side: THREE.DoubleSide })); roof.rotation.y = Math.PI / 4; roof.position.y = 6.5; g.add(roof); }
  // the embalming table (a lion bed), the jars, natron heap, linen rolls
  P.table = lionBed(g, 0, 0, -1.6, 2.1, 0);
  P.jars = ['man', 'baboon', 'jackal', 'falcon'].map((h, i) => jar(g, -1.2 + i * .45, .82, -3.4, h));
  box(2.2, .8, .6, flat('#8a6a4a'), -.5, .4, -3.4, g);
  P.salt = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), flat('#f8f6f0')); P.salt.scale.set(1.05, .01, .36); P.salt.position.set(0, .68, -1.6); g.add(P.salt);
  P.rolls = []; for (let k = 0; k < 6; k++) { const r = cyl(.1, .1, .3, flat('#f4ead0'), 2.2 + (k % 3) * .26, .9 + Math.floor(k / 3) * .2, -2.6, g, 12); r.rotation.z = Math.PI / 2; P.rolls.push(r); }
  box(1.2, .8, .6, flat('#8a6a4a'), 2.5, .4, -2.6, g);
  P.mummy = mummyCard(1.8); P.mummy.rotation.x = -Math.PI / 2; P.mummy.position.set(0, .7, -1.6); P.mummy.visible = false; g.add(P.mummy);
  // the hook (held by an Arm3D in story.js)
  P.hook = new THREE.Group(); scene.add(P.hook);
  { const r = cyl(.008, .008, .5, flat('#b8c0c8'), 0, -.25, 0, P.hook, 6); void r; const h = new THREE.Mesh(new THREE.TorusGeometry(.03, .007, 6, 12, Math.PI * 1.2), flat('#b8c0c8')); h.position.set(.03, -.5, 0); P.hook.add(h); }
  // the heart that stays inside: a red glow on the chest
  P.heart = card(.24, .22, 128, (g2, w, h) => { g2.fillStyle = '#ff3048'; g2.beginPath(); g2.moveTo(w / 2, h * .9); g2.bezierCurveTo(-w * .1, h * .4, w * .2, -h * .1, w / 2, h * .3); g2.bezierCurveTo(w * .8, -h * .1, w * 1.1, h * .4, w / 2, h * .9); g2.fill(); }, { add: true, gain: 2.2 });
  g.add(P.heart);
  P.braz = [brazier(g, -3.2, 0, -2.2, { light: 3.2, cast: true }), brazier(g, 3.4, 0, -.4, { light: 2.4 })];
  P.hemi = new THREE.HemisphereLight('#6a7ad8', '#5a3a3a', .7); scene.add(P.hemi);
  P.lights = [P.hemi];
  shadows(g); return P;
}

// ------------------------------------------------------------------ JUDGE (x 1400): the Hall of Two Truths: the scale, the heart, the feather, Ammit
export function ammitCard() {
  return card(3.2, 2.2, 900, (g2, w, h, jaw = 0) => {
    const ink = D('#2a1a2c'); g2.lineWidth = 8; g2.strokeStyle = ink; g2.lineJoin = 'round';
    // hippo hindquarters, lion middle, crocodile head facing left
    g2.fillStyle = D('#8a7a9a'); g2.beginPath(); g2.ellipse(w * .74, h * .56, w * .2, h * .24, 0, 0, 6.29); g2.fill(); g2.stroke();
    g2.fillStyle = D('#e0b050'); g2.beginPath(); g2.ellipse(w * .52, h * .52, w * .18, h * .2, 0, 0, 6.29); g2.fill(); g2.stroke();
    for (const x of [.42, .5, .7, .8]) { g2.beginPath(); g2.moveTo(w * x, h * .66); g2.lineTo(w * x, h * .94); g2.stroke(); }
    g2.fillStyle = D('#e0b050'); g2.beginPath(); g2.ellipse(w * .4, h * .38, w * .1, h * .16, 0, 0, 6.29); g2.fill(); g2.stroke();     // mane
    g2.fillStyle = D('#4a8a5a'); g2.beginPath(); g2.ellipse(w * .32, h * .3, w * .08, h * .1, 0, 0, 6.29); g2.fill(); g2.stroke();
    const j = jaw * h * .14;
    g2.beginPath(); g2.moveTo(w * .28, h * .26); g2.lineTo(w * .04, h * .3 - j * .3); g2.lineTo(w * .05, h * .34 - j * .3); g2.lineTo(w * .3, h * .34); g2.closePath(); g2.fill(); g2.stroke();   // upper jaw
    g2.beginPath(); g2.moveTo(w * .3, h * .34); g2.lineTo(w * .06, h * .37 + j); g2.lineTo(w * .07, h * .41 + j); g2.lineTo(w * .3, h * .4); g2.closePath(); g2.fill(); g2.stroke();     // lower jaw
    g2.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { const x = w * (.08 + k * .035); g2.beginPath(); g2.moveTo(x, h * .34 - j * .2); g2.lineTo(x + 8, h * .36 - j * .2); g2.lineTo(x + 16, h * .34 - j * .2); g2.fill(); }
    g2.fillStyle = D('#ffd040'); g2.beginPath(); g2.ellipse(w * .3, h * .25, w * .018, h * .022, 0, 0, 6.29); g2.fill(); g2.stroke();
    g2.fillStyle = ink; g2.beginPath(); g2.arc(w * .302, h * .252, 4, 0, 6.29); g2.fill();
  }, { gain: .95, layer: 1 });
}
export function featherCard() { return card(.36, .62, 256, (g2, w, h) => featherShape(g2, w * .5, h * .5, h * .9, '#ffffff', '#6a5a7a'), { gain: 1.25 }); }
export function heartCard() { return card(.32, .3, 200, (g2, w, h) => { g2.fillStyle = D('#d8303a'); g2.strokeStyle = D('#5a1a2a'); g2.lineWidth = 6;
  g2.beginPath(); g2.moveTo(w / 2, h * .92); g2.bezierCurveTo(-w * .05, h * .45, w * .2, -h * .05, w / 2, h * .28); g2.bezierCurveTo(w * .8, -h * .05, w * 1.05, h * .45, w / 2, h * .92); g2.fill(); g2.stroke();
  g2.strokeStyle = D('#f8a0a8'); g2.lineWidth = 5; g2.beginPath(); g2.arc(w * .34, h * .36, w * .1, Math.PI, Math.PI * 1.6); g2.stroke(); }, { gain: 1.15 }); }
export function buildJudge(scene) {
  const X0 = X.jud, g = new THREE.Group(); g.position.x = X0; scene.add(g); const P = { g };
  plane(18, 16, painted(floorTiles({ a: '#2a2a5a', b: '#24244e', line: '#4a4a8a', rep: [9, 8] })), 0, 0, 0, g, { rx: -Math.PI / 2 });
  plane(18, 8, painted(muralTex(18, 8, 'court', { seed: 41, night: true })), 0, 4, -8, g);
  plane(16, 8, painted(muralTex(16, 8, 'maat', { seed: 42, night: true })), -9, 4, 0, g, { ry: Math.PI / 2 });
  plane(16, 8, painted(muralTex(16, 8, 'court', { seed: 43, night: true })), 9, 4, 0, g, { ry: -Math.PI / 2 });
  plane(18, 16, painted(starCeil([6, 5])), 0, 8, 0, g, { rx: Math.PI / 2 });
  for (const cx of [-5.5, 5.5]) for (const cz of [-5, -1, 3]) { cyl(.45, .5, 7, flat('#c8a050'), cx, 3.5, cz, g, 20); cyl(.75, .48, .8, painted(capitalTex()), cx, 7.4, cz, g, 20); }
  // the scale: a post, a beam that tilts, two pans on cords
  P.scale = new THREE.Group(); P.scale.position.set(0, 0, -3); g.add(P.scale);
  const gold = flat('#e8b840');
  box(1.2, .2, .8, gold, 0, .1, 0, P.scale); cyl(.08, .1, 2.6, gold, 0, 1.4, 0, P.scale, 14);
  { const top = new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 8), gold); top.position.y = 2.75; P.scale.add(top); }
  P.beam = new THREE.Group(); P.beam.position.y = 2.6; P.scale.add(P.beam);
  box(2.4, .07, .07, gold, 0, 0, 0, P.beam);
  P.pans = [-1, 1].map(sx => { const pg = new THREE.Group(); pg.position.set(sx * 1.15, 0, 0); P.beam.add(pg);
    for (const a of [0, 2.1, 4.2]) { const c2 = cyl(.006, .006, .9, flat('#f0d080'), Math.cos(a) * .16, -.45, Math.sin(a) * .16, pg, 4); c2.rotation.z = Math.cos(a) * .17; c2.rotation.x = -Math.sin(a) * .17; c2.userData.noShadow = true; }
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(.3, .2, .08, 20), gold); pan.position.y = -.92; pg.add(pan); return pg; });
  P.heart = heartCard(); P.heart.position.set(0, -.76, 0); P.pans[0].add(P.heart);
  P.feather = featherCard(); P.feather.position.set(0, -.58, 0); P.pans[1].add(P.feather);
  P.ammit = ammitCard(); P.ammit.position.set(-3.6, 1.1, -2.2); g.add(P.ammit);
  P.glowTop = glow(g, [0, 3.4, -3], '#ffd080', 1.2, .8);
  P.key = keySpot('#ffd8a0', 3.4, [X0, 9, -1], [X0, 0, -3], .45, { far: 30 }); scene.add(P.key); scene.add(P.key.target);
  P.braz = [brazier(g, -2.4, 0, -4.6, { light: 2.0, color: '#7ad0ff' }), brazier(g, 2.4, 0, -4.6, { light: 2.0, color: '#7ad0ff' })];
  for (const b of P.braz) { b.flame.material.color.setRGB(.9, 2.2, 3.2); }
  P.hemi = new THREE.HemisphereLight('#6a5ad8', '#2a1a4a', .8); scene.add(P.hemi);
  P.lights = [P.key, P.hemi];
  shadows(g); return P;
}

// ------------------------------------------------------------------ TOMB (x 1600): 1922: a sealed wall with a hole, the antechamber full of gold, the coffin and the mask
export function maskCard() {
  return card(.9, 1.1, 700, (g2, w, h) => {
    const ink = D('#3a2a2a'); g2.lineWidth = 7; g2.strokeStyle = ink; g2.lineJoin = 'round';
    const lap = () => { g2.beginPath(); g2.moveTo(w * .12, h * .3); g2.bezierCurveTo(w * .1, h * .02, w * .9, h * .02, w * .88, h * .3); g2.lineTo(w * .94, h * .95); g2.lineTo(w * .06, h * .95); g2.closePath(); };
    lap(); g2.save(); g2.clip(); g2.fillStyle = D(PAL.gold); g2.fillRect(0, 0, w, h); g2.fillStyle = D(PAL.lapis); for (let y = h * .08; y < h; y += h * .07) g2.fillRect(0, y, w, h * .035); g2.restore(); lap(); g2.stroke();
    g2.fillStyle = D('#f4c860'); g2.beginPath(); g2.ellipse(w * .5, h * .46, w * .27, h * .3, 0, 0, 6.29); g2.fill(); g2.stroke();
    for (const s of [-1, 1]) { g2.fillStyle = '#fff'; g2.beginPath(); g2.ellipse(w * (.5 + s * .11), h * .42, w * .06, h * .022, 0, 0, 6.29); g2.fill(); g2.stroke(); g2.fillStyle = ink; g2.beginPath(); g2.arc(w * (.5 + s * .11), h * .42, w * .018, 0, 6.29); g2.fill();
      g2.strokeStyle = D(PAL.lapis); g2.lineWidth = 6; g2.beginPath(); g2.moveTo(w * (.5 + s * .17), h * .42); g2.lineTo(w * (.5 + s * .24), h * .44); g2.stroke(); g2.strokeStyle = ink; g2.lineWidth = 7; }
    g2.fillStyle = D('#e8a840'); g2.beginPath(); g2.moveTo(w * .5, h * .46); g2.lineTo(w * .46, h * .56); g2.lineTo(w * .54, h * .56); g2.fill(); g2.stroke();
    g2.beginPath(); g2.moveTo(w * .44, h * .64); g2.quadraticCurveTo(w * .5, h * .67, w * .56, h * .64); g2.stroke();
    g2.fillStyle = D(PAL.lapis); g2.beginPath(); g2.roundRect(w * .46, h * .76, w * .08, h * .18, 6); g2.fill(); g2.stroke();
    for (let k = 0; k < 4; k++) { g2.fillStyle = D(['#3aa8a0', PAL.gold, PAL.lapis, PAL.gold][k]); g2.beginPath(); g2.ellipse(w * .5, h * .78, w * (.44 - k * .06), h * (.16 - k * .025), 0, 0, Math.PI); g2.fill(); g2.stroke(); }
    g2.fillStyle = D(PAL.gold); g2.beginPath(); g2.moveTo(w * .5, h * .06); g2.quadraticCurveTo(w * .56, h * .12, w * .52, h * .2); g2.lineTo(w * .48, h * .2); g2.quadraticCurveTo(w * .44, h * .12, w * .5, h * .06); g2.fill(); g2.stroke();
  }, { gain: 1.2, layer: 1 });
}
export function buildTomb(scene) {
  const X0 = X.tmb, g = new THREE.Group(); g.position.x = X0; scene.add(g); const P = { g };
  plane(14, 16, painted(stoneTex({ base: '#b89a72', bw: 128, bh: 64, rep: [6, 6] })), 0, 0, 0, g, { rx: -Math.PI / 2 });
  // the sealed wall at z 2 with a small hole; Carter stands on the +z side
  const sealed = holedWall(8, 4, [-.22, 1.45, .22, 1.85], painted(plasterTex())); sealed.position.set(0, 0, 2); g.add(sealed);
  { const back = holedWall(8, 4, [-.22, 1.45, .22, 1.85], painted(plasterTex())); back.rotation.y = Math.PI; back.position.set(0, 0, 1.96); g.add(back); }
  plane(8, 4, painted(stoneTex({ base: '#a88a62', bw: 128, bh: 64 })), 0, 2, 6, g, { ry: Math.PI });
  for (const sx of [-1, 1]) plane(8, 4, painted(stoneTex({ base: '#a88a62', bw: 128, bh: 64 })), sx * 4, 2, 4, g, { ry: -sx * Math.PI / 2 });
  // the antechamber (z < 2): walls, gold everywhere
  const wm = painted(muralTex(10, 4, 'court', { seed: 61, ground: '#e8c870' }));
  plane(10, 4, wm, 0, 2, -6, g); plane(8, 4, painted(muralTex(8, 4, 'couple', { seed: 62, ground: '#e8c870' })), -5, 2, -2, g, { ry: Math.PI / 2 }); plane(8, 4, painted(muralTex(8, 4, 'court', { seed: 63, ground: '#e8c870' })), 5, 2, -2, g, { ry: -Math.PI / 2 });
  plane(10, 14, flat('#6a5a4a'), 0, 4, 0, g, { rx: Math.PI / 2 });
  const gold = new THREE.MeshLambertMaterial({ color: '#f0c040', emissive: '#5a3a08' });
  for (const [x, z, w, h, d] of [[-3.6, -4.5, 1.4, 1.0, .9], [-3.2, -2.6, 1.0, .7, .7], [3.4, -4.4, 1.6, 1.2, 1.0], [3.6, -2.4, .9, .6, .8], [-1.0, -5.2, 2.2, 1.8, 1.0]]) box(w, h, d, gold, x, h / 2, z, g);
  for (let k = 0; k < 10; k++) { const v = new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 8), gold); v.scale.y = 1.4; v.position.set(-2.4 + (k % 5) * .4, .25, -3.6 + Math.floor(k / 5) * .4); g.add(v); }
  lionBed(g, 2.0, 0, -1.4, 2.2, -.3);
  // the open coffin with the mask and the boy king
  P.coffin = new THREE.Group(); P.coffin.position.set(.4, 0, -3.2); g.add(P.coffin);
  box(2.2, .7, .9, gold, 0, .35, 0, P.coffin);
  P.mummy = mummyCard(1.7, { mask: true }); P.mummy.rotation.x = -Math.PI / 2; P.mummy.position.set(0, .72, 0); P.coffin.add(P.mummy);
  P.mask = maskCard(); P.mask.position.set(-1.6, 1.4, -3.6); P.mask.rotation.y = .5; g.add(P.mask);
  // guardian statues (black with gold) either side of the far door
  for (const sx of [-1, 1]) { const st = card(.9, 2.0, 400, (g2, w, h) => { g2.fillStyle = D('#2a2440'); g2.strokeStyle = D(PAL.gold); g2.lineWidth = 6; g2.beginPath(); g2.ellipse(w / 2, h * .18, w * .26, h * .1, 0, 0, 6.29); g2.fill(); g2.stroke(); g2.beginPath(); g2.roundRect(w * .28, h * .3, w * .44, h * .66, 10); g2.fill(); g2.stroke(); g2.fillStyle = D(PAL.gold); g2.fillRect(w * .28, h * .5, w * .44, h * .1); g2.fillStyle = '#fff'; g2.beginPath(); g2.ellipse(w * .44, h * .17, 7, 4, 0, 0, 6.29); g2.ellipse(w * .56, h * .17, 7, 4, 0, 0, 6.29); g2.fill(); }, { lit: true, layer: 0 }); st.position.set(sx * 2.2, 1.0, -5.8); g.add(st); }
  P.candle = new THREE.Group(); scene.add(P.candle);
  cyl(.035, .035, .16, flat('#f4ead0'), 0, 0, 0, P.candle, 8); { const f = new THREE.Mesh(new THREE.ConeGeometry(.03, .09, 8), emis(3.4, 2.2, .8)); f.position.y = .13; f.userData.noShadow = true; P.candle.add(f); P.flame = f; }
  P.candleL = pointKey('#ffb870', 2.6, [0, 0, 0], { far: 12 }); P.candleL.decay = 1.4; scene.add(P.candleL);
  P.inner = pointKey('#ffd080', 1.6, [X0, 2.6, -2.5], { far: 12 }); scene.add(P.inner);
  P.hemi = new THREE.HemisphereLight('#5a5ab8', '#4a3a2a', .5); scene.add(P.hemi);
  P.lights = [P.candleL, P.inner, P.hemi];
  shadows(g); return P;
}
export { emis, lionBed, jar, pyramid };
