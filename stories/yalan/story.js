// yalan ("What If Every Lie You Told Made You 1 Meter Taller?") — What If #17, a vertical Short (~51 s), Format 2.0:
// one visual idea that escalates (every lie = POP, you grow), a HEIGHT counter and a LIES counter, an on-screen LIKE at ~70 %,
// a COMMENT balloon + a small SUBSCRIBE at the end. No hard cuts (whips and glides). Three sets, only the one the camera is in
// is visible, with its own lights:
//   KITCHEN (x 0)    mom's green soup, a ceiling you bonk at 2.5 m
//   CLASS (x 100)    the board, the door (2.1 m) you outgrow, classmates
//   TOWN (x 300)     a giant-scale town: the schoolyard in front of the school, blocks, a road, helicopters, scientists,
//                    the girl with the microphone; a cloud sea at y 58 for the end (you're above the clouds at 90 m)
// The hook (frame 0) is a flash-forward: you're already exploding from 10 m to 30 m in the town. Words by index T(i).
import * as THREE from 'three';
import { Toon, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow } from '/engine/src/fx.js';
import { drawBadge, drawCta } from '/engine/src/engage.js';
import { alive, talkBody, walk, run, react } from '/engine/src/alive.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey, skyDome } from '/stories/misir/lib.js';
import { eggFace } from '/stories/iq/sets.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'yalan';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 51;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {}, SETS = {};

const KID = (cloth, hair, o = {}) => ({ hat: 'hair', hairColor: hair, cloth, clothDark: shade(cloth, .72), boots: '#f2f2f2', height: 1.4, ...o });
export const LOOK = {
  you: { hat: 'hair', hairColor: '#3a2416', cloth: '#2a8ae8', clothDark: '#1a5ab0', pocket: true, boots: '#f2f2f2', height: 1.5 },
  mom: { hat: 'bob', hatBack: true, hairColor: '#8a3a22', cloth: '#e8607a', clothDark: '#b04058', apron: true, earrings: true, height: 1.68 },
  teacher: { hat: 'hair', hairColor: '#8a8a8a', glasses: true, mustache: '#6a6a6a', cloth: '#6a8a4a', clothDark: '#4a6a32', height: 1.8 },
  friend: { hat: 'bob', hatBack: true, hairColor: '#7af03a', cloth: '#f2a030', clothDark: '#c07818', boots: '#f2f2f2', height: 1.45 },
  k1: KID('#e84a4a', '#2a1a10'), k2: KID('#4ac08a', '#c8902a', { hat: 'long', hatBack: true }), k3: KID('#9a6ae8', '#1a1a1a'), k4: KID('#f2c230', '#6a3a1a', { hat: 'long', hatBack: true }),
  reporter: { hat: 'hair', hairColor: '#d8a040', cloth: '#3a3a4a', clothDark: '#24242e', height: 1.75 },
  sci1: { hat: 'hair', hairColor: '#e8e8e8', glasses: true, cloth: '#f4f6f8', clothDark: '#c8ccd4', height: 1.78 },
  sci2: { hat: 'bob', hatBack: true, hairColor: '#2a1a10', glasses: true, cloth: '#f4f6f8', clothDark: '#c8ccd4', height: 1.66 },
  sci3: { hat: 'hair', hairColor: '#4a2a1a', glasses: true, mustache: '#3a2a1a', cloth: '#f4f6f8', clothDark: '#c8ccd4', height: 1.82 },
  girl: { hat: 'long', hatBack: true, hairColor: '#f2c230', cloth: '#ff7ab0', clothDark: '#c84a80', boots: '#f2f2f2', height: 1.2 },
  p1: { hat: 'hair', hairColor: '#2a1a10', cloth: '#d86a2a', clothDark: '#a04a18', height: 1.78 },
  p2: { hat: 'long', hatBack: true, hairColor: '#a85a2a', cloth: '#5a8ad8', clothDark: '#3a5aa8', height: 1.65 },
  p3: { hat: 'cap', hatColor: '#c82a2a', hairColor: '#1a1a1a', cloth: '#e8e8e8', clothDark: '#b8b8b8', height: 1.74 },
  p4: { hat: 'bob', hatBack: true, hairColor: '#1a1a1a', cloth: '#3ab0a0', clothDark: '#2a8070', height: 1.62 },
  p5: { hat: 'hair', hairColor: '#c8c8c8', cloth: '#8a5a3a', clothDark: '#6a3a22', glasses: true, height: 1.72 },
};
const KX = 0, CX = 100, TX = 300;
const YOU_K = [KX + .45, -.75], MOM_K = [KX - 1.3, -1.45];
const YOU_C = [CX - 1.45, -1.9], TEA_C = [CX + 1.7, -2.6], DOOR_C = CX - 2.75;
const G = [TX, -4];                      // the giant's feet in the schoolyard
const FR0 = [TX + 4.2, -1.2], FR1 = [TX + 1.6, -2.4];
const REP = [TX + 2.3, 1.4];
const SCI = [[TX - 2.6, 3.2], [TX - 1.5, 3.7], [TX - .4, 3.15]];
const GI0 = [TX + 4.4, 7.6], GI1 = [TX + 1.5, 3.6];
const PEOPLE = [['p1', -5.5, 3.5], ['p2', 5.2, 2.6], ['p3', -8.5, 6.5], ['p4', 7.8, 5.8], ['p5', -3.6, 8.2]];

// ---------------------------------------------------------------- the growth
let POPS = [];                           // [t, from, to]
const backOut = k => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; };
function heightAt(t) {
  if (t < T(11) - .25) return 10 + 20 * backOut(lin(t, -.12, .55));          // the hook: already exploding at frame 0
  let h = 1.5; for (const [p, a, b] of POPS) if (t >= p) h = a + (b - a) * backOut(lin(t, p, p + .5));
  return h;
}
const shownH = t => { if (t < T(11) - .25) return heightAt(t); let h = 1.5; for (const [p, , b] of POPS) if (t >= p + .1) h = b; return h; };
const lies = t => POPS.filter(([p]) => t >= p).length;

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 50, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 50, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
function cameraPath() {
  const k = [
    // hook (town): you explode from 10 m to 30 m, people run, a helicopter swings in
    K(0, [TX + 9, 1.6, 23], [TX, 15, -4], 62, { creep: .02 }),
    K(T(11) - .3, [TX + 12, 6, 30], [TX, 17, -4], 60, { dur: T(11) - .9 }),
    // kitchen: mom asks, you taste, "I love it", POP, your head hits the ceiling
    W_(T(11) - .05, [KX + .1, 1.45, 3.2], [KX - .35, 1.25, -1.0], 52, { creep: .05 }),
    K(T(14) + .5, [KX - .55, 1.5, 1.55], [KX - 1.15, 1.35, -1.4], 46, { dur: 1.0 }),
    W_(T(19) - .05, [KX + .75, 1.4, 2.1], [YOU_K[0], 1.2, YOU_K[1]], 50),
    K(T(23) + .2, [KX + .55, 1.25, 2.95], [YOU_K[0], 1.85, YOU_K[1]], 58, { dur: .8 }),
    // class: the teacher wants your homework, "My dog ate it", POP, taller than the door
    W_(T(28) - .05, [CX + 1.4, 1.9, 3.7], [CX - .3, 1.75, -1.8], 56, { creep: .04 }),
    W_(T(35) - .05, [CX - .2, 2.1, 1.9], [YOU_C[0], 2.05, YOU_C[1]], 52),
    K(T(40) + .2, [CX + .6, 2.1, 4.3], [CX - 1.6, 2.25, -1.8], 60, { dur: .8 }),
    // "Easy fix, right? Just stop lying."
    W_(T(45) - .05, [CX - 1.0, 2.75, 2.5], [YOU_C[0], 2.95, YOU_C[1]], 50, { creep: .08 }),
    // town (schoolyard): your friend's new haircut
    W_(T(51) - .05, [TX + 4.6, 2.2, 8.5], [TX + .9, 2.0, -3.0], 52, { creep: .04 }),
    K(T(60) + .3, [TX + 2.6, 1.45, 2.4], [FR1[0], 1.2, FR1[1]], 46, { dur: 1.1 }),
    W_(T(61) - .05, [TX + 1.0, 2.6, 1.4], [G[0], 2.9, G[1]], 50, { creep: .06 }),
    // POP: ten meters
    K(T(66) + .4, [TX + 6.5, 3, 15], [TX, 7, -4], 58, { dur: .9 }),
    K(T(74) - .3, [TX + 5.5, 3.5, 13], [TX, 7.2, -4], 56, { dur: T(74) - T(67) - .8 }),
    // the reporter at your feet
    W_(T(74) - .05, [REP[0] + 2.4, .95, REP[1] + 4.6], [TX + .3, 6.2, -4], 62, { creep: .03 }),
    W_(T(80) - .1, [TX + .3, 7.2, 6.2], [TX, 8.4, -4], 46),
    // POP: thirty meters, helicopters
    K(T(82) + 1.0, [TX + 7, 14, 25], [TX, 21, -4], 58, { dur: 1.3 }),
    K(T(88) - .3, [TX + 3, 18, 22], [TX, 23, -4], 54, { dur: T(88) - T(83) - 1.2 }),
    // the scientists at your feet
    W_(T(88) - .05, [TX - 1.3, 1.45, 8.6], [TX - 1.4, 1.5, 2.8], 52, { creep: .05 }),
    K(T(99) + .2, [TX - .6, 1.0, 9.6], [TX - .9, 4.2, -2], 60, { dur: 1.0 }),
    // a girl walks up with a microphone
    W_(T(100) - .05, [TX + 5.8, .95, 12.5], [TX + .8, 7.5, -4], 62, { creep: .03 }),
    W_(T(112) - .05, [GI1[0] + .9, 1.05, GI1[1] + 3.0], [GI1[0], 1.1, GI1[1]], 46, { creep: .08 }),
    // you open your mouth
    W_(T(120) - .05, [TX + .4, 24.6, 17], [TX, 25.2, -4], 42, { creep: .06 }),
    // "...No." POP: above the clouds
    K(T(126) + .9, [TX + .8, 74, 112], [TX, 75, -4], 52, { dur: 1.2 }),
    K(DUR, [TX + .4, 70, 92], [TX, 74, -4], 46, { dur: DUR - T(126) - 1.0 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- textures and props
const emis = (r, g, b) => new THREE.MeshBasicMaterial({ color: HDR(r, g, b) });
function screenCard(w, h, pw, draw, { gain = 1.1 } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), side: THREE.DoubleSide, transparent: true, alphaTest: .05 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.userData.noShadow = true; draw(g, c.width, c.height); t.needsUpdate = true; return mesh;
}
function tileTex(a, b, n = 8) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) if ((x + y) % 2) g.fillRect(x * 128, y * 128, 128, 128); return tx(c, [n, n]); }
function stripeTex(a, b, rep = [3, 1]) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 24, 256); return tx(c, rep); }
function grassTex() { const [c, g] = cv(512, 512); g.fillStyle = D('#7ac04a'); g.fillRect(0, 0, 512, 512); const R = rng(3);
  for (let i = 0; i < 2500; i++) { g.fillStyle = D(R() < .5 ? '#6ab03e' : '#8ad05a', .8); g.fillRect(R() * 512, R() * 512, 3, 3); } return tx(c, [60, 60]); }
function asphaltTex(rep) { const [c, g] = cv(256, 256); g.fillStyle = D('#8a8e96'); g.fillRect(0, 0, 256, 256); const R = rng(8);
  for (let i = 0; i < 900; i++) { g.fillStyle = D(R() < .5 ? '#80848c' : '#969aa2', .8); g.fillRect(R() * 256, R() * 256, 2, 2); } return tx(c, rep); }
function windowsTex(wall, glass, cols, rows, frame = '#f4f0e8') { const [c, g] = cv(512, 512); g.fillStyle = D(wall); g.fillRect(0, 0, 512, 512);
  const cw = 512 / cols, rh = 512 / rows; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { g.fillStyle = D(frame); g.fillRect(x * cw + cw * .18, y * rh + rh * .2, cw * .64, rh * .58); g.fillStyle = D(glass); g.fillRect(x * cw + cw * .23, y * rh + rh * .26, cw * .54, rh * .46); }
  return tx(c); }
function windowView() { const [c, g] = cv(512, 384); const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#6ab8f4'); gr.addColorStop(1, '#d8f0ff'); g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
  g.fillStyle = '#5aa84a'; g.fillRect(0, 290, 512, 94); g.fillStyle = '#4a9a3a'; for (const x of [60, 200, 380, 470]) { g.beginPath(); g.arc(x, 270, 50, 0, 6.29); g.fill(); }
  g.fillStyle = '#ffffff'; for (const [x, y] of [[120, 80], [330, 60]]) { g.beginPath(); g.arc(x, y, 30, 0, 6.29); g.arc(x + 35, y + 6, 24, 0, 6.29); g.arc(x - 30, y + 8, 20, 0, 6.29); g.fill(); } return tx(c); }
function crackTex() { const [c, g] = cv(256, 256); g.clearRect(0, 0, 256, 256); g.strokeStyle = 'rgba(40,30,40,.9)'; g.lineCap = 'round'; const R = rng(11);
  for (let k = 0; k < 9; k++) { let x = 128, y = 128, a = k / 9 * 6.28 + R() * .4; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) { a += (R() - .5) * .9; x += Math.cos(a) * 18; y += Math.sin(a) * 18; g.lineTo(x, y); g.lineWidth = 4 - s * .5; } g.stroke(); }
  return tx(c); }
function boardTex() { const [c, g] = cv(1024, 384); g.fillStyle = D('#2a5a3a'); g.fillRect(0, 0, 1024, 384); g.strokeStyle = '#8a5a3a'; g.lineWidth = 24; g.strokeRect(0, 0, 1024, 384);
  g.fillStyle = 'rgba(240,240,230,.9)'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.fillText('HOMEWORK DUE', 512, 140); g.fillText('TODAY!', 512, 230);
  g.font = '700 44px Arial'; g.textAlign = 'left'; g.fillText('2 + 2 = 4', 60, 330); g.fillText('H₂O', 820, 330); return tx(c); }
function cloudTex() { const [c, g] = cv(1024, 1024); g.fillStyle = D('#c8d8ee'); g.fillRect(0, 0, 1024, 1024); const R = rng(21);
  for (let i = 0; i < 260; i++) { const x = R() * 1024, y = R() * 1024, r = 30 + R() * 90; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, D('#ffffff', .95)); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); }
  for (let i = 0; i < 120; i++) { const x = R() * 1024, y = R() * 1024, r = 20 + R() * 50; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, D('#c8d4e8', .35)); gr.addColorStop(1, 'rgba(200,212,232,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); }
  return tx(c, [3, 3]); }
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }

// ---------------------------------------------------------------- KITCHEN (x 0)
function buildKitchen(scene) {
  const { g, L } = newSet(scene, 'kit'), x = KX, CH = 2.5;
  plane(6, 6, painted(tileTex('#f2e6d0', '#d8c4a8', 6)), x, 0, 0, g, { rx: -Math.PI / 2 });
  plane(6, CH, painted(stripeTex('#fbe8a8', '#f6dc90', [4, 1])), x, CH / 2, -2.5, g);
  for (const s of [-1, 1]) plane(6, CH, painted(stripeTex('#fbe8a8', '#f6dc90', [4, 1])), x + s * 3, CH / 2, .5, g, { ry: -s * Math.PI / 2 });
  plane(6, 6, flat('#fff8ec'), x, CH, .5, g, { rx: Math.PI / 2 });
  // window over the sink
  const win = plane(1.5, 1.0, new THREE.MeshBasicMaterial({ map: windowView(), color: HDR(1.15, 1.15, 1.15) }), x + 1.3, 1.55, -2.48, g); win.userData.noShadow = true;
  box(1.62, .08, .1, flat('#ffffff'), x + 1.3, 2.08, -2.45, g); box(1.62, .08, .14, flat('#ffffff'), x + 1.3, 1.02, -2.43, g); box(.06, 1.0, .08, flat('#ffffff'), x + 1.3, 1.55, -2.45, g);
  // counters, cabinets, stove, fridge
  box(5.4, .9, .65, flat('#e8eef4'), x, .45, -2.15, g); box(5.4, .06, .7, flat('#8a6a4a'), x, .92, -2.15, g);
  for (let i = 0; i < 6; i++) box(.02, .7, .02, flat('#9aa6b8'), x - 2.4 + i * .9, .5, -1.81, g);
  box(.9, .02, .6, flat('#1a1a22'), x - 1.3, .955, -2.12, g);
  for (const dx of [-.2, .2]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.13, .015, 6, 18), emis(1.6, .4, .2)); r.rotation.x = Math.PI / 2; r.position.set(x - 1.3 + dx, .97, -2.12); g.add(r); }
  const pot = cyl(.26, .24, .34, flat('#c8ccd8'), x - 1.4, 1.14, -2.12, g, 20);
  const soup = new THREE.Mesh(new THREE.CircleGeometry(.24, 20), emis(.55, 1.0, .25)); soup.rotation.x = -Math.PI / 2; soup.position.set(x - 1.4, 1.3, -2.12); g.add(soup);
  dyn.steam = [0, 1, 2].map(i => glow(scene, [x - 1.4, 1.5, -2.1], '#d8ffb0', .35, 0));
  box(.9, 2.05, .7, flat('#f4f6fa'), x - 2.45, 1.02, -2.1, g); box(.04, .5, .04, flat('#9aa6b8'), x - 2.05, 1.45, -1.74, g);
  box(5.4, .7, .4, flat('#e8eef4'), x + .3, 2.0, -2.3, g);
  // table, plates, a bowl of green soup in front of you
  box(1.5, .06, .95, flat('#c8884a'), YOU_K[0], .76, YOU_K[1] + .55, g);
  for (const sx of [-.65, .65]) for (const sz of [-.4, .4]) box(.06, .74, .06, flat('#8a5a3a'), YOU_K[0] + sx, .37, YOU_K[1] + .55 + sz, g);
  const bowl = cyl(.15, .1, .09, flat('#ffffff'), YOU_K[0], .83, YOU_K[1] + .75, g, 18);
  const bs = new THREE.Mesh(new THREE.CircleGeometry(.13, 18), emis(.5, .95, .22)); bs.rotation.x = -Math.PI / 2; bs.position.set(YOU_K[0], .875, YOU_K[1] + .75); g.add(bs);
  // the crack in the ceiling where your head hits
  const ck = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, depthWrite: false, opacity: 0 }));
  ck.rotation.x = Math.PI / 2; ck.position.set(YOU_K[0], CH - .005, YOU_K[1]); ck.userData.noShadow = true; g.add(ck); dyn.crack = ck;
  dyn.dust = [0, 1, 2, 3, 4].map(() => glow(scene, [0, 0, 0], '#f4ead8', .12, 0));
  box(.5, .04, .5, emis(1.05, 1.02, .95), x, CH - .03, -.3, g);
  L.add(pointKey('#fff4e0', 4, [x + .4, 2.3, 1.2], { far: 10 }), new THREE.HemisphereLight('#fffaf0', '#d8c8a8', 1.5));
  shadows(g);
}

// ---------------------------------------------------------------- CLASS (x 100)
function buildClass(scene) {
  const { g, L } = newSet(scene, 'cls'), x = CX, CH = 4.2;
  plane(8, 8, painted(tileTex('#d8c8a8', '#c8b490', 8)), x, 0, 0, g, { rx: -Math.PI / 2 });
  plane(8, CH, flat('#bfe0c8'), x, CH / 2, -3.5, g);
  for (const s of [-1, 1]) plane(8, CH, flat('#b0d4ba'), x + s * 4, CH / 2, .5, g, { ry: -s * Math.PI / 2 });
  plane(8, 8, flat('#f8f8f2'), x, CH, .5, g, { rx: Math.PI / 2 });
  box(8, 1.0, .04, flat('#8ab89a'), x, .5, -3.47, g);
  plane(3.4, 1.28, painted(boardTex()), x + 1.2, 1.9, -3.45, g);
  // the door (2.1 m) next to you
  box(1.05, 2.1, .08, flat('#a8683a'), DOOR_C, 1.05, -3.44, g); box(1.2, .1, .1, flat('#ffffff'), DOOR_C, 2.15, -3.42, g);
  for (const s of [-1, 1]) box(.08, 2.15, .1, flat('#ffffff'), DOOR_C + s * .58, 1.07, -3.42, g);
  const kn = new THREE.Mesh(new THREE.SphereGeometry(.04, 10, 8), flat('#e8c048')); kn.position.set(DOOR_C + .36, 1.0, -3.38); g.add(kn);
  box(.42, .3, .02, flat('#ffffff'), DOOR_C, 1.7, -3.39, g);
  // a wall clock and posters
  const ck = cyl(.22, .22, .04, flat('#ffffff'), x - .4, 3.1, -3.46, g, 24); ck.rotation.x = Math.PI / 2;
  for (const [px, col] of [[x + 3.2, '#f2a03a'], [x - .4, '#5a9ae8']]) if (px > x) box(.7, .9, .02, flat(col), px, 2.2, -3.46, g);
  // teacher's desk, student desks
  box(1.4, .08, .7, flat('#9a6a3a'), TEA_C[0] + .4, .78, TEA_C[1] + .9, g); box(1.36, .74, .05, flat('#8a5a2a'), TEA_C[0] + .4, .39, TEA_C[1] + 1.22, g);
  for (const [dx, dz] of [[-.2, .2], [1.4, .2], [-.2, 1.5], [1.4, 1.5]]) { box(.8, .05, .55, flat('#d8a868'), x + dx, .68, dz, g); for (const s of [-1, 1]) box(.05, .66, .5, flat('#6a6a72'), x + dx + s * .36, .34, dz, g); }
  for (const z of [-2, 1]) box(.9, .04, .4, emis(1.6, 1.6, 1.55), x, CH - .03, z, g);
  // windows on the right wall
  for (const z of [-2.2, -.4]) { const w = plane(1.3, 1.5, new THREE.MeshBasicMaterial({ map: windowView(), color: HDR(1.15, 1.15, 1.15) }), x + 3.97, 2.2, z, g, { ry: -Math.PI / 2 }); w.userData.noShadow = true; }
  L.add(pointKey('#fffaf0', 7, [x + .4, 3.8, 1.2], { far: 12 }), new THREE.HemisphereLight('#f8fcff', '#c8c0a8', 1.5));
  shadows(g);
}

// ---------------------------------------------------------------- TOWN (x 300)
function makeHeli(g, col) {
  const h = new THREE.Group(); g.add(h);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 12), flat(col)); body.scale.set(1.5, .9, .9); h.add(body);
  const gl = new THREE.Mesh(new THREE.SphereGeometry(.8, 12, 10), flat('#5a8ab8')); gl.scale.set(1, .7, .9); gl.position.set(-1.0, .15, 0); h.add(gl);
  box(3.6, .3, .3, flat(col), 2.6, .2, 0, h); box(.1, .9, .5, flat(col), 4.3, .6, 0, h);
  const rot = new THREE.Group(); rot.position.y = 1.15; h.add(rot); box(7, .05, .25, flat('#1a1a1e'), 0, 0, 0, rot); box(.25, .05, 7, flat('#1a1a1e'), 0, 0, 0, rot); h.rot = rot;
  for (const s of [-1, 1]) box(2.4, .08, .08, flat('#1a1a1e'), 0, -1.1, s * .6, h);
  return h;
}
function tree(g, x, z, s = 1) { cyl(.18 * s, .24 * s, 2 * s, flat('#7a5232'), x, s, z, g, 8);
  for (const [dx, dy, r] of [[0, 2.6, 1.3], [.7, 2.2, .9], [-.7, 2.3, .95]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r * s, 12, 10), flat('#4aa040')); b.position.set(x + dx * s, dy * s, z); g.add(b); } }
function buildTown(scene) {
  const { g, L } = newSet(scene, 'town'), x = TX;
  const sky = skyDome(300, [[0, '#3a8ae8'], [.5, '#6ab4f4'], [.85, '#bfe4ff'], [1, '#e8f6ff']]); sky.position.set(x, -5, 0); g.add(sky);
  plane(560, 560, painted(grassTex()), x, 0, 0, g, { rx: -Math.PI / 2 });
  // the schoolyard and the road
  plane(34, 22, painted(asphaltTex([6, 4])), x, .01, -4, g, { rx: -Math.PI / 2 });
  for (const [cx_, cz] of [[-6, -6], [6, -2]]) { const r = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.75, 32), flat('#f4f4f4')); r.rotation.x = -Math.PI / 2; r.position.set(x + cx_, .02, cz); g.add(r); }
  plane(560, 7, painted(asphaltTex([80, 1])), x, .012, 14, g, { rx: -Math.PI / 2 });
  for (let k = -40; k <= 40; k++) plane(2, .2, flat('#f4f4f4'), x + k * 6, .02, 14, g, { rx: -Math.PI / 2 });
  for (const z of [10, 18]) box(560, .15, 1.6, flat('#c8c8c8'), x, .075, z, g);
  // the school (3 floors) behind the yard
  const sw = painted(windowsTex('#e8a878', '#8ac8f0', 8, 3));
  box(34, 11, 8, sw, x, 5.5, -20, g); box(35, .6, 9, flat('#a84a3a'), x, 11.3, -20, g);
  box(5, 3.2, .3, flat('#6a3a2a'), x, 1.6, -15.9, g);
  const sg = screenCard(8, 1.4, 800, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1a3a8a'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#1a3a8a'; c.font = `900 ${h * .6}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SCHOOL', w / 2, h / 2 + 4); });
  sg.position.set(x, 9.2, -15.9); g.add(sg);
  // a fence around the yard
  for (let k = -16; k <= 16; k += 2) { box(.08, 1.2, .08, flat('#e8e8e8'), x + k, .6, 7, g); }
  box(32, .06, .06, flat('#e8e8e8'), x, 1.1, 7, g); box(32, .06, .06, flat('#e8e8e8'), x, .5, 7, g);
  // city blocks around (none in front of the camera's side)
  const R = rng(9), cols = [['#f0c8a8', '#7ab8e8'], ['#c8d8e8', '#5a8ac8'], ['#f4e0a8', '#7ab0d8'], ['#d8e8c8', '#6aa0c8'], ['#e8d0f0', '#7a9ad8'], ['#f0b8b8', '#7ab8e8']];
  dyn.blocks = [];
  for (let i = 0; i < 46; i++) { const a = -Math.PI * .95 + R() * Math.PI * .9, r = 34 + R() * 90, bx = x + Math.cos(a) * r, bz = -4 + Math.sin(a) * r;
    if (bz > 4) continue; const h = 12 + R() * 30, w = 8 + R() * 8, d = 8 + R() * 6, [wc, gc] = cols[Math.floor(R() * cols.length)];
    const m = painted(windowsTex(wc, gc, 4, Math.max(3, Math.round(h / 4)))); const b = box(w, h, d, m, bx, h / 2, bz, g); b.rotation.y = R() * .5; dyn.blocks.push(b); }
  for (const [bx, bz, h] of [[-26, -8, 18], [27, -10, 24], [-34, 4, 14], [36, 2, 16]]) box(10, h, 10, painted(windowsTex('#e8e0d0', '#7ab0e0', 4, Math.round(h / 4))), x + bx, h / 2, bz, g);
  for (let k = -7; k <= 7; k++) { if (Math.abs(k) < 4) continue; tree(g, x + k * 4.2, 9.2, 1.1); }
  for (const [tx_, tz] of [[-14, -12], [14, -12], [-18, 0], [18, 2]]) tree(g, x + tx_, tz, 1.4);
  // houses across the road
  for (let k = -4; k <= 4; k++) { const hx = x + k * 9, col = ['#f4d0a0', '#c8e0f4', '#f4c8c8', '#d8f0c8'][(k + 8) % 4];
    box(6, 4.5, 6, flat(col), hx, 2.25, 40, g); const rf = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.4, 4), flat('#b84a3a')); rf.rotation.y = Math.PI / 4; rf.position.set(hx, 5.7, 40); g.add(rf); }
  // helicopters (news, police, news)
  dyn.helis = [makeHeli(g, '#f4f4f4'), makeHeli(g, '#2a4ab8'), makeHeli(g, '#e8402a')];
  // the cloud sea (only for the end) and puffs
  const cs = new THREE.Group(); g.add(cs); dyn.clouds = cs;
  const cp = plane(560, 560, new THREE.MeshBasicMaterial({ map: cloudTex(), color: HDR(.86, .9, .98) }), x, 58, 0, cs, { rx: -Math.PI / 2 }); cp.userData.noShadow = true;
  const R2 = rng(31), pm = flat('#f4f8ff', { emissive: '#6a7488' });
  for (let i = 0; i < 70; i++) { const a = R2() * 6.28, r = 18 + R2() * 120, px = x + Math.cos(a) * r, pz = -4 + Math.sin(a) * r;
    if (Math.abs(px - x) < 12 && pz > -10 && pz < 70) continue;
    for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(new THREE.SphereGeometry(3 + R2() * 5, 12, 9), pm); b.position.set(px + (R2() - .5) * 9, 58 + R2() * 2.5, pz + (R2() - .5) * 7); b.scale.y = .55; cs.add(b); } }
  dyn.sun = glow(scene, [x - 60, 150, -230], '#fff4c8', 30, 0);
  const sun = new THREE.DirectionalLight('#fff6e0', 1.4); sun.position.set(x - 40, 80, 40); sun.target.position.set(x, 0, -4); L.add(sun, sun.target);
  L.add(new THREE.HemisphereLight('#eaf4ff', '#9ab878', 1.6));
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  POPS = [[T(22), 1.5, 2.5], [T(39), 2.5, 3.5], [T(64), 3.5, 10], [T(81), 10, 30], [T(125), 30, 90]];
  const { scene } = ctx;
  scene.background = new THREE.Color('#8ac8f4');
  buildKitchen(scene); buildClass(scene); buildTown(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.cam = cameraPath();
  dyn.cam.kick(.05, .35); for (const [p] of POPS) dyn.cam.kick(p, .35);

  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['big', 0], ['fun', T(11) - .2], ['tense', T(74)], ['big', T(81)], ['tense', T(100)], ['end', T(125)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'pop', { g: 1.2 }); cue(0, 'boom', { g: .5 }); cue(.1, 'crowd', { dur: T(11) - .4, g: .7 }); cue(.2, 'heli', { dur: T(11) - .4, g: .6 }); cue(.3, 'scream', { g: .7 });
  for (const [p] of POPS) cue(p, 'pop');
  cue(T(125), 'boom', { g: .6 });
  cue(T(14), 'bubble', { dur: 2.5, g: .6 }); cue(T(18), 'gasp', { g: .7 });
  cue(T(25) - .05, 'bonk'); cue(T(25), 'crash', { g: .25 });
  cue(T(28), 'chatter', { dur: 2.0, g: .6 }); cue(T(40), 'gasp');
  cue(T(45) + .1, 'ding'); cue(T(48), 'zip');
  cue(T(51), 'birds', { dur: 5 }); cue(T(60) + .1, 'sparkle'); cue(T(62), 'tick', { dur: .6 });
  cue(T(64) + .1, 'crash', { g: .4 }); cue(T(65), 'crowd', { dur: 3, g: .6 });
  cue(T(67), 'newsjingle'); for (let k = 0; k < 6; k++) cue(T(67) + .3 + k * .26, 'tv', { dur: .25, g: .5 });
  cue(T(74), 'crowd', { dur: T(81) - T(74), g: .35 });
  cue(T(81) + .1, 'crash', { g: .5 }); cue(T(84) - .2, 'heli', { dur: T(100) - T(84) + .2 });
  cue(T(88), 'paper'); cue(T(98), 'sting', { g: .6 });
  cue(T(100), 'steps', { dur: 2.8, g: .6 }); cue(T(112), 'heart', { dur: T(124) - T(112) });
  cue(T(124) + .3, 'gasp'); cue(T(126) + .1, 'wind', { dur: DUR - T(126) - .1 }); cue(T(126) + .3, 'choirhit', { g: .5 });
  cue(T(99) + .9, 'click'); cue(T(130), 'pin'); cue(T(138), 'click');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale, 0); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .2; }
const whereIs = x => x < 50 ? 'kit' : x < 200 ? 'cls' : 'town';
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  if (THUMB) { cam.position.set(TX + 6.5, 1.2, 15); cam.lookAt(TX + .5, 7.5, -4); cam.fov = 60; cam.updateProjectionMatrix(); cp.moving = 0; }
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) s.g.visible = s.L.visible = n === where;
  for (const c of Object.values(cast)) c.hide();
  let look = { focus: 4, coc: 1.6, range: 2.0, sat: 1.18, lift: [.03, .03, .04], bloom: .7, vignette: .24, tint: [1.02, 1.0, .98] };
  const seedOf = n => n.length * 1.7 + n.charCodeAt(0) * .13 + n.charCodeAt(n.length - 1) * .07;
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name];
    if (name !== 'you' && Math.hypot(cam.position.x - x, cam.position.z - z) < 1.0) return c;
    c.show(); stand(c, x, y, z, cam, [1, 1, 1], o.scale || 1);
    const sd = seedOf(name), parts = [talkBody(t, p.mouth || 0, sd)];
    if (o.walk) parts.push(walk(t, o.walk === true ? 1.7 : o.walk, sd)); if (o.run) parts.push(run(t, 2.8, sd));
    for (const r of (o.react || [])) parts.push(react(t, r[0], r[1], r[2] || 1));
    c.draw({ lit: -1, ...alive(t, sd, p, ...parts) }); return c; };
  const bl = seed => blinkAt(t, seed);
  const talk = (a, b, rate = 9) => t > a && t < b ? .35 + .3 * Math.abs(Math.sin(t * rate)) : 0;
  const focusOn = (x, y, z, coc = 1.6, range = 1.6) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const H = heightAt(t), SC = H / 1.5;
  const popR = POPS.filter(([p]) => t > p - .05 && t < p + 1.2).map(([p]) => [p, 'pop', 1.1]);
  if (t < 1.2) popR.push([-.12, 'pop', 1.2]);
  const hook = t < T(11) - .25;

  // ================================================================ KITCHEN
  if (where === 'kit') {
    for (const [i, s] of dyn.steam.entries()) { const u = (t * .45 + i / 3) % 1; s.position.set(KX - 1.4 + Math.sin(t * 2 + i) * .08, 1.4 + u * .7, -2.1); s.material.opacity = .35 * Math.sin(u * Math.PI); s.scale.setScalar(.25 + u * .3); }
    const hit = T(25) - .05;
    dyn.crack.material.opacity = ramp(t, hit, hit + .08);
    for (const [i, d] of dyn.dust.entries()) { const k = t - hit; if (k < 0 || k > 1.4) { d.material.opacity = 0; continue; }
      d.position.set(YOU_K[0] + (i - 2) * .22, 2.45 - k * k * 1.6 - k * .2, YOU_K[1] + .1 + (i % 2) * .15); d.material.opacity = .6 * (1 - k / 1.4); d.scale.setScalar(.08 + i * .015); }
    // mom: stirring, asks, then drops the ladle and gasps
    const momShock = t > T(22) + .15;
    put('mom', MOM_K[0], 0, MOM_K[1], { expr: momShock ? 'surprised' : t > T(14) ? 'smile' : 'smile', look: .7, blink: momShock ? 0 : bl(3), mouth: talk(T(14), TE(18)) + (momShock && t < T(22) + 1.2 ? .6 : 0),
      armR: momShock ? [150, 40] : [80 + 20 * Math.sin(t * 5), 60], armL: momShock ? [150, 40] : undefined, propR: momShock ? undefined : 'spoon' }, { react: [[T(22) + .15, 'shock', 1]] });
    // you: taste (yuck), "I love it.", POP, bonk
    const yuck = t > T(17) && t < T(19), lie = t > T(19) - .05 && t < T(22);
    put('you', YOU_K[0], 0, YOU_K[1], { expr: t > T(22) ? 'surprised' : lie ? 'grin' : yuck ? 'worried' : 'neutral', look: t > T(22) ? .2 : -.5, lookY: t > T(23) ? .5 : 0, blink: bl(2),
      sweat: yuck || lie || t > T(22) ? 1 : 0, mouth: talk(T(19), TE(21)), propR: t > T(15) && t < T(22) ? 'spoon' : undefined, armR: t > T(15) && t < T(22) ? [150, 140 - (yuck ? 30 : 0)] : undefined,
      tilt: t > hit && t < hit + .5 ? 10 * Math.sin((t - hit) * 30) * (1 - (t - hit) / .5) : 0 }, { scale: SC, react: [...popR, [hit, 'shake', .5]] });
    focusOn(YOU_K[0], 1.2, YOU_K[1], 1.4, 2.2);
  }
  // ================================================================ CLASS
  else if (where === 'cls') {
    const pop2 = T(39);
    put('teacher', TEA_C[0], 0, TEA_C[1], { expr: t > pop2 + .1 ? 'surprised' : t > T(35) ? 'angry' : 'focused', look: -.8, blink: bl(5), mouth: t < pop2 ? talk(T(30), TE(34)) : 0,
      armR: t < pop2 ? [100, 10] : [150, 40], armL: t > pop2 + .1 ? [150, 40] : undefined }, { react: [[pop2 + .1, 'shock', 1]] });
    const kids = [['k1', CX - .2, .55], ['k2', CX + 1.4, .55], ['k3', CX - .2, 1.85], ['k4', CX + 1.4, 1.85]];
    for (const [i, [n, kx, kz]] of kids.entries()) { const turned = t > pop2 + .15 + i * .07;
      put(n, kx, 0, kz, { back: !turned && t < T(45), expr: turned ? (i % 2 ? 'surprised' : 'laugh') : 'neutral', look: -.7, lookY: turned ? .5 : 0, blink: bl(10 + i), armR: turned && i % 2 === 0 ? [140, 20] : undefined }, { react: turned ? [[pop2 + .15 + i * .07, 'shock', .8]] : [] }); }
    const smug = t > T(35) - .05 && t < pop2;
    put('you', YOU_C[0], 0, YOU_C[1], { expr: t > T(45) ? (t > T(48) ? 'smile' : 'proud') : t > pop2 ? 'surprised' : smug ? 'smug' : 'worried', look: t > T(45) ? .15 : .5, lookY: t > pop2 && t < T(45) ? .3 : 0, blink: bl(2),
      sweat: t > T(32) && t < T(47) ? 1 : 0, mouth: talk(T(35), TE(38)), shush: t > T(48) ? ramp(t, T(48), T(48) + .3) : 0, noArmR: t > T(48), armL: smug ? [40, 50] : undefined },
      { scale: SC, react: [...popR, [T(45) + .1, 'nod', .9]] });
    focusOn(YOU_C[0], 2, YOU_C[1], 1.2, 2.6);
  }
  // ================================================================ TOWN
  else {
    const fine = t > T(126);
    dyn.clouds.visible = fine || cam.position.y > 50;
    dyn.sun.material.opacity = fine ? .5 : 0;
    // helicopters circle your head once you're big
    const heliOn = hook || t > T(84) - .4;
    for (const [i, hl] of dyn.helis.entries()) { hl.visible = heliOn && !(fine && t > T(126) + .6);
      const a = t * (.35 + i * .04) + i * 2.1, hh = Math.min(H, 32) * (.72 + i * .07), r = Math.min(H, 32) * .5 + 5 + i * 2;
      hl.position.set(G[0] + Math.cos(a) * r, hh + Math.sin(t * 1.3 + i) * .6, G[1] + Math.sin(a) * r * .8 + 2);
      hl.rotation.set(0, -a, .14); hl.rot.rotation.y = t * 32 + i; }
    // you (the giant)
    const gl = t > T(82) && t < T(88), sci = t > T(88) && t < T(100), girlQ = t > T(100) && t < T(120);
    let yExpr = 'worried', yLook = 0, yLookY = 0, yArmR, yArmL, ySweat = 1, yMouth = 0;
    if (hook) { yExpr = 'surprised'; yLook = Math.sin(t * 3) * .5; yArmR = [150 + 20 * Math.sin(t * 9), 40]; yArmL = [150 + 20 * Math.sin(t * 9 + 1), 40]; }
    else if (t < T(61)) { yExpr = t > T(60) ? 'surprised' : 'smile'; yLook = .55; ySweat = t > T(60) ? .8 : 0; }
    else if (t < T(64)) { yExpr = t > T(63) ? 'grin' : 'worried'; yLook = .45; yMouth = talk(T(61), TE(63)); }
    else if (t < T(74)) { yExpr = t < T(66) + .6 ? 'surprised' : 'worried'; yLook = .2; yLookY = -.25; }
    else if (t < T(81)) { yExpr = t > T(80) ? 'smug' : 'worried'; yLook = .4; yLookY = -.45; yMouth = talk(T(80), TE(80) + .1); }
    else if (t < T(88)) { yExpr = t < T(82) + .6 ? 'surprised' : 'worried'; yLook = Math.sin(t * 1.6) * .8; yArmR = gl ? [150 + 25 * Math.sin(t * 6), 70] : undefined; }
    else if (sci) { yExpr = 'worried'; yLook = -.3; yLookY = -.5; }
    else if (girlQ) { yExpr = t > T(112) ? 'worried' : 'neutral'; yLook = .35; yLookY = -.5; }
    else if (t < T(125)) { yExpr = t > T(124) ? 'grin' : 'worried'; yLookY = -.3; yMouth = t > T(120) + .4 && t < T(124) ? .25 + .05 * Math.sin(t * 4) : talk(T(124), TE(124) + .05); }
    else { yExpr = t < T(126) + .8 ? 'surprised' : t > T(133) ? 'smile' : 'worried'; yLook = t < T(130) ? Math.sin(t * 1.2) * .6 : 0; ySweat = 1; }
    put('you', G[0], 0, G[1], { expr: yExpr, look: yLook, lookY: yLookY, blink: hook ? 0 : bl(2), sweat: ySweat, mouth: yMouth, armR: yArmR, armL: yArmL },
      { scale: SC, react: [...popR, ...(t > T(120) && t < T(125) ? [[T(120), 'shake', 5]] : [])] });
    // townspeople: run and point (hook, POPs)
    const panic = hook || (t > T(64) && t < T(100));
    for (const [i, [n, dx, dz]] of PEOPLE.entries()) { if (!(hook || (t > T(64) && t < T(125)))) continue;
      const runK = panic ? Math.sin(t * .6 + i) * 1.6 : 0, px = G[0] + dx + (hook ? (dx > 0 ? 1 : -1) * t * 1.2 : runK), pz = G[1] + 4 + dz + (hook ? t * .8 : 0);
      put(n, px, 0, pz, { expr: panic ? (i % 2 ? 'surprised' : 'worried') : 'surprised', look: dx > 0 ? -.6 : .6, lookY: .6, blink: bl(20 + i), sweat: 1, mouth: panic ? .5 : 0,
        armR: !panic || i % 2 ? [150, 30] : undefined, armL: hook && i % 2 === 0 ? [150, 40] : undefined }, { run: hook || (panic && i % 2 === 0) }); }
    // the friend and her new haircut
    if (t > T(51) - .3 && t < T(74)) { const k = ramp(t, T(53), T(57)), fp = [lerp(FR0[0], FR1[0], k), lerp(FR0[1], FR1[1], k)], scared = t > T(64) + .1;
      put('friend', fp[0] + (scared ? ramp(t, T(64) + .3, T(66)) * 1.2 : 0), 0, fp[1], { expr: scared ? 'surprised' : t > T(63) ? 'laugh' : 'proud', look: -.6, lookY: scared ? .7 : .35, blink: bl(7),
        mouth: t > T(63) && t < T(64) + .4 ? .5 : 0, armR: t > T(56) && t < T(61) ? [165, 120] : scared ? [150, 30] : undefined, armL: scared ? [150, 30] : undefined },
        { walk: k > 0 && k < 1, react: [[T(64) + .1, 'shock', 1], [T(60) + .1, 'pop', .8]] }); }
    // the reporter
    if (t > T(70) && t < T(88)) put('reporter', REP[0], 0, REP[1], { expr: 'focused', look: -.6, lookY: .6, blink: bl(8), mouth: talk(T(77), TE(79)), propR: 'mic', armR: [150, 150] }, { react: [[T(81) + .1, 'shock', 1]] });
    // the scientists
    if (t > T(84) && t < T(112)) for (const [i, [sx, sz]] of SCI.entries()) { const n = 'sci' + (i + 1);
      put(n, sx, 0, sz, { expr: t > T(98) ? 'proud' : i === 1 ? 'focused' : 'worried', look: .4 - i * .3, lookY: t > T(98) ? .5 : .1, blink: bl(30 + i),
        mouth: i === 1 ? talk(T(89), TE(97)) : 0, propR: i === 0 ? 'paper' : i === 2 ? 'notebook' : undefined, armR: i === 1 && t > T(98) ? [160, 20] : i === 0 || i === 2 ? [100, 100] : undefined }, { react: [[T(98) + .1, 'nod', 1]] }); }
    // the girl with the microphone
    if (t > T(100) - .3 && t < T(126)) { const k = ramp(t, T(100) + .2, T(111)), gp = [lerp(GI0[0], GI1[0], k), lerp(GI0[1], GI1[1], k)];
      put('girl', gp[0], 0, gp[1], { expr: t > T(124) + .2 ? 'smile' : t > T(112) ? 'focused' : 'neutral', look: -.55, lookY: .7, blink: bl(9), mouth: talk(T(112), TE(119)),
        propR: 'mic', armR: t > T(108) ? [150, 150] : [60, 100] }, { walk: k > 0 && k < 1 ? 1.5 : false, react: [[T(124) + .2, 'pop', 1]] }); }
    if (fine) { look.tint = [1.03, 1.02, 1.0]; look.bloom = .9; look.sat = 1.12; focusOn(G[0], H * .85, G[1], 1.0, 30); }
    else if (t > T(112) && t < T(120)) focusOn(GI1[0], 1.1, GI1[1], 1.8, 1.4);
    else if (sci) focusOn(SCI[1][0], 1.4, SCI[1][1], 1.4, 3);
    else focusOn(G[0], Math.min(H * .7, 6), G[1], 1.0, 40);
  }
  if (cp.moving > .15) look.blur = 16;
  // a white flash on every POP
  const fl = Math.max(0, ...POPS.map(([p]) => 1 - Math.abs(t - p - .03) / .12), 1 - t / .1);
  if (fl > 0) look.flash = .22 * fl;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
function drawTV(g, x, y, w, h, s, i, a, t) {
  const cols = ['#e8402a', '#2a6ae8', '#f2a030', '#2ab06a', '#9a5ae8', '#e84a9a'], names = ['USA', 'JAPAN', 'BRAZIL', 'FRANCE', 'INDIA', 'TÜRKİYE'];
  g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate((i % 2 ? .04 : -.04)); g.fillStyle = '#1a1a22'; g.strokeStyle = '#120c20'; g.lineWidth = 8 * s; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 18 * s); g.fill(); g.stroke();
  const iw = w - 28 * s, ih = h - 28 * s; g.save(); g.beginPath(); g.rect(-iw / 2, -ih / 2, iw, ih); g.clip();
  const gr = g.createLinearGradient(0, -ih / 2, 0, ih / 2); gr.addColorStop(0, '#6ab4f4'); gr.addColorStop(1, '#d8f0ff'); g.fillStyle = gr; g.fillRect(-iw / 2, -ih / 2, iw, ih);
  g.fillStyle = '#c8b8a8'; for (let k = 0; k < 6; k++) g.fillRect(-iw / 2 + k * iw / 6 + 4 * s, ih * .12 - (k % 3) * 10 * s, iw / 6 - 8 * s, ih * .4);
  g.fillStyle = '#7ac04a'; g.fillRect(-iw / 2, ih * .3, iw, ih * .2);
  eggFace(g, 0, -ih * .08, ih * .2, { hair: '#3a2416', cloth: '#2a8ae8' });
  g.fillStyle = '#2a8ae8'; g.fillRect(-ih * .16, ih * .18, ih * .32, ih * .14);
  g.fillStyle = cols[i]; g.fillRect(-iw / 2, ih / 2 - ih * .24, iw, ih * .24); g.fillStyle = '#ffffff'; g.font = `900 ${ih * .14}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('BREAKING: GIANT KID', 0, ih / 2 - ih * .12);
  g.fillStyle = '#ff2a2a'; g.beginPath(); g.roundRect(-iw / 2 + 8 * s, -ih / 2 + 8 * s, 70 * s, 30 * s, 6 * s); g.fill(); g.fillStyle = '#fff'; g.font = `900 ${18 * s}px ${FONT}`; g.fillText('LIVE', -iw / 2 + 43 * s, -ih / 2 + 24 * s);
  g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.roundRect(iw / 2 - 140 * s, -ih / 2 + 8 * s, 132 * s, 30 * s, 6 * s); g.fill(); g.fillStyle = '#fff'; g.fillText(names[i], iw / 2 - 74 * s, -ih / 2 + 24 * s);
  g.restore(); g.restore();
}
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { if (a <= 0) return; g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.4 - .4 * Math.min(1, k * 5), a: Math.min(1, k * 12, (1 - k) * 4) }; };
  const win = (a, b, fi = 6, fo = 5) => Math.min(1, (t - a) * fi, (b - t) * fo);
  // the title, on screen from frame 0
  if (t < T(11) - .1) { const a = Math.min(1, (T(11) - .1 - t) * 5);
    txt('WHAT IF EVERY LIE', Wd * .5, H * .15, 76, '#ffffff', a); txt('MADE YOU TALLER?', Wd * .5, H * .212, 80, '#ffd23a', a); }
  // POP!
  { const p = pop(0, .9); if (p) txt('POP!', Wd * .5, H * .37, 150 * p.sc, '#ff5aa8', p.a, -.08); }
  for (const [i, [pp]] of POPS.entries()) { const p = pop(pp, .9); if (p) txt(i === 4 ? 'POP!!!' : 'POP!', Wd * .5, H * .37, (130 + i * 12) * p.sc, '#ff5aa8', p.a, i % 2 ? .08 : -.08); }
  { const p = pop(T(25) - .05, .8); if (p) txt('BONK!', Wd * .7, H * .3, 100 * p.sc, '#ffd23a', p.a, .15); }
  if (t > T(17) && t < T(19)) txt('🤢', Wd * .62, H * .42, 110, '#ffffff', win(T(17), T(19)));
  if (t > T(40) + .2 && t < T(45) - .1) { const a = win(T(40) + .2, T(45) - .1); txt('TALLER THAN', Wd * .5, H * .58, 56, '#ffffff', a); txt('THE DOOR 🚪', Wd * .5, H * .63, 66, '#ffd23a', a); }
  { const p = pop(T(45) + .05, 1.4); if (p) txt('EASY.', Wd * .5, H * .3, 110 * p.sc, '#5af0c0', p.a, -.05); }
  if (t > T(59) && t < T(61) + .2) txt('NEW HAIRCUT ✨', Wd * .5, H * .3, 70, '#7af03a', win(T(59), T(61) + .2), -.04);
  // every TV on Earth
  if (t > T(67) && t < T(74) + .2) { const a0 = win(T(67), T(74) + .2, 8, 6);
    for (let i = 0; i < 6; i++) { const ti = T(67) + .1 + i * .26; if (t < ti) continue; const k = Math.min(1, (t - ti) * 6), sc = 1 + .3 * (1 - k);
      const col = i % 2, row = Math.floor(i / 2), w = 430 * s * sc, h = 300 * s * sc; drawTV(g, Wd * (col ? .73 : .27), H * (.2 + row * .17), w, h, s * sc, i, a0 * k, t); } }
  if (t > T(74) + .2 && t < T(81)) { const a = win(T(74) + .2, T(81)); g.save(); g.globalAlpha = a; g.fillStyle = '#e8302a'; g.fillRect(0, H * .585, Wd * .62, 70 * s); g.fillStyle = '#ffffff'; g.fillRect(Wd * .62, H * .585, Wd * .38, 70 * s);
    g.font = `900 ${40 * s}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText('🔴 LIVE  GIANT KID', 24 * s, H * .585 + 36 * s); g.fillStyle = '#e8302a'; g.fillText('10 M TALL', Wd * .64, H * .585 + 36 * s); g.restore(); }
  if (t > T(98) && t < T(100)) { const a = win(T(98), T(100)); txt('THE CURE:', Wd * .5, H * .3, 64, '#ffffff', a); txt('THE TRUTH', Wd * .5, H * .36, 96, '#5af0c0', a); }
  if (t > T(126) + .3 && t < T(130)) txt('ABOVE THE CLOUDS ☁️', Wd * .5, H * .3, 66, '#ffffff', win(T(126) + .3, T(130)));
  // the counters (top right): height and lies
  { const h = shownH(t), n = lies(t), w = 340 * s, x0 = Wd * .955 - w, y0 = H * .05, bump = POPS.some(([p]) => t > p && t < p + .3) || t < .3 ? 1.18 : 1;
    const hs = h >= 10 ? Math.round(h) + ' M' : h.toFixed(1) + ' M';
    g.save(); g.translate(x0 + w / 2, y0 + 52 * s); g.scale(bump, bump); g.fillStyle = 'rgba(18,12,32,.82)'; g.beginPath(); g.roundRect(-w / 2, -52 * s, w, 104 * s, 26 * s); g.fill();
    g.font = `900 ${30 * s}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.fillText('📏 HEIGHT', -w / 2 + 18 * s, -18 * s);
    g.textAlign = 'right'; g.fillStyle = h >= 30 ? '#ff5a5a' : h >= 10 ? '#ffb040' : '#5af0c0'; g.font = `900 ${40 * s}px ${FONT}`; g.fillText(t > T(126) + .1 ? '???' : hs, w / 2 - 18 * s, -16 * s);
    if (t > T(11) - .25) { g.font = `900 ${26 * s}px ${FONT}`; g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.fillText('🤥 LIES', -w / 2 + 18 * s, 26 * s); g.textAlign = 'right'; g.fillStyle = '#ffd23a'; g.fillText(String(n), w / 2 - 18 * s, 26 * s); }
    g.restore(); }
  drawBadge(g, Wd, H, 'WHAT IF #17');
  drawCta(g, t, T(84) + .1, Wd, H, 'Follow, it gets worse', { y: .27 });
  // LIKE at ~70 %
  { const a0 = T(100) + .1, a1 = T(111), clk = a0 + 1.0; if (t > a0 && t < a1) {
    const k = Math.min(1, (t - a0) * 4, (a1 - t) * 5), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .27); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore();
    if (!clicked) { const cx = Wd * .5 + (1 - S(lin(t, a0, clk))) * 220 * s + 120 * s, cy = H * .27 + 60 * s; g.save(); g.globalAlpha = k; g.fillStyle = '#fff'; g.strokeStyle = '#120c20'; g.lineWidth = 5 * s;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 70 * s); g.lineTo(cx + 18 * s, cy + 54 * s); g.lineTo(cx + 34 * s, cy + 84 * s); g.lineTo(cx + 46 * s, cy + 78 * s); g.lineTo(cx + 30 * s, cy + 48 * s); g.lineTo(cx + 52 * s, cy + 48 * s); g.closePath(); g.fill(); g.stroke(); g.restore(); } } }
  // the end: a COMMENT balloon + a small SUBSCRIBE
  if (t > T(130)) { const k = Math.min(1, (t - T(130)) * 5), sc = 1 + .2 * Math.max(0, 1 - (t - T(130)) * 4), bob = Math.sin(t * 4) * 6 * s;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .2 + bob); g.scale(sc * s, sc * s);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-300, -95, 600, 170, 50); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-40, 72); g.lineTo(0, 130); g.lineTo(40, 72); g.closePath(); g.fill(); g.stroke(); g.fillRect(-36, 64, 72, 14);
    g.fillStyle = '#120c20'; g.font = `900 58px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COMMENT 👇', 0, -24);
    g.font = `800 34px ${FONT}`; g.fillStyle = '#e8302a'; g.fillText('your one truth', 0, 32); g.restore();
    if (t > T(138)) { const k2 = Math.min(1, (t - T(138)) * 5), cl = t > T(138) + .8, ps = cl ? 1 + .2 * Math.max(0, 1 - (t - T(138) - .8) * 4) : 1;
      g.save(); g.globalAlpha = k2; g.translate(Wd * .5, H * .3); g.scale(ps * s, ps * s); g.fillStyle = cl ? '#5a5a66' : '#e8302a'; g.strokeStyle = '#120c20'; g.lineWidth = 8;
      g.beginPath(); g.roundRect(-170, -40, 340, 80, 40); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `900 38px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cl ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 3); g.restore(); } }
}
function hook(t) { return t < T(11) - .25; }
