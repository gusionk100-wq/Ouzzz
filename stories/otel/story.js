// Otel (The Hotel) — an English horror short in the egg-head style. Fiction, the user's own script.
// The receptionist: "never open the window after midnight." Room 412, fourth floor, the window faces a brick wall.
// 12:03: someone knocks on the glass. A little girl outside, four floors up, hands on the window. Her breath doesn't fog
// the glass. He closes the curtain, calls the desk: "Which window did you open?" — "Then why is she standing in your room?"
// Sets: ROOM (x 0: room 412, the window, outside it the facade, a brick wall 1.6 m away and the alley 11 m below)
//       LOBBY (x 100: the front desk, the key rack). No hard cuts: glides; five whips.
import * as THREE from 'three';
import { stoneTex, woodTex, carpetTex, tileTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D, holedWall } from '/engine/src/vista.js';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, beam, glow, addBlend } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';

export const NAME = 'otel';
export const FPS = 30;
export let DUR = 34;   // recomputed in setup() from the last word
export const CUES = [];

const S = smoother;
const ramp = (t, a, b) => S((t - a) / (b - a));
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const lerpN = (a, b, k) => a + (b - a) * k;
const V = (...a) => new THREE.Vector3(...a);
const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
const hash = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
let W, groups;
let cast = {}, sets = {}, smokes = {}, dyn = {};

function wordTimes(words) {
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const f = (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.start; throw new Error('word not found: ' + w + ' #' + n); };
  f.end = (w, n = 1) => { let k = 0; for (const x of words) if (norm(x.word) === norm(w) && ++k === n) return x.end; throw new Error('word not found: ' + w); };
  return f;
}
function shadows(g) {
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (o.material.isMeshLambertMaterial) o.receiveShadow = true;
    if (/Box|Cylinder|Extrude|Lathe|Torus|Sphere|Shape/.test(o.geometry.type) && !o.userData.noShadow) o.castShadow = true;
  });
}
function keySpot(color, intensity, pos, target, angle, { size = 2048, near = 1, far = 60, penumbra = .35, decay = 0 } = {}) {
  const l = new THREE.SpotLight(color, intensity, 0, angle, penumbra, decay);
  l.position.set(...pos); l.target.position.set(...target); l.castShadow = true;
  l.shadow.mapSize.set(size, size); l.shadow.camera.near = near; l.shadow.camera.far = far; l.shadow.bias = -.0006; l.shadow.normalBias = .03; l.shadow.radius = 3;
  return l;
}
function pointKey(color, intensity, pos, { distance = 0, decay = 1, near = .1, far = 14, size = 1024 } = {}) {
  const l = new THREE.PointLight(color, intensity, distance, decay); l.position.set(...pos); l.castShadow = true;
  l.shadow.mapSize.set(size, size); l.shadow.camera.near = near; l.shadow.camera.far = far; l.shadow.bias = -.002; l.shadow.normalBias = .04; l.shadow.radius = 4;
  return l;
}
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tx(c, rep = [1, 1]) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
const box = (w, h, d, m, x, y, z, g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const cyl = (r0, r1, h, m, x, y, z, g, seg = 32) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); b.position.set(x, y, z); g.add(b); return b; };
function screenCard(w, h, pw, draw, { add = false, gain = 1.3, layer = 0 } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), transparent: add, depthWrite: !add, side: THREE.DoubleSide });
  if (add) addBlend(m);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.layers.set(layer); mesh.userData.noShadow = true;
  let key = null;
  mesh.paint = (k, ...a) => { if (k === key) return; key = k; draw(g, c.width, c.height, ...a); t.needsUpdate = true; };
  return mesh;
}

// ---------------------------------------------------------------- PAINTED TEXTURES (light fills, thin dark outlines)
// teal damask wallpaper: pale stripes with small cream medallions; one tile = .6 m x .6 m
function damaskTex({ base = '#6f9aa2', rep = [1, 1] } = {}) {
  const S2 = 512, [c, g] = cv(S2, S2), R = rng(12);
  g.fillStyle = base; g.fillRect(0, 0, S2, S2);
  for (let k = 0; k < 120; k++) { g.globalAlpha = .1; g.fillStyle = shade(base, .88 + R() * .24); g.beginPath(); g.ellipse(R() * S2, R() * S2, 20 + R() * 50, 10 + R() * 30, R() * 3, 0, 6.29); g.fill(); }
  g.globalAlpha = 1;
  g.fillStyle = shade(base, 1.12); g.fillRect(0, 0, 60, S2); g.fillRect(256, 0, 60, S2);
  g.fillStyle = shade(base, .8); g.fillRect(58, 0, 3, S2); g.fillRect(314, 0, 3, S2);
  const med = (x, y, s) => {
    g.fillStyle = D('#e8e0c4'); g.strokeStyle = shade(base, .62); g.lineWidth = 3;
    g.beginPath(); g.moveTo(x, y - 44 * s); g.bezierCurveTo(x + 34 * s, y - 20 * s, x + 30 * s, y + 20 * s, x, y + 44 * s); g.bezierCurveTo(x - 30 * s, y + 20 * s, x - 34 * s, y - 20 * s, x, y - 44 * s); g.fill(); g.stroke();
    g.fillStyle = shade(base, 1.05); g.beginPath(); g.ellipse(x, y, 10 * s, 16 * s, 0, 0, 6.29); g.fill(); g.stroke();
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(x + sx * 14 * s, y + 30 * s); g.quadraticCurveTo(x + sx * 40 * s, y + 40 * s, x + sx * 46 * s, y + 16 * s); g.stroke(); }
  };
  med(158, 128, 1); med(414, 384, 1); med(158, 384 + 256, 1); med(414, 128 - 256, 1); med(414, 128 + 256 + 256, 1);
  return tx(c, rep);
}
// cheap hotel wallpaper: two pale stripes and a thin line; one tile = .5 m wide
function stripeTex({ a = '#c8b88a', b = '#b8a87a', line = '#8a7a58', rep = [1, 1] } = {}) {
  const [c, g] = cv(256, 256), R = rng(5);
  g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; g.fillRect(128, 0, 128, 256);
  g.fillStyle = line; g.fillRect(124, 0, 4, 256); g.fillRect(252, 0, 4, 256);
  for (let i = 0; i < 300; i++) { g.fillStyle = D(R() < .5 ? '#000000' : '#ffffff', .03); g.fillRect(R() * 256, R() * 256, 3 + R() * 10, 3 + R() * 10); }
  return tx(c, rep);
}
function curtainTex(base = '#7a6a3a') {
  const [c, g] = cv(256, 512);
  g.fillStyle = D(base); g.fillRect(0, 0, 256, 512);
  for (let x = 0; x < 256; x += 32) { const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, D(shade(base, .6))); gr.addColorStop(.5, D(shade(base, 1.2))); gr.addColorStop(1, D(shade(base, .6))); g.fillStyle = gr; g.fillRect(x, 0, 32, 512); }
  g.fillStyle = D(shade(base, .5)); g.fillRect(0, 0, 256, 14); g.fillRect(0, 498, 256, 14);
  return tx(c);
}
const brickTex = (base, rep) => stoneTex({ base, seam: shade(base, .55), bw: 128, bh: 42, seed: 6, rep });
function asphaltTex() {
  const [c, g] = cv(512, 512), R = rng(41);
  g.fillStyle = D('#2a2c3a'); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = D(R() < .5 ? '#363848' : '#20222e', .8); g.fillRect(R() * 512, R() * 512, 3, 3); }
  for (let i = 0; i < 6; i++) { g.fillStyle = D('#4a5470', .5); g.beginPath(); g.ellipse(R() * 512, R() * 512, 30 + R() * 50, 12 + R() * 20, R() * 3, 0, 6.29); g.fill(); }
  return tx(c, [4, 4]);
}

// ---------------------------------------------------------------- ROOM 412 (x 0)
const WX = -.6, WIN = { x0: WX - .55, x1: WX + .55, y0: .85, y1: 2.15 }, ZW = -2.5, ZF = -2.66, ZB = -4.3, YA = -11;
const NS = V(1.8, 0, -2.22), LAMP = V(2.0, 1.0, -2.3), CLOCK = V(1.55, .63, -2.16), PHONE = V(1.8, .6, -2.15);
const HANDLE = V(WX + .47, 1.35, -2.535);
function buildRoom(scene) {
  const g = new THREE.Group(); scene.add(g);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5), painted(carpetTex({ base: '#6a3a44', band: '#a8784a', rows: 5, rep: [2, 2] }))); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0); g.add(floor);
  const wpU = () => painted(stripeTex({ rep: [2, 2] }));      // ShapeGeometry uv = metres: a tile is .5 m
  const back = holedWall(4.4, 2.7, [WIN.x0, WIN.y0, WIN.x1, WIN.y1], wpU()); back.position.set(0, 0, ZW); g.add(back);
  const wp = (w, h) => painted(stripeTex({ rep: [w / .5, h / .5] }));
  const left = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.7), wp(5, 2.7)); left.rotation.y = Math.PI / 2; left.position.set(-2.2, 1.35, 0); g.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.7), wp(5, 2.7)); right.rotation.y = -Math.PI / 2; right.position.set(2.2, 1.35, 0); g.add(right);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.7), wp(4.4, 2.7)); front.rotation.y = Math.PI; front.position.set(0, 1.35, 2.5); g.add(front);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5), flat('#c8c0a8')); ceil.rotation.x = Math.PI / 2; ceil.position.y = 2.7; g.add(ceil);
  const skirt = flat('#4a3a32');
  box(4.4, .1, .03, skirt, 0, .05, ZW + .015, g); box(.03, .1, 5, skirt, -2.185, .05, 0, g); box(.03, .1, 5, skirt, 2.185, .05, 0, g);
  // the window: reveal (wall thickness), a white frame, the glass, a handle on the right
  const rev = flat('#d8d0b8'), fm = flat('#eeeae0');
  box(1.1, .04, .15, rev, WX, WIN.y0 - .02, (ZW + ZF) / 2, g); box(1.1, .04, .15, rev, WX, WIN.y1 + .02, (ZW + ZF) / 2, g);
  for (const s of [-1, 1]) box(.04, 1.3, .15, rev, WX + s * .57, 1.5, (ZW + ZF) / 2, g);
  box(1.24, .07, .06, fm, WX, WIN.y0 - .02, ZW + .04, g); box(1.24, .07, .06, fm, WX, WIN.y1 + .02, ZW + .04, g);
  for (const s of [-1, 1]) box(.07, 1.37, .06, fm, WX + s * .585, 1.5, ZW + .04, g);
  box(1.3, .05, .2, fm, WX, WIN.y0 - .06, ZW + .07, g);                                     // inner sill
  dyn.handle = box(.03, .14, .04, flat('#c8b070'), HANDLE.x, HANDLE.y, HANDLE.z, g);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), new THREE.MeshBasicMaterial({ color: '#a8c0e8', transparent: true, opacity: .07, depthWrite: false }));
  glass.position.set(WX, 1.5, -2.585); glass.layers.set(1); glass.renderOrder = 5; glass.userData.noShadow = true; g.add(glass);
  // his breath on the glass (inner side): a soft pale patch
  { const [c, gg] = cv(256, 256), gr = gg.createRadialGradient(128, 128, 10, 128, 128, 126); gr.addColorStop(0, 'rgba(235,240,255,.85)'); gr.addColorStop(.5, 'rgba(225,232,250,.45)'); gr.addColorStop(1, 'rgba(220,230,250,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, 256, 256);
    dyn.fogM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(.34, .26), dyn.fogM); f.position.set(WX + .19, 1.36, -2.575); f.layers.set(1); f.renderOrder = 6; f.userData.noShadow = true; g.add(f); }
  // curtains on a rod
  box(1.9, .03, .03, flat('#8a7a5a'), WX, 2.36, ZW + .12, g);
  dyn.curt = [-1, 1].map(s => { const cu = box(.68, 1.78, .06, painted(curtainTex()), WX + s * .32, 1.46, ZW + .08, g); cu.userData.noShadow = true; return cu; });
  // the bed (headboard on the right wall), the nightstand with the lamp, the clock, the phone; a painting; a suitcase
  const bed = new THREE.Group(); bed.position.set(1.2, 0, -.85); g.add(bed);
  box(2.0, .36, 1.5, flat('#5a4038'), 0, .18, 0, bed); box(1.95, .16, 1.45, flat('#e8e4d8'), 0, .44, 0, bed);
  box(1.3, .08, 1.5, flat('#8a3a3a'), -.3, .53, 0, bed); box(.36, .12, 1.3, flat('#f2eee4'), .75, .58, 0, bed);
  box(.08, 1.1, 1.6, painted(woodTex({ base: '#6a4a3a', plank: 64 })), 1.0, .55, 0, bed);
  box(.7, .55, .45, painted(woodTex({ base: '#6a4a3a', plank: 64 })), NS.x, .275, NS.z, g); box(.74, .03, .48, flat('#4a3430'), NS.x, .565, NS.z, g);
  cyl(.06, .08, .03, flat('#c8a868'), LAMP.x, .595, LAMP.z, g, 16); cyl(.015, .015, .3, flat('#c8a868'), LAMP.x, .75, LAMP.z, g, 8);
  dyn.shadeM = new THREE.MeshBasicMaterial({ color: HDR(2.2, 1.6, .9), side: THREE.DoubleSide });
  { const s2 = cyl(.1, .16, .2, dyn.shadeM, LAMP.x, .97, LAMP.z, g, 24); s2.userData.noShadow = true; }
  dyn.lampGlow = glow(scene, [LAMP.x, .97, LAMP.z], '#ffc070', .7, .5);
  box(.18, .09, .08, flat('#2a2a30'), CLOCK.x, CLOCK.y - .01, CLOCK.z, g);
  dyn.clock = screenCard(.15, .06, 300, drawClock, { add: true, gain: 2.2, layer: 1 }); dyn.clock.position.set(CLOCK.x, CLOCK.y, CLOCK.z + .042); g.add(dyn.clock);
  // the phone: a beige body and a handset on the cradle
  box(.2, .07, .16, flat('#d8ccb0'), PHONE.x, .615, PHONE.z, g);
  dyn.handset = box(.22, .04, .05, flat('#c8bc9c'), PHONE.x, .67, PHONE.z, g);
  box(.06, .95, .7, flat('#7a5a3a'), 2.17, 1.7, -.85, g);
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(.62, .86), painted(seaTex())); p.rotation.y = -Math.PI / 2; p.position.set(2.135, 1.7, -.85); g.add(p); }
  box(.75, .5, .25, flat('#3a4a6a'), -1.55, .27, .9, g); box(.2, .04, .04, flat('#2a2a30'), -1.55, .55, .9, g);
  box(.8, .75, .45, painted(woodTex({ base: '#5a4038', plank: 64 })), -1.9, .375, -1.0, g).rotation.y = Math.PI / 2;
  // lights: the lamp (warm, shadows); a ceiling light for the evening; a cold fill
  const L = new THREE.Group(); scene.add(L);
  dyn.lampL = pointKey('#ffc880', 5, [LAMP.x - .05, 1.0, LAMP.z + .12], { far: 10 }); L.add(dyn.lampL);
  dyn.ceilL = new THREE.PointLight('#ffe0b0', 0, 8, 1.2); dyn.ceilL.position.set(0, 2.5, 0); L.add(dyn.ceilL);
  cyl(.22, .26, .06, new THREE.MeshBasicMaterial({ color: '#f4ecd8' }), 0, 2.67, 0, g, 24).userData.noShadow = true;
  sets.room = { g, L };
  shadows(g);
}
function seaTex() {
  const [c, g] = cv(256, 352);
  const gr = g.createLinearGradient(0, 0, 0, 352); gr.addColorStop(0, D('#e8c890')); gr.addColorStop(.55, D('#d89a7a')); gr.addColorStop(.56, D('#4a7a9a')); gr.addColorStop(1, D('#2a4a6a'));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 352);
  g.fillStyle = D('#fff2d0'); g.beginPath(); g.arc(150, 180, 30, Math.PI, 0); g.fill();
  g.strokeStyle = D('#c8d8e8'); g.lineWidth = 3; for (let y = 210; y < 352; y += 22) { g.beginPath(); g.moveTo(30, y); g.lineTo(220, y); g.stroke(); }
  return tx(c);
}
function drawClock(g, w, h, txt = '12:03') {
  g.fillStyle = '#000000'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ff2a20'; g.font = '700 98px "DejaVu Sans Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(txt, w / 2, h / 2 + 4);
}

// the outside: our facade (other windows), the brick wall across the gap, the alley far below
function buildOutside(scene) {
  const g = new THREE.Group(); scene.add(g);
  const fac = holedWall(24, 18, [-WIN.x1, WIN.y0 - YA, -WIN.x0, WIN.y1 - YA], painted(brickTex('#8a4a3a', [1, 1])));
  fac.rotation.y = Math.PI; fac.position.set(0, YA, ZF); g.add(fac);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(24, 22), painted(brickTex('#7a4438', [24, 22])));
  wall.position.set(0, YA + 11, ZB); g.add(wall); dyn.across = wall;
  // windows of the other rooms: dark or lit, with a sill; ours has the sill too
  const R = rng(17);
  for (let fl = 0; fl < 4; fl++) for (const x of [-6, -3.6, WX, 2.4, 5.4]) {
    const y = 1.5 - fl * 3.2; if (fl === 0 && x === WX) { box(1.3, .08, .14, flat('#9a8a7a'), WX, WIN.y0 - .06, ZF - .07, g); continue; }
    const lit = R() < .3;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), lit ? new THREE.MeshBasicMaterial({ color: HDR(1.0, .75, .42) }) : flat('#1a2236'));
    m.rotation.y = Math.PI; m.position.set(x, y, ZF - .005); g.add(m); m.userData.noShadow = true;
    box(1.3, .08, .14, flat('#9a8a7a'), x, y - .7, ZF - .07, g);
  }
  for (let fl = 0; fl < 6; fl++) for (const x of [-5, -2, 1, 4]) {          // across: a few windows too, high and low
    if (R() < .45) continue; const y = 4.6 - fl * 3.2; if (y > -.5 && y < 3) continue;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.2), R() < .25 ? new THREE.MeshBasicMaterial({ color: HDR(.75, .58, .34) }) : flat('#1c2238'));
    m.position.set(x, y, ZB + .005); g.add(m); m.userData.noShadow = true;
  }
  cyl(.06, .06, 22, flat('#4a4a52'), 1.9, YA + 11, ZB + .1, g, 10);                     // a drain pipe
  box(.7, .5, .45, flat('#8a8a90'), -2.4, -1.2, ZB + .25, g);                          // an AC unit
  // the alley: wet asphalt, a dumpster, bags, a lamp
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), painted(asphaltTex())); gr.rotation.x = -Math.PI / 2; gr.position.set(0, YA, -15); g.add(gr);
  box(1.6, 1.1, .9, flat('#2a5a4a'), -1.2, YA + .55, ZB + .55, g); box(1.7, .08, 1.0, flat('#1e4236'), -1.2, YA + 1.12, ZB + .55, g);
  for (const [x, z] of [[.3, -3.7], [.7, -3.9], [.45, -3.3]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), flat('#1a1a22')); b.scale.y = .7; b.position.set(x, YA + .2, z); g.add(b); }
  const lamp = (x, y) => { box(.4, .06, .06, flat('#2a2a30'), x, y, ZB + .2, g); const b = cyl(.1, .06, .1, new THREE.MeshBasicMaterial({ color: HDR(2.6, 1.7, .8) }), x, y - .08, ZB + .38, g, 12); b.userData.noShadow = true; glow(scene, [x, y - .1, ZB + .38], '#ffa860', .9, .55); };
  lamp(.8, YA + 3.6); lamp(-.3, 4.0);
  const L = new THREE.Group(); scene.add(L);
  dyn.alleyL = new THREE.PointLight('#ffa860', 9, 14, 1.3); dyn.alleyL.position.set(.8, YA + 3.4, ZB + .5); L.add(dyn.alleyL);
  dyn.wallL = new THREE.PointLight('#ffb070', 7, 7, 1.1); dyn.wallL.position.set(-.3, 2.6, ZB + .6); L.add(dyn.wallL);
  dyn.facL = new THREE.SpotLight('#9fb0f0', 0, 0, .5, .6, 0); dyn.facL.position.set(WX + 2, -4, -11); dyn.facL.target.position.set(WX, -3, ZF); L.add(dyn.facL, dyn.facL.target);
  dyn.winGlow = glow(scene, [WX, 1.5, ZF - .1], '#ffc070', 1.6, .5);
  sets.out = { g, L };
  shadows(g);
}

// ---------------------------------------------------------------- LOBBY (x 100)
const LX = 100, DESKZ = -.9, RC = V(LX + .1, 0, -1.55), HM = V(LX - .25, 0, .45), LPHONE = V(LX + .72, 1.13, -1.0), BLAMP = V(LX + 1.05, 1.13, -1.0);
const KEY0 = V(LX + .02, 1.136, -1.05), KEY1 = V(LX - .14, 1.136, -.7);
function buildLobby(scene) {
  const g = new THREE.Group(); scene.add(g);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), painted(tileTex({ a: '#3a3a4a', b: '#d8d0c0', ink: '#2a2a30', rep: [10, 8] }))); fl.rotation.x = -Math.PI / 2; fl.position.set(LX, 0, .5); g.add(fl);
  const wp = (w, h) => painted(damaskTex({ base: '#4a6a52', rep: [w / .6, h / .6] }));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(7, 3), wp(7, 3)); back.position.set(LX, 1.5, -2.5); g.add(back);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), wp(6, 3)); w.rotation.y = -s * Math.PI / 2; w.position.set(LX + s * 3.5, 1.5, .5); g.add(w); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), flat('#c8c0a8')); ceil.rotation.x = Math.PI / 2; ceil.position.set(LX, 3, .5); g.add(ceil);
  box(7, .9, .04, painted(woodTex({ base: '#5a3a2e', plank: 96, vertical: true, rep: [6, 1] })), LX, .45, -2.47, g); box(7, .06, .06, flat('#c8b080'), LX, .92, -2.46, g);
  // the desk
  const dm = painted(woodTex({ base: '#6a3a2a', plank: 96, vertical: true, rep: [2, 1] }));
  box(2.6, 1.08, .55, dm, LX, .54, DESKZ, g); box(2.72, .05, .68, painted(woodTex({ base: '#8a5a3e', plank: 64 })), LX, 1.105, DESKZ, g);
  for (const x of [-.9, -.3, .3, .9]) box(.5, .7, .02, flat('#7a4a36'), LX + x, .55, DESKZ + .285, g);
  // the key rack and a brass sign
  const rack = screenCard(1.3, .9, 520, drawRack, { gain: 1.0 }); rack.paint('0'); rack.position.set(LX - .45, 1.75, -2.47); g.add(rack);
  box(1.36, .96, .03, flat('#3a2a22'), LX - .45, 1.75, -2.49, g);
  const sign = screenCard(1.0, .22, 500, (c, w, h) => { c.fillStyle = D('#c8a050'); c.fillRect(0, 0, w, h); c.strokeStyle = D('#5a4020'); c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = D('#3a2810'); c.font = '700 54px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('RECEPTION', w / 2, h / 2 + 3); }, { gain: 1.0 });
  sign.paint('0'); sign.position.set(LX + .85, 2.15, -2.47); g.add(sign);
  // on the desk: a bell, the guest book, the phone, a banker's lamp
  cyl(.05, .06, .02, flat('#c8a050'), LX - .75, 1.14, -.78, g, 16); { const d = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 8, 0, 6.29, 0, Math.PI / 2), flat('#e8c870')); d.position.set(LX - .75, 1.15, -.78); g.add(d); }
  box(.34, .03, .24, flat('#5a2a2a'), LX - .4, 1.145, -.82, g); box(.32, .01, .22, flat('#f2ead8'), LX - .4, 1.162, -.82, g);
  box(.2, .07, .16, flat('#c8bc9c'), LPHONE.x, 1.165, LPHONE.z, g);
  dyn.lhandset = box(.22, .04, .05, flat('#d8ccb0'), LPHONE.x, 1.22, LPHONE.z, g);
  cyl(.05, .06, .02, flat('#c8a050'), BLAMP.x, 1.14, BLAMP.z, g, 16); cyl(.012, .012, .25, flat('#c8a050'), BLAMP.x, 1.27, BLAMP.z, g, 8);
  { const s2 = new THREE.Mesh(new THREE.CylinderGeometry(.05, .13, .1, 20, 1, true, 0, Math.PI), new THREE.MeshLambertMaterial({ color: '#1e7a4a', side: THREE.DoubleSide })); s2.position.set(BLAMP.x, 1.4, BLAMP.z); s2.rotation.y = Math.PI / 2; g.add(s2); }
  glow(scene, [BLAMP.x, 1.36, BLAMP.z + .05], '#ffd090', .5, .45);
  // the key for 412: a brass key and a tag
  dyn.key = new THREE.Group(); dyn.key.scale.setScalar(1.8); g.add(dyn.key);
  box(.075, .006, .02, flat('#e8c050'), .0, 0, -.05, dyn.key);
  const tag = screenCard(.06, .09, 120, (c, w, h) => { c.fillStyle = D('#c82a2a'); c.beginPath(); c.roundRect(0, 0, w, h, 14); c.fill(); c.fillStyle = '#ffffff'; c.font = '900 44px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('412', w / 2, h * .58); c.fillStyle = D('#3a1010'); c.beginPath(); c.arc(w / 2, 18, 8, 0, 6.29); c.fill(); }, { gain: 1.1 });
  tag.paint('0'); tag.rotation.x = -Math.PI / 2; tag.position.set(0, .002, .02); dyn.key.add(tag);
  // the suitcase beside him
  box(.45, .62, .22, flat('#2a4a7a'), LX + .25, .31, .6, g); box(.14, .03, .03, flat('#1a1a22'), LX + .25, .66, .6, g);
  const L = new THREE.Group(); scene.add(L);
  dyn.lobbyL = pointKey('#ffd8a0', 6, [LX + .3, 2.6, .4], { far: 10 }); L.add(dyn.lobbyL);
  dyn.blampL = new THREE.PointLight('#ffd090', 2.5, 3, 1.4); dyn.blampL.position.set(BLAMP.x, 1.3, BLAMP.z + .1); L.add(dyn.blampL);
  sets.lobby = { g, L };
  shadows(g);
}
function drawRack(g, w, h) {
  g.fillStyle = D('#5a3a28'); g.fillRect(0, 0, w, h);
  const cols = 5, rows = 4, cw = w / cols, ch = h / rows;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = c * cw, y = r * ch, n = `${4 - r}${String(c + 8).padStart(2, '0')}`;
    g.fillStyle = D('#3a2418'); g.fillRect(x + 6, y + 6, cw - 12, ch - 12);
    g.fillStyle = D('#e8d8a8'); g.font = '700 20px Georgia, serif'; g.fillText(n, x + cw / 2, y + 22);
    if (n === '412') continue;
    g.strokeStyle = D('#e8c050'); g.lineWidth = 4; g.beginPath(); g.moveTo(x + cw / 2, y + 36); g.lineTo(x + cw / 2, y + 62); g.stroke();
    g.fillStyle = D('#c82a2a'); g.beginPath(); g.roundRect(x + cw / 2 - 12, y + 62, 24, 34, 5); g.fill();
  }
}

// ---------------------------------------------------------------- CAST
export const LOOK = {
  man: { hat: 'hair', hairColor: '#2a2a30', cloth: '#5a7ab0', clothDark: '#3a5280', height: 1.76 },
  rec: { hat: 'long', hatBack: true, hairColor: '#3a2228', cloth: '#7a2234', clothDark: '#521626', glasses: true, collar: false, height: 1.64, headW: 262, headH: 250 },
  girl: { hat: 'long', hatBack: true, hairColor: '#141018', cloth: '#e4e6f0', clothDark: '#a0a4c0', body: 'robe', collar: false, height: 1.15 },
};

// ---------------------------------------------------------------- WORDS (by index into voice/words.json)
// 0 The 1 receptionist 6 thing 7 never 10 window 12 midnight 13 I 14 asked 16 why 17 but 20 slid 22 key 25 desk 27 looked
// 29 My 30 room 34 fourth 38 window 41 brick 43 At 44 three 47 midnight 48 someone 49 knocked 52 glass 53 Four 57 nothing
// 61 I 62 pulled 64 curtain 68 inches 69 A 71 girl 73 outside 74 pressing 76 hands 79 window 80 She 81 said 84 cold
// 86 asked 89 let 91 in 92 I 93 almost 95 until 97 noticed 99 breath 101 fog 103 glass 104 I 105 closed 107 curtain
// 109 called 112 desk 113 The 114 receptionist 115 answered 118 first 119 ring 121 asked 122 Which 123 window 126 open
// 127 I 128 told 131 hadn't 135 There 138 long 139 silence 140 Then 142 whispered 143 Then 144 why 147 standing 150 room
// 151 That's 152 why
let T, TE;
const THUMB = typeof location !== 'undefined' && /[?&]thumb=1/.test(location.search);
const NOCAP = typeof location !== 'undefined' && /[?&]nocap=1/.test(location.search);

// where they stand (room)
const M0 = V(-.3, 0, .6), M1W = V(1.3, 0, -1.9), M1 = V(-.05, 0, -1.1), MW = V(WX + .8, 0, -1.95), MP = V(1.05, 0, -1.9);
const GO = V(WX + .2, .46, -2.82), GR = V(-.25, 0, -2.05);   // the girl outside (floating), the girl inside

// ---------------------------------------------------------------- CAMERA
function cameraPath() {
  const gf = GO.y + 1.02;                                     // her face height outside
  const keys = [
    // the lobby: over his shoulder to her; her face; his face; the key slides; she looks away
    { t: 0, pos: [LX + .7, 1.8, 2.4], look: [LX + .1, 1.4, -1.55], fov: 40, creep: .12, drift: .005 },
    { t: T(7), dur: 1.0, pos: [LX + .35, 1.55, .25], look: [LX + .1, 1.43, -1.55], fov: 46, creep: .12, drift: .003 },
    { t: T(13), dur: .8, pos: [LX - .1, 1.62, -1.25], look: [HM.x, 1.53, HM.z], fov: 48, creep: .12, drift: .003 },
    { t: T(19), dur: .9, pos: [LX - .02, 1.6, -.25], look: [LX - .2, 1.136, -.74], fov: 42, creep: .1, drift: .002 },
    { t: T(27), dur: .7, pos: [LX + .45, 1.55, .2], look: [LX + .1, 1.43, -1.55], fov: 46, creep: .1, drift: .002 },
    // room 412: evening; he walks to the window; it faces a brick wall
    { t: T(29), dur: .4, move: 'whip', pos: [1.5, 1.75, 2.35], look: [-.3, 1.2, -2.5], fov: 60, creep: .1, drift: .006 },
    { t: T(38) + .2, dur: 1.2, pos: [WX, 1.5, .3], look: [WX, 1.45, ZB], fov: 50, creep: .1, drift: .004 },
    // 12:03: the curtains close, the light drops, the clock
    { t: T(45) + .3, dur: 1.1, pos: [1.52, .78, -1.78], look: [CLOCK.x, CLOCK.y, CLOCK.z], fov: 40, creep: .1, drift: .002 },
    // the knock: his face, turned to the window
    { t: T(48) + .1, dur: .9, pos: [.55, 1.6, .6], look: [M1.x, 1.53, M1.z], fov: 48, creep: .12, drift: .003 },
    // outside: four floors up, nothing to stand on
    { t: T(53), dur: .4, move: 'whip', pos: [WX + 2.2, -5.5, -12.5], look: [WX, -3.6, -2.66], fov: 64, creep: .1, drift: .003 },
    { t: T(60), dur: 3.5, pos: [WX + 1.6, -5.0, -11.0], look: [WX, -3.2, -2.66], fov: 64, creep: .06, drift: .002 },
    // in again: over his shoulder, the curtain opens a few inches
    { t: T(61) + .05, dur: .4, move: 'whip', pos: [WX + .25, 1.75, .3], look: [WX + .1, 1.45, -2.6], fov: 46, creep: .1, drift: .002 },
    // the gap: the girl outside, hands on the glass; her face
    { t: T(69) + .2, dur: 1.0, pos: [WX + .2, 1.5, -.95], look: [GO.x, gf - .1, GO.z], fov: 48, creep: .1, drift: .002 },
    { t: T(81), dur: 1.4, pos: [WX + .2, gf + .02, -1.15], look: [GO.x, gf, GO.z], fov: 46, creep: .1, drift: .002 },
    // "I almost did": his hand on the handle
    { t: T(92) + .1, dur: .9, pos: [WX + 1.9, 1.55, -.6], look: [WX + .45, 1.4, -2.4], fov: 44, creep: .1, drift: .002 },
    // his eyes: his breath fogs the glass, hers does not
    { t: T(96), dur: 1.0, pos: [WX + .2, 1.5, -1.85], look: [GO.x, gf - .04, GO.z], fov: 48, creep: .12, drift: .001 },
    // the curtain closes; he calls the desk
    { t: T(105) + .1, dur: .9, pos: [WX + .25, 1.75, .3], look: [WX + .1, 1.45, -2.6], fov: 46, creep: .1, drift: .002 },
    { t: T(109) + .2, dur: 1.0, pos: [.5, 1.6, -.3], look: [MP.x, 1.5, MP.z], fov: 48, creep: .1, drift: .003 },
    // the lobby at night: the phone rings; "Which window did you open?"
    { t: T(113), dur: .4, move: 'whip', pos: [LX + .15, 1.55, .25], look: [LX + .2, 1.35, -1.4], fov: 50, creep: .1, drift: .003 },
    { t: T(122), dur: 1.0, pos: [LX + .12, 1.5, .0], look: [LX + .1, 1.43, -1.55], fov: 44, creep: .12, drift: .002 },
    // back to him; the long silence; the whisper; she is in the room
    { t: T(127), dur: .4, move: 'whip', pos: [.5, 1.6, -.3], look: [MP.x, 1.5, MP.z], fov: 48, creep: .1, drift: .002 },
    { t: T(140), dur: 4.0, pos: [.62, 1.56, -.55], look: [MP.x, 1.51, MP.z], fov: 44, creep: .06, drift: .001 },
    { t: T(147) + .1, dur: 1.1, pos: [.6, 1.4, -.5], look: [GR.x, 1.0, GR.z], fov: 46, creep: .08, drift: .001 },
    { t: TE(152) + .3, dur: 2.0, pos: [.35, 1.25, -.95], look: [GR.x, 1.0, GR.z], fov: 44, creep: .06, drift: .001 },
  ];
  for (let i = 1; i < keys.length; i++) if (keys[i].t <= keys[i - 1].t) throw new Error('camera keys out of order at ' + i);
  const cp = new CamPath(keys, { fps: FPS });
  for (const k of [0, .3, .6]) cp.kick(T(49) + k, .25);
  cp.kick(T(69) + .2, .4); cp.kick(T(147) + .1, .6);
  return cp;
}
const WHIPS = () => [T(29) - .2, T(53) - .2, T(61) - .15, T(113) - .2, T(127) - .2];

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  groups = groupWords(ctx.words);
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#0e1226');
  scene.fog = new THREE.Fog('#141a32', 10, 40);
  buildRoom(scene); buildOutside(scene); buildLobby(scene);
  dyn.hemi = new THREE.HemisphereLight('#7c8cf0', '#3a3060', 1.0); scene.add(dyn.hemi);
  dyn.moon = new THREE.DirectionalLight('#8fa0e0', .5); dyn.moon.position.set(-3, 20, -8); scene.add(dyn.moon);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.arm = new Arm3D(scene, cast.man); dyn.rarm = new Arm3D(scene, cast.rec);
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['room', 29], ['knock', 43], ['outside', 53], ['girl', 61], ['fog', 92], ['call', 104], ['lobby', 113], ['silence', 127], ['end', 140]])
    cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIPS()) cue(w - .2, 'whoosh');
  cue(T(20), 'paper', { dur: .6, g: .5 });
  cue(T(42) + .4, 'curtain', { dur: 1.2 });
  for (const k of [0, .3, .6]) cue(T(49) + k, 'knock', { g: .8 });
  cue(T(53), 'wind', { dur: T(61) - T(53) + .5, g: .7 });
  cue(T(62), 'curtain', { dur: .9, g: .7 }); cue(T(69) + .2, 'boom', { g: .8 });
  cue(T(92), 'heart', { dur: T(104) - T(92) }); cue(T(101), 'rise', { dur: T(103) - T(101) + .3, g: .7 }); cue(T(103) + .3, 'boom', { g: .9 });
  cue(T(105), 'curtain', { dur: 1.0 }); cue(T(110), 'click', { g: .7 });
  cue(T(113) + .1, 'ring', { dur: T(118) - T(113) }); cue(T(119) + .1, 'click', { g: .7 });
  cue(T(135), 'drone', { dur: T(140) - T(135), g: .8 });
  cue(T(142), 'whisper', { dur: TE(150) - T(142) + .2 });
  cue(T(144), 'rise', { dur: T(147) - T(144) + .1, g: 1.0 }); cue(T(147) + .1, 'boom', { g: 1.2 });
}

// ---------------------------------------------------------------- PER FRAME
const focusOn = (cam, p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
const walkTo = (t, t0, t1, a, b) => a.clone().lerp(b, S(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))));
const bob = (t, t0, t1, f = 9) => t > t0 && t < t1 ? -Math.abs(Math.sin(t * f)) * 10 : 0;
export function frame(t, ctx) {
  const { cam, env } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const A = i => T(i) - 2 / FPS;
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  for (const c of Object.values(cast)) c.hide();
  dyn.arm.hide(); dyn.rarm.hide();
  dyn.across.visible = cam.position.z > ZB; dyn.facL.intensity = cam.position.z < ZB ? 5 : 0; dyn.winGlow.visible = cam.position.z < ZB;
  const inLobby = cam.position.x > 50, night = lin(t, T(42) + .3, T(44)), lobbyNight = t > T(110);
  // lights: the hemisphere follows the set the camera is in
  if (inLobby) { dyn.hemi.color.set(lobbyNight ? '#6a78c8' : '#ffe8c8'); dyn.hemi.groundColor.set(lobbyNight ? '#2a2440' : '#6a5040'); dyn.hemi.intensity = lobbyNight ? .7 : 1.0; }
  else { dyn.hemi.color.set('#7c8cf0'); dyn.hemi.groundColor.set('#3a3060'); dyn.hemi.intensity = lerpN(1.0, .55, night); }
  dyn.lobbyL.intensity = lobbyNight ? 1.2 : 6; dyn.blampL.intensity = lobbyNight ? 4 : 2.5;
  dyn.ceilL.intensity = 7 * (1 - night); dyn.lampL.intensity = lerpN(2.5, 4.5, night);
  dyn.clock.paint(t < T(43) - .5 ? '9:41' : '12:03', t < T(43) - .5 ? ' 9:41' : '12:03');
  // the curtains: open in the evening, closed at night; a few inches; wider; closed again
  let gap = lerpN(1, 0, S(lin(t, T(42) + .3, T(43) + .6)));
  let crack = 0;
  if (t > T(62)) crack = .4 * S(lin(t, T(62), T(65)));
  if (t > T(105)) crack = .4 * (1 - S(lin(t, T(105), T(107))));
  for (const cu of dyn.curt) {
    const s = cu.position.x < WX ? -1 : 1;
    const open = gap, cx = WX + s * (.32 + .63 * open) + (s > 0 ? crack : 0);
    cu.position.x = cx; cu.scale.x = 1 - .45 * open;
  }
  // breath on the glass: pulses while his face is at the window
  const breathe = t > T(95) && t < T(104) ? Math.max(0, Math.sin((t - T(95)) * 2.6)) : 0;
  dyn.fogM.opacity = t > T(95) && t < T(104) ? .8 * (.45 + .55 * breathe) : 0;
  // the key slides across the desk
  const ks = S(lin(t, T(20), T(24)));
  dyn.key.position.copy(KEY0).lerp(KEY1, ks); dyn.key.rotation.y = .4 - .3 * ks;
  dyn.key.visible = t < T(29);
  // the lobby phone: handset lifted from the first ring
  dyn.lhandset.visible = !(t > T(119) + .1);
  dyn.handset.visible = !(t > T(110)); dyn.handset.position.set(PHONE.x, .67, PHONE.z); dyn.handset.rotation.set(0, 0, 0);
  dyn.lhandset.position.set(LPHONE.x, 1.22, LPHONE.z); dyn.lhandset.rotation.set(0, 0, 0);
  const man = cast.man, rec = cast.rec, girl = cast.girl;
  // ---- the receptionist
  if (inLobby) {
    const rd = { expr: 'neutral', look: .05, lookY: 0, armL: [14, 20], armR: [14, 20], blink: bl(3), lit: 1, shade: '#e0d4e8', rim: { color: '#ffd8a0', a: .3 } };
    if (t < T(29)) {
      if (t > T(0) && t < TE(12) + .2) { rd.mouth = flap(env, t) * .6; rd.expr = 'focused'; rd.brow = .6; }
      if (t > T(13) && t < T(17)) { rd.expr = 'focused'; }
      const slide = t > T(19) && t < T(25) + .3;
      if (slide) { rd.noArmR = true; rd.look = -.2; rd.lookY = .5; rd.gazeY = .8; }
      if (t > T(26) + .1) { rd.look = -.85; rd.gazeX = -1; rd.expr = 'worried'; }
      rec.show(); rec.place(RC.x, 0, RC.z, cam); rec.draw(rd); rec.castFrom(V(LX + .3, 2.6, .4));
      if (slide) { const hp = dyn.key.position.clone().add(V(.03, .02, -.04)); dyn.rarm.set(1, hp, { sag: .04 }); }
    } else {
      rd.lit = 1; rd.shade = '#c8c4e8'; rd.rim = { color: '#ffd090', a: .45 };
      if (t > T(119) + .1) { rd.noArmR = true; rd.expr = 'worried'; rd.look = .05; }
      else { rd.look = .5; rd.gazeX = .8; rd.lookY = .3; rd.expr = 'worried'; }
      if (t > T(121) && t < TE(126) + .1) { rd.mouth = flap(env, t) * .7; rd.expr = 'stare'; }
      rec.show(); rec.place(RC.x, 0, RC.z, cam, [.85, .85, .95]); rec.draw(rd); rec.castFrom(BLAMP);
      if (rd.noArmR) { const hp = rec.toWorld(118, 250, .12); dyn.lhandset.visible = true; dyn.lhandset.position.copy(hp); dyn.lhandset.rotation.set(0, 0, 1.25); dyn.rarm.set(1, hp.clone().add(V(0, -.05, .01)), { sag: .04 }); }
    }
  }
  // ---- him
  let mp = null, md = { expr: 'neutral', look: 0, lookY: 0, armL: [14, 20], armR: [14, 20], blink: bl(1), lit: 1, shade: '#d4d0ee', rim: { color: '#ffc880', a: .3 } };
  if (inLobby && t < T(29)) {
    mp = HM; md.back = !(t > T(13) - .3 && t < T(17) + .2);
    if (!md.back) { md.look = -.5; md.gazeX = -.8; md.expr = 'worried'; md.mouth = t < TE(16) ? flap(env, t) * .6 : 0; }
  } else if (!inLobby && t >= T(29) - .3) {
    md.shade = night > .5 ? '#c4c4ee' : '#e0d8e8';
    if (t < T(43)) { mp = walkTo(t, T(29), T(35), M0, M1W); md.bob = bob(t, T(29), T(35)); md.back = true; md.armR = [20, 10]; }
    else if (t < T(61)) { mp = M1; md.look = -.6; md.gazeX = -1; md.expr = t > A(49) ? 'surprised' : 'neutral'; md.brow = .8; }
    else if (t < T(104)) {
      mp = walkTo(t, T(61), T(62), M1, MW); md.back = true;
      if (t > T(92) && t < T(96)) { md.back = false; md.look = -.7; md.gazeX = -1; md.expr = 'worried'; md.noArmR = true; }
    } else {
      mp = walkTo(t, T(107), T(109) + .2, MW, MP); md.bob = bob(t, T(107), T(109) + .2); md.back = t < T(108);
      if (t > T(109) + .2) { md.expr = 'worried'; md.look = -.15; md.noArmR = true; md.phone = 1; md.sweat = t > T(127) ? 1 : 0; md.brow = .7; }
      if (t > T(127) && t < TE(134) + .1) md.mouth = flap(env, t) * .6;
      if (t > T(143)) { md.expr = 'surprised'; md.brow = 1; md.blink = 0; }
    }
  }
  if (!inLobby && t > T(42) + .3 && t < T(46)) mp = null;   // the glide to the clock passes through him
  if (mp) {
    man.show(); man.place(mp.x, 0, mp.z, cam); man.draw(md); man.castFrom(inLobby ? V(LX + .3, 2.6, .4) : t < T(43) ? V(0, 2.5, 0) : LAMP);
    if (md.phone) { const hp = man.toWorld(122, 260, .12); dyn.handset.visible = true; dyn.handset.position.copy(hp); dyn.handset.rotation.set(0, 0, 1.25); dyn.arm.set(1, hp.clone().add(V(0, -.05, .01)), { sag: .04 }); }
    else if (md.noArmR) { const k = ramp(t, T(92), T(93)); dyn.arm.set(1, man.toWorld(150, 520, .1).lerp(HANDLE.clone().add(V(0, 0, .03)), k), { sag: .05 }); }
  }
  // ---- the girl: outside the glass (only while the curtain is open), then in the room
  const gd = { expr: 'stare', look: 0, lookY: 0, armL: [150, 25], armR: [150, 25], blink: 0, lit: -1, shade: '#c8d4f0', rim: { color: '#ffb070', a: .25 } };
  if (!inLobby && t > T(62) + .3 && t < T(107)) {
    if (t > T(80) && t < TE(91)) gd.mouth = flap(env, t) * .35;
    if (THUMB) gd.red = 1;
    const hov = .015 * Math.sin(t * 1.7);
    girl.show(); girl.place(GO.x, GO.y + hov, GO.z, cam, [.72, .78, .94]); girl.draw(gd); girl.castFrom(V(-.3, 3.8, ZB + .5));
  }
  if (!inLobby && (t > T(143) + .2 || (THUMB && t > T(140)))) {
    const k = THUMB ? 1 : ramp(t, T(143) + .2, T(147));
    Object.assign(gd, { red: THUMB ? 1 : ramp(t, T(151) - .1, T(152)), armL: [14, 20], armR: [14, 20], lit: 1, shade: '#b8c0e8', rim: { color: '#ffc880', a: .25 } });
    girl.show(); girl.place(GR.x, 0, GR.z, cam, [.55 + .3 * k, .6 + .3 * k, .75 + .3 * k]); girl.draw(gd); girl.castFrom(LAMP);
  }
  // ---- the look of the frame
  let look;
  const gface = V(GO.x, GO.y + 1.02, GO.z);
  if (inLobby) look = t > T(19) && t < T(27) - .2 ? focusOn(cam, dyn.key.position, 5, .1) : focusOn(cam, V(RC.x, 1.45, RC.z), 3, .6);
  else if (t < T(43)) look = focusOn(cam, t < T(38) ? V(mp.x, 1.5, mp.z) : V(WX, 1.4, ZB), 2, 1.0);
  else if (t < T(48)) look = focusOn(cam, CLOCK, 5, .1);
  else if (t < T(53) || (t > T(61) && t < T(69))) look = focusOn(cam, t < T(53) ? V(M1.x, 1.55, M1.z) : V(WX, 1.5, ZW), 3, .6);
  else if (t < T(61)) look = { focus: 10, coc: 1, range: 20 };
  else if (t < T(105)) look = focusOn(cam, t > T(92) && t < T(96) ? HANDLE : gface, 3, .3);
  else if (t < T(143)) look = focusOn(cam, V(mp ? mp.x : 0, 1.52, mp ? mp.z : 0), 3, .5);
  else look = focusOn(cam, t > T(146) ? V(GR.x, 1.0, GR.z) : V(MP.x, 1.52, MP.z), 3, .5);
  Object.assign(look, { sat: 1.05, lift: [.07, .07, .12], bloom: .9, vignette: .42 });
  look.tint = !inLobby && night > .5 ? [.96, .98, 1.05] : [1, 1, 1];
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (t >= T(147) + .1 && t < T(147) + .1 + 2 / FPS) ? .22 : 0;
  look.captions = false;
  return look;
}

// the captions, a SUBSCRIBE button at the end
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  drawCaption(g, groups, t, Wd, H);
  const t0 = TE(152) + .15;
  if (t > t0) {
    const k = Math.min(1, (t - t0) / .35), pop = k < 1 ? 1 + .25 * Math.sin(k * Math.PI) : 1 + .04 * Math.sin((t - t0) * 6);
    const bw = 420 * s * pop, bh = 104 * s * pop, x = Wd / 2 - bw / 2, y = H * .82 - bh / 2;
    g.save(); g.globalAlpha = Math.min(1, k * 1.5);
    g.fillStyle = 'rgba(20,10,20,.45)'; g.beginPath(); g.roundRect(x + 6 * s, y + 8 * s, bw, bh, 20 * s); g.fill();
    g.fillStyle = '#e8283a'; g.beginPath(); g.roundRect(x, y, bw, bh, 20 * s); g.fill();
    g.strokeStyle = '#2a1a2c'; g.lineWidth = 6 * s; g.stroke();
    g.fillStyle = '#ffffff'; g.font = `900 ${50 * s * pop}px "Segoe UI Black", "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SUBSCRIBE', Wd / 2, y + bh / 2 + 2 * s);
    g.restore();
  }
}
