// saat ("In this world, you can sell your hours") — Neonclips "In This World #1", a 16:9 long video (~3:06).
// Every clock is on a wrist; tapping wrists sends hours from one clock to the other. Your mom has three days, you have
// sixty-one years; she collapses with 30 h 01 min; you can't give under eighteen and your birthday is 31 h away. The
// receipt in her drawer: she gave you 77 years the day you were born. The way out: across the river it's one hour later,
// so you push her hospital bed over the bridge and tap at their midnight. Half each: thirty years, six months.
// Sets (only the one the camera is in is visible): CITY (x 0: neon street, Hour Market booth, the bridge over the river,
// the time-zone line, the church on the east bank; morning or night), HOME (x 200), HOSP (x 300: room + a wide hallway).
// Words by index T(i). No hard cuts: glides and whips.
import * as THREE from 'three';
import { Toon, Arm3D, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow } from '/engine/src/fx.js';
import { drawPoll } from '/engine/src/engage.js';
import { V, HDR, cv, tx, flat, box, cyl, plane, shadows, skyDome, card } from '/stories/misir/lib.js';
import { babyCard } from '/stories/iq/sets.js';
import { D } from '/engine/src/vista.js';
import { rng, shade } from '/engine/src/paint.js';

export const NAME = 'saat';
export const FPS = 30;
export const SIZE = [1920, 1080];
export const CAPTION = { y: .86 };
export let DUR = 187;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {}, SETS = {};
const CYAN = '#7ff4ff', AMBER = '#ffc04a', RED = '#ff3a4a', PINK = '#ff5ac8';

export const LOOK = {
  you: { hat: 'hair', hairColor: '#2a1a2a', cloth: '#1fb8e8', clothDark: '#127aa8', pocket: true, boots: '#f2f2f2', height: 1.55 },
  mom: { hat: 'long', hatBack: true, hairColor: '#5a3420', cloth: '#e89a3a', clothDark: '#b0682a', height: 1.68 },
  kid: { hat: 'hair', hairColor: '#c89a3a', cloth: '#8a7a62', clothDark: '#5e5240', boots: '#5a4a3a', height: 1.15 },
  gold: { hat: 'fedora', hairColor: '#2a1a14', cloth: '#e8c040', clothDark: '#a88420', boots: '#2a1a14', height: 1.82 },
  rich: { hat: 'fedora', hairColor: '#d8d0c0', cloth: '#7a3ad8', clothDark: '#52249a', boots: '#1a1a1a', height: 1.78 },
  poor: { hat: 'hair', hairColor: '#4a3a30', cloth: '#6a6a74', clothDark: '#4a4a52', boots: '#3a3a3a', height: 1.7 },
  s1: { hat: 'long', hatBack: true, hairColor: '#ff5ac8', cloth: '#2a2a3a', clothDark: '#1a1a26', height: 1.68 },
  s2: { hat: 'hair', hairColor: '#1a1a1a', cloth: '#3ac870', clothDark: '#268a4c', height: 1.8 },
  f1: { hat: 'hair', hairColor: '#3a2418', cloth: '#d84a6a', clothDark: '#9a3048', height: 1.72 },
  f2: { hat: 'bob', hatBack: true, hairColor: '#1a1a1a', cloth: '#4a6ad8', clothDark: '#30489a', height: 1.66 },
  f3: { hat: 'hair', hairColor: '#8a5a2a', cloth: '#e8e0d0', clothDark: '#b0a898', glasses: true, height: 1.8 },
  f4: { hat: 'long', hatBack: true, hairColor: '#d8b060', cloth: '#5ac8a0', clothDark: '#3a8a6e', height: 1.62 },
  doc: { hat: 'hair', hairColor: '#b8b8c0', cloth: '#f4f4f8', clothDark: '#c8ccd8', glasses: true, height: 1.8 },
  n1: { hat: 'bob', hatBack: true, hairColor: '#3a2418', cloth: '#5ac8c0', clothDark: '#3a948e', height: 1.66 },
  n2: { hat: 'hair', hairColor: '#1a1a1a', cloth: '#5ac8c0', clothDark: '#3a948e', height: 1.76 },
  guard: { hat: 'police', cloth: '#34487a', clothDark: '#223258', boots: '#1a1a1a', height: 1.86 },
};
const CX = 0, HX = 200, PX = 300;
// CITY places (x along the street: west bank x < -6, the river -6..22, the east bank beyond)
const S1 = [-40.45, 0], S2 = [-39.55, 0], PR2 = [[-37.4, -2.2], [-36.6, -2.2]], RICH = [-33.9, 0], POOR = [-33.1, 0], BENCH = [-30.6, -2.9];
const FOLK = [[-28.6, -2.3], [-27.6, -2.5], [-26.6, -2.3], [-25.6, -2.5]];
const MKT = [-20, -4.4], GOLD = [-20.3, -3.6], YMK = [-19.3, -2.7];
const BR0 = -6, BR1 = 22, TZX = 8, KIDB = [-2.6, -.9], GUARD0 = [-4.2, -1.35], GUARD1 = [-3.2, .05], CHURCH = [30, -7];
// HOME (x 200)
const HDOOR = [HX - 1.9, -2.95], HTAB = [HX, -.6], HCAB = [HX + 2.55, -2.62], HYOU = [HX + .8, .3], HMOM = [HX - .9, .2];
// HOSP (x 300): the bed's centre; the hallway runs to x 322 behind the right wall
const BEDH = [PX, -.3], HALL1 = PX + 22, DOC = [PX + 1.35, -1.5], HYOUP = [PX - 1.6, -.15], RZM = -Math.PI / 2;

// ---------------------------------------------------------------- mom's clock (minutes left) and the clocks of the time zone
function momMin(t) {
  if (t < T(91)) return 3 * 1440;
  if (t < T(106)) { const k = lin(t, T(91), T(106)), steps = [4320, 3420, 2460, 1806]; return steps[Math.min(3, Math.floor(k * 4))]; }
  if (t < T(120)) return lerp(1806, 1801, ramp(t, T(113), T(120)));
  if (t < T(187)) return 1801 - (t - T(120)) / 60;
  if (t < T(315)) return lerp(1800, 41, ramp(t, T(187), T(315)));
  const K = [[T(315), 41], [T(321), 40], [T(414), 9], [T(439), 3], [T(456), 1], [T(467), .4]];
  if (t < T(467)) { for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) return lerp(K[i][1], K[i + 1][1], lin(t, K[i][0], K[i + 1][0])); }
  return -1;                                                     // after the transfer: thirty years, six months
}
const pad2 = n => String(Math.floor(n)).padStart(2, '0');
function fmtClock(min, exact = false) {
  if (min < 0) return '30 Y 6 M';
  if (min >= 2 * 1440 || (min >= 1440 && !exact)) return `${Math.round(min / 1440)} DAYS`;
  if (min >= 1440 && !exact) { const d = Math.floor(min / 1440), h = Math.floor((min - d * 1440) / 60); return `${d} DAY ${h} H`; }
  const s = Math.max(0, min * 60); return `${pad2(s / 3600)}:${pad2((s % 3600) / 60)}:${pad2(s % 60)}`;
}
// the west bank's clock: she runs out at 23:01 there; over there it is one hour later
const westMin = t => 23 * 60 + 1 - Math.max(0, momMin(t));
const hhmm = m => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = Math.floor(m % 60); return `${h % 12 === 0 ? 12 : h % 12}:${pad2(mm)} ${h < 12 ? 'AM' : 'PM'}`; };

// ---------------------------------------------------------------- the bed's path (x along the hallway / the bridge)
export function bedAt(t) {
  if (t < T(389)) return { set: 'hosp', x: BEDH[0], z: BEDH[1] };
  if (t < T(402) - .2) { const k = lin(t, T(389), T(401)); return { set: 'hosp', x: lerp(BEDH[0], HALL1 - 1.5, k ** 1.2), z: BEDH[1] + Math.sin(Math.min(1, k * 5) * Math.PI / 2) * .1, roll: 1 }; }
  // the city: out of the hospital doors, onto the bridge, stopped by the guard, then across
  const xs = [[T(402) - .2, -10.5], [T(406), -6.8], [T(432), -6.8], [T(436), 4], [T(441), 15], [T(446), 20.6]];
  let x = xs[0][1];
  for (let i = 0; i < xs.length - 1; i++) if (t >= xs[i][0]) x = lerp(xs[i][1], xs[i + 1][1], i === 0 ? S(lin(t, xs[i][0], xs[i + 1][0])) : i === 4 ? 1 - (1 - lin(t, xs[i][0], xs[i + 1][0])) ** 2 : lin(t, xs[i][0], xs[i + 1][0]));
  return { set: 'city', x, z: 0, roll: (t < T(406) || (t > T(432) && t < T(446))) ? 1 : 0 };
}

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 42, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 42, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
function cameraPath() {
  const k = [
    // the hook: two strangers tap wrists, the hours fly; pull out to the neon street
    K(0, [-40.0, 1.3, 1.85], [-40.0, 1.42, 0], 40, { creep: .05 }),
    K(2.4, [-38.2, 2.1, 5.6], [-37.8, 1.25, -1], 44, { dur: 2.2 }),
    // the rich buy them
    W_(T(23), [-33.5, 1.45, 2.7], [-33.5, 1.2, 0], 40, { creep: .05 }),
    // a whole day, just to sleep in (the bench)
    W_(T(33) - .05, [-30.4, 1.25, -.6], [-30.6, .55, -2.9], 42, { creep: .06 }),
    // the poor sell them
    W_(T(37) + .05, [-33.1, 1.4, 2.0], [-33.1, 1.25, 0], 38, { creep: .05 }),
    // every clock is on a wrist: a glide along the wrists of the street
    W_(T(41), [-29.4, 1.05, .2], [-28.2, 1.0, -2.4], 40),
    K(T(47) - .5, [-25.6, 1.05, .2], [-24.6, 1.0, -2.4], 40, { dur: T(47) - .5 - T(41) - .5 }),
    // home: yours, your mom's
    W_(T(47), [HYOU[0] + .25, 1.3, 2.35], [HYOU[0], 1.15, HYOU[1]], 38, { creep: .05 }),
    K(T(51) + .3, [HMOM[0] + .1, 1.4, 2.35], [HMOM[0], 1.25, HMOM[1]], 38, { dur: .9, creep: .05 }),
    K(T(57), [HX, 1.45, 2.9], [HX, 1.15, .2], 44, { dur: 1.0, creep: .06 }),
    K(T(69) + .3, [HMOM[0] + .2, 1.4, 2.2], [HMOM[0], 1.3, HMOM[1]], 38, { dur: .9, creep: .05 }),
    // every morning: the bridge, the kid
    W_(T(73), [-6.4, 1.5, 4.4], [-5.0, 1.1, 0], 42, { creep: .05 }),
    K(T(83), [-3.0, 1.3, 2.4], [-3.0, 1.0, -.6], 38, { dur: 1.2, creep: .05 }),
    // every night: the door, mom comes home
    W_(T(91), [HDOOR[0] + .6, 1.5, 1.9], [HDOOR[0] + .2, 1.3, -2.2], 44, { creep: .05 }),
    K(T(98) + .3, [HMOM[0] + .15, 1.35, 1.5], [HMOM[0] - .1, 1.2, -.8], 38, { dur: 1.0, creep: .05 }),
    K(T(106), [HX - .3, 1.45, 2.5], [HX - .3, 1.15, -.5], 44, { dur: 1.0, creep: .06 }),
    K(T(113) + .3, [HMOM[0] + .2, 1.35, 1.6], [HMOM[0] - .2, 1.15, -.6], 38, { dur: 1.0 }),
    K(T(120) + .5, [HMOM[0] - .75, 1.05, 1.7], [HMOM[0] - .85, .25, HMOM[1]], 44, { dur: 1.0, creep: .05 }),
    // the hospital
    W_(T(130), [PX + .2, 1.75, 3.1], [PX + .1, .95, -.5], 46, { creep: .05 }),
    K(T(138), [DOC[0] - .25, 1.6, 1.2], [DOC[0], 1.45, DOC[1]], 38, { dur: .9, creep: .05 }),
    K(T(146), [PX - .55, 1.25, 1.6], [PX - .55, .8, BEDH[1]], 40, { dur: .9, creep: .04 }),
    K(T(159), [HYOUP[0] + .75, 1.35, 1.85], [HYOUP[0] + .7, 1.2, HYOUP[1]], 40, { dur: .9, creep: .08 }),
    // the Hour Market
    W_(T(187), [-18.6, 1.55, 2.4], [-19.8, 1.3, -3.6], 44, { creep: .05 }),
    K(T(199), [YMK[0] + .15, 1.3, -.75], [YMK[0], 1.2, YMK[1]], 38, { dur: .9 }),
    K(T(202) + .3, [-19.8, 1.5, .3], [-19.8, 1.3, -3.2], 44, { dur: 1.0, creep: .05 }),
    K(T(221), [GOLD[0] + .1, 1.6, -1.5], [GOLD[0], 1.5, GOLD[1]], 38, { dur: .9, creep: .05 }),
    K(T(233), [YMK[0] + .15, 1.35, -.85], [YMK[0], 1.2, YMK[1]], 38, { dur: .8 }),
    K(T(239), [GOLD[0] + .1, 1.6, -1.5], [GOLD[0], 1.5, GOLD[1]], 38, { dur: .8, creep: .06 }),
    K(T(250), [YMK[0] + .15, 1.35, -.85], [YMK[0], 1.2, YMK[1]], 38, { dur: .8, creep: .06 }),
    // home: the drawer, the receipt
    W_(T(258), [HCAB[0] - .9, 1.45, -.2], [HCAB[0], .85, HCAB[1]], 44, { creep: .05 }),
    K(T(266), [HCAB[0], 1.45, -1.35], [HCAB[0], .8, HCAB[1] + .15], 40, { dur: 1.0, creep: .05 }),
    // seventeen years ago: the same hospital, sepia
    W_(T(283), [PX + .3, 1.45, 2.0], [PX + .1, .9, BEDH[1]], 42, { creep: .05 }),
    // every night since: mom at the Hour Market
    W_(T(300), [-19.6, 1.5, 1.0], [-19.8, 1.3, -3.4], 42, { creep: .05 }),
    // back to the hospital: forty minutes
    W_(T(315), [PX + .2, 1.75, 3.1], [PX + .1, .95, -.5], 46, { creep: .04 }),
    K(T(321) + .2, [PX - .3, 1.15, 1.4], [PX - .3, .78, BEDH[1]], 40, { dur: .9, creep: .04 }),
    K(T(333), [PX + .1, 1.7, .4], [PX + .1, 1.6, -3.0], 52, { dur: 1.4 }),
    // through the window: the river, the bridge, the other town
    W_(T(338) + .1, [-9.5, 6.5, 9.5], [7, 1.0, -2], 50, { creep: .05 }),
    K(T(350) + .5, [5.5, 3.6, 9.5], [21, 3.5, -4], 48, { dur: 2.8, creep: .04 }),
    K(T(365) + .3, [CHURCH[0] - 4.0, 8.6, 3.0], [CHURCH[0] - 4.6, 9.6, CHURCH[1] + 2.6], 40, { dur: 2.0, creep: .04 }),
    // so how do you move her: you, then the push
    W_(T(374), [HYOUP[0] + .2, 1.35, 1.7], [HYOUP[0], 1.2, HYOUP[1]], 38, { creep: .06 }),
    K(T(386), [PX + .4, 1.6, 2.9], [PX + .4, .9, BEDH[1]], 46, { dur: .9 }),
    // the city: out of the doors, the bridge, the guard
    W_(T(402), [-6.0, 1.7, 5.2], [-5.2, 1.1, 0], 46, { creep: .05 }),
    K(T(412), [-6.2, 1.45, 3.3], [-6.0, .95, 0], 42, { dur: .9 }),
    K(T(416) + .2, [-4.6, 1.65, 5.0], [-4.2, 1.1, 0], 46, { dur: .9 }),
    // (the run across is a follow camera in frame()); the bell
    K(T(450) + .2, [19.6, 2.6, 6.0], [CHURCH[0] - 4.6, 7.8, CHURCH[1] + 2.6], 50, { dur: 1.4 }),
    W_(T(454) + .3, [20.9, 1.4, 2.7], [20.6, .9, 0], 42, { creep: .04 }),
    K(T(461), [20.0, 1.3, 2.7], [20.0, .9, 0], 42, { dur: .9, creep: .04 }),
    K(T(477), [21.25, 1.25, 1.55], [21.25, 1.0, 0], 36, { dur: .9, creep: .04 }),
    K(T(486), [20.5, 1.35, 2.9], [20.4, .95, 0], 44, { dur: .9 }),
    K(T(497), [23.0, 2.2, 6.6], [19.6, 1.1, -1.5], 46, { dur: 2.6, creep: .03 }),
    K(T(509), [20.4, 1.35, 2.8], [20.3, .95, 0], 44, { dur: 1.2, creep: .04 }),
    // behind you: the kid and the wallet
    W_(T(515) + .1, [16.0, 1.2, 1.9], [16.3, 1.0, -.4], 38, { creep: .05 }),
    K(T(536), [9.5, 3.0, 11.5], [11, 1.6, -1], 50, { dur: 1.8, creep: .04 }),
    K(DUR, [9.0, 3.3, 12.5], [11, 1.8, -1], 52, { dur: DUR - T(536) - .5 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .08, drift: .04 });
}
let FOLLOW = [];

// ---------------------------------------------------------------- textures
const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
function asphaltTex(col = '#2a2a34') { const [c, g] = cv(256, 256); g.fillStyle = D(col); g.fillRect(0, 0, 256, 256); const R = rng(6);
  for (let k = 0; k < 900; k++) { g.fillStyle = D(shade(col, R() < .5 ? 1.15 : .85), .7); g.fillRect(R() * 256, R() * 256, 2, 2); } return tx(c, [24, 6]); }
function waterTex() { const [c, g] = cv(512, 512); g.fillStyle = D('#0e1a3a'); g.fillRect(0, 0, 512, 512); const R = rng(8);
  for (let k = 0; k < 260; k++) { g.strokeStyle = D(R() < .5 ? '#2a4a8a' : '#3a2a6a', .7); g.lineWidth = 2; const x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + R() * 40, y); g.stroke(); }
  return tx(c, [8, 4]); }
function facadeTex(base, seed, sign, signCol) {      // a 3-storey neon shop front
  const [c, g] = cv(512, 512); g.fillStyle = D(base); g.fillRect(0, 0, 512, 512); const R = rng(seed);
  for (let f = 0; f < 2; f++) for (let w = 0; w < 4; w++) { const lit = R() < .6, x = 30 + w * 120, y = 40 + f * 130;
    g.fillStyle = D(lit ? (R() < .5 ? '#ffd890' : '#a8e8ff') : '#1a1a2a'); g.fillRect(x, y, 80, 90); g.strokeStyle = D('#1a1424'); g.lineWidth = 6; g.strokeRect(x, y, 80, 90); }
  g.fillStyle = D('#14101e'); g.fillRect(0, 330, 512, 182); g.fillStyle = D('#3a3a52'); g.fillRect(40, 360, 432, 152);
  g.fillStyle = D('#ffd8a0', .55); g.fillRect(60, 380, 180, 110); g.fillRect(272, 380, 180, 110);
  if (sign) { g.shadowColor = signCol; g.shadowBlur = 28; g.fillStyle = signCol; g.font = `900 54px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sign, 256, 302); g.shadowBlur = 0; }
  return tx(c);
}
function neonCard(w, h, pw, text, col, sub = null, subCol = '#ffffff') {
  return card(w, h, pw, (g, W, H) => { g.fillStyle = 'rgba(16,10,30,.92)'; g.beginPath(); g.roundRect(4, 4, W - 8, H - 8, 18); g.fill();
    g.strokeStyle = col; g.lineWidth = 8; g.shadowColor = col; g.shadowBlur = 24; g.stroke(); g.shadowBlur = 30; g.fillStyle = col;
    g.font = `900 ${Math.round(H * (sub ? .36 : .5))}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, sub ? H * .36 : H / 2);
    if (sub) { g.fillStyle = subCol; g.shadowColor = subCol; g.font = `900 ${Math.round(H * .24)}px ${FONT}`; g.fillText(sub, W / 2, H * .74); } g.shadowBlur = 0; }, { layer: 0, gain: 1.6 });
}
function clockFaceCard(w) {      // the church clock: painted every minute from the east bank's time
  const m = card(w, w, 256, (g, W, H, mins = 0) => { const r = W / 2 - 6; g.fillStyle = '#f4ecd0'; g.beginPath(); g.arc(W / 2, H / 2, r, 0, 6.29); g.fill();
    g.strokeStyle = '#2a1a14'; g.lineWidth = 8; g.stroke(); g.lineWidth = 5;
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(W / 2 + Math.sin(a) * r * .82, H / 2 - Math.cos(a) * r * .82); g.lineTo(W / 2 + Math.sin(a) * r * .94, H / 2 - Math.cos(a) * r * .94); g.stroke(); }
    const hA = ((mins / 60) % 12) / 12 * 6.283, mA = (mins % 60) / 60 * 6.283;
    g.lineCap = 'round'; g.lineWidth = 12; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + Math.sin(hA) * r * .5, H / 2 - Math.cos(hA) * r * .5); g.stroke();
    g.lineWidth = 7; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + Math.sin(mA) * r * .78, H / 2 - Math.cos(mA) * r * .78); g.stroke(); }, { layer: 0, gain: 1.25 });
  m.set = mins => m.paint(Math.floor(mins), mins);
  return m;
}
function viewTex() {           // the hospital window: night, the river, the lit bridge, the town across with its church
  const [c, g] = cv(768, 512); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0a0c26'); gr.addColorStop(.6, '#2a1a4a'); gr.addColorStop(1, '#0a1030'); g.fillStyle = gr; g.fillRect(0, 0, 768, 512);
  const R = rng(4); for (let i = 0; i < 80; i++) { g.fillStyle = D('#ffffff', .3 + R() * .5); g.fillRect(R() * 768, R() * 200, 2, 2); }
  for (let i = 0; i < 14; i++) { const x = 380 + i * 30, h = 40 + R() * 70; g.fillStyle = '#1a1430'; g.fillRect(x, 300 - h, 28, h); for (let k = 0; k < 6; k++) if (R() < .5) { g.fillStyle = '#ffd890'; g.fillRect(x + 6 + (k % 2) * 10, 300 - h + 8 + Math.floor(k / 2) * 14, 6, 8); } }
  g.fillStyle = '#1a1430'; g.fillRect(560, 160, 40, 140); g.beginPath(); g.moveTo(556, 160); g.lineTo(580, 110); g.lineTo(604, 160); g.fill(); g.fillStyle = '#f4ecd0'; g.beginPath(); g.arc(580, 190, 12, 0, 6.29); g.fill();
  g.fillStyle = '#0e1a3a'; g.fillRect(0, 300, 768, 212);
  g.strokeStyle = '#ff5ac8'; g.lineWidth = 6; g.shadowColor = '#ff5ac8'; g.shadowBlur = 16; g.beginPath(); g.moveTo(40, 330); g.lineTo(700, 300); g.stroke();
  for (let i = 0; i < 8; i++) { const x = 60 + i * 85; g.fillStyle = i % 2 ? '#7ff4ff' : '#ff5ac8'; g.beginPath(); g.arc(x, 318 - i * 3.6, 6, 0, 6.29); g.fill(); }
  g.shadowBlur = 0; return tx(c);
}
function receiptOverlay(g, W, H, k, shown) {        // the yellow receipt, slid up into the middle of the frame
  const s = H / 1080, w = 520 * s, h = 640 * s, x = W / 2 - w / 2, y = H * .45 - h / 2 + (1 - k) * H * .7;
  g.save(); g.globalAlpha = Math.min(1, k * 2); g.translate(x + w / 2, y + h / 2); g.rotate(-.03 + (1 - k) * .2); g.translate(-w / 2, -h / 2);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(14 * s, 18 * s, w, h);
  g.fillStyle = '#f4e4a0'; g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 20; i++) g.lineTo(i * w / 20, h - (i % 2 ? 0 : 14 * s)); g.lineTo(w, 0); g.closePath(); g.fill();
  g.fillStyle = '#e8d488'; for (let y2 = 40 * s; y2 < h - 40 * s; y2 += 46 * s) g.fillRect(30 * s, y2, w - 60 * s, 2 * s);
  g.fillStyle = '#3a2a1a'; g.textAlign = 'center'; g.font = `900 ${34 * s}px ${FONT}`; g.fillText('CITY HOUR BANK', w / 2, 70 * s);
  g.font = `700 ${22 * s}px ${FONT}`; g.fillText('RECEIPT · 17 YEARS AGO', w / 2, 108 * s);
  const L = [['TRANSFER:', '#3a2a1a', 34], ['77 YEARS', '#c02a2a', 70], ['FROM: MOM', '#3a2a1a', 40], ['TO: NEWBORN SON', '#2a6ad8', 40]];
  L.forEach(([tt, col, sz], i) => { if (i < shown) { g.fillStyle = col; g.font = `900 ${sz * s}px ${FONT}`; g.fillText(tt, w / 2, (200 + i * 100 + (i > 1 ? 30 : 0)) * s); } });
  g.restore();
}

// ---------------------------------------------------------------- sets
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
function buildCity(scene) {
  const { g, L } = newSet(scene, 'city');
  dyn.skyN = skyDome(140, [[0, '#060818'], [.45, '#141038'], [.8, '#3a1a5a'], [1, '#6a2a6a']], { stars: 260 }); dyn.skyN.position.set(0, -6, 0); g.add(dyn.skyN);
  dyn.skyD = skyDome(140, [[0, '#5a9ae8'], [.6, '#9ac8f0'], [1, '#f8e0c8']]); dyn.skyD.position.set(0, -6, 0); g.add(dyn.skyD);
  plane(60, 40, flat('#24242e', { map: asphaltTex() }), -36, 0, -2, g, { rx: -Math.PI / 2 });
  plane(60, 2.4, flat('#4a4a58'), -36, .025, -4.6, g, { rx: -Math.PI / 2 });
  // shop fronts along the street (z -6), neon signs
  const shops = [['#3a2a4a', 'NOODLES', PINK], ['#2a3a4a', 'HOURS 4 CASH', CYAN], ['#4a2a3a', 'PAWN', AMBER], ['#2a2a44', 'TIME BAR', PINK], ['#34283e', 'OPEN 24H', CYAN], ['#2a3a3a', '', CYAN], ['#3a2a2a', 'HOTEL', PINK]];
  shops.forEach(([b, sg, col], i) => { const x = -64 + i * 6.2, h = 6 + (i % 3) * 1.5;
    const m = [flat(b), flat(b), flat(b), flat(b), new THREE.MeshBasicMaterial({ map: facadeTex(b, i + 2, sg, col), color: HDR(1.1, 1.1, 1.1) }), flat(b)];
    box(6.0, h, 5, m, x, h / 2, -8.5, g); });
  // the Hour Market booth
  const mk = new THREE.Group(); mk.position.set(MKT[0], 0, MKT[1]); g.add(mk);
  box(3.4, 1.0, .8, flat('#2a1a3a'), 0, .5, .7, mk); box(3.6, .08, 1.0, flat('#e8c040'), 0, 1.04, .7, mk);
  box(3.6, 3.2, .2, flat('#1a1028'), 0, 1.6, -.4, mk); box(3.8, .2, 1.6, flat('#2a1a3a'), 0, 3.2, .3, mk);
  const sgn = neonCard(3.2, .7, 900, 'HOUR MARKET', AMBER); sgn.position.set(MKT[0], 3.65, MKT[1] + .2); g.add(sgn);
  const price = neonCard(2.2, 1.0, 700, '1 HOUR', CYAN, '= $10,000', '#ffffff'); price.position.set(MKT[0] + 1.0, 2.2, MKT[1] - .25); g.add(price);
  for (let i = 0; i < 6; i++) dyn['mkg' + i] = glow(scene, [MKT[0] - 1.4 + i * .5, 2.9, MKT[1] - .2], i % 2 ? CYAN : PINK, .35, .8);
  // the bench (the man who bought a day to sleep in)
  box(1.9, .08, .5, flat('#8a5a3a'), BENCH[0], .45, BENCH[1], g); box(1.9, .5, .06, flat('#8a5a3a'), BENCH[0], .72, BENCH[1] - .24, g);
  for (const dx of [-.8, .8]) box(.08, .45, .45, flat('#2a2a30'), BENCH[0] + dx, .22, BENCH[1], g);
  // the hospital front by the river (its doors are where the bed comes out)
  box(9, 10, 6, [flat('#d8dce8'), flat('#d8dce8'), flat('#c8ccd8'), flat('#c8ccd8'), flat('#e8ecf4'), flat('#d8dce8')], -12.5, 5, -8.5, g);
  const hs = neonCard(3.4, .7, 900, 'HOSPITAL', '#ff4a5a'); hs.position.set(-12.5, 4.6, -5.95); g.add(hs);
  box(2.4, 2.6, .1, flat('#6a8aa8'), -10.6, 1.3, -5.95, g);
  // the west bank wall, the river, the east bank
  box(1.2, 2.2, 40, flat('#4a4a58'), BR0 - .6, -1.13, -2, g);   // tops sit 3 cm under the street: no z-fighting
  const water = plane(28, 60, new THREE.MeshBasicMaterial({ map: waterTex(), color: HDR(.9, .9, 1.1) }), (BR0 + BR1) / 2, -1.7, -6, g, { rx: -Math.PI / 2 }); dyn.water = water;
  box(1.2, 2.2, 40, flat('#4a4a58'), BR1 + .6, -1.13, -2, g);
  plane(50, 40, flat('#2a2a36', { map: asphaltTex('#2e2a38') }), BR1 + 26, 0, -2, g, { rx: -Math.PI / 2 });
  // the bridge: deck, railings, lamps, arches under it
  const L0 = BR1 - BR0, MX = (BR0 + BR1) / 2;
  box(L0, .4, 3.4, flat('#5a5a6a'), MX, -.2, 0, g);   // ends where the street planes begin (they overlapped and flickered)
  for (const z of [-1.62]) { box(L0 + 2, .08, .08, flat('#2a2a36'), MX, 1.0, z, g); for (let x = BR0 - 1; x <= BR1 + 1; x += 1.1) box(.06, 1.0, .06, flat('#2a2a36'), x, .5, z, g); }
  for (let i = 1; i < 4; i++) box(.8, 2.0, 2.6, flat('#4a4a5a'), BR0 + i * 7, -1.4, 0, g);
  dyn.lamps = [];
  for (let i = 0; i < 5; i++) { const x = BR0 + i * 7, col = i % 2 ? CYAN : PINK; cyl(.05, .07, 3.0, flat('#2a2a36'), x, 1.5, -1.75, g, 8);
    dyn.lamps.push(glow(scene, [x, 3.05, -1.75], col, 1.1, .9)); const pl = new THREE.PointLight(col, 11, 10, 1.1); pl.position.set(x, 2.9, -1.4); L.add(pl); }
  for (const x of [0, 10, 19]) { const l = new THREE.PointLight('#e8e0ff', 9, 9, 1.1); l.position.set(x, 3.2, 2.2); L.add(l); }
  // the time-zone line: a glowing strip across the deck and a sign on the far railing
  plane(.16, 3.2, new THREE.MeshBasicMaterial({ color: HDR(1.6, .5, 1.3) }), TZX, .025, 0, g, { rx: -Math.PI / 2 });
  const tz = neonCard(3.0, 1.0, 900, 'TIME ZONE ▶ +1 HOUR', PINK, 'WELCOME TO EASTON', '#ffffff'); tz.position.set(TZX, 2.1, -1.8); g.add(tz);
  cyl(.06, .06, 1.6, flat('#2a2a36'), TZX - 1.3, .8, -1.8, g, 8); cyl(.06, .06, 1.6, flat('#2a2a36'), TZX + 1.3, .8, -1.8, g, 8);
  // the guard booth at the west end
  box(1.2, 2.3, 1.0, flat('#3a4a6a'), GUARD0[0] - .9, 1.15, -2.3, g); box(.9, .5, .05, flat('#a8d8f0'), GUARD0[0] - .9, 1.6, -1.79, g);
  // the east bank: the church with its tower, clock and bell, houses with lit windows
  box(6, 6, 8, flat('#5a4a6a'), CHURCH[0] + 2, 3, CHURCH[1] - 1, g); const rf = new THREE.Mesh(new THREE.ConeGeometry(5, 3, 4), flat('#3a2a4a')); rf.position.set(CHURCH[0] + 2, 7.5, CHURCH[1] - 1); rf.rotation.y = Math.PI / 4; g.add(rf);
  box(3, 13, 3, flat('#4a3a5a'), CHURCH[0] - 3, 6.5, CHURCH[1], g); const sp = new THREE.Mesh(new THREE.ConeGeometry(2.3, 4, 4), flat('#2a1a3a')); sp.position.set(CHURCH[0] - 3, 15, CHURCH[1]); sp.rotation.y = Math.PI / 4; g.add(sp);
  dyn.clockFace = clockFaceCard(1.8); dyn.clockFace.position.set(CHURCH[0] - 3, 9.6, CHURCH[1] + 1.52); g.add(dyn.clockFace);
  dyn.bell = cyl(.3, .55, .7, flat('#c8a040'), CHURCH[0] - 3, 11.6, CHURCH[1] + 1.0, g, 16);
  box(1.8, 1.4, .1, flat('#0a0814'), CHURCH[0] - 3, 11.7, CHURCH[1] + 1.52, g);
  dyn.bellGlow = glow(scene, [CHURCH[0] - 3, 11.6, CHURCH[1] + 1.8], '#ffd890', 2.4, 0);
  const R = rng(12);
  for (let i = 0; i < 9; i++) { const x = BR1 + 3 + i * 4.2 + (i > 3 ? 6 : 0), h = 4 + R() * 3; if (Math.abs(x - CHURCH[0]) < 6) continue;
    box(3.6, h, 4, [flat('#3a2a4a'), flat('#3a2a4a'), flat('#2a1a3a'), flat('#2a1a3a'), new THREE.MeshBasicMaterial({ map: facadeTex('#3a2a4a', 30 + i, '', CYAN), color: HDR(1, 1, 1) }), flat('#3a2a4a')], x, h / 2, -9.5, g); }
  // street lamps on the west street
  for (const x of [-44, -36, -28, -20]) { cyl(.06, .08, 4.2, flat('#2a2a36'), x, 2.1, -4.3, g, 8); (dyn.cityG ||= []).push(glow(scene, [x, 4.25, -4.3], '#ffd8a0', .9, .7)); const l = new THREE.PointLight('#ffd8a0', 7, 11, 1.1); l.position.set(x, 4.0, -3.8); L.add(l); }
  dyn.hemi = new THREE.HemisphereLight('#7a7ad8', '#2a1a3a', 1.5); L.add(dyn.hemi);
  dyn.moon = new THREE.DirectionalLight('#a8b8ff', .55); dyn.moon.position.set(-20, 30, 25); dyn.moon.target.position.set(-10, 0, 0); L.add(dyn.moon, dyn.moon.target);
  dyn.neonL = new THREE.PointLight(PINK, 10, 16, 1.1); dyn.neonL.position.set(-38, 3.5, -3); L.add(dyn.neonL);
  dyn.neonL2 = new THREE.PointLight(CYAN, 10, 16, 1.1); dyn.neonL2.position.set(-26, 3.5, -3); L.add(dyn.neonL2);
  dyn.mkL = new THREE.PointLight(AMBER, 8, 9, 1.1); dyn.mkL.position.set(MKT[0], 2.6, MKT[1] + 1.8); L.add(dyn.mkL);
  dyn.chL = new THREE.PointLight('#ffd890', 0, 14, 1.1); dyn.chL.position.set(CHURCH[0] - 3, 9, CHURCH[1] + 4); L.add(dyn.chL);
  shadows(g);
}
function room(g, cx, w, d, h, wallM, floorM, ceilM, skipFront = false) {
  plane(w, d, floorM, cx, 0, 0, g, { rx: -Math.PI / 2 });
  plane(w, h, wallM, cx, h / 2, -d / 2, g);
  plane(d, h, wallM, cx - w / 2, h / 2, 0, g, { ry: Math.PI / 2 });
  plane(w, d, ceilM, cx, h, 0, g, { rx: Math.PI / 2 });
  if (!skipFront) plane(w, h, wallM, cx, h / 2, d / 2, g, { ry: Math.PI });
}
function stripeTex(a, b, rep = [1, 1]) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 22, 256); return tx(c, rep); }
function tileTex(a, b, rep) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); return tx(c, rep); }
function buildHome(scene) {
  const { g, L } = newSet(scene, 'home');
  const wall = flat('#e8d8c8', { map: stripeTex('#e0cdb8', '#d8c2aa', [3, 1]) });
  room(g, HX, 7, 6.4, 2.8, wall, flat('#8a6a4a', { map: tileTex('#8a6a4a', '#7a5c40', [6, 6]) }), flat('#d8c8b8'), true);
  plane(6.4, 2.8, wall, HX + 3.5, 1.4, 0, g, { ry: -Math.PI / 2 });
  // the front door (swings in) and the window
  box(1.1, 2.15, .08, flat('#5a3a2a'), HDOOR[0], 1.08, -3.18, g);
  const dp = new THREE.Group(); dp.position.set(HDOOR[0] - .52, 0, -3.12); g.add(dp); box(1.0, 2.05, .06, flat('#8a5a3a'), .5, 1.03, 0, dp);
  const kn = cyl(.04, .04, .08, flat('#e8c040'), .88, 1.0, .05, dp, 8); kn.rotation.x = Math.PI / 2; dyn.door = dp;
  dyn.winN = plane(1.4, 1.1, new THREE.MeshBasicMaterial({ map: viewTex() }), HX + .9, 1.65, -3.18, g);
  for (const [w, h, x, y] of [[1.5, .06, 0, .58], [1.5, .06, 0, -.58], [.06, 1.2, -.72, 0], [.06, 1.2, .72, 0], [.04, 1.1, 0, 0]]) box(w, h, .06, flat('#f4f0e8'), HX + .9 + x, 1.65 + y, -3.14, g);
  // the table, two chairs, the cabinet with the drawer, a lamp, a sofa
  box(1.5, .06, .9, flat('#a87a4a'), HTAB[0], .76, HTAB[1], g); for (const [dx, dz] of [[-.65, -.35], [.65, -.35], [-.65, .35], [.65, .35]]) box(.06, .76, .06, flat('#7a5432'), HTAB[0] + dx, .38, HTAB[1] + dz, g);
  for (const dx of [-1.0, 1.0]) { box(.45, .05, .45, flat('#c88a4a'), HTAB[0] + dx, .46, HTAB[1], g); box(.45, .5, .05, flat('#c88a4a'), HTAB[0] + dx, .72, HTAB[1] - .2, g); }
  box(1.3, .95, .55, flat('#6a4a3a'), HCAB[0], .48, HCAB[1], g);
  dyn.drawer = box(1.1, .26, .5, flat('#8a5a3a'), HCAB[0], .72, HCAB[1] + .06, g);
  const pap = plane(.8, .36, flat('#f2f0e8'), 0, .14, 0, dyn.drawer, { rx: -Math.PI / 2 }); pap.userData.noShadow = true;
  dyn.receipt = plane(.22, .3, flat('#f4e08a'), .1, .145, .05, dyn.drawer, { rx: -Math.PI / 2 }); dyn.receipt.rotation.z = .3;
  const lamp = cyl(.25, .4, .3, flat('#e8c88a', { emissive: '#8a6a3a' }), HTAB[0], 2.25, HTAB[1], g, 16); lamp.userData.noShadow = true;
  dyn.homeLamp = glow(scene, [HTAB[0], 2.1, HTAB[1]], '#ffd8a0', 1.2, .5);
  box(2.0, .45, .8, flat('#6a5a9a'), HX - 2.4, .32, -2.5, g); box(2.0, .5, .2, flat('#6a5a9a'), HX - 2.4, .7, -2.85, g);
  const clk = clockFaceCard(.45); clk.position.set(HX - .6, 2.15, -3.16); g.add(clk); clk.set(23 * 60 + 40);
  dyn.homeHemi = new THREE.HemisphereLight('#fff0e0', '#5a4a3a', 1.1); L.add(dyn.homeHemi);
  dyn.homeKey = new THREE.PointLight('#ffd8a0', 14, 9, 1.1); dyn.homeKey.position.set(HTAB[0], 2.0, HTAB[1] + .4); L.add(dyn.homeKey);
  shadows(g);
}
function buildHosp(scene) {
  const { g, L } = newSet(scene, 'hosp');
  const wall = flat('#dce8ec'), fl = flat('#c8d4d8', { map: tileTex('#c8d4d8', '#b8c6cc', [8, 8]) }), ceil = flat('#eef2f4');
  // the room x 297..303 (its right wall has the doorway to the hallway)
  plane(6, 6.4, fl, PX, 0, 0, g, { rx: -Math.PI / 2 }); plane(6, 3, wall, PX, 1.5, -3.2, g); plane(6.4, 3, wall, PX - 3, 1.5, 0, g, { ry: Math.PI / 2 });
  plane(6, 6.4, ceil, PX, 3, 0, g, { rx: Math.PI / 2 });
  plane(1.8, 3, wall, PX + 3, 1.5, -2.3, g, { ry: -Math.PI / 2 }); plane(1.4, 3, wall, PX + 3, 1.5, 2.5, g, { ry: -Math.PI / 2 });
  dyn.win = plane(2.2, 1.4, new THREE.MeshBasicMaterial({ map: viewTex() }), PX + .1, 1.6, -3.18, g);
  for (const [w, h, x, y] of [[2.3, .07, 0, .72], [2.3, .07, 0, -.72], [.07, 1.5, -1.12, 0], [.07, 1.5, 1.12, 0], [.05, 1.4, 0, 0]]) box(w, h, .06, flat('#f4f4f4'), PX + .1 + x, 1.6 + y, -3.14, g);
  // the monitor and the chart
  box(.55, .42, .2, flat('#2a2a34'), PX + 2.35, 1.35, -1.0, g); dyn.monScreen = plane(.46, .32, new THREE.MeshBasicMaterial({ color: HDR(.2, 1.2, .8) }), PX + 2.35, 1.35, -.89, g);
  cyl(.03, .03, 1.2, flat('#8a8a92'), PX + 2.35, .6, -1.0, g, 8);
  // the hallway: x 303..322, z -2.6..2.6, doors on the far wall, a lamp row
  plane(19, 5.2, fl, PX + 12.5, 0, -.2, g, { rx: -Math.PI / 2 }); plane(19, 3, wall, PX + 12.5, 1.5, -2.6, g); plane(19, 5.2, ceil, PX + 12.5, 3, -.2, g, { rx: Math.PI / 2 });
  plane(5.2, 3, wall, HALL1, 1.5, -.2, g, { ry: -Math.PI / 2 });
  for (let x = PX + 5; x < HALL1; x += 3.4) { box(.9, 2.1, .05, flat('#8aa8c0'), x, 1.05, -2.57, g); box(1.2, .04, .3, flat('#ffffff', { emissive: '#e8f0ff' }), x + 1.2, 2.97, -.2, g); }
  dyn.exitL = box(.05, 2.3, 1.0, flat('#6a9ac8'), HALL1 - .03, 1.15, -.75, g); dyn.exitR = box(.05, 2.3, 1.0, flat('#6a9ac8'), HALL1 - .03, 1.15, .3, g);
  const ex = neonCard(1.0, .3, 400, 'EXIT', '#3aff8a'); ex.position.set(HALL1 - .06, 2.6, -.2); ex.rotation.y = -Math.PI / 2; g.add(ex);
  L.add(new THREE.HemisphereLight('#f0f8ff', '#8a9aa8', 1.6));
  const k1 = new THREE.PointLight('#f4f8ff', 12, 9, 1.1); k1.position.set(PX, 2.6, .6); L.add(k1);
  for (const x of [PX + 7, PX + 14, PX + 20]) { const l = new THREE.PointLight('#f4f8ff', 8, 8, 1.1); l.position.set(x, 2.6, 0); L.add(l); }
  shadows(g);
}
function buildBed(scene) {          // the hospital bed: frame, mattress, pillow, rails, wheels (moved by bedAt)
  const b = new THREE.Group(); scene.add(b);
  box(2.1, .1, .95, flat('#c8ccd4'), 0, .42, 0, b); box(2.0, .16, .88, flat('#bcd8f0'), 0, .55, 0, b);
  box(.42, .12, .7, flat('#ffffff'), .78, .68, 0, b);
  box(.06, .85, .95, flat('#c8ccd4'), 1.05, .62, 0, b); box(.06, .55, .95, flat('#c8ccd4'), -1.05, .48, 0, b);
  box(1.0, .05, .04, flat('#9aa0aa'), .1, .78, .47, b);
  for (const [x, z] of [[-.9, -.4], [.9, -.4], [-.9, .4], [.9, .4]]) { cyl(.03, .03, .36, flat('#8a8a92'), x, .2, z, b, 8); const w = cyl(.07, .07, .05, flat('#1a1a1e'), x, .07, z, b, 12); w.rotation.x = Math.PI / 2; }
  return b;
}
// the hours flying from one wrist to another: a stream of specks along an arc
function makeStream(scene, H, color = CYAN, n = 7) {
  const sm = new Smoke(scene, { color, maxPoints: 900, H, additive: true }), c = { a: V(0, 0, 0), b: V(0, 0, 0), s: 0, arc: .4 };
  for (let k = 0; k < n; k++) sm.wisps.push({ n: 60, size: .045, alpha: 1, seed: k, speed: .9 + k * .07, on: () => c.s > .01, fade: () => c.s,
    path: (u, t) => { const w = (u + t * (.7 + k * .05) + k / n) % 1, r = .05 + .06 * Math.sin(k * 2.1);
      return [lerp(c.a.x, c.b.x, w) + Math.cos(w * 20 + k) * r, lerp(c.a.y, c.b.y, w) + Math.sin(Math.PI * w) * c.arc + Math.sin(w * 17 + k) * r, lerp(c.a.z, c.b.z, w) + .08]; } });
  return { sm, set(a, b, s, arc = .4) { c.a.copy(a); c.b.copy(b); c.s = s; c.arc = arc; }, off() { c.s = 0; } };
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.4) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#0a0818');
  buildCity(scene); buildHome(scene); buildHosp(scene);
  dyn.bed = buildBed(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.momY = new Toon(LOOK.mom, scene);                         // mom seventeen years ago (the flashback)
  dyn.baby = babyCard('#bcd8f0', .42); scene.add(dyn.baby);
  dyn.aR = new Arm3D(scene, cast.you);
  dyn.st = makeStream(scene, ctx.H, CYAN, 7); dyn.st2 = makeStream(scene, ctx.H, PINK, 5); dyn.stG = makeStream(scene, ctx.H, '#ffd070', 6);
  dyn.tapGlow = glow(scene, [0, 0, 0], '#bff8ff', .8, 0);
  dyn.cam = cameraPath();
  FOLLOW = [
    // the push down the hallway: the camera rides beside the bed
    [T(389) + .3, T(401), [.6, 1.6, 2.7], [.9, -.5, 0], 46],
    // the run across the bridge
    [T(432) + .2, T(449), [-.4, 1.6, 3.9], [.3, -.6, 0], 46],
  ];
  for (const k of [0, T(8), T(461) + .6, T(467)]) dyn.cam.kick(k, .18);
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['news', 0], ['warm', T(47)], ['beach', T(73)], ['warm', T(91)], ['boy', T(113)], ['night', T(130)], ['choice', T(159)], ['news', T(187)],
    ['boy', T(258)], ['flash', T(283)], ['night', T(315)], ['choice', T(331)], ['news', T(374)], ['flash', T(441)], ['warm', T(473)], ['beach', T(515)], ['choice', T(543)]]) cue(t, 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  // hours flying: a zap at every tap
  for (const k of [0, T(8), T(25), T(39), T(305)]) { cue(k - .05, 'charge', { g: .35 }); cue(k + .05, 'tpout', { g: .5 }); }
  cue(0, 'traffic', { dur: T(47), g: .8 }); cue(0, 'chatter', { dur: T(47), g: .9 });
  cue(T(35), 'laugh', { g: .4 });
  cue(T(73), 'birds', { dur: T(91) - T(73) }); cue(T(73), 'waves', { dur: T(91) - T(73), g: .6 }); cue(T(73), 'steps', { dur: 3.2 });
  cue(T(92), 'creak'); cue(T(117) + .4, 'thud', { n: 3 }); cue(T(117), 'gasp'); cue(T(120), 'beep', { g: .8 });
  cue(T(130), 'hum', { dur: T(187) - T(130) }); for (let t = T(130) + .5; t < T(187); t += 1.6) cue(t, 'beep', { g: .45 });
  cue(T(152) - .1, 'snapfail'); cue(T(154), 'buzz', { dur: .6 }); cue(T(165), 'tick', { n: 18 });
  cue(T(187), 'traffic', { dur: T(258) - T(187), g: .6 }); cue(T(199), 'click'); cue(T(247), 'sting', { g: .5 });
  cue(T(262), 'creak'); cue(T(266), 'cloth', { dur: 1.2 }); for (const i of [275, 276, 278, 280]) cue(T(i), 'pin');
  cue(T(283), 'shimmer'); cue(T(290), 'tpout', { g: .5 });
  cue(T(315), 'hum', { dur: T(338) - T(315) }); for (let t = T(315) + .5; t < T(338); t += 1.1) cue(t, 'beep', { g: .5 });
  cue(T(338), 'waves', { dur: T(374) - T(338), g: .7 }); cue(T(365), 'tick', { n: 8 });
  cue(T(374), 'hum', { dur: T(402) - T(374) }); cue(T(389), 'engine', { dur: 1.2, g: .25 });
  cue(T(392), 'steps', { dur: T(402) - T(392) }); cue(T(398), 'shout', { dur: 1.4, g: .8 }); cue(T(395), 'glass', { g: .3 });
  cue(T(402), 'waves', { dur: DUR - T(402), g: .6 }); cue(T(402), 'traffic', { dur: T(432) - T(402), g: .5 });
  cue(T(409), 'shout', { dur: 1.0, g: .7 }); cue(T(412), 'heart', { dur: T(441) - T(412) });
  cue(T(426), 'snap'); cue(T(429), 'shout', { dur: 1.0, g: .6 }); cue(T(432), 'steps', { dur: T(446) - T(432) });
  cue(T(436), 'shimmer');
  for (const i of [451, 452, 453]) cue(T(i) - .05, 'church');
  cue(T(458), 'church'); cue(T(466), 'charge', { g: .5 }); cue(T(467), 'tpout', { g: .7 }); cue(T(467), 'choirhit');
  cue(T(473), 'shimmer'); cue(T(477), 'gasp'); cue(T(513), 'chime');
  cue(T(527), 'glint'); cue(T(530), 'laugh', { g: .5 });
  cue(T(540) + .25, 'click'); cue(T(543) + .1, 'pin');
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale, 0); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = y < .3; }
function lie(toon, x, y, z, cam, tint, scale = 1, rz = Math.PI / 2) {        // on its back, head toward -x, facing +z
  toon.place(x, y, z, cam, tint, scale); toon.mesh.rotation.y = 0; toon.mesh.rotation.z = rz; toon.caster.rotation.copy(toon.mesh.rotation); toon.shadow.visible = false;
}
// a design-space point of a lying card (pivot at the soles, rotated by rz about z)
function lieW(toon, dx, y, rz = Math.PI / 2) {
  const s = toon.px * toon.mesh.scale.x, m = toon.mesh.position, lx = dx * s, ly = (1000 - y) * s, c = Math.cos(rz), sn = Math.sin(rz);
  return V(m.x + lx * c - ly * sn, m.y + lx * sn + ly * c, m.z + .03);
}
const wristLie = c => c.hands && c.hands.R ? lieW(c, c.hands.R[0] - 384, c.hands.R[1], RZM) : lieW(c, 120, 470, RZM);
const whereIs = x => x < 100 ? 'city' : x < 250 ? 'home' : 'hosp';
export const OPT = { map: null, mapF: null, portrait: false, seams: [] };   // set by a cut-down Short: map(short t) -> this video's t; portrait reframing
export function frame(t0, ctx) {
  const t = OPT.mapF ? OPT.mapF(t0) : OPT.map ? OPT.map(t0) : t0;
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  const B = bedAt(t);
  for (const [a, b, off, lo, fov] of FOLLOW) {
    if (t < a - .4 || t > b + .4) continue;
    const w = S(lin(t, a - .4, a)) * (1 - S(lin(t, b, b + .4)));
    const tp = V(B.x + off[0], off[1], B.z + off[2]), tl = V(B.x + lo[0], 1.0 + lo[1] + .5, B.z);
    const curL = new THREE.Vector3(); cam.getWorldDirection(curL); curL.multiplyScalar(5).add(cam.position);
    cam.position.lerp(tp, w); cam.lookAt(curL.lerp(tl, w)); cam.fov = lerp(cam.fov, fov, w); cam.updateProjectionMatrix();
  }
  if (THUMB) cp.moving = 0;
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) s.g.visible = s.L.visible = n === where;
  for (const c of Object.values(cast)) c.hide();
  dyn.momY.hide(); dyn.baby.visible = false; dyn.aR.hide(); dyn.st.off(); dyn.st2.off(); dyn.stG.off(); dyn.tapGlow.material.opacity = 0;
  dyn.bed.visible = B.set === where; dyn.bed.position.set(B.x, 0, B.z);
  for (const l of [...dyn.lamps, ...dyn.cityG]) l.visible = where === 'city';
  for (let i = 0; i < 6; i++) dyn['mkg' + i].visible = where === 'city';
  dyn.bellGlow.visible = where === 'city'; dyn.homeLamp.visible = where === 'home';
  let look = { focus: 3, coc: 1.6, range: 1.4, sat: 1.12, lift: [.04, .03, .07], bloom: 1.1, vignette: .3, tint: [1.0, .98, 1.03] };
  const put = (name, x, y, z, p = {}, o = {}) => { const c = o.toon || cast[name]; c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1);
    c.draw({ lit: -1, ...p }); return c; };
  const focusOn = (x, y, z, coc = 2.0, range = .9) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  const bl = seed => blinkAt(t, seed, [], FPS);
  const mm = momMin(t), momCol = mm < 0 ? CYAN : t > T(120) ? (Math.sin(t * 9) > 0 ? RED : '#7a1a24') : AMBER;
  const youCol = CYAN;
  const tap = (a, b, s, st = dyn.st, arc = .35) => { st.set(a, b, s, arc); dyn.tapGlow.position.copy(b); dyn.tapGlow.scale.setScalar(.6 + .2 * Math.sin(t * 18)); dyn.tapGlow.material.opacity = .7 * s; };

  // ================================================================ CITY
  if (where === 'city') {
    const night = !(t > T(73) - .6 && t < T(91));
    dyn.skyN.visible = night; dyn.skyD.visible = !night;
    dyn.hemi.color.set(night ? '#7a7ad8' : '#f4f8ff'); dyn.hemi.groundColor.set(night ? '#2a1a3a' : '#8a8a70'); dyn.hemi.intensity = night ? 2.3 : 2.0;
    dyn.moon.color.set(night ? '#a8b8ff' : '#fff0d8'); dyn.moon.intensity = night ? .55 : 1.6;
    dyn.neonL.intensity = dyn.neonL2.intensity = night ? 10 : 0;
    for (const l of dyn.lamps) l.material.opacity = night ? .9 : .15;
    dyn.water.material.map.offset.x = t * .02;
    const eastMin = westMin(t) + 60; dyn.clockFace.set(t > T(458) ? 0 : Math.min(24 * 60, eastMin));
    // the bell: three strokes, then midnight
    let bell = 0; for (const i of [451, 452, 453, 458]) bell = Math.max(bell, Math.max(0, 1 - Math.abs(t - T(i) - .2) / .5));
    dyn.bellGlow.material.opacity = bell * .9; dyn.chL.intensity = 30 * bell; dyn.bell.rotation.z = Math.sin(t * 6) * .35 * Math.min(1, bell * 3);
    for (let i = 0; i < 6; i++) { const m = dyn['mkg' + i]; m.material.opacity = .5 + .4 * Math.sin(t * 3 + i); }
    if (t < T(73)) {
      // the hook: the strangers tap; the hours fly; the street trades
      const c1 = put('s1', S1[0], 0, S1[1], { expr: 'smug', look: .7, blink: bl(3), armR: [80, 12], watchR: PINK });
      const c2 = put('s2', S2[0], 0, S2[1], { expr: t < 1.2 ? 'surprised' : 'grin', look: -.7, blink: bl(4), armL: [80, 12], watchL: CYAN, mouth: t < .9 ? .6 : 0 });
      if (t < T(8) + 1.5) { const a = c1.hand(1), b = c2.hand(-1); if (a && b) tap(a, b, Math.min(1, 1.2 - Math.max(0, t - T(8) - .3)), dyn.st, .5); }
      put('f1', PR2[0][0], 0, PR2[0][1], { expr: 'grin', look: .6, blink: bl(5), armR: t > 1.6 ? [80, 12] : undefined, watchR: CYAN });
      const c4 = put('f2', PR2[1][0], 0, PR2[1][1], { expr: 'smile', look: -.6, blink: bl(6), armL: t > 1.6 ? [80, 12] : undefined, watchL: PINK });
      if (t > 1.6 && t < T(23)) { const a = cast.f1.hand(1), b = c4.hand(-1); if (a && b) dyn.st2.set(b, a, Math.min(1, (t - 1.6) * 3), .4); }
      // the rich man buys from the poor man; then sleeps on the bench
      const sleep = t > T(33) - .3;
      const pr = put('poor', POOR[0], 0, POOR[1], { expr: t > T(37) ? 'worried' : 'neutral', look: -.6, blink: bl(7), armL: t > T(24) && t < T(31) ? [80, 12] : t > T(38) ? [70, 20] : undefined, watchL: '#c8c8d8', sweat: t > T(38) ? 1 : 0 });
      if (!sleep) { const rc = put('rich', RICH[0], 0, RICH[1], { expr: t > T(29) ? 'grin' : 'smug', look: .6, blink: bl(8), armR: t > T(24) && t < T(31) ? [80, 12] : undefined, watchR: '#ffd070' });
        if (t > T(24) && t < T(31)) { const a = pr.hand(-1), b = rc.hand(1); if (a && b) tap(a, b, ramp(t, T(24), T(25)) * (1 - ramp(t, T(30), T(31))), dyn.stG, .3); } }
      else { const rc = cast.rich; rc.show(); lie(rc, BENCH[0] + .82, .5, BENCH[1] + .05, cam, [1, 1, 1], .9); rc.draw({ lit: -1, expr: 'proud', blink: 1, look: .3, watchR: '#ffd070', mouth: .2 + .2 * Math.sin(t * 3) }); }
      if (t > T(37) && t < T(41)) { const a = pr.hand(-1); if (a) tap(a, V(a.x - 1.2, a.y + .4, a.z - .2), .6 * ramp(t, T(37), T(38)), dyn.st2, .3); }
      // the wrists of the street
      FOLK.forEach(([x, z], i) => put(['f3', 'f4', 'n1', 'n2'][i], x, 0, z, { expr: ['neutral', 'smile', 'smug', 'neutral'][i], look: .3 - i * .2, blink: bl(10 + i), armR: [30 + i * 8, 40], armL: [20, 30], watchR: [CYAN, PINK, AMBER, CYAN][i], watchL: i % 2 ? CYAN : undefined }));
      focusOn(t < 2.4 ? -40 : t < T(23) ? -38 : t < T(33) ? RICH[0] + .4 : t < T(37) ? BENCH[0] : t < T(41) ? POOR[0] : -27, 1.1, 0, 1.6, 1.2);
      look.flash = .25 * Math.max(0, 1 - t / .25);
    } else if (t < T(91)) {
      // every morning: you cross the bridge and share your lunch with the kid who begs there
      const k = lin(t, T(73), T(81)), x = lerp(-8.6, KIDB[0] - .85, S(k));   // stops left of the kid, never walks through him
      const walking = k > 0 && k < 1;
      put('you', x, 0, KIDB[1] + .5, { expr: t > T(82) ? 'smile' : 'neutral', look: .5, blink: bl(2), bob: walking ? -Math.abs(Math.sin(t * 9)) * 10 : 0,
        armR: t > T(82) ? [60, 30] : undefined, propR: t > T(82) && t < T(87) ? 'paper' : undefined, watchR: youCol });
      put('kid', KIDB[0], 0, KIDB[1], { expr: t > T(84) ? 'grin' : 'worried', look: -.6, blink: bl(9), armL: t < T(84) ? [60, 40] : [50, 40], propL: t > T(87) ? 'paper' : undefined, watchL: '#c8c8d8' });
      focusOn(x, 1.1, 0, 1.4, 1.4);
      look.tint = [1.03, 1.0, .96]; look.sat = 1.15; look.lift = [.05, .05, .05]; look.vignette = .22;
    } else if (t < T(315)) {
      // the Hour Market: you beg the man in the gold suit / every night since: mom sells to him
      const momHere = t > T(300) - .6;
      const gl = put('gold', GOLD[0], 0, GOLD[1], { expr: t > T(221) + .4 && t < T(239) ? 'angry' : t > T(239) && t < T(250) ? 'laugh' : momHere ? 'smug' : 'smug', look: .5, blink: bl(11),
        armR: momHere && t > T(304) ? [80, 12] : t < T(202) ? [40, 60] : undefined, propR: t < T(202) ? 'walletOpen' : undefined, watchR: '#ffd070', mouth: t > T(229) && t < T(232) ? .6 : 0, laughMarks: t > T(240) && t < T(250) ? .8 : 0 });
      if (!momHere) {
        const run = lin(t, T(187), T(191)), x = lerp(-16.4, YMK[0], S(run));
        put('you', x, 0, YMK[1], { expr: t < T(221) ? 'worried' : t < T(233) ? 'surprised' : t < T(250) ? 'worried' : 'surprised', look: -.6, blink: bl(2), sweat: 1,
          bob: run < 1 ? -Math.abs(Math.sin(t * 11)) * 14 : 0, armR: t > T(199) && t < T(202) ? [60, 40] : t > T(221) && t < T(229) ? [70, 20] : undefined, watchR: youCol, mouth: t > T(233) && t < T(239) ? .5 : 0 });
        focusOn(t > T(221) && t < T(233) || (t > T(239) && t < T(250)) ? GOLD[0] : YMK[0], 1.3, -3, 1.6, 1.0);
      } else {
        const mc = put('mom', YMK[0] - .1, 0, YMK[1], { expr: 'worried', look: -.6, blink: bl(1), armL: t > T(304) ? [80, 12] : undefined, watchL: AMBER, propR: t > T(308) ? 'paper' : undefined, armR: t > T(308) ? [40, 40] : undefined });
        if (t > T(304) && t < T(312)) { const a = mc.hand(-1), b = gl.hand(1); if (a && b) tap(a, b, ramp(t, T(304), T(305)) * (1 - ramp(t, T(311), T(312))), dyn.st, .3); }
        focusOn(-19.8, 1.3, -3.2, 1.4, 1.2);
        look.sat = .7; look.tint = [.95, .98, 1.1];
      }
    } else if (t > T(402) - .4) {
      // the bridge at night: the push, the guard, the kid and his wallet, the run, the bell, the tap
      const bx = B.x, pushX = bx - 1.35;
      dyn.bed.rotation.z = B.roll ? Math.sin(t * 30) * .004 : 0;
      // mom on the bed
      const mc = cast.mom; mc.show(); lie(mc, bx - .9, .8, B.z + .25, cam, [1, 1, 1], .92, RZM);
      const awake = t > T(477);
      mc.draw({ lit: -1, expr: awake ? (t > T(509) ? 'smile' : t > T(481) ? 'surprised' : 'neutral') : 'neutral', blink: awake ? bl(1) : 1, look: t > T(481) && t < T(488) ? .6 : -.4, armR: [20, 30], watchR: momCol, mouth: t > T(513) && t < T(515) ? .5 : 0 });
      // you, pushing / tapping
      const running = t > T(432) && t < T(446), tapping = t > T(461);
      const yx = tapping ? bx - 1.2 : pushX, yz = tapping ? .35 : B.z + .05;
      const yc = put('you', yx, 0, yz, { expr: t < T(412) ? 'focused' : t < T(458) ? 'worried' : t < T(473) ? 'focused' : t < T(488) ? 'surprised' : 'smile', look: tapping ? -.4 : .8, blink: bl(2), sweat: t < T(473) ? 1 : 0,
        bob: B.roll ? -Math.abs(Math.sin(t * (running ? 12 : 8))) * (running ? 16 : 8) : 0, armR: tapping ? undefined : [70, 15], noArmR: tapping, watchR: youCol, armL: tapping ? [10, 20] : undefined });
      if (tapping) { const wrist = wristLie(mc), hand = wrist.clone().add(V(0, .03, .05)); dyn.aR.set(1, hand, { sag: .03 });
        if (t > T(466) && t < T(476)) tap(yc.shoulder(1).add(V(.15, -.25, .02)), wrist, ramp(t, T(466), T(467)) * (1 - ramp(t, T(474), T(476))), dyn.st, .25); }
      // the guard: steps out, blocks, turns after his wallet, runs after the kid
      const gStep = ramp(t, T(404), T(407)), gTurn = t > T(429), gRun = lin(t, T(430), T(436));
      const gx = gTurn ? lerp(GUARD1[0], GUARD1[0] - 7, gRun) : lerp(GUARD0[0], GUARD1[0], gStep), gz = lerp(GUARD0[1], GUARD1[1], gStep);
      if (t < T(441)) put('guard', gx, 0, gz, { expr: gTurn ? 'angry' : 'focused', look: gTurn ? -.8 : -.5, blink: bl(12), armL: !gTurn && t > T(407) ? [100, 0] : undefined, mouth: (t > T(409) && t < T(412)) || (t > T(429) && t < T(432)) ? .6 : 0,
        propR: t < T(426) ? 'wallet' : undefined, armR: t < T(426) ? [20, 30] : undefined, bob: gRun > 0 && gRun < 1 ? -Math.abs(Math.sin(t * 12)) * 14 : 0 });
      // the kid: runs past the guard, grabs his wallet, runs off; later behind you, the wallet open
      if (t > T(416) && t < T(441)) { const k = lin(t, T(416), T(426)), k2 = lin(t, T(426), T(432));
        const kx = k2 > 0 ? lerp(GUARD1[0] + .5, GUARD1[0] - 7.5, k2) : lerp(GUARD1[0] + 5, GUARD1[0] + .5, S(k));
        put('kid', kx, 0, GUARD1[1] + .6, { expr: 'grin', look: k2 > 0 ? -.8 : -.6, blink: bl(9), bob: -Math.abs(Math.sin(t * 13)) * 14, propR: t > T(426) ? 'wallet' : undefined, armR: t > T(426) ? [120, 30] : undefined }); }
      if (t > T(513)) { const kx = 16.3; put('kid', kx, 0, -.4, { expr: t > T(527) ? 'grin' : 'smug', look: .4, blink: bl(9), armR: [110, 40], propR: 'walletOpen', watchL: '#c8c8d8', laughMarks: t > T(530) ? .6 : 0 }); }
      // the nurses behind you (only at the start of the bridge)
      if (t < T(410)) for (const [n, dx] of [['n1', -2.4], ['n2', -3.3]]) put(n, bx + dx - lin(t, T(402), T(410)) * 2, 0, .3, { expr: 'angry', look: .8, blink: bl(14), mouth: .6, armR: [120, 30], bob: -Math.abs(Math.sin(t * 11)) * 12 });
      focusOn(t > T(513) ? 16.3 : bx, 1.0, 0, 1.4, 1.4);
      look.tint = [1.0, .97, 1.05]; look.bloom = 1.2;
      if (t > T(458) && t < T(458) + .3) look.flash = .15;
      if (t > T(467) && t < T(467) + .35) look.flash = .3 * (1 - lin(t, T(467), T(467) + .35));
      if (t > T(473)) { look.tint = [1.06, 1.0, .96]; look.sat = 1.18; }
    }
  }
  // ================================================================ HOME
  else if (where === 'home') {
    const night = !(t < T(56));
    dyn.door.rotation.y = -1.25 * ramp(t, T(91), T(93)) * (1 - ramp(t, T(98), T(100)));
    dyn.drawer.position.z = HCAB[1] + .06 + .38 * ramp(t, T(262), T(264));
    dyn.receipt.visible = t < T(266) + .3 || t > T(283);
    if (t < T(73)) {
      // yours: sixty-one years; your mom's: three days; she never told you
      put('you', HYOU[0], 0, HYOU[1], { expr: t < T(56) ? 'smile' : 'worried', look: t < T(51) ? .1 : -.6, blink: bl(2), armR: t < T(56) ? [140, 40] : undefined, watchR: youCol });
      put('mom', HMOM[0], 0, HMOM[1], { expr: t > T(69) ? 'worried' : 'smile', look: t > T(69) ? -.8 : .5, blink: bl(1), armL: t > T(51) && t < T(56) ? [140, 40] : t > T(62) ? [-10, 30] : undefined, watchL: AMBER, noArmL: t > T(64) });
      focusOn(t < T(51) ? HYOU[0] : HMOM[0], 1.2, .2, 1.4, 1.2);
    } else if (t < T(130)) {
      // every night: she comes in late, smiling, her clock a little smaller; "Rent." Then she falls
      const k = lin(t, T(91), T(98)), mx = lerp(HDOOR[0] + .1, HMOM[0], S(k)), mz = lerp(-2.6, HMOM[1], S(k));
      const fall = ramp(t, T(116) + .2, T(119));
      put('you', HYOU[0], 0, HYOU[1], { expr: t < T(113) ? 'neutral' : t < T(119) ? 'surprised' : 'worried', look: -.6, blink: bl(2), watchR: youCol, sweat: t > T(117) ? 1 : 0, armR: t > T(119) ? [80, 30] : undefined });
      const mc = cast.mom; mc.show();
      if (fall < .02) { stand(mc, mx, 0, mz, cam, [1, 1, 1], 1); }
      else { mc.place(mx, 0, mz, cam, [1, 1, 1], 1); mc.mesh.rotation.y = 0; mc.mesh.rotation.z = fall * Math.PI / 2; mc.caster.rotation.copy(mc.mesh.rotation); mc.shadow.visible = false; mc.mesh.position.y = .04 * fall; }
      mc.draw({ lit: -1, expr: t < T(113) ? (t > T(110) ? 'laugh' : 'smile') : t < T(116) ? 'neutral' : 'worried', look: .5, blink: fall > .9 ? 1 : bl(1),
        armR: t > T(98) && t < T(106) ? [130, 40] : undefined, watchR: momCol, propL: t < T(99) ? 'keys' : undefined, laughMarks: t > T(110) && t < T(113) ? .8 : 0 });
      focusOn(mx, .8, mz, 1.4, 1.2);
      look.tint = [1.05, .97, .92]; look.vignette = .38;
      if (t > T(117) && t < T(117) + .2) look.flash = .1;
    } else {
      // the drawer: the bills, the receipt
      put('you', HCAB[0] - 1.15, 0, HCAB[1] + .5, { expr: t > T(275) ? 'surprised' : 'focused', look: .8, blink: bl(2), armR: t > T(262) ? [60, 40] : undefined, watchR: youCol, sweat: 1 });
      focusOn(HCAB[0], .8, HCAB[1], 1.6, 1.0);
      look.tint = [1.05, .97, .92]; look.vignette = .4;
    }
  }
  // ================================================================ HOSP
  else {
    const flash = t > T(283) - .3 && t < T(300) - .2;
    const bx = B.x, roll = B.roll;
    dyn.bed.rotation.z = roll ? Math.sin(t * 30) * .004 : 0;
    dyn.exitL.rotation.y = dyn.exitR.rotation.y = 0;
    if (t > T(396)) { const k = ramp(t, T(396), T(398)); dyn.exitL.position.x = HALL1 - .03 + k * .3; dyn.exitL.rotation.y = -k * 1.2; dyn.exitR.rotation.y = k * 1.2; }
    dyn.monScreen.material.color.setRGB(...(t > T(120) && !flash && mm < 120 && mm >= 0 && Math.sin(t * 8) > 0 ? [1.4, .2, .2] : [.2, 1.2, .8]));
    if (flash) {
      // seventeen years ago: mom (young) in this bed with you, newborn; seventy-seven years fly into the baby
      const mc = dyn.momY; mc.show(); lie(mc, bx - .9, .8, B.z + .25, cam, [1, 1, 1], .92, RZM); mc.draw({ lit: -1, expr: 'smile', blink: bl(1), look: .5, watchR: AMBER, armR: [150, 40] });
      dyn.baby.visible = true; const bp = lieW(mc, 0, 430, RZM); dyn.baby.position.set(bp.x, bp.y + .28, bp.z + .08); dyn.baby.rotation.set(0, 0, 0); dyn.baby.set(t > T(290) ? 1 : 0, t > T(293) ? 'smile' : 'calm', 0, 1);
      if (t > T(288)) { const a = wristLie(mc); tap(a, V(bp.x, bp.y + .3, bp.z + .1), ramp(t, T(288), T(290)) * (1 - ramp(t, T(298), T(300))), dyn.stG, .3); }
      put('doc', DOC[0], 0, DOC[1], { expr: 'smile', look: -.5, blink: bl(13) });
      focusOn(bx, .9, B.z, 1.4, 1.2);
      look.sat = .22; look.tint = [1.12, 1.0, .82]; look.lift = [.08, .06, .03]; look.vignette = .5; look.grain = .4;
    } else {
      // mom in the bed; the doctor; you
      const mc = cast.mom; mc.show(); lie(mc, bx - .9, .8, B.z + .25, cam, [1, 1, 1], .92, RZM);
      mc.draw({ lit: -1, expr: 'neutral', blink: 1, look: -.4, armR: [20, 30], watchR: momCol });
      const pushing = t > T(385) + .5;
      if (!pushing && t < T(402)) put('doc', DOC[0], 0, DOC[1], { expr: 'worried', look: -.5, blink: bl(13), tilt: t > T(132) && t < T(138) ? Math.sin(t * 8) * 7 : 0, mouth: t > T(138) && t < T(146) ? .3 + .3 * Math.sin(t * 14) : 0 });
      let yx = HYOUP[0], yz = HYOUP[1], ex = t < T(146) ? 'worried' : t < T(153) ? 'focused' : 'worried';
      if (t > T(315) && t < T(320)) { yx = lerp(PX + 3.4, HYOUP[0], ramp(t, T(315), T(319))); }
      if (t > T(331) && t < T(374)) ex = 'surprised';
      if (t > T(374)) ex = 'focused';
      const grab = t > T(146) && t < T(159), tapB = t > T(151) && t < T(154);
      if (grab) { yx = PX - 1.0; yz = .45; }
      if (pushing) { yx = bx - 1.35; yz = B.z + .05; }
      const yc = put('you', yx, 0, yz, { expr: ex, look: grab ? .7 : pushing ? .8 : .5, blink: bl(2), sweat: t > T(153) ? 1 : 0, watchR: youCol, noArmR: grab, armR: pushing ? [70, 15] : undefined,
        bob: pushing && roll ? -Math.abs(Math.sin(t * 10)) * 12 : t > T(315) && t < T(319) ? -Math.abs(Math.sin(t * 11)) * 14 : 0 });
      if (grab) { const wrist = wristLie(mc); dyn.aR.set(1, wrist.clone().add(V(0, .03 + (tapB ? Math.max(0, Math.sin((t - T(151)) * 12)) * .05 : 0), .05)), { sag: .04 }); }
      // the nurses in the hallway: they turn and shout as the bed rolls past
      if (t > T(390)) for (const [n, nx] of [['n1', PX + 10], ['n2', PX + 14.5]]) { const past = bx > nx - 1.2, chase = past ? (t - T(396)) * 1.6 : 0;
        put(n, nx + Math.max(0, chase), 0, -1.6, { expr: past ? 'angry' : 'surprised', look: past ? .8 : -.6, blink: bl(14), mouth: past ? .6 : 0, armR: past ? [120, 30] : undefined }); }
      focusOn(t > T(138) && t < T(146) ? DOC[0] : pushing ? bx : HYOUP[0] + .6, 1.0, -.2, 1.4, 1.2);
      look.tint = [.98, 1.0, 1.04]; look.sat = 1.0; look.vignette = .34;
      if (t > T(154) && t < T(154) + .2) look.flash = .08;
    }
  }
  dyn.st.sm.update(t); dyn.st2.sm.update(t); dyn.stG.sm.update(t);
  look.blur = cp.moving > .15 ? 16 : 0;
  if (OPT.portrait) {          // a 9:16 frame: back the camera off along its view so the 16:9 framing still fits across
    const f = new THREE.Vector3(); cam.getWorldDirection(f); const d = look.focus || 3, tgt = cam.position.clone().addScaledVector(f, d), d2 = Math.min(d * 1.9, d + 3.2);
    cam.position.copy(tgt).addScaledVector(f, -d2); cam.fov = Math.min(70, cam.fov * 1.25); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); look.focus = d2;
  }
  for (const sm of OPT.seams) { const k = 1 - Math.abs(t0 - sm) / .14; if (k > 0) { look.blur = Math.max(look.blur, 34 * k); look.flash = Math.max(look.flash || 0, .12 * k); } }
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t0, ctx) {
  const t = OPT.map ? OPT.map(t0) : t0;
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080, BX = Wd > H ? .7 : .5;
  if (NOCAP) return;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0, glowC = null) => { g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#100a1e'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); if (glowC) { g.shadowColor = glowC; g.shadowBlur = 30 * s; } g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.35 - .35 * Math.min(1, k * 5), a: Math.min(1, k * 10, (1 - k) * 4) }; };
  const win = (a, b, fi = 6, fo = 5) => t > a && t < b ? Math.min(1, (t - a) * fi, (b - t) * fo) : 0;
  // the title on the first frame
  { const a = t < T(22) ? 1 : Math.max(0, 1 - (t - T(22)) * 4); if (a > 0) { const sc = 1 + .06 * Math.sin(Math.min(1, t * 2) * Math.PI);
    if (Wd < H) { txt('IN THIS WORLD…', Wd * .5, H * .15, 66 * sc, '#ffffff', a, 0, PINK); txt('YOU CAN SELL', Wd * .5, H * .205, 92 * sc, CYAN, a, 0, CYAN); txt('YOUR HOURS', Wd * .5, H * .26, 92 * sc, CYAN, a, 0, CYAN); }
    else { txt('IN THIS WORLD…', Wd * .5, H * .12, 64 * sc, '#ffffff', a, 0, PINK); txt('YOU CAN SELL YOUR HOURS', Wd * .5, H * .21, 84 * sc, CYAN, a, 0, CYAN); } } }
  // the wrist clock cards: a glowing pill with a label and a value
  const clockPill = (x, y, label, value, col, a, big = 1) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(big * s, big * s);
    const w = 380, h = 104; g.fillStyle = 'rgba(14,10,28,.88)'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 26); g.fill(); g.strokeStyle = col; g.lineWidth = 6; g.shadowColor = col; g.shadowBlur = 22; g.stroke();
    g.shadowBlur = 0; g.fillStyle = '#c8c0e0'; g.font = `900 24px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('⌚ ' + label, -w / 2 + 24, -22);
    g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 18; g.font = `900 44px ${FONT}`; g.fillText(value, -w / 2 + 24, 18); g.restore(); };
  const mm = momMin(t), mCol = mm < 0 ? CYAN : t > T(120) ? (Math.sin(t * 9) > 0 ? RED : '#ff8a8a') : AMBER;
  const youV = t > T(467) + .3 ? '30 Y 6 M' : '61 YEARS';
  // which cards show when
  const showYou = win(T(47), T(73)) || win(T(159), T(187)) || win(T(221), T(258)) || win(T(461), T(515));
  const showMom = win(T(51), T(73)) || win(T(91), T(130)) || win(T(130) + .5, T(187)) || win(T(315), T(338)) || win(T(374), T(515)) || win(T(187), T(258), 6, 5) * (t > T(193) ? 1 : 0);
  const PT = Wd < H;
  if (PT) { if (t > T(486) && t < T(515)) { clockPill(Wd * .27, H * .14, 'YOU', youV, CYAN, win(T(486), T(515)), .95); clockPill(Wd * .73, H * .14, 'MOM', fmtClock(mm), CYAN, win(T(486), T(515)), .95); }
    else { clockPill(Wd * .24, H * .14, 'YOU', youV, CYAN, showYou, .9); clockPill(Wd * .76, H * .14, 'MOM', fmtClock(mm, t > T(118)), mCol, showMom, .9); } }
  else if (t > T(486) && t < T(515)) { clockPill(Wd * .3, H * .12, 'YOU', youV, CYAN, win(T(486), T(515)), 1.15); clockPill(Wd * .7, H * .12, 'MOM', fmtClock(mm), CYAN, win(T(486), T(515)), 1.15); }
  else { clockPill(Wd * .14, H * .1, 'YOU', youV, CYAN, showYou); clockPill(Wd * .86, H * .1, 'MOM', fmtClock(mm, t > T(118)), mCol, showMom); }
  // the hook stamps
  { const p = pop(T(15), 1.2); if (p) txt('+1 HOUR', Wd * .5, H * .42, 90 * p.sc, CYAN, p.a, -.05, CYAN); }
  { const p = pop(T(31), 1.4); if (p) txt('+24 HOURS', Wd * .5, H * .4, 90 * p.sc, '#ffd070', p.a, .05, '#ffd070'); }
  if (t > T(33) && t < T(37)) txt('Z z z', Wd * .5 + Math.sin(t * 2) * 20 * s, H * .38 - (t - T(33)) * 18 * s, 64, '#c8d8ff', win(T(33), T(37)));
  { const p = pop(T(39), 1.2); if (p) txt('−1 HOUR', Wd * .5, H * .42, 90 * p.sc, '#ff8a8a', p.a, .05); }
  if (t > T(56) && t < T(69)) { const a = win(T(56), T(69)); txt('WHY?', Wd * .5, H * .4, 110, '#ffd23a', a, -.04); }
  if (t > T(91) && t < T(106)) txt('EVERY NIGHT, LATER', Wd * .5, H * .25, 54, '#ffd8a0', win(T(91), T(106)));
  { const p = pop(T(112), 1.2); if (p) txt('"RENT."', Wd * .5, H * .4, 90 * p.sc, '#ffd8a0', p.a, -.04); }
  // denied
  if (t > T(154) && t < T(159) + .3) { const a = win(T(154), T(159) + .3, 10, 4), sc = 1 + .3 * Math.max(0, 1 - (t - T(154)) * 6);
    g.save(); g.globalAlpha = a; g.translate(Wd * .5, H * .4); g.rotate(-.06); g.scale(sc * s, sc * s); g.strokeStyle = RED; g.lineWidth = 12; g.shadowColor = RED; g.shadowBlur = 30; g.beginPath(); g.roundRect(-430, -100, 860, 200, 24); g.stroke(); g.restore();
    txt('TRANSFER DENIED', Wd * .5, H * .37, 76 * sc, RED, a, -.06); txt('DONOR UNDER 18', Wd * .5, H * .45, 50 * sc, '#ffffff', a, -.06); }
  // the count: midnight 31:00, mom 30:01, short 0:59
  if (t > T(167) && t < T(187)) { const a = win(T(167), T(187));
    g.save(); g.globalAlpha = a * .85; g.fillStyle = 'rgba(14,10,28,.85)'; g.beginPath(); g.roundRect(Wd * BX - 330 * s, H * .2, 660 * s, 330 * s, 30 * s); g.fill(); g.restore();
    if (t > T(169)) txt('MIDNIGHT IN   31:00:00', Wd * BX, H * .27, 50, '#ffffff', a);
    if (t > T(174)) txt('MOM LEFT       30:01:00', Wd * BX, H * .35, 50, RED, a);
    if (t > T(176)) { g.save(); g.globalAlpha = a; g.fillStyle = '#ffffff'; g.fillRect(Wd * BX - 280 * s, H * .395, 560 * s, 5 * s); g.restore(); }
    if (t > T(177)) txt('SHORT          00:59:00', Wd * BX, H * .45, 58, '#ffd23a', a, 0, '#ffd23a'); }
  if (t > T(180) && t < T(187)) txt('How would YOU find 59 minutes? Comment 👇', Wd * .5, H * .62, 44, '#ffffff', win(T(180), T(187)));
  // the market
  if (t > T(199) && t < T(202) + .5) txt('YOU: $42', Wd * .28, H * .5, 90, '#8aff8a', win(T(199), T(202) + .5), -.04);
  { const p = pop(T(247), 1.6); if (p) txt('BABIES GET 1 YEAR', Wd * .5, H * .38, 80 * p.sc, '#ffd23a', p.a, -.04); }
  if (t > T(250) && t < T(258)) txt('61 YEARS… FROM WHERE?', Wd * .5, H * .38, 66, CYAN, win(T(250), T(258)), 0, CYAN);
  // the receipt
  if (t > T(266) && t < T(283) + .3) { const k = ramp(t, T(266), T(267) + .3) * (1 - ramp(t, T(282), T(283) + .3)); const shown = t > T(280) ? 4 : t > T(278) ? 3 : t > T(276) ? 2 : t > T(275) ? 1 : 0; receiptOverlay(g, Wd, H, k, shown); }
  if (t > T(283) && t < T(300)) txt('17 YEARS AGO', Wd * .5, H * .1, 60, '#f4e4c0', win(T(283), T(300)));
  { const p = pop(T(290), 2.0); if (p) txt('77 YEARS →', Wd * .5, H * .36, 80 * p.sc, '#ffd070', p.a, 0, '#ffd070'); }
  if (t > T(300) && t < T(315)) txt('EVERY NIGHT SINCE', Wd * .5, H * .25, 54, '#c8d8ff', win(T(300), T(315)));
  // the time zone: here / over there
  if (t > T(340) && t < T(374)) { const a = win(T(340), T(374)), wm = westMin(t);
    clockPill(Wd * .3, H * .62, 'HERE', hhmm(wm), '#ffffff', a, 1.1); clockPill(Wd * .7, H * .62, 'OVER THERE', hhmm(wm + 60), PINK, a, 1.1);
    if (t > T(365)) txt('MIDNIGHT COMES 1 HOUR SOONER', Wd * .5, H * .44, 56, '#ffd23a', win(T(365), T(374)), 0, '#ffd23a'); }
  { const p = pop(T(398), 1.3); if (p) txt('"HEY! STOP!"', Wd * .5, H * .3, 74 * p.sc, '#ff8a8a', p.a, .05); }
  { const p = pop(T(409), 1.4); if (p) txt('"PATIENTS CAN\'T CROSS."', Wd * .5, H * .3, 66 * p.sc, '#ffffff', p.a, -.03); }
  { const p = pop(T(426), 1.0); if (p) txt('SNATCH!', Wd * .5, H * .32, 100 * p.sc, '#ffd23a', p.a, .08); }
  { const p = pop(T(436), 1.6); if (p) txt('+1 HOUR ZONE', Wd * .5, H * .3, 84 * p.sc, PINK, p.a, -.04, PINK); }
  for (const [i, n] of [[451, 'DONG'], [452, 'DONG'], [453, 'DONG']]) { const p = pop(T(i), .8); if (p) txt(n, Wd * (.42 + (i - 451) * .08), H * .3, 80 * p.sc, '#ffd890', p.a, -.05, '#ffd890'); }
  { const p = pop(T(458), 1.6); if (p) txt('12:00 · YOU\'RE 18', Wd * .5, H * .34, 84 * p.sc, '#ffd890', p.a, 0, '#ffd890'); }
  { const p = pop(T(467), 2.0); if (p) txt('TRANSFER: HALF', Wd * .5, H * .36, 80 * p.sc, CYAN, p.a, 0, CYAN); }
  if (t > T(509) + .3 && t < T(515)) txt('"HAPPY BIRTHDAY."', Wd * .5, H * .3, 70, '#ffd8a0', win(T(509) + .3, T(515)));
  { const p = pop(T(527), 2.4); if (p) txt('$10,000', Wd * .5, H * .3, 100 * p.sc, '#8aff8a', p.a, -.05, '#8aff8a'); }
  if (t > T(530) && t < T(535)) txt('= 1 HOUR. JUST FOR HIM.', Wd * .5, H * .42, 60, '#ffffff', win(T(530), T(535)));
  // the series badge
  g.save(); g.font = `900 ${28 * s}px ${FONT}`; const bw = g.measureText('IN THIS WORLD #1').width + 44 * s; g.fillStyle = 'rgba(14,10,28,.78)'; g.beginPath(); g.roundRect(Wd * .5 - bw / 2, H * .955 - 22 * s, bw, 44 * s, 22 * s); g.fill();
  g.strokeStyle = PINK; g.lineWidth = 3 * s; g.stroke(); g.fillStyle = PINK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('IN THIS WORLD #1', Wd * .5, H * .955 + 1 * s); g.restore();
  // like + subscribe pill in the corner after the receipt, and the big LIKE at the end
  if (t > T(295) && t < T(300)) { const a = win(T(295), T(300)); g.save(); g.globalAlpha = a; g.translate(Wd * .86, H * .9); g.scale(s, s); g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(-190, -40, 380, 80, 40); g.fill();
    g.fillStyle = '#100a1e'; g.font = `900 34px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE  ·  🔔 FOLLOW', 0, 2); g.restore(); }
  if (t > T(535) && t < T(543)) { const a0 = T(535), a1 = T(543), clk = T(540) + .25, k = win(a0, a1), clicked = t > clk, pp = clicked ? 1 + .25 * Math.max(0, 1 - (t - clk) * 4) : 1;
    g.save(); g.globalAlpha = k; g.translate(Wd * .5, H * .3); g.scale(pp * s, pp * s);
    g.fillStyle = clicked ? '#2a7ae8' : '#ffffff'; g.strokeStyle = '#100a1e'; g.lineWidth = 10; g.beginPath(); g.roundRect(-230, -70, 460, 140, 70); g.fill(); g.stroke();
    g.fillStyle = clicked ? '#ffffff' : '#100a1e'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👍 LIKE', 0, 4); g.restore(); }
  const hiA = t > T(548) && t < T(558) ? 1 : t > T(573) && t < TE(573) + .2 ? 1 : 0, hiB = t > T(558) && t < T(572) ? 1 : t > T(575) && t < TE(575) + .2 ? 1 : 0;
  drawPoll(g, t, T(543) + .1, DUR + 1, Wd, H, 'NEXT WORLD? COMMENT A OR B', { a: 'FORGOTTEN', b: '1000 WORDS', colors: [PINK, '#2a9ad8'], hi: [hiA, hiB], arrow: t > T(572), y: .2 });
}
