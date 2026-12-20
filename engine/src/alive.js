// alive.js: body motion for Toon cards, so no character ever stands frozen.
// Every helper returns a partial draw() param object; merge them with alive():
//
//   import { alive, walk, talkBody, react } from '/engine/src/alive.js';
//   put('dad', x, 0, z, alive(t, 2, { expr: 'worried', mouth: m },
//       talkBody(t, m, 2),             // head nods + hand gestures while he talks (m = mouth 0..1)
//       react(t, T(44), 'shock'),      // a jump back at the twist
//       moving && walk(t, 1.6)));      // feet, bounce and arm swing while the card slides
//
// alive() adds idle breathing/sway (seeded per character) and sums bob / tilt / lean / squash,
// so the pieces stack. Arms given explicitly in the base params win over gestures.
const S = Math.sin, PI = Math.PI;
const n1 = (t, s) => S(t * 1.3 + s * 1.7) * .6 + S(t * 2.9 + s * 4.1) * .4;   // a smooth -1..1 wobble

// idle: breathing (body bob), a slow head sway and weight shift
export function idle(t, seed = 1, amt = 1) {
  return { bob: (S(t * 2.4 + seed) * 3 - 1.5) * amt, tilt: n1(t * .5, seed) * 3 * amt, lean: n1(t * .3, seed + 3) * 1.2 * amt };
}

// talking: the head nods on the syllables, the hands rise and turn with the loudness
export function talkBody(t, mouth = 0, seed = 1, amt = 1) {
  if (mouth <= .02) return {};
  const m = Math.min(1, mouth) * amt, sw = n1(t * .8, seed + 9);
  const g = Math.max(0, n1(t * .45, seed + 5));              // gestures come and go
  return {
    bob: -m * 4, tilt: m * (5 * sw + 2 * S(t * 9 + seed)), lean: m * 1.5 * sw,
    armR: [12 + 70 * g * m + 10 * S(t * 3 + seed), 8 + 40 * g * m],
    armL: [12 + 30 * Math.max(0, -sw) * m, 8 + 20 * m * g],
  };
}

// walking: phase for the feet, a bounce on each step, opposite arm swing, a slight forward lean
export function walk(t, rate = 1.6, seed = 0) {
  const ph = t * rate * 2 * PI + seed, sw = S(ph);
  return { step: ph, bob: -Math.abs(S(ph)) * 12, lean: 2.5 * S(ph * .5), armL: [14 + 16 * Math.max(0, sw), 10], armR: [14 + 16 * Math.max(0, -sw), 10], tilt: 3 * S(ph) };
}
// running: faster, bigger
export function run(t, rate = 2.6, seed = 0) {
  const w = walk(t, rate, seed); return { ...w, bob: w.bob * 1.8, armL: [20 + 40 * Math.max(0, S(w.step)), 60], armR: [20 + 40 * Math.max(0, -S(w.step)), 60], lean: 6 };
}

// reactions at a moment t0 (decay over dur seconds)
//   shock: squash, jump up, recoil back · shake: trembling · nod: two nods · slump: sinks and leans
//   pop: a quick stretch (an idea, a surprise) · laugh: bouncing shoulders
export function react(t, t0, kind = 'shock', dur = 1.0, dir = 1) {
  const k = (t - t0) / dur; if (k < 0 || (k > 1 && kind !== 'slump' && kind !== 'shake')) return {};
  const e = Math.exp(-k * 4);
  switch (kind) {
    case 'shock': { const up = k < .12 ? k / .12 : Math.max(0, 1 - (k - .12) / .3);
      return { squash: k < .1 ? k / .1 * .5 : -.25 * e * S(k * 18), bob: -26 * up, lean: -9 * dir * e, armL: [60 * e + 12, 40], armR: [60 * e + 12, 40] }; }
    case 'shake': return { tilt: S(t * 47) * 3, lean: S(t * 39) * 1.2, bob: S(t * 31) * 1.5 };
    case 'nod': return { bob: Math.max(0, S(k * 4 * PI)) * 8 * (1 - k), tilt: 2 * S(k * 4 * PI) * (1 - k) };
    case 'slump': { const q = Math.min(1, k * 2); return { bob: 12 * q, lean: 4 * q * dir, tilt: 6 * q * dir }; }
    case 'pop': return { squash: -.35 * e * Math.cos(k * 12), bob: -10 * e };
    case 'laugh': return { bob: -Math.abs(S(k * 22)) * 8 * (1 - k), tilt: 4 * S(k * 11) * (1 - k), squash: .1 * S(k * 22) * (1 - k) };
  }
  return {};
}

const ADD = ['bob', 'tilt', 'lean', 'squash'];
// alive(t, seed, base, ...parts): idle + parts summed; base params (expr, mouth, arms…) kept,
// explicit base arms override part arms; pass { still: true } in base to skip idle (a corpse, a photo)
export function alive(t, seed, base = {}, ...parts) {
  const out = { ...base }, all = [base.still ? {} : idle(t, seed, base.idleAmt ?? 1), ...parts.filter(Boolean)];
  for (const key of ADD) { let v = base[key] || 0; for (const p of all) v += p[key] || 0; if (v) out[key] = v; }
  for (const p of all) {
    if (p.step != null && out.step == null) out.step = p.step;
    for (const a of ['armL', 'armR']) if (p[a] && !base[a]) out[a] = p[a];
  }
  delete out.still; delete out.idleAmt;
  return out;
}
