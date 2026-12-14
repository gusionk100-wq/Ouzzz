// odin_teaser — a vertical Short cut from the long video "What If Odin Raised You?" (stories/odin).
// The odin world is re-rendered at 9:16; teaser time t maps onto odin time through SEGS (segs.json, same as the audio cut).
// Jumps between segments are hidden by a whip smear (no hard cuts). The end card points to the full video.
import * as O from '/stories/odin/story.js';

export const NAME = 'odin_teaser';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 33.43;
export const CUES = [];
export const LOOK = O.LOOK;

const SEGS = [[0.0, 1.5], [226.62, 232.75], [246.5, 264.75], [266.85, 271.7], [271.7, 274.4]];
const START = []; { let a = 0; for (const [s, e] of SEGS) { START.push(a); a += e - s; } DUR = Math.floor(a * FPS) / FPS; }
const BOUND = START.filter((b, i) => i > 0 && SEGS[i][0] !== SEGS[i - 1][1]);
const src = t => { let i = SEGS.length - 1; while (i > 0 && t < START[i]) i--; return SEGS[i][0] + (t - START[i]); };
const END0 = START[4] + .2;

let C;                                           // the context odin sees: our camera/canvas, its own words
export async function setup(ctx) {
  const words = await (await fetch('/stories/odin/voice/words.json')).json();
  const env = await (await fetch('/stories/odin/voice/env.json')).json().catch(() => []);
  C = { ...ctx, words: words.words, env };
  await O.setup(C);
  for (const b of BOUND) CUES.push({ t: +(b - .12).toFixed(3), type: 'whoosh' });
}

export function frame(t, ctx) {
  const look = O.frame(src(t), C) || {};
  return look;
}

export function overlay(g, t, ctx) {
  const { W, H } = ctx;
  O.overlay(g, src(t), C);
  // whip smear across each jump
  for (const b of BOUND) {
    const d = Math.abs(t - b); if (d > .16) continue;
    const k = 1 - d / .16, dir = t < b ? 1 : -1;
    g.save();
    for (let j = 1; j <= 6; j++) { g.globalAlpha = .22 * k; g.drawImage(g.canvas, dir * j * 60 * k, 0); }
    g.globalAlpha = .25 * k * k; g.fillStyle = '#dfe8ff'; g.fillRect(0, 0, W, H);
    g.restore();
  }
  // end card: the full story is on the channel
  if (t > END0) {
    const a = Math.min(1, (t - END0) / .35), s = W / 1080;
    g.save(); g.globalAlpha = a * .55; g.fillStyle = '#05060f'; g.fillRect(0, 0, W, H); g.globalAlpha = a;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const line = (txt, y, size, col) => { g.font = `900 ${size * s}px Inter, Arial, sans-serif`; g.lineWidth = 14 * s; g.strokeStyle = '#0a0814'; g.strokeText(txt, W / 2, H * y); g.fillStyle = col; g.fillText(txt, W / 2, H * y); };
    const pop = 1 + .08 * Math.max(0, 1 - (t - END0) * 3);
    g.translate(W / 2, H * .4); g.scale(pop, pop); g.translate(-W / 2, -H * .4);
    line('FULL STORY', .36, 104, '#ffffff'); line('ON MY CHANNEL', .43, 104, '#ffd23a');
    line('👁  What If Odin Raised You?', .5, 52, '#9fe0ff');
    g.restore();
  }
}
