// esya: a sheet of the white loot items (engine/src/items.js)
import * as THREE from 'three';
import { drawItem, ITEMS } from '/engine/src/items.js';
export const NAME = 'esya';
export const FPS = 30;
export const SIZE = [1920, 1080];
export let DUR = 6;
export const CUES = [];
export async function setup(ctx) { ctx.scene.background = new THREE.Color('#1c1830'); }
export function frame(t, ctx) { const { cam } = ctx; cam.position.set(0, 1, 5); cam.lookAt(0, 1, 0); return {}; }
export function overlay(g, t, ctx) {
  const { W, H } = ctx, s = Math.min(W, H) / 1080;
  const gr = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, W * .7); gr.addColorStop(0, '#3a3058'); gr.addColorStop(1, '#141024'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  ITEMS.forEach((n, i) => { const c = i % 6, r = Math.floor(i / 6), x = W * (.1 + c * .16), y = H * (.3 + r * .44);
    drawItem(g, n, x, y, 250 * s, { glow: .8, rot: Math.sin(t * 2 + i) * .04 });
    g.font = `900 ${34 * s}px Arial`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(n.toUpperCase(), x, y + 180 * s); });
}
