// isinla2 (remake of isinla with a new opening and a "stop for a week" beat) — What If #8, Part 1, a vertical Short (~48 s).
// Opens mid-teleport on the beach (the strongest moving image first), then the class, the bedroom, the week, his room.
// Four small sets side by side: CLASS (x 0), BEACH (x 100, sunset sea), BEDROOM (x 200, night, a TV, a world map with pins, a red
// LED clock) and the BOY'S ROOM (x 300, the blue "LAST NIGHT" flashback). Only the set the camera is in is visible, with its lights.
// The teleport: the card squashes to a line and stretches up, a cyan flash, a spiral of specks (Smoke) around the spot.
// No hard cuts: glides and whips. Words by index: T(i) = start of word i in voice/words.json.
import * as THREE from 'three';
import { Toon, blinkAt } from '/engine/src/toon.js';
import { CamPath, smoother } from '/engine/src/camera.js';
import { Smoke, glow } from '/engine/src/fx.js';
import { drawBadge, drawCta, drawPoll, drawPart2 } from '/engine/src/engage.js';
import { V, HDR, cv, tx, flat, painted, box, cyl, plane, shadows, keySpot, pointKey, card, skyDome } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng, shade, woodTex } from '/engine/src/paint.js';

export const NAME = 'isinla2';
export const FPS = 30;
export const SIZE = [1080, 1920];
export const CAPTION = { y: .72 };
export let DUR = 44;
export const CUES = [];
const Q = new URLSearchParams(location.search);
const NOCAP = Q.has('nocap'), THUMB = Q.has('thumb');
const S = smoother;
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ramp = (t, a, b) => S(lin(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
let T = i => 0, TE = i => 0;
const cast = {}, dyn = {}, SETS = {};

const YOU = { hat: 'hair', hairColor: '#1a1a1a', cloth: '#e0603a', clothDark: '#a8401f', pocket: true, collar: false, boots: '#f2f2f2', height: 1.5 };
export const LOOK = {
  you: YOU, youC: { ...YOU, height: 1.66 },
  boy: { hat: 'hair', hairColor: '#3a2418', cloth: '#3ab0a0', clothDark: '#24786c', body: 'sit', height: 1.2 },
  k1: { hat: 'long', hatBack: true, hairColor: '#1a1a1a', cloth: '#5a9ad8', clothDark: '#3a6aa0', height: 1.64 },
  k2: { hat: 'hair', hairColor: '#4a3020', cloth: '#d85a5a', clothDark: '#a03a3a', glasses: true, height: 1.68 },
  k3: { hat: 'hair', hairColor: '#e8d080', cloth: '#9a6ac8', clothDark: '#6a4a90', height: 1.68 },
  k4: { hat: 'long', hatBack: true, hairColor: '#8a4a2a', cloth: '#e8a040', clothDark: '#b07020', height: 1.64 },
  teacher: { hat: 'hair', hairColor: '#8a8a8a', cloth: '#6a6a9a', clothDark: '#4a4a70', glasses: true, height: 1.78 },
};
const CX = 0, BX = 100, RX = 200, KX = 300;
const YC = [0, .25], KIDS = [['k1', -.85, .25], ['k2', .85, .25], ['k3', -.42, 1.45], ['k4', .48, 1.45]], TEA = [-1.25, -1.95];
const YB = [BX, 0], YR = [RX + .3, .6], YR2 = [RX + .55, -.5], YK = [KX + .35, .15], BOY = [KX - 1.05, -.75];
const TV = [RX + 1.1, 1.22, -1.74], MAP = [RX - .5, 1.75, -2.07], LED = [RX - .65, .56, -1.62], CLOCK = [-1.6, 2.3, -2.57];

// ---------------------------------------------------------------- camera
const K = (t, p, l, fov = 46, o = {}) => ({ t, pos: p, look: l, fov, ...o });
const W_ = (t, p, l, fov = 46, o = {}) => K(t, p, l, fov, { move: 'whip', dur: .45, ...o });
const WHIP = [];
const youFace = (dx = .25, d = 2.2, y = 1.2, fov = 42) => { const [x, z] = YR; return [[x + dx, y, z - d], [x, 1.08, z]]; };
const CAL = [RX - 1.6, 1.72, -2.06];
function cameraPath() {
  const tvC = (z = .05) => [[TV[0] - .05, 1.26, z], [TV[0], TV[1], TV[2]]];
  const clsFace = [[.15, 1.15, -1.75], [0, .95, .25]], clsWide = [[1.4, 1.9, -2.35], [-.1, .7, .8]], bchFace = [[BX + .15, 1.22, 2.1], [BX, 1.05, 0]];
  const k = [
    // hook: the camera already sweeping round the beach, the swirl, you burst in
    K(0, [BX - 1.5, .95, 1.75], [BX, 1.05, 0], 50, { creep: .1 }),
    K(1.8, [BX + 1.25, 1.35, 1.95], [BX, 1.15, 0], 46, { dur: 1.8 }),
    // the price: the TV, eight faces
    W_(T(6) + .3, ...tvC(), 50),
    // the class: wide from the board, then in on your face, eyes closed
    W_(T(12), ...clsWide, 64),
    K(T(17), ...clsFace, 44, { dur: 1.1 }),
    // the beach: you open your eyes, then the whole sunset
    W_(T(18) + .25, ...bchFace, 44),
    K(T(27), [BX + 1.0, 1.7, 3.7], [BX, 1.3, -3], 54, { dur: 1.05 }),
    // the bag, still on your desk, the empty chair
    W_(T(31), [.6, 1.4, -1.5], [.05, .75, .05], 48),
    // back on the beach, eyes closed again
    W_(T(38), ...bchFace, 44),
    // back in your chair
    W_(T(41), ...clsFace, 44),
    // the clock: three seconds
    W_(T(46), [CLOCK[0] + .1, CLOCK[1] - .15, -1.25], [CLOCK[0], CLOCK[1] - .05, CLOCK[2]], 44),
    // nobody saw: the class from the board, every head on the work
    W_(T(50), ...clsWide, 62),
    // every night: the bedroom, you blink in and out
    W_(T(52), [RX + 1.25, 1.7, 1.85], [RX + .3, .95, -.1], 54),
    // further every time: the map fills with pins
    W_(T(57), [MAP[0] + .05, MAP[1] - .02, -1.0], [MAP[0], MAP[1], MAP[2]], 42),
    // the news
    W_(T(60), ...tvC(), 50),
    // right when you jump: 11:47
    W_(T(73), [LED[0] + .12, .78, -1.2], [LED[0], LED[1], LED[2]], 36),
    // a coincidence? your face
    W_(T(77), ...youFace(.3, 2.0, 1.2), 42),
    // you stop for a week: the calendar
    W_(T(83), [CAL[0], CAL[1] - .02, -.85], [CAL[0], CAL[1], CAL[2]], 46),
    // nobody disappears: the TV, green
    W_(T(89), ...tvC(), 50),
    // the night you jump again
    W_(T(95), ...youFace(-.5, 2.1, 1.3), 52),
    // someone does
    W_(T(100), ...tvC(), 50),
    // tonight: over your shoulder at the TV
    W_(T(102), [RX + .15, 1.95, 1.6], [TV[0] - .1, 1.12, TV[2]], 50),
    // a boy, your age (TV), his room (TV)
    W_(T(109), [TV[0], 1.24, -.3], [TV[0], TV[1], TV[2]], 46),
    // you know that room
    W_(T(118), ...youFace(.3, 2.0, 1.2), 42),
    // the blue walls, the map above the bed
    W_(T(122), [KX + 1.0, 1.5, 2.7], [KX - .2, .85, -.35], 58),
    K(T(129), [KX - 1.95, 1.65, .2], [KX - 1.55, 1.5, -2.08], 50, { dur: 1.0 }),
    // last night: you land in it
    W_(T(130) + .05, [KX + .9, 1.45, 2.5], [KX - .3, .9, -.3], 56),
    // and he saw you
    W_(T(137), [KX + .6, 1.35, .9], [KX - 1.05, 1.22, -.75], 44, { creep: .14 }),
    // the choice
    W_(T(141), [YR[0] - .4, 1.3, YR[1] - 2.3], [YR[0], 1.34, YR[1]], 52),
    K(T(150), [YR[0] - .25, 1.28, YR[1] - 2.1], [YR[0], 1.32, YR[1]], 48, { dur: 1.6 }),
    W_(T(158), [RX + 1.0, 2.0, 2.0], [RX + .28, 1.15, .3], 54, { creep: .05 }),
  ];
  for (const key of k) if (key.move === 'whip') WHIP.push(key.t - (key.dur || .45) / 2);
  return new CamPath(k, { fps: FPS, creep: .1, drift: .04 });
}

// ---------------------------------------------------------------- textures, screens
const emis = (r, g, b) => new THREE.MeshBasicMaterial({ color: HDR(r, g, b) });
function screenCard(w, h, pw, draw, { gain = 1.1, layer = 0 } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.layers.set(layer); mesh.userData.noShadow = true;
  let key = null;
  mesh.paint = (k, ...a) => { if (k === key) return; key = k; draw(g, c.width, c.height, ...a); t.needsUpdate = true; };
  return mesh;
}
function stripeTex(a, b, rep = [1, 1]) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 26, 256); return tx(c, rep); }
const room = (g, cx, w, d, h, wallM, floorM, ceilM) => {
  plane(w, d, floorM, cx, 0, 0, g, { rx: -Math.PI / 2 });
  plane(w, h, wallM(w, h), cx, h / 2, -d / 2, g);
  plane(d, h, wallM(d, h), cx - w / 2, h / 2, 0, g, { ry: Math.PI / 2 });
  plane(d, h, wallM(d, h), cx + w / 2, h / 2, 0, g, { ry: -Math.PI / 2 });
  plane(w, d, ceilM, cx, h, 0, g, { rx: Math.PI / 2 });
  plane(w, h, wallM(w, h), cx, h / 2, d / 2, g, { ry: Math.PI });   // the front wall (seen from behind it is culled)
};
function nightView() {
  const [c, g] = cv(256, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, D('#0a1030')); gr.addColorStop(1, D('#24306a'));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const R = rng(3); g.fillStyle = '#fff'; for (let k = 0; k < 40; k++) g.fillRect(R() * 256, R() * 170, 2, 2);
  g.fillStyle = D('#eef0ff'); g.beginPath(); g.arc(180, 60, 20, 0, 6.29); g.fill();
  g.fillStyle = D('#141a3a'); for (let x = 0; x < 256; x += 36) { const h = 60 + (x * 7) % 50; g.fillRect(x, 256 - h, 30, h); }
  g.fillStyle = D('#ffd070'); for (let k = 0; k < 18; k++) g.fillRect((R() * 7 | 0) * 36 + 6 + (R() * 3 | 0) * 8, 256 - 20 - R() * 40, 5, 6);
  return tx(c);
}
function windowOn(g, x, y, z, ry, w, h, tex) {
  const v = plane(w, h, new THREE.MeshBasicMaterial({ map: tex }), x, y, z, g, { ry }); v.userData.noShadow = true;
  const fr = flat('#f4f0e8'), s = Math.sin(ry), c = Math.cos(ry), off = .02;
  const bar = (bw, bh, dx, dy) => { const b = box(bw, bh, .05, fr, x + c * dx + s * off, y + dy, z - s * dx + c * off, g); b.rotation.y = ry; };
  bar(w + .1, .06, 0, h / 2); bar(w + .1, .06, 0, -h / 2); bar(.06, h, -w / 2, 0); bar(.06, h, w / 2, 0); bar(.04, h, 0, 0);
  return v;
}
// a little egg-head face for the TV (the missing people)
function eggFace(g, x, y, r, { skin = '#f2c8a8', hair = '#3a2a22', cloth = '#5a9ad8', long = false, grey = 0 } = {}) {
  const col = c => grey ? shade(c, .9) : c;
  g.fillStyle = D(col(cloth)); g.beginPath(); g.ellipse(x, y + r * 1.55, r * 1.05, r * .7, 0, Math.PI, 0); g.fill(); g.fillRect(x - r * 1.05, y + r * 1.55, r * 2.1, r * .6);
  if (long) { g.fillStyle = D(col(hair)); g.beginPath(); g.ellipse(x, y + r * .25, r * 1.08, r * 1.25, 0, 0, 6.29); g.fill(); }
  g.fillStyle = D(col(skin)); g.beginPath(); g.ellipse(x, y, r * .86, r * 1.0, 0, 0, 6.29); g.fill();
  g.fillStyle = D(col(hair)); g.beginPath(); g.ellipse(x, y - r * .62, r * .9, r * .5, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(x - r * .2, y - r * .62, r * .7, r * .3, .3, 0, Math.PI); g.fill();
  g.fillStyle = '#2a1a2c'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * r * .3, y + r * .05, r * .09, r * .13, 0, 0, 6.29); g.fill(); }
  g.strokeStyle = '#2a1a2c'; g.lineWidth = r * .07; g.beginPath(); g.moveTo(x - r * .18, y + r * .48); g.lineTo(x + r * .18, y + r * .48); g.stroke();
}
// his room as a photo (the same room as the flashback set: green stripes, the bed on the left, a poster, a window)
function drawBoyRoom(g, x, y, w, h) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = D('#5a7ad8'); g.fillRect(x, y, w, h); g.fillStyle = D('#4a6ac8'); for (let k = 0; k < w; k += w / 9) g.fillRect(x + k, y, w / 22, h * .78);
  g.fillStyle = D('#a87a50'); g.fillRect(x, y + h * .78, w, h * .22);
  g.fillStyle = D('#24306a'); g.fillRect(x + w * .62, y + h * .14, w * .22, h * .3); g.strokeStyle = '#f4f0e8'; g.lineWidth = w * .012; g.strokeRect(x + w * .62, y + h * .14, w * .22, h * .3);
  g.save(); g.translate(x + w * .05, y + h * .14); drawMap(g, w * .38, h * .3, 12); g.restore();
  g.fillStyle = D('#6a4a3a'); g.fillRect(x + w * .02, y + h * .55, w * .45, h * .3); g.fillStyle = D('#f0ecf4'); g.fillRect(x + w * .03, y + h * .52, w * .43, h * .08);
  g.fillStyle = D('#3a6ad8'); g.beginPath(); g.moveTo(x + w * .12, y + h * .6); g.lineTo(x + w * .47, y + h * .57); g.lineTo(x + w * .47, y + h * .72); g.lineTo(x + w * .1, y + h * .74); g.fill();
  g.restore();
}
function drawTV(g, w, h, mode, blink) {
  g.fillStyle = D('#0c1430'); g.fillRect(0, 0, w, h);
  const F = '"Arial Black", "DejaVu Sans", sans-serif';
  const bar = (text, sub) => {
    g.fillStyle = D('#d82a2a'); g.fillRect(0, h * .74, w, h * .12); g.fillStyle = '#fff'; g.font = `900 ${h * .075}px ${F}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(text, w * .03, h * .8);
    g.fillStyle = D('#f4f0e8'); g.fillRect(0, h * .86, w, h * .1); g.fillStyle = D('#1a1a2a'); g.font = `700 ${h * .05}px ${F}`; g.fillText(sub, w * .03, h * .91);
  };
  const live = () => { if (!blink) return; g.fillStyle = D('#e82a2a'); g.beginPath(); g.arc(w * .055, h * .08, h * .025, 0, 6.29); g.fill(); g.fillStyle = '#fff'; g.font = `900 ${h * .05}px ${F}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('LIVE', w * .085, h * .083); };
  if (mode === 'news' || mode === 'news2') {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, D('#1a3a8a')); gr.addColorStop(1, D('#0a1a4a')); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = D('#3a6ad8', .5); g.lineWidth = 2; for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(w * .78, h * .35, h * (.1 + k * .06), 0, 6.29); g.stroke(); }
    g.fillStyle = D('#f4f0e8'); g.fillRect(w * .58, h * .16, w * .34, h * .4); eggFace(g, w * .75, h * .3, h * .085, mode === 'news2' ? { hair: '#3a2418', cloth: '#3ab0a0' } : { hair: '#2a2a2a', cloth: '#9a5ac8', long: true });
    g.fillStyle = D('#e82a2a'); g.fillRect(w * .58, h * .5, w * .34, h * .07); g.fillStyle = '#fff'; g.font = `900 ${h * .05}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MISSING', w * .75, h * .535);
    eggFace(g, w * .25, h * .44, h * .15, { hair: '#5a3a2a', cloth: '#2a3a5a' });
    g.fillStyle = D('#3a2a5a'); g.fillRect(0, h * .66, w * .55, h * .08);
    bar(mode === 'news2' ? 'NEW: ANOTHER ONE TONIGHT' : 'ANOTHER PERSON VANISHES', mode === 'news2' ? 'LAST SEEN 11:47 PM' : 'NO DOORS OPENED. NO WINDOWS. GONE.'); live();
  } else if (mode === 'faces') {
    g.fillStyle = D('#101a3a'); g.fillRect(0, 0, w, h);
    const P = [['#2a2a2a', '#9a5ac8', 1], ['#c8a060', '#d87a4a', 1], ['#1a1a1a', '#3a4a6a', 0], ['#8a8a8a', '#6a8a6a', 0], ['#5a3a2a', '#d85a5a', 1], ['#e8d080', '#3ab0b0', 0], ['#3a2a22', '#e8a040', 0], ['#6a3a2a', '#5a9ad8', 1]];
    P.forEach(([hair, cloth, long], i) => { const cx = w * (.13 + (i % 4) * .245), cy = h * (.2 + Math.floor(i / 4) * .3);
      g.fillStyle = D('#f4f0e8'); g.fillRect(cx - w * .1, cy - h * .12, w * .2, h * .27); eggFace(g, cx, cy, h * .06, { hair, cloth, long });
      g.fillStyle = D('#d82a2a'); g.fillRect(cx - w * .1, cy + h * .11, w * .2, h * .04); });
    bar('8 NIGHTS. 8 PEOPLE.', 'ALL GONE AT 11:47 PM'); live();
  } else if (mode === 'boy') {
    g.fillStyle = D('#f4f0e8'); g.fillRect(0, 0, w, h);
    g.fillStyle = D('#d82a2a'); g.fillRect(0, 0, w, h * .2); g.fillStyle = '#fff'; g.font = `900 ${h * .15}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MISSING', w / 2, h * .11);
    g.fillStyle = D('#8ac0e8'); g.fillRect(w * .3, h * .25, w * .4, h * .5); eggFace(g, w / 2, h * .46, h * .14, { hair: '#3a2418', cloth: '#3ab0a0' });
    g.fillStyle = D('#1a1a2a'); g.font = `900 ${h * .07}px ${F}`; g.fillText('LEO, 16', w / 2, h * .82); g.font = `700 ${h * .05}px ${F}`; g.fillText('LAST SEEN 11:47 PM', w / 2, h * .91);
    if (blink) { g.strokeStyle = D('#d82a2a'); g.lineWidth = h * .02; g.strokeRect(h * .01, h * .01, w - h * .02, h - h * .02); }
  } else if (mode === 'room') {
    g.fillStyle = D('#101a3a'); g.fillRect(0, 0, w, h); drawBoyRoom(g, w * .05, h * .06, w * .9, h * .64);
    g.strokeStyle = '#fff'; g.lineWidth = h * .012; g.strokeRect(w * .05, h * .06, w * .9, h * .64);
    bar('LAST SEEN: HIS BEDROOM', 'THE DOOR WAS LOCKED FROM INSIDE'); live();
  } else if (mode === 'quiet') {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, D('#1a3a8a')); gr.addColorStop(1, D('#0a1a4a')); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = D('#2aa86a'); g.fillRect(w * .1, h * .16, w * .8, h * .42); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${h * .12}px ${F}`; g.fillText('NO ONE MISSING', w / 2, h * .3); g.font = `900 ${h * .08}px ${F}`; g.fillText(blink ? 'DAY 7' : 'DAY 7 ', w / 2, h * .45);
    bar('A QUIET WEEK', 'POLICE: "THE DISAPPEARANCES HAVE STOPPED"');
  } else { g.fillStyle = D('#06080e'); g.fillRect(0, 0, w, h); }
}
// the world map: continents as blobs, home, pins further every time
const PINS = [[.52, .36], [.47, .3], [.58, .42], [.4, .26], [.62, .3], [.56, .55], [.34, .44], [.7, .38], [.28, .3], [.66, .62], [.78, .3], [.22, .5], [.5, .68],
  [.84, .45], [.18, .32], [.3, .66], [.86, .66], [.14, .44], [.74, .74], [.9, .3], [.24, .78], [.1, .6], [.92, .78], [.06, .3]];
const HOME = [.5, .4];
function drawMap(g, w, h, n) {
  g.fillStyle = D('#e8dcb8'); g.fillRect(0, 0, w, h); g.fillStyle = D('#9ac8e0'); g.fillRect(w * .03, h * .05, w * .94, h * .9);
  g.fillStyle = D('#8ab870'); const R = rng(11);
  for (const [x, y, rx, ry] of [[.22, .3, .13, .14], [.28, .66, .07, .17], [.5, .28, .07, .09], [.53, .58, .08, .18], [.72, .32, .17, .13], [.83, .72, .07, .06]])
    for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(w * (x + (R() - .5) * rx), h * (y + (R() - .5) * ry), w * rx * (.4 + R() * .4), h * ry * (.4 + R() * .4), R() * 3, 0, 6.29); g.fill(); }
  g.strokeStyle = D('#d82a2a'); g.lineWidth = w * .004; g.setLineDash([w * .01, w * .008]);
  for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(w * HOME[0], h * HOME[1]); g.lineTo(w * PINS[i][0], h * PINS[i][1]); g.stroke(); }
  g.setLineDash([]);
  for (let i = 0; i < n; i++) { const [x, y] = PINS[i]; g.fillStyle = D('#d82a2a'); g.beginPath(); g.arc(w * x, h * y, w * .011, 0, 6.29); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w * x - w * .003, h * y - w * .003, w * .004, 0, 6.29); g.fill(); }
  g.fillStyle = D('#2a6ad8'); g.beginPath(); g.arc(w * HOME[0], h * HOME[1], w * .016, 0, 6.29); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = w * .004; g.stroke();
  g.strokeStyle = D('#6a4a3a'); g.lineWidth = w * .03; g.strokeRect(0, 0, w, h);
}
function drawClock(g, w, h, sec) {
  g.clearRect(0, 0, w, h); const c = w / 2, r = w * .46;
  g.fillStyle = D('#2a2a34'); g.beginPath(); g.arc(c, c, r, 0, 6.29); g.fill(); g.fillStyle = D('#fbfaf4'); g.beginPath(); g.arc(c, c, r * .88, 0, 6.29); g.fill();
  g.fillStyle = D('#2a2a34'); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; g.save(); g.translate(c + Math.sin(a) * r * .76, c - Math.cos(a) * r * .76); g.rotate(a); g.fillRect(-w * .008, -w * .03, w * .016, w * .06); g.restore(); }
  const hand = (a, len, wd, col) => { g.strokeStyle = col; g.lineWidth = wd; g.lineCap = 'round'; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.sin(a) * len, c - Math.cos(a) * len); g.stroke(); };
  hand((10 + 10 / 60) / 12 * 6.283, r * .45, w * .03, D('#2a2a34')); hand(10 / 60 * 6.283, r * .68, w * .022, D('#2a2a34')); hand(sec / 60 * 6.283, r * .74, w * .01, D('#e82a2a'));
  g.fillStyle = D('#e82a2a'); g.beginPath(); g.arc(c, c, w * .02, 0, 6.29); g.fill();
}

function drawCal(g, w, h, n) {
  const F = '"Arial Black", "DejaVu Sans", sans-serif';
  g.fillStyle = D('#fbfaf4'); g.fillRect(0, 0, w, h); g.fillStyle = D('#d82a2a'); g.fillRect(0, 0, w, h * .2);
  g.fillStyle = '#fff'; g.font = `900 ${h * .11}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NO JUMPING', w / 2, h * .105);
  for (let i = 0; i < 8; i++) { const cx = w * (.14 + (i % 4) * .24), cy = h * (.36 + Math.floor(i / 4) * .32), bw = w * .2, bh = h * .26;
    g.strokeStyle = D('#8a8a9a'); g.lineWidth = w * .008; g.strokeRect(cx - bw / 2, cy - bh / 2, bw, bh);
    if (i > 6) continue;
    g.fillStyle = D('#2a2a3a'); g.font = `900 ${h * .1}px ${F}`; g.fillText(String(i + 1), cx, cy);
    if (i < n) { g.strokeStyle = D('#d82a2a'); g.lineWidth = w * .025; g.lineCap = 'round'; const r = bw * .38;
      g.beginPath(); g.moveTo(cx - r, cy - r); g.lineTo(cx + r, cy + r); g.moveTo(cx + r, cy - r); g.lineTo(cx - r, cy + r); g.stroke(); } }
}

// ---------------------------------------------------------------- the sets
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; return SETS[name]; }
function buildClass(scene) {
  const { g, L } = newSet(scene, 'cls');
  room(g, CX, 5.6, 5.2, 3, (w, h) => painted(stripeTex('#e8e0c0', '#ddd4b0', [w / 1.6, 1])), painted(woodTex({ base: '#b08a5a', plank: 48, rep: [4, 4] })), flat('#f0ece4'));
  const board = screenCard(3.0, 1.1, 900, (c, w, h) => { c.fillStyle = D('#2a5a44'); c.fillRect(0, 0, w, h); c.strokeStyle = D('#8a6a4a'); c.lineWidth = 20; c.strokeRect(0, 0, w, h);
    c.fillStyle = '#e8f0e8'; c.font = '700 84px "Comic Sans MS", "DejaVu Sans", sans-serif'; c.fillText('GEOGRAPHY', 60, 120); c.font = '600 52px "DejaVu Sans", sans-serif'; c.fillText('Oceans of the world', 60, 220);
    c.strokeStyle = '#e8f0e8'; c.lineWidth = 6; c.beginPath(); c.arc(720, 150, 80, 0, 6.29); c.stroke(); c.beginPath(); c.ellipse(720, 150, 35, 80, 0, 0, 6.29); c.stroke(); c.beginPath(); c.moveTo(640, 150); c.lineTo(800, 150); c.stroke(); }, { gain: 1.0 });
  board.paint('0'); board.position.set(CX + .4, 1.6, -2.57); g.add(board);
  windowOn(g, CX - 2.79, 1.7, -.6, Math.PI / 2, 1.4, 1.1, (() => { const [c, x] = cv(256, 256); const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, D('#8ac4f0')); gr.addColorStop(1, D('#e8f4ff')); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); x.fillStyle = D('#6aa070'); for (let k = -20; k < 280; k += 50) { x.beginPath(); x.arc(k, 250, 45, 0, 6.29); x.fill(); } return tx(c); })());
  for (const [x, z] of [YC, ...KIDS.map(k => [k[1], k[2]])]) { box(.7, .05, .5, flat('#c8a070'), x, .72, z - .42, g); for (const sx of [-.3, .3]) box(.04, .7, .04, flat('#6a6a72'), x + sx, .35, z - .42, g); box(.7, .4, .03, flat('#b89060'), x, .5, z - .66, g); }
  // papers on the desks, your bag
  for (const [x, z] of [YC, ...KIDS.map(k => [k[1], k[2]])]) { const p = box(.22, .004, .3, flat('#fbfaf4'), x - .1, .748, z - .45, g); p.rotation.y = .15; }
  dyn.bag = new THREE.Group(); dyn.bag.position.set(.2, .745, -.28); g.add(dyn.bag);
  box(.24, .2, .11, flat('#e86a2a'), 0, .1, 0, dyn.bag); box(.18, .08, .02, flat('#c8501a'), 0, .07, .06, dyn.bag); cyl(.055, .055, .02, flat('#e86a2a'), 0, .21, 0, dyn.bag, 12).rotation.z = Math.PI / 2;
  box(1.2, .8, .6, flat('#8a5a3a'), CX + 1.6, .4, -1.9, g);
  dyn.clock = card(.62, .62, 256, (c, w, h, s) => drawClock(c, w, h, s), { layer: 0, gain: 1.05 }); dyn.clock.position.set(...CLOCK); dyn.clock.position.z += .02; g.add(dyn.clock);
  L.add(pointKey('#fff4e0', 5, [CX, 2.8, 1.2], { far: 12 }));
  const f = new THREE.PointLight('#d8e8ff', 4, 9, 1); f.position.set(CX - 1.8, 2, -.5); L.add(f);
  L.add(new THREE.HemisphereLight('#fff8f0', '#a89070', .5));
  shadows(g);
}
function sandTex() { const [c, g] = cv(512, 512); g.fillStyle = D('#f0d4a0'); g.fillRect(0, 0, 512, 512); const R = rng(4);
  for (let k = 0; k < 900; k++) { g.fillStyle = D(R() < .5 ? '#e4c48c' : '#f8e2b8', .6); g.fillRect(R() * 512, R() * 512, 2 + R() * 3, 2); }
  for (let k = 0; k < 12; k++) { g.strokeStyle = D('#e0c088', .5); g.lineWidth = 3; g.beginPath(); const y = R() * 512; g.moveTo(0, y); g.bezierCurveTo(170, y + 20, 340, y - 20, 512, y + 5); g.stroke(); }
  return tx(c, [30, 30]); }
function seaTex() { const [c, g] = cv(512, 512); const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, D('#2a7ab8')); gr.addColorStop(1, D('#3ab0c0')); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  const R = rng(6); for (let k = 0; k < 140; k++) { g.strokeStyle = D(R() < .5 ? '#ffd0a0' : '#8ad8e8', .55); g.lineWidth = 2 + R() * 2; const x = R() * 512, y = R() * 512, l = 20 + R() * 50; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 5, x + l, y); g.stroke(); }
  const t = tx(c, [10, 6]); return t; }
function palm(g, x, z, h, lean, seed) {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = seed * 1.7; g.add(grp);
  const bark = flat('#8a6a4a'), n = 8; let px = 0, py = 0;
  for (let i = 0; i < n; i++) { const u = (i + .5) / n, nx = lean * u * u * h; const c = cyl(.11 - u * .04, .13 - u * .04, h / n + .02, bark, nx, (i + .5) * h / n, 0, grp, 8); c.rotation.z = -lean * 2 * u * .5; px = nx; py = (i + 1) * h / n; }
  const leaf = flat('#3a9a4a');
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, f = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), leaf); f.scale.set(1.1, .06, .26); f.position.set(px + Math.cos(a) * .85, py - .25, Math.sin(a) * .85); f.rotation.set(0, -a, -.45); grp.add(f); }
  const nut = flat('#5a4028'); for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), nut); s.position.set(px + Math.cos(k * 2) * .12, py - .15, Math.sin(k * 2) * .12); grp.add(s); }
}
function buildBeach(scene) {
  const { g, L } = newSet(scene, 'bch');
  plane(160, 120, painted(sandTex()), BX, 0, 20, g, { rx: -Math.PI / 2 });
  dyn.seaT = seaTex();
  dyn.sea = plane(160, 70, new THREE.MeshBasicMaterial({ map: dyn.seaT, color: HDR(1, 1, 1) }), BX, .02, -38.5, g, { rx: -Math.PI / 2 });
  const [fc, fg] = cv(512, 64); fg.fillStyle = '#fff'; for (let k = 0; k < 40; k++) { fg.globalAlpha = .5 + Math.random() * .4; fg.beginPath(); fg.ellipse(k * 13, 32, 14, 10 + (k % 3) * 4, 0, 0, 6.29); fg.fill(); }
  const ft = tx(fc, [8, 1]); dyn.foam = plane(160, .9, new THREE.MeshBasicMaterial({ map: ft, transparent: true, opacity: .85, depthWrite: false }), BX, .03, -3.6, g, { rx: -Math.PI / 2 }); dyn.foamT = ft;
  const wet = plane(160, 1.4, new THREE.MeshLambertMaterial({ color: '#c8a070', transparent: true, opacity: .55 }), BX, .015, -2.6, g, { rx: -Math.PI / 2 });
  const sky = skyDome(62, [[0, '#2a2a6a'], [.35, '#8a4a9a'], [.62, '#f07a5a'], [.8, '#ffb870'], [1, '#ffe0a0']], {}); sky.position.set(BX, -2, 0); g.add(sky);
  dyn.sun = glow(scene, [BX - 6, 5, -55], '#ffd08a', 16, .95); dyn.sun2 = glow(scene, [BX - 6, 5, -55], '#ffffff', 6, .9);
  for (const [x, z, h, l, s] of [[-4.2, -1.2, 5.5, .25, 1], [-6.5, 1.5, 6.2, .3, 2], [4.4, -.6, 5.8, -.28, 3], [7.2, 2.5, 6.5, -.22, 4], [-10, 5, 7, .2, 5], [11, 6, 7, -.2, 6]]) palm(g, BX + x, z, h, l, s);
  for (let k = 0; k < 6; k++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(.25 + k % 3 * .12, 0), flat('#8a7a6a')); r.position.set(BX - 3 + k * 1.3, .1, 1.5 + (k % 2) * 1.7); g.add(r); }
  const key = keySpot('#ffc890', 2.2, [BX - 8, 9, -18], [BX, 0, 0], .5, { far: 60 }); L.add(key, key.target);
  const fill = new THREE.DirectionalLight('#ffb8c8', 1.1); fill.position.set(BX + 6, 6, 10); L.add(fill);
  L.add(new THREE.HemisphereLight('#ffc8b0', '#c89060', .9));
  shadows(g); dyn.sea.receiveShadow = false;
}
function buildBedroom(scene) {
  const { g, L } = newSet(scene, 'bed');
  room(g, RX, 4.2, 4.2, 2.7, (w, h) => painted(stripeTex('#8a9ac8', '#7a8ab8', [w / 1.2, 1])), painted(woodTex({ base: '#8a6a50', plank: 64, rep: [3, 3] })), flat('#c8ccd8'));
  windowOn(g, RX + 2.08, 1.6, -.2, -Math.PI / 2, 1.1, 1.0, nightView());
  // the bed along the left wall, the nightstand with the red clock
  const bx = RX - 1.5;
  box(1.1, .35, 2.1, flat('#5a4a5a'), bx, .175, -1.0, g); box(1.1, .9, .08, flat('#5a4a5a'), bx, .45, -2.06, g);
  box(1.04, .16, 2.0, flat('#e8ecf4'), bx, .43, -1.0, g); box(.65, .13, .34, flat('#ffffff'), bx, .58, -1.75, g);
  const bl = box(1.08, .12, 1.25, flat('#3a5ab8'), bx, .56, -.45, g); bl.rotation.y = .04;
  box(.45, .5, .4, flat('#7a5a4a'), LED[0], .25, -1.85, g);
  dyn.led = screenCard(.2, .09, 200, (c, w, h, s) => { c.fillStyle = '#100808'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff3020'; c.font = '700 64px "DejaVu Sans Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, w / 2, h / 2 + 3); }, { gain: 1.5 });
  dyn.led.position.set(LED[0], LED[1], LED[2] + .002); g.add(dyn.led); box(.23, .12, .1, flat('#2a2a2a'), LED[0], LED[1], LED[2] - .055, g);
  dyn.lamp = cyl(.08, .12, .2, emis(1.6, 1.2, .7), LED[0] + .12, .62, -1.92, g, 16);
  // the map with pins on the back wall
  dyn.map = screenCard(1.3, .8, 900, drawMap, { gain: 1.0 }); dyn.map.position.set(...MAP); g.add(dyn.map);
  dyn.cal = screenCard(.5, .44, 512, drawCal, { gain: 1.0 }); dyn.cal.position.set(...CAL); g.add(dyn.cal); dyn.cal.paint('0', 0);
  // the dresser and the TV
  box(1.3, .8, .5, flat('#6a5a4a'), TV[0], .4, -1.85, g);
  box(1.0, .62, .06, flat('#1a1a22'), TV[0], TV[1], TV[2] - .04, g); box(.3, .1, .2, flat('#1a1a22'), TV[0], .85, TV[2] - .05, g);
  dyn.tv = screenCard(.92, .54, 640, drawTV, { gain: .95 }); dyn.tv.position.set(...TV); g.add(dyn.tv);
  box(.8, 1.9, .5, flat('#7a6a8a'), RX - 1.65, .95, 1.4, g);       // a wardrobe by the front right
  // a poster and a rug
  plane(1.3, .9, flat('#5a4a7a'), RX + .1, .01, .3, g, { rx: -Math.PI / 2 });
  dyn.lampL = pointKey('#ffb870', 3.2, [LED[0] + .1, 1.0, -1.5], { far: 8 });
  dyn.tvL = new THREE.PointLight('#7aa8ff', 3.5, 7, 1.2); dyn.tvL.position.set(TV[0] - .2, 1.15, TV[2] + .7);
  const moon = new THREE.PointLight('#8aa0e8', 3.0, 9, 1); moon.position.set(RX + 1.6, 1.8, -.2);
  L.add(dyn.lampL, dyn.tvL, moon, new THREE.HemisphereLight('#6a7ac8', '#3a2a4a', .7));
  shadows(g);
}
function buildBoyRoom(scene) {
  const { g, L } = newSet(scene, 'boy');
  room(g, KX, 4.2, 4.2, 2.7, (w, h) => painted(stripeTex('#5a7ad8', '#4a6ac8', [w / 1.2, 1])), painted(woodTex({ base: '#a87a50', plank: 64, rep: [3, 3] })), flat('#e0e8e0'));
  windowOn(g, KX + .75, 1.6, -2.08, 0, 1.0, 1.0, nightView());
  const bmap = screenCard(1.1, .68, 800, drawMap, { gain: 1.0 }); bmap.position.set(KX - 1.5, 1.55, -2.07); g.add(bmap); bmap.paint('m', 12);
  const bx = KX - 1.5;
  box(1.1, .35, 2.1, flat('#6a4a3a'), bx, .175, -1.0, g); box(1.1, .9, .08, flat('#6a4a3a'), bx, .45, -2.06, g);
  box(1.04, .16, 2.0, flat('#f0ecf4'), bx, .43, -1.0, g); box(.65, .13, .34, flat('#ffffff'), bx, .58, -1.75, g);
  dyn.blanket = box(1.0, .1, 1.1, flat('#3a6ad8'), bx + .05, .55, -.2, g); dyn.blanket.rotation.y = -.12;
  box(1.0, .75, .5, flat('#8a6a4a'), KX + 1.4, .375, -1.8, g); dyn.dlamp = cyl(.06, .1, .25, emis(1.8, 1.4, .8), KX + 1.7, .88, -1.85, g, 12);
  dyn.bphone = box(.08, .01, .15, emis(.9, 1.2, 1.6), bx + .25, .615, -.4, g); dyn.bphone.rotation.y = .5;
  box(.8, 1.9, .5, flat('#5a7a6a'), KX + 1.7, .95, 1.2, g);
  plane(1.2, .8, flat('#3a5a8a'), KX + .2, .01, .2, g, { rx: -Math.PI / 2 });
  const lamp = pointKey('#ffc880', 4.5, [KX + 1.5, 1.2, -1.4], { far: 8 }); const moon = new THREE.PointLight('#8aa0e8', 2.5, 9, 1); moon.position.set(KX + .7, 1.8, -1.4);
  L.add(lamp, moon, new THREE.HemisphereLight('#a8c8b8', '#4a3a3a', .7));
  shadows(g);
}

// ---------------------------------------------------------------- the teleport
// a presence interval [a, b]: in at a (a < 0: already there), out at b (b > 99: stays)
function tpState(t, segs) {
  let best = null, bd = 1e9;
  for (const [a, b, charge = .9] of segs) {
    const d = t < a ? a - t : t > b ? t - b : 0;
    if (d < bd) { bd = d; best = [a, b, charge]; }
  }
  const [a, b, charge] = best;
  const kin = a > 0 ? lin(t, a - .04, a + .2) : 1, kout = b < 99 ? 1 - lin(t, b - .2, b + .04) : 1, k = Math.min(kin, kout);
  const sw = Math.max(b < 99 ? ramp(t, b - charge, b - .05) * (1 - lin(t, b + .05, b + .7)) : 0, a > 0 ? (1 - lin(t, a + .1, a + .9)) * (t > a - .25 ? 1 : 0) : 0);
  const fl = Math.max(b < 99 ? Math.max(0, 1 - Math.abs(t - b) / .2) : 0, a > 0 ? Math.max(0, 1 - Math.abs(t - a) / .2) : 0);
  return { vis: k > .02, sx: Math.pow(k, .8), sy: 1 + .7 * (1 - k), sw, fl };
}
function makeSwirl(scene, H) {
  const sm = new Smoke(scene, { color: '#8af0ff', maxPoints: 700, H, additive: true }), c = { x: 0, y: 0, z: 0, s: 0, h: 1.6 };
  for (let k = 0; k < 6; k++) sm.wisps.push({ n: 90, size: .05, alpha: 1, seed: k, speed: .55, on: () => c.s > .01, fade: () => c.s,
    path: (u, t, i) => { const a = u * 9 + t * 5 + k * 1.047, r = (.55 - .3 * u) * (.7 + .3 * c.s); return [c.x + Math.cos(a) * r, c.y + u * c.h, c.z + Math.sin(a) * r]; } });
  const gl = glow(scene, [0, 0, 0], '#7ae8ff', 1, 0), fl = glow(scene, [0, 0, 0], '#ffffff', 1, 0);
  return { sm, c, set(x, y, z, st, h = 1.6) { c.x = x; c.y = y; c.z = z; c.h = h; c.s = st.sw; gl.position.set(x, y + h * .55, z); gl.scale.setScalar(1.2 + st.sw * .4 + st.fl * .8); gl.material.opacity = Math.min(.8, st.sw * .4 + st.fl * .6);
      fl.position.set(x, y + h * .55, z); fl.scale.setScalar(.3 + st.fl * .9); fl.material.opacity = st.fl * .7; },
    off() { c.s = 0; gl.material.opacity = 0; fl.material.opacity = 0; }, update(t) { sm.update(t); } };
}

// ---------------------------------------------------------------- SETUP
let SEG = {};
export async function setup(ctx) {
  const ws = ctx.words; T = i => ws[i].start; TE = i => ws[i].end;
  DUR = Math.ceil((ws[ws.length - 1].end + 1.5) * FPS) / FPS;
  const { scene } = ctx;
  scene.background = new THREE.Color('#0c1030');
  buildClass(scene); buildBeach(scene); buildBedroom(scene); buildBoyRoom(scene);
  for (const [k, l] of Object.entries(LOOK)) cast[k] = new Toon(l, scene);
  dyn.sw1 = makeSwirl(scene, ctx.H); dyn.sw2 = makeSwirl(scene, ctx.H);
  SEG = {
    bch: [[.22, 2.6, .4], [T(18) + .25, T(40) + .15, .8]],
    cls: [[-1, T(18), 1.0], [T(41) + .05, 999]],
    night: [[-1, T(52) + .5, .5], [T(54) + .05, T(56) + .05, .3], [T(57) - .2, T(98) + .2, 1.2], [T(101) + .3, 999]],
    boyYou: [[T(134) + .03, 999]], boyBoy: [[-1, 999]],
  };
  dyn.cam = cameraPath();
  dyn.cam.kick(.22, .3); dyn.cam.kick(T(18), .25); dyn.cam.kick(T(40) + .15, .25); dyn.cam.kick(T(134) + .05, .35); dyn.cam.kick(T(100), .25);

  // ---- sound cues (mix.py)
  const cue = (t, type, extra = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...extra });
  for (const [n, i] of [['hook', -1], ['class', 12], ['beach', 18], ['class2', 31], ['beach', 38], ['class2', 41], ['night', 52], ['news', 60], ['boy', 83], ['news', 95], ['boy', 109], ['flash', 122], ['choice', 141]])
    cue(i < 0 ? 0 : T(i), 'section', { name: n });
  for (const w of WHIP) cue(w - .1, 'whoosh');
  cue(0, 'waves', { dur: T(6) + .1 }); cue(.22, 'tpin'); cue(T(6) + .1, 'tv', { dur: T(12) - T(6) - .3, g: .6 }); cue(T(11), 'sting', { g: .8 });
  cue(T(12), 'roomtone', { dur: T(18) + .2 - T(12) }); cue(T(18) - 1, 'charge', { dur: 1, g: .7 }); cue(T(18), 'tpout'); cue(T(18) + .25, 'tpin');
  cue(T(18) + .2, 'waves', { dur: T(31) - T(18) - .2 }); cue(T(22), 'gulls');
  cue(T(31), 'roomtone', { dur: T(38) - T(31) }); cue(T(32), 'chalk', { dur: 1.2 });
  cue(T(38), 'waves', { dur: T(41) - T(38), g: .8 }); cue(T(39), 'charge', { dur: T(40) + .15 - T(39), g: .7 }); cue(T(40) + .15, 'tpout'); cue(T(41) + .05, 'tpin');
  cue(T(46), 'tick'); cue(T(46) + .4, 'tick'); cue(T(46) + .8, 'tick');
  cue(T(52) + .5, 'tpout', { g: .7 }); cue(T(54) + .05, 'tpin', { g: .7 }); cue(T(56) + .05, 'tpout', { g: .7 }); cue(T(57) - .2, 'tpin', { g: .7 });
  for (let i = 0; i < 24; i++) cue(T(57) + .1 + i * (T(60) - T(57) - .3) / 24, 'pin', { g: .5 + .5 * i / 24 });
  cue(T(60), 'newsjingle'); cue(T(60), 'tv', { dur: T(77) - T(60), g: .7 }); cue(T(72), 'sting', { g: .6 });
  cue(T(73), 'beep'); cue(T(73) + .5, 'beep'); cue(T(77), 'heart', { dur: 1.5 });
  for (let i = 0; i < 7; i++) cue(CALT(i), 'click', { g: .7 });
  cue(T(89), 'tv', { dur: T(95) - T(89), g: .45 });
  cue(T(95), 'charge', { dur: T(98) + .2 - T(95), g: .7 }); cue(T(98) + .2, 'tpout'); cue(T(100), 'sting'); cue(T(100), 'tv', { dur: T(118) - T(100), g: .6 });
  cue(T(109), 'sting', { g: .7 }); cue(T(113), 'click'); cue(T(118), 'heart', { dur: 3.0 });
  cue(T(122), 'drone', { dur: T(134) - T(122) + 1 }); cue(T(134) + .03, 'tpin'); cue(T(137) + .1, 'sting'); cue(T(137), 'heart', { dur: 1.2 });
  cue(T(146), 'click'); cue(T(150), 'click'); cue(T(150), 'charge', { dur: DUR - T(150), g: .55 }); cue(T(162), 'sting', { g: .6 });
}

// ---------------------------------------------------------------- PER FRAME
function stand(toon, x, y, z, cam, tint, scale = 1, pitch = 0) { toon.place(x, y, z, cam, tint, scale, pitch); toon.mesh.rotation.z = 0; toon.caster.rotation.z = 0; toon.shadow.visible = y > -.05; }
function gaze(cam, x, z, tx_, tz) {
  const vx = tx_ - x, vz = tz - z, cx = cam.position.x - x, cz = cam.position.z - z, n = Math.hypot(vx, vz) || 1, m = Math.hypot(cx, cz) || 1;
  const dot = (vx * cx + vz * cz) / n / m, ry = Math.atan2(cx, cz), side = (vx * Math.cos(ry) - vz * Math.sin(ry)) / n;
  return { back: dot < -.25, look: Math.max(-1, Math.min(1, side * 1.3)) };
}
const CALT = i => lerp(T(83) + .35, T(94) + .4, i / 6);
const calN = t => { let n = 0; for (let i = 0; i < 7; i++) if (t > CALT(i)) n = i + 1; return n; };
const jumpN = t => t < T(18) ? 0 : t < T(40) + .15 ? 1 : t < T(52) + .5 ? 2 : t < T(57) ? 3 + Math.floor(lin(t, T(52) + .5, T(57)) * 2) : t < T(98) + .2 ? Math.round(lerp(5, 46, lin(t, T(57) + .1, T(60) - .2))) : 47;
const pinsN = t => Math.round(24 * lin(t, T(57) + .1, T(60) - .2));
function whereIs(x) { return x < 50 ? 'cls' : x < 150 ? 'bch' : x < 250 ? 'bed' : 'boy'; }

export function frame(t, ctx) {
  const { cam } = ctx;
  const cp = dyn.cam.apply(cam, t);
  if (THUMB) { cam.position.set(YR[0] + .3, 1.25, YR[1] - 1.55); cam.lookAt(YR[0] + .05, 1.08, YR[1]); cam.fov = 46; cam.updateProjectionMatrix(); cp.moving = 0; }
  cam.updateMatrixWorld();
  const where = whereIs(cam.position.x);
  for (const [n, s] of Object.entries(SETS)) { s.g.visible = s.L.visible = n === where; }
  dyn.sun.visible = dyn.sun2.visible = where === 'bch';
  for (const c of Object.values(cast)) c.hide();
  dyn.sw1.off(); dyn.sw2.off();
  const bl = (seed, ...sw) => blinkAt(t, seed, sw, FPS);
  let look = { focus: 4, coc: 2.2, range: 1.4, sat: 1.12, lift: [.05, .05, .1], bloom: 1.1, vignette: .4, tint: [1, 1, 1] };
  const put = (name, x, y, z, p = {}, o = {}) => { const c = cast[name]; c.show(); stand(c, x, y, z, cam, o.tint || [1, 1, 1], o.scale || 1, o.pitch || 0);
    c.draw({ lit: o.lit ?? -1, shade: o.shade, rim: o.rim, ...p }); if (o.key) c.castFrom(o.key);
    if (o.tp) { c.mesh.scale.x *= o.tp.sx; c.mesh.scale.y *= o.tp.sy; c.caster.scale.copy(c.mesh.scale); if (!o.tp.vis) c.hide(); }
    return c; };
  const focusOn = (x, y, z, coc = 2.6, range = .8) => { look.focus = cam.position.distanceTo(V(x, y, z)); look.coc = coc; look.range = range; };
  let flash = 0;

  // ================================================================ CLASS
  if (where === 'cls') {
    const st = tpState(t, SEG.cls), [x, z] = YC, closing = t > T(17) - .1 && t < T(18) + .3 || t > T(41) - .5 && t < T(41) + .5;
    const g = gaze(cam, x, z, 0, -2.5);
    put('youC', x, -.32, z, { expr: t > T(41) ? 'surprised' : 'neutral', look: g.look * .5, lookY: t < T(16) ? -.35 : 0, blink: closing ? 1 : bl(2), back: g.back }, { tp: st, lit: -1 });
    dyn.sw1.set(x, -.1, z, st, 1.5); flash = Math.max(flash, st.fl);
    KIDS.forEach(([n, kx, kz], i) => { const gk = gaze(cam, kx, kz, kx, -2.5); put(n, kx, -.32, kz, { expr: 'focused', look: gk.look * .4, lookY: -.4, blink: bl(10 + i), back: gk.back }); });
    { const gt = gaze(cam, TEA[0], TEA[1], -1, -2.6); put('teacher', TEA[0], 0, TEA[1], { expr: 'neutral', look: gt.look, blink: bl(20), back: t > T(31) - .3 ? true : gt.back, armR: [150, 30] }); }
    const sec = t < T(46) ? 0 : Math.min(3, Math.floor((t - T(46)) / .4) + 1); dyn.clock.paint('s' + sec, 41 + sec);
    if (t > T(46) - .3 && t < T(50)) focusOn(...CLOCK, 2, .3);
    else if (t > T(31) - .3 && t < T(38)) focusOn(.1, .8, -.1, 2.4, .5);
    else if (t > T(15) && t < T(50)) focusOn(0, 1.0, .25, 2.6, .5);
    else focusOn(0, .9, .6, 1.6, 2.5);
    look.tint = [1.03, 1.0, .97];
  }
  // ================================================================ BEACH
  else if (where === 'bch') {
    const st = tpState(t, SEG.bch), [x, z] = YB, g = gaze(cam, x, z, x, -10);
    const hook = t < T(12), open = t > T(19) + .1 && t < T(39);
    put('you', x, 0, z, { expr: hook ? 'surprised' : t < T(27) ? 'surprised' : t < T(38) ? 'grin' : 'smile', look: hook ? Math.sin(t * 4) * .4 : t < T(27) ? Math.sin(t * 3) * .5 : g.look * .4,
      blink: hook ? (t < .6 ? 1 : bl(3)) : open ? bl(3) : 1, back: false, bob: 0 },
      { tp: st, lit: -1, tint: [1.05, .98, .94], rim: { color: '#ffb070', a: .55 } });
    if (hook) { dyn.sw1.set(x, 0, z, { sw: st.sw * .55, fl: st.fl * .45 }, 1.6); flash = Math.max(flash, st.fl * .4); }
    else { dyn.sw1.set(x, 0, z, st, 1.6); flash = Math.max(flash, st.fl); }
    dyn.seaT.offset.set(t * .01, -t * .03); dyn.foam.position.z = -3.6 + Math.sin(t * 1.3) * .25; dyn.foamT.offset.x = t * .02;
    if (t > T(27) && t < T(38)) focusOn(x, 1.2, z, 1.6, 4); else focusOn(x, 1.1, z, 2.4, .6);
    look.tint = [1.08, .98, .92]; look.sat = 1.18; look.bloom = hook ? .9 : 1.3;
  }
  // ================================================================ BEDROOM
  else if (where === 'bed') {
    const hook = t < T(12), choice = t > T(141);
    const blink = Math.floor(t * 2.5) % 2 === 0;
    const mode = hook ? 'faces' : t < T(60) ? 'off' : t < T(68) ? 'news' : t < T(77) ? 'faces' : t < T(89) ? 'off' : t < T(100) ? 'quiet' : t < T(109) ? 'news2'
      : t < T(113) ? 'boy' : choice ? 'boy' : 'room';
    dyn.tv.paint(mode + (blink ? 1 : 0), mode, blink);
    dyn.tvL.intensity = mode === 'off' ? 0 : 3.5 * (1 + .15 * Math.sin(t * 17) + .1 * Math.sin(t * 7));
    const led = t > T(73) + .5 && t < T(83) ? '11:48' : '11:47'; dyn.led.paint(led, led);
    dyn.map.paint('p' + (hook || t > T(60) ? 24 : pinsN(t)), hook || t > T(60) ? 24 : pinsN(t));
    const cn = t < T(83) ? 0 : calN(t); dyn.cal.paint('c' + cn, cn);
    let [x, z] = YR;
    if (t > T(54) - .3 && t < T(57)) [x, z] = YR2;
    const st = tpState(t, SEG.night);
    const g = gaze(cam, x, z, TV[0], TV[2]);
    let p = { expr: 'neutral', look: g.look, blink: bl(4), back: g.back };
    if (t < T(60)) p = { ...p, expr: 'grin' };
    else if (t < T(77)) p = { ...p, expr: t > T(73) ? 'worried' : 'neutral' };
    else if (t < T(83)) p = { ...p, expr: 'worried', back: false, look: Math.sin((t - T(77)) * 2) * .35 };
    else if (t < T(95)) p = { ...p, expr: 'neutral' };
    else if (t < T(100)) p = { ...p, expr: 'focused', back: false, look: 0, blink: t > T(96) ? 1 : bl(4) };
    else if (t < T(118)) p = { ...p, expr: t > T(109) ? 'worried' : 'neutral' };
    else if (!choice) p = { ...p, expr: 'surprised', back: false, look: .25, sweat: .7 };
    else {
      p = { ...p, back: false, look: g.look * .3 };
      if (t < T(146)) p.expr = 'worried';
      else if (t < T(150)) p = { ...p, expr: 'worried', look: Math.sin((t - T(146)) * 9) * .6 };
      else p = { ...p, expr: 'focused', blink: t > T(156) ? 1 : bl(5) };
    }
    if (choice && t > T(150)) { const k = ramp(t, T(150), T(152)); dyn.sw1.set(x, 0, z, { sw: .35 + .45 * k, fl: 0 }, 1.6); }
    else dyn.sw1.set(x, 0, z, st, 1.6);
    flash = Math.max(flash, st.fl);
    if (!hook) put('you', x, 0, z, p, { tp: st, key: dyn.lampL.position, lit: -1, tint: [.95, .95, 1.06], rim: mode !== 'off' ? { color: '#7aa8ff', a: .5 } : undefined });
    if (cam.position.distanceTo(V(...TV)) < 1.4) focusOn(...TV, 2.4, .3);
    else if (cam.position.distanceTo(V(...MAP)) < 1.4) focusOn(...MAP, 2.4, .3);
    else if (cam.position.distanceTo(V(...CAL)) < 1.4) focusOn(...CAL, 2.4, .3);
    else if (cam.position.distanceTo(V(...LED)) < 1) focusOn(...LED, 3, .15);
    else if (t > T(102) && t < T(109)) focusOn(...TV, 1.6, 1.5);
    else focusOn(x, 1.05, z, 2.2, .8);
    look.tint = [.94, .96, 1.1]; look.lift = [.04, .05, .12];
    if (mode === 'quiet') look.tint = [.94, 1.02, 1.04];
  }
  // ================================================================ HIS ROOM (last night)
  else {
    const sy = tpState(t, SEG.boyYou), sb = tpState(t, SEG.boyBoy);
    const [bx, bz] = BOY, gb = gaze(cam, bx, bz, YK[0], YK[1]);
    const sawYou = t > T(134) + .3;
    put('boy', bx, .45, bz, { expr: sawYou ? (t > T(137) ? 'stare' : 'surprised') : 'neutral', look: sawYou ? gb.look : .2, lookY: sawYou ? 0 : -.4, blink: sawYou ? 0 : bl(30), back: false,
      armR: sawYou ? undefined : [60, 50], propR: sawYou ? undefined : 'phone', sweat: t > T(137) ? .5 : 0 }, { tp: sb, lit: -1, tint: [.95, 1, 1.08] });
    const [x, z] = YK, g = gaze(cam, x, z, bx, bz);
    put('you', x, 0, z, { expr: t > T(134) + .5 ? 'surprised' : 'focused', look: t > T(134) + .5 ? g.look : 0, blink: t < T(134) + .35 ? 1 : bl(6), back: g.back }, { tp: sy, lit: -1, tint: [.95, 1, 1.08] });
    dyn.sw1.set(x, 0, z, sy, 1.6);
    flash = Math.max(flash, sy.fl);
    dyn.bphone.visible = sawYou;
    if (t > T(137)) focusOn(bx, 1.25, bz, 2.2, .5); else focusOn(KX - .3, 1.0, -.3, 1.8, 2);
    look.tint = [.78, .9, 1.25]; look.sat = .7; look.lift = [.06, .08, .16]; look.vignette = .6;
  }

  dyn.sw1.update(t); dyn.sw2.update(t);
  if (flash > 0) look.flash = .22 * flash;
  look.blur = cp.moving > .15 ? 16 : 0;
  return look;
}

// ---------------------------------------------------------------- OVERLAY
export function overlay(g, t, ctx) {
  const { W: Wd, H } = ctx, s = Math.min(Wd, H) / 1080;
  if (NOCAP) return;
  const FONT = '"Arial Black", "Segoe UI Black", sans-serif';
  const txt = (text, x, y, size, col = '#ffffff', a = 1) => { g.save(); g.globalAlpha = a; g.font = `900 ${size * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * s * .2; g.strokeStyle = '#120c20'; g.lineJoin = 'round'; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); g.restore(); };
  if (t < T(12) - .05) { const a = Math.min(1, t * 8 + .5, (T(12) - .05 - t) * 5);
    txt('WHAT IF YOU COULD', Wd * .5, H * .17, 76, '#ffffff', a); txt('TELEPORT ANYWHERE?', Wd * .5, H * .232, 82, '#7ae8ff', a); }
  if (t > T(46) + .2 && t < T(50) - .1) txt('ONLY 3 SECONDS', Wd * .5, H * .3, 74, '#ffe070', Math.min(1, (t - T(46) - .2) * 5, (T(50) - .1 - t) * 5));
  if (t > T(89) + .1 && t < T(95) - .1) txt('0 MISSING', Wd * .5, H * .3, 84, '#7af0a0', Math.min(1, (t - T(89) - .1) * 5, (T(95) - .1 - t) * 5));
  if (t > T(130) + .1 && t < T(141)) txt('LAST NIGHT', Wd * .5, H * .17, 84, '#bcd8ff', Math.min(1, (t - T(130) - .1) * 4, (T(141) - t) * 6));
  // the jump counter: it points at the ending (jump #48?); during the week it counts the days
  const n = jumpN(t), q = t > T(150), wk = t > T(83) && t < T(98) + .2;
  if (n > 0 || q) {
    const a = Math.min(1, (t - T(18) - .2) * 5), pop = 1 + .35 * Math.max(0, 1 - ((t - T(18) - .2) % 99) * 4);
    g.save(); g.globalAlpha = a; g.translate(Wd * .78, H * .06);
    const sc = q ? 1 + .12 * Math.max(0, Math.sin(t * 8)) : 1; g.scale(sc, sc);
    g.fillStyle = q ? 'rgba(160,20,30,.85)' : wk ? 'rgba(20,90,50,.85)' : 'rgba(18,12,32,.75)'; g.beginPath(); g.roundRect(-170 * s, -48 * s, 340 * s, 96 * s, 22 * s); g.fill();
    g.font = `900 ${50 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = q ? '#ffffff' : wk ? '#c8ffd8' : '#7ae8ff';
    g.fillText(q ? 'JUMP #48?' : wk ? 'DAY ' + Math.max(1, calN(t)) + ' / 7' : 'JUMP #' + n, 0, 3 * s); g.restore();
  }
  drawBadge(g, Wd, H, 'WHAT IF #8 · PART 1');
  drawCta(g, t, T(118), Wd, H, 'Follow, you decide Part 2', { y: .27 });
  const hiA = t > T(146) && t < T(150) ? 1 : t > T(159) && t < TE(159) + .2 ? 1 : 0, hiB = t > T(150) && t < T(158) ? 1 : t > T(161) && t < TE(161) + .2 ? 1 : 0;
  drawPoll(g, t, T(141) + .2, T(162) - .05, Wd, H, 'What do you do?', { a: 'STOP', b: 'JUMP', icons: ['no', 'swirl'], colors: ['#e05a3a', '#2a9ad8'], hi: [hiA, hiB], arrow: t > T(158), y: .2 });
  drawPart2(g, t, T(162), Wd, H, { text: 'PART 2 = YOUR CHOICE', sub: 'FOLLOW', y: .19 });
}
