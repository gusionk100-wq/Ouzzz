// arkhain-setler — a check page: every set of the series, one per second.
//   node render.mjs arkhain-setler --stills=0.5,1.5,2.5,3.5,4.5,5.5,6.5,7.5
import { buildKoy } from '/stories/arkhain-seri/koy.js';
import { buildEv, buildMaden, buildOrman } from '/stories/arkhain-seri/setler.js';
import * as THREE from 'three';

export const NAME = 'arkhain-setler';
export const FPS = 30;
export const SIZE = [1920, 1080];
export const WORDS = 'demo_words.json';
export const ENV = 'demo_env.json';
export let DUR = 8;
export const CUES = [];
let S = {};
const SHOTS = [
  ['koy', 'dawn', [0, 1.7, 12], [0, 1.4, 0]],
  ['koy', 'night', [0, 1.7, 12], [0, 1.4, 0]],
  ['ev', 'day', [200, 1.7, 6.5], [200, 1.2, -1]],
  ['ev', 'night', [200, 1.7, 6.5], [200, 1.2, -1]],
  ['maden', 'in', [400, 1.6, 9], [400, 1.5, -1]],
  ['maden', 'in2', [413, 1.4, 5], [413, 1.2, -1]],
  ['maden', 'out', [460, 1.7, 11], [460, 1.6, -3]],
  ['orman', 'night', [600, 1.6, 10], [600, 1.3, -2]],
];
export async function setup(ctx) {
  const k = new THREE.Group(); S.koy = { g: k, ...buildKoy(k) };
  S.ev = buildEv(); S.ev.g.position.x = 200;
  S.maden = buildMaden(); S.maden.g.position.x = 400;
  S.orman = buildOrman(); S.orman.g.position.x = 600;
  for (const s of Object.values(S)) ctx.scene.add(s.g);
}
export function frame(t, ctx) {
  const { cam, scene } = ctx, i = Math.min(SHOTS.length - 1, Math.floor(t)), [set, mood, p, l] = SHOTS[i];
  for (const [k, s] of Object.entries(S)) s.g.visible = k === set;
  const s = S[set];
  let env = { bg: s.bg, fog: s.fog };
  if (set === 'maden') env = mood === 'out' ? s.outside : s.inside;
  else if (s.mood) env = s.mood(i === 7 && t > 7.6 ? 'kizil' : mood);
  scene.background = env.bg; scene.fog = env.fog;
  cam.position.set(...p); cam.fov = 40; cam.lookAt(...l); cam.updateProjectionMatrix();
  s.frame(t);
  return { focus: 8, coc: 0, bloom: .4, bloomAt: 1.1, sat: 1.04, vignette: .14, contrast: 1.04, ink: .7, captions: false };
}
