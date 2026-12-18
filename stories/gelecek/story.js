// gelecek ("What if you could see ten seconds into the future?") — What If #9, a standalone vertical Short (~51 s) that ends
// inside the story (no Part 2). Two sets: KITCHEN (x 0, breakfast, the glass) and STREET (x 100, a morning road, the truck).
// The power is shown as "future vision": a cyan tint, a scanline frame and a "+10s" label (overlay), ghosts of what will happen.
// No hard cuts: glides and whips. Words by index: T(i) = start of word i in voice/words.json.
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow } from '/engine/src/fx.js';
import { drawBadge, drawCta } from '/engine/src/engage.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, keySpot, pointKey, skyDome } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade, woodTex } from '/engine/src/paint.js';

export const NAME = 'gelecek';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 52;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {}, SETS = {};

export const LOOK = {
  you: { hat: 'hair', hairColor: '#4a2a1a', cloth: '#3a7ad8', clothDark: '#24509a', pocket: true, boots: '#f2f2f2', height: 1.5 },
  youS: { hat: 'hair', hairColor: '#4a2a1a', cloth: '#3a7ad8', clothDark: '#24509a', pocket: true, height: 1.66 },
  sis: { hat: 'long', hatBack: true, hairColor: '#e8a040', cloth: '#e86aa0', clothDark: '#b04a78', boots: '#fff0f4', height: 1.05 },
  sisS: { hat: 'long', hatBack: true, hairColor: '#e8a040', cloth: '#e86aa0', clothDark: '#b04a78', height: 1.2 },
  mom: { hat: 'long', hatBack: true, hairColor: '#5a3020', cloth: '#5ab07a', clothDark: '#3a8058', apron: true, height: 1.7 },
  f1: { hat: 'hair', hairColor: '#1a1a1a', cloth: '#e8a030', clothDark: '#b07818', boots: '#f2f2f2', height: 1.5 },
  f2: { hat: 'long', hatBack: true, hairColor: '#2a1a14', cloth: '#9a5ac8', clothDark: '#6a3a90', boots: '#f2f2f2', height: 1.46 },
};
const KX = 0, SX = 100;
const GLASS = [-.72, .78, -.12], FLOOR_HIT = [-1.05, 0, -.05], CATCH = [-.84, .6, -.02];
const YK = [-.42, -.55], SK = [.42, -.55], MOM = [1.45, -1.35];
const SPOT = SX - 25, HOME = SX - 8, SIS0 = [SX, 4.6], SISR = [SX, 1.8], YOUROAD = [SX - 1.3, -1.9], END = { you: [SX + .42, 4.5], sis: [SX - .25, 4.55] };

// ---------------------------------------------------------------- the timeline helpers
const vision = t => t < T(10) - .05 || (t > T(14) - .05 && t < T(19) - .05) || (t > T(58) - .05 && t < T(71) - .05) || (t > T(92) - .05 && t < T(109) - .05);
function truckAt(t) {   // x, z, yaw (0 = heading -x), visible, driver face
  if (t > T(67) - .6 && t < T(71)) return { x: lerp(SX + 46, SX + 24, lin(t, T(67) - .6, T(71))), z: 0, yaw: 0, vis: true, face: 'calm' };
  if (t > T(92) - .5 && t < T(109)) {
    const k = lin(t, T(92) - .5, T(108) + .25), x = lerp(SX + 18, SX + 2.2, k), sw = ramp(t, T(103), T(107));
    return { x, z: 1.3 * sw, yaw: .42 * sw, vis: true, face: t > T(101) ? 'panic' : 'calm' };
  }
  if (t > T(109) - .5 && t < T(127)) return { x: lerp(SX + 34, SX + 11, lin(t, T(109) - .5, T(127))), z: 0, yaw: 0, vis: true, face: 'calm' };
  if (t >= T(127) && t < T(141)) { const k = lin(t, T(127), T(141)), w = Math.sin(k * 9) * .12 * (1 - k);
    return { x: lerp(SX + 9.9, SX - 11.1, k), z: w, yaw: w * .5, vis: true, face: t < T(134) ? 'panic' : 'calm' }; }
  return { x: SX + 80, z: 0, yaw: 0, vis: false, face: 'calm' };
}
// the glass: 'ghost' falls and shatters (from u0), 'real' tips and is caught
const glassFall = u => ({ tip: S(lin(u, 0, .35)) * 1.4, drop: lin(u, .25, .7) });

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 46, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 46, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
const face = (x, z, d = 2.0, dx = .22, y = 1.2) => [[x + dx, y, z - d], [x, 1.08, z]];
function cameraPath() {
  const glassC = [[-1.35, .9, 1.15], [-.82, .6, -.3]];
  const k = [
    // hook: the glass already falling, in the blue future
    K(0, ...glassC, 50, { creep: .1 }),
    K(T(10) - .5, [-1.45, .95, 1.05], [-.85, .62, -.3], 48, { dur: T(10) - .55 }),
    // breakfast: the whole kitchen
    W_(T(10), [.95, 1.6, 2.7], [0, .85, -.4], 56),
    // you see your glass shatter (the future again), then you catch it
    W_(T(14), ...glassC, 50),
    K(T(25), [-1.1, 1.05, 1.2], [-.62, .8, -.45], 50, { dur: 1.2 }),
    // nobody notices
    W_(T(26), [-1.3, 1.55, 2.3], [.4, .9, -.5], 58),
    // you win every bet: the coin
    W_(T(33), [SPOT - .15, 1.35, 1.3], [SPOT - .15, 1.2, 4.6], 46),
    // you dodge every ball
    W_(T(37), [SPOT + 1.2, 1.3, 1.7], [SPOT + .2, 1.1, 4.6], 48),
    // everyone says you're lucky
    W_(T(41), [SPOT - .6, 1.3, 1.4], [SPOT - .65, 1.1, 4.6], 48),
    // until one morning: your face, your eyes light up
    W_(T(46), ...face(HOME, 4.6, 2.1), 44, { creep: .14 }),
    // the future: your sister runs into the street
    W_(T(58), [SX + 2.4, 1.7, -2.7], [SX, .7, 2.6], 56),
    // a truck
    W_(T(67), [SX - 2.2, 1.35, 2.9], [SX + 14, 1.3, 0], 46),
    // you run, too slow: the camera runs beside you
    W_(T(71), [HOME - .5, 1.25, 2.45], [HOME + .4, 1.0, 4.6], 50),
    K(T(82) - .5, [SX - 5.5, 1.25, 2.45], [SX - 4.6, 1.0, 4.6], 50, { dur: T(82) - .5 - T(71) - .05 }),
    // you look further: your face, closer and closer
    W_(T(82), ...face(SX - 5, 4.6, 2.0), 44),
    K(T(91) + .5, ...face(SX - 5, 4.6, 1.55, .12), 40, { dur: 2.0 }),
    // the driver, panicking, swerving left
    W_(T(92), [SX - 3.2, 1.75, .2], [SX + 8, 1.75, .2], 46, { creep: .06 }),
    // straight into her: behind her, low
    W_(T(106), [SX - .45, .85, 3.6], [SX + 3, 1.25, .8], 56, { creep: .05 }),
    // the real road: you run in, to the right side, waving
    W_(T(109), [SX - 3.2, 2.7, -5.4], [SX - .5, .7, 1.0], 60),
    // he swerves the other way: from above, the truck between you
    W_(T(127), [SX - .6, 7.2, 5.6], [SX - .6, 0, -.1], 54),
    // she's safe
    W_(T(141), [END.you[0] - .2, 1.15, 2.4], [END.you[0] - .3, .85, 4.5], 48),
    // the future is gone: your face
    W_(T(143), ...face(END.you[0], END.you[1], 1.9), 44, { creep: .12 }),
    // you don't need to: the two of you, warm
    W_(T(157), [END.you[0] - .2, 1.35, 1.9], [END.you[0] - .3, .9, 4.5], 54),
    K(DUR, [END.you[0] - .2, 1.9, 1.3], [END.you[0] - .3, 1.05, 4.5], 56, { dur: DUR - T(157) - .5 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- textures, screens
function screenCard(w, h, pw, draw, { gain = 1.1, layer = 0 } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.layers.set(layer); mesh.userData.noShadow = true;
  let key = null;
  mesh.paint = (k, ...a) => { if (k === key) return; key = k; draw(g, c.width, c.height, ...a); t.needsUpdate = true; };
  return mesh;
}
function stripeTex(a, b, rep = [1, 1]) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 26, 256); return tx(c, rep); }
const room = (g, cx, w, d, h, wallM, floorM, ceilM) => {
  plane(w, d, floorM, cx, 0, 0, g, { rx: -Math.PI / 2 });
  plane(w, h, wallM(w, h), cx, h / 2, -d / 2, g);
  plane(d, h, wallM(d, h), cx - w / 2, h / 2, 0, g, { ry: Math.PI / 2 });
  plane(d, h, wallM(d, h), cx + w / 2, h / 2, 0, g, { ry: -Math.PI / 2 });
  plane(w, d, ceilM, cx, h, 0, g, { rx: Math.PI / 2 });
  plane(w, h, wallM(w, h), cx, h / 2, d / 2, g, { ry: Math.PI });
};
function dayView() {
  const [c, g] = cv(256, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, D('#7ab8f0')); gr.addColorStop(1, D('#dff0ff'));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.fillStyle = D('#ffffff', .9); for (const [x, y] of [[60, 60], [170, 90]]) { g.beginPath(); g.ellipse(x, y, 40, 14, 0, 0, 6.29); g.fill(); }
  g.fillStyle = D('#8ac070'); for (let k = -20; k < 280; k += 46) { g.beginPath(); g.arc(k, 250, 42, 0, 6.29); g.fill(); }
  return tx(c);
}
function eggFace(g, x, y, r, { skin = '#f2c8a8', hair = '#3a2a22', cloth = '#5a9ad8', panic = false } = {}) {
  g.fillStyle = D(cloth); g.beginPath(); g.ellipse(x, y + r * 1.55, r * 1.05, r * .7, 0, Math.PI, 0); g.fill(); g.fillRect(x - r * 1.05, y + r * 1.55, r * 2.1, r * .6);
  g.fillStyle = D(skin); g.beginPath(); g.ellipse(x, y, r * .86, r * 1.0, 0, 0, 6.29); g.fill();
  g.fillStyle = D(hair); g.beginPath(); g.ellipse(x, y - r * .62, r * .9, r * .5, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#fff'; g.strokeStyle = '#2a1a2c'; g.lineWidth = r * .06;
  for (const s of [-1, 1]) { if (panic) { g.beginPath(); g.arc(x + s * r * .3, y, r * .2, 0, 6.29); g.fill(); g.stroke(); g.fillStyle = '#2a1a2c'; g.beginPath(); g.arc(x + s * r * .3, y, r * .07, 0, 6.29); g.fill(); g.fillStyle = '#fff'; }
    else { g.fillStyle = '#2a1a2c'; g.beginPath(); g.ellipse(x + s * r * .3, y + r * .05, r * .09, r * .13, 0, 0, 6.29); g.fill(); g.fillStyle = '#fff'; } }
  g.fillStyle = '#2a1a2c';
  if (panic) { g.beginPath(); g.ellipse(x, y + r * .5, r * .2, r * .26, 0, 0, 6.29); g.fill(); }
  else { g.strokeStyle = '#2a1a2c'; g.lineWidth = r * .07; g.beginPath(); g.moveTo(x - r * .18, y + r * .48); g.lineTo(x + r * .18, y + r * .48); g.stroke(); }
}
function asphaltTex() { const [c, g] = cv(512, 512); g.fillStyle = D('#4a4a52'); g.fillRect(0, 0, 512, 512); const R = rng(9);
  for (let k = 0; k < 1500; k++) { g.fillStyle = D(R() < .5 ? '#55555e' : '#3e3e46', .7); g.fillRect(R() * 512, R() * 512, 2, 2); }
  g.fillStyle = D('#f4e8a0'); for (let x = 0; x < 512; x += 128) g.fillRect(x, 250, 70, 12);
  return tx(c, [24, 1]); }
function slabTex() { const [c, g] = cv(256, 256); g.fillStyle = D('#c8c4bc'); g.fillRect(0, 0, 256, 256); g.strokeStyle = D('#a8a49c'); g.lineWidth = 3;
  for (let x = 0; x <= 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } g.beginPath(); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke(); return tx(c, [40, 1]); }

// ---------------------------------------------------------------- the sets
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
function buildKitchen(scene) {
  const { g, L } = newSet(scene, 'kit');
  room(g, KX, 5, 4.6, 2.7, (w, h) => painted(stripeTex('#f4dc9a', '#ecd08a', [w / 1.4, 1])), painted(woodTex({ base: '#c89a6a', plank: 48, rep: [4, 4] })), flat('#f8f4ec'));
  // counter + cabinets along the back wall, a window over the sink, a fridge
  box(3.0, .9, .6, flat('#6aa0c8'), KX + .9, .45, -2.0, g); box(3.0, .05, .64, flat('#f0ece4'), KX + .9, .92, -2.0, g);
  box(3.0, .7, .35, flat('#6aa0c8'), KX + .9, 2.1, -2.12, g);
  const win = plane(1.1, .8, new THREE.MeshBasicMaterial({ map: dayView() }), KX + .5, 1.45, -2.29, g); win.userData.noShadow = true;
  for (const [w, h, dx, dy] of [[1.2, .06, 0, .43], [1.2, .06, 0, -.43], [.06, .86, -.58, 0], [.06, .86, .58, 0], [.04, .86, 0, 0]]) box(w, h, .05, flat('#fbfaf4'), KX + .5 + dx, 1.45 + dy, -2.27, g);
  box(.8, 1.9, .7, flat('#eef0f4'), KX - 1.9, .95, -1.9, g); box(.04, .5, .04, flat('#8a8a92'), KX - 1.55, 1.25, -1.54, g);
  // the table, plates, the glass, chairs
  box(1.7, .05, 1.0, flat('#d8a868'), KX, .75, -.25, g); for (const [x, z] of [[-.78, -.7], [.78, -.7], [-.78, .2], [.78, .2]]) box(.06, .75, .06, flat('#a87a48'), KX + x, .375, z, g);
  for (const [x, z] of [[-.42, -.32], [.42, -.32]]) { cyl(.16, .14, .02, flat('#fbfaf4'), KX + x, .785, z, g, 20); cyl(.07, .07, .03, flat('#f0c060'), KX + x, .8, z, g, 12); }
  box(.16, .26, .07, flat('#e85a3a'), KX + .05, .9, -.55, g);
  dyn.glass = new THREE.Group(); g.add(dyn.glass);
  const gm = new THREE.MeshPhongMaterial({ color: '#cfefff', transparent: true, opacity: .55, shininess: 90 });
  const gl = new THREE.Mesh(new THREE.CylinderGeometry(.075, .062, .22, 18, 1, true), gm); gl.position.y = .11; dyn.glass.add(gl);
  const juice = new THREE.Mesh(new THREE.CylinderGeometry(.07, .06, .15, 18), flat('#ffa83a')); juice.position.y = .08; dyn.glass.add(juice);
  dyn.glassM = [gm, juice.material];
  dyn.shards = [];
  for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.TetrahedronGeometry(.04 + (i % 3) * .015), new THREE.MeshBasicMaterial({ color: HDR(.8, 1.2, 1.5), transparent: true, opacity: .9 })); s.layers.set(1); g.add(s); dyn.shards.push(s); }
  const sp = new THREE.Mesh(new THREE.CircleGeometry(.22, 20), new THREE.MeshBasicMaterial({ color: '#ffa83a', transparent: true, opacity: .8 })); sp.rotation.x = -Math.PI / 2; sp.layers.set(1); g.add(sp); dyn.splash = sp;
  L.add(pointKey('#fff2dc', 5.5, [KX, 2.5, 1.0], { far: 12 }));
  const f = new THREE.PointLight('#d8eaff', 3.5, 8, 1); f.position.set(KX + .5, 1.6, -1.5); L.add(f);
  L.add(new THREE.HemisphereLight('#fff8f0', '#a89070', .7));
  shadows(g);
}
function house(g, x, z, w, h, col, roof, face = 1) {
  box(w, h, 3, flat(col), x, h / 2, z, g);
  const r = new THREE.Mesh(new THREE.ConeGeometry(w * .75, 1.4, 4), flat(roof)); r.rotation.y = Math.PI / 4; r.scale.z = 3 / w; r.position.set(x, h + .7, z); g.add(r);
  const fz = z + face * 1.51;
  for (const dx of [-w * .28, w * .28]) for (const y of h > 4 ? [1.6, 3.8] : [1.7]) { const wn = box(.7, .8, .04, flat('#9ac8e8'), x + dx, y, fz, g); box(.8, .08, .06, flat('#fbfaf4'), x + dx, y - .44, fz, g); }
  box(.8, 1.6, .05, flat(shade(col, .55)), x, .8, fz, g);
}
function tree(g, x, z, s = 1) { cyl(.12 * s, .16 * s, 1.6 * s, flat('#7a5a3a'), x, .8 * s, z, g, 8); const c = new THREE.Mesh(new THREE.SphereGeometry(.9 * s, 12, 9), flat('#4aa050')); c.position.set(x, 2.1 * s, z); c.scale.y = 1.15; g.add(c); }
function buildStreet(scene) {
  const { g, L } = newSet(scene, 'st');
  plane(140, 7, painted(asphaltTex()), SX, 0, 0, g, { rx: -Math.PI / 2 });
  for (const s of [-1, 1]) { plane(140, 3.4, painted(slabTex()), SX, .14, s * 5.2, g, { rx: -Math.PI / 2 }); box(140, .15, .18, flat('#a8a49c'), SX, .075, s * 3.55, g);
    plane(140, 30, flat('#7ab860'), SX, .01, s * 22, g, { rx: -Math.PI / 2 }); }
  const sky = skyDome(70, [[0, '#4a8ad8'], [.5, '#8ac0f0'], [.85, '#d8ecff'], [1, '#fff4dc']], {}); sky.position.set(SX, -2, 0); g.add(sky);
  const cols = ['#e8c8a0', '#c8d8e8', '#f0b8a0', '#d8e8c0', '#e8d8f0', '#f4e0a8', '#c8e0d8', '#e8b8b8'];
  for (let i = 0; i < 12; i++) { const x = SX - 42 + i * 7.5; house(g, x, -9.5, 5.2, i % 3 ? 3.6 : 5.4, cols[i % 8], i % 2 ? '#a04a3a' : '#5a5a6a', 1); house(g, x + 3.5, 9.6, 5.2, i % 2 ? 3.6 : 5.4, cols[(i + 3) % 8], i % 2 ? '#5a5a6a' : '#a04a3a', -1); }
  for (let i = 0; i < 16; i++) { tree(g, SX - 44 + i * 6.1, -6.3, .9 + (i % 3) * .1); if (i % 2) tree(g, SX - 41 + i * 6.1, 6.6, .85); }
  // the truck: a red cab, a white box, wheels, headlights; the driver is painted on the windshield
  const tr = dyn.truck = new THREE.Group(); g.add(tr);
  box(4.6, 2.3, 2.35, flat('#f4f2ee'), 2.95, 1.6, 0, tr); box(4.6, .14, 2.4, flat('#d83a2a'), 2.95, .52, 0, tr);
  box(1.6, 1.9, 2.3, flat('#d83a2a'), .8, 1.35, 0, tr); box(.4, .5, 2.3, flat('#b02a1e'), .1, .7, 0, tr);
  dyn.wind = screenCard(1.9, .75, 512, (c, w, h, f) => { c.fillStyle = D('#a8d0ec'); c.fillRect(0, 0, w, h); eggFace(c, w / 2, h * .62, h * .3, { hair: '#5a4a3a', cloth: '#3a5a8a', panic: f === 'panic' });
    c.fillStyle = D('#ffffff', .35); c.beginPath(); c.moveTo(w * .05, 0); c.lineTo(w * .25, 0); c.lineTo(w * .1, h); c.lineTo(0, h); c.fill(); c.strokeStyle = D('#2a2a2a'); c.lineWidth = 10; c.strokeRect(0, 0, w, h); }, { gain: 1.05 });
  dyn.wind.position.set(-.005, 1.75, 0); dyn.wind.rotation.y = -Math.PI / 2; tr.add(dyn.wind);
  for (const x of [.8, 3.0, 4.4]) for (const s of [-1, 1]) { const w = cyl(.45, .45, .3, flat('#1a1a1e'), x, .45, s * 1.1, tr, 16); w.rotation.x = Math.PI / 2; }
  dyn.lights = [];
  for (const s of [-1, 1]) { box(.04, .2, .3, new THREE.MeshBasicMaterial({ color: HDR(2, 1.9, 1.5) }), -.12, .85, s * .85, tr); dyn.lights.push(glow(scene, [0, 0, 0], '#fff2c0', 1.2, .7)); }
  dyn.ball = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), flat('#e83a3a')); g.add(dyn.ball);
  dyn.ball2 = new THREE.Mesh(new THREE.SphereGeometry(.11, 16, 12), flat('#f4f4f4')); g.add(dyn.ball2);
  dyn.coin = cyl(.09, .09, .015, new THREE.MeshBasicMaterial({ color: HDR(1.6, 1.25, .4) }), SPOT, 1.2, 4.6, g, 24);
  const sun = new THREE.DirectionalLight('#fff0d8', 1.8); sun.position.set(SX + 12, 40, 4); sun.target.position.set(SX, 0, 0); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 90 }); sun.shadow.mapSize.set(2048, 2048);
  L.add(sun, sun.target, new THREE.HemisphereLight('#e8f4ff', '#a8b090', 1.7));
  shadows(g);
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.4) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#8ac0f0');
  buildKitchen(scene); buildStreet(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.armY = new Arm3D(scene, cast.youS); dyn.armH = new Arm3D(scene, cast.you); dyn.armS = new Arm3D(scene, cast.sis);
  dyn.eyes = [glow(scene, [0, 0, 0], '#7ae8ff', .3, 0), glow(scene, [0, 0, 0], '#7ae8ff', .3, 0)];
  dyn.cam = cameraPath();
  dyn.cam.kick(T(21) + .1, .2); dyn.cam.kick(T(108) + .2, .4); dyn.cam.kick(T(132), .3);

  // ---- sound cues (mix.py)
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['class', 10], ['beach', 33], ['news', 46], ['boy', 71], ['flash', 92], ['choice', 109], ['beach', 141]]) cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  const vis = [[0, T(10)], [T(14), T(19)], [T(58), T(71)], [T(92), T(109)]];
  for (const [a, b] of vis) { cue(a, 'charge', { dur: Math.min(1.2, b - a), g: .45 }); cue(a, 'drone', { dur: b - a, g: .5 }); }
  cue(.62, 'glass'); cue(T(14) + .62, 'glass'); cue(T(21) + .1, 'click');
  cue(T(26), 'roomtone', { dur: T(33) - T(26) });
  cue(T(34), 'pin'); cue(T(38) + .3, 'whoosh', { g: .7 }); cue(T(41) + .3, 'sting', { g: .5 });
  cue(T(50), 'charge', { dur: 1.2, g: .6 }); cue(T(67), 'horn'); cue(T(67), 'engine', { dur: T(71) - T(67) });
  cue(T(79), 'heart', { dur: 2.6 }); for (const i of [79, 80, 81]) cue(T(i), 'tick');
  cue(T(89), 'charge', { dur: T(92) - T(89), g: .8 }); cue(T(92), 'engine', { dur: T(108) - T(92) }); cue(T(102), 'horn'); cue(T(103), 'skid'); cue(T(108) + .2, 'sting');
  cue(T(109), 'engine', { dur: T(141) - T(109) }); cue(T(124), 'horn'); cue(T(127), 'skid'); cue(T(132), 'whoosh'); cue(T(141), 'heart', { dur: 1.4, g: .6 });
  cue(T(143) + .4, 'tpout', { g: .6 }); cue(T(175), 'click'); cue(T(178), 'pin');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale, 0); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = y > -.05; }
function gaze(cam, x, z, tx_, tz) {
  const vx = tx_ - x, vz = tz - z, cx = cam.position.x - x, cz = cam.position.z - z, n = Math.hypot(vx, vz) || 1, m = Math.hypot(cx, cz) || 1;
  const dot = (vx * cx + vz * cz) / n / m, ry = Math.atan2(cx, cz), side = (vx * Math.cos(ry) - vz * Math.sin(ry)) / n;
  return { back: dot < -.25, look: Math.max(-1, Math.min(1, side * 1.3)) };
}
const whereIs = x => x < 50 ? 'kit' : 'st';
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  if (t > T(71) + .45 && t < T(82) - .3) { const yx = lerp(HOME, SX - 5, lin(t, T(71), T(82))); cam.position.set(yx - 1.1, 1.3, 2.3); cam.lookAt(yx + .2, 1.0, 4.6); cam.fov = 50; cam.updateProjectionMatrix(); cp.moving = 0; }
  if (THUMB) { cam.position.set(HOME + .2, 1.2, 4.6 - 1.75); cam.lookAt(HOME, 1.12, 4.6); cam.fov = 44; cam.updateProjectionMatrix(); cp.moving = 0; }
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x), V_ = THUMB ? 1 : vision(t) ? 1 : 0;
  for (const [n, s] of Object.entries(SETS)) { s.g.visible = s.L.visible = n === where; }
  for (const c of Object.values(cast)) c.hide();
  dyn.armY.hide(); dyn.armH.hide(); dyn.armS.hide();
  for (const e of dyn.eyes) e.material.opacity = 0;
  for (const l of dyn.lights) l.visible = false;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  let look = { focus: 4, coc: 2.0, range: 1.4, sat: 1.12, lift: [.04, .04, .06], bloom: 1.0, vignette: .35, tint: [1.02, 1.0, .97] };
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1); c.draw({ lit: -1, ...p }); return c; };
  const focusOn = (x, y, z, coc = 2.4, range = .8) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const eyeGlow = (c, a, size = .3) => { if (a <= 0) return; [-1, 1].forEach((s, i) => { const p = c.toWorld(s * 52, 178, .03); dyn.eyes[i].position.copy(p); dyn.eyes[i].scale.setScalar(size * (1 + .15 * Math.sin(t * 20))); dyn.eyes[i].material.opacity = a; }); };

  // ================================================================ KITCHEN
  if (where === 'kit') {
    // the glass
    let u = -1, real = false;
    if (t < T(10)) u = .32 + t / 1.6; else if (t > T(14) - .05 && t < T(19)) u = (t - T(14)) / 1.25;
    else if (t >= T(19) && t < T(21) + .12) { u = lin(t, T(19), T(21) + .12) * .5; real = true; }
    else if (t >= T(21) + .12) { u = .5; real = true; }
    const gp = V(...GLASS);
    for (const s of dyn.shards) s.visible = false; dyn.splash.visible = false;
    if (u < 0) { dyn.glass.position.copy(gp); dyn.glass.rotation.set(0, 0, 0); dyn.glass.visible = true; }
    else if (!real) {
      const { tip, drop } = glassFall(Math.min(u, .7)), hit = u >= .7;
      dyn.glass.visible = !hit; dyn.glass.position.set(lerp(GLASS[0], FLOOR_HIT[0], drop), GLASS[1] - drop * drop * GLASS[1], GLASS[2]); dyn.glass.rotation.set(0, 0, tip);
      if (hit) { const dt = Math.min(1.2, (u - .7) * 1.6), R = rng(5);
        dyn.shards.forEach((s, i) => { const a = i / 12 * 6.283 + R(), v = 1.2 + R() * 1.4, vy = 1 + R() * 1.6; s.visible = true;
          s.position.set(FLOOR_HIT[0] + Math.cos(a) * v * dt, Math.max(.01, vy * dt - 4.9 * dt * dt), FLOOR_HIT[2] + Math.sin(a) * v * dt * .6); s.rotation.set(dt * 9 + i, dt * 7, i); });
        dyn.splash.visible = true; dyn.splash.position.set(FLOOR_HIT[0], .012, FLOOR_HIT[2]); dyn.splash.scale.setScalar(.3 + Math.min(1, dt * 3)); }
    } else {
      const k = S(u * 2), cat = V(...CATCH); dyn.glass.visible = true;
      dyn.glass.position.set(lerp(GLASS[0], cat.x, k), lerp(GLASS[1], cat.y, k) - (u < .5 ? Math.sin(k * 3.14) * .02 : 0), lerp(GLASS[2], cat.z, k)); dyn.glass.rotation.set(0, 0, k < 1 ? Math.sin(k * 3.14) * 1.0 : .15);
    }
    for (const m of dyn.glassM) { m.transparent = true; m.opacity = !real && u >= 0 ? .55 : m === dyn.glassM[0] ? .55 : 1; }
    // you, your sister, your mom
    const [x, z] = YK, g = gaze(cam, x, z, -.8, -.2);
    const catching = t > T(19) - .2 && t < T(26);
    const y = put('youS', x, -.32, z, { expr: t < T(19) ? 'surprised' : t < T(26) ? 'focused' : 'grin', look: catching ? -.6 : t < T(19) ? -.5 : g.look * .5, lookY: catching ? -.4 : -.2, blink: bl(2), back: false, noArmL: catching });
    if (catching) dyn.armY.set(-1, dyn.glass.position.clone().add(V(.03, .05, .02)), { sag: .04 });
    eyeGlow(y, V_ ? .55 : 0, .22);
    const [sx, sz] = SK, gs = gaze(cam, sx, sz, sx, 1);
    put('sisS', sx, -.18, sz, { expr: 'smile', look: gs.look * .4, lookY: -.4, blink: bl(7), back: false });
    const gm = gaze(cam, MOM[0], MOM[1], MOM[0], -2.5); put('mom', MOM[0], 0, MOM[1], { expr: 'neutral', look: gm.look, blink: bl(9), back: true });
    if (cam.position.distanceTo(dyn.glass.position) < 1.6) focusOn(dyn.glass.position.x, dyn.glass.position.y, dyn.glass.position.z, 2.4, .5); else focusOn(0, .9, -.4, 1.6, 2);
  }
  // ================================================================ STREET
  else {
    const tr = truckAt(t); dyn.truck.visible = tr.vis; dyn.truck.position.set(tr.x, 0, tr.z); dyn.truck.rotation.y = tr.yaw; dyn.wind.paint(tr.face, tr.face);
    if (tr.vis) dyn.lights.forEach((l, i) => { l.visible = true; const s = i ? 1 : -1; l.position.set(tr.x - .2 - Math.sin(tr.yaw) * s * .85, .85, tr.z + Math.cos(tr.yaw) * s * .85 + Math.sin(tr.yaw) * .2); });
    dyn.ball.visible = dyn.ball2.visible = dyn.coin.visible = false;
    if (t < T(46)) {
      // the friends: the coin, the ball, "lucky"
      const fx = SPOT - .7, yx = SPOT + .45;
      const gy = gaze(cam, yx, 4.6, fx, 4.6), gf = gaze(cam, fx, 4.6, yx, 4.6);
      const dodge = t > T(38) - .3 && t < T(39) + .8 ? Math.sin(lin(t, T(38) - .3, T(39) + .8) * 3.14) : 0;
      put('you', yx - dodge * .25, 0, 4.6, { expr: t > T(41) ? 'grin' : 'focused', look: gy.look, blink: bl(3), back: false, lean: -dodge * 18, bob: dodge * 30, armR: t > T(33) && t < T(37) ? [120, 40] : undefined });
      put('f1', fx, 0, 4.6, { expr: t > T(36) ? 'surprised' : 'neutral', look: gf.look, blink: bl(11), back: false, armL: t < T(37) ? [100, 50] : t > T(41) ? [60, 80] : undefined, armR: t > T(41) ? [60, 80] : undefined });
      put('f2', SPOT - 1.6, 0, 4.9, { expr: t > T(41) ? 'surprised' : 'neutral', look: .5, blink: bl(12), back: false, armR: t > T(41) ? [60, 80] : undefined, armL: t > T(41) ? [60, 80] : undefined });
      if (t > T(33) - .3 && t < T(37)) { const k = lin(t, T(33), T(36)); dyn.coin.visible = true; dyn.coin.position.set(fx + .2, 1.15 + Math.sin(k * 3.14) * .8, 4.62); dyn.coin.rotation.set(k * 40, 0, 0); }
      if (t > T(37) && t < T(41)) { const k = lin(t, T(38) - .2, T(39) + .5); dyn.ball2.visible = k > 0 && k < 1; dyn.ball2.position.set(lerp(SPOT + 3, SPOT - 3, k), 1.3 - k * .15, 4.5); }
      focusOn(SPOT, 1.1, 4.6, 2.2, 1.2);
    } else {
      // your sister
      let s = SIS0, sRun = 0, sLook = 0, sExpr = 'smile', ball = null;
      if (t > T(58) - .1 && t < T(71)) { const k = lin(t, T(60), T(66) + .3); s = [SX, lerp(SIS0[1], SISR[1], k)]; sRun = k > 0 && k < 1 ? 1 : 0; ball = [SX + .15, lerp(SIS0[1] - .6, 1.0, lin(t, T(59), T(65)))]; sExpr = t > T(68) ? 'surprised' : 'smile'; }
      else if (t >= T(71) && t < T(92)) { const k = lin(t, T(71), T(78)); s = [SX, lerp(SIS0[1], SISR[1] + .1, k)]; sRun = k < 1 ? 1 : 0; ball = [SX + .15, lerp(SIS0[1] - .6, 1.0, lin(t, T(71), T(77)))]; }
      else if (t >= T(92) && t < T(141)) { s = SISR; sExpr = 'surprised'; sLook = .8; ball = [SX + .2, 1.1]; }
      else if (t >= T(141)) { s = END.sis; sExpr = t > T(157) ? 'smile' : 'surprised'; }
      const gs = gaze(cam, s[0], s[1], s[0], -5);
      const sb = sRun ? Math.abs(Math.sin(t * 12)) * 26 : 0;
      const sis = put('sis', s[0], 0, s[1], { expr: sExpr, look: t >= T(92) && t < T(141) ? gaze(cam, s[0], s[1], SX + 10, 0).look : gs.look * .5, blink: bl(5), back: sRun && gs.back, bob: -sb, lean: sRun ? 8 : 0, noArmR: t > T(157) });
      if (ball) { dyn.ball.visible = true; dyn.ball.position.set(ball[0], .12, ball[1]); dyn.ball.rotation.x = t * 8; }
      // you
      let y = [HOME, 4.6], run = 0, wave = 0, yExpr = 'neutral', yLook = null, glowA = 0;
      if (t < T(71)) { yExpr = t > T(50) ? 'surprised' : 'neutral'; glowA = t > T(50) ? ramp(t, T(50), T(53)) * .7 : 0; }
      else if (t < T(82)) { y = [lerp(HOME, SX - 5, lin(t, T(71), T(82))), 4.6]; run = 1; yExpr = 'worried'; }
      else if (t < T(109)) { y = [SX - 5, 4.6]; yExpr = t > T(89) ? 'focused' : 'worried'; glowA = t > T(89) ? .5 + .5 * ramp(t, T(89), T(92)) : .3; }
      else if (t < T(141)) { const k = ramp(t, T(112), T(124)); y = [lerp(SX - 4.2, YOUROAD[0], k), lerp(4.6, YOUROAD[1], k)]; run = k > 0 && k < 1 ? 1 : 0; wave = t > T(122) ? 1 : 0; yExpr = 'surprised'; }
      else { y = END.you; yExpr = t > T(157) ? 'smile' : t > T(143) ? 'neutral' : 'surprised'; glowA = t > T(143) && t < T(147) + .3 ? .8 * (1 - lin(t, T(145), T(147) + .3)) * (Math.sin(t * 40) > -.3 ? 1 : .2) : 0; }
      const gy = gaze(cam, y[0], y[1], run ? y[0] + 1 : SX, run ? y[1] : 1.8);
      const yb = run ? Math.abs(Math.sin(t * (t < T(82) ? 9 : 12))) * 30 : 0;
      const wv = wave ? Math.sin(t * 13) : 0;
      const you = put('you', y[0], 0, y[1], { expr: yExpr, look: yLook ?? gy.look * .6, blink: glowA > .3 ? 0 : bl(4), back: false, bob: -yb, lean: run ? 10 : 0,
        armL: wave ? [160 + wv * 15, 20] : undefined, armR: wave ? [160 - wv * 15, 20] : undefined, noArmL: t > T(157) });
      eyeGlow(you, glowA * .8, t > T(89) && t < T(109) ? .2 : .15);
      if (t > T(157)) { const hp = V((y[0] + s[0]) / 2, .55, (y[1] + s[1]) / 2 - .05); dyn.armH.set(-1, hp, { sag: .03 }); dyn.armS.set(1, hp, { sag: .03 }); }
      if (t > T(46) && t < T(58) || t > T(82) && t < T(92) || t > T(143) && t < T(157)) focusOn(y[0], 1.1, y[1], 2.6, .5);
      else if (t > T(92) && t < T(106)) focusOn(tr.x, 1.7, tr.z, 1.6, 4);
      else focusOn(SX, 1, 2.5, 1.4, 6);
      look.bloom = 1.05; look.sat = 1.15;
    }
  }
  if (V_) { look.tint = [.72, 1.02, 1.4]; look.sat = .55; look.lift = [.02, .08, .14]; look.vignette = .55; look.bloom = 1.2; }
  if (t > T(108) - .05 && t < T(109)) { const k = lin(t, T(108) - .05, T(108) + .3); look.tint = [1.5, .5, .5]; look.flash = .25 * (1 - k); }
  if (t > T(157)) { look.tint = [1.08, 1.0, .9]; look.bloom = 1.15; }
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
  const txt = (text, x, y, size, col = '#ffffff', a = 1) => { g.save(); g.globalAlpha = a; g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); g.restore(); };
  // future vision: a cyan frame, scanlines, a label
  const V_ = vision(t);
  if (V_) {
    g.save(); g.strokeStyle = 'rgba(122,232,255,.85)'; g.lineWidth = 14 * s; g.strokeRect(22 * s, 22 * s, Wd - 44 * s, H - 44 * s);
    g.fillStyle = 'rgba(122,232,255,.06)'; for (let y = (t * 120) % 8; y < H; y += 8 * s) g.fillRect(0, y, Wd, 2 * s);
    g.restore();
    const far = t > T(92) - .05;
    if (t > T(10)) txt(far ? 'FUTURE  +60s' : 'FUTURE  +10s', Wd * .5, H * .165, 54, '#7ae8ff', .6 + .4 * Math.abs(Math.sin(t * 4)));
  }
  if (t < T(10) - .05) { const a = Math.min(1, t * 8 + .5, (T(10) - .05 - t) * 5);
    txt('WHAT IF YOU COULD SEE', Wd * .5, H * .16, 70, '#ffffff', a); txt('10 SECONDS AHEAD?', Wd * .5, H * .22, 84, '#7ae8ff', a); }
  if (t > T(41) + .25 && t < T(46) - .1) { const k = Math.min(1, (t - T(41) - .25) * 6); txt('"LUCKY"', Wd * .5, H * .3, 96 * (1.3 - .3 * k), '#ffe070', k); }
  for (const [i, n] of [[79, '9'], [80, '8'], [81, '7']]) if (t > T(i) && t < T(i) + .55) { const k = (t - T(i)) / .55; txt(n, Wd * .5, H * .34, 220 * (1.25 - .25 * Math.min(1, k * 4)), '#ff5a4a', 1 - Math.max(0, k - .6) * 2.5); }
  if (t > T(143) + .3 && t < T(157)) { const gl = Math.sin(t * 50) > .2 ? 1 : .35; txt('FUTURE  0s', Wd * .5, H * .165, 54, '#ff6a5a', Math.min(1, (t - T(143) - .3) * 4) * gl); }
  // the power counter (top right): +10s ... 0s
  { const gone = t > T(147), q = t > T(89) - .05 && t < T(109);
    g.save(); g.translate(Wd * .8, H * .06); g.fillStyle = gone ? 'rgba(120,20,30,.85)' : 'rgba(18,12,32,.75)'; g.beginPath(); g.roundRect(-150 * s, -46 * s, 300 * s, 92 * s, 22 * s); g.fill();
    g.font = `900 ${48 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = gone ? '#ffd0d0' : '#7ae8ff';
    g.fillText(gone ? '◷ 0s' : q ? '◷ +60s' : '◷ +10s', 0, 3 * s); g.restore(); }
  drawBadge(g, Wd, H, 'WHAT IF #9');
  drawCta(g, t, T(115), Wd, H, 'Follow for a new What If', { y: .27 });
  // the like ask: a big thumb and a click, then "WHO?"
  if (t > T(174)) {
    const k = Math.min(1, (t - T(174)) * 4), clicked = t > T(175) + .25, pop = clicked ? 1 + .25 * Math.max(0, 1 - (t - T(175) - .25) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .26); g.scale(pop * s, pop * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4);
    g.restore();
    if (!clicked) { const cx = Wd * .5 + (1 - S(lin(t, T(174), T(175) + .2))) * 220 * s + 120 * s, cy = H * .26 + 60 * s; g.save(); g.fillStyle = '#fff'; g.strokeStyle = '#120c20'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 70 * s); g.lineTo(cx + 18 * s, cy + 54 * s); g.lineTo(cx + 34 * s, cy + 84 * s); g.lineTo(cx + 46 * s, cy + 78 * s); g.lineTo(cx + 30 * s, cy + 48 * s); g.lineTo(cx + 52 * s, cy + 48 * s); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  }
  if (t > T(178)) { const k = Math.min(1, (t - T(178)) * 5); txt('WHO WOULD YOU SAVE? 👇', Wd * .5, H * .36, 58, '#ffe070', k); }
}
