// koy.js — the village gate set of the Arkhain series (16:9, still camera, a little far): a log palisade with two gate
// towers and torches, half-timbered houses, a well, barrels and crates, far hills with a castle. Built once per part:
//   const koy = buildKoy(scene, ctx);  each frame: koy.frame(t)
// Light: the sun (warm key from the left, real shadows) against a cool sky fill.
import * as THREE from 'three';
import { stoneTex, woodTex, painted, flat, rng, shade, D } from '/engine/src/paint.js';
import { glow } from '/engine/src/fx.js';

const V = (...a) => new THREE.Vector3(...a);
export const SUN = V(-.55, -.62, -.56).normalize();
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tx(c, rep = [1, 1], srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
const add = (g, m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };

// ---------------------------------------------------------------- painted textures
export function skyTex(cols = ['#4f7fc0', '#8fb6e0', '#e8dcc0', '#f0d8b0'], night = false) {   // top to horizon
  const [c, g] = cv(1024, 1024), R = rng(5);
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, D(cols[0])); gr.addColorStop(.45, D(cols[1])); gr.addColorStop(.7, D(cols[2])); gr.addColorStop(1, D(cols[3]));
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  if (night) {                                                           // stars and a moon, no clouds
    for (let k = 0; k < 260; k++) { g.globalAlpha = .3 + R() * .7; g.fillStyle = '#ffffff'; g.fillRect(R() * 1024, R() * 600, 1 + R() * 1.6, 1 + R() * 1.6); }
    g.globalAlpha = .25; g.fillStyle = D('#dfe6ff'); g.beginPath(); g.arc(780, 190, 70, 0, 6.29); g.fill();
    g.globalAlpha = 1; g.fillStyle = D('#f2f4ff'); g.beginPath(); g.arc(780, 190, 34, 0, 6.29); g.fill();
    return tx(c);
  }
  for (let k = 0; k < 7; k++) {                                       // soft flat clouds with a lit top
    const x = R() * 1024, y = 120 + R() * 300, w = 120 + R() * 200;
    g.fillStyle = D('#f6efe2', .85); for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(x + (i - 2.5) * w * .22, y - Math.sin(i / 5 * 3.14) * w * .12, w * .2, w * .12, 0, 0, 6.29); g.fill(); }
    g.fillStyle = D('#c8cfe0', .7); g.beginPath(); g.ellipse(x, y + w * .06, w * .62, w * .06, 0, 0, 6.29); g.fill();
  }
  const t = new THREE.CanvasTexture(c); return t;
}
function hillsTex() {                     // far hills and a castle on a ridge, painted flat with a thin dark-tint outline
  const W = 4096, H = 1024, [c, g] = cv(W, H), R = rng(8);
  const ridge = (y0, amp, col, line, seed) => {
    const r = rng(seed); g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 32) g.lineTo(x, y0 - Math.sin(x / W * 6.28 * 1.3 + seed) * amp - Math.sin(x / W * 6.28 * 3.1 + seed * 2) * amp * .4 - r() * 6);
    g.lineTo(W, H); g.closePath(); g.fillStyle = D(col); g.fill(); g.strokeStyle = D(line); g.lineWidth = 4; g.stroke();
  };
  ridge(560, 120, '#9db3c8', '#7f93aa', 1);                           // haze-blue far range
  // the castle on the middle ridge
  const cx = W * .7, cy = 520;
  g.fillStyle = D('#a99f98'); g.strokeStyle = D('#6f6670'); g.lineWidth = 4;
  for (const [dx, w, h] of [[-150, 60, 170], [-60, 180, 110], [120, 60, 200], [60, 70, 140]]) { g.fillRect(cx + dx, cy - h, w, h); g.strokeRect(cx + dx, cy - h, w, h);
    for (let k = 0; k < w; k += 20) { g.fillRect(cx + dx + k, cy - h - 14, 12, 14); } }
  g.fillStyle = D('#b8463e'); for (const [dx, w, h] of [[-150, 60, 170], [120, 60, 200]]) { g.beginPath(); g.moveTo(cx + dx - 8, cy - h - 14); g.lineTo(cx + dx + w / 2, cy - h - 90); g.lineTo(cx + dx + w + 8, cy - h - 14); g.closePath(); g.fill(); g.stroke(); }
  ridge(640, 70, '#7fa070', '#5f7f58', 4);                            // green middle hills
  for (let k = 0; k < 260; k++) {                                      // rows of round trees on the middle hills
    const x = R() * W, y = 640 - Math.sin(x / W * 6.28 * 1.3 + 4) * 70 - Math.sin(x / W * 6.28 * 3.1 + 8) * 28 + 20 + R() * 60;
    g.fillStyle = D(R() < .5 ? '#5f8a52' : '#6e9a5a'); g.strokeStyle = D('#46683f'); g.lineWidth = 3;
    g.beginPath(); g.arc(x, y, 7 + R() * 6, 0, 6.29); g.fill(); g.stroke();
  }
  ridge(760, 40, '#8cae6a', '#6a8c50', 9);                             // near meadow line
  return tx(c, [1, 1]);
}
function groundTex() {                    // grass with a packed-dirt road running to the gate; tufts, pebbles, wheel ruts
  const S = 2048, [c, g] = cv(S, S), R = rng(3);
  g.fillStyle = '#9cba62'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 2600; k++) { g.globalAlpha = .25; g.fillStyle = shade('#9cba62', .82 + R() * .36); g.beginPath(); g.ellipse(R() * S, R() * S, 10 + R() * 40, 6 + R() * 18, R() * 3, 0, 6.29); g.fill(); }
  g.globalAlpha = 1;
  // the road: wider toward the camera (texture v grows toward the camera), soft edge
  const road = y => S * .5 + Math.sin(y / S * 5) * 30, half = y => 20 + y / S * 32;
  for (let y = 0; y < S; y += 4) { g.fillStyle = shade('#d2b482', .95 + R() * .1); g.fillRect(road(y) - half(y), y, half(y) * 2, 5); }
  for (let k = 0; k < 900; k++) { const y = R() * S, x = road(y) + (R() - .5) * half(y) * 2; g.globalAlpha = .3; g.fillStyle = shade('#d2b482', .8 + R() * .3); g.beginPath(); g.ellipse(x, y, 6 + R() * 22, 3 + R() * 8, 0, 0, 6.29); g.fill(); }
  g.globalAlpha = .35; g.strokeStyle = shade('#d2b482', .74); g.lineWidth = 7;
  for (const o of [-.45, .45]) { g.beginPath(); for (let y = 0; y < S; y += 16) { const x = road(y) + o * half(y); y ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  g.globalAlpha = 1;
  for (let k = 0; k < 1400; k++) {                                     // grass tufts: three short strokes, darker and lighter
    const x = R() * S, y = R() * S; if (Math.abs(x - road(y)) < half(y) * .95) continue;
    g.strokeStyle = shade('#9cba62', R() < .5 ? .72 : 1.15); g.lineWidth = 3; g.lineCap = 'round';
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * 5, y); g.lineTo(x + i * 9, y - 14 - R() * 8); g.stroke(); }
  }
  g.globalAlpha = .55;                                                 // pebbles: small and pale (big grey ones read as holes)
  for (let k = 0; k < 260; k++) { g.fillStyle = shade('#b8b0a0', .9 + R() * .25); g.beginPath(); g.ellipse(R() * S, R() * S, 1.5 + R() * 2.5, 1 + R() * 1.5, 0, 0, 6.29); g.fill(); }
  g.globalAlpha = 1;
  return tx(c, [1, 1]);
}
export function plasterTex({ w = 4, h = 3, seed = 1, door = false } = {}) {   // half-timbered wall: cream plaster, dark oak frame, a window
  const P = 128, W = w * P, H = h * P, [c, g] = cv(W, H), R = rng(seed);
  g.fillStyle = '#f4e8cc'; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 300; k++) { g.globalAlpha = .18; g.fillStyle = shade('#e9dcc0', .86 + R() * .2); g.beginPath(); g.ellipse(R() * W, R() * H, 8 + R() * 30, 5 + R() * 14, R() * 3, 0, 6.29); g.fill(); }
  g.globalAlpha = 1; const oak = '#5a3e2c', bw = 16;
  const beam = (x0, y0, x1, y1) => { g.strokeStyle = oak; g.lineWidth = bw; g.lineCap = 'square'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = shade(oak, 1.35); g.lineWidth = 3; g.beginPath(); g.moveTo(x0 - 4, y0 - 4); g.lineTo(x1 - 4, y1 - 4); g.stroke(); };
  beam(0, bw / 2, W, bw / 2); beam(0, H - bw / 2, W, H - bw / 2); beam(0, H * .48, W, H * .48);
  for (let x = 0; x <= W; x += P) beam(Math.min(W - bw / 2, Math.max(bw / 2, x)), 0, Math.min(W - bw / 2, Math.max(bw / 2, x)), H);
  for (let i = 0; i < w; i++) if (R() < .6) { const x = i * P; R() < .5 ? beam(x, H * .48, x + P, H) : beam(x + P, H * .48, x, H); }
  const win = (x, y) => { g.fillStyle = '#3a4a5e'; g.fillRect(x, y, 70, 66); g.strokeStyle = oak; g.lineWidth = 10; g.strokeRect(x, y, 70, 66);
    g.lineWidth = 5; g.beginPath(); g.moveTo(x + 35, y); g.lineTo(x + 35, y + 66); g.moveTo(x, y + 33); g.lineTo(x + 70, y + 33); g.stroke();
    g.fillStyle = '#7a5a3a'; g.fillRect(x - 30, y - 4, 26, 74); g.fillRect(x + 74, y - 4, 26, 74); };
  win(W * .5 - 35 + (w % 2 ? 0 : P / 2), H * .14);
  if (door) { const x = P * .3; g.fillStyle = '#6b4a30'; g.beginPath(); g.moveTo(x, H); g.lineTo(x, H * .62); g.quadraticCurveTo(x + 45, H * .52, x + 90, H * .62); g.lineTo(x + 90, H); g.fill();
    g.strokeStyle = '#3e2a1e'; g.lineWidth = 4; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + k * 22, H * .58); g.lineTo(x + k * 22, H); g.stroke(); } }
  return tx(c);
}
export function thatchTex(base = '#b8925a') {    // straw roof: rows of short strokes, each row's lower edge darker
  const [c, g] = cv(512, 512), R = rng(11); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    for (let k = 0; k < 160; k++) { const x = R() * 512; g.strokeStyle = shade(base, .75 + R() * .5); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 6, y + 26 + R() * 10); g.stroke(); }
    g.fillStyle = shade(base, .62); g.globalAlpha = .6; g.fillRect(0, y + 28, 512, 5); g.globalAlpha = 1;
  }
  return tx(c, [2, 2]);
}
export function logTex() {                       // bark: long vertical strokes
  const [c, g] = cv(256, 512), R = rng(13), base = '#b08058'; g.fillStyle = base; g.fillRect(0, 0, 256, 512);
  for (let k = 0; k < 140; k++) { const x = R() * 256; g.strokeStyle = shade(base, .7 + R() * .55); g.lineWidth = 3 + R() * 3; g.beginPath(); g.moveTo(x, R() * 512); g.lineTo(x + (R() - .5) * 8, R() * 512); g.stroke(); }
  return tx(c, [2, 1]);
}

// ---------------------------------------------------------------- set pieces
export function house(scene, { x, z, w, d, h, ry = 0, roof = '#b8925a', seed = 1, door = true }) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const front = painted(plasterTex({ w: Math.round(w), h: 3, seed, door })), side = painted(plasterTex({ w: Math.round(d), h: 3, seed: seed + 7 }));
  add(g, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, flat('#e9dcc0'), flat('#e9dcc0'), front, front]), 0, h / 2, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(w + .3, .35, d + .3), painted(stoneTex({ base: '#a8a094', bw: 96, bh: 48, rep: [w / 2, .2] }))), 0, .17, 0);   // stone footing
  const sh = new THREE.Shape(); sh.moveTo(-d / 2 - .45, 0); sh.lineTo(0, h * .62); sh.lineTo(d / 2 + .45, 0); sh.closePath();
  const rg = new THREE.ExtrudeGeometry(sh, { depth: w + .6, bevelEnabled: false }); rg.translate(0, 0, -(w + .6) / 2); rg.rotateY(Math.PI / 2);
  add(g, new THREE.Mesh(rg, painted(thatchTex(roof))), 0, h, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(.5, 1.2, .5), painted(stoneTex({ base: '#9a8f86', bw: 64, bh: 40 }))), w * .3, h + h * .45, 0);   // chimney
  return g;
}
function palisade(scene, z, x0, x1, gap = [-1.6, 1.6]) {
  const g = new THREE.Group(); scene.add(g); const R = rng(21), bark = painted(logTex()), tip = flat('#c09068');
  for (let x = x0; x <= x1; x += .42) {
    if (x > gap[0] && x < gap[1]) continue;
    const h = 3 + R() * .35, r = .19 + R() * .03;
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), bark), x, h / 2, z + (R() - .5) * .08);
    add(g, new THREE.Mesh(new THREE.ConeGeometry(r, .45, 12), tip), x, h + .22, z);
  }
  add(g, new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, .16, .12), flat('#6a4a32')), (x0 + x1) / 2, 2.2, z + .25);    // the cross rail
  for (const s of [-1, 1]) {                                                                 // gate towers
    const tx0 = s * (gap[1] + .6);
    for (const [dx, dz] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) add(g, new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 4.6, 10), bark), tx0 + dx, 2.3, z + dz);
    add(g, new THREE.Mesh(new THREE.BoxGeometry(1.7, .18, 1.7), painted(woodTex({ base: '#8a6242', rep: [1, 1] }))), tx0, 3.6, z);
    add(g, new THREE.Mesh(new THREE.BoxGeometry(1.7, .7, .1), painted(woodTex({ base: '#8a6242', rep: [1, .4] }))), tx0, 3.95, z + .82);
    add(g, new THREE.Mesh(new THREE.ConeGeometry(1.3, 1, 4), painted(thatchTex('#a27a48'))), tx0, 5.1, z).rotation.y = Math.PI / 4;
  }
  const doorM = painted(woodTex({ base: '#7a5638', vertical: true, rep: [1, 1] }));            // the gate, open inward
  for (const s of [-1, 1]) { const d = add(g, new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.8, .12), doorM), s * 2.2, 1.4, z - .7); d.rotation.y = s * 1.1; }
  add(g, new THREE.Mesh(new THREE.BoxGeometry(4.8, .3, .3), flat('#5a3e2c')), 0, 3.05, z + .1);   // the lintel
  return g;
}
export function barrel(scene, x, z, r = .32) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const pts = []; for (let i = 0; i <= 10; i++) { const v = i / 10; pts.push(new THREE.Vector2(r * (.86 + .14 * Math.sin(v * Math.PI)), v * r * 2.6)); }
  add(g, new THREE.Mesh(new THREE.LatheGeometry(pts, 18), painted(woodTex({ base: '#9a6a40', vertical: true, plank: 32, rep: [2, 1] }))), 0, 0, 0);
  for (const v of [.18, .82]) add(g, new THREE.Mesh(new THREE.TorusGeometry(r * (.86 + .14 * Math.sin(v * Math.PI)) + .01, .025, 6, 24), flat('#4a4448')), 0, v * r * 2.6, 0).rotation.x = Math.PI / 2;
  add(g, new THREE.Mesh(new THREE.CircleGeometry(r * .86, 18), painted(woodTex({ base: '#a87a4a', plank: 40 }))), 0, r * 2.6, 0).rotation.x = -Math.PI / 2;
}
export function crate(scene, x, z, s = .6, ry = 0) {
  const m = painted(woodTex({ base: '#a77c4e', plank: 42 })), b = add(scene, new THREE.Mesh(new THREE.BoxGeometry(s, s, s), m), x, s / 2, z); b.rotation.y = ry; return b;
}
function well(scene, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const st = painted(stoneTex({ base: '#b3aa9c', bw: 80, bh: 44, rep: [3, .6] }));
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(.8, .85, .85, 24, 1, true), st), 0, .42, 0);
  add(g, new THREE.Mesh(new THREE.TorusGeometry(.8, .08, 8, 24), flat('#9a9286')), 0, .85, 0).rotation.x = Math.PI / 2;
  add(g, new THREE.Mesh(new THREE.CircleGeometry(.78, 24), flat('#2a3040')), 0, .5, 0).rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) add(g, new THREE.Mesh(new THREE.BoxGeometry(.12, 1.7, .12), flat('#6a4a32')), s * .75, 1.3, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1.6, 8), flat('#7a5a3a')), 0, 1.75, 0).rotation.z = Math.PI / 2;
  const sh = new THREE.Shape(); sh.moveTo(-.75, 0); sh.lineTo(0, .55); sh.lineTo(.75, 0); sh.closePath();
  const rg = new THREE.ExtrudeGeometry(sh, { depth: 1.9, bevelEnabled: false }); rg.translate(0, 0, -.95); rg.rotateY(Math.PI / 2);
  add(g, new THREE.Mesh(rg, painted(thatchTex('#a27a48'))), 0, 2.12, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(.12, .1, .2, 10), flat('#8a6a48')), .1, 1.25, 0);   // bucket
}
export function torch(scene, x, z) {
  add(scene, new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 2, 8), flat('#5a3e2c')), x, 1, z);
  add(scene, new THREE.Mesh(new THREE.CylinderGeometry(.11, .07, .22, 10), flat('#3e3438')), x, 2.05, z);
  const f = add(scene, new THREE.Mesh(new THREE.ConeGeometry(.09, .3, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(2.2, 1.3, .5) })), x, 2.3, z);
  f.userData.noShadow = true; glow(scene, V(x, 2.3, z), '#ffb060', .9, .6);
  return f;
}
export function tree(scene, x, z, s = 1) {
  add(scene, new THREE.Mesh(new THREE.CylinderGeometry(.14 * s, .22 * s, 2.2 * s, 10), painted(logTex())), x, 1.1 * s, z);
  const R = rng(Math.round(x * 13 + z * 7)), leaf = ['#5f8a4a', '#6e9a55', '#58804a'];
  for (let k = 0; k < 6; k++) add(scene, new THREE.Mesh(new THREE.IcosahedronGeometry((.7 + R() * .4) * s, 1), flat(leaf[k % 3], { flatShading: true })),
    x + (R() - .5) * 1.2 * s, (2.4 + R() * 1.1) * s, z + (R() - .5) * 1 * s);
}


export function buildKoy(scene) {
  const dyn = {};
  // `scene` may be a Group (a part with several sets): then the sky and fog are returned, not set
  const bg = skyTex(), fog = new THREE.Fog(new THREE.Color('#cfd6dc'), 40, 160);
  if (scene.isScene) { scene.background = bg; scene.fog = fog; }
  const hills = new THREE.Mesh(new THREE.PlaneGeometry(260, 65), new THREE.MeshBasicMaterial({ map: hillsTex(), transparent: true, fog: false }));
  hills.position.set(0, 14, -95); scene.add(hills);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), painted(groundTex())); ground.rotation.x = -Math.PI / 2; ground.position.z = -20; ground.receiveShadow = true; scene.add(ground);

  palisade(scene, -11, -22, 22);
  house(scene, { x: -8.4, z: -6.5, w: 4.2, d: 3.4, h: 2.8, ry: .45, seed: 2 });
  house(scene, { x: 9.2, z: -7.5, w: 4.6, d: 3.6, h: 3, ry: -.5, roof: '#c49a5e', seed: 5 });
  house(scene, { x: -4.2, z: -15.5, w: 4, d: 3, h: 2.6, seed: 9, door: false });
  house(scene, { x: 4.8, z: -16, w: 3.6, d: 3, h: 2.8, ry: .1, roof: '#a8844e', seed: 12, door: false });
  well(scene, 5.2, -3.4);
  barrel(scene, -4.6, -2.4); barrel(scene, -4.0, -2.9, .3); barrel(scene, -4.9, -3.1, .28);
  crate(scene, -5.4, -1.9, .62, .3); crate(scene, -5.35, -1.9 + .02, .45, .9).position.y = .62 + .225;
  crate(scene, 6.4, -1.4, .7, -.2);
  dyn.flames = [torch(scene, -2.1, -10.3), torch(scene, 2.1, -10.3)];
  tree(scene, -11, -8, 1.3); tree(scene, 11.5, -9.5, 1.4); tree(scene, -13, -3, 1.1);

  // light: the sun (warm key, real shadows) against a cool sky fill
  const sun = new THREE.DirectionalLight(new THREE.Color('#ffe6c0'), 3.6);
  sun.position.copy(SUN).multiplyScalar(-40); sun.target.position.set(0, 0, -4); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 120 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .04;
  const hemi = new THREE.HemisphereLight(new THREE.Color('#a8c4f0'), new THREE.Color('#9a8a68'), 1.9); scene.add(hemi);
  scene.traverse(o => { if (o.isMesh && o.material.isMeshLambertMaterial) { o.receiveShadow = true; if (!o.userData.noShadow && o !== ground) o.castShadow = true; } });

  // moods: 'day' (as built), 'dawn' (low warm sun, pale sky), 'night' (cool moon, torches carry the warmth)
  const skies = { day: bg, dawn: skyTex(['#6a7fb0', '#c9b6c8', '#f3c9a0', '#f6d2a8']), night: skyTex(['#0b1230', '#1b2a52', '#3a4470', '#4a4a6a'], true) };
  const MOODS = {
    day: { sun: ['#ffe6c0', 3.6], sky: ['#a8c4f0', '#9a8a68', 1.9], fog: '#cfd6dc', hills: 1, torch: .6 },
    dawn: { sun: ['#ffc490', 2.4], sky: ['#b8b0d8', '#8a7a68', 1.5], fog: '#d8c8c0', hills: .85, torch: .7 },
    night: { sun: ['#9fb4ff', .75], sky: ['#3a4a80', '#20202c', .75], fog: '#141c34', hills: .3, torch: 1.4 },
  };
  dyn.glows = []; scene.traverse(o => { if (o.isSprite) dyn.glows.push(o); });
  function mood(name) {
    const m = MOODS[name]; sun.color.set(m.sun[0]); sun.intensity = m.sun[1];
    hemi.color.set(m.sky[0]); hemi.groundColor.set(m.sky[1]); hemi.intensity = m.sky[2];
    fog.color.set(m.fog); hills.material.color.setScalar(m.hills);
    for (const s of dyn.glows) s.material.opacity = .6 * m.torch;
    return { bg: skies[name], fog };
  }
  return { dyn, bg, fog, sun, mood, frame(t) { const fl = 1 + Math.sin(t * 23) * .08 + Math.sin(t * 37) * .05; for (const f of dyn.flames) f.scale.set(1, fl, 1); } };
}
