// kapak_lv: the cover of "Every Kill Drops Loot" Ep. 1 (hero in the middle, a shocked crowd, glowing loot)
import * as THREE from 'three';
import { Toon } from '/engine/src/toon.js';
import { drawItem } from '/engine/src/items.js';
import { goblin } from '/engine/src/monsters.js';
import { cv } from '/stories/misir/lib.js';
export const NAME = 'kapak_lv';
export const FPS = 30;
export const SIZE = [1920, 1080];
export let DUR = 2;
export const CUES = [];
const C = {};
function plane(w, h, pw, draw) { const [c, g] = cv(pw, Math.round(pw * h / w)); draw(g, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .05 })); m.userData.noShadow = true; return m; }
export async function setup(ctx) {
  const { scene } = ctx; scene.background = new THREE.Color('#2a2418'); scene.add(new THREE.HemisphereLight('#ffffff', '#c8c0e0', 3.0)); scene.userData.alphaDepth = true;
  const bg = plane(30, 14, 2400, (g, W, H) => { const gr = g.createRadialGradient(W / 2, H * .55, 20, W / 2, H * .55, W * .45); gr.addColorStop(0, '#fff4c8'); gr.addColorStop(.3, '#f0c050'); gr.addColorStop(.7, '#8a6428'); gr.addColorStop(1, '#3a3020'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const x = (i + .5) / 26 * W, h = H * (.35 + .25 * Math.abs(Math.sin(i * 2.3))), d = Math.abs(x - W / 2) / (W / 2); g.fillStyle = `rgba(40,46,30,${.35 + .55 * d})`;
      g.fillRect(x - 10, H * .78 - h * .5, 20, h * .5); for (let k = 0; k < 3; k++) { const w = h * (.5 - k * .12), y = H * .78 - h * .3 - k * h * .22; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x, y - h * .4); g.lineTo(x + w / 2, y); g.fill(); } } });
  bg.position.set(0, 2.6, -8); scene.add(bg);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ color: '#8a7650' })); fl.rotation.x = -Math.PI / 2; scene.add(fl);
  const L = { legs: .42, ears: false, headW: 310, headH: 290, pocket: false, collar: false };
  C.you = new Toon({ ...L, hat: 'hair', hairColor: '#4a2e1a', cloth: '#7a8450', clothDark: '#58603a', boots: '#4a3626', height: 1.9, bodyW: 236, cowl: '#9a6a40', clasp: '#c8a050', sash: '#4a3222', strap: '#6a4a2e', hem: true }, scene);
  C.pal = new Toon({ ...L, hat: 'helm', cloth: '#6a3a3a', clothDark: '#4a2828', boots: '#3a2e24', height: 1.95, bodyW: 246, armor: '#9aa2ac', sash: '#4a3222', hem: true }, scene);
  C.seller = new Toon({ ...L, hat: 'hair', hairColor: '#8a8a8a', cloth: '#8a5a3a', clothDark: '#6a4028', boots: '#3a2e24', height: 1.95, bodyW: 300, beard: '#7a7a7a', apron: true, sash: '#3a2a1a' }, scene);
  C.healer = new Toon({ ...L, hat: 'hood', hatBack: true, hatColor: '#5a4a3a', cloth: '#6a5a48', clothDark: '#4a3e30', boots: '#3a2e24', height: 1.95, bodyW: 240, beard: '#e0dcd4', trim: '#c8b080', sash: '#3a2a1a' }, scene);
  C.mom = new Toon({ ...L, hat: 'long', hatBack: true, hairColor: '#5a3a2a', cloth: '#a89a7a', clothDark: '#86785a', boots: '#4a3a30', height: 1.8, bodyW: 226, neckTrim: '#7a5a3a', sash: '#6a4a3a' }, scene);
  C.kid = new Toon({ ...L, hat: 'hood', hatBack: true, hatColor: '#4a6a5a', cloth: '#5a7a6a', clothDark: '#41584c', boots: '#3a2e24', height: 1.6, bodyW: 220 }, scene);
}
export function frame(t, ctx) { const { cam } = ctx; cam.position.set(0, 1.55, 4.9); cam.lookAt(0, 1.45, 0); cam.fov = 40; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const put = (n, x, z, f, p) => { const c = C[n]; c.show(); c.turnTo(f); c.place(x, 0, z, cam, [1, 1, 1], 1, 0); c.draw({ lit: -1, blink: 0, ...p }); };
  put('you', 0, 1.0, 0, { expr: 'grin', propR: 'wsword', armR: [150, 20], armL: [70, 60] });
  put('seller', -2.0, -.6, .5, { expr: 'surprised', armL: [120, 40], armR: [30, 20] });
  put('healer', -3.3, -1.0, .6, { expr: 'surprised', armR: [100, 60] });
  put('mom', -1.15, -1.9, .3, { expr: 'surprised', armR: [110, 50] });
  put('pal', 2.1, -.6, -.5, { expr: 'surprised', propR: 'sword', armL: [120, 40] });
  put('kid', 3.3, -1.0, -.6, { expr: 'surprised', armL: [130, 30], armR: [130, 30] });
  return { captions: false, bloom: .35, vignette: .25, sat: 1.1 }; }
export function overlay(g, t, ctx) { const { W, H } = ctx, s = H / 1080;
  // goblins in the corners, shocked
  for (const [x, f] of [[W * .06, 1], [W * .95, -1]]) { g.save(); g.translate(x, H * 1.02); g.scale(.75 * s * f, .75 * s); goblin(g, { pose: 'idle', t: 1 }); g.restore(); }
  const items = [['sword', 'purple', .27, .3, 160, -.4], ['shield', 'red', .66, .56, 170, .3], ['amulet', 'black', .66, .78, 140, 0], ['boots', 'green', .38, .82, 140, -.2], ['chest', 'blue', .69, .38, 140, .2],
    ['stone', 'red', .58, .84, 110, 0], ['ring', 'green', .6, .3, 100, .3], ['axe', 'blue', .4, .28, 110, -.3]];
  for (const [n, tr, x, y, sz, r] of items) drawItem(g, n, W * x, H * y, sz * s, { tier: tr, glow: 1.2, rot: r });
  g.font = `900 ${110 * s}px Arial Black, Arial`; g.textAlign = 'center'; g.lineJoin = 'round';
  for (const [str, x, y, r] of [['?!', .2, .45, -.2], ['?!', .82, .45, .2], ['!!', .1, .36, -.1], ['??', .94, .55, .15]]) { g.save(); g.translate(W * x, H * y); g.rotate(r); g.lineWidth = 16 * s; g.strokeStyle = '#140c1c'; g.strokeText(str, 0, 0); g.fillStyle = '#ffffff'; g.fillText(str, 0, 0); g.restore(); }
}
