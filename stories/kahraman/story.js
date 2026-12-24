// kahraman: a preview of the hero (front / three-quarter / side)
import * as THREE from 'three';
import { Toon } from '/engine/src/toon.js';
export const NAME = 'kahraman';
export const FPS = 30;
export const SIZE = [1920, 1080];
export let DUR = 4;
export const CUES = [];
const C = [];
export async function setup(ctx) {
  const { scene } = ctx; scene.background = new THREE.Color('#c8ccc4'); scene.add(new THREE.HemisphereLight('#ffffff', '#c8c0e0', 3.0));
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), new THREE.MeshBasicMaterial({ color: '#c4b494' })); fl.rotation.x = -Math.PI / 2; scene.add(fl);
  for (let i = 0; i < 3; i++) C.push(new Toon({ legs: .42, ears: false, headW: 310, headH: 290, pocket: false, hat: 'hair', hairColor: '#4a2e1a', cloth: '#7a8450', clothDark: '#58603a', boots: '#4a3626', height: 1.9, bodyW: 236, collar: false, cowl: '#9a6a40', clasp: '#c8a050', sash: '#4a3222', strap: '#6a4a2e', hem: true }, scene));
}
export function frame(t, ctx) { const { cam } = ctx; cam.position.set(0, 1.1, 6.2); cam.lookAt(0, 1.0, 0); cam.fov = 36; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  [[0, -2.1], [Math.PI / 4, 0], [Math.PI / 2, 2.1]].forEach(([f, x], i) => { const c = C[i]; c.show(); c.turnTo(f); c.place(x, 0, 0, cam, [1, 1, 1], 1, 0); c.draw({ lit: -1, expr: ['smile', 'focused', 'neutral'][i], blink: 0, propR: i === 2 ? 'rusty' : undefined, armR: i === 2 ? [30, 30] : undefined }); });
  return { captions: false, bloom: .1, vignette: 0 }; }
export function overlay(g, t, ctx) { const { W, H } = ctx, s = H / 1080;
  ['ÖNDEN', 'ÇAPRAZ', 'YANDAN'].forEach((str, i) => { g.font = `900 ${44 * s}px Arial Black, Arial`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 9 * s; g.strokeStyle = '#140c1c'; g.strokeText(str, W * (.235 + i * .265), H * .93); g.fillStyle = '#fff'; g.fillText(str, W * (.235 + i * .265), H * .93); }); }
