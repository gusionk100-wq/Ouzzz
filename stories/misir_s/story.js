// misir_s — the vertical teaser Short for the long video "What If You Ruled Ancient Egypt?" (stories/misir).
// "What if you were Pharaoh… and your own wife wanted you dead?" Ramesses III, Tiye, Pentawer, the harem plot, the 2012
// CT scan; it ends on "Watch the full video on my channel" (no loop) with a FULL VIDEO arrow toward the related-video
// link. Reuses the long video's sets (palace, lab, embalming tent, hall of judgement, tomb) and cast. No hard cuts.
import * as THREE from 'three';
import { Toon, Arm3D, flap, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { groupWords, drawCaption } from '/engine/src/captions.js';
import { drawBadge, drawCta } from '/engine/src/engage.js';
import { V, crowdCard, PAL } from '/stories/misir/lib.js';
import { X, buildPalace, buildLab, buildEmbalm, buildJudge, buildTomb } from '/stories/misir/sets.js';

export const NAME = 'misir_s';
export const FPS = 30;
export let DUR = 37;
export const CUES = [];
const Q = new URLSearchParams(location.search), NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
let T = i => 0, TE = i => 0, groups, env = [];
const cast = {}, dyn = {};
let sets = {};

export const LOOK = {
  king:     { hat: 'nemes', cloth: '#f6f0e0', clothDark: '#d8ccb0', usekh: true, fbeard: true, height: 1.76, collar: false, sash: '#c8402a' },
  tiye:     { hat: 'bob', hatBack: true, hatColor: '#c8a040', cloth: '#7a3a6a', clothDark: '#4a2244', usekh: true, height: 1.66, body: 'robe', earrings: '#efc24a', collar: false },
  pentawer: { hat: 'bob', hatBack: true, hairColor: '#2a2236', cloth: '#efe6d0', clothDark: '#cfc2a4', sash: '#7a3a6a', height: 1.68, collar: false },
  plotter:  { hat: 'hood', hatBack: true, hatColor: '#2e2850', cloth: '#2e2850', clothDark: '#1e1a38', height: 1.74, body: 'robe', collar: false },
  magician: { hat: 'hood', hatBack: true, hatColor: '#4a2a5a', cloth: '#4a2a5a', clothDark: '#2e1a3a', height: 1.7, body: 'robe', collar: false },
  vizier:   { hat: 'bob', hatBack: true, cloth: '#e8dcc0', clothDark: '#c4b494', sash: '#2e56b0', height: 1.72, body: 'robe', collar: false },
  sci:      { hat: 'hair', hairColor: '#4a3a3a', cloth: '#f4f6fa', clothDark: '#c8d0dc', buttons: '#9aa8b8', height: 1.76 },
  sci2:     { hat: 'long', hatBack: true, hairColor: '#6a3a2a', cloth: '#f4f6fa', clothDark: '#c8d0dc', buttons: '#9aa8b8', height: 1.66 },
  embalmer: { hat: 'anubis', hatBack: true, cloth: '#e8dcc0', clothDark: '#c0b08c', height: 1.8, body: 'robe', collar: false },
};

const K = (t, set, p, l, fov = 50, o = {}) => ({ t, pos: [X[set] + p[0], p[1], p[2]], look: [X[set] + l[0], l[1], l[2]], fov, ...o });
const W_ = (t, set, p, l, fov = 50, o = {}) => K(t, set, p, l, fov, { move: 'whip', dur: .4, ...o });
const WHIP = [];
function cameraPath() {
  const k = [
    K(0, 'pal', [0, 1.9, -3.2], [0, 1.85, -5.8], 46, { creep: .1 }),
    K(T(5) - .1, 'pal', [0, 1.95, -4.1], [0, 1.88, -5.8], 44, { dur: T(5) - .2 }),
    W_(T(6) + .02, 'pal', [-3.75, 1.6, 2.1], [-4.1, 1.45, .2], 48),
    K(T(11), 'pal', [-3.85, 1.55, 1.4], [-4.1, 1.5, .2], 42, { dur: 1.2 }),
    W_(T(12) + .05, 'pal', [.9, 1.9, -3.1], [0, 1.78, -5.8], 50),
    W_(T(19) + .05, 'pal', [-3.1, 1.6, 2.6], [-3.75, 1.35, .3], 56),
    K(T(25), 'pal', [-3.3, 1.55, 1.9], [-3.4, 1.45, .45], 46, { dur: 1.0 }),
    K(T(28) + .1, 'pal', [-3.6, 1.9, 3.8], [-4.0, 1.15, -.6], 58, { dur: 1.0 }),
    W_(T(31) + .02, 'pal', [-5.0, 1.6, 6.1], [-5.95, 1.05, 4.0], 52),
    K(T(35), 'pal', [-5.75, 1.45, 5.3], [-5.8, .85, 4.2], 44, { dur: .9 }),
    W_(T(40) + .05, 'pal', [6.5, 2.1, .3], [6.3, .95, -3], 56),
    K(T(44), 'pal', [6.35, 1.6, -1.1], [6.1, .9, -3], 46, { dur: 1.0 }),
    W_(T(45) + .05, 'pal', [0, 2.0, .7], [0, 1.15, -4.0], 56),
    W_(T(53) + .05, 'lab', [-4.5, 2.2, 3.5], [-5, .85, 1.5], 50),
    K(T(60), 'lab', [-4.7, 1.9, 2.9], [-5, .85, 1.5], 46, { dur: 1.5 }),
    K(T(66), 'lab', [-4.75, 1.8, 2.7], [-5, .85, 1.5], 44, { dur: 1.5 }),
    W_(T(67) + .3, 'lab', [3.0, 2.0, 2.6], [0, 1.0, -3], 56),
    K(T(73), 'lab', [1.7, 1.6, .3], [-.3, .9, -3], 50, { dur: 1.2 }),
    W_(T(74) + .05, 'lab', [-2.2, 1.95, -3.5], [-2.2, 1.9, -5.55], 52),
    K(T(83), 'lab', [-2.2, 1.92, -4.1], [-2.2, 1.9, -5.55], 50, { dur: 1.0, creep: .05 }),
    W_(T(87) + .05, 'pal', [6.5, 2.0, .3], [6.3, .9, -3], 56),
    K(T(91), 'pal', [1.2, 1.6, 1.0], [-1.0, 1.4, 5.0], 52, { dur: 1.2 }),
    W_(T(94) - .15, 'jud', [-1.4, 1.6, 1.8], [-3.5, 1.3, -2.2], 58),
    W_(T(99) + .05, 'tmb', [-.85, 1.5, -1.9], [-1.6, 1.4, -3.6], 48),
    W_(T(101) + .05, 'pal', [0, 1.7, -.6], [0, 1.6, -6.7], 54),
    K(DUR, 'pal', [0, 1.8, -3.0], [0, 1.7, -6.7], 48, { dur: 3 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - .2);
  return new CamPath(k, { fps: FPS, creep: .14, drift: .05 });
}

function addCrowd(scene, set, w, h, spec, x, y, z, ry = 0) { const c = crowdCard(w, h, spec); c.position.set(X[set] + x, y, z); c.rotation.y = ry; scene.add(c); return c; }
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end; env = ctx.env || [];
  groups = groupWords(ws);
  DUR = Math.ceil((ws[ws.length - 1].end + 1.6) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#1a1e40');
  sets = { pal: buildPalace(scene), lab: buildLab(scene), emb: buildEmbalm(scene), jud: buildJudge(scene), tmb: buildTomb(scene) };
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  cast.king2 = new Toon(LOOK.king, scene);
  dyn.armE = new Arm3D(scene, cast.embalmer);
  dyn.plot = addCrowd(scene, 'pal', 2.4, 1.6, { n: 4, rows: 2, pose: 'plot', palette: ['#2e2850', '#3a2e5a', '#4a3a3a'], hats: ['hood'], seed: 57 }, -4.0, .8, -.85, 0);
  dyn.kneel = addCrowd(scene, 'pal', 3.4, 1.4, { n: 5, rows: 2, pose: 'sad', palette: ['#2e2850', '#3a2e5a', '#4a3a3a'], hats: ['hood', null], seed: 59 }, 0, .7, -3.3, 0);
  dyn.fill = new THREE.PointLight('#ffe0b0', 0, 9, 1); scene.add(dyn.fill);
  dyn.cam = cameraPath();
  dyn.cam.kick(T(44), .6); dyn.cam.kick(T(80), .5); dyn.cam.kick(T(95) + .3, .5);

  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['plot', -1], ['scale', 53], ['boy', 94]]) cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIP) cue(w - .05, 'whoosh');
  cue(0, 'drone', { dur: 6 }); cue(T(8), 'sting'); cue(T(16), 'boom', { g: .5 }); cue(T(22), 'ping'); cue(T(29), 'steps', { dur: 1.2 }); cue(T(31), 'shimmer');
  cue(T(35), 'drone', { dur: 3 }); cue(T(44), 'stab'); cue(T(44), 'boom', { g: .7 }); cue(T(48), 'lock'); cue(T(52), 'gong');
  cue(T(53), 'pen'); cue(T(61), 'rise', { dur: T(67) - T(61) }); cue(T(67) + .2, 'beep', { dur: 6 }); cue(T(80), 'sting'); cue(T(82), 'boom', { g: .8 });
  cue(T(87), 'drone', { dur: 5 }); cue(T(93), 'boom', { g: .5 }); cue(T(95), 'roar'); cue(T(99) + .1, 'shimmer'); cue(T(101) + .1, 'gong'); cue(T(104), 'rise', { dur: 1.2 });
}

const SETS = ['pal', 'lab', 'emb', 'jud', 'tmb'];
function setAt(x) { let best = 'pal', d = 1e9; for (const k of SETS) { const dd = Math.abs(x - X[k]); if (dd < d) { d = dd; best = k; } } return best; }
function lie(toon, x, y, z, cam, tint, scale = 1) { toon.place(x, y, z, cam, tint, scale); toon.mesh.rotation.y = 0; toon.mesh.rotation.z = Math.PI / 2; toon.caster.rotation.copy(toon.mesh.rotation); toon.shadow.visible = false; }
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = true; }
function lieW(toon, dx, y, lift = .004) { const s = toon.px * toon.mesh.scale.x, m = toon.mesh.position; return V(m.x - (1000 - y) * s, m.y + dx * s, m.z + lift); }

export function frame(t, ctx) {
  const { cam } = ctx;
  if (THUMB) t = T(9);
  const cp = dyn.cam.apply(cam, t);
  const set = setAt(cam.position.x);
  for (const k of SETS) { const P = sets[k]; const on = k === set; P.g.visible = on; for (const l of P.lights) l.visible = on; if (P.hook) P.hook.visible = false; if (P.candle) P.candle.visible = false; }
  for (const c of Object.values(cast)) c.hide();
  dyn.armE.hide(); dyn.plot.visible = dyn.kneel.visible = false; dyn.fill.intensity = 0;
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  const tint = [1, 1, 1];
  let look = { focus: 4, coc: 2.5, range: 1.2, sat: 1.1, lift: [.05, .05, .1], bloom: .95, vignette: .38, tint: [1, 1, 1] };
  const W0 = (x, y, z) => V(X[set] + x, y, z);
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); if (o.lie) lie(c, X[set] + x, y, z, cam, o.tint || tint, o.scale || 1); else stand(c, X[set] + x, y, z, cam, o.tint || tint, o.scale || 1, o.pitch || 0);
    c.draw({ mouth: 0, lit: o.lit ?? -1, shade: o.shade, ...p }); if (o.key) c.castFrom(o.key); return c; };

  if (set === 'pal') {
    const P = sets.pal;
    if (!P.wax.userData.basic) { P.wax.userData.basic = 1; P.wax.material = new THREE.MeshBasicMaterial({ map: P.wax.material.map, transparent: true, alphaTest: .05, side: THREE.DoubleSide, color: new THREE.Color(.9, .82, .7) }); }
    const day = t > T(45) - .3 && t < T(53) ? 1 : 0, gold = t > T(101) - .3 ? ramp(t, T(101), T(102)) : 0;
    const night = 1 - Math.max(day, gold);
    P.sunL.intensity = 2.4 * (1 - night) + 1.6 * gold; P.moon.intensity = 1.8 * night; P.hemi.intensity = .9 - .55 * night;
    P.hemi.color.set(night > .5 ? '#6a7ae0' : '#9ab0ff');
    for (const b of P.braz) { b.light.intensity = b.base * (1 + .12 * Math.sin(t * 17 + b.base)) * (night > .5 ? .95 : .7); b.flame.scale.set(1, 1 + .15 * Math.sin(t * 21 + b.base), 1); }
    P.candleL.intensity = (t > T(31) - .5 && t < T(40)) ? 2.6 * (1 + .1 * Math.sin(t * 23)) : 0;
    for (const f of P.candles) f.scale.y = 1 + .2 * Math.sin(t * 25 + f.position.x * 9);
    P.sun.material.color.setScalar(1 + 1.2 * gold);
    tint[0] = tint[1] = 1 - .25 * night; tint[2] = 1 - .1 * night;
    look.tint = night > .5 ? [.86, .9, 1.12] : gold > 0 ? [1.08, 1.0, .9] : [1.02, 1, .97];
    const key = P.sunL.intensity > P.moon.intensity ? P.sunL.position : P.moon.position;
    const O = { key, shade: night > .5 ? '#c8ccf0' : '#e6e1f4' };
    let focus = W0(0, 1.8, -5.8);
    if (t < T(19)) {                                        // the king on his throne at night; his wife in the dark
      put('king', 0, .6, -5.8, { expr: t < T(12) ? 'worried' : 'proud', blink: bl(9, T(12)), look: t < T(6) ? .35 : 0, sweat: t < T(12) ? .6 : 0 }, O);
      if (t > T(5)) { put('tiye', -4.1, 0, .2, { expr: 'smug', blink: bl(12), look: .7, lid: .45, armR: [150, -50], propR: 'knife' }, { ...O, shade: '#b8bce8', rim: { color: '#ff5040', a: .4 } }); }
      if (t > T(5) && t < T(12)) focus = W0(-4.1, 1.45, .2);
    } else if (t < T(31)) {                                // Tiye, her son, the plotters
      put('tiye', -4.1, 0, .2, { expr: 'smug', blink: bl(12), look: .6, lid: .3 }, { ...O, shade: '#b8bce8' });
      put('pentawer', -3.4, 0, .45, { expr: t > T(22) ? 'smug' : 'neutral', blink: bl(13, T(22)), look: t > T(22) ? -.9 : .4 }, { ...O, shade: '#b8bce8' });
      if (t > T(26) + .3) { dyn.plot.visible = true; dyn.plot.paint(Math.round(t * 2) % 2, 0, 'plot'); dyn.plot.material.opacity = ramp(t, T(28), T(29)); }
      focus = W0(-3.75, 1.4, .3);
    } else if (t < T(40)) {                                // the magicians and the wax king
      put('magician', -6.35, 0, 3.55, { expr: 'focused', blink: bl(15), look: .4, armL: [90, 20], armR: [90, 20], rim: { color: '#ffb070', a: .4 } }, { ...O, shade: '#b8a8d8' });
      focus = W0(-5.8, .9, 4.2);
    } else if (t < T(45) + .3) {                           // the strike
      put('king', 7.1, .7, -3.0, { expr: 'neutral', blink: 1 }, { ...O, lie: true });
      const k = ramp(t, T(42), T(44));
      put('plotter', 6.0 + .4 * k, 0, -4.1, { expr: 'angry', blink: bl(16), look: .8, armR: [150 + 20 * k, -60], propR: 'knife' }, { ...O, shade: '#a8acd8' });
      focus = W0(6.1, .9, -3);
      if (t > T(44) && t < T(45) + .3) look.tint = [.5, .45, .6];
    } else if (t < T(53) + .3) {                           // the trial: the plotters kneel, the judges read
      dyn.kneel.visible = true; dyn.kneel.paint(1, 0, 'sad');
      put('vizier', .55, .3, -5.2, { expr: 'angry', blink: bl(11), look: -.5, armR: [100, 30], propR: 'paper' }, O);
      put('pentawer', -1.4, 0, -3.0, { expr: 'worried', blink: bl(13), look: .4, sweat: 1 }, O);
      focus = W0(0, 1.1, -3.6);
    } else if (t < T(94) + .3) {                           // after the scan: the empty bed, the family in the door
      if (t > T(89)) { put('tiye', -1.4, 0, 5.2, { expr: 'smug', blink: bl(12), look: -.3 }, { ...O, shade: '#9a9cd0', tint: [.55, .55, .75] }); put('pentawer', -.6, 0, 5.4, { expr: 'smug', blink: bl(13), look: -.4 }, { ...O, shade: '#9a9cd0', tint: [.55, .55, .75] }); }
      focus = t > T(89) ? W0(-1, 1.4, 5.2) : W0(6.1, .85, -3);
    } else {
      focus = W0(0, 1.6, -6.7); look.bloom = 1.25;
    }
    look = { ...look, focus: cam.position.distanceTo(focus), coc: 2.4, range: 1.0 };
  }

  if (set === 'lab') {
    const P = sets.lab;
    P.table.position.x = -1.8 + 1.9 * ramp(t, T(67) + .5, T(72));
    P.scan.paint(Math.round(lin(t, T(80), T(82)) * 20) + 100 * Math.round(lin(t, T(83), T(85)) * 10), lin(t, T(80), T(82)), ramp(t, T(83), T(85)));
    const desk = t < T(67) + .3;
    if (desk) { dyn.fill.position.set(X.lab - 4.6, 2.3, 2.6); dyn.fill.intensity = 3.5; dyn.fill.color.set('#ffd8a0'); }
    P.lampL.intensity = desk ? 4.5 : 1.2; P.key.intensity = desk ? 1.0 : 3.0; P.hemi.intensity = desk ? .45 : 1.0;
    const O = { key: P.key.position, shade: '#dfe4f6' };
    if (!desk) { put('sci', -.6, 0, -1.6, { expr: t > T(80) ? 'surprised' : 'focused', blink: bl(18, T(80)), look: .5, armR: [80, 20] }, O); put('sci2', -3.2, 0, -4.4, { expr: t > T(80) ? 'surprised' : 'focused', blink: bl(19, T(80)), look: .4 }, O); }
    look.tint = [.96, 1.0, 1.08];
    look = { ...look, focus: cam.position.distanceTo(desk ? V(X.lab - 5, .85, 1.5) : t < T(74) ? V(X.lab, 1, -3) : V(X.lab - 2.2, 1.9, -5.55)), coc: 2.4, range: .8 };
  }

  if (set === 'emb') {
    const P = sets.emb;
    for (const b of P.braz) { b.light.intensity = b.base * (1 + .14 * Math.sin(t * 17 + b.base)); b.flame.scale.set(1, 1 + .18 * Math.sin(t * 23 + b.base), 1); }
    P.mummy.visible = false; P.heart.visible = false; P.salt.scale.set(1.05, .01, .36);
    const O = { key: P.braz[0].light.getWorldPosition(new THREE.Vector3()), shade: '#d8c8e8', rim: { color: '#ffb070', a: .3 } };
    put('king2', .95, .66, -1.6, { expr: 'neutral', blink: 1 }, { ...O, lie: true });
    put('embalmer', .9, 0, -2.6, { look: -1, blink: 0, noArmR: true, armL: [40, 30] }, O);
    const nose = lieW(cast.king2, 0, 160, .05), tip = nose.clone().add(V(-.06, .05, .02));
    P.hook.visible = true; P.hook.position.copy(tip.clone().add(V(0, .5, 0))); P.hook.rotation.set(0, 0, -.5); dyn.armE.set(1, tip.clone().add(V(.06, .5, 0)), { tint });
    look.tint = [1.06, .96, .98]; look = { ...look, focus: cam.position.distanceTo(V(X.emb, .9, -1.6)), coc: 2.4, range: .8 };
  }

  if (set === 'jud') {
    const P = sets.jud;
    for (const b of P.braz) { b.light.intensity = b.base * (1 + .12 * Math.sin(t * 17 + b.base)); b.flame.scale.set(1, 1 + .15 * Math.sin(t * 21 + b.base), 1); }
    P.beam.rotation.z = -.26; for (const pg of P.pans) pg.rotation.z = .26;
    P.heart.lookAt(cam.position); P.feather.lookAt(cam.position);
    const lunge = ramp(t, T(95), T(95) + .5);
    P.ammit.visible = true; P.ammit.position.set(-3.6 + 1.6 * lunge, 1.1, -2.2); P.ammit.paint(Math.round(lunge * 10), Math.max(0, Math.sin(lin(t, T(95), T(99)) * Math.PI * 3))); P.ammit.lookAt(cam.position);
    dyn.fill.position.set(X.jud - 1.2, 2.4, -.6); dyn.fill.intensity = 4; dyn.fill.color.set('#c8d0ff');
    look.tint = [.96, .94, 1.1]; look = { ...look, focus: cam.position.distanceTo(V(X.jud - 2.4, 1.3, -2.2)), coc: 2.2, range: 1.2 };
  }

  if (set === 'tmb') {
    const P = sets.tmb;
    P.candleL.position.set(X.tmb - .6, 1.5, -2.6); P.candleL.intensity = 2.8; P.inner.intensity = 2.6;
    look.tint = [1.06, .98, .92]; look.bloom = 1.3;
    look = { ...look, focus: cam.position.distanceTo(V(X.tmb - 1.6, 1.4, -3.6)), coc: 2.2, range: 1 };
  }

  look.blur = cp.moving > .15 ? 16 : 0;
  look.flash = (t >= T(44) && t < T(44) + 2 / FPS ? .5 : 0) + (t >= T(82) && t < T(82) + 2 / FPS ? .3 : 0);
  look.captions = false;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
  const stamp = (text, a0, a1, { y = .22, size = 80, col = '#ffd23a', x = .5 } = {}) => {
    if (t < a0 || t > a1) return; const a = Math.min(1, (t - a0) * 6, (a1 - t) * 5), sc = 1 + .2 * Math.max(0, 1 - (t - a0) * 6);
    g.save(); g.globalAlpha = a; g.translate(Wd * x, H * y); g.scale(sc, sc); g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#1a1020'; g.lineJoin = 'round'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore();
  };
  drawBadge(g, Wd, H, 'WHAT IF · EGYPT');
  stamp('RAMESSES III', T(16) - .1, T(19), { size: 84 });
  stamp('TIYE', T(19), T(26), { x: .3, y: .25, size: 70, col: '#e8a0e0' }); stamp('PENTAWER', T(22), T(26), { x: .68, y: .25, size: 64, col: '#e8a0e0' });
  stamp('TRIAL', T(48), T(53), { size: 96, col: '#ff5060' });
  stamp('?', T(57), T(61), { y: .3, size: 260, col: '#ffffff' });
  if (t > T(61) - .1 && t < T(70)) {                      // the years counter: 1155 BC -> AD 2012
    const k = ramp(t, T(61), T(69)), yr = Math.round(-1155 + k * (2012 + 1155));
    stamp(yr < 0 ? `${-yr} BC` : yr === 0 ? '1 AD' : `${yr} AD`, T(61) - .1, T(70), { y: .24, size: 110, col: k > .99 ? '#ffd23a' : '#ffffff' });
  }
  drawCta(g, t, T(87), Wd, H, 'Full story on my channel', { y: .2 });
  if (t > T(101)) {                                       // the end card: FULL VIDEO + an arrow toward the related-video link
    const k = Math.min(1, (t - T(101)) / .35), pop = k < 1 ? 1 + .25 * Math.sin(k * Math.PI) : 1 + .04 * Math.sin((t - T(101)) * 6);
    const bw = 760 * s * pop, bh = 150 * s * pop, x = Wd / 2 - bw / 2, y = H * .42 - bh / 2;
    g.save(); g.globalAlpha = Math.min(1, k * 1.5); g.fillStyle = '#e8283a'; g.beginPath(); g.roundRect(x, y, bw, bh, 28 * s); g.fill(); g.strokeStyle = '#2a1a2c'; g.lineWidth = 8 * s; g.stroke();
    g.fillStyle = '#fff'; g.font = `900 ${78 * s * pop}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FULL VIDEO', Wd / 2, y + bh / 2 + 3 * s);
    const ay = H * .55 + 22 * s * Math.sin((t - T(101)) * 7);
    g.fillStyle = '#ffd23a'; g.strokeStyle = '#2a1a2c'; g.lineWidth = 8 * s; g.beginPath();
    g.moveTo(Wd / 2 - 46 * s, ay); g.lineTo(Wd / 2 + 46 * s, ay); g.lineTo(Wd / 2 + 46 * s, ay + 90 * s); g.lineTo(Wd / 2 + 100 * s, ay + 90 * s); g.lineTo(Wd / 2, ay + 190 * s); g.lineTo(Wd / 2 - 100 * s, ay + 90 * s); g.lineTo(Wd / 2 - 46 * s, ay + 90 * s); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  drawCaption(g, groups, t, Wd, H, { y: .7 });
  void flap; void env; void PAL; void TE;
}
