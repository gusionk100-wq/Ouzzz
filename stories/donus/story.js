// donus: a test sheet for the Toon side turn (p.side -1..1)
import * as THREE from 'three';
import { Toon } from '/engine/src/toon.js';
import { V, flat, plane } from '/stories/misir/lib.js';
import { LOOK } from '/stories/kapi/story.js';
export const NAME = 'donus';
export const FPS = 30;
export const SIZE = [1920, 1080];
export let DUR = 6;
export const CUES = [];
const cast = [];
export async function setup(ctx) {
  const { scene } = ctx; scene.background = new THREE.Color('#d8e4f0');
  plane(40, 40, flat('#c8b89a'), 0, 0, 0, scene, { rx: -Math.PI / 2 });
  scene.add(new THREE.HemisphereLight('#ffffff', '#a89878', 2.2));
  for (const k of ['you', 'mom', 'mail', 'teacher', 'sam']) cast.push(new Toon(LOOK[k], scene));
}
export function frame(t, ctx) {
  const { cam } = ctx; cam.position.set(0, 1.45, 3.6); cam.lookAt(0, 1.25, 0); cam.fov = 40; cam.updateProjectionMatrix();
  const sides = [-1, -.5, 0, .5, 1];
  cast.forEach((c, i) => { c.show(); c.place(-2.0 + i * 1.0, 0, 0, cam); c.draw({ lit: -1, side: t < 3 ? sides[i] : -sides[i], expr: i === 2 ? 'smile' : 'neutral', mouth: t > 4 ? .5 : 0, step: t > 1.5 && t < 3 ? t * 9 : null }); });
  return { sat: 1.1 };
}
export function overlay() {}
