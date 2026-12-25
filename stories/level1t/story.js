// level1t — the second vertical teaser Short (ends on the open question) (its own voice) that leads to the long video "Every Win Drops Loot (Ep. 1)".
// The level1 world is re-rendered at 9:16. Each line of this voice shows the same moment of the long video:
// SEGS = [short time, level1 time, framing]; inside a segment level1 time runs 1:1. Jumps hide under a whip smear.
import * as L from '/stories/level1/story.js';

export const NAME = 'level1t';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .74, size: 76 };
export const WORDS = 'voice/words_caps.json';
export let DUR = 43;
export const CUES = [];

// framing: k = distance factor on level1's camera, dx/dy = shift of the aim (m), fov
// the Instagram version (stories/level1ti) ends on a comment call instead of the channel
const INSTA = new URLSearchParams(location.search).get('story') === 'level1ti';
const SLOT = [.042, .148, .216, .144];
const F0 = { k: 1.0, dx: 0, dy: -.2, fov: 50 };
let SEGS = [];
const segAt = t => { let i = SEGS.length - 1; while (i > 0 && t < SEGS[i][0]) i--; return i; };
const src = t => { const i = segAt(t); return SEGS[i][1] + (t - SEGS[i][0]); };
let BOUND = [], curT = 0, C, T = i => 0, TE = i => 0, NW = 0;

export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end; NW = ws.length;
  DUR = Math.ceil((TE(NW - 1) + 2.2) * FPS) / FPS;
  const lw = (await (await fetch('/stories/level1/voice/words_caps.json')).json()).words;
  const LT = i => lw[i].start;
  SEGS = [
    [0, 0.0, { k: .72, dx: -.2, dy: -.05 }],    // In this town, monsters drop EXP. Items? Almost never. Except for me.  (the opening kills)
    [T(12) - .1, LT(33) - .1],                 // Three days ago, I was level one. And my mom couldn't get out of bed.
    [T(27) - .1, LT(54) - .3, { dx: -.45 }],   // The medicine cost twenty gold.
    [T(32) - .1, LT(58) - .1],                 // I had three.
    [T(35) - .1, LT(129) - .1],                // Goblins carry gold. Everyone knows that.  (the bounty board)
    [T(41) - .1, LT(88) - .2, { k: 1.35, dx: -.5 }],   // So I bought the cheapest sword in town
    [T(49) - .1, LT(149) - .2, { k: .6, dx: -.75, dy: -.35 }],   // and walked into the forest.
    [T(54) - .1, LT(221) - .1, { k: 1.6, dx: -.35 }],                // The first goblin just laughed when my blade hit it.
    [T(64) - .1, LT(232) - .1],                // Then two more came out of the bushes.
    [T(72) - .1, LT(244) - .1],                // Level five. All of them.
    [T(77) - .1, LT(250) - .1],                // I backed up against a tree
    [T(83) - .1, LT(269) - .1],                // and raised my sword.
    [T(87) - .3, LT(277) - .3],                // Snap.
    [T(88) - .1, LT(294) - .1],                // The knife came down.
    [T(92) - .05, LT(298) - .05],              // And everything stopped.
    [T(95) - .1, LT(301) - .1],                // The goblin froze in the air. The leaves stopped falling.
    [T(105) - .1, LT(311) - .1],               // And a glowing panel appeared in front of my eyes.
    [T(115) - .1, LT(322) - .1],               // Four slots. Three question marks.
    [T(120) - .1, LT(340) - .05],              // But the first one was glowing.  (still a "?": the skill is never shown)
    [T(126) - .1, LT(354) - .25],              // What it unlocked changed everything.  (his face, the panel gone)
    [T(131) - .1, LT(301) + 1.2],              // Full episode on my channel.  (the frozen goblin)
  ];
  BOUND = SEGS.slice(1).map(s => s[0]);
  const env = await (await fetch('/stories/level1/voice/env.json')).json().catch(() => []);
  C = { ...ctx, words: lw, env };
  await L.setup(C);
  L.OPT.title = false; L.OPT.end = false;
  L.OPT.camHook = (ts, cam, [cx, cy, d]) => {
    const o = { ...F0, ...(SEGS[segAt(curT)][2] || {}) };
    const D = d * o.k, X = cx + o.dx, Y = cy + o.dy;
    cam.position.set(X, Y, D); cam.lookAt(X, Y, 0); cam.fov = o.fov;
  };
  // sound: level1's cues inside each segment, moved to short time; a whoosh on each jump
  const lc = L.CUES.filter(c => c.type !== 'section');
  SEGS.forEach(([a, b], i) => { const e = i + 1 < SEGS.length ? SEGS[i + 1][0] : DUR, len = e - a;
    for (const c of lc) if (c.t >= b && c.t < b + len - .05) CUES.push({ ...c, t: +(a + c.t - b).toFixed(2) }); });
  for (const b of BOUND) CUES.push({ t: +(b - .12).toFixed(2), type: 'whoosh', v: .5 });
  CUES.push({ t: 0, type: 'boom', v: .9 }, { t: TE(NW - 1) + .1, type: 'ding', v: .5 });
  CUES.push({ t: 0, type: 'section', name: 'big' }, { t: T(12) - .1, type: 'section', name: 'warm' }, { t: T(49) - .1, type: 'section', name: 'tense' },
    { t: T(92), type: 'section', name: 'night' }, { t: TE(NW - 1), type: 'section', name: 'end' });
  for (const k of [.25, 1.25, 2.3, 3.2, 4.0]) CUES.push({ t: k + .3, type: 'chime', v: .25 });
  CUES.sort((a, b) => a.t - b.t);
}

export function frame(t, ctx) { curT = t; return L.frame(src(t), C) || {}; }

export function overlay(g, t, ctx) {
  const { W, H } = ctx, s = W / 1080;
  L.overlay(g, src(t), C);
  const txt = (str, x, y, size, col, a = 1) => { g.save(); g.globalAlpha = a; g.font = `900 ${size * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = size * s * .22; g.strokeStyle = '#140c1c'; g.strokeText(str, x, y); g.fillStyle = col; g.fillText(str, x, y); g.restore(); };
  // the title on frame 0: the rule of the town
  if (t < T(12)) { const a = Math.min(1, (T(12) - t) * 4), b = 1 + .1 * Math.max(0, 1 - t * 4);
    txt('IN THIS TOWN,', W / 2, H * .17, 86 * b, '#ffffff', a); txt('MONSTERS DROP EXP…', W / 2, H * .225, 70 * b, '#7ee8ff', a);
    if (t > T(6) - .2) { const k = Math.min(1, (t - T(6) + .2) * 5); txt('NOT ITEMS', W / 2, H * .285, 104 * (1 + .3 * (1 - k)), '#ff5a4a', a * k); } }
  // +EXP floating up after each opening kill (before "Except for me")
  for (const k of [.25, 1.25, 2.3, 3.2, 4.0]) { const u = t - k - .1; if (u < 0 || u > 1.1 || t > T(9)) continue;
    txt('+25 EXP', W * .7, H * (.42 - u * .08), 64, '#7ee8ff', Math.min(1, u * 6, (1.1 - u) * 4)); }
  // whip smear over each jump
  for (const b of BOUND) { const d = Math.abs(t - b); if (d > .14) continue; const k = 1 - d / .14, dir = t < b ? 1 : -1;
    g.save(); for (let j = 1; j <= 6; j++) { g.globalAlpha = .2 * k; g.drawImage(g.canvas, dir * j * 55 * k, 0); } g.globalAlpha = .2 * k * k; g.fillStyle = '#fff6e0'; g.fillRect(0, 0, W, H); g.restore(); }
  // slot 1 pulses while "But the first one was glowing" (its content stays a "?")
  if (t > T(120) - .1 && t < T(126) - .1) { const q = .5 + .5 * Math.sin(t * 9); g.save(); g.strokeStyle = `rgba(255,214,60,${.55 + .45 * q})`; g.lineWidth = 10 * s;
    g.shadowColor = '#ffd23a'; g.shadowBlur = 40 * s; g.strokeRect(SLOT[0] * W, SLOT[1] * H, SLOT[2] * W, SLOT[3] * H); g.globalAlpha = .18 + .14 * q; g.fillStyle = '#ffd23a'; g.fillRect(SLOT[0] * W, SLOT[1] * H, SLOT[2] * W, SLOT[3] * H); g.restore(); }
  // the end card: the question, then the full episode
  const e0 = T(126) - .1;
  if (t > e0) { const a = Math.min(1, (t - e0) / .3), pop = 1 + .15 * Math.max(0, 1 - (t - e0) * 4);
    g.save(); g.globalAlpha = a * .55; g.fillStyle = '#0c0a14'; g.fillRect(0, 0, W, H); g.restore();
    g.save(); g.translate(W / 2, H * .42); g.scale(pop, pop); g.translate(-W / 2, -H * .42);
    txt('WHAT DID IT', W / 2, H * .34, 100, '#ffffff', a); txt('UNLOCK?', W / 2, H * .41, 140, '#ffd23a', a);
    const e1 = T(131) - .1;
    if (t > e1 && INSTA) { const b = Math.min(1, (t - e1) * 4), p2 = 1 + .12 * Math.sin(t * 7); txt('COMMENT', W / 2, H * .51, 96, '#ffffff', b); txt('"PART 2" 👇', W / 2, H * .585, 120 * p2, '#ff5a4a', b); }
    else if (t > e1) { const b = Math.min(1, (t - e1) * 4); txt('FULL EPISODE', W / 2, H * .5, 90, '#ffffff', b); txt('ON MY CHANNEL', W / 2, H * .555, 80, '#ffffff', b); txt('▶ EP. 1', W / 2, H * .625, 84, '#ff5a4a', b); }
    g.restore(); }
}
