// goblin: a preview sheet of the goblin card (poses), its level plate and the healing stone
import * as THREE from 'three';
import { drawItem } from '/engine/src/items.js';
import { goblin, nameplate } from '/engine/src/monsters.js';
export const NAME = 'goblin';
export const FPS = 30;
export const SIZE = [1920, 1080];
export let DUR = 4;
export const CUES = [];
export async function setup(ctx) { ctx.scene.background = new THREE.Color('#c8ccc4'); }
export function frame(t, ctx) { const { cam } = ctx; cam.position.set(0, 1, 5); cam.lookAt(0, 1, 0); return { captions: false }; }
export function overlay(g, t, ctx) {
  const { W, H } = ctx, s = H / 1080;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#b8c0c0'); gr.addColorStop(.62, '#d8d2c0'); gr.addColorStop(.62, '#c4b494'); gr.addColorStop(1, '#b4a484'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const lab = (str, x, y, size = 38, col = '#fff') => { g.font = `900 ${size * s}px "Arial Black", Arial`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 9 * s; g.strokeStyle = '#1a1410'; g.strokeText(str, x, y); g.fillStyle = col; g.fillText(str, x, y); };
  const poses = [['idle', 'IDLE'], ['attack', 'ATTACK'], ['laugh', 'LAUGH'], ['hurt', 'HIT']];
  poses.forEach(([p, name], i) => { const x = W * (.12 + i * .175), y = H * .8;
    g.save(); g.translate(x, y); g.scale(.95 * s, .95 * s); goblin(g, { pose: p, t: t + i }); g.restore();
    nameplate(g, x - 25 * s, y - 560 * s, s, { level: 5, name: 'GOBLIN', hp: [1, .8, 1, .3][i] });
    lab(name, x, y + 90 * s, 34); });
  // the healing stone
  const x = W * .86, y = H * .44, pulse = 1 + .05 * Math.sin(t * 7);
  drawItem(g, 'stone', x, y, 300 * s * pulse, { tier: 'red', glow: 1 });
  lab('HEALING STONE', x, y + 230 * s, 40, '#ff8a7a'); lab('Break to restore health', x, y + 280 * s, 26);
}
