// arkhain-kapak-dikey — the 9:16 cover of Part 1 (same scene as arkhain-kapak, stacked: title on top, the level-6 form
// in the middle, Arkhain (human) in front, the line at the bottom).  node render.mjs arkhain-kapak-dikey --stills=0.5
import * as THREE from 'three';
import { buildOrman } from '/stories/arkhain-seri/setler.js';
import { KADRO } from '/stories/arkhain-seri/kadro.js';
import { Kagit } from '/engine/src/kagit.js';
import { Smoke, glow } from '/engine/src/fx.js';

export const NAME = 'arkhain-kapak-dikey';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const WORDS = 'demo_words.json';
export const ENV = 'demo_env.json';
export let DUR = 1;
export const CUES = [];
const KD = '/stories/arkhain-seri/kadro/';
let O, A, S6, G1, G2, emb, halo;
const hash = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const card = (who, form, parts, heights = {}, aura) => new Kagit(O.g.parent, Object.fromEntries(['on', ...parts].map(p => [p, `${KD}${who}/${form}/${p}.png`])),
  { height: KADRO[who][form].height, ref: 'on', heights, aura }).load();

export async function setup(ctx) {
  O = buildOrman(); ctx.scene.add(O.g);
  const env = O.mood('kizil'); ctx.scene.background = env.bg; ctx.scene.fog = env.fog;
  // the front bushes/trees right before the lens would cover Arkhain in the tall frame
  O.g.children.forEach(o => { if (o.position.z > 2.6 && Math.abs(o.position.x) < 3.5) o.visible = false; });
  A = await card('arkhain', 'insan', []);
  S6 = await card('arkhain', 's6', ['kaosun_patlamasi'], { kaosun_patlamasi: 3.0 });
  G1 = await card('goblin', 'temel', ['saldiri']); G2 = await card('hollowed', 'temel', []);
  halo = glow(ctx.scene, [0, 0, 0], '#ff3020', 1, .55);
  emb = new Smoke(ctx.scene, { color: '#ff8a40', maxPoints: 600, H: ctx.H, additive: true, near: .5 });
  emb.wisps.push({ n: 220, size: .05, alpha: 1, speed: .25, path: (u, t, i) => [(hash(i, 1) - .5) * 10, u * 8, -4 + hash(i, 2) * 8] });
}
export function frame(t, ctx) {
  const { cam } = ctx;
  cam.position.set(0, 1.0, 7.4); cam.fov = 62; cam.lookAt(0, 2.15, 0); cam.updateProjectionMatrix();
  S6.pose('kaosun_patlamasi'); S6.place(.25, 0, -1.8, cam, { scale: 1.6, tint: [1, .8, .72], t });
  halo.position.set(.25, 2.8, -2.1); halo.scale.setScalar(4.6);
  A.pose('on'); A.place(-.45, 0, 4.0, cam, { tint: [1, .78, .66], t });
  G1.pose('saldiri'); G1.place(-1.75, 0, .6, cam, { tint: [.9, .6, .5], t });
  G2.pose('on'); G2.place(2.3, 0, .6, cam, { flip: true, tint: [.8, .55, .48], t });
  O.frame(1.3); emb.update(2.3);
  return { focus: 4, coc: 3, bloom: .8, bloomAt: .95, sat: 1.15, contrast: 1.12, vignette: .42, tint: [1.06, .9, .84], lift: [.04, .012, .01], ink: .7, captions: false };
}
export function overlay(g, t, { W, H }) {
  const s = W / 1080; g.save(); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const cx = W / 2;
  let gr = g.createLinearGradient(0, 0, 0, H * .3); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H * .3);
  gr = g.createLinearGradient(0, H, 0, H * .72); gr.addColorStop(0, 'rgba(0,0,0,.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, H * .72, W, H * .28);
  g.font = `900 ${170 * s}px "Times New Roman", serif`; g.letterSpacing = `${8 * s}px`;
  g.shadowColor = 'rgba(255,40,20,.9)'; g.shadowBlur = 40 * s; g.fillStyle = '#ffeede'; g.fillText('ARKHAIN', cx, 250 * s);
  g.shadowBlur = 0; g.lineWidth = 4 * s; g.strokeStyle = 'rgba(60,0,0,.9)'; g.strokeText('ARKHAIN', cx, 250 * s);
  g.fillStyle = '#ff4a30'; g.fillRect(cx - 280 * s, 285 * s, 560 * s, 6 * s);
  g.font = `700 ${60 * s}px "Times New Roman", serif`; g.letterSpacing = `${16 * s}px`; g.fillStyle = '#ffd9c8';
  g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 12 * s; g.fillText('PART 1', cx + 8 * s, 370 * s);
  g.font = `900 ${110 * s}px "Arial Black", "Segoe UI Black", sans-serif`; g.letterSpacing = '0px';
  g.lineWidth = 16 * s; g.strokeStyle = '#140608'; g.strokeText('I BECAME', cx, 1690 * s); g.strokeText('ONE.', cx, 1820 * s);
  g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.fillText('I BECAME', cx, 1690 * s); g.fillStyle = '#ff3a24'; g.fillText('ONE.', cx, 1820 * s);
  g.restore();
}
