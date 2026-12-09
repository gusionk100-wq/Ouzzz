// arkhain-kadro — a check page, not a video: the whole cast in the village, front view, to scale, one group per second.
//   node render.mjs arkhain-kadro --stills=0.5,1.5,2.5,3.5
import { buildKoy, SUN } from '/stories/arkhain-seri/koy.js';
import { form } from '/stories/arkhain-seri/kadro.js';

export const NAME = 'arkhain-kadro';
export const FPS = 30;
export const SIZE = [1920, 1080];
export const WORDS = 'demo_words.json';
export const ENV = 'demo_env.json';
export let DUR = 4;
export const CUES = [];
// [who, form] per group; each group gets its own camera distance
const GROUPS = [
  { cam: [0, 1.3, 11], look: 1.05, who: [['arkhain', 'insan'], 'nyra', 'darius', 'veyron', 'elira', 'lyra', 'kael', 'draven', 'silas', 'malrik'], gap: 1.25 },
  { cam: [0, 1.3, 11], look: 1.05, who: ['theron', 'orven', 'riven', 'dorian', 'mira', 'garrick', 'selene', 'aldric', 'fenris', 'seraphine'], gap: 1.25 },
  { cam: [0, 2.2, 27], look: 1.6, who: [['arkhain', 's4'], 'goblin', 'mimik', 'hollowed', 'umbral', 'drake', 'gormak', 'malgrath',
    'chronyx', 'seraphon', 'troll'], gap: 2.5 },
  { cam: [0, 2.6, 33], look: 4.5, fov: 50, who: [['arkhain', 's6'], 'tasdogan', 'wyvern', 'ravok', 'behemoth', 'dev', 'ignar'], gap: 6.6 },
];
let koy;

export async function setup(ctx) {
  koy = buildKoy(ctx.scene);
  for (const g of GROUPS) {
    g.cast = [];
    for (const w of g.who) {
      const [who, f] = Array.isArray(w) ? w : [w, 'temel'];
      g.cast.push(await form(ctx.scene, who, f, { only: ['on'] }));
    }
  }
}
export function frame(t, ctx) {
  const { cam } = ctx, gi = Math.min(GROUPS.length - 1, Math.floor(t));
  const g = GROUPS[gi];                                  // the camera first: the cards turn to face it
  cam.position.set(...g.cam); cam.fov = g.fov || 34; cam.lookAt(0, g.look, 0); cam.updateProjectionMatrix();
  GROUPS.forEach((G, i) => G.cast.forEach((k, j) => {
    if (i !== gi) { k.hide(); return; }
    k.show(); k.place((j - (G.cast.length - 1) / 2) * G.gap, 0, 0, cam, { t }); k.castFrom(SUN, true);
  }));
  koy.frame(t);
  return { focus: g.cam[2], coc: 0, bloom: .3, bloomAt: 1.1, sat: 1.04, vignette: .12, contrast: 1.04, lift: [.03, .028, .04], ink: .7, captions: false };
}
