// Misir ("What if you ruled Ancient Egypt?") — a 6-minute LONG video (16:9) in the egg-head style. The user's voice.
// Nine sets (sets.js), a cut-out crowd (lib.js), the Toon cast with new Egyptian headwear (nemes, pschent, bob, anubis,
// fedora; usekh collar, false beard). Chapters: INTRO, THE CROWN, THE JOB, THE TOMB, THE RIVER, THE QUEEN, THE WAR,
// THE PLOT, THE END, THE SCALE, THE BOY KING. No hard cuts: glides inside a set, whips between sets.
import * as THREE from 'three';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke } from '/engine/src/fx.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';
import { drawCta, drawPoll } from '/engine/src/engage.js';
import { V, crowdCard, card, PAL } from './lib.js';
import { X, buildPalace, buildTemple, buildValley, buildNile, buildBattle, buildLab, buildEmbalm, buildJudge, buildTomb } from './sets.js';
import { D } from '/engine/src/vista.js';

export const NAME = 'misir';
export const FPS = 30;
export const SIZE = [1920, 1080];
export const CAPTION = { y: .86, size: 62 };
export let DUR = 366;
export const CUES = [];
const NOCAP = new URLSearchParams(location.search).has('nocap');
const THUMB = new URLSearchParams(location.search).has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
let T = i => 0, TE = i => 0, groups;
const cast = {}, dyn = {};
let sets = {};

export const LOOK = {
  kid:      { hat: 'nemes', cloth: '#f6f0e0', clothDark: '#d8ccb0', usekh: true, height: 1.15, collar: false },
  kidCrown: { hat: 'pschent', cloth: '#f6f0e0', clothDark: '#d8ccb0', usekh: true, height: 1.15, collar: false },
  prince:   { hat: 'hair', hairColor: '#2a2440', cloth: '#f6f0e0', clothDark: '#d8ccb0', height: 1.15, collar: false, sash: '#3aa8a0' },
  king:     { hat: 'nemes', cloth: '#f6f0e0', clothDark: '#d8ccb0', usekh: true, fbeard: true, height: 1.76, collar: false, sash: '#c8402a' },
  father:   { hat: 'nemes', hatColor: '#3a4a90', cloth: '#efe6d0', clothDark: '#cfc2a4', usekh: true, fbeard: true, height: 1.78, collar: false },
  priest:   { cloth: '#f4eee0', clothDark: '#d4cab4', sash: '#d8a040', height: 1.74, body: 'robe', collar: false },
  priest2:  { cloth: '#f0eadc', clothDark: '#d0c6b0', sash: '#3aa8a0', height: 1.7, body: 'robe', collar: false },
  queen:    { hat: 'bob', hatBack: true, hatColor: '#efc24a', cloth: '#f8f2e4', clothDark: '#d8ccb4', usekh: true, height: 1.64, body: 'robe', earrings: '#efc24a', collar: false },
  vizier:   { hat: 'bob', hatBack: true, cloth: '#e8dcc0', clothDark: '#c4b494', sash: '#2e56b0', height: 1.72, body: 'robe', collar: false },
  tiye:     { hat: 'bob', hatBack: true, hatColor: '#c8a040', cloth: '#7a3a6a', clothDark: '#4a2244', usekh: true, height: 1.66, body: 'robe', earrings: '#efc24a', collar: false },
  pentawer: { hat: 'bob', hatBack: true, hairColor: '#2a2236', cloth: '#efe6d0', clothDark: '#cfc2a4', sash: '#7a3a6a', height: 1.68, collar: false },
  plotter:  { hat: 'hood', hatBack: true, hatColor: '#2e2850', cloth: '#2e2850', clothDark: '#1e1a38', height: 1.74, body: 'robe', collar: false },
  magician: { hat: 'hood', hatBack: true, hatColor: '#4a2a5a', cloth: '#4a2a5a', clothDark: '#2e1a3a', height: 1.7, body: 'robe', collar: false },
  messenger:{ hat: 'hair', hairColor: '#2a2236', cloth: '#e0c89a', clothDark: '#b49a6a', height: 1.7, collar: false },
  driver:   { hat: 'hair', hairColor: '#2a2236', cloth: '#e8dcc0', clothDark: '#c0b090', height: 1.68, collar: false },
  sci:      { hat: 'hair', hairColor: '#4a3a3a', cloth: '#f4f6fa', clothDark: '#c8d0dc', buttons: '#9aa8b8', height: 1.76 },
  sci2:     { hat: 'long', hatBack: true, hairColor: '#6a3a2a', cloth: '#f4f6fa', clothDark: '#c8d0dc', buttons: '#9aa8b8', height: 1.66 },
  embalmer: { hat: 'anubis', hatBack: true, cloth: '#e8dcc0', clothDark: '#c0b08c', height: 1.8, body: 'robe', collar: false },
  judge:    { hat: 'anubis', hatBack: true, cloth: '#e8dcc0', clothDark: '#c0b08c', sash: '#efc24a', height: 1.9, body: 'robe', collar: false },
  carter:   { hat: 'fedora', hatColor: '#c8b48a', cloth: '#8a7a5a', clothDark: '#5e5240', buttons: '#4a3a2a', mustache: true, height: 1.76 },
};

// ---------------------------------------------------------------- camera: K(t, set, pos, look, fov, opts) in set-local coordinates
const K = (t, set, p, l, fov = 40, o = {}) => ({ t, pos: [X[set] + p[0], p[1], p[2]], look: [X[set] + l[0], l[1], l[2]], fov, ...o });
const W_ = (t, set, p, l, fov = 40, o = {}) => K(t, set, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
function cameraPath() {
  const k = [
    K(0, 'pal', [6.4, 1.3, -1.85], [6.15, .82, -3.0], 30, { creep: .12 }),
    K(T(6), 'pal', [6.6, 2.4, .6], [6.3, .9, -3.0], 42, { dur: 2.2 }),
    W_(T(9) + .05, 'nil', [-3, 2.6, 13.5], [3, 1.6, 2.5], 40),
    K(T(18), 'nil', [-8, 7.5, 17], [0, 0, -6], 44, { dur: 1.7 }),
    K(T(22), 'nil', [-2, 4.5, 7], [6, -.2, -12], 44, { dur: 1.5 }),
    K(T(25) + .2, 'nil', [.7, 1.7, 5.8], [1.8, 1.0, 3.6], 30, { dur: 1.5 }),
    W_(T(29) + .1, 'pal', [-1.6, 1.6, 3.2], [-4.8, 1.3, -.6], 36),
    K(T(36), 'pal', [-3.0, 1.55, 1.2], [-4.6, 1.35, -.8], 30, { dur: 1.6 }),
    K(T(46) + .2, 'pal', [0, 2.6, 2.5], [0, 1.6, -6.7], 40, { dur: 1.8 }),
    K(T(52), 'pal', [0, 2.0, -1.6], [0, 1.6, -6.7], 34, { dur: 1.7 }),
    // THE CROWN
    W_(T(53) + .05, 'pal', [1.7, 1.25, 1.4], [0, 1.0, -2.2], 38),
    K(T(62), 'pal', [-6.4, 2.1, .5], [-6.0, .8, -2.5], 40, { dur: 1.7 }),
    K(T(68), 'pal', [1.1, 1.35, .4], [0, 1.15, -2.2], 34, { dur: 1.6 }),
    K(T(76), 'pal', [.45, 1.5, -.95], [0, 1.45, -2.2], 30, { dur: 1.3, creep: .1 }),
    K(T(90), 'pal', [2.6, 2.2, 2.6], [0, 1.2, -2.4], 42, { dur: 1.7 }),
    K(T(97), 'pal', [0, 3.3, 7.2], [0, 1.2, -3], 44, { dur: 1.9 }),
    K(T(105), 'pal', [0, 2.4, -1.0], [0, 4.0, -7.9], 40, { dur: 1.7 }),
    K(T(111) + .1, 'pal', [.8, 1.15, -.6], [0, 1.0, -2.2], 32, { dur: 1.1 }),
    K(T(116), 'pal', [.4, 1.12, -1.2], [0, 1.0, -2.2], 28, { dur: 1.6, creep: .1 }),
    // THE JOB
    W_(T(123) + .05, 'pal', [6.5, 1.9, .3], [6.3, 1.1, -3.4], 44),
    W_(T(131) - .25, 'tem', [-.6, 1.3, -.4], [-2.2, 1.0, -3.0], 34),
    K(T(133) + .45, 'tem', [.3, 1.35, -2.0], [1.9, 1.15, -5.0], 36, { dur: .5 }),
    K(T(135) + .3, 'tem', [-.3, 1.45, -1.8], [-.4, 1.0, -4.4], 34, { dur: .6 }),
    K(T(140), 'tem', [1.0, 2.6, 1.6], [6.9, 3.2, -1.5], 44, { dur: 2.0 }),
    K(T(150), 'tem', [3.2, 3.0, -.4], [6.9, 3.6, -1.5], 36, { dur: 2.6 }),
    K(T(154), 'tem', [0, 1.35, 1.4], [0, 1.4, -12], 40, { dur: 1.7 }),
    K(T(163), 'tem', [0, 1.1, -1.2], [0, 1.0, -20], 36, { dur: 1.7 }),
    W_(T(167) - .05, 'nil', [-6, 4, 10], [0, -.6, -10], 42),
    K(T(172) + .1, 'nil', [-3, 2.4, 8.5], [0, 2.4, -8], 40, { dur: 1.0 }),
    W_(T(174) + .05, 'tem', [0, .6, 4.8], [0, 2.4, -4], 46),
    K(T(190), 'tem', [0, 1.7, -3.6], [0, 1.4, -20], 40, { dur: 3.2 }),
    // THE TOMB
    W_(T(195) - .1, 'val', [-2.6, 1.8, -2.2], [-6.2, 1.6, -3.0], 36),
    K(T(200), 'val', [1.6, 2.6, 3.8], [-4.2, 1.2, -3], 42, { dur: 2.0 }),
    K(T(211), 'val', [0, 2.0, 6.5], [0, 6, -100], 34, { dur: 1.9 }),
    K(T(219), 'val', [0, 8, 4.5], [0, 8, -100], 30, { dur: 2.6 }),
    K(T(229), 'val', [0, 8, 2.5], [0, 8, -100], 26, { dur: 1.7, creep: .1 }),
    W_(T(230) - .05, 'val', [25.4, 1.7, -21.6], [28, 1.6, -27.5], 38),
    K(T(237), 'val', [27, 1.4, -24], [28, 1.2, -27.6], 32, { dur: 1.3 }),
    W_(T(240) + .05, 'val', [-2.4, 2.2, .6], [-6, 1.2, -3], 38),
    K(T(250), 'val', [2, 14, 10], [-2, 0, -12], 46, { dur: 2.8 }),
    K(T(259), 'val', [-2.0, 1.4, .4], [-4.0, 1.0, -2.4], 34, { dur: 2.2 }),
    // THE RIVER
    W_(T(276) - .05, 'nil', [-2, 3.2, 11], [3, 1.2, -2], 42),
    K(T(284), 'nil', [-6, 6, 12.5], [0, 0, -6], 44, { dur: 2.0 }),
    K(T(292), 'nil', [-4, 2.5, 12], [-2, .8, 5], 40, { dur: 2.4 }),
    K(T(305), 'nil', [-3, 3, .4], [0, -.8, -10], 42, { dur: 1.7 }),
    K(T(309), 'nil', [-6, 2.4, 13], [-2, .3, 6], 40, { dur: 1.2 }),
    K(T(312), 'nil', [-1.5, 1.6, 10.6], [-1.2, 1.0, 6.2], 38, { dur: 1.2 }),
    K(T(316), 'nil', [-3.5, 2.0, 9.6], [3.5, 1.8, 2], 40, { dur: 1.2 }),
    K(T(320) + .2, 'nil', [0, 2.5, 3.2], [0, -.3, -12], 40, { dur: .9 }),
    K(T(323) + .2, 'nil', [0, 2.5, 3.2], [10, 12, -20], 40, { dur: .8 }),
    W_(T(325) - .02, 'nil', [3.4, 2.05, 4.5], [4.5, 1.9, 1.6], 28, { dur: .35 }),
    K(T(340), 'nil', [1.0, 2.6, 8.2], [4.2, 1.6, 1.6], 38, { dur: 1.7 }),
    K(T(348) + .4, 'nil', [-4, 3, 8.5], [-6, 2.5, -.5], 44, { dur: 1.3 }),
    K(T(352) + .3, 'nil', [.6, 1.6, 6.2], [1.8, 1.0, 3.6], 34, { dur: 1.0 }),
    K(T(361), 'nil', [-6, 6, 12.5], [0, 0, -6], 44, { dur: 1.7 }),
    K(T(367), 'nil', [-1.5, 1.9, 11], [-1.2, 1.1, 6.2], 40, { dur: 1.3 }),
    K(T(373), 'nil', [3.6, 2.1, 4.7], [4.5, 1.9, 1.6], 30, { dur: 1.5 }),
    // THE QUEEN
    W_(T(383) - .05, 'pal', [1.5, 1.95, -1.0], [0, 1.9, -5.8], 38),
    K(T(388), 'pal', [0, 1.8, .2], [.5, 1.7, -5.2], 42, { dur: 1.7 }),
    K(T(392) + .4, 'pal', [-.4, 1.7, -.6], [-1.6, 1.5, -3.8], 36, { dur: 1.0 }),
    K(T(398) + .25, 'pal', [1.7, 1.8, -2.3], [1.0, 1.85, -5.0], 30, { dur: .8 }),
    K(T(401) + .2, 'pal', [-.4, 2.0, -3.0], [0, 2.0, -5.8], 30, { dur: .8 }),
    K(T(408), 'pal', [.5, 1.9, -1.3], [.4, 1.8, -5.4], 38, { dur: 1.1 }),
    K(T(418) + .25, 'pal', [-5.6, 2.4, -3.5], [-8.9, 2.5, -3.5], 40, { dur: 1.2 }),
    K(T(425), 'pal', [3.5, 3.5, 6.2], [0, 1.5, -4], 44, { dur: 1.7 }),
    K(T(432) + .3, 'pal', [-.6, 1.7, 5.4], [-4.0, 1.2, 2.0], 40, { dur: 1.1 }),
    K(T(442), 'pal', [-3.6, 1.65, 3.6], [-3.8, 1.4, .3], 34, { dur: 1.1 }),
    K(T(453), 'pal', [-3.7, 1.6, 2.1], [-4.1, 1.5, .2], 28, { dur: 2.0, creep: .1 }),
    K(T(460), 'pal', [-3.85, 1.55, 1.5], [-4.1, 1.5, .2], 24, { dur: .6, creep: .05 }),
    // THE WAR
    W_(T(461) + .1, 'pal', [2.0, 2.0, 1.0], [0, 1.6, -5.8], 40),
    K(T(465), 'pal', [2.6, 1.7, 4.2], [0, 1.3, 0], 42, { dur: 1.2 }),
    W_(T(470) + .05, 'bat', [0, 2.2, 0], [0, 1.2, -16], 40),
    K(T(479), 'bat', [3, 1.8, 8.5], [0, 1.4, 2], 40, { dur: 1.7 }),
    K(T(487) + .25, 'bat', [1.2, 1.55, 4.8], [0, 1.6, 2], 32, { dur: 1.0 }),
    K(T(492), 'bat', [4.6, 2.0, 7.2], [3, 1.2, 2], 40, { dur: 1.1 }),
    K(T(496) + .1, 'bat', [5.7, 1.3, 4.2], [4.7, 1.0, 2], 32, { dur: .8 }),
    K(T(498) + .1, 'bat', [3.1, 1.9, 4.0], [2.3, 1.7, 1.8], 30, { dur: .7 }),
    K(T(500) + .1, 'bat', [2.5, 2.1, 4.2], [1.8, 1.9, 2.2], 30, { dur: .7 }),
    K(T(505), 'bat', [5, 2.4, 9.5], [4, 1.2, 2], 42, { dur: 1.1 }),
    W_(T(524) + .05, 'tem', [-2.2, 2.6, 2.6], [-6.9, 3.2, -.5], 40),
    K(T(546), 'tem', [-3.2, 3.2, -2.8], [-6.9, 3.4, -2.0], 36, { dur: 6.0, creep: .05 }),
    K(T(556), 'tem', [-.8, 3.0, 1.2], [-6.9, 3.4, -.5], 44, { dur: 2.1 }),
    W_(T(560) + .05, 'bat', [33.5, 1.8, 6.2], [31, 1.6, 2], 36),
    K(T(567), 'bat', [34, 2.4, 9.5], [30, 1.4, 1], 42, { dur: 2.0 }),
    // THE PLOT
    W_(T(573) + .05, 'pal', [-3.6, 1.6, 3.2], [-3.8, 1.4, .3], 34),
    K(T(590), 'pal', [2, 2.4, 4.8], [-2, 1.4, -2], 42, { dur: 2.0 }),
    K(T(604), 'pal', [-1.6, 1.7, -.9], [0, 1.4, -6.7], 38, { dur: 1.7 }),
    K(T(612), 'pal', [.4, 2.2, 7.4], [-3.0, 1.1, 3.6], 42, { dur: 1.7 }),
    K(T(619), 'pal', [-4.5, 1.5, 5.7], [-5.8, .9, 4.2], 32, { dur: 1.7 }),
    K(T(629), 'pal', [6.5, 2.0, -.2], [6.3, .9, -3.0], 42, { dur: 1.3 }),
    W_(T(632) + .1, 'lab', [-4.0, 2.0, 3.5], [-5, .85, 1.5], 36),
    K(T(644), 'lab', [-4.4, 2.0, 3.3], [-5, .85, 1.5], 34, { dur: 1.7 }),
    K(T(662), 'lab', [3.6, 2.0, 1.6], [0, 1.0, -3], 42, { dur: 1.7 }),
    K(T(669), 'lab', [-2.2, 2.0, -3.4], [-2.2, 1.9, -5.55], 38, { dur: 1.7 }),
    K(T(681), 'lab', [-2.2, 1.95, -4.4], [-2.2, 1.9, -5.55], 34, { dur: 1.0, creep: .1 }),
    W_(T(686) + .05, 'pal', [6.5, 1.9, -.2], [6.3, .85, -3], 42),
    K(T(694) + .2, 'pal', [1.0, 1.6, 1.2], [-1.0, 1.4, 5.0], 38, { dur: .9 }),
    K(T(700), 'pal', [6.3, 1.6, -1.3], [6.0, .85, -3], 34, { dur: 1.5 }),
    // THE END
    W_(T(707) + .05, 'pal', [1.2, 2.0, -1.5], [0, 1.9, -5.8], 36),
    K(T(725), 'pal', [2.2, 2.6, -2.4], [0, 1.0, -5.8], 40, { dur: 1.3 }),
    K(T(728), 'pal', [0, 1.4, .9], [0, 1.0, -2.2], 36, { dur: 1.3 }),
    W_(T(732) + .1, 'emb', [2.6, 2.2, 1.9], [0, .8, -1.6], 40),
    K(T(750), 'emb', [.6, 1.6, .5], [-.1, .85, -1.6], 34, { dur: 1.3 }),
    K(T(763), 'emb', [-.5, 1.5, -1.5], [-.5, 1.0, -3.4], 34, { dur: 1.0 }),
    K(T(775), 'emb', [0, 1.8, -.3], [-.1, .8, -1.6], 32, { dur: 1.5 }),
    K(T(782), 'emb', [1.8, 2.2, .7], [0, .8, -1.6], 38, { dur: 1.0 }),
    K(T(795), 'emb', [1.4, 1.6, -.1], [0, .8, -1.6], 34, { dur: 1.0 }),
    W_(T(803) + .05, 'val', [1.2, 1.8, 1.6], [-3.5, 1.2, -3], 40),
    // THE SCALE
    W_(T(816) + .05, 'jud', [2.6, 2.0, 3.6], [0, 1.6, -3], 42),
    K(T(823), 'jud', [-.75, 2.0, -1.3], [-1.15, 1.72, -3], 32, { dur: 1.7 }),
    K(T(833), 'jud', [.85, 2.0, -1.3], [1.15, 1.9, -3], 32, { dur: 1.1 }),
    K(T(845), 'jud', [0, 2.2, 1.6], [0, 1.9, -3], 40, { dur: 1.1 }),
    K(T(855), 'jud', [-1.3, 1.6, 1.1], [-3.2, 1.2, -2.2], 38, { dur: 1.7 }),
    K(T(866), 'jud', [-.6, 1.6, .5], [-2.0, 1.2, -2.6], 32, { dur: 1.2 }),
    W_(T(868) + .02, 'nil', [.7, 1.6, 5.8], [1.8, 1.0, 3.6], 30, { dur: .35 }),
    W_(T(871) + .02, 'tem', [0, 1.2, 4.2], [0, 4, -4], 44, { dur: .35 }),
    W_(T(874) + .02, 'bat', [34, 1.6, 6.2], [31, 1.3, 2], 38, { dur: .35 }),
    W_(T(877) + .02, 'jud', [0, 2.0, 1.3], [0, 1.9, -3], 38, { dur: .35 }),
    K(T(886), 'jud', [2.4, 1.8, 1.9], [1.3, 1.5, -.4], 34, { dur: 1.5 }),
    // THE BOY KING
    W_(T(888) + .05, 'tmb', [1.6, 1.8, 5.3], [.2, 1.6, 2.4], 38),
    K(T(897), 'tmb', [1.5, 1.8, 5.6], [.5, 1.6, 3.0], 34, { dur: 2.0 }),
    K(T(908), 'tmb', [0, 1.65, 2.7], [0, 1.65, -5], 40, { dur: 1.7 }),
    K(T(912), 'tmb', [0, 1.65, 1.2], [0, 1.3, -5], 44, { dur: 2.4 }),
    K(T(914) + .3, 'tmb', [-1.0, 1.4, .7], [-2.6, .6, -3.6], 40, { dur: 1.0 }),
    K(T(916) + .2, 'tmb', [-.9, 1.5, -2.5], [-1.6, 1.4, -3.6], 32, { dur: .9 }),
    K(T(919), 'tmb', [.6, 2.2, -1.5], [.4, .8, -3.2], 36, { dur: 1.0 }),
    K(T(924), 'tmb', [1.4, 2.2, 1.2], [0, 1.0, -3.6], 42, { dur: 1.7 }),
    K(T(938), 'tmb', [-1.1, 1.5, -2.3], [-1.6, 1.4, -3.6], 28, { dur: 2.1, creep: .1 }),
    W_(T(951) + .05, 'pal', [0, 1.4, .9], [0, 1.0, -2.2], 36),
    K(T(959), 'pal', [0, 2.0, -.4], [0, 1.6, -6.7], 38, { dur: 1.7 }),
    K(DUR, 'pal', [0, 1.9, -2.6], [0, 1.6, -6.7], 34, { dur: 5 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .14, drift: .06 });
}

// ---------------------------------------------------------------- SETUP
function addCrowd(scene, set, w, h, spec, x, y, z, ry = 0) { const c = crowdCard(w, h, spec); c.position.set(X[set] + x, y, z); c.rotation.y = ry; scene.add(c); return c; }
export async function setup(ctx) {
  groups = groupWords(ctx.words);
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 3.2) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#1a1e40');
  sets = { pal: buildPalace(scene), tem: buildTemple(scene), val: buildValley(scene), nil: buildNile(scene), bat: buildBattle(scene), lab: buildLab(scene), emb: buildEmbalm(scene), jud: buildJudge(scene), tmb: buildTomb(scene) };
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  cast.king2 = new Toon(LOOK.king, scene);     // the king in a second place (the soul at the scale, the body on the table)
  dyn.armA = new Arm3D(scene, cast.priest); dyn.armB = new Arm3D(scene, cast.priest2); dyn.armK = new Arm3D(scene, cast.king); dyn.armE = new Arm3D(scene, cast.embalmer);
  dyn.armC = new Arm3D(scene, cast.carter);
  // the palace crowds: courtiers kneeling either side of the red floor, the wives, the sons, the plotters
  dyn.court = [addCrowd(scene, 'pal', 4.2, 1.5, { n: 6, rows: 2, pose: 'kneel', palette: ['#f6f0e0', '#e8d8b8', '#d8e8e0'], hats: ['wig', null, 'wigGold'], seed: 41, dir: 1 }, -4.0, .75, 1.4, .25),
               addCrowd(scene, 'pal', 4.2, 1.5, { n: 6, rows: 2, pose: 'kneel', palette: ['#f6f0e0', '#e8d8b8', '#f0e0c0'], hats: ['wig', null, 'wigGold'], seed: 43, dir: -1 }, 4.0, .75, 1.4, -.25)];
  dyn.wives = addCrowd(scene, 'pal', 4.0, 1.6, { n: 6, rows: 1, pose: 'stand', palette: ['#f8f2e4', '#e8c8d8', '#d8e8f0', '#f0e0c0'], hats: ['wigGold'], seed: 51 }, -4.3, .8, 1.6, .5);
  dyn.sons = addCrowd(scene, 'pal', 3.4, 1.2, { n: 6, rows: 1, pose: 'stand', palette: ['#f6f0e0', '#e8d8b8'], hats: [null, 'wig'], seed: 53 }, -3.9, .6, 3.4, .5);
  dyn.plot = addCrowd(scene, 'pal', 4.6, 1.6, { n: 6, rows: 2, pose: 'plot', palette: ['#2e2850', '#3a2e5a', '#4a3a3a'], hats: ['hood'], seed: 57 }, -2.6, .8, 4.2, .2);
  dyn.soldiers = addCrowd(scene, 'bat', 6, 1.7, { n: 8, rows: 2, pose: 'stand', palette: ['#f3ecd8', '#e8d8b0'], hats: ['wig', null], seed: 61, spear: true }, -2.2, .85, 3.8, .2);
  dyn.lab = addCrowd(scene, 'lab', 1, 1, { n: 1, rows: 1, pose: 'stand', palette: ['#fff'], seed: 1 }, 0, -10, 0); dyn.lab.visible = false;
  // the crown that the priest lowers onto the boy (a card that draws the pschent), and the fallen-crown card
  dyn.crown = card(.5, .5, 300, (g, w, h) => {
    const s = w / 276 * .9; g.save(); g.translate(w / 2, h * .95); g.scale(s, s);
    g.strokeStyle = '#2a1a2c'; g.lineWidth = 12; g.lineJoin = 'round';
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-72, -130); g.bezierCurveTo(-80, -230, -44, -290, -16, -335); g.quadraticCurveTo(0, -365, 16, -335); g.bezierCurveTo(44, -290, 80, -230, 72, -130); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#d8384a'; g.beginPath(); g.moveTo(-150, -56); g.lineTo(-138, -180); g.lineTo(-60, -180); g.lineTo(-55, -160); g.quadraticCurveTo(0, -145, 55, -160); g.lineTo(82, -170); g.lineTo(105, -290); g.lineTo(138, -290); g.lineTo(150, -56); g.quadraticCurveTo(0, -88, -150, -56); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#efc24a'; g.lineWidth = 9; g.beginPath(); g.moveTo(-82, -155); g.bezierCurveTo(-120, -215, -55, -258, -60, -212); g.stroke(); g.restore();
  }, { layer: 1 });
  scene.add(dyn.crown);
  dyn.fill = new THREE.PointLight('#ffe0b0', 0, 9, 1); scene.add(dyn.fill);
  // dust for the battle, splashes for the basin, sand for the chaos
  dyn.dust = new Smoke(scene, { color: '#e8c89a', maxPoints: 1400, H: ctx.H });
  dyn.dust.wisps.push({ n: 70, size: .9, alpha: .28, seed: 1, speed: .5, on: t => t > T(503) && t < T(560), path: (u, t, i) => { const c = dyn.charX || 0; return [X.bat + c - .6 - u * 6, .3 + u * 1.2 + Math.sin(i) * .2, 2 + Math.sin(i * 2.3) * .6]; } });
  dyn.dust.wisps.push({ n: 120, size: 1.4, alpha: .32, seed: 2, speed: .35, on: t => t > T(172) && t < T(174) + .1, path: (u, t, i) => [X.nil - 12 + u * 24, .3 + ((i * 37) % 10) * .35, 4 - ((i * 13) % 12)] });
  dyn.drops = new Smoke(scene, { color: '#bfe4ff', maxPoints: 200, H: ctx.H, additive: true });
  dyn.drops.wisps.push({ n: 40, size: .06, alpha: .9, seed: 3, speed: 1.4, on: t => t > T(131) && t < T(133), path: (u, t, i) => { const a = i * 2.4; return [X.tem - 2.2 + Math.cos(a) * u * .4, 1.0 + u * .5 - u * u * .7, -3.0 + Math.sin(a) * u * .3]; } });
  dyn.cam = cameraPath();
  for (const kk of [T(503), T(518), T(520), T(522)]) dyn.cam.kick(kk, .3);
  dyn.cam.kick(T(627) + .6, .5); dyn.cam.kick(T(683), .4); dyn.cam.kick(T(851) + .9, .6); dyn.cam.kick(T(195), .25);

  // ---- sound cues
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['intro', -1], ['crown', 53], ['job', 123], ['tomb', 195], ['river', 276], ['queen', 383], ['war', 461], ['plot', 573], ['end', 707], ['scale', 816], ['boy', 888], ['outro', 951]])
    cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(T(3), 'shimmer'); cue(T(9) + .1, 'crowd', { dur: 2.6, g: .5 }); cue(T(25), 'shimmer'); cue(T(36) - .2, 'scrape'); cue(T(46), 'rise', { dur: T(53) - T(46) });
  cue(T(53) - .1, 'boom', { g: .5 }); cue(T(62), 'drone', { dur: 4 }); cue(T(74), 'lock'); cue(T(81), 'ping'); cue(T(85), 'ping'); cue(T(89), 'rise', { dur: 3 }); cue(T(97), 'crowd', { dur: 3, g: .5 }); cue(T(105), 'shimmer'); cue(T(117), 'boom', { g: .45 });
  cue(T(131), 'splash'); cue(T(133), 'shimmer'); cue(T(135), 'pen'); cue(T(150), 'gong'); cue(T(151), 'gong'); cue(T(152), 'gong'); cue(T(162), 'drone', { dur: 4 }); cue(T(172), 'wind', { dur: 2.2 }); cue(T(172), 'boom', { g: .7 });
  cue(T(195), 'boom', { g: .55 }); for (let t = T(197); t < T(209); t += .62) cue(t, 'pick', { g: .55 }); cue(T(214), 'shimmer'); cue(T(225), 'boom', { g: .35 }); cue(T(230), 'night', { dur: T(240) - T(230) }); cue(T(235), 'coins'); cue(T(240), 'rubble');
  cue(T(281), 'water', { dur: 4 }); cue(T(303), 'wind', { dur: 3, g: .5 }); cue(T(310), 'crowd', { dur: 3, g: .35 }); cue(T(325), 'boom', { g: .6 }); cue(T(348), 'rubble'); cue(T(352), 'coins'); cue(T(362), 'water', { dur: 3 }); cue(T(365), 'crowd', { dur: 3.5, g: .9 });
  cue(T(386), 'steps', { dur: 1.6 }); cue(T(398), 'ping'); cue(T(423), 'drone', { dur: 5 }); cue(T(459), 'boom', { g: .65 });
  cue(T(463), 'steps', { dur: 1.6, g: 1.2 }); cue(T(470), 'march', { dur: T(490) - T(470) }); cue(T(496), 'horse'); cue(T(503), 'gallop', { dur: T(524) - T(503) }); for (const tt of [T(518), T(519) + .3, T(520) + .2, T(521) + .4]) cue(tt, 'arrow'); cue(T(553), 'gong');
  cue(T(573), 'night', { dur: T(632) - T(573) }); cue(T(587), 'boom', { g: .4 }); cue(T(617), 'shimmer'); cue(T(627) + .6, 'stab'); cue(T(627) + .6, 'boom', { g: .7 });
  cue(T(660), 'beep', { dur: 6 }); cue(T(674), 'sting'); cue(T(683), 'boom', { g: .75 }); cue(T(686), 'night', { dur: T(707) - T(686) });
  cue(T(712), 'rise', { dur: 3 }); cue(T(723), 'boom', { g: .55 }); cue(T(748) + .6, 'squelch'); for (let i = 0; i < 4; i++) cue(T(761) + .5 + i * .45, 'lock', { g: .6 }); cue(T(778), 'heart', { dur: 2 }); cue(T(780), 'sand', { dur: 2.2 }); cue(T(793), 'cloth', { dur: 2 });
  cue(T(816), 'drone', { dur: 8 }); cue(T(843), 'shimmer'); cue(T(851) + .9, 'roar'); cue(T(864), 'boom', { g: .6 });
  cue(T(893), 'scrape'); cue(T(909), 'shimmer'); cue(T(915), 'shimmer'); cue(T(934), 'rise', { dur: 3 }); cue(T(957), 'gong');
}

// ---------------------------------------------------------------- PER FRAME
const SETS = ['pal', 'tem', 'val', 'nil', 'bat', 'lab', 'emb', 'jud', 'tmb'];
function setAt(x) { let best = 'pal', d = 1e9; for (const k of SETS) { const dd = Math.abs(x - X[k] - 0); if (dd < d) { d = dd; best = k; } } return best; }
function lie(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale); toon.mesh.rotation.y = 0; toon.mesh.rotation.z = Math.PI / 2; toon.caster.rotation.copy(toon.mesh.rotation); toon.shadow.visible = false; }
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = true; }
// a design point of a lying card (rotation.z = PI/2): the card's x runs up, its y runs toward -x
function lieW(toon, dx, y, lift = .004) { const s = toon.px * toon.mesh.scale.x, m = toon.mesh.position; return V(m.x - (1000 - y) * s, m.y + dx * s, m.z + lift); }
const walk = (t, t0, t1, a, b) => a.clone().lerp(b, ramp(t, t0, t1));
export function frame(t, ctx) {
  const { cam } = ctx;
  if (THUMB) return thumbFrame(t, ctx);
  const cp = dyn.cam.apply(cam, t);
  const set = setAt(cam.position.x);
  for (const k of SETS) { const P = sets[k]; const on = k === set; P.g.visible = on; for (const l of P.lights) l.visible = on; if (P.bow) P.bow.visible = false; if (P.hook) P.hook.visible = false; if (P.candle) { P.candle.visible = false; } }
  for (const c of Object.values(cast)) c.hide();
  for (const a of [dyn.armA, dyn.armB, dyn.armK, dyn.armE, dyn.armC]) a.hide();
  for (const c of [...dyn.court, dyn.wives, dyn.sons, dyn.plot, dyn.soldiers]) c.visible = false;
  dyn.crown.visible = false; dyn.fill.intensity = 0;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  const tint = [1, 1, 1];
  const mouth = 0;
  let look = { focus: 4, coc: 2.5, range: 1.2, sat: 1.08, lift: [.05, .05, .1], bloom: .95, vignette: .36, tint: [1, 1, 1] };
  const W0 = (x, y, z) => V(X[set] + x, y, z);
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); if (o.lie) lie(c, X[set] + x, y, z, cam, o.tint || tint, o.scale || 1); else stand(c, X[set] + x, y, z, cam, o.tint || tint, o.scale || 1, o.pitch || 0);
    c.draw({ mouth, lit: o.lit ?? -1, shade: o.shade, ...p }); if (o.key) c.castFrom(o.key); return c; };

  // ================================================================ PALACE
  if (set === 'pal') {
    const P = sets.pal;
    // the time of day: dawn (the bed), day, dusk (the dark side), night (the plot and the sleepless king)
    const night = (t < T(53)) ? (t < T(9) ? .2 : 1) : (t > T(573) - .5 && t < T(707)) ? 1 : (t > T(423) && t < T(461)) ? .45 * ramp(t, T(423), T(426)) : (t > T(123) - 1 && t < T(131)) ? .35 : 0;
    const gold = (t > T(89) && t < T(111)) ? ramp(t, T(89), T(92)) * (1 - ramp(t, T(110), T(111))) : (t > T(951)) ? ramp(t, T(951), T(953)) : 0;
    P.sunL.intensity = 2.4 * (1 - night) + 1.6 * gold; P.moon.intensity = 1.8 * night; P.hemi.intensity = .9 - .55 * night;
    P.hemi.color.set(night > .5 ? '#6a7ae0' : '#9ab0ff');
    if (t > T(712) && t < T(723)) { const a = (t - T(712)) * 1.6; P.sunL.position.set(X.pal - 16 * Math.cos(a), 14, 2 + 10 * Math.sin(a)); } else P.sunL.position.set(X.pal - 16, 14, 2);
    if (t > T(716) && t < T(726)) { const d = ramp(t, T(716), T(723)); P.sunL.intensity *= 1 - .8 * d; P.hemi.intensity *= 1 - .6 * d; }
    for (const b of P.braz) { b.light.intensity = b.base * (1 + .12 * Math.sin(t * 17 + b.base)) * (night > .5 ? .9 : .7); b.flame.scale.set(1, 1 + .15 * Math.sin(t * 21 + b.base), 1); }
    P.candleL.intensity = (t > T(610) && t < T(632)) ? 2.4 * (1 + .1 * Math.sin(t * 23)) : 0;
    for (const f of P.candles) f.scale.y = 1 + .2 * Math.sin(t * 25 + f.position.x * 9);
    P.sun.material.color.setScalar(1 + 1.2 * gold + (t > T(105) && t < T(111) ? .8 * ramp(t, T(105), T(107)) : 0));
    const key = P.sunL.intensity > P.moon.intensity ? P.sunL.position : P.moon.position;
    const sh = night > .5 ? '#c8ccf0' : '#e6e1f4', lit = -1;
    tint[0] = tint[1] = 1 - .25 * night; tint[2] = 1 - .1 * night;
    look.tint = night > .5 ? [.86, .9, 1.12] : gold > 0 ? [1.08, 1.0, .9] : [1.02, 1, .97];
    const O = { key, shade: sh, lit };

    if (t < T(9) + .3) {                                   // INTRO: the boy wakes up in the king's bed
      put('kid', 7.15, .7, -3.0, { expr: t < T(3) ? 'neutral' : 'surprised', blink: t < T(3) - .05 ? 1 : bl(3, T(3)), look: .3, gazeY: -.4 }, { ...O, lie: true });
      look = { ...look, focus: cam.position.distanceTo(W0(6.1, .8, -3)), coc: 3, range: .5 };
    } else if (t < T(53)) {                                // INTRO: someone in the palace (night)
      if (t < T(46)) {
        const peek = ramp(t, T(30), T(33)) * (1 - ramp(t, T(41) + .3, T(44)));
        put('plotter', -5.2 + .75 * peek, 0, -.9, { expr: t > T(36) ? 'angry' : 'focused', look: .7, blink: bl(7, T(36)), armR: t > T(36) ? [150, -60] : [20, 30], propR: 'knife', lid: .45 }, { ...O, shade: '#a8acd8' });
      }
      if (t > T(46)) { put('kid', 0, .6, -5.7, { expr: 'neutral', blink: bl(2), look: 0 }, O); }
      look = { ...look, focus: cam.position.distanceTo(W0(-4.6, 1.4, -.8)), coc: 2, range: 1.2 };
    } else if (t < T(123)) {                               // THE CROWN
      const swap = T(74) + .1, kidName = t < swap ? 'prince' : 'kidCrown';
      const ex = t < T(57) ? 'neutral' : t < T(62) ? 'smile' : t < T(67) ? 'worried' : t < T(89) ? 'surprised' : t < T(111) ? 'proud' : t < T(114) ? 'grin' : 'worried';
      put(kidName, 0, 0, -2.2, { expr: ex, blink: bl(4, T(57), T(62), T(67), T(89), T(111), T(114)), look: t > T(62) && t < T(67) ? -.8 : .15, sweat: t > T(117) ? ramp(t, T(117), T(118)) : 0, armL: t > T(111) && t < T(114) ? [150, 30] : undefined }, O);
      if (t > T(53) && t < T(76)) {                        // the dead father on his bier; priests over him, then crowning the boy
        put('father', -5.25, .66, -2.5, { expr: 'neutral', blink: 1 }, { ...O, lie: true });
        put('priest2', -6.9, 0, -3.6, { expr: 'worried', blink: bl(5), look: .4 }, { ...O, pitch: .12 });
      }
      if (t > T(53) && t < T(62) || t > T(66) && t < T(89)) {
        const c = put('priest', -.75, 0, -3.0, { expr: 'focused', blink: bl(6), look: .5, noArmR: t > T(66) && t < swap + .3, noArmL: t > T(66) && t < swap + .3 }, O);
        if (t > T(66) && t < swap) {                       // the crown comes down onto the head
          const k = ramp(t, T(67), swap), top = cast[kidName].toWorld(0, 30);
          dyn.crown.visible = true; dyn.crown.position.copy(top).add(V(0, .65 * (1 - k) + .18, .02)); dyn.crown.lookAt(cam.position);
          dyn.armA.set(-1, dyn.crown.position.clone().add(V(-.2, -.05, 0)), { tint }); dyn.armA.set(1, dyn.crown.position.clone().add(V(.2, -.05, 0)), { tint });
          dyn.armA.set(1, dyn.crown.position.clone().add(V(.2, -.05, 0)), { tint });
        }
        void c;
      }
      if (t > T(53) && t < T(62)) put('priest2', .85, 0, -3.1, { expr: 'neutral', blink: bl(8), look: -.4 }, O);
      if (t > T(94)) for (const [i, c] of dyn.court.entries()) { c.visible = true; c.paint(Math.round(ramp(t, T(97) + i * .2, T(100) + i * .2) * 12), ramp(t, T(97) + i * .2, T(100) + i * .2)); }
      look = { ...look, focus: cam.position.distanceTo(t > T(62) && t < T(67) ? W0(-5.6, .9, -2.5) : t > T(105) && t < T(111) ? W0(0, 4, -7.9) : W0(0, 1.0, -2.2)), coc: 2.5, range: .8 };
      if (gold > 0) look.bloom = 1.0 + .5 * gold;
    } else if (t < T(131)) {                               // THE JOB: the priests wake the boy (dawn)
      put('kid', 7.15, .7, -3.0, { expr: t < T(130) ? 'neutral' : 'surprised', blink: t < T(130) ? 1 : bl(3, T(130)), look: .3 }, { ...O, lie: true });
      put('priest', 5.6, 0, -4.2, { expr: 'focused', blink: bl(6), look: .3, armR: [140, 20], propR: 'flashlight' }, O);
      put('priest2', 7.0, 0, -4.3, { expr: 'neutral', blink: bl(8), look: -.3 }, O);
      look = { ...look, focus: cam.position.distanceTo(W0(6.2, .8, -3)), coc: 2.5, range: .8 };
    } else if (t < T(461)) {                               // THE QUEEN (older now)
      const kingX = 0, kingZ = -5.8;
      put('king', kingX, .6, kingZ, { expr: t < T(398) ? 'proud' : t < T(401) ? 'surprised' : t < T(406) ? 'worried' : t < T(423) ? 'neutral' : 'focused', blink: bl(9, T(398), T(401), T(406), T(423)), look: t > T(386) && t < T(423) ? .5 : 0, sweat: t > T(401) && t < T(406) ? 1 : 0 }, O);
      if (t > T(386)) { const p = walk(t, T(386), T(390), V(4.5, 0, -2.5), V(1.1, .6, -5.0)); put('queen', p.x, p.y, p.z, { expr: t > T(398) && t < T(401) ? 'smile' : 'neutral', blink: bl(10, T(398)), look: -.5, bob: t < T(390) ? -Math.abs(Math.sin(t * 8)) * 8 : 0 }, O); }
      if (t > T(390) && t < T(423)) put('vizier', -1.6, 0, -3.8, { expr: t > T(406) ? 'proud' : 'smug', blink: bl(11, T(406)), look: .5, armR: t > T(392) && t < T(398) ? [100, 30] : undefined, propR: 'paper' }, O);
      if (t > T(430) && t < T(440)) { dyn.wives.visible = true; dyn.wives.paint(1, 0, 'stand'); dyn.wives.material.opacity = ramp(t, T(432), T(433)); }
      if (t > T(435) && t < T(441)) { dyn.sons.visible = true; dyn.sons.paint(1, 0, 'stand'); dyn.sons.material.opacity = ramp(t, T(437), T(438)); }
      if (t > T(438)) {
        put('tiye', -4.1, 0, .2, { expr: t > T(449) ? 'smug' : 'focused', blink: bl(12, T(449)), look: .6, lid: t > T(455) ? .5 : 0 }, O);
        put('pentawer', -3.4, 0, .45, { expr: 'neutral', blink: bl(13), look: .4 }, O);
      }
      if (t > T(416) && t < T(425)) { dyn.fill.position.set(X.pal - 6.6, 2.8, -3.5); dyn.fill.intensity = 5; }
    look = { ...look, focus: cam.position.distanceTo(t > T(418) && t < T(423) ? W0(-8.9, 2.5, -3.5) : t > T(438) ? W0(-4.1, 1.5, .2) : W0(.4, 1.8, -5.4)), coc: 2.2, range: 1.0 };
    } else if (t < T(470) + .3) {                          // THE WAR: the messenger bursts in
      put('king', 0, .6, -5.8, { expr: t < T(463) ? 'proud' : 'surprised', blink: bl(9, T(463)), look: .2 }, O);
      if (t > T(463)) { const p = walk(t, T(463), T(466), V(1.5, 0, 6.5), V(.6, 0, -3.6)); put('messenger', p.x, p.y, p.z, { expr: 'worried', blink: bl(14), look: -.3, sweat: 1, bob: t < T(466) ? -Math.abs(Math.sin(t * 11)) * 14 : 0, armL: [60, 40], armR: [60, 40] }, O); }
    } else if (t < T(632) + .3) {                          // THE PLOT (night)
      if (t < T(627)) {
        put('tiye', -4.1, 0, .2, { expr: t > T(602) ? 'smug' : 'focused', blink: bl(12, T(602)), look: t > T(602) && t < T(610) ? .8 : .6, lid: .3 }, { ...O, shade: '#b8bce8' });
        put('pentawer', -3.4, 0, .45, { expr: 'focused', blink: bl(13), look: t > T(602) && t < T(610) ? .9 : -.4 }, { ...O, shade: '#b8bce8' });
      }
      if (t > T(609) && t < T(627)) { dyn.plot.visible = true; dyn.plot.paint(Math.round(t * 2) % 2, 0, 'plot'); dyn.plot.material.opacity = ramp(t, T(610), T(612)); }
      if (t > T(615) && t < T(627)) put('magician', -6.3, 0, 3.6, { expr: 'focused', blink: bl(15), look: .4, armL: [90, 20], armR: [90, 20], rim: { color: '#ffb070', a: .35 } }, { ...O, shade: '#b8a8d8' });
      if (t > T(626)) {
        put('king', 7.1, .7, -3.0, { expr: 'neutral', blink: 1 }, { ...O, lie: true });
        const k = ramp(t, T(627), T(627) + .6);
        put('plotter', 5.3 + .6 * k, 0, -2.0, { expr: 'angry', blink: bl(16), look: .8, armR: [150 + 20 * k, -60], propR: 'knife' }, { ...O, shade: '#a8acd8' });
      }
      look = { ...look, focus: cam.position.distanceTo(t > T(615) && t < T(627) ? W0(-5.8, .9, 4.2) : t > T(626) ? W0(6.2, .9, -3) : W0(-4.1, 1.4, .2)), coc: 2.6, range: .9 };
      if (t > T(627) + .6 && t < T(632) + .3) look.tint = [.4, .42, .6];
    } else if (t < T(707) - .2) {                          // the murdered king's empty bed, his family in the door, the king who never sleeps
      if (t > T(694) && t < T(698)) { put('tiye', -1.4, 0, 5.2, { expr: 'smug', blink: bl(12), look: -.3 }, { ...O, shade: '#9a9cd0', tint: [.55, .55, .75] }); put('pentawer', -.6, 0, 5.4, { expr: 'smug', blink: bl(13), look: -.4 }, { ...O, shade: '#9a9cd0', tint: [.55, .55, .75] }); }
      if (t > T(697)) put('king', 7.1, .7, -3.0, { expr: 'stare', blink: 0, look: .3, gazeX: .2 }, { ...O, lie: true });
      look = { ...look, focus: cam.position.distanceTo(W0(6.1, .85, -3)), coc: 2.4, range: 1 };
    } else if (t < T(732) + .3) {                          // THE END: the long rule, the death; Tutankhamun in the light
      if (t < T(723)) put('king', 0, .6, -5.8, { expr: t < T(716) ? 'proud' : 'worried', blink: bl(9, T(716)), look: 0, lean: t > T(720) ? -ramp(t, T(720), T(723)) * 12 : 0 }, O);
      else if (t < T(726)) put('king', 1.0, .62, -5.6, { expr: 'neutral', blink: 1 }, { ...O, lie: true });
      if (t > T(724)) put('kid', 0, 0, -2.2, { expr: 'smile', blink: bl(2), look: 0, rim: { color: '#ffd890', a: .45 } }, { ...O, tint: [1.05, 1.02, .95] });
      look = { ...look, focus: cam.position.distanceTo(t > T(724) ? W0(0, 1, -2.2) : W0(0, 1.9, -5.8)), coc: 2.2, range: 1 };
    } else {                                               // the outro: the boy in the golden light, then the empty throne
      if (t < T(957)) put('kid', 0, 0, -2.2, { expr: 'smile', blink: bl(2), look: 0, rim: { color: '#ffd890', a: .45 } }, O);
      look = { ...look, focus: cam.position.distanceTo(W0(0, 1.4, -6.7)), coc: 2, range: 1.4, bloom: 1.25 };
    }
  }

  // ================================================================ TEMPLE
  if (set === 'tem') {
    const P = sets.tem;
    const fail = t > T(159) && t < T(174) ? ramp(t, T(160), T(165)) : 0;
    P.sunDisc.position.y = 1.2 - 3.4 * fail; P.sunL.intensity = 3.2 * (1 - .9 * fail); P.hemi.intensity = .75 - .35 * fail; P.sky.material.color.setScalar(1 - .7 * fail);
    for (const b of P.braz) { b.light.intensity = b.base * (1 + .12 * Math.sin(t * 17 + b.base)); b.flame.scale.set(1, 1 + .15 * Math.sin(t * 21 + b.base), 1); }
    if (t > T(523) && t < T(561)) { dyn.fill.position.set(X.tem - 4.4, 3.6, -1.2); dyn.fill.intensity = 6; }
    P.offer.scale.setScalar(t < T(135) ? .001 : ramp(t, T(135) + .2, T(135) + .7));
    const O = { key: P.sunL.position, shade: '#e6e1f4', lit: 1 };
    if (t < T(180) + 3 && t > T(131) - .5) {
      if (t < T(133)) put('kid', -1.85, 0, -2.6, { expr: 'focused', blink: bl(3), look: -.6, armL: [70, 30], armR: [40, 40] }, O);
      else if (t < T(135)) put('kid', 1.5, 0, -4.2, { expr: 'neutral', blink: t > T(133) + .4 ? 1 : bl(3), look: .5, armL: [150, 10], armR: [150, 10] }, { ...O, pitch: .3 });
      else if (t < T(140)) put('kid', -.95, 0, -3.8, { expr: 'proud', blink: bl(3), look: .6, armR: [80, 10] }, O);
      else put('kid', 0, 0, -3.4, { expr: t > T(159) ? 'worried' : 'neutral', blink: bl(3, T(159)), look: 0, sweat: t > T(174) ? 1 : 0 }, O);
    }
    look = { ...look, focus: cam.position.distanceTo(t > T(138) && t < T(153) ? V(X.tem + 6.9, 3.4, -1.5) : t > T(524) - 1 && t < T(560) + 1 ? V(X.tem - 6.9, 3.4, -.5) : V(X.tem, 1.0, -3.4)), coc: 2.2, range: 1.4 };
    look.tint = fail > .5 ? [.8, .85, 1.1] : [1.04, 1.0, .95];
  }

  // ================================================================ VALLEY
  if (set === 'val') {
    const P = sets.val, night = t > T(230) - .4 && t < T(240) ? 1 : 0, dusk = t > T(803) - 1 && t < T(816) ? 1 : 0;
    P.sky.visible = !night; P.skyN.visible = !!night; P.sunL.intensity = night ? 0 : dusk ? 1.6 : 3.0; P.moon.intensity = night ? 1.6 : 0; P.hemi.intensity = night ? .35 : .9;
    P.torch.intensity = night ? 3.2 * (1 + .12 * Math.sin(t * 19)) : 0; P.torchFl.visible = !!night;
    const dig = (t * .9) % 1;
    P.workers[0].paint(Math.round(dig * 12), dig, 'dig'); P.workers[1].paint(Math.round(dig * 8), dig, 'carry');
    P.workers[0].visible = P.workers[1].visible = !night && t < T(803);
    P.robbers.visible = !!night; P.robbers.position.z = 12.4 + ramp(t, T(235), T(240)) * 2.2; P.robbers.paint(Math.round(t * 3) % 2, (t * 1.5) % 1, 'carry');
    for (const [i, c] of P.gold.entries()) c.visible = night && t < T(235) + i * .12;
    P.rubble[0].visible = t > T(240) - .1 && t < T(803); P.rubble[0].scale.set(1, .5 + 1.2 * ramp(t, T(240), T(246)) * (t < T(803) ? 1 : 0), 1); P.rubble[0].position.set(-5.2, 0, -3.0);
    P.coffin.visible = t > T(803) - .5; if (P.coffin.visible) { const k = ramp(t, T(803), T(816)); P.coffin.position.set(-1.0 - 4.4 * k, 0, -3); P.bearers.paint(Math.round(t * 4) % 3, (t * 1.2) % 1, 'carry'); }
    const O = { key: night ? P.moon.position : P.sunL.position, shade: night ? '#b8c0f0' : '#e6e1f4', lit: 1 };
    if (t > T(197) && t < T(209) || t > T(252) && t < T(276)) put('kid', -3.8, 0, -2.2, { expr: t > T(255) ? 'worried' : 'focused', blink: bl(3, T(255)), look: -.7 }, O);
    look.tint = night ? [.8, .86, 1.15] : dusk ? [1.1, .92, .85] : [1.04, 1.0, .95];
    look = { ...look, focus: cam.position.distanceTo(V(X.val - 5, 1.2, -3)), coc: t > T(209) && t < T(230) ? .4 : 2, range: 2 };
  }

  // ================================================================ NILE
  if (set === 'nil') {
    const P = sets.nil;
    const drought = (t > T(167) - .5 && t < T(174) + .5) || (t > T(300) && t < T(358)) ? 1 : 0;
    const chaos = t > T(172) - .1 && t < T(174) + .3 ? 1 : 0;
    // the water: normal -.3; flood +.03 (T281-T286); low -.62 in the drought; rises at T362
    let wy = -.3;
    if (t > T(281) && t < T(300)) wy = lerp(-.3, .04, ramp(t, T(281), T(284))) - .34 * ramp(t, T(290), T(296));
    if (drought) wy = t > T(300) ? lerp(-.3, -.66, ramp(t, T(303), T(305))) : -.66;
    if (t > T(358)) wy = lerp(-.66, .04, ramp(t, T(362), T(364))) - .34 * ramp(t, T(367), T(372));
    if (t < T(53)) wy = -.3;
    P.water.position.y = wy; P.water.material.map.offset.x = t * .02;
    P.fieldD.material.opacity = t > T(167) - .5 && t < T(174) + .5 ? 1 : t > T(300) && t < T(362) ? ramp(t, T(307), T(309)) : t > T(362) ? 1 - ramp(t, T(362), T(365)) : 0;
    P.sky.visible = !chaos; P.skyR.visible = !!chaos;
    P.sunL.intensity = chaos ? 1.2 : drought ? 3.6 : 3.0; P.sunL.color.set(drought ? '#ffd8a0' : '#fff0c8'); P.hemi.intensity = chaos ? .5 : 1.0;
    for (const [i, c] of P.newCols.entries()) c.scale.y = t < T(348) ? .001 : Math.max(.001, ramp(t, T(348) + i * .2, T(350) + i * .2));
    P.heap.scale.setScalar(t < T(352) ? (t < T(53) ? 1 : .35) : .35 + .9 * ramp(t, T(352), T(355)));
    P.heap.material.emissive.set(t < T(53) || t > T(868) - 1 && t < T(871) ? '#a07a20' : '#6a4a10');
    // the crowds: kneel (intro), work, sad, angry, cheer
    let pose = 'stand', k = (t * .8) % 1;
    if (t < T(18)) { pose = 'kneel'; k = ramp(t, T(9) + .2, T(12)); }
    else if (t > T(286) && t < T(300)) pose = 'dig';
    else if (t > T(310) && t < T(314)) pose = 'sad';
    else if (t > T(314) && t < T(337)) pose = 'angry';
    else if (t > T(365) && t < T(383)) pose = 'cheer';
    else if (drought) pose = 'sad';
    for (const c of [P.crowd, P.crowd2]) { c.visible = t < T(868) - 1 && !(t > T(281) - .2 && t < T(295)); c.paint(pose + Math.round(k * 12), k, pose); }
    const O = { key: P.sunL.position, shade: '#e6e1f4', lit: -1 };
    const onKiosk = (t < T(29)) || (t > T(276) - .5 && t < T(383));
    if (onKiosk) {
      const ex = t < T(29) ? 'proud' : t < T(314) ? 'neutral' : t < T(325) ? 'worried' : t < T(337) ? 'surprised' : t < T(358) ? 'focused' : t < T(370) ? 'proud' : t < T(380) ? 'smug' : 'worried';
      const pray = t > T(345) && t < T(348);
      put('kid', 4.5, .9, 1.6, { expr: ex, blink: bl(3, T(314), T(325), T(337), T(358), T(370), T(380)), look: t > T(314) && t < T(337) ? -.4 : .2, sweat: t > T(325) && t < T(337) ? 1 : 0, armL: pray ? [150, 10] : t < T(18) ? [100, 20] : undefined, armR: pray ? [150, 10] : undefined }, { ...O, pitch: pray ? .25 : 0 });
    }
    look.tint = chaos ? [1.15, .8, .78] : drought ? [1.1, 1.0, .86] : [1.02, 1.0, .97];
    if (chaos) look.flash = Math.sin(t * 9) > .93 ? .35 : 0;
    look = { ...look, focus: cam.position.distanceTo(onKiosk && cp.pos ? V(X.nil + 4.5, 1.9, 1.6) : V(X.nil + 1.8, 1.0, 3.6)), coc: 1.2, range: 3 };
  }

  // ================================================================ BATTLE
  if (set === 'bat') {
    const P = sets.bat;
    const drive = ramp(t, T(503), T(524)), cx = t < T(503) ? 2.2 : t < T(560) - 1 ? 2.2 + 26 * drive : 28.2; dyn.charX = cx;
    P.char.position.set(cx, 0, 2);
    { const f = ramp(t, T(505) - .6, T(505) + .2) * (1 - ramp(t, T(523) - .2, T(524) - .15)), sur = ramp(t, T(514), T(515)) * (1 - ramp(t, T(518) + .3, T(519) + .3));
      if (f > 0) { const pos = V(X.bat + cx + lerp(3.4, 1.0, sur), lerp(2.0, 6.5, sur), lerp(8.2, 9.5, sur)), lk = V(X.bat + cx + lerp(.6, 1.2, sur), lerp(1.3, .3, sur), 2);
        cam.position.lerp(pos, f); cam.lookAt(cp.look.clone().lerp(lk, f)); cam.fov = lerp(cam.fov, lerp(40, 48, sur), f); cam.updateProjectionMatrix(); } } for (const w of P.wheels) w.rotation.z = -t * (t > T(503) && t < T(524) ? 9 : 0);
    for (const h of P.horses) { h.paint(Math.round(t * (t > T(503) && t < T(524) ? 12 : 0)) % 12, (t * (t > T(503) && t < T(524) ? 1.6 : 0)) % 1); }
    // the enemy armies: march toward the camera early, close in on the chariot, then fall back
    const close = ramp(t, T(514), T(518)), out = ramp(t, T(518), T(523));
    P.army[0].position.set(cx + 3 - 1.5 * close + 4 * out, .9, -6 + 3.5 * close - 3 * out); P.army[0].rotation.y = .1;
    P.army[1].position.set(t < T(503) ? 0 : cx - 2 + 2 * close - 4 * out, .9, t < T(503) ? -14 + ramp(t, T(470), T(477)) * 4 : 8.5 - 2.5 * close + 3 * out); P.army[1].rotation.y = t < T(503) ? 0 : Math.PI;
    for (const a of P.army) { a.visible = (t > T(470) - .5 && t < T(477) + 1) || (t > T(503) && t < T(560)); a.paint(Math.round(t * 6) % 12, (t * .8) % 1, 'march'); }
    P.army[0].visible = P.army[0].visible && t > T(503);
    for (const [i, a] of P.arrows.entries()) { const u = (t - T(518) - i * .14) / .6; a.visible = u > 0 && u < 1 && t < T(524); if (a.visible) { const side = i % 2 ? 1 : -1; a.position.set(cx + .4 + u * 5 * (i % 3 ? 1 : -.4), 1.8 + Math.sin(u * 3) * .8, 2 + side * u * 6); a.rotation.y = side * .8; } }
    const O = { key: P.sunL.position, shade: '#e8d8f0', lit: -1, rim: { color: '#ffb070', a: .35 } };
    if (t > T(470) + .3) {
      dyn.soldiers.visible = t > T(477) - .5 && t < T(492); dyn.soldiers.paint(1, 0, 'stand');
      const inChar = t > T(491);
      const kp = inChar ? V(cx - .2, .76, 2.15) : walk(t, T(490), T(491), V(0, 0, 2), V(cx - .2, .76, 2.15));
      put('king', kp.x, kp.y, kp.z, { expr: t > T(514) && t < T(518) ? 'worried' : t > T(518) && t < T(560) ? 'angry' : 'proud', blink: bl(9, T(514), T(518)), look: .6, armL: t > T(487) && t < T(490) ? [160, 0] : undefined, noArmR: inChar, rim: O.rim }, O);
      if (inChar) {                                      // the bow in the king's right hand
        const hand = cast.king.toWorld(150, 420, .2); P.bow.visible = true; P.bow.position.copy(hand); P.bow.rotation.set(0, Math.atan2(cam.position.x - hand.x, cam.position.z - hand.z) + Math.PI / 2, t > T(518) && t < T(524) ? -.2 : .1);
        dyn.armK.set(1, hand, { tint });
        put('driver', cx + .25, .76, 1.85, { expr: t > T(514) && t < T(518) ? 'worried' : 'focused', blink: bl(17), look: .8, armL: [70, 20], armR: [70, 20], rim: O.rim }, O);
      }
    }
    look.tint = [1.08, .96, .9];
    look = { ...look, focus: cam.position.distanceTo(V(X.bat + cx, 1.4, 2)), coc: 1.8, range: 2.4 };
  }

  // ================================================================ LAB (2012) and the museum desk
  if (set === 'lab') {
    const P = sets.lab;
    P.table.position.x = -1.8 + 1.9 * ramp(t, T(660) + .3, T(666));
    P.scan.paint(Math.round(lin(t, T(674), T(676)) * 20) + 100 * Math.round(lin(t, T(679), T(681)) * 10), lin(t, T(674), T(676)), ramp(t, T(679), T(681)));
    P.lampL.intensity = t < T(660) ? 4.5 : 1.2; P.key.intensity = t < T(660) ? 1.0 : 3.0; P.hemi.intensity = t < T(660) ? .45 : 1.0;
    const O = { key: P.key.position, shade: '#dfe4f6', lit: -1 };
    if (t > T(659)) { put('sci', -.6, 0, -1.6, { expr: t > T(674) ? 'surprised' : 'focused', blink: bl(18, T(674)), look: .5, armR: [80, 20] }, O); put('sci2', -3.2, 0, -4.4, { expr: t > T(674) ? 'surprised' : 'focused', blink: bl(19, T(674)), look: .4 }, O); }
    look.tint = [.96, 1.0, 1.08];
    look = { ...look, focus: cam.position.distanceTo(t < T(660) ? V(X.lab - 5, .85, 1.5) : t < T(667) ? V(X.lab, 1, -3) : V(X.lab - 2.2, 1.9, -5.55)), coc: 2.4, range: .8 };
  }

  // ================================================================ EMBALM
  if (set === 'emb') {
    const P = sets.emb;
    for (const b of P.braz) { b.light.intensity = b.base * (1 + .14 * Math.sin(t * 17 + b.base)); b.flame.scale.set(1, 1 + .18 * Math.sin(t * 23 + b.base), 1); }
    const wrapped = t > T(793) + .4;
    P.salt.scale.set(1.05, .01 + .42 * ramp(t, T(780), T(782)) * (1 - ramp(t, T(793), T(793) + .4)), .36);
    for (const [i, j] of P.jars.entries()) j.lid.position.y = .3 + .25 * (1 - ramp(t, T(761) + .5 + i * .45, T(761) + .8 + i * .45));
    for (const r of P.rolls) r.rotation.x = wrapped ? t * 6 : 0;
    if (!P.mummy.userData.basic) { P.mummy.userData.basic = 1; P.mummy.material = new THREE.MeshBasicMaterial({ map: P.mummy.material.map, transparent: true, alphaTest: .05, side: THREE.DoubleSide, color: new THREE.Color(.85, .78, .72) }); P.mummy.layers.set(1); }
    P.mummy.visible = wrapped; P.mummy.rotation.set(0, 0, 0); P.mummy.scale.set(-1, 1, 1); P.mummy.position.set(0, .63 + .33, -1.55);
    const O = { key: P.braz[0].light.getWorldPosition(new THREE.Vector3()), shade: '#d8c8e8', lit: -1, rim: { color: '#ffb070', a: .3 } };
    if (!wrapped) put('king2', .95, .66, -1.6, { expr: 'neutral', blink: 1 }, { ...O, lie: true });
    const hookOn = t > T(748) && t < T(761);
    put('embalmer', .9, 0, -2.6, { look: -1, blink: 0, noArmR: hookOn, armL: t > T(793) ? [90, 30] : [40, 30] }, O);
    if (hookOn) {
      const nose = lieW(cast.king2, 0, 160, .05), k = Math.sin(lin(t, T(749), T(760)) * Math.PI);
      const tip = nose.clone().add(V(-.12 + .1 * k, .05, .02)); P.hook.visible = true; P.hook.position.copy(tip.clone().add(V(0, .5, 0))); P.hook.rotation.set(0, 0, -.5);
      dyn.armE.set(1, tip.clone().add(V(.06, .5, 0)), { tint });
    }
    P.heart.visible = t > T(778) - .1 && t < T(793) + .4; if (P.heart.visible) { const c = lieW(cast.king2, 0, 470, .08); P.heart.position.copy(c); P.heart.lookAt(cam.position); P.heart.scale.setScalar(1 + .15 * Math.max(0, Math.sin(t * 7))); }
    look.tint = [1.06, .96, .98];
    look = { ...look, focus: cam.position.distanceTo(V(X.emb - .2, .9, -1.6)), coc: 2.4, range: .8 };
  }

  // ================================================================ JUDGE
  if (set === 'jud') {
    const P = sets.jud;
    for (const b of P.braz) { b.light.intensity = b.base * (1 + .12 * Math.sin(t * 17 + b.base)); b.flame.scale.set(1, 1 + .15 * Math.sin(t * 21 + b.base), 1); }
    let tilt = 0;
    if (t > T(843) && t < T(851)) tilt = .22 * ramp(t, T(843) + .3, T(845));
    else if (t > T(851) && t < T(868)) tilt = -.26 * ramp(t, T(851) + .3, T(853));
    else if (t > T(877)) tilt = .02 * Math.sin(t * 2);
    P.beam.rotation.z = tilt; for (const pg of P.pans) pg.rotation.z = -tilt;
    P.heart.visible = t > T(821) + .4; P.heart.lookAt(cam.position); P.feather.lookAt(cam.position);
    if (t > T(851) && t < T(866)) { dyn.fill.position.set(X.jud - 1.2, 2.4, -.6); dyn.fill.intensity = 4; dyn.fill.color.set('#c8d0ff'); } else dyn.fill.color.set('#ffe0b0');
    P.ammit.visible = t > T(851) && t < T(868); if (P.ammit.visible) { const lunge = ramp(t, T(851) + .5, T(851) + 1.0); P.ammit.position.set(-3.6 + 1.6 * lunge, 1.1, -2.2); P.ammit.paint(Math.round(lunge * 10), Math.max(0, Math.sin(lin(t, T(851) + .5, T(864)) * Math.PI * 3))); P.ammit.lookAt(cam.position); }
    const dark = t > T(864) && t < T(868) ? ramp(t, T(864), T(865)) : 0;
    P.key.intensity = 3.4 * (1 - .85 * dark) + (t > T(843) && t < T(851) ? 1.5 : 0); P.hemi.intensity = .8 * (1 - .7 * dark);
    const O = { key: P.key.position, shade: '#d8d0f0', lit: 1, rim: { color: '#ffd890', a: .25 } };
    if (t < T(864) || t > T(877)) put('king2', 1.3, 0, -.4, { expr: t > T(851) && t < T(864) ? 'worried' : t > T(843) && t < T(851) ? 'smile' : 'neutral', blink: bl(9, T(843), T(851)), look: -.6, sweat: t > T(851) && t < T(864) ? 1 : 0 }, O);
    put('judge', 2.5, 0, -2.0, { look: -1, blink: 0, armR: [70, 30] }, O);
    look.tint = [.96, .94, 1.1];
    if (t > T(843) && t < T(845)) look.bloom = 1.4;
    look = { ...look, focus: cam.position.distanceTo(V(X.jud, 1.8, -3)), coc: 2.2, range: 1.2 };
  }

  // ================================================================ TOMB (1922)
  if (set === 'tmb') {
    const P = sets.tmb;
    const O = { key: P.candleL.position, shade: '#d8c8e0', lit: -1, rim: { color: '#ffb070', a: .45 } };
    put('carter', .55, 0, 3.15, { expr: t > T(905) ? 'surprised' : 'focused', blink: bl(20, T(905)), look: -.7, noArmR: true }, O);
    const hand = cast.carter.toWorld(-40, 330, .25).add(V(-.18, 0, -.25));
    P.candle.visible = true; P.candle.position.copy(hand); P.flame.scale.y = 1 + .2 * Math.sin(t * 23);
    P.candleL.position.copy(hand).add(V(0, .16, 0)); P.candleL.intensity = 2.6 * (1 + .08 * Math.sin(t * 19));
    dyn.armC.set(1, hand.clone().add(V(0, -.02, 0)), { tint });
    P.inner.intensity = cam.position.z < 2.2 ? 1.8 + (t > T(934) ? .8 * ramp(t, T(934), T(937)) : 0) : .3;
    look.tint = [1.06, .98, .92];
    look = { ...look, focus: cam.position.z > 2.2 ? cam.position.distanceTo(V(X.tmb + .3, 1.65, 2.7)) : cam.position.distanceTo(V(X.tmb - 1.2, 1.2, -3.4)), coc: 2.2, range: 1 };
    if (t > T(934)) look.bloom = 1.0 + .4 * ramp(t, T(934), T(937));
  }

  dyn.dust.update(t); dyn.drops.update(t);
  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (look.flash || 0) + (t >= T(627) + .6 && t < T(627) + .6 + 2 / FPS ? .5 : 0) + (t >= T(683) && t < T(683) + 2 / FPS ? .3 : 0) + (t >= T(325) && t < T(325) + 2 / FPS ? .25 : 0);
  look.captions = false;
  return look;
}

// ---------------------------------------------------------------- OVERLAY: chapter titles, stamps, labels, captions, the end poll
const CHAP = [[53, 'THE CROWN'], [123, 'THE JOB'], [195, 'THE TOMB'], [276, 'THE RIVER'], [383, 'THE QUEEN'], [461, 'THE WAR'], [580, 'THE PLOT'], [707, 'THE END'], [816, 'THE SCALE'], [888, 'THE BOY KING']];
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
  const stamp = (text, a0, a1, { y = .14, size = 64, col = '#ffd23a', x = .5 } = {}) => {
    if (t < a0 || t > a1) return; const a = Math.min(1, (t - a0) * 6, (a1 - t) * 5), sc = 1 + .2 * Math.max(0, 1 - (t - a0) * 6);
    g.save(); g.globalAlpha = a; g.translate(Wd * x, H * y); g.scale(sc, sc); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#1a1020'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore();
  };
  // chapter titles: an Egyptian gold bar with the chapter name
  for (const [i, name] of CHAP) {
    const t0 = T(i) + .15, u = (t - t0) / 2.4; if (u < 0 || u > 1) continue;
    const a = Math.min(1, u * 8, (1 - u) * 6); g.save(); g.globalAlpha = a; g.font = `900 ${58 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(name).width + 120 * s, y = H * .12;
    g.fillStyle = 'rgba(20,16,40,.82)'; g.fillRect(Wd / 2 - tw / 2, y - 48 * s, tw, 96 * s);
    g.fillStyle = PAL.gold; g.fillRect(Wd / 2 - tw / 2, y - 48 * s, tw, 8 * s); g.fillRect(Wd / 2 - tw / 2, y + 40 * s, tw, 8 * s);
    g.fillStyle = '#3aa8a0'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(Wd / 2 + sx * (tw / 2 - 30 * s), y, 12 * s, 0, 6.29); g.fill(); }
    g.fillStyle = '#ffe08a'; g.fillText(name, Wd / 2, y + 3 * s); g.restore();
  }
  // the title of the video after the hook
  if (t > T(46) && t < T(53)) {
    const a = Math.min(1, (t - T(46)) * 3, (T(53) - t) * 4);
    g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [txt, y, sz, col] of [['WHAT IF YOU', .34, 70, '#ffffff'], ['RULED EGYPT?', .48, 130, '#ffd23a']]) { g.font = `900 ${sz * s}px ${FONT}`; g.lineWidth = sz * s * .18; g.strokeStyle = '#1a1020'; g.lineJoin = 'round'; g.strokeText(txt, Wd / 2, H * y); g.fillStyle = col; g.fillText(txt, Wd / 2, H * y); }
    g.restore();
  }
  stamp('AGE 9', T(53) + .1, T(57), { y: .3 });
  stamp('SOUTH', T(81) + .1, T(85), { x: .38, y: .3, size: 56, col: '#ffffff' }); stamp('NORTH', T(85), T(89), { x: .62, y: .3, size: 56, col: '#ff6070' });
  stamp('ORDER', T(150), T(153) + .5, { x: .3, y: .3, size: 70 }); stamp('BALANCE', T(151), T(153) + .5, { x: .5, y: .3, size: 70 }); stamp('TRUTH', T(152), T(153) + .5, { x: .7, y: .3, size: 70 });
  stamp('YEAR 3', T(276), T(281), { y: .3 }); stamp('YEAR 5', T(461) + .1, T(463) + .4, { y: .3 });
  stamp('TUTANKHAMUN', T(418) + .2, T(423), { y: .3, size: 56 }); stamp('BATTLE OF KADESH', T(503) + .2, T(514), { y: .3, size: 56 });
  stamp('RAMESSES III', T(593) - .2, T(602), { y: .3, size: 56 }); stamp('TIYE', T(600), T(602) + .5, { x: .3, y: .45, size: 52, col: '#e8a0e0' }); stamp('PENTAWER', T(605), T(610), { x: .62, y: .45, size: 52, col: '#e8a0e0' });
  stamp('2012', T(660) + .2, T(667), { y: .3, size: 80 }); stamp('40 DAYS', T(780) + .3, T(788), { y: .3 }); stamp('70 DAYS', T(788), T(793), { y: .3 });
  stamp('1922', T(899) - .3, T(909), { y: .3, size: 80 }); stamp('DIED AT ~19', T(725) + .3, T(732), { y: .3, size: 56 });
  // the mid-video call, at peak curiosity (~70 %), and the end: poll + subscribe
  drawCta(g, t, TE(703) + .1, Wd, H, 'Subscribe, it gets stranger', { y: .22 });
  drawPoll(g, t, T(957), DUR - .3, Wd, H, 'Would you still want the throne?', { y: .18, hi: [t > T(963) && t < T(964) ? 1 : 0, 0] });
  if (t > T(968)) {
    const k = Math.min(1, (t - T(968)) / .35), pop = k < 1 ? 1 + .25 * Math.sin(k * Math.PI) : 1 + .04 * Math.sin((t - T(968)) * 6);
    const bw = 420 * s * pop, bh = 104 * s * pop, x = Wd / 2 - bw / 2, y = H * .66 - bh / 2;
    g.save(); g.globalAlpha = Math.min(1, k * 1.5); g.fillStyle = '#e8283a'; g.beginPath(); g.roundRect(x, y, bw, bh, 20 * s); g.fill(); g.strokeStyle = '#2a1a2c'; g.lineWidth = 6 * s; g.stroke();
    g.fillStyle = '#fff'; g.font = `900 ${50 * s * pop}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SUBSCRIBE', Wd / 2, y + bh / 2 + 2 * s); g.restore();
    for (const [i, e] of ['ROME?', 'VIKINGS?', 'AZTECS?'].entries()) stamp(e, T(968) + .3 + i * .35, DUR, { x: .25 + i * .25, y: .48, size: 50, col: '#ffffff' });
  }
  drawCaption(g, groups, t, Wd, H, CAPTION);
  void D;
}

// ---------------------------------------------------------------- THUMBNAILS (render.mjs --thumb --nocap --stills=0.5,1.5,2.5)
//  t < 1: the crowned boy, scared, and the hooded man with the knife right behind him (gold day light)
//  t < 2: the same, tighter, from the other side;  t >= 2: the boy on the throne, the knife man in the dark pillar shadow
function thumbFrame(t, ctx) {
  if (t >= 3) return thumbWives(t, ctx);
  const { cam } = ctx, v = t < 1 ? 0 : t < 2 ? 1 : 2;
  for (const k of SETS) { const P = sets[k]; const on = k === 'pal'; P.g.visible = on; for (const l of P.lights) l.visible = on; }
  for (const c of Object.values(cast)) c.hide();
  for (const a of [dyn.armA, dyn.armB, dyn.armK, dyn.armE, dyn.armC]) a.hide();
  for (const c of [...dyn.court, dyn.wives, dyn.sons, dyn.plot, dyn.soldiers]) c.visible = false;
  dyn.crown.visible = false; dyn.fill.intensity = 0;
  const P = sets.pal; P.sunL.intensity = 3.0; P.moon.intensity = 0; P.hemi.intensity = .8; P.candleL.intensity = 0;
  for (const b of P.braz) b.light.intensity = b.base;
  const key = P.sunL.position;
  const kid = [0, 0, -2.2], man = v === 0 ? [.72, 0, -3.05] : v === 1 ? [.8, 0, -3.3] : [.6, 0, -3.0];
  stand(cast.kidCrown, kid[0], kid[1], kid[2], cam, [1, 1, 1], v < 2 ? 1.0 : 1);
  stand(cast.plotter, man[0], man[1], man[2], cam, [.62, .58, .78], 1);
  const camP = v === 0 ? [-.2, 1.05, -.9] : v === 1 ? [-.3, .95, -.35] : [-.2, 1.05, -.9];
  const lookP = v === 0 ? [-.25, 1.2, -2.6] : v === 1 ? [.45, 1.25, -2.8] : [.02, 1.2, -2.6];
  cam.position.set(camP[0], camP[1], camP[2]); cam.lookAt(lookP[0], lookP[1], lookP[2]); cam.fov = v === 0 ? 36 : v === 1 ? 46 : 37; cam.updateProjectionMatrix();
  stand(cast.kidCrown, kid[0], kid[1], kid[2], cam, [1, 1, 1], 1);
  stand(cast.plotter, man[0], man[1], man[2], cam, [.62, .58, .78], 1.12);
  cast.kidCrown.show(); cast.plotter.show();
  cast.kidCrown.draw({ expr: 'surprised', blink: 0, look: v === 1 ? 0 : .75, sweat: 1, lit: -1, rim: { color: '#ffd890', a: .5 } });
  cast.plotter.draw({ expr: 'angry', blink: 0, look: -.6, lid: .35, armR: [160, -70], propR: 'knife', lit: -1, shade: '#8a7ab8', rim: { color: '#ff5040', a: .55 } });
  cast.kidCrown.castFrom(key); cast.plotter.castFrom(key);
  dyn.dust.update(-1); dyn.drops.update(-1);
  return { focus: cam.position.distanceTo(V(kid[0], kid[1] + 1, kid[2])), coc: 3.2, range: .7, sat: 1.25, lift: [.04, .03, .06], bloom: 1.1, vignette: .5, tint: [1.1, 1.0, .9], captions: false };
}
// t >= 3: "5 WIVES. 1 SECRET PLAN." The crowned boy in front (scared), five queens behind him in bright gold day light,
// four smiling sweetly, one (Tiye, purple) with a sly smirk, half in shadow. The left third stays free for the title.
const WIFE_LOOKS = [
  { hat: 'bob', hatBack: true, hatColor: '#efc24a', cloth: '#f8f2e4', clothDark: '#d8ccb4', usekh: true, height: 1.62, body: 'robe', earrings: '#efc24a', collar: false },
  { hat: 'bob', hatBack: true, hatColor: '#2a2236', cloth: '#e8c8d8', clothDark: '#c4a0b4', usekh: true, height: 1.6, body: 'robe', earrings: '#efc24a', collar: false },
  { hat: 'bob', hatBack: true, hatColor: '#3a2a20', cloth: '#d8e8f0', clothDark: '#a8c0cc', usekh: true, height: 1.66, body: 'robe', earrings: '#efc24a', collar: false },
  { hat: 'bob', hatBack: true, hatColor: '#c8a040', cloth: '#f0e0c0', clothDark: '#cdb890', usekh: true, height: 1.63, body: 'robe', earrings: '#efc24a', collar: false },
];
function thumbWives(t, ctx) {
  const { cam, scene } = ctx;
  for (const k of SETS) { const P = sets[k]; const on = k === 'pal'; P.g.visible = on; for (const l of P.lights) l.visible = on; }
  for (const c of Object.values(cast)) c.hide();
  for (const a of [dyn.armA, dyn.armB, dyn.armK, dyn.armE, dyn.armC]) a.hide();
  for (const c of [...dyn.court, dyn.wives, dyn.sons, dyn.plot, dyn.soldiers]) c.visible = false;
  dyn.crown.visible = false; dyn.fill.intensity = 0;
  const P = sets.pal; P.sunL.intensity = 3.4; P.moon.intensity = 0; P.hemi.intensity = 1.05; P.candleL.intensity = 0;
  for (const b of P.braz) b.light.intensity = b.base;
  const key = P.sunL.position;
  dyn.tw ||= WIFE_LOOKS.map(l => new Toon(l, scene));
  const kid = [.7, 0, -1.6];
  cam.position.set(-.35, 1.55, -.05); cam.lookAt(.35, 1.05, -3.0); cam.fov = 48; cam.updateProjectionMatrix();
  stand(cast.kidCrown, ...kid, cam, [1, 1, 1], 1); cast.kidCrown.show();
  cast.kidCrown.draw({ expr: 'surprised', blink: 0, look: -.35, sweat: 1, lit: -1, rim: { color: '#ffd890', a: .5 } });
  cast.kidCrown.castFrom(key);
  const W5 = [[.3, -3.45], [.85, -3.7], [1.45, -3.7], [2.0, -3.45]];
  dyn.tw.forEach((w, i) => { stand(w, X.pal + W5[i][0], 0, W5[i][1], cam, [1, 1, 1], 1); w.show();
    w.draw({ expr: 'smile', blink: 0, look: (kid[0] - W5[i][0]) * .4, lit: -1, rim: { color: '#ffe0a0', a: .35 } }); w.castFrom(key); });
  stand(cast.tiye, X.pal + 2.0, 0, -2.3, cam, [.78, .7, .9], 1); cast.tiye.show();
  cast.tiye.draw({ expr: 'smug', blink: 0, look: -.7, gazeX: -1, lid: .5, lit: -1, shade: '#8a6ab0', rim: { color: '#c060ff', a: .55 }, shush: 1, noArmR: true });
  cast.tiye.castFrom(key);
  dyn.dust.update(-1); dyn.drops.update(-1);
  return { focus: cam.position.distanceTo(V(kid[0], 1, kid[2])), coc: 2.2, range: 1.4, sat: 1.25, lift: [.05, .04, .06], bloom: 1.0, vignette: .32, tint: [1.12, 1.03, .92], captions: false };
}

