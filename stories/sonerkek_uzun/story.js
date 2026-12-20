// sonerkek_uzun ("What If You Were the Only Man Left on Earth?", the LONG 16:9 video, ~339 s, What If #16).
// Every man vanished at 3:07; you (18) are the last one; the world hunts you for a $1B reward; six days on the run with Zoe;
// the twist: PROJECT 3:07 (a government weapon) and the reward was a hunt to erase the proof (you). Ends on "you're not alone"
// + TO BE CONTINUED / Comment PART 2. Sets side by side, only the one the camera is in is visible, with its own lights:
//   HOME (x 0)      dad's room (bed, pajamas lying flat, ringing phone), brother's room (headphones), living room (sofa, TV, front door)
//   STREET (x 100)  a sunny city street: cafe + pizza fronts, TV store window, giant screen, bus, basketball court; later drones
//   CAFE (x 200)    the coffee shop line; the girl drops her cup
//   MALL (x 300)    upper food court deck, the escalator going up, the MEN's room, the subway stairs
//   SUB (x 400)     the subway car (40 women), the emergency door, the dark tunnel
//   ROAD (x 1000)   the highway chase (cars, helicopter), the forest + campfire, the gas station / car wash / vending machine
//   ROOF (x 1300)   the night rooftop: helicopters, spotlights, a crowd of phone lights in the street far below
//   LAB (x 1600)    the white room: long table, the PROJECT 3:07 wall file, a wall screen, the laptop (LIVE)
//   GATE (x 1900)   the facility gates at night: millions of people with phone lights; the gate opens
// Words by index T(i). No hard cuts (whips and glides). Characters move with engine/src/alive.js.
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { glow, addBlend } from '/engine/src/fx.js';
import { drawBadge, drawCta } from '/engine/src/engage.js';
import { alive, talkBody, walk, run, react, idle } from '/engine/src/alive.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, card, skyDome, hash } from '/stories/misir/lib.js';
import { babyCard, screenCard, eggFace } from '/stories/iq/sets.js';
import { D } from '/engine/src/vista.js';
import { rng, woodTex } from '/engine/src/paint.js';

export const NAME = 'sonerkek_uzun';
export const FPS = 30;
export const SIZE = [1920, 1080];
export const CAPTION = { y: .86 };
export let DUR = 339;
export const CUES = [];
export const OPT = { camHook: null };   // camHook(t, cam): a cut-down video (the Short) may re-frame a shot
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {};
const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
const YOU = { hat: 'hair', hairColor: '#3a2618', height: 1.74 };
const HOOD = { cloth: '#5a6a80', clothDark: '#3c4858', pocket: true };
const TEE = { cloth: '#f2f2f6', clothDark: '#b8bcc8' };
const ZOE = { hat: 'long', hatBack: true, hairColor: '#1e1418', cap: '#d8262a', cloth: '#4a7ab8', clothDark: '#2e5488', boots: '#2a2a34', height: 1.64 };
const W = (hat, hair, cloth, o = {}) => ({ hat, hatBack: hat !== 'hair', hairColor: hair, cloth, clothDark: undefined, height: 1.6 + (o.h || 0), ...o });
export const LOOK = {
  youH: { ...YOU, ...HOOD },                                             // at home, hood down
  you: { ...YOU, ...HOOD, hat: 'hood', hatBack: true, hatColor: '#4e5c70' }, // outside, hood up
  you2: { ...YOU, ...TEE },                                               // the hoodie is gone
  you3: { ...YOU, ...TEE, hairColor: '#d8b060', glasses: true },          // after the haircut: bleached, glasses
  youS: { ...YOU, ...HOOD, body: 'sit', height: 1.32 },                   // asleep on the sofa
  you2S: { ...YOU, ...TEE, body: 'sit', height: 1.32 },
  you3S: { ...YOU, ...TEE, hairColor: '#d8b060', glasses: true, body: 'sit', height: 1.32 },
  zoe: { ...ZOE }, zoeS: { ...ZOE, body: 'sit', height: 1.26 },
  dir: { hat: 'bob', hatBack: true, hairColor: '#9a9aa4', cloth: '#6a6e7a', clothDark: '#484c58', neckTrim: '#e8e8f0', height: 1.72 },
  dirS: { hat: 'bob', hatBack: true, hairColor: '#9a9aa4', cloth: '#6a6e7a', clothDark: '#484c58', neckTrim: '#e8e8f0', body: 'sit', height: 1.34 },
  ag1: { hat: 'bob', hatBack: true, hairColor: '#1a1418', cloth: '#22242c', glasses: true, height: 1.74 },
  ag2: { hat: 'long', hatBack: true, hairColor: '#4a2a1a', cloth: '#22242c', glasses: true, height: 1.7 },
  girl: { hat: 'wavy', hatBack: true, hairColor: '#c88a3a', cloth: '#f0a8c8', clothDark: '#c07898', earrings: '#ffd24a', height: 1.62 },
  barista: { hat: 'bob', hatBack: true, hairColor: '#2a1a14', cloth: '#2e6a4a', apron: true, height: 1.62 },
  cop: { hat: 'police', cloth: '#1a2a5a', clothDark: '#101a3a', height: 1.7 },
  bus: { hat: 'long', hatBack: true, hairColor: '#3a2a1a', cap: '#2a5ab8', cloth: '#2a5ab8', clothDark: '#1a3a80', height: 1.66 },
  work: { hat: 'long', hatBack: true, hairColor: '#8a4a2a', cap: '#ffc21a', cloth: '#ff8a1a', clothDark: '#c05a0a', height: 1.68 },
  w0: W('long', '#e0b060', '#e85a6a'), w1: W('bob', '#2a1a14', '#5ac0a8', { h: .06 }), w2: W('wavy', '#7a3a2a', '#8a6ad8'),
  w3: W('long', '#1a1214', '#f0c83a', { h: .04, earrings: '#ffd24a' }), w4: W('bob', '#c87a3a', '#3a8ad8'), w5: W('wavy', '#2a1a14', '#e88a3a', { h: .08 }),
  w6: W('long', '#8a8a96', '#6a9a5a', { glasses: true }), w7: W('long', '#c84a2a', '#ffffff', { h: -.04 }),
  s0: W('long', '#e0b060', '#e85a6a', { body: 'sit', height: 1.26 }), s1: W('bob', '#2a1a14', '#5ac0a8', { body: 'sit', height: 1.26 }),
  s2: W('wavy', '#7a3a2a', '#8a6ad8', { body: 'sit', height: 1.26 }), s3: W('long', '#1a1214', '#f0c83a', { body: 'sit', height: 1.26 }),
  s4: W('bob', '#c87a3a', '#3a8ad8', { body: 'sit', height: 1.26 }), s5: W('wavy', '#2a1a14', '#e88a3a', { body: 'sit', height: 1.26 }),
};
const X = { home: 0, st: 100, cafe: 200, mall: 300, sub: 400, road: 1000, roof: 1300, lab: 1600, gate: 1900 };
export const SETS = {};
const WOMEN = ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'];
// ---------------------------------------------------------------- helpers
const K = (t, p, l, fov = 46, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 46, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
function texOf(w, h, draw, rep = [1, 1]) { const [c, g] = cv(w, h); draw(g, w, h); return tx(c, rep); }
function stripes(a, b, rep, wd = 26) { return texOf(256, 256, (g) => { g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, wd, 256); }, rep); }
function tiles(a, b, rep, n = 2) { return texOf(256, 256, (g) => { g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); const s = 256 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) g.fillRect(i * s, j * s, s, s); }, rep); }
function grid(a, line, rep, n = 4) { return texOf(256, 256, (g) => { g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.strokeStyle = D(line); g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * 256 / n, 0); g.lineTo(i * 256 / n, 256); g.moveTo(0, i * 256 / n); g.lineTo(256, i * 256 / n); g.stroke(); } }, rep); }
function sign(text, w, h, bg, fg, { font = 900, glowc = null } = {}) {
  return card(w, h, 512, (g, cw, ch) => { g.fillStyle = D(bg); g.beginPath(); g.roundRect(0, 0, cw, ch, ch * .18); g.fill(); g.fillStyle = D(fg); g.font = `${font} ${ch * .6}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    let sz = ch * .6; while (g.measureText(text).width > cw * .9) { sz *= .92; g.font = `${font} ${sz}px ${FONT}`; } g.fillText(text, cw / 2, ch * .54); }, { layer: 0, gain: glowc ? 1.6 : 1.05 });
}
// a facade strip: storeys of windows over a row of shop fronts; cols = [{ w, col, name, shop }]
function facadeTex(cols, H = 12, night = false, seed = 1) {
  const R = rng(seed), PX = 64, Wt = cols.reduce((a, c) => a + c.w, 0);
  return texOf(Math.round(Wt * PX), Math.round(H * PX), (g, w, h) => {
    let x = 0;
    for (const c of cols) {
      const cw = c.w * PX; g.fillStyle = D(c.col); g.fillRect(x, 0, cw, h);
      g.fillStyle = D(c.col, 1); g.globalAlpha = .18; g.fillStyle = '#000'; g.fillRect(x + cw - 6, 0, 6, h); g.globalAlpha = 1;
      // windows on the floors above the shop
      for (let fy = h - 4.2 * PX; fy > PX * .6; fy -= 2.6 * PX) for (let wx = x + PX * .45; wx < x + cw - PX * 1.1; wx += PX * 1.3) {
        const lit = night ? R() < .55 : R() < .1; g.fillStyle = night ? (lit ? '#ffd98a' : '#1a2234') : (lit ? '#dcecff' : '#7a9ac0');
        g.fillRect(wx, fy - PX * 1.4, PX * .8, PX * 1.3); g.strokeStyle = D(c.col, 1); g.globalAlpha = .5; g.strokeStyle = '#2a2430'; g.lineWidth = 3; g.strokeRect(wx, fy - PX * 1.4, PX * .8, PX * 1.3); g.globalAlpha = 1; }
      // the shop front: a band, a sign, a glass window and a door
      if (c.shop) { const sy = h - 3.4 * PX;
        g.fillStyle = D(c.band || '#2a3040'); g.fillRect(x, sy - PX * .55, cw, PX * .7);
        if (c.name) { g.fillStyle = D(c.ink || '#ffffff'); g.font = `900 ${PX * .48}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.name, x + cw / 2, sy - PX * .2); }
        g.fillStyle = night ? '#ffe0a8' : '#a8cce8'; g.fillRect(x + PX * .3, sy + PX * .35, cw - PX * 1.6, PX * 2.3);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(x + PX * .6, sy + PX * 2.6); g.lineTo(x + PX * 1.4, sy + PX * .4); g.lineTo(x + PX * 1.8, sy + PX * .4); g.lineTo(x + PX * 1, sy + PX * 2.6); g.fill();
        g.fillStyle = D('#3a2a2a'); g.fillRect(x + cw - PX * 1.15, sy + PX * .4, PX * .85, PX * 2.9); }
      x += cw;
    }
  });
}
function skyFor(kind) {
  if (kind === 'day') return skyDome(160, [[0, '#5aa8f0'], [.45, '#9ad0f8'], [.62, '#e8f4ff']], { haze: '#f0f6ff' });
  if (kind === 'dusk') return skyDome(160, [[0, '#2a3a7a'], [.4, '#e87a5a'], [.62, '#ffd09a']], { haze: '#ffd8b0' });
  return skyDome(160, [[0, '#04060e'], [.45, '#0e1430'], [.62, '#2a2440']], { stars: 260, haze: '#3a3050' });
}
function lights(L, { hemi = ['#cfe4ff', '#6a5a4a', .9], sun = ['#fff4e0', 2.2, [10, 20, 12]], amb = .25 } = {}) {
  const h = new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]); L.add(h);
  const a = new THREE.AmbientLight('#ffffff', amb); L.add(a);
  let d = null; if (sun) { d = new THREE.DirectionalLight(sun[0], sun[1]); d.position.set(...sun[2]); d.castShadow = true; d.shadow.mapSize.set(2048, 2048);
    const sc = d.shadow.camera; sc.left = -20; sc.right = 20; sc.top = 20; sc.bottom = -20; sc.far = 80; d.shadow.bias = -.0006; L.add(d); L.add(d.target); }
  return { h, a, d };
}

// ---------------------------------------------------------------- the crowd: painted women, back / front / phone-up
const FOLK = [['#e85a6a', '#e0b060'], ['#5ac0a8', '#2a1a14'], ['#8a6ad8', '#7a3a2a'], ['#f0c83a', '#1a1214'], ['#3a8ad8', '#c87a3a'], ['#e88a3a', '#2a1a14'],
  ['#6a9a5a', '#8a8a96'], ['#d84a8a', '#3a2a24'], ['#2a5ab8', '#e0c080'], ['#ff8a1a', '#8a4a2a'], ['#22242c', '#1a1418'], ['#f2f2f6', '#c84a2a']];
const FW = 128, FH = 288, INK = '#2a1a2c';
function folk(g, w, h, [cloth, hair], mode) {
  const x = w / 2, s = h * .96, y = h - 4, hw = s * .3, hh = hw * .93, hy = y - s + hh * .55;
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = D(INK); const lw = 3.2;
  const front = mode !== 'back';
  g.fillStyle = D(hair); g.beginPath(); g.ellipse(x, hy + hh * .5, hw * .6, hh * 1.0, 0, 0, 6.29); g.fill();
  const by0 = hy + hh * .45, by1 = y - s * .3;
  g.lineWidth = lw * 2; g.beginPath(); g.moveTo(x - s * .05, by1); g.lineTo(x - s * .06, y); g.moveTo(x + s * .05, by1); g.lineTo(x + s * .06, y); g.stroke();
  // arms: down, or the right one up holding a phone
  g.beginPath(); g.moveTo(x - s * .12, by0 + s * .05); g.lineTo(x - s * .17, by1); g.stroke();
  if (mode === 'phone') { g.beginPath(); g.moveTo(x + s * .12, by0 + s * .05); g.lineTo(x + s * .2, by0 - s * .2); g.stroke();
    g.fillStyle = '#1a1a22'; g.fillRect(x + s * .15, by0 - s * .33, s * .1, s * .16); g.fillStyle = '#dff0ff'; g.fillRect(x + s * .165, by0 - s * .315, s * .07, s * .13); }
  else { g.beginPath(); g.moveTo(x + s * .12, by0 + s * .05); g.lineTo(x + s * .17, by1); g.stroke(); }
  g.fillStyle = D(cloth); g.lineWidth = lw; g.beginPath(); g.roundRect(x - s * .13, by0, s * .26, by1 - by0, s * .06); g.fill(); g.stroke();
  g.fillStyle = D('#fbf6f0'); g.lineWidth = lw * 1.2; g.beginPath(); g.ellipse(x, hy, hw / 2, hh / 2, 0, 0, 6.29); g.fill(); g.stroke();
  if (front) {
    g.fillStyle = D(hair); g.beginPath(); g.ellipse(x, hy - hh * .32, hw * .5, hh * .22, 0, Math.PI, 0); g.fill();
    g.fillStyle = D(INK); for (const sg of [-1, 1]) { g.beginPath(); g.ellipse(x + sg * hw * .13, hy, hw * .05, hw * .065, 0, 0, 6.29); g.fill(); }
    g.lineWidth = 2.5; g.beginPath(); if (mode === 'phone') g.ellipse(x, hy + hw * .19, hw * .05, hw * .06, 0, 0, 6.29); else g.arc(x, hy + hw * .14, hw * .08, .3, Math.PI - .3); mode === 'phone' ? g.stroke() : g.stroke();
  } else { g.fillStyle = D(hair); g.beginPath(); g.ellipse(x, hy - hh * .02, hw * .5, hh * .5, 0, 0, 6.29); g.fill(); }
}
let FOLKTEX = null;
function folkTex() {
  if (FOLKTEX) return FOLKTEX;
  FOLKTEX = FOLK.map(f => ['back', 'front', 'phone'].map(m => { const [c, g] = cv(FW, FH); folk(g, FW, FH, f, m); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }));
  return FOLKTEX;
}
// a crowd of cards; spots = [[x, z, h?], ...]; each card billboards to the camera (yaw) every frame
function crowd(g, spots, seed = 1, { tint = 1, phoneLight = false } = {}) {
  const tex = folkTex(), R = rng(seed), list = [];
  for (const [x, z, hh] of spots) {
    const v = Math.floor(R() * FOLK.length), hgt = hh || 1.5 + R() * .22;
    const mats = tex[v].map(t => new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .3, color: new THREE.Color(tint, tint, tint) }));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(hgt * FW / FH, hgt), mats[0]); m.geometry.translate(0, hgt / 2, 0); m.position.set(x, 0, z); m.userData.noShadow = true;
    g.add(m);
    m.layers.set(1);   // the character depth pass ignores alphaTest: on layer 0 the cards' boxes showed as outlines
    const o = { m, mats, x, z, ph: R() * 6.28, sp: .8 + R() * .5, hgt, v };
    if (phoneLight) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(.22, .22), new THREE.MeshBasicMaterial({ map: dotTex(), color: HDR(2.2, 2.3, 2.6), transparent: true, depthWrite: false, fog: false })); addBlend(gl.material);
      gl.position.set(hgt * FW / FH * .23, hgt * .73, .02); gl.visible = false; m.add(gl); o.gl = gl; }
    list.push(o);
  }
  return list;
}
let DOT = null;
function dotTex() { if (DOT) return DOT; const [c, g] = cv(64, 64); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(220,235,255,.7)'); gr.addColorStop(1, 'rgba(200,220,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); DOT = new THREE.CanvasTexture(c); return DOT; }
// per frame: face the camera; mode 'back' | 'front' | 'phone'; dx/dz move the whole crowd; jog = running bounce
function crowdTick(list, cam, t, mode, { dx = 0, dz = 0, jog = 0, light = false, turn = null } = {}) {
  for (const o of list) {
    const mm = typeof mode === 'function' ? mode(o) : mode, k = mm === 'back' ? 0 : mm === 'front' ? 1 : 2;
    if (o.m.material !== o.mats[k]) o.m.material = o.mats[k];
    const bob = jog ? Math.abs(Math.sin(t * 9 * o.sp + o.ph)) * .08 * jog : Math.sin(t * 1.6 * o.sp + o.ph) * .008;
    o.m.position.set(o.x + dx * (typeof dx === 'number' ? 1 : 0), bob, o.z + dz);
    o.m.rotation.y = Math.atan2(cam.position.x - o.m.position.x, cam.position.z - o.m.position.z);
    o.m.rotation.z = jog ? Math.sin(t * 9 * o.sp + o.ph) * .05 * jog : 0;
    if (o.gl) o.gl.visible = light && k === 2;
    o.m.visible = Math.hypot(cam.position.x - o.m.position.x, cam.position.z - o.m.position.z) > 1.1;
  }
}

// ---------------------------------------------------------------- HOME (x 0): dad's room | brother's room | living room
function drawTV(g, w, h, mode = 'news', t = 0) {
  g.fillStyle = '#0a0c14'; g.fillRect(0, 0, w, h);
  const shake = mode === 'news' ? Math.sin(t * 40) * w * .004 : 0;
  if (mode === 'off') return;
  if (mode === 'news') {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a3a7a'); gr.addColorStop(1, '#0a1a3a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a5ab8'; g.fillRect(w * .55, h * .1, w * .38, h * .45); g.fillStyle = '#ffffff'; g.font = `900 ${h * .1}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('3:07 AM', w * .74, h * .33);
    eggFace(g, w * .3, h * .42, h * .17, { hair: '#2a1a14', cloth: '#c8202a', long: true });
    g.fillStyle = '#f2c8a8'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w * .3 + s * h * .12 + shake * 2, h * .7, h * .04, h * .03, 0, 0, 6.29); g.fill(); }   // shaking hands
    g.fillStyle = '#d8202a'; g.fillRect(0, h * .74, w, h * .13); g.fillStyle = '#ffffff'; g.font = `900 ${h * .075}px ${FONT}`; g.textAlign = 'left'; g.fillText('BREAKING: EVERY MAN ON EARTH VANISHED', w * .03, h * .81);
    g.fillStyle = '#0a0c14'; g.fillRect(0, h * .87, w, h * .13); g.fillStyle = '#ffd23a'; g.font = `800 ${h * .06}px ${FONT}`; g.fillText('NO BODIES · NO TRACE · "THEY ARE NOT COMING BACK"', w * .03 - (t * 60) % (w * .4), h * .935);
    g.fillStyle = '#d8202a'; g.beginPath(); g.arc(w * .06, h * .08, h * .025, 0, 6.29); g.fill(); g.fillStyle = '#fff'; g.font = `900 ${h * .05}px ${FONT}`; g.fillText('LIVE', w * .085, h * .085);
  } else if (mode === 'face' || mode === 'board') {
    g.fillStyle = '#10182a'; g.fillRect(0, 0, w, h);
    // your photo from the cafe: the hood, the startled eyes
    g.fillStyle = '#d8e4f0'; g.fillRect(w * .08, h * .1, w * .42, h * .62);
    eggFace(g, w * .29, h * .38, h * .16, { hair: '#3a2618', cloth: '#5a6a80' });
    g.strokeStyle = '#ff3a3a'; g.lineWidth = h * .012; g.beginPath(); g.arc(w * .29, h * .52, h * .05, 0, 6.29); g.stroke();
    g.fillStyle = '#ffffff'; g.font = `900 ${h * .085}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    if (mode === 'face') { g.fillText('THE LAST MAN', w * .54, h * .3); g.fillText('ON EARTH', w * .54, h * .42); g.fillStyle = '#ffd23a'; g.fillText('IS ALIVE', w * .54, h * .54); }
    else { g.fillStyle = '#ffd23a'; g.fillText('HAVE YOU', w * .54, h * .28); g.fillText('SEEN HIM?', w * .54, h * .4); g.fillStyle = '#ffffff'; g.font = `900 ${h * .1}px ${FONT}`; g.fillText('$1,000,000,000', w * .54, h * .58); }
    g.fillStyle = '#d8202a'; g.fillRect(0, h * .8, w, h * .2); g.fillStyle = '#fff'; g.font = `900 ${h * .075}px ${FONT}`; g.textAlign = 'center'; g.fillText(mode === 'face' ? 'BREAKING NEWS · 1,000,000,000 VIEWS' : 'REWARD · CALL 0-800-LAST-MAN', w / 2, h * .9);
  } else if (mode === 'pres') {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a3a6a'); gr.addColorStop(1, '#141c38'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#e8e8f0' : '#c8202a'; g.fillRect(w * .62, h * (.1 + i * .05), w * .3, h * .05); } g.fillStyle = '#2a3a8a'; g.fillRect(w * .62, h * .1, w * .12, h * .2);
    eggFace(g, w * .38, h * .36, h * .15, { hair: '#7a4a2a', cloth: '#c8202a', long: true });
    g.fillStyle = '#5a3a2a'; g.fillRect(w * .26, h * .58, w * .24, h * .22); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(w * .38, h * .67, h * .05, 0, 6.29); g.fill();
    g.fillStyle = '#d8202a'; g.fillRect(0, h * .8, w, h * .2); g.fillStyle = '#fff'; g.font = `900 ${h * .08}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('THE PRESIDENT · REWARD: $1,000,000,000', w / 2, h * .9);
  } else if (mode === 'static') { const R = rng(Math.floor(t * 30)); for (let i = 0; i < 400; i++) { const v = Math.floor(R() * 255); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(R() * w, R() * h, w * .03, h * .02); } }
}
function pajamas(g, w, h) {   // a striped pajama set lying flat, like someone melted out of it (top of the canvas = the pillow end)
  g.clearRect(0, 0, w, h); g.lineJoin = 'round';
  const pj = (path) => { g.save(); path(); g.clip(); g.fillStyle = '#bcd0f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a98d0'; for (let x = 0; x < w; x += 22) g.fillRect(x, 0, 10, h); g.restore(); path(); g.strokeStyle = '#4a5a8a'; g.lineWidth = 5; g.stroke(); };
  pj(() => { g.beginPath(); g.moveTo(w * .3, h * .12); g.lineTo(w * .7, h * .12); g.lineTo(w * .95, h * .22); g.lineTo(w * .88, h * .3); g.lineTo(w * .72, h * .24); g.lineTo(w * .7, h * .5); g.lineTo(w * .3, h * .5); g.lineTo(w * .28, h * .24); g.lineTo(w * .12, h * .3); g.lineTo(w * .05, h * .22); g.closePath(); });
  pj(() => { g.beginPath(); g.moveTo(w * .3, h * .5); g.lineTo(w * .7, h * .5); g.lineTo(w * .72, h * .95); g.lineTo(w * .53, h * .95); g.lineTo(w * .5, h * .6); g.lineTo(w * .47, h * .95); g.lineTo(w * .28, h * .95); g.closePath(); });
  g.fillStyle = '#ffffff'; for (let y = .18; y < .48; y += .08) { g.beginPath(); g.arc(w * .5, h * y, 5, 0, 6.29); g.fill(); }
}
function buildHome(scene) {
  const { g, L } = newSet(scene, 'home'), x0 = X.home;
  const wall = painted(stripes('#e8dcc8', '#e0d2bc', [6, 2], 30)), floor = painted(woodTex ? woodTex('#b88a5a', 3) : null, {}) ;
  plane(10, 6, flat('#c8945e'), x0, 0, 0, g, { rx: -Math.PI / 2 });
  for (let i = 0; i < 18; i++) box(10, .004, .02, flat('#9a6a3e'), x0, .002, -3 + i * .34, g);
  plane(10, 2.8, wall, x0, 1.4, -3, g); plane(6, 2.8, wall, x0 - 5, 1.4, 0, g, { ry: Math.PI / 2 }); plane(6, 2.8, wall, x0 + 5, 1.4, 0, g, { ry: -Math.PI / 2 });
  plane(10, 6, flat('#f4efe6'), x0, 2.8, 0, g, { rx: Math.PI / 2 });
  for (const px of [-1.8, 1.2]) box(.12, 2.8, 2.6, flat('#e4d8c2'), x0 + px, 1.4, -1.7, g);       // partitions (open toward the camera)
  // windows: morning light
  const skyT = texOf(256, 256, (q, w, h) => { const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8ac8f8'); gr.addColorStop(1, '#e8f6ff'); q.fillStyle = gr; q.fillRect(0, 0, w, h); q.fillStyle = '#7ab86a'; q.fillRect(0, h * .78, w, h * .22); q.fillStyle = '#5a9a5a'; for (let i = 0; i < 6; i++) { q.beginPath(); q.arc(i * 50 + 20, h * .8, 30, Math.PI, 0); q.fill(); } });
  for (const wx of [-3.4, -.3, 3.9]) { const wm = plane(1.3, 1.1, basic(HDR(1.6, 1.6, 1.6), { map: skyT }), x0 + wx, 1.7, -2.99, g); wm.userData.noShadow = true; box(1.42, .08, .1, flat('#f4f4f4'), x0 + wx, 1.12, -2.95, g); box(1.42, .08, .06, flat('#f4f4f4'), x0 + wx, 2.28, -2.97, g); }
  // dad's bed (x -3.3), pajamas lying flat, nightstand with his phone
  const bx = x0 - 3.3; box(1.5, .42, 2.1, flat('#6a4a3a'), bx, .21, -1.9, g); box(1.44, .14, 2.0, flat('#f2f0ea'), bx, .49, -1.9, g); box(1.5, .9, .1, flat('#5a3a2a'), bx, .45, -2.95, g);
  box(1.4, .1, 1.3, flat('#5a7ab0'), bx, .58, -1.5, g); box(.9, .12, .4, flat('#ffffff'), bx, .6, -2.6, g);
  const pj = card(1.0, 1.5, 512, pajamas, { layer: 0, lit: true }); pj.rotation.x = -Math.PI / 2; pj.position.set(bx, .64, -1.75); g.add(pj);
  box(.5, .55, .45, flat('#7a5a3a'), x0 - 4.5, .27, -2.6, g);
  dyn.dadPhone = box(.09, .015, .17, flat('#1a1a22'), x0 - 4.5, .56, -2.55, g); dyn.dadScreen = plane(.075, .15, basic(HDR(2, 2.2, 2.4)), x0 - 4.5, .569, -2.55, g, { rx: -Math.PI / 2 }); dyn.dadScreen.visible = false;
  // brother's bed (x -.3): headphones on the pillow, still playing
  const qx = x0 - .3; box(1.3, .4, 2.0, flat('#3a5a8a'), qx, .2, -1.95, g); box(1.24, .14, 1.9, flat('#e8eef8'), qx, .47, -1.95, g); box(1.3, .1, 1.2, flat('#e8583a'), qx, .56, -1.5, g); box(.8, .12, .36, flat('#ffffff'), qx, .58, -2.65, g);
  const hp = new THREE.Mesh(new THREE.TorusGeometry(.13, .025, 8, 20, Math.PI), flat('#1a1a22')); hp.position.set(qx, .72, -2.6); g.add(hp);
  for (const s of [-1, 1]) cyl(.06, .06, .05, flat('#d8202a'), qx + s * .13, .66, -2.6, g, 14).rotation.z = Math.PI / 2;
  dyn.notes = []; for (let i = 0; i < 4; i++) { const n = card(.16, .16, 64, (q, w, h) => { q.fillStyle = '#2a7ae8'; q.font = `900 ${h * .9}px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(i % 2 ? '♪' : '♫', w / 2, h / 2); }); g.add(n); dyn.notes.push(n); }
  box(1.2, .9, .03, flat('#2a3a5a'), qx + 1.0, 1.7, -2.98, g);   // a poster
  // living room (x 3.1): sofa, TV on the back wall, side table with the alarm, the front door on the right wall
  const lx = x0 + 3.1; box(2.0, .45, .9, flat('#5a7a6a'), lx, .22, .6, g); box(2.0, .5, .2, flat('#4a6a5a'), lx, .65, 1.0, g); for (const s of [-1, 1]) box(.2, .35, .9, flat('#4a6a5a'), lx + s * 1.0, .55, .6, g);
  box(1.6, .5, .45, flat('#3a2a22'), lx, .25, -2.7, g);
  dyn.tv = screenCard(1.6, .9, 1024, drawTV, { gain: 1.25 }); dyn.tv.position.set(lx, 1.35, -2.93); g.add(dyn.tv); box(1.7, 1.0, .05, flat('#0a0a10'), lx, 1.35, -2.96, g);
  box(.4, .5, .4, flat('#7a5a3a'), lx + 1.35, .25, .4, g);
  dyn.alarm = screenCard(.22, .12, 256, (q, w, h, on) => { q.fillStyle = '#100808'; q.fillRect(0, 0, w, h); q.fillStyle = on ? '#ff3a2a' : '#6a1a14'; q.font = `900 ${h * .7}px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('07:00', w / 2, h / 2); }, { gain: 1.6 });
  dyn.alarm.position.set(lx + 1.35, .58, .5); dyn.alarm.rotation.y = -.5; g.add(dyn.alarm); box(.26, .15, .08, flat('#2a2a30'), lx + 1.35, .57, .47, g).rotation.y = -.5;
  // the front door (right wall, z -.6..+.4), opens outward onto daylight
  box(.06, 2.2, 1.1, flat('#e8e4dc'), x0 + 4.98, 1.1, -1.1, g);
  dyn.door = new THREE.Group(); dyn.door.position.set(x0 + 4.95, 0, -1.65); g.add(dyn.door); box(.06, 2.1, 1.0, flat('#7a3a2a'), 0, 1.05, .5, dyn.door); cyl(.03, .03, .08, flat('#ffd24a'), -.06, 1.0, .9, dyn.door, 10).rotation.z = Math.PI / 2;
  const out = plane(1.0, 2.1, basic(HDR(2.6, 2.6, 2.6)), x0 + 5.3, 1.05, -1.15, g, { ry: -Math.PI / 2 }); out.userData.noShadow = true;
  const lt = lights(L, { hemi: ['#fff4e0', '#8a6a4a', 1.0], sun: ['#fff0d8', 1.6, [x0 + 2, 9, 8]], amb: .3 }); lt.d.target.position.set(x0, 0, -1);
  const pl = new THREE.PointLight('#ffe8c8', 6, 9, 1.4); pl.position.set(x0, 2.5, 0); L.add(pl);
  shadows(g);
}

// ---------------------------------------------------------------- STREET (x 100)
const ST = { cafe: -6, tvs: 6, pizza: -12, game: 14, bus: -18, court: 30 };
function buildStreet(scene) {
  const { g, L } = newSet(scene, 'st'), x0 = X.st;
  const sky = skyFor('day'); sky.position.set(x0, 0, 0); g.add(sky); dyn.stSky = sky;
  plane(140, 3.1, painted(tiles('#cfc8bc', '#c4bcae', [70, 2], 2)), x0, .12, .35, g, { rx: -Math.PI / 2 });
  box(140, .118, .14, flat('#a8a094'), x0, .059, 1.97, g);
  plane(140, 30, painted(texOf(512, 256, (q, w, h) => { q.fillStyle = '#5a5a62'; q.fillRect(0, 0, w, h); q.fillStyle = '#ffffff'; for (let x = 0; x < w; x += 64) q.fillRect(x, h * .49, 32, 4); }, [35, 1])), x0, 0, 17, g, { rx: -Math.PI / 2 });
  const cols = [];
  const PAL = ['#e8b8a0', '#a8c0d8', '#e8d8a8', '#c8a8c8', '#a8d0b8', '#e0c0a0', '#b8b8d0'];
  const shops = { [-12]: ['PIZZA', '#d8302a'], [-6]: ['COFFEE', '#5a3a2a'], [6]: ['ELECTRONICS', '#2a5ab8'], [14]: ['GAME ZONE', '#8a3ad8'] };
  for (let x = -50; x < 26; x += 4) { const sh = shops[x + 2] || shops[x]; cols.push({ w: 4, col: PAL[((x + 50) / 4) % PAL.length], shop: true, name: sh ? sh[0] : null, band: sh ? sh[1] : '#3a3a4a' }); }
  const fac = plane(76, 12, painted(facadeTex(cols, 12, false, 3)), x0 - 12, 6, -1.2, g); dyn.stFacade = fac;
  // the far side of the road (seen in reverse shots), a lower block
  plane(76, 10, painted(facadeTex(cols.slice().reverse(), 10, false, 7)), x0 - 12, 5, 32, g, { ry: Math.PI });
  // the giant screen over the street, the TV store window (6 TVs)
  dyn.giant = screenCard(8, 4.5, 1024, drawTV, { gain: 1.3 }); dyn.giant.position.set(x0 + 0, 8.4, -1.1); g.add(dyn.giant); box(8.4, 4.9, .3, flat('#1a1a22'), x0, 8.4, -1.3, g);
  dyn.tvs = []; for (let i = 0; i < 6; i++) { const s = screenCard(.8, .46, 512, drawTV, { gain: 1.25 }); s.position.set(x0 + ST.tvs - 1.4 + (i % 3) * .95, 1.2 + Math.floor(i / 3) * .58, -1.12); g.add(s); dyn.tvs.push(s); }
  // pizza table, the bus, the court
  cyl(.5, .5, .05, flat('#f2f2f2'), x0 + ST.pizza, .86, 1.0, g); cyl(.05, .05, .74, flat('#3a3a40'), x0 + ST.pizza, .49, 1.0, g);
  dyn.pizza = []; for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .02, 3, 1, false, i * 1.57, 1.0), flat('#f0b040')); p.position.set(x0 + ST.pizza, .9, 1.0); g.add(p); dyn.pizza.push(p); }
  const bus = new THREE.Group(); bus.position.set(x0 + ST.bus, 0, 4.2); g.add(bus);
  box(9, 2.6, 2.4, flat('#f0c020'), 0, 1.7, 0, bus); box(8.4, .8, 2.42, flat('#2a3a5a'), 0, 2.2, 0, bus); for (const xx of [-3.2, 3.2]) for (const zz of [-1.1, 1.1]) { const w = cyl(.5, .5, .3, flat('#1a1a1e'), xx, .5, zz, bus, 16); w.rotation.x = Math.PI / 2; }
  plane(10, 9, painted(texOf(256, 256, (q, w, h) => { q.fillStyle = '#e8743a'; q.fillRect(0, 0, w, h); q.strokeStyle = '#ffffff'; q.lineWidth = 4; q.strokeRect(10, 10, w - 20, h - 20); q.beginPath(); q.moveTo(w / 2, 10); q.lineTo(w / 2, h - 10); q.stroke(); q.beginPath(); q.arc(w / 2, h / 2, 40, 0, 6.29); q.stroke(); })), x0 + ST.court, .02, -3, g, { rx: -Math.PI / 2 });
  cyl(.07, .07, 3.4, flat('#5a5a66'), x0 + ST.court + 4.6, 1.7, -3, g); box(.06, 1.0, 1.4, flat('#ffffff'), x0 + ST.court + 4.4, 3.2, -3, g);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.24, .02, 8, 20), flat('#ff5a1a')); rim.rotation.x = Math.PI / 2; rim.position.set(x0 + ST.court + 4.15, 2.95, -3); g.add(rim);
  dyn.ball = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), flat('#e8701a')); g.add(dyn.ball);
  for (let i = 0; i < 6; i++) { const tx_ = x0 - 40 + i * 12; cyl(.09, .12, 2.6, flat('#6a4a3a'), tx_, 1.3, 2.4, g); const c = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), flat('#5aa04a')); c.position.set(tx_, 3.2, 2.4); g.add(c); }
  // drones (day three): a body, four rotors, a red eye, a scanning cone
  dyn.drones = []; for (let i = 0; i < 9; i++) { const d = new THREE.Group(); g.add(d); box(.5, .12, .5, flat('#2a2a34'), 0, 0, 0, d);
    for (const [a, b] of [[-.32, -.32], [.32, -.32], [-.32, .32], [.32, .32]]) cyl(.18, .18, .02, flat('#8a8a96'), a, .08, b, d, 14);
    const e = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), basic(HDR(3, .3, .3))); e.position.set(0, -.05, .25); d.add(e);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4, 20, 1, true), new THREE.MeshBasicMaterial({ color: HDR(.5, .1, .1), transparent: true, opacity: .25, depthWrite: false, side: THREE.DoubleSide })); addBlend(cone.material); cone.position.y = -2; d.add(cone);
    d.visible = false; dyn.drones.push(d); }
  // the crowd on the sidewalk and across the road
  const R = rng(11), spots = [];
  for (let i = 0; i < 70; i++) spots.push([x0 - 34 + R() * 56, -.8 + R() * 2.4]);
  for (let i = 0; i < 50; i++) spots.push([x0 - 34 + R() * 56, 9 + R() * 14]);
  dyn.stCrowd = crowd(g, spots, 12);
  lights(L, { hemi: ['#d8ecff', '#8a7a6a', 1.0], sun: ['#fff4e0', 2.4, [x0 + 12, 24, 20]], amb: .3 }).d.target.position.set(x0, 0, 0);
  shadows(g);
}

// ---------------------------------------------------------------- CAFE (x 200)
function buildCafe(scene) {
  const { g, L } = newSet(scene, 'cafe'), x0 = X.cafe;
  plane(9, 7, painted(tiles('#e8e0d0', '#2a2a30', [6, 5], 2)), x0, 0, 0, g, { rx: -Math.PI / 2 });
  const wall = painted(stripes('#3a5a4a', '#355444', [4, 1], 40));
  plane(9, 3, wall, x0, 1.5, -3, g); plane(7, 3, wall, x0 - 4.5, 1.5, .5, g, { ry: Math.PI / 2 }); plane(7, 3, wall, x0 + 4.5, 1.5, .5, g, { ry: -Math.PI / 2 }); plane(9, 7, flat('#2a2622'), x0, 3, .5, g, { rx: Math.PI / 2 });
  box(5, 1.05, .7, flat('#6a4a32'), x0 + .5, .52, -2.2, g); box(5.1, .06, .8, flat('#e8e0d0'), x0 + .5, 1.07, -2.2, g);
  box(.8, .6, .5, flat('#b8bcc8'), x0 + 1.8, 1.4, -2.3, g); cyl(.06, .06, .2, flat('#2a2a30'), x0 + 1.6, 1.25, -2.0, g, 10);
  const menu = sign('MENU · LATTE · MOCHA · ☕', 3.4, .9, '#1a1a1e', '#ffffff'); menu.position.set(x0 + .5, 2.3, -2.98); g.add(menu);
  for (let i = 0; i < 5; i++) { const l = cyl(.18, .05, .25, flat('#2a2a30'), x0 - 1.5 + i * 1.0, 2.7, -1.6, g, 14); const b = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), basic(HDR(2.4, 2.0, 1.4))); b.position.set(x0 - 1.5 + i, 2.56, -1.6); g.add(b); }
  for (const [tx_, tz] of [[-3.2, 1.2], [3.3, 1.4]]) { cyl(.45, .45, .04, flat('#e8e0d0'), x0 + tx_, .75, tz, g); cyl(.04, .04, .72, flat('#2a2a30'), x0 + tx_, .38, tz, g); }
  dyn.cup = new THREE.Group(); g.add(dyn.cup); cyl(.05, .04, .13, flat('#ffffff'), 0, .065, 0, dyn.cup, 14); cyl(.052, .052, .02, flat('#5a3a2a'), 0, .14, 0, dyn.cup, 14);
  dyn.splash = new THREE.Mesh(new THREE.CircleGeometry(.35, 20), flat('#6a4428')); dyn.splash.rotation.x = -Math.PI / 2; dyn.splash.position.set(x0 - .4, .012, .35); dyn.splash.visible = false; g.add(dyn.splash);
  lights(L, { hemi: ['#ffe8c8', '#4a3a2a', .9], sun: ['#ffe8d0', 1.0, [x0 + 3, 8, 8]], amb: .35 }).d.target.position.set(x0, 0, -1);
  const p = new THREE.PointLight('#ffd8a0', 8, 10, 1.3); p.position.set(x0, 2.6, 0); L.add(p);
  shadows(g);
}

// ---------------------------------------------------------------- MALL (x 300): upper deck (food court) x -16..-3 at y 4, escalator down to x 5
const MALL = { deck: 4, eTop: -3, eBot: 5, ez: 3.6, men: 11, sub: 18 };
function buildMall(scene) {
  const { g, L } = newSet(scene, 'mall'), x0 = X.mall;
  plane(40, 12, painted(tiles('#f2efe8', '#e2ddd2', [20, 6], 2)), x0, 0, 0, g, { rx: -Math.PI / 2 });
  const sc = [];
  const NAMES = ['SHOES', 'BOOKS', 'TOYS', 'PHONES', 'BURGER', 'NOODLE', 'SPORT', 'GIFTS', 'TACO', 'CANDY'];
  for (let i = 0; i < 10; i++) sc.push({ w: 4, col: ['#f0e8e0', '#e8f0f4'][i % 2], shop: true, name: NAMES[i], band: ['#e85a6a', '#2a8ad8', '#f0a020', '#5ac08a', '#8a5ad8'][i % 5] });
  plane(40, 9, painted(facadeTex(sc, 9, true, 5)), x0, 4.5, -6, g);
  plane(40, 12, flat('#eae6e0'), x0, 9, 0, g, { rx: Math.PI / 2 });
  for (const sd of [-1, 1]) { const sw = plane(12, 9, painted(facadeTex(sc.slice(0, 3), 9, true, 7 + sd)), x0 + sd * 20, 4.5, 0, g); sw.rotation.y = -sd * Math.PI / 2; }   // the side walls (the chase camera looked into the void)
  { const bw = plane(40, 9, flat('#e2ddd4'), x0, 4.5, 6, g); bw.rotation.y = Math.PI; }
  for (let i = 0; i < 5; i++) { const s = plane(3, 10, basic(HDR(2.0, 2.1, 2.3)), x0 - 16 + i * 8, 8.98, 0, g, { rx: Math.PI / 2 }); s.userData.noShadow = true; }
  // the upper deck + glass rail
  const dk = MALL.deck; box(13, .3, 12, flat('#dcd6cc'), x0 + (-16 + MALL.eTop) / 2, dk - .15, 0, g);
  const glass = new THREE.MeshLambertMaterial({ color: '#bfe0f0', transparent: true, opacity: .35 });
  box(.05, 1.0, 9, glass, x0 + MALL.eTop + .02, dk + .5, -1.2, g); box(.08, .06, 9, flat('#c8ccd4'), x0 + MALL.eTop + .02, dk + 1.0, -1.2, g);
  // food court tables (on the deck) with chairs and trays
  dyn.tables = [];
  for (const [tx_, tz] of [[-12, -2], [-9.2, -2], [-6.4, -2], [-12, 1.2], [-9.2, 1.2], [-6.4, 1.2]]) {
    cyl(.55, .55, .05, flat('#ffffff'), x0 + tx_, dk + .76, tz, g); cyl(.05, .05, .74, flat('#8a8a96'), x0 + tx_, dk + .38, tz, g);
    for (const s of [-1, 1]) box(.4, .45, .4, flat('#e8583a'), x0 + tx_ + s * .8, dk + .22, tz, g);
    box(.4, .03, .3, flat('#e8a02a'), x0 + tx_ + .1, dk + .8, tz, g); dyn.tables.push([tx_, tz]);
  }
  // the escalator: a sloped band with steps that scroll UP, side panels
  const len = Math.hypot(MALL.eBot - MALL.eTop, dk), ang = Math.atan2(dk, MALL.eBot - MALL.eTop);
  const stepT = texOf(256, 64, (q, w, h) => { q.fillStyle = '#5a5e66'; q.fillRect(0, 0, w, h); q.fillStyle = '#8a8e96'; for (let x = 0; x < w; x += 32) q.fillRect(x, 0, 8, h); q.fillStyle = '#ffd23a'; for (let x = 0; x < w; x += 32) q.fillRect(x, 0, 3, h); }, [12, 1]);
  dyn.stepT = stepT;
  const esc = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.2), painted(stepT)); esc.position.set(x0 + (MALL.eTop + MALL.eBot) / 2, dk / 2 + .02, MALL.ez);
  esc.rotation.x = -Math.PI / 2; esc.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), -ang); g.add(esc);
  for (const s of [-1, 1]) { const p = box(len, .9, .08, flat('#c8ccd4'), x0 + (MALL.eTop + MALL.eBot) / 2, dk / 2 + .45, MALL.ez + s * .64, g); p.rotation.z = -ang; }
  // the MEN's room door (sparkling), the subway stairs going down
  box(1.2, 2.3, .08, flat('#4a7ab8'), x0 + MALL.men, 1.15, -5.9, g);
  const men = sign('🚹 MEN', 1.6, .45, '#2a5ab8', '#ffffff'); men.position.set(x0 + MALL.men, 2.7, -5.85); g.add(men);
  dyn.sparkle = []; for (let i = 0; i < 6; i++) { const s = card(.25, .25, 64, (q, w, h) => { q.fillStyle = '#ffffff'; q.font = `900 ${h * .9}px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('✦', w / 2, h / 2); }, { gain: 2 }); g.add(s); dyn.sparkle.push(s); }
  box(3, .2, 2.4, flat('#1a1a22'), x0 + MALL.sub, -.05, -3.5, g);
  const sb = sign('SUBWAY ⬇', 2.6, .6, '#1a8a4a', '#ffffff'); sb.position.set(x0 + MALL.sub, 3.0, -5.85); g.add(sb);
  for (let i = 0; i < 6; i++) box(3, .04, .4, flat('#3a3a44'), x0 + MALL.sub, -.1 - i * .25, -2.6 - i * .3, g);
  const R = rng(21), spots = []; for (let i = 0; i < 70; i++) spots.push([x0 - 2 + R() * 22, -4.5 + R() * 9]);
  dyn.mallCrowd = crowd(g, spots, 22);
  const deckSpots = []; for (let i = 0; i < 26; i++) deckSpots.push([x0 - 15 + R() * 11, -4 + R() * 7]);
  dyn.deckCrowd = crowd(g, deckSpots, 23); for (const o of dyn.deckCrowd) o.y = dk;
  lights(L, { hemi: ['#ffffff', '#c8c0b0', 1.1], sun: ['#ffffff', 1.4, [x0 + 4, 20, 10]], amb: .35 }).d.target.position.set(x0, 0, 0);
  shadows(g);
}

// ---------------------------------------------------------------- SUBWAY (x 400): the car x -8..8, the tunnel behind the end door (x < -8)
function buildSub(scene) {
  const { g, L } = newSet(scene, 'sub'), x0 = X.sub;
  plane(16, 2.8, painted(grid('#8a8e98', '#7a7e88', [8, 1], 4)), x0, 0, 0, g, { rx: -Math.PI / 2 });
  plane(16, 2.8, flat('#e8eaf0'), x0, 2.3, 0, g, { rx: Math.PI / 2 });
  for (let i = 0; i < 6; i++) { const s = plane(1.6, .14, basic(HDR(2.4, 2.4, 2.5)), x0 - 6 + i * 2.4, 2.29, 0, g, { rx: Math.PI / 2 }); s.userData.noShadow = true; }
  const tun = texOf(512, 128, (q, w, h) => { q.fillStyle = '#0c0e14'; q.fillRect(0, 0, w, h); q.fillStyle = '#1a1e28'; for (let x = 0; x < w; x += 40) q.fillRect(x, h * .2, 4, h * .6); q.fillStyle = '#ffd88a'; for (let x = 0; x < w; x += 170) q.fillRect(x, h * .35, 60, 6); }, [3, 1]);
  dyn.tunT = tun;
  for (const s of [-1, 1]) {
    plane(16, 2.3, flat('#d8dce4'), x0, 1.15, s * 1.4, g, { ry: s > 0 ? Math.PI : 0 });
    const w = plane(15, .7, basic(HDR(1.1, 1.1, 1.2), { map: tun }), x0, 1.5, s * 1.39, g, { ry: s > 0 ? Math.PI : 0 }); w.userData.noShadow = true;
    box(13, .45, .5, flat('#2a6ad8'), x0, .25, s * 1.12, g); box(13, .5, .1, flat('#2a6ad8'), x0, .65, s * 1.35, g);
  }
  for (let i = 0; i < 5; i++) cyl(.03, .03, 2.3, flat('#c8ccd4'), x0 - 5 + i * 2.5, 1.15, .45 * (i % 2 ? 1 : -1), g, 8);
  box(16, .03, .03, flat('#c8ccd4'), x0, 2.0, .55, g); box(16, .03, .03, flat('#c8ccd4'), x0, 2.0, -.55, g);
  // the doors on the +z side (x 3) slide closed
  dyn.subDoor = []; for (const s of [-1, 1]) { const d = box(.7, 2.0, .06, flat('#b8bcc8'), x0 + 3 + s * .35, 1.0, 1.36, g); dyn.subDoor.push(d); }
  // the end wall with the emergency door (x -8), the tunnel beyond
  box(.08, 2.3, 1.0, flat('#d8dce4'), x0 - 8, 1.15, -.9, g); box(.08, 2.3, 1.0, flat('#d8dce4'), x0 - 8, 1.15, .9, g);
  dyn.emDoor = new THREE.Group(); dyn.emDoor.position.set(x0 - 8, 0, -.4); g.add(dyn.emDoor); box(.06, 2.0, .8, flat('#e8302a'), 0, 1.0, .4, dyn.emDoor);
  const es = sign('EMERGENCY', .7, .16, '#e8302a', '#ffffff'); es.position.set(x0 - 7.94, 2.12, 0); es.rotation.y = Math.PI / 2; g.add(es);
  box(40, .02, 4, flat('#1a1a20'), x0 - 28, -.6, 0, g); for (const s of [-.7, .7]) box(40, .1, .08, flat('#8a8a96'), x0 - 28, -.5, s, g);
  for (let i = 0; i < 40; i++) box(.2, .06, 2.2, flat('#3a2e26'), x0 - 9 - i, -.56, 0, g);
  box(40, 4, .2, flat('#22242c'), x0 - 28, 1.4, -2, g); box(40, 4, .2, flat('#22242c'), x0 - 28, 1.4, 2, g);
  dyn.tunLights = []; for (let i = 0; i < 5; i++) { const l = new THREE.PointLight('#ffb870', 3, 6, 1.6); l.position.set(x0 - 12 - i * 7, 1.8, -1.6); L.add(l); const b = box(.3, .1, .1, basic(HDR(3, 2, 1.2)), x0 - 12 - i * 7, 1.8, -1.85, g); b.userData.noShadow = true; }
  const R = rng(31), spots = []; for (let i = 0; i < 16; i++) spots.push([x0 - 7 + R() * 14, (R() < .5 ? -1 : 1) * (.2 + R() * .3)]);
  dyn.subCrowd = crowd(g, spots, 32);
  lights(L, { hemi: ['#eef4ff', '#6a6a7a', .9], sun: null, amb: .5 });
  const p = new THREE.PointLight('#f0f4ff', 10, 16, 1.2); p.position.set(x0, 2.1, 0); L.add(p); dyn.subLight = p;
  shadows(g);
}

// ---------------------------------------------------------------- ROAD (x 1000): highway along x, forest, gas station (x -90), campfire (x +90)
function makeCar(g, col, lightsOn = true) {
  const car = new THREE.Group(); g.add(car);
  const paint = flat(col), dark = flat('#1e1e24'), glassM = new THREE.MeshLambertMaterial({ color: '#2a3a5a' });
  box(4.4, .7, 1.9, paint, 0, .68, 0, car); box(2.5, .6, 1.8, glassM, .15, 1.33, 0, car); box(2.6, .08, 1.84, paint, .15, 1.66, 0, car);
  for (const [x, z] of [[-1.45, .85], [-1.45, -.85], [1.45, .85], [1.45, -.85]]) { const w = cyl(.36, .36, .24, dark, x, .36, z, car, 16); w.rotation.x = Math.PI / 2; }
  for (const z of [.6, -.6]) { box(.06, .16, .4, basic(HDR(3, 2.8, 2.2)), -2.21, .82, z, car).userData.noShadow = true; box(.06, .16, .4, basic(HDR(2.5, .2, .2)), 2.21, .85, z, car).userData.noShadow = true; }
  if (lightsOn) { const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 20, 1, true), new THREE.MeshBasicMaterial({ color: HDR(.35, .32, .25), transparent: true, opacity: .35, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    addBlend(beam.material); beam.rotation.z = -Math.PI / 2; beam.position.set(-6.6, .8, 0); beam.userData.noShadow = true; car.add(beam); car.beam = beam; }
  car.traverse(o => { if (o.isMesh && !o.userData.noShadow) o.castShadow = true; });
  return car;
}
function makeHeli(g) {
  const h = new THREE.Group(); g.add(h);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 12), flat('#2a2e3a')); body.scale.set(1.5, .9, .9); h.add(body);
  box(3.6, .3, .3, flat('#2a2e3a'), 2.6, .2, 0, h); box(.1, .9, .5, flat('#2a2e3a'), 4.3, .6, 0, h);
  const rot = new THREE.Group(); rot.position.y = 1.15; h.add(rot); box(7, .05, .25, flat('#1a1a1e'), 0, 0, 0, rot); box(.25, .05, 7, flat('#1a1a1e'), 0, 0, 0, rot); h.rot = rot;
  for (const s of [-1, 1]) box(2.4, .08, .08, flat('#1a1a1e'), 0, -1.1, s * .6, h);
  const red = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), basic(HDR(4, .2, .2))); red.position.set(4.3, 1.1, 0); h.add(red); h.red = red;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(4, 26, 24, 1, true), new THREE.MeshBasicMaterial({ color: HDR(.4, .42, .5), transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  addBlend(cone.material); cone.geometry.translate(0, -13, 0); cone.userData.noShadow = true; h.add(cone); h.cone = cone;
  return h;
}
function pine(g, x, z, s = 1, m) { cyl(.12 * s, .16 * s, 1.2 * s, flat('#5a3a2a'), x, .6 * s, z, g, 8); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry((1.5 - i * .35) * s, 2 * s, 10), m); c.position.set(x, (1.6 + i * 1.1) * s, z); g.add(c); } }
const RD = { gas: -90, camp: 90 };
function buildRoad(scene) {
  const { g, L } = newSet(scene, 'road'), x0 = X.road;
  dyn.roadSkyDay = skyFor('dusk'); dyn.roadSkyDay.position.set(x0, 0, 0); g.add(dyn.roadSkyDay);
  dyn.roadSkyNight = skyFor('night'); dyn.roadSkyNight.position.set(x0, 0, 0); g.add(dyn.roadSkyNight);
  plane(320, 8, painted(texOf(512, 64, (q, w, h) => { q.fillStyle = '#4a4a52'; q.fillRect(0, 0, w, h); q.fillStyle = '#f2f2f2'; for (let x = 0; x < w; x += 64) q.fillRect(x, h / 2 - 2, 34, 4); q.fillStyle = '#f0c020'; q.fillRect(0, 2, w, 3); q.fillRect(0, h - 5, w, 3); }, [40, 1])), x0, .01, 0, g, { rx: -Math.PI / 2 });
  plane(320, 120, flat('#4a6a3a'), x0, 0, 0, g, { rx: -Math.PI / 2 }).position.y = -.005;
  const pm = flat('#2e5a36'), R = rng(41);
  for (let i = 0; i < 150; i++) { const x = x0 - 150 + R() * 300, side = R() < .5 ? -1 : 1, z = side * (7 + R() * 30); if (Math.abs(x - (x0 + RD.gas)) < 12 && side < 0 && z > -22) continue; if (Math.abs(x - (x0 + RD.camp)) < 9 && side < 0 && z > -24 && z < -10) continue; pine(g, x, z, .8 + R() * .8, pm); }
  // the gas station: canopy, pumps, a vending machine, the car wash arch with brushes
  const gx = x0 + RD.gas, gz = -13;
  box(12, .4, 7, flat('#f2f2f2'), gx, 4.2, gz, g); box(12.1, .3, .1, flat('#d8202a'), gx, 4.0, gz + 3.5, g); for (const [a, b] of [[-5, -3], [5, -3], [-5, 3], [5, 3]]) box(.3, 4, .3, flat('#e8e8e8'), gx + a, 2, gz + b, g);
  for (const a of [-2, 2]) { box(.6, 1.5, .5, flat('#e8302a'), gx + a, .75, gz, g); }
  plane(30, 20, flat('#5a5a60'), gx, .02, gz, g, { rx: -Math.PI / 2 });
  dyn.vend = box(1.0, 1.9, .7, basic(HDR(1.6, 1.8, 2.2)), gx + 7.5, .95, gz - 2.5, g); dyn.vend.userData.noShadow = true;
  const vs = card(.8, 1.2, 256, (q, w, h) => { q.fillStyle = '#e8f4ff'; q.fillRect(0, 0, w, h); const C = ['#e8302a', '#2a8ad8', '#f0c020', '#5ac08a']; for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { q.fillStyle = C[(r + c) % 4]; q.fillRect(14 + c * 60, 14 + r * 70, 40, 50); } }, { layer: 0, gain: 1.5 }); vs.position.set(gx + 7.5, 1.05, gz - 2.14); g.add(vs);
  for (let i = 0; i < 4; i++) box(.06, 3.6, .06, flat('#8a8a96'), gx - 9 + i * 1.3, 1.8, gz - 2, g);
  box(5, .4, 4.5, flat('#2a6ad8'), gx - 7, 3.8, gz, g); for (const s of [-1, 1]) box(.3, 3.8, 4.5, flat('#2a6ad8'), gx - 7 + s * 2.4, 1.9, gz, g);
  dyn.brushes = []; for (const s of [-1, 1]) { const b = cyl(.5, .5, 3.2, flat('#3ab8e8'), gx - 7 + s * 1.6, 1.8, gz, g, 12); dyn.brushes.push(b); }
  const gl = new THREE.PointLight('#e8f4ff', 16, 18, 1.2); gl.position.set(gx, 3.8, gz); L.add(gl); dyn.gasL = gl;
  // the campfire clearing
  const cx = x0 + RD.camp, cz = -16; dyn.camp = [cx, cz];
  for (const a of [0, 1.2, 2.4, 3.6, 4.8]) { const l = cyl(.08, .08, .9, flat('#5a3a22'), cx + Math.cos(a) * .25, .1, cz + Math.sin(a) * .25, g, 8); l.rotation.set(Math.PI / 2 - .3, a, 0); }
  dyn.fire = []; for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.3 - i * .07, .9 - i * .2, 12), new THREE.MeshBasicMaterial({ color: HDR(3.2, 1.4 - i * .2, .3), transparent: true, opacity: .85, depthWrite: false })); addBlend(f.material); f.position.set(cx, .4, cz); f.userData.noShadow = true; g.add(f); dyn.fire.push(f); }
  dyn.fireL = new THREE.PointLight('#ff9a4a', 12, 14, 1.3); dyn.fireL.position.set(cx, 1.0, cz); L.add(dyn.fireL);
  glow(scene, [cx, .5, cz], '#ffa050', 1.4, .5);
  for (const [a, b] of [[-1.3, .3], [1.3, .3]]) { const lg = cyl(.18, .18, 1.4, flat('#6a4a2a'), cx + a, .18, cz + b, g, 10); lg.rotation.z = Math.PI / 2; lg.rotation.y = a > 0 ? .5 : -.5; }
  // cars: Zoe's (blue), the chasers
  dyn.zcar = makeCar(g, '#2a6ad8'); dyn.chasers = []; for (let i = 0; i < 8; i++) dyn.chasers.push(makeCar(g, ['#e8e8ec', '#d8302a', '#2a2a30', '#f0c020', '#8a8a96', '#5ac08a', '#e85a8a', '#3a5aa8'][i]));
  dyn.heli = makeHeli(g);
  const lt = lights(L, { hemi: ['#ffd8b0', '#3a4a3a', .9], sun: ['#ffc890', 1.8, [x0 - 40, 30, 20]], amb: .25 }); dyn.roadLt = lt;
  dyn.moon = new THREE.DirectionalLight('#8aa0ff', .5); dyn.moon.position.set(x0, 30, 20); L.add(dyn.moon);
  shadows(g);
}

// ---------------------------------------------------------------- ROOF (x 1300): a rooftop at night, the city around, the crowd far below
function buildRoof(scene) {
  const { g, L } = newSet(scene, 'roof'), x0 = X.roof;
  const sky = skyFor('night'); sky.position.set(x0, -20, 0); g.add(sky);
  plane(18, 18, painted(texOf(256, 256, (q, w, h) => { q.fillStyle = '#5a5a62'; q.fillRect(0, 0, w, h); const R = rng(3); for (let i = 0; i < 900; i++) { q.fillStyle = R() < .5 ? '#6a6a74' : '#4a4a52'; q.fillRect(R() * w, R() * h, 3, 3); } }, [4, 4])), x0, 0, 0, g, { rx: -Math.PI / 2 });
  for (const [a, b, w, d] of [[0, -9, 18, .3], [0, 9, 18, .3], [-9, 0, .3, 18], [9, 0, .3, 18]]) box(w, .9, d, flat('#6a6a74'), x0 + a, .45, b, g);
  box(3, 2.6, 2.5, flat('#7a7a84'), x0 - 5, 1.3, -5.5, g); box(1, 2.1, .06, flat('#3a3a44'), x0 - 5, 1.05, -4.23, g);
  for (const [a, b] of [[4, -5], [5.6, -5], [4, -3]]) box(1.2, 1.0, 1.2, flat('#9a9aa4'), x0 + a, .5, b, g);
  box(18, 40, 18, flat('#3a3a46'), x0, -20.01, 0, g);
  const nf = painted(facadeTex(Array.from({ length: 8 }, (_, i) => ({ w: 4, col: ['#4a4a5a', '#3a4258', '#524a5a'][i % 3] })), 40, true, 9));
  for (const [a, b, w, h, d] of [[-24, -10, 14, 30, 14], [22, -14, 16, 48, 16], [-20, 18, 14, 24, 14], [24, 16, 14, 36, 14], [0, -32, 30, 56, 12], [-40, -2, 12, 44, 12]]) {
    const bl = box(w, h, d, nf, x0 + a, -40 + h / 2, b, g); bl.userData.noShadow = true; }
  // the street far below: thousands of phone lights
  const ph = texOf(1024, 1024, (q, w, h) => { q.fillStyle = '#0a0a12'; q.fillRect(0, 0, w, h); const R = rng(5); for (let i = 0; i < 5000; i++) { const x = R() * w, y = R() * h; if (Math.abs(x - w / 2) > w * .36 && Math.abs(y - h / 2) > h * .36) continue; q.fillStyle = `rgba(${200 + R() * 55},${220 + R() * 35},255,${.5 + R() * .5})`; q.fillRect(x, y, 2 + R() * 2, 2 + R() * 2); } });
  const st = plane(90, 90, basic(HDR(1.6, 1.6, 1.8), { map: ph }), x0, -40, 0, g, { rx: -Math.PI / 2 }); st.userData.noShadow = true; dyn.below = st;
  dyn.helis = [makeHeli(g), makeHeli(g)];
  dyn.heliSpots = dyn.helis.map(() => { const s = new THREE.SpotLight('#eef4ff', 60, 60, .22, .5, 1); L.add(s); L.add(s.target); return s; });
  lights(L, { hemi: ['#3a4a8a', '#1a1a2a', .55], sun: ['#8aa0ff', .5, [x0 + 10, 30, 10]], amb: .2 });
  const rl = new THREE.PointLight('#ffb880', 4, 8, 1.5); rl.position.set(x0 - 5, 2.4, -4); L.add(rl);
  shadows(g);
}

// ---------------------------------------------------------------- LAB (x 1600): the white room
function drawFile(g, w, h) {   // the wall file: PROJECT 3:07
  g.fillStyle = '#e8d8a8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a89058'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
  g.fillStyle = '#c8202a'; g.save(); g.translate(w * .78, h * .2); g.rotate(-.2); g.strokeStyle = '#c8202a'; g.lineWidth = 6; g.strokeRect(-w * .14, -h * .07, w * .28, h * .14); g.font = `900 ${h * .07}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TOP SECRET', 0, 0); g.restore();
  g.fillStyle = '#1a1a22'; g.font = `900 ${h * .12}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('PROJECT', w * .06, h * .2); g.fillStyle = '#c8202a'; g.font = `900 ${h * .2}px ${FONT}`; g.fillText('3:07', w * .06, h * .38);
  g.fillStyle = '#1a1a22'; for (let i = 0; i < 7; i++) { g.fillRect(w * .06, h * (.55 + i * .06), w * (.3 + (i * 37 % 40) / 100), h * .025); }
  g.fillStyle = '#f4f4f4'; g.fillRect(w * .6, h * .38, w * .32, h * .5); eggFace(g, w * .76, h * .58, h * .1, { hair: '#3a2618', cloth: '#5a6a80' }); g.strokeStyle = '#c8202a'; g.lineWidth = 6; g.strokeRect(w * .6, h * .38, w * .32, h * .5);
  g.fillStyle = '#c8202a'; g.font = `900 ${h * .055}px ${FONT}`; g.textAlign = 'center'; g.fillText('SUBJECT 41 — SURVIVED', w * .76, h * .83);
}
function drawWallScreen(g, w, h, mode = 'globe', k = 0) {
  g.fillStyle = '#06101c'; g.fillRect(0, 0, w, h);
  if (mode === 'globe') {
    const cx = w / 2, cy = h * .52, r = h * .36;
    g.fillStyle = '#1a4a8a'; g.beginPath(); g.arc(cx, cy, r, 0, 6.29); g.fill();
    g.fillStyle = '#3a9a5a'; for (const [a, b, s] of [[-.3, -.2, .3], [.25, .1, .25], [-.1, .35, .18], [.4, -.3, .15]]) { g.beginPath(); g.ellipse(cx + a * r * 1.6, cy + b * r * 1.6, r * s, r * s * .7, a, 0, 6.29); g.fill(); }
    const ix = cx + r * .55, iy = cy + r * .15; g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(ix, iy, 6, 0, 6.29); g.fill();
    for (let i = 0; i < 4; i++) { const rr = ((k * 1.4 + i * .25) % 1) * r * 2.6 * Math.min(1, k * 1.2 + .05); g.strokeStyle = `rgba(255,60,60,${.9 - (rr / (r * 2.6)) * .7})`; g.lineWidth = 8; g.beginPath(); g.arc(ix, iy, rr, 0, 6.29); g.stroke(); }
    g.save(); g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.rect(0, 0, w, h); g.fill(); g.restore();
    g.fillStyle = '#ffffff'; g.font = `900 ${h * .07}px ${FONT}`; g.textAlign = 'left'; g.fillText(k < .5 ? 'TEST 3:07 · TARGET: ISLAND' : 'SIGNAL: GLOBAL', w * .04, h * .1);
  } else if (mode === 'baby') {
    g.fillStyle = '#d8ccb0'; g.fillRect(w * .1, h * .1, w * .8, h * .8); g.save(); g.translate(w * .5, h * .55); g.scale(1.4, 1.4); babyCard ? null : null; g.restore();
    eggFace(g, w * .5, h * .5, h * .16, { hair: '#d8b080', cloth: '#f2f2f2' });
    g.fillStyle = '#1a1a22'; g.font = `900 ${h * .07}px ${FONT}`; g.textAlign = 'center'; g.fillText('TRIAL GROUP · SUBJECT 41', w * .5, h * .2); g.fillText('"VACCINE" — AGE 6 MONTHS', w * .5, h * .82);
  } else if (mode === 'chase') {
    const C = ['#e85a6a', '#3a8ad8', '#f0c020', '#5ac08a'];
    for (let i = 0; i < 6; i++) { const x = w * (.05 + (i % 3) * .31), y = h * (.08 + Math.floor(i / 3) * .45); g.fillStyle = C[i % 4]; g.fillRect(x, y, w * .28, h * .4); eggFace(g, x + w * .14, y + h * .2, h * .09, { hair: '#3a2618', cloth: '#5a6a80' }); g.fillStyle = '#ff3a3a'; g.font = `900 ${h * .05}px ${FONT}`; g.textAlign = 'center'; g.fillText(`DAY ${i + 1}`, x + w * .14, y + h * .37); }
  }
}
function buildLab(scene) {
  const { g, L } = newSet(scene, 'lab'), x0 = X.lab;
  const wm = flat('#f4f6f8');
  plane(8, 7, flat('#e8ecf0'), x0, 0, 0, g, { rx: -Math.PI / 2 }); plane(8, 3, wm, x0, 1.5, -3, g); plane(7, 3, wm, x0 - 4, 1.5, .5, g, { ry: Math.PI / 2 }); plane(7, 3, wm, x0 + 4, 1.5, .5, g, { ry: -Math.PI / 2 }); plane(8, 7, flat('#ffffff'), x0, 3, .5, g, { rx: Math.PI / 2 });
  for (let i = 0; i < 3; i++) { const p = plane(2.4, .3, basic(HDR(2.6, 2.6, 2.7)), x0 - 2.6 + i * 2.6, 2.98, 0, g, { rx: Math.PI / 2 }); p.userData.noShadow = true; }
  box(4.2, .08, 1.2, flat('#fafafa'), x0, .76, 0, g); for (const [a, b] of [[-1.9, -.5], [1.9, -.5], [-1.9, .5], [1.9, .5]]) box(.06, .74, .06, flat('#9aa0a8'), x0 + a, .37, b, g);
  for (const [a, b] of [[-.8, -1.0], [.8, 1.0], [-.8, 1.0]]) { box(.5, .45, .5, flat('#c8ccd4'), x0 + a, .22, b, g); }
  dyn.file = card(2.6, 1.6, 1024, drawFile, { layer: 0, lit: true }); dyn.file.position.set(x0, 1.7, -2.97); g.add(dyn.file);
  dyn.wscr = screenCard(2.6, 1.46, 1024, drawWallScreen, { gain: 1.2 }); dyn.wscr.position.set(x0 - 3.97, 1.6, -.6); dyn.wscr.rotation.y = Math.PI / 2; g.add(dyn.wscr);
  box(1.2, 2.2, .1, flat('#dfe4ea'), x0 + 3.97, 1.1, 1.6, g);
  dyn.labDoor = new THREE.Group(); dyn.labDoor.position.set(x0 + 3.95, 0, 1.0); g.add(dyn.labDoor); box(.06, 2.1, 1.1, flat('#c8ced6'), 0, 1.05, .55, dyn.labDoor); box(.03, .25, .06, flat('#5a6068'), -.05, 1.0, .95, dyn.labDoor);
  dyn.laptop = new THREE.Group(); dyn.laptop.position.set(x0 - .6, .8, .25); g.add(dyn.laptop); box(.5, .02, .34, flat('#8a8e96'), 0, 0, 0, dyn.laptop);
  dyn.lapScr = screenCard(.48, .3, 512, (q, w, h, live, n) => { q.fillStyle = '#10141c'; q.fillRect(0, 0, w, h); if (!live) return; q.fillStyle = '#e8202a'; q.beginPath(); q.arc(w * .1, h * .15, h * .06, 0, 6.29); q.fill(); q.fillStyle = '#fff'; q.font = `900 ${h * .1}px ${FONT}`; q.textAlign = 'left'; q.textBaseline = 'middle'; q.fillText('LIVE', w * .16, h * .155); q.fillText(n, w * .06, h * .85); eggFace(q, w * .5, h * .45, h * .2, { hair: '#d8b060', cloth: '#f2f2f6' }); }, { gain: 1.4 });
  dyn.lapScr.position.set(0, .16, -.17); dyn.lapScr.rotation.x = -.18; dyn.laptop.add(dyn.lapScr); box(.5, .32, .015, flat('#6a6e76'), 0, .16, -.18, dyn.laptop).rotation.x = -.18;
  dyn.labDust = []; for (let i = 0; i < 30; i++) { const d = box(.03, .03, .03, flat('#c8c8c8'), x0, 3, 0, g); d.visible = false; dyn.labDust.push(d); }
  lights(L, { hemi: ['#ffffff', '#c8ccd4', 1.0], sun: ['#ffffff', .9, [x0 + 2, 8, 6]], amb: .45 }).d.target.position.set(x0, 0, 0);
  dyn.labL = new THREE.PointLight('#ffffff', 10, 12, 1.2); dyn.labL.position.set(x0, 2.7, .5); L.add(dyn.labL);
  shadows(g);
}

// ---------------------------------------------------------------- GATE (x 1900): the facility gates, the crowd with phone lights
function buildGate(scene) {
  const { g, L } = newSet(scene, 'gate'), x0 = X.gate;
  const sky = skyFor('night'); sky.position.set(x0, 0, 0); g.add(sky);
  plane(120, 120, flat('#3a3a44'), x0, 0, 20, g, { rx: -Math.PI / 2 });
  box(36, 9, 6, painted(facadeTex(Array.from({ length: 9 }, () => ({ w: 4, col: '#d8dce4' })), 9, true, 13)), x0, 4.5, -9, g);
  const sg = sign('FACILITY 307', 5, .9, '#1a1a22', '#ffffff'); sg.position.set(x0, 7.4, -5.95); g.add(sg);
  for (const s of [-1, 1]) { box(.5, 4, .5, flat('#8a8e96'), x0 + s * 2.4, 2, 6, g); for (let i = 0; i < 26; i++) box(.06, 3.2, .06, flat('#6a6e76'), x0 + s * (3 + i * .5), 1.6, 6, g); box(13, .1, .1, flat('#6a6e76'), x0 + s * 9.2, 3.1, 6, g); }
  dyn.gate = [-1, 1].map(s => { const gg = new THREE.Group(); gg.position.set(x0 + s * 2.2, 0, 6); g.add(gg); for (let i = 0; i < 5; i++) box(.06, 3, .06, flat('#7a7e86'), -s * (.2 + i * .45), 1.5, 0, gg); box(2.2, .1, .1, flat('#7a7e86'), -s * 1.1, 2.9, 0, gg); box(2.2, .1, .1, flat('#7a7e86'), -s * 1.1, .3, 0, gg); return gg; });
  for (const s of [-1, 1]) { const f = new THREE.SpotLight('#f0f4ff', 80, 50, .5, .4, 1); f.position.set(x0 + s * 14, 8, -5.5); f.target.position.set(x0 + s * 3, 0, 8); L.add(f, f.target); box(.6, .4, .4, basic(HDR(3, 3, 3)), x0 + s * 14, 8, -5.8, g).userData.noShadow = true; }
  const R = rng(51), spots = []; for (let i = 0; i < 260; i++) { const d = Math.pow(R(), .7); spots.push([x0 + (R() - .5) * (14 + d * 60), 7.2 + d * 45]); }
  dyn.gateCrowd = crowd(g, spots, 52, { phoneLight: true });
  lights(L, { hemi: ['#4a5a9a', '#1a1a2a', .6], sun: ['#9ab0ff', .5, [x0, 30, 30]], amb: .25 });
  shadows(g);
}

// ---------------------------------------------------------------- paths of the runs (shared by the camera and the cast)
const HOOK_V = 3.0;
const hookX = t => X.st - 15 + HOOK_V * t;
const TABLES = [-12, -9.2, -6.4];
function mallAt(tt) {      // tt: time; returns { x, y, z }
  const a = T(376), b = T(386), c = T(392), d = T(411);
  if (tt <= b) { const k = lin(tt, a, b), x = lerp(-15.5, -3.2, k); let y = MALL.deck; for (const tx_ of TABLES) { const u = (x - tx_) / .75; if (Math.abs(u) < 1) y += .95 * (1 - u * u); }
    return { x: X.mall + x, y, z: x < -5 ? 1.2 : lerp(1.2, MALL.ez, lin(x, -5, -3.2)) }; }
  if (tt <= c) { const k = lin(tt, b, c); return { x: X.mall + lerp(-3.2, MALL.eBot + .3, k), y: MALL.deck * (1 - k) + .05, z: MALL.ez }; }
  const k = lin(tt, c, d); return { x: X.mall + lerp(MALL.eBot + .3, MALL.sub, k), y: 0, z: lerp(MALL.ez, -2.6, S(k)) };
}
function carAt(tt) {
  const a = T(551), b = T(569), c = T(577);
  if (tt <= b) { const k = lin(tt, a, b); return { x: X.road - 50 + 120 * k, z: 1.8, ry: Math.PI }; }
  const k = S(lin(tt, b, c)); return { x: X.road + 70 + 16 * k, z: lerp(1.8, -9.5, k), ry: Math.PI + k * .9 };
}
const ROAD_CAM = tt => { const p = carAt(tt), late = tt > T(559), back = tt > T(569);
  if (back) return { pos: [p.x + 7, 3.2, p.z + 8], look: [p.x, 1.0, p.z], fov: 52 };
  if (late) { const k = ramp(tt, T(559), T(560) + .5); return { pos: [p.x + lerp(4, 10, k), lerp(2.0, 7, k), p.z + lerp(7, 7, k)], look: [p.x - lerp(2, 14, k), 1.0, p.z], fov: lerp(50, 56, k) }; }
  return { pos: [p.x + 4, 2.0, p.z + 7], look: [p.x - 2, 1.0, p.z], fov: 50 }; };
const HOOK_CAM = tt => { const x = hookX(tt); return { pos: [x + 3.4, 1.35, 2.1], look: [x - 2.2, 1.2, .2], fov: 52 }; };
const MALL_CAM = tt => { const p = mallAt(tt); return { pos: [p.x + 2.0, p.y + 1.6, p.z + 4.3], look: [p.x - .4, p.y + 1.05, p.z], fov: 52 }; };
const OV = [];               // [t0, t1, fn]
function ovKeys(k, t0, t1, fn) { OV.push([t0, t1, fn]); const a = fn(t0), b = fn(t1);
  k.push(K(t0, a.pos, a.look, a.fov, { move: 'whip', dur: .45, creep: 0, drift: 0 })); k.push(K(t1, b.pos, b.look, b.fov, { move: 'cut', creep: 0, drift: 0 })); }

// ---------------------------------------------------------------- CAMERA
function cameraPath() {
  const h = X.home, st = X.st, c = X.cafe, m = X.mall, sb = X.sub, rd = X.road, rf = X.roof, lb = X.lab, gt = X.gate;
  const gx = rd + RD.gas, gz = -13, [cx, cz] = [rd + RD.camp, -16];
  const k = [];
  // the hook: running down the street, the crowd behind (a follow camera)
  OV.push([0, T(17) - .45, HOOK_CAM]); { const a = HOOK_CAM(T(17) - .45); k.push(K(0, a.pos, a.look, a.fov, { creep: 0, drift: 0 })); k.push(K(T(17) - .45, a.pos, a.look, a.fov, { move: 'cut', creep: 0, drift: 0 })); }
  // flash-forward: the rooftop, day six
  k.push(W_(T(17), [rf + 8, 7, 15], [rf, 1.2, 3], 56, { creep: .08 }));
  k.push(K(T(26), [rf + 2, 1.3, 9.5], [rf - 3, 10, -4], 60, { dur: .9, creep: .1 }));
  k.push(W_(T(29), [rf + 2.5, 3.2, 10.6], [rf + 4, -40, 26], 58, { creep: .1 }));
  k.push(W_(T(40), [rf, 1.35, 8.8], [rf, 1.25, 5], 48, { creep: .12 }));
  k.push(K(T(51) - .2, [rf + 1.3, 1.38, 7.1], [rf + .6, 1.32, 5], 42, { dur: .7, creep: .1 }));
  // "let's go back": home, the morning
  k.push(W_(T(57), [h + 3.2, 1.5, 4.4], [h + 3.1, .9, 0], 50, { creep: .1 }));
  k.push(K(T(64), [h + 4.9, 1.3, 2.7], [h + 3.4, 1.0, .5], 48, { dur: .6, creep: .14 }));
  k.push(K(T(70), [h + 2.2, 1.6, 3.8], [h + 2.6, 1.05, 0], 50, { dur: 1.0, creep: .08 }));
  k.push(W_(T(74), [h - 3.0, 2.0, 1.6], [h - 3.3, .55, -1.8], 50, { creep: .14 }));
  k.push(K(T(79), [h - 3.3, 1.85, -.45], [h - 3.3, .62, -1.75], 44, { dur: .9, creep: .12 }));
  k.push(W_(T(93), [h - .3, 1.7, 1.4], [h - .3, .6, -2.3], 48, { creep: .14 }));
  k.push(K(T(99), [h - .3, 1.2, -1.45], [h - .3, .66, -2.6], 40, { dur: .8, creep: .12 }));
  k.push(W_(T(108), [h - .7, 1.5, 2.5], [h - 1.1, 1.3, .2], 46, { creep: .12 }));
  k.push(W_(T(111) + .1, [h - 4.0, 1.0, -1.65], [h - 4.5, .56, -2.55], 40, { creep: .14 }));
  k.push(W_(T(117), [h + 3.1, 1.6, 2.8], [h + 3.1, 1.25, -2.9], 48, { creep: .1 }));
  k.push(K(T(133), [h + 3.1, 1.36, -1.05], [h + 3.1, 1.35, -2.93], 46, { dur: .9, creep: .12 }));
  k.push(W_(T(153), [h + 2.4, 1.48, 1.9], [h + 2.4, 1.42, 0], 46, { creep: .14 }));
  k.push(K(T(165), [h + 3.0, 1.6, 2.2], [h + 4.3, 1.2, -1.0], 50, { dur: .9, creep: .1 }));
  // outside: the street full of women
  k.push(W_(T(178), [st - 2, 2.4, 9.5], [st - 2, 1.5, 0], 55, { creep: .08 }));
  k.push(W_(T(184), [st - 14.4, 1.6, 7.2], [st - 16, 1.3, 2.4], 48, { creep: .1 }));
  k.push(W_(T(186), [st - 8, 1.5, 4.6], [st - 9, 1.3, 1.0], 46, { creep: .1 }));
  k.push(W_(T(187), [st - 3.2, 1.5, 4.8], [st - 4, 1.3, 1.3], 46, { creep: .1 }));
  k.push(W_(T(189), [st + 1.7, 1.45, 3.6], [st + 1, 1.35, .6], 44, { creep: .12 }));
  k.push(W_(T(192), [st + 3, 1.7, 5.6], [st + 1, 1.2, .4], 52, { creep: .06 }));
  k.push(W_(T(204), [st + ST.court - 1.2, 1.6, 3.8], [st + ST.court + 2.6, 1.6, -3], 52, { creep: .08 }));
  k.push(W_(T(210), [st + ST.game, 1.6, 4.0], [st + ST.game, 1.4, -.6], 48, { creep: .1 }));
  k.push(W_(T(215), [st + ST.pizza + 1.2, 1.4, 3.8], [st + ST.pizza, 1.0, 1.0], 46, { creep: .1 }));
  k.push(W_(T(230), [m + MALL.men - .4, 1.6, -1.4], [m + MALL.men, 1.6, -5.9], 52, { creep: .1 }));
  k.push(K(T(235), [m + MALL.men + 1.6, 1.45, -2.1], [m + MALL.men + 1.0, 1.35, -4.4], 46, { dur: .9, creep: .1 }));
  // the cafe
  k.push(W_(T(247), [c + 1.6, 1.6, 3.9], [c - .4, 1.1, -.6], 54, { creep: .08 }));
  k.push(K(T(259), [c + 1.4, 1.45, 1.9], [c - .7, 1.3, .1], 46, { dur: .7, creep: .1 }));
  k.push(K(T(264), [c - 1.25, 1.32, 2.05], [c - 1.2, 1.25, .6], 40, { dur: .7, creep: .12 }));
  k.push(K(T(275), [c + .1, 1.35, 1.3], [c - .2, 1.3, -.3], 42, { dur: .6, creep: .12 }));
  k.push(K(T(280), [c + .6, 1.4, 1.6], [c - .1, 1.35, -.3], 46, { dur: .6, creep: .1 }));
  // the news everywhere
  k.push(W_(T(286), [st + ST.tvs - .5, 1.5, 3.0], [st + ST.tvs - .5, 1.45, -1.1], 46, { creep: .1 }));
  k.push(W_(T(295), [st + 2, 1.2, 7.5], [st, 7.4, -1], 56, { creep: .08 }));
  k.push(W_(T(308), [st + 5, 1.5, 4.6], [st + 3, 1.4, .8], 46, { creep: .1 }));
  k.push(W_(T(317), [st - 1, 2.0, 10.5], [st, 6.6, -1], 52, { creep: .08 }));
  k.push(K(T(343), [st - .5, 3.5, 7.0], [st, 8.2, -1], 50, { dur: .8, creep: .1 }));
  k.push(W_(T(353), [st + 3.6, 1.48, 2.8], [st + 3, 1.42, .8], 42, { creep: .14 }));
  k.push(W_(T(360), [st + 1.5, 2.3, 9], [st + 1, 1.3, .4], 54, { creep: .06 }));
  k.push(K(T(370), [st + 3.9, 1.6, 4.2], [st + 3, 1.4, .8], 46, { dur: 1.6, creep: .1 }));
  // the mall chase (a follow camera)
  ovKeys(k, T(376), T(411) + .3, MALL_CAM);
  // the subway
  k.push(W_(T(412) + .2, [sb + 1.0, 1.5, -.9], [sb + 3, 1.2, 1.3], 56, { creep: .08 }));
  k.push(W_(T(422), [sb + 4.6, 1.55, .55], [sb - 6, 1.15, 0], 52, { creep: .1 }));
  k.push(K(T(430), [sb + 1.2, 1.3, .2], [sb - .6, 1.0, -1.1], 46, { dur: 1.0, creep: .1 }));
  k.push(K(T(434), [sb + .2, 1.35, .3], [sb + 1.4, .9, -1.0], 42, { dur: .8, creep: .1 }));
  k.push(W_(T(442), [sb + 2.2, 1.5, -.3], [sb + 3, 1.4, .55], 44, { creep: .12 }));
  k.push(K(T(452), [sb + 2.75, 1.45, -.6], [sb + 2.7, 1.35, .5], 60, { dur: .7, creep: .1 }));
  k.push(K(T(456), [sb + 2.2, 1.35, -.6], [sb + 2.4, 1.3, .55], 54, { dur: .6, creep: .12 }));
  k.push(W_(T(462), [sb + 4.5, 1.6, 0], [sb - 8, 1.1, 0], 50, { creep: .05 }));
  k.push(W_(T(465) + .2, [sb - 8.4, 1.0, .5], [sb - 20, 0, 0], 52, { creep: .06 }));
  k.push(W_(T(476), [sb - 24, .9, .5], [sb - 19.5, .5, 0], 48, { creep: .06 }));
  k.push(K(T(485), [sb - 21.2, .8, .9], [sb - 20.0, .55, .25], 42, { dur: .8, creep: .1 }));
  k.push(K(T(496), [sb - 23.5, .9, .3], [sb - 20.5, .5, 0], 50, { dur: 1.0, creep: .08 }));
  // day two, day three (street), the gas station at night
  k.push(W_(T(505), [st, 2.0, 9.5], [st, 7.6, -1], 54, { creep: .08 }));
  k.push(W_(T(513), [st + 2, 1.0, 8], [st, 4.2, 0], 60, { creep: .06 }));
  k.push(W_(T(522), [gx - 5.6, 1.25, gz + 4.4], [gx - 7.1, .75, gz + 1.3], 48, { creep: .1 }));
  k.push(W_(T(528), [gx + 5.6, 1.5, gz + 1.6], [gx + 7.4, 1.1, gz - 2.4], 46, { creep: .1 }));
  k.push(W_(T(533), [gx + 1.6, 1.4, gz + 3.3], [gx, 1.0, gz + .8], 46, { creep: .1 }));
  k.push(W_(T(546), [st - 3.5, 1.6, 5.2], [st - 4, 1.2, .4], 50, { creep: .06 }));
  // day four: the highway (a follow camera), then the campfire
  ovKeys(k, T(551), T(577) + .5, ROAD_CAM);
  k.push(W_(T(578) + .2, [cx + .2, 1.5, cz + 4.4], [cx, .8, cz], 50, { creep: .08 }));
  k.push(K(T(586), [cx + .3, 1.15, cz + 2.3], [cx + 1.3, .95, cz + .3], 42, { dur: .7, creep: .1 }));
  k.push(K(T(596), [cx - .3, 1.15, cz + 2.3], [cx - 1.3, .95, cz + .3], 42, { dur: .7, creep: .1 }));
  k.push(K(T(599), [cx, .9, cz + 2.4], [cx, .5, cz], 46, { dur: .8, creep: .12 }));
  // day five: on foot by the forest, the helicopter finds them
  k.push(W_(T(604), [rd + 19, 1.5, -3.2], [rd + 17, 1.1, -7.3], 50, { creep: .06 }));
  k.push(K(T(608), [rd + 23, 2.2, -1.5], [rd + 18.5, 2.4, -7.3], 56, { dur: 1.0, creep: .06 }));
  k.push(W_(T(625), [cx - .2, 1.2, cz + 2.8], [cx, .9, cz + .3], 48, { creep: .1 }));
  k.push(K(T(630), [cx + .4, 1.05, cz + 2.0], [cx + 1.3, .9, cz + .3], 40, { dur: .9, creep: .12 }));
  // day six: the rooftop (as in the flash-forward)
  k.push(W_(T(636), [rf + 8, 7, 15], [rf, 1.2, 3], 56, { creep: .08 }));
  k.push(K(T(640), [rf + 2, 1.3, 9.5], [rf - 3, 10, -4], 60, { dur: .8, creep: .1 }));
  k.push(W_(T(642), [rf + 2.5, 3.2, 10.6], [rf + 4, -40, 26], 58, { creep: .1 }));
  k.push(W_(T(649), [rf - 1.5, 1.5, 9.4], [rf, 1.2, 5], 50, { creep: .1 }));
  k.push(K(T(654), [rf, 1.35, 8.8], [rf, 1.25, 5], 48, { dur: .8, creep: .12 }));
  k.push(K(T(658), [rf + 1.3, 1.38, 7.1], [rf + .6, 1.32, 5], 42, { dur: .7, creep: .1 }));
  k.push(K(T(669), [rf + 1.0, 1.5, 8.4], [rf, 1.3, 4], 50, { dur: .6, creep: .1 }));
  // the white room
  k.push(K(T(678), [lb + 3.2, 1.9, 3.8], [lb, 1.0, -.5], 56, { move: 'cut', creep: .06 }));
  k.push(K(T(693), [lb + .2, 1.6, .7], [lb, 1.7, -2.97], 52, { dur: 1.0, creep: .08 }));
  k.push(W_(T(706), [lb + 3.0, 1.6, 2.6], [lb + .4, 1.0, -.6], 52, { creep: .08 }));
  k.push(K(T(717), [lb + .1, 1.22, .55], [lb + .6, 1.05, -1.0], 44, { dur: .8, creep: .1 }));
  k.push(K(T(726), [lb - .1, 1.22, -.55], [lb - .6, 1.05, 1.0], 44, { dur: .7, creep: .1 }));
  k.push(W_(T(732), [lb - 1.4, 1.6, 1.5], [lb - 3.97, 1.6, -.6], 50, { creep: .06 }));
  k.push(K(T(759), [lb + .1, 1.22, .55], [lb + .6, 1.05, -1.0], 44, { dur: .6, creep: .1 }));
  k.push(K(T(761) + .3, [lb - 1.4, 1.6, 1.5], [lb - 3.97, 1.6, -.6], 50, { dur: .6, creep: .08 }));
  k.push(K(T(766), [lb - .1, 1.22, -.55], [lb - .6, 1.05, 1.0], 44, { dur: .7, creep: .1 }));
  k.push(K(T(786), [lb - 1.4, 1.6, 1.5], [lb - 3.97, 1.6, -.6], 50, { dur: .7, creep: .08 }));
  k.push(K(T(802), [lb - .1, 1.22, -.55], [lb - .6, 1.05, 1.0], 42, { dur: .7, creep: .12 }));
  k.push(K(T(806), [lb - 1.4, 1.6, 1.5], [lb - 3.97, 1.6, -.6], 50, { dur: .7, creep: .08 }));
  k.push(K(T(819), [lb + .1, 1.22, .55], [lb + .6, 1.05, -1.0], 44, { dur: .7, creep: .14 }));
  k.push(W_(T(846), [lb + 1.6, 1.5, 2.6], [lb + 3.6, 1.3, 1.4], 50, { creep: .08 }));
  k.push(K(T(855), [lb + 2.6, 1.4, .5], [lb + 2.2, 1.3, -1.1], 44, { dur: .8, creep: .1 }));
  k.push(K(T(876), [lb + .1, 1.22, .55], [lb + .6, 1.05, -1.0], 44, { dur: .7, creep: .1 }));
  k.push(W_(T(886), [lb + 1.6, 1.5, 2.6], [lb + 3.6, 1.3, 1.4], 50, { creep: .08 }));
  k.push(W_(T(892), [lb + .6, 1.45, 1.9], [lb - .4, 1.0, .1], 48, { creep: .08 }));
  k.push(K(T(905), [lb + .4, 1.3, -.9], [lb - .6, .95, .25], 44, { dur: .6, creep: .12 }));
  k.push(K(T(909), [lb + .9, 1.3, 1.6], [lb + .2, 1.25, .0], 44, { dur: .7, creep: .1 }));
  k.push(W_(T(922), [lb - .6, 1.3, -.8], [lb - .6, 1.1, 1.0], 46, { creep: .1 }));
  k.push(W_(T(939), [lb + 3.2, 1.9, 3.8], [lb, 1.0, -.5], 56, { creep: .06 }));
  // the gates
  k.push(W_(T(946), [gt, 4.2, -2.5], [gt, 1.5, 16], 60, { creep: .06 }));
  k.push(K(T(960), [gt, 13, -3], [gt, 0, 32], 58, { dur: 1.4, creep: .04 }));
  k.push(K(T(972), [gt + .6, 1.9, -1.2], [gt, 1.2, 10], 54, { dur: 1.2, creep: .05 }));
  k.push(W_(T(978), [gt, 1.6, 12.5], [gt, 1.3, 6.5], 50, { creep: .08 }));
  k.push(K(T(986), [gt - .3, 1.48, 9.4], [gt - .5, 1.42, 7.4], 42, { dur: .8, creep: .1 }));
  k.push(K(T(993), [gt, 4, 15], [gt, 1.2, 6], 54, { dur: 3.0, creep: .04 }));
  for (const x of k) if (x.move === 'whip') WHIP.push(x.t - (x.dur ?? .45) / 2);
  k.sort((a, b) => a.t - b.t);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .05 });
}

// ---------------------------------------------------------------- SETUP + CUES
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 2.4) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#0a0c18');
  scene.fog = new THREE.Fog('#0a0c18', 60, 260);
  buildHome(scene); buildStreet(scene); buildCafe(scene); buildMall(scene); buildSub(scene); buildRoad(scene); buildRoof(scene); buildLab(scene); buildGate(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  scene.traverse(o => { if (o.isMesh && o.material && o.material.blending === THREE.CustomBlending && o.material.blendDst === THREE.OneFactor) o.layers.set(1); });
  dyn.cam = cameraPath();
  for (const k of [T(64) + .1, T(74), T(79), T(87), T(93), T(99), T(111) + .2, T(117), T(133), T(158), T(285), T(370), T(400), T(412) + .3, T(465) + .3, T(567), T(609), T(669), T(761), T(886), T(939), T(941), T(944)]) dyn.cam.kick(k, .3);
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['chase', 0], ['night', T(17)], ['flash', T(53)], ['boy', T(62)], ['news', T(117)], ['warm', T(178)], ['choice', T(247)], ['news', T(286)],
    ['chase', T(376)], ['choice', T(422)], ['boy', T(476)], ['night', T(505)], ['chase', T(551)], ['flash', T(578)], ['choice', T(604)], ['hook', T(636)],
    ['flash', T(671)], ['boy', T(678)], ['news', T(732)], ['choice', T(846)], ['hook', T(905)], ['chase', T(939)], ['warm', T(972)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  // the hook: footsteps, the crowd
  cue(0, 'steps', { dur: T(17) - .3, g: 1.1 }); cue(0, 'crowd', { dur: T(17), g: .8 }); cue(0, 'sting');
  cue(T(17), 'heli', { dur: T(53) - T(17), g: .8 }); cue(T(29), 'crowd', { dur: 4, g: .5 }); cue(T(51), 'sting');
  cue(T(53), 'whoosh'); cue(T(54), 'whoosh'); cue(T(64), 'alarmbeep', { dur: 2.2 }); cue(T(74), 'sting'); cue(T(74), 'heart', { dur: 4 }); cue(T(79), 'sting', { g: .6 }); cue(T(93), 'sting'); cue(T(106), 'pin'); for (let i = 0; i < 3; i++) cue(T(111) + i, 'buzz', { dur: .7 }); cue(T(87), 'sting');
  cue(T(99), 'hum', { dur: 3, g: .4 }); cue(T(111), 'buzz', { dur: 3.2 }); cue(T(117), 'click'); cue(T(118), 'tv', { dur: T(165) - T(118) }); cue(T(133), 'sting'); cue(T(153), 'heart', { dur: 6 }); cue(T(161), 'sting');
  cue(T(165), 'cloth'); cue(T(174), 'creak');
  cue(T(178), 'street', { dur: T(198) - T(178) }); cue(T(184), 'horn', { g: .4 }); cue(T(186), 'siren', { dur: 1.2, g: .3 }); cue(T(189), 'cry', { dur: 2.5, g: .4 });
  for (let i = 0; i < 6; i++) cue(T(204) + i * .42, 'thud', { n: 1, g: .35 }); cue(T(208), 'crowd', { dur: 1.5, g: .3 });
  cue(T(210), 'chime'); cue(T(215), 'laugh', { g: .25 }); cue(T(232), 'chime'); cue(T(246), 'pin');
  cue(T(247), 'chatter', { dur: T(285) - T(247) }); cue(T(252), 'shatter', { g: .5 }); cue(T(275), 'gasp'); cue(T(285), 'click'); cue(T(285) + .02, 'flash');
  cue(T(286), 'newsjingle'); cue(T(295), 'tv', { dur: 4 }); cue(T(301), 'sting'); cue(T(317), 'crowd', { dur: 3, g: .4 }); cue(T(343), 'sting'); cue(T(345), 'gasp');
  cue(T(360), 'buzz', { dur: 2.4, g: 1.3 }); cue(T(370), 'sting'); cue(T(371), 'heart', { dur: 2.5 });
  cue(T(376), 'steps', { dur: T(411) - T(376) }); cue(T(376), 'crowd', { dur: T(411) - T(376), g: .9 }); cue(T(378), 'shout', { g: .4 }); cue(T(400), 'cloth'); cue(T(400), 'whoosh');
  cue(T(412) + .2, 'snap', { g: .6 }); cue(T(413), 'traffic', { dur: T(465) - T(413), g: .5 }); cue(T(422), 'sting'); cue(T(434), 'buzz', { dur: .6, g: .5 }); cue(T(452), 'sting');
  cue(T(464), 'creak'); cue(T(465), 'thud', { n: 1 }); cue(T(466), 'steps', { dur: 3, g: .8 }); cue(T(476), 'drip', { dur: T(505) - T(476) });
  cue(T(513), 'drone', { dur: 4 }); cue(T(522), 'rain', { dur: 5, g: .5 }); cue(T(528), 'hum', { dur: 4, g: .4 }); cue(T(536), 'snap', { g: .3 }); cue(T(538), 'snap', { g: .3 }); cue(T(540), 'snap', { g: .3 });
  cue(T(551), 'engine', { dur: T(578) - T(551) }); cue(T(559), 'traffic', { dur: 6 }); cue(T(567), 'horn'); cue(T(567) + .4, 'horn', { g: .6 }); cue(T(568), 'heli', { dur: 6 }); cue(T(569), 'skid'); cue(T(572), 'crash', { g: .4 });
  cue(T(578), 'fire', { dur: T(604) - T(578) }); cue(T(599), 'sting'); cue(T(608), 'heli', { dur: 5 }); cue(T(609), 'sting'); cue(T(625), 'fire', { dur: T(636) - T(625) });
  cue(T(636), 'heli', { dur: T(671) - T(636) }); cue(T(642), 'crowd', { dur: 5, g: .6 }); cue(T(658), 'heart', { dur: 4 }); cue(T(669), 'sting'); cue(T(669), 'beep');
  cue(T(671), 'cloth'); cue(T(672), 'breath', { dur: 3 }); cue(T(678), 'hum', { dur: T(732) - T(678), g: .3 }); cue(T(704), 'sting'); cue(T(738), 'drone', { dur: 4 }); cue(T(761), 'boom', { g: .5 });
  cue(T(798), 'sting'); cue(T(819), 'heart', { dur: 4 }); cue(T(845), 'sting'); cue(T(846), 'creak'); cue(T(876), 'sting'); cue(T(886), 'lock'); cue(T(899), 'click'); cue(T(905), 'beep');
  cue(T(927), 'crowd', { dur: 3, g: .3 }); cue(T(939), 'boom'); cue(T(941), 'boom', { g: .7 }); cue(T(944), 'boom', { g: .6 });
  cue(T(946), 'crowd', { dur: DUR - T(946) - 1, g: .9 }); cue(T(972), 'creak'); cue(T(993), 'sting');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale, 0); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = Math.abs(y) < .2; }
const SITY = .3;
function aimCone(cone, from, to) { const d = new THREE.Vector3(...to).sub(new THREE.Vector3(...from)).normalize(); cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d); }
export function frame(t, ctx) {
  const { cam } = ctx;
  dyn.cam.apply(cam, t);
  for (const [a, b, fn] of OV) if (t >= a && t < b) { const o = fn(t); cam.position.set(...o.pos); cam.lookAt(...o.look); cam.fov = o.fov; cam.updateProjectionMatrix(); }
  if (OPT.camHook) OPT.camHook(t, cam);
  const inR = (a, b) => t >= a && t < b;
  const sx = cam.position.x;
  let where = 'home', best = 1e9; for (const [n, x] of Object.entries(X)) { const d = Math.abs(sx - x); if (d < best) { best = d; where = n; } }
  if (where === 'st' && sx > X.st + 60) where = 'st';
  const SETN = { home: 'home', st: 'st', cafe: 'cafe', mall: 'mall', sub: 'sub', road: 'road', roof: 'roof', lab: 'lab', gate: 'gate' };
  for (const [n, s] of Object.entries(SETS)) s.g.visible = s.L.visible = n === SETN[where];
  cam.updateMatrixWorld();
  for (const c of Object.values(cast)) c.hide();
  let look = { focus: 3, coc: 1.6, range: 1.6, sat: 1.12, lift: [.03, .03, .05], bloom: .7, vignette: .3, tint: [1, 1, 1] };
  const seedOf = n => n.length * 1.7 + n.charCodeAt(0) * .13;
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; if (!/^(you|zoe)/.test(name) && Math.hypot(cam.position.x - x, cam.position.z - z) < 1.0) return c; c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1);
    const sd = seedOf(name), parts = [talkBody(t, p.mouth || 0, sd)];
    if (o.walk) parts.push(walk(t, o.walk === true ? 1.6 : o.walk, sd)); if (o.run) parts.push(run(t, 2.6, sd));
    for (const r of (o.react || [])) parts.push(react(t, r[0], r[1], r[2] || 1));
    c.draw({ lit: -1, ...alive(t, sd, p, ...parts) }); return c; };
  const bl = (seed) => blinkAt(t, seed);
  const talk = (a, b, rate = 9) => t > a && t < b ? .35 + .3 * Math.abs(Math.sin(t * rate)) : 0;
  const h = X.home, st = X.st, c = X.cafe, m = X.mall, sb = X.sub, rd = X.road, rf = X.roof, lb = X.lab, gt = X.gate;

  // ------------------------------------------------ the rooftop (flash-forward, day six)
  if (where === 'roof') {
    look = { ...look, bloom: 1.0, vignette: .45, sat: 1.0, tint: [.92, .96, 1.1] };
    for (const [i, hl] of dyn.helis.entries()) { const a = t * .22 + i * Math.PI, p = [rf + Math.cos(a) * 11, 13 + i * 2.5, 2 + Math.sin(a) * 9];
      hl.position.set(...p); hl.rotation.y = -a + Math.PI / 2; hl.rotation.z = .12; hl.rot.rotation.y = t * 30; hl.red.visible = Math.floor(t * 2) % 2 === 0;
      const tg = [rf + Math.sin(t * .7 + i) * .8, 0, 5 + Math.cos(t * .5 + i) * .6]; aimCone(hl.cone, p, tg); const sp = dyn.heliSpots[i]; sp.position.set(...p); sp.target.position.set(...tg); }
    const day6 = t > T(600), hand = t > (day6 ? T(654) : T(40)), ear = day6 && t > T(662);
    put('you3', rf - .55, 0, 5, { expr: hand ? 'worried' : 'surprised', look: .6, lookY: .3, blink: bl(3), sweat: 1, armR: hand ? [40, 20] : undefined }, { react: [[day6 ? T(669) : T(17) + .2, 'shake', 4]] });
    put('zoe', rf + .55, 0, 5, { expr: t > (day6 ? T(658) : T(51)) ? 'worried' : 'focused', look: -.6, lookY: .3, blink: bl(4), armL: hand ? [40, 20] : undefined, armR: ear ? [150, 70] : undefined, mouth: talk(day6 ? T(658) : T(51), day6 ? TE(659) : TE(52)) + talk(T(669), TE(670)) });
    if (day6 && t > T(669)) { const k = ramp(t, T(669), T(670) + .8); put('ag1', rf - 5 + k * 2.6, 0, -3.6 + k * 4.5, { expr: 'focused', look: .3, blink: bl(5) }, { walk: k < 1 }); put('ag2', rf - 4.2 + k * 1.6, 0, -3.8 + k * 4.0, { expr: 'focused', look: .4, blink: bl(6) }, { walk: k < 1 }); }
  }
  // ------------------------------------------------ the street (the hook; the first hour; the news; day two/three; "it works")
  if (where === 'st') {
    const hook = t < T(17);
    dyn.stSky.visible = true;
    for (const d of dyn.drones) d.visible = false;
    const giantMode = t < T(295) ? 'face' : t < T(317) ? 'face' : t < T(376) ? 'pres' : 'board';
    dyn.giant.paint(giantMode + (giantMode === 'news' ? Math.floor(t * 10) : ''), giantMode, t);
    for (const s of dyn.tvs) s.paint(t > T(286) && t < T(376) ? 'face' : t > T(376) ? 'board' : 'off', t > T(286) && t < T(376) ? 'face' : t > T(376) ? 'board' : 'off', t);
    if (hook) {
      const yx = hookX(t);
      put('you', yx, .12, .3, { expr: 'surprised', look: .9, lookY: .1, blink: 0, sweat: 1, mouth: .4 }, { run: true });
      for (let i = 0; i < 6; i++) put(WOMEN[i], yx - 2.6 - i * 1.15 - (i % 2) * .4, .12, -.4 + (i % 3) * .55, { expr: i % 2 ? 'surprised' : 'grin', look: .8, blink: bl(i + 2), mouth: .5, armR: [110 + 20 * Math.sin(t * 8 + i), 30] }, { run: true });
      crowdTick(dyn.stCrowd, cam, t, 'front', { jog: 1 });
      for (const o of dyn.stCrowd.slice(0, 70)) { o.m.position.x = o.x + HOOK_V * t - 26; o.m.visible = o.m.visible && o.m.position.x < yx - 1.2; }
      for (const o of dyn.stCrowd.slice(70)) { o.m.visible = true; if (o.m.material !== o.mats[2]) o.m.material = o.mats[2]; }
    } else {
      for (const o of dyn.stCrowd) o.m.visible = true;
      const phones = t > T(360) && t < T(376), turned = t > T(370) && t < T(376);
      const mode = turned ? 'front' : phones ? 'phone' : t > T(505) && t < T(551) ? (o => o.v % 3 ? 'back' : 'phone') : 'back';
      crowdTick(dyn.stCrowd, cam, t, mode);
      // the first hour: you walk among them, nobody looks
      if (t < T(204)) {
        const k = lin(t, T(178), T(204)); put('you', st - 6 + 11 * k, .12, .4, { expr: 'worried', look: .4, lookY: .1, blink: bl(2) }, { walk: 1.5 });
        put('bus', st + ST.bus + 2.2, 0, 2.6, { expr: 'worried', look: .4, lookY: .2, blink: bl(3), sweat: .6 });
        put('cop', st - 9, .12, 1.0, { expr: 'worried', look: -.3, lookY: .3, blink: bl(4) });
        put('work', st - 4, .12, 1.4, { expr: 'neutral', look: .2, lookY: .3, blink: bl(5) });
        put('w2', st + 1, .12, .6, { expr: 'worried', look: -.2, lookY: .5, blink: bl(6), sweat: 1 }, { react: [[T(189), 'shake', 3]] });
        for (const [n, x, z] of [['w0', -6.5, -.3], ['w1', -1.5, 1.3], ['w3', 3.4, -.2], ['w4', 6, 1.0], ['w5', -11, 0], ['w6', 9, .4], ['w7', -2.8, -.6]]) put(n, st + x, .12, z, { back: true, blink: bl(x) });
      } else if (t < T(215)) {   // court + game store
        if (t < T(210)) { const cx = st + ST.court + 2, dunk = lin(t, T(207), T(208) + .4), air = Math.sin(Math.min(1, dunk) * Math.PI);
          put('you', cx + dunk * 1.2, air * .9, -2.6, { expr: dunk > 0 ? 'grin' : 'smile', look: .6, lookY: dunk > 0 ? -.4 : .3, blink: bl(2), armR: dunk > 0 ? [160, 10] : [45 + 15 * Math.sin(t * 14), 30] }, { react: [[T(208) + .4, 'pop']] });
          const bx = dunk > 0 ? lerp(cx + .45, st + ST.court + 4.15, dunk) : cx + .45, by = dunk > 0 ? lerp(.9, 2.95, Math.sin(dunk * Math.PI / 2)) + (dunk >= 1 ? -2.6 * lin(t, T(208) + .4, T(209) + .2) : 0) : .15 + Math.abs(Math.sin(t * 7)) * .7;
          dyn.ball.position.set(bx, Math.max(.13, by), -2.5); dyn.ball.visible = true;
        } else { dyn.ball.visible = false; put('you', st + ST.game + .4, .12, .35, { expr: 'grin', look: -.3, lookY: -.1, blink: bl(2), armL: [120, 20], armR: [120, 20] }, { react: [[T(210) + .3, 'pop']] }); }
      } else if (t < T(230)) {   // pizza
        const eaten = Math.floor(lin(t, T(215) + .5, T(228)) * 4.99); dyn.pizza.forEach((p, i) => p.visible = i >= eaten);
        put('you', st + ST.pizza + .7, .12, 1.65, { expr: 'smile', look: -.6, lookY: .2, blink: bl(2), lid: .3, mouth: Math.abs(Math.sin(t * 6)) * .5, armR: [90 + 30 * Math.sin(t * 3), 60], propR: 'pizza' });
      } else if (t < T(380) && t > T(286)) {   // the news; the President; phones; heads turn
        const k = ramp(t, T(370), T(371));
        put('you', st + 3, .12, .8, { expr: t > T(370) ? 'surprised' : t > T(353) ? 'worried' : 'stare', look: t > T(370) ? .2 : -.5, lookY: t > T(370) ? .2 : -.6, blink: t > T(370) ? 0 : bl(2), sweat: t > T(353) ? 1 : 0 }, { react: [[T(370), 'shock']] });
        const W8 = [['w0', -1.2, -.2], ['w1', 1.0, 1.4], ['w2', 5.2, .2], ['w3', 6.4, 1.3], ['w4', -2.4, 1.1], ['w5', 7.6, -.3], ['w6', .4, -.5], ['w7', 4.3, 1.9], ['cop', -3.6, .5], ['work', 8.6, .9]];
        for (const [i, [n, x, z]] of W8.entries()) { const ph = t > T(360) + i * .08, tn = t > T(370) + i * .06;
          put(n, st + x, .12, z, { back: !ph, expr: tn ? 'surprised' : 'focused', look: tn ? (x < 3 ? .8 : -.8) : 0, lookY: tn ? .2 : .6, blink: tn ? 0 : bl(i + 3), armR: ph ? [70, 40] : undefined, propR: ph ? 'phone' : undefined }, { react: tn ? [[T(370) + i * .06, 'pop']] : [] }); }
      } else if (t > T(505) && t < T(551)) {
        // day three: drones; "it works": you (new look) and Zoe walk past
        if (t > T(513) && t < T(522)) dyn.drones.forEach((d, i) => { d.visible = true; d.position.set(st - 12 + i * 3.4 + Math.sin(t + i) * .6, 5.5 + Math.sin(t * 1.3 + i) * .4, 1 + (i % 3) * 2.5); d.rotation.y = Math.sin(t * .8 + i) * .5; });
        if (t > T(546)) { const k = lin(t, T(546), T(551)); put('you3', st - 6.5 + 4 * k, .12, .5, { expr: 'focused', look: .5, blink: bl(2) }, { walk: 1.4 }); put('zoe', st - 7.3 + 4 * k, .12, .2, { expr: 'smug', look: .5, blink: bl(3) }, { walk: 1.4 });
          for (const [n, x, z] of [['w0', -3.5, -.4], ['w4', -1.2, 1.2], ['w6', -5.2, 1.5]]) put(n, st + x, .12, z, { back: true, blink: bl(x) }); }
      }
    }
  }
  // ------------------------------------------------ home
  if (where === 'home') {
    dyn.tv.paint(t > T(117) ? 'news' + Math.floor(t * 15) : 'off', t > T(117) ? 'news' : 'off', t);
    dyn.alarm.paint(inR(T(64), T(64) + 2.2) && Math.floor(t * 4) % 2 === 0 ? 'on' : 'off', inR(T(64), T(64) + 2.2) && Math.floor(t * 4) % 2 === 0);
    const ring = inR(T(111), T(117)); dyn.dadScreen.visible = ring && Math.floor(t * 3) % 2 === 0; dyn.dadPhone.position.x = h - 4.5 + (ring ? Math.sin(t * 90) * .006 : 0);
    dyn.notes.forEach((n, i) => { const u = (t * .4 + i / 4) % 1; n.visible = t < T(117); n.position.set(h - .3 + Math.sin(t * 2 + i) * .15, .8 + u * .6, -2.55); n.material.opacity = Math.sin(u * Math.PI); n.material.transparent = true; });
    dyn.door.rotation.y = -1.4 * ramp(t, T(173), T(175));
    if (t < T(70)) { const woke = t > T(64) + .3; put('youS', h + 3.1, .2, .55, { expr: woke ? 'surprised' : 'neutral', lid: woke ? 0 : 1, blink: woke ? bl(2) : 1, look: woke ? .4 : 0, lookY: .2 }, { react: [[T(64) + .3, 'pop']] }); }
    else if (t < T(117)) {
      let x = h + 2.6, z = .3;
      if (t > T(74)) { const k = ramp(t, T(74) - .2, T(75)); x = lerp(h + 2.6, h - 2.0, k); z = lerp(.3, -.4, k); }
      if (t > T(93)) { const k = ramp(t, T(93) - .3, T(94)); x = lerp(h - 2.0, h + .7, k); z = -.4; }
      if (t > T(108)) { const k = ramp(t, T(108) - .3, T(109)); x = lerp(h + .7, h - 1.1, k); z = lerp(-.4, .2, k); }
      const moving = (t > T(74) - .2 && t < T(75)) || (t > T(93) - .3 && t < T(94)) || (t > T(108) - .3 && t < T(109));
      const ph = t > T(108);
      put('youH', x, 0, z, { expr: t > T(111) ? 'surprised' : t > T(79) ? 'worried' : 'neutral', look: t < T(93) && t > T(74) ? -.7 : -.3, lookY: .3, blink: bl(2), armR: ph ? [75, 45] : undefined, propR: ph ? 'phone' : undefined }, { run: moving, react: [[T(74) + .4, 'shock'], [T(87), 'shake', 2], [T(93) + .4, 'shock'], [T(111) + .2, 'shock']] });
    } else if (t < T(178)) {
      const k = ramp(t, T(166), T(172)), out = ramp(t, T(174), T(177));
      const name = t > T(172) ? 'you' : 'youH', x = t < T(166) ? h + 2.4 : lerp(h + 2.4, h + 4.3, k) + out * .7, z = t < T(166) ? 0 : lerp(0, -1.0, k);
      put(name, x, 0, z, { back: t < T(141), expr: t > T(153) ? 'surprised' : 'worried', look: .3, lookY: .25, blink: t > T(153) && t < T(161) ? 0 : bl(2), sweat: t > T(153) ? 1 : 0, armR: inR(T(170), T(172)) ? [160, 60] : undefined, armL: inR(T(170), T(172)) ? [160, 60] : undefined }, { walk: k > 0 && k < 1 || (out > 0 && out < 1), react: [[T(153), 'shock'], [T(161), 'pop']] });
    }
  }
  // ------------------------------------------------ the mall (the MEN's room; the chase)
  if (where === 'mall') {
    dyn.stepT.offset.x = -t * .5;
    dyn.sparkle.forEach((s, i) => { const u = (t * .7 + i / 6) % 1; s.position.set(m + MALL.men - .7 + (i % 3) * .7, 1.0 + (i * .37 % 1) * 1.6, -5.75); s.scale.setScalar(Math.sin(u * Math.PI) + .01); });
    if (t < T(247)) {
      put('you', m + MALL.men + .95, 0, -4.4, { expr: t > T(235) ? 'smile' : 'grin', look: -.5, lookY: .1, blink: bl(2), lid: t > T(235) ? .3 : 0, armR: t < T(235) ? [130, 30] : undefined }, { react: [[T(233), 'pop'], [T(234), 'laugh']] });
      crowdTick(dyn.mallCrowd, cam, t, 'back'); crowdTick(dyn.deckCrowd, cam, t, 'back');
      for (const o of dyn.deckCrowd) o.m.position.y = MALL.deck;
      for (const o of dyn.mallCrowd) if (Math.abs(o.x - (m + MALL.men)) < 4.5 && o.z < 0) o.m.visible = false;
    } else {
      const p = mallAt(t), hoodie = t < T(404);
      put(hoodie ? 'you' : 'you2', p.x, p.y, p.z, { expr: 'surprised', look: -.8, lookY: .1, blink: 0, sweat: 1, mouth: .4 }, { run: true, react: [[T(400), 'shock', .6]] });
      for (let i = 0; i < 6; i++) { const q = mallAt(t - .8 - i * .45), grab = i === 1 && inR(T(400), T(404));
        put(WOMEN[i], q.x - .3, q.y, q.z + ((i % 3) - 1) * .55, { expr: i % 2 ? 'surprised' : 'grin', look: .8, blink: bl(i + 3), mouth: .5, armR: grab ? [95, 5] : [100 + 25 * Math.sin(t * 8 + i), 30] }, { run: true }); }
      const onDeck = t < T(386) + 1;
      crowdTick(dyn.mallCrowd, cam, t, 'front', { jog: 1 }); crowdTick(dyn.deckCrowd, cam, t, 'front', { jog: onDeck ? 1 : .2 });
      for (const o of dyn.deckCrowd) o.m.position.y = MALL.deck;
      for (const o of dyn.mallCrowd) o.m.visible = o.m.visible && (Math.abs(o.x - p.x) > .5 || Math.abs(o.z - p.z) > .5);
    }
  }
  // ------------------------------------------------ the cafe
  if (where === 'cafe') {
    const drop = lin(t, T(252), T(252) + .45);
    dyn.cup.position.set(c - .02, drop <= 0 ? 1.0 : Math.max(0, 1.0 - 4.9 * (drop * .45) ** 2 * 4.6), -.1 + drop * .3); dyn.cup.rotation.z = drop * 2.2; dyn.cup.visible = drop < 1;
    dyn.splash.visible = drop >= 1; dyn.splash.scale.setScalar(.4 + .6 * ramp(t, T(252) + .45, T(252) + .8));
    put('barista', c + .9, 0, -2.75, { expr: 'smile', look: .3, lookY: .2, blink: bl(7) });
    put('w3', c + 1.7, 0, -1.4, { back: true, blink: 1 }); put('w4', c + .9, 0, -.9, { back: true, blink: 1 });
    const turned = true;
    put('girl', c - .2, 0, -.3, { back: !turned, expr: t > T(275) ? 'surprised' : t > T(259) ? 'stare' : 'neutral', look: -.6, lookY: .15, blink: t > T(259) ? 0 : bl(3), mouth: talk(T(275), TE(277)), armR: t > T(280) ? [115, 35] : turned && t < T(252) ? [40, 60] : undefined, propR: t > T(280) ? 'phone' : undefined },
      { react: [[T(252), 'shock'], [T(285), 'pop']] });
    put('you', c - 1.2, 0, .6, { expr: t > T(259) ? 'worried' : 'neutral', look: .7, lookY: .15, blink: bl(2), sweat: t > T(264) ? 1 : 0 }, { react: [[T(285), 'shake', 1.5]] });
    if (inR(T(285), T(285) + .25)) look.flash = .9 * (1 - lin(t, T(285), T(285) + .25));
  }
  // ------------------------------------------------ the subway
  if (where === 'sub') {
    dyn.tunT.offset.x = t * 1.6;
    const dk = ramp(t, T(412), T(412) + 1.4); dyn.subDoor[0].position.x = sb + 3 - .35 - (1 - dk) * .7; dyn.subDoor[1].position.x = sb + 3 + .35 + (1 - dk) * .7;
    dyn.emDoor.rotation.y = 1.5 * ramp(t, T(464), T(465));
    crowdTick(dyn.subCrowd, cam, t, t > T(434) ? (o => o.v === 3 ? 'phone' : 'front') : t > T(422) ? 'front' : 'back');
    for (const o of dyn.subCrowd) o.m.visible = o.m.visible && cam.position.x > sb - 8;
    const S6 = [['s0', 1.4, -1.0], ['s1', -.2, -1.0], ['s2', -1.8, -1.0], ['s3', -3.4, -1.0], ['s4', .6, 1.0], ['s5', -1.2, 1.0]];
    if (cam.position.x > sb - 8) for (const [i, [n, x, z]] of S6.entries()) { const stare = t > T(422) + i * .1, ph = n === 's0' && t > T(434) + .4;
      put(n, sb + x, SITY + .05, z, { expr: stare ? 'stare' : 'neutral', look: stare ? (x < 2 ? .8 : -.4) : 0, lookY: stare ? .1 : .5, blink: stare ? bl(i + 9) * 0 : bl(i + 2), armR: ph ? [60 + 20 * ramp(t, T(434) + .4, T(436)), 40] : undefined, propR: ph ? 'phone' : undefined }, { react: stare ? [[T(422) + i * .1, 'pop']] : [] }); }
    // you, Zoe: in through the closing doors; the run to the end door; the tunnel
    let yx = sb + 3, yy = 0, yz = .6, zx = sb + 1.8, zy = 0, zz = .15, mv = false;
    if (t < T(413)) { yz = lerp(1.9, .6, ramp(t, T(412), T(413))); mv = true; }
    if (t > T(462)) { const k = lin(t, T(462), T(465)); yx = lerp(sb + 3, sb - 7.6, k); zx = lerp(sb + 2.3, sb - 7.0, k); yz = zz = 0; mv = true; }
    if (t > T(465)) { const k = lin(t, T(465), T(476)), j = lin(t, T(465), T(465) + .5); yx = lerp(sb - 7.8, sb - 18, k); zx = lerp(sb - 7.2, sb - 17.2, k); yy = zy = -.55 + Math.sin(j * Math.PI) * .5 * (j < 1); yz = .1; zz = -.4; }
    if (t > T(476)) { const k = lin(t, T(476), T(505)); yx = lerp(sb - 18, sb - 21.6, k); zx = lerp(sb - 17.6, sb - 21.1, k); yy = zy = -.55; yz = .3; zz = -.3; mv = 'walk'; }
    const withZoe = t > T(452);
    if (t > T(452) && t < T(462)) { zx = sb + 2.3; zz = .45; }
    put('you2', yx, yy, yz, { expr: t > T(496) ? 'smile' : t > T(452) ? 'surprised' : 'worried', look: withZoe ? .7 : -.6, lookY: .1, blink: bl(2), sweat: t < T(476) ? 1 : 0, armR: withZoe && t < T(476) ? [55, 15] : undefined }, { run: mv === true, walk: mv === 'walk' ? 1.2 : false, react: [[T(422), 'shock']] });
    put('zoe', zx, zy, zz, { expr: t > T(485) && t < T(496) ? 'worried' : t > T(452) ? 'focused' : 'neutral', look: withZoe ? -.6 : -.2, lookY: withZoe ? .1 : .6, blink: bl(4), armL: withZoe && t < T(476) ? [55, 15] : undefined, mouth: talk(T(462), TE(464)) }, { run: mv === true, walk: mv === 'walk' ? 1.2 : false, react: [[T(452), 'pop']] });
    if (cam.position.x < sb - 8) look = { ...look, tint: [1.05, .92, .8], vignette: .6 };
  }
  // ------------------------------------------------ the road: the gas station (night), the chase (dusk), the forest, the campfire
  if (where === 'road') {
    const dusk = (t > T(551) && t < T(578)) || (t > T(604) && t < T(625));
    dyn.roadSkyDay.visible = dusk; dyn.roadSkyNight.visible = !dusk; dyn.roadLt.d.intensity = dusk ? 1.8 : 0; dyn.roadLt.h.intensity = dusk ? .9 : .35; dyn.moon.intensity = dusk ? 0 : .6;
    dyn.gasL.intensity = dusk ? 0 : 16;
    const fl = 1 + .25 * Math.sin(t * 13) + .15 * Math.sin(t * 29); dyn.fireL.intensity = 12 * fl; dyn.fire.forEach((f, i) => { f.scale.set(1, fl * (1 - i * .1), 1); });
    dyn.brushes.forEach((b, i) => b.rotation.y = t * 6 * (i ? 1 : -1));
    const gx = rd + RD.gas, gz = -13, [cx, cz] = dyn.camp;
    // Zoe's car: in the car wash (night), on the road (dusk), parked by the forest (later)
    let cp = { x: gx - 7, z: gz, ry: 0 };
    if (t > T(551) - 1 && t < T(604)) cp = carAt(t);
    if (t >= T(604)) cp = { x: rd + 86, z: -9.5, ry: Math.PI + .9 };
    dyn.zcar.position.set(cp.x, 0, cp.z); dyn.zcar.rotation.y = cp.ry; dyn.zcar.beam.visible = dusk;
    dyn.chasers.forEach((ch, i) => { const on = t > T(551) && t < T(578); ch.visible = on; if (!on) return; const q = carAt(Math.min(t, T(569)) - .8 - i * .55); ch.position.set(q.x - (t > T(569) ? (t - T(569)) * 2 : 0), 0, (i % 2 ? -1.8 : 1.8)); ch.rotation.y = Math.PI; });
    const hv = (t > T(567) && t < T(578)) || (t > T(608) && t < T(625));
    dyn.heli.visible = hv;
    if (hv) { const tg = t < T(578) ? [carAt(t).x, 0, carAt(t).z] : [rd + 17 + lin(t, T(604), T(625)) * 4, 0, -7.3], p = [tg[0] - 12 + Math.sin(t * .4) * 2, 15, tg[2] + 4]; dyn.heli.position.set(...p); dyn.heli.rot.rotation.y = t * 30; aimCone(dyn.heli.cone, p, tg); dyn.heli.red.visible = Math.floor(t * 2) % 2 === 0; }
    if (inR(T(522), T(528))) { put('you2S', gx - 7.5, -.28, gz + 1.35, { expr: 'neutral', lid: 1, blink: 1, look: .3, lookY: .4, tilt: 10 }); put('zoeS', gx - 6.7, -.28, gz + 1.45, { expr: 'neutral', lid: 1, blink: 1, look: -.3, lookY: .4, tilt: -12 }); }
    if (inR(T(528), T(533))) { put('you2', gx + 6.7, 0, gz - 1.3, { expr: 'smile', look: .6, lookY: .3, blink: bl(2), armR: [90 + 20 * Math.sin(t * 4), 60], propR: 'mug', mouth: Math.abs(Math.sin(t * 5)) * .4 }); put('zoe', gx + 5.6, 0, gz - .7, { expr: 'smile', look: .5, lookY: .2, blink: bl(3) }); }
    if (inR(T(533), T(551))) { const done = t > T(545); put(done ? 'you3S' : 'you2S', gx, -.08, gz + .95, { expr: done ? 'smug' : 'worried', look: .3, lookY: .2, blink: bl(2) }, { react: done ? [[T(545), 'pop']] : [] });
      put('zoe', gx + .55, 0, gz + .45, { expr: 'focused', look: -.6, lookY: -.3, blink: bl(3), armR: done ? undefined : [100 + 25 * Math.sin(t * 9), 50], propR: done ? undefined : 'scissors' }); }
    if (inR(T(578), T(604)) || inR(T(625), T(636))) {
      const z2 = t > T(586) && t < T(596), guilty = t > T(630);
      put('you3S', cx - 1.3, -.08, cz + .3, { expr: t > T(596) ? 'worried' : 'neutral', look: .6, lookY: .2, blink: bl(2), mouth: talk(T(625), TE(628)) }, { react: [[T(625), 'nod']] });
      put('zoeS', cx + 1.3, -.08, cz + .3, { expr: guilty ? 'worried' : z2 ? 'focused' : 'neutral', look: guilty ? -.1 : -.6, lookY: guilty ? -.5 : .2, blink: bl(3), mouth: talk(T(586), TE(595)) });
    }
    if (inR(T(604), T(625))) { const k = lin(t, T(604), T(625)), runK = t > T(609);
      put('you3', rd + 14 + k * 6, 0, -7.2, { expr: runK ? 'surprised' : 'worried', look: .6, lookY: runK ? .6 : .1, blink: bl(2), sweat: runK ? 1 : 0 }, { walk: runK ? false : 1.4, run: runK, react: [[T(609), 'shock']] });
      put('zoe', rd + 13.2 + k * 6, 0, -7.5, { expr: runK ? 'worried' : 'focused', look: .6, lookY: runK ? .6 : .1, blink: bl(3) }, { walk: runK ? false : 1.4, run: runK }); }
  }
  // ------------------------------------------------ the white room
  if (where === 'lab') {
    const shake = t > T(939);
    dyn.labL.intensity = shake ? 6 * (Math.sin(t * 37) > -.3 ? 1 : .25) : 6;
    dyn.labDoor.rotation.y = 1.3 * (ramp(t, T(846), T(847) + .5) - ramp(t, T(886) + .3, T(887) + .6));
    const gk = t < T(786) ? 'globe' : t < T(806) ? 'baby' : t < T(846) ? 'chase' : 'off';
    dyn.wscr.paint(gk === 'globe' ? 'g' + Math.floor(t * 15) : gk, gk === 'off' ? 'globe' : gk, lin(t, T(738), T(763)));
    dyn.wscr.visible = t > T(732);
    const live = t > T(905); dyn.lapScr.paint(live ? 'live' + Math.floor(lin(t, T(922), T(935)) * 30) : 'off', live, (Math.round(lin(t, T(922), T(935)) * 3e9)).toLocaleString('en-US') + ' WATCHING');
    dyn.labDust.forEach((d, i) => { d.visible = shake; if (shake) { const u = ((t - T(939)) * .8 + i * .137) % 1; d.position.set(lb - 3.5 + (i * .23 % 7), 2.95 - u * 2.95, -2.5 + (i * .41 % 4.5)); } });
    put('you3S', lb - .6, SITY, 1.0, { expr: t > T(761) ? (t > T(819) ? 'worried' : 'surprised') : 'focused', look: t > T(732) && t < T(819) && (t < T(766) || t > T(786)) ? -.9 : .6, lookY: .2, blink: bl(2), sweat: t > T(761) ? 1 : 0 },
      { react: [[T(761), 'shock'], [T(802), 'slump', 1.5], [T(835), 'shake', 2], [T(939), 'shake', 3]] });
    // the woman: walks in, sits down across from you
    const dirTalk = talk(T(717), TE(724)) + talk(T(732), TE(758)) + talk(T(761), TE(765)) + talk(T(786), TE(805)) + talk(T(822), TE(845)) + talk(T(876), TE(885));
    if (t < T(713)) { const k = ramp(t, T(706), T(712)), x = k < .6 ? lerp(lb + 3.6, lb + 2.2, k / .6) : lerp(lb + 2.2, lb + .6, (k - .6) / .4), z = k < .6 ? lerp(1.4, -1.0, k / .6) : -1.0;
      if (t > T(706) - .5) put('dir', x, 0, z, { expr: 'smug', look: -.5, lookY: .2, blink: bl(5) }, { walk: k > 0 && k < 1 }); }
    else put('dirS', lb + .6, SITY, -1.0, { expr: t > T(819) && t < T(846) ? 'smug' : 'focused', look: -.7, lookY: .15, blink: bl(5), mouth: dirTalk, armR: inR(T(772), T(786)) ? [70, 10] : undefined }, { react: [[T(759), 'nod']] });
    // Zoe: the door, the file, the lock, the laptop
    if (t > T(846)) {
      let x = lb + 3.55, z = 1.45, mv = false;
      if (t > T(850)) { const k = ramp(t, T(850), T(853)); x = lerp(lb + 3.55, lb + 2.2, k); z = lerp(1.45, -1.3, k); mv = k > 0 && k < 1; }
      if (t > T(886)) { const k = ramp(t, T(886), T(887)); x = lerp(lb + 2.2, lb + 3.4, k); z = lerp(-1.3, 1.3, k); mv = k > 0 && k < 1; }
      if (t > T(892)) { const k = ramp(t, T(892), T(894)); x = lerp(lb + 3.4, lb + .2, k); z = lerp(1.3, -.25, k); mv = k > 0 && k < 1; }
      put('zoe', x, 0, z, { expr: t > T(860) ? 'angry' : 'surprised', look: t < T(886) ? -.4 : -.6, lookY: .3, blink: bl(4), mouth: talk(T(860), TE(875)) + talk(T(909), TE(921)), armR: inR(T(898), T(905)) ? [60, 60] : undefined }, { walk: mv, react: [[T(850), 'shock']] });
    }
    look = { ...look, bloom: .35, sat: 1.05, tint: [.96, .98, 1.02] }; if (shake) look.tint = [1.08, 1.0, .95];
  }
  // ------------------------------------------------ the gates
  if (where === 'gate') {
    const open = ramp(t, T(972), T(975)); dyn.gate.forEach((g, i) => g.rotation.y = (i ? 1 : -1) * 1.5 * open);
    crowdTick(dyn.gateCrowd, cam, t, 'phone', { light: true, jog: t > T(972) ? .5 : .15 });
    const k = lin(t, T(964), T(978));
    put('you3', gt - .45, 0, lerp(-3.5, 6.8, k), { expr: t > T(993) ? 'smile' : 'focused', look: t > T(993) ? .5 : 0, lookY: .25, blink: bl(2), armR: t > T(993) ? [35, 15] : undefined }, { walk: k > 0 && k < 1 ? 1.3 : false });
    put('zoe', gt + .45, 0, lerp(-3.7, 6.6, k), { expr: t > T(993) ? 'smile' : 'focused', look: -.5, lookY: .25, blink: bl(3), armL: t > T(993) ? [35, 15] : undefined }, { walk: k > 0 && k < 1 ? 1.3 : false });
    const F8 = [['w0', -3.2, 7.8], ['w1', -1.4, 8.2], ['w2', 1.6, 8.0], ['w3', 3.4, 7.7], ['w4', -5.2, 8.4], ['w5', 5.4, 8.3], ['cop', -2.4, 9.2], ['girl', 2.6, 9.1]];
    for (const [i, [n, x, z]] of F8.entries()) { const cheer = t > T(972) + i * .1; put(n, gt + x, 0, z, { expr: cheer ? 'laugh' : 'focused', look: -x * .2, lookY: .3, blink: bl(i + 5), mouth: cheer ? .6 : .3, armL: cheer ? [150 + 10 * Math.sin(t * 6 + i), 20] : undefined, armR: cheer ? [150 + 10 * Math.cos(t * 6 + i), 20] : [70, 40], propR: cheer ? undefined : 'phone' }, { react: cheer ? [[T(972) + i * .1, 'pop'], [T(993), 'laugh', 2]] : [] }); }
    look = { ...look, bloom: 1.0, vignette: .4 };
  }
  // the bag over the head: darkness
  if (t > T(671) - .1 && t < T(678)) look.vignette = 1;
  ctx.look = look; return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  const win = (a, b, fi = 6, fo = 5) => t > a && t < b ? Math.min(1, (t - a) * fi, (b - t) * fo) : 0;
  // the bag over your head
  { const a = Math.max(win(T(671), T(678) + .1, 5, 8), 0); if (a > 0) { g.save(); g.globalAlpha = a; g.fillStyle = '#050505'; g.fillRect(0, 0, Wd, H);
    g.globalAlpha = a * .12; g.fillStyle = '#5a4a3a'; for (let i = 0; i < 40; i++) g.fillRect((i * 97 % 19) * Wd / 19, 0, 2 * s, H); g.restore(); } }
  // the rewind ("but let's go back")
  if (t > T(53) && t < T(57) + .2) { const a = win(T(53), T(57) + .2, 4, 6); g.save(); g.globalAlpha = a * .35; g.fillStyle = '#ffffff';
    for (let i = 0; i < 9; i++) { const y = ((t * 900 + i * 173) % (H + 40)) - 20; g.fillRect(0, y, Wd, 3 * s); } g.restore();
    if (!NOCAP) { g.save(); g.globalAlpha = a; g.fillStyle = '#ffffff'; g.font = `900 ${64 * s}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('◀◀ REW', Wd * .05, H * .82 - (Math.floor(t * 4) % 2) * 2 * s); g.restore(); } }
  // the shaking room: flicker
  if (t > T(939) && t < T(946)) { const f = Math.sin(t * 37) < -.3 ? .35 : 0; if (f) { g.save(); g.globalAlpha = f; g.fillStyle = '#000'; g.fillRect(0, 0, Wd, H); g.restore(); } }
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#0c1424'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.35 - .35 * Math.min(1, k * 5), a: Math.min(1, k * 10, (1 - k) * 4) }; };
  const Y = H * .2;
  const stamp = (text, a, b, size = 84, col = '#ffffff', y = Y) => { if (t > a && t < b) txt(text, Wd * .5, y, size, col, win(a, b)); };
  const slam = (text, t0, size = 120, col = '#ff4a3a', dur = 1.6, y = Y, rot = -.04) => { const p = pop(t0, dur); if (p) txt(text, Wd * .5, y, size * p.sc, col, p.a, rot); };
  // the title on frame 0
  { const a = t < T(13) ? 1 : Math.max(0, 1 - (t - T(13)) * 4); if (a > 0) { const sh = Math.sin(t * 50) * 3 * (t < 2), sc = t < .15 ? 1.2 - t / .15 * .2 : 1;
    g.save(); g.translate(sh * s, 0); txt('WHAT IF YOU WERE THE', Wd * .5, H * .13, 74 * sc, '#ffffff', a); txt('ONLY MAN LEFT', Wd * .5, H * .235, 120 * sc, '#ff4a3a', a); txt('ON EARTH?', Wd * .5, H * .34, 96 * sc, '#ffffff', a); g.restore(); } }
  stamp('$1,000,000,000', T(17), T(26), 96, '#2ecc71');
  stamp('"I\'m sorry."', T(51), T(53), 84, '#ffe0a8');
  stamp('6 DAYS EARLIER', T(57), T(64), 96, '#ffd23a');
  slam('DAD?', T(74), 150, '#ffffff', 1.6); stamp('NOBODY.', T(87), T(92), 110, '#ff4a3a'); slam('BROTHER?', T(93), 140, '#ffffff', 1.6);
  slam('STILL PLAYING', T(106), 100, '#7ad8ff', 1.4);
  for (let i = 0; i < 3; i++) slam('RING…', T(111) + i * 1.0, 120 - i * 10, '#ffd23a', .9, Y + i * 70 * s, (i % 2 ? .05 : -.05));
  slam('3:07 AM', T(133), 140, '#ff4a3a', 2.4);
  stamp('EVERY MAN. EVERYWHERE.', T(143), T(152), 84, '#ffffff');
  stamp('NOT COMING BACK', T(153), T(158), 100, '#ff4a3a');
  slam('EXCEPT YOU.', T(158), 130, '#ffd23a', 2.4);
  stamp('NOBODY NOTICED', T(192), T(198), 90, '#ffffff');
  stamp('FREE BASKETBALL', T(204), T(209), 80, '#ffd23a'); stamp('FREE GAMES', T(210), T(215), 80, '#ffd23a'); stamp('FREE PIZZA', T(215), T(222), 80, '#ffd23a');
  stamp('THE MEN\'S ROOM: ALL YOURS', T(230), T(235), 76, '#7ad8ff');
  stamp('EASY.', T(246), T(247) + .3, 110, '#ffffff');
  stamp('"Oh my God…"', T(275), T(280), 84, '#ffe0a8');
  slam('CLICK.', T(285), 150, '#ffffff', 1.2);
  // the views counter
  if (t > T(286) && t < T(301)) { const a = win(T(286), T(301)), n = Math.round(1e9 * ramp(t, T(286), T(299)) ** 2);
    txt('👁 ' + n.toLocaleString('en-US'), Wd * .5, Y, 96, '#ffffff', a); txt('VIEWS', Wd * .5, Y + 92 * s, 60, '#ffd23a', a); }
  stamp('THE LAST MAN ON EARTH IS ALIVE', T(301), T(308), 76, '#ff4a3a');
  slam('$1,000,000,000', T(343), 140, '#2ecc71', 3.2);
  stamp('ALIVE.', T(353), T(360), 110, '#ff4a3a');
  slam('RUN.', T(376), 160, '#ff4a3a', 1.2);
  stamp('40 WOMEN. ONE CAR.', T(422), T(430), 90, '#ffd23a');
  slam('ZOE', T(479), 140, '#ff4a4a', 1.8);
  stamp('DAY 2', T(505), T(508), 110, '#ffd23a'); stamp('DAY 3', T(513), T(516), 110, '#ffd23a');
  stamp('NEW FACE', T(545), T(549), 96, '#ffffff');
  stamp('DAY 4', T(551), T(554), 110, '#ffd23a');
  stamp('DAY 5', T(604), T(607), 110, '#ffd23a');
  stamp('DAY 6', T(636), T(639), 110, '#ffd23a');
  slam('"TARGET SECURED."', T(669), 110, '#ff4a3a', 2.0);
  slam('PROJECT 3:07', T(704), 130, '#ff4a3a', 2.4);
  slam('A WEAPON.', T(732), 130, '#ff4a3a', 2.0);
  stamp('SUBJECT 41: SURVIVED', T(786), T(798), 84, '#ffd23a');
  stamp('THE REWARD WAS A HUNT', T(822), T(835), 84, '#ff4a3a');
  slam('LIVE', T(908), 150, '#ff2a2a', 2.0);
  if (t > T(922) && t < T(946)) { const n = Math.round(3e9 * ramp(t, T(922), T(937))); txt('🔴 ' + n.toLocaleString('en-US') + ' WATCHING', Wd * .5, H * .12, 70, '#ffffff', win(T(922), T(946))); }
  stamp('THEY CAME FOR YOU', T(960), T(972), 90, '#ffd23a');
  stamp('NOT ALONE.', T(993), T(1003) - .6, 120, '#ffffff');
  // the end: TO BE CONTINUED + Comment PART 2 + subscribe
  { const t0 = ctx.words[ctx.words.length - 1].end + .1; if (t > t0) { const k = Math.min(1, (t - t0) / .35);
    g.save(); g.globalAlpha = k * .55; g.fillStyle = '#000'; g.fillRect(0, 0, Wd, H); g.restore();
    txt('TO BE CONTINUED…', Wd * .5, H * .3, 110, '#ffffff', k); txt('Comment "PART 2" 👇', Wd * .5, H * .46, 84, '#ffd23a', Math.min(1, (t - t0 - .4) * 4));
    const t1 = t0 + .8, kk = Math.min(1, Math.max(0, (t - t1) / .35)), pp = kk < 1 ? 1 + .25 * Math.sin(kk * Math.PI) : 1 + .04 * Math.sin((t - t1) * 6);
    if (t > t1) { const bw = 460 * s * pp, bh = 112 * s * pp, x = Wd / 2 - bw / 2, y = H * .64 - bh / 2;
      g.save(); g.globalAlpha = Math.min(1, kk * 1.5); g.fillStyle = '#e8283a'; g.beginPath(); g.roundRect(x, y, bw, bh, 20 * s); g.fill(); g.strokeStyle = '#2a1a2c'; g.lineWidth = 6 * s; g.stroke();
      g.fillStyle = '#ffffff'; g.font = `900 ${54 * s * pp}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SUBSCRIBE', Wd / 2, y + bh / 2 + 2 * s); g.restore(); } } }
  // like
  { const a0 = T(485), a1 = T(500), clk = T(486) + .6; if (t > a0 && t < a1) {
    const k = Math.min(1, (t - a0) * 4, (a1 - t) * 5), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .36); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#0c1424'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#0c1424'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore(); } }
  // the day counter (top right)
  { const flash = t < T(53), d = flash ? 6 : t < T(505) ? 1 : t < T(513) ? 2 : t < T(551) ? 3 : t < T(604) ? 4 : t < T(636) ? 5 : 6;
    if (t < T(671) || t > T(946)) { const lab = t > T(946) ? 'DAY 7' : `DAY ${d}`, w = 260 * s, x0 = Wd * .955 - w, y0 = H * .045;
      g.save(); g.fillStyle = 'rgba(12,20,36,.82)'; g.beginPath(); g.roundRect(x0, y0, w, 86 * s, 24 * s); g.fill();
      g.font = `900 ${42 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = flash ? '#ff4a3a' : '#ffd23a'; g.fillText(lab, x0 + w / 2, y0 + 45 * s); g.restore(); } }
  drawBadge(g, Wd, H, 'WHAT IF #16');
  drawCta(g, t, T(732) - .3, Wd, H, 'Follow, the twist is coming', { y: .2 });
}
