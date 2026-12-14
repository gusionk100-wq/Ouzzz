// Odin ("What if Odin raised you?") — a 6-minute LONG video (16:9) in the egg-head style. The user's voice.
// Seven sets (sets.js), drawn animals (creatures.js: ravens, wolves, Sleipnir, Fenrir), the Toon cast with the wanderer's
// wide hat and one eye. The viewer plays along: nine runes hidden one per chapter (they spell ALLFATHER), a rune chart
// shown full screen in chapter V, and three choices (door / world / wolf) with a countdown in the voice's pauses.
// No hard cuts: glides inside a set, whips between sets. Words by index: T(i) = start of word i in voice/words.json.
import * as THREE from 'three';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow, addBlend } from '/engine/src/fx.js';
import { drawCta } from '/engine/src/engage.js';
import { V, HDR, card } from '/stories/misir/lib.js';
import { X, buildVillage, buildCabin, buildEdge, buildWell, buildJotun, buildCave, buildRagnarok, snowfall } from './sets.js';
import { raven, wolf, sleipnir, fenrir, baby, runeGlow, drawRune, chartCanvas, FUTHARK } from './creatures.js';

export const NAME = 'odin';
export const FPS = 30;
export const SIZE = [1920, 1080];
export const CAPTION = { y: .86, size: 62 };
export let DUR = 362;
export const CUES = [];
export const OPT = { bars: true, title: true, camHook: null, front: false };   // camHook(t, cam, cp): a cut-down video may re-frame a shot            // a Short cut from this story turns the chapter bars off
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {};
let sets = {}, ENV = [];

// ---------------------------------------------------------------- the cast
const ODIN = { hat: 'wide', hatColor: '#5a5f72', beard: '#dcdce6', beardLen: 1.3, oneEye: 1, body: 'robe', cloth: '#5e6680', clothDark: '#3a4058', sash: '#7a5a3a', bodyW: 236, height: 1.95, collar: false };
export const LOOK = {
  odin:      ODIN,
  odinBare:  { ...ODIN, hat: 'long', hatBack: true, hairColor: '#c8c8d4' },
  mom:       { hat: 'long', hatBack: true, hairColor: '#c8843a', cloth: '#7a4a4a', clothDark: '#543038', body: 'robe', height: 1.66, collar: false, sash: '#d8a040' },
  dad:       { hat: 'hair', hairColor: '#7a4a2a', beard: '#8a5430', beardLen: .7, cloth: '#4a5a3a', clothDark: '#30402a', height: 1.8, sash: '#6a4a2a' },
  kid:       { hat: 'hair', hairColor: '#b8743a', cloth: '#9a6a40', clothDark: '#6a4a2a', sash: '#4a3a2a', height: 1.0 },
  kidM:      { hat: 'hair', hairColor: '#b8743a', cloth: '#7a6a8a', clothDark: '#544a64', sash: '#4a3a2a', height: 1.2 },
  kidHat:    { hat: 'wide', hatColor: '#6a6a80', cloth: '#7a6a8a', clothDark: '#544a64', sash: '#4a3a2a', height: 1.32 },
  teen:      { hat: 'hair', hairColor: '#b8743a', cloth: '#5a6a7a', clothDark: '#3a4a5a', sash: '#7a5a3a', height: 1.55 },
  adult:     { hat: 'hair', hairColor: '#b8743a', beard: '#a8683a', beardLen: .55, cloth: '#5a6a7a', clothDark: '#3a4a5a', sash: '#7a5a3a', height: 1.84 },
  adultHat:  { hat: 'wide', hatColor: '#5a5f72', beard: '#a8683a', beardLen: .55, cloth: '#5a6a7a', clothDark: '#3a4a5a', sash: '#7a5a3a', height: 1.84 },
  allfather: { hat: 'wide', hatColor: '#5a5f72', beard: '#b0a090', beardLen: 1.0, oneEye: 1, body: 'robe', cloth: '#5a6a7a', clothDark: '#3a4a5a', sash: '#7a5a3a', bodyW: 230, height: 1.9, collar: false },
  mimir:     { beard: '#d8dce6', beardLen: 1.2, cloth: '#3a4a6a', height: 1.8 },
  giant:     { hat: 'hair', hairColor: '#e8f0fa', beard: '#eef4fc', beardLen: 1.0, cloth: '#7a90b0', clothDark: '#4a6080', sash: '#3a4a6a', bodyW: 230, height: 1.9 },
  giant2:    { beard: '#d8e8f8', beardLen: .8, cloth: '#8aa0b8', clothDark: '#5a7090', bodyW: 250, height: 1.9 },
  tyr:       { hat: 'hair', hairColor: '#6a4a2a', beard: '#6a4a2a', beardLen: .6, cloth: '#8a3a3a', clothDark: '#5a2a2a', sash: '#c8a050', height: 1.8 },
  mom2:      { hat: 'long', hatBack: true, hairColor: '#3a2a2a', cloth: '#4a5a7a', clothDark: '#30405a', body: 'robe', height: 1.64, collar: false, sash: '#c8a050' },
};

// ---------------------------------------------------------------- camera: K(t, set, pos, look, fov, opts) in set-local coordinates
const K = (t, set, p, l, fov = 40, o = {}) => ({ t, pos: [X[set] + p[0], p[1], p[2]], look: [X[set] + l[0], l[1], l[2]], fov, ...o });
const W_ = (t, set, p, l, fov = 40, o = {}) => K(t, set, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
function cameraPath() {
  const k = [
    // ---- HOOK: the stranger in the snow, the knock, the door, "that one is mine"
    K(0, 'vil', [-.15, 1.86, -.35], [-.2, 1.78, .8], 34, { creep: .1 }),
    K(T(5) + .1, 'vil', [3.6, 1.9, 2.4], [.2, 1.3, -1.6], 44, { dur: 1.6 }),
    K(T(12), 'vil', [2.4, 1.6, -.6], [-.1, 1.5, -2.6], 40, { dur: 1.2 }),
    K(T(16) - .05, 'vil', [-.25, 1.62, -4.7], [-.02, 1.75, -2.2], 30, { dur: .75 }),
    K(T(18) + .1, 'vil', [-.22, 1.7, -4.5], [-.02, 2.05, -2.2], 30, { dur: .8 }),
    K(T(21), 'vil', [-.2, 1.68, -5.0], [-.02, 1.85, -2.2], 36, { dur: .8 }),
    K(T(26) + .05, 'vil', [.75, 2.05, -.4], [.0, 1.25, -3.6], 40, { dur: .9 }),
    K(T(36), 'vil', [.35, .55, -3.45], [0, 1.95, -2.25], 62, { dur: 1.0 }),
    K(T(44), 'vil', [.2, 1.35, -3.25], [0, 1.82, -2.25], 44, { dur: 1.6, creep: .1 }),
    K(T(54) - .05, 'vil', [.3, 1.5, -2.3], [.45, 1.25, -3.5], 40, { dur: .8 }),
    K(T(56) + .1, 'vil', [3.4, 2.0, 2.8], [-.6, 1.1, -1.6], 44, { dur: 1.2 }),
    K(T(63), 'vil', [.35, 2.25, -1.4], [0, 2.45, -2.84], 36, { dur: 1.3 }),
    K(T(79) - .1, 'vil', [-1.0, 1.5, 2.6], [-1.9, 1.25, 1.2], 32, { dur: 1.1 }),
    // ---- I. THE WANDERER: the cabin at the edge of the world, the window, the whistle
    W_(T(83) + .05, 'edg', [0, 9, 14], [0, 14, -40], 44),
    K(T(90) + .2, 'edg', [3.4, 2.0, 8.5], [0, 1.4, -3], 42, { dur: 1.5 }),
    K(T(102), 'edg', [-4.5, 1.6, 4.5], [1, 1.2, -4], 46, { dur: 2.0 }),
    W_(T(107), 'cab', [-1.5, 1.6, 2.8], [1.4, 1.6, -2.6], 44),
    K(T(111) + .2, 'cab', [1.0, 1.95, -.4], [1.7, 1.75, -3.0], 40, { dur: 1.6 }),
    K(T(121), 'cab', [-3.0, 1.2, 3.2], [0, 1.15, -1.5], 46, { dur: 1.2 }),
    K(T(128) + .05, 'cab', [.9, 1.75, -.35], [1.6, 1.75, -2.2], 32, { dur: .9 }),
    K(T(135) - .05, 'cab', [-1.25, .95, .35], [-2.0, .8, 1.4], 38, { dur: .8 }),
    K(T(138), 'cab', [.2, 1.65, 1.2], [1.6, 1.6, -2.6], 42, { dur: .9 }),
    K(T(141), 'cab', [.65, 1.75, -.3], [1.6, 1.75, -2.2], 34, { dur: .8 }),
    W_(T(144) + .05, 'edg', [1, .6, 4], [-2, 8, -12], 50),
    // ---- II. TWO RAVENS
    W_(T(153) - .05, 'cab', [.35, 1.7, .45], [1.6, 1.62, -2.2], 40),
    K(T(156), 'cab', [.7, 1.8, -.25], [1.6, 1.7, -2.2], 34, { dur: 1.0 }),
    W_(T(159) + .05, 'edg', [0, 3, 6], [0, 6, -40], 46),
    K(T(166), 'edg', [-2, 3.4, 5], [4, 7, -40], 46, { dur: 2.4 }),
    W_(T(167) + .05, 'cab', [.95, 1.9, -.95], [1.6, 1.82, -2.2], 30),
    K(T(178), 'cab', [-1.95, 1.05, .45], [-2.4, .5, 1.8], 36, { dur: 1.0 }),
    K(T(181), 'cab', [1.8, 1.3, 2.8], [-.5, 1.0, -.7], 44, { dur: 1.2 }),
    K(T(192) - .1, 'cab', [-.25, 1.78, .55], [-1.0, 1.65, -1.6], 32, { dur: 1.0 }),
    K(T(199), 'cab', [.75, .95, 1.55], [.2, .82, .5], 34, { dur: .9 }),
    K(T(204), 'cab', [1.3, 1.1, 2.3], [0, .85, .45], 40, { dur: 1.2 }),
    K(T(215) - .1, 'cab', [.55, .92, 1.45], [0, .86, .5], 32, { dur: .9 }),
    K(T(218), 'cab', [.55, 1.3, .3], [1.6, 1.7, -3.2], 40, { dur: 1.0 }),
    K(T(225), 'cab', [.4, 1.2, 1.9], [3.2, 1.1, .5], 42, { dur: 1.3, creep: .12 }),
    // ---- III. THE WOLVES
    W_(T(231) + .05, 'edg', [3.6, 1.0, 5.6], [.8, .9, -.6], 40),
    K(T(233), 'edg', [1.4, .35, 3.0], [1.0, 1.25, .4], 52, { dur: .7 }),
    K(T(234) - .05, 'edg', [3.3, 1.05, 2.6], [2.7, .95, 1.0], 30, { dur: .7 }),
    K(T(235), 'edg', [-3, 2.2, 6.2], [.6, 1, -1], 42, { dur: 1.1 }),
    W_(T(242), 'cab', [-1.0, 1.3, 2.8], [-1.8, .8, -1.0], 44),
    K(T(246), 'cab', [-1.0, 1.2, 2.6], [3.2, 1.0, .5], 40, { dur: 1.4, creep: .06 }),
    K(T(263) - .05, 'cab', [.9, 1.2, 2.4], [3.4, 1.1, .4], 40, { dur: .8 }),
    K(T(266) - .05, 'cab', [4.4, 1.0, .65], [2.6, .85, .7], 34, { dur: .8 }),
    K(T(274), 'cab', [-1.4, 1.6, 3.2], [1.4, .55, -.3], 48, { dur: 1.0 }),
    K(T(286) - .1, 'cab', [-3.0, 1.15, 1.0], [-1.05, .35, -1.25], 44, { dur: 1.0 }),
    K(T(291), 'cab', [-.7, 1.6, 2.6], [2.4, 1.4, .4], 44, { dur: 1.0 }),
    K(T(298) - .05, 'cab', [.15, 1.15, 2.7], [1.6, 1.3, .6], 44, { dur: .9 }),
    K(T(310), 'cab', [.75, 1.78, 1.85], [1.95, 1.75, .3], 32, { dur: .8 }),
    K(T(314), 'cab', [1.25, .95, 1.4], [1.95, 1.8, .3], 40, { dur: .9 }),
    K(T(328), 'cab', [-.8, 1.3, 1.4], [-2.5, 1.0, -.8], 40, { dur: 1.1 }),
    K(T(339), 'cab', [-1.85, 1.42, .25], [-2.6, 1.25, -.7], 32, { dur: 1.4, creep: .08 }),
    // ---- IV. THE EYE
    K(T(346) + .1, 'cab', [-.6, 1.2, 1.7], [-2.3, 1.0, -.6], 40, { dur: 1.0 }),
    K(T(352) - .1, 'cab', [-1.15, .98, .15], [-1.8, .95, .9], 34, { dur: .8 }),
    W_(T(357) + .05, 'wel', [5, 7, 8], [0, 1, -4], 50),
    K(T(368), 'wel', [2.6, 2.4, 3.6], [-.5, 1.0, -1.6], 46, { dur: 1.8 }),
    K(T(370), 'wel', [0, 1.75, -.55], [0, .1, -2.6], 44, { dur: 1.0 }),
    K(T(380) - .1, 'wel', [0, .95, -1.2], [0, .62, -2.6], 34, { dur: .8 }),
    K(T(383), 'wel', [2.4, 1.5, 1.0], [-.3, 1.0, -1.8], 44, { dur: 1.0 }),
    K(T(395) - .05, 'wel', [.85, .98, 1.3], [0, .9, -.3], 36, { dur: .8 }),
    K(T(400), 'wel', [-.2, 1.9, .55], [-.9, 1.78, -.4], 32, { dur: .8 }),
    K(T(411) - .05, 'wel', [.85, .98, 1.3], [0, .9, -.3], 36, { dur: .7 }),
    K(T(416), 'wel', [.3, .45, -1.4], [-.9, 1.65, -.4], 44, { dur: .9 }),
    K(T(421), 'wel', [-.1, 2.4, -1.2], [0, .1, -2.6], 40, { dur: 1.0 }),
    K(T(427), 'wel', [-.2, 1.9, .55], [-.9, 1.78, -.4], 32, { dur: 1.0 }),
    K(T(442), 'wel', [.2, 1.6, .9], [-.5, 1.4, -.4], 36, { dur: 1.2, creep: .08 }),
    // ---- V. NINE NIGHTS
    W_(T(451) + .05, 'cab', [1.6, 1.5, 2.8], [-2.4, 1.4, .4], 46),
    K(T(463) - .1, 'cab', [-1.5, 1.75, .4], [-3.38, 1.75, .4], 40, { dur: .9 }),
    W_(T(469) + .05, 'wel', [4.8, 2.4, .8], [3.0, 3.6, -4.6], 44),
    K(T(475), 'wel', [3.1, 3.7, -.9], [3.0, 3.85, -4.6], 40, { dur: 2.0 }),
    K(T(485), 'wel', [5.0, 2.8, .6], [3.0, 3.6, -4.6], 44, { dur: 1.2 }),
    W_(T(490) - .05, 'cab', [.3, 1.4, 2.2], [-.6, 1.3, -.4], 42),
    K(T(500), 'cab', [-1.55, 1.75, .4], [-3.38, 1.75, .4], 40, { dur: .9, creep: .05 }),
    K(T(511), 'cab', [1.0, 1.25, 1.7], [-.2, .85, -.3], 40, { dur: 1.0 }),
    K(T(521), 'cab', [-.15, 1.85, .4], [-.6, 1.75, -1.3], 32, { dur: .8 }),
    K(T(523), 'cab', [1.2, 1.2, 1.7], [3.15, 1.25, .5], 40, { dur: 1.0 }),
    K(T(534), 'cab', [2.35, 1.35, .48], [3.15, 1.35, .5], 30, { dur: 1.0, creep: .06 }),
    K(T(541), 'cab', [.55, 1.85, 1.3], [1.6, 1.75, .1], 32, { dur: .8 }),
    K(T(549), 'cab', [2.0, 1.0, 1.8], [2.75, .9, .6], 34, { dur: .8 }),
    // ---- VI. SLEIPNIR
    W_(T(557) + .05, 'edg', [6.5, 1.8, 7.5], [2, 1.4, -.5], 44),
    K(T(563), 'edg', [4.6, .5, 4.6], [2.6, 1.0, 1.0], 46, { dur: 1.0 }),
    K(T(569), 'edg', [5.4, 1.9, 6.4], [2.4, 1.4, .6], 42, { dur: 1.0 }),
    K(T(577) - .05, 'edg', [.1, 1.8, 3.1], [-.6, 1.75, 1.2], 32, { dur: .8 }),
    K(T(582), 'edg', [0, 4, 7], [0, 6, -40], 48, { dur: 1.6, creep: .05 }),
    K(T(602), 'edg', [0, 5, 4.5], [0, 6.5, -40], 50, { dur: 3, creep: .05 }),
    K(T(605) - .05, 'edg', [3, 1.8, 7.5], [3, 1.5, 0], 44, { dur: .7 }),
    W_(T(609) - .05, 'jot', [-6, 2.2, 7], [-6, 1.8, 0], 44),
    K(T(618), 'jot', [-2.2, 2.4, 4.6], [-2.6, 2.1, .4], 32, { dur: .8 }),
    K(T(621), 'jot', [1.6, .8, 3.6], [0, 2.6, -3.8], 50, { dur: 1.0 }),
    K(T(632), 'jot', [1.4, 1.0, 1.0], [.6, 1.0, -1.2], 36, { dur: .8 }),
    K(T(639), 'jot', [-3.4, 2.4, 4.4], [0, 2.1, -3], 50, { dur: 1.2 }),
    K(T(647), 'jot', [-3.2, 1.7, 5.4], [-6.2, 1.6, 2.2], 38, { dur: 1.2 }),
    K(T(652), 'jot', [-5.0, 1.88, 4.2], [-6.35, 1.75, 2.5], 32, { dur: 1.0, creep: .08 }),
    K(T(672), 'jot', [-5.0, -1.0, 4.2], [-5.5, -6, 0], 60, { dur: 1.1 }),
    // ---- VII. FENRIR
    W_(T(677) + .05, 'cav', [0, 7, 7], [0, 2, -8], 52),
    K(T(688), 'cav', [-2.6, 1.7, 2.2], [0, 2.4, -8], 46, { dur: 2.0 }),
    K(T(695), 'cav', [5.4, 2.6, -3.2], [2.6, 2.4, -9], 40, { dur: 1.0 }),
    K(T(696) + .2, 'cav', [-2.4, 2.0, -4.2], [-3.6, 1.8, -6.4], 36, { dur: 1.0 }),
    K(T(716), 'cav', [-1.0, 2.4, -2.6], [-2.4, 1.9, -7.2], 40, { dur: 1.2 }),
    W_(T(720), 'cav', [7.8, 2.4, -4.4], [4.6, 2.0, -8.8], 40),
    K(T(737), 'cav', [7.2, 2.3, -5.4], [4.5, 1.9, -8.9], 34, { dur: 2.0, creep: .05 }),
    W_(T(738) + .1, 'cav', [-.35, 1.85, -1.1], [-1.6, 1.75, -3.2], 34),
    K(T(751), 'cav', [-.6, 1.6, -.6], [-1.2, 1.5, -3.2], 40, { dur: 1.4 }),
    K(T(763), 'cav', [3.9, 2.7, -6.5], [2.5, 2.7, -9], 30, { dur: 1.0 }),
    K(T(769), 'cav', [4.4, 2.55, -5.6], [2.5, 2.6, -9], 30, { dur: .9, creep: .05 }),
    K(T(774), 'cav', [5.6, 2.3, -4.0], [3.2, 2.3, -9], 40, { dur: 1.0 }),
    K(T(792), 'cav', [-1.0, 1.3, -.6], [2.4, 2.4, -9], 40, { dur: 1.4, creep: .05 }),
    // ---- VIII. RAGNAROK
    W_(T(810) + .05, 'edg', [2.8, 1.7, 5.4], [0, 1.4, 0], 44),
    K(T(817), 'edg', [3.4, 2.6, 7.4], [0, 1.4, -1], 46, { dur: 1.2 }),
    K(T(822), 'edg', [.2, 1.0, 3.2], [-.4, 4, -6], 50, { dur: 1.0 }),
    W_(T(827) + .05, 'cav', [-1.6, 2.2, -.4], [-2.2, 2.0, -7], 44),
    W_(T(830), 'rag', [0, 3, 9], [0, 2, -10], 50),
    K(T(833), 'rag', [0, 1.6, 4.8], [0, 1.4, 0], 42, { dur: 1.2 }),
    K(T(848), 'rag', [.35, .85, 2.5], [0, 2.6, -20], 46, { dur: 1.0 }),
    K(T(857), 'rag', [-.25, 1.86, 1.7], [-.6, 1.8, 0], 34, { dur: .9 }),
    K(T(865), 'rag', [0, 1.6, 3.2], [0, 1.6, 0], 40, { dur: .9 }),
    K(T(876) - .05, 'rag', [-.15, 1.86, 1.6], [-.6, 1.82, 0], 32, { dur: .8 }),
    K(T(883), 'rag', [.95, 1.75, 1.6], [.6, 1.72, .1], 32, { dur: .7 }),
    K(T(885), 'rag', [-.15, 1.86, 1.55], [-.6, 1.82, 0], 32, { dur: .7 }),
    K(T(899), 'rag', [.95, 1.75, 1.6], [.6, 1.72, .1], 32, { dur: .7 }),
    K(T(905), 'rag', [-.2, 1.84, 1.65], [-.6, 1.8, 0], 32, { dur: .7 }),
    K(T(924), 'rag', [.3, 1.2, 4.2], [0, 2.2, -8], 48, { dur: .8 }),
    K(T(928), 'rag', [0, 8, 11], [0, 1.5, -8], 52, { dur: 1.2 }),
    K(T(940), 'rag', [2.4, 1.8, 6.4], [.4, 1.5, 0], 44, { dur: 1.8 }),
    K(T(942), 'rag', [1.7, 1.75, 3.3], [.6, 1.55, .1], 40, { dur: 1.2 }),
    K(T(959), 'rag', [1.1, 1.85, 1.9], [.6, 1.78, .1], 30, { dur: 1.2, creep: .08 }),
    // ---- THE DOOR (epilogue) and the outro
    W_(T(964) + .05, 'vil', [3.6, 1.9, 2.4], [.2, 1.3, -1.6], 44),
    K(T(971), 'vil', [2.4, 1.6, -.6], [-.1, 1.5, -2.6], 40, { dur: 1.2 }),
    K(T(976) - .05, 'vil', [.12, 1.62, -4.7], [0, 1.7, -2.2], 30, { dur: .7 }),
    K(T(978) + .05, 'vil', [.12, 1.7, -4.5], [0, 2.0, -2.2], 30, { dur: .6 }),
    K(T(981), 'vil', [.25, 1.68, -5.0], [0, 1.85, -2.2], 36, { dur: .8 }),
    K(T(986), 'vil', [.75, 2.05, -.4], [0, 1.25, -3.6], 40, { dur: .9 }),
    K(T(994), 'vil', [4, 3.5, 9], [0, 2.4, -3], 46, { dur: 2.4, creep: .05 }),
    K(T(1036), 'vil', [2, 6, 12], [0, 6, -30], 50, { dur: 3.0, creep: .05 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .12, drift: .05 });
}

// ---------------------------------------------------------------- SETUP
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end; ENV = ctx.env;
  DUR = Math.ceil((ws[ws.length - 1].end + 2.4) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#141838');
  sets = { vil: buildVillage(scene), cab: buildCabin(scene), edg: buildEdge(scene), wel: buildWell(scene), jot: buildJotun(scene), cav: buildCave(scene), rag: buildRagnarok(scene) };
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  cast.giantB = new Toon(LOOK.giant, scene);
  dyn.armT = new Arm3D(scene, cast.tyr);
  // animals
  dyn.rav = [raven(.42), raven(.42), raven(.42), raven(.42)]; for (const r of dyn.rav) scene.add(r);
  dyn.wolves = [wolf(2.4), wolf(2.3, { fur: '#b8bcc8', back: '#7c8296' })]; for (const w of dyn.wolves) scene.add(w);
  dyn.horse = sleipnir(2.9); scene.add(dyn.horse);
  dyn.fen = fenrir(10); scene.add(dyn.fen);
  dyn.baby = baby(.46); scene.add(dyn.baby);
  // shards of the broken cup, the slate with runes, the hat (a card), floating runes of the nine nights
  dyn.shards = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(.035 + k * .008), new THREE.MeshLambertMaterial({ color: '#c8b8a0' })); scene.add(m); dyn.shards.push(m); }
  dyn.slate = card(.56, .4, 300, (g, W, H, n = 0) => { g.fillStyle = '#3a3a48'; g.fillRect(0, 0, W, H); g.strokeStyle = '#8a6a4a'; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, H - 14);
    FUTHARK.slice(0, n).forEach(([, l], i) => drawRune(g, l, 40 + (i % 6) * 44, 60 + Math.floor(i / 6) * 78, 22, { col: '#e8e8f0', w: .14 })); }, { layer: 1 });
  scene.add(dyn.slate);
  dyn.float = FUTHARK.slice(0, 10).map(([, l]) => { const r = runeGlow(l, .5); scene.add(r); return r; });
  dyn.eyeRune = runeGlow('EYE', .9, '#9fe0ff'); scene.add(dyn.eyeRune);
  dyn.pond = glow(scene, [0, 0, 0], '#ffcc40', .7, 0);                    // Fenrir's eye glimpsed in the well
  dyn.eyeGlow = [glow(scene, [0, 0, 0], '#ffc830', 1.4, 0)];
  // the chain Gleipnir: a soft glowing silk line from the wolf's neck to the boulder (two halves after it breaks)
  const chainMat = addBlend(new THREE.MeshBasicMaterial({ color: HDR(.7, 1.1, 1.6), opacity: .9 }));
  const chainCore = new THREE.MeshBasicMaterial({ color: HDR(1.6, 1.9, 2.2) });
  const curve = (a, b, sag) => { const m = a.clone().lerp(b, .5); m.y -= sag; return new THREE.QuadraticBezierCurve3(a, m, b); };
  const A = V(X.cav - 4.4, 1.7, -6.4), B = V(X.cav + 1.9, 2.45, -8.85);
  dyn.chain = new THREE.Group(); scene.add(dyn.chain);
  for (const [mat, r] of [[chainMat, .07], [chainCore, .022]]) { const m = new THREE.Mesh(new THREE.TubeGeometry(curve(A, B, .9), 40, r, 8), mat); m.layers.set(1); dyn.chain.add(m); }
  dyn.chainBroken = new THREE.Group(); scene.add(dyn.chainBroken);
  for (const [a, b] of [[A, V(X.cav - 1.6, .4, -6.8)], [B, V(X.cav - .6, .9, -8)]]) for (const [mat, r] of [[chainMat, .07], [chainCore, .022]]) { const m = new THREE.Mesh(new THREE.TubeGeometry(curve(a, b, .3), 20, r, 8), mat); m.layers.set(1); dyn.chainBroken.add(m); }
  // particles: snow (outdoor sets), embers, motes at the well, smoke at Ragnarok, snow blowing in at the door
  dyn.snow = new Smoke(scene, { color: '#f4f8ff', maxPoints: 3000, H: ctx.H, additive: true, near: .6 });
  dyn.snowOn = { vil: true, edg: true, jot: true };
  snowfall(dyn.snow, X.vil, 0, { w: 16, d: 14, h: 7, n: 560, on: () => dyn.set === 'vil', size: .045 });
  snowfall(dyn.snow, X.edg, 1, { w: 18, d: 16, h: 8, n: 600, on: () => dyn.set === 'edg', size: .05 });
  snowfall(dyn.snow, X.edg, 1, { w: 18, d: 16, h: 8, n: 900, on: t => dyn.set === 'edg' && t > T(817), size: .06, speed: .16, wind: 1.6 });
  snowfall(dyn.snow, X.jot, -1, { w: 18, d: 14, h: 8, n: 380, on: () => dyn.set === 'jot', size: .045, speed: .05 });
  dyn.snow.wisps.push({ n: 160, size: .05, alpha: .9, seed: 9, speed: .5, on: t => dyn.set === 'cab' && t > T(263) - .1 && t < T(298), path: (u, t, i) => [X.cab + 3.6 - u * 3.2, .4 + ((i * 37) % 17) / 10 + Math.sin(u * 6 + i) * .1, .5 + (((i * 13) % 11) / 11 - .5) * 1.1] });
  dyn.motes = new Smoke(scene, { color: '#8fd0ff', maxPoints: 600, H: ctx.H, additive: true });
  dyn.motes.wisps.push({ n: 160, size: .05, alpha: .8, seed: 2, speed: .05, on: () => dyn.set === 'wel', path: (u, t, i) => { const a = i * 2.39; return [X.wel + Math.cos(a) * (1 + (i % 7) * .8), .3 + u * 4, -2.6 + Math.sin(a) * (1 + (i % 5) * .7)]; } });
  dyn.embers = new Smoke(scene, { color: '#ffb060', maxPoints: 900, H: ctx.H, additive: true });
  dyn.embers.wisps.push({ n: 60, size: .05, alpha: .9, seed: 3, speed: .25, on: () => dyn.set === 'jot', path: (u, t, i) => [X.jot + Math.sin(i * 3.1) * .5 + Math.sin(u * 5 + i) * .2, .6 + u * 4, -2.5 + Math.cos(i * 2.3) * .4] });
  dyn.embers.wisps.push({ n: 300, size: .09, alpha: .9, seed: 4, speed: .12, on: t => dyn.set === 'rag' && t < T(931), path: (u, t, i) => [X.rag - 12 + ((i * 37) % 24) + Math.sin(u * 4 + i) * .4, u * 9, -14 + ((i * 13) % 16)] });
  dyn.fog = new Smoke(scene, { color: '#c8c0c8', maxPoints: 500, H: ctx.H });
  dyn.fog.wisps.push({ n: 120, size: 4.5, alpha: .5, seed: 5, speed: .04, on: t => dyn.set === 'rag' && t > T(926) && t < T(942), fade: t => ramp(t, T(926), T(931)) * (1 - ramp(t, T(938), T(941))), path: (u, t, i) => [X.rag - 10 + ((i * 37) % 20), .6 + ((i * 7) % 5) * .7 + u, -6 + ((i * 13) % 14)] });
  dyn.cam = cameraPath();
  dyn.cam.kick(T(12) + .1, .12); dyn.cam.kick(T(40), .35); dyn.cam.kick(T(229), .2); dyn.cam.kick(T(286) - .3, .1);
  dyn.cam.kick(T(737), .6); dyn.cam.kick(T(828), .7); dyn.cam.kick(T(850), .3); dyn.cam.kick(T(851), .3); dyn.cam.kick(T(852), .3); dyn.cam.kick(T(926), .8);

  // ---- sound cues (mix.py): sections for the score, effects pinned to words. Kept light: they add feeling, they don't shout.
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['wander', 83], ['ravens', 153], ['wolves', 231], ['choice1', 246], ['wolves2', 263], ['eye', 346], ['nights', 451], ['sleipnir', 557], ['choice2', 582], ['giants', 605],
                        ['fenrir', 677], ['choice3', 792], ['ragnarok', 810], ['speech', 876], ['green', 931], ['door', 964], ['outro', 994]])
    cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'wind', { dur: T(83), g: .5 }); for (const k of [0, 1, 2]) cue(T(12) + .1 + k * .32, 'knock'); cue(T(15) + .1, 'creak'); cue(T(21) + .1, 'caw', { g: .6 }); cue(T(40) - .05, 'thunder'); cue(T(54), 'heart', { dur: 1.6 }); cue(T(63) + .2, 'shimmer');
  cue(T(83), 'wind', { dur: T(107) - T(83), g: .6 }); cue(T(107), 'fire', { dur: T(144) - T(107) }); cue(T(141) + .1, 'whistle'); cue(T(144) + .3, 'flap', { dur: 1.2 }); cue(T(146), 'caw', { g: .7 });
  cue(T(153), 'fire', { dur: T(231) - T(153) }); cue(T(153), 'caw', { g: .5 }); cue(T(155), 'caw', { g: .45 }); cue(T(159) + .1, 'flap', { dur: 2.4 }); cue(T(171), 'whisper', { dur: 1.6 }); cue(T(190) - .1, 'shatter');
  cue(T(209), 'flap', { dur: 1.0 }); cue(T(215), 'whisper', { dur: 1.2 }); cue(T(218) + .2, 'caw', { g: .9 }); cue(T(221), 'flap', { dur: 1.4 }); cue(T(224) - .1, 'caw', { g: 1 }); cue(T(225), 'scratch', { dur: 2 });
  cue(T(231), 'wind', { dur: T(242) - T(231), g: .8 }); cue(T(232), 'growl'); cue(T(233) + .1, 'howl'); cue(T(242), 'fire', { dur: T(457) - T(242) }); cue(T(246), 'scratch', { dur: 3 }); cue(T(253), 'lock'); cue(T(258), 'creak', { g: .5 });
  cue(TE(262), 'tick', { n: 3 }); cue(T(263) + .1, 'creak'); cue(T(263) + .1, 'wind', { dur: 6, g: .7 }); cue(T(266), 'heart', { dur: 2 }); cue(T(274), 'paws', { dur: 2.5 }); cue(T(291), 'steps', { dur: 1.4 });
  cue(T(313), 'shimmer'); cue(T(344), 'drone', { dur: 3 });
  cue(T(357), 'drip', { dur: T(451) - T(357) }); cue(T(374), 'bubble'); cue(T(380), 'shimmer'); cue(T(403), 'drone', { dur: 3 }); cue(T(421), 'growl', { g: .4 }); cue(T(442), 'heart', { dur: 3 });
  cue(T(457), 'chalk'); for (let n = 0; n < 9; n++) cue(T(475) + n * .5, 'bell', { g: .4 }); cue(T(485), 'shimmer'); cue(T(500), 'shimmer'); cue(T(511), 'chalk', { dur: 2 }); cue(T(526), 'carve', { dur: 2.2 }); cue(T(541), 'sting'); cue(T(554), 'shimmer');
  cue(T(557), 'wind', { dur: T(609) - T(557), g: .5 }); cue(T(560), 'neigh'); cue(T(569), 'gallop', { dur: 2 }); cue(T(588), 'shimmer'); cue(T(595), 'drone', { dur: 3 }); cue(TE(604), 'tick', { n: 3 });
  cue(T(605), 'gallop', { dur: 4 }); cue(T(609), 'fire', { dur: T(677) - T(609) }); cue(T(611), 'laugh'); cue(T(621), 'giants'); cue(T(639), 'giants', { g: .5 }); cue(T(666), 'heart', { dur: 2 }); cue(T(670), 'fall');
  cue(T(677), 'cave', { dur: T(810) - T(677) }); cue(T(688), 'breath', { dur: 4 }); cue(T(696), 'shimmer'); cue(T(737), 'snap'); cue(T(763), 'growl', { g: .8 }); cue(T(777), 'voice', { t0: T(777), t1: TE(791) }); cue(TE(809), 'tick', { n: 3 });
  cue(T(817), 'wind', { dur: T(827) - T(817), g: 1.1 }); cue(T(828), 'chain'); cue(T(830), 'boom', { g: .8 }); cue(T(830), 'battle', { dur: T(931) - T(830) }); cue(T(848), 'roar'); cue(T(866), 'cloth'); cue(T(871), 'shimmer');
  cue(T(926), 'boom', { g: 1 }); cue(T(931), 'wind', { dur: 3, g: .4 }); cue(T(940), 'birds', { dur: T(964) - T(940) }); cue(T(942), 'flap', { dur: 1.2 }); cue(T(950), 'whisper', { dur: 2 }); cue(T(962), 'shimmer', { g: 1.2 });
  cue(T(964), 'wind', { dur: T(994) - T(964), g: .5 }); for (const k of [0, 1, 2]) cue(T(972) + .05 + k * .3, 'knock'); cue(T(975) + .1, 'creak'); cue(T(981) + .1, 'caw', { g: .6 });
  for (let k = 0; k < 9; k++) cue(T(996) + .3 + k * .28, 'bell', { g: .5 }); cue(T(1051), 'click');
}

// ---------------------------------------------------------------- PER FRAME
const SETS = ['vil', 'cab', 'edg', 'wel', 'jot', 'cav', 'rag'];
function setAt(x) { let best = 'vil', d = 1e9; for (const k of SETS) { const dd = Math.abs(x - X[k] - 0); if (dd < d) { d = dd; best = k; } } return best; }
function lie(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale); toon.mesh.rotation.y = 0; toon.mesh.rotation.z = Math.PI / 2; toon.caster.rotation.copy(toon.mesh.rotation); toon.shadow.visible = false; }
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = true; }
const face = (m, cam) => { m.rotation.set(0, Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z), 0); };
// an animal card standing on the ground at (x, z), facing dir (+1 = screen right as drawn, -1 = mirrored)
function standCard(m, x, y, z, cam, dir = 1, tint = [1, 1, 1]) {
  const h = m.geometry.parameters.height; m.position.set(x, y + h / 2, z); face(m, cam); m.scale.set(dir, 1, 1); m.visible = true; m.material.color.setRGB(...tint);
}
// a raven on a Toon's shoulder (side -1 / 1 in the card's frame)
function ravenOn(r, toon, side, cam, { pose = 'perch', open = 0, head = 0, tint = [1, 1, 1], up = 0 } = {}) {
  const w = r.geometry.parameters.width, p = toon.toWorld(side * 150, 365 - up, .05);
  r.position.copy(p); r.position.y += w * .29 * toon.mesh.scale.x / 1; r.rotation.set(0, toon.mesh.rotation.y, 0);
  r.scale.set(-side, 1, 1); r.visible = true; r.set(pose, 0, open, head); r.material.color.setRGB(...tint);
}
const say = (t, a, b) => t > a && t < b ? flap(ENV, t, FPS) : 0;     // a mouth that talks with the voice between two times

export function frame(t, ctx) {
  const { cam } = ctx;
  if (THUMB) return thumbFrame(t, ctx);
  const cp = dyn.cam.apply(cam, t);
  if (OPT.camHook) OPT.camHook(t, cam, cp);
  const set = setAt(cam.position.x); dyn.set = set;
  for (const k of SETS) { const P = sets[k]; const on = k === set; P.g.visible = on; for (const l of P.lights) l.visible = on; }
  for (const c of Object.values(cast)) c.hide();
  dyn.armT.hide();
  for (const m of [...dyn.rav, ...dyn.wolves, dyn.horse, dyn.fen, dyn.baby, dyn.slate, ...dyn.float, dyn.eyeRune, ...dyn.shards]) m.visible = false;
  dyn.chain.visible = dyn.chainBroken.visible = false; dyn.pond.material.opacity = 0; dyn.eyeGlow[0].material.opacity = 0;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  let look = { focus: 4, coc: 2.2, range: 1.4, sat: 1.1, lift: [.04, .045, .1], bloom: 1.0, vignette: .4, tint: [1, 1, 1] };
  const L0 = (x, y, z) => V(X[set] + x, y, z);
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); if (o.lie) lie(c, X[set] + x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1); else stand(c, X[set] + x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1, o.pitch || 0);
    c.draw({ lit: o.lit ?? -1, shade: o.shade, ...p }); if (o.key) c.castFrom(o.key); return c; };
  const focusOn = (x, y, z, coc = 2.6, range = .8) => { look.focus = cam.position.distanceTo(L0(x, y, z)); look.coc = coc; look.range = range; };
  const P = sets[set];
  const runeA = (r, a0, a1) => r.set(Math.min(lin(t, a0, a0 + .6), 1 - lin(t, a1 - .6, a1)) * (.75 + .25 * Math.sin(t * 3)));

  // ================================================================ VILLAGE (hook and epilogue)
  if (set === 'vil') {
    const epi = t > T(900);
    P.flame.scale.set(1, 1 + .18 * Math.sin(t * 19), 1); P.torch.intensity = 3.2 * (1 + .08 * Math.sin(t * 23));
    const key = P.torch.position, O = { key, shade: '#c8ccf0', rim: { color: '#ffb070', a: .3 } };
    const t0 = epi ? T(964) : 0, tKnock = epi ? T(972) : T(12), tOpen = epi ? T(975) + .1 : T(15) + .1;
    P.doorPivot.rotation.y = 1.75 * S(lin(t, tOpen, tOpen + .9));
    P.doorL.intensity = 3 * ramp(t, tOpen, tOpen + .6);
    runeA(P.rune, epi ? 1e9 : T(63) - .2, T(83));
    if (P.rune.visible) P.rune.scale.setScalar(1 + .25 * Math.max(0, 1 - Math.abs(t - T(64)) * 1.5));
    const who = epi ? 'allfather' : 'odin';
    // the stranger walks up to the door, knocks, then stands there
    const walkK = ramp(t, t0 + (epi ? 0 : T(5) - .1), tKnock - .1);
    const sx = lerp(-.2, -.02, walkK), sz = lerp(epi ? 2.6 : .8, -2.25, walkK);
    const leaving = !epi && t > T(56);
    let ox = sx, oz = sz;
    if (leaving) { const k = ramp(t, T(56), T(63)); ox = lerp(-.02, -1.9, k); oz = lerp(-2.25, 1.3, k); }
    const knocking = t > tKnock - .1 && t < tKnock + 1.0;
    const camInside = cam.position.z < X[set] * 0 - 3.0;
    const backView = !OPT.front && !camInside && cam.position.z < -.1 && Math.abs(cam.position.x - X.vil) < 1.4 && !leaving;
    const pointing = epi ? t > T(986) : (t > T(26) && t < T(36) + .4);
    const talk = epi ? 0 : say(t, T(32), TE(35));
    const odin = put(who, ox, 0, oz, {
      expr: epi ? (t > T(986) ? 'smile' : 'neutral') : (t < T(26) ? 'focused' : t < T(36) ? 'smug' : t < T(54) ? 'proud' : 'neutral'),
      look: backView ? 0 : camInside ? -.05 : (t < T(5) ? -.1 : -.75), lookY: camInside ? -.15 : 0, back: backView, mouth: talk,
      blink: bl(3, T(26), T(36)), armR: knocking ? [110 + 40 * Math.abs(Math.sin((t - tKnock) * 9.8)), 60] : pointing ? [95, 10] : undefined,
      lid: t < T(5) && !epi ? .05 : 0 }, { ...O, lit: 1 });
    for (const [i, side] of [[0, -1], [1, 1]]) ravenOn(dyn.rav[i], odin, side, cam, { open: (t > (epi ? T(981) : T(21)) && t < (epi ? T(983) : T(23)) && i === (Math.floor(t * 3) % 2)) ? .8 : 0, head: Math.sin(t * 1.3 + i * 2) * .5 });
    // the family in the doorway (mother with the baby, father behind) once the door is open
    if (t > tOpen + .2 && (!leaving || t < T(63))) {
      const mom = epi ? 'mom2' : 'mom';
      const m = put(mom, epi ? .05 : .45, .02, -3.55, { expr: leaving ? 'worried' : t > T(32) ? 'worried' : 'surprised', look: .1, lookY: .2, blink: bl(5, T(32)), noArmL: true, noArmR: true, sweat: leaving ? .8 : 0 }, { lit: 1, shade: '#e0c8b0', rim: { color: '#ffb070', a: .4 } });
      if (!leaving) { const bp = m.toWorld(0, 470, .1); dyn.baby.position.copy(bp); face(dyn.baby, cam); dyn.baby.visible = true; dyn.baby.set(t > T(54) && t < T(56) + .5 ? 1 : 0); }
      if (!epi) put('dad', .95, .02, -4.4, { expr: 'worried', look: -.3, blink: bl(6) }, { lit: 1, shade: '#e0c8b0', rim: { color: '#ffb070', a: .4 } });
    }
    if (leaving) {                                            // he carries the baby away into the snow
      const bp = odin.toWorld(30, 470, .12); dyn.baby.position.copy(bp); face(dyn.baby, cam); dyn.baby.visible = true; dyn.baby.set(t > T(81) ? 1 : 0);
    }
    if (t < T(5)) focusOn(-.2, 1.75, .8, 3, .7); else if (camInside) focusOn(0, 1.8, oz, 3, .7); else if (t > T(63) && t < T(79)) focusOn(0, 2.5, -2.84, 3, .6); else focusOn(ox, 1.5, oz, 2.4, 1.2);
    if (t > T(40) - .1 && t < T(40) + .4) look.flash = (1 - lin(t, T(40) - .1, T(40) + .4)) * .55;
    look.tint = [.95, .97, 1.08];
  }

  // ================================================================ CABIN
  else if (set === 'cab') {
    const day = (t > T(451) && t < T(557)) ? 1 : 0;
    for (const [i, f] of P.fire.entries()) f.scale.set(1, 1 + .22 * Math.sin(t * 17 + i * 2), 1);
    P.fireL.intensity = 4.4 * (1 + .1 * Math.sin(t * 13) + .06 * Math.sin(t * 29)) * (t > T(242) && t < T(263) ? .6 : 1);
    P.hemi.intensity = day ? 1.1 : .7; P.moon.intensity = day ? 0 : 1.6;
    P.winPane.material.color.copy(day ? HDR(1.6, 1.6, 1.5) : HDR(.32, .4, .85));
    const doorOpen = (t > T(263) && t < T(300)) ? S(lin(t, T(263) + .05, T(263) + 1.0)) * (1 - ramp(t, T(296), T(299))) : 0;
    const rattle = (t > T(225) && t < T(263)) ? .015 * Math.sin(t * 40) * (Math.sin(t * 3) > .3 ? 1 : 0) : 0;
    P.doorPivot.rotation.y = -1.6 * doorOpen + rattle + (t > T(291) - .6 && t < T(293) ? -1.2 * Math.sin(Math.PI * lin(t, T(291) - .6, T(293))) : 0);
    P.doorL.intensity = 2.2 * Math.max(doorOpen, t > T(291) - .6 && t < T(293) ? .8 : 0);
    P.chart.visible = t > T(451) - 1;
    P.doorCarve.visible = t > T(526); P.doorCarve.material.opacity = 1; P.doorCarve.scale.set(1, Math.min(1, lin(t, T(526), T(533) + .2) * 1.05), 1);
    runeA(P.runeL, T(107), T(153)); runeA(P.runeF, T(274), T(346));
    P.top.visible = cam.position.y < 3.1;
    P.cups[0].visible = !(t > T(181) && t < T(451));
    const key = P.fireL.position, O = { key, lit: -1, shade: day ? '#e6e1f4' : '#c8c4e8', rim: { color: '#ff9a50', a: .35 } };
    const Ow = { key, lit: 1, shade: '#c0c4ec', rim: { color: '#9ab0ff', a: .45 } };   // lit by the window
    const kidName = t < T(346) ? 'kid' : t < T(451) ? 'kidM' : 'kidM';
    if (t < T(144) + .3) {                                     // the window, the waiting, the whistle
      const turned = t > T(128) && t < T(138);
      const whistle = t > T(141) ? ramp(t, T(141), T(141) + .3) : 0;
      put('odin', 1.6, 0, -2.2, { back: !turned && whistle === 0, expr: turned ? 'neutral' : 'focused', look: turned ? -.35 : whistle ? -.5 : 0, mouth: say(t, T(130), TE(134)), blink: bl(4, T(128)),
        shush: whistle, shushTo: 'mouth', noArmR: whistle > 0 }, Ow);
      if (t < T(121)) put(kidName, -2.35, .3, 1.8, { expr: 'neutral', blink: 1 }, { ...O, lie: true });
      else put(kidName, -2.0, 0, 1.4, { expr: t > T(135) ? 'worried' : 'neutral', look: .7, gazeX: .8, blink: bl(7, T(135)) }, O);
      focusOn(t < T(121) ? 1.6 : t < T(128) ? -1.0 : 1.6, 1.6, -2.2, 2.4, 1.0);
    } else if (t < T(231)) {                                   // the ravens: on his shoulders, whispering; the cup; on your shoulders; screaming
      const odinAt = t < T(181) ? [1.6, -2.2] : [-1.0, -1.6];
      const o = put('odin', odinAt[0], 0, odinAt[1], { expr: t < T(167) ? 'neutral' : t < T(181) ? 'focused' : t < T(199) ? 'smug' : 'smile', look: t < T(167) ? -.3 : t < T(181) ? .3 : .5, mouth: say(t, T(197), TE(198)), blink: bl(4, T(167), T(181), T(192)) },
        t < T(181) ? Ow : O);
      if (t < T(204)) for (const [i, side] of [[0, -1], [1, 1]]) {
        const whisper = t > T(167) + .4 && t < T(178) && i === 1;
        ravenOn(dyn.rav[i], o, side, cam, { open: whisper ? (Math.sin(t * 22) > 0 ? .5 : .1) : (t < T(156) && Math.floor(t * 2.5 + i) % 3 === 0) ? .6 : 0, head: whisper ? -.4 : Math.sin(t * 1.1 + i * 2) * .5, up: whisper ? 30 : 0 });
      }
      if (t > T(167) && t < T(181)) {                          // the kid asleep, a raven watching
        put(kidName, -2.35, .3, 1.8, { expr: 'neutral', blink: 1 }, { ...O, lie: true });
        if (t > T(178) - .2) { const r = dyn.rav[2]; r.position.set(X.cab - 1.9, .66, 1.4); face(r, cam); r.scale.set(1, 1, 1); r.visible = true; r.set('perch', 0, 0, .2 + .2 * Math.sin(t * 2)); }
      }
      if (t > T(181)) {                                        // the cup: the kid in front of the table, hands behind the back
        const lyingK = t < T(199);
        const k = put(kidName, .2, 0, .5, { expr: lyingK ? 'worried' : t < T(204) ? 'smile' : t < T(218) ? 'grin' : 'surprised', look: lyingK ? .3 * Math.sin(t * 7) : -.3, blink: bl(8, T(199), T(204), T(218)), sweat: lyingK ? 1 : 0,
          armL: lyingK ? [8, -30] : undefined, armR: lyingK ? [8, -30] : undefined }, O);
        if (t < T(199)) dyn.shards.forEach((m, i) => { m.visible = true; m.position.set(X.cab - .55 + i * .12, .03, -.05 + (i % 2) * .1); m.rotation.set(i, i * 2, 0); });
        if (t > T(204) && t < T(218)) {                         // ravens land on the kid
          const land = ramp(t, T(209), T(210) + .3);
          for (const [i, side] of [[2, 1], [3, -1]]) { if (i === 3 && t < T(212)) continue;
            ravenOn(dyn.rav[i], k, side, cam, { pose: land < 1 ? 'land' : 'perch', open: t > T(215) && i === 2 ? (Math.sin(t * 20) > 0 ? .5 : .1) : 0, head: i === 2 && t > T(215) ? -.4 : .2 * Math.sin(t + i), up: (1 - land) * 260 });
            if (land < 1) dyn.rav[i].set('fly', (t * 3) % 1, 0, 0); }
        }
        if (t > T(218)) {                                      // the ravens at the window, screaming
          for (const [i, x] of [[2, 1.2], [3, 2.0]]) { const r = dyn.rav[i]; r.position.set(X.cab + x + .15 * Math.sin(t * 5 + i), 1.75 + .12 * Math.sin(t * 7 + i), -3.5); face(r, cam); r.scale.set(i === 2 ? 1 : -1, 1, 1); r.visible = true; r.set('fly', (t * 3.2 + i * .4) % 1, Math.sin(t * 14 + i) > 0 ? 1 : .3, 0); }
          k.mesh.position.set(X.cab + .9, 0, -.6); k.draw({ expr: t < T(225) ? 'surprised' : 'worried', look: .4, back: t > T(225) - .1 ? false : true, blink: bl(8), sweat: t > T(225) ? .8 : 0 });
        }
      }
      focusOn(odinAt[0], 1.7, odinAt[1], 2.4, 1.1);
      if (t > T(178) - .2 && t < T(181)) focusOn(-2.2, .6, 1.6, 2.6, .8);
      if (t > T(181) + .1) focusOn(.2, .9, .5, 2.4, 1.2);
    } else if (t < T(346)) {                                   // the wolves, the lesson, the hat
      const odinHome = t > T(291) - .6;
      const kpos = t < T(263) ? [.9, 1.2] : t < T(274) ? [2.6, .7] : [1.25, 1.25];
      const kid = put(kidName, kpos[0], 0, kpos[1], { expr: t < T(263) ? 'worried' : t < T(274) ? 'worried' : t < T(298) ? 'surprised' : t < T(310) ? 'neutral' : t < T(328) ? 'smile' : 'neutral',
        back: t < T(263) && cam.position.x < X.cab + 1.5, look: t < T(274) ? (t > T(266) ? -.1 : .3) : .5, lookY: t > T(298) && t < T(328) ? .5 : 0, blink: bl(9, T(274), T(298)), sweat: t > T(263) && t < T(274) ? 1 : 0 }, O);
      if (t > T(263) && t < T(274)) kid.mesh.position.x += .006 * Math.sin(t * 60);
      if (t < T(242) + .1) kid.hide();
      // the wolves: walk in from the door to the fire, lie down, sleep
      if (t > T(274) - .2) {
        const k = ramp(t, T(274), T(280));
        const paths = [[V(4.4, 0, .4), V(-.7, 0, -1.65)], [V(5.0, 0, .7), V(-1.5, 0, -.85)]];
        dyn.wolves.forEach((w, i) => { const p = paths[i][0].clone().lerp(paths[i][1], ramp(t, T(274) + i * .4, T(280) + i * .3)); const asleep = t > T(284);
          standCard(w, X.cab + p.x, 0, p.z, cam, -1, [.95, .92, .98]); w.set(k < 1 ? 'stand' : 'lie', (t * 1.6 + i * .5) % 1, asleep ? 1 : 0, 0); });
      }
      if (odinHome) {
        const walk = ramp(t, T(291) - .6, T(294));
        const sitting = t > T(328);
        if (sitting) put('odin', -2.6, -.42, -.7, { expr: t > T(346) ? 'neutral' : 'neutral', look: .3, blink: t < T(339) + .6 ? 1 : bl(10) }, O);
        else put('odin', lerp(4.0, 2.0, walk), 0, lerp(.5, .3, walk), { expr: t < T(310) ? 'smug' : t < T(314) ? 'smug' : 'proud', look: -.6, lookY: t > T(314) ? -.45 : -.2, mouth: say(t, T(298), TE(309)), blink: bl(11, T(310)) }, O);
      }
      focusOn(kpos[0], .9, kpos[1], 2.4, 1.2);
      if (t > T(291) - .6) focusOn(2.0, 1.6, .3, 2.4, 1.0);
      if (t > T(328)) focusOn(-2.6, 1.2, -.7, 2.6, .9);
      if (t > T(286) - .1 && t < T(291)) focusOn(-1.0, .5, -1.3, 2.6, .9);
    } else if (t < T(357) + .3) {                              // chapter IV starts here: "What happened to your eye?"
      put('odin', -2.6, -.42, -.7, { expr: 'neutral', look: .4, gazeX: .7, blink: bl(10) }, O);
      put('kidM', -1.8, 0, .9, { expr: 'worried', look: -.6, mouth: say(t, T(352), TE(356)), blink: bl(12) }, O);
      dyn.wolves.forEach((w, i) => { standCard(w, X.cab + [-.7, -1.5][i], 0, [-1.65, -.85][i], cam, -1, [.95, .92, .98]); w.set('lie', 0, 1, 0); });
      focusOn(-2.2, 1.1, 0, 2.6, 1.0);
    } else {                                                   // chapter V: the chart, the slate, the carved door
      const atChart = t < T(469) || (t > T(490) && t < T(511));
      const pale = t > T(541) && t < T(549) ? 1 : 0;
      const oPos = atChart ? [-2.55, .9] : t < T(541) ? [-.6, -1.3] : [1.6, .1];
      put('odin', oPos[0], 0, oPos[1], { expr: atChart ? 'smile' : t < T(521) ? 'surprised' : t < T(541) ? 'worried' : 'surprised', look: atChart ? -.7 : t < T(541) ? .2 : .6,
        mouth: say(t, T(490), TE(497)) + say(t, T(544), TE(548)), blink: bl(13, T(511), T(521), T(541)), armL: atChart ? [100, 20] : undefined, sweat: t > T(521) && t < T(523) + .5 ? .8 : 0 }, { ...O, tint: pale ? [.82, .88, 1.05] : [1, 1, 1] });
      const carving = t > T(523) && t < T(541);
      const kp = carving ? [2.75, .55] : t > T(541) ? [2.75, .6] : [0, .45];
      put('kidM', kp[0], 0, kp[1], { expr: t < T(511) ? 'focused' : t < T(523) ? 'smile' : carving ? 'focused' : t < T(554) ? 'stare' : 'neutral', look: carving ? .7 : -.3, blink: t > T(554) ? 1 : bl(14, T(523), T(549)),
        armR: carving ? [70 + 12 * Math.sin(t * 14), 40] : undefined, propR: carving ? 'knife' : undefined, back: carving && cam.position.x < X.cab + 2.6 }, O);
      if (t > T(511) - .3 && t < T(523)) { const s = dyn.slate; s.position.set(X.cab, .825, -.2); s.rotation.set(-Math.PI / 2, 0, 0); s.scale.set(1, 1, 1); s.visible = true; s.paint(Math.floor(lin(t, T(511), T(521)) * 24), Math.floor(lin(t, T(511), T(521)) * 24)); }
      if (t > T(534)) { P.doorCarve.material.color.setRGB(1 + .8 * ramp(t, T(534), T(536)), 1 + .9 * ramp(t, T(534), T(536)), 1 + 1.2 * ramp(t, T(534), T(536))); } else P.doorCarve.material.color.setRGB(1, 1, 1);
      focusOn(atChart ? -3.2 : kp[0], 1.3, atChart ? .4 : kp[1], 2.4, 1.2);
      if (t > T(534) && t < T(541)) focusOn(3.15, 1.35, .5, 3, .5);
      if (t > T(541) && t < T(549)) focusOn(1.6, 1.7, .1, 2.6, .8);
      look.tint = [1.03, 1, .97];
    }
  }

  // ================================================================ EDGE OF THE WORLD
  else if (set === 'edg') {
    const key = P.moon.position, O = { key, lit: 1, shade: '#c0c4ec', rim: { color: '#9ab0ff', a: .35 } };
    runeA(P.runeL2, T(159), T(167) + .3);
    P.cabWin.material.color.copy(HDR(2.6, 1.5, .6));
    if (t < T(107)) {                                          // he carries you to the cabin
      const k = ramp(t, T(90), T(106));
      const o = put('odin', lerp(-2.2, .75, k), 0, lerp(5, -.6, k), { expr: 'neutral', look: .5, blink: bl(15) }, O);
      const bp = o.toWorld(30, 470, .12); dyn.baby.position.copy(bp); face(dyn.baby, cam); dyn.baby.visible = true; dyn.baby.set(0);
      for (const [i, side] of [[0, -1], [1, 1]]) ravenOn(dyn.rav[i], o, side, cam, { head: Math.sin(t + i) * .4 });
      focusOn(lerp(-2.2, .75, k), 1.5, lerp(5, -.6, k), 2, 2);
    } else if (t < T(153)) {                                   // two black shapes drop out of the sky
      const k = lin(t, T(144) + .3, T(153));
      for (const i of [0, 1]) { const r = dyn.rav[i]; const p = V(-6 + i * 1.2, 10 - i, -14).lerp(V(-.9 + i * .5, 1.6, -1.2), S(k)); r.position.set(X.edg + p.x, p.y, p.z); face(r, cam); r.scale.set(1.6, 1.6, 1); r.visible = true; r.set('fly', (t * 3.4 + i * .3) % 1, i === 0 && k > .3 && k < .5 ? 1 : 0, 0); }
      focusOn(-2, 5, -8, 1.5, 4);
    } else if (t < T(231)) {                                   // across the nine worlds
      for (const i of [0, 1]) { const r = dyn.rav[i]; const u = lin(t, T(159), T(167)); r.position.set(X.edg - 10 + u * 22 + i * 1.4, 7 + Math.sin(u * 6 + i) * .6 + i * .6, -14 - i); face(r, cam); r.scale.set(2.2, 2.2, 1); r.visible = true; r.set('fly', (t * 2.6 + i * .5) % 1, 0, 0); }
      focusOn(0, 7, -14, 1.5, 6);
    } else if (t < T(242) + .3) {                              // the wolves at the door
      dyn.wolves.forEach((w, i) => { standCard(w, X.edg + [-.4, 1.7][i], 0, [.4, 1.0][i], cam, i ? -1 : 1, [.9, .92, 1.0]); w.set('stand', ((t * .6) + i * .5) % 1 * 0, 0, 0); });
      dyn.eyeGlow[0].material.opacity = 0;
      focusOn(1.0, .9, .6, 2.4, 1.4);
    } else if (t < T(609)) {                                   // Sleipnir; the choice of worlds; the ride
      const riding = t > T(605) - .1;
      const hx = riding ? lerp(1.0, 10, ramp(t, T(605), T(609))) : lerp(4.6, 2.4, ramp(t, T(557), T(563))), hz = riding ? .4 : .6;
      standCard(dyn.horse, X.edg + hx, 0, hz, cam, 1, [.95, .96, 1.02]);
      dyn.horse.set(riding || (t > T(569) && t < T(577)) ? (t * 2.2) % 1 : (t > T(557) && t < T(563) ? (t * 1.1) % 1 : 0), riding || (t > T(569) && t < T(577)) ? 1 : 0);
      if (riding) {
        const bob = .06 * Math.abs(Math.sin(t * 2.2 * Math.PI));
        const o = put('odin', hx - .35, .78 + bob, hz - .2, { expr: 'laugh', look: .3, blink: bl(16), laughMarks: .8 }, O);
        put('kidHat', hx + .45, 1.08 + bob, hz - .12, { expr: 'grin', look: .4, blink: bl(17) }, O); void o;
        focusOn(hx, 1.6, hz, 2, 2);
      } else {
        const o = put('odin', -.6, 0, 1.2, { expr: t < T(577) ? 'smile' : 'smug', look: .6, mouth: say(t, T(577), TE(579)), blink: bl(16, T(577)), propR: 'spear' }, O);
        ravenOn(dyn.rav[0], o, -1, cam, { head: Math.sin(t) * .4 });
        put('kidHat', .3, 0, 1.6, { expr: t < T(563) ? 'surprised' : 'grin', look: .7, blink: bl(17, T(563)) }, O);
        focusOn(1.2, 1.3, 1, 2.2, 1.6);
        if (t > T(582)) focusOn(0, 6, -30, 1.5, 8);
      }
    } else {                                                   // years pass; the winter that never ends
      const winter = ramp(t, T(817), T(820));
      put('odin', -.4, 0, .8, { expr: t < T(822) ? 'neutral' : 'worried', look: .4, lookY: t > T(822) ? .6 : 0, blink: bl(18, T(822)), propR: 'spear' }, { ...O, tint: [1 - .1 * winter, 1 - .08 * winter, 1] });
      put('adult', .6, 0, 1.0, { expr: t < T(817) ? 'neutral' : 'worried', look: -.4, lookY: t > T(822) ? .5 : 0, blink: bl(19, T(817)) }, O);
      P.hemi.intensity = .9 - .3 * winter;
      focusOn(0, 1.5, 1, 2.2, 1.6);
      look.tint = [.92, .96, 1.1];
    }
    look.tint = look.tint[0] === 1 ? [.94, .97, 1.08] : look.tint;
  }

  // ================================================================ WELL (and the nine nights)
  else if (set === 'wel') {
    const mem = t > T(469) - .2 && t < T(490);
    const key = P.wellL.position, O = { key, lit: 1, shade: '#b8c4f0', rim: { color: '#7ac0ff', a: .45 } };
    P.ring.material.opacity = .3 + .1 * Math.sin(t * 2);
    runeA(P.runeA, T(357), T(451)); runeA(P.runeT, T(469), T(490));
    if (!mem) {
      const k = ramp(t, T(357), T(369));
      const oP = [lerp(-1.6, -.9, k), lerp(1.2, -.4, k)], kP = [lerp(-.6, 0, k), lerp(1.6, -.3, k)];
      put('odin', oP[0], 0, oP[1], { expr: t < T(395) ? 'neutral' : t < T(416) ? 'focused' : t < T(442) ? 'worried' : 'neutral', look: t > T(442) ? .8 : .45, lookY: t > T(416) && t < T(427) ? -.6 : 0,
        mouth: say(t, T(383), TE(394)) + say(t, T(406), TE(410)) + say(t, T(421), TE(437)), blink: bl(20, T(395), T(416), T(442)), lid: t > T(444) ? .35 : 0,
        shush: t > T(400) && t < T(406) ? ramp(t, T(400), T(401)) : 0, shushTo: 'eye', noArmR: t > T(400) && t < T(406), armR: t > T(383) && t < T(395) ? [85, 10] : undefined }, O);
      put('kidM', kP[0], 0, kP[1], { expr: t < T(374) ? 'neutral' : t < T(395) ? 'surprised' : t < T(442) ? 'worried' : 'worried', look: -.5, lookY: t < T(395) ? -.2 : .3, mouth: say(t, T(395), TE(399)) + say(t, T(411), TE(415)), blink: bl(21, T(374), T(395)), sweat: t > T(444) ? .7 : 0 }, O);
      if (t > T(374) - .3) {                                   // Mimir's head rises out of the black water
        const rise = ramp(t, T(374) - .3, T(377));
        put('mimir', 0, lerp(-2.6, -1.27, rise), -2.6, { expr: t < T(380) ? 'neutral' : 'smile', blink: t < T(380) ? 1 : bl(22, T(380)), look: .2, lookY: .2 }, { ...O, scale: 1.2, lit: 1, rim: { color: '#7ac0ff', a: .6 } });
      }
      if (t > T(421) && t < T(427)) { dyn.pond.position.set(X.wel + .5, .2, -2.3); dyn.pond.material.opacity = ramp(t, T(421), T(422)) * (1 - ramp(t, T(426), T(427))) * (.7 + .3 * Math.sin(t * 6)); }
      focusOn(-.4, 1.2, -1.2, 2.4, 1.6);
      if (t > T(370) && t < T(383)) focusOn(0, .6, -2.6, 2.6, .8);
    } else {                                                   // the memory: nine nights on the world tree
      const night = Math.min(8, Math.floor(lin(t, T(475), T(481)) * 9));
      put('odin', 3.0, 2.95, -4.55, { expr: 'focused', blink: 1, look: 0, propR: t > T(485) ? 'spear' : undefined, armR: t > T(485) ? [20, 10] : undefined }, { ...O, tint: [.9 - night * .02, .86 - night * .02, .8] });
      dyn.float.forEach((r, i) => { if (t < T(485) - .5) return; const a = i / dyn.float.length * 6.283 + t * .4, rr = 1.3 + .2 * Math.sin(t + i);
        r.position.set(X.wel + 3.0 + Math.cos(a) * rr, 3.9 + Math.sin(a * 2) * .5, -4.35 + Math.sin(a) * .5); face(r, cam); r.set(ramp(t, T(485) - .4 + i * .1, T(485) + .4 + i * .1)); });
      focusOn(2.5, 3.9, -5.5, 2.4, 1.2);
      look.sat = .55; look.tint = [1.15, 1.0, .78];
    }
  }

  // ================================================================ JOTUNHEIM
  else if (set === 'jot') {
    for (const [i, f] of P.fire.entries()) f.scale.set(1, 1 + .2 * Math.sin(t * 15 + i * 2), 1);
    P.fireL.intensity = 5 * (1 + .1 * Math.sin(t * 11));
    const dawn = ramp(t, T(639), T(642));
    runeA(P.runeH, T(605), T(677));
    const key = P.fireL.position, O = { key, lit: -1, shade: '#c0c8ec', rim: { color: '#ff9a50', a: .4 } };
    if (t < T(621) - .3) {                                     // the arrival on Sleipnir
      const k = ramp(t, T(609) - .2, T(614));
      const hx = lerp(-14, -3.4, k);
      standCard(dyn.horse, X.jot + hx, 0, .4, cam, 1, [.95, .96, 1.02]); dyn.horse.set(k < 1 ? (t * 2.2) % 1 : 0, k < 1 ? 1 : 0);
      const bob = k < 1 ? .06 * Math.abs(Math.sin(t * 2.2 * Math.PI)) : 0;
      put('odin', hx - .35, .78 + bob, .2, { expr: t < T(618) ? 'laugh' : 'smile', laughMarks: t < T(618) ? .8 : 0, look: .3, mouth: say(t, T(618), TE(620)), blink: bl(23, T(618)) }, O);
      put('kidHat', hx + .45, 1.08 + bob, .28, { expr: 'grin', look: .4, blink: bl(24) }, O);
      focusOn(hx, 1.8, .3, 2.2, 1.6);
    } else {
      const lean = t > T(639) ? .22 * ramp(t, T(639), T(642)) : 0;
      const gEx = t < T(632) ? 'angry' : t < T(639) ? 'surprised' : 'grin';
      put('giant', -2.6, 0, -3.8, { expr: gEx, look: .5, blink: bl(25, T(632), T(639)), mouth: t > T(639) ? say(t, T(641), T(647)) * .7 : 0 }, { ...O, scale: 2.3, tint: [.86, .94, 1.08], pitch: lean });
      put('giant2', 2.4, 0, -4.0, { expr: gEx, look: -.5, blink: bl(26, T(632), T(639)) }, { ...O, scale: 2.4, tint: [.86, .94, 1.08], pitch: lean });
      put('giantB', .3, 0, -5.4, { expr: gEx, look: 0, blink: bl(27, T(632), T(639)) }, { ...O, scale: 2.5, tint: [.84, .92, 1.06] });
      put('kidHat', .6, 0, -1.2, { expr: t < T(632) ? 'neutral' : t < T(639) ? 'focused' : 'grin', look: -.2, lookY: .5, mouth: t > T(636) && t < T(639) ? flap(ENV, t, FPS) * .6 : 0, blink: bl(28, T(632)), armR: t > T(632) && t < T(636) ? [110, 30] : undefined }, O);
      if (t > T(647) - .2) put('odin', -6.35, 0, 2.5, { expr: t < T(663) ? 'neutral' : 'worried', look: .7, blink: bl(29, T(663)), sweat: t > T(666) ? 1 : 0 }, { key, lit: 1, shade: '#a8b0e0', rim: { color: '#ff9a50', a: .5 }, tint: [.82, .84, .95] });
      P.moon.intensity = 1.2 + 1.2 * dawn; P.hemi.color.set(dawn > .5 ? '#ffc8a8' : '#7aa0f0');
      look.tint = [1 + .08 * dawn, 1, 1.06 - .1 * dawn];
      focusOn(.6, 1.2, -1.2, 2.4, 2.2);
      if (t > T(647) - .2) focusOn(-6.35, 1.6, 2.5, 2.6, 1.0);
      if (t > T(670)) look.vignette = .4 + .5 * ramp(t, T(670), T(677));
    }
  }

  // ================================================================ CAVE (Fenrir)
  else if (set === 'cav') {
    for (const tt of P.torches) { tt.f.scale.set(1, 1 + .2 * Math.sin(t * 17 + tt.l.position.x), 1); tt.l.intensity = 3 * (1 + .1 * Math.sin(t * 13 + tt.l.position.x)); }
    const memTyr = t > T(720) - .2 && t < T(738) + .1;
    const broken = t > T(828);
    dyn.chain.visible = !broken; dyn.chainBroken.visible = broken;
    runeA(P.runeE, T(677), T(810));
    const breathe = 1 + .025 * Math.sin(t * 1.4);
    const eyeOpen = broken ? 1 : memTyr ? 1 : ramp(t, T(765), T(768));
    const mouth = memTyr ? (t < T(737) ? .55 : Math.max(0, .55 - (t - T(737)) * 6)) : (t > T(777) && t < TE(791) ? flap(ENV, t, FPS) * .5 : 0);
    const f = dyn.fen; const fh = f.geometry.parameters.height;
    f.position.set(X.cav, 3.21 + (broken ? ramp(t, T(828), T(830)) * .8 : 0), -9); face(f, cam); f.rotation.y = 0; f.scale.set(1, breathe, 1); f.visible = true;
    f.set(broken ? 'lie' : 'lie', eyeOpen, mouth, 0); f.material.color.setRGB(...(memTyr ? [1.0, .9, .72] : [1, 1, 1]));
    if (eyeOpen > .1) { dyn.eyeGlow[0].position.set(X.cav + 2.75, 2.76, -8.8); dyn.eyeGlow[0].material.opacity = .6 * eyeOpen * (.8 + .2 * Math.sin(t * 4)); }
    const key = P.torches[0].l.position, O = { key, lit: -1, shade: '#b8bce8', rim: { color: '#ff9a50', a: .45 } };
    if (memTyr) {
      const ty = put('tyr', 5.35, 1.2, -8.6, { expr: t < T(737) ? 'focused' : 'worried', look: -.8, blink: bl(30, T(737)), noArmR: t < T(737) + .05 }, { ...O, tint: [1.0, .9, .72] });
      if (t < T(737) + .05) dyn.armT.set(1, V(X.cav + 4.7, 1.8, -8.9), { tint: [1.0, .9, .72] });
      focusOn(4.6, 2.1, -8.8, 2.6, 1.2);
      look.sat = .55; look.tint = [1.15, 1.0, .78];
      if (t > T(737) - .02 && t < T(737) + .25) look.flash = .4;
      void ty;
    } else if (!broken) {
      put('odin', -1.6, 0, -3.2, { expr: t < T(744) ? 'neutral' : t < T(763) ? 'worried' : 'worried', look: .5, mouth: say(t, T(744), TE(762)), blink: bl(31, T(744)) }, O);
      put('teen', -.6, 0, -2.8, { expr: t < T(763) ? 'neutral' : t < T(774) ? 'surprised' : 'worried', look: .6, blink: bl(32, T(763), T(774)), sweat: t > T(769) ? 1 : 0, back: cam.position.z > -1.5 && t > T(792) }, O);
      // cat footsteps and fish breath along the chain
      if (t > T(705) && t < T(716)) { const cat = t < T(711); dyn.float.forEach((r, i) => { if (i > 5) return; const u = ((t * .25 + i / 6) % 1);
        const p = V(X.cav - 4.4, 1.7, -6.4).lerp(V(X.cav + 1.9, 2.45, -8.85), u); p.y -= Math.sin(u * Math.PI) * .9 - .25; r.position.copy(p); face(r, cam); r.set(.8); r.scale.setScalar(cat ? .5 : .4); }); }
      focusOn(-1.1, 1.6, -3.0, 2.4, 1.4);
      if (t > T(688) && t < T(696) + .2) focusOn(2.6, 2.4, -9, 1.6, 4);
      if (t > T(696) + .2 && t < T(720)) focusOn(-3.0, 1.8, -6.6, 2.4, 1.4);
      if (t > T(763) && t < T(792)) focusOn(2.5, 2.6, -9, 2.2, 2);
    } else {
      focusOn(-2, 2, -7, 2, 3);
    }
    look.tint = [.98, .96, 1.06];
  }

  // ================================================================ RAGNAROK (and the new world)
  else if (set === 'rag') {
    const green = t > T(938);
    P.skyBurn.visible = !green; P.skyGreen.visible = green; P.ground.material = green ? P.groundGreen : P.groundBurn;
    P.fires.visible = !green; P.flowers.visible = green; P.stone.visible = green;
    for (const [i, f] of P.fireMeshes.entries()) f.scale.set(1, 1 + .25 * Math.sin(t * 9 + i), 1);
    P.burnL.intensity = green ? 0 : 4 * (1 + .15 * Math.sin(t * 7));
    P.key.color.set(green ? '#fff0d0' : '#ffb080'); P.key.intensity = green ? 2.6 : 1.8;
    P.hemi.color.set(green ? '#a8d0ff' : '#c86a5a'); P.hemi.groundColor.set(green ? '#5a8a4a' : '#3a2030'); P.hemi.intensity = green ? 1.1 : .8;
    runeA(P.runeR, T(940), T(964));
    const key = P.key.position, O = { key, lit: 1, shade: green ? '#e6e1f4' : '#d8b8c8', rim: { color: green ? '#fff0c0' : '#ff7040', a: .45 } };
    const hatOff = t > T(866) + .25, hatOn = t > T(871) + .35, named = t > T(962) + .2;
    if (t < T(926)) {
      const backV = t > T(848) - .2 && t < T(857);
      const odinName = hatOff ? 'odinBare' : 'odin';
      put(odinName, -.6, 0, 0, { expr: t < T(857) ? 'focused' : t < T(876) ? 'neutral' : 'smile', look: backV ? 0 : .45, back: backV, mouth: say(t, T(876), TE(882)) + say(t, T(885), TE(909)) + say(t, T(910), TE(923)), blink: bl(33, T(857), T(876)),
        propR: t > T(853) - .1 && !hatOff ? 'spear' : undefined, armR: t > T(853) && t < T(866) ? [165, -10] : undefined, shush: 0 }, O);
      put(hatOn ? 'adultHat' : 'adult', .6, 0, .1, { expr: t < T(848) ? 'focused' : t < T(871) ? 'worried' : t < T(899) ? 'surprised' : 'focused', look: backV ? 0 : -.45, back: backV, blink: bl(34, T(848), T(871), T(899)) }, O);
      if (t > T(848) - .3) {                                  // the wolf runs at you
        const k = ramp(t, T(848), T(926));
        const z = lerp(-44, -9, k), x = lerp(-16, 1.5, k);
        const f = dyn.fen; f.position.set(X.rag + x, 2.6, z); face(f, cam); f.scale.set(1, 1, 1); f.visible = true; f.set('run', 1, .6, (t * 1.2) % 1);
        f.material.color.setRGB(.82, .74, .8);
      }
      focusOn(0, 1.6, 0, 2.2, 1.4);
      if (backV) focusOn(0, 2.6, -18, 1.5, 6);
    } else {
      const fin = named ? 'allfather' : 'adultHat';
      const a = put(fin, .6, 0, .1, { expr: t < T(940) ? 'worried' : t < T(959) ? 'neutral' : named ? 'smile' : 'focused', look: -.3, blink: bl(35, T(940), T(959), T(962)) }, O);
      if (t > T(942)) for (const [i, side] of [[0, -1], [1, 1]]) {
        const land = ramp(t, T(942) + i * .3, T(944) + i * .3);
        ravenOn(dyn.rav[i], a, side, cam, { pose: land < 1 ? 'land' : 'perch', open: t > T(950) && t < T(959) ? (Math.sin(t * 20 + i) > 0 ? .5 : .1) : 0, head: t > T(950) ? -.4 : 0, up: (1 - land) * 300 });
        if (land < 1) dyn.rav[i].set('fly', (t * 3 + i * .4) % 1, 0, 0);
      }
      if (t > T(950)) { const r = dyn.eyeRune; const p = a.toWorld(0, -90, .6); r.position.set(p.x, p.y, p.z + .2); face(r, cam); r.scale.setScalar(.6); r.set(.7 * ramp(t, T(950), T(952)) * (named ? 1 - ramp(t, T(963), T(964)) : 1)); }
      if (t < T(940)) { const f = dyn.fen; f.visible = t < T(927); f.position.set(X.rag + .4, 2.6, -2.5); face(f, cam); f.scale.set(-1, 1, 1); f.set('run', 1, .9, .3); }
      focusOn(.6, 1.6, .1, 2.4, 1.2);
      if (t > T(928) && t < T(940)) focusOn(0, 1.5, -2, 1.8, 3);
      if (t > T(926) - .05 && t < T(926) + .6) look.flash = .9 * (1 - lin(t, T(926), T(926) + .6));
      if (t > T(962) + .1 && t < T(962) + .6) look.flash = .5 * (1 - lin(t, T(962) + .1, T(962) + .6));
    }
    look.tint = green ? [1.02, 1.02, .98] : [1.1, .95, .9];
    look.sat = green ? 1.2 : 1.1;
  }

  dyn.snow.update(t); dyn.motes.update(t); dyn.embers.update(t); dyn.fog.update(t);
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY (chapters, runes, choices, the chart, the outro)
const CHAP = [[83, 'I. THE WANDERER'], [153, 'II. TWO RAVENS'], [231, 'III. THE WOLVES'], [346, 'IV. THE EYE'], [451, 'V. NINE NIGHTS'], [557, 'VI. SLEIPNIR'], [677, 'VII. FENRIR'], [810, 'VIII. RAGNARÖK'], [964, 'THE DOOR']];
let chartC = null;
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
  const txt = (text, x, y, size, col = '#ffffff', a = 1, align = 'center') => { g.save(); g.globalAlpha = a; g.font = `900 ${size * s}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); g.restore(); };
  const stamp = (text, a0, a1, { y = .14, size = 64, col = '#ffd23a', x = .5 } = {}) => {
    if (t < a0 || t > a1) return; const a = Math.min(1, (t - a0) * 6, (a1 - t) * 5), sc = 1 + .2 * Math.max(0, 1 - (t - a0) * 6);
    g.save(); g.translate(Wd * x, H * y); g.scale(sc, sc); txt(text, 0, 0, size, col, a); g.restore();
  };
  // the title in the first seconds
  if (OPT.title && t < T(5) + .3) { const a = Math.min(1, t * 5, (T(5) + .3 - t) * 4);
    txt('WHAT IF', Wd * .5, H * .2, 64, '#ffffff', a); txt('ODIN RAISED YOU?', Wd * .5, H * .31, 112, '#ffd23a', a); }
  // chapter bars: dark band, cold silver edges, rune dots
  if (OPT.bars) for (const [i, name] of CHAP) {
    const t0 = T(i) + .15, u = (t - t0) / 2.4; if (u < 0 || u > 1) continue;
    const a = Math.min(1, u * 8, (1 - u) * 6); g.save(); g.globalAlpha = a; g.font = `900 ${54 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(name).width + 140 * s, y = H * .1;
    g.fillStyle = 'rgba(14,16,40,.84)'; g.fillRect(Wd / 2 - tw / 2, y - 46 * s, tw, 92 * s);
    g.fillStyle = '#c8d4ec'; g.fillRect(Wd / 2 - tw / 2, y - 46 * s, tw, 6 * s); g.fillRect(Wd / 2 - tw / 2, y + 40 * s, tw, 6 * s);
    for (const sx of [-1, 1]) drawRune(g, 'EYE', Wd / 2 + sx * (tw / 2 - 34 * s), y, 18 * s, { col: '#9fe0ff', w: .16 });
    g.fillStyle = '#eef4ff'; g.fillText(name, Wd / 2, y + 3 * s); g.restore();
  }
  // the rune hunt: nine empty slots ("find them")
  const slots = (a, filled = 0) => { const n = 9, w = 74 * s, x0 = Wd / 2 - (n * w) / 2, y = H * .3;
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(14,16,40,.8)'; g.beginPath(); g.roundRect(x0 - 20 * s, y - 56 * s, n * w + 40 * s, 112 * s, 18 * s); g.fill();
    const word = ['A', 'L', 'L', 'F', 'A', 'T', 'H', 'E', 'R'];
    for (let i = 0; i < n; i++) { const cx = x0 + w * (i + .5); g.strokeStyle = '#7a8ab8'; g.lineWidth = 4 * s; g.strokeRect(cx - 28 * s, y - 40 * s, 56 * s, 80 * s);
      if (i < filled) drawRune(g, word[i], cx, y, 30 * s, { col: '#bff0ff', w: .14, glowCol: 'rgba(90,190,255,.9)' }); else txt('?', cx, y + 2 * s, 40, '#7a8ab8'); }
    g.restore(); };
  if (t > T(64) && t < T(83)) { const a = Math.min(1, (t - T(64)) * 4, (T(83) - t) * 3); txt('9 RUNES ARE HIDDEN', Wd / 2, H * .17, 58, '#9fe0ff', a); slots(a); }
  // the three choices: PAUSE, two cards, "comment", a countdown in the pause
  const choice = (i0, iA, iB, iC, iLast, iNext, a, b, icons) => {
    const t0 = T(i0), tEnd = T(iNext); if (t < t0 || t > tEnd) return;
    const fade = Math.min(1, (t - t0) * 4, (tEnd - t) * 4);
    txt('⏸  PAUSE', Wd / 2, H * .14, 70, '#ffffff', fade);
    const card2 = (k, label, x, on, icon) => { const tt = T(k); if (t < tt) return; const pop = 1 + .12 * Math.max(0, 1 - (t - tt) * 5);
      g.save(); g.globalAlpha = fade; g.translate(Wd * x, H * .4); g.scale(pop, pop);
      g.fillStyle = on ? 'rgba(20,24,60,.9)' : 'rgba(20,24,60,.85)'; g.beginPath(); g.roundRect(-300 * s, -110 * s, 600 * s, 220 * s, 26 * s); g.fill();
      g.strokeStyle = label[0] === 'A' ? '#ffd23a' : '#9fe0ff'; g.lineWidth = 7 * s; g.stroke();
      txt(label[0], -220 * s, 0, 120, label[0] === 'A' ? '#ffd23a' : '#9fe0ff');
      txt(label.slice(3), 50 * s, -10 * s, label.length > 16 ? 40 : 48, '#ffffff'); icon && icon(g, 50 * s, 58 * s, s);
      g.restore(); };
    card2(iA, a, .3, false, icons[0]); card2(iB, b, .7, false, icons[1]);
    if (t > T(iC)) { txt('COMMENT A or B', Wd / 2, H * .64, 64, '#ffd23a', fade);
      const p0 = TE(iLast), step = (T(iNext) - p0 - .1) / 3, n = 3 - Math.floor((t - p0) / step);
      if (t > p0 && n > 0 && n <= 3) { const ph = ((t - p0) / step) % 1; g.save(); g.globalAlpha = fade * (1 - ph * .6); txt(String(n), Wd / 2, H * .5, 150 * (1 + .3 * (1 - ph)), '#ffffff'); g.restore(); } }
  };
  const icoLock = (g2, x, y, s2) => { g2.save(); g2.translate(x, y); g2.strokeStyle = '#ffd23a'; g2.lineWidth = 5 * s2; g2.strokeRect(-18 * s2, -6 * s2, 36 * s2, 26 * s2); g2.beginPath(); g2.arc(0, -6 * s2, 12 * s2, Math.PI, 0); g2.stroke(); g2.restore(); };
  const icoDoor = (g2, x, y, s2) => { g2.save(); g2.translate(x, y); g2.strokeStyle = '#9fe0ff'; g2.lineWidth = 5 * s2; g2.strokeRect(-16 * s2, -22 * s2, 32 * s2, 44 * s2); g2.beginPath(); g2.moveTo(-16 * s2, -22 * s2); g2.lineTo(6 * s2, -14 * s2); g2.lineTo(6 * s2, 28 * s2); g2.lineTo(-16 * s2, 22 * s2); g2.stroke(); g2.restore(); };
  choice(246, 253, 257, 260, 262, 263, 'A: LOCK THE DOOR', 'B: OPEN IT', [icoLock, icoDoor]);
  choice(582, 588, 595, 602, 604, 605, 'A: ASGARD', 'B: JOTUNHEIM', [null, null]);
  choice(792, 796, 800, 804, 809, 810, 'A: KEEP HIM CHAINED', 'B: SET HIM FREE', [null, null]);
  // name tags
  stamp('HUGINN', T(153), T(156) + .3, { x: .38, y: .3, size: 52, col: '#ffffff' }); stamp('MUNINN', T(154) + .2, T(156) + .3, { x: .62, y: .3, size: 52, col: '#ffffff' });
  stamp('THOUGHT', T(156), T(159), { x: .38, y: .38, size: 40, col: '#9fe0ff' }); stamp('MEMORY', T(158), T(159), { x: .62, y: .38, size: 40, col: '#9fe0ff' });
  stamp('GERI', T(286), T(289), { x: .38, y: .3, size: 52, col: '#ffffff' }); stamp('FREKI', T(288), T(291), { x: .62, y: .3, size: 52, col: '#ffffff' });
  stamp('MIMIR', T(383), T(387), { y: .25, size: 60, col: '#9fe0ff' }); stamp('SLEIPNIR', T(562), T(566), { y: .25, size: 60 }); stamp('8 LEGS', T(567) - .2, T(569) + .3, { x: .7, y: .36, size: 52, col: '#ffffff' });
  stamp('FENRIR', T(695), T(698), { y: .25, size: 80, col: '#ffd23a' }); stamp('TYR', T(728), T(732), { x: .7, y: .28, size: 56, col: '#ffffff' }); stamp('RAGNARÖK', T(830) + .1, T(833), { y: .3, size: 96, col: '#ff7040' });
  if (t > T(475) && t < T(485)) { const n = Math.min(9, 1 + Math.floor(lin(t, T(475), T(481)) * 9)); txt(`NIGHT ${n}`, Wd * .8, H * .2, 64, '#ffe0a0', Math.min(1, (t - T(475)) * 4, (T(485) - t) * 3)); }
  stamp('THE ALLFATHER', T(962) + .1, T(964) + .2, { y: .26, size: 84, col: '#ffd23a' });
  // the rune chart, full screen, in chapter V ("Remember this chart")
  if (t > T(500) - .2 && t < T(511) - .2) {
    chartC ||= chartCanvas(1600, 900);
    const a = Math.min(1, (t - T(500) + .2) * 4, (T(511) - .2 - t) * 4), sc = .8 + .04 * lin(t, T(500), T(511));
    g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(10,10,24,.6)'; g.fillRect(0, 0, Wd, H);
    const w = Wd * sc, h = w * 900 / 1600; g.drawImage(chartC, (Wd - w) / 2, (H - h) / 2 - H * .03, w, h); g.restore();
    if (t > T(503)) txt('SCREENSHOT THIS 📸', Wd / 2, H * .93, 46, '#ffd23a', a);
  }
  // the dreamed rune flashes in the middle of the frame
  if (t > T(555) && t < T(557) + .2) { const a = Math.sin(Math.PI * lin(t, T(555), T(557) + .2)); g.save(); g.globalAlpha = a; drawRune(g, 'EYE', Wd / 2, H * .42, 150 * s, { col: '#d8f6ff', w: .12, glowCol: 'rgba(90,190,255,.9)' }); g.restore(); }
  // the mid-video call (~70 %), before the wolf opens its eye
  drawCta(g, t, T(744) - .2, Wd, H, 'Subscribe, the ending changes everything', { y: .2, heart: false });
  // the outro: the nine runes fill in; the three letters; the next god; subscribe
  if (t > T(994) && t < T(1014)) { const a = Math.min(1, (t - T(994)) * 3, (T(1014) - t) * 3); txt('DID YOU FIND THEM?', Wd / 2, H * .17, 58, '#9fe0ff', a); slots(a, Math.min(9, Math.floor(lin(t, T(996) + .2, T(996) + 2.8) * 9) + (t > T(996) + 2.8 ? 9 : 0))); if (t > T(1005)) txt('COMMENT THE WORD 👇', Wd / 2, H * .45, 54, '#ffd23a', a); }
  if (t > T(1014) && t < T(1036)) { const a = Math.min(1, (t - T(1014)) * 3, (T(1036) - t) * 3);
    [['DOOR', 1020], ['WORLD', 1021], ['WOLF', 1022]].forEach(([w, i], k) => { if (t < T(i)) return; const x = Wd * (.3 + k * .2), y = H * .3;
      g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(20,24,60,.88)'; g.beginPath(); g.roundRect(x - 150 * s, y - 80 * s, 300 * s, 160 * s, 20 * s); g.fill(); g.strokeStyle = k === 2 ? '#ff7040' : '#9fe0ff'; g.lineWidth = 6 * s; g.stroke(); g.restore();
      txt(w, x, y - 28 * s, 50, '#ffffff', a); txt(k === 2 ? '?' : 'A / B', x, y + 36 * s, 46, k === 2 ? '#ff7040' : '#ffd23a', a); }); }
  if (t > T(1036)) {
    const a = Math.min(1, (t - T(1036)) * 3);
    txt('WHO RAISES YOU NEXT?', Wd / 2, H * .16, 62, '#ffffff', a);
    [['ZEUS', 1043, '#ffd23a'], ['ANUBIS', 1044, '#c8a0ff'], ['POSEIDON', 1046, '#7ad0ff']].forEach(([w, i, c], k) => { if (t < T(i)) return; const pop = 1 + .2 * Math.max(0, 1 - (t - T(i)) * 5); const x = Wd * (.28 + k * .22), y = H * .3;
      g.save(); g.translate(x, y); g.scale(pop, pop); g.globalAlpha = a; g.fillStyle = 'rgba(20,24,60,.88)'; g.beginPath(); g.roundRect(-160 * s, -60 * s, 320 * s, 120 * s, 20 * s); g.fill(); g.strokeStyle = c; g.lineWidth = 6 * s; g.stroke(); g.restore(); txt(w, x, y + 2 * s, 54, c, a); });
    if (t > T(1050)) {
      const k = Math.min(1, (t - T(1050)) / .35), pop = k < 1 ? 1 + .25 * Math.sin(k * Math.PI) : 1 + .04 * Math.sin((t - T(1050)) * 6), done = t > T(1051) + .45;
      const bw = 440 * s * pop, bh = 104 * s * pop, x = Wd / 2 - bw / 2, y = H * .62 - bh / 2;
      g.save(); g.globalAlpha = Math.min(1, k * 1.5); g.fillStyle = done ? '#5a5a6a' : '#e8283a'; g.beginPath(); g.roundRect(x, y, bw, bh, 20 * s); g.fill(); g.strokeStyle = '#2a1a2c'; g.lineWidth = 6 * s; g.stroke();
      g.fillStyle = '#fff'; g.font = `900 ${48 * s * pop}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(done ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', Wd / 2, y + bh / 2 + 2 * s); g.restore();
      const hk = ramp(t, T(1050) + .2, T(1051) + .3), hx = lerp(Wd * .66, Wd / 2 + 60 * s, hk), hy = lerp(H * .8, H * .64, hk) + (t > T(1051) + .3 && t < T(1051) + .5 ? 8 * s : 0);
      g.save(); g.translate(hx, hy); g.fillStyle = '#ffffff'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 5 * s; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 54 * s); g.lineTo(14 * s, 42 * s); g.lineTo(24 * s, 64 * s); g.lineTo(34 * s, 58 * s); g.lineTo(24 * s, 38 * s); g.lineTo(42 * s, 38 * s); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
  }
}

// ---------------------------------------------------------------- THUMBNAIL (render.mjs --thumb --nocap --stills=0.5)
// The stranger at the door in the snow: one eye, the wide hat, two ravens; the warm doorway with the baby. No spoiler.
const TH = Object.assign({ cx: 1.3, cy: 1.45, cz: 2.4, lx: -.1, ly: 2.1, lz: -1.6, fov: 44, ox: -.55, oz: -.2 }, JSON.parse(Q.get('th') || '{}'));
function thumbFrame(t, ctx) {
  const { cam } = ctx;
  for (const k of SETS) { const P = sets[k]; const on = k === 'vil'; P.g.visible = on; for (const l of P.lights) l.visible = on; }
  for (const c of Object.values(cast)) c.hide(); dyn.armT.hide();
  for (const m of [...dyn.rav, ...dyn.wolves, dyn.horse, dyn.fen, dyn.baby, dyn.slate, ...dyn.float, dyn.eyeRune, ...dyn.shards]) m.visible = false;
  dyn.chain.visible = dyn.chainBroken.visible = false; dyn.set = 'vil';
  const P = sets.vil; P.doorPivot.rotation.y = 1.6; P.doorL.intensity = 3; P.rune.set(0);
  // he carries you away from the open door; your mother in the doorway behind him
  cam.position.set(X.vil + TH.cx, TH.cy, TH.cz); cam.lookAt(X.vil + TH.lx, TH.ly, TH.lz); cam.fov = TH.fov; cam.updateProjectionMatrix();
  const odin = cast.odin; odin.show(); stand(odin, X.vil + TH.ox, 0, TH.oz, cam, [1, 1, 1]);
  odin.draw({ expr: 'focused', look: -.45, lid: .05, lit: 1, shade: '#c8ccf0', rim: { color: '#ffb070', a: .4 }, blink: 0 }); odin.castFrom(P.torch.position);
  ravenOn(dyn.rav[0], odin, -1, cam, { open: .8, head: .2 }); ravenOn(dyn.rav[1], odin, 1, cam, { head: -.3 });
  const bp = odin.toWorld(30, 470, .12); dyn.baby.position.copy(bp); face(dyn.baby, cam); dyn.baby.visible = true; dyn.baby.set(1);
  const mom = cast.mom; mom.show(); stand(mom, X.vil + .02, .02, -3.55, cam, [1, 1, 1]);
  mom.draw({ expr: 'worried', look: -.4, lookY: .1, sweat: .9, noArmL: true, noArmR: true, lit: 1, shade: '#e0c8b0', rim: { color: '#ffb070', a: .4 }, blink: 0 });
  dyn.snow.update(3);
  return { focus: cam.position.distanceTo(V(X.vil + TH.ox, 1.7, TH.oz)), coc: 3.4, range: .8, sat: 1.25, lift: [.04, .04, .1], bloom: 1.15, vignette: .5, tint: [.98, .98, 1.08], captions: false };
}
