// iq ("What If You Were Born With 1000 IQ?") — a 16:9 long video (~9.7 min), seven chapters, one story that ends where it began.
// Sets in sets.js (HOSP / CLINIC / HOUSE / SCHOOL / OUT / INST / LOW). No hard cuts: glides and whips. Words by index: T(i).
// The counter that points at the ending: "IQ 1000" in the top corner, until the click drops it to 100.
import * as THREE from 'three';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow } from '/engine/src/fx.js';
import { drawCta } from '/engine/src/engage.js';
import { V } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { X, SETS, P, buildAll, whereIs, babyCard, formulaCard, syringe, drawTV, drawTest, drawNotes, drawMonitor, drawChart,
  HB, CHART, MON, CART, DESK, SCAN, MAILB, HWIN, HTV, SHELF, HDESK, CRIB, TABLE, SOFA, HDOOR, SEAT, STEA, INSTB, ROADZ,
  IWIN, BENCH, MACH, IBED, IDESK, WALLTV, MISS, RWATER, SERV, PROTO } from './sets.js';

export const NAME = 'iq';
export const FPS = 30;
export const SIZE = [1920, 1080];
export const CAPTION = { y: .86, size: 62 };
export let DUR = 590;
export const CUES = [];
// hooks for cut-down videos (iq_short): no title, a camera override right after the path is applied
export const OPT = { title: true, camHook: null };
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb'), THUMB2 = Q.get('thumb') === '2';
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
const inR = (t, a, b) => t >= a && t < b;
let T = i => 0, TE = i => 0, ENV = [];
const cast = {}, dyn = {};

const YOU = { hat: 'hair', hairColor: '#2a1a14', cloth: '#f0a020', clothDark: '#c07a10', collar: false, pocket: true, boots: '#f2f2f2' };
const ELL = { hat: 'long', hatBack: true, hairColor: '#d8682a', cloth: '#6ac0a0', clothDark: '#4a9078', boots: '#f2f2f2', collar: false };
const COAT = { cloth: '#f4f4f8', clothDark: '#c8ccd8', buttons: '#c8ccd8' };
export const LOOK = {
  you1: { ...YOU, height: .78 }, you4: { ...YOU, height: .96 }, you6: { ...YOU, height: 1.1 }, you9: { ...YOU, height: 1.28 },
  you12: { ...YOU, cloth: '#3a8ad8', clothDark: '#2a6ab0', height: 1.42 }, youA: { ...YOU, cloth: '#3a6a9a', clothDark: '#2a4a7a', collar: true, height: 1.72 },
  ellie6: { ...ELL, height: 1.1 }, ellie9: { ...ELL, height: 1.28 }, ellie12: { ...ELL, cloth: '#8a5ac8', clothDark: '#6a3aa0', height: 1.42 },
  ellieA: { ...ELL, cloth: '#8a5ac8', clothDark: '#6a3aa0', height: 1.68 },
  mom: { hat: 'long', hatBack: true, hairColor: '#4a2a1a', cloth: '#d85a7a', clothDark: '#a83a5a', height: 1.66 },
  dad: { hat: 'hair', hairColor: '#3a2a1a', cloth: '#4a7a5a', clothDark: '#2a5a3a', glasses: true, height: 1.76 },
  nurse: { hat: 'long', hatBack: true, hairColor: '#e8c070', cloth: '#6ac8d8', clothDark: '#3a98a8', height: 1.66 },
  doctor: { hat: 'hair', hairColor: '#8a8a8a', ...COAT, glasses: true, height: 1.78 },
  doc2: { hat: 'hair', hairColor: '#2a2a2a', ...COAT, height: 1.74 },
  sci: { hat: 'long', hatBack: true, hairColor: '#2a2a2a', ...COAT, glasses: true, height: 1.68 },
  suit1: { hat: 'hair', hairColor: '#1a1a1a', cloth: '#6a6e7a', clothDark: '#4a4e5a', height: 1.84 },
  suit2: { hat: 'hair', hairColor: '#5a4a3a', cloth: '#6a6e7a', clothDark: '#4a4e5a', glasses: true, height: 1.8 },
  teacher: { hat: 'hair', hairColor: '#8a8a8a', cloth: '#6a6a9a', clothDark: '#4a4a70', glasses: true, height: 1.78 },
  k1: { hat: 'hair', hairColor: '#4a3020', cloth: '#d85a5a', clothDark: '#a03a3a', glasses: true, height: 1.12 },
  k2: { hat: 'long', hatBack: true, hairColor: '#1a1a1a', cloth: '#5a9ad8', clothDark: '#3a6aa0', height: 1.1 },
  k3: { hat: 'hair', hairColor: '#e8d080', cloth: '#9a6ac8', clothDark: '#6a4a90', height: 1.12 },
  spouse: { hat: 'hair', hairColor: '#8a5a2a', cloth: '#c84a4a', clothDark: '#983a3a', height: 1.7 },
};

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 46, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 46, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
const at = (set) => (x, y, z) => [X[set] + x, y, z];
const h = at('hosp'), c = at('clin'), ho = at('house'), s = at('sch'), o = at('out'), i_ = at('inst'), l_ = at('low');
const BY = .98, BABY = [HB[1][0], BY, HB[1][1]], NEXT = [HB[2][0], BY - .04, HB[2][1]];
const babyCU = (b = BABY, d = .78, dx = .1, dy = .2, fov = 40) => [h(b[0] + dx, b[1] + dy + .06, b[2] + d * 1.18), h(b[0], b[1] + .05, b[2]), fov];
const NUR = [1.2, -.85], DOC = [-.45, -2.35], NUR2 = [.5, -2.35];
const ADULTS = { you: [-.05, -.55], ellie: [-1.35, -.6] };
function cameraPath() {
  const k = [
    // ---- the hook: the newborn among glowing formulas · you at seven, at night · the Institute · the machine · your face
    K(0, ...babyCU(BABY, .8, .15, .17, 42), { creep: .1 }),
    W_(T(11) - .05, ho(1.25, 1.25, 1.95), ho(2.65, .85, .45), 46),
    W_(T(24) - .05, o(-2.5, 1.9, -13), o(.2, 2.0, -28), 50),
    W_(T(34) - .05, i_(-.2, 1.45, 1.3), i_(-1.25, 1.0, -1.1), 48),
    K(T(50) + .4, i_(-.25, 1.12, 1.25), i_(-.55, 1.02, -.5), 40, { dur: 1.4 }),
    // ---- CHAPTER 1: the nursery
    W_(T(60) + .1, h(1.8, 2.0, 2.3), h(-.3, .9, -1.5), 54),
    K(T(63) + .3, ...babyCU(BABY, .8, .12, .16), { dur: 1.6 }),
    W_(T(71) - .05, h(-.68, 1.15, -1.1), h(-.3, 2.6, -2.4), 58),
    W_(T(75) - .05, ...babyCU(BABY, .74, .08, .15, 38)),
    K(T(81) + .9, h(-.95, 1.25, -.55), h(-.1, 1.55, -2.97), 50, { dur: 1.6 }),
    W_(T(92) - .05, h(1.85, 1.3, .75), h(2.3, .86, .05), 38),
    K(T(97) + .9, h(.2, 1.65, 2.1), h(.3, 1.0, -1.3), 56, { dur: 1.6 }),
    W_(T(104) - .05, ...babyCU(BABY, .78, .12, .16, 40)),
    W_(T(108) - .05, h(-1.9, 1.6, 1.9), h(1.3, 1.0, -.6), 54),
    K(T(120) + .5, h(.62, 1.18, -.7), h(.7, .98, -1.5), 42, { dur: 1.3 }),
    W_(T(123) - .05, h(1.85, 1.3, .75), h(2.3, .86, .05), 38),
    W_(T(132) - .05, h(-.3, 1.35, 1.3), h(1.0, 1.1, -.85), 42),
    W_(T(136) - .05, h(.82, 1.12, -.82), h(.7, .96, -1.5), 36),
    W_(T(148) - .05, ...babyCU(BABY, .74, .08, .14, 38)),
    K(T(164) + .5, h(-.64, 1.08, -.98), h(-.7, .98, -1.5), 34, { dur: 2.0 }),
    K(T(176), h(-.4, 1.28, -.45), h(-.7, 1.0, -1.5), 44, { dur: 2.2 }),
    W_(T(179) - .05, h(-.3, 1.7, 1.7), h(.4, 1.0, -1.2), 58),
    W_(T(191) - .05, h(-.4, 1.0, 1.5), h(.9, .7, -.8), 52),
    W_(T(203) - .05, h(.1, 1.55, -.45), h(0, 1.3, -2.5), 52),
    W_(T(218) - .05, h(-.1, 1.5, -.75), h(-.45, 1.42, -2.35), 46),
    W_(T(221) - .05, h(-.05, 1.65, -2.05), h(CHART[0], CHART[1], CHART[2]), 40),
    W_(T(228) - .05, h(2.7, 2.4, 2.5), h(-.3, .9, -1.5), 52, { creep: .08 }),
    K(T(237) + .3, ...babyCU(BABY, .8, .14, .17, 40), { dur: 2.0 }),
    // ---- CHAPTER 2: the house
    W_(T(240) + .2, ho(1.8, 1.7, 2.4), ho(-.6, .9, -1.2), 58),
    K(T(245) + .6, ho(-.3, 1.4, 1.2), ho(-2.2, .9, -1.3), 46, { dur: 1.8 }),
    W_(T(255) - .05, ho(-1.0, .8, .3), ho(.05, .7, -2.2), 52),
    W_(T(269) - .05, ho(.7, 1.4, 1.7), ho(-.45, .75, -.9), 50),
    K(T(279) + .5, ho(-.35, 1.32, .75), ho(-1.05, 1.12, -.55), 46, { dur: 1.4 }),
    W_(T(292) - .05, ho(-.2, .74, .42), ho(-.45, .58, -.85), 42),
    W_(T(303) - .05, ho(1.25, 1.5, 1.85), ho(-.3, .85, -.9), 54),
    W_(T(308) - .05, ho(-.55, 1.32, .6), ho(-1.05, 1.15, -.55), 46),
    W_(T(313) - .05, ho(1.0, 1.45, .4), ho(.5, 1.33, -1.2), 44),
    // the clinic: scans, tests, whispers
    W_(T(321) - .05, c(-.4, 1.55, 1.3), c(-1.6, .95, -.9), 50),
    W_(T(328) - .05, c(-1.25, 1.2, .3), c(-1.6, 1.0, -1.45), 44),
    W_(T(329) - .05, c(-.6, 1.35, .9), c(-.9, 1.25, -.5), 46),
    W_(T(330) - .05, c(-.6, 1.5, -.4), c(1.6, 1.25, 1.9), 50),
    K(T(345), c(.5, 1.45, .4), c(1.9, 1.35, 1.9), 44, { dur: 2.0 }),
    // back home, night, the crib
    W_(T(353) - .05, ho(-1.4, 1.2, -.3), ho(-2.65, .65, -1.55), 46),
    K(T(365) + .3, ho(-1.85, 1.0, -.75), ho(-2.65, .62, -1.55), 42, { dur: 1.4 }),
    W_(T(371) - .05, ho(.45, 1.1, .85), ho(-.4, .6, -.8), 48),
    W_(T(378) - .05, ho(.4, .8, .6), ho(-.35, .45, -.85), 46),
    W_(T(385) - .05, ho(-1.05, .9, .05), ho(-.2, .8, -2.2), 50),
    W_(T(392) - .05, ho(-.7, 1.4, 1.0), ho(-2.4, 1.05, -.1), 50),
    W_(T(399) - .05, ho(1.6, 1.2, 1.7), ho(2.6, .8, .4), 48),
    W_(T(409) - .05, ho(1.25, 1.4, -.55), ho(1.75, 1.2, -2.55), 54),
    W_(T(414) - .05, ho(.6, 1.2, 1.5), ho(2.1, .3, -.1), 50),
    W_(T(423) - .05, ho(1.0, 1.5, -.2), ho(1.75, 1.1, -2.55), 56),
    W_(T(432) - .05, ho(-2.8, 2.4, 2.4), ho(2.2, .6, 0), 58, { creep: .06 }),
    K(T(446), ho(1.65, 1.0, 1.0), ho(2.4, .8, .5), 42, { dur: 3.2, creep: .08 }),
    // ---- CHAPTER 3: school
    W_(T(456) + .2, s(1.4, 1.9, 3.2), s(-.2, .8, -.6), 60),
    W_(T(468) - .05, s(-.03, 1.22, .1), s(-.05, .75, -.12), 40),
    W_(T(492) - .05, s(.1, 1.0, -1.0), s(0, .68, .3), 40),
    W_(T(496) - .05, s(-.45, 1.05, -1.35), s(-.45, .66, .3), 46),
    W_(T(510) - .05, s(-.8, 1.0, -1.0), s(-.9, .68, .3), 40),
    W_(T(533) - .05, s(.1, 1.0, -1.0), s(0, .68, .3), 40),
    W_(T(540) - .05, s(-.8, 1.0, -1.0), s(-.9, .68, .3), 40),
    W_(T(544) - .05, s(-.45, 1.05, -1.35), s(-.45, .66, .3), 46),
    W_(T(562) - .05, s(-.8, 1.0, -1.0), s(-.9, .68, .3), 40),
    // the hill, the kite
    W_(T(576) - .05, o(1.6, 1.3, 5.8), o(0, 1.3, 0), 52),
    K(T(593) + 1.2, o(.6, 1.1, 4.6), o(1.8, 4.6, -3), 56, { dur: 2.0 }),
    W_(T(606) - .05, o(.25, 1.05, 3.7), o(0, .95, 1.5), 46),
    K(T(622) + .3, o(2.4, 1.8, 6.4), o(0, 1.6, 0), 56, { dur: 2.0 }),
    // home: your mom
    W_(T(630) - .05, ho(-.4, 1.25, 2.4), ho(.9, 1.0, 1.0), 46),
    K(T(651), ho(.35, 1.35, 2.25), ho(.9, 1.25, 1.0), 40, { dur: 2.2 }),
    // ---- CHAPTER 4: the notebook
    W_(T(654) + .2, ho(-.8, 1.6, 2.5), ho(1.3, .9, .9), 56),
    W_(T(668) - .05, ho(.35, 1.35, 2.25), ho(.9, 1.25, 1.0), 40),
    W_(T(671) - .05, ho(.2, 1.25, 2.6), ho(1.1, 1.0, 1.1), 42),
    W_(T(679) - .05, c(-.6, 1.5, .4), c(1.2, 1.2, -1.4), 50),
    W_(T(684) - .05, ho(2.72, 1.3, .78), ho(2.95, .77, .6), 40),
    W_(T(705) - .05, ho(1.3, 1.3, 2.0), ho(2.7, .8, .4), 50),
    W_(T(726) - .05, ho(1.9, 1.05, 1.35), ho(2.35, .95, .5), 42),
    W_(T(740) - .05, ho(2.72, 1.3, .78), ho(2.95, .77, .6), 40),
    W_(T(768) - .05, ho(1.95, 1.2, 1.4), ho(2.5, .85, .5), 44),
    W_(T(780) - .05, ho(.7, 1.15, 1.4), ho(-.2, .8, -.4), 46),
    K(T(806), ho(.15, .95, .95), ho(-.2, .85, -.4), 40, { dur: 3.0 }),
    W_(T(820) - .05, ho(1.3, 1.6, 2.1), ho(-.2, .8, -.4), 54, { creep: .05 }),
    // B first: the mailbox, the bin, mom on the sofa, his office
    W_(T(847) - .05, c(1.0, 1.2, 2.5), c(2.4, 1.0, 1.35), 44),
    W_(T(862) - .05, c(.4, 1.5, 1.4), c(2.0, 1.1, -.8), 50),
    W_(T(871) - .05, ho(-.95, 1.35, .45), ho(-2.5, .78, -.4), 54),
    W_(T(881) - .05, c(-.3, 1.4, 1.5), c(1.3, 1.0, -1.2), 50),
    W_(T(895) - .05, c(.3, 1.0, .9), c(1.1, .9, -.6), 44),
    W_(T(902) - .05, c(1.1, 1.5, -.15), c(1.4, 1.4, -1.85), 44),
    W_(T(905) - .05, c(1.15, 1.3, -.6), c(1.2, .81, -1.15), 40),
    W_(T(913) - .05, c(1.1, 1.5, -.15), c(1.4, 1.4, -1.85), 44),
    W_(T(917) - .05, c(.0, 1.45, 2.3), c(2.3, 1.1, .8), 50),
    W_(T(930) - .05, ho(-1.7, 1.5, -1.45), ho(-1.7, 1.45, -2.72), 46),
    // ---- CHAPTER 5: the Institute
    W_(T(943) + .1, ho(.6, 1.55, 1.0), ho(-2.8, 1.2, 1.95), 54),
    W_(T(955) - .05, o(2, 2.2, -17), o(0, 3, -31), 50),
    W_(T(961) - .05, ho(-1.6, 1.5, .4), ho(-2.85, 1.5, 1.75), 44),
    W_(T(977) - .05, ho(-.5, 1.45, 1.4), ho(-1.3, 1.4, .3), 44),
    W_(T(981) - .05, ho(.6, 1.55, 1.0), ho(-2.8, 1.2, 1.95), 54),
    W_(T(993) - .05, o(-3, 1.6, -16.5), o(0, 1.0, -22), 46),
    K(T(1000) + .4, o(6, 6, -6), o(0, 2, -34), 50, { dur: 2.4 }),
    W_(T(1011) - .05, i_(.6, 1.4, 1.8), i_(0, 1.4, -2.9), 56),
    W_(T(1022) - .05, i_(-2.4, 1.4, .9), i_(-2.6, 1.2, 2.97), 50),
    W_(T(1028) - .05, i_(-.1, 1.6, 1.9), i_(1.9, 1.0, .3), 52),
    W_(T(1033) - .05, i_(1.0, 1.2, 2.3), i_(1.5, 1.0, .95), 42),
    K(T(1042) + .5, i_(.4, 1.5, 2.2), i_(1.6, 1.1, .5), 50, { dur: 1.6 }),
    W_(T(1055) - .05, i_(1.25, 1.25, 1.05), i_(1.4, 1.05, .4), 40),
    W_(T(1064) - .05, i_(1.85, 1.25, 1.05), i_(1.95, 1.05, .4), 40),
    W_(T(1069) - .05, i_(2.35, 1.22, 1.0), i_(2.45, 1.0, .4), 40),
    W_(T(1081) - .05, i_(2.0, 1.6, .2), i_(3.46, 1.6, .2), 52),
    W_(T(1095) - .05, i_(-2.9, 1.35, 2.3), i_(-2.4, .85, 1.0), 46),
    W_(T(1119) - .05, i_(1.8, 1.4, 1.7), i_(-.8, 1.0, 1.0), 54),
    W_(T(1130) - .05, l_(0, 2.0, 4.1), l_(0, 1.0, -1.2), 58),
    W_(T(1146) - .05, l_(1.5, 1.45, 1.6), l_(.1, 1.05, -.8), 44),
    W_(T(1150) - .05, l_(-3, 2.6, 3.6), l_(0, 1.0, -1.2), 60),
    W_(T(1156) - .05, l_(.3, 1.1, 3.2), l_(0, 1.0, 1.2), 42),
    W_(T(1160) - .05, l_(1.6, 1.8, 1.4), l_(3.4, 1.9, -2.2), 54),
    W_(T(1185) - .05, i_(-1.3, 1.3, 2.3), i_(-2.3, 1.0, 1.1), 48),
    K(T(1201) + .3, i_(-1.0, 1.5, 2.6), i_(-2.1, 1.1, 1.1), 54, { dur: 1.4 }),
    W_(T(1223) - .05, i_(-1.55, 1.12, 2.65), i_(-2.0, 1.02, 1.3), 40),
    K(T(1231) + .2, i_(-1.75, 1.08, 2.15), i_(-2.0, 1.02, 1.3), 36, { dur: 2.4 }),
    // ---- CHAPTER 6: the machine
    W_(T(1241) + .1, i_(1.5, 1.6, 2.1), i_(0, 1.2, -2.5), 56),
    W_(T(1245) - .05, i_(.35, 1.12, 1.6), i_(.05, 1.02, -.3), 40),
    W_(T(1260) - .05, i_(-2.4, 1.4, .9), i_(-2.6, 1.2, 2.97), 50),
    W_(T(1270) - .05, i_(.35, 1.12, 1.6), i_(.05, 1.02, -.3), 40),
    W_(T(1296) - .05, i_(.3, 1.5, 1.5), i_(-1.3, .9, -1.2), 50),
    W_(T(1311) - .05, i_(-1.15, 1.55, -.2), i_(-1.5, 1.4, -1.3), 44),
    W_(T(1320) - .05, i_(.45, 1.35, 1.35), i_(-.85, 1.0, -.75), 46),
    W_(T(1329) - .05, i_(.3, 1.5, 1.5), i_(-1.3, .9, -1.2), 50),
    W_(T(1347) - .05, i_(-1.1, 1.4, .3), i_(-2.7, 1.1, 2.4), 50),
    W_(T(1368) - .05, i_(-2.0, 1.15, .7), i_(-2.45, 1.05, 2.2), 40),
    W_(T(1372) - .05, i_(.5, 1.3, 2.0), i_(-1.5, 1.0, .4), 52),
    W_(T(1390) - .05, i_(-1.65, 1.12, .25), i_(-2.0, 1.05, 1.4), 40),
    W_(T(1397) - .05, i_(.8, 1.6, 2.2), i_(-1.2, 1.0, -.6), 54, { creep: .05 }),
    W_(T(1451) - .05, i_(-.6, 1.12, 1.6), i_(-.9, 1.02, -.1), 40),
    W_(T(1457) - .05, i_(.5, 1.3, 2.0), i_(-1.5, 1.0, .4), 52),
    W_(T(1462) - .05, i_(-1.65, 1.12, .25), i_(-2.0, 1.05, 1.4), 40),
    W_(T(1479) - .05, l_(-2.5, 1.6, 3.1), l_(-4.4, 1.3, -1.0), 52),
    W_(T(1495) - .05, l_(-1.2, 1.4, 3.4), l_(-2.2, 1.0, 1.6), 46),
    W_(T(1499) - .05, l_(2.6, 2.6, 3.9), l_(-1, 1, -1), 60),
    W_(T(1506) - .05, i_(-.25, 1.12, 1.55), i_(-.55, 1.02, -.3), 40),
    W_(T(1513) - .05, i_(-1.3, 1.35, 2.5), i_(-2.2, 1.0, 1.3), 48),
    W_(T(1532) - .05, i_(-1.75, 1.1, 2.55), i_(-2.05, 1.02, 1.5), 40),
    W_(T(1540) - .05, i_(-.4, 1.35, .4), i_(-1.3, 1.0, -1.0), 46),
    K(T(1556), i_(-1.15, 1.2, -.05), i_(-1.5, 1.1, -1.0), 38, { dur: 3.2, creep: .05 }),
    // ---- CHAPTER 7: ordinary
    W_(T(1565) + .2, i_(.2, 1.4, 1.4), i_(-1.4, 1.0, -1.1), 50),
    W_(T(1575) - .05, i_(2.1, 1.6, .2), i_(3.46, 1.6, .2), 52),
    W_(T(1588) - .05, i_(-1.15, 1.2, -.05), i_(-1.5, 1.1, -1.0), 40),
    W_(T(1595) - .05, i_(-.1, 1.4, 1.9), i_(-.3, 1.0, -.8), 52),
    W_(T(1605) - .05, ho(.4, 1.45, 1.0), ho(-2.6, 1.1, 1.8), 52),
    W_(T(1617) - .05, ho(-1.2, 1.1, .65), ho(-1.75, 1.05, 1.75), 42),
    W_(T(1624) - .05, o(3.2, 1.2, 4.2), o(0, .8, 1.2), 50),
    W_(T(1637) - .05, s(.25, 1.25, .15), s(-.05, .75, -.12), 40),
    W_(T(1644) - .05, s(-.45, .95, -1.85), s(-.5, .7, .3), 52),
    W_(T(1652) - .05, ho(.95, 1.45, 2.9), ho(1.45, 1.0, 1.1), 48),
    // ---- back in the nursery, twenty years later
    W_(T(1667) - .05, h(1.7, 1.8, 2.5), h(-.6, 1.0, -1.2), 56),
    W_(T(1677) - .05, h(-.68, 1.15, -1.1), h(-.3, 2.6, -2.4), 58),
    W_(T(1681) - .05, ...babyCU(BABY, .74, .08, .15, 38)),
    W_(T(1690) - .05, h(-1.9, 1.6, 1.9), h(1.3, 1.0, -.6), 54),
    W_(T(1705) - .05, h(-.3, 1.35, 1.3), h(1.0, 1.1, -.85), 42),
    W_(T(1708) - .05, ...babyCU(BABY, .74, .08, .15, 38)),
    W_(T(1722) - .05, h(.82, 1.12, -.82), h(.7, .96, -1.5), 36),
    W_(T(1730) - .05, h(-.3, 1.7, 1.7), h(.2, 1.0, -1.0), 58),
    W_(T(1743) - .05, h(-.65, 1.6, 1.75), h(-.7, 1.35, -.55), 48),
    W_(T(1753) - .05, h(-1.05, 1.4, .95), h(-1.3, 1.2, -.6), 42),
    K(T(1789) + .4, h(2.4, 2.3, 2.9), h(-.4, .9, -1.3), 54, { dur: 3.0, creep: .05 }),
  ];
  for (let n = 1; n < k.length; n++) if (k[n].t <= k[n - 1].t) console.warn('camera keys out of order at', n, k[n].t);
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end; ENV = ctx.env;
  DUR = Math.ceil((ws[ws.length - 1].end + 2.4) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#0c1030');
  buildAll(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.arm = new Arm3D(scene, cast.you12);
  dyn.babies = HB.map(([, , col], n) => babyCard(col, n === 2 ? .36 : .46)); dyn.babies.forEach(b => scene.add(b));
  dyn.homeBaby = babyCard('#bcd8f0', .5); scene.add(dyn.homeBaby);
  dyn.forms = []; for (let n = 0; n < 12; n++) { const f = formulaCard(n, .55 + (n % 3) * .12); scene.add(f); dyn.forms.push(f); }
  dyn.rings = []; for (let n = 0; n < 5; n++) dyn.rings.push(glow(scene, [0, 0, 0], '#5ab0ff', .14, 0));
  dyn.redRing = glow(scene, [0, 0, 0], '#ff3a3a', .22, 0);
  dyn.flash = glow(scene, [0, 0, 0], '#ffffff', 1, 0);
  dyn.held = syringe('red'); scene.add(dyn.held); dyn.held2 = syringe('blue'); scene.add(dyn.held2);
  dyn.noteB = new THREE.Mesh(new THREE.BoxGeometry(.16, .22, .025), new THREE.MeshLambertMaterial({ color: '#2a6ab8' })); dyn.noteB.layers.set(1); scene.add(dyn.noteB);
  dyn.dust = new Smoke(scene, { color: '#c8d4ff', maxPoints: 300, H: ctx.H, additive: true });
  for (let n = 0; n < 3; n++) dyn.dust.wisps.push({ n: 60, size: .02, alpha: .5, seed: n, speed: .2, on: () => dyn.dustOn, fade: () => 1,
    path: (u, t, k) => { const c0 = dyn.dustC || [0, 0, 0]; return [c0[0] + Math.sin(k * 7.1 + n) * 3, c0[1] + ((u + t * .03 + k * .37) % 1) * 3, c0[2] + Math.cos(k * 3.3 + n) * 3]; } });
  dyn.cam = cameraPath();
  dyn.cam.kick(T(179) + .05, .6); dyn.cam.kick(T(1730) + .05, .6); dyn.cam.kick(T(1564) + .1, .5); dyn.cam.kick(T(191) + .5, .25);

  // ---- sound cues (mix.py)
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['born', 60], ['silent', 240], ['night', 399], ['school', 456], ['kite', 576], ['sick', 630], ['notebook', 654], ['choice', 820], ['hope', 917],
    ['inst', 943], ['amazing', 1028], ['dark', 1119], ['machine', 1241], ['choice2', 1397], ['goodbye', 1451], ['wipe', 1479], ['last', 1537], ['ordinary', 1565], ['happy', 1617], ['again', 1667], ['note', 1773]])
    cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  for (const i of [240, 456, 654, 943, 1241, 1565]) cue(T(i) + .1, 'chapter');
  cue(T(60) + .1, 'hum', { dur: T(240) - T(60) - .2, g: .5 }); cue(T(75), 'babycry', { dur: 2.4 }); cue(T(179), 'scream', { dur: 3.2 }); cue(T(191) + .8, 'glass');
  cue(T(92) + .3, 'ping', { g: .5 }); cue(T(123) + .3, 'ping', { g: .5 }); cue(T(132), 'sting', { g: .7 }); cue(T(221), 'sting', { g: .5 });
  cue(T(255), 'tv', { dur: T(269) - T(255), g: .5 }); cue(T(300), 'drone', { dur: 3 }); cue(T(308), 'thud', { g: .5 }); cue(T(321), 'beep'); cue(T(328), 'scan', { dur: 1.2 });
  cue(T(330), 'whisper', { dur: 4 }); cue(T(378) + .6, 'blocks'); cue(T(385), 'tv', { dur: 4, g: .4 }); cue(T(399), 'clock', { dur: T(456) - T(399) - .2, g: .5 });
  cue(T(468) + .2, 'scribble', { dur: 1.0 }); cue(T(477), 'erase', { dur: 2.6 }); cue(T(490), 'stamp'); cue(T(556), 'ding'); cue(T(576), 'wind', { dur: T(630) - T(576) });
  cue(T(684), 'scribble', { dur: 3 }); cue(T(698), 'sting', { g: .6 }); cue(T(726), 'clock', { dur: T(740) - T(726), g: .6 }); cue(T(732) + .6, 'ding'); cue(T(768), 'scribble', { dur: 2.5 });
  cue(T(844), 'tick'); cue(T(845), 'tick'); cue(T(846), 'tick'); cue(T(851) + .6, 'drop'); cue(T(862) + .3, 'thud', { g: .4 }); cue(T(913), 'sting', { g: .5 });
  cue(T(930) + .3, 'car'); cue(T(955), 'sting', { g: .5 }); cue(T(981) + .5, 'knock'); cue(T(990), 'knock', { g: .8 }); cue(T(993) + .3, 'car');
  cue(T(1022), 'lock'); cue(T(1055), 'charge', { dur: 1.6, g: .6 }); cue(T(1064), 'water', { dur: 2 }); cue(T(1081), 'crowd', { dur: 3 });
  cue(T(1130), 'hum', { dur: T(1185) - T(1130), g: .9 }); cue(T(1150) + .3, 'sting'); cue(T(1160), 'fans', { dur: T(1185) - T(1160) });
  cue(T(1201), 'calc', { dur: T(1231) - T(1201) }); cue(T(1231), 'boom', { g: .6 });
  for (let n = 0; n < 5; n++) cue(T(1296) + .5 + n * (T(1347) - T(1296) - 1) / 5, 'build', { g: .6 });
  cue(T(1347) + .4, 'knock'); cue(T(1347) + .8, 'knock', { g: .8 });
  cue(T(1437), 'tick'); cue(T(1438), 'tick'); cue(T(1439), 'tick'); cue(T(1491), 'wipe', { dur: 2.4 }); cue(T(1495), 'melt', { dur: 2.6 });
  cue(T(1537) + .4, 'charge', { dur: T(1564) - T(1537) - .4, g: .7 }); cue(T(1564), 'click'); cue(T(1564) + .05, 'flashboom');
  cue(T(1602), 'stamp'); cue(T(1603), 'stamp'); cue(T(1604), 'stamp'); cue(T(1624), 'bell'); cue(T(1644), 'laugh');
  cue(T(1667), 'hum', { dur: T(1773) - T(1667), g: .5 }); cue(T(1681), 'babycry', { dur: 2 }); cue(T(1705), 'sting', { g: .7 }); cue(T(1730), 'scream', { dur: 3.2 }); cue(T(1773), 'paper');
  cue(T(1815) + .3, 'click', { g: .6 });
}

// ---------------------------------------------------------------- helpers
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = y > -.05; }
function lie(toon, x, y, z, cam, tint) { toon.place(x, y, z, cam, tint, 1); toon.mesh.rotation.y = 0; toon.mesh.rotation.z = Math.PI / 2; toon.caster.rotation.copy(toon.mesh.rotation); toon.shadow.visible = false; }
function gaze(cam, x, z, tx_, tz) {
  const vx = tx_ - x, vz = tz - z, cx = cam.position.x - x, cz = cam.position.z - z, n = Math.hypot(vx, vz) || 1, m = Math.hypot(cx, cz) || 1;
  const dot = (vx * cx + vz * cz) / n / m, ry = Math.atan2(cx, cz), side = (vx * Math.cos(ry) - vz * Math.sin(ry)) / n;
  return { back: dot < -.3, look: Math.max(-1, Math.min(1, side * 1.3)) };
}
const bill = (m, cam) => { m.rotation.set(0, Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z), 0); };
const talking = (t, a, b) => t > a && t < b ? flap(ENV, t) : 0;
const age = t => t < T(240) ? 0 : t < T(269) ? .3 : t < T(399) ? 1 : t < T(456) ? 4 : t < T(576) ? 6 : t < T(1097) ? 9 : t < T(1652) ? 12 : 30;

// formulas orbit a point; k = how many are lit (0..1)
function forms(t, cx, cy, cz, k, r = .7, cam, op = 1) {
  dyn.forms.forEach((f, n) => { const a = n / dyn.forms.length * 6.283 + t * .25, on = n / dyn.forms.length < k;
    f.visible = on; if (!on) return; f.position.set(cx + Math.cos(a) * r * (1 + (n % 3) * .2), cy + Math.sin(t * .7 + n) * .12 + (n % 4) * .14 - .2, cz + Math.sin(a) * r * .6); bill(f, cam);
    f.material.opacity = op; });
}

// ---------------------------------------------------------------- PER FRAME
export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  if (OPT.camHook) OPT.camHook(t, cam, cp);
  if (THUMB2) { cam.position.set(...i_(-.9, 1.4, -.3)); cam.lookAt(...i_(-1.95, 1.2, 2.6)); cam.fov = 46; cam.updateProjectionMatrix(); cp.moving = 0; t = T(1011) + 1; }
  else if (THUMB) { cam.position.set(...h(-.45, 1.25, -.05)); cam.lookAt(...h(-1.0, 1.08, -1.5)); cam.fov = 44; cam.updateProjectionMatrix(); cp.moving = 0; t = Math.min(2.9, T(11) - .05); }
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  if (Q.has('scan')) { cam.updateProjectionMatrix(); const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const sh = new THREE.Box3(new THREE.Vector3(X.house + 1.75 - .9, 0, -2.8), new THREE.Vector3(X.house + 1.75 + .9, 2.35, -2.3));
    window.__vis = (where === 'house' && fr.intersectsBox(sh) ? 1 : 0) + (where === 'out' && P.out.snow.some(m => (m.updateWorldMatrix(true, false), fr.intersectsObject(m))) ? 2 : 0); }
  for (const [n, st] of Object.entries(SETS)) st.g.visible = st.L.visible = n === where;
  for (const c0 of Object.values(cast)) c0.hide();
  dyn.arm.hide(); dyn.babies.forEach(b => b.visible = false); dyn.homeBaby.visible = false; dyn.forms.forEach(f => f.visible = false);
  dyn.rings.forEach(r => r.material.opacity = 0); dyn.redRing.material.opacity = 0; dyn.flash.material.opacity = 0;
  dyn.held.visible = dyn.held2.visible = dyn.noteB.visible = false; P.hosp.red.visible = P.hosp.red2.visible = false;
  P.out.kite.visible = P.out.string.visible = false; P.house.flame.visible = false; dyn.dustOn = false;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  let look = { focus: 4, coc: 2.2, range: 1.4, sat: 1.12, lift: [.05, .05, .1], bloom: 1.1, vignette: .4, tint: [1, 1, 1] };
  const put = (name, x, y, z, p = {}, o2 = {}) => { const ch = cast[name]; ch.show(); stand(ch, x, y, z, cam, o2.tint || [1, 1, 1], o2.scale || 1, o2.pitch || 0);
    ch.draw({ lit: o2.lit ?? -1, shade: o2.shade, rim: o2.rim, ...p }); if (o2.key) ch.castFrom(o2.key); return ch; };
  const face = (name, set, lx, lz, ltx, ltz, p = {}, o2 = {}, y = 0) => { const x = X[set] + lx, z = lz, g = gaze(cam, x, z, X[set] + ltx, ltz); return put(name, x, y, z, { look: g.look, back: g.back, blink: bl(name.length * 3 + (p.seed || 1)), ...p }, o2); };
  const focusOn = (x, y, z, coc = 2.6, range = .8) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  let flash = 0;
  const A = (n, x, y, z) => [X[n] + x, y, z];

  // ================================================================ HOSP: the nursery (chapter 1, and twenty years later)
  if (where === 'hosp') {
    const end = t > T(1600), b0 = end ? T(1667) : 0, sh = end ? T(1667) - T(60) : 0;   // the end replays the opening
    const tt = end ? t - sh + (T(1690) - T(1667) - (T(108) - T(60))) * 0 : t;
    const ph = i => end ? T(i) : T(i);
    const p = P.hosp;
    p.mon.paint('m' + Math.floor(t * 10), t, 'baby');
    p.chart.paint(t > T(225) + .3 && !end ? 'fix' : '', t > T(225) + .3 && !end ? 'fix' : '');
    // babies
    HB.forEach(([bx, bz], n) => { const b = dyn.babies[n]; b.visible = true; b.position.set(...A('hosp', bx, n === 2 ? BY - .04 : BY, bz)); bill(b, cam);
      if (n === 1) return; b.set(Math.sin(t * .3 + n) > .6 ? 1 : 0, 'calm'); });
    const me = dyn.babies[1], small = dyn.babies[2];
    // the nurse's walk + the syringe: ch.1 (T108..) or the end (T1690..)
    const nIn = end ? T(1690) : T(108), nStop = end ? T(1705) : T(120);
    const nx = lerp(3.0, NUR[0], ramp(t, nIn, nStop)), nz = lerp(1.6, NUR[1], ramp(t, nIn, nStop));
    const scream = end ? T(1730) : T(179), dropT = T(191) + .2;
    if (!end) {
      // ---- chapter 1
      const open = t > T(63) + .2, cry = inR(t, T(75), T(81)) || inR(t, T(153), T(159)), scr = inR(t, T(179), T(191) + .8);
      const lk = inR(t, T(81), T(92)) ? .5 : inR(t, T(92), T(108)) ? .8 : inR(t, T(108), T(148)) ? .9 : inR(t, T(191), T(237)) ? .7 : 0;
      const mouth = t < T(63) ? 'calm' : scr ? 'scream' : cry ? 'cry' : inR(t, T(148), T(153)) ? (Math.sin(t * 14) > 0 ? 'cry' : 'calm') : inR(t, T(164), T(169)) ? 'cry' : t > T(237) ? 'smile' : 'calm';
      me.set(t < T(0) + .01 ? 0 : (t < T(11) ? (t > 1.2 ? 1 : 0) : open ? (bl(3) > .7 ? 0 : 1) : 0), mouth, lk, t > T(237) ? 1 : 0);
      if (t < T(11)) { forms(t, ...A('hosp', BABY[0], 1.1, BABY[2] - .3), ramp(t, .2, 3), .85, cam, .55); me.set(1, 'smile', 0, 0); }
      small.set(inR(t, T(136), T(148)) ? 1 : 0, 'calm');
      // nurse
      if (t > T(108) - .3 && t < T(203)) {
        const jump = inR(t, T(179), T(181) + .4) ? Math.max(0, Math.sin((t - T(179)) * 9)) * 30 : 0;
        const holding = t < dropT;
        const g = gaze(cam, nx, nz, NEXT[0], NEXT[2]);
        const nurse = put('nurse', ...A('hosp', nx, 0, nz), { expr: t > T(179) ? 'surprised' : 'neutral', look: t > T(179) ? -.6 : g.look, back: g.back && t < T(120), bob: -jump, blink: bl(7),
          armR: holding ? [70, 60] : t < T(191) + 1.5 ? [150, 20] : [12, 8], sweat: t > T(191) ? .6 : 0 });
        if (holding) { const hnd = nurse.hand(1, 0, -20); if (hnd) { dyn.held.visible = true; dyn.held.position.copy(hnd); dyn.held.rotation.set(0, 0, -.5); } }
        if (t > T(191) && t < T(203)) {                                         // the syringe falls and breaks
          const u = lin(t, T(191), T(191) + .55), p0 = A('hosp', NUR[0] - .15, 1.0, NUR[1] + .1);
          if (u < 1) { dyn.held.visible = true; dyn.held.position.set(p0[0] - u * .1, p0[1] - u * u * .92, p0[2] + u * .1); dyn.held.rotation.set(u * 3, 0, -.5 - u * 2); }
          else p.shards.forEach((sd, n) => { sd.visible = true; const a = n * .9, r = .05 + lin(t, T(191) + .55, T(191) + .8) * (.06 + n * .015); sd.position.set(p0[0] - .1 + Math.cos(a) * r, .01, p0[2] + .1 + Math.sin(a) * r); });
        }
        if (t > T(179)) { const rr = dyn.redRing; }
      }
      p.shards.forEach(sd => { if (t < T(191) + .55 || t > T(203) + 3) sd.visible = false; });
      // the doctor checks the new one
      if (t > T(203) - .3) {
        const nurse = put('nurse', ...A('hosp', NUR2[0], 0, NUR2[1]), { expr: t < T(218) ? 'worried' : 'surprised', look: -.6, back: false, blink: bl(7), armR: [70, 60] }); if (t < T(203)) nurse.hide();
        const hnd = nurse.hand(1, 0, -20); if (hnd && t > T(203)) { dyn.held2.visible = true; dyn.held2.position.copy(hnd); dyn.held2.rotation.set(0, 0, -.5); }
        const talk = talking(t, T(218), TE(224) + .1);
        put('doctor', ...A('hosp', DOC[0], 0, DOC[1]), { expr: t > T(221) ? 'surprised' : 'focused', look: t > T(218) && t < T(221) ? .1 : .5, back: false, blink: bl(9), mouth: talk, armR: t > T(221) ? [120, 40] : [12, 8] });
      }
      // patterns: rings on the blue labels; the red one
      if (inR(t, T(92), T(104)) || inR(t, T(123), T(132))) {
        const t0 = t < T(104) ? T(92) : T(123);
        p.used.forEach((sy, n) => { const r = dyn.rings[n]; r.position.copy(sy.position); r.position.y += .015; r.material.opacity = .8 * lin(t, t0 + .25 + n * .25, t0 + .45 + n * .25); r.scale.setScalar(.13); });
      }
      if (inR(t, T(132), T(148)) && dyn.held.visible) { dyn.redRing.position.copy(dyn.held.position); dyn.redRing.material.opacity = .7 + .2 * Math.sin(t * 8); dyn.redRing.scale.setScalar(.22); }
      if (inR(t, T(136), T(148))) { dyn.redRing.position.set(...A('hosp', NEXT[0], NEXT[1] + .08, NEXT[2] + .05)); dyn.redRing.material.opacity = .25 + .15 * Math.sin(t * 6); dyn.redRing.scale.setScalar(.6); }
      // focus
      if (inR(t, T(81), T(92))) focusOn(...A('hosp', ...BABY), 3.2, .3);
      else if (cam.position.distanceTo(V(...A('hosp', ...BABY))) < 1.2) focusOn(...A('hosp', ...BABY), 2.8, .3);
      else if (cam.position.distanceTo(V(...A('hosp', ...NEXT))) < 1.2) focusOn(...A('hosp', ...NEXT), 2.8, .3);
      else if (cam.position.y < .6) focusOn(...A('hosp', NUR[0] - .2, .05, NUR[1] + .1), 2.8, .3);
      else focusOn(...A('hosp', 0, 1, -1.5), 1.8, 2);
      if (t < T(11)) { look.tint = [.95, 1.0, 1.12]; look.bloom = 1.3; }
    } else {
      // ---- twenty years later: your daughter in bed 2, you and Ellie beside it
      const scr = inR(t, T(1730), T(1743) + .6), cry = inR(t, T(1681), T(1708));
      const lk = inR(t, T(1713), T(1717)) ? .4 : inR(t, T(1717), T(1743)) ? .9 : 0;
      me.set(t > T(1708) ? 1 : 0, scr ? 'scream' : cry ? 'cry' : 'calm', lk);
      small.set(0, 'calm');
      dyn.babies[1].paint;
      if (t > T(1690) - .3 && t < T(1743)) {
        const g = gaze(cam, nx, nz, NEXT[0], NEXT[2]), jump = inR(t, T(1730), T(1733)) ? Math.max(0, Math.sin((t - T(1730)) * 9)) * 30 : 0;
        const nurse = put('nurse', ...A('hosp', nx, 0, nz), { expr: t > T(1730) ? 'surprised' : 'neutral', look: t > T(1730) ? -.6 : g.look, back: g.back && t < T(1705), bob: -jump, blink: bl(7), armR: [70, 60] });
        const hnd = nurse.hand(1, 0, -20); if (hnd) { dyn.held.visible = true; dyn.held.position.copy(hnd); dyn.held.rotation.set(0, 0, -.5); }
        if (inR(t, T(1705), T(1708) + .5)) { dyn.redRing.position.copy(dyn.held.position); dyn.redRing.material.opacity = .8; dyn.redRing.scale.setScalar(.22); }
      }
      const [yx, yz] = ADULTS.you, [ex, ez] = ADULTS.ellie;
      face('youA', 'hosp', yx, yz, BABY[0], BABY[2], { expr: t > T(1730) ? 'surprised' : t > T(1708) ? 'worried' : 'smile', seed: 2 });
      const paperUp = t > T(1753) + .6;
      face('ellieA', 'hosp', ex, ez, BABY[0], BABY[2], { expr: t > T(1743) ? 'worried' : 'smile', seed: 5, armR: paperUp ? [80, 70] : [12, 8], propR: paperUp ? 'paper' : undefined });
      if (cam.position.distanceTo(V(...A('hosp', ...BABY))) < 1.2) focusOn(...A('hosp', ...BABY), 2.8, .3);
      else if (cam.position.distanceTo(V(...A('hosp', ...NEXT))) < 1.2) focusOn(...A('hosp', ...NEXT), 2.8, .3);
      else if (t > T(1743)) focusOn(...A('hosp', -.7, 1.3, -.6), 2.2, .8);
      else focusOn(...A('hosp', 0, 1, -1.5), 1.8, 2);
      look.tint = [1.02, 1.0, 1.02];
    }
    look.bloom = Math.max(look.bloom, 1.2);
  }
  // ================================================================ CLINIC
  else if (where === 'clin') {
    const p = P.clin; p.ring.material.color.setRGB(.4, 1.1 + .5 * Math.sin(t * 6), 1.6);
    p.note.visible = false; p.noteOpen.visible = false;
    if (t < T(353)) {           // scans, tests, whispers
      put('you1', ...A('clin', SCAN[0], .76, SCAN[1] + .45), { expr: 'neutral', look: .3, blink: bl(2) });
      face('doctor', 'clin', SCAN[0] + .9, SCAN[1] + .2, SCAN[0], SCAN[1], { expr: 'focused', armR: t > T(329) ? [70, 50] : [12, 8], propR: t > T(329) ? 'paper' : undefined });
      if (t > T(330) - .3) {
        const wt = talking(t, T(334) + .2, TE(352));
        face('doc2', 'clin', 1.6, 1.9, 2.2, 1.9, { expr: 'worried', mouth: wt, seed: 4 });
        face('suit1', 'clin', 2.25, 1.95, 1.6, 1.9, { expr: 'focused', seed: 6 });
        face('mom', 'clin', -.65, 2.15, 1.6, 1.9, { expr: 'worried' });
        face('dad', 'clin', -1.2, 2.15, 1.6, 1.9, { expr: 'worried' });
      }
      focusOn(...A('clin', t > T(330) ? 1.9 : SCAN[0], 1.2, t > T(330) ? 1.9 : SCAN[1]), 2.0, 1.2);
    } else if (t < T(881)) {    // the mailbox, the bin, the doctor says stress
      if (t < T(700)) {
        face('doctor', 'clin', DESK[0], DESK[1] - .45, .9, -.5, { expr: 'smile', mouth: talking(t, T(679), T(684)), lookY: 0 });
        face('mom', 'clin', .7, -.55, DESK[0], DESK[1], { expr: 'worried', sweat: .3 });
        face('you9', 'clin', .2, -.2, DESK[0], DESK[1], { expr: 'focused' });
        focusOn(...A('clin', 1.0, 1.2, -.8), 1.8, 1.5);
      } else {
        const toss = t > T(862);
        face('you9', 'clin', 2.0, 1.65, MAILB[0], MAILB[1], { expr: 'focused', armR: t < T(851) + .6 ? [70, 60] : [12, 8], propR: t < T(851) + .6 ? 'notebook' : undefined, back: false });
        if (t > T(862) - .3) { face('doctor', 'clin', DESK[0] + .55, DESK[1] + .4, DESK[0] + .95, DESK[1] + .1, { expr: 'smug', armR: toss && t < T(866) ? [60, 40] : [12, 8], propR: toss && t < T(864) ? 'notebook' : undefined, back: false }); cast.you9.hide(); }
        focusOn(...A('clin', t > T(862) ? 2.0 : 2.2, 1.0, t > T(862) ? -.8 : 1.4), 2.0, 1.0);
      }
    } else {                    // his office: page twelve; three months later
      if (t < T(917)) {
        const wk = ramp(t, T(881), T(890)), yx = lerp(0, 1.05, wk), yz = lerp(.9, -.55, wk), put_ = t > T(890) + .5;
        p.note.visible = put_ && t < T(905); p.noteOpen.visible = t > T(905);
        face('you9', 'clin', yx, yz, DESK[0], DESK[1], { expr: t > T(892) ? 'focused' : 'neutral', mouth: talking(t, T(892), TE(904) + .1), armR: !put_ ? [70, 60] : [12, 8], propR: !put_ ? 'notebook' : undefined, back: false });
        const laughing = inR(t, T(902) + .4, T(913));
        face('doctor', 'clin', DESK[0], DESK[1] - .5, yx, yz, { expr: t > T(913) ? 'surprised' : laughing ? 'laugh' : 'smug', lookY: inR(t, T(905), T(913)) ? -.6 : 0, back: false, sweat: t > T(913) ? .7 : 0, seed: 3 });
        focusOn(...A('clin', DESK[0], 1.2, DESK[1] - .3), 2.0, 1.2);
      } else {
        const wk = ramp(t, T(917), T(929)), mx = lerp(.2, 2.6, wk), mz = lerp(-.2, 1.25, wk);
        face('mom', 'clin', mx, mz, 3.2, 1.3, { expr: 'smile', back: false });
        face('you9', 'clin', mx - .55, mz + .3, 3.2, 1.3, { expr: 'grin', back: false });
        face('dad', 'clin', mx - .45, mz - .5, 3.2, 1.3, { expr: 'smile', back: false });
        focusOn(...A('clin', mx, 1.2, mz), 1.6, 2);
      }
    }
  }
  // ================================================================ HOUSE
  else if (where === 'house') {
    const p = P.house, night = inR(t, T(11), T(24)) || inR(t, T(351), T(371)) || inR(t, T(399), T(456)) || inR(t, T(684), T(780));
    p.win.material.map = t > T(930) && t < T(1000) ? p.views.cars : night ? p.views.night : p.views.day;
    p.ceil.intensity = night ? 1.5 : 5; p.hemi.intensity = night ? .5 : .8; if (night) look.bloom = .85; p.desk.intensity = night && (t < T(351) || t > T(399)) ? 3.2 : 0;
    p.lampHead.visible = true;
    const tvMode = inR(t, T(255), T(269)) ? 'lang' : inR(t, T(385), T(399)) ? 'news' : 'off';
    p.tv.paint(tvMode + Math.floor(t * .9), tvMode, t); p.tvL.intensity = tvMode === 'off' ? 0 : 2.5;
    // books: the shelf empties T399..T423, the stacks grow; then they stay read (piled) for the rest of the house scenes
    const readK = t < T(399) ? 0 : t < T(456) ? lin(t, T(399) + 1, T(423) + 1) : 1;
    const nb = p.books.length; p.books.forEach((b, n) => b.visible = t < T(399) || n / nb >= readK * .97);
    p.stacks.forEach((st, si) => st.forEach((b, n) => b.visible = (si * 9 + n) / 45 < readK || (t > T(684) && t < T(780))));
    p.notes.visible = inR(t, T(11), T(24)) || inR(t, T(684), T(780));
    if (p.notes.visible) { const md = t < T(24) ? 'cure' : t < T(705) ? 'tally' : t < T(732) ? 'cure' : 'cure', kk = t < T(24) ? 1 : t < T(705) ? lin(t, T(684), T(698)) : t < T(732) ? .3 + .5 * lin(t, T(705), T(732)) : 1; p.notes.paint(md + Math.round(kk * 30), md, kk); }
    p.blanket.visible = inR(t, T(871), T(881));
    p.cake.visible = inR(t, T(269), T(321)); p.flame.visible = p.cake.visible; p.chess.visible = t > T(1652);
    p.bowl.visible = inR(t, T(630), T(684));
    p.doorPivot.rotation.y = inR(t, T(943), T(993)) || inR(t, T(1605), T(1624)) ? -1.3 : 0; p.doorOut.visible = p.doorPivot.rotation.y !== 0;
    // blocks: a tower on the rug that falls at T378+.6
    const fall = lin(t, T(378) + .6, T(378) + 1.1);
    p.blocks.forEach((b, n) => { const bx = -.1 + (n % 2) * .02, by = .045 + n * .09;
      b.position.set(X.house + bx + fall * (n * .06) , Math.max(.045, by - fall * by), -.65 + fall * n * .03); b.rotation.z = fall * n * .4; b.visible = inR(t, T(371), T(399)); });
    if (inR(t, T(11), T(24))) {                // hook: you at seven, at night, the desk, glowing formulas
      face('you6', 'house', HDESK[0] - .7, HDESK[1], HDESK[0] + .4, HDESK[1], { expr: 'focused', lookY: -.3, back: false, armR: [60, 50], propR: 'pen' }, { rim: { color: '#ffc070', a: .5 } });
      forms(t, ...A('house', HDESK[0] - .3, 1.3, HDESK[1]), ramp(t, T(11), T(16)), .6, cam);
      focusOn(...A('house', HDESK[0] - .5, .9, HDESK[1]), 2.4, .8); look.tint = [.9, .92, 1.1];
    } else if (t < T(351)) {                   // chapter 2, day
      if (t < T(255)) {                          // three months: the baby in the crib, mom and dad talk
        dyn.homeBaby.visible = true; dyn.homeBaby.position.set(...A('house', CRIB[0], .62, CRIB[1])); bill(dyn.homeBaby, cam); dyn.homeBaby.set(1, 'calm', .7 * Math.sin(t * .8));
        const mt = talking(t, T(245), T(250)), dt = talking(t, T(250), T(255));
        face('mom', 'house', -1.75, -1.25, -1.2, -.8, { expr: 'smile', mouth: Math.sin(t * 9) > 0 ? .6 : 0 });
        face('dad', 'house', -1.15, -.75, -1.75, -1.25, { expr: 'smile', mouth: Math.sin(t * 7 + 1) > .3 ? .5 : 0, armR: [60, 40], propR: 'mug' });
        focusOn(...A('house', CRIB[0], .7, CRIB[1]), 2.4, .8);
      } else if (t < T(269)) {                   // six months: on the rug, the TV teaches languages
        dyn.homeBaby.visible = true; dyn.homeBaby.position.set(...A('house', .05, .24, -1.35)); bill(dyn.homeBaby, cam); dyn.homeBaby.set(1, Math.floor(t * 1.5) % 2 ? 'smile' : 'calm', .6);
        focusOn(...A('house', .05, .3, -1.35), 2.4, 1.2);
      } else if (t < T(321)) {                   // the first birthday: the book, the wolf
        const said = t > T(292), drop = t > T(308);
        face('you1', 'house', -.45, -.85, -1.05, -.55, { expr: said && t < T(300) ? 'smug' : said ? 'neutral' : 'smile', mouth: talking(t, T(292), TE(301)), seed: 2, back: false });
        face('mom', 'house', -1.05, -.55, -.45, -.85, { expr: said ? 'surprised' : 'smile', mouth: talking(t, T(283) + .3, TE(291)), armR: !drop ? [70, 60] : [12, 8], propR: !drop ? 'book' : undefined, back: false, sweat: said ? .5 : 0 });
        face('dad', 'house', .5, -1.2, -.45, -.85, { expr: said ? 'surprised' : 'smile', armR: [60, 40], propR: 'mug', back: false, sweat: t > T(313) ? .5 : 0 });
        focusOn(...A('house', -.6, .8, -.8), 2.0, 1.2);
      } else {                                   // (between: the doctors are in the clinic)
        focusOn(...A('house', 0, 1, 0), 1.6, 2);
      }
    } else if (t < T(371)) {                   // night: the crib, a decision
      put('you1', ...A('house', CRIB[0], .36, CRIB[1] + .2), { expr: t > T(365) ? 'focused' : 'worried', look: .3, blink: bl(2), back: false }, { tint: [.8, .85, 1.1] });
      focusOn(...A('house', CRIB[0], .7, CRIB[1]), 2.6, .5); look.tint = [.78, .86, 1.18]; look.lift = [.04, .05, .12];
    } else if (t < T(399)) {                   // learning to be normal: babble, blocks, the news; your parents relax
      face('you1', 'house', -.45, -.85, -.2, -2.4, { expr: inR(t, T(385), T(392)) ? 'neutral' : 'grin', mouth: inR(t, T(371), T(378)) ? (Math.sin(t * 10) > 0 ? .7 : 0) : 0, lookY: inR(t, T(378), T(385)) ? -.4 : 0, seed: 2 });
      if (t > T(392) - .3) { face('mom', 'house', -2.35, -.55, -.45, -.85, { expr: 'smile' }); face('dad', 'house', -2.2, .45, -.45, -.85, { expr: 'smile', armR: [60, 40], propR: 'mug' }); }
      focusOn(...A('house', -.45, .5, -.85), 2.2, 1.0);
    } else if (t < T(456)) {                   // reading at night
      face('you4', 'house', HDESK[0] - .7, HDESK[1], HDESK[0] + .4, HDESK[1], { expr: t > T(432) ? 'worried' : 'focused', lookY: -.3, back: false, armR: [60, 60], propR: inR(t, T(409), T(432)) ? 'book' : undefined }, { rim: { color: '#ffc070', a: .55 } });
      if (cam.position.distanceTo(V(...A('house', SHELF[0], 1.2, SHELF[1]))) < 2.4) focusOn(...A('house', SHELF[0], 1.2, SHELF[1]), 2.4, .6);
      else focusOn(...A('house', HDESK[0] - .7, .8, HDESK[1]), 2.4, .8);
      look.tint = [.88, .88, 1.06]; look.vignette = .6;
    } else if (t < T(684)) {                   // your mom, tired (ch.3 end, ch.4 start)
      const shake = inR(t, T(671), T(679)) ? Math.sin(t * 40) * 3 : 0;
      face('mom', 'house', .9, 1.0, TABLE[0], TABLE[1], { expr: inR(t, T(668), T(671)) ? 'worried' : 'neutral', lid: .55, tilt: shake, armR: inR(t, T(671), T(679)) ? [80, 60] : [12, 8], back: false, seed: 4 });
      face('you9', 'house', TABLE[0] + .75, TABLE[1] + .15, .9, 1.0, { expr: t > T(646) ? 'worried' : 'neutral', back: false });
      focusOn(...A('house', .9, 1.2, 1.0), 2.0, 1.0);
    } else if (t < T(780)) {                   // counting, the library nights, the cure
      const found = t > T(732) + .5;
      face('you9', 'house', HDESK[0] - .7, HDESK[1], HDESK[0] + .4, HDESK[1], { expr: found ? 'surprised' : inR(t, T(726), T(732)) ? 'worried' : 'focused', lid: inR(t, T(726), T(732)) ? .5 : undefined, lookY: -.3, back: false, armR: [60, 50], propR: 'pen' }, { rim: { color: '#ffc070', a: .55 } });
      if (found && t < T(768)) { dyn.flash.position.set(...A('house', HDESK[0] - .05, .85, HDESK[1] + .1)); dyn.flash.material.opacity = .35 * (1 - lin(t, T(732) + .5, T(740))); dyn.flash.scale.setScalar(.8); }
      if (cam.position.y > 1.2 && cam.position.distanceTo(V(...A('house', HDESK[0], .77, HDESK[1]))) < 1) focusOn(...A('house', HDESK[0] - .05, .77, HDESK[1] + .1), 3, .2);
      else focusOn(...A('house', HDESK[0] - .7, .9, HDESK[1]), 2.4, .8);
      look.tint = [.88, .88, 1.06]; look.vignette = .55;
    } else if (t < T(943)) {                   // the choice; mom on the sofa; the cars outside
      if (t < T(847)) face('you9', 'house', -.2, -.4, .5, 2, { expr: t > T(820) ? 'focused' : 'worried', armR: [70, 60], propR: 'notebook', back: false, sweat: inR(t, T(800), T(820)) ? .6 : 0 });
      if (inR(t, T(871), T(881))) { const m = cast.mom; m.show(); lie(m, ...A('house', SOFA[0] + .12, .74, SOFA[1] - .8), cam, [1, 1, 1]); m.mesh.rotation.set(0, Math.PI / 2, Math.PI / 2); m.caster.rotation.copy(m.mesh.rotation); m.draw({ expr: 'worried', lid: .6, look: .3, blink: bl(4), lit: -1 });
        face('you9', 'house', SOFA[0] + 1.1, SOFA[1] - .7, SOFA[0], SOFA[1], { expr: 'worried', back: false }); }
      focusOn(...A('house', t > T(930) ? HWIN[0] : -.2, 1.0, t > T(930) ? HWIN[2] : -.4), 2.2, 1.0);
    } else if (t < T(1000)) {                  // the men in grey suits at the open door
      const said = t > T(977);
      face('suit1', 'house', -2.9, 1.75, -1.6, 1.0, { expr: 'smile', mouth: talking(t, T(955), T(977)), back: false });
      face('suit2', 'house', -2.75, 2.35, -1.6, 1.0, { expr: 'smile', back: false, armR: [60, 40], propR: 'paper' });
      face('dad', 'house', -1.3, .3, -2.9, 1.75, { expr: said ? 'angry' : 'focused', mouth: talking(t, T(977), TE(980)), back: false });
      face('mom', 'house', -.85, -.15, -2.9, 1.75, { expr: 'worried', back: false });
      face('you9', 'house', -.35, -.5, -2.9, 1.75, { expr: 'worried', back: false });
      focusOn(...A('house', -2.5, 1.3, 1.6), 2.0, 1.0);
    } else if (t < T(1652)) {                  // home again: the door, mom hugs you
      face('mom', 'house', -1.75, 1.75, -2.5, 1.9, { expr: 'smile', back: false, armL: [100, 30], armR: [100, 30] });
      face('you12', 'house', -2.45, 1.95, -1.75, 1.75, { expr: t > T(1622) ? 'laugh' : 'smile', back: false });
      focusOn(...A('house', -2.1, 1.1, 1.85), 2.0, 1.0);
    } else {                                   // grown up: a normal life, chess with someone terrible at it
      face('youA', 'house', TABLE[0] + .8, TABLE[1] + .05, TABLE[0], TABLE[1], { expr: 'laugh', back: false });
      face('spouse', 'house', TABLE[0] - .8, TABLE[1] + .05, TABLE[0], TABLE[1], { expr: t > T(1662) ? 'worried' : 'focused', lookY: -.4, back: false, sweat: t > T(1662) ? .5 : 0 });
      focusOn(...A('house', TABLE[0], 1.0, TABLE[1]), 1.8, 1.4);
    }
  }
  // ================================================================ SCHOOL
  else if (where === 'sch') {
    const p = P.sch, late = t > T(1600);
    const yk = late ? 'you12' : 'you6', ek = late ? 'ellie12' : 'ellie6';
    for (const [n, pp] of Object.entries(p.papers)) { const md = n === 'you' ? (late ? 'F' : t < T(477) ? 'full' : t < T(490) ? 'erase' : 'C') : (late ? 'F' : 'full'), kk = lin(t, T(477) + .2, T(488)); pp.paint(md + Math.round(kk * 20), md, kk); }
    const [yx, yz] = SEAT.you, [ex, ez] = SEAT.ellie;
    face(yk, 'sch', yx, yz, yx, -2.5, { expr: late ? 'laugh' : inR(t, T(533), T(540)) ? 'surprised' : inR(t, T(556), T(562)) ? 'smug' : t > T(562) ? 'smile' : 'neutral', lookY: inR(t, T(468), T(496)) ? -.5 : 0,
      sweat: inR(t, T(533), T(544)) ? .7 : 0, mouth: talking(t, T(556), T(562)), back: false, seed: 2, armR: t < T(496) && t > T(468) ? [50, 70] : [12, 8], propR: t < T(496) && t > T(468) ? 'pen' : undefined }, {}, -.12);
    const lean = inR(t, T(496), T(510)) ? 10 : 0, fallK = late ? ramp(t, T(1646), T(1649)) : 0;
    const eg = gaze(cam, X.sch + ex, ez, X.sch + yx, yz);
    const el = put(ek, ...A('sch', ex, -.12, ez), { expr: late ? 'laugh' : t > T(496) ? (inR(t, T(540), T(562)) ? 'smile' : t > T(562) ? 'grin' : 'smug') : 'focused', look: t > T(496) || late ? eg.look : 0, lookY: t < T(496) && !late ? -.5 : 0, lean: lean - fallK * 20,
      mouth: talking(t, T(504), TE(509)) || talking(t, T(543), TE(555)) || talking(t, T(562), TE(575)), blink: bl(5), back: false });
    if (late) { el.mesh.rotation.z = fallK * .9; el.mesh.position.x -= fallK * .35; el.mesh.position.y = -.12 - fallK * .15; p.ellieChair.rotation.z = fallK * 1.2; p.ellieChair.position.x = X.sch + ex - fallK * .3; }
    else { p.ellieChair.rotation.z = 0; p.ellieChair.position.x = X.sch + ex; }
    for (const n of ['k1', 'k2', 'k3']) { const [kx, kz] = SEAT[n]; const kc = put(n, ...A('sch', kx, -.12, kz), { expr: late && t > T(1646) ? 'laugh' : 'focused', lookY: -.4, look: 0, blink: bl(n.length + 11), back: gaze(cam, X.sch + kx, kz, X.sch + kx, -2.5).back }); }
    { const g = gaze(cam, X.sch + STEA[0], STEA[1], X.sch, 0); put('teacher', ...A('sch', STEA[0], 0, STEA[1]), { expr: 'neutral', look: g.look, back: g.back, blink: bl(20), armR: [150, 30] }); }
    if (cam.position.y > 1.15 && cam.position.distanceTo(V(...A('sch', yx, .75, yz - .42))) < .7) focusOn(...A('sch', yx - .05, .75, yz - .42), 3, .15);
    else focusOn(...A('sch', (yx + ex) / 2, .85, yz), 2.0, 1.2);
  }
  // ================================================================ OUT
  else if (where === 'out') {
    const p = P.out, kiteT = inR(t, T(576), T(630)), road = inR(t, T(24), T(34)) || inR(t, T(955), T(1011)), bike = t > T(1600);
    p.inst.visible = true;
    p.cars.forEach((car, n) => { car.visible = road; let x = -1.6 + n * 3.2, z = ROADZ + .9;
      if (inR(t, T(993), T(1000) + 1)) { x = -6 + n * 2.6 + (t - T(993)) * 2.2; }
      car.position.set(X.out + x, 0, z); car.rotation.y = 0; });
    p.bike.visible = bike;
    if (inR(t, T(24), T(34))) { face('suit1', 'out', -.6, ROADZ + 2.2, -2.5, -13, { expr: 'smug', back: false }); face('suit2', 'out', 1.0, ROADZ + 2.3, -2.5, -13, { expr: 'neutral', back: false }); focusOn(...A('out', 0, 1.6, ROADZ + 2), 1.6, 3); }
    else if (inR(t, T(955), T(1011))) { focusOn(...A('out', 0, 3, INSTB[1]), 1.2, 30); }
    else if (kiteT) {
      const kpos = A('out', 1.8 + Math.sin(t * .7) * .5, 4.4 + Math.sin(t * 1.1) * .3 + ramp(t, T(593), T(600)) * 1.2, -3 + Math.cos(t * .5) * .3);
      p.kite.visible = true; p.kite.position.set(...kpos); bill(p.kite, cam); p.kite.rotation.z = Math.sin(t * 1.3) * .2;
      const ec = face('ellie9', 'out', .45, 1.4, 2, -3, { expr: inR(t, T(606), T(630)) ? 'laugh' : 'grin', armR: [140, 20], back: false, seed: 3 });
      face('you9', 'out', -.45, 1.5, .45, 1.4, { expr: inR(t, T(606), T(630)) ? (t > T(616) ? 'laugh' : 'smile') : 'smile', back: false });
      const hnd = ec.hand(1); if (hnd) { p.string.visible = true; p.string.geometry.setFromPoints([hnd, new THREE.Vector3(kpos[0], kpos[1] - .4, kpos[2])]); }
      focusOn(...A('out', 0, 1.0, 1.45), 1.6, 3);
      look.tint = [1.06, 1.0, .94]; look.sat = 1.2;
    } else if (bike) {
      const wob = Math.sin(t * 3) * .12, bx = lerp(-2.0, 1.4, lin(t, T(1624), T(1637)));
      p.bike.position.set(X.out + bx, 0, 1.2); p.bike.rotation.set(0, 0, wob * .4);
      const yc = put('you12', X.out + bx - .05, .32, 1.25, { expr: 'worried', look: .5, lean: wob * 60, blink: bl(2), back: false, armR: [70, 70], armL: [70, 70] });
      face('ellie12', 'out', bx - 1.0, 1.6, bx, 1.2, { expr: 'laugh', back: false });
      focusOn(...A('out', bx, .9, 1.2), 1.6, 3); look.tint = [1.06, 1.0, .94];
    }
  }
  // ================================================================ INST
  else if (where === 'inst') {
    const p = P.inst, night = inR(t, T(1119), T(1130)) || inR(t, T(1185), T(1499)) && !inR(t, T(1270), T(1296)) || inR(t, T(1513), T(1565));
    p.win.material.map = night ? p.views.night : p.views.day; p.key.intensity = night ? 1.8 : 6; p.hemi.intensity = night ? .35 : 1.0; p.lamp.intensity = night ? 3 : 0;
    p.wtv.paint((t > T(1565) ? 'calm' : t > T(1081) ? 'you' : 'off') + Math.floor(t), t > T(1565) ? 'calm' : t > T(1081) ? 'you' : 'off', t);
    // the machine: whole in the hook; built T1296..T1347 in chapter 6; there after
    const mk = t < T(50) + 4 ? 1 : t < T(1296) ? 0 : lin(t, T(1296) + .3, T(1347) - .5);
    p.mParts.forEach((q, n) => q.visible = n / p.mParts.length < mk * 1.001 - .001 || mk >= 1);
    p.mach.visible = mk > 0;
    p.button.material.color.setRGB(1.8 + .6 * Math.sin(t * 5), .15, .1);
    p.batGlow.material.color.setRGB(.3, 1.6 + .4 * Math.sin(t * 4), 2.0);
    p.letters.forEach((l, n) => l.visible = t > T(1095) + n * .4);
    const kid = t < T(1097) && t > T(100) ? 'you9' : 'you12';
    if (t < T(60)) {                            // hook: the finished machine, your face
      face('you12', 'inst', -.55, -.5, MACH[0], MACH[1], { expr: t > T(50) ? 'worried' : 'focused', back: false, armR: t < T(50) ? [80, 40] : [12, 8] });
      focusOn(...A('inst', t > T(50) ? -.55 : MACH[0], 1.0, t > T(50) ? -.5 : MACH[1]), 2.4, .8);
      look.tint = [.92, .95, 1.1];
    } else if (t < T(1119)) {                    // chapter 5: the room, the lab, the news, the letters
      if (THUMB2) face(kid, 'inst', -1.75, 2.25, -.9, -.3, { expr: 'worried', back: false });
      else if (t < T(1028)) face(kid, 'inst', .1, -1.9, 0, -3, { expr: 'worried', back: true });
      else if (t < T(1095)) {
        face(kid, 'inst', 1.5, .95, BENCH[0], BENCH[1], { expr: t > T(1033) ? 'grin' : 'smile', armR: [60, 50], back: false });
        face('sci', 'inst', .5, -.3, BENCH[0], BENCH[1], { expr: 'smile' }); face('doc2', 'inst', 2.9, -.6, BENCH[0], BENCH[1], { expr: 'proud' });
        if (inR(t, T(1042), T(1055))) forms(t, ...A('inst', 1.5, 1.4, .95), ramp(t, T(1042), T(1050)), .8, cam);
      } else face('you12', 'inst', IDESK[0] + .55, IDESK[1] + .5, IDESK[0], IDESK[1], { expr: 'smile', lookY: -.4, back: false, armR: [70, 60], propR: 'paper' });
      focusOn(...A('inst', 1.4, 1.0, .6), 1.8, 1.6);
    } else if (t < T(1130)) {                    // one night, a walk
      const wk = lin(t, T(1119), T(1130)); face('you12', 'inst', lerp(.5, -2.2, wk), lerp(-.3, 2.2, wk), -3, 3, { expr: 'neutral', back: false });
      focusOn(...A('inst', -.8, 1.0, 1.0), 1.8, 2);
    } else if (t < T(1241)) {                    // calculating
      face('you12', 'inst', -2.05, 1.3, IDESK[0], IDESK[1], { expr: t > T(1223) ? 'worried' : 'focused', back: false, sweat: t > T(1231) ? .7 : 0 }, { rim: { color: '#7ad8ff', a: .5 } });
      if (t > T(1201)) forms(t * (t > T(1216) ? 2.4 : 1), ...A('inst', -2.05, 1.25, 1.3), ramp(t, T(1201), T(1216)), .75, cam);
      focusOn(...A('inst', -2.0, 1.0, 1.3), 2.4, .8); look.tint = [.88, .92, 1.12];
    } else if (t < T(1347)) {                    // chapter 6: alone with what you know; building
      const building = t > T(1296);
      face('you12', 'inst', building ? -.8 : .05, building ? -.7 : -.3, building ? MACH[0] : 0, building ? MACH[1] : -3, { expr: building ? 'focused' : 'worried', back: false, armR: building ? [70, 40] : [12, 8], propR: building ? 'trowel' : undefined });
      if (inR(t, T(1329), T(1343))) forms(t, ...A('inst', -.8, 1.3, -.7), 1 - lin(t, T(1329), T(1342)), .7, cam);
      focusOn(...A('inst', building ? -1.2 : .05, 1.0, building ? -.9 : -.3), 2.2, 1.0); look.tint = [.9, .92, 1.1];
    } else if (t < T(1479)) {                    // Ellie; the question; the truth
      const enter = ramp(t, T(1359) - .6, T(1361)), ex = lerp(-2.6, -2.0, enter), ez = lerp(2.6, 1.4, enter);
      face('ellie12', 'inst', ex, ez, -.9, -.3, { expr: t > T(1390) ? (inR(t, T(1460), T(1479)) ? 'laugh' : 'worried') : t > T(1368) ? 'smug' : 'smile', mouth: talking(t, T(1390), TE(1393)), back: false, seed: 5,
        tears: inR(t, T(1472), T(1479)) ? 1 : 0 });
      if (t < T(1359) - .6) cast.ellie12.hide();
      face('you12', 'inst', -.9, -.3, ex, ez, { expr: t > T(1457) ? 'smile' : 'worried', mouth: talking(t, T(1457), TE(1471)), back: false });
      focusOn(...A('inst', -1.4, 1.0, .5), 2.0, 1.4);
    } else {                                     // the note, the button, the click
      const sit = t > T(1537);
      if (t < T(1537)) {
        face('you12', 'inst', -2.0, 1.55, -2.6, 2.0, { expr: t > T(1532) ? 'focused' : 'smile', mouth: talking(t, T(1532), TE(1539)), back: false, armR: [70, 60], propR: t < T(1530) ? 'paper' : undefined });
        face('ellie12', 'inst', -2.6, 2.0, -2.0, 1.55, { expr: 'worried', back: false, armR: t > T(1530) ? [70, 60] : [12, 8], propR: t > T(1530) ? 'paper' : undefined });
        focusOn(...A('inst', -2.2, 1.0, 1.7), 2.0, 1.0);
      } else {
        const y = cast.you12; const pressK = ramp(t, T(1548), T(1564));
        const gone = t > T(1564);
        const pp = { expr: gone ? (t > T(1622) ? 'smile' : 'neutral') : t > T(1548) ? 'focused' : 'worried', lid: gone && t < T(1588) ? .6 : undefined, look: .3, back: false, blink: t > T(1558) && t < T(1564) + .3 ? 1 : bl(2), noArmR: !gone };
        put('you12', ...A('inst', MACH[0], .02, MACH[1] + .05), pp);
        if (!gone) { const btn = new THREE.Vector3(X.inst + MACH[0] + .95, .9, MACH[1] + .25), hand = btn.clone(); hand.y += .05 * (1 - pressK); dyn.arm.set(1, hand); }
        if (t < T(1564)) forms(t, ...A('inst', MACH[0], 1.3, MACH[1]), 1 - lin(t, T(1548), T(1563)), .55, cam);
        if (t > T(1595)) face('doc2', 'inst', .75, -1.1, MACH[0], MACH[1], { expr: 'neutral', back: false, armR: [70, 60], propR: 'paper' });
        p.ringGlow.material.color.setRGB(.4 + 2 * Math.max(0, 1 - Math.abs(t - T(1564)) * 2), 1.4, 2.0);
        flash = Math.max(flash, Math.max(0, 1 - Math.abs(t - T(1564) - .1) * 1.6));
        focusOn(...A('inst', MACH[0], 1.1, MACH[1]), 2.4, .6);
        if (t > T(1564)) { look.sat = lerp(.55, 1.0, lin(t, T(1564), T(1595))); }
      }
      look.tint = t > T(1564) ? [1.0, 1.0, 1.0] : [.88, .92, 1.1];
    }
  }
  // ================================================================ LOW
  else if (where === 'low') {
    const p = P.low;
    p.fans.forEach((f, n) => f.rotation.y = t * (6 + n * 2));
    p.rlights.forEach((l, n) => l.material.color.setRGB(Math.sin(t * 4 + n) > 0 ? 2.4 : .4, .15, .1));
    p.red.intensity = 3 + 1.5 * Math.max(0, Math.sin(t * 3));
    const wipe = lin(t, T(1491), T(1495)), melt = lin(t, T(1495), T(1499)), dead = t > T(1499);
    p.leds.forEach((l, n) => { const off = n / p.leds.length < wipe; l.material.color.setRGB(off ? (dead ? .1 : 1.8) : .3, off ? .1 : 1.6, off ? .08 : .5); });
    p.protos.forEach((m, n) => { m.scale.y = 1 - melt * .85; m.position.y = 1.08 - melt * .1; m.material.emissive.setRGB(melt * 1.2, melt * .45, 0); });
    p.melt.material.opacity = melt * (dead ? .3 : .9); p.meltL.intensity = melt * 4;
    p.hatch.visible = !dead; p.hatchG.material.opacity = dead ? 0 : .6; p.hatchL.intensity = dead ? 0 : 2.5;
    dyn.dustOn = true; dyn.dustC = A('low', 0, 0, 1);
    if (t < T(1479)) {
      const wk = lin(t, T(1130), T(1150)); face('you12', 'low', 0, lerp(2.2, 1.2, wk), 0, -1.2, { expr: t > T(1156) ? 'surprised' : 'worried', back: t < T(1156), sweat: t > T(1160) ? .6 : 0 }, { rim: { color: '#5ad8ff', a: .6 } });
      focusOn(...A('low', 0, 1.1, t > T(1156) ? 1.2 : -1.2), 2.0, 1.5);
    } else {
      const atServ = t < T(1495);
      face('you12', 'low', atServ ? -3.4 : -2.0, atServ ? -.6 + wipe * 2 : 2.4, atServ ? SERV : PROTO[0], atServ ? 0 : PROTO[1], { expr: 'focused', back: false }, { rim: { color: '#ff7a4a', a: .5 } });
      focusOn(...A('low', atServ ? -3.6 : -2.1, 1.1, atServ ? 0 : 1.9), 1.8, 1.6);
    }
    look.tint = [1.0, .9, .95]; look.vignette = .6; look.lift = [.05, .04, .08];
  }

  dyn.dust.update(t);
  if (flash > 0) look.flash = .55 * flash;
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
const CHAP = [[240, 'CHAPTER 2 · THE SILENT YEARS'], [456, 'CHAPTER 3 · THE ONLY ONE WHO KNEW'], [654, 'CHAPTER 4 · THE NOTEBOOK'], [943, 'CHAPTER 5 · THE INSTITUTE'], [1241, 'CHAPTER 6 · THE MACHINE'], [1565, 'CHAPTER 7 · ORDINARY']];
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
  const txt = (text, x, y, size, col = '#ffffff', a = 1, align = 'center') => { g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); g.restore(); };
  const stamp = (text, a0, a1, { y = .16, size = 64, col = '#ffd23a', x = .5 } = {}) => {
    if (t < a0 || t > a1) return; const a = Math.min(1, (t - a0) * 6, (a1 - t) * 5), sc = 1 + .2 * Math.max(0, 1 - (t - a0) * 6);
    g.save(); g.translate(Wd * x, H * y); g.scale(sc, sc); txt(text, 0, 0, size, col, a); g.restore();
  };
  // the title
  if (OPT.title && t < T(10) + .4) { const a = Math.min(1, t * 4, (T(10) + .4 - t) * 4); txt('WHAT IF YOU WERE BORN', Wd * .5, H * .17, 62, '#ffffff', a); txt('WITH 1000 IQ?', Wd * .5, H * .28, 118, '#ffd23a', a); }
  // the IQ meter (top right): it points at the ending
  { const gone = t > T(1564) + .1, glitch = inR(t, T(1564), T(1564) + .6);
    const val = gone ? 100 : 1000, a = Math.min(1, Math.max(0, (t - .3) * 3));
    g.save(); g.globalAlpha = a; const x = Wd - 210 * s, y = 64 * s;
    g.fillStyle = gone ? 'rgba(60,60,70,.78)' : 'rgba(14,16,40,.8)'; g.beginPath(); g.roundRect(x - 150 * s, y - 40 * s, 300 * s, 80 * s, 20 * s); g.fill();
    g.strokeStyle = gone ? '#9a9aa8' : '#7ae0ff'; g.lineWidth = 4 * s; g.stroke();
    const jx = glitch ? (Math.random() - .5) * 18 * s : 0;
    g.font = `900 ${46 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = gone ? '#ffffff' : '#7ae0ff';
    g.fillText('IQ ' + (glitch ? (Math.random() < .5 ? 1000 : 100) : val), x + jx, y + 3 * s); g.restore(); }
  // chapter bars
  for (const [i, name] of CHAP) {
    const t0 = T(i) + .1, u = (t - t0) / 2.8; if (u < 0 || u > 1) continue;
    const a = Math.min(1, u * 8, (1 - u) * 6); g.save(); g.globalAlpha = a; g.font = `900 ${52 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(name).width + 120 * s, y = H * .13;
    g.fillStyle = 'rgba(14,16,40,.86)'; g.fillRect(Wd / 2 - tw / 2, y - 46 * s, tw, 92 * s);
    g.fillStyle = '#ffd23a'; g.fillRect(Wd / 2 - tw / 2, y - 46 * s, tw, 6 * s); g.fillRect(Wd / 2 - tw / 2, y + 40 * s, tw, 6 * s);
    g.fillStyle = '#ffffff'; g.fillText(name, Wd / 2, y + 3 * s); g.restore();
  }
  // age stamps
  stamp('AGE: 11 MINUTES', T(104), T(108), { y: .2, size: 60 });
  stamp('AGE 1', T(269), T(279), { y: .2, x: .2, size: 64 });
  stamp('AGE 4', T(423), T(432), { y: .2, x: .2, size: 64 });
  stamp('AGE 6', T(463), T(468), { y: .2, x: .2, size: 64 });
  stamp('AGE 9', T(881), T(890), { y: .2, x: .2, size: 64 });
  stamp('AGE 12', T(1245), T(1255), { y: .24, x: .2, size: 64 });
  stamp('20 YEARS LATER', T(1667), T(1677), { y: .2, size: 70, col: '#ffffff' });
  stamp('AGE: 11 MINUTES', T(1687), T(1690) + .4, { y: .2, size: 60 });
  // chapter 1 details
  stamp('BLUE · BLUE · BLUE · BLUE · BLUE', T(123) + .3, T(132), { y: .2, size: 46, col: '#7ab8ff' });
  stamp('RED', T(132), T(136), { y: .2, size: 96, col: '#ff4a3a' });
  stamp('THE SMALLEST', T(140), T(148), { y: .2, size: 56, col: '#ffffff' });
  stamp('10 mg  →  1 mg', T(225), T(228) + .3, { y: .2, size: 62, col: '#7aff9a' });
  stamp('RED', T(1705), T(1708) + .3, { y: .2, size: 96, col: '#ff4a3a' });
  // chapter 2
  stamp('"ba... ba!"', T(371), T(378), { x: .32, y: .3, size: 56, col: '#ffffff' });
  stamp('WOLF.', T(296), T(303), { x: .5, y: .22, size: 80, col: '#ffd23a' });
  // chapter 3: the sum, the time, the grade
  stamp('0:09', T(468) + .2, T(477), { x: .78, y: .22, size: 72, col: '#7aff9a' });
  stamp('C', T(490), T(496), { x: .5, y: .22, size: 110, col: '#ff4a3a' });
  stamp('ELLIE', T(514), T(521), { x: .36, y: .22, size: 70, col: '#ffffff' });
  if (inR(t, T(548), T(562))) { const a = Math.min(1, (t - T(548)) * 4, (T(562) - t) * 4); txt('4,382 × 917 =', Wd * .5, H * .2, 70, '#ffffff', a); if (t > T(556)) txt('4,018,294', Wd * .5, H * .31, 86, '#7aff9a', a); }
  // chapter 4
  stamp('6 MONTHS', T(698), T(705), { y: .22, size: 84, col: '#ff4a3a' });
  if (inR(t, T(726), T(740))) { const n = Math.min(18, 1 + Math.floor(lin(t, T(726), T(732) + .3) * 17) + (t > T(732) + .3 ? 1 : 0)); txt('NIGHT ' + n, Wd * .8, H * .22, 72, n === 18 ? '#ffd23a' : '#bcd8ff', Math.min(1, (t - T(726)) * 4, (T(740) - t) * 4)); }
  stamp('ONLY 40 PEOPLE EVER', T(740), T(751), { y: .22, size: 62, col: '#ffffff' });
  stamp('40 PAGES', T(776), T(780), { y: .22, size: 74 });
  // the two choices: PAUSE, two cards, comment, the voiced countdown
  const choice = (i0, iA, iB, iC, iN, a, b) => {
    const t0 = T(i0), tEnd = T(iN); if (t < t0 || t > tEnd) return;
    const fade = Math.min(1, (t - t0) * 4, (tEnd - t) * 4);
    txt('⏸  PAUSE', Wd / 2, H * .14, 70, '#ffffff', fade);
    const card2 = (k, label, x) => { const tt = T(k); if (t < tt) return; const pop = 1 + .12 * Math.max(0, 1 - (t - tt) * 5);
      g.save(); g.globalAlpha = fade; g.translate(Wd * x, H * .4); g.scale(pop, pop);
      g.fillStyle = 'rgba(20,24,60,.88)'; g.beginPath(); g.roundRect(-330 * s, -100 * s, 660 * s, 200 * s, 26 * s); g.fill();
      g.strokeStyle = label[0] === 'A' ? '#ffd23a' : '#9fe0ff'; g.lineWidth = 7 * s; g.stroke();
      g.restore();
      g.save(); g.globalAlpha = fade; g.translate(Wd * x, H * .4); g.scale(pop, pop);
      txt(label[0], -250 * s, 0, 110, label[0] === 'A' ? '#ffd23a' : '#9fe0ff'); txt(label.slice(3), 50 * s, 0, label.length > 22 ? 40 : 48, '#ffffff'); g.restore(); };
    card2(iA, a, .28); card2(iB, b, .72);
    if (t > T(iC)) { txt('COMMENT A or B 👇', Wd / 2, H * .64, 62, '#ffd23a', fade);
      for (const [n, k] of [[3, iN - 3], [2, iN - 2], [1, iN - 1]]) { if (t > T(k) && t < (k === iN - 1 ? T(iN) : T(k + 1))) { const ph = lin(t, T(k), T(k) + .8); txt(String(n), Wd / 2, H * .52, 150 * (1 + .3 * (1 - ph)), '#ffffff', fade * (1 - ph * .5)); } } }
  };
  choice(820, 825, 830, 838, 847, 'A: GIVE THEM THE NOTEBOOK', 'B: DO IT SECRETLY');
  choice(1397, 1420, 1424, 1433, 1440, 'A: PRESS THE BUTTON', 'B: KEEP YOUR MIND, FIGHT');
  stamp('B', T(847), T(851), { y: .22, size: 100, col: '#9fe0ff' });
  stamp('PAGE 12', T(895), T(902), { x: .7, y: .22, size: 66, col: '#ffffff' });
  stamp('3 MONTHS LATER', T(917), T(925), { y: .2, size: 62, col: '#ffffff' });
  // chapter 5
  stamp('HALCYON INSTITUTE', T(955), T(961), { y: .2, size: 72, col: '#ffffff' });
  stamp('NO', T(977), T(981), { x: .62, y: .22, size: 110, col: '#ff4a3a' });
  stamp('DAY 2', T(984), T(990), { x: .78, y: .22, size: 64, col: '#ffffff' }); stamp('DAY 3', T(990), T(993), { x: .78, y: .22, size: 64, col: '#ffffff' });
  stamp('4 SECONDS', T(1060), T(1064), { y: .22, size: 66, col: '#7ae0ff' });
  stamp('1,000,000 A YEAR', T(1074), T(1081), { y: .22, size: 62, col: '#7aff9a' });
  if (inR(t, T(1108), T(1119))) { const a = Math.min(1, (t - T(1108)) * 4, (T(1119) - t) * 4);           // Ellie's letter
    g.save(); g.globalAlpha = a; g.translate(Wd * .5, H * .36); g.rotate(-.03); g.fillStyle = '#fbf6e8'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 5 * s; g.beginPath(); g.roundRect(-380 * s, -120 * s, 760 * s, 240 * s, 12 * s); g.fill(); g.stroke();
    g.font = `700 ${52 * s}px "Comic Sans MS", "DejaVu Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a3a8a';
    g.fillText(t > T(1116) - .3 ? "Don't forget how to laugh." : 'Dear genius,', 0, -16 * s); g.font = `700 ${38 * s}px "Comic Sans MS", sans-serif`; g.fillText('— Ellie ♥', 200 * s, 70 * s); g.restore(); }
  if (inR(t, T(1201), T(1231))) { const n = Math.min(1000, Math.max(1, Math.round(1000 * Math.pow(lin(t, T(1203), T(1223)), 2)))); txt(`SIMULATION ${n} / 1000`, Wd * .5, H * .2, 56, '#7ae0ff', Math.min(1, (t - T(1201)) * 4)); }
  stamp('41 YEARS', T(1231), T(1241), { y: .3, size: 120, col: '#ff4a3a' });
  // chapter 6
  stamp('40 YEARS  >  41?', T(1440), T(1451), { y: .22, size: 66, col: '#ff7a4a' });
  stamp('WIPED', T(1493), T(1495) + .2, { x: .3, y: .22, size: 80, col: '#ff4a3a' });
  stamp('MELTED', T(1497), T(1499) + .3, { x: .7, y: .22, size: 80, col: '#ff9a3a' });
  // the click: a white flash
  if (inR(t, T(1564), T(1564) + 1.2)) { const a = Math.max(0, 1 - (t - T(1564)) / 1.2); g.save(); g.globalAlpha = a; g.fillStyle = '#ffffff'; g.fillRect(0, 0, Wd, H); g.restore(); }
  // chapter 7
  stamp('AVERAGE', T(1602), T(1603), { x: .3, y: .24, size: 70, col: '#c8c8d8' }); stamp('AVERAGE', T(1603), T(1604), { x: .5, y: .24, size: 70, col: '#c8c8d8' }); stamp('AVERAGE', T(1604), T(1605), { x: .7, y: .24, size: 70, col: '#c8c8d8' });
  stamp('F', T(1640), T(1644), { y: .22, size: 120, col: '#ff4a3a' });
  stamp('NORMAL JOB ✓', T(1655), T(1660), { x: .3, y: .22, size: 58, col: '#ffffff' });
  stamp('CHECKMATE ✓', T(1662), T(1667), { x: .7, y: .22, size: 58, col: '#7aff9a' });
  // the note (full screen): one line in your handwriting
  if (inR(t, T(1773), T(1800))) { const a = Math.min(1, (t - T(1773)) * 3, (T(1800) - t) * 4), k = lin(t, T(1782), T(1792));
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(8,8,20,.45)'; g.fillRect(0, 0, Wd, H); g.translate(Wd * .5, H * .4); g.rotate(.02);
    g.fillStyle = '#f4eedc'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 6 * s; g.beginPath(); g.roundRect(-520 * s, -190 * s, 1040 * s, 380 * s, 10 * s); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(120,100,80,.35)'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(0, -190 * s); g.lineTo(0, 190 * s); g.moveTo(-520 * s, 0); g.lineTo(520 * s, 0); g.stroke();
    const l1 = 'If our child is born like me…', l2 = "don't let them find her.";
    g.font = `700 ${54 * s}px "Comic Sans MS", "DejaVu Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1a2a6a';
    const n1 = Math.round(l1.length * Math.min(1, k * 2)), n2 = Math.round(l2.length * Math.max(0, k * 2 - 1));
    g.fillText(l1.slice(0, Math.max(n1, t > T(1776) ? 0 : 0)), 0, -50 * s); g.fillStyle = '#8a1a2a'; g.fillText(l2.slice(0, n2), 0, 60 * s); g.restore(); }
  // the mid-video call (~70 %)
  drawCta(g, t, T(1270) - .2, Wd, H, 'Subscribe, the ending changes everything', { y: .2, heart: false });
  // the question, then subscribe
  if (t > T(1789) + .6) {
    const a = Math.min(1, (t - T(1789) - .6) * 3);
    txt('WOULD YOU HIDE IT,', Wd / 2, H * .15, 64, '#ffffff', a); txt('OR SHOW THE WORLD?', Wd / 2, H * .25, 76, '#ffd23a', a);
    if (t > T(1810)) txt('COMMENT 👇', Wd / 2, H * .36, 54, '#ffffff', Math.min(1, (t - T(1810)) * 4));
    if (t > T(1815)) {
      const k = Math.min(1, (t - T(1815)) / .35), pop = k < 1 ? 1 + .25 * Math.sin(k * Math.PI) : 1 + .04 * Math.sin((t - T(1815)) * 6), done = t > T(1815) + 1.3;
      const bw = 440 * s * pop, bh = 104 * s * pop, x = Wd / 2 - bw / 2, y = H * .55 - bh / 2;
      g.save(); g.globalAlpha = Math.min(1, k * 1.5); g.fillStyle = done ? '#5a5a6a' : '#e8283a'; g.beginPath(); g.roundRect(x, y, bw, bh, 20 * s); g.fill(); g.strokeStyle = '#2a1a2c'; g.lineWidth = 6 * s; g.stroke();
      g.fillStyle = '#fff'; g.font = `900 ${48 * s * pop}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(done ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', Wd / 2, y + bh / 2 + 2 * s); g.restore();
      const hk = ramp(t, T(1815) + .2, T(1815) + 1.1), hx = lerp(Wd * .66, Wd / 2 + 60 * s, hk), hy = lerp(H * .8, H * .57, hk) + (t > T(1815) + 1.1 && t < T(1815) + 1.3 ? 8 * s : 0);
      g.save(); g.translate(hx, hy); g.fillStyle = '#ffffff'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 5 * s; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 54 * s); g.lineTo(14 * s, 42 * s); g.lineTo(24 * s, 64 * s); g.lineTo(34 * s, 58 * s); g.lineTo(24 * s, 38 * s); g.lineTo(42 * s, 38 * s); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
  }
}
