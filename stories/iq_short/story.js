// iq_short — a vertical Short (Chapter 1 of "What If You Were Born With 1000 IQ?") that leads to the long video.
// The iq world (stories/iq) is re-rendered at 9:16. SEGS = [short time, iq time, optional 9:16 camera]; inside a segment
// iq time runs 1:1. Jumps are hidden by a whoosh + a short blur (no hard cuts).
import * as O from '/stories/iq/story.js';
import { X } from '/stories/iq/sets.js';

export const NAME = 'iq_short';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 42.5;
export const CUES = [];
export const LOOK = O.LOOK;

const SEGS = [
  [0.00, 0.30, { rate: .7 }],      // What if you were born with an IQ of one thousand?  (the newborn, formulas)
  [2.86, 30.60],     // You're eleven minutes old.
  [4.22, 17.95, { rate: .7 }],     // You can't talk. You can't even read.
  [6.27, 26.90],     // But you can see patterns. And something in this room is wrong.
  [9.83, 32.10, { pos: [-.6, 1.5, 2.4], look: [1.5, 1.1, .2], fov: 58, push: 0 }],     // A nurse walks in with a tiny syringe.
  [12.09, 35.80],    // Every syringe she's used today had a blue label.
  [14.57, 38.50],    // This one is red.
  [15.63, 39.60],    // And it's for the smallest baby in the room.
  [17.63, 42.60],    // You try to warn her.
  [19.41, 44.00],    // Only a cry comes out.
  [20.71, 48.30],    // So you do the only thing a baby can do.
  [22.92, 50.60, { pos: [-.6, 1.22, -.62], look: [-.7, 1.05, -1.5], fov: 52, push: .02 }],    // You scream.
  [24.11, 51.70, { pos: [-.25, 1.3, -.35], look: [-.7, 1.05, -1.5], fov: 58, push: .03 }],    // Louder than any baby in that hospital ever has.
  [26.96, 55.10],    // She jumps.
  [27.89, 56.20],    // The syringe drops.
  [29.19, 57.50],    // It breaks.
  [30.06, 61.40],    // A doctor checks the new one and freezes.
  [32.27, 63.80, { pos: [.02, 1.62, -2.0], look: [.1, 1.6, -2.97], fov: 62, push: .02 }],    // "Who wrote ten milligrams? This should be one."
  [34.89, 66.50],    // Nobody ever finds out who saved that baby.
  [37.18, 319.60],   // But twelve years later…  (the glass Institute in the mountains)
  [38.61, 314.30],   // someone finds out what you are.  (the men in grey at the door)
  [40.55, 322.00, { rate: .6 }],   // Full story on my channel.  (you, alone, at the window)
];
const segAt = t => { let i = SEGS.length - 1; while (i > 0 && t < SEGS[i][0]) i--; return i; };
const src = t => { const i = segAt(t), o = SEGS[i][2] || {}; return SEGS[i][1] + (t - SEGS[i][0]) * (o.rate || 1); };
const BOUND = SEGS.slice(1).map(s => s[0]);
let curT = 0, C, T = i => 0, TE = i => 0;

export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((TE(ws.length - 1) + 1.4) * FPS) / FPS;
  const words = await (await fetch('/stories/iq/voice/words.json')).json();
  const env = await (await fetch('/stories/iq/voice/env.json')).json().catch(() => []);
  C = { ...ctx, words: words.words, env };
  await O.setup(C);
  O.OPT.title = false;
  O.OPT.camHook = (ts, cam, cp) => {             // a framing made for 9:16 where the long video's shot did not fit
    const o = SEGS[segAt(curT)][2]; if (!o || !o.pos) return;
    const dt = curT - SEGS[segAt(curT)][0];
    cam.position.set(o.pos[0], o.pos[1], o.pos[2] - dt * (o.push || .04)); cam.lookAt(...o.look);
    cam.fov = o.fov; cam.updateProjectionMatrix(); cp.moving = 0;
  };
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  cue(0, 'section', { name: 'hook' }); cue(T(34), 'section', { name: 'dark' }); cue(T(84), 'section', { name: 'wipe' });
  cue(T(118), 'section', { name: 'note' }); cue(T(126), 'section', { name: 'inst' });
  for (const b of BOUND) cue(b - .12, 'whoosh');
  cue(.05, 'hum', { dur: 37, g: .5 }); cue(T(11), 'ping', { g: .5 }); cue(T(26), 'ping', { g: .5 });
  cue(T(51), 'sting', { g: .7 }); cue(T(60), 'beep'); cue(T(71), 'babycry', { dur: 1.6 }); cue(T(84), 'scream', { dur: 2.6 });
  cue(T(96), 'thud', { g: .4, n: 2 }); cue(T(100), 'glass'); cue(T(109), 'sting', { g: .5 }); cue(T(112), 'stamp', { g: .6 });
  cue(T(126), 'wind', { dur: 3 }); cue(T(130), 'knock'); cue(T(130) + .35, 'knock', { g: .8 }); cue(T(136), 'lock');
}

export function frame(t, ctx) {
  curT = t;
  const look = O.frame(src(t), C) || {};
  const near = BOUND.some(b => Math.abs(t - b) < .1);
  look.blur = near ? 4 : 0;
  return look;
}

export function overlay(g, t, ctx) {
  const { W, H } = ctx, s = W / 1080;
  if (t < SEGS[19][0] - .05) O.overlay(g, src(t), C);
  const FONT = '"Arial Black", sans-serif';
  const txt = (text, x, y, size, col, a = 1) => { g.save(); g.globalAlpha = Math.max(0, Math.min(1, a)); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); g.restore(); };
  // the title (sized for 9:16)
  if (t < T(11) - .1) { const a = Math.min(1, t * 6, (T(11) - .1 - t) * 5);
    txt('WHAT IF YOU WERE', W / 2, H * .15, 76, '#ffffff', a); txt('BORN WITH', W / 2, H * .205, 96, '#ffffff', a); txt('1000 IQ?', W / 2, H * .28, 150, '#ffd23a', a); }
  // the end card: full story on the channel
  const e0 = T(136) - .1;
  if (t > e0) { const a = Math.min(1, (t - e0) * 4), sc = 1 + .15 * Math.max(0, 1 - (t - e0) * 5);
    g.save(); g.globalAlpha = a; g.translate(W / 2, H * .2); g.scale(sc, sc);
    g.fillStyle = 'rgba(214,40,40,.95)'; g.beginPath(); g.roundRect(-420 * s, -70 * s, 840 * s, 140 * s, 30 * s); g.fill();
    g.font = `900 ${58 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('▶ FULL STORY', 0, -14 * s);
    g.font = `900 ${34 * s}px ${FONT}`; g.fillText('ON MY CHANNEL', 0, 40 * s); g.restore(); }
}
