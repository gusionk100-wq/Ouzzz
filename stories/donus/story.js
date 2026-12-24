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
  const { cam } = ctx, ang = t / DUR * Math.PI * 2;                    // the camera orbits the group once
  cam.position.set(Math.sin(ang) * 4.2, 1.6, Math.cos(ang) * 4.2); cam.lookAt(0, 1.1, 0); cam.fov = 40; cam.updateProjectionMatrix();
  cast.forEach((c, i) => { c.show(); c.turnTo(0); c.place(-1.6 + i * .8, 0, (i % 2) * .3, cam); c.draw({ lit: -1, expr: 'neutral' }); });
  return { sat: 1.1 };
}
export function overlay() {}
