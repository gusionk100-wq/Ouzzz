// saat_s — the 9:16 Short of Neonclips #1 "In this world, you can sell your hours" (~55 s, its own narration).
// It plays the long video's world (/stories/saat/story.js) through a time map: each piece of the Short's voice is
// matched to the long video's moment (SEGS: short start word -> long time, rate). Where the long time jumps, a whip
// (blur + flash + whoosh) hides the seam; the long camera is backed off for the tall frame (OPT.portrait).
import * as L from '/stories/saat/story.js';

export const NAME = 'saat_s';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .7 };
export let DUR = 55;
export const CUES = [];
export const LOOK = L.LOOK;

let SEG = [];                                    // [s0, s1, long t at s0, rate]
const map = t => { for (const [a, b, l0, r] of SEG) if (t < b) return l0 + (Math.max(a, t) - a) * r; const z = SEG[SEG.length - 1]; return z[2] + (t - z[0]) * z[3]; };

export async function setup(ctx) {
  const ws = ctx.words, TS = i => ws[i].start;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.3) * FPS) / FPS;
  const lw = (await (await fetch('/stories/saat/voice/words.json')).json()).words, TL = i => lw[i].start;
  // short start (word index or seconds), long start, rate
  const P = [
    [0, 0, 1.105],                     // the hook, the rich man, the bench
    [TS(30), TL(47) - .25, 1],         // yours 61 years, mom's 3 days
    [TS(40), TL(112) - .1, 1.25],      // "Rent," she laughs, then she falls
    [TS(46), TL(120), 1],              // thirty hours and one minute
    [TS(52), TL(146) - .25, 1.3],      // you tap her wrist
    [18.5, TL(154) - .25, 1],          // denied
    [TS(59), 53.8, 1.6],               // the count: 31 hours away, one hour short
    [TS(72), TL(262) - .1, 2],         // the drawer
    [24.9, 85.5, 1],                   // the receipt
    [TS(84), TL(283) - .3, 1],         // seventeen years ago
    [TS(94), TL(321) - .2, 1],         // her clock: forty minutes
    [TS(98), TL(331) - .3, 1.5],       // the window, the bridge, one hour later over there
    [TS(110), TL(432) + .1, 1.5],      // you push her bed across
    [TS(116), TL(451) - .35, 1.6],     // the bell
    [TS(119), TL(458) - .2, 1],        // midnight, you're eighteen
    [TS(122), TL(461) + .9, 1],        // you tap, half
    [TS(127), TL(488) - .35, 1],       // thirty years each
    [TS(130), TL(509) + .2, 1],        // happy birthday
    [TS(132), TL(535), 1],             // like, the vote (the overlay's timing; the picture holds the birthday shot)
    [TS(139), TL(543) - .05, 1], [TS(144), TL(548) - .05, 1], [TS(150), TL(558) - .05, 1], [TS(159), TL(572) - .05, 1],
  ];
  const END = TS(132), HOLD = TL(509) + 1.2;
  SEG = P.map(([s0, l0, r], i) => [s0, i + 1 < P.length ? P[i + 1][0] : 1e9, l0, r]);
  L.OPT.map = map; L.OPT.mapF = t => t < END ? map(t) : HOLD + (t - END) * .08; L.OPT.portrait = true; L.OPT.seams = [];
  for (let i = 1; i < SEG.length; i++) { const prevEnd = SEG[i - 1][2] + (SEG[i][0] - SEG[i - 1][0]) * SEG[i - 1][3]; if (SEG[i][0] < END + .01 && Math.abs(prevEnd - SEG[i][2]) > .25) L.OPT.seams.push(SEG[i][0]); }
  await L.setup({ ...ctx, words: lw });
  // the long video's cues, carried into the Short's time where they fall inside a piece
  for (const c of L.CUES) for (const [a, b, l0, r] of SEG) {
    const lEnd = l0 + (Math.min(b, DUR) - a) * r;
    if (c.t >= l0 && c.t < lEnd) { const st = a + (c.t - l0) / r, o = { ...c, t: +st.toFixed(3) }; if (o.dur) o.dur = Math.min(o.dur / r, Math.min(b, DUR) - st); CUES.push(o); }
  }
  if (!CUES.some(c => c.type === 'section' && c.t < .1)) CUES.push({ t: 0, type: 'section', name: 'news' });
  for (const s of L.OPT.seams) CUES.push({ t: +(s - .12).toFixed(3), type: 'whoosh' });
}
export function frame(t, ctx) { return L.frame(t, ctx); }
export function overlay(g, t, ctx) { L.overlay(g, t, ctx); }
