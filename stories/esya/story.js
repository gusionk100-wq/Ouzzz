// esya: a sheet of the white loot items (engine/src/items.js)
import * as THREE from 'three';
import { drawItem, ITEMS, TIERS } from '/engine/src/items.js';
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
  const MODE = new URLSearchParams(location.search).get('mode');
  if (MODE === 'all') {                                   // every item in one tier per row pair
    const tier = new URLSearchParams(location.search).get('tier') || 'black';
    ITEMS.forEach((n, i) => { const c = i % 6, r = Math.floor(i / 6), x = W * (.1 + c * .16), y = H * (.3 + r * .44);
      drawItem(g, n, x, y, 250 * s, { glow: .9, tier }); });
    return;
  }
  const tiers = Object.keys(TIERS), rows = ['helmet', 'sword', 'chest', 'shield'];
  tiers.forEach((tr, c) => { const x = W * (.09 + c * .164), col = `rgb(${TIERS[tr].glow.join(',')})`;
    g.font = `900 ${38 * s}px Arial`; g.textAlign = 'center'; g.lineWidth = 8 * s; g.lineJoin = 'round'; g.strokeStyle = '#120c20'; g.strokeText(TIERS[tr].name, x, H * .075); g.fillStyle = col; g.fillText(TIERS[tr].name, x, H * .075);
    rows.forEach((n, r) => drawItem(g, n, x, H * (.2 + r * .225), 200 * s, { glow: .9, tier: tr })); });
}
