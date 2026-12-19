// ucus ("What if making a fist made you fly?") — What If #13, a standalone vertical Short (~45 s; the viewers' vote A from #12) that
// ends inside the story and closes with the next vote (A breathe underwater / B talk to animals). Two sets: DAY (x 0, a bus stop under a
// row of trees: you clench your fist, BOOM, above the trees; open it and you drop) and FIRE (x 200, night: a seven-storey block on fire,
// a girl on the sixth-floor balcony, the fire truck's ladder stops at the fourth; you fly up, she jumps and slips, you catch her with both
// hands, so no fist, and you both fall; you grab her hoodie, squeeze, and stop an inch above the street).
// Flying = the right hand is a fist (Toon `fistR`, glowing); the camera follows the flights. Words by index T(i). No hard cuts.
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow } from '/engine/src/fx.js';
import { drawBadge, drawCta, drawPoll } from '/engine/src/engage.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, skyDome } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'ucus';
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
const cast = {}, dyn = {}, SETS = {};

export const LOOK = {
  you: { hat: 'hair', hairColor: '#4a2a1a', cloth: '#e04a3a', clothDark: '#a8302a', pocket: true, boots: '#f2f2f2', height: 1.5 },
  girl: { hat: 'hood', hatBack: true, hatColor: '#f07ab0', cloth: '#f07ab0', clothDark: '#c04a84', boots: '#f2f2f2', height: 1.1 },
  woman: { hat: 'long', hatBack: true, hairColor: '#c8702a', cloth: '#2aa8a0', clothDark: '#1a7872', height: 1.7 },
  old: { hat: 'fedora', hairColor: '#d8d0c0', cloth: '#5a6a8a', clothDark: '#3a4a64', glasses: true, height: 1.72 },
  mom: { hat: 'long', hatBack: true, hairColor: '#3a2418', cloth: '#8a5ad8', clothDark: '#5e3aa0', height: 1.72 },
  man: { hat: 'hair', hairColor: '#2a1a14', cloth: '#3aa070', clothDark: '#267050', height: 1.8 },
  kid: { hat: 'hair', hairColor: '#d8a040', cloth: '#3a7ad8', clothDark: '#24509a', height: 1.2 },
  fire1: { hat: 'police', cloth: '#d8a030', clothDark: '#a87818', boots: '#1a1a1a', height: 1.86 },
  fire2: { hat: 'police', cloth: '#d8a030', clothDark: '#a87818', boots: '#1a1a1a', height: 1.8 },
};
const AX = 0, DX = 200;
// day: the bus stop
const YD = [AX + .15, .1], WOM = [AX - 1.0, -.35], OLD = [AX + 1.15, -.55];
// night: the block's front at z FZ, the balcony on the sixth floor
const FZ = -8, BAL = [DX + 1.5, 15, -7.45], YN = [DX + 1.2, 2.6], LAND = [DX + 1.45, -3.0];
const MOM = [DX - .1, 2.2], MAN = [DX + 2.6, 2.4], KID = [DX + 2.0, 2.0], F1 = [DX - 2.2, -2.6], F2 = [DX - 1.2, -1.9];

// ---------------------------------------------------------------- the timeline
// where you are and whether your fist is closed
function youPath(t) {
  // day: a little lift at the hook, BOOM above the trees, the hand opens, the drop, the thud
  if (t < T(30)) {
    // the hook: BOOM at .35, a rocket up over the trees, a full lap around the bus stop above the roofs, a second BOOM higher still
    const L0 = .35, L1 = 1.0, C1 = T(17) - .05, B1 = T(17) + .55, H0 = 7.6, H1 = 13;
    let x = YD[0], y = 0, z = YD[1], lean = 0;
    if (t > L0) { const k = S(lin(t, L0, L1)); y = H0 * k; z = lerp(YD[1], 2.6, k); }
    if (t > L1) { const u = lin(t, L1, C1), a = S(u) * Math.PI * 2; x = YD[0] + 3.3 * Math.sin(a); z = -.7 + 3.3 * Math.cos(a); y = H0 + 2.2 * Math.sin(a * 2); lean = -26 * Math.cos(a) * Math.sin(Math.PI * u); }
    if (t > C1) { x = YD[0]; z = 2.6; y = lerp(H0, H1, S(lin(t, C1, B1))) + (t > B1 ? Math.sin((t - B1) * 3) * .08 : 0); lean = 0; }
    const d0 = T(26) - .45, d1 = d0 + .75;
    if (t > d0) y = Math.max(0, H1 * (1 - lin(t, d0, d1) ** 2));
    const fist = t > .2 && t < T(22) + .25;
    return { x, y, z, fist, lean, land: t > d1 ? t - d1 : -1, fall: t > d0 && t < d1 };
  }
  // night: in the crowd; fist; shoot up to the balcony; she slips; dive; catch; fall; grab; squeeze; stop
  const up0 = T(60) - .05, up1 = T(64) + .2, top = [BAL[0] - .8, 14.55, BAL[2] + 1.35];
  if (t < up0) return { x: YN[0], y: 0, z: YN[1], fist: t > T(58) - .1 };
  if (t < T(71)) { const k = S(lin(t, up0, up1)); return { x: lerp(YN[0], top[0], k), y: lerp(0, top[1], k) + (k >= 1 ? Math.sin(t * 4) * .05 : 0), z: lerp(YN[1], top[2], k), fist: true, fly: k < 1 }; }
  const c0 = T(71), c1 = T(72) + .45;                       // the dive to her
  const yc = 12.6;
  if (t < c1) { const k = S(lin(t, c0, c1)); return { x: top[0] + .1 * k, y: lerp(top[1], yc, k), z: top[2] + .3 * k, fist: t < c0 + .15, dive: true }; }
  // falling: fast, then slow-motion through the question, then fast again; the squeeze brakes it
  const zf = top[2] + .3, F = [[c1, yc], [T(83), 7.2], [T(93), 5.2], [T(98) + .1, 2.0]];
  let y = yc;
  for (let i = 0; i < F.length - 1; i++) if (t >= F[i][0]) y = lerp(F[i][1], F[i + 1][1], i === 1 ? lin(t, F[i][0], F[i + 1][0]) : lin(t, F[i][0], F[i + 1][0]) ** 1.4);
  const b0 = T(98) + .1, b1 = T(99) + .05;
  if (t > b0) y = lerp(2.0, .12, 1 - (1 - lin(t, b0, b1)) ** 2.2);
  if (t > b1) y = (.12 + Math.sin((t - b1) * 3) * .03) * (1 - ramp(t, T(104), T(105) + .2));
  const kz = S(lin(t, c1, b1));
  return { x: lerp(top[0] + .1, LAND[0], kz), y, z: lerp(zf, LAND[1], kz), fist: t > T(98) - .05, falling: t > c1 && t < b0, held: true, grab: t > T(94) - .1 };
}

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 46, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 46, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
function cameraPath() {
  const k = [
    // the bus stop: you, the woman, the old man; you lift off
    K(0, [AX + .45, 1.45, 4.3], [AX + .1, 1.1, 0], 52, { creep: .04 }),
    K(1.4, [AX + 1.7, 9.0, 5.0], [AX + .15, 8.0, 1.2], 56, { dur: 1.0 }),
    // the drop: down to the street
    W_(T(26) - .1, [AX + .6, 1.4, 4.4], [AX + .1, .8, 0], 54, { creep: .05 }),
    // night: the block on fire, from the crowd
    W_(T(30) + .3, [DX + .8, 1.4, 8.5], [DX + .5, 7.5, FZ], 60, { creep: .05 }),
    // the girl on the balcony
    K(T(40) + .3, [DX + 1.6, 15.4, -3.9], [BAL[0], 15.6, BAL[2]], 46, { dur: 1.1, creep: .05 }),
    // the ladder stops at the fourth floor
    W_(T(48), [DX + .6, 9.0, -.5], [DX - 2.2, 12.2, FZ], 58, { creep: .05 }),
    // you in the crowd: the fist
    W_(T(54), [YN[0] + .35, 1.4, YN[1] + 2.6], [YN[0], 1.15, YN[1]], 48, { creep: .06 }),
    // the flight up and the balcony (the follow camera takes over in frame())
    K(T(64) + .4, [DX + 2.2, 15.2, -2.9], [BAL[0] - .45, 14.9, -6.6], 56, { dur: .8 }),
    // after the stop: the street goes silent
    W_(T(105), [DX + 2.3, 1.5, -5.4], [DX + 1.1, 1.1, 1.0], 56, { creep: .04 }),
    // she looks up at you
    W_(T(110), [LAND[0] + .5, 1.05, LAND[1] + 2.45], [LAND[0] + .3, .95, LAND[1]], 48, { creep: .08 }),
    K(DUR, [LAND[0] + .5, 1.5, LAND[1] + 3.4], [LAND[0] + .3, 1.0, LAND[1]], 54, { dur: DUR - T(119) - .4 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}
// follow windows: the camera rides beside you while you fly or fall: [t0, t1, offset, look-offset, fov]
let FOLLOW = [];

// ---------------------------------------------------------------- textures and props
const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
function grassTex() { const [c, g] = cv(256, 256); g.fillStyle = D('#6ab850'); g.fillRect(0, 0, 256, 256); const R = rng(3);
  for (let k = 0; k < 1400; k++) { g.fillStyle = D(R() < .5 ? '#7ac860' : '#5aa844', .8); g.fillRect(R() * 256, R() * 256, 2, 4); } return tx(c, [30, 30]); }
function asphaltTex(col = '#4a4a52') { const [c, g] = cv(256, 256); g.fillStyle = D(col); g.fillRect(0, 0, 256, 256); const R = rng(6);
  for (let k = 0; k < 900; k++) { g.fillStyle = D(shade(col, R() < .5 ? 1.12 : .88), .7); g.fillRect(R() * 256, R() * 256, 2, 2); } return tx(c, [16, 4]); }
function facadeTex(burn) {   // a seven-storey brick front, 6 windows a floor; burn(f, w) -> 0..1 how much that window is on fire
  const [c, g] = cv(1024, 1792), fh = 1792 / 7, ww = 1024 / 6;
  g.fillStyle = D('#a85a44'); g.fillRect(0, 0, 1024, 1792);
  const R = rng(9); for (let y = 0; y < 1792; y += 16) for (let x = (y / 16) % 2 * 24; x < 1024; x += 48) { g.fillStyle = D(R() < .5 ? '#b0624a' : '#9a503c'); g.fillRect(x + 1, y + 1, 46, 14); }
  for (let f = 0; f < 7; f++) { g.fillStyle = D('#7a3e30'); g.fillRect(0, 1792 - f * fh - 10, 1024, 10);
    for (let w = 0; w < 6; w++) { const x = w * ww + ww * .22, y = 1792 - (f + 1) * fh + fh * .22, W = ww * .56, H = fh * .58, b = burn(f, w);
      g.fillStyle = D('#e8e0d0'); g.fillRect(x - 8, y - 8, W + 16, H + 16);
      const gr = g.createLinearGradient(0, y, 0, y + H);
      if (b > 0) { gr.addColorStop(0, '#ffe070'); gr.addColorStop(.5, '#ff8a20'); gr.addColorStop(1, '#c02a10'); }
      else { const lit = R() < .35; gr.addColorStop(0, lit ? '#f8d890' : '#2a3048'); gr.addColorStop(1, lit ? '#d8a050' : '#1a2034'); }
      g.fillStyle = gr; g.fillRect(x, y, W, H); g.strokeStyle = D('#5a3428'); g.lineWidth = 5; g.strokeRect(x, y, W, H); g.beginPath(); g.moveTo(x + W / 2, y); g.lineTo(x + W / 2, y + H); g.stroke(); } }
  g.fillStyle = D('#3a2a24'); g.fillRect(1024 * .42, 1792 - fh * .78, 1024 * .16, fh * .78);
  return tx(c);
}
function makeSwirl(scene, H, color = '#8ae8ff') {
  const sm = new Smoke(scene, { color, maxPoints: 700, H, additive: true }), c = { x: 0, y: 0, z: 0, s: 0, h: 1.6, rz: 0 };
  for (let k = 0; k < 6; k++) sm.wisps.push({ n: 80, size: .05, alpha: 1, seed: k, speed: .8, on: () => c.s > .01, fade: () => c.s,
    path: (u, t) => { const a = u * 9 + t * 7 + k * 1.047, r = (.55 - .3 * u) * (.7 + .3 * c.s), dx = Math.cos(a) * r, dy = u * c.h, cs = Math.cos(c.rz), sn = Math.sin(c.rz);
      return [c.x + dx * cs - dy * sn, c.y + dx * sn + dy * cs, c.z + Math.sin(a) * r]; } });
  return { sm, set(x, y, z, s, h = 1.6, rz = 0) { c.x = x; c.y = y; c.z = z; c.h = h; c.s = s; c.rz = rz; }, off() { c.s = 0; } };
}

// ---------------------------------------------------------------- the sets
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
function tree(g, x, z, h = 5, r = 1.4) { cyl(.16, .22, h * .55, flat('#7a5232'), x, h * .27, z, g, 10);
  for (const [dx, dy, dz, s] of [[0, .72, 0, 1], [-.5, .6, .2, .7], [.5, .62, -.1, .75], [.1, .9, -.2, .65]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r * s, 16, 12), flat(['#4aa04a', '#58b050', '#3e9442'][Math.floor(Math.abs(x * 7 + dx * 3)) % 3])); m.position.set(x + dx * r, h * dy, z + dz * r); g.add(m); } }
function house(g, x, z, w, h, col, roof) { box(w, h, w * .8, flat(col), x, h / 2, z, g); const r = new THREE.Mesh(new THREE.ConeGeometry(w * .78, h * .5, 4), flat(roof)); r.position.set(x, h + h * .25, z); r.rotation.y = Math.PI / 4; g.add(r);
  for (const dx of [-.25, .25]) box(w * .2, h * .22, .05, flat('#9ad0f0'), x + dx * w, h * .55, z + w * .4 + .03, g); }
function buildDay(scene) {
  const { g, L } = newSet(scene, 'day');
  const sky = skyDome(120, [[0, '#7ab8f0'], [.6, '#9ad0f8'], [1, '#d8f0ff']]); sky.position.set(AX, -5, 0); g.add(sky);
  plane(260, 260, painted(grassTex()), AX, -.01, -20, g, { rx: -Math.PI / 2 });
  plane(200, 6, painted(asphaltTex()), AX, 0, 4.6, g, { rx: -Math.PI / 2 });
  plane(200, 2.4, flat('#c8c4bc'), AX, .01, 1.0, g, { rx: -Math.PI / 2 });
  for (let x = -100; x < 100; x += 3) plane(1.2, .14, flat('#f2f2e8'), AX + x, .012, 4.6, g, { rx: -Math.PI / 2 });
  // the bus stop shelter and its bench
  const fr = flat('#3a4a6a');
  for (const x of [-1.6, 1.6]) box(.08, 2.4, .08, fr, AX + x, 1.2, -1.1, g);
  box(3.4, .1, 1.2, fr, AX, 2.45, -.6, g); const gl = plane(3.2, 2.0, new THREE.MeshLambertMaterial({ color: '#bfe4f4', transparent: true, opacity: .35 }), AX, 1.25, -1.15, g); gl.userData.noShadow = true;
  box(2.2, .08, .45, flat('#c88a4a'), AX, .48, -.85, g);
  const sg = box(.7, .45, .05, flat('#2a6ad8'), AX + 1.6, 2.1, -1.0, g);
  const [c, gg] = cv(256, 160); gg.fillStyle = '#2a6ad8'; gg.fillRect(0, 0, 256, 160); gg.fillStyle = '#fff'; gg.font = `900 90px ${FONT}`; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('BUS', 128, 84);
  sg.material = new THREE.MeshBasicMaterial({ map: tx(c) });
  // the row of trees behind, houses further back, more trees around
  for (let x = -14; x <= 14; x += 2.6) tree(g, AX + x + (Math.abs(x) < 1 ? 1.3 : 0), -4.2, 5.2 + (Math.abs(x * 13) % 3) * .4, 1.35);
  const cols = ['#f4d8a8', '#e8b8a0', '#c8d8e8', '#f0e0c0', '#d8e8c8'], roofs = ['#c04a3a', '#8a4a3a', '#4a5a8a'];
  for (let i = 0; i < 26; i++) { const x = -40 + (i % 13) * 6.4, z = -12 - Math.floor(i / 13) * 9; house(g, AX + x, z, 4.2, 3.4 + (i % 3) * .8, cols[i % 5], roofs[i % 3]); }
  for (let i = 0; i < 30; i++) tree(g, AX - 45 + i * 3.1, -21 - (i % 4) * 3, 4.5, 1.2);
  L.add(new THREE.HemisphereLight('#f4fbff', '#a8b090', 1.7));
  const sun = new THREE.DirectionalLight('#fff4e0', 1.5); sun.position.set(AX + 20, 30, 20); sun.target.position.set(AX, 0, 0); L.add(sun, sun.target);
  shadows(g);
}
function buildFire(scene) {
  const { g, L } = newSet(scene, 'fire');
  const sky = skyDome(120, [[0, '#0a0e26'], [.5, '#1a1a3a'], [.85, '#4a2a3a'], [1, '#8a3a2a']], { stars: 200 }); sky.position.set(DX, -5, 0); g.add(sky);
  plane(200, 60, painted(asphaltTex('#3a3a44')), DX, 0, -5, g, { rx: -Math.PI / 2 });
  plane(200, 2.6, flat('#6a6670'), DX, .01, 2.6, g, { rx: -Math.PI / 2 }); plane(200, 2.2, flat('#6a6670'), DX, .01, -6.8, g, { rx: -Math.PI / 2 });
  for (let x = -40; x < 40; x += 3) plane(1.2, .14, flat('#d8d4c8'), DX + x, .012, -2.2, g, { rx: -Math.PI / 2 });
  // the block: 7 floors x 3 m, 12 m wide; windows burn on floors 4-6
  const burn = (f, w) => (f === 5 && w !== 3 ? 1 : 0) + (f === 4 && (w === 1 || w === 4) ? 1 : 0) + (f === 6 && w === 2 ? 1 : 0);
  const fac = box(12, 21, 6, [flat('#8a4a38'), flat('#8a4a38'), flat('#5a3a30'), flat('#5a3a30'), new THREE.MeshBasicMaterial({ map: facadeTex(burn), color: HDR(.85, .8, .8) }), flat('#8a4a38')], DX, 10.5, FZ - 3, g);
  fac.userData.noShadow = true;
  for (const x of [-12.5, 12.5]) box(12, 15, 6, flat(x < 0 ? '#5a6a7a' : '#6a5a4a'), DX + x, 7.5, FZ - 3.4, g);
  // the balcony on the sixth floor
  box(2.2, .14, 1.0, flat('#8a8a92'), BAL[0], BAL[1] - .07, BAL[2] + .05, g);
  for (const dx of [-1.05, -.7, -.35, 0, .35, .7, 1.05]) box(.04, .9, .04, flat('#3a3a42'), BAL[0] + dx, BAL[1] + .45, BAL[2] + .52, g);
  box(2.2, .05, .05, flat('#3a3a42'), BAL[0], BAL[1] + .9, BAL[2] + .52, g);
  // fire in the windows: glows + lights; smoke over the balcony
  dyn.fires = [];
  for (const [f, w] of [[5, 0], [5, 1], [5, 2], [5, 4], [5, 5], [4, 1], [4, 4], [6, 2]]) { const x = DX - 6 + (w + .5) * 2, y = f * 3 + 1.6;
    dyn.fires.push(glow(scene, [x, y, FZ + .1], '#ff9a30', 2.2, .7)); }
  dyn.fireL = new THREE.PointLight('#ff8a30', 40, 22, 1.2); dyn.fireL.position.set(DX + 1, 16, FZ + 2.5); L.add(dyn.fireL);
  dyn.fireL2 = new THREE.PointLight('#ff7a20', 18, 16, 1.2); dyn.fireL2.position.set(DX - 3, 12.5, FZ + 2); L.add(dyn.fireL2);
  const sm = new Smoke(scene, { color: '#2e2a34', maxPoints: 1600, H: 1920 });
  for (let k = 0; k < 10; k++) sm.wisps.push({ n: 70, size: 1.3, alpha: .34, seed: k, speed: .12,
    path: (u, t) => { const x0 = DX - 5 + k * 1.1; return [x0 + Math.sin(u * 4 + k) * .8 + u * 3, 13 + u * 16, FZ + .6 + u * 2.2 + Math.sin(k) * .4]; } });
  sm.wisps.push({ n: 60, size: .9, alpha: .3, seed: 11, speed: .2, path: (u, t) => [BAL[0] - 1.5 + u * 1.2 + Math.sin(u * 7) * .4, BAL[1] + .4 + u * 4, BAL[2] + .3 + u * 1.3] });
  dyn.smoke = sm;
  const emb = new Smoke(scene, { color: '#ffb060', maxPoints: 300, H: 1920, additive: true });
  for (let k = 0; k < 4; k++) emb.wisps.push({ n: 50, size: .06, alpha: .9, seed: k, speed: .25, path: (u, t, i) => [DX - 4 + (i * 1.37 + k * 3.1) % 9 + Math.sin(u * 9 + i) * .5, 11 + u * 12, FZ + .6 + (i % 5) * .3] });
  dyn.embers = emb;
  // the fire truck and its ladder (it stops at the fourth floor)
  const tr = new THREE.Group(); tr.position.set(DX - 3.6, 0, -4.2); g.add(tr);
  box(6.5, 1.9, 2.4, flat('#d02a2a'), 0, 1.25, 0, tr); box(1.8, 1.4, 2.35, flat('#d02a2a'), -3.9, 1.0, 0, tr); box(.05, .6, 2.0, flat('#3a4a5a'), -4.82, 1.3, 0, tr);
  box(6.5, .2, 2.42, flat('#f2f2f2'), 0, 1.0, 0, tr);
  for (const x of [-3.6, 1.6, 2.7]) for (const s of [-1, 1]) { const w = cyl(.45, .45, .3, flat('#1a1a1e'), x, .45, s * 1.15, tr, 14); w.rotation.x = Math.PI / 2; }
  dyn.beacons = [glow(scene, [DX - 3.6 - 4.2, 1.85, -4.2], '#ff2a2a', .9, .8), glow(scene, [DX - 3.6 - 3.6, 1.85, -4.2], '#2a6aff', .9, .8)];
  const lad = new THREE.Group(); lad.position.set(DX - 2.2, 2.3, -4.2); g.add(lad);
  const len = Math.hypot(11.6 - 2.3, (FZ + .4) - (-4.2)), ang = Math.atan2(11.6 - 2.3, -((FZ + .4) - (-4.2)));
  lad.rotation.x = -(Math.PI / 2 - ang);
  for (const s of [-1, 1]) box(.08, len, .08, flat('#d8d8de'), s * .35, len / 2, 0, lad);
  for (let y = .4; y < len; y += .45) box(.7, .04, .04, flat('#c8c8ce'), 0, y, 0, lad);
  dyn.ladTop = V(DX - 2.2, 11.6, FZ + .4);
  // street lamps, parked cars
  for (const x of [-8, 7]) { cyl(.06, .08, 4.4, flat('#2a2a30'), DX + x, 2.2, 3.6, g, 8); dyn['lamp' + x] = glow(scene, [DX + x, 4.4, 3.6], '#ffd8a0', .9, .6); }
  for (const x of [-8, 7]) { const l = new THREE.PointLight('#ffd8a0', 5, 10, 1); l.position.set(DX + x, 4.2, 3.4); L.add(l); }
  L.add(new THREE.HemisphereLight('#6a6aa8', '#3a2a30', 1.5));
  const moon = new THREE.DirectionalLight('#9ab0ff', .6); moon.position.set(DX - 10, 30, 20); moon.target.position.set(DX, 0, 0); L.add(moon, moon.target);
  dyn.redL = new THREE.PointLight('#ff2a2a', 0, 12, 1); dyn.redL.position.set(DX - 7, 2.4, -3); L.add(dyn.redL);
  dyn.blueL = new THREE.PointLight('#3a6aff', 0, 12, 1); dyn.blueL.position.set(DX - 7, 2.4, -3); L.add(dyn.blueL);
  shadows(g);
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.2) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#121a3a');
  buildDay(scene); buildFire(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.aR = new Arm3D(scene, cast.you); dyn.aL = new Arm3D(scene, cast.you);
  dyn.sw = makeSwirl(scene, ctx.H);
  dyn.fistGlow = glow(scene, [0, 0, 0], '#9ae8ff', .5, 0);
  dyn.dust = glow(scene, [0, 0, 0], '#e8dcc0', 2.2, 0);
  dyn.cam = cameraPath();
  FOLLOW = [
    [.3, 1.0, [1.7, .45, 3.7], [0, .1, 0], 56],                           // the hook: the rocket up (the camera rides along)
    [1.0, T(17) - .05, null, [0, .1, 0], 54, [AX + .6, 8.6, 6.0]],         // the lap: a fixed camera, you swoop at it, past it and away
    [T(17) - .05, T(26) - .5, [1.7, .45, 3.7], [0, .1, 0], 56],           // the second BOOM, higher
    [T(59) + .05, T(64) + .4, [1.4, .5, 3.6], [0, .2, 0], 54],             // the flight up to the balcony
    [T(70) + .2, T(83), [1.6, .2, 3.3], [.15, -.2, 0], 54],                // the dive, the catch, the fall
    [T(83), T(93), [1.2, .1, 3.1], [.15, -.2, 0], 50],                    // slow motion: the question
    [T(93), T(99) + .6, [1.3, .1, 3.0], [.15, -.15, 0], 52],               // the grab, the squeeze, the stop
  ];
  for (const k of [.35, T(17), T(60), T(98) + .05]) dyn.cam.kick(k, .2);
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['beach', 0], ['news', T(30)], ['boy', T(65)], ['choice', T(83)], ['flash', T(99)], ['warm', T(110)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  for (const k of [.35, T(17), T(60)]) { cue(k - .08, 'charge', { g: .5 }); cue(k, 'boom', { g: .5 }); cue(k + .05, 'whoosh'); }
  cue(T(98) + .05, 'boom', { g: .6 }); cue(T(98), 'charge', { g: .4 });
  cue(0, 'street', { dur: T(30), g: .7 }); cue(.9, 'gasp'); cue(T(26), 'whoosh'); cue(T(26) - .45 + .75, 'thud', { n: 6 });
  cue(T(30), 'fire', { dur: DUR - T(30) }); cue(T(30), 'siren', { dur: T(99) - T(30) });
  cue(T(70) - .1, 'scream'); cue(T(70), 'sting', { g: .5 }); cue(T(77), 'wind', { dur: T(98) - T(77) + .2, g: 1.4 });
  cue(T(83), 'heart', { dur: T(93) - T(83) }); cue(T(99) + .1, 'gasp');
  cue(T(110), 'chime'); cue(T(115) + .4, 'laugh');
  cue(T(105) + .8, 'click'); cue(T(124) + .25, 'click'); cue(T(127) + .1, 'pin');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale, 0); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = y < .3; }
const whereIs = x => x < 100 ? 'day' : 'fire';
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const Y = youPath(t);
  // follow camera: blend the path's camera toward a camera riding beside you
  for (const [a, b, off, lo, fov, fix] of FOLLOW) {
    if (t < a - .4 || t > b + .4) continue;
    const w = S(lin(t, a - .4, a)) * (1 - S(lin(t, b, b + .4)));
    const tp = fix ? V(...fix) : V(Y.x + off[0], Y.y + 1.0 + off[1], Y.z + off[2]), tl = V(Y.x + lo[0], Y.y + .9 + lo[1], Y.z + lo[2]);
    const curL = new THREE.Vector3(); cam.getWorldDirection(curL); curL.multiplyScalar(5).add(cam.position);
    cam.position.lerp(tp, w); cam.lookAt(curL.lerp(tl, w)); cam.fov = lerp(cam.fov, fov, w); cam.updateProjectionMatrix();
  }
  if (THUMB) cp.moving = 0;
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) { s.g.visible = s.L.visible = n === where; }
  for (const c of Object.values(cast)) c.hide();
  dyn.aR.hide(); dyn.aL.hide(); dyn.sw.off(); dyn.fistGlow.material.opacity = 0; dyn.dust.material.opacity = 0;
  for (const f of dyn.fires) f.visible = where === 'fire';
  for (const b of dyn.beacons) b.visible = where === 'fire';
  dyn.smoke.pts.visible = dyn.embers.pts.visible = where === 'fire';
  let look = { focus: 4, coc: 2.0, range: 1.4, sat: 1.15, lift: [.04, .04, .06], bloom: 1.0, vignette: .32, tint: [1.02, 1.0, .97] };
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1);
    if (o.sx) { c.mesh.scale.x *= o.sx; c.mesh.scale.y *= o.sy; }
    c.draw({ lit: -1, ...p }); return c; };
  const focusOn = (x, y, z, coc = 2.4, range = .8) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const bl = seed => blinkAt(t, seed, [], FPS);
  const glowFist = c => { const h = c.hand(1); if (!h) return; dyn.fistGlow.position.copy(h); dyn.fistGlow.scale.setScalar(.32 + .05 * Math.sin(t * 20)); dyn.fistGlow.material.opacity = .6; };

  // ================================================================ DAY
  if (where === 'day') {
    const launch = Math.max(Math.max(0, 1 - Math.abs(t - .35) / .5), Math.max(0, 1 - Math.abs(t - T(17)) / .5), Y.fist && Y.y > 1 ? .45 : 0);
    const air = Y.y > .3;
    // the bystanders: stare, gasp; after the thud they lean in
    const st = t > .8;
    put('woman', WOM[0], 0, WOM[1], { expr: st ? 'surprised' : 'neutral', look: .5, lookY: air ? -.8 : 0, blink: st ? 0 : bl(6), mouth: t > .9 && t < 2.2 ? .8 : 0, armL: st && t < T(26) ? [150, 30] : undefined });
    put('old', OLD[0], 0, OLD[1], { expr: st ? 'surprised' : 'neutral', look: -.5, lookY: air ? -.8 : 0, blink: st ? 0 : bl(7), sweat: t > T(26) ? 1 : 0 });
    // you
    let sq = 1;
    if (Y.land >= 0) sq = 1 - .3 * Math.max(0, 1 - Y.land / .35);
    const expr = Y.fall ? 'surprised' : Y.land >= 0 ? (Y.land < 1.2 ? 'worried' : 'grin') : t < .38 ? 'focused' : 'grin';
    const c = put('you', Y.x, Y.y, Y.z, { expr, look: .1, blink: bl(2), fistR: Y.fist ? '#bff4ff' : false, armR: Y.fist ? [128, 30] : Y.fall ? [140, 40] : undefined,
      armL: Y.fall ? [140, 40] : air ? [30, 20] : undefined, mouth: Y.fall ? 1 : 0, tilt: Y.fall ? Math.sin(t * 25) * 6 : Y.lean || 0, bob: Y.land >= 0 && Y.land < .3 ? 30 : 0 }, { sx: 2 - sq, sy: sq });
    if (Y.fist && air) glowFist(c);
    dyn.sw.set(Y.x, Math.max(0, Y.y - .4), Y.z, launch, 1.8);
    if (Y.land >= 0 && Y.land < 1.2) { dyn.dust.position.set(Y.x, .35, Y.z + .3); dyn.dust.scale.setScalar(1.2 + Y.land * 2.5); dyn.dust.material.opacity = .7 * (1 - Y.land / 1.2); }
    focusOn(Y.x, Y.y + 1, Y.z, 1.8, 2.5);
    look.flash = .2 * Math.max(0, 1 - Math.abs(t - (t < 2 ? .35 : T(17))) / .15);
  }
  // ================================================================ FIRE
  else {
    for (const [i, f] of dyn.fires.entries()) { const k = .85 + .25 * Math.sin(t * 9 + i * 2.1) + .1 * Math.sin(t * 23 + i); f.scale.setScalar(2.2 * k); f.material.opacity = .65 * k; }
    dyn.fireL.intensity = 40 * (.85 + .15 * Math.sin(t * 13)); dyn.fireL2.intensity = 18 * (.85 + .15 * Math.sin(t * 11 + 1));
    const ph = Math.sin(t * 9) > 0, sir = t < T(105);
    dyn.redL.intensity = sir && ph ? 8 : 0; dyn.blueL.intensity = sir && !ph ? 8 : 0;
    dyn.beacons[0].material.opacity = sir && ph ? .9 : .1; dyn.beacons[1].material.opacity = sir && !ph ? .9 : .1;
    dyn.smoke.update(t); dyn.embers.update(t);
    // the crowd and the firemen: look up, gasp; silence after the stop
    const stop = t > T(99), up = t > T(59) && !stop;
    for (const [n, p, lk, seed] of [['mom', MOM, .5, 3], ['man', MAN, -.4, 4], ['kid', KID, -.3, 5], ['fire1', F1, .4, 6], ['fire2', F2, .5, 7]]) {
      const ex = stop ? 'surprised' : up ? 'surprised' : n === 'mom' ? 'worried' : 'neutral';
      put(n, p[0], 0, p[1], { expr: ex, look: stop ? (n === 'mom' ? .6 : lk) : lk, lookY: stop ? .3 : -.8, blink: stop ? 0 : bl(seed), sweat: n === 'mom' ? 1 : 0,
        mouth: stop && t < T(110) ? .7 : 0, armL: n === 'mom' && !stop ? [150, 40] : undefined, armR: n === 'mom' && !stop ? [150, 40] : undefined });
    }
    // the girl: on the balcony; jumps; slips; held by you; dangling by the hood; looks up and laughs
    const j0 = T(66), j1 = T(70) + .3;
    let gp = [BAL[0], BAL[1], BAL[2] + .1], gExpr = 'worried', gLook = .3, gTilt = 0, gMouth = 0, gArms;
    if (t > j0 && !Y.held) { const k = lin(t, j0, j1), top = youPath(T(70)); const yy = lerp(BAL[1], 13.0, k) + Math.sin(k * Math.PI) * .9;
      gp = [lerp(BAL[0], top.x + .25, k), yy, lerp(BAL[2] + .1, top.z, k)]; gExpr = 'surprised'; gMouth = k > .6 ? 1 : 0; gArms = [160, 20]; gTilt = k > .6 ? Math.sin(t * 20) * 10 : 0;
      if (t > j1) { const yy2 = 13.0 - 3 * (t - j1) ** 2; gp = [top.x + .25, yy2, top.z]; } }
    if (Y.held && t < T(104)) { gp = [Y.x + .3, Y.y - .55, Y.z + .06]; gExpr = Y.falling ? 'surprised' : 'worried'; gMouth = Y.falling ? 1 : 0; gArms = Y.falling ? [150, 30] : undefined; gTilt = Y.falling ? Math.sin(t * 18) * 8 : 0; }
    if (t > T(104)) { const k = ramp(t, T(104), T(105) + .2); gp = [Y.x + .3 + .2 * k, lerp(Y.y - .55, 0, k), Y.z + .06 + .2 * k]; }
    if (t > T(99)) { gExpr = 'worried'; gLook = -.4; }
    if (t > T(110)) { gExpr = 'smile'; gLook = -.6; }
    if (t > T(115)) { gExpr = 'laugh'; gMouth = 0; }
    const gc = put('girl', gp[0], gp[1], gp[2], { expr: gExpr, look: gLook, lookY: t > T(110) ? -.7 : 0, blink: bl(9), mouth: gMouth, tilt: gTilt, armL: gArms, armR: gArms, sweat: t < T(110) ? 1 : 0, bob: t > T(115) ? -Math.abs(Math.sin(t * 9)) * 10 : 0 });
    gc.shadow.visible = gp[1] < .3;
    // you
    const air = Y.y > .3, arms3 = Y.held && t > T(72);
    let ex = 'focused';
    if (t < T(54)) ex = 'worried';
    if (Y.dive) ex = 'surprised';
    if (Y.falling) ex = t > T(83) && t < T(93) ? 'worried' : 'surprised';
    if (t > T(98)) ex = 'focused';
    if (t > T(99) + .3) ex = 'smile';
    if (t > T(115)) ex = 'laugh';
    const c = put('you', Y.x, Y.y, Y.z, { expr: ex, look: Y.held ? .5 : -.2, lookY: t < T(54) ? -.8 : 0, blink: bl(2), fistR: Y.fist && !arms3 ? '#bff4ff' : false,
      armR: Y.fist && !arms3 ? [128, 30] : undefined, noArmR: arms3, noArmL: arms3 && !Y.grab, armL: Y.dive ? [150, 30] : undefined,
      mouth: Y.falling && t < T(83) ? 1 : 0, tilt: Y.falling ? Math.sin(t * 16) * 5 : 0, sweat: Y.falling ? 1 : 0 });
    c.shadow.visible = Y.y < .3;
    if (THUMB) { c.mesh.rotation.z = -.38; c.mesh.position.y += .15; }
    if (Y.fist && !arms3 && air) glowFist(c);
    // the arms on her: both hands open while you catch and fall; then one grabs the hood and closes
    if (arms3) {
      const hood = gc.toWorld(0, 95, -.03), side = gc.toWorld(-70, 330, .05), side2 = gc.toWorld(70, 330, .05);
      if (Y.grab) { const k = ramp(t, T(94) - .1, T(96)); dyn.aR.set(1, side2.clone().lerp(hood, k), { sag: .03 }); if (!Y.fist) dyn.aL.set(-1, side, { sag: .03 }); }
      else { dyn.aR.set(1, side2, { sag: .03 }); dyn.aL.set(-1, side, { sag: .03 }); }
      if (Y.fist) { dyn.fistGlow.position.copy(hood); dyn.fistGlow.scale.setScalar(.65 + .1 * Math.sin(t * 20)); dyn.fistGlow.material.opacity = .85; }
    }
    const lk = t > T(59) - .1 && t < T(60) + .6 ? 1 - lin(t, T(60), T(60) + .6) : t > T(98) && t < T(99) + .4 ? 1 - lin(t, T(99), T(99) + .4) : 0;
    if (THUMB) dyn.sw.set(Y.x + .2, Y.y + .55, Y.z, 1, -2.0, -.38); else dyn.sw.set(Y.x, Math.max(0, Y.y - .4), Y.z, lk, 1.8);
    if (t > T(99) - .1 && t < T(99) + 1.4) { const k = t - (T(99) - .1); dyn.dust.position.set(Y.x, .3, Y.z + .3); dyn.dust.scale.setScalar(1.4 + k * 2.4); dyn.dust.material.opacity = .55 * (1 - k / 1.5); }
    focusOn(Y.x, Y.y + .9, Y.z, 1.6, 2.2);
    look.tint = [1.06, .96, .92]; look.sat = 1.08; look.vignette = .42; look.lift = [.06, .04, .06]; look.bloom = 1.05;
    if (t > T(83) && t < T(93)) { look.sat = .75; look.tint = [.95, .98, 1.08]; }
    if (t > T(98) && t < T(98) + .25) look.flash = .18;
  }
  dyn.sw.sm.update(t);
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.35 - .35 * Math.min(1, k * 5), a: Math.min(1, k * 10, (1 - k) * 4) }; };
  const Y = youPath(t);
  if (t > .2 && t < T(17) - .1) { const a = Math.min(1, (t - .2) * 8, (T(17) - .1 - t) * 5), sc = 1 + .25 * Math.max(0, 1 - (t - .2) * 6);
    txt('WHAT IF A FIST', Wd * .5, H * .16, 76 * sc, '#ffffff', a); txt('MADE YOU FLY?', Wd * .5, H * .225, 84 * sc, '#8ae8ff', a); }
  for (const k of [.35, T(17), T(60)]) { const p = pop(k, .9); if (p) txt('BOOM!', Wd * .5, H * .36, 130 * p.sc, '#8ae8ff', p.a, -.08); }
  { const p = pop(T(26) - .45 + .75, .8); if (p) txt('THUD!', Wd * .5, H * .2, 120 * p.sc, '#ffd23a', p.a, .08); }
  if (t > T(22) && t < T(26) - .2) txt('✋ OPEN = FALL', Wd * .5, H * .6, 64, '#ff6a6a', Math.min(1, (t - T(22)) * 6, (T(26) - .2 - t) * 5), -.04);
  if (t > T(30) + .2 && t < T(40)) txt('11:52 PM', Wd * .5, H * .17, 80, '#ff6a6a', Math.min(1, (t - T(30) - .2) * 5, (T(40) - t) * 5));
  if (t > T(40) + .4 && t < T(48)) txt('6TH FLOOR', Wd * .5, H * .17, 84, '#ffd23a', Math.min(1, (t - T(40) - .4) * 5, (T(48) - t) * 5));
  if (t > T(48) + .3 && t < T(54)) { const a = Math.min(1, (t - T(48) - .3) * 5, (T(54) - t) * 5); txt('LADDER: 4TH FLOOR', Wd * .5, H * .17, 70, '#ffffff', a); txt('SHE\'S ON THE 6TH', Wd * .5, H * .225, 56, '#ff6a6a', a); }
  { const p = pop(T(70), .9); if (p) txt('SLIP!', Wd * .5, H * .34, 120 * p.sc, '#ff6a6a', p.a, .1); }
  if (t > T(77) && t < T(83)) txt('BOTH HANDS OPEN!', Wd * .5, H * .17, 74, '#ff6a6a', Math.min(1, (t - T(77)) * 6, (T(83) - t) * 5));
  if (t > T(83) && t < T(93)) { const a = Math.min(1, (t - T(83)) * 5, (T(93) - t) * 5);
    txt('HOLD HER… AND MAKE A FIST?', Wd * .5, H * .17, 62, '#ffd23a', a); txt('Would YOU figure it out? Comment 👇', Wd * .5, H * .225, 46, '#ffffff', a); }
  { const p = pop(T(98), 1.0); if (p) txt('SQUEEZE!', Wd * .5, H * .35, 120 * p.sc, '#8ae8ff', p.a, -.06); }
  if (t > T(115) && t < T(119)) txt('"CAN WE GO AGAIN?"', Wd * .5, H * .3, 64, '#ffe0a8', Math.min(1, (t - T(115)) * 6, (T(119) - t) * 5));
  // the hand state (top right)
  { const air = Y.y > .3, st = Y.fist && air ? ['✊', 'FLYING', '#5af0e0'] : air ? ['✋', 'FALLING', '#ff5a5a'] : Y.fist ? ['✊', 'READY', '#ffd23a'] : ['✋', 'GROUND', '#c8c8d8'];
    const w = 330 * s, x0 = Wd * .95 - w, y0 = H * .045;
    g.save(); g.translate(x0 + w / 2, y0 + 46 * s); g.fillStyle = 'rgba(18,12,32,.8)'; g.beginPath(); g.roundRect(-w / 2, -46 * s, w, 92 * s, 24 * s); g.fill();
    g.font = `900 ${40 * s}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText(st[0], -w / 2 + 18 * s, 4 * s);
    g.font = `900 ${32 * s}px ${FONT}`; g.textAlign = 'right'; g.fillStyle = st[2]; g.fillText(st[1], w / 2 - 20 * s, 3 * s); g.restore(); }
  drawBadge(g, Wd, H, 'WHAT IF #13');
  drawCta(g, t, T(40), Wd, H, 'Follow, you pick the next What If', { y: .27 });
  const like = (a0, a1, clk) => { if (t < a0 || t > a1) return;
    const k = Math.min(1, (t - a0) * 4, (a1 - t) * 5), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .26); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore();
    if (!clicked) { const cx = Wd * .5 + (1 - S(lin(t, a0, clk))) * 220 * s + 120 * s, cy = H * .26 + 60 * s; g.save(); g.globalAlpha = k; g.fillStyle = '#fff'; g.strokeStyle = '#120c20'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 70 * s); g.lineTo(cx + 18 * s, cy + 54 * s); g.lineTo(cx + 34 * s, cy + 84 * s); g.lineTo(cx + 46 * s, cy + 78 * s); g.lineTo(cx + 30 * s, cy + 48 * s); g.lineTo(cx + 52 * s, cy + 48 * s); g.closePath(); g.fill(); g.stroke(); g.restore(); } };
  like(T(105), T(110) - .1, T(105) + .8);
  like(T(119), T(127), T(124) + .25);
  const hiA = t > T(133) && t < T(138) ? 1 : t > T(145) && t < TE(145) + .2 ? 1 : 0, hiB = t > T(138) && t < T(144) ? 1 : t > T(147) && t < TE(147) + .2 ? 1 : 0;
  drawPoll(g, t, T(127) + .1, DUR + 1, Wd, H, 'NEXT WHAT IF? COMMENT A OR B', { a: 'UNDERWATER', b: 'ANIMALS', colors: ['#2a9ad8', '#e0a030'], hi: [hiA, hiB], arrow: t > T(144), y: .2 });
}
