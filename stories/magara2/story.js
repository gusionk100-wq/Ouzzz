// magara2 ("What if you woke up 40,000 years ago... and someone was already waiting for you?") — What If #7, Part 2 (~45 s).
// The camp at night is Part 1's world (imported from /stories/magara/story.js, x 0). New: the CAVE inside (x 100, a rock tunnel with
// a glowing light at its end), and the school hallway "1 WEEK AGO" (x 200, sepia: you give Mia the bracelet). The old woman is Mia.
// Only the set the camera is in is visible. No hard cuts: glides and whips. Words by index: T(i).
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt, flap } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow } from '/engine/src/fx.js';
import { drawBadge, drawCta, drawPoll, drawPart2 } from '/engine/src/engage.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade, tileTex } from '/engine/src/paint.js';
import { buildWorld, rockTex, LOOK as L1 } from '/stories/magara/story.js';
import { phone3D } from '/stories/magara/creatures.js';

export const NAME = 'magara2';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 45;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {};
let P = {}, C = {}, H = {};

export const LOOK = {
  you: L1.you, youSit: L1.youSit, woman: L1.woman,
  mia: { hat: 'long', hatBack: true, hairColor: '#8a4a2a', cloth: '#e86a9a', clothDark: '#a84a6a', collar: false, height: 1.45 },
  m0: L1.m0, m1: L1.m1, m2: L1.m2, m3: L1.m3, m4: L1.m4, m5: L1.m5, m6: L1.m6, m7: L1.m7, m8: L1.m8, m9: L1.m9,
};
const MEN = ['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'];
const NIGHT = [[-1.4, -6.4], [1.4, -6.5], [-2.4, -7.2], [2.4, -7.3], [-2.8, -8.6], [2.8, -8.5], [-2.3, -9.8], [2.3, -9.9], [-1.25, -10.6], [1.3, -10.7]];
const FIRE = [0, -8], SEAT = [0, -5.6], WOMAN = [.1, -10.9], ASK = [-.4, -9.45];
const CX = 100, PORT = [CX, 1.45, -14.2], CY = [CX - .5, -9.6], CM = [CX + .5, -9.7];
const SX = 200, SY = [SX - .45, .1], SM = [SX + .42, .05], POSTER = [SX + 1.25, 1.45, -1.43];

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 46, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 46, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
function cameraPath() {
  const k = [
    // hook: someone stands at the far side of the fire, back turned; she turns around
    K(0, [1.0, 1.5, -8.0], [.15, 1.3, -10.9], 50, { creep: .14 }),
    // you're stuck in the ice age: the camp, the cavemen bow around you
    W_(T(16), [3.6, 2.3, -2.2], [0, .9, -7.6], 56),
    K(T(27), [2.2, 1.6, -3.4], [0, .9, -6.6], 50, { dur: 1.6 }),
    // because of your phone (insert, 2 %), the woman far behind
    W_(T(28) + .1, [.4, 1.3, -4.5], [0, 1.25, -10.9], 40),
    // she holds up the same phone
    W_(T(32), [1.0, 1.45, -8.7], [.42, 1.38, -10.9], 46),
    // you ask her: a side two-shot
    W_(T(41), [1.35, 1.5, -12.6], [-.3, 1.2, -9.5], 46),
    // she doesn't answer (over your shoulder)
    W_(T(49), [-1.65, 1.55, -8.0], [.1, 1.3, -10.9], 44),
    // the lock screen: a photo of you (insert)
    W_(T(57), [.15, 1.5, -9.75], [.1, 1.48, -10.9], 40),
    // she says your name, "you're late"
    W_(T(69), [.4, 1.42, -8.95], [.1, 1.36, -10.9], 40),
    // fifty years: your face
    W_(T(79), [-.75, 1.3, -11.5], [-.4, 1.1, -9.45], 44),
    // the way back: the cave mouth
    W_(T(81), [1.6, 1.7, -6.8], [0, 2.0, -14], 50),
    // deep in the cave: the light
    W_(T(86), [CX + .1, 1.55, -.8], [CX, 1.45, -13], 46),
    K(T(96) - .1, [CX + .05, 1.5, -6.2], [CX, 1.45, -13.5], 44, { dur: 2.4 }),
    // it only takes one person: the two of you in front of it
    W_(T(97) + .05, [CX + .25, 1.35, -4.4], [CX, 1.25, -12], 48),
    // her bracelet (the camera aims at it in frame())
    W_(T(103), [CM[0] + .3, 1.3, -11.6], [CM[0], 1.15, CM[1]], 40),
    // 1 WEEK AGO: the school hallway, you give it to her
    W_(T(108), [SX + .05, 1.3, 2.35], [SX, 1.05, 0], 48),
    K(T(118) + .15, [SX + 1.25, 1.42, .1], [POSTER[0], POSTER[1], POSTER[2]], 42, { dur: 1.0 }),
    // it's her. Mia.
    W_(T(119), [CM[0] + .15, 1.38, -11.75], [CM[0], 1.3, CM[1]], 42),
    K(T(122) - .1, [CM[0] + .1, 1.36, -11.45], [CM[0], 1.32, CM[1]], 40, { dur: 1.4 }),
    // your battery: 1 % (insert, the light behind)
    W_(T(122), [CY[0] - .2, 1.45, -8.4], [CY[0] + .3, 1.25, -12], 44),
    // the choice
    W_(T(126), [CX + 1.7, 2.0, -5.4], [CX, 1.2, -11.5], 52),
    K(T(135) + .3, [CX + .45, 1.5, -7.3], [CX, 1.4, -13], 46, { dur: 2.6 }),
    W_(T(136) + .1, [CM[0] + .15, 1.38, -11.75], [CM[0], 1.3, CM[1]], 42),
    W_(T(140), [CX + 1.4, 2.1, -4.6], [CX, 1.0, -11], 54, { creep: .05 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- the new sets
const emis = (r, g, b) => new THREE.MeshBasicMaterial({ color: HDR(r, g, b) });
function handPrints() {
  const [c, g] = cv(512, 256); g.clearRect(0, 0, 512, 256); const R = rng(4);
  const hand = (x, y, s, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, 22 * s, 26 * s, 0, 0, 6.29); g.fill();
    for (let k = 0; k < 5; k++) { const a = -2.3 + k * .42; g.beginPath(); g.ellipse(x + Math.cos(a) * 38 * s, y + Math.sin(a) * 38 * s, 6 * s, 15 * s, a + Math.PI / 2, 0, 6.29); g.fill(); } };
  for (let k = 0; k < 9; k++) hand(40 + k * 52 + R() * 10, 70 + R() * 120, .8 + R() * .4, D(R() < .6 ? '#b84a2a' : '#e8d8b8', .8));
  g.strokeStyle = D('#b84a2a', .8); g.lineWidth = 6; g.beginPath(); g.moveTo(300, 200); g.quadraticCurveTo(340, 160, 400, 190); g.quadraticCurveTo(440, 150, 470, 200); g.stroke();
  return tx(c);
}
function buildCave(scene) {
  const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); C = { g, L };
  const rock = painted(rockTex([3, 2], { base: '#4a4250', seed: 21 })), rock2 = painted(rockTex([5, 1], { base: '#3a3442', seed: 22 }));
  plane(5, 18, rock2, CX, 0, -7, g, { rx: -Math.PI / 2 });
  box(.6, 3.6, 18, rock, CX - 2.3, 1.8, -7, g); box(.6, 3.6, 18, rock, CX + 2.3, 1.8, -7, g);
  box(5.2, .6, 18, rock, CX, 3.5, -7, g); box(5.2, 3.6, .6, rock, CX, 1.8, -15.2, g);
  for (let k = 0; k < 22; k++) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(.35 + (k % 4) * .18, 0), rock); const s = k % 2 ? 1 : -1;
    b.position.set(CX + s * (1.85 + (k % 3) * .12), (k % 5) * .62 + .2, -1 - k * .6); b.rotation.set(k, k * 1.3, 0); g.add(b); }
  for (let k = 0; k < 7; k++) { const st = new THREE.Mesh(new THREE.ConeGeometry(.12 + (k % 3) * .05, .5 + (k % 4) * .25, 6), rock); st.rotation.x = Math.PI; st.position.set(CX - 1.3 + (k * .43) % 2.6, 3.1 - (k % 4) * .1, -2.5 - k * 1.6); g.add(st); }
  const art = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshLambertMaterial({ map: handPrints(), transparent: true, alphaTest: .05 }));
  art.position.set(CX - 1.98, 1.6, -5.5); art.rotation.y = Math.PI / 2; g.add(art);
  const art2 = art.clone(); art2.position.set(CX + 1.98, 1.5, -8.5); art2.rotation.y = -Math.PI / 2; g.add(art2);
  // the light: an oval opening in the end wall, bright, a ring, glows
  C.disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), emis(1.0, 1.25, 1.5)); C.disc.scale.set(.85, 1.2, 1); C.disc.position.set(PORT[0], PORT[1], -14.88); g.add(C.disc);
  C.ring = new THREE.Mesh(new THREE.TorusGeometry(1, .05, 8, 48), emis(.7, 1.6, 2.4)); C.ring.scale.set(.88, 1.24, 1); C.ring.position.set(PORT[0], PORT[1], -14.85); g.add(C.ring);
  C.disc.layers.set(1); C.ring.layers.set(1);
  C.gl1 = glow(scene, [PORT[0], PORT[1], -14.5], '#8ad0ff', 2.6, .45); C.gl2 = glow(scene, [PORT[0], PORT[1], -14.4], '#ffffff', 1.2, .5);
  C.L = new THREE.PointLight('#bfe0ff', 9, 20, 1.1); C.L.position.set(PORT[0], PORT[1], -13.2); L.add(C.L);
  const key = pointKey('#a8c8ff', 4, [CX, 2.6, -11.5], { far: 20 }); L.add(key);
  L.add(new THREE.HemisphereLight('#5a6aa8', '#2a2030', .55));
  C.dust = new Smoke(scene, { color: '#cfeaff', maxPoints: 500, H: 1920, additive: true, near: 1.8 });
  C.dust.wisps.push({ n: 260, size: .035, alpha: .9, seed: 2, speed: .12, on: () => C.g.visible,
    path: (u, t, i) => { const a = (i * 12.9898) % 1, b = (i * 78.233) % 1; return [CX + (a - .5) * 3.6, .2 + b * 2.8 + Math.sin(t + i) * .05, -14.5 + u * 12]; } });
  shadows(g);
}
function lockerTex() {
  const [c, g] = cv(512, 512); g.fillStyle = D('#4a7ac8'); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) { const x = i * 128; g.strokeStyle = D('#2a4a8a'); g.lineWidth = 6; g.strokeRect(x + 3, 3, 122, 506);
    g.fillStyle = D('#2a4a8a'); for (let k = 0; k < 5; k++) g.fillRect(x + 30, 40 + k * 14, 66, 5); g.fillStyle = D('#c8c8d0'); g.fillRect(x + 100, 250, 10, 40); }
  return tx(c, [3, 1]);
}
function buildSchool(scene) {
  const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); H = { g, L };
  plane(9, 7, painted(tileTex({ a: '#c8c0b0', b: '#e8e2d4', ink: '#a8a090', rep: [9, 7] })), SX, 0, 0, g, { rx: -Math.PI / 2 });
  plane(9, 3.2, flat('#e8e0c8'), SX, 1.6, -1.75, g);
  box(6, 1.9, .5, painted(lockerTex()), SX, .95, -1.55, g);
  plane(9, 3.2, flat('#e0d8c0'), SX - 3.2, 1.6, 0, g, { ry: Math.PI / 2 }); plane(9, 3.2, flat('#e0d8c0'), SX + 3.2, 1.6, 0, g, { ry: -Math.PI / 2 });
  plane(9, 7, flat('#f0ece4'), SX, 3.2, 0, g, { rx: Math.PI / 2 });
  // posters: a school one and the MISSING one on a locker
  const [pc, pg] = cv(256, 340); pg.fillStyle = '#ffffff'; pg.fillRect(0, 0, 256, 340); pg.fillStyle = '#d82a2a'; pg.fillRect(0, 0, 256, 70);
  pg.fillStyle = '#ffffff'; pg.font = '900 50px Arial'; pg.textAlign = 'center'; pg.fillText('MISSING', 128, 52);
  pg.fillStyle = '#c8d8e8'; pg.fillRect(48, 86, 160, 170);
  const cx = 128, cy = 175, r = 42; pg.fillStyle = '#8a4a2a'; pg.beginPath(); pg.ellipse(cx, cy + 12, r * 1.08, r * 1.3, 0, 0, 6.29); pg.fill();
  pg.fillStyle = '#e86a9a'; pg.beginPath(); pg.ellipse(cx, cy + r * 1.7, r * 1.1, r * .7, 0, Math.PI, 0); pg.fill();
  pg.fillStyle = '#fbf6ee'; pg.beginPath(); pg.ellipse(cx, cy, r * .86, r, 0, 0, 6.29); pg.fill(); pg.fillStyle = '#2a1a2c';
  for (const s of [-1, 1]) { pg.beginPath(); pg.ellipse(cx + s * 13, cy + 3, 4, 6, 0, 0, 6.29); pg.fill(); }
  pg.fillStyle = '#1a1a2a'; pg.font = '900 40px Arial'; pg.fillText('MIA', 128, 296); pg.font = '700 20px Arial'; pg.fillText('HAVE YOU SEEN HER?', 128, 326);
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(.42, .56), new THREE.MeshBasicMaterial({ map: tx(pc), color: HDR(1, 1, 1) })); pm.position.set(...POSTER); pm.position.z += .27 - .25; g.add(pm);
  pm.position.set(POSTER[0], POSTER[1], -1.29);
  const [sc, sg] = cv(256, 180); sg.fillStyle = '#ffe070'; sg.fillRect(0, 0, 256, 180); sg.fillStyle = '#2a4a8a'; sg.font = '900 42px Arial'; sg.textAlign = 'center'; sg.fillText('SCIENCE', 128, 80); sg.fillText('FAIR', 128, 130);
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(.6, .42), new THREE.MeshBasicMaterial({ map: tx(sc) })); sp.position.set(SX - 1.6, 2.35, -1.74); g.add(sp);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), emis(1.4, 1.35, 1.2)); win.position.set(SX - 3.18, 1.9, -.4); win.rotation.y = Math.PI / 2; g.add(win);
  L.add(pointKey('#fff0d8', 6, [SX, 2.9, 1.2], { far: 12 })); L.add(new THREE.HemisphereLight('#fff4e0', '#a89878', .9));
  shadows(g);
}
function bracelet(scene) {
  const grp = new THREE.Group(); const cols = ['#e83a3a', '#3ac8d8', '#ffe070', '#e83a3a', '#3ac8d8', '#ffffff', '#e83a3a', '#3ac8d8', '#ffe070', '#3ac8d8'];
  cols.forEach((c, k) => { const a = k / cols.length * 6.283, b = new THREE.Mesh(new THREE.SphereGeometry(.013, 10, 8), new THREE.MeshBasicMaterial({ color: HDR(...new THREE.Color(c).toArray().map(v => v * 1.15)) }));
    b.position.set(Math.cos(a) * .042, Math.sin(a) * .042, 0); grp.add(b); });
  const heart = new THREE.Mesh(new THREE.SphereGeometry(.02, 10, 8), new THREE.MeshBasicMaterial({ color: HDR(1.3, .3, .4) })); heart.position.set(0, -.058, .006); heart.scale.set(1, .8, .6); grp.add(heart);
  grp.traverse(o => { o.layers.set(1); }); scene.add(grp); return grp;
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.5) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#0c1030');
  P = buildWorld(scene); buildCave(scene); buildSchool(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.phone = phone3D('#ff7a2a'); scene.add(dyn.phone);
  dyn.phone2 = phone3D('#ff7a2a'); scene.add(dyn.phone2);
  dyn.armSit = new Arm3D(scene, cast.youSit); dyn.armYou = new Arm3D(scene, cast.you); dyn.armW = new Arm3D(scene, cast.woman); dyn.armM = new Arm3D(scene, cast.mia);
  dyn.brW = bracelet(scene); dyn.brM = bracelet(scene); dyn.brY = bracelet(scene);
  dyn.glint = glow(scene, [0, 0, 0], '#ffffff', .6, 0); dyn.eyeGl = glow(scene, [0, 0, 0], '#bfe8ff', .3, 0);
  dyn.snow = new Smoke(scene, { color: '#f4f8ff', maxPoints: 1200, H: ctx.H });
  for (let k = 0; k < 4; k++) dyn.snow.wisps.push({ n: 90, size: .045, alpha: .95, seed: k * 3 + 1, speed: .07, on: () => P.g.visible,
    path: (u, t, i) => { const a = (i * 12.9898 + k * 7.1) % 1, b = (i * 78.233 + k * 3.7) % 1; return [(a - .5) * 12 + u + Math.sin(t * .8 + i) * .12, 6 * (1 - u), -7 + (b - .5) * 12]; } });
  dyn.embers = new Smoke(scene, { color: '#ffb060', maxPoints: 300, H: ctx.H, additive: true });
  dyn.embers.wisps.push({ n: 140, size: .05, alpha: .95, seed: 3, speed: .3, on: () => P.g.visible, path: (u, t, i) => [FIRE[0] + Math.sin(u * 5 + i) * .3 + ((i * 37) % 7 - 3) * .06, .6 + u * 4, FIRE[1] + ((i * 13) % 5 - 2) * .08] });
  dyn.cam = cameraPath();
  dyn.cam.kick(T(74), .2); dyn.cam.kick(T(96), .3); dyn.cam.kick(T(121), .25);

  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['night', -1], ['camp', 16], ['woman', 32], ['woman', 49], ['light', 86], ['school', 108], ['mia', 119], ['choice', 126]]) cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'wind', { dur: T(86) }); cue(0, 'fire', { dur: T(86), g: .5 }); cue(T(10), 'sting', { g: .6 }); cue(T(10) + .1, 'snow', { dur: .8, g: .7 });
  cue(T(22), 'crowd', { dur: 1.4, g: .5, cheer: 1 }); cue(T(28) + .1, 'beep', { g: .6 }); cue(T(36), 'glint');
  cue(T(42), 'snow', { dur: 1.3, g: .9 }); cue(T(49), 'heart', { dur: 3 }); cue(T(54), 'click'); cue(T(57), 'shimmer');
  cue(T(64), 'sting', { g: .7 }); cue(T(74), 'drone', { dur: 3.5 }); cue(T(79), 'heart', { dur: 1.8 });
  cue(T(86) - .2, 'cave', { dur: T(108) - T(86) }); cue(T(86), 'hum', { dur: T(108) - T(86) }); cue(T(96), 'choirhit');
  cue(T(103), 'glint'); cue(T(108), 'chalk', { dur: 1.5, g: .4 }); cue(T(115), 'sting', { g: .6 });
  cue(T(119), 'hum', { dur: DUR - T(119) }); cue(T(121), 'choirhit'); cue(T(122), 'beep'); cue(T(124), 'beep', { g: .7 });
  cue(T(126), 'heart', { dur: 4 }); cue(T(131), 'click'); cue(T(136), 'click'); cue(T(144), 'sting', { g: .5 });
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = y > -.05; }
function gaze(cam, x, z, tx_, tz) {
  const vx = tx_ - x, vz = tz - z, cx = cam.position.x - x, cz = cam.position.z - z, n = Math.hypot(vx, vz) || 1, m = Math.hypot(cx, cz) || 1;
  const dot = (vx * cx + vz * cz) / n / m, ry = Math.atan2(cx, cz), side = (vx * Math.cos(ry) - vz * Math.sin(ry)) / n;
  return { back: dot < -.25, look: Math.max(-1, Math.min(1, side * 1.3)) };
}
function kneel(n, on) { const c = cast[n]; const b = on ? 'sit' : undefined; if (c.look.body !== b) { c.look.body = b; c.key = null; } }
function insert(ph, cam, d = .42, dx = .02, dy = -.03, tilt = 0) {
  const f = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  cam.getWorldDirection(f);
  ph.position.copy(cam.position).addScaledVector(f, d).addScaledVector(rt, dx).addScaledVector(up, dy);
  ph.quaternion.copy(cam.quaternion); ph.rotateZ(tilt); ph.visible = true;
  return ph.position.clone().addScaledVector(up, -.1);
}
// a raised wrist (the bracelet shown to the camera): hand position in front of the shoulder, toward the camera
function wristUp(c, cam, k, side = 1) {
  const s = c.shoulder(side), toCam = cam.position.clone().sub(s).setY(0).normalize();
  return s.clone().add(V(0, lerp(-.42, .02, k), 0)).addScaledVector(toCam, lerp(.05, .32, k)).add(new THREE.Vector3(side * .1, 0, 0).applyAxisAngle(V(0, 1, 0), c.mesh.rotation.y));
}
function wearBracelet(br, arm, hand, shoulder, cam) {
  br.visible = true; br.position.copy(hand.clone().lerp(shoulder, .13)); br.lookAt(cam.position);
}

export function frame(t, ctx) {
  const { cam, env } = ctx;
  const cp = dyn.cam.apply(cam, t);
  if (THUMB) { cam.position.set(.3, 1.42, -8.85); cam.lookAt(.27, 1.22, -10.9); cam.fov = 48; cam.updateProjectionMatrix(); cp.moving = 0; }
  cam.updateMatrixWorld();
  const where = cam.position.x < 50 ? 'camp' : cam.position.x < 150 ? 'cave' : 'school';
  P.g.visible = where === 'camp'; for (const l of P.lights) l.visible = where === 'camp';
  P.fireGl.visible = P.camp.visible = where === 'camp';
  C.g.visible = C.L.visible = where === 'cave'; C.gl1.visible = C.gl2.visible = where === 'cave';
  H.g.visible = H.L.visible = where === 'school';
  for (const c of Object.values(cast)) c.hide();
  for (const a of [dyn.armSit, dyn.armYou, dyn.armW, dyn.armM]) a.hide();
  dyn.phone.visible = dyn.phone2.visible = false; dyn.brW.visible = dyn.brM.visible = dyn.brY.visible = false;
  dyn.glint.material.opacity = 0; dyn.eyeGl.material.opacity = 0;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  let look = { focus: 4, coc: 2.2, range: 1.4, sat: 1.1, lift: [.05, .05, .1], bloom: 1.1, vignette: .42, tint: [1, 1, 1] };
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1, o.pitch || 0);
    c.draw({ lit: o.lit ?? -1, shade: o.shade, rim: o.rim, ...p }); if (o.key) c.castFrom(o.key); return c; };
  const focusOn = (x, y, z, coc = 2.6, range = .8) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const talk = (a, b) => t > T(a) - .05 && t < TE(b) + .05 ? flap(env, t) * .8 : 0;
  const pct = t > T(124) ? 1 : 2;

  // ================================================================ THE CAMP (night)
  if (where === 'camp') {
    for (const [i, f] of P.flames.entries()) f.scale.set(1.3, 1.3 * (1 + .2 * Math.sin(t * 15 + i * 2) + .1 * Math.sin(t * 31 + i)), 1.3);
    P.fireL.intensity = 7 * (1 + .12 * Math.sin(t * 13) + .07 * Math.sin(t * 29)); P.fireGl.material.opacity = .42 + .06 * Math.sin(t * 11);
    for (const f of P.flames) f.visible = cam.position.z > -10.5; P.fireGl.visible = cam.position.z > -10.5;
    P.camp.material.opacity = 0; P.seat.visible = P.fur.visible = true; P.hemi.intensity = .6; P.moon.intensity = .9; P.flash.intensity = 0; P.pocketL.intensity = 0;
    const OF = { key: P.fireL.position, lit: 1, shade: '#e8c8b8', rim: { color: '#ffa050', a: .45 } };
    // ---- you: on the seat, then standing in front of her
    const asking = t > T(41) - .3;
    if (!asking) {
      const [x, z] = SEAT, g = gaze(cam, x, z, 0, -10), ins = t > T(28) - .15 && t < T(32) - .2;
      put('youSit', x, .34, z, { expr: t < T(32) ? 'smug' : 'surprised', look: g.look, blink: bl(6), back: g.back, noArmR: ins }, { ...OF, lit: g.back ? 1 : -1, tint: [1, .95, .9] });
      if (ins) { const hp = insert(dyn.phone, cam, .42, -.04, -.03, .05); dyn.phone.mode('bat2', (t * 2.5) % 1); dyn.armSit.set(1, hp, { sag: .05 }); }
    } else {
      const k = ramp(t, T(41) - .3, T(43)), x = lerp(-.9, ASK[0], k), z = lerp(-8.6, ASK[1], k), g = gaze(cam, x, z, WOMAN[0], WOMAN[1]);
      const shock = t > T(63) ? 'surprised' : t > T(57) ? 'worried' : 'focused';
      put('you', x, 0, z, { expr: shock, look: g.look, blink: bl(7), back: g.back, mouth: talk(41, 48) * .7, sweat: t > T(76) && !g.back ? .7 : 0 }, { ...OF, lit: g.back ? 1 : -1, tint: [1, .95, .9] });
    }
    // ---- the men, kneeling around the fire
    MEN.forEach((n, i) => {
      if (t > T(28) && Math.hypot(cam.position.x - NIGHT[i][0], cam.position.z - NIGHT[i][1]) < 2.05) return;
      const [x, z] = NIGHT[i], tgt = asking ? ASK : SEAT, g = gaze(cam, x, z, tgt[0], tgt[1]);
      kneel(n, true);
      put(n, x, -.05, z, { expr: t > T(41) && i % 3 === 0 ? 'surprised' : 'smile', look: g.look, blink: bl(10 + i), back: g.back, armR: [30, 20], lookY: -.1 }, { ...OF, lit: g.back ? 1 : -1, tint: [1, .94, .9], pitch: g.back ? -.1 : .1 });
    });
    // ---- the old woman (Mia)
    {
      const [x, z] = WOMAN, turned = t > T(10) + .1, g = gaze(cam, x, z, asking ? ASK[0] : SEAT[0], asking ? ASK[1] : SEAT[1]);
      const holdPh = t > T(32) - .1 && t < T(69) - .2, lift = ramp(t, T(32) - .1, T(35) + .2), on = t > T(54) - .1;
      const insertHer = !THUMB && t > T(57) - .25 && t < T(69) - .2;
      const p = { expr: t > T(74) - .1 ? 'smile' : turned ? 'stare' : 'neutral', look: turned ? g.look : 0, blink: bl(30, T(49), T(69)), back: !turned || g.back, lid: .4,
        noArmR: holdPh, mouth: talk(74, 80), armR: t > T(81) && t < T(86) ? [150, 20] : undefined };
      const w = put('woman', x, 0, z, p, { ...OF, lit: g.back ? 1 : -1, tint: [1, .94, .9] });
      if (!turned) { /* back turned in the hook */ }
      if (turned && t < T(16)) { const e = w.toWorld(0, 150, .05); dyn.eyeGl.position.copy(e); dyn.eyeGl.material.opacity = .5 * (1 - lin(t, T(10) + .3, T(14))); dyn.eyeGl.scale.setScalar(.45); }
      if (holdPh) {
        let hp;
        if (insertHer) { const d = lerp(.5, .38, ramp(t, T(63) - .1, T(65))); hp = insert(dyn.phone2, cam, d, .0, -.01, -.06); }
        else { const s = w.shoulder(1); hp = s.clone().lerp(V(x + .38, 1.45, z + .35), .2 + .8 * lift); hp.y = lerp(s.y - .35, 1.52, lift); const ph = dyn.phone2; ph.visible = true; ph.position.copy(hp); ph.lookAt(cam.position); }
        dyn.phone2.mode(on ? 'photo' : 'off', 0, on ? lerp(.3, 1.2, ramp(t, T(54) - .1, T(55))) : 1);
        dyn.armW.set(1, hp.clone().add(V(0, -.06, 0)), { sag: .05 });
        if (t > T(54) - .1 && t < T(56)) { const gk = Math.max(0, Math.sin((t - T(54)) * 3)); dyn.glint.position.copy(hp).add(V(.03, .06, .05)); dyn.glint.material.opacity = gk; dyn.glint.scale.setScalar(.25 + .35 * gk); }
      }
    }
    if (t < T(16)) focusOn(.1, 1.35, -10.9, 1.8, 1.5);
    else if (t < T(28)) focusOn(0, .9, -6.5, 1.4, 4);
    else if (t < T(32)) focusOn(cam.position.x, cam.position.y - .03, cam.position.z - .42, 3, .15);
    else if (t > T(57) - .2 && t < T(69)) focusOn(cam.position.x, cam.position.y, cam.position.z - .35, 3, .12);
    else if (t > T(79) - .2 && t < T(81)) focusOn(ASK[0], 1.1, ASK[1], 2.4, .6);
    else if (t > T(81) - .2) focusOn(0, 1.6, -12, 1.6, 6);
    else focusOn(.1, 1.35, -10.9, 2.2, 1.2);
    look.tint = [1.0, .94, 1.02];
  }
  // ================================================================ THE CAVE: the light
  else if (where === 'cave') {
    const pulse = 1 + .08 * Math.sin(t * 5) + (t > T(96) && t < T(96) + .8 ? .5 * (1 - lin(t, T(96), T(96) + .8)) : 0);
    C.disc.material.color.setRGB(1.0 * pulse, 1.25 * pulse, 1.5 * pulse); C.ring.rotation.z = t * .5; C.L.intensity = 6 * pulse;
    C.gl1.material.opacity = .4 * pulse; C.gl1.scale.setScalar(2.6 * pulse); C.gl2.material.opacity = .45;
    const two = t > T(97) - .3, OF = { key: C.L.position, lit: 1, shade: '#c8d8f0', rim: { color: '#bfe8ff', a: .7 } };
    if (two) {
      // you and Mia, the light behind / in front
      const gy = gaze(cam, CY[0], CY[1], PORT[0], PORT[2]), gm = gaze(cam, CM[0], CM[1], t > T(119) ? CY[0] : PORT[0], t > T(119) ? CY[1] : PORT[2]);
      const ins = t > T(122) - .25 && t < T(126) - .2;
      put('you', CY[0], 0, CY[1], { expr: t > T(126) ? 'worried' : t > T(119) ? 'surprised' : 'focused', look: gy.look, blink: bl(7), back: gy.back, noArmR: ins }, { ...OF, lit: gy.back ? 1 : -1, tint: [.95, 1, 1.08] });
      if (ins) { const hp = insert(dyn.phone, cam, .42, -.03, -.03, .05); dyn.phone.mode(t > T(124) ? 'bat1' : 'bat2', (t * 2.5) % 1); dyn.armYou.set(1, hp, { sag: .05 }); }
      const bk = ramp(t, T(103) - .3, T(104) + .2) * (t < T(108) ? 1 : 0);
      const w = put('woman', CM[0], 0, CM[1], { expr: t > T(119) ? 'smile' : 'neutral', look: gm.look, blink: bl(31), back: gm.back, lid: .4, noArmR: bk > 0 }, { ...OF, lit: gm.back ? 1 : -1, tint: [.95, 1, 1.08] });
      if (bk > 0) { const hp = wristUp(w, cam, bk, 1), s = w.shoulder(1); dyn.armW.set(1, hp, { sag: .04 }); wearBracelet(dyn.brW, dyn.armW, hp, s, cam); }
      else if (!gm.back) { const hp = w.toWorld(128, 640, .03), s = w.shoulder(1); /* the bracelet on the drawn hand */ }
      if (t > T(103) - .1 && t < T(108)) { const b = dyn.brW.position; cam.lookAt(b.x, b.y + .02, b.z); cam.updateMatrixWorld(); focusOn(b.x, b.y, b.z, 3, .12); }
      else if (t > T(119) - .2 && t < T(126) && !ins) focusOn(CM[0], 1.3, CM[1], 2.4, .5);
      else if (ins) focusOn(cam.position.x, cam.position.y, cam.position.z - .42, 3, .15);
      else focusOn(CX, 1.2, -9.6, 1.6, 2);
      if (t > T(119) && t < T(126)) { const e = w.toWorld(-60, 170, .05); dyn.glint.position.copy(e); dyn.glint.material.opacity = .55 * Math.max(0, Math.sin((t - T(120)) * 1.5)); dyn.glint.scale.setScalar(.12); }
    } else focusOn(CX, 1.45, -13, 1.6, 4);
    look.tint = [.9, .98, 1.12]; look.bloom = .9;
  }
  // ================================================================ 1 WEEK AGO: the school hallway (sepia)
  else {
    const gone = t > T(115) + .35;
    const gy = gaze(cam, SY[0], SY[1], SM[0], SM[1]), gm = gaze(cam, SM[0], SM[1], SY[0], SY[1]);
    put('you', SY[0], 0, SY[1], { expr: 'laugh', look: gy.look, blink: bl(8), back: gy.back });
    if (!gone) {
      const k = ramp(t, T(110), T(112));
      const m = put('mia', SM[0], 0, SM[1], { expr: k > .5 ? 'laugh' : 'smile', look: gm.look, blink: bl(9), back: gm.back, noArmR: true });
      const hp = wristUp(m, cam, .4 + .6 * k, -1); dyn.armM.set(-1, hp, { sag: .04 }); wearBracelet(dyn.brM, dyn.armM, hp, m.shoulder(-1), cam);
    }
    focusOn(SX, 1.1, 0, 1.8, 1.5);
    if (t > T(117)) focusOn(...POSTER, 2.2, .4);
    look.tint = [1.16, 1.0, .78]; look.sat = .45; look.lift = [.1, .08, .04]; look.vignette = .6;
  }

  dyn.snow.update(t); dyn.embers.update(t); C.dust.update(t);
  if (t > T(96) && t < T(96) + .3) look.flash = .3 * (1 - lin(t, T(96), T(96) + .3));
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H: Hh } = ctx, s = Math.min(Wd, Hh) / 1080;
  if (NOCAP) return;
  const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
  const txt = (text, x, y, size, col = '#ffffff', a = 1) => { g.save(); g.globalAlpha = a; g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); g.restore(); };
  if (t < T(16) - .05) { const a = Math.min(1, t * 6 + .4, (T(16) - .05 - t) * 5);
    txt('WHAT IF YOU WOKE UP', Wd * .5, Hh * .17, 80, '#ffffff', a); txt('40,000 YEARS AGO?', Wd * .5, Hh * .235, 104, '#7ad8ff', a);
    // Part 1's choice, quietly
    g.save(); g.globalAlpha = a; g.font = `900 ${38 * s}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    const tw = g.measureText('PART 2 · ASK HER ✓').width; const x0 = Wd / 2 - (tw + 40 * s) / 2, y0 = Hh * .295; g.fillStyle = 'rgba(18,12,32,.7)'; g.beginPath(); g.roundRect(x0, y0 - 30 * s, tw + 40 * s, 60 * s, 18 * s); g.fill();
    g.fillStyle = '#ffffff'; g.fillText('PART 2 · ASK HER ', x0 + 20 * s, y0); g.fillStyle = '#5ae08a'; g.fillText('✓', x0 + 20 * s + g.measureText('PART 2 · ASK HER ').width, y0); g.restore(); }
  if (t > T(96) && t < T(97) + .2) txt('TONIGHT', Wd * .5, Hh * .3, 110, '#bfe8ff', Math.min(1, (t - T(96)) * 6, (T(97) + .2 - t) * 6));
  if (t > T(108) + .15 && t < T(119) - .1) txt('1 WEEK AGO', Wd * .5, Hh * .17, 84, '#ffe0a0', Math.min(1, (t - T(108) - .15) * 4, (T(119) - .1 - t) * 6));
  if (t > T(121) && t < T(122) + .3) { const k = Math.min(1, (t - T(121)) * 5), sc = 1 + .5 * Math.max(0, 1 - (t - T(121)) * 5);
    g.save(); g.translate(Wd * .5, Hh * .3); g.scale(sc, sc); txt('MIA', 0, 0, 150, '#ff8ab8', k * Math.min(1, (T(122) + .3 - t) * 5)); g.restore(); }
  // the battery (2 % -> 1 %)
  if (t > T(16)) {
    const pct = t > T(124) ? 1 : 2, a = Math.min(1, (t - T(16)) * 5), pulse = .75 + .25 * Math.sin(t * 6);
    const pop = 1 + (t > T(124) ? .35 * Math.max(0, 1 - (t - T(124)) * 4) : 0);
    g.save(); g.globalAlpha = a; g.translate(Wd * .8, Hh * .06); g.scale(pop, pop);
    const bw = 120 * s, bh = 54 * s;
    g.fillStyle = 'rgba(18,12,32,.75)'; g.beginPath(); g.roundRect(-bw * .75, -bh * .9, bw * 1.95, bh * 1.8, 18 * s); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 6 * s; g.beginPath(); g.roundRect(-bw * .6, -bh / 2, bw, bh, 9 * s); g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(bw * .42, -bh * .2, 8 * s, bh * .4);
    g.fillStyle = `rgba(255,${40 + 30 * pulse},${40 + 30 * pulse},1)`; g.fillRect(-bw * .52, -bh * .34, bw * (pct > 1 ? .09 : .05), bh * .68);
    g.font = `900 ${46 * s}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ff5a5a'; g.fillText(pct + '%', bw * .62, 2 * s);
    g.restore();
  }
  drawBadge(g, Wd, Hh, 'WHAT IF #7 · PART 2');
  drawCta(g, t, T(97) + .2, Wd, Hh, 'Follow, you decide the final part', { y: .27 });
  const hiA = t > T(131) && t < T(136) ? 1 : t > T(141) && t < TE(141) + .2 ? 1 : 0, hiB = t > T(136) && t < T(140) ? 1 : t > T(143) && t < TE(143) + .2 ? 1 : 0;
  drawPoll(g, t, T(126) + .2, T(144) - .05, Wd, Hh, 'What do you do?', { a: 'GO HOME', b: 'SEND MIA', icons: ['swirl', 'door'], colors: ['#2a9ad8', '#e85a9a'], hi: [hiA, hiB], arrow: t > T(140), y: .2 });
  drawPart2(g, t, T(144), Wd, Hh, { text: 'FINAL PART = YOUR CHOICE', sub: 'FOLLOW', y: .19 });
}
