// arkhain-kapak — the 16:9 cover (thumbnail) of Part 1: the burning forest, Arkhain (human) in front, the level-6 form
// looming behind him, the title. One still:  node render.mjs arkhain-kapak --stills=0.5   (out/stills/s_0.50.png)
import * as THREE from 'three';
import { buildOrman } from '/stories/arkhain-seri/setler.js';
import { KADRO } from '/stories/arkhain-seri/kadro.js';
import { Kagit } from '/engine/src/kagit.js';
import { Smoke, glow } from '/engine/src/fx.js';

export const NAME = 'arkhain-kapak';
export const FPS = 30;
export const SIZE = [1920, 1080];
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
  A = await card('arkhain', 'insan', []);
  S6 = await card('arkhain', 's6', ['kaosun_patlamasi'], { kaosun_patlamasi: 3.0 });
  G1 = await card('goblin', 'temel', ['saldiri']); G2 = await card('hollowed', 'temel', []);
  halo = glow(ctx.scene, [0, 0, 0], '#ff3020', 1, .55);
  emb = new Smoke(ctx.scene, { color: '#ff8a40', maxPoints: 600, H: ctx.H, additive: true, near: .5 });
  emb.wisps.push({ n: 220, size: .05, alpha: 1, speed: .25, path: (u, t, i) => [(hash(i, 1) - .5) * 14, u * 6, -4 + hash(i, 2) * 8] });
}
export function frame(t, ctx) {
  const { cam } = ctx;
  cam.position.set(.3, 1.05, 6.2); cam.fov = 40; cam.lookAt(.3, 1.75, 0); cam.updateProjectionMatrix();
  S6.pose('kaosun_patlamasi'); S6.place(1.9, 0, -1.6, cam, { scale: 1.55, tint: [1, .8, .72], t });
  halo.position.set(1.9, 2.6, -1.9); halo.scale.setScalar(4.2);
  A.pose('on'); A.place(-.25, 0, 2.2, cam, { tint: [1, .78, .66], t });
  G1.pose('saldiri'); G1.place(-3.2, 0, -.8, cam, { tint: [.9, .6, .5], t });
  G2.pose('on'); G2.place(-4.6, 0, -2.6, cam, { tint: [.8, .55, .48], t });
  O.frame(1.3); emb.update(2.3);
  return { focus: 4, coc: 3, bloom: .8, bloomAt: .95, sat: 1.15, contrast: 1.12, vignette: .42, tint: [1.06, .9, .84], lift: [.04, .012, .01], ink: .7, captions: false };
}
export function overlay(g, t, { W, H }) {
  const s = H / 1080; g.save(); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  // a dark band on the left for the title
  const gr = g.createLinearGradient(0, 0, W * .55, 0); gr.addColorStop(0, 'rgba(0,0,0,.72)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W * .55, H);
  const x = 80 * s;
  g.font = `900 ${190 * s}px "Times New Roman", serif`; g.letterSpacing = `${10 * s}px`;
  g.shadowColor = 'rgba(255,40,20,.9)'; g.shadowBlur = 40 * s; g.fillStyle = '#ffeede'; g.fillText('ARKHAIN', x, 300 * s);
  g.shadowBlur = 0; g.lineWidth = 4 * s; g.strokeStyle = 'rgba(60,0,0,.9)'; g.strokeText('ARKHAIN', x, 300 * s);
  g.fillStyle = '#ff4a30'; g.fillRect(x + 6 * s, 335 * s, 560 * s, 6 * s);
  g.font = `700 ${64 * s}px "Times New Roman", serif`; g.letterSpacing = `${16 * s}px`; g.fillStyle = '#ffd9c8';
  g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 12 * s; g.fillText('PART 1', x + 6 * s, 425 * s);
  g.font = `900 ${84 * s}px "Arial Black", "Segoe UI Black", sans-serif`; g.letterSpacing = '0px';
  g.lineWidth = 14 * s; g.strokeStyle = '#140608'; g.strokeText('I BECAME', x, 860 * s); g.strokeText('ONE.', x, 960 * s);
  g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.fillText('I BECAME', x, 860 * s); g.fillStyle = '#ff3a24'; g.fillText('ONE.', x, 960 * s);
  g.restore();
}
