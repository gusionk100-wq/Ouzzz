// Yarin 3 ("A text from tomorrow", What If #4, PART 3: the viewers chose MEET) — the user's own plot.
// The text: "Old house on Miller Road. Come alone." He drives there in the rain; the door is open; HE waits inside:
// his own face, worse (cut hands, a torn ear). "You made me": he was one of the scientists; healthier humans; one of
// them escaped, worse than all of them: it becomes your mother, your girlfriend, anyone, and copies itself. The one who
// broke his door (PART 2) was IT. The rod: one button erases memories. HE pulls a glass prism out of his coat: "all I
// could steal from the lab"; in the air it starts to glow. The viewers vote ROD or PRISM for PART 4.
// Same LOOK, house, yard, phone and rod as PART 2 (imported from stories/yarin2/story.js); new: the car (x 100), the old
// house outside + inside (x 200), the lab memory (x 300), the wounded copy (look.wounds), the prism. No hard cuts.
import * as THREE from 'three';
import { woodTex, painted, flat, rng, shade } from '/engine/src/paint.js';
import { D, holedWall } from '/engine/src/vista.js';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow, addBlend } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';
import { drawBadge, drawCta, drawPoll, drawPart2 } from '/engine/src/engage.js';
import { buildHouse, buildYard, buildRod, setRod, phone, MSG, y2dyn as dyn, y2sets as sets, BD, LAMP, nightWindowTex, screenCard, shadows, cv, tx, box, cyl, HDR } from '/stories/yarin2/story.js';

export const NAME = 'yarin3';
export const FPS = 30;
export let DUR = 66;   // recomputed in setup() from the last word
export const CUES = [];
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const V = (...a) => new THREE.Vector3(...a);
const hash = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
let groups, cast = {};
const XC = 100, XO = 200, XL = 300;       // the car, the old house, the lab
MSG.push(['Old house on Miller Road. Come alone.', 'Tomorrow, 9:13 PM']);

// ---------------------------------------------------------------- CAST (man + copy exactly as PART 2)
export const LOOK = {
  man: { hat: 'hair', hairColor: '#2a2a30', cloth: '#4a8aa0', clothDark: '#2f6070', height: 1.76 },
  copy: { hat: 'hair', hairColor: '#1c1c24', cloth: '#3a6a80', clothDark: '#24485a', height: 1.76 },
  old: { hat: 'hair', hairColor: '#3a3438', cloth: '#5a5048', clothDark: '#332c2a', height: 1.76, wounds: true, scar: true, pocket: true },   // HIM again: worse
  sci: { hat: 'hair', hairColor: '#2a2a30', cloth: '#eef2f6', clothDark: '#b8c4d2', height: 1.76, buttons: '#9aa8ba', pocket: true },        // him, in the lab, before
  thing: { hat: 'hair', hairColor: '#0c0a10', cloth: '#1a1622', clothDark: '#0a080e', height: 1.8, shade: '#7a7290' },
  mom: { hat: 'long', hatBack: true, hairColor: '#9a96a6', cloth: '#8a5a8a', clothDark: '#5a3a5e', collar: false, height: 1.62, headW: 262, headH: 250, earrings: '#e8c050' },
  her: { hat: 'long', hatBack: true, hairColor: '#7a3a2a', cloth: '#9ab8d8', clothDark: '#6a88a8', necklace: '#d01838', collar: false, height: 1.64, headW: 262, headH: 250 },
  anyone: { hat: 'fedora', hatColor: '#3a3a44', cloth: '#7a6a4a', clothDark: '#4a3e2a', height: 1.78, beard: true, beardLen: .3 },
  clone: { hat: 'hair', hairColor: '#2a2a30', cloth: '#c8e8dc', clothDark: '#8ab8a8', height: 1.76, collar: false },
};
const NCLONE = 5, NTHING = 5;

// ---------------------------------------------------------------- RAIN that follows the camera (outside only)
function buildRain(scene) {
  const N = 1100, pos = new Float32Array(N * 6);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineBasicMaterial({ color: '#9ab4e8', transparent: true, opacity: .55 });
  dyn.rain3 = new THREE.LineSegments(geo, m); dyn.rain3.frustumCulled = false; dyn.rain3.layers.set(1); scene.add(dyn.rain3);
}
function rainAt(t, c, speed = 7, slant = .02) {
  const a = dyn.rain3.geometry.attributes.position.array, N = a.length / 6;
  for (let i = 0; i < N; i++) {
    const x = c.x + (hash(i, 1) - .5) * 9, z = c.z + (hash(i, 2) - .5) * 9, y = 3.6 - ((t * speed + hash(i, 3) * 3.6) % 3.6);
    a.set([x, y, z, x - slant, y - .28, z + slant * 4], i * 6);
  }
  dyn.rain3.geometry.attributes.position.needsUpdate = true;
}

// ---------------------------------------------------------------- THE CAR: a small dark-red sedan, seen from the front
function asphaltTex() {
  const [c, g] = cv(256, 512), R = rng(3);
  g.fillStyle = D('#2a2c3a'); g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = D(R() > .5 ? '#34364a' : '#22242e'); g.fillRect(R() * 256, R() * 512, 2, 2); }
  g.fillStyle = D('#e8e0b0'); g.fillRect(122, 0, 12, 200);
  g.fillStyle = D('#c8c8d8'); g.fillRect(6, 0, 8, 512); g.fillRect(242, 0, 8, 512);
  return tx(c);
}
function buildCar(parent, { lights = true } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const red = flat('#8a2a36'), dark = flat('#3a1a22'), trim = flat('#c8c8d8'), tyre = flat('#16141c');
  box(1.9, .62, 4.2, red, 0, .55, 1.0, g);                           // the body
  box(1.86, .14, 1.25, red, 0, .9, -.45, g).rotation.x = .08;          // the hood, sloping to the front
  box(1.94, .16, .1, trim, 0, .42, -1.12, g);                        // the bumper
  box(1.0, .2, .04, flat('#1a1820'), 0, .66, -1.11, g);               // the grille
  for (const [x, z] of [[-.92, -.35], [.92, -.35], [-.92, 2.2], [.92, 2.2]]) { const w = cyl(.33, .33, .24, tyre, x, .33, z, g, 18); w.rotation.z = Math.PI / 2; }
  // the cabin: a sloping windshield frame (no glass: a card behind glass vanishes), a roof, the back
  const ws = new THREE.Group(); ws.position.set(0, .96, .1); ws.rotation.x = .64; g.add(ws);
  for (const x of [-.88, .88]) box(.07, 1.0, .07, dark, x, .5, 0, ws);
  box(1.84, .07, .08, dark, 0, 1.0, 0, ws); box(1.84, .06, .06, dark, 0, .02, 0, ws);
  box(1.8, .08, 1.7, red, 0, 1.78, 1.5, g);
  for (const x of [-.9, .9]) box(.06, .82, .06, dark, x, 1.37, 2.32, g);
  box(1.8, .82, .06, dark, 0, 1.37, 2.34, g);
  // inside: the dashboard, the wheel, two seats
  box(1.74, .26, .45, flat('#24202a'), 0, 1.0, .42, g);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(.19, .026, 10, 28), flat('#16141c')); wheel.position.set(-.4, .98, .6); wheel.rotation.x = -1.2; g.add(wheel);
  cyl(.03, .03, .3, flat('#16141c'), -.4, 1.1, .7, g, 8).rotation.x = -1.0;
  for (const x of [-.4, .42]) { box(.62, .9, .14, flat('#3a3442'), x, 1.15, 1.62, g); box(.6, .14, .6, flat('#3a3442'), x, .9, 1.3, g); }
  const dashM = new THREE.MeshBasicMaterial({ color: HDR(.5, 1.6, 1.9) }); box(.3, .06, .02, dashM, -.4, 1.12, .64, g).userData.noShadow = true;
  // wipers: hinged at the bottom of the windshield
  g.wipers = [-.55, .25].map(x => { const pv = new THREE.Group(); pv.position.set(x, .03, .04); ws.add(pv); const b = box(.68, .025, .02, flat('#101014'), .34, 0, 0, pv); b.userData.noShadow = true; return pv; });
  // headlights + tail lights
  g.heads = [];
  for (const x of [-.62, .62]) {
    const l = new THREE.Mesh(new THREE.CircleGeometry(.13, 18), new THREE.MeshBasicMaterial({ color: HDR(3.2, 3.0, 2.4) })); l.position.set(x, .62, -1.115); l.rotation.y = Math.PI; l.userData.noShadow = true; g.add(l);
    g.heads.push(l);
    const tl = new THREE.Mesh(new THREE.PlaneGeometry(.3, .12), new THREE.MeshBasicMaterial({ color: HDR(2.4, .3, .3) })); tl.position.set(x, .7, 3.11); tl.userData.noShadow = true; g.add(tl);
  }
  shadows(g);
  return g;
}
function buildDrive(scene) {
  const root = new THREE.Group(); root.position.x = XC; scene.add(root);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 240), painted(asphaltTex())); road.rotation.x = -Math.PI / 2; road.position.set(0, .002, 80); root.add(road);
  road.material.map.repeat.set(1, 30); dyn.road = road;
  for (const s of [-1, 1]) { const gr = new THREE.Mesh(new THREE.PlaneGeometry(40, 240), flat('#1e3428')); gr.rotation.x = -Math.PI / 2; gr.position.set(s * 24, -.01, 80); root.add(gr); }
  dyn.car = buildCar(root); dyn.car.position.set(0, 0, 0);
  // roadside: lamp posts and pines that slide past (+z, away from the camera in front of the car)
  dyn.posts = [];
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group(); root.add(g); const s = i % 2 ? 1 : -1;
    cyl(.07, .09, 4.2, flat('#3a3a4a'), s * 5.2, 2.1, 0, g, 8); box(.9, .08, .1, flat('#3a3a4a'), s * 4.8, 4.2, 0, g);
    const b = cyl(.14, .18, .14, new THREE.MeshBasicMaterial({ color: HDR(2.6, 2.3, 1.6) }), s * 4.4, 4.1, 0, g, 12); b.userData.noShadow = true;
    g.glow = glow(scene, [0, 0, 0], '#ffd8a0', 1.6, .55);
    dyn.posts.push({ g, z0: i * 16, s });
  }
  dyn.pines = [];
  const R = rng(9);
  for (let i = 0; i < 26; i++) {
    const s = i % 2 ? 1 : -1, hgt = 3.5 + R() * 3, g = new THREE.Group(); root.add(g);
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.2 + R() * .6, hgt, 8), flat('#183028')); c.position.set(s * (8 + R() * 6), hgt / 2, 0); g.add(c);
    dyn.pines.push({ g, z0: i * 6.2 + R() * 3 });
  }
  const L = new THREE.Group(); root.add(L);
  L.add(new THREE.HemisphereLight('#6a7ad0', '#1a2420', .9));
  dyn.dashL = new THREE.PointLight('#8ad8ff', 2.2, 2.2, 1.4); dyn.dashL.position.set(-.35, 1.3, .3); L.add(dyn.dashL);
  dyn.passL = new THREE.PointLight('#ffd8a0', 0, 7, 1.2); L.add(dyn.passL);
  sets.drive = { g: root, L };
}
function driveAt(t) {
  const v = 14;
  dyn.road.material.map.offset.y = -(t * v) / 8;
  for (const p of dyn.posts) { p.g.position.z = ((p.z0 + t * v) % 160) - 20; p.g.glow.position.set(XC + p.s * 4.4, 4.0, p.g.position.z); }
  for (const p of dyn.pines) p.g.position.z = ((p.z0 + t * v) % 160) - 20;
  // the nearest lamp washes over the driver as it passes
  const near = dyn.posts.reduce((a, p) => Math.abs(p.g.position.z - 1) < Math.abs(a.g.position.z - 1) ? p : a);
  dyn.passL.position.set(near.s * 4.4, 4.0, near.g.position.z); dyn.passL.intensity = 9 * Math.max(0, 1 - Math.abs(near.g.position.z - 1) / 6);
  const sw = Math.abs(Math.sin(t * 2.6));
  dyn.car.wipers.forEach((w, i) => { w.rotation.z = .1 + sw * 1.9 * (i ? 1 : 1); });
}

// ---------------------------------------------------------------- THE OLD HOUSE: outside (facade, porch, dead tree, the parked car) and inside
function clapTex() {          // weathered grey-green clapboards with stains
  const [c, g] = cv(256, 256), R = rng(14);
  g.fillStyle = D('#5a6658'); g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 28) { g.fillStyle = D('#667264'); g.fillRect(0, y, 256, 20); g.fillStyle = D('#38423a'); g.fillRect(0, y + 24, 256, 4); }
  for (let i = 0; i < 26; i++) { g.globalAlpha = .25; g.fillStyle = D('#2a2a26'); g.beginPath(); g.ellipse(R() * 256, R() * 256, 4 + R() * 10, 18 + R() * 40, 0, 0, 6.29); g.fill(); }
  g.globalAlpha = 1; return tx(c);
}
function peelTex() {          // faded wallpaper, peeling: pale stripes, brown water stains, torn patches showing plaster
  const [c, g] = cv(512, 512), R = rng(31);
  g.fillStyle = D('#7a7468'); g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = D('#868070'); g.fillRect(x, 0, 30, 512); g.fillStyle = D('#5e584e'); g.fillRect(x + 30, 0, 3, 512); }
  for (let i = 0; i < 40; i++) { g.fillStyle = D('#a89a80', .5); g.beginPath(); g.arc(R() * 512, R() * 512, 6, 0, 6.29); g.fill(); }
  for (let i = 0; i < 9; i++) { g.globalAlpha = .35; g.fillStyle = D('#4a3a2a'); g.beginPath(); g.ellipse(R() * 512, R() * 200, 30 + R() * 50, 60 + R() * 120, 0, 0, 6.29); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 6; i++) { const x = R() * 460, y = 100 + R() * 380, w = 30 + R() * 60, h = 40 + R() * 80; g.fillStyle = D('#b8b0a0'); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + 10); g.lineTo(x + w * .8, y + h); g.lineTo(x + 6, y + h * .8); g.closePath(); g.fill(); g.strokeStyle = D('#3a342c'); g.lineWidth = 3; g.stroke(); }
  return tx(c);
}
function boardedTex(lit = false) {    // a boarded-up window: dark glass, three crossing planks
  const [c, g] = cv(256, 256);
  g.fillStyle = D(lit ? '#3a4a7a' : '#141420'); g.fillRect(0, 0, 256, 256);
  g.strokeStyle = D('#c8c0b0'); g.lineWidth = 14; g.strokeRect(7, 7, 242, 242);
  for (const [y, a] of [[70, .12], [140, -.1], [200, .06]]) { g.save(); g.translate(128, y); g.rotate(a); g.fillStyle = D('#7a5a40'); g.fillRect(-140, -20, 280, 40); g.strokeStyle = D('#3a2a20'); g.lineWidth = 4; g.strokeRect(-140, -20, 280, 40); g.fillStyle = D('#2a1a14'); for (const x of [-110, 110]) { g.beginPath(); g.arc(x, 0, 5, 0, 6.29); g.fill(); } g.restore(); }
  return tx(c);
}
const ODOOR = V(XO, 0, -6);                     // the front door (centre of the hole, on the facade)
const MAN_IN = V(XO - .7, 0, -8.2), OLD = V(XO + .55, 0, -10.3), LANT = V(XO + 1.3, 0, -10.0);
function buildOld(scene) {
  const g = new THREE.Group(); g.position.x = XO; scene.add(g);
  // outside: overgrown yard, a path, a mailbox, a dead tree, a broken fence
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), flat('#28382c')); gr.rotation.x = -Math.PI / 2; gr.position.set(0, -.01, 6); g.add(gr);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 8), flat('#4a4a52')); path.rotation.x = -Math.PI / 2; path.position.set(0, 0, -2); g.add(path);
  const R = rng(41);
  for (let i = 0; i < 70; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(.08, .4 + R() * .5, 4), flat(R() > .5 ? '#3a4a30' : '#4a5a3a')); b.position.set((R() - .5) * 16, .2, -5.6 + R() * 12); if (Math.abs(b.position.x) < .9) b.position.x += 1.8 * Math.sign(b.position.x || 1); g.add(b); }
  const fM = flat('#8a8478');
  for (let x = -7; x <= 7; x += .5) { if (Math.abs(x) < 1.1 || R() < .2) continue; const p = box(.09, .9, .05, fM, x, .45, 3.2, g); p.rotation.z = (R() - .5) * .4; }
  box(5.6, .06, .04, fM, -4, .65, 3.22, g); box(5.6, .06, .04, fM, 4.2, .58, 3.22, g).rotation.z = .05;
  cyl(.05, .05, 1.1, flat('#4a3a2a'), 1.4, .55, 3.0, g, 8); box(.42, .3, .6, flat('#3a4a5a'), 1.4, 1.2, 3.0, g);
  { const tag = screenCard(.3, .12, 256, (q, w, h) => { q.fillStyle = D('#e8e0c8'); q.fillRect(0, 0, w, h); q.fillStyle = D('#1a1420'); q.font = '900 38px Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('MILLER RD', w / 2, h / 2 + 2); }, { gain: .9 }); tag.position.set(1.4, 1.2, 3.31); tag.paint(1); g.add(tag); }
  const tree = new THREE.Group(); tree.position.set(-4.2, 0, -1.5); g.add(tree);
  cyl(.16, .28, 4.4, flat('#2a2226'), 0, 2.2, 0, tree, 8);
  for (const [a, b, l, y] of [[.7, .2, 1.8, 3.2], [-.8, -.3, 1.6, 2.8], [.4, -.9, 1.4, 3.8], [-.5, .8, 1.3, 3.6], [1.0, .6, 1.1, 2.3]]) { const br = cyl(.04, .08, l, flat('#2a2226'), 0, y, 0, tree, 6); br.rotation.set(b, 0, a); br.position.x = Math.sin(a) * -l / 2; br.position.y = y + Math.cos(a) * l / 2; }
  // the facade with the door hole; boarded windows; a sagging porch roof; the gable
  const fac = holedWall(10, 4.6, [-.5, .005, .5, 2.2], painted(clapTex())); fac.material.map.repeat.set(4, 2); fac.position.set(0, 0, -6); g.add(fac);
  for (const x of [-2.6, 2.6]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), new THREE.MeshLambertMaterial({ map: boardedTex() })); w.position.set(x, 1.6, -5.98); g.add(w); box(1.24, .1, .12, flat('#c8c0b0'), x, .9, -5.95, g); }
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(.9, .7), new THREE.MeshLambertMaterial({ map: boardedTex() })); w.position.set(0, 3.6, -5.98); g.add(w); }
  const roof = new THREE.Group(); roof.position.set(0, 4.6, -6.6); g.add(roof);
  for (const s of [-1, 1]) { const r = box(6.2, .14, 2.2, flat('#2a2830'), s * 2.6, 1.2, 0, roof); r.rotation.z = -s * .48; }
  const pr = box(4.4, .1, 1.9, flat('#3a3634'), .1, 2.62, -5.0, g); pr.rotation.z = .07; pr.rotation.x = .05;
  box(.12, 2.6, .12, flat('#c8c0b0'), -2.0, 1.3, -4.15, g).rotation.z = .1;
  box(.12, 2.5, .12, flat('#c8c0b0'), 2.1, 1.25, -4.15, g);
  const deck = box(4.4, .14, 1.9, painted(woodTex({ base: '#5a4a40', plank: 64, rep: [2, 1] })), 0, .07, -5.0, g);
  void deck;
  box(1.4, .12, .4, flat('#5a4a40'), 0, .06, -3.85, g);
  // the door: open inward on its hinge
  const frameM = flat('#c8c0b0');
  box(.1, 2.3, .14, frameM, -.55, 1.15, -6, g); box(.1, 2.3, .14, frameM, .55, 1.15, -6, g); box(1.2, .12, .14, frameM, 0, 2.26, -6, g);
  const hinge = new THREE.Group(); hinge.position.set(-.5, 0, -6.02); g.add(hinge); dyn.odoor = hinge;
  box(.98, 2.18, .05, painted(woodTex({ base: '#5a3e30', plank: 128, vertical: true, rep: [1, 1] })), .49, 1.09, 0, hinge);
  hinge.rotation.y = 1.25;
  // inside: the back side of the facade (wallpaper), walls, floor, ceiling
  const wp = (w, h) => { const m = painted(peelTex()); m.map.repeat.set(w / 2.2, h / 2.2); return m; };
  const inF = holedWall(10, 3.2, [-.5, .005, .5, 2.2], wp(10, 3.2)); inF.rotation.y = Math.PI; inF.position.set(0, 0, -6.04); g.add(inF);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.2), wp(10, 3.2)); back.position.set(0, 1.6, -13.5); g.add(back);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 3.2), wp(7.5, 3.2)); w.rotation.y = -s * Math.PI / 2; w.position.set(s * 4, 1.6, -9.75); g.add(w); }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(8, 7.5), painted(woodTex({ base: '#4a3a32', plank: 64, rep: [4, 4] }))); fl.rotation.x = -Math.PI / 2; fl.position.set(0, .003, -9.75); g.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(8, 7.5), flat('#2a2832')); ce.rotation.x = Math.PI / 2; ce.position.set(0, 3.2, -9.75); g.add(ce);
  // the boarded window on the right wall with moonlight leaking through the slits
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: boardedTex(true), color: HDR(.9, .9, .9) })); w.rotation.y = -Math.PI / 2; w.position.set(3.98, 1.65, -9.2); g.add(w); }
  dyn.shafts = [];
  for (const [y, a] of [[1.32, .4], [1.86, .3]]) {
    const sm = addBlend(new THREE.MeshBasicMaterial({ color: '#7a90e0', transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide }));
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(4.2, .14), sm); sh.position.set(2.0, y - .55, -9.2); sh.rotation.set(0, 0, a); sh.layers.set(1); g.add(sh); dyn.shafts.push(sh);
  }
  // clutter: an overturned chair, a sheet-covered sofa, a fallen frame, a hanging bare bulb
  const ch = new THREE.Group(); ch.position.set(-2.2, .25, -9.4); ch.rotation.set(Math.PI / 2, 0, .4); g.add(ch);
  const cm = flat('#5a3a2e'); box(.5, .06, .5, cm, 0, 0, 0, ch); box(.5, .6, .05, cm, 0, .3, -.24, ch); for (const [x, z] of [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]]) box(.05, .45, .05, cm, x, -.24, z, ch);
  const so = new THREE.Group(); so.position.set(-2.6, 0, -12.6); g.add(so);
  box(2.2, .5, .9, flat('#b8b4a8'), 0, .3, 0, so); box(2.2, .6, .25, flat('#c8c4b8'), 0, .8, -.32, so); for (const s of [-1, 1]) box(.24, .5, .9, flat('#c8c4b8'), s * 1.1, .5, 0, so);
  const fr = box(.6, .8, .04, flat('#6a4a2a'), 2.6, .02, -12.2, g); fr.rotation.x = -Math.PI / 2 + .1; fr.rotation.z = .5;
  cyl(.006, .006, .9, flat('#1a1a1a'), 0, 2.75, -9.6, g, 4); cyl(.06, .06, .1, flat('#d8d0c0'), 0, 2.28, -9.6, g, 10);
  // the lantern on the floor by HIM: a small warm light (flickers)
  const lt = new THREE.Group(); lt.position.set(LANT.x - XO, 0, LANT.z); g.add(lt);
  box(.2, .04, .2, flat('#2a2622'), 0, .02, 0, lt); box(.2, .04, .2, flat('#2a2622'), 0, .36, 0, lt);
  const lg = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .3, 12), new THREE.MeshBasicMaterial({ color: HDR(2.8, 1.8, .8) })); lg.position.y = .19; lg.userData.noShadow = true; lt.add(lg);
  dyn.lantGlow = glow(scene, [LANT.x, .2, LANT.z], '#ffb860', .9, .75);
  // cobwebs in the corners: thin pale lines on small planes
  for (const [x, z, ry] of [[-3.9, -13.4, Math.PI / 4], [3.9, -13.4, -Math.PI / 4]]) {
    const web = screenCard(.9, .9, 256, (q, w, h) => { q.clearRect(0, 0, w, h); q.strokeStyle = 'rgba(220,220,230,.55)'; q.lineWidth = 2; for (let k = 0; k < 7; k++) { const a = k / 6 * Math.PI / 2; q.beginPath(); q.moveTo(0, 0); q.lineTo(Math.cos(a) * w, Math.sin(a) * h); q.stroke(); } for (let r = 40; r < 256; r += 40) { q.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; q[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * 1.05); } q.stroke(); } }, { add: true, gain: 1, layer: 1 });
    web.paint(1); web.position.set(x, 2.75, z); web.rotation.set(0, ry, Math.PI); web.scale.x = x < 0 ? -1 : 1; g.add(web);
  }
  // dust motes in the air
  { const N = 260, pos = new Float32Array(N * 3), R2 = rng(7); for (let i = 0; i < N; i++) pos.set([(R2() - .5) * 7, R2() * 3, -6.5 - R2() * 6.5], i * 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    dyn.dust = new THREE.Points(geo, addBlend(new THREE.PointsMaterial({ color: '#c8c0e0', size: .018, transparent: true, opacity: .5, depthWrite: false }))); dyn.dust.layers.set(1); g.add(dyn.dust); }
  // the parked car: headlights on the facade
  dyn.pcar = buildCar(g); dyn.pcar.position.set(-3.0, 0, 3.4); dyn.pcar.rotation.y = .18;
  const L = new THREE.Group(); g.add(L);
  dyn.oHemi = new THREE.HemisphereLight('#5a6ab8', '#1a201c', .75); L.add(dyn.oHemi);
  dyn.headL = [-.62, .62].map(x => { const sp = new THREE.SpotLight('#ffe6b8', 22, 22, .34, .5, 1.1); sp.position.set(-3.0 + x + .1, .62, 2.3); sp.target.position.set(-.6 + x, 1.0, -6); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0008; L.add(sp); L.add(sp.target); return sp; });
  dyn.beams = [-.62, .62].map(x => { const bm = addBlend(new THREE.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: .06, depthWrite: false, side: THREE.DoubleSide })); const bg = new THREE.ConeGeometry(.9, 9, 20, 1, true); bg.rotateX(-Math.PI / 2); bg.translate(0, 0, 4.5); const m = new THREE.Mesh(bg, bm); m.position.set(-3.0 + x + .2, .62, 2.25); m.lookAt(XO - .6 + x, 1.0, -6); m.layers.set(1); g.add(m); return m; });
  for (const x of [-.62, .62]) glow(scene, [XO - 3.0 + x + .22, .62, 2.25], '#fff0c8', .9, .8);
  dyn.lantL = new THREE.PointLight('#ffb060', 6, 7, 1.3); dyn.lantL.position.set(LANT.x - XO, .5, LANT.z); dyn.lantL.castShadow = true; dyn.lantL.shadow.mapSize.set(1024, 1024); dyn.lantL.shadow.bias = -.002; L.add(dyn.lantL);
  dyn.moonIn = new THREE.SpotLight('#8aa0f0', 6, 12, .5, .6, 1); dyn.moonIn.position.set(4.6, 2.2, -9.2); dyn.moonIn.target.position.set(0, 0, -10); L.add(dyn.moonIn); L.add(dyn.moonIn.target);
  dyn.inFill = new THREE.HemisphereLight('#5a5a9a', '#2a1a1a', .55); L.add(dyn.inFill);
  dyn.prismL = new THREE.PointLight('#c89aff', 0, 9, 1.2); L.add(dyn.prismL);
  sets.old = { g, L }; shadows(g);
}

// ---------------------------------------------------------------- THE LAB (memory): clean white room, glass pods with copies of him, a broken pod, a red-lit door
function tileTex(base = '#c8d4e2', line = '#8a9ab0', n = 4) {
  const [c, g] = cv(256, 256); g.fillStyle = D(base); g.fillRect(0, 0, 256, 256);
  g.strokeStyle = D(line); g.lineWidth = 3; for (let i = 0; i <= n; i++) { const p = i * 256 / n; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 256); g.moveTo(0, p); g.lineTo(256, p); g.stroke(); }
  return tx(c);
}
const PODX = [-4.0, -2.4, -.8, .8, 2.4], POD_Z = -2.6, BROKEN = V(XL + 4.0, 0, POD_Z), THING = V(XL, 0, -6.6);
const SCI = V(XL - 1.5, 0, .2);
function buildLab(scene) {
  const g = new THREE.Group(); g.position.x = XL; scene.add(g);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), painted(tileTex('#b8c6d8', '#8a9ab0', 4))); fl.material.map.repeat.set(7, 7); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, -2); g.add(fl);
  const wm = () => { const m = painted(tileTex('#d8e2ee', '#aab6c6', 2)); m.map.repeat.set(6, 2); return m; };
  const back = holedWall(14, 3.6, [-.8, .005, .8, 2.5], wm()); back.position.set(0, 0, -7.2); g.add(back);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.6), wm()); w.rotation.y = -s * Math.PI / 2; w.position.set(s * 6.5, 1.8, -2); g.add(w); }
  const front = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.6), wm()); front.rotation.y = Math.PI; front.position.set(0, 1.8, 4.5); g.add(front);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), flat('#c8d0dc')); ce.rotation.x = Math.PI / 2; ce.position.set(0, 3.6, -2); g.add(ce);
  for (const z of [-5, -2, 1]) { const b = box(8, .05, .3, new THREE.MeshBasicMaterial({ color: HDR(2.2, 2.3, 2.5) }), 0, 3.57, z, g); b.userData.noShadow = true; }
  // the red corridor behind the back door
  const cor = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.6), new THREE.MeshBasicMaterial({ color: HDR(.35, .06, .08) })); cor.position.set(0, 1.8, -10); g.add(cor);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(3, 3.6), new THREE.MeshLambertMaterial({ color: '#6a2a32' })); w.rotation.y = -s * Math.PI / 2; w.position.set(s * 1.2, 1.8, -8.6); g.add(w); }
  { const fc = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3), flat('#4a1a20')); fc.rotation.x = -Math.PI / 2; fc.position.set(0, .002, -8.6); g.add(fc); }
  box(1.8, .12, .14, flat('#8a96a8'), 0, 2.56, -7.18, g); for (const s of [-1, 1]) box(.12, 2.56, .14, flat('#8a96a8'), s * .86, 1.28, -7.18, g);
  // pods: a base, a cap, thin rods, an additive green glow; the clone cards stand inside
  dyn.pods = [];
  const podAt = (x, broken) => {
    const p = new THREE.Group(); p.position.set(x, 0, POD_Z); g.add(p);
    cyl(.55, .6, .25, flat('#8a96a8'), 0, .125, 0, p, 24); cyl(.55, .5, .3, flat('#8a96a8'), 0, 2.45, 0, p, 24);
    const lm = new THREE.MeshBasicMaterial({ color: HDR(1.2, 3.0, 2.0) }); const ring = new THREE.Mesh(new THREE.TorusGeometry(.53, .03, 8, 30), lm); ring.rotation.x = Math.PI / 2; ring.position.y = .27; ring.userData.noShadow = true; p.add(ring);
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + .4; if (broken && k === 1) continue; const r = cyl(.025, .025, 2.1, flat('#aab6c6'), Math.sin(a) * .55, 1.3, Math.cos(a) * .55, p, 6); if (broken && k === 0) r.rotation.z = .5; }
    if (!broken) { const gm = addBlend(new THREE.MeshBasicMaterial({ color: '#5aff9a', transparent: true, opacity: .14, depthWrite: false, side: THREE.DoubleSide })); const gl = new THREE.Mesh(new THREE.CylinderGeometry(.54, .54, 2.1, 28, 1, true), gm); gl.position.y = 1.3; gl.layers.set(1); p.add(gl); }
    dyn.pods.push(p); return p;
  };
  PODX.forEach(x => podAt(x, false)); podAt(BROKEN.x - XL, true);
  // shards of the broken pod on the floor
  const R = rng(17), shM = addBlend(new THREE.MeshBasicMaterial({ color: '#c8ffe8', transparent: true, opacity: .45, depthWrite: false, side: THREE.DoubleSide }));
  for (let i = 0; i < 26; i++) { const s = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(.08 + R() * .12, .02), new THREE.Vector2(.03, .1 + R() * .14)])), shM); s.rotation.x = -Math.PI / 2; s.rotation.z = R() * 6; s.position.set(BROKEN.x - XL + (R() - .3) * 1.8, .006, POD_Z + .4 + R() * 1.6); s.layers.set(1); g.add(s); }
  // a console with a screen
  box(1.4, .9, .6, flat('#7a8698'), -4.6, .45, .6, g); const sc = screenCard(.9, .5, 360, (q, w, h) => { q.fillStyle = D('#0c1a2a'); q.fillRect(0, 0, w, h); q.fillStyle = D('#5aff9a'); q.font = '900 34px Arial, sans-serif'; q.fillText('SUBJECTS: 6', 20, 50); q.fillText('STATUS: STABLE', 20, 100); q.strokeStyle = D('#5aff9a'); q.lineWidth = 4; q.beginPath(); for (let x = 0; x < w; x += 6) q.lineTo(x, 150 + 18 * Math.sin(x * .08) * Math.sin(x * .021)); q.stroke(); }, { gain: 1.2 });
  sc.paint(1); sc.position.set(-4.6, 1.25, .45); sc.rotation.x = -.3; g.add(sc);
  const L = new THREE.Group(); g.add(L);
  dyn.labHemi = new THREE.HemisphereLight('#eef4ff', '#8a96a8', 1.6); L.add(dyn.labHemi);
  dyn.labKey = new THREE.PointLight('#f0f6ff', 18, 16, 1.1); dyn.labKey.position.set(0, 3.3, 0); dyn.labKey.castShadow = true; dyn.labKey.shadow.mapSize.set(1024, 1024); dyn.labKey.shadow.bias = -.002; L.add(dyn.labKey);
  dyn.podL = new THREE.PointLight('#5aff9a', 4, 6, 1.3); dyn.podL.position.set(0, 1.4, POD_Z + .9); L.add(dyn.podL);
  dyn.alarm = new THREE.PointLight('#ff2a3a', 0, 14, 1.1); dyn.alarm.position.set(0, 3.0, -5.6); L.add(dyn.alarm);
  dyn.corL = new THREE.PointLight('#ff3a4a', 5, 6, 1.2); dyn.corL.position.set(0, 2.4, -8.4); L.add(dyn.corL);
  sets.lab = { g, L }; shadows(g);
}

// ---------------------------------------------------------------- THE PRISM: a three-sided glass prism; something dark moves inside
function drawInside(q, w, h, ph) {
  q.clearRect(0, 0, w, h);
  const cx = w / 2 + Math.sin(ph * 1.7) * w * .12, cy = h * .55 + Math.cos(ph * 1.3) * h * .08;
  const gr = q.createRadialGradient(cx, cy, 2, cx, cy, w * .4); gr.addColorStop(0, 'rgba(20,10,30,.95)'); gr.addColorStop(1, 'rgba(20,10,30,0)');
  q.fillStyle = gr; q.beginPath(); q.arc(cx, cy, w * .4, 0, 6.29); q.fill();
  // a tiny silhouette: head + body, curling
  q.fillStyle = 'rgba(10,6,16,1)'; q.beginPath(); q.ellipse(cx, cy - h * .12, w * .09, h * .07, Math.sin(ph) * .4, 0, 6.29); q.fill();
  q.beginPath(); q.ellipse(cx, cy + h * .02, w * .07, h * .1, Math.sin(ph * 1.2) * .3, 0, 6.29); q.fill();
  q.fillStyle = 'rgba(255,40,60,1)'; for (const s of [-1, 1]) { q.beginPath(); q.arc(cx + s * w * .03, cy - h * .12, w * .015, 0, 6.29); q.fill(); }
}
function buildPrism(scene) {
  const g = new THREE.Group(); scene.add(g); dyn.prism = g;
  const geo = new THREE.CylinderGeometry(.075, .075, .16, 3);
  dyn.glassM = new THREE.MeshBasicMaterial({ color: '#c8d8ff', transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide });
  const gl = new THREE.Mesh(geo, dyn.glassM); g.add(gl);
  dyn.edgeM = new THREE.LineBasicMaterial({ color: '#f0f4ff' });
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), dyn.edgeM));
  dyn.inner = screenCard(.1, .12, 128, drawInside, { add: false, gain: 1 }); dyn.inner.material.transparent = true; dyn.inner.material.depthWrite = false; g.add(dyn.inner);
  g.traverse(o => { if (o.isMesh || o.isLineSegments) { o.layers.set(1); o.userData.noShadow = true; } });
  dyn.prismGlow = glow(scene, [0, 0, 0], '#c89aff', .5, 0);
  dyn.prismGlow2 = glow(scene, [0, 0, 0], '#ffffff', .18, 0);
}

// ---------------------------------------------------------------- WORDS (by index into voice/words.json)
// 0 What 6 controlling 8 story 9 In 10 Part 11 2 12 you 13 chose 14 MEET 15 So 17 went 18 Old 19 house 21 Miller 22 Road
// 23 Come 24 alone 25 I 26 drove 30 rain 31 The 32 door 34 already 35 open 36 He 38 waiting 39 inside 40 My 41 face
// 42 again 44 worse 45 His 46 hands 48 cut 49 open 50 One 51 ear 54 but 55 wounds 56 Who 58 you 59 Why 63 like 64 me
// 65 Because 67 made 68 me 69 You 74 scientists 75 The 76 experiment 78 simple 79 build 80 healthier 81 humans 82 But
// 86 escaped 87 And 89 worse 93 us 94 It 96 become 98 mother 99 Your 100 girlfriend 101 Anyone 102 And 104 copies
// 105 itself 106 The 109 broke 111 door 112 That 113 wasn't 114 me 115 Then 117 don't 119 remember 122 this 123 He
// 124 pointed 127 rod 130 hand 131 One 132 button 133 It 134 erases 135 memories 136 Then 138 reached 141 coat
// 143 pulled 147 glass 148 prism 149 Three 150 sharp 151 sides 152 Something 154 moving 155 inside 157 This 162 steal
// 165 lab 166 The 167 moment 169 touched 171 air 172 it 173 started 175 glow 176 You 177 decide 178 Part 179 4
// 180 Don't 181 trust 182 him 183 and 184 use 186 rod 187 Or 188 touch 190 prism 191 Comment 192 ROD 193 or 194 PRISM
let T, TE;
const NOCAP = typeof location !== 'undefined' && /[?&]nocap=1/.test(location.search);
const Y1 = V(-.5, 0, -8.6), Y2 = V(.6, 0, -10.6);     // the yard (PART 2's last spot) and a step toward the gate
const DOORW = V(BD.x, 0, -3.62);                       // PART 2: HIM in the broken doorway
const POVof = m => ({ ph: m.clone().add(V(-.55, 1.3, -.2)), cam: m.clone().add(V(-.77, 1.62, -.06)) });
const TGLOW = () => T(172) + .05;                      // the prism starts to glow
const MORPH = () => [T(94) + .02, T(99) - .06, T(101) - .06];
const DRIVER = V(XC - .4, -.15, 1.06);
const WALK0 = V(XO - .6, 0, 1.4), WALK1 = V(XO - .05, 0, -4.4);

// ---------------------------------------------------------------- CAMERA
function cameraPath() {
  const py = POVof(Y2), up = (v, k = .06) => v.clone().add(V(0, k, 0)).toArray();
  const keys = [
    // the yard, PART 2's last moment: his face in the rain; HIM smiling in the doorway behind
    { t: 0, pos: [Y1.x + .75, 1.5, Y1.z - 1.75], look: [Y1.x + .05, 1.42, Y1.z + .4], fov: 46, creep: .14, drift: .004 },
    // "In Part 2, you chose MEET." the chat
    { t: T(9) + .25, dur: .5, pos: POVof(Y1).cam.toArray(), look: up(POVof(Y1).ph), fov: 40, creep: .1, drift: .002 },
    // "So I went.": he walks to the gate, the house behind him
    { t: T(15) + .15, dur: .5, pos: [1.9, 1.55, -14.0], look: [-.2, 1.25, -8.8], fov: 50, creep: .08, drift: .003 },
    // "Old house on Miller Road. Come alone.": the new message
    { t: T(18) - .05, dur: .5, pos: py.cam.toArray(), look: up(py.ph), fov: 38, creep: .1, drift: .002 },
    // "I drove there in the rain.": through the windshield
    { t: T(25) + .05, dur: .4, move: 'whip', pos: [XC + .1, 1.62, -2.6], look: [XC - .35, 1.36, 1.0], fov: 40, creep: .12, drift: .003 },
    // "The door was already open.": the old house in the headlights
    { t: T(31) - .05, dur: .4, move: 'whip', pos: [XO - 1.2, 1.5, 4.6], look: [XO, 1.4, -6], fov: 52, creep: .14, drift: .004 },
    // up the path to the door, then through it (the camera stays inside the door's width)
    { t: T(36) - .25, dur: 1.3, pos: [XO + .05, 1.55, -3.4], look: [XO + .15, 1.35, -10.3], fov: 48, creep: .06, drift: .001 },
    // "He was waiting inside.": in the room, HIM at the back by the lantern
    { t: T(38) + .2, dur: 1.0, pos: [XO - .05, 1.55, -6.6], look: [OLD.x - .1, 1.3, OLD.z], fov: 46, creep: .08, drift: .001 },
    // "My face again… but worse.": his face
    { t: T(40) + .1, dur: .6, pos: [OLD.x - .55, 1.52, OLD.z + 2.0], look: [OLD.x, 1.5, OLD.z], fov: 40, creep: .12, drift: .002 },
    // "His hands were cut open.": the hands
    { t: T(45) + .05, dur: .45, pos: [OLD.x - .2, 1.2, OLD.z + 1.45], look: [OLD.x + .02, 1.12, OLD.z], fov: 38, creep: .1, drift: .001 },
    // "One ear was nothing but wounds.": the torn ear
    { t: T(50) + .05, dur: .45, pos: [OLD.x + .75, 1.55, OLD.z + 1.55], look: [OLD.x + .15, 1.5, OLD.z], fov: 34, creep: .1, drift: .001 },
    // "Who are you? Why do you look like me?": him, from HIM's side, the rod raised
    { t: T(56) + .05, dur: .45, move: 'whip', pos: [OLD.x - .35, 1.6, OLD.z + .7], look: [MAN_IN.x, 1.45, MAN_IN.z], fov: 46, creep: .1, drift: .002 },
    // "Because you made me.": HIM, closer
    { t: T(65) + .05, dur: .45, move: 'whip', pos: [OLD.x - .9, 1.5, OLD.z + 1.8], look: [OLD.x, 1.5, OLD.z], fov: 36, creep: .14, drift: .002 },
    // THE LAB: "You were one of the scientists."
    { t: T(69) + .05, dur: .4, move: 'whip', pos: [XL - .2, 1.6, 3.4], look: [SCI.x, 1.35, SCI.z - .4], fov: 46, creep: .1, drift: .004 },
    // "The experiment was simple: build healthier humans.": along the pods
    { t: T(75) + .1, dur: .6, pos: [XL - 3.6, 1.5, .4], look: [XL - 2.0, 1.4, POD_Z], fov: 50, creep: .05, drift: .03 },
    { t: T(81) + .3, dur: 1.4, pos: [XL + .2, 1.5, .5], look: [XL + 1.4, 1.35, POD_Z], fov: 50, creep: .05, drift: .01 },
    // "But one of us escaped.": the broken pod
    { t: T(82) + .05, dur: .4, move: 'whip', pos: [BROKEN.x - .6, 1.4, BROKEN.z + 2.6], look: [BROKEN.x, 1.0, BROKEN.z + .2], fov: 46, creep: .1, drift: .002 },
    // "And it's worse than all of us.": IT, in the red doorway
    { t: T(87) + .05, dur: .4, move: 'whip', pos: [XL + .1, 1.55, -2.4], look: [THING.x, 1.45, THING.z], fov: 44, creep: .2, drift: .002 },
    // "It can become your mother. Your girlfriend. Anyone.": it turns into each, close
    { t: T(94) - .1, dur: .6, pos: [XL + .1, 1.5, -4.2], look: [THING.x, 1.38, THING.z], fov: 40, creep: .08, drift: .001 },
    // "And it copies itself.": pull back, the row of them
    { t: T(102) + .1, dur: .5, pos: [XL + .1, 1.6, -3.5], look: [THING.x, 1.3, THING.z], fov: 60, creep: .06, drift: .002 },
    // PART 2: "The one who broke your door? That wasn't me."
    { t: T(106) + .02, dur: .4, move: 'whip', pos: [-1.2, 1.55, -1.5], look: [DOORW.x, 1.45, DOORW.z], fov: 44, creep: .14, drift: .002 },
    // "Then why don't I remember any of this?": back in the old house: him
    { t: T(115) + .02, dur: .4, move: 'whip', pos: [OLD.x - .55, 1.58, OLD.z + .95], look: [MAN_IN.x, 1.45, MAN_IN.z], fov: 44, creep: .12, drift: .002 },
    // "He pointed at the rod in my hand.": both, side on
    { t: T(123) + .05, dur: .5, pos: [XO + 2.85, 1.5, -7.5], look: [(MAN_IN.x + OLD.x) / 2, 1.2, (MAN_IN.z + OLD.z) / 2], fov: 68, creep: .06, drift: .002 },
    // "One button. It erases memories.": the rod (the aim slides onto it in frame())
    { t: T(131) + .02, dur: .4, pos: [XO + .05, 1.3, -9.4], look: [XO - .55, 1.12, -8.4], fov: 40, creep: .1, drift: .001 },
    // "Then he reached into his coat and pulled out a small glass prism.": HIM, waist up
    { t: T(136) + .05, dur: .45, pos: [OLD.x - .7, 1.4, OLD.z + 1.9], look: [OLD.x, 1.25, OLD.z], fov: 42, creep: .08, drift: .001 },
    // "Three sharp sides. Something was moving inside it.": the prism, close (aim slides onto it)
    { t: T(149) + .02, dur: .45, pos: [OLD.x - .4, 1.3, OLD.z + .95], look: [OLD.x + .1, 1.18, OLD.z], fov: 30, creep: .08, drift: .001 },
    // "This is all I could steal from the lab.": HIM's face, the prism below it
    { t: T(157) + .02, dur: .45, pos: [OLD.x - .5, 1.42, OLD.z + 1.7], look: [OLD.x, 1.35, OLD.z], fov: 38, creep: .1, drift: .001 },
    // "The moment it touched the air, it started to glow.": the prism, then the light
    { t: T(166) + .05, dur: .45, pos: [OLD.x - .3, 1.3, OLD.z + 1.0], look: [OLD.x + .1, 1.2, OLD.z], fov: 32, creep: .06, drift: .001 },
    { t: TGLOW() + .7, dur: .8, pos: [OLD.x - .8, 1.45, OLD.z + 2.1], look: [OLD.x, 1.3, OLD.z], fov: 44, creep: .08, drift: .001 },
    // "You decide Part 4.": both, wide: the rod's cold light vs the prism's violet
    { t: T(176) + .05, dur: .5, move: 'whip', pos: [XO - 2.3, 1.65, -6.6], look: [OLD.x - .35, 1.25, OLD.z], fov: 50, creep: .06, drift: .002 },
    { t: TE(194) + 1.4, dur: 4, pos: [XO - 2.35, 1.68, -6.45], look: [OLD.x - .35, 1.25, OLD.z], fov: 48, creep: .04, drift: .001 },
  ];
  for (let i = 1; i < keys.length; i++) if (keys[i].t <= keys[i - 1].t) throw new Error('camera keys out of order at ' + i);
  const cp = new CamPath(keys, { fps: FPS });
  cp.kick(TGLOW(), .5); cp.kick(T(82) + .1, .35); for (const m of MORPH()) cp.kick(m, .25);
  return cp;
}
const WHIPS = () => [T(25) + .05, T(31) - .05, T(56) + .05, T(65) + .05, T(69) + .05, T(82) + .05, T(87) + .05, T(106) + .02, T(115) + .02, T(176) + .05];

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  groups = groupWords(ctx.words);
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#141a36');
  scene.fog = new THREE.Fog('#232a52', 7, 30);
  buildHouse(scene); buildYard(scene); buildRod(scene); buildRain(scene); buildDrive(scene); buildOld(scene); buildLab(scene); buildPrism(scene);
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ map: nightWindowTex(), fog: false })); p.rotation.y = Math.PI / 2; p.position.set(-5.2, 1.6, -1.4); sets.house.g.add(p); }
  // the rod gets its button: a small red cap on the grip
  dyn.btnM = new THREE.MeshBasicMaterial({ color: HDR(1.4, .15, .2) });
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .012, 12), dyn.btnM); b.position.set(0, .026, .04); b.layers.set(1); b.userData.noShadow = true; dyn.rod.add(b); }
  dyn.btnGlow = glow(scene, [0, 0, 0], '#ff3040', .06, 0);
  // PART 2's door stays broken
  dyn.door.rotation.y = -1.72; dyn.door.rotation.z = .07; dyn.door.position.y = -.03; dyn.gap.material.opacity = 0;
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  cast.clones = PODX.map(() => new Toon(LOOK.clone, scene));
  cast.things = Array.from({ length: NTHING }, () => new Toon(LOOK.thing, scene));
  dyn.arm = new Arm3D(scene, cast.man); dyn.armL = new Arm3D(scene, cast.man);
  dyn.phone = phone(); scene.add(dyn.phone);
  dyn.cam = cameraPath();
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['chose', 9], ['drive', 25], ['house', 31], ['him', 36], ['lab', 69], ['escape', 82], ['door', 106], ['rod', 115], ['prism', 136], ['glow', 172], ['choice', 176]])
    cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIPS()) cue(w - .25, 'whoosh');
  cue(0, 'rain', { dur: T(25), g: 1.1 }); cue(T(25), 'rain', { dur: T(36) - T(25), g: 1.3 });
  cue(T(9) - .2, 'buzz', { dur: .6 }); cue(T(18) - .35, 'buzz', { dur: .9 }); cue(T(18) - .05, 'ping', { g: .6 });
  for (let t = T(15) + .2; t < T(18) - .3; t += .42) cue(t, 'thud', { g: .25 });
  cue(T(25), 'engine', { dur: T(31) - T(25) + .3, g: .9 });
  cue(T(31) + .2, 'creak', { dur: 1.4, g: .8 }); for (let t = T(31) + .4; t < T(36) + .3; t += .5) cue(t, 'steps', { dur: .3, g: .6 });
  cue(T(36), 'drone', { dur: T(69) - T(36), g: .6 }); cue(T(36), 'hum', { dur: T(69) - T(36), g: .45 });
  cue(T(40) + .1, 'boom', { g: .45 }); cue(T(56), 'heart', { dur: T(69) - T(56) });
  cue(T(69) - .1, 'static', { dur: .5, g: .7 }); cue(T(75), 'drone', { dur: T(82) - T(75), g: .4 });
  cue(T(82) + .05, 'glass', { g: 1 }); cue(T(82) + .1, 'boom', { g: .6 });
  for (let t = T(82) + .3; t < T(106) - .2; t += .9) cue(t, 'siren', { dur: .8, g: .35 });
  for (const m of MORPH()) { cue(m - .05, 'static', { dur: .35, g: .9 }); cue(m, 'boom', { g: .35 }); }
  for (let k = 0; k < NTHING; k++) cue(T(102) + .1 + k * .2, 'thud', { g: .5 });
  cue(T(106) - .1, 'static', { dur: .5, g: .7 }); cue(T(112) + .1, 'boom', { g: .6 }); cue(T(112) + .1, 'sting', { g: .5 });
  cue(T(115) - .1, 'static', { dur: .4, g: .6 }); cue(T(115), 'hum', { dur: DUR - T(115), g: .5 });
  cue(T(132), 'click', { g: 1 }); cue(T(134), 'rise', { dur: .8, g: .4 });
  cue(T(138), 'cloth', { dur: .9, g: .7 });
  cue(T(149), 'shimmer', { dur: T(172) - T(149), g: .5 }); cue(T(166), 'rise', { dur: TGLOW() - T(166), g: .7 });
  cue(TGLOW(), 'boom', { g: .9 }); cue(TGLOW(), 'shimmer', { dur: DUR - TGLOW(), g: .9 });
  cue(T(176), 'boom', { g: .6 }); cue(T(191), 'rise', { dur: TE(194) - T(191), g: .5 }); cue(TE(194), 'boom', { g: .7 });
}

// ---------------------------------------------------------------- PER FRAME
const focusOn = (cam, p, coc, range) => ({ focus: cam.position.distanceTo(p), coc, range });
const walkTo = (t, t0, t1, a, b) => a.clone().lerp(b, S(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))));
const bob = (t, t0, t1, f = 9) => t > t0 && t < t1 ? -Math.abs(Math.sin(t * f)) * 10 : 0;
function where(t) {                    // which place the camera is in
  if (t < T(25) - .1) return 'yard';
  if (t < T(31) - .2) return 'drive';
  if (t < T(69) - .1) return 'old';
  if (t < T(106) - .15) return 'lab';
  if (t < T(115) - .15) return 'house';
  return 'old';
}
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const tint = [1, 1, 1];
  const bl = (seed, ...swaps) => blinkAt(t, seed, swaps, FPS);
  const place = where(t);
  for (const c of Object.values(cast)) if (c.hide) c.hide();
  cast.clones.forEach(c => c.hide()); cast.things.forEach(c => c.hide());
  dyn.arm.hide(); dyn.armL.hide(); dyn.phone.visible = false; dyn.rod.visible = false; dyn.rodGlow.visible = false; dyn.rodL.intensity = 0; dyn.prism.visible = false;
  dyn.prismGlow.visible = dyn.prismGlow2.visible = false; dyn.btnGlow.visible = false; dyn.prismL.intensity = 0;
  sets.house.L.visible = sets.yard.L.visible = place === 'yard' || place === 'house';
  sets.house.g.visible = sets.yard.g.visible = place === 'yard' || place === 'house';
  for (const k of ['drive', 'old', 'lab']) sets[k].g.visible = sets[k].L.visible = place === k;
  const outside = place === 'yard' || place === 'drive' || (place === 'old' && cam.position.z > -6);
  dyn.rain3.visible = outside;
  if (outside) { const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); rainAt(t, cam.position.clone().add(fwd.multiplyScalar(3)), place === 'drive' ? 9 : 7, place === 'drive' ? .06 : .02); }
  if (place === 'drive') driveAt(t);
  const flick = .85 + .15 * Math.sin(t * 17) * Math.sin(t * 6.1);
  dyn.lantL.intensity = 6 * flick; dyn.lantGlow.material.opacity = .75 * flick; dyn.lantGlow.visible = place === 'old';
  if (dyn.dust) dyn.dust.rotation.y = t * .02;
  const man = cast.man;
  let look;
  // ======================================================== YARD (PART 2's end) + the phone
  if (place === 'yard') {
    const walking = t > T(15) + .1;
    const mp = walking ? walkTo(t, T(15) + .1, T(18) - .2, Y1, Y2) : Y1;
    const md = { expr: 'worried', look: .2, lookY: t > T(9) && t < T(15) || t > T(18) - .3 ? .6 : 0, gazeX: 0, armL: [14, 20], armR: [14, 20], blink: bl(1), lit: 1, shade: '#c8c8ea', rim: { color: '#bcd0ff', a: .6 }, sweat: 1, noArmR: true, noArmL: true };
    if (walking && t < T(18) - .2) md.bob = bob(t, T(15) + .1, T(18) - .2, 8);
    man.show(); man.place(mp.x, 0, mp.z, cam, tint); man.draw(md); man.castFrom(V(3.0, 3.3, -13));
    const p = POVof(mp).ph; dyn.phone.visible = true; dyn.phone.position.copy(p); dyn.phone.lookAt(cam.position);
    const n = t < T(18) - .35 ? 5 : 6, clock = n < 6 ? '9:11 PM' : '9:13 PM';
    dyn.phone.scr.paint(`${n}${clock}`, n, 1, clock); dyn.arm.set(1, p.clone().add(V(0, -.08, .01)), { sag: .05, tint });
    const sh = man.shoulder(-1), grip = sh.clone().add(V(0, -.45, 0)); setRod(t, grip, grip.clone().add(V(-.15, -.45, .45)), .9); dyn.armL.set(-1, grip, { sag: .05, tint });
    // HIM in the broken doorway, smiling (as PART 2 ended)
    const c = cast.copy; c.show(); c.place(DOORW.x, 0, DOORW.z, cam, tint); c.draw({ expr: 'stare', tilt: 7, blink: 0, lit: 1, shade: '#b0b4d0', rim: { color: '#ffd090', a: .7 }, armL: [14, 20], armR: [14, 20] }); c.castFrom(V(BD.x, 2.4, -4.75));
    const phoneShot = (t > T(9) + .1 && t < T(15) + .1) || t > T(18) - .25;
    look = phoneShot ? focusOn(cam, dyn.phone.position, 5, .1) : focusOn(cam, V(mp.x, 1.45, mp.z), 3, .8);
  }
  // ======================================================== DRIVE
  if (place === 'drive') {
    man.show(); man.place(DRIVER.x, DRIVER.y, DRIVER.z, cam, tint);
    const pass = dyn.passL.intensity / 9;
    man.draw({ expr: 'worried', look: -.1, lookY: 0, gazeX: -.1, blink: bl(2), lit: 1, shade: '#c0c8ea', rim: { color: '#ffd8a0', a: .25 + .6 * pass }, sweat: 1, noArmL: true, noArmR: true });
    dyn.arm.set(1, V(XC - .4 + .17, 1.02, .6), { sag: .04, tint }); dyn.armL.set(-1, V(XC - .4 - .17, 1.02, .6), { sag: .04, tint });
    // the phone on the dash with the message, the rod on the passenger seat
    dyn.phone.visible = true; dyn.phone.position.set(XC + .12, 1.25, .5); dyn.phone.rotation.set(-.3, Math.PI, 0); dyn.phone.scr.paint('6dash', 6, 1, '9:13 PM');
    setRod(t, V(XC + .3, 1.02, 1.2), V(XC + .6, 1.0, 1.3), .35);
    look = focusOn(cam, V(DRIVER.x, 1.4, DRIVER.z), 3, .8);
  }
  // ======================================================== THE OLD HOUSE
  if (place === 'old') {
    // him: walks from the car to the door, through it, into the room; then stands with the rod raised
    let mp = MAN_IN, md = { expr: 'worried', look: .35, lookY: 0, gazeX: .5, armL: [14, 20], armR: [14, 20], blink: bl(1), lit: -1, shade: '#c4c4e4', rim: { color: '#ffb060', a: .35 }, sweat: 1, noArmL: true };
    if (t < T(36) + .6) { mp = t < T(34) ? walkTo(t, T(31) - .2, T(34), WALK0, WALK1) : walkTo(t, T(34), T(36) + .6, WALK1, MAN_IN); md.back = true; md.bob = bob(t, T(31) - .2, T(36) + .6, 7); md.rim = { color: '#ffe6b8', a: .7 }; }
    if (t > T(56) && t < T(65)) { md.expr = 'angry'; md.brow = 1; }
    if (t > T(65)) { md.expr = 'surprised'; }
    if (t > T(115)) { md.expr = 'worried'; md.lookY = .1; }
    if (t > T(131) && t < T(136)) { md.lookY = .7; md.gazeX = .3; md.expr = 'surprised'; }
    if (t > T(143)) { md.expr = 'surprised'; md.gazeX = .6; }
    if (t > TGLOW()) { md.rim = { color: '#c89aff', a: .9 }; md.shade = '#c8b8ee'; }
    if (t > T(176) + .05) md.back = true;
    const inside = cam.position.z < -6;
    man.show(); man.place(mp.x, 0, mp.z, cam, tint); man.draw(md); man.castFrom(inside ? V(LANT.x, .5, LANT.z) : V(XO - 3, .62, 2.3));
    // the rod in his left hand: lowered on the way in, then raised at HIM (its light is his flashlight)
    const sh = man.shoulder(-1), toOld = V(OLD.x - mp.x, 0, OLD.z - mp.z).normalize();
    let grip = sh.clone().add(V(0, -.42, 0)).add(toOld.clone().multiplyScalar(.12)), aim = grip.clone().add(toOld.clone().multiplyScalar(.6)).add(V(0, -.35, 0));
    if (t > T(36) - .2) { grip = sh.clone().add(V(0, -.18, 0)).add(toOld.clone().multiplyScalar(.32)); aim = cast.old.mesh.position.clone().setY(1.35); }
    if (t > T(65) && t < T(131) - .3) aim = OLD.clone().setY(.6);
    if (t > T(131) - .3 && t < T(136)) { const tc = cam.position.clone().sub(mp).setY(0).normalize(), rv = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion).setY(0).normalize();
      grip = sh.clone().add(V(0, -.3, 0)).add(tc.multiplyScalar(.32)); aim = grip.clone().add(rv.multiplyScalar(.7)).add(V(0, .08, 0)); }
    if (t > T(136)) aim = OLD.clone().setY(.5);
    setRod(t, grip, aim, t < T(36) - .2 ? .6 : 1); dyn.armL.set(-1, grip, { sag: .05, tint });
    // the button: lights at "One button", pulses on "It erases memories"
    if (t > T(131) - .2) { const bp = new THREE.Vector3(0, .03, .04).applyMatrix4(dyn.rod.matrixWorld); dyn.btnGlow.position.copy(bp); dyn.btnGlow.visible = true;
      const k = t < T(133) ? 1 : .6 + .4 * Math.abs(Math.sin(t * 9)); dyn.btnGlow.material.opacity = k; dyn.btnM.color.setRGB(1.4 + 1.8 * k, .15, .2); }
    else dyn.btnM.color.setRGB(1.4, .15, .2);
    // HIM: waiting at the back; shows his hands; points at the rod; reaches into his coat; holds the prism up
    const o = cast.old, od = { expr: 'neutral', look: -.35, lookY: 0, gazeX: -.5, armL: [10, 14], armR: [10, 14], blink: bl(4), lit: 1, shade: '#b8b0c8', rim: { color: '#ffb060', a: .55 }, brow: 0 };
    if (t > T(40)) od.expr = 'sad';
    if (t > T(45) && t < T(50) + .2) { od.armL = [22, -150]; od.armR = [22, -150]; od.lookY = .5; }
    if (t > T(50)) { od.look = .45; }
    if (t > T(56)) { od.look = -.35; od.expr = 'neutral'; }
    if (t > T(65) && t < T(69)) { od.expr = 'focused'; od.brow = 1; }
    if (t > T(115)) od.expr = 'sad';
    if (t > T(123) && t < T(136)) { od.armR = [62, 6]; od.expr = 'focused'; }
    const reach = t > T(136) && t < T(143) + .1, holding = t > T(143) + .1;
    if (reach) { const k = lin(t, T(136), T(141)); od.armR = [10 + 8 * k, -150 * k]; od.lookY = .4; }
    if (holding) { od.armR = [14, -150]; od.lookY = .45; od.expr = t > T(157) ? 'worried' : 'focused'; }
    if (t > TGLOW()) { od.rim = { color: '#c89aff', a: 1 }; od.shade = '#c0b0ea'; od.expr = 'surprised'; od.lookY = .3; }
    o.show(); o.place(OLD.x, 0, OLD.z, cam, tint); o.draw(od); o.castFrom(V(LANT.x, .5, LANT.z));
    // the prism in his right hand
    if (holding) {
      const hp = o.hand(1, 0, -30) || o.toWorld(60, 380); const pp = hp.add(V(0, .06, .05));
      dyn.prism.visible = true; dyn.prism.position.copy(pp); dyn.prism.lookAt(cam.position); dyn.prism.rotateX(Math.PI / 2 - .55); dyn.prism.rotateY(t * .5);
      dyn.inner.lookAt(cam.position); dyn.inner.paint(Math.floor(t * 15), t * 2);
      const gk = S(lin(t, TGLOW(), TGLOW() + .5)), pre = .15 + .1 * Math.sin(t * 5);
      dyn.glassM.opacity = .32 + .3 * gk; dyn.glassM.color.setRGB(.78 + .5 * gk, .85 + .2 * gk, 1 + .6 * gk); dyn.edgeM.color.setRGB(.95 + 1.5 * gk, .95 + .8 * gk, 1 + 2 * gk);
      dyn.prismGlow.visible = dyn.prismGlow2.visible = true; dyn.prismGlow.position.copy(pp); dyn.prismGlow2.position.copy(pp);
      const pul = 1 + .12 * Math.sin(t * 7);
      dyn.prismGlow.material.opacity = pre + .5 * gk; dyn.prismGlow.scale.setScalar((.35 + .6 * gk) * pul); dyn.prismGlow2.material.opacity = .2 + .35 * gk; dyn.prismGlow2.scale.setScalar(.1 + .12 * gk);
      dyn.prismL.position.copy(pp).sub(V(XO, 0, 0)); dyn.prismL.intensity = 1.2 + 5 * gk * pul;
    }
    // close-ups of the rod and of the prism: the camera's aim slides onto them
    const slide = (a, b, p) => { if (t > a && t < b) { const k = S(Math.min(lin(t, a, a + .35), lin(t, b, b - .3))); const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); const cur = cam.position.clone().add(fwd.multiplyScalar(cam.position.distanceTo(p))); cam.lookAt(cur.lerp(p, k)); cam.updateMatrixWorld(); } };
    if (holding) { slide(T(149) - .1, T(157) - .05, dyn.prism.position.clone()); slide(T(166) - .1, TGLOW() + .7, dyn.prism.position.clone()); }
    if (t > T(131) - .1 && t < T(136)) look = focusOn(cam, dyn.rod.position, 4, .15);
    else if (holding && (t > T(149) - .1 && t < T(157) || t > T(166) && t < TGLOW() + .7)) look = focusOn(cam, dyn.prism.position, 4, .15);
    else if (t > T(40) && t < T(56) || t > T(65) && t < T(69) || t > T(136) && t < T(176)) look = focusOn(cam, V(OLD.x, 1.45, OLD.z), 3, .7);
    else look = focusOn(cam, V(mp.x, 1.45, mp.z), 3, .9);
  }
  // ======================================================== THE LAB (memory)
  if (place === 'lab') {
    const s = cast.sci; s.show(); s.place(SCI.x, 0, SCI.z, cam, tint);
    s.draw({ expr: 'focused', look: .4, lookY: .3, gazeX: .6, armL: [14, 20], armR: [20, -110], propR: 'paper', blink: bl(5), lit: 1, shade: '#dfe2f0' });
    s.castFrom(V(XL, 3.3, 0));
    const alarm = t > T(82), ap = alarm ? .5 + .5 * Math.sin(t * 9) : 0;
    dyn.alarm.intensity = alarm ? 30 * ap : 0; dyn.labHemi.intensity = alarm ? .7 : 1.6; dyn.labKey.intensity = alarm ? 6 : 18;
    PODX.forEach((x, i) => { const c = cast.clones[i]; c.show(); c.place(XL + x, .28, POD_Z, cam, [.85, 1.05, .95]);
      c.draw({ expr: 'neutral', blink: 1, lit: 1, shade: '#c8eadc', rim: { color: '#5aff9a', a: .7 }, armL: [6, 4], armR: [6, 4], look: 0 }); });
    // IT: in the red doorway; becomes the mother, the girlfriend, anyone; then the copies step out
    const [m1, m2, m3] = MORPH();
    const who = t < m1 ? 'thing' : t < m2 ? 'mom' : t < m3 ? 'her' : t < T(102) ? 'anyone' : 'thing';
    const near = [m1, m2, m3, T(102)].reduce((a, m) => Math.min(a, Math.abs(t - m)), 9), squash = near < .1 ? Math.max(.08, near / .1) : 1;
    if (t > T(87) - .2) {
      const c = who === 'thing' ? cast.things[0] : cast[who];
      const pos = t < T(102) ? THING : THING;
      c.show(); c.place(pos.x, 0, pos.z, cam, alarm ? [1.1, .85, .85] : tint); c.mesh.scale.x = squash;
      const red = who === 'thing' ? 1 : (near < .25 ? 1 - near / .25 : 0);
      c.draw({ expr: who === 'thing' ? 'stare' : 'stare', red: red, blink: 0, lit: 1, shade: who === 'thing' ? '#6a6280' : '#d8c8d8', rim: { color: '#ff3a4a', a: .8 }, armL: [10, 10], armR: [10, 10] });
      if (t > T(102)) {
        for (let k = 1; k < NTHING; k++) {
          const u = S(lin(t, T(102) + .1 + (k - 1) * .2, T(102) + .55 + (k - 1) * .2)), side = k % 2 ? 1 : -1, off = Math.ceil(k / 2) * 1.0 * side;
          if (u <= 0) continue;
          const c2 = cast.things[k]; c2.show(); c2.place(THING.x + off * u, 0, THING.z + .35 * Math.ceil(k / 2) * u, cam, [1.1, .85, .85]);
          c2.draw({ expr: 'stare', red: 1, blink: 0, lit: 1, shade: '#6a6280', rim: { color: '#ff3a4a', a: .8 }, armL: [10, 10], armR: [10, 10] });
        }
      }
    }
    look = t > T(87) - .2 ? focusOn(cam, V(THING.x, 1.4, THING.z), 3, 1.2) : focusOn(cam, V(SCI.x, 1.4, SCI.z), 2.5, 2);
  }
  // ======================================================== PART 2's broken door: HIM in the doorway — "That wasn't me." (his eyes turn red)
  if (place === 'house') {
    const c = cast.copy; c.show(); c.place(DOORW.x, 0, DOORW.z, cam, tint);
    const rk = S(lin(t, T(112) + .05, T(112) + .4));
    c.draw({ expr: 'stare', tilt: 7, blink: 0, red: rk, lit: 1, shade: '#b0b4d0', rim: { color: rk > .3 ? '#ff3a4a' : '#ffd090', a: .7 }, armL: [14, 20], armR: [14, 20] }); c.castFrom(V(BD.x, 2.4, -4.75));
    look = focusOn(cam, V(DOORW.x, 1.5, DOORW.z), 3, .6);
  }
  Object.assign(look, { sat: 1.06, lift: [.08, .07, .13], bloom: .95, vignette: .42 });
  look.tint = [1, 1, 1];
  if (place === 'lab') Object.assign(look, { sat: .8, lift: [.1, .1, .12], vignette: .55, bloom: 1.1 });
  if (place === 'house') Object.assign(look, { sat: .55, lift: [.1, .09, .12], vignette: .6 });
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (t >= TGLOW() && t < TGLOW() + 3 / FPS) ? .6 : MORPH().some(m => t >= m && t < m + 2 / FPS) ? .35 : 0;
  look.captions = false;
  return look;
}

// ---------------------------------------------------------------- OVERLAY: stamps, captions, the standard engagement overlays
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const stamp = (text, col, a = 1, y = .15) => {
    g.save(); g.globalAlpha = a; g.font = `900 ${68 * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12 * s; g.strokeStyle = '#1a1020'; g.strokeText(text, Wd / 2, H * y); g.fillStyle = col; g.fillText(text, Wd / 2, H * y); g.restore();
  };
  const fade = (a, b) => Math.max(0, Math.min(1, (t - a) * 5, (b - t) * 5));
  if (t > T(12) && t < T(18) - .1) stamp('YOU CHOSE: MEET', '#5aa8ff', fade(T(12), T(18) - .1));
  if (t > T(69) && t < T(106) - .15) stamp('THE LAB', '#9affc8', fade(T(69) + .15, T(106) - .15), .13);
  if (t > T(106) && t < T(115) - .15) stamp('PART 2', '#ffd27a', fade(T(106) + .1, T(115) - .15), .13);
  // the first seconds: point new viewers at PART 2 (the related-video link under the video)
  if (t < 3.4) {
    const a = Math.min(1, t * 6, (3.4 - t) * 4), yb = H * .835 + 10 * s * Math.sin(t * 9);
    g.save(); g.globalAlpha = a; g.font = `900 ${54 * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const txt = 'WATCH PART 1 & 2 FIRST', tw = g.measureText(txt).width + 70 * s;
    g.fillStyle = '#ff2e4d'; g.beginPath(); g.roundRect(Wd / 2 - tw / 2, yb - 46 * s, tw, 92 * s, 46 * s); g.fill();
    g.fillStyle = '#fff'; g.fillText(txt, Wd / 2, yb + 3 * s);
    g.beginPath(); g.moveTo(Wd / 2 - 34 * s, yb + 62 * s); g.lineTo(Wd / 2 + 34 * s, yb + 62 * s); g.lineTo(Wd / 2, yb + 104 * s); g.closePath(); g.fill(); g.restore();
  }
  drawBadge(g, Wd, H, 'WHAT IF #4 · PART 3');
  drawCta(g, t, TE(135) + .05, Wd, H, 'Follow, Part 4 is your choice');
  const hiR = t > T(183) && t < T(187) ? 1 : t > T(192) && t < T(193) ? 1 : 0, hiP = t > T(187) && t < T(191) ? 1 : t > T(194) && t < TE(194) + .3 ? 1 : 0;
  drawPoll(g, t, T(176), TE(194) + .3, Wd, H, 'What should I do?', { a: 'ROD', b: 'PRISM', icons: ['rod', 'prism'], colors: ['#2a9a7a', '#8a4ad8'], hi: [hiR, hiP], arrow: t > T(191) });
  drawPart2(g, t, TE(194) + .3, Wd, H, { text: 'PART 4 = YOUR CHOICE', sub: 'FOLLOW', y: .19 });
  drawCaption(g, groups, t, Wd, H);
}
