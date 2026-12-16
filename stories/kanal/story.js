// kanal — the channel art for "Ouzclips": the banner (2560x1440, default) and the avatar (800x800, ?thumb=1).
// A bright day, the series' characters on a strip of ground; the title is added later with PIL.
import * as THREE from 'three';
import { Toon } from '/engine/src/toon.js';
import { V, HDR, cv, tx, flat, keySpot } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { dragon } from '/stories/dragon/creatures.js';
import { mammoth } from '/stories/magara/creatures.js';

const Q = new URLSearchParams(location.search);
const AV = Q.has('thumb');
export const NAME = 'kanal';
export const FPS = 30;
export const SIZE = AV ? [800, 800] : [2560, 1440];
export const DUR = 1;
const cast = {}, dyn = {};

function skyTex() {
  const [c, g] = cv(1024, 1024);
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  if (AV) { gr.addColorStop(0, D('#ffb340')); gr.addColorStop(1, D('#ff6a3a')); }
  else { gr.addColorStop(0, D('#4ab8e8')); gr.addColorStop(.55, D('#9adcf0')); gr.addColorStop(.62, D('#ffe0b0')); gr.addColorStop(1, D('#ffc890')); }
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  if (AV) { g.globalAlpha = .18; g.fillStyle = '#ffffff'; for (let k = 0; k < 16; k++) { g.save(); g.translate(512, 512); g.rotate(k / 16 * 6.283); g.beginPath(); g.moveTo(0, 0); g.lineTo(800, -90); g.lineTo(800, 90); g.closePath(); g.fill(); g.restore(); } }
  else { g.fillStyle = 'rgba(255,255,255,.85)'; for (const [x, y, s] of [[150, 170, 1], [700, 110, 1.3], [430, 300, .8], [900, 330, .9]]) for (const [dx, dy, r] of [[0, 0, 50], [45, -20, 60], [100, 0, 48], [50, 15, 55]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 6.29); g.fill(); } }
  const t = tx(c); return t;
}

export async function setup(ctx) {
  const { scene } = ctx;
  scene.background = skyTex();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), flat('#9ad870')); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  if (!AV) { const far = new THREE.Mesh(new THREE.SphereGeometry(12, 32, 16), flat('#8ccc68')); far.position.set(-6, -10.6, -18); scene.add(far);
    const far2 = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 16), flat('#a0d87c')); far2.position.set(7, -12.4, -20); scene.add(far2); }
  const sun = keySpot('#fff4e0', 1.6, [-6, 14, 18], [0, 0, -4], 1.2, { far: 120 }); scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight('#ffffff', '#a0c080', 1.5));
  cast.kid = new Toon({ hat: 'hair', hairColor: '#4a2e22', cloth: '#3a7ae0', clothDark: '#24529a', pocket: true, collar: false, boots: '#f2f2f2', height: 1.45 }, scene);
  cast.cave = new Toon({ hat: 'long', hatBack: true, hairColor: '#3a2a22', beard: '#33251e', beardLen: .95, cloth: '#9a6a42', clothDark: '#5c3f27', pattern: 'fur', collar: false, height: 1.8 }, scene);
  cast.knight = new Toon({ hat: 'helm', cloth: '#9aa2b8', clothDark: '#5a6278', sash: '#b83a3a', plume: '#e0403a', height: 1.75 }, scene);
  dyn.dr = dragon(3.0); scene.add(dyn.dr);
  dyn.mam = mammoth(3.2); scene.add(dyn.mam);
}

export function frame(t, ctx) {
  const { cam } = ctx;
  const put = (c, x, z, p) => { c.show(); c.place(x, 0, z, cam); c.draw({ lit: -1, ...p }); c.castFrom(V(-6, 14, 18)); };
  if (AV) {
    cam.position.set(0, 1.12, 2.6); cam.lookAt(0, 1.12, 0); cam.fov = 22; cam.updateProjectionMatrix();
    for (const c of Object.values(cast)) c.hide(); dyn.dr.visible = dyn.mam.visible = false; ctx.scene.children.forEach(o => { if (o.isMesh && o.geometry.type !== 'PlaneGeometry' || (o.isMesh && o.geometry.parameters.width === 300)) o.visible = false; });
    put(cast.kid, 0, 0, { expr: 'surprised', look: 0, blink: 0 });
    return { sat: 1.1, bloom: .6, vignette: .2 };
  }
  cam.position.set(0, 1.15, 40); cam.lookAt(0, 1.15, 0); cam.fov = 12; cam.updateProjectionMatrix();
  // left: the dragon and the knight; right: the caveman and the mammoth; you in the middle-left
  const d = dyn.dr, h = d.geometry.parameters.height; d.visible = true; d.position.set(-4.2, h / 2 - .02, -.4); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1);
  d.set('sit', 'soft', 0, 0, 0, 0);
  put(cast.knight, -2.5, .2, { expr: 'smile', look: .4, blink: 0, propR: 'sword', armR: [70, 60] });
  put(cast.kid, 2.45, .4, { expr: 'surprised', look: .3, blink: 0, propR: 'phone', armR: [62, 50] });
  put(cast.cave, 3.25, .1, { expr: 'grin', look: -.4, blink: 0, propR: 'spear', armR: [40, 30] });
  const m = dyn.mam; m.visible = true; m.position.set(4.75, 0, -.6); m.rotation.set(0, 0, 0); m.scale.set(-1, 1, 1); m.paint('a', .15);
  return { sat: 1.12, bloom: .5, vignette: .12 };
}
