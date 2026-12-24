// ruzgar ("What if you were fourteen, starving, and the whole village called you crazy?") — What If · TRUE STORY, a vertical Short (~62 s).
// William Kamkwamba, Malawi 2001: out of school in a famine, a library book, a windmill from junkyard parts; the neighbors laugh
// ("misala"), his cousin Geoffrey and friend Gilbert help, the bulb lights up, a water pump, green fields, the TED stage in 2007.
// First story with the Toon's 3D facing (turnTo): characters keep a direction in the world and the drawing turns front / 3-4 /
// profile / back with the camera. Sets: VILLAGE (x 0: huts, cracked field, junkyard, school, the tower), LIBRARY (x 100),
// STAGE (x 200). OPENING RULE: frame 0 = your face close, the camera orbiting fast, villagers laughing, dust at the lens.
import * as THREE from 'three';
import { Toon, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { drawBadge } from '/engine/src/engage.js';
import { alive, talkBody, walk, run, react } from '/engine/src/alive.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, pointKey } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'ruzgar';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 62;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
const yawTo = (fx, fz, tx2, tz) => Math.atan2(tx2 - fx, tz - fz);
const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {}, SETS = {};

const KID = (cloth, o = {}) => ({ hat: 'hair', hairColor: '#1a1210', cloth, clothDark: shade(cloth, .7), boots: '#e8e0d0', height: 1.4, ...o });
const AD = (cloth, o = {}) => ({ hat: 'hair', hairColor: '#1a1210', cloth, clothDark: shade(cloth, .7), boots: '#4a3a2a', height: 1.66, ...o });
export const LOOK = {
  you: KID('#d8542a', { pocket: true, height: 1.46 }),
  geoff: KID('#3a7ad8'), gil: KID('#4ab06a', { height: 1.43 }),
  mom: AD('#d8a03a', { hat: 'hood', hatBack: true, hatColor: '#2a8a6a', height: 1.6 }),
  n1: AD('#8a5ac8'), n2: AD('#c84a4a', { hat: 'hood', hatBack: true, hatColor: '#e8c03a' }), n3: AD('#4a8a9a', { beard: '#1a1210', beardLen: .35 }), n4: AD('#7a6a3a'),
  k1: KID('#e8c03a'), k2: KID('#c86aa8', { hat: 'long', hatBack: true }),
  will: AD('#4a6aa8', { height: 1.72, collar: true }),
};
const VX = 0, LX = 100, TX = 200;
const YOU_O = [VX - .7, .3];                         // the opening / tower spot
const TOWER = [VX + 1.4, -2.8], HUT = [VX - 2.3, -3.2], BULB = V(VX - 2.3, 1.55, -1.86);
const FIELD_Z = -5.2, SCHOOL = [VX - 7.2, -4.4], JUNK = [VX + 7.3, -1.3];
const YOU_J = [VX + 5.7, -1.0];                        // in the junkyard (and where the neighbors laugh)
const LAUGH = [['n1', -1.9, -.4], ['n2', -.8, 1.7], ['n3', 1.2, 1.7], ['n4', 2.0, -.2]];   // offsets from YOU_J
const YOU_L = [LX - .2, -1.05], BOOK = V(LX - .2, .78, -.42);
const WILL = [TX, -.2];
const sprite = (scene, map, w, h, gain = 1.0, add = false) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: HDR(gain, gain, gain), side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.layers.set(1); m.userData.noShadow = true; m.renderOrder = 5; m.visible = false; scene.add(m); return m; };
function glowTex() { const [c, g] = cv(128, 128); const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(.3, 'rgba(255,200,120,.5)'); gr.addColorStop(1, 'rgba(255,160,60,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function dustTex() { const [c, g] = cv(64, 64); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(210,150,90,.85)'); gr.addColorStop(1, 'rgba(210,150,90,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function earthTex() { const [c, g] = cv(512, 512); g.fillStyle = '#b8683a'; g.fillRect(0, 0, 512, 512); const R = rng(4);
  for (let i = 0; i < 2500; i++) { g.fillStyle = R() < .5 ? 'rgba(140,70,30,.3)' : 'rgba(220,140,80,.3)'; g.fillRect(R() * 512, R() * 512, 3, 3); }
  g.strokeStyle = 'rgba(90,40,16,.7)'; g.lineWidth = 3; for (let i = 0; i < 50; i++) { let x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R() - .5) * 90; y += (R() - .5) * 90; g.lineTo(x, y); } g.stroke(); }
  return tx(c, [12, 12]); }
function skyTex(top, mid, bot, sun) { const [c, g] = cv(512, 512); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(.6, mid); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  if (sun) { const s = g.createRadialGradient(360, 330, 4, 360, 330, 90); s.addColorStop(0, sun); s.addColorStop(.25, sun); s.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = s; g.fillRect(0, 0, 512, 512); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function pageTex() { const [c, g] = cv(640, 400); g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, 640, 400); g.fillStyle = '#d8ccb0'; g.fillRect(316, 0, 8, 400);
  g.fillStyle = '#2a2a3a'; g.font = '900 34px Arial'; g.fillText('USING', 40, 70); g.fillText('ENERGY', 40, 110);
  g.fillStyle = '#6a6a7a'; for (let y = 150; y < 370; y += 22) g.fillRect(40, y, 230 - (y % 3) * 20, 8);
  g.strokeStyle = '#2a2a3a'; g.lineWidth = 6; g.beginPath(); g.moveTo(420, 370); g.lineTo(480, 120); g.lineTo(540, 370); g.moveTo(440, 290); g.lineTo(520, 290); g.moveTo(455, 220); g.lineTo(505, 220); g.stroke();
  g.fillStyle = '#2a2a3a'; g.beginPath(); g.arc(480, 115, 10, 0, 6.29); g.fill();
  g.lineWidth = 10; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .4; g.beginPath(); g.moveTo(480, 115); g.lineTo(480 + Math.cos(a) * 80, 115 + Math.sin(a) * 80); g.stroke(); }
  g.fillStyle = '#c8302a'; g.font = '700 22px Arial'; g.fillText('WINDMILL', 425, 395);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function crowdTex() { const [c, g] = cv(1024, 256); const R = rng(9); g.fillStyle = 'rgba(0,0,0,0)';
  for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const x = i * 66 + (r ? 33 : 0) + R() * 10, y = 120 + r * 70; g.fillStyle = r ? '#0c0a12' : '#16121c';
    g.beginPath(); g.ellipse(x, y, 26, 30, 0, 0, 6.29); g.fill(); g.beginPath(); g.roundRect(x - 34, y + 22, 68, 120, 20); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

function canvasPlane(w, h, pw, draw, { gain = 1, alpha = true } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); draw(g, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), side: THREE.DoubleSide, transparent: alpha, alphaTest: alpha ? .05 : 0 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.userData.noShadow = true; return mesh;
}
function heartTex() { const [c, g] = cv(128, 128); g.fillStyle = '#ff5a9a'; g.strokeStyle = '#ffffff'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(64, 110); g.bezierCurveTo(10, 70, 6, 30, 36, 22); g.bezierCurveTo(52, 18, 62, 30, 64, 40); g.bezierCurveTo(66, 30, 76, 18, 92, 22); g.bezierCurveTo(122, 30, 118, 70, 64, 110); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(42, 42, 10, 6, -.6, 0, 6.29); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function tileTex(a, b, n = 8) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); return tx(c, [n, n]); }
function sunView() { const [c, g] = cv(512, 384); const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#6ab8f4'); gr.addColorStop(1, '#d8f0ff'); g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
  g.fillStyle = '#5aa84a'; g.fillRect(0, 290, 512, 94); g.fillStyle = '#4a9a3a'; for (const x of [60, 200, 380, 470]) { g.beginPath(); g.arc(x, 270, 50, 0, 6.29); g.fill(); }
  g.fillStyle = '#fff8d0'; g.beginPath(); g.arc(400, 80, 34, 0, 6.29); g.fill(); return tx(c); }
function nightView() { const [c, g] = cv(256, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0a1030'); gr.addColorStop(1, '#2a3a6a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const R = rng(9); g.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) g.fillRect(R() * 256, R() * 200, 2, 2); g.fillStyle = '#f4f0d8'; g.beginPath(); g.arc(190, 60, 22, 0, 6.29); g.fill(); return tx(c); }
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
const room = (g, x, w, d, h, wallZ, wallM, floorM, ceilM, sideM) => {
  plane(w, d, floorM, x, 0, wallZ + d / 2, g, { rx: -Math.PI / 2 });
  plane(w, h, wallM, x, h / 2, wallZ, g);
  for (const s of [-1, 1]) plane(d, h, sideM || wallM, x + s * w / 2, h / 2, wallZ + d / 2, g, { ry: -s * Math.PI / 2 });
  plane(w, d, ceilM, x, h, wallZ + d / 2, g, { rx: Math.PI / 2 });
};
// STREET (x 0): a bright little town street

// ---------------------------------------------------------------- the windmill tower (blue gum poles, a hub, four pipe blades)
function makeTower(g, x, z, s = 1) {
  const parts = [], H = 4.4 * s, wood = flat('#8a6a48');
  const leg = (a, b) => { const d = b.clone().sub(a), m = cyl(.06 * s, .075 * s, d.length(), wood, 0, 0, 0, g, 6);
    m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); parts.push(m); return m; };
  const C = (sx, sz, y) => { const k = y / H, r = lerp(.62, .2, k) * s; return V(x + sx * r, y, z + sz * r); };
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) leg(C(sx, sz, 0), C(sx, sz, H));
  for (const y of [1.1, 2.2, 3.3].map(v => v * s)) { leg(C(-1, 1, y), C(1, 1, y)); leg(C(1, 1, y), C(1, -1, y)); leg(C(-1, -1, y), C(1, -1, y)); leg(C(-1, 1, y), C(-1, -1, y)); }
  const top = box(.5 * s, .08 * s, .5 * s, wood, x, H + .04 * s, z, g); parts.push(top);
  const head = new THREE.Group(); head.position.set(x, H + .32 * s, z + .1 * s); g.add(head);
  const axle = cyl(.05 * s, .05 * s, .5 * s, flat('#5a5a62'), 0, 0, 0, head, 8); axle.rotation.x = Math.PI / 2;
  const vane = box(.04 * s, .34 * s, .7 * s, flat('#d8d0c0'), 0, .05 * s, -.55 * s, head);
  const blades = new THREE.Group(); blades.position.z = .28 * s; head.add(blades);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.1 * s, .1 * s, .08 * s, 12), flat('#3a3a44')); hub.rotation.x = Math.PI / 2; blades.add(hub);
  for (let k = 0; k < 4; k++) { const piv = new THREE.Group(); piv.rotation.z = k * Math.PI / 2; const b = box(.13 * s, .95 * s, .03 * s, flat(k % 2 ? '#e8e8f0' : '#4a8ad8'), 0, .55 * s, 0, piv); b.rotation.y = .35; blades.add(piv); }
  parts.push(head);
  return { parts, head, blades, H };
}
// VILLAGE (x 0)
function buildVillage(scene) {
  const { g, L } = newSet(scene, 'village'), x = VX;
  dyn.skyDay = skyTex('#5aa8e8', '#a8d8f4', '#f4e0b0'); dyn.skyDusk = skyTex('#3a3a8a', '#d87a6a', '#f8c07a', '#ffe8b0'); dyn.skyMorn = skyTex('#6ab8f0', '#bce4f8', '#f8f0d0');
  dyn.sky = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ map: dyn.skyDay, side: THREE.BackSide })); dyn.sky.position.set(x, 0, 0); dyn.sky.userData.noShadow = true; g.add(dyn.sky);
  dyn.ground = plane(80, 80, new THREE.MeshLambertMaterial({ map: earthTex(), color: '#ffffff' }), x, 0, 0, g, { rx: -Math.PI / 2 });
  // the dry field behind: rows of dead maize
  dyn.stalks = []; const R = rng(3), stalkM = new THREE.MeshLambertMaterial({ color: '#b89a5a' }); dyn.stalkM = stalkM;
  for (let i = 0; i < 150; i++) { const sx = x - 12 + (i % 30) * .82 + R() * .3, sz = FIELD_Z - Math.floor(i / 30) * .9 - R() * .3; const h = .8 + R() * .7;
    const st = cyl(.025, .035, h, stalkM, sx, h / 2, sz, g, 5); st.rotation.z = (R() - .5) * .3; dyn.stalks.push(st); }
  dyn.green = plane(30, 6, new THREE.MeshLambertMaterial({ color: '#5aa84a', transparent: true, opacity: 0, depthWrite: false }), x, .02, -7.2, g, { rx: -Math.PI / 2 }); dyn.green.userData.noShadow = true;
  dyn.leafM = new THREE.MeshLambertMaterial({ color: '#5ab84a' }); dyn.leaves = [];
  for (let i = 0; i < 150; i++) { const st = dyn.stalks[i]; const lf = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), dyn.leafM); lf.scale.set(1, 1.6, .6); lf.position.copy(st.position).add(V(0, .3, 0)); lf.visible = false; g.add(lf); dyn.leaves.push(lf); }
  // huts: mud walls, thatch cones
  const hut = (hx, hz, r = 1.25) => { cyl(r, r * 1.04, 1.9, flat('#b87a4a'), hx, .95, hz, g, 18);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.4, 1.5, 18), flat('#c8a45a')); roof.position.set(hx, 2.6, hz); g.add(roof);
    box(.7, 1.4, .06, flat('#4a2e1c'), hx, .7, hz + r + .01, g); };
  hut(HUT[0], HUT[1], 1.25); hut(x - 5.0, -7.5); hut(x + 4.2, -8.2, 1.1); hut(x - 9.5, -1.5, 1.1); hut(x + 9.5, -5.0); hut(x + 2.0, 7.5, 1.1); hut(x - 4.0, 7.0);
  // the school
  box(3.2, 2.2, 2.2, flat('#e8d8b8'), SCHOOL[0], 1.1, SCHOOL[1] - 1.1, g); box(3.5, .25, 2.5, flat('#8a5a3a'), SCHOOL[0], 2.3, SCHOOL[1] - 1.1, g);
  box(.8, 1.5, .06, flat('#3a5a8a'), SCHOOL[0], .75, SCHOOL[1] + .01, g);
  const sign = canvasPlane(1.6, .4, 600, (c, w, h) => { c.fillStyle = '#2a5a3a'; c.fillRect(0, 0, w, h); c.font = `900 ${h * .6}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('SCHOOL', w / 2, h * .55); }, { alpha: false });
  sign.position.set(SCHOOL[0], 1.85, SCHOOL[1] + .03); g.add(sign);
  // blue gum trees
  for (const [tx2, tz, h] of [[x - 3.8, -1.0, 6], [x + 6.8, -5.6, 7], [x - 6.5, -6.0, 6.5], [x + 8.2, -1.8, 6], [x - 1.0, -9.5, 7]]) {
    cyl(.12, .18, h, flat('#d8d0c0'), tx2, h / 2, tz, g, 8);
    for (let k = 0; k < 4; k++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(.9, 10, 8), flat(k % 2 ? '#6a8a4a' : '#7a9a5a')); lf.position.set(tx2 + Math.sin(k * 2.1) * .6, h - .3 + (k % 2) * .5, tz + Math.cos(k * 2.1) * .5); lf.scale.set(1, .7, 1); g.add(lf); } }
  // the junkyard
  const jx = JUNK[0], jz = JUNK[1], rust = flat('#8a4a2a'), R2 = rng(11);
  for (let i = 0; i < 9; i++) { const b = box(.4 + R2() * .5, .3 + R2() * .4, .4 + R2() * .5, i % 2 ? rust : flat('#6a6a72'), jx + (R2() - .5) * 2.2, .2, jz - .6 + (R2() - .5) * 1.0, g); b.rotation.y = R2() * 3; }
  for (let i = 0; i < 3; i++) { const tire = new THREE.Mesh(new THREE.TorusGeometry(.28, .1, 8, 18), flat('#4a4a52')); tire.position.set(jx - 1.4 + i * .3, .1 + i * .18, jz + .3); tire.rotation.x = Math.PI / 2; g.add(tire); }
  dyn.junk = [];
  const wheel = new THREE.Group(); { const rim = new THREE.Mesh(new THREE.TorusGeometry(.3, .02, 6, 24), flat('#9a9aa8')); wheel.add(rim); for (let k = 0; k < 8; k++) { const sp = cyl(.006, .006, .6, flat('#c8c8d0'), 0, 0, 0, wheel, 4); sp.rotation.z = k * Math.PI / 8; } }
  const fan = new THREE.Group(); { cyl(.06, .06, .06, flat('#3a3a40'), 0, 0, 0, fan, 10).rotation.x = Math.PI / 2; for (let k = 0; k < 4; k++) { const piv = new THREE.Group(); piv.rotation.z = k * Math.PI / 2; box(.12, .34, .02, flat('#c8a030'), 0, .2, 0, piv); fan.add(piv); } }
  const pipes = new THREE.Group(); for (let k = 0; k < 3; k++) { const p = cyl(.04, .04, 1.0, flat('#8a5a3a'), (k - 1) * .09, 0, 0, pipes, 8); p.rotation.z = Math.PI / 2; }
  for (const [m, px, pz] of [[wheel, jx + .5, jz + .5], [fan, jx - .3, jz + .7], [pipes, jx + .9, jz + .8]]) { m.position.set(px, .32, pz); m.userData.home = m.position.clone(); g.add(m); dyn.junk.push(m); }
  dyn.cart = box(.6, .22, .4, flat('#5a5a62'), 0, 0, 0, g);
  // the towers, the wire, the bulb, the pump
  dyn.tower = makeTower(g, TOWER[0], TOWER[1], 1); dyn.tower2 = makeTower(g, x + 5.2, -7.0, .85);
  const top = V(TOWER[0], 4.5, TOWER[1]); dyn.wire = []; for (let k = 0; k < 10; k++) { const a = top.clone().lerp(BULB, k / 10), b = top.clone().lerp(BULB, (k + 1) / 10); a.y -= Math.sin(k / 10 * Math.PI) * .5; b.y -= Math.sin((k + 1) / 10 * Math.PI) * .5;
    const d = b.clone().sub(a), m = cyl(.008, .008, d.length(), flat('#1a1a1e'), 0, 0, 0, g, 4); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); dyn.wire.push(m); }
  dyn.bulb = new THREE.Mesh(new THREE.SphereGeometry(.07, 14, 10), new THREE.MeshBasicMaterial({ color: '#6a6a70' })); dyn.bulb.position.copy(BULB); g.add(dyn.bulb);
  cyl(.03, .03, .06, flat('#4a4a50'), BULB.x, BULB.y + .08, BULB.z, g, 8);
  dyn.pump = new THREE.Group(); dyn.pump.position.set(x + 3.6, 0, -4.6); g.add(dyn.pump); box(.4, .9, .4, flat('#4a6a9a'), 0, .45, 0, dyn.pump); const sp = cyl(.05, .05, .6, flat('#6a6a72'), .3, .85, 0, dyn.pump, 8); sp.rotation.z = Math.PI / 2;
  dyn.water = new THREE.Mesh(new THREE.CylinderGeometry(.04, .07, .85, 10, 1, true), new THREE.MeshBasicMaterial({ color: HDR(.6, 1.0, 1.5), transparent: true, opacity: .75 })); dyn.water.position.set(.6, .42, 0); dyn.pump.add(dyn.water);
  dyn.channel = plane(.4, 6, new THREE.MeshBasicMaterial({ color: HDR(.4, .7, 1.1), transparent: true, opacity: .8 }), x + 4.2, .015, -7.4, g, { rx: -Math.PI / 2 });
  // lights
  dyn.hemiV = new THREE.HemisphereLight('#fff4e0', '#a8683a', 1.7); dyn.sunV = new THREE.DirectionalLight('#fff0c8', 1.4); dyn.sunV.position.set(x - 6, 10, 8); dyn.sunV.target.position.set(x, 0, -2);
  dyn.bulbL = pointKey('#ffd890', 0, [BULB.x, BULB.y, BULB.z + .4], { far: 7, cast: false });
  L.add(dyn.hemiV, dyn.sunV, dyn.sunV.target, dyn.bulbL);
  shadows(g);
}
// LIBRARY (x 100)
function buildLibrary(scene) {
  const { g, L } = newSet(scene, 'library'), x = LX, wz = -2.4;
  room(g, x, 6, 6, 3.0, wz, flat('#e8d8b8'), painted(tileTex('#a87a4a', '#9a6e42', 8)), flat('#d8c8a8'));
  const spines = canvasPlane(4.4, 2.2, 900, (c, w, h) => { const R = rng(5); const cols = ['#c8302a', '#2a6ab8', '#3a9a5a', '#e8b030', '#7a4ab0', '#d86a2a', '#2a2a3a'];
    c.fillStyle = '#6a4228'; c.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) { let xx = 8; while (xx < w - 20) { const bw = 14 + R() * 22, bh = h / 4 - 20 - R() * 30; c.fillStyle = cols[Math.floor(R() * 7)]; c.fillRect(xx, (r + 1) * h / 4 - 8 - bh, bw, bh); xx += bw + 2; } c.fillStyle = '#4a2e1c'; c.fillRect(0, (r + 1) * h / 4 - 8, w, 10); } }, { alpha: false });
  spines.position.set(x - .3, 1.35, wz + .04); g.add(spines);
  const win = plane(1.1, 1.0, new THREE.MeshBasicMaterial({ map: sunView(), color: HDR(1.3, 1.3, 1.3) }), x + 2.99, 1.7, -.6, g, { ry: -Math.PI / 2 }); win.userData.noShadow = true;
  box(1.6, .06, .9, flat('#b88a5a'), x - .2, .74, -.45, g); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.05, .72, .05, flat('#8a6440'), x - .2 + sx * .72, .36, -.45 + sz * .38, g);
  const pg = plane(.62, .39, new THREE.MeshBasicMaterial({ map: pageTex(), color: HDR(1.15, 1.15, 1.15) }), BOOK.x, BOOK.y, BOOK.z, g, { rx: -Math.PI / 2 }); pg.userData.noShadow = true;
  L.add(new THREE.HemisphereLight('#fff8e8', '#a8906a', 1.6), pointKey('#fff0d0', 3, [x + 1.5, 2.6, 1.0], { far: 9 }));
  shadows(g);
}
// STAGE (x 200)
function buildStage(scene) {
  const { g, L } = newSet(scene, 'stage'), x = TX;
  plane(30, 30, flat('#16121c'), x, 0, 0, g, { rx: -Math.PI / 2 }); plane(30, 12, flat('#0c0a12'), x, 6, -4, g);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.9, 40), new THREE.MeshLambertMaterial({ color: '#c8202a' })); rug.rotation.x = -Math.PI / 2; rug.position.set(x, .012, -.3); g.add(rug);
  const scr = canvasPlane(4.2, 2.4, 900, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5aa8e8'); gr.addColorStop(.7, '#f4d8a0'); gr.addColorStop(.71, '#b8683a'); gr.addColorStop(1, '#8a4a2a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2a2a2a'; c.lineWidth = 8; c.beginPath(); c.moveTo(w * .4, h * .72); c.lineTo(w * .5, h * .18); c.lineTo(w * .6, h * .72); c.moveTo(w * .43, h * .55); c.lineTo(w * .57, h * .55); c.moveTo(w * .46, h * .38); c.lineTo(w * .54, h * .38); c.stroke();
    c.lineWidth = 14; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .5; c.beginPath(); c.moveTo(w * .5, h * .17); c.lineTo(w * .5 + Math.cos(a) * h * .16, h * .17 + Math.sin(a) * h * .16); c.stroke(); } }, { gain: 1.2, alpha: false });
  scr.position.set(x, 2.4, -3.95); g.add(scr);
  dyn.crowd = plane(5.6, 1.4, new THREE.MeshBasicMaterial({ map: crowdTex(), transparent: true, alphaTest: .1 }), x, .6, 3.4, g); dyn.crowd.userData.noShadow = true;
  L.add(new THREE.HemisphereLight('#6a6a9a', '#0a0a10', .5), pointKey('#fff4e0', 7, [x, 4, 1.2], { far: 8 }), pointKey('#ff8a6a', 2, [x - 3, 3, -1], { far: 7, cast: false }));
  shadows(g);
}

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 50, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 50, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
const face = (t, [x, z], d = 2.1, fov = 48, o = {}) => W_(t, [x + .1, 1.5, z + d], [x, 1.5, z], fov, { creep: .07, ...o });
const ORB = t => { const a = lerp(-1.25, .35, S(Math.min(1, t / (T(13) - .5)))), r = lerp(2.05, 1.9, Math.min(1, t / 2));
  return { pos: [YOU_O[0] + Math.sin(a) * r, 1.5, YOU_O[1] + Math.cos(a) * r], look: [YOU_O[0], 1.52, YOU_O[1]] }; };
function cameraPath() {
  const o = ORB(T(13) - .5), jx = YOU_J[0], jz = YOU_J[1];
  const k = [
    K(T(13) - .5, o.pos, o.look, 48, { creep: 0 }),
    // Malawi 2001: the dry field
    W_(T(13) - .05, [VX - .3, 1.9, .4], [VX - .3, 1.2, -4.6], 58, { creep: .05 }),
    // school: you're out
    W_(T(23) - .05, [SCHOOL[0] + 2.4, 1.9, SCHOOL[1] + 5.6], [SCHOOL[0] + .5, 1.15, SCHOOL[1] + 1.0], 54, { creep: .04 }),
    // the library
    W_(T(34) - .05, [LX + 1.3, 1.6, 1.9], [LX - .3, 1.05, -.7], 54, { creep: .04 }),
    W_(T(43) - .05, [BOOK.x + .15, 1.3, BOOK.z + .12], [BOOK.x + .15, BOOK.y, BOOK.z - .01], 46, { creep: .05 }),
    face(T(49) - .05, YOU_L, 2.0),
    // the junkyard: you walk in (profile)
    W_(T(57) - .05, [jx + .3, 1.6, 3.0], [jx + .5, 1.0, -1.2], 56, { creep: .03 }),
    // the neighbors laugh: an arc around you
    W_(T(73) - .05, [jx - 2.1, 1.65, jz + 1.4], [jx, 1.45, jz], 56),
    K(T(77), [jx, 1.65, jz + 2.7], [jx, 1.45, jz], 56, { dur: T(77) - T(73) - .4 }),
    K(T(80) + .4, [jx + 2.2, 1.65, jz + 1.3], [jx, 1.45, jz], 56, { dur: T(80) + .4 - T(77) }),
    // Geoffrey and Gilbert
    W_(T(81) - .05, [jx + .15, 1.5, jz + 3.0], [jx, 1.3, jz - .1], 56, { creep: .05 }),
    // drag the trees, build the tower
    W_(T(92) - .05, [VX - .1, 2.1, 4.2], [VX + .3, 1.7, -2.2], 64, { creep: .03 }),
    // evening, the wind
    W_(T(106) - .05, [VX + .6, 1.0, 1.6], [TOWER[0], 3.4, TOWER[1]], 64, { creep: .04 }),
    W_(T(114) - .05, [TOWER[0] + .6, 3.9, TOWER[1] + 3.0], [TOWER[0], 4.6, TOWER[1]], 50, { creep: .05 }),
    // the bulb
    W_(T(117) - .05, [BULB.x + .5, 1.3, BULB.z + 2.0], [BULB.x, 1.25, BULB.z], 50, { creep: .06 }),
    // the village comes running
    W_(T(123) - .05, [VX - .9, 2.3, 4.6], [VX - 1.6, 1.3, -1.6], 62, { creep: .03 }),
    face(T(128) - .05, [HUT[0] + .5, HUT[1] + 2.2], 2.1),
    // another windmill, a pump, green fields
    W_(T(134) - .05, [VX + 4.4, 2.0, .7], [VX + 3.6, 1.0, -6.5], 60, { creep: .04 }),
    // the stage
    W_(T(148) - .05, [TX, 1.7, 6.2], [TX, 1.5, -.5], 52, { creep: .04 }),
    K(T(164) - .1, [TX + .1, 1.6, WILL[1] + 2.3], [TX, 1.6, WILL[1]], 48, { dur: T(164) - .1 - T(155) }),
    // what would you build: back to the village at dusk
    W_(T(170) - .05, [VX - .2, 2.0, 4.6], [VX + .4, 2.4, -2.4], 62, { creep: .02 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.8) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#a8d8f4');
  buildVillage(scene); buildLibrary(scene); buildStage(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  const dt = dustTex(), gt = glowTex();
  dyn.dust = []; for (let i = 0; i < 24; i++) dyn.dust.push(sprite(scene, dt, .22, .22, 1.0));
  dyn.glow = sprite(scene, gt, 1.2, 1.2, 1.4, true);
  dyn.log = cyl(.09, .11, 3.0, new THREE.MeshBasicMaterial({ color: '#c8b8a0' }), 0, 0, 0, scene, 8); dyn.log.rotation.z = Math.PI / 2; dyn.log.layers.set(1);
  dyn.cam = cameraPath();
  dyn.cam.kick(T(121), .12);

  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['tense', 0], ['class', T(34)], ['fun', T(57)], ['tense', T(73)], ['warm', T(81)], ['big', T(114)], ['warm', T(134)], ['end', T(148)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh', { g: .55 });
  cue(0, 'sting', { g: .8 }); cue(0, 'laugh', { g: .45 }); cue(.1, 'wind', { dur: 4.5, g: .5 });
  cue(T(19), 'pop', { g: .4 }); cue(T(27), 'ding', { g: .4 }); cue(T(31), 'thud', { g: .35 }); cue(T(43), 'paper', { g: .6 });
  for (const i of [65, 68, 71]) cue(T(i), 'bonk', { g: .45 });
  cue(T(73), 'laugh', { g: .6 }); cue(T(79), 'laugh', { g: .5 }); cue(T(81), 'steps', { dur: 1.6, g: .4 });
  cue(T(92), 'steps', { dur: T(99) - T(92), g: .45 }); for (let k = 0; k < 6; k++) cue(T(99) + k * (T(105) - T(99)) / 6, 'thud', { g: .45 });
  cue(T(106), 'wind', { dur: T(121) - T(106), g: .65 }); cue(T(114), 'creak', { g: .5 }); cue(T(121), 'chime', { g: .7 }); cue(T(121), 'sparkle', { g: .5 });
  cue(T(123), 'crowd', { dur: T(134) - T(123), g: .5 }); cue(T(123), 'steps', { dur: 2.5, g: .5 });
  cue(T(134), 'birds', { dur: T(148) - T(134), g: .5 }); cue(T(137), 'splash', { g: .35 }); cue(T(140), 'sparkle', { g: .5 });
  cue(T(148), 'crowd', { dur: 2.2, g: .4 }); cue(T(164), 'chime', { g: .4 }); cue(T(169) + .3, 'crowd', { dur: 1.6, g: .45 }); cue(TE(175) + .6, 'click');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale, 0); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .25; }
const whereIs = x => x < 50 ? 'village' : x < 150 ? 'library' : 'stage';
const bladeAngle = t => { const a = T(110), b = T(116), w0 = .6, w1 = 9;
  if (t < a) return w0 * t; if (t < b) { const u = t - a; return w0 * a + w0 * u + (w1 - w0) * u * u / (2 * (b - a)); } return w0 * a + w0 * (b - a) + (w1 - w0) * (b - a) / 2 + w1 * (t - b); };
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  if (t < T(13) - .5) { const o = ORB(t); cam.position.set(...o.pos); cam.lookAt(...o.look); cam.fov = 48; cam.updateProjectionMatrix(); }   // the opening orbit
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) s.g.visible = s.L.visible = n === where;
  for (const c of Object.values(cast)) c.hide();
  for (const m of dyn.dust) m.visible = false;
  dyn.glow.visible = dyn.log.visible = false;
  let look = { focus: 4, coc: 1.4, range: 2.2, sat: 1.15, lift: [.03, .03, .03], bloom: .6, vignette: .26, tint: [1.03, 1.0, .96] };
  const seedOf = n => n.length * 1.7 + n.charCodeAt(0) * .13 + n.charCodeAt(n.length - 1) * .07;
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name];
    if (name !== 'you' && Math.hypot(cam.position.x - x, cam.position.z - z) < .9) return c;
    c.show(); c.turnTo(o.yaw ?? null); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1);
    const sd = seedOf(name), parts = [talkBody(t, p.mouth || 0, sd)];
    if (o.walk) parts.push(walk(t, o.walk === true ? 1.8 : o.walk, sd));
    if (o.run) parts.push(run(t, 2.8, sd));
    for (const r of (o.react || [])) parts.push(react(t, r[0], r[1], r[2] || 1));
    const q = alive(t, sd, p, ...parts); c.draw({ lit: -1, ...q }); c.bob = q.bob || 0; return c; };
  const bl = seed => blinkAt(t, seed);
  const focusOn = (x, y, z, coc = 1.4, range = 1.8) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const talk = (a, b, sp = 11) => t > a && t < b ? Math.max(0, Math.sin(t * sp)) * .7 : 0;
  const yawLerp = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

  // ================================================================ VILLAGE
  if (where === 'village') {
    const dusk = (t > T(106) - .3 && t < T(134) - .3) || t > T(170) - .3, morn = t > T(134) - .3 && t < T(170) - .3;
    dyn.sky.material.map = dusk ? dyn.skyDusk : morn ? dyn.skyMorn : dyn.skyDay;
    dyn.hemiV.color.set(dusk ? '#ffd8c0' : '#fff4e0'); dyn.hemiV.groundColor.set(dusk ? '#6a5a6a' : '#a8683a'); dyn.hemiV.intensity = dusk ? 1.5 : 1.7;
    dyn.sunV.color.set(dusk ? '#ffc090' : '#fff0c8'); dyn.sunV.intensity = dusk ? 1.2 : 1.4;
    // the tower: whole in the flash-forward, then built piece by piece
    const bp = t < T(13) - .3 ? 1 : t < T(99) ? 0 : ramp(t, T(99), T(105)), tw = dyn.tower, n = tw.parts.length;
    tw.parts.forEach((m, i) => { const k = Math.max(0, Math.min(1, bp * n - i)); m.visible = k > 0; if (k > 0 && m !== tw.head) m.scale.setScalar(k < 1 ? .3 + .7 * k : 1); });
    tw.blades.rotation.z = -bladeAngle(t);
    const t2 = t > T(135) ? ramp(t, T(135), T(136) + .3) : 0; dyn.tower2.parts.forEach(m => { m.visible = t2 > 0; }); dyn.tower2.blades.rotation.z = -t * 5;
    for (const w of dyn.wire) w.visible = t > T(105) || t < T(13) - .3;
    const lit = t > T(121) - .1 ? ramp(t, T(121) - .1, T(121) + .12) : 0, flick = lit * (morn ? .3 : .92 + .08 * Math.sin(t * 23));
    dyn.bulb.material.color.setRGB(.4 + 2.6 * flick, .4 + 2.2 * flick, .42 + 1.3 * flick); dyn.bulbL.intensity = dusk ? 1.4 * flick : 0;
    if (flick > .05 && !morn) { dyn.glow.visible = true; dyn.glow.position.copy(BULB).add(V(0, 0, .05)); dyn.glow.quaternion.copy(cam.quaternion); dyn.glow.scale.setScalar(.22 + .2 * flick); }
    dyn.pump.visible = t > T(134) - .3; dyn.water.visible = t > T(137); dyn.water.material.opacity = .6 + .15 * Math.sin(t * 13); dyn.channel.visible = t > T(137);
    dyn.channel.scale.y = ramp(t, T(137), T(140) + .5);
    const gk = t > T(134) - .3 ? ramp(t, T(140), T(146)) : 0;
    dyn.ground.material.color.setRGB(lerp(1, .62, gk), lerp(1, 1.0, gk), lerp(1, .6, gk)); dyn.stalkM.color.set(gk > 0 ? '#' + new THREE.Color('#b89a5a').lerp(new THREE.Color('#4a9a3a'), gk).getHexString() : '#b89a5a');
    dyn.green.visible = gk > 0; dyn.green.material.opacity = .85 * gk;
    dyn.leaves.forEach((lf, i) => { const k = Math.max(0, Math.min(1, gk * 1.6 - (i % 7) * .08)); lf.visible = k > 0; lf.scale.set(k, 1.6 * k, .6 * k); });
    dyn.junk.forEach((m, i) => { const tp = T([65, 68, 71][i]); const cart = V(YOU_J[0] + .75, .35 + i * .1, YOU_J[1] + .35);
      const k = t < T(57) || t > T(81) ? 0 : ramp(t, tp, tp + .55); m.position.copy(m.userData.home).lerp(cart, k); m.position.y += Math.sin(k * Math.PI) * .8; m.rotation.set(k * 3, k * 2, 0); });
    dyn.cart.position.set(YOU_J[0] + .75, .12, YOU_J[1] + .35); dyn.cart.visible = t > T(57) && t < T(92);

    const yo = YOU_O, jx = YOU_J[0], jz = YOU_J[1];
    if (t < T(13) - .3) {                                                        // flash-forward: laughed at under the windmill
      put('you', yo[0], 0, yo[1], { expr: t > 2.4 ? 'focused' : 'worried', look: 0, blink: bl(2), lookY: -.1 }, { yaw: .15, react: [[.05, 'shock', .5], [2.4, 'nod', .8]] });
      for (const [nm, dx, dz] of [['n1', -2.2, -.6], ['n2', -1.2, -1.9], ['n3', 1.3, -1.9], ['n4', 2.3, -.5]]) { const nx = yo[0] + dx, nz = yo[1] + dz;
        put(nm, nx, 0, nz, { expr: 'laugh', blink: 1, armR: [100 + 10 * Math.sin(t * 9 + dx), 85], mouth: .5 + .3 * Math.sin(t * 16 + dx) }, { yaw: yawTo(nx, nz, yo[0], yo[1]), react: [[.1 + dx * .05, 'laugh', 2.5]] }); }
      focusOn(yo[0], 1.5, yo[1], 1.6, 1.4);
    } else if (t < T(23)) {                                                       // the dry field: backs to us
      const ty = yawLerp(Math.PI, .3, ramp(t, T(19), T(20) + .3));
      put('you', VX - .2, 0, -3.7, { expr: 'worried', blink: bl(2), lookY: .2 }, { yaw: ty, react: [[T(19), 'slump', .9]] });
      put('mom', VX - 1.2, 0, -3.9, { expr: 'worried', blink: bl(5) }, { yaw: Math.PI + .2 });
      put('k2', VX + .8, 0, -3.8, { expr: 'worried', blink: bl(7) }, { yaw: Math.PI - .2 });
      focusOn(VX - .3, 1.2, -3.8, 1.0, 3);
    } else if (t < T(34)) {                                                       // the school: the others go in
      const sx = SCHOOL[0], sz = SCHOOL[1], gone = ramp(t, T(23), T(30));
      for (const [i, nm] of ['k1', 'geoff', 'gil'].entries()) { const k = Math.min(1, gone * 1.3 - i * .15); if (k >= 1) continue;
        const px = lerp(sx + 1.0 - i * .7, sx, Math.max(0, k)), pz = lerp(sz + 2.0 + i * .2, sz + .3, Math.max(0, k));
        put(nm, px, 0, pz, { expr: 'smile', blink: bl(10 + i) }, { yaw: yawTo(px, pz, sx, sz), walk: k > 0 && k < 1 }); }
      const yy = yawLerp(yawTo(sx + 1.4, sz + 2.4, sx, sz), .35, ramp(t, T(31), T(32) + .2));
      put('you', sx + 1.4, 0, sz + 2.4, { expr: t > T(31) ? 'worried' : 'neutral', blink: bl(2), lookY: t > T(31) ? -.3 : 0 }, { yaw: yy, react: [[T(31), 'slump', 1]] });
      focusOn(sx + 1.4, 1.3, sz + 2.4, 1.1, 2.0);
    } else if (t < T(73)) {                                                       // the junkyard
      const wk = ramp(t, T(57), T(62)), yx = lerp(jx - 3.2, jx, wk), yz = lerp(jz + .3, jz, wk);
      const yw = wk < 1 ? Math.PI / 2 : yawLerp(Math.PI / 2, yawTo(jx, jz, JUNK[0], JUNK[1]), ramp(t, T(62), T(63)));
      put('you', yx, 0, yz, { expr: 'focused', blink: bl(2), lookY: -.2, armR: t > T(64) ? [70 + 40 * Math.max(0, Math.sin((t - T(64)) * 4)), 70] : undefined }, { yaw: yw, walk: wk > 0 && wk < 1, react: [[T(65), 'pop', .5], [T(68), 'pop', .5], [T(71), 'pop', .5]] });
      focusOn(yx, 1.2, yz, 1.0, 2.2);
    } else if (t < T(92)) {                                                       // the neighbors laugh; then two friends come
      put('you', jx, 0, jz, { expr: t > T(81) ? (t > T(84) ? 'smile' : 'surprised') : 'worried', blink: bl(2), lookY: t < T(81) ? -.25 : 0 }, { yaw: t < T(81) ? 0 : yawLerp(0, .2, 1), react: [[T(76), 'slump', 1], [T(84), 'pop', .5]] });
      if (t < T(81) + .3) for (const [nm, dx, dz] of LAUGH) { const nx = jx + dx, nz = jz + dz;
        put(nm, nx, 0, nz, { expr: 'laugh', blink: 1, armR: [95 + 12 * Math.sin(t * 8 + dx), 85], mouth: .5 + .3 * Math.sin(t * 15 + dx) }, { yaw: yawTo(nx, nz, jx, jz), react: [[T(73) + dx * .05, 'laugh', 2.2], [T(79), 'laugh', 1.6]] }); }
      if (t > T(81) - .3) for (const [nm, s, nameI] of [['geoff', -1, 84], ['gil', 1, 88]]) { const k = ramp(t, T(nameI) - 1.0, T(nameI) + .2), px = lerp(jx + s * 3.0, jx + s * .85, k), pz = jz + .25;
        put(nm, px, 0, pz, { expr: 'smile', blink: bl(nameI), armR: k >= 1 && s > 0 ? [60, 60] : undefined }, { yaw: k < 1 ? (s < 0 ? Math.PI / 2 : -Math.PI / 2) : yawLerp(s < 0 ? Math.PI / 2 : -Math.PI / 2, .1 * -s, ramp(t, T(nameI) + .2, T(nameI) + .7)), walk: k > 0 && k < 1, react: [[T(nameI) + .2, 'pop', .5]] }); }
      focusOn(jx, 1.3, jz, 1.0, 2.4);
    } else if (t < T(106)) {                                                      // drag the trees, build the tower
      const dk = ramp(t, T(92), T(99)), bx = lerp(VX - 1.6, TOWER[0] - 1.6, dk), bz = -1.0;
      const kids = [['you', 0], ['geoff', -1.2], ['gil', 1.2]];
      for (const [nm, dx] of kids) { const px = dk < 1 ? bx + dx : TOWER[0] - 1.4 + dx * .9, pz = dk < 1 ? bz : -.6 + Math.abs(dx) * .2;
        put(nm, px, 0, pz, { expr: dk < 1 ? 'focused' : 'surprised', blink: bl(dx * 7 + 2), armR: dk < 1 ? [80, 30] : undefined, lookY: dk >= 1 ? .5 : 0, sweat: dk < 1 ? .8 : 0 },
          { yaw: dk < 1 ? Math.PI / 2 : yawTo(px, pz, TOWER[0], TOWER[1]), walk: dk > 0 && dk < 1 ? 1.4 : false }); }
      if (dk < 1) { dyn.log.visible = true; dyn.log.position.set(bx, .95, bz + .12); }
      focusOn(VX + .5, 1.6, -1.2, .8, 4);
    } else if (t < T(134)) {                                                      // evening: wind, blades, the bulb, the village runs in
      const run_ = t > T(123) - .3, door = [HUT[0] + .5, HUT[1] + 2.2];
      if (!run_) for (const [nm, dx] of [['you', 0], ['geoff', -.9], ['gil', .9]]) { const px = TOWER[0] - 1.5 + dx, pz = -.3;
        put(nm, px, 0, pz, { expr: t > T(116) ? 'surprised' : 'focused', blink: bl(dx * 5 + 3), lookY: .6 }, { yaw: yawTo(px, pz, TOWER[0], TOWER[1]), react: [[T(116), 'pop', .5]] }); }
      else {
        put('you', door[0], 0, door[1], { expr: t > T(128) ? 'laugh' : 'smile', blink: t > T(128) ? 1 : bl(2), lookY: 0 }, { yaw: .2, react: [[T(128), 'laugh', 1.8]] });
        put('geoff', door[0] - .85, 0, door[1] + .2, { expr: 'laugh', blink: 1 }, { yaw: .5, react: [[T(130), 'laugh', 1.6]] });
        put('gil', door[0] + .85, 0, door[1] + .2, { expr: 'smile', blink: bl(4), armR: [150, 30] }, { yaw: -.3 });
        for (const [i, nm] of ['n1', 'n2', 'mom', 'n3', 'n4', 'k1', 'k2'].entries()) { const s = i % 2 ? 1 : -1, k = ramp(t, T(123) + i * .18, T(126) + i * .18);
          const ex = door[0] + (i - 3) * .75, ez = door[1] + 1.6 + (i % 2) * .5, sx2 = door[0] + s * 7, px = lerp(sx2, ex, k), pz = lerp(ez + 1, ez, k);
          put(nm, px, 0, pz, { expr: k < 1 ? 'surprised' : 'smile', blink: bl(20 + i), armR: k >= 1 && i % 3 === 0 ? [150, 40] : undefined }, { yaw: k < 1 ? (s < 0 ? Math.PI / 2 : -Math.PI / 2) : yawTo(ex, ez, BULB.x, BULB.z), run: k > 0 && k < 1 }); }
      }
      focusOn(BULB.x, 1.5, BULB.z, 1.0, 3);
      if (t > T(128) - .1 && t < T(134)) focusOn(door[0], 1.5, door[1], 1.6, 1.4);
    } else {                                                                     // morning: pump, green fields; and the dusk ending
      if (t < T(148)) { put('you', VX + 3.0, 0, -3.6, { expr: 'smile', blink: bl(2) }, { yaw: Math.PI - .6 }); put('geoff', VX + 2.2, 0, -3.3, { expr: 'laugh', blink: 1 }, { yaw: Math.PI - .3, react: [[T(140), 'laugh', 1.6]] });
        put('mom', VX + 4.4, 0, -3.4, { expr: 'smile', blink: bl(5) }, { yaw: Math.PI + .5 }); }
      else for (const [nm, dx] of [['you', 0], ['geoff', -.85], ['gil', .85]]) put(nm, VX + .4 + dx, 0, -.6 + Math.abs(dx) * .15, { expr: 'smile', blink: bl(dx * 3 + 2) }, { yaw: dx * .4 });
      focusOn(VX + 2.5, 1.3, -3.6, .8, 4);
    }
    // dust: blown across the lens in the opening and in the wind
    const windy = t < T(13) - .3 || (t > T(106) && t < T(116)), f = V(), r = V(), u = V(); cam.getWorldDirection(f); r.crossVectors(f, cam.up).normalize(); u.crossVectors(r, f).normalize();
    if (windy) dyn.dust.forEach((m, i) => { const R = rng(i * 19 + 3), sp = .6 + R() * .5, ph = R(), d = .5 + R() * 1.6, x = ((t * sp + ph) % 1) * 2 - 1;
      m.visible = true; m.material.opacity = .55 * Math.sin(((t * sp + ph) % 1) * Math.PI); m.position.copy(cam.position).addScaledVector(f, d).addScaledVector(r, x * d * .5).addScaledVector(u, (R() - .5) * d * .8);
      m.quaternion.copy(cam.quaternion); m.scale.setScalar(.6 + R()); });
    if (dusk) look = { ...look, tint: [1.0, .98, 1.0], vignette: .32, bloom: .35 };
  }
  // ================================================================ LIBRARY
  else if (where === 'library') {
    put('you', YOU_L[0], 0, YOU_L[1], { expr: t > T(53) ? 'focused' : t > T(49) ? 'worried' : 'focused', blink: bl(2), lookY: -.55, armR: [60, 50], armL: [60, 50] }, { yaw: 0, react: [[T(53), 'nod', .9], [T(43), 'pop', .4]] });
    focusOn(YOU_L[0], 1.2, YOU_L[1], 1.0, 2.0);
    if (t > T(43) - .1 && t < T(49)) focusOn(BOOK.x, BOOK.y, BOOK.z, 1.0, .6);
  }
  // ================================================================ STAGE
  else {
    dyn.crowd.visible = cam.position.z > 4.2;
    put('will', WILL[0], 0, WILL[1], { expr: t > T(166) ? 'smile' : 'talk', blink: bl(3), mouth: talk(T(164), TE(169), 10), armR: t > T(164) ? [100 + 15 * Math.sin(t * 3), 70] : undefined }, { yaw: 0, react: [[T(166), 'nod', .9]] });
    focusOn(WILL[0], 1.5, WILL[1], 1.0, 2.0);
    look = { ...look, vignette: .45, tint: [1.0, .98, 1.02] };
  }
  if (cp.moving > .15) look.blur = 16;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (t > T(121) - .1 && t < T(121) + .25) { g.save(); g.globalAlpha = .5 * (1 - (t - T(121) + .1) / .35); g.fillStyle = '#fff4d0'; g.fillRect(0, 0, Wd, H); g.restore(); }
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { if (a <= 0) return; g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.3 - .3 * Math.min(1, k * 5), a: Math.min(1, k * 12, (1 - k) * 4) }; };
  const pill = (label, y, col, border, p = 1) => { g.save(); g.translate(Wd * .5, y); g.scale(p * s, p * s); g.font = `900 58px ${FONT}`; const w = g.measureText(label).width + 64;
    g.fillStyle = 'rgba(20,12,34,.85)'; g.beginPath(); g.roundRect(-w / 2, -44, w, 88, 44); g.fill(); g.lineWidth = 6; g.strokeStyle = border; g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(label, 0, 4); g.restore(); };
  if (t < T(13) - .2) { const a = Math.min(1, (T(13) - .2 - t) * 5);
    txt('WHAT IF THE WHOLE VILLAGE', Wd * .5, H * .135, 56, '#ffffff', a); txt('CALLED YOU CRAZY? 🤪', Wd * .5, H * .185, 66, '#ffd23a', a); }
  if (t < T(23) - .2) pill('🍽️ MEALS A DAY: 1', H * .245, '#ffd23a', '#ffd23a', 1 + .3 * Math.max(0, 1 - (t - T(19)) * 4) * (t > T(19) ? 1 : 0));
  if (t > T(106) && t < T(134) - .2) { const on = t > T(121); pill(`💡 LIGHTS IN THE VILLAGE: ${on ? 1 : 0}`, H * .245, on ? '#ffe08a' : '#ffffff', on ? '#ffd23a' : '#8a8a9a', 1 + (on ? .35 * Math.max(0, 1 - (t - T(121)) * 3) : 0)); }
  { const p = pop(T(13), 1.6); if (p) txt('MALAWI, 2001', Wd * .5, H * .24, 80 * p.sc, '#ffffff', p.a, -.03); }
  { const p = pop(T(27), 1.4); if (p) txt('$80', Wd * .5, H * .26, 120 * p.sc, '#ff5a4a', p.a, .05); }
  { const p = pop(T(79), 1.6); if (p) txt('"MISALA" = CRAZY', Wd * .5, H * .25, 74 * p.sc, '#ff5a4a', p.a, -.04); }
  { const p = pop(T(150), 3.4); if (p) { txt('WILLIAM KAMKWAMBA', Wd * .5, H * .25, 64, '#ffffff', p.a); txt('TED, 2007', Wd * .5, H * .29, 46, '#ffd23a', p.a); } }
  { const p = pop(T(164) - .1, TE(169) - T(164) + .5); if (p) txt('"I TRY. AND I MADE IT."', Wd * .5, H * .24, 66, '#ffd23a', p.a); }
  drawBadge(g, Wd, H, 'WHAT IF · TRUE STORY');
  // the END card only
  if (t > T(170) - .1) { const a0 = T(170) - .1, k = Math.min(1, (t - a0) * 5), clk = a0 + .8, clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .2); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#120c20'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore();
    const sc = 1 + .2 * Math.max(0, 1 - (t - a0) * 4), bob = Math.sin(t * 4) * 6 * s;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .34 + bob); g.scale(sc * s, sc * s);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#120c20'; g.lineWidth = 10; g.beginPath(); g.roundRect(-400, -80, 800, 140, 50); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-40, 58); g.lineTo(0, 116); g.lineTo(40, 58); g.closePath(); g.fill(); g.stroke(); g.fillRect(-36, 50, 72, 14);
    g.fillStyle = '#120c20'; g.font = `900 48px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WHAT WOULD YOU BUILD? 👇', 0, -8); g.restore();
    if (t > TE(175) + .1) { const k2 = Math.min(1, (t - TE(175) - .1) * 5), cl = t > TE(175) + .6, ps = cl ? 1 + .2 * Math.max(0, 1 - (t - TE(175) - .6) * 4) : 1;
      g.save(); g.globalAlpha = k2; g.translate(Wd * .5, H * .8); g.scale(ps * s, ps * s); g.fillStyle = cl ? '#5a5a66' : '#e8302a'; g.strokeStyle = '#120c20'; g.lineWidth = 8;
      g.beginPath(); g.roundRect(-170, -40, 340, 80, 40); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = `900 38px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cl ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 3); g.restore(); } }
}
