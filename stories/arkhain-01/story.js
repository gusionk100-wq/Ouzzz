// Arkhain — Part 1 (16:9). For now: the quality sample the user asked for (the village set, two forms, a caption).
// Characters are the user's own drawings (stories/arkhain-seri/kadro.js); the set is shared (stories/arkhain-seri/koy.js).
// Camera: still, a little far (third person).
import { buildKoy, SUN } from '/stories/arkhain-seri/koy.js';
import { form } from '/stories/arkhain-seri/kadro.js';

export const NAME = 'arkhain-01';
export const FPS = 30;
export const SIZE = [1920, 1080];
export const CAPTION = { y: .86, size: 60 };
export const WORDS = 'demo_words.json';
export const ENV = 'demo_env.json';
export let DUR = 4;
export const CUES = [];
let koy, cast = {};

export async function setup(ctx) {
  koy = buildKoy(ctx.scene);
  cast.arkhain = await form(ctx.scene, 'arkhain', 'insan', { only: ['yan'] });
  cast.kabuk = await form(ctx.scene, 'arkhain', 's1', { only: ['yan'] });
}

export function frame(t, ctx) {
  const { cam } = ctx;
  cam.position.set(0, 1.75, 8.2); cam.fov = 34; cam.lookAt(0, 1.45, 0); cam.updateProjectionMatrix();
  const a = cast.arkhain, k = cast.kabuk;
  // the armoured one walks in (a step every .4 s: a small hop and a landing squash), Arkhain leans back from him
  const walk = Math.min(1, t / 1.6), step = (t % .4) / .4, moving = t < 1.6;
  const kx = 3.4 - 1.5 * (1 - (1 - walk) ** 2), hop = moving ? Math.sin(step * Math.PI) * .05 : 0;
  const land = moving ? 1 + Math.max(0, .04 - Math.abs(step - .02) * .4) : 1;
  k.pose('yan'); k.place(kx, 0, -.2, cam, { flip: true, hop, squash: land, t }); k.castFrom(SUN, true);
  const back = Math.max(0, Math.min(1, (t - 1.2) / .5));
  a.pose('yan'); a.place(-1.7 - back * .25, 0, .4, cam, { flip: true, lean: -back * 4, t }); a.castFrom(SUN, true);
  koy.frame(t);
  return { focus: 8.2, coc: 0, bloom: .35, bloomAt: 1.1, sat: 1.04, vignette: .14, contrast: 1.04, lift: [.03, .028, .04], ink: .7 };
}
