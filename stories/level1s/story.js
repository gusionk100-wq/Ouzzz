// level1s — a vertical Short (its own voice) that leads to the long video "Every Win Drops Loot (Ep. 1)".
// The level1 world is re-rendered at 9:16. Each line of this voice shows the same moment of the long video:
// SEGS = [short time, level1 time, framing]; inside a segment level1 time runs 1:1. Jumps hide under a whip smear.
import * as L from '/stories/level1/story.js';

export const NAME = 'level1s';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .74, size: 76 };
export const WORDS = 'voice/words_caps.json';
export let DUR = 43;
export const CUES = [];

// framing: k = distance factor on level1's camera, dx/dy = shift of the aim (m), fov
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
    [0, 0.0, { k: .72, dx: -.2, dy: -.05 }],                                  // In this town, every monster drops loot. But only for me.
    [T(11) - .1, LT(88) - .2, { k: 1.35, dx: -.5 }],                 // Three days ago, I was level one, with a rusty sword.  (the stall, the rusty sword)
    [T(22) - .1, LT(33) + .2],                 // My mom was sick.
    [T(26) - .1, LT(54) - .3, { dx: -.45 }],                 // The medicine cost twenty gold.
    [T(31) - .1, LT(58) - .1],                 // I had three.
    [T(34) - .15, LT(149) - .2, { k: .6, dx: -.75, dy: -.35 }],               // So I went into the forest alone.
    [T(41) - .1, LT(142) - .1],                // Where nobody goes alone.  (the sign)
    [T(45) - .1, LT(241) - .1, { k: 1.1, dx: -.55 }],                // Three goblins. Level five. Each.
    [T(50) - .1, LT(269) - .1],                // I raised my sword to block,
    [T(56) - .05, LT(275) - .05],              // and it snapped in half.
    [T(61) - .1, LT(294) - .1],                // The knife came down.
    [T(65) - .05, LT(298) - .05],              // And everything stopped.
    [T(68) - .1, LT(311) - .1],                // A glowing panel appeared in front of my eyes.
    [T(77) - .1, LT(346) - .1],                // Skill unlocked. Item drop rate, one hundred percent.
    [T(85) - .1, LT(354) - .1],                // I had no idea what that meant.
    [T(92) - .1, LT(386) - .8],                // Until the first goblin fell,
    [T(97) - .1, LT(404) - .1, { dy: -.55 }],                // and a sword dropped out of the air.
    [T(105) - .1, LT(414) - .1],               // White. Shining. Mine.
    [T(108) - .1, LT(322) - .1],               // But the panel had four slots.
    [T(114) - .1, LT(579) - .1],               // And the second one just started glowing.
    [T(121) - .1, LT(586)],                    // The full story is on my channel.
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
  CUES.push({ t: 0, type: 'section', name: 'big' }, { t: T(22) - .1, type: 'section', name: 'warm' }, { t: T(34) - .15, type: 'section', name: 'tense' },
    { t: T(65), type: 'section', name: 'night' }, { t: T(92) - .1, type: 'section', name: 'chase' }, { t: T(108) - .1, type: 'section', name: 'tense' }, { t: TE(NW - 1), type: 'section', name: 'end' });
  CUES.sort((a, b) => a.t - b.t);
}

export function frame(t, ctx) { curT = t; return L.frame(src(t), C) || {}; }

export function overlay(g, t, ctx) {
  const { W, H } = ctx, s = W / 1080;
  L.overlay(g, src(t), C);
  const txt = (str, x, y, size, col, a = 1) => { g.save(); g.globalAlpha = a; g.font = `900 ${size * s}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = size * s * .22; g.strokeStyle = '#140c1c'; g.strokeText(str, x, y); g.fillStyle = col; g.fillText(str, x, y); g.restore(); };
  // the title on frame 0 (2 lines), gone by "Three days ago"
  if (t < T(11)) { const a = Math.min(1, (T(11) - t) * 4), b = 1 + .1 * Math.max(0, 1 - t * 4);
    txt('IN THIS TOWN,', W / 2, H * .17, 86 * b, '#ffffff', a); txt('EVERY MONSTER', W / 2, H * .225, 100 * b, '#ffd23a', a); txt('DROPS LOOT…', W / 2, H * .28, 100 * b, '#ff8a2a', a); }
  // whip smear over each jump
  for (const b of BOUND) { const d = Math.abs(t - b); if (d > .14) continue; const k = 1 - d / .14, dir = t < b ? 1 : -1;
    g.save(); for (let j = 1; j <= 6; j++) { g.globalAlpha = .2 * k; g.drawImage(g.canvas, dir * j * 55 * k, 0); } g.globalAlpha = .2 * k * k; g.fillStyle = '#fff6e0'; g.fillRect(0, 0, W, H); g.restore(); }
  // the end card: the full episode
  const e0 = T(121) - .1;
  if (t > e0) { const a = Math.min(1, (t - e0) / .3), pop = 1 + .15 * Math.max(0, 1 - (t - e0) * 4);
    g.save(); g.globalAlpha = a * .55; g.fillStyle = '#0c0a14'; g.fillRect(0, 0, W, H); g.restore();
    g.save(); g.translate(W / 2, H * .42); g.scale(pop, pop); g.translate(-W / 2, -H * .42);
    txt('WHAT DROPS NEXT?', W / 2, H * .34, 84, '#ffd23a', a); txt('FULL EPISODE', W / 2, H * .42, 110, '#ffffff', a); txt('ON MY CHANNEL', W / 2, H * .48, 96, '#ffffff', a);
    if (t > e0 + .4) txt('▶ EP. 1', W / 2, H * .56, 84, '#ff5a4a', Math.min(1, (t - e0 - .4) * 4));
    g.restore(); }
}
