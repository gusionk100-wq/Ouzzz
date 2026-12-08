// Unutulan (The Forgotten Man) — an English sci-fi short in the egg-head style.
// Story (fiction, the user's own script): they erase a man's memories and send him 500 years ahead; he wakes in an empty
// city covered in dark creatures, finds a recording of himself in the lab, remembers that HE ended the world, and the
// creatures were running from him. It loops: the last line is the first.
// Sets: LAB (x≈0, also shown as the "old recording" with a scanline grade) · CITY (x≈200, a night street).
// Every cue is pinned to a word of voice/words.json (W('word', n) = start of the n-th match).
// Light, per set (one key you can see, warm against cool, real cast shadows):
//   lab   the warm lamp over the chair / over the centre (spot, shadows) against blue panels, a cyan pod and a cyan globe
//   city  the moon at the end of the street (cool spot, shadows) against warm pools: the open pod, two fire barrels
import * as THREE from 'three';
import { stoneTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D } from '/engine/src/vista.js';
import { Toon, Arm3D, PLUM, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, beam, glow, addBlend } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';

export const NAME = 'unutulan';
export const FPS = 30;
export let DUR = 52.7;   // recomputed in setup() from the last word
export const CUES = [];

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);      // a colour above 1 blooms (see post.js)
const hash = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
let C, W, groups;
let cast = {}, sets = {}, smokes = {}, dyn = {};

function wordTimes(words) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const f = (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w + ' #' + n); };
  // f.after('He', 'REMEMBER.') = the first "He" after "REMEMBER." (for words that come back many times)
  f.after = (w, anchor) => { const a = f(anchor); for (const x of words) if (x.start > a && norm(x.word) === norm(w)) return x.start; throw new Error('word not found: ' + w + ' after ' + anchor); };
  return f;
}
function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (/Box|Cylinder|Extrude|Lathe|Torus|Sphere/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
function keySpot(color, intensity, pos, target, angle, { size = 2048, near = 1, far = 60, penumbra = .35, decay = 0 } = {}) {
  const l = new THREE.SpotLight(color, intensity, 0, angle, penumbra, decay);
  l.position.set(...pos); l.target.position.set(...target); l.castShadow = true;
  l.shadow.mapSize.set(size, size); l.shadow.camera.near = near; l.shadow.camera.far = far; l.shadow.bias = -.0006; l.shadow.normalBias = .03; l.shadow.radius = 3;
  return l;
}
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tx(c, rep = [1, 1]) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
const box = (w, h, d, m, x, y, z, g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const cyl = (r0, r1, h, m, x, y, z, g, seg = 32) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); g.add(b); return b; };

// ---------------------------------------------------------------- PAINTED TEXTURES (thin seams: a dark tint, never black)
function panelTex({ base = '#6f86b8', cols = 3, rows = 2, seed = 1, rep = [1, 1], label = true } = {}) {
  const Wd = 1024, Ht = 1024, [c, g] = cv(Wd, Ht), R = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, Wd, Ht);
  const pw = Wd / cols, ph = Ht / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * pw, y = j * ph;
    g.fillStyle = shade(base, .93 + R() * .14); g.fillRect(x, y, pw, ph);
    for (let k = 0; k < 40; k++) { g.globalAlpha = .12; g.fillStyle = shade(base, .9 + R() * .2); g.beginPath(); g.ellipse(x + R() * pw, y + R() * ph, 30 + R() * 60, 10 + R() * 30, R() * 3, 0, 6.29); g.fill(); }
    g.globalAlpha = .55; g.fillStyle = shade(base, 1.16); g.fillRect(x + 6, y + 6, pw - 10, 4); g.fillRect(x + 6, y + 6, 4, ph - 10);   // lit lips
    g.fillStyle = shade(base, .72); g.fillRect(x + 6, y + ph - 9, pw - 10, 4);
    g.globalAlpha = .85; g.fillStyle = shade(base, .5); g.fillRect(x, y, pw, 3); g.fillRect(x, y, 3, ph);                 // seams
    g.fillStyle = shade(base, .62); for (const [a, b] of [[18, 18], [pw - 18, 18], [18, ph - 18], [pw - 18, ph - 18]]) { g.beginPath(); g.arc(x + a, y + b, 5, 0, 6.29); g.fill(); }
    if (R() < .35) { g.fillStyle = shade(base, .66); for (let k = 0; k < 6; k++) g.fillRect(x + pw * .3, y + ph * .25 + k * 16, pw * .4, 6); }   // vent slits
    if (label && R() < .3) { g.fillStyle = shade(base, 1.25); g.fillRect(x + pw * .62, y + ph * .72, pw * .26, ph * .08); g.fillStyle = shade(base, .6); g.fillRect(x + pw * .64, y + ph * .745, pw * .16, ph * .025); }
  }
  g.globalAlpha = 1; return tx(c, rep);
}
function tileFloorTex({ base = '#4b5a80', n = 4, rep = [1, 1], seed = 2 } = {}) {
  const S2 = 1024, [c, g] = cv(S2, S2), R = rng(seed), s = S2 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { g.fillStyle = shade(base, .9 + R() * .2); g.fillRect(i * s, j * s, s, s); }
  for (let k = 0; k < 300; k++) { g.globalAlpha = .1; g.fillStyle = shade(base, .85 + R() * .3); g.beginPath(); g.arc(R() * S2, R() * S2, 10 + R() * 40, 0, 6.29); g.fill(); }
  g.globalAlpha = .9; g.fillStyle = shade(base, .55);
  for (let i = 0; i <= n; i++) { g.fillRect(i * s - 2, 0, 4, S2); g.fillRect(0, i * s - 2, S2, 4); }
  g.globalAlpha = .45; g.fillStyle = shade(base, 1.18); for (let i = 0; i < n; i++) { g.fillRect(i * s + 3, 0, 3, S2); g.fillRect(0, i * s + 3, S2, 3); }
  g.globalAlpha = 1; return tx(c, rep);
}
function stripeTex({ a = '#e8b830', b = '#2c2a4a' } = {}) {
  const [c, g] = cv(512, 64); g.fillStyle = a; g.fillRect(0, 0, 512, 64); g.fillStyle = b;
  for (let x = -64; x < 576; x += 64) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 32, 64); g.lineTo(x + 64, 0); g.lineTo(x + 32, 0); g.closePath(); g.fill(); }
  return tx(c);
}
// A facade tile = 4 m x 4 m: two floors, two windows each. Broken and boarded windows, grime under the sills, vines.
function facadeTex({ base = '#7a86a8', seed = 3, vines = .5, glass = '#1f2856' } = {}) {
  const S2 = 512, K = 2, [c, g] = cv(S2 * K, S2 * K), R = rng(seed); g.scale(K, K);
  g.fillStyle = base; g.fillRect(0, 0, S2, S2);
  for (let k = 0; k < 140; k++) { g.globalAlpha = .12; g.fillStyle = shade(base, .85 + R() * .3); g.beginPath(); g.ellipse(R() * S2, R() * S2, 10 + R() * 40, 5 + R() * 20, R() * 3, 0, 6.29); g.fill(); }
  g.globalAlpha = 1;
  for (let f = 0; f < 2; f++) {
    const y0 = f * 256;
    g.fillStyle = shade(base, 1.12); g.fillRect(0, y0 + 236, S2, 20); g.fillStyle = shade(base, .6); g.fillRect(0, y0 + 236, S2, 2); g.fillRect(0, y0 + 254, S2, 2);   // floor band
    for (let w = 0; w < 2; w++) {
      const x0 = 56 + w * 256, wx = 144, wy = 150, top = y0 + 50;
      g.globalAlpha = .35; g.fillStyle = shade(base, .7); g.fillRect(x0 + 10, top + wy + 12, wx - 20, 60 + R() * 50); g.globalAlpha = 1;   // grime streak
      g.fillStyle = shade(base, .78); g.fillRect(x0 - 8, top - 8, wx + 16, wy + 16);
      g.fillStyle = shade(base, 1.2); g.fillRect(x0 - 12, top + wy + 4, wx + 24, 12);                                             // sill
      const r = R();
      if (r < .18) {                                                                                                           // boarded
        g.fillStyle = '#3b3550'; g.fillRect(x0, top, wx, wy);
        for (let k = 0; k < 3; k++) { g.save(); g.translate(x0 + wx / 2, top + 30 + k * 45); g.rotate((R() - .5) * .3); g.fillStyle = shade('#a07850', .85 + R() * .3); g.fillRect(-wx * .6, -14, wx * 1.2, 28); g.fillStyle = '#5a4030'; g.fillRect(-wx * .6, 12, wx * 1.2, 2); g.restore(); }
      } else {
        g.fillStyle = glass; g.fillRect(x0, top, wx, wy);
        g.fillStyle = shade(glass, 1.9); g.globalAlpha = .7;
        g.beginPath(); g.moveTo(x0 + 18, top + wy); g.lineTo(x0 + 60, top); g.lineTo(x0 + 82, top); g.lineTo(x0 + 40, top + wy); g.fill(); g.globalAlpha = 1;   // a reflection streak
        if (r < .55) {                                                                                                         // broken: a jagged hole with shards
          g.fillStyle = '#141432'; g.beginPath(); const cx = x0 + wx * (.3 + R() * .4), cy = top + wy * (.3 + R() * .4);
          for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283, rr = 30 + R() * 45; k ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .9) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .9); }
          g.closePath(); g.fill(); g.strokeStyle = shade(glass, 2.3); g.lineWidth = 2; g.stroke();
        }
        g.fillStyle = shade(base, .55); g.fillRect(x0 + wx / 2 - 3, top, 6, wy); g.fillRect(x0, top + wy * .45, wx, 6);   // mullions
      }
      g.strokeStyle = shade(base, .5); g.lineWidth = 3; g.strokeRect(x0 - 8, top - 8, wx + 16, wy + 16);
    }
  }
  g.strokeStyle = shade(base, .58); g.lineWidth = 2;                                                                      // hairline cracks
  for (let k = 0; k < 5; k++) { let x = R() * S2, y = R() * S2; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (R() - .5) * 40; y += 15 + R() * 20; g.lineTo(x, y); } g.stroke(); }
  if (vines > 0) for (let k = 0; k < Math.round(4 * vines); k++) {                                                        // vines from the top edge
    let x = R() * S2, y = 0; const len = 150 + R() * 330;
    g.strokeStyle = '#2f6a4c'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y);
    const pts = []; while (y < len) { x += Math.sin(y * .05 + k) * 6; y += 8; g.lineTo(x, y); pts.push([x, y]); } g.stroke();
    for (const [px, py] of pts) if (R() < .35) { g.fillStyle = R() < .5 ? '#4f9a62' : '#3d8456'; g.beginPath(); g.ellipse(px + (R() - .5) * 16, py, 9, 5, R() * 3, 0, 6.29); g.fill(); }
  }
  return tx(c);
}
function asphaltTex({ base = '#4a4e6e', rep = [1, 1] } = {}) {
  const S2 = 1024, [c, g] = cv(S2, S2), R = rng(7);
  g.fillStyle = base; g.fillRect(0, 0, S2, S2);
  for (let k = 0; k < 900; k++) { g.globalAlpha = .18; g.fillStyle = shade(base, .8 + R() * .4); g.beginPath(); g.arc(R() * S2, R() * S2, 3 + R() * 14, 0, 6.29); g.fill(); }
  for (let k = 0; k < 4; k++) { g.globalAlpha = .4; g.fillStyle = shade(base, .86); g.fillRect(R() * S2, R() * S2, 120 + R() * 200, 80 + R() * 160); }   // patches
  g.globalAlpha = .9; g.strokeStyle = shade(base, .6); g.lineWidth = 3;
  for (let k = 0; k < 8; k++) { let x = R() * S2, y = R() * S2; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) { x += (R() - .5) * 90; y += (R() - .5) * 90; g.lineTo(x, y); } g.stroke(); }
  g.globalAlpha = .55; g.fillStyle = '#4f8a5a'; for (let k = 0; k < 40; k++) { g.beginPath(); g.ellipse(R() * S2, R() * S2, 6 + R() * 10, 3, R() * 3, 0, 6.29); g.fill(); }   // weeds in the cracks
  g.globalAlpha = 1; return tx(c, rep);
}
function skyTex() {
  const [c, g] = cv(1024, 1024), R = rng(9);
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, D('#070b30')); gr.addColorStop(.32, D('#141c5a')); gr.addColorStop(.47, D('#3a3a8e')); gr.addColorStop(.5, D('#6e5aa8')); gr.addColorStop(.56, D('#2a2450')); gr.addColorStop(1, D('#1a1838'));
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 700; i++) { g.globalAlpha = .3 + R() * .7; g.fillStyle = R() < .2 ? D('#ffe6c8') : D('#eef2ff'); g.beginPath(); g.arc(R() * 1024, R() * 470, .6 + R() * 1.4, 0, 6.29); g.fill(); }
  g.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function earthTex(red) {
  const [c, g] = cv(1024, 512), R = rng(red ? 5 : 5);
  g.fillStyle = D(red ? '#6a1030' : '#2464c8'); g.fillRect(0, 0, 1024, 512);
  for (let k = 0; k < 9; k++) {                                                                  // continents: lumpy blobs (same seed both times)
    const cx = R() * 1024, cy = 110 + R() * 300, rr = 50 + R() * 90;
    g.fillStyle = D(red ? '#ff6a2a' : '#46c27a'); g.beginPath();
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, q = rr * (.7 + R() * .5); i ? g.lineTo(cx + Math.cos(a) * q * 1.3, cy + Math.sin(a) * q) : g.moveTo(cx + Math.cos(a) * q * 1.3, cy + Math.sin(a) * q); }
    g.closePath(); g.fill(); g.strokeStyle = D(red ? '#ffd060' : '#b8f0d0'); g.lineWidth = 3; g.stroke();
  }
  g.strokeStyle = D(red ? '#ff9a7a' : '#9fe8ff', .5); g.lineWidth = 2;
  for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(1024, i * 64); g.stroke(); }
  for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); }
  if (red) { g.strokeStyle = D('#ffe680'); g.lineWidth = 6; for (let k = 0; k < 7; k++) { let x = R() * 1024, y = R() * 512; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (R() - .5) * 120; y += (R() - .5) * 80; g.lineTo(x, y); } g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// a canvas on a plane that is redrawn only when its key changes (never read a position from it)
function screenCard(w, h, pw, draw, { add = false, gain = 1.3, layer = 0 } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), transparent: add, depthWrite: !add, side: THREE.DoubleSide });
  if (add) addBlend(m);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.layers.set(layer);
  mesh.userData.noShadow = true;
  let key = null;
  mesh.paint = (k, ...a) => { if (k === key) return; key = k; draw(g, c.width, c.height, ...a); t.needsUpdate = true; };
  return mesh;
}

// ---------------------------------------------------------------- PROPS
function helmet() {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.25, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), flat('#5aa8c0')); dome.scale.set(1, .9, .95); g.add(dome);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.25, .035, 10, 40), flat('#2c3a60')); rim.rotation.x = Math.PI / 2; g.add(rim);
  const band = new THREE.Mesh(new THREE.TorusGeometry(.215, .016, 8, 40), new THREE.MeshBasicMaterial({ color: HDR(2.6, 1.55, .5) })); band.rotation.x = Math.PI / 2; band.position.y = .1; g.add(band);
  for (const s of [-1, 1]) { const n = cyl(.045, .045, .09, flat('#2c3a60'), s * .2, .1, 0, g, 12); n.rotation.z = Math.PI / 2; }
  cyl(.03, .05, .1, flat('#2c3a60'), 0, .25, 0, g, 12);
  g.traverse(o => { if (o.isMesh) o.userData.noShadow = true; });
  return g;
}
// an upright time capsule: base, glass (on layer 1 so a character inside still shows), lit rings, a cap
function pod({ cyan = HDR(.6, 2.2, 2.6) } = {}) {
  const g = new THREE.Group(), metal = flat('#c8d2e8'), dark = flat('#2c3456');
  cyl(.86, .92, .26, dark, 0, .13, 0, g); cyl(.8, .8, .06, metal, 0, .29, 0, g);
  cyl(.88, .86, .32, dark, 0, 2.5, 0, g); cyl(.6, .82, .14, metal, 0, 2.73, 0, g);
  for (const y of [.36, 2.33]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.78, .04, 8, 48), new THREE.MeshBasicMaterial({ color: cyan })); r.rotation.x = Math.PI / 2; r.position.y = y; r.userData.noShadow = true; g.add(r); }
  for (const a of [0, Math.PI]) box(.09, 2.05, .09, metal, Math.cos(a) * .78, 1.32, Math.sin(a) * .78, g);
  const glassM = new THREE.MeshBasicMaterial({ color: D('#9fe8ff'), transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide });
  const back = new THREE.Mesh(new THREE.CylinderGeometry(.76, .76, 2.0, 32, 1, true, Math.PI * .5, Math.PI), glassM); back.position.y = 1.32; back.layers.set(1); g.add(back);
  const door = new THREE.Group(); g.add(door);
  const front = new THREE.Mesh(new THREE.CylinderGeometry(.77, .77, 2.0, 32, 1, true, -Math.PI * .5, Math.PI), glassM); front.position.y = 1.32; front.layers.set(1); door.add(front);
  const hl = new THREE.Mesh(new THREE.PlaneGeometry(.08, 1.7), addBlend(new THREE.MeshBasicMaterial({ color: '#ffffff', opacity: .25 }))); hl.position.set(-.35, 1.35, .7); hl.rotation.y = -.45; hl.layers.set(1); door.add(hl);
  g.door = door;
  return g;
}
function kiosk(scene, pos, screen) {
  const g = new THREE.Group(); g.position.set(...pos); scene.add(g);
  const m = flat('#4a7a8a'), d = flat('#2c3456');
  box(.55, 1.15, .45, m, 0, .58, 0, g); box(.62, .08, .52, d, 0, 1.2, 0, g); box(.1, .62, .52, d, -.22, 1.46, 0, g);
  screen.position.set(-.28, 1.46, 0); screen.rotation.set(0, -Math.PI / 2, 0); g.add(screen);
  return g;
}

// ---------------------------------------------------------------- LAB (x = 0)
const ADAM_CHAIR = [-1.5, 0, -2.0], JAR = V(.3, 0, -2.6), POD = V(3.6, 0, -4.4), GLOBE = V(0, 2.75, -5.6);
function buildLab(scene) {
  const g = new THREE.Group(); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), painted(tileFloorTex({ base: '#56618e', n: 4, rep: [3.5, 3.5] }))); floor.rotation.x = -Math.PI / 2; floor.position.set(.5, 0, -1); g.add(floor);
  const wallM = (rx) => painted(panelTex({ base: '#6d82bd', cols: 3, rows: 2, rep: [rx, 1.05] }));
  const wall = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 4.4), wallM(w / 3.2)); m.position.set(x, 2.2, z); m.rotation.y = ry; g.add(m); };
  wall(14, .5, -6.5, 0); wall(14, -5.2, -1, Math.PI / 2); wall(14, 6.2, -1, -Math.PI / 2); wall(14, .5, 4.5, Math.PI);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), painted(panelTex({ base: '#3e4878', cols: 4, rows: 4, label: false, rep: [3, 3] }))); ceil.rotation.x = Math.PI / 2; ceil.position.set(.5, 4.4, -1); g.add(ceil);
  // pattern on the walls: a hazard band and a pale rail, both PROUD of the wall; a big round logo on the back wall
  const st = stripeTex(); st.repeat.set(28, 1);
  const rail = flat('#d8e0f4');
  for (const [w, x, z, ry] of [[14, .5, -6.5, 0], [14, -5.2, -1, Math.PI / 2], [14, 6.2, -1, -Math.PI / 2], [14, .5, 4.5, Math.PI]]) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(w, .22), painted(st)); b.position.set(x, .62, z); b.rotation.y = ry; b.translateZ(.05); g.add(b);
    const r = new THREE.Mesh(new THREE.BoxGeometry(w, .07, .12), rail); r.position.set(x, 3.3, z); r.rotation.y = ry; r.translateZ(.06); g.add(r);
  }
  const logo = screenCard(1.6, 1.6, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = D('#e8eefc'); c.beginPath(); c.arc(w / 2, h / 2, w * .46, 0, 6.29); c.fill();
    c.strokeStyle = D('#2c3456'); c.lineWidth = 14; c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, w * .36, 0, 6.29); c.lineWidth = 8; c.stroke();
    c.fillStyle = D('#2c3456'); c.font = '900 92px "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LETHE', w / 2, h / 2 - 8);
    c.font = '700 34px Arial, sans-serif'; c.fillText('PROGRAM', w / 2, h / 2 + 64);
  }, { gain: .95 });
  logo.material.transparent = true; logo.material.alphaTest = .1; logo.paint(1); logo.position.set(-3.3, 2.5, -6.44); g.add(logo);
  // ceiling lamps: the visible key (a warm disc that blooms) over the chair and over the centre
  const lampM = new THREE.MeshBasicMaterial({ color: HDR(2.6, 2.1, 1.4) });
  for (const [x, z] of [[-1.5, -1.7], [0, -3.4]]) {
    cyl(.55, .62, .14, flat('#2c3456'), x, 4.3, z, g); const d = new THREE.Mesh(new THREE.CircleGeometry(.48, 32), lampM); d.rotation.x = Math.PI / 2; d.position.set(x, 4.22, z); g.add(d);
  }
  const hk = new THREE.Group(); g.add(hk); dyn.hookProps = hk;      // chair, helmet, jar: the hook's props (not in the recording)
  // the chair (only a back, a headrest and armrests: nothing crosses the character's card)
  const seatM = flat('#d8dff2'), padM = flat('#3d6fb0');
  box(.9, 1.5, .14, padM, -1.5, .9, -2.35, hk); box(.95, .1, .2, seatM, -1.5, 1.68, -2.35, hk);
  for (const s of [-1, 1]) { box(.1, .55, .5, seatM, -1.5 + s * .55, .28, -2.05, hk); box(.14, .08, .62, padM, -1.5 + s * .55, .58, -2.05, hk); }
  box(1.1, .12, .9, seatM, -1.5, .06, -2.1, hk);
  // the helmet on its pole, the cable to the memory jar
  dyn.labHelmet = helmet(); dyn.labHelmet.scale.setScalar(.82); hk.add(dyn.labHelmet);
  dyn.pole = cyl(.03, .03, 1, flat('#c8d2e8'), 0, 0, 0, g, 8); dyn.pole.userData.noShadow = true;
  // the jar: a pedestal, a glass cylinder on layer 1, a lid, a crack decal
  cyl(.42, .5, .72, flat('#2c3456'), JAR.x, .36, JAR.z, hk); cyl(.36, .36, .06, flat('#c8d2e8'), JAR.x, .75, JAR.z, hk); cyl(.36, .3, .1, flat('#c8d2e8'), JAR.x, 1.5, JAR.z, hk);
  const jg = new THREE.Mesh(new THREE.CylinderGeometry(.31, .31, .7, 32, 1, true), new THREE.MeshBasicMaterial({ color: D('#bff0ff'), transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide }));
  jg.position.set(JAR.x, 1.13, JAR.z); jg.layers.set(1); hk.add(jg);
  dyn.crack = screenCard(.5, .5, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.strokeStyle = D('#f4fbff'); c.lineCap = 'round'; const R = rng(4);
    for (let k = 0; k < 9; k++) { let x = w * .45, y = h * .42, a = k / 9 * 6.283 + R() * .4; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += Math.cos(a) * w * .1; y += Math.sin(a) * h * .1; a += (R() - .5) * .9; c.lineTo(x, y); c.lineWidth = 3; } c.stroke(); }
  }, { add: true, gain: 1.1, layer: 1 });
  dyn.crack.paint(1); dyn.crack.position.set(JAR.x + .02, 1.2, JAR.z + .33); dyn.crack.visible = false; hk.add(dyn.crack);
  const curve = new THREE.CatmullRomCurve3([V(-1.24, 1.26, -2.0), V(-.9, 1.6, -2.25), V(-.3, 1.75, -2.5), V(.15, 1.65, -2.6), V(JAR.x, 1.56, JAR.z)]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, .03, 8, false), flat('#2c3456')); cable.userData.noShadow = true; hk.add(cable); dyn.cable = curve;
  // the console with the ID monitor (portrait) and a waveform monitor
  box(1.5, .82, .7, flat('#c8d2e8'), 2.3, .41, -3.15, g); box(1.56, .06, .76, flat('#2c3456'), 2.3, .85, -3.15, g);
  for (const k of [0, 1, 2]) box(.08, .04, .08, new THREE.MeshBasicMaterial({ color: k === 1 ? HDR(2.4, .5, .4) : HDR(.5, 2.2, 1.2) }), 1.9 + k * .25, .9, -2.9, g);
  dyn.idScreen = screenCard(.56, .8, 360, drawID, { gain: 1.2 }); dyn.idScreen.position.set(2.0, 1.36, -3.36); g.add(dyn.idScreen);
  box(.64, .88, .06, flat('#2c3456'), 2.0, 1.36, -3.4, g);
  const wave = screenCard(.7, .45, 360, (c, w, h) => { c.fillStyle = D('#0c2238'); c.fillRect(0, 0, w, h); c.strokeStyle = D('#6ff0c8'); c.lineWidth = 4; c.beginPath(); for (let x = 0; x < w; x += 4) { const y = h / 2 + Math.sin(x * .07) * Math.sin(x * .013) * h * .3; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); });
  wave.paint(1); wave.position.set(2.75, 1.28, -3.36); g.add(wave); box(.78, .53, .06, flat('#2c3456'), 2.75, 1.28, -3.4, g);
  // the pod (back right) and its year hologram
  dyn.labPod = pod(); dyn.labPod.position.copy(POD); g.add(dyn.labPod);
  dyn.year = screenCard(.86, .32, 512, (c, w, h, yr, k) => {
    c.clearRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = D('#7fefff'); c.font = '900 120px "Arial Black", sans-serif'; c.fillText(String(yr), w / 2, h * .42);
    c.font = '700 34px Arial, sans-serif'; c.fillStyle = D('#c8fbff'); c.fillText(k > .98 ? 'TRANSFER COMPLETE' : 'YEAR  +' + Math.round(k * 500), w / 2, h * .85);
    c.strokeStyle = D('#7fefff', .7); c.lineWidth = 4; c.strokeRect(6, 6, w - 12, h - 12);
  }, { add: true, gain: 1.7, layer: 1 });
  dyn.year.position.set(POD.x, 2.3, POD.z + 1.0); g.add(dyn.year);
  // the globe hologram over its pedestal (cyan; red when the world ends)
  cyl(.5, .62, .5, flat('#2c3456'), GLOBE.x, .25, GLOBE.z, g); cyl(.34, .34, .08, new THREE.MeshBasicMaterial({ color: HDR(.6, 2.2, 2.6) }), GLOBE.x, .53, GLOBE.z, g);
  dyn.globeM = [new THREE.MeshBasicMaterial({ map: earthTex(false), color: HDR(1.15, 1.15, 1.15) }), new THREE.MeshBasicMaterial({ map: earthTex(true), color: HDR(1.35, 1.35, 1.35) })];
  dyn.globe = new THREE.Mesh(new THREE.SphereGeometry(.78, 48, 24), dyn.globeM[0]); dyn.globe.position.copy(GLOBE); dyn.globe.userData.noShadow = true; g.add(dyn.globe);
  dyn.globeBeam = beam(scene, [GLOBE.x, .56, GLOBE.z], [GLOBE.x, 2.2, GLOBE.z], { r0: .3, r1: .75, color: '#7fefff', strength: .35 });
  // lights: blue night of the panels as ambient, two warm spots from the lamps (shadows), cyan from the pod, the globe, the monitors
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#8ea2ff', '#3a3468', 1.25));
  const k1 = keySpot('#ffcf8a', 2.4, [-1.5, 4.2, -1.7], [-1.4, 0, -2.4], .62, { near: .5, far: 9, size: 2048 }); L.add(k1); L.add(k1.target);
  const k2 = keySpot('#ffc47a', 2.0, [0, 4.2, -3.4], [0, 0, -3.8], .75, { near: .5, far: 9, size: 2048 }); L.add(k2); L.add(k2.target);
  const pl = new THREE.PointLight('#5fe0ff', 5, 6, 1.4); pl.position.set(POD.x, 1.5, POD.z + .3); L.add(pl);
  dyn.globeLight = new THREE.PointLight('#5fe0ff', 5, 7, 1.4); dyn.globeLight.position.set(GLOBE.x, 2.4, GLOBE.z + 1); L.add(dyn.globeLight);
  const ml = new THREE.PointLight('#7fd8ff', 2.5, 4, 1.5); ml.position.set(2.3, 1.5, -2.6); L.add(ml);
  const jl = new THREE.PointLight('#ffb860', 2.5, 3, 1.5); jl.position.set(JAR.x, 1.2, JAR.z + .4); L.add(jl);
  scene.add(L); sets.lab = { g, L };
  shadows(g);
  [dyn.idScreen, wave, logo].forEach(m => { m.castShadow = false; m.receiveShadow = false; });
}
function drawID(c, w, h, p) {
  c.fillStyle = D('#0d2440'); c.fillRect(0, 0, w, h);
  c.fillStyle = D('#163a5e'); c.fillRect(0, 0, w, 62); c.fillStyle = D('#8ff2ff'); c.font = '900 34px "Arial Black", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('SUBJECT 07', 20, 32);
  // the photo: a little egg-head with dark hair
  c.fillStyle = D('#26507a'); c.fillRect(70, 86, 220, 220);
  c.fillStyle = D('#ffffff'); c.beginPath(); c.ellipse(180, 210, 74, 68, 0, 0, 6.29); c.fill(); c.strokeStyle = D('#2a1a2c'); c.lineWidth = 6; c.stroke();
  c.fillStyle = D('#3a2630'); c.beginPath(); c.ellipse(180, 160, 74, 30, 0, Math.PI, 0); c.fill();
  c.fillStyle = D('#2a1a2c'); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(180 + s * 26, 208, 9, 11, 0, 0, Math.PI); c.fill(); c.fillRect(180 + s * 26 - 12, 205, 24, 4); }
  c.fillRect(162, 240, 36, 4);
  c.fillStyle = D('#8ff2ff'); c.font = '700 26px Arial, sans-serif';
  [['NAME', 'J. ADLER'], ['BORN', '1991'], ['ID', '07-4471-K'], ['STATUS', 'ACTIVE']].forEach(([a, b], i) => { c.fillStyle = D('#5fb8d8'); c.fillText(a, 22, 352 + i * 40); c.fillStyle = D('#dffaff'); c.fillText(b, 140, 352 + i * 40); });
  if (p > 0) {                                                                       // the erase: a scan line runs down, static above it
    const y = p * h, R = rng(Math.round(p * 40) + 3);
    c.fillStyle = D('#0d2440'); c.fillRect(0, 62, w, Math.max(0, y - 62));
    for (let i = 0; i < 260 * p; i++) { c.fillStyle = D(R() < .5 ? '#3a6a9a' : '#1d3a5c'); c.fillRect(R() * w, 62 + R() * Math.max(0, y - 62), 6 + R() * 30, 3); }
    c.fillStyle = D('#ff5a6a'); c.fillRect(0, y - 4, w, 8);
    if (p > .55) { c.fillStyle = D('#ff5a6a'); c.font = '900 46px "Arial Black", sans-serif'; c.textAlign = 'center'; c.fillText('ERASED', w / 2, 200); c.font = '700 26px Arial, sans-serif'; c.fillText('IDENTITY: NONE', w / 2, 250); }
  }
}

// ---------------------------------------------------------------- CITY (x = 200)
const CX = 200, CPOD = V(200.6, 0, 1.0), SCREEN = V(193.12, 7.4, -13), KIOSK = [204.75, 0, -12], MOONDIR = V(.12, -.42, .9).normalize();
const MAN = { screen: [201.3, 0, -6.2], who: [201.3, 0, -6.2], term: [203.78, 0, -12.45], hero: [200.5, 0, -17] };
function buildCity(scene) {
  const g = new THREE.Group(); scene.add(g);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 90), painted(asphaltTex({ rep: [1.5, 16] }))); road.rotation.x = -Math.PI / 2; road.position.set(CX, 0, -25); g.add(road);
  for (let z = 8; z > -70; z -= 4) { const d = new THREE.Mesh(new THREE.PlaneGeometry(.14, 1.8), flat('#cfc8a8')); d.rotation.x = -Math.PI / 2; d.position.set(CX, .012, z); g.add(d); }
  const swM = painted(stoneTex({ base: '#7f86a6', bw: 128, bh: 128, rep: [1, 20] }));
  for (const s of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(3, .16, 90), swM); sw.position.set(CX + s * 5.5, .08, -25); g.add(sw);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(.18, .2, 90), flat('#a8aec8')); curb.position.set(CX + s * 4.05, .1, -25); g.add(curb);
  }
  // buildings: cool facades (blue, violet, teal, grey) so the warm pools read; creatures crawl on the street faces
  const bases = ['#7a86b8', '#8a7aa8', '#6a98a6', '#9a9ab8', '#7aa0b0', '#a08ab0'], R = rng(31);
  dyn.facades = [];
  for (const s of [-1, 1]) {
    let z = 8;
    while (z > -64) {
      const w = 7 + Math.floor(R() * 3) * 2, h = [12, 16, 20, 24, 28, 32][Math.floor(R() * 6)], d = 10;
      const base = bases[Math.floor(R() * bases.length)], t = facadeTex({ base, seed: Math.floor(R() * 1000), vines: .3 + R() * .7 });
      const mats = [0, 1, 2, 3, 4, 5].map(i => { const c = t.clone(); c.needsUpdate = true; c.repeat.set((i < 2 ? d : w) / 4, h / 4); return painted(c); });
      mats[2] = flat(shade(base, .8)); mats[3] = flat(shade(base, .7));
      const b = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), mats); b.position.set(CX + s * (7 + d / 2), h / 2, z - w / 2); g.add(b);
      const cor = new THREE.Mesh(new THREE.BoxGeometry(d + .5, .45, w + .3), flat(shade(base, 1.15))); cor.position.set(b.position.x - s * .25, h + .22, b.position.z); g.add(cor);   // cornice
      dyn.facades.push({ s, x: CX + s * 7, z0: z - w, z1: z, h });
      z -= w + 1.2;
    }
  }
  // far skyline at the end of the street (fog swallows it)
  for (let i = 0; i < 14; i++) { const w = 6 + R() * 8, h = 18 + R() * 40; const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 8), flat(bases[i % 6])); b.position.set(CX + (i - 7) * 9 + R() * 3, h / 2, -95 - R() * 25); g.add(b); }
  // sky dome, moon
  const sky = new THREE.Mesh(new THREE.SphereGeometry(190, 48, 24), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.position.set(CX, -20, -20); sky.userData.noShadow = true; g.add(sky);
  const moonP = V(CX, 0, -20).addScaledVector(MOONDIR, -160);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshBasicMaterial({ color: HDR(1.7, 1.8, 2.1), fog: false })); moon.position.copy(moonP); moon.lookAt(CX, 2, 0); g.add(moon);
  const mc = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), new THREE.MeshBasicMaterial({ color: HDR(1.3, 1.4, 1.75), fog: false })); mc.position.copy(moonP).add(V(2.5, 2, 2)); mc.lookAt(CX, 2, 0); g.add(mc);   // a crater
  dyn.moonGlow = glow(scene, moonP.toArray(), '#9fb0ff', 60, .55); dyn.moonGlow.material.fog = false;
  // the crashed pod, its door open: the warm pool of the wake-up
  dyn.cityPod = pod({ cyan: HDR(2.6, 1.6, .6) }); dyn.cityPod.position.copy(CPOD); dyn.cityPod.rotation.set(-.05, -.35, .04); g.add(dyn.cityPod);
  dyn.cityPod.door.rotation.y = 2.2;
  // two fire barrels (warm, flickering) and some rubble
  dyn.fires = [];
  for (const [x, z] of [[204.2, -7.4], [196.6, -19.5]]) {
    cyl(.32, .3, .9, flat('#8a4a3a'), x, .45, z, g); for (const y of [.2, .7]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.33, .025, 6, 24), flat('#5a3030')); r.rotation.x = Math.PI / 2; r.position.set(x, y, z); g.add(r); }
    const fl = new THREE.Mesh(new THREE.ConeGeometry(.24, .6, 12), new THREE.MeshBasicMaterial({ color: HDR(3.2, 1.7, .45) })); fl.position.set(x, 1.18, z); fl.userData.noShadow = true; g.add(fl);
    const pl = new THREE.PointLight('#ffa050', 9, 11, 1.3); pl.position.set(x, 1.5, z); dyn.fires.push({ fl, pl, x, z });
  }
  for (let i = 0; i < 30; i++) { const s = .2 + R() * .6, b = new THREE.Mesh(new THREE.BoxGeometry(s, s * .6, s * .8), flat(shade('#8a8aa8', .7 + R() * .4))); b.position.set(CX + (R() < .5 ? -1 : 1) * (2.5 + R() * 4), s * .3, 4 - R() * 55); b.rotation.set(R(), R() * 3, R()); g.add(b); }
  for (const [x, z, r] of [[197.4, -3.5, .3], [202.8, -24, -.4], [198.2, -30, .1]]) {                 // abandoned cars: low boxes with a cabin
    const cg = new THREE.Group(); cg.position.set(x, 0, z); cg.rotation.y = r; g.add(cg);
    const col = ['#b85a4a', '#4a7ab0', '#c8a050'][Math.floor(R() * 3)];
    box(1.8, .6, 4, flat(col), 0, .55, 0, cg); box(1.6, .55, 2, flat(shade(col, .85)), 0, 1.12, -.2, cg); box(1.5, .45, 1.9, flat('#2a3460'), 0, 1.13, -.2, cg).scale.set(1.08, .8, 1.02);
    for (const [a, b] of [[-.9, 1.3], [.9, 1.3], [-.9, -1.3], [.9, -1.3]]) { const w = cyl(.32, .32, .25, flat('#2c2a40'), a, .32, b, cg, 16); w.rotation.z = Math.PI / 2; }
  }
  // the broken screen on the left facade
  const fr = box(.3, 3.1, 4.6, flat('#2c3456'), SCREEN.x - .1, SCREEN.y, SCREEN.z, g);
  dyn.screen = screenCard(4.2, 2.7, 1024, drawScreen, { gain: 1.45 }); dyn.screen.position.copy(SCREEN).add(V(.07, 0, 0)); dyn.screen.rotation.y = Math.PI / 2; g.add(dyn.screen);
  for (const dz of [-1.6, 1.6]) box(.12, 6, .12, flat('#3c4466'), SCREEN.x - .05, SCREEN.y - 4.3, SCREEN.z + dz, g);
  // the terminal where he finds the recording
  dyn.term = screenCard(.46, .54, 300, drawTerm, { gain: 1.35 }); kiosk(g, KIOSK, dyn.term);
  // lights: the moon (cool key, shadows) against the warm pools
  const L = new THREE.Group();
  L.add(new THREE.HemisphereLight('#7c88f0', '#40366e', 1.35));
  const mpos = V(CX, 0, -16).addScaledVector(MOONDIR, -70);
  const moonL = keySpot('#a8b8ff', 2.3, mpos.toArray(), [CX, 0, -16], .42, { near: 30, far: 130, size: 4096 }); L.add(moonL); L.add(moonL.target);
  const pl = new THREE.PointLight('#ffb060', 10, 9, 1.3); pl.position.set(CPOD.x, 1.6, CPOD.z + .4); L.add(pl); dyn.podLight = pl;
  for (const f of dyn.fires) L.add(f.pl);
  dyn.redL = new THREE.PointLight('#ff3a5a', 0, 12, 1.4); dyn.redL.position.set(SCREEN.x + 1.6, SCREEN.y, SCREEN.z); L.add(dyn.redL);
  dyn.termL = new THREE.PointLight('#6fe8ff', 2.2, 3, 1.5); dyn.termL.position.set(KIOSK[0] - .7, 1.5, KIOSK[2]); L.add(dyn.termL);
  dyn.heroRed = new THREE.PointLight('#ff3040', 0, 9, 1.3); dyn.heroRed.position.set(MAN.hero[0] + 1.8, 2.2, MAN.hero[2] - 1.2); L.add(dyn.heroRed);
  scene.add(L); sets.city = { g, L };
  shadows(g);
  sky.castShadow = sky.receiveShadow = false; moon.castShadow = false;
  // the city's helmet, carried by the hooded pair at the end
  dyn.cityHelmet = helmet(); dyn.cityHelmet.scale.setScalar(1.15); scene.add(dyn.cityHelmet);
}
function drawScreen(c, w, h, n, flick, glitch) {
  c.fillStyle = D(n > 0 ? '#1c0c22' : '#141a2e'); c.fillRect(0, 0, w, h);
  const R = rng(17 + glitch);
  for (let i = 0; i < 70; i++) { c.fillStyle = D(R() < .5 ? '#2a2a48' : '#20203a'); c.fillRect(R() * w, R() * h, 20 + R() * 160, 3 + R() * 5); }   // static
  for (let y = 0; y < h; y += 6) { c.fillStyle = D('#000010', .18); c.fillRect(0, y, w, 2); }
  const words = [['DO NOT', 0], ['LET HIM', 2], ['REMEMBER.', 4]], parts = ['DO', 'NOT', 'LET', 'HIM', 'REMEMBER.'];
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 150px "Arial Black", sans-serif';
  const shown = parts.slice(0, n);
  const lines = [shown.slice(0, 2).join(' '), shown.slice(2, 4).join(' '), shown.slice(4).join(' ')];
  lines.forEach((l, i) => {
    if (!l) return; const y = h * (.22 + i * .29), dx = glitch && i === (glitch % 3) ? (glitch % 2 ? 18 : -14) : 0;
    c.fillStyle = D('#5a0a1e'); c.fillText(l, w / 2 + 6 + dx, y + 6);
    c.fillStyle = D(flick ? '#c02040' : '#ff3a52'); c.fillText(l, w / 2 + dx, y);
  });
  void words;
  // cracks from an impact at the upper right
  const Rc = rng(5); c.strokeStyle = D('#dde6ff', .85); c.lineCap = 'round';
  for (let k = 0; k < 13; k++) { let x = w * .78, y = h * .22, a = k / 13 * 6.283 + Rc() * .3; c.lineWidth = 6; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += Math.cos(a) * w * .06; y += Math.sin(a) * w * .06; a += (Rc() - .5) * .6; c.lineTo(x, y); c.lineWidth = 3; } c.stroke(); }
  c.fillStyle = D('#0e0a18'); c.beginPath(); c.arc(w * .78, h * .22, 26, 0, 6.29); c.fill();
}
function drawTerm(c, w, h, mode, k) {
  c.fillStyle = D('#0c2030'); c.fillRect(0, 0, w, h);
  const R = rng(3 + Math.round(k * 20));
  if (mode === 0) { c.fillStyle = D('#7fefff'); c.font = '700 22px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('NO SIGNAL', w / 2, h / 2); }
  else {
    c.fillStyle = D('#7fefff'); c.beginPath(); c.moveTo(w * .4, h * .35); c.lineTo(w * .64, h * .5); c.lineTo(w * .4, h * .65); c.closePath(); c.fill();
    c.font = '700 20px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('LAB_REC_0047', w / 2, h * .82); c.fillStyle = D('#ff4a5a'); c.fillText('● REC 2026', w / 2, h * .14);
    for (let i = 0; i < 400 * k; i++) { c.fillStyle = D(R() < .5 ? '#dff8ff' : '#5a8aa8'); c.fillRect(R() * w, R() * h, 2 + R() * 10, 2); }
  }
}

// ---------------------------------------------------------------- CREATURES (drawn cards, layer 1, eyes bloom)
function creatureCanvas(v, state) {
  const [c, g] = cv(256, 256), R = rng(40 + v);
  const cx = 128, cy = 140, rr = 70 + v * 4;
  g.lineCap = g.lineJoin = 'round';
  for (let k = 0; k < 6; k++) {                                                    // legs / tendrils
    const a = (k / 6) * Math.PI + (R() - .5) * .3, x0 = cx + Math.cos(a) * rr * .6, y0 = cy + Math.sin(a) * rr * .3 + 20;
    g.strokeStyle = PLUM; g.lineWidth = 16; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + Math.cos(a) * 50, y0 + 10, x0 + Math.cos(a) * 70, y0 + 60 + R() * 20); g.stroke();
    g.strokeStyle = D('#2a2244'); g.lineWidth = 8; g.stroke();
  }
  const body = () => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, q = rr * (1 + .1 * Math.sin(a * (3 + v) + v) + .06 * Math.sin(a * 7)); const x = cx + Math.cos(a) * q * 1.05, y = cy + Math.sin(a) * q * .82; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
  body(); const gr = g.createLinearGradient(0, cy - rr, 0, cy + rr); gr.addColorStop(0, D('#4a3e74')); gr.addColorStop(1, D('#1e1834')); g.fillStyle = gr; g.fill();
  g.strokeStyle = PLUM; g.lineWidth = 9; g.stroke();
  g.save(); body(); g.clip(); g.fillStyle = D('#6a5a9a', .5); g.beginPath(); g.ellipse(cx - rr * .3, cy - rr * .5, rr * .45, rr * .18, -.3, 0, 6.29); g.fill(); g.restore();   // a sheen
  const n = [2, 3, 4, 5][v % 4], eyes = [];
  for (let i = 0; i < n; i++) eyes.push([cx + (i - (n - 1) / 2) * (n > 3 ? 30 : 40) + (R() - .5) * 8, cy - 14 + (i % 2) * 16 - (v % 2) * 8, 12 + R() * 6]);
  for (const [x, y, r] of eyes) {
    if (state === 1) { g.strokeStyle = D('#ffd84a'); g.lineWidth = 5; g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x, y + 6, x + r, y); g.stroke(); continue; }
    if (state === 2) { g.fillStyle = D('#fff6e0'); g.beginPath(); g.arc(x, y, r * 1.35, 0, 6.29); g.fill(); g.strokeStyle = PLUM; g.lineWidth = 4; g.stroke(); g.fillStyle = PLUM; g.beginPath(); g.arc(x, y, r * .3, 0, 6.29); g.fill(); continue; }
    g.fillStyle = D('#ffd84a'); g.beginPath(); g.ellipse(x, y, r, r * 1.15, 0, 0, 6.29); g.fill(); g.strokeStyle = PLUM; g.lineWidth = 4; g.stroke();
    g.fillStyle = PLUM; g.beginPath(); g.ellipse(x, y, r * .22, r * .85, 0, 0, 6.29); g.fill();
  }
  if (state === 2) { g.strokeStyle = D('#fff6e0'); g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 26, cy + 34); for (let i = 1; i <= 6; i++) g.lineTo(cx - 26 + i * 9, cy + 34 + (i % 2 ? -7 : 7)); g.stroke(); }
  else if (v % 2 === 0) { g.fillStyle = D('#2a0f22'); g.beginPath(); g.ellipse(cx, cy + 34, 28, 10, 0, 0, 6.29); g.fill(); g.fillStyle = D('#f0ecff'); for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(cx + i * 10 - 4, cy + 26); g.lineTo(cx + i * 10 + 4, cy + 26); g.lineTo(cx + i * 10, cy + 36); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildCreatures(scene) {
  const MAT = [0, 1, 2, 3].map(v => [0, 1, 2].map(s => new THREE.SpriteMaterial({ map: creatureCanvas(v, s), color: HDR(1.45, 1.45, 1.45), transparent: true, alphaTest: .1, fog: false })));
  dyn.cMat = MAT; dyn.creatures = [];
  const R = rng(77);
  for (const f of dyn.facades) {
    const n = Math.round((f.z1 - f.z0) * f.h / 26);
    for (let i = 0; i < n; i++) {
      const z = f.z0 + .6 + R() * (f.z1 - f.z0 - 1.2), y = 1.4 + R() * Math.min(f.h - 2, 15), v = Math.floor(R() * 4);
      if (f.s < 0 && Math.abs(z - SCREEN.z) < 2.6 && Math.abs(y - SCREEN.y) < 2.2) continue;     // keep the screen clear
      const sp = new THREE.Sprite(MAT[v][0]); const sc = .9 + R() * 1.3;
      sp.position.set(f.x - f.s * (.35 + R() * .15), y, z); sp.scale.setScalar(sc); sp.layers.set(1); scene.add(sp);
      dyn.creatures.push({ sp, v, sc, base: sp.position.clone(), ph: R() * 6.28, seed: i * 7 + v, side: f.s });
    }
  }
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  adam: { hat: 'hair', hairColor: '#3a2630', cloth: '#e0783a', pocket: true, buttons: '#f2d8a8', height: 1.74 },
  adamSit: { hat: 'hair', hairColor: '#3a2630', cloth: '#e0783a', body: 'sit', height: 1.22 },
  b1: { cloth: '#e8f0f4', clothDark: '#a9b4d6', glasses: true, hat: 'hair', hairColor: '#8a8aa0', mustache: '#8a8aa0', buttons: '#7a8ab8', height: 1.7, pocket: true },
  b2: { cloth: '#e8f0f4', clothDark: '#a9b4d6', glasses: true, buttons: '#7a8ab8', height: 1.6, headW: 262, headH: 248 },
  b3: { cloth: '#e8f0f4', clothDark: '#a9b4d6', hat: 'hair', hairColor: '#7a4a2a', buttons: '#7a8ab8', height: 1.66 },
  b4: { cloth: '#e8f0f4', clothDark: '#a9b4d6', glasses: true, mustache: true, hat: 'hair', hairColor: '#2e2026', buttons: '#7a8ab8', height: 1.74 },
  hood1: { hat: 'hood', hatBack: true, hatColor: '#2f6a74', cloth: '#2f6a74', glasses: true, height: 1.72, collar: false },
  hood2: { hat: 'hood', hatBack: true, hatColor: '#6a4a8a', cloth: '#6a4a8a', height: 1.66, collar: false },
};

// ---------------------------------------------------------------- CAMERA (seconds come from words)
function cameraPath() {
  const t = W;
  const keys = [
    // hook: the helmet takes his memories -> his ID is wiped -> whip: the pod, the year rolls 500 on
    { t: 0, pos: [-.92, 1.15, -.05], look: [-1.32, 1.05, -2.0], fov: 45, creep: .3, drift: .05 },
    { t: t('erased') + .12, dur: .34, move: 'whip', pos: [2.02, 1.38, -2.05], look: [2.0, 1.36, -3.36], fov: 44, creep: .3, drift: .04 },
    { t: t('sent') + .05, dur: .32, move: 'whip', pos: [3.42, 1.85, -1.5], look: [3.45, 1.95, -4.4], fov: 54, creep: .32 },
    { t: t('But') + .55, dur: .9, pos: [.1, 1.2, -1.15], look: [.32, 1.12, -3.2], fov: 50, creep: .28 },
    // the city: he wakes, pull back to an empty street, the skyline, the creatures, the screen
    { t: t('When') + .05, dur: .34, move: 'whip', pos: [201.7, 1.55, 4.7], look: [200.75, 1.42, 1.3], fov: 50, creep: .25 },
    { t: t('gone.') + .45, dur: 1.4, pos: [202.6, 4.6, 9.8], look: [200.3, 2.6, -6], fov: 56, creep: .25 },
    { t: t('abandoned.') + .55, dur: 1.0, pos: [199.0, 23, 15], look: [200.5, 9.5, -40], fov: 56, creep: .27 },
    { t: t('covered') + .3, dur: 1.0, pos: [198.6, 5.0, -1.2], look: [193.3, 6.6, -9.5], fov: 54, creep: .3 },
    { t: t('only') + .3, dur: 1.1, pos: [202.9, 1.6, -2.2], look: [197.6, 3.9, -11.5], fov: 58, creep: .26 },
    { t: t('DO') + .25, dur: 1.2, pos: [198.6, 5.6, -8.4], look: [193.12, 7.3, -13], fov: 46, creep: .3 },
    { t: t.after('He', 'REMEMBER.') + .02, dur: .3, move: 'whip', pos: [201.95, 1.55, -3.55], look: [201.3, 1.42, -6.2], fov: 46, creep: .28 },
    { t: t('Why') + .6, dur: .7, pos: [199.9, 1.35, -3.0], look: [203.3, 2.2, -9.5], fov: 54, creep: .27 },
    { t: t('Then') + .4, dur: 1.0, pos: [202.2, 1.55, -9.4], look: [204.1, 1.4, -12.2], fov: 50, creep: .28 },
    { t: t('recording.') + .45, dur: .6, pos: [203.55, 1.46, -11.85], look: [204.47, 1.46, -12.0], fov: 38, creep: .35 },
    // the recording: the lab again, with him in it
    { t: t('It') + .05, dur: .34, move: 'whip', pos: [.15, 1.75, 2.3], look: [-.1, 1.45, -3.6], fov: 50, creep: .27 },
    { t: t('screamed:') + .2, dur: .8, pos: [.95, 1.5, -.95], look: [1.15, 1.42, -2.8], fov: 46, creep: .3 },
    { t: t('HE\'S', 2) - .02, dur: .3, move: 'whip', pos: [-.05, 1.62, -.75], look: [-.1, 1.8, -4.6], fov: 54, creep: .3 },
    // back in the city: the memories rush back
    { t: t('Suddenly') + .05, dur: .34, move: 'whip', pos: [202.75, 1.52, -10.0], look: [203.78, 1.45, -12.45], fov: 48, creep: .27 },
    { t: t.after('He', 'back.') + .2, dur: .9, pos: [203.15, 1.55, -10.95], look: [203.78, 1.52, -12.45], fov: 44, creep: .3 },
    { t: t('wasn\'t') + .3, dur: 1.1, pos: [200.2, .6, -13.9], look: [200.5, 1.78, -17], fov: 54, creep: .26 },
    { t: t('now,') + .2, dur: 1.2, pos: [200.4, 2.35, -11.2], look: [200.5, 1.45, -18], fov: 52, creep: .25 },
    { t: t.after('Because', 'again.') + .25, dur: 1.1, pos: [200.5, 8.5, -3.8], look: [200.5, 5.6, -22], fov: 58, creep: .25 },
    { t: t('that\'s') + .15, dur: .9, pos: [200.95, 1.78, -13.9], look: [200.5, 1.7, -17], fov: 50, creep: .32 },
  ];
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(t('future.') + .05, .8); cp.kick(t('mistake.') + .05, .8); cp.kick(t('REMEMBER.') + .03, .9);
  cp.kick(t('EXPERIMENT...') + .02, 1.0); cp.kick(t('ENDED!') + .02, 1.1); cp.kick(t('destroyed') + .05, 1.0); cp.kick(t('took', 2) + .1, .7);
  return cp;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  C = ctx; W = wordTimes(ctx.words); groups = groupWords(ctx.words);
  DUR = Math.ceil((ctx.words[ctx.words.length - 1].end + .6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#1a1f3a');
  dyn.fog = new THREE.Fog('#2a2c5e', 34, 150);
  buildLab(scene); buildCity(scene); buildCreatures(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.armA = new Arm3D(scene, cast.hood1); dyn.armB = new Arm3D(scene, cast.hood2);
  // memory orbs: warm specks of light that leave along the cable / swirl in the jar / rush back into his head
  smokes.orbs = new Smoke(scene, { color: '#ffcf70', maxPoints: 1600, H: ctx.H, additive: true, near: .5 });
  const outOn = t => t < W('erased') + .5 || (t > W('took', 2) + .25);
  smokes.orbs.wisps.push({ n: 34, size: .045, alpha: 1, speed: .42, on: outOn, path: (u, t) => {
    if (t < 10) { const p = dyn.cable.getPoint(u); return [p.x + Math.sin(u * 30 + t * 6) * .03, p.y + .05 + Math.cos(u * 23 + t * 5) * .03, p.z]; }
    const h = dyn.cityHelmet.position; return [h.x + Math.sin(u * 9 + t * 3) * .3 * u, h.y + .2 + u * 1.6, h.z + Math.cos(u * 7 + t * 2) * .25 * u];
  } });
  smokes.orbs.wisps.push({ n: 40, size: .03, alpha: .95, speed: .12, on: t => t < W('When'), path: (u, t, i) => {
    const a = u * 6.283 * 2 + t * 1.5 + i, r = .1 + .14 * hash(i, 1);
    return [JAR.x + Math.cos(a) * r, .85 + u * .55, JAR.z + Math.sin(a) * r];
  } });
  for (let k = 0; k < 28; k++) {                                                    // the rush back: from all around into the head
    const az = hash(k, 2) * 6.283, el = (hash(k, 3) - .3) * 1.4, dist = 2.2 + hash(k, 4) * 2;
    smokes.orbs.wisps.push({ n: 9, size: .04, alpha: 1, speed: .6 + hash(k, 5) * .4, seed: k,
      on: t => t > W('Suddenly') - .1 && t < W('everything.') + .4,
      path: (u, t) => { const h = dyn.head || V(); const e = u ** 1.6, s = (1 - e) * dist; return [h.x + Math.cos(az + e * 2) * Math.cos(el) * s, h.y + Math.sin(el) * s, h.z + Math.sin(az + e * 2) * Math.cos(el) * s]; } });
  }
  dyn.escape = glow(scene, [0, 0, 0], '#ffcf70', .3, 1); dyn.escapeCore = new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 8), new THREE.MeshBasicMaterial({ color: HDR(3, 2.3, 1.1) })); dyn.escapeCore.layers.set(1); scene.add(dyn.escapeCore);
  // steam from the pod, smoke from the barrels, dust in the moonlight
  smokes.steam = new Smoke(scene, { color: '#d8d4e8', maxPoints: 500, H: ctx.H, near: .8 });
  smokes.steam.wisps.push({ n: 90, size: .22, alpha: .22, speed: .3, on: t => t > W('When') - .5 && t < W('abandoned.') + 2, fade: t => 1 - ramp(t, W('humanity'), W('Every', 1) + .5) * .6,
    path: (u, t, i) => [CPOD.x + .3 + Math.sin(u * 5 + i) * .4 * u, .3 + u * 2.6, CPOD.z + .6 + u * .8 + Math.cos(u * 4 + t) * .2] });
  smokes.fire = new Smoke(scene, { color: '#9a8aa8', maxPoints: 300, H: ctx.H });
  for (const [i, f] of dyn.fires.entries()) smokes.fire.wisps.push({ n: 60, size: .35, alpha: .25, speed: .12, seed: i, on: t => t > 7,
    path: (u, t) => [f.x + Math.sin(u * 6 + t + i) * .3 * u, 1.4 + u * 5, f.z + Math.cos(u * 5 + t) * .25 * u] });
  smokes.dust = new Smoke(scene, { color: '#dfe6ff', maxPoints: 400, H: ctx.H, additive: true, near: 2 });
  smokes.dust.wisps.push({ n: 260, size: .02, alpha: .4, speed: .03, on: t => t > 7, path: (u, t, i) =>
    [CX + (hash(i, 1) - .5) * 12 + Math.sin(t * .4 + i) * .2, .3 + hash(i, 2) * 6 + (u - .5) * .4, -20 + hash(i, 3) * 26] });
  dyn.cam = cameraPath();
  // sound cues for mix.py (this story's own mix: stories/unutulan/mix.py)
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  const T = W;
  for (const [n, w] of [['hook', 0], ['city', T('When')], ['rec', T('It')], ['reveal', T('Suddenly')], ['dark', T('destroyed')], ['end', T('that\'s')]]) cue(w, 'section', { name: n });
  cue(0, 'hum', { dur: T('When') }); cue(0, 'drain', { dur: T('erased') + .5 });
  for (const w of [['erased', 1], ['sent', 1], ['When', 1], ['It', 1], ['HE\'S', 2], ['Suddenly', 1]]) cue(T(...w) - .15, 'whoosh');
  cue(T.after('He', 'REMEMBER.') - .15, 'whoosh'); cue(T('erased') + .3, 'glitch', { dur: 1.1 }); cue(T('500') - .1, 'rise', { dur: T('future.') - T('500') + .15 }); cue(T('future.') + .05, 'boom');
  cue(T('mistake.') + .05, 'crack'); cue(T('woke'), 'hiss', { dur: 2.2 }); cue(T('When'), 'wind', { dur: T('It') - T('When') });
  cue(T('creatures.', 1) - .1, 'chitter', { dur: 1.6 }); cue(T('DO'), 'glitch', { dur: .5 }); cue(T('REMEMBER.'), 'boom', { g: .7 });
  cue(T('recording.') + .2, 'glitch', { dur: .9 }); cue(T('It') - .1, 'tape', { dur: T('Suddenly') - T('It') });
  cue(T('EXPERIMENT...'), 'boom', { g: .8 }); cue(T('ENDED!'), 'boom');
  cue(T('Suddenly') - .2, 'rise', { dur: T('back.') - T('Suddenly') + .3 }); cue(T('everything.') + .1, 'boom', { g: .7 });
  cue(T('destroyed') + .05, 'boom'); cue(T('now,') - .2, 'heart', { dur: T.after('Because', 'again.') - T('now,') });
  cue(T('running'), 'chitter', { dur: 1.8 }); cue(T('took', 2), 'drain', { dur: DUR - T('took', 2) });
}

// ---------------------------------------------------------------- PER FRAME
const vis = (set, on) => { sets[set].g.visible = on; sets[set].L.visible = on; };
const NIGHT = '#d6d1f2', LAB = '#dcdaf2';
export function frame(t, ctx) {
  const { cam, env, scene } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const where = cam.position.x < 100 ? 'lab' : 'city';
  const T = W, A = (w, n) => W(w, n) - 2 / FPS;                   // acting lands two frames BEFORE the word
  const rec = where === 'lab' && t > T('Then');                    // the lab seen as the old recording
  for (const s of ['lab', 'city']) vis(s, s === where);
  scene.fog = where === 'city' ? dyn.fog : null;
  for (const c of dyn.creatures) c.sp.visible = where === 'city';
  dyn.cityHelmet.visible = false; dyn.globeBeam.visible = where === 'lab'; dyn.moonGlow.visible = where === 'city';
  dyn.escape.visible = dyn.escapeCore.visible = false;
  for (const c of Object.values(cast)) c.hide();
  dyn.armA.hide(); dyn.armB.hide();
  const tint = FACE[rec ? 'rec' : where].map((v, i) => v / GRADE[rec ? 'rec' : where][i]);
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  let look;

  if (where === 'lab') {
    // ---- lab dynamics
    const erase = lin(t, T('erased') + .2, T('identity,') + .55);
    dyn.idScreen.paint(rec ? 'r' : Math.round(erase * 24), rec ? 0 : erase);
    const yk = ramp(t, T('500'), T('future.') + .1);
    dyn.year.visible = !rec && t > T('sent') - .3 && t < T('But') + .3;
    if (dyn.year.visible) dyn.year.paint(Math.round(yk * 500), 2026 + Math.round(yk * 500), yk);
    dyn.labPod.door.rotation.y = 0;
    const ended = rec && t > T('ENDED!') - .02;
    dyn.globe.material = dyn.globeM[ended ? 1 : 0]; dyn.globe.rotation.y = t * .5; dyn.globe.scale.setScalar(ended ? 1 + .06 * Math.exp(-(t - T('ENDED!')) * 5) : 1);
    dyn.globeLight.color.set(ended ? '#ff3a40' : '#5fe0ff'); dyn.globeLight.intensity = ended ? 9 : 5;
    dyn.globeBeam.material.uniforms.uColor.value.set(ended ? '#ff6a5a' : '#7fefff'); dyn.globeBeam.material.uniforms.uT.value = t;
    dyn.crack.visible = !rec && t > T('mistake.') + .02;
    if (dyn.crack.visible) dyn.crack.scale.setScalar(Math.min(1, .3 + (t - T('mistake.')) * 8));
    // the escaped orb: one memory slips out of the cracked jar (the mistake)
    const ek = t - (T('mistake.') + .05);
    if (!rec && ek > 0 && t < T('When')) {
      const P = V(JAR.x + .05, 1.25, JAR.z + .3).add(V(-.25 * ek, .55 * ek + .2 * Math.sin(ek * 5), .9 * ek));
      dyn.escape.visible = dyn.escapeCore.visible = true; dyn.escape.position.copy(P); dyn.escapeCore.position.copy(P); dyn.escape.scale.setScalar(.3 + .05 * Math.sin(t * 20));
    }
    // ---- lab cast
    dyn.hookProps.visible = !rec;
    if (!rec) {
      // the helmet on his head, a pole to the ceiling
      cast.adamSit.show(); cast.adamSit.place(...ADAM_CHAIR, cam, tint);
      const pod = t > T('sent') - .2 && t < T('But');
      cast.adamSit.draw({ expr: t < T('erased') + .3 ? 'worried' : 'neutral', lid: t > T('identity,') ? .35 : .1, look: .35, lookY: -.1, gazeX: .1, blink: bl(1, A('erased') + .3),
        armL: [16, 30], armR: [16, 30], lit: 1, shade: LAB, rim: { color: '#ffcf8a', a: .35 }, tilt: Math.sin(t * 1.3) * 0 });
      cast.adamSit.castFrom(V(-1.5, 4.2, -1.7));
      const hp = cast.adamSit.toWorld(0, 142, .02);
      dyn.labHelmet.position.copy(hp); dyn.labHelmet.rotation.set(0, 0, 0);
      dyn.pole.position.set(hp.x, (hp.y + .22 + 4.3) / 2, hp.z); dyn.pole.scale.y = 4.3 - hp.y - .22;
      if (pod) {                                                    // inside the pod (another card, the same man): eyes shut, travelling
        cast.adam.show(); cast.adam.place(POD.x, .32, POD.z, cam, tint);
        cast.adam.draw({ expr: 'neutral', blink: 1, lookY: .1, armL: [6, 4], armR: [6, 4], lit: -1, shade: '#c6e8f2', rim: { color: '#7fefff', a: .45 } });
      }
      const scheme = t > T('But') - .1;                             // the scientists, smug at the console
      if (scheme) {
        cast.b1.show(); cast.b1.place(-.15, 0, -4.4, cam, tint); cast.b2.show(); cast.b2.place(1.05, 0, -4.1, cam, tint);
        const sm = t > A('made') - .1;
        cast.b1.draw({ expr: sm ? 'smug' : 'neutral', look: .5, blink: bl(2, A('made')), armR: [sm ? 120 : 20, sm ? 40 : 10], armL: [20, 60], propL: 'scroll', lit: -1, shade: LAB, rim: { color: '#ffcf8a', a: .3 } });
        cast.b2.draw({ expr: t > A('mistake.') + .1 ? 'surprised' : 'proud', look: -.5, lookY: t > A('mistake.') + .1 ? .5 : 0, blink: bl(3, A('mistake.') + .1), sweat: t > A('mistake.') + .2 ? 1 : 0, armL: [20, 40], armR: [30, 80], lit: -1, shade: LAB, rim: { color: '#ffcf8a', a: .3 } });
        cast.b1.castFrom(V(0, 4.2, -3.4)); cast.b2.castFrom(V(0, 4.2, -3.4));
      }
    } else {
      // the recording: he stands in the middle, the scientists around him; one screams
      const smug = t > A('standing') - .1;
      cast.adam.show(); cast.adam.place(-.1, 0, -3.6, cam, tint);
      const evil = t > A('ENDED!');
      cast.adam.draw({ expr: evil ? 'grin' : smug ? 'smug' : 'neutral', look: evil ? 0 : .2, lookY: evil ? -.2 : 0, blink: bl(4, A('standing') - .1, A('ENDED!')), armL: [18, 20], armR: [18, 20], lit: 1, shade: LAB, rim: { color: '#ffcf8a', a: .3 } });
      const pos = { b1: [-1.3, 0, -2.9], b2: [1.15, 0, -2.8], b3: [-1.15, 0, -4.75], b4: [1.05, 0, -4.85] };
      const scream = t > A('HE\'S', 1) - .05 && t < A('HE\'S', 2) + 1.4, shock = t > A('screamed:');
      for (const k of ['b1', 'b2', 'b3', 'b4']) {
        cast[k].show(); cast[k].place(...pos[k], cam, tint);
        const side = pos[k][0] < 0 ? 1 : -1;
        if (k === 'b2') cast.b2.draw({ expr: scream ? 'surprised' : shock ? 'worried' : 'focused', mouth: scream ? Math.max(.6, flap(env, t)) : 0, look: -.7, lookY: .1, brow: scream ? 1 : 0, sweat: shock ? 1 : 0,
          blink: bl(5, A('screamed:'), A('HE\'S', 1) - .05), armL: scream ? [92 + Math.sin(t * 9) * 4, -6] : [20, 50], armR: [scream ? 40 : 20, 60], propR: 'pen', lean: scream ? -5 : 0, lit: 1, shade: LAB, rim: { color: '#ffcf8a', a: .3 } });
        else cast[k].draw({ expr: t > A('EXPERIMENT...') ? 'worried' : 'focused', look: side * .6, blink: bl(6 + k.charCodeAt(1), A('EXPERIMENT...')), armL: [20, 40], armR: [20, 40], propR: k === 'b1' ? 'scroll' : undefined, lit: 1, shade: LAB, rim: { color: '#ffcf8a', a: .25 } });
        cast[k].castFrom(V(0, 4.2, -3.4));
      }
      cast.adam.castFrom(V(0, 4.2, -3.4));
    }
    look = { focus: 4, coc: 0, range: 6 };
    if (t < T('erased') + .2) look = { focus: cam.position.distanceTo(V(-1.5, 1.05, -2.0)), coc: 7, range: 1.5 };
    else if (t > T('But') && t < T('When')) look = { focus: cam.position.distanceTo(V(JAR.x, 1.15, JAR.z)), coc: 6, range: 1.2 };
    else if (rec && t > T('screamed:') && t < T('HE\'S', 2) - .1) look = { focus: cam.position.distanceTo(V(1.15, 1.4, -2.8)), coc: 5, range: 1.5 };
    Object.assign(look, rec ? { sat: .78, lift: [.1, .12, .17], bloom: .9, vignette: .32, contrast: 1.1 } : { sat: 1.18, lift: [.1, .09, .17], bloom: .85, vignette: .22 });
  } else {
    // ---- city dynamics
    for (const f of dyn.fires) { const k = 1 + .18 * Math.sin(t * 17 + f.x) * Math.sin(t * 9.3 + f.z); f.fl.scale.set(1, k, 1); f.pl.intensity = 9 * k; }
    dyn.podLight.intensity = 10 * (t < T('Every', 1) ? 1 : .8);
    const sw = [T('DO'), T('NOT'), T('LET'), T('him', 2), T('REMEMBER.')].filter(x => t >= x - 2 / FPS).length;
    const fi = Math.floor(t * FPS), flick = sw > 0 && hash(fi, 9) < .12, glitch = sw > 0 && hash(fi, 4) < .1 ? 1 + (fi % 5) : 0;
    dyn.screen.paint(`${sw}-${flick}-${glitch}`, sw, flick, glitch);
    dyn.redL.intensity = sw > 0 ? (flick ? 2 : 6) : 1.2;
    const tk = lin(t, T('recording.') + .2, T('It'));
    dyn.term.paint(t < T('found') ? 'off' : 'on' + Math.round(tk * 12), t < T('found') ? 0 : 1, tk);
    const red = ramp(t, T('destroyed') - .1, T('destroyed') + .25) * (1 - ramp(t, T('now,') + .5, T.after('Because', 'again.') + .4));
    dyn.heroRed.intensity = 14 * red;
    // creatures: sleep, wake at "creatures", shrink when he looks, flee at "running"
    const flee = lin(t, A('running') - .05, A('him', 6) + 1.2), afraid = ramp(t, A('afraid') - .1, A('afraid') + .2);
    const manP = V(...(t < T('Then') ? MAN.who : t < T('wasn\'t') ? MAN.term : MAN.hero));
    for (const c of dyn.creatures) {
      const fi2 = Math.floor(t * FPS + c.seed * 13);
      const blinkC = (fi2 % Math.round(50 + hash(c.seed) * 60)) < 4;
      const asleep = t < A('creatures.', 1) - .05 && hash(c.seed, 2) < .6;
      const scared = flee > 0 || (afraid > 0 && c.base.distanceTo(manP) < 12 && t < T('Then'));
      c.sp.material = dyn.cMat[c.v][scared ? 2 : asleep || blinkC ? 1 : 0];
      const br = 1 + .05 * Math.sin(t * 2.2 + c.ph), pop = t > A('creatures.', 1) - .05 && t < A('creatures.', 1) + .3 ? 1.12 : 1;
      let s = c.sc * br * pop * (1 - .18 * (scared && flee === 0 ? afraid : 0));
      const P = c.base.clone();
      if (scared && flee === 0) P.x += Math.sin(t * 40 + c.ph) * .03;
      if (flee > 0) { const dz = Math.sign(c.base.z - manP.z) || 1, k = flee * flee * (1.2 + hash(c.seed, 3)); P.z += dz * k * 9; P.y += k * 6; s *= 1 - .5 * flee; }
      c.sp.position.copy(P); c.sp.scale.set(s, s * (1 + .06 * Math.sin(t * 3 + c.ph)), 1);
    }
    // ---- city cast: Adam
    let mp, mdraw;
    if (t < T('humanity') + .6) {                                    // wakes in the pod, steps out
      const out = ramp(t, A('woke') + .1, A('up,') + .5);
      mp = [CPOD.x + .1 * out, 0, CPOD.z + 1.05 * out];
      const awake = t > A('woke');
      mdraw = { expr: awake ? 'surprised' : 'neutral', blink: awake ? bl(10, A('woke'), A('gone.')) : 1, look: awake ? Math.sin(t * 2.4) * .6 : 0, lookY: -.1, armL: [14, 20], armR: [14, 20] };
      if (t > A('gone.')) mdraw.expr = 'worried';
    } else if (t < T.after('He', 'REMEMBER.') - .1) {
      mp = MAN.screen;
      const up = t > T('only') - .2;
      mdraw = { expr: t > A('DO') ? 'surprised' : 'worried', look: up ? -.8 : -.3, lookY: up ? -.7 : -.2, blink: bl(11, A('DO')), armL: [14, 20], armR: [14, 20] };
    } else if (t < T('Then') + .3) {
      mp = MAN.who;
      const hands = t > A('Who') && t < A('Why') + .1, around = t > A('Why');
      mdraw = { expr: 'worried', look: around ? Math.sin((t - T('Why')) * 3) * .8 : .1, lookY: hands ? .9 : -.1, gazeY: hands ? 1 : 0, brow: around ? .6 : 0, blink: bl(12, A('Who'), A('Why')),
        armL: hands ? [36, 105] : [14, 20], armR: hands ? [36, 105] : [14, 20], sweat: around ? .9 : 0 };
    } else if (t < T('wasn\'t') + .1) {
      mp = MAN.term;
      const rush = t > A('Suddenly') && t < A('everything.'), knows = t > A('everything.');
      mdraw = { expr: knows ? 'smug' : rush ? 'surprised' : 'focused', lid: knows ? .12 : 0, look: rush ? 0 : .7, lookY: rush ? -.3 : .2, gazeX: rush ? 0 : .9,
        blink: bl(13, A('Suddenly'), A('everything.')), armR: rush ? [60, 40] : [50, 70], armL: rush ? [60, 40] : [14, 20], tilt: rush ? Math.sin(t * 30) * 1.5 : 0 };
    } else {
      mp = MAN.hero;
      const dark = t > A('destroyed'), held = t > A('took', 2) + .1;
      mdraw = { expr: held ? 'surprised' : dark ? 'smug' : t > A('save') ? 'proud' : 'neutral', lid: dark && !held ? .2 : 0, look: t > A('now,') && !held ? .25 : 0, lookY: held ? -.5 : 0,
        blink: bl(14, A('save'), A('destroyed'), A('took', 2) + .1), armL: [14, 20], armR: [14, 20] };
    }
    cast.adam.show(); cast.adam.place(...mp, cam, tint);
    const redRim = dyn.heroRed.intensity > .5;
    cast.adam.draw({ ...mdraw, lit: redRim ? 1 : -1, shade: NIGHT, rim: redRim ? { color: '#ff4050', a: .55 * red } : { color: '#ffb060', a: .3 } });
    cast.adam.castFrom(V(CX, 0, -16).addScaledVector(MOONDIR, -70));
    dyn.head = cast.adam.toWorld(0, 200, .05);
    // the hooded pair with the helmet, from "now" to the end
    if (t > T('now,') - .3) {
      const k = ramp(t, A('now,'), A('again.') + .3), fin = ramp(t, A('took', 2) - .3, A('took', 2) + .25);
      const p1 = V(lerpN(198.6, 199.75, k), 0, lerpN(-20.5, -17.9, k)), p2 = V(lerpN(202.4, 201.25, k), 0, lerpN(-20.5, -17.9, k));
      cast.hood1.show(); cast.hood1.place(p1.x, 0, p1.z, cam, tint); cast.hood2.show(); cast.hood2.place(p2.x, 0, p2.z, cam, tint);
      const sneak = Math.abs(Math.sin(t * 6)) * -6 * (k > 0 && k < 1 ? 1 : 0);
      cast.hood1.draw({ expr: 'focused', look: .5, lookY: .3, blink: bl(15), noArmR: true, armL: [20, 40], bob: sneak, lit: -1, shade: NIGHT, rim: { color: '#ffb060', a: .2 } });
      cast.hood2.draw({ expr: 'worried', look: -.5, lookY: .3, blink: bl(16), noArmL: true, armR: [20, 40], bob: sneak, lit: -1, shade: NIGHT, rim: { color: '#ffb060', a: .2 } });
      const top = cast.adam.toWorld(0, 100, .04);
      const carry = V((p1.x + p2.x) / 2, 2.05 + .1 * Math.sin(t * 3), (p1.z + p2.z) / 2 + .05);
      const H = carry.lerp(top, fin);
      dyn.cityHelmet.visible = true; dyn.cityHelmet.position.copy(H); dyn.cityHelmet.rotation.set(0, cam.rotation.y * 0, 0);
      dyn.armA.set(1, H.clone().add(V(-.24, .08, 0)), { sag: .05, tint }); dyn.armB.set(-1, H.clone().add(V(.24, .08, 0)), { sag: .05, tint });
      cast.hood1.castFrom(V(CX, 0, -16).addScaledVector(MOONDIR, -70)); cast.hood2.castFrom(V(CX, 0, -16).addScaledVector(MOONDIR, -70));
    }
    const focusOn = (p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
    if (t < T('Every', 1)) look = focusOn(V(...mp).setY(1.4), t < T('humanity') + .4 ? 6 : 0, 3);
    else if (t > T('only') && t < T('DO')) look = focusOn(V(196, 5.5, -11), 5, 6);
    else if (t > T.after('He', 'REMEMBER.') && t < T('Then')) look = focusOn(V(...MAN.who).setY(1.45), 6, 2.5);
    else if (t > T('Suddenly') && t < T('wasn\'t')) look = focusOn(V(...MAN.term).setY(1.45), 7, 1.5);
    else if (t > T('that\'s')) look = focusOn(V(...MAN.hero).setY(1.6), 6, 1.6);
    else look = { focus: 10, coc: 0, range: 10 };
    const r = red;
    Object.assign(look, { sat: 1.2, lift: [.09 + r * .05, .085, .17 - r * .04], bloom: .9, vignette: .24 + r * .12 });
  }
  for (const s of Object.values(smokes)) s.update(t);
  smokes.orbs.pts.visible = true;
  look.tint = rec ? GRADE.rec : GRADE[where];
  if (where === 'city' && dyn.heroRed.intensity > .5) look.tint = [1.06, .96, .97];
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (t >= T('future.') + .02 && t < T('future.') + .02 + 3 / FPS) ? .55 : (t >= T('ENDED!') && t < T('ENDED!') + 2 / FPS) ? .3 : (t >= T('took', 2) + .25 && t < T('took', 2) + .25 + 2 / FPS) ? .35 : 0;
  look.captions = false;
  dyn.rec = rec; dyn.t = t;
  return look;
}
const GRADE = { lab: [1, .99, 1.02], city: [1, .98, 1.03], rec: [.92, 1.02, 1.06] };
const FACE = { lab: [1, .99, .98], city: [.97, .97, 1], rec: [.94, 1, 1] };

// The recording's scanlines and REC tag, then the one-word captions on top
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx;
  if (dyn.rec) {
    g.save();
    g.fillStyle = 'rgba(10,20,30,.13)'; for (let y = 0; y < H; y += Math.max(2, Math.round(4 * Wd / 1080))) g.fillRect(0, y, Wd, Math.max(1, Math.round(1.5 * Wd / 1080)));
    const fi = Math.floor(t * FPS); if (hash(fi, 3) < .25) { g.fillStyle = 'rgba(200,240,255,.08)'; g.fillRect(0, hash(fi, 5) * H, Wd, H * .04); }
    const s = Wd / 1080, m = 60 * s;
    g.strokeStyle = 'rgba(230,245,255,.85)'; g.lineWidth = 5 * s;
    for (const [x, y, dx, dy] of [[m, m * 2.2, 1, 1], [Wd - m, m * 2.2, -1, 1], [m, H - m * 2.2, 1, -1], [Wd - m, H - m * 2.2, -1, -1]]) { g.beginPath(); g.moveTo(x, y + dy * 70 * s); g.lineTo(x, y); g.lineTo(x + dx * 70 * s, y); g.stroke(); }
    if (fi % 30 < 20) { g.fillStyle = '#ff3a4a'; g.beginPath(); g.arc(m + 40 * s, m * 2.2 + 60 * s, 16 * s, 0, 6.29); g.fill(); }
    g.font = `900 ${44 * s}px "Arial Black", sans-serif`; g.fillStyle = 'rgba(240,250,255,.92)'; g.textBaseline = 'middle'; g.fillText('REC', m + 68 * s, m * 2.2 + 62 * s);
    const sec = 47 + Math.floor(t - W('It')), mm = String(Math.floor(sec / 60)).padStart(2, '0'), ss = String(sec % 60).padStart(2, '0');
    g.font = `700 ${34 * s}px "Courier New", monospace`; g.fillText(`LAB-7   03:${mm}:${ss}   2026`, m + 20 * s, H - m * 2.2 - 50 * s);
    g.restore();
  }
  drawCaption(g, groups, t, Wd, H);
}
