// Tanıtım — the channel intro of "Tuğçe'nin Laf Salatası" (Turkish, the user's own text, voiced by ElevenLabs).
// One set: a cosy study. Tuğçe (long wavy auburn hair, hoops, a taupe tunic with a pink-striped neck, a sash, a dark
// skirt, boots) talks to the camera in front of a big bookshelf. Around her the channel's topics have a home:
// science (a flask and an atom model on the desk), history (old books and an hourglass on the shelf),
// space (a telescope at the window, a planet mobile). The channel name hangs on the wall as a wooden sign.
// Every cue is pinned to a word of voice/words.json (W('word', n) = start of the n-th match).
// Light: warm afternoon sun through the window (key, shadows) against a cool fill and the desk lamp.
import * as THREE from 'three';
import { woodTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D } from '/engine/src/vista.js';
import { Toon, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';

export const NAME = 'tanitim';
export const FPS = 30;
export let DUR = 41;
export const CUES = [];

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const hash = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
let W, groups, END;
let cast = {}, dyn = {}, smokes = {};

function wordTimes(words) {
  const norm = s => s.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]/gu, '');
  const f = (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w + ' #' + n); };
  f.end = (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.end; throw new Error('word not found: ' + w); };
  return f;
}
function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (/Box|Cylinder|Sphere|Cone|Torus/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tx(c, rep = [1, 1]) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
const box = (w, h, d, m, x, y, z, g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const cyl = (r0, r1, h, m, x, y, z, g, seg = 24) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); g.add(b); return b; };
const ball = (r, m, x, y, z, g) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); b.position.set(x, y, z); g.add(b); return b; };
function card(w, h, pw, draw, { basic = false, gain = 1 } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); draw(g, c.width, c.height);
  const t = tx(c); const m = basic ? new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), transparent: true }) : painted(t, { transparent: true });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.userData.noShadow = true; return mesh;
}

// ---------------------------------------------------------------- TEXTURES
function wallpaperTex() {     // warm sage wallpaper with small cream sprigs
  const [c, g] = cv(512, 512), R = rng(5);
  g.fillStyle = D('#a9b894'); g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 900; k++) { g.fillStyle = D(shade('#a9b894', .94 + R() * .1)); g.fillRect(R() * 512, R() * 512, 3, 3); }
  g.strokeStyle = D('#e8e2c8'); g.fillStyle = D('#e8e2c8'); g.lineWidth = 4; g.lineCap = 'round';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const px = x * 128 + (y % 2) * 64 + 32, py = y * 128 + 40;
    g.beginPath(); g.moveTo(px, py + 40); g.quadraticCurveTo(px + 6, py + 16, px, py); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(px + s * 10, py + 20, 9, 5, s * .6, 0, 6.29); g.fill(); }
    g.beginPath(); g.arc(px, py - 4, 6, 0, 6.29); g.fill();
  }
  return tx(c, [5, 3]);
}
function rugTex() {
  const [c, g] = cv(512, 512);
  g.fillStyle = D('#b8504a'); g.fillRect(0, 0, 512, 512);
  g.strokeStyle = D('#e8c07a'); g.lineWidth = 14; g.strokeRect(26, 26, 460, 460);
  g.strokeStyle = D('#5a2a3a'); g.lineWidth = 8; g.strokeRect(52, 52, 408, 408);
  g.fillStyle = D('#e8c07a'); g.save(); g.translate(256, 256); g.rotate(Math.PI / 4); g.fillRect(-90, -90, 180, 180); g.restore();
  g.fillStyle = D('#5a2a3a'); g.save(); g.translate(256, 256); g.rotate(Math.PI / 4); g.fillRect(-55, -55, 110, 110); g.restore();
  g.fillStyle = D('#f0e2c0'); g.beginPath(); g.arc(256, 256, 26, 0, 6.29); g.fill();
  return tx(c);
}
function windowViewTex() {   // a sunny afternoon: sky, two clouds, a round tree and a hedge
  const [c, g] = cv(512, 640);
  const gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, D('#5aa8f0')); gr.addColorStop(.7, D('#b8e0fa')); gr.addColorStop(1, D('#e8f6ff'));
  g.fillStyle = gr; g.fillRect(0, 0, 512, 640);
  for (const [x, y, k] of [[140, 150, 1], [390, 260, .8]]) { g.fillStyle = D('#ffffff'); for (const [dx, dy, r] of [[-50, 0, 34], [-10, -20, 44], [36, -6, 38], [70, 6, 26]]) { g.beginPath(); g.arc(x + dx * k, y + dy * k, r * k, 0, 6.29); g.fill(); } }
  g.fillStyle = D('#6a4a3a'); g.fillRect(330, 380, 26, 260);
  g.fillStyle = D('#5a9a52'); g.beginPath(); g.arc(343, 360, 110, 0, 6.29); g.fill();
  g.fillStyle = D('#7ab86a'); g.beginPath(); g.arc(320, 330, 70, 0, 6.29); g.fill();
  g.fillStyle = D('#4e8a4a'); g.fillRect(0, 540, 512, 100);
  for (let x = 0; x < 512; x += 36) { g.beginPath(); g.arc(x, 545, 26, 0, 6.29); g.fill(); }
  return tx(c);
}
function globeTex() {
  const [c, g] = cv(512, 256), R = rng(8);
  g.fillStyle = D('#4a8ad0'); g.fillRect(0, 0, 512, 256);
  g.fillStyle = D('#8ac060');
  for (const [x, y, w, h] of [[80, 70, 70, 50], [110, 150, 40, 70], [250, 60, 90, 60], [280, 130, 60, 70], [400, 80, 70, 50], [430, 170, 40, 30]]) {
    g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.29, r = 1 + (R() - .5) * .5; g.lineTo(x + Math.cos(a) * w / 2 * r, y + Math.sin(a) * h / 2 * r); } g.closePath(); g.fill(); }
  g.strokeStyle = D('#d8e8f8'); g.globalAlpha = .4; g.lineWidth = 2; for (let y = 32; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); } g.globalAlpha = 1;
  return tx(c);
}

// ---------------------------------------------------------------- THE STUDY
const BACK = -2.0, SHELF = V(-.35, 0, BACK + .2), DESK = V(1.55, 0, -1.25), WIN = V(2.0, 1.55, BACK + .01), TUG = V(-.05, 0, -.75);
function buildRoom(scene) {
  const g = new THREE.Group(); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), painted(woodTex({ base: '#b07a50', plank: 64, rep: [6, 5] }))); floor.rotation.x = -Math.PI / 2; floor.position.z = 1; g.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 4), painted(wallpaperTex())); wall.position.set(0, 2, BACK); g.add(wall);
  for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), painted(wallpaperTex())); sw.rotation.y = -s * Math.PI / 2; sw.position.set(s * 3.4, 2, 1); g.add(sw); }
  const wood = painted(woodTex({ base: '#7a4a30', plank: 96 })), dark = flat('#5a3424');
  box(12, .14, .04, flat('#f0e8d8'), 0, .07, BACK + .02, g);                                  // skirting board
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), painted(rugTex())); rug.rotation.x = -Math.PI / 2; rug.position.set(-.1, .006, -.55); rug.userData.noShadow = true; g.add(rug);
  // the bookshelf: a frame, five shelves, rows of books; small things for the topics
  const sh = new THREE.Group(); sh.position.copy(SHELF); g.add(sh);
  const SW = 2.5, SH = 2.3, SD = .36;
  box(SW, SH, .03, dark, 0, SH / 2, -SD / 2, sh);
  for (const s of [-1, 1]) box(.06, SH, SD, wood, s * (SW / 2 - .03), SH / 2, 0, sh);
  const levels = [.08, .5, .92, 1.34, 1.76, 2.2];
  for (const y of levels) box(SW, .05, SD, wood, 0, y, 0, sh);
  const R = rng(17), pal = ['#c84a4a', '#3a6aa8', '#e8b040', '#4a8a5a', '#8a4a8a', '#e87a4a', '#2a4a6a', '#d8c8a0', '#6a3a2a', '#4aa0a0'];
  for (let li = 0; li < 5; li++) {
    let x = -SW / 2 + .08; const y0 = levels[li] + .025;
    while (x < SW / 2 - .1) {
      if ((li === 2 && x > .35 && x < .8) || (li === 3 && x > -.95 && x < -.5) || (li === 1 && x > .7 && x < 1.05)) { x += .05; continue; }   // room for objects
      const w = .035 + R() * .05, h = .22 + R() * .14, col = pal[Math.floor(R() * pal.length)];
      const b = box(w, h, .24, flat(col), x + w / 2, y0 + h / 2, .02, sh);
      if (R() < .08 && x < SW / 2 - .3) { b.rotation.z = -.25; b.position.x += .03; b.position.y -= .01; x += .05; }
      box(w + .002, .015, .245, flat(shade(col, 1.4)), x + w / 2, y0 + h * .78, .02, sh).userData.noShadow = true;   // a band on the spine
      x += w + .004;
    }
  }
  // history: an hourglass and a stack of old books lying flat (level 3, left)
  const hg = new THREE.Group(); hg.position.set(-.72, levels[3] + .025, .03); sh.add(hg);
  box(.16, .02, .16, wood, 0, .01, 0, hg); box(.16, .02, .16, wood, 0, .29, 0, hg);
  for (const [x, z] of [[-.065, -.065], [.065, -.065], [-.065, .065], [.065, .065]]) cyl(.008, .008, .28, wood, x, .15, z, hg, 6);
  const glass = new THREE.MeshLambertMaterial({ color: '#dff0ff', transparent: true, opacity: .45 });
  const gl1 = new THREE.Mesh(new THREE.ConeGeometry(.055, .12, 20), glass); gl1.position.y = .22; gl1.rotation.x = Math.PI; hg.add(gl1);
  const gl2 = new THREE.Mesh(new THREE.ConeGeometry(.055, .12, 20), glass); gl2.position.y = .085; hg.add(gl2);
  dyn.sand = new THREE.Mesh(new THREE.ConeGeometry(.04, .05, 20), flat('#e8c070')); dyn.sand.position.y = .05; hg.add(dyn.sand);
  for (let k = 0; k < 3; k++) box(.36 - k * .03, .06, .26, flat(['#6a3a2a', '#8a5a2a', '#4a2a2a'][k]), -1.0 + .02 * k, levels[3] + .055 + k * .062, .02, sh);
  // space: a little rocket on level 2 right; science: a jar of stars on level 1
  const rk = new THREE.Group(); rk.position.set(.58, levels[2] + .025, .03); sh.add(rk);
  cyl(.045, .045, .2, flat('#f0eee8'), 0, .14, 0, rk); const nose = new THREE.Mesh(new THREE.ConeGeometry(.045, .09, 20), flat('#d84a4a')); nose.position.y = .285; rk.add(nose);
  for (let k = 0; k < 3; k++) { const f = box(.012, .07, .07, flat('#d84a4a'), Math.sin(k * 2.1) * .045, .06, Math.cos(k * 2.1) * .045, rk); f.rotation.y = k * 2.1; }
  ball(.02, flat('#6ab0e8'), 0, .17, .045, rk);
  const jar = cyl(.07, .07, .2, new THREE.MeshLambertMaterial({ color: '#cfe8ff', transparent: true, opacity: .5 }), .98, levels[1] + .125, .03, sh);
  for (let k = 0; k < 7; k++) ball(.012, new THREE.MeshBasicMaterial({ color: HDR(1.3, 1.2, .8) }), .98 + (hash(k, 1) - .5) * .09, levels[1] + .06 + hash(k, 2) * .14, .03 + (hash(k, 3) - .5) * .09, sh).userData.noShadow = true;
  dyn.jar = jar;
  // the channel's sign above the shelf
  dyn.sign = card(1.5, .42, 1024, (c, w, h) => {
    c.fillStyle = D('#8a5a3a'); c.beginPath(); c.roundRect(8, 8, w - 16, h - 16, 40); c.fill();
    c.strokeStyle = D('#4a2a1a'); c.lineWidth = 14; c.stroke();
    c.strokeStyle = D('#a87a52'); c.lineWidth = 4; for (let y = 60; y < h - 30; y += 46) { c.beginPath(); c.moveTo(40, y); c.bezierCurveTo(w * .3, y - 8, w * .6, y + 8, w - 40, y); c.stroke(); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.font = '900 64px "Segoe UI Black", "Arial Black", sans-serif'; c.strokeStyle = D('#3a2014'); c.lineWidth = 12;
    c.strokeText("TUĞÇE'NİN", w / 2, h * .3); c.fillStyle = D('#f6e8c8'); c.fillText("TUĞÇE'NİN", w / 2, h * .3);
    c.font = '900 118px "Segoe UI Black", "Arial Black", sans-serif'; c.lineWidth = 16;
    const word = 'LAF SALATASI', cols = ['#f0c040', '#e86a4a', '#8ad060', '#f0c040', '#e86a4a', '#8ad060'];
    const tw = c.measureText(word).width; let x = w / 2 - tw / 2;
    c.textAlign = 'left';
    for (let i = 0; i < word.length; i++) { const ch = word[i], cw = c.measureText(ch).width; c.strokeText(ch, x, h * .66); c.fillStyle = D(cols[i % cols.length]); c.fillText(ch, x, h * .66); x += cw; }
  });
  dyn.sign.position.set(SHELF.x, 2.72, BACK + .03); g.add(dyn.sign);
  // the window (back wall, right) with the garden in the sun; a curtain; a telescope on a tripod
  const view = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4), new THREE.MeshBasicMaterial({ map: windowViewTex(), color: HDR(.85, .85, .85) })); view.position.copy(WIN); view.userData.noShadow = true; g.add(view);
  const fr = flat('#f2ece0');
  for (const [w, h, x, y] of [[1.22, .08, 0, .74], [1.22, .1, 0, -.75], [.08, 1.56, -.58, 0], [.08, 1.56, .58, 0], [.04, 1.4, 0, 0], [1.1, .04, 0, .1]]) box(w, h, .06, fr, WIN.x + x, WIN.y + y, BACK + .03, g);
  box(1.4, .05, .22, fr, WIN.x, WIN.y - .8, BACK + .1, g);                                  // the sill
  const cur = new THREE.Mesh(new THREE.CylinderGeometry(.16, .24, 1.9, 12, 1, true, 0, Math.PI), flat('#e8a080', { side: THREE.DoubleSide })); cur.position.set(WIN.x + .85, 1.6, BACK + .12); g.add(cur);
  cyl(.012, .012, 1.9, flat('#8a6a4a'), WIN.x + .1, 2.55, BACK + .08, g).rotation.z = Math.PI / 2;
  const tel = new THREE.Group(); tel.position.set(2.15, 0, -1.55); g.add(tel);
  for (let k = 0; k < 3; k++) { const l = cyl(.012, .012, 1.15, wood, Math.sin(k * 2.1) * .16, .55, Math.cos(k * 2.1) * .16, tel, 6); l.rotation.set(Math.cos(k * 2.1) * .28, 0, -Math.sin(k * 2.1) * .28); }
  const tube = new THREE.Group(); tube.position.y = 1.12; tel.add(tube); tube.rotation.set(-.15, .6, .55);
  cyl(.06, .045, .7, flat('#3a4a7a'), 0, 0, 0, tube); cyl(.064, .064, .08, flat('#c8a050'), 0, .33, 0, tube); cyl(.025, .025, .12, flat('#3a3a4a'), 0, -.39, 0, tube);
  // a planet mobile from the ceiling (space)
  dyn.mobile = new THREE.Group(); dyn.mobile.position.set(1.35, 2.6, -.9); g.add(dyn.mobile);
  for (const [x, r, col, ring] of [[0, .14, '#e8b060', true], [-.38, .07, '#d86a4a', false], [.36, .09, '#6aa8e0', false]]) {
    cyl(.003, .003, .5, flat('#4a3a3a'), x, .25, 0, dyn.mobile, 4).userData.noShadow = true;
    ball(r, flat(col), x, 0, 0, dyn.mobile);
    if (ring) { const t = new THREE.Mesh(new THREE.TorusGeometry(r * 1.6, .012, 6, 40), flat('#f0d8a0')); t.rotation.x = 1.2; t.position.x = x; dyn.mobile.add(t); }
  }
  box(.8, .02, .02, flat('#4a3a3a'), 0, .5, 0, dyn.mobile).userData.noShadow = true;
  // the desk (right): a globe, a flask, an atom model, a lamp, books
  const dk = new THREE.Group(); dk.position.copy(DESK); g.add(dk);
  box(1.2, .05, .6, wood, 0, .76, 0, dk);
  for (const [x, z] of [[-.55, -.25], [.55, -.25], [-.55, .25], [.55, .25]]) box(.05, .74, .05, dark, x, .37, z, dk);
  dyn.globe = new THREE.Group(); dyn.globe.position.set(-.32, .79, -.05); dk.add(dyn.globe);
  cyl(.07, .09, .03, dark, 0, .015, 0, dyn.globe); cyl(.012, .012, .12, flat('#c8a050'), 0, .08, 0, dyn.globe, 6);
  dyn.earth = ball(.16, painted(globeTex()), 0, .3, 0, dyn.globe); dyn.earth.rotation.z = .4;
  const mer = new THREE.Mesh(new THREE.TorusGeometry(.18, .008, 6, 40, Math.PI * 1.3), flat('#c8a050')); mer.position.y = .3; mer.rotation.set(0, Math.PI / 2, .4 - .6); dyn.globe.add(mer);
  // flask with green liquid
  const fl = new THREE.Group(); fl.position.set(.08, .785, .08); dk.add(fl);
  const fg = new THREE.Mesh(new THREE.ConeGeometry(.08, .16, 24, 1, true), new THREE.MeshLambertMaterial({ color: '#dff4ff', transparent: true, opacity: .4, side: THREE.DoubleSide })); fg.position.y = .08; fl.add(fg);
  cyl(.025, .025, .1, fg.material, 0, .2, 0, fl);
  dyn.liquid = new THREE.Mesh(new THREE.ConeGeometry(.068, .09, 24), new THREE.MeshBasicMaterial({ color: HDR(.5, 1.6, .6) })); dyn.liquid.position.y = .045; fl.add(dyn.liquid);
  // atom model: a nucleus and three orbits
  dyn.atom = new THREE.Group(); dyn.atom.position.set(.34, 1.0, -.05); dk.add(dyn.atom);
  cyl(.01, .01, .22, dark, 0, -.11, 0, dyn.atom, 6); cyl(.05, .06, .02, dark, 0, -.215, 0, dyn.atom);
  ball(.035, flat('#e85a5a'), 0, 0, 0, dyn.atom); ball(.025, flat('#5a8ae8'), .02, .02, .02, dyn.atom);
  dyn.orbits = [];
  for (let k = 0; k < 3; k++) {
    const o = new THREE.Group(); o.rotation.set(k * 1.05, k * .6, 0); dyn.atom.add(o);
    const t = new THREE.Mesh(new THREE.TorusGeometry(.11, .004, 6, 48), flat('#6a6a8a')); t.userData.noShadow = true; o.add(t);
    const e = ball(.014, new THREE.MeshBasicMaterial({ color: HDR(.6, 1.4, 2.2) }), .11, 0, 0, o); e.userData.noShadow = true; o.add(e); dyn.orbits.push(o);
  }
  // the lamp: a base, an arm, a shade that glows
  cyl(.08, .09, .03, flat('#2a4a5a'), .45, .79, -.2, dk); const arm = cyl(.01, .01, .42, flat('#2a4a5a'), .45, 1.0, -.2, dk, 6); arm.rotation.z = .2;
  const shadeM = new THREE.Mesh(new THREE.ConeGeometry(.1, .12, 20, 1, true), flat('#2a4a5a', { side: THREE.DoubleSide })); shadeM.position.set(.4, 1.2, -.2); shadeM.rotation.z = .5; dk.add(shadeM);
  const bulb = ball(.035, new THREE.MeshBasicMaterial({ color: HDR(1.5, 1.3, .9) }), .38, 1.16, -.2, dk); bulb.userData.noShadow = true;
  for (let k = 0; k < 3; k++) box(.26 - k * .02, .05, .18, flat(['#3a6aa8', '#e8b040', '#c84a4a'][k]), -.05, .8 + k * .05, -.2, dk);
  // a plant (left) and a reading chair corner
  const pl = new THREE.Group(); pl.position.set(-2.0, 0, -1.4); g.add(pl);
  cyl(.2, .15, .4, flat('#c86a4a'), 0, .2, 0, pl);
  const leafM = flat('#4a8a4a');
  for (let k = 0; k < 9; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), leafM); l.scale.set(.5, 1.6, .25); const a = k / 9 * 6.29; l.position.set(Math.cos(a) * .14, .72 + hash(k) * .25, Math.sin(a) * .14); l.rotation.set(Math.sin(a) * .6, 0, -Math.cos(a) * .6); pl.add(l); }
  // picture frames on the wall (left): a dinosaur skeleton sketch and the moon
  for (const [x, y, kind] of [[-2.25, 1.75, 'moon'], [-2.25, 1.15, 'dino']]) {
    const f = card(.46, .38, 256, (c, w, h) => {
      c.fillStyle = D('#4a3424'); c.fillRect(0, 0, w, h); c.fillStyle = D(kind === 'moon' ? '#1e2a5a' : '#f2e8d0'); c.fillRect(16, 16, w - 32, h - 32);
      if (kind === 'moon') { c.fillStyle = D('#f2ecd0'); c.beginPath(); c.arc(w / 2, h / 2, 50, 0, 6.29); c.fill(); c.fillStyle = D('#d8d0b0'); for (const [dx, dy, r] of [[-15, -10, 10], [18, 12, 8], [5, -25, 6]]) { c.beginPath(); c.arc(w / 2 + dx, h / 2 + dy, r, 0, 6.29); c.fill(); } for (let k = 0; k < 14; k++) { c.fillRect(20 + hash(k) * (w - 40), 20 + hash(k, 1) * (h - 40), 3, 3); } }
      else { c.strokeStyle = D('#5a4a3a'); c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(40, 150); c.quadraticCurveTo(70, 80, 130, 100); c.quadraticCurveTo(190, 110, 215, 60); c.stroke(); for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(70 + k * 18, 98 + Math.sin(k) * 6); c.lineTo(70 + k * 18, 130); c.stroke(); } c.beginPath(); c.arc(220, 55, 12, 0, 6.29); c.stroke(); for (const x of [90, 150]) { c.beginPath(); c.moveTo(x, 110); c.lineTo(x - 8, 170); c.stroke(); } }
    });
    f.position.set(x, y, BACK + .02); g.add(f);
  }
  // light: the sun through the window (key, from the right and behind the camera's right), a cool sky fill, the lamp
  const L = new THREE.Group(); scene.add(L);
  L.add(new THREE.HemisphereLight('#dfe8ff', '#8a6a52', 1.05));
  const key = new THREE.SpotLight('#ffe2b0', 2.6, 0, .75, .4, 0); key.position.set(3.2, 3.6, 3.2); key.target.position.set(-.2, .9, -1.2);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = 1; key.shadow.camera.far = 20; key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 4;
  L.add(key); L.add(key.target); dyn.key = key;
  const sun = new THREE.PointLight('#ffd8a0', 1.0, 3, 1.8); sun.position.set(WIN.x, WIN.y, BACK + .6); L.add(sun);
  const lamp = new THREE.PointLight('#ffc880', 1.6, 2.4, 1.6); lamp.position.set(DESK.x + .38, 1.1, DESK.z - .1); L.add(lamp);
  const fill = new THREE.DirectionalLight('#c8d8ff', .55); fill.position.set(-3, 2, 3); L.add(fill);
  shadows(g);
  floor.castShadow = false; wall.castShadow = false; view.castShadow = false;
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  tugce: { hat: 'wavy', hatBack: true, hairColor: '#74382e', cloth: '#9a8a78', clothDark: '#6e6052', collar: false, neckTrim: '#c0606e',
           sash: '#5e4030', skirt: '#4a3430', skirtH: 110, boots: '#8a5a3e', earrings: '#e0b860', height: 1.64, headW: 262, headH: 250, bodyW: 178 },
};

// ---------------------------------------------------------------- CAMERA (seconds come from words)
const HEAD = V(TUG.x, 1.42, TUG.z);
function cameraPath() {
  const t = W;
  const med = (dx = 0, dy = 0, d = 2.6, fov = 46) => ({ pos: [TUG.x + .2 + dx, 1.3 + dy, TUG.z + d], look: [TUG.x + dx * .4, 1.18 + dy * .5, TUG.z], fov });
  const keys = [
    { t: 0, ...med(.1, 0, 2.7, 46), creep: .3, drift: .04 },                                                     // Selam! (she waves)
    { t: t('Burası') - .1, dur: .32, move: 'whip', pos: [-.15, 1.55, 3.3], look: [-.3, 1.75, BACK], fov: 54, creep: .22 },   // the room, the sign
    { t: t('Şimdi') - .08, dur: .32, move: 'whip', ...med(-.15, .05, 2.3, 44), creep: .3 },
    { t: t('başkalarına') - .1, dur: 1.2, ...med(.25, .05, 2.0, 42), creep: .28 },
    { t: t('bilimden') - .12, dur: .3, move: 'whip', pos: [DESK.x - .25, 1.35, DESK.z + 1.45], look: [DESK.x - .05, 1.0, DESK.z - .05], fov: 46, creep: .35, drift: .03 },
    { t: t('tarihten') - .12, dur: .3, move: 'whip', pos: [SHELF.x - .7, 1.48, SHELF.z + 1.0], look: [SHELF.x - .78, 1.48, SHELF.z], fov: 44, creep: .35, drift: .03 },
    { t: t('uzaydan') - .12, dur: .3, move: 'whip', pos: [.7, 1.75, 1.25], look: [1.45, 2.2, -1.1], fov: 52, creep: .35, drift: .03 },
    { t: t('de') - .1, dur: .3, move: 'whip', ...med(0, .02, 2.4, 44), creep: .3 },
    { t: t('Yok') - .04, move: 'cut', pos: [HEAD.x + .05, HEAD.y + .0, HEAD.z + 1.35], look: [HEAD.x, HEAD.y - .12, HEAD.z], fov: 40, creep: .4, drift: .02 },
    { t: t('diyeceğiniz') - .1, dur: .35, move: 'whip', ...med(.2, 0, 2.5, 45), creep: .28 },
    { t: t('Kısacası') - .1, dur: .34, move: 'whip', pos: [.55, 1.45, 3.0], look: [.05, 1.15, -1.2], fov: 52, creep: .25 },
    { t: t('merakımızın') - .1, dur: .9, ...med(-.1, .05, 2.6, 46), creep: .28 },
    { t: t('Eğer') - .08, dur: .32, move: 'whip', ...med(.05, .08, 2.0, 42), creep: .32 },
    { t: t('hikâyeler') - .1, dur: 1.4, ...med(-.25, .05, 2.2, 44), creep: .28 },
    { t: t('Bu') - .08, dur: .32, move: 'whip', pos: [HEAD.x - .1, HEAD.y - .05, HEAD.z + 1.7], look: [HEAD.x, HEAD.y - .2, HEAD.z], fov: 42, creep: .35, drift: .03 },
    { t: t('takip') - .1, dur: .35, move: 'whip', ...med(.1, .0, 2.7, 46), creep: .28 },
    { t: t('Hadi') - .08, dur: .34, move: 'whip', pos: [.1, 1.45, 3.4], look: [-.05, 1.35, -1.2], fov: 52, creep: .32, drift: .02 },
  ];
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(t('Yok') + .02, .7); cp.kick(t('başlasın') + .3, .8);
  return cp;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  W = wordTimes(ctx.words); groups = groupWords(ctx.words);
  END = ctx.words[ctx.words.length - 1].end;
  DUR = Math.ceil((END + 1.6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#a9b894');
  buildRoom(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  // dust in the sunbeam
  smokes.dust = new Smoke(scene, { color: '#fff0d0', maxPoints: 200, H: ctx.H, near: .4 });
  smokes.dust.wisps.push({ n: 70, size: .012, alpha: .55, speed: .03, on: () => true, path: (u, t, i) =>
    [.4 + (hash(i, 1) - .3) * 2.2 + Math.sin(t * .3 + i) * .1, .5 + hash(i, 2) * 2 + Math.sin(t * .4 + i * 2) * .08, -1.6 + hash(i, 3) * 1.8] });
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  const T = W;
  for (const [n, w] of [['intro', 0], ['name', T('Burası')], ['talk', T('Şimdi')], ['topics', T('O')], ['wow', T('Yok')], ['talk2', T('diyeceğiniz')], ['open', T('Kısacası')], ['you', T('Eğer')], ['first', T('Bu')], ['end', T('Hadi')]]) cue(w, 'section', { name: n });
  for (const w of ['Burası', 'Şimdi', 'bilimden', 'tarihten', 'uzaydan', 'diyeceğiniz', 'Kısacası', 'Eğer', 'Bu', 'takip', 'Hadi']) cue(T(w) - .15, 'whoosh');
  cue(T('Selam'), 'pop'); cue(T('Burası') + .5, 'sparkle'); cue(T('bilimden') + .05, 'pop'); cue(T('tarihten') + .05, 'pop'); cue(T('uzaydan') + .05, 'pop');
  cue(T('Yok') + .02, 'boing'); cue(T('merakımızın'), 'sparkle'); cue(T('takip') + .1, 'pop'); cue(T('destek') + .05, 'click'); cue(T('destek') + .25, 'bell');
  cue(T('başlasın') + .3, 'confetti'); cue(T('başlasın') + .3, 'sparkle');
}

// ---------------------------------------------------------------- PER FRAME
const blinkOf = (t, seed, ...sw) => blinkAt(t, seed, sw, FPS);
export function frame(t, ctx) {
  const { cam, env } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const T = W, A = w => W(w) - 2 / FPS;
  const tint = [1, .99, .98];
  // little things that live: the planets turn, the electrons orbit, the globe spins, the sand runs
  dyn.mobile.rotation.y = t * .35; dyn.mobile.children.forEach((c, i) => { if (c.isMesh && c.geometry.type === 'SphereGeometry') c.rotation.y = t * (1 + i * .3); });
  dyn.orbits.forEach((o, k) => o.rotation.z = t * (2.2 + k * .7));
  dyn.earth.rotation.y = t * .5 + (t > T('bilimden') - .1 ? (t - T('bilimden')) * 1.5 : 0);
  dyn.sand.scale.setScalar(.6 + .4 * lin(t, 0, DUR));
  // Tuğçe
  const c = cast.tugce; c.show(); c.place(TUG.x, 0, TUG.z, cam, tint); c.castFrom(dyn.key.position);
  const m = flap(env, t), sw = Math.sin(t * 5.2), sw2 = Math.sin(t * 3.7 + 1);
  let p = { expr: 'talk', mouth: m, look: 0, lookY: 0, armL: [12 + sw2 * 3, 10], armR: [12 - sw2 * 3, 10], lit: 1, rim: { color: '#ffe0b0', a: .3 } };
  const between = (a, b) => t >= a && t < b;
  if (t < T('Ben')) { p.expr = 'grin'; p.armR = [150 + Math.sin(t * 16) * 16, 25 + Math.sin(t * 16) * 10]; }                     // Selam! a wave
  else if (t < T('Burası')) { p.expr = 'talk'; p.armL = [30, 95]; p.armR = [14, 10]; p.tilt = -4; }                                // Ben Tuğçe: a hand on her chest
  else if (t < T('Şimdi')) { p.expr = 'grin'; p.armL = [150, 10]; p.armR = [40, 30]; p.look = -.3; p.lookY = -.4; p.gazeY = -1; }    // the sign above
  else if (t < T('O')) {                                                                                                         // talking with her hands
    const k = Math.floor(t * 1.4) % 3; p.expr = t > T('merak') && t < T('etmeyi') + .5 ? 'talk' : 'talk';
    p.armR = [[45, 70], [70, 40], [30, 90]][k].map((v, i) => v + (i ? sw * 8 : sw2 * 6)); p.armL = k === 1 ? [55, 60] : [16, 10]; p.look = Math.sin(t * .8) * .25; p.tilt = Math.sin(t * 1.1) * 4;
    if (t > T('seviyorum') - .1) { p.expr = 'laugh'; p.armL = [30, 95]; p.armR = [30, 95]; }
  }
  else if (t < T('de')) {                                                                                                  // the topics: she points at each
    p.expr = 'talk';
    if (t < T('bilimden') - .1) { p.armR = [60, 30]; }
    else if (t < T('tarihten') - .1) { p.armR = [95, 0]; p.look = .6; p.gazeX = 1; }
    else if (t < T('uzaydan') - .1) { p.armL = [95, 0]; p.look = -.6; p.gazeX = -1; }
    else { p.armR = [150, 0]; p.look = .5; p.lookY = -.5; p.gazeY = -1; p.expr = 'grin'; }
  }
  else if (t < T('diyeceğiniz')) {                                                                                               // "Yok artık, gerçekten mi?"
    p.expr = t > A('Yok') ? 'surprised' : 'smug'; p.armL = t > A('Yok') ? [150, 120] : [20, 10]; p.armR = t > A('Yok') ? [150, 120] : [20, 10]; p.brow = 1;
  }
  else if (t < T('Kısacası')) { p.expr = 'laugh'; p.armR = [50, 60]; p.armL = [20, 10]; p.laughMarks = lin(t, T('diyeceğiniz'), T('diyeceğiniz') + .3) * (1 - lin(t, T('konuşacağız'), T('konuşacağız') + .5)); }
  else if (t < T('merakımızın')) { p.expr = 'talk'; p.armL = [70, 70]; p.armR = [70, 70]; p.tilt = 6; }                         // shrug: "konumuz belli değil"
  else if (t < T('Eğer')) { p.expr = 'grin'; p.armL = [120, 5]; p.armR = [120, 5]; }                                           // arms wide: "sınırı yok!"
  else if (t < T('Bu')) {
    p.expr = t > T('doğru') - .1 ? 'talk' : 'talk';
    p.armR = t < T('yeni') ? [80, 0] : [45, 70 + sw * 8]; p.armL = t > T('doğru') - .1 ? [40, 80] : [16, 10];                    // "sen de" points at you
  }
  else if (t < T('takip')) { p.expr = 'talk'; p.armL = [28, 100]; p.armR = [28, 100]; p.tilt = -5; p.lid = .1; }                 // shy: her first video
  else if (t < T('Hadi')) { p.expr = t > T('sevinirim') - .2 ? 'laugh' : 'talk'; p.armR = t < T('olursanız') ? [35, 0] : [30, 95]; p.armL = t < T('olursanız') ? [16, 10] : [30, 95]; p.lookY = t < T('olursanız') ? .4 : 0; p.gazeY = t < T('olursanız') ? 1 : 0; }
  else if (t < T('laf', 2)) { p.expr = 'grin'; p.armR = [70, 40]; p.armL = [16, 10]; }
  else { const k = lin(t, T('laf', 2), T('başlasın')); p.expr = 'laugh'; p.armL = [60 + 105 * k, 10]; p.armR = [60 + 105 * k, 10]; p.bob = t > T('başlasın') ? -Math.abs(Math.sin((t - T('başlasın')) * 7)) * 14 : 0; p.laughMarks = lin(t, T('başlasın'), T('başlasın') + .3); }
  if (t > END + .1) { p.mouth = 0; }
  p.blink = blinkOf(t, 3, T('Ben'), T('Burası'), T('Şimdi'), T('O'), T('Yok'), T('Kısacası'), T('Eğer'), T('Bu'), T('Hadi'));
  if (p.expr === 'laugh' || p.expr === 'surprised') p.blink = 0;
  c.draw(p);
  dyn.liquid.material.color.setRGB(.5, 1.4 + .4 * Math.sin(t * 3), .6);
  for (const s of Object.values(smokes)) s.update(t);
  const near = cam.position.distanceTo(HEAD) < 1.4;
  const look = near ? { focus: cam.position.distanceTo(HEAD), coc: 4, range: .5 } : { focus: cam.position.distanceTo(V(TUG.x, 1.2, TUG.z)), coc: 2.5, range: 1.2 };
  if (between(T('bilimden') - .12, T('de') - .1)) look.coc = 3.5, look.range = .8, look.focus = cam.position.distanceTo(cp.look || V(0, 1, -1)) || 1.2;
  Object.assign(look, { sat: 1.12, lift: [.06, .05, .05], bloom: .6, vignette: .22, tint: [1.02, 1.0, .97] });
  look.blur = cp.moving > .15 ? 14 : 0;
  look.captions = false;
  dyn.t = t;
  return look;
}

// ---------------------------------------------------------------- OVERLAY (2D on top)
// the logo pop at "Burası da Tuğçe'nin Laf Salatası!", topic stickers, "?!" at "Yok artık", the subscribe button + bell,
// confetti and the logo again at the end
function logo(g, cx, cy, sc, a = 1) {
  g.save(); g.globalAlpha = a; g.translate(cx, cy); g.scale(sc, sc);
  // a speech bubble
  g.fillStyle = '#fff8ec'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 12; g.lineJoin = 'round';
  g.beginPath(); g.roundRect(-330, -150, 660, 270, 90); g.moveTo(-120, 118); g.lineTo(-190, 200); g.lineTo(-40, 118); g.fill(); g.stroke();
  g.fillStyle = '#fff8ec'; g.fillRect(-130, 100, 100, 26);
  // salad leaves peeking out at the top
  for (const [x, r, col] of [[-210, -.5, '#6ab04a'], [-150, -.2, '#8ad060'], [190, .4, '#6ab04a'], [240, .7, '#e85a4a']]) {
    g.save(); g.translate(x, -150); g.rotate(r); g.fillStyle = col; g.beginPath(); g.ellipse(0, -30, 26, 48, 0, 0, 6.29); g.fill(); g.stroke(); g.restore(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 62px "Segoe UI Black", "Arial Black", sans-serif'; g.fillStyle = '#6a2e2c'; g.fillText("Tuğçe'nin", 0, -78);
  g.font = '900 108px "Segoe UI Black", "Arial Black", sans-serif'; g.lineWidth = 16;
  const lines = [['LAF', 10], ['SALATASI', 40]];
  g.font = '900 92px "Segoe UI Black", "Arial Black", sans-serif';
  const word = 'LAF SALATASI', cols = ['#e8a020', '#e85a4a', '#5aa040'];
  let x = -g.measureText(word).width / 2; g.textAlign = 'left';
  for (let i = 0; i < word.length; i++) { const ch = word[i], w = g.measureText(ch).width; g.strokeStyle = '#2a1a2c'; g.strokeText(ch, x, 30); g.fillStyle = cols[i % 3]; g.fillText(ch, x, 30); x += w; }
  g.restore();
}
function sticker(g, cx, cy, r, kind, label, a) {
  g.save(); g.globalAlpha = a; g.translate(cx, cy);
  g.fillStyle = { bilim: '#8ad0f0', tarih: '#f0c878', uzay: '#3a3a7a' }[kind]; g.strokeStyle = '#2a1a2c'; g.lineWidth = r * .08;
  g.beginPath(); g.arc(0, 0, r, 0, 6.29); g.fill(); g.stroke();
  g.lineWidth = r * .07; g.lineCap = 'round';
  if (kind === 'bilim') {                                       // an atom
    g.strokeStyle = '#2a4a8a'; for (let k = 0; k < 3; k++) { g.save(); g.rotate(k * Math.PI / 3); g.beginPath(); g.ellipse(0, -r * .08, r * .62, r * .24, 0, 0, 6.29); g.stroke(); g.restore(); }
    g.fillStyle = '#e85a5a'; g.beginPath(); g.arc(0, -r * .08, r * .12, 0, 6.29); g.fill();
  } else if (kind === 'tarih') {                                // an hourglass
    g.fillStyle = '#7a4a2a'; g.fillRect(-r * .42, -r * .62, r * .84, r * .1); g.fillRect(-r * .42, r * .32, r * .84, r * .1);
    g.strokeStyle = '#2a1a2c'; g.beginPath(); g.moveTo(-r * .3, -r * .52); g.lineTo(r * .3, -r * .52); g.lineTo(-r * .3, r * .32); g.lineTo(r * .3, r * .32); g.closePath(); g.stroke();
    g.fillStyle = '#e8b040'; g.beginPath(); g.moveTo(-r * .2, r * .3); g.lineTo(r * .2, r * .3); g.lineTo(0, r * .1); g.closePath(); g.fill();
  } else {                                                      // a ringed planet with stars
    g.fillStyle = '#ffffff'; for (const [x, y] of [[-.5, -.4], [.5, -.5], [.55, .2], [-.45, .25]]) { g.beginPath(); g.arc(x * r, y * r, r * .05, 0, 6.29); g.fill(); }
    g.fillStyle = '#f0a050'; g.beginPath(); g.arc(0, -r * .1, r * .3, 0, 6.29); g.fill();
    g.strokeStyle = '#f8e0a0'; g.beginPath(); g.ellipse(0, -r * .1, r * .55, r * .14, -.3, 0, 6.29); g.stroke();
  }
  g.font = `900 ${r * .3}px "Segoe UI Black", "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = '#2a1a2c'; g.lineWidth = r * .09; g.strokeText(label, 0, r * .66); g.fillStyle = '#ffffff'; g.fillText(label, 0, r * .66);
  g.restore();
}
const popK = (t, t0, d = .3) => { const k = Math.max(0, Math.min(1, (t - t0) / d)); return k <= 0 ? 0 : 1 + Math.sin(k * Math.PI) * .3 * (1 - k) - (1 - k) * (1 - k) * 1; };
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Wd / 1080, T = W;
  // the logo: big at the name, then gone (it lives on the wall sign); back at the end
  const l0 = T('Tuğçenin'), l1 = T('Şimdi');
  if (t > l0 - .1 && t < l1 + .3) {
    const k = popK(t, l0 - .1, .35), out = 1 - lin(t, l1 - .05, l1 + .25);
    logo(g, Wd / 2, H * .2, s * .95 * Math.max(0, k) * (.6 + .4 * out), out);
  }
  // topic stickers
  const st = [['bilimden', 'bilim', 'BİLİM', .24], ['tarihten', 'tarih', 'TARİH', .5], ['uzaydan', 'uzay', 'UZAY', .76]];
  const tEnd = T('Yok') - .35;
  for (const [w, kind, label, x] of st) {
    const t0 = T(w) - .05; if (t < t0 || t > tEnd + .5) continue;
    const k = popK(t, t0, .3), out = 1 - lin(t, tEnd, tEnd + .4);
    sticker(g, Wd * x, H * .12 + Math.sin(t * 2 + x * 9) * 8 * s, 120 * s * Math.max(0, k), kind, label, out);
  }
  // "?!" next to her head at "Yok artık"
  const y0 = T('Yok');
  if (t > y0 && t < T('diyeceğiniz') + .2) {
    const k = popK(t, y0, .25);
    g.save(); g.translate(Wd * .78, H * .3); g.rotate(.15 + Math.sin(t * 12) * .05); g.scale(k * s, k * s);
    g.font = '900 190px "Segoe UI Black", "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = '#2a1a2c'; g.lineWidth = 22; g.strokeText('?!', 0, 0); g.fillStyle = '#f0c040'; g.fillText('?!', 0, 0); g.restore();
  }
  drawCaption(g, groups, t, Wd, H);
  // ABONE OL + bell, from "takip" to the end
  const b0 = T('takip');
  if (t > b0) {
    const k = popK(t, b0, .35), clicked = t > T('destek') + .05, pulse = 1 + .04 * Math.sin((t - b0) * 6);
    const bw = 470 * s, bh = 112 * s, cx = Wd / 2 - 60 * s, cy = H * .83;
    g.save(); g.translate(cx, cy); g.scale(Math.max(0, k) * pulse, Math.max(0, k) * pulse);
    g.fillStyle = 'rgba(20,10,20,.4)'; g.beginPath(); g.roundRect(-bw / 2 + 6 * s, -bh / 2 + 8 * s, bw, bh, 24 * s); g.fill();
    g.fillStyle = clicked ? '#8a8a96' : '#e8283a'; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 24 * s); g.fill();
    g.strokeStyle = '#2a1a2c'; g.lineWidth = 6 * s; g.stroke();
    g.fillStyle = '#ffffff'; g.font = `900 ${54 * s}px "Segoe UI Black", "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(clicked ? 'ABONE OLUNDU' : 'ABONE OL', 0, 3 * s);
    // the bell
    const bx = bw / 2 + 90 * s, ring = clicked ? Math.sin((t - T('destek')) * 30) * Math.exp(-(t - T('destek')) * 3) * .5 : 0;
    g.save(); g.translate(bx, 0); g.rotate(ring);
    g.fillStyle = clicked ? '#f0c040' : '#ffffff'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 6 * s;
    g.beginPath(); g.moveTo(-38 * s, 26 * s); g.quadraticCurveTo(-34 * s, -40 * s, 0, -42 * s); g.quadraticCurveTo(34 * s, -40 * s, 38 * s, 26 * s); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.arc(0, 34 * s, 10 * s, 0, 6.29); g.fill(); g.stroke();
    g.restore();
    // a hand cursor that clicks
    const ck = lin(t, T('edip'), T('destek') + .05), px = -60 * s + (1 - ck) * 260 * s, py = 30 * s + (1 - ck) * 200 * s, press = clicked && t < T('destek') + .25 ? .85 : 1;
    if (t < T('sevinirim')) {
      g.save(); g.translate(px, py); g.scale(press, press); g.fillStyle = '#ffffff'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 70 * s); g.lineTo(18 * s, 54 * s); g.lineTo(30 * s, 82 * s); g.lineTo(42 * s, 76 * s); g.lineTo(30 * s, 50 * s); g.lineTo(54 * s, 48 * s); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
    g.restore();
  }
  // the end: confetti and the logo
  const e0 = T('başlasın') + .25;
  if (t > e0) {
    const u = t - e0, cols = ['#e8283a', '#f0c040', '#5aa040', '#4a8ad0', '#e86a9a', '#ffffff'];
    for (let i = 0; i < 140; i++) {
      const a = hash(i, 1) * Math.PI - Math.PI, sp = (600 + hash(i, 2) * 900) * s;
      const x = Wd / 2 + Math.cos(a) * sp * u * .9 + Math.sin(u * 4 + i) * 20 * s, y = H * .55 + Math.sin(a) * sp * u + 900 * s * u * u;
      if (y > H + 40) continue;
      g.save(); g.translate(x, y); g.rotate(u * 8 + i); g.fillStyle = cols[i % cols.length]; g.fillRect(-9 * s, -5 * s, 18 * s, 10 * s); g.restore();
    }
    logo(g, Wd / 2, H * .22, s * .95 * Math.max(0, popK(t, e0 + .1, .4)), 1);
  }
}
