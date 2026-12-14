// odin_short — a vertical Short (third-person voice) that leads to the long video "What If Odin Raised You?".
// The odin world (stories/odin) is re-rendered at 9:16. Each line of this voice shows a moment of the long video:
// SEGS = [short time, odin time]; inside a segment odin time runs on 1:1. Jumps are hidden by a whip smear (no hard cuts).
import * as O from '/stories/odin/story.js';

export const NAME = 'odin_short';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 40.4;
export const CUES = [];
export const LOOK = O.LOOK;

const SEGS = [
  [0.00, 0.00, { pos: [-.15, 1.8, -.3], look: [-.2, 1.72, .8], fov: 62 }],      // What if Odin raised you?  (close-up + title)
  [1.75, 1.60],      // The night the boy was born, someone knocked on the door.
  [4.75, 4.60],      // A stranger. One eye. Two ravens on his shoulders.
  [8.30, 8.75, { pos: [-.25, 1.62, -4.7], look: [-.02, 1.78, -2.2], fov: 38 }],      // He pointed at the baby and said: "That one is mine."
  [11.45, 18.30],    // His mother screamed. But nobody stopped him.  (he carries the baby away)
  [14.50, 12.25],    // Because the stranger was Odin. King of the gods.  (low angle, lightning)
  [17.70, 15.10],    // He gave up his own eye just to find this child.
  [20.55, 17.50, { pos: [.42, 1.5, -2.15], look: [.45, 1.2, -3.5], fov: 46 }],    // But why this child?  (the baby)
  [22.05, 29.20],    // Odin raised him at the edge of the world,
  [24.00, 75.00],    // among ravens and wolves.  (the two wolves at the cabin)
  [25.75, 64.50],    // And every year, the boy asked him why.
  [28.20, 112.0],    // Odin never answered.
  [29.55, 227.0],    // Until the night a giant wolf
  [31.15, 254.7],    // opened one yellow eye… and looked straight at the boy.
  [34.25, 20.60],    // There's a riddle hidden in my long video. Nine runes. One word.  (the rune, 9 slots)
];
const segAt = t => { let i = SEGS.length - 1; while (i > 0 && t < SEGS[i][0]) i--; return i; };
const src = t => { const i = segAt(t); return SEGS[i][1] + (t - SEGS[i][0]); };
const BOUND = SEGS.slice(1).map(s => s[0]);
let curT = 0, C, T = i => 0, TE = i => 0;

export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((TE(ws.length - 1) + 1.3) * FPS) / FPS;
  const words = await (await fetch('/stories/odin/voice/words.json')).json();
  const env = await (await fetch('/stories/odin/voice/env.json')).json().catch(() => []);
  C = { ...ctx, words: words.words, env };
  await O.setup(C);
  O.OPT.bars = false; O.OPT.title = false;
  O.OPT.camHook = (ts, cam, cp) => {             // a framing made for 9:16 where the long video's shot did not fit
    const i = segAt(curT), o = SEGS[i][2]; if (!o) return;
    const dt = curT - SEGS[i][0];
    cam.position.set(o.pos[0] + dt * .015, o.pos[1], o.pos[2] + dt * .03); cam.lookAt(o.look[0], o.look[1], o.look[2]);
    cam.fov = o.fov; cam.updateProjectionMatrix(); cp.moving = 0;
  };
  // sound: score sections + soft effects (odin's mix.py renders them)
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  cue(0, 'section', { name: 'hook' }); cue(22.05, 'section', { name: 'wander' }); cue(29.55, 'section', { name: 'fenrir' }); cue(34.25, 'section', { name: 'eye' });
  for (const b of BOUND) cue(b - .12, 'whoosh');
  cue(0, 'wind', { dur: 22, g: .5 });
  for (const k of [0, 1, 2]) cue(T(12) + k * .3, 'knock');
  cue(T(16), 'creak'); cue(T(20), 'caw', { g: .6 }); cue(T(32) - .05, 'sting');
  cue(T(38) - .1, 'heart', { dur: 2.4 }); cue(15.1, 'thunder'); cue(T(57), 'shimmer'); cue(T(63), 'heart', { dur: 1.6 });
  cue(T(77), 'caw', { g: .5 }); cue(T(79), 'howl'); cue(25.75, 'fire', { dur: 3.8 }); cue(T(91), 'cave', { dur: 4.7 });
  cue(T(95), 'breath', { dur: 2.4 }); cue(T(97), 'growl', { g: .8 }); cue(T(107), 'shimmer');
  for (let n = 0; n < 9; n++) cue(T(115) + n * .12, 'bell', { g: .35 });
  cue(T(119) - .05, 'sting'); cue(T(119), 'drone', { dur: 2.2 });
}

export function frame(t, ctx) {
  curT = t; O.OPT.front = t < SEGS[1][0];
  const look = O.frame(src(t), C) || {};
  if (SEGS[segAt(t)][2]) look.blur = 0;
  return look;
}

export function overlay(g, t, ctx) {
  const { W, H } = ctx, s = W / 1080;
  const e0 = T(119) - .1;
  if (t < e0) O.overlay(g, src(t), C);
  // the title in the first seconds (sized for 9:16)
  if (t < T(5) + .2) { const a = Math.min(1, t * 6, (T(5) + .2 - t) * 4);
    g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const [txt, y, size, col] of [['WHAT IF', .16, 84, '#ffffff'], ['ODIN RAISED', .225, 104, '#ffd23a'], ['YOU?', .29, 120, '#ffd23a']]) {
      g.font = `900 ${size * s}px "Arial Black", sans-serif`; g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.strokeText(txt, W / 2, H * y); g.fillStyle = col; g.fillText(txt, W / 2, H * y); }
    g.restore(); }
  // whip smear over each jump
  for (const b of BOUND) {
    const d = Math.abs(t - b); if (d > .16) continue;
    const k = 1 - d / .16, dir = t < b ? 1 : -1;
    g.save();
    for (let j = 1; j <= 6; j++) { g.globalAlpha = .22 * k; g.drawImage(g.canvas, dir * j * 60 * k, 0); }
    g.globalAlpha = .22 * k * k; g.fillStyle = '#dfe8ff'; g.fillRect(0, 0, W, H);
    g.restore();
  }
  // the end: CAN YOU SOLVE IT? + where the riddle is
  if (t > e0) {
    const a = Math.min(1, (t - e0) / .3), pop = 1 + .15 * Math.max(0, 1 - (t - e0) * 4);
    g.save(); g.globalAlpha = a * .5; g.fillStyle = '#05060f'; g.fillRect(0, 0, W, H); g.globalAlpha = a;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const line = (txt, y, size, col) => { g.font = `900 ${size * s}px "Arial Black", sans-serif`; g.lineWidth = size * s * .2; g.strokeStyle = '#0a0814'; g.strokeText(txt, W / 2, H * y); g.fillStyle = col; g.fillText(txt, W / 2, H * y); };
    g.translate(W / 2, H * .45); g.scale(pop, pop); g.translate(-W / 2, -H * .45);
    line('CAN YOU', .4, 120, '#ffffff'); line('SOLVE IT?', .47, 130, '#ffd23a');
    if (t > e0 + .5) line('▶ FULL VIDEO ON MY CHANNEL', .56, 50, '#9fe0ff');
    g.restore();
  }
}
