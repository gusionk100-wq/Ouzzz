// arkhain-dizi — a check page, not a video: every form of Arkhain side by side in the village, front view, for sizes and auras.
//   node render.mjs arkhain-dizi --stills=1
import { buildKoy, SUN } from '/stories/arkhain-seri/koy.js';
import { form } from '/stories/arkhain-seri/kadro.js';

export const NAME = 'arkhain-dizi';
export const FPS = 30;
export const SIZE = [1920, 1080];
export const WORDS = 'demo_words.json';
export const ENV = 'demo_env.json';
export let DUR = 2;
export const CUES = [];
const FORMS = ['insan', 's1', 's2', 's3', 's4', 's5', 's6'];
let koy, cast = [];

export async function setup(ctx) {
  koy = buildKoy(ctx.scene);
  for (const f of FORMS) cast.push(await form(ctx.scene, 'arkhain', f, { only: ['on'] }));
}
export function frame(t, ctx) {
  const { cam } = ctx;
  cam.position.set(.3, 1.9, 12.8); cam.fov = 34; cam.lookAt(0, 1.5, 0); cam.updateProjectionMatrix();
  cast.forEach((k, i) => { k.place(-6.3 + i * 2.1, 0, 0, cam, { t }); k.castFrom(SUN, true); });
  koy.frame(t);
  return { focus: 12.5, coc: 0, bloom: .35, bloomAt: 1.1, sat: 1.04, vignette: .14, contrast: 1.04, lift: [.03, .028, .04], ink: .7, captions: false };
}
