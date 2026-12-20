// sonerkek — a vertical Short (What If #16) that leads to the long video "What If You Were the Only Man Left on Earth?".
// The sonerkek_uzun world is re-rendered at 9:16. Each line of this voice shows the matching moment of the long video:
// SEGS = [short time, long time, reframe?]; inside a segment long time runs 1:1. Jumps are hidden by a whip smear.
// Self-contained (day one: the escape with Zoe); the last line opens the door to the long video.
import * as O from '/stories/sonerkek_uzun/story.js';
import { drawBadge, drawCta } from '/engine/src/engage.js';

export const NAME = 'sonerkek';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 53.5;
export const CUES = [];
export const LOOK = O.LOOK;
const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
const Q = new URLSearchParams(location.search), NOCAP = Q.has('nocap');

const SEGS = [
  [0.00, 0.00],      // What if you were the only man left on Earth... and every woman alive was hunting you?  (the street chase)
  [5.00, 21.50],     // You wake up.
  [5.90, 26.30],     // Your dad's pajamas are lying flat on his bed.
  [8.10, 27.40],     // Like he melted out of them.
  [9.30, 41.00],     // The news says every man vanished at 3:07.
  [12.10, 53.30],    // Every one... except you.
  [14.50, 57.20, { pos: [3.0, 1.45, 3.6], look: [3.3, 1.2, -.4], fov: 50 }],    // So you pull up your hood and go outside.
  [16.90, 70.70],    // The basketball court is yours.
  [18.60, 74.70],    // The pizza is yours.
  [19.90, 78.10],    // The men's bathroom? Spotless. Forever. Easy.
  [22.90, 85.50],    // Until a girl at the coffee shop drops her cup...
  [25.30, 95.40],    // and lifts her phone. Click.
  [26.90, 97.10],    // Ten minutes later, one billion views.
  [29.30, 109.20],   // Then the President goes live: "Whoever brings him to us...
  [32.40, 117.50],   // gets one billion dollars."
  [34.20, 123.40],   // Every phone on the street buzzes.
  [36.00, 126.10],   // Every head turns.
  [37.30, 128.70],   // So you run.
  [38.00, 140.40],   // Into the subway, just as the doors close.
  [40.10, 143.30],   // Forty women. All staring at you.
  [42.30, 150.70, { pos: [404.6, 1.5, -.2], look: [403.0, 1.2, .5], fov: 50 }],   // So how do you get off a moving train?
  [43.90, 152.80],   // A girl in a red cap grabs your hand.
  [45.90, 155.80],   // "Emergency door. Now."
  [47.20, 158.10],   // You made it.
  [48.00, 160.80],   // Her name is Zoe. She saved your life.
  [50.10, 163.30, { pos: [383.2, .9, 1.4], look: [380.9, .6, 0], fov: 46 }],   // But she never told you who sent her.
];
const segAt = t => { let i = SEGS.length - 1; while (i > 0 && t < SEGS[i][0]) i--; return i; };
const src = t => { const i = segAt(t); return SEGS[i][1] + (t - SEGS[i][0]); };
const BOUND = SEGS.slice(1).map(s => s[0]);
let curT = 0, C, T = i => 0, TE = i => 0;

export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((TE(ws.length - 1) + 1.9) * FPS) / FPS;
  const words = await (await fetch('/stories/sonerkek_uzun/voice/words.json')).json();
  const env = await (await fetch('/stories/sonerkek_uzun/voice/env.json')).json().catch(() => []);
  C = { ...ctx, words: words.words, env };
  await O.setup(C);
  O.OPT.camHook = (ts, cam) => {             // a framing made for 9:16 where the long video's shot did not fit
    const i = segAt(curT), o = SEGS[i][2]; if (!o) return;
    const dt = curT - SEGS[i][0];
    cam.position.set(o.pos[0] + dt * .015, o.pos[1], o.pos[2] - dt * .03); cam.lookAt(...o.look);
    cam.fov = o.fov; cam.updateProjectionMatrix();
  };
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, t] of [['chase', 0], ['boy', 5.0], ['news', 9.3], ['warm', 14.5], ['choice', 22.9], ['news', 26.9], ['chase', 37.3], ['choice', 40.1], ['boy', 47.2], ['flash', 50.1]]) cue(t, 'section', { name: n });
  for (const b of BOUND) cue(b - .12, 'whoosh', { g: .7 });
  cue(0, 'sting'); cue(0, 'steps', { dur: 4.9, g: 1.1 }); cue(0, 'crowd', { dur: 5, g: .8 });
  cue(5.1, 'alarmbeep', { dur: 1.2 }); cue(8.1, 'sting'); cue(9.3, 'tv', { dur: 4.8 }); cue(T(42), 'sting'); cue(T(45), 'sting'); cue(T(45), 'heart', { dur: 2.5 });
  cue(15.3, 'cloth'); cue(16.9, 'street', { dur: 5.9 }); for (let i = 0; i < 4; i++) cue(17.0 + i * .42, 'thud', { n: 1, g: .35 });
  cue(19.9, 'chime'); cue(22.3, 'pin'); cue(22.9, 'chatter', { dur: 3.4 }); cue(T(78) + .2, 'shatter', { g: .5 }); cue(T(85), 'click'); cue(T(85) + .02, 'flash');
  cue(26.9, 'newsjingle'); cue(29.3, 'crowd', { dur: 3, g: .4 }); cue(T(104), 'sting'); cue(T(107), 'buzz', { dur: 1.6, g: 1.3 }); cue(T(113), 'sting');
  cue(37.3, 'steps', { dur: .8 }); cue(37.3, 'crowd', { dur: 1, g: .9 }); cue(38.6, 'snap', { g: .6 }); cue(38.8, 'traffic', { dur: 8, g: .5 }); cue(T(126), 'sting');
  cue(T(141), 'sting'); cue(46.3, 'creak'); cue(47.2, 'thud', { n: 1 }); cue(47.3, 'drip', { dur: DUR - 47.3 }); cue(T(159), 'sting'); cue(T(164), 'heart', { dur: 3 }); cue(T(171), 'sting');
}

export function frame(t, ctx) {
  curT = t;
  const look = O.frame(src(t), C) || {};
  if (SEGS[segAt(t)][2]) look.blur = 0;
  return look;
}

export function overlay(g, t, ctx) {
  const { W, H } = ctx, s = W / 1080;
  // whip smear over each jump
  for (const b of BOUND) {
    const d = Math.abs(t - b); if (d > .16) continue;
    const k = 1 - d / .16, dir = t < b ? 1 : -1;
    g.save();
    for (let j = 1; j <= 6; j++) { g.globalAlpha = .22 * k; g.drawImage(g.canvas, dir * j * 60 * k, 0); }
    g.globalAlpha = .22 * k * k; g.fillStyle = '#dfe8ff'; g.fillRect(0, 0, W, H);
    g.restore();
  }
  if (NOCAP) return;
  const win = (a, b, fi = 6, fo = 5) => t > a && t < b ? Math.min(1, (t - a) * fi, (b - t) * fo) : 0;
  const txt = (text, x, y, size, col = '#ffffff', a = 1, rot = 0) => { if (a <= 0) return; g.save(); g.globalAlpha = Math.min(1, a); g.translate(x, y); g.rotate(rot); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#0c1424'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const pop = (t0, dur = .9) => { const k = (t - t0) / dur; return k < 0 || k > 1 ? null : { sc: 1.35 - .35 * Math.min(1, k * 5), a: Math.min(1, k * 10, (1 - k) * 4) }; };
  const Y = H * .2;
  const stamp = (text, a, b, size = 84, col = '#ffffff', y = Y) => txt(text, W * .5, y, size, col, win(a, b));
  const slam = (text, t0, size = 120, col = '#ff4a3a', dur = 1.6, y = Y, rot = -.04) => { const p = pop(t0, dur); if (p) txt(text, W * .5, y, size * p.sc, col, p.a, rot); };
  // the title on frame 0
  { const a = t < T(17) - .3 ? 1 : Math.max(0, 1 - (t - T(17) + .3) * 4); if (a > 0) { const sh = Math.sin(t * 50) * 3 * (t < 2), sc = t < .15 ? 1.2 - t / .15 * .2 : 1;
    g.save(); g.translate(sh * s, 0); txt('WHAT IF YOU WERE', W * .5, H * .12, 76 * sc, '#ffffff', a); txt('THE ONLY MAN', W * .5, H * .175, 104 * sc, '#ff4a3a', a); txt('LEFT ON EARTH?', W * .5, H * .235, 92 * sc, '#ffffff', a); g.restore(); } }
  slam('3:07 AM', T(42), 140, '#ff4a3a', 1.6);
  slam('EXCEPT YOU.', T(45), 120, '#ffd23a', 1.8);
  stamp('ALL YOURS', 16.9, 22.2, 90, '#ffd23a');
  slam('CLICK.', T(85), 150, '#ffffff', 1.0);
  if (t > T(86) && t < 29.2) { const a = win(T(86), 29.2), n = Math.round(1e9 * Math.min(1, Math.max(0, (t - T(86)) / (T(91) - T(86)))) ** 2);
    txt('👁 ' + n.toLocaleString('en-US'), W * .5, Y, 90, '#ffffff', a); txt('VIEWS', W * .5, Y + 88 * s, 60, '#ffd23a', a); }
  slam('$1,000,000,000', T(103), 110, '#2ecc71', 2.4);
  slam('RUN.', T(117), 170, '#ff4a3a', 1.0);
  stamp('40 WOMEN', T(126), T(131) + .3, 110, '#ffd23a');
  slam('ZOE', T(159), 150, '#ffd23a', 1.6);
  // the day counter (points at the ending: the long video goes on to day six)
  if (t > T(17)) { const w = 250 * s, x0 = W * .94 - w, y0 = H * .09; g.save(); g.fillStyle = 'rgba(12,20,36,.82)'; g.beginPath(); g.roundRect(x0, y0, w, 80 * s, 22 * s); g.fill();
    g.font = `900 ${40 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd23a'; g.fillText('DAY 1', x0 + w / 2, y0 + 42 * s); g.restore(); }
  drawBadge(g, W, H, 'WHAT IF #16');
  drawCta(g, t, 37.6, W, H, 'Follow, day 6 is worse');
  // the end: who sent her? + the long video
  const e0 = T(171) - .5;
  if (t > e0) { const a = Math.min(1, (t - e0) / .3), p = 1 + .15 * Math.max(0, 1 - (t - e0) * 4);
    g.save(); g.globalAlpha = a * .45; g.fillStyle = '#05060f'; g.fillRect(0, 0, W, H); g.restore();
    g.save(); g.translate(W / 2, H * .3); g.scale(p, p); g.translate(-W / 2, -H * .3);
    txt('WHO SENT HER?', W * .5, H * .27, 110, '#ff4a3a', a);
    txt('▶ FULL STORY', W * .5, H * .36, 92, '#ffffff', Math.min(1, (t - e0 - .5) * 4));
    txt('ON MY CHANNEL', W * .5, H * .42, 92, '#ffd23a', Math.min(1, (t - e0 - .7) * 4));
    g.restore(); }
}
