// misir/lib.js — helpers, painted Egyptian textures and the cut-out crowd for "What if you ruled Ancient Egypt".
// Paint rules of the style: light fills, thin dark outlines that are a dark tint of the surface (never black),
// warm against cool, D('#hex') for canvas colours that must display as that hex.
import * as THREE from 'three';
import { rng, shade } from '/engine/src/paint.js';
import { D } from '/engine/src/vista.js';
import { addBlend } from '/engine/src/fx.js';

export const V = (...a) => new THREE.Vector3(...a);
export const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
export const hash = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
export function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
export function tx(c, rep = [1, 1]) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
export const lam = (o) => new THREE.MeshLambertMaterial(o);
export const flat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
export const painted = (map, o = {}) => new THREE.MeshLambertMaterial({ map, ...o });
export const box = (w, h, d, m, x, y, z, g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
export const cyl = (r0, r1, h, m, x, y, z, g, seg = 28) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); g.add(b); return b; };
export function plane(w, h, m, x, y, z, g, { rx = 0, ry = 0 } = {}) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); return p; }
export function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (/Box|Cylinder|Extrude|Lathe|Torus|Sphere|Shape|Cone/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
export function keySpot(color, intensity, pos, target, angle, { size = 2048, near = 1, far = 80, penumbra = .35, decay = 0 } = {}) {
  const l = new THREE.SpotLight(color, intensity, 0, angle, penumbra, decay);
  l.position.set(...pos); l.target.position.set(...target); l.castShadow = true;
  l.shadow.mapSize.set(size, size); l.shadow.camera.near = near; l.shadow.camera.far = far; l.shadow.bias = -.0006; l.shadow.normalBias = .03; l.shadow.radius = 3;
  return l;
}
export function pointKey(color, intensity, pos, { distance = 0, decay = 1, near = .1, far = 16, size = 1024, cast = true } = {}) {
  const l = new THREE.PointLight(color, intensity, distance, decay); l.position.set(...pos); l.castShadow = cast;
  if (cast) { l.shadow.mapSize.set(size, size); l.shadow.camera.near = near; l.shadow.camera.far = far; l.shadow.bias = -.002; l.shadow.normalBias = .04; l.shadow.radius = 4; }
  return l;
}
// a flat painted card (unlit, so pale paint stays pale); paint(key, ...args) redraws only when key changes
export function card(w, h, pw, draw, { add = false, gain = 1, layer = 1, lit = false, alpha = true } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = lit ? new THREE.MeshLambertMaterial({ map: t, transparent: alpha, alphaTest: .05, side: THREE.DoubleSide })
               : new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), transparent: alpha || add, alphaTest: add ? 0 : .05, depthWrite: !add, side: THREE.DoubleSide });
  if (add) addBlend(m);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.layers.set(layer); mesh.userData.noShadow = true;
  let key = null;
  mesh.paint = (k, ...a) => { if (k === key) return; key = k; g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height, ...a); t.needsUpdate = true; };
  mesh.paint(0);
  return mesh;
}
// a sky dome (BackSide, unlit) painted from a gradient with an optional sun disc
export function skyDome(r, stops, { sun = null, stars = 0, haze = null } = {}) {
  const [c, g] = cv(1024, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512); for (const [k, col] of stops) gr.addColorStop(k, D(col)); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  const R = rng(5); for (let i = 0; i < stars; i++) { g.fillStyle = D('#f4f0ff', .3 + R() * .6); g.beginPath(); g.arc(R() * 1024, R() * 220, .6 + R() * 1.1, 0, 6.29); g.fill(); }
  if (haze) { const hz = g.createLinearGradient(0, 200, 0, 256); hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(1, D(haze, .8)); g.fillStyle = hz; g.fillRect(0, 200, 1024, 56); }
  const m = new THREE.MeshBasicMaterial({ map: tx(c), side: THREE.BackSide, fog: false, depthWrite: false });
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24, 0, Math.PI * 2, 0, Math.PI * .62), m); s.userData.noShadow = true;
  return s;
}

// ------------------------------------------------------------------ Egyptian paint
export const PAL = { sand: '#e6c992', sand2: '#d8b277', lapis: '#2e56b0', turq: '#3aa8a0', ochre: '#c8583a', gold: '#efc24a', cream: '#f3e6c6', ink: '#3a2a3a', green: '#5a9a4a', night: '#1c2250' };
const GL = ['eye', 'ankh', 'bird', 'wave', 'reed', 'sun', 'snake', 'hand', 'loaf', 'owl', 'feather', 'basket'];
// one hieroglyph, drawn in a cell of size s at (x, y) top-left; colour = line colour
export function glyph(g, kind, x, y, s, col) {
  g.save(); g.translate(x + s / 2, y + s / 2); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = Math.max(1.5, s * .07); g.lineCap = 'round'; g.lineJoin = 'round';
  const b = () => g.beginPath();
  switch (kind) {
    case 'eye': b(); g.ellipse(0, 0, s * .36, s * .16, 0, 0, 6.29); g.stroke(); b(); g.arc(0, 0, s * .08, 0, 6.29); g.fill(); b(); g.moveTo(-s * .1, s * .14); g.lineTo(-s * .16, s * .38); g.stroke(); break;
    case 'ankh': b(); g.ellipse(0, -s * .22, s * .12, s * .16, 0, 0, 6.29); g.stroke(); b(); g.moveTo(-s * .26, -s * .02); g.lineTo(s * .26, -s * .02); g.moveTo(0, -s * .06); g.lineTo(0, s * .42); g.stroke(); break;
    case 'bird': b(); g.ellipse(-s * .02, s * .06, s * .26, s * .14, -.3, 0, 6.29); g.stroke(); b(); g.arc(s * .2, -s * .16, s * .08, 0, 6.29); g.stroke(); b(); g.moveTo(-s * .05, s * .2); g.lineTo(-s * .08, s * .4); g.moveTo(s * .06, s * .18); g.lineTo(s * .06, s * .4); g.stroke(); break;
    case 'wave': b(); for (let k = 0; k <= 8; k++) { const xx = -s * .4 + k * s * .1, yy = (k % 2 ? -1 : 1) * s * .06; k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); break;
    case 'reed': b(); g.moveTo(0, s * .4); g.lineTo(0, -s * .3); g.stroke(); b(); g.ellipse(s * .08, -s * .26, s * .1, s * .16, .4, 0, 6.29); g.stroke(); break;
    case 'sun': b(); g.arc(0, 0, s * .26, 0, 6.29); g.stroke(); b(); g.arc(0, 0, s * .06, 0, 6.29); g.fill(); break;
    case 'snake': b(); g.moveTo(-s * .4, s * .2); g.bezierCurveTo(-s * .2, -s * .2, s * .1, s * .3, s * .3, -s * .1); g.lineTo(s * .38, -s * .2); g.stroke(); break;
    case 'hand': b(); g.moveTo(-s * .4, s * .05); g.lineTo(s * .3, s * .05); g.quadraticCurveTo(s * .42, -s * .05, s * .3, -s * .12); g.lineTo(-s * .4, -s * .12); g.stroke(); break;
    case 'loaf': b(); g.moveTo(-s * .3, s * .12); g.quadraticCurveTo(0, -s * .28, s * .3, s * .12); g.closePath(); g.stroke(); break;
    case 'owl': b(); g.ellipse(0, s * .05, s * .2, s * .3, 0, 0, 6.29); g.stroke(); b(); g.arc(-s * .07, -s * .1, s * .05, 0, 6.29); g.arc(s * .07, -s * .1, s * .05, 0, 6.29); g.fill(); break;
    case 'feather': b(); g.moveTo(0, s * .42); g.quadraticCurveTo(s * .28, -s * .1, s * .06, -s * .42); g.quadraticCurveTo(-s * .1, -s * .1, 0, s * .42); g.stroke(); break;
    case 'basket': b(); g.arc(0, -s * .05, s * .3, 0, Math.PI); g.closePath(); g.stroke(); break;
  }
  g.restore();
}
export function glyphColumn(g, x, y, s, n, col, seed = 1) { const R = rng(seed); for (let i = 0; i < n; i++) glyph(g, GL[Math.floor(R() * GL.length)], x, y + i * s, s, col); }
// a lotus/papyrus frieze band
export function lotusBand(g, x0, y0, w, h, { ground = PAL.cream, a = PAL.lapis, b = PAL.turq, c = PAL.ochre, ink = '#7a5a4a' } = {}) {
  g.fillStyle = D(ground); g.fillRect(x0, y0, w, h);
  g.strokeStyle = D(ink); g.lineWidth = 2;
  for (let x = x0, k = 0; x < x0 + w; x += h * .7, k++) {
    g.fillStyle = D([a, b, c][k % 3]); g.beginPath(); g.moveTo(x + h * .35, y0 + h * .12); g.quadraticCurveTo(x + h * .62, y0 + h * .5, x + h * .35, y0 + h * .88); g.quadraticCurveTo(x + h * .08, y0 + h * .5, x + h * .35, y0 + h * .12); g.fill(); g.stroke();
  }
  g.fillStyle = D(PAL.gold); g.fillRect(x0, y0, w, h * .08); g.fillRect(x0, y0 + h * .92, w, h * .08);
}
// a profile figure in the Egyptian manner (for wall paintings): egg head in profile, kilt or dress, arms
export function wallFigure(g, x, y, s, { col = PAL.cream, skin = '#ffffff', dir = 1, hat = null, arms = 'down', dress = false, scale = 1 } = {}) {
  const S2 = s * scale; g.save(); g.translate(x, y); g.scale(dir, 1); g.strokeStyle = D('#4a2a3a'); g.lineWidth = Math.max(2, S2 * .025); g.lineJoin = 'round';
  // legs
  g.beginPath(); g.moveTo(-S2 * .06, S2 * .62); g.lineTo(-S2 * .12, S2 * 1.0); g.moveTo(S2 * .06, S2 * .62); g.lineTo(S2 * .14, S2 * 1.0); g.stroke();
  // body
  g.fillStyle = D(col); g.beginPath(); if (dress) { g.moveTo(-S2 * .1, S2 * .3); g.lineTo(S2 * .1, S2 * .3); g.lineTo(S2 * .18, S2 * .96); g.lineTo(-S2 * .16, S2 * .96); }
  else { g.moveTo(-S2 * .1, S2 * .3); g.lineTo(S2 * .1, S2 * .3); g.lineTo(S2 * .16, S2 * .66); g.lineTo(-S2 * .14, S2 * .66); } g.closePath(); g.fill(); g.stroke();
  // arms
  g.beginPath();
  if (arms === 'up') { g.moveTo(0, S2 * .34); g.lineTo(S2 * .28, S2 * .12); g.lineTo(S2 * .3, -S2 * .06); }
  else if (arms === 'forward') { g.moveTo(0, S2 * .34); g.lineTo(S2 * .34, S2 * .38); }
  else if (arms === 'bow') { g.moveTo(0, S2 * .34); g.lineTo(S2 * .4, S2 * .3); g.moveTo(0, S2 * .34); g.lineTo(S2 * .18, S2 * .32); }
  else { g.moveTo(0, S2 * .34); g.lineTo(S2 * .06, S2 * .62); }
  g.stroke();
  // head (egg, white) with one eye
  g.fillStyle = D(skin); g.beginPath(); g.ellipse(S2 * .02, S2 * .14, S2 * .15, S2 * .14, 0, 0, 6.29); g.fill(); g.stroke();
  g.fillStyle = D('#3a2a3a'); g.beginPath(); g.ellipse(S2 * .08, S2 * .12, S2 * .025, S2 * .02, 0, 0, 6.29); g.fill();
  if (hat === 'nemes') { g.fillStyle = D(PAL.gold); g.beginPath(); g.moveTo(-S2 * .14, S2 * .2); g.quadraticCurveTo(-S2 * .1, -S2 * .04, S2 * .08, 0); g.lineTo(S2 * .06, S2 * .06); g.lineTo(-S2 * .04, S2 * .3); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = D(PAL.lapis); for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-S2 * .12 + k * .02 * S2, S2 * (.06 + k * .06)); g.lineTo(S2 * .04, S2 * (.02 + k * .05)); g.stroke(); } }
  if (hat === 'wig') { g.fillStyle = D('#2a2440'); g.beginPath(); g.moveTo(-S2 * .15, S2 * .26); g.quadraticCurveTo(-S2 * .18, -S2 * .02, S2 * .06, S2 * .0); g.lineTo(S2 * .04, S2 * .08); g.lineTo(-S2 * .02, S2 * .28); g.closePath(); g.fill(); g.stroke(); }
  g.restore();
}
// a Ma'at feather (white with a curled tip), used on walls, cards and the scale
export function featherShape(g, x, y, h, col = '#ffffff', ink = '#5a4a6a') {
  g.save(); g.translate(x, y); g.fillStyle = D(col); g.strokeStyle = D(ink); g.lineWidth = Math.max(2, h * .02);
  g.beginPath(); g.moveTo(0, h * .5); g.bezierCurveTo(h * .2, h * .2, h * .2, -h * .3, h * .02, -h * .5); g.quadraticCurveTo(-h * .12, -h * .4, -h * .1, -h * .1); g.bezierCurveTo(-h * .1, h * .2, -h * .02, h * .4, 0, h * .5); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(0, h * .5); g.quadraticCurveTo(h * .02, 0, h * .02, -h * .46); g.stroke();
  for (let k = 0; k < 6; k++) { const yy = -h * .3 + k * h * .12; g.beginPath(); g.moveTo(h * .01, yy); g.lineTo(h * .12, yy - h * .05); g.stroke(); }
  g.restore();
}

// ------------------------------------------------------------------ the cut-out crowd: small egg-heads in rows
// pose: 'stand' | 'kneel' | 'cheer' | 'sad' | 'march' | 'angry' | 'dig' | 'carry' | 'plot'; k = 0..1 animation phase
export function crowdFigure(g, x, y, s, { cloth = PAL.cream, hat = null, pose = 'stand', k = 0, dir = 1, thin = false, spear = false, bob = 0 } = {}) {
  const P = D('#2a1a2c'); g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineJoin = 'round';
  const hw = s * .36, hh = s * .33;
  let headY = -s * 1.02, bodyTop = -s * .74, bodyBot = -s * .26, lean = 0;
  if (pose === 'kneel') { headY = -s * (.58 - .22 * k); bodyTop = -s * (.42 - .12 * k); bodyBot = -s * .12; lean = .5 + .6 * k; }
  if (pose === 'sad') { headY = -s * .94; lean = .12; }
  if (pose === 'dig') { lean = .2 + .25 * Math.sin(k * 6.28); headY = -s * (.98 - .06 * Math.sin(k * 6.28)); }
  headY += bob * s; bodyTop += bob * s * .6;
  const bw = s * (thin ? .2 : .28);
  g.save(); g.rotate(lean * .5 * dir);
  // legs
  g.strokeStyle = P; g.lineWidth = s * .055;
  if (pose === 'kneel') { g.beginPath(); g.moveTo(-dir * s * .02, bodyBot); g.lineTo(dir * s * .2, -s * .02); g.lineTo(-dir * s * .16, 0); g.stroke(); }
  else { const st = pose === 'march' ? Math.sin(k * 6.28) * s * .1 : 0; g.beginPath(); g.moveTo(-s * .05, bodyBot); g.lineTo(-s * .07 - st, 0); g.moveTo(s * .05, bodyBot); g.lineTo(s * .07 + st, 0); g.stroke(); }
  // body
  g.fillStyle = D(cloth); g.strokeStyle = P; g.lineWidth = s * .04;
  g.beginPath(); g.moveTo(-bw * .7, bodyTop); g.quadraticCurveTo(0, bodyTop - s * .06, bw * .7, bodyTop); g.lineTo(bw, bodyBot); g.quadraticCurveTo(0, bodyBot + s * .05, -bw, bodyBot); g.closePath(); g.fill(); g.stroke();
  // arms
  g.lineWidth = s * .05; g.beginPath();
  const sh = bodyTop + s * .06;
  if (pose === 'cheer') { const u = Math.abs(Math.sin(k * 6.28)); for (const sd of [-1, 1]) { g.moveTo(sd * bw * .6, sh); g.lineTo(sd * bw * 1.3, sh - s * (.2 + .2 * u)); g.lineTo(sd * bw * 1.2, sh - s * (.42 + .2 * u)); } }
  else if (pose === 'angry') { const u = Math.sin(k * 6.28); g.moveTo(bw * .6, sh); g.lineTo(bw * 1.5, sh - s * (.25 + .1 * u)); g.lineTo(bw * 1.6, sh - s * (.48 + .1 * u)); g.moveTo(-bw * .6, sh); g.lineTo(-bw * .9, sh + s * .3); }
  else if (pose === 'kneel') { for (const sd of [-1, 1]) { g.moveTo(sd * bw * .5, sh); g.lineTo(dir * s * .3, sh + s * .2); } }
  else if (pose === 'dig') { const u = Math.sin(k * 6.28); g.moveTo(0, sh); g.lineTo(dir * s * .3, sh + s * (.08 - .2 * u)); g.moveTo(0, sh); g.lineTo(dir * s * .2, sh + s * (.18 - .2 * u)); }
  else if (pose === 'carry') { for (const sd of [-1, 1]) { g.moveTo(sd * bw * .6, sh); g.lineTo(sd * bw * .9, sh - s * .3); } }
  else if (pose === 'plot') { g.moveTo(bw * .6, sh); g.lineTo(bw * .9, sh + s * .18); g.lineTo(bw * .3, sh + s * .16); g.moveTo(-bw * .6, sh); g.lineTo(-bw * .9, sh + s * .3); }
  else { for (const sd of [-1, 1]) { g.moveTo(sd * bw * .6, sh); g.lineTo(sd * bw * 1.0, sh + s * .34); } }
  g.stroke();
  if (spear) { g.strokeStyle = D('#7a5a3a'); g.lineWidth = s * .035; g.beginPath(); g.moveTo(bw * 1.1, sh + s * .4); g.lineTo(bw * 1.1, sh - s * .9); g.stroke(); g.fillStyle = D('#c8d0e0'); g.strokeStyle = P; g.lineWidth = s * .02; g.beginPath(); g.moveTo(bw * 1.1, sh - s * 1.06); g.lineTo(bw * 1.18, sh - s * .9); g.lineTo(bw * 1.02, sh - s * .9); g.closePath(); g.fill(); g.stroke(); }
  if (pose === 'dig') { const u = Math.sin(k * 6.28); g.strokeStyle = D('#7a5a3a'); g.lineWidth = s * .035; g.beginPath(); g.moveTo(dir * s * .28, sh + s * (.08 - .2 * u)); g.lineTo(dir * s * .55, sh + s * (.5 - .3 * u)); g.stroke(); }
  if (pose === 'carry') { g.fillStyle = D('#c89a5a'); g.strokeStyle = P; g.lineWidth = s * .03; g.beginPath(); g.ellipse(0, sh - s * .62, s * .26, s * .12, 0, 0, 6.29); g.fill(); g.stroke(); }
  // head
  g.save(); g.translate(0, headY);
  if (hat === 'wig' || hat === 'wigGold') { g.fillStyle = D('#2a2440'); g.strokeStyle = P; g.lineWidth = s * .035; g.beginPath(); g.moveTo(-hw * 1.1, hh * .55); g.quadraticCurveTo(-hw * 1.25, -hh * 1.3, 0, -hh * 1.1); g.quadraticCurveTo(hw * 1.25, -hh * 1.3, hw * 1.1, hh * .55); g.closePath(); g.fill(); g.stroke(); }
  if (hat === 'hood') { g.fillStyle = D('#3a2e5a'); g.strokeStyle = P; g.lineWidth = s * .035; g.beginPath(); g.ellipse(0, -hh * .1, hw * 1.3, hh * 1.35, 0, 0, 6.29); g.fill(); g.stroke(); }
  g.fillStyle = '#ffffff'; g.strokeStyle = P; g.lineWidth = s * .04; g.beginPath(); g.ellipse(0, 0, hw, hh, 0, 0, 6.29); g.fill(); g.stroke();
  if (hat === 'wig' || hat === 'wigGold') { g.fillStyle = D('#2a2440'); g.beginPath(); g.moveTo(-hw * 1.02, -hh * .05); g.quadraticCurveTo(0, -hh * 1.6, hw * 1.02, -hh * .05); g.lineTo(hw * .8, -hh * .45); g.lineTo(-hw * .8, -hh * .45); g.closePath(); g.fill(); g.stroke();
    if (hat === 'wigGold') { g.strokeStyle = D(PAL.gold); g.lineWidth = s * .04; g.beginPath(); g.moveTo(-hw * .9, -hh * .55); g.quadraticCurveTo(0, -hh * .8, hw * .9, -hh * .55); g.stroke(); } }
  if (hat === 'cap') { g.fillStyle = D('#f3ecd8'); g.strokeStyle = P; g.lineWidth = s * .03; g.beginPath(); g.moveTo(-hw * 1.02, -hh * .1); g.quadraticCurveTo(0, -hh * 1.5, hw * 1.02, -hh * .1); g.closePath(); g.fill(); g.stroke(); }
  if (hat === 'helmet') { g.fillStyle = D('#c8a050'); g.strokeStyle = P; g.lineWidth = s * .03; g.beginPath(); g.moveTo(-hw * 1.05, -hh * .05); g.quadraticCurveTo(0, -hh * 1.6, hw * 1.05, -hh * .05); g.closePath(); g.fill(); g.stroke(); }
  // face: lidded eyes, slid toward dir
  const fx = dir * hw * .2, ey = -hh * .05;
  g.fillStyle = P;
  const eyesClosed = pose === 'kneel' && k > .6;
  for (const sd of [-1, 1]) {
    const ex = fx + sd * hw * .3;
    if (eyesClosed) { g.lineWidth = s * .025; g.beginPath(); g.moveTo(ex - hw * .12, ey); g.quadraticCurveTo(ex, ey + hh * .1, ex + hw * .12, ey); g.stroke(); }
    else if (pose === 'angry' || pose === 'plot') { g.beginPath(); g.arc(ex, ey, hw * .11, 0, Math.PI); g.fill(); g.lineWidth = s * .025; g.beginPath(); g.moveTo(ex - hw * .16, ey - hh * .22 - sd * hh * .06); g.lineTo(ex + hw * .16, ey - hh * .22 + sd * hh * .06); g.stroke(); }
    else if (pose === 'cheer') { g.lineWidth = s * .025; g.beginPath(); g.arc(ex, ey + hh * .05, hw * .1, Math.PI, 0); g.stroke(); }
    else if (pose === 'sad') { g.beginPath(); g.arc(ex, ey, hw * .1, 0, Math.PI); g.fill(); g.lineWidth = s * .022; g.beginPath(); g.moveTo(ex - hw * .14, ey - hh * .2 + sd * hh * .08); g.lineTo(ex + hw * .14, ey - hh * .2 - sd * hh * .08); g.stroke(); }
    else { g.beginPath(); g.arc(ex, ey, hw * .1, 0, Math.PI); g.fill(); g.lineWidth = s * .022; g.beginPath(); g.moveTo(ex - hw * .13, ey); g.lineTo(ex + hw * .13, ey); g.stroke(); }
  }
  g.lineWidth = s * .025;
  if (pose === 'cheer') { g.fillStyle = D('#8a2a3a'); g.beginPath(); g.arc(fx, hh * .38, hw * .16, 0, Math.PI); g.closePath(); g.fill(); g.stroke(); }
  else if (pose === 'sad' || pose === 'angry') { g.beginPath(); g.arc(fx, hh * .52, hw * .14, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
  g.restore();
  g.restore();
  g.restore();
}
// a crowd card: rows of figures. spec: { n, rows, pose, palette:[cloth...], hats:[...], seed, w, h, spear }
export function crowdCard(w, h, spec) {
  const px = Math.round(Math.min(2048, w * 320));
  return card(w, h, px, (g, cw, ch, k = 0, pose = spec.pose) => {
    const R = rng(spec.seed || 3), rows = spec.rows || 2, n = spec.n || 12, s = ch / (rows + .6) * .95;
    const figs = [];
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
      const fx = (i + .5 + (r % 2) * .5 + (R() - .5) * .35) / (n + .5) * cw, fy = ch - (rows - 1 - r) * s * .42 - s * .06;
      figs.push({ fx, fy, r, cloth: spec.palette[Math.floor(R() * spec.palette.length)], hat: spec.hats ? spec.hats[Math.floor(R() * spec.hats.length)] : null, ph: R(), sc: .9 + R() * .2 });
    }
    figs.sort((a, b) => a.r - b.r);
    for (const f of figs) crowdFigure(g, f.fx, f.fy, s * f.sc * (.85 + f.r * .08), { cloth: f.cloth, hat: f.hat, pose, k: pose === 'kneel' ? k : (k + f.ph) % 1, dir: spec.dir || 1, thin: spec.thin, spear: spec.spear, bob: pose === 'march' ? -Math.abs(Math.sin((k + f.ph) * 6.28)) * .03 : 0 });
  });
}
