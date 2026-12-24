// toon.js — flat egg-head characters drawn in Canvas 2D, shown as camera-facing cards in the 3D world.
// Design space: x from the centre line, y from 0 (above the head) to 1000 (the soles). The canvas is wider and
// taller than the figure (768 x 1184 design units) so tall hats and props held at arm's length never clip.
// Measured on the reference close-ups (STIL_KITABI §5):
//   head   wider than tall (h / w ≈ 0.93), NOT an ellipse: a slightly pointed crown, a fuller jaw that narrows to the chin,
//          a bulge on the side the face is turned to. Pure white, a soft lavender crescent (x0.89) at the far edge only
//   line   plum, ≈ 5 % of the head's width on average, about 3 times heavier underneath / away from the light than on top
//   eye    the lower HALF of a dark disc hanging from a straight lid line (the deadpan look), 0.28 head widths apart
//   face   slides toward where the character looks (3/4 turn); the eye on that side gets narrower
//   body   a pill narrower than the head, stick limbs as thick as the outline, mitten hands, 3.5 heads tall
// (analiz/karakter.md has the numbers and where each one comes from.)
import * as THREE from 'three';

export const PLUM = '#2a1a2c';
const CW = 768, CH = 1184, TOP = 160, SOLE = 1000;   // TOP = head-room above design y = 0
const RES = 1.5;                                      // canvas pixels per design unit (close-ups stay crisp)
const OUT = 13;                                       // outline width of hats, beards, props
const THIN = 7.5, HEAVY = 10.5;                       // head / body outline: THIN all round, up to THIN + HEAVY on the heavy side
const LIMB = 13;                                      // arm / leg width
const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export const LOOKS = {}; // filled by stories: name -> look

function shade(hex, k) { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); }
function blurOn(g, px) { g.filter = `blur(${px * RES}px)`; }

// The head's contour: a superellipse whose crown (n < 2) is a little pointed and whose jaw (n > 2) is fuller,
// tapered toward the chin (egg) and bulging toward the side the face looks at (asym). v = the character's own variation.
function headPath(g, w, h, asym = 0, v = {}) {
  const a = w / 2, b = h / 2 * (v.r || 1), egg = v.egg ?? -.11, nT = v.nT ?? 1.75, nB = v.nB ?? 2.3, N = 72, P = [];
  for (let i = 0; i < N; i++) {
    const t = i / N * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t), n = sn < 0 ? nT : nB;
    let X = Math.sign(c) * Math.abs(c) ** (2 / n); const Y = Math.sign(sn) * Math.abs(sn) ** (2 / n);
    X *= (1 + egg * Y) * (1 + asym * X * (.55 + .45 * Y));           // the bulge sits at cheek and jaw, not at the crown
    P.push([a * X, b * Y]);
  }
  g.beginPath();
  for (let i = 0; i <= N; i++) { const p = P[i % N], q = P[(i + 1) % N], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? g.quadraticCurveTo(p[0], p[1], m[0], m[1]) : g.moveTo(m[0], m[1]); }
  g.closePath();
}
// A thick-and-thin outline. The reference line is about three times heavier underneath and on the side away from the light
// than on top. under() lays a plum copy of the shape, pushed that way, BEHIND the fill; ink() then draws the thin line.
function under(g, path, lit, k = 1) {
  g.save(); g.translate(-lit * HEAVY * .55 * k, HEAVY * .83 * k);
  g.fillStyle = PLUM; g.strokeStyle = PLUM; g.lineWidth = THIN; g.lineJoin = 'round'; path(); g.fill(); g.stroke(); g.restore();
}
function ink(g, path) { g.strokeStyle = PLUM; g.lineWidth = THIN; g.lineJoin = 'round'; path(); g.stroke(); }
function variation(look) {                 // every character's head differs a little (seeded by its look)
  let hsh = 7; for (const ch of JSON.stringify(look)) hsh = (hsh * 31 + ch.charCodeAt(0)) % 9973;
  const r = k => ((hsh * (k + 3) * 7919) % 1000) / 1000 - .5;
  return { egg: -.11 + r(1) * .06, nT: 1.75 + r(2) * .24, nB: 2.3 + r(3) * .24, r: 1 + r(4) * .05 };
}

// Soft cel shading: fill the shape with the shade colour, then lay the lit colour over it as one big blurred
// ellipse pushed toward the light (lit: -1 = light from the left, 1 = from the right) and upward. What is left
// of the shade hugs the far edge and the underside, as on the reference heads.
function shaded(g, path, bounds, base, dark, { lit = -1, blur = 14, push = .1, lift = .07, grow = 1 } = {}) {
  path(); g.save(); g.clip();
  g.fillStyle = dark; g.fill();
  blurOn(g, blur); g.fillStyle = base;
  const b = bounds;
  g.beginPath(); g.ellipse(b.cx + lit * b.w * push, b.cy - b.h * lift, b.w * .5 * grow, b.h * .5 * grow, 0, 0, 6.29); g.fill();
  g.filter = 'none'; g.restore();
}
// Light from a lamp: a warm wash on the lit edge, inside the current path.
function rimLight(g, path, bounds, rim, lit) {
  if (!rim || !rim.a) return;
  path(); g.save(); g.clip();
  const b = bounds, x0 = b.cx + lit * b.w * .5, x1 = b.cx + lit * b.w * (.5 - (rim.w ?? .42));
  const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, rim.color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = rim.a; g.fillStyle = gr; g.fillRect(b.cx - b.w, b.cy - b.h, b.w * 2, b.h * 2);
  g.restore();
}

function cowl(g, cx, top, tw, bw, L, sd, lit) {          // a capelet with a hood lying at the back of the neck; sd = profile turn
  const col = L.cowl, w = tw * 1.18, fy = top + 150, px = cx + sd * w * .28;
  const path = () => { g.beginPath(); g.moveTo(cx - w / 2, top + 30); g.quadraticCurveTo(cx - w / 2, top - 16, cx, top - 14); g.quadraticCurveTo(cx + w / 2, top - 16, cx + w / 2, top + 30);
    g.quadraticCurveTo(cx + w * .55, top + 96, cx + w * .44, top + 118); g.lineTo(px, fy); g.lineTo(cx - w * .44, top + 118); g.quadraticCurveTo(cx - w * .55, top + 96, cx - w / 2, top + 30); g.closePath(); };
  shaded(g, path, { cx, cy: top + 60, w: w * 1.05, h: 170 }, shade(col, 1.15), shade(col, .68), { lit, blur: 14, push: .15, lift: .1 });
  g.strokeStyle = PLUM; g.lineWidth = 6; g.lineJoin = 'round'; path(); g.stroke();
  g.strokeStyle = shade(col, .55); g.lineWidth = 4; g.beginPath(); g.moveTo(cx - w * .2 + sd * w * .2, top + 4); g.quadraticCurveTo(px, top + 60, cx + w * .2 + sd * w * .2, top + 4); g.stroke();   // the hood's rim at the neck
  if (L.clasp) { g.fillStyle = L.clasp; g.strokeStyle = PLUM; g.lineWidth = 4; g.beginPath(); g.arc(cx + sd * w * .22, top + 26, 12, 0, 6.29); g.fill(); g.stroke(); }
}
function limb(g, x0, y0, a1, a2, l1, l2, w, side) {
  // a1: upper angle from straight down (deg, + = away from body), a2: bend at the joint
  const s = side;
  const x1 = x0 + Math.sin(a1 * D2R) * l1 * s, y1 = y0 + Math.cos(a1 * D2R) * l1;
  const a = a1 + a2;
  const x2 = x1 + Math.sin(a * D2R) * l2 * s, y2 = y1 + Math.cos(a * D2R) * l2;
  g.strokeStyle = PLUM; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke();
  return [x2, y2, a * s];
}
function mitten(g, x, y, s) {            // a round hand with a thumb nub on the body side
  g.fillStyle = PLUM; g.beginPath(); g.arc(x, y, 17, 0, 6.29); g.fill();
  g.beginPath(); g.arc(x - s * 11, y - 13, 8.5, 0, 6.29); g.fill();
}

function watch(g, h, col) {              // a glowing wrist clock (p.watchL / p.watchR = its screen colour): a band across the forearm just above the hand
  const a = h[2] * D2R, x = h[0] - Math.sin(a) * 24, y = h[1] - Math.cos(a) * 24;
  g.save(); g.translate(x, y); g.rotate(-a);
  const gr = g.createRadialGradient(0, 0, 4, 0, 0, 46); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = .55; g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 46, 0, 6.29); g.fill(); g.globalAlpha = 1;
  g.fillStyle = '#1a1424'; g.strokeStyle = PLUM; g.lineWidth = 3; g.beginPath(); g.roundRect(-17, -11, 34, 22, 6); g.fill(); g.stroke();
  g.fillStyle = col; g.beginPath(); g.roundRect(-12, -7, 24, 14, 3); g.fill();
  g.restore();
}
function fist(g, x, y, s, glowCol) {       // a clenched fist (p.fistL / p.fistR = true or a glow colour): a bigger knuckled ball
  if (typeof glowCol === 'string') { const gr = g.createRadialGradient(x, y, 8, x, y, 60); gr.addColorStop(0, glowCol); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 60, 0, 6.29); g.fill(); }
  g.fillStyle = PLUM; g.beginPath(); g.ellipse(x, y, 22, 20, 0, 0, 6.29); g.fill();
  g.strokeStyle = '#5a4a6a'; g.lineWidth = 3; for (const d of [-9, 0, 9]) { g.beginPath(); g.moveTo(x + d, y - 16); g.lineTo(x + d, y - 6); g.stroke(); }
  g.fillStyle = PLUM; g.beginPath(); g.ellipse(x - s * 14, y + 6, 9, 7, 0, 0, 6.29); g.fill();
}

// ---------- props held in a hand (drawn in design units around the hand point) ----------
const PROPS = {
  rusty(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(.2 * s); g.strokeStyle = PLUM; g.lineWidth = 6; g.lineJoin = 'round';   // a cheap rusty, bent sword
    g.fillStyle = '#a88a6a'; g.beginPath(); g.moveTo(-12, -60); g.lineTo(-16, -240); g.quadraticCurveTo(-30, -330, -6, -400); g.lineTo(6, -392); g.quadraticCurveTo(-10, -320, 12, -236); g.lineTo(12, -60); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#7a5a3a'; for (const [rx, ry, r] of [[-4, -120, 7], [2, -190, 9], [-10, -280, 6], [-6, -350, 5]]) { g.beginPath(); g.arc(rx, ry, r, 0, 6.29); g.fill(); }
    g.fillStyle = '#8a7a6a'; g.beginPath(); g.roundRect(-46, -66, 92, 18, 6); g.fill(); g.stroke();
    g.fillStyle = '#5a3a2a'; g.beginPath(); g.roundRect(-9, -48, 18, 66, 6); g.fill(); g.stroke(); g.restore(); },
  shard(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(.2 * s); g.strokeStyle = PLUM; g.lineWidth = 6; g.lineJoin = 'round';   // the snapped-off blade held by its broken end
    g.fillStyle = '#a88a6a'; g.beginPath(); g.moveTo(-12, 30); g.lineTo(-14, -150); g.quadraticCurveTo(-28, -230, -6, -290); g.lineTo(6, -282); g.quadraticCurveTo(-10, -220, 12, -146); g.lineTo(12, 18); g.lineTo(2, 36); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#7a5a3a'; for (const [rx, ry, r] of [[-2, -60, 7], [-8, -170, 6], [-6, -240, 5]]) { g.beginPath(); g.arc(rx, ry, r, 0, 6.29); g.fill(); } g.restore(); },
  hilt(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(.2 * s); g.strokeStyle = PLUM; g.lineWidth = 6; g.lineJoin = 'round';   // the broken handle: a jagged stub of blade
    g.fillStyle = '#a88a6a'; g.beginPath(); g.moveTo(-12, -60); g.lineTo(-13, -130); g.lineTo(-2, -112); g.lineTo(6, -146); g.lineTo(12, -118); g.lineTo(12, -60); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#8a7a6a'; g.beginPath(); g.roundRect(-46, -66, 92, 18, 6); g.fill(); g.stroke();
    g.fillStyle = '#5a3a2a'; g.beginPath(); g.roundRect(-9, -48, 18, 66, 6); g.fill(); g.stroke(); g.restore(); },
  wsword(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(.2 * s);   // the dropped white sword, with a faint glow
    const gl = g.createRadialGradient(0, -250, 10, 0, -250, 220); gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(-220, -470, 440, 440);
    g.strokeStyle = PLUM; g.lineWidth = 6; g.lineJoin = 'round';
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-15, -60); g.lineTo(-15, -420); g.lineTo(0, -476); g.lineTo(15, -420); g.lineTo(15, -60); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#c8ccd8'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -80); g.lineTo(0, -436); g.stroke(); g.strokeStyle = PLUM; g.lineWidth = 6;
    g.fillStyle = '#e4e6ee'; g.beginPath(); g.roundRect(-62, -66, 124, 20, 8); g.fill(); g.stroke();
    g.fillStyle = '#c8ccd8'; g.beginPath(); g.roundRect(-9, -46, 18, 70, 6); g.fill(); g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 32, 14, 0, 6.29); g.fill(); g.stroke(); g.restore(); },
  stoneR(g, x, y, s) { g.save(); g.translate(x, y - 30); g.strokeStyle = PLUM; g.lineWidth = 6; g.lineJoin = 'round';   // the red healing stone held in the hand
    const gl = g.createRadialGradient(0, 0, 4, 0, 0, 90); gl.addColorStop(0, 'rgba(255,120,100,.6)'); gl.addColorStop(1, 'rgba(255,80,60,0)'); g.fillStyle = gl; g.fillRect(-90, -90, 180, 180);
    g.fillStyle = '#ff5a4a'; g.beginPath(); [[0, -40], [28, -22], [32, 10], [12, 40], [-16, 38], [-34, 8], [-26, -26]].forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,240,220,.9)'; g.beginPath(); g.arc(-2, 2, 9, 0, 6.29); g.fill(); g.restore(); },
  torch(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(.12 * s); g.strokeStyle = PLUM; g.lineWidth = 6;      // a burning torch held up: a wooden stick, a wrapped head, a flame
    g.fillStyle = '#7a5232'; g.beginPath(); g.roundRect(-9, -190, 18, 260, 7); g.fill(); g.stroke();
    g.fillStyle = '#4a3a2e'; g.beginPath(); g.roundRect(-16, -236, 32, 56, 8); g.fill(); g.stroke();
    const fl = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(-34 * k, -236); g.bezierCurveTo(-46 * k, -300 * k - 30, -6, -330 * k - 30, 0, -380 * k - 20); g.bezierCurveTo(14, -330 * k - 30, 46 * k, -300 * k - 30, 34 * k, -236); g.closePath(); g.fill(); };
    fl(1, '#ff7a2a'); fl(.8, '#ffb43a'); fl(.55, '#fff0a0'); g.restore(); },
  sword(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(.2 * s); g.strokeStyle = PLUM; g.lineWidth = 6; g.lineJoin = 'round';   // a raised longsword
    g.fillStyle = '#dfe6f0'; g.beginPath(); g.moveTo(-14, -60); g.lineTo(-14, -420); g.lineTo(0, -470); g.lineTo(14, -420); g.lineTo(14, -60); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#9aa6b8'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -80); g.lineTo(0, -430); g.stroke(); g.strokeStyle = PLUM; g.lineWidth = 6;
    g.fillStyle = '#c8a050'; g.beginPath(); g.roundRect(-60, -66, 120, 20, 8); g.fill(); g.stroke();
    g.fillStyle = '#6a4a3a'; g.beginPath(); g.roundRect(-9, -46, 18, 70, 6); g.fill(); g.stroke(); g.fillStyle = '#c8a050'; g.beginPath(); g.arc(0, 32, 14, 0, 6.29); g.fill(); g.stroke(); g.restore(); },
  spear(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(.06 * s); g.strokeStyle = PLUM; g.lineWidth = 6; g.lineJoin = 'round';   // a tall ash spear (Gungnir): shaft through the fist, leaf blade on top
    g.fillStyle = '#8a6a4a'; g.beginPath(); g.roundRect(-8, -560, 16, 860, 7); g.fill(); g.stroke();
    g.strokeStyle = '#c8a050'; g.lineWidth = 5; for (const yy of [-548, -530]) { g.beginPath(); g.moveTo(-9, yy); g.lineTo(9, yy); g.stroke(); }
    g.strokeStyle = PLUM; g.lineWidth = 6; g.fillStyle = '#dfe6f0'; g.beginPath(); g.moveTo(0, -720); g.quadraticCurveTo(30, -640, 14, -566); g.lineTo(-14, -566); g.quadraticCurveTo(-30, -640, 0, -720); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#9aa6b8'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -704); g.lineTo(0, -574); g.stroke(); g.restore(); },
  brush(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(-.5 * s); g.fillStyle = '#9a6a3a'; g.strokeStyle = PLUM; g.lineWidth = 6;
    g.beginPath(); g.roundRect(-6, -70, 12, 90, 5); g.fill(); g.stroke(); g.fillStyle = '#f2e6c8'; g.beginPath(); g.roundRect(-14, -112, 28, 46, 8); g.fill(); g.stroke(); g.restore(); },
  trowel(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(.9 * s); g.fillStyle = '#7a5a3a'; g.strokeStyle = PLUM; g.lineWidth = 6;
    g.beginPath(); g.roundRect(-6, -8, 12, 40, 5); g.fill(); g.stroke(); g.fillStyle = '#b8bcc8'; g.beginPath(); g.moveTo(-22, 30); g.lineTo(22, 30); g.lineTo(0, 86); g.closePath(); g.fill(); g.stroke(); g.restore(); },
  lantern(g, x, y) { g.save(); g.translate(x, y); g.strokeStyle = PLUM; g.lineWidth = 6;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 22); g.stroke();
    const gr = g.createRadialGradient(0, 70, 4, 0, 70, 46); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(1, '#f2a43a');
    g.fillStyle = gr; g.beginPath(); g.roundRect(-30, 22, 60, 90, 14); g.fill(); g.stroke();
    g.fillStyle = '#5a3a28'; g.beginPath(); g.roundRect(-36, 14, 72, 14, 6); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-36, 108, 72, 14, 6); g.fill(); g.stroke(); g.restore(); },
  scroll(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(-.35 * s); g.fillStyle = '#f1e2bd'; g.strokeStyle = PLUM; g.lineWidth = 6;
    g.beginPath(); g.roundRect(-14, -60, 28, 120, 12); g.fill(); g.stroke(); g.fillStyle = '#b8323a'; g.fillRect(-14, -4, 28, 9); g.restore(); },
  pen(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(-.7 * s); g.strokeStyle = PLUM; g.lineWidth = 5; g.fillStyle = '#c99a5a';
    g.beginPath(); g.moveTo(-5, -60); g.lineTo(5, -60); g.lineTo(3, 24); g.lineTo(0, 34); g.lineTo(-3, 24); g.closePath(); g.fill(); g.stroke(); g.restore(); },
  spoon(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(.2 * s); g.strokeStyle = PLUM; g.lineWidth = 6; g.fillStyle = '#a8763e';
    g.beginPath(); g.roundRect(-5, -10, 10, 80, 5); g.fill(); g.stroke(); g.beginPath(); g.ellipse(0, 84, 16, 22, 0, 0, 6.29); g.fill(); g.stroke(); g.restore(); },
  meat(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(-.5 * s); g.strokeStyle = PLUM; g.lineWidth = 6; g.lineJoin = 'round';   // a huge roasted leg on a bone
    g.fillStyle = '#f2ead8'; g.beginPath(); g.roundRect(-10, -10, 20, 70, 8); g.fill(); g.stroke();
    for (const dx of [-12, 12]) { g.beginPath(); g.arc(dx, 62, 13, 0, 6.29); g.fill(); g.stroke(); }
    const gr = g.createLinearGradient(0, -170, 0, 0); gr.addColorStop(0, '#c8703a'); gr.addColorStop(1, '#7a3a22'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(-14, 0); g.bezierCurveTo(-80, -30, -78, -170, 0, -182); g.bezierCurveTo(78, -170, 80, -30, 14, 0); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#e8a060'; g.lineWidth = 5; g.beginPath(); g.moveTo(-36, -120); g.quadraticCurveTo(-30, -150, -8, -160); g.stroke(); g.restore(); },
  scissors(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(-.6 * s); g.strokeStyle = PLUM; g.lineWidth = 5;
    for (const k of [-1, 1]) { g.fillStyle = '#d8dce4'; g.beginPath(); g.moveTo(0, 0); g.lineTo(k * 8, -62); g.lineTo(k * 2, -60); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#e8302a'; g.beginPath(); g.ellipse(k * 12, 14, 10, 13, 0, 0, 6.29); g.fill(); g.stroke(); } g.restore(); },
  pizza(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(-.9 * s); g.strokeStyle = PLUM; g.lineWidth = 5; g.lineJoin = 'round';
    g.fillStyle = '#f4c25a'; g.beginPath(); g.moveTo(0, -70); g.lineTo(-30, 8); g.lineTo(30, 8); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#c8742a'; g.beginPath(); g.roundRect(-34, 2, 68, 14, 7); g.fill(); g.stroke();
    g.fillStyle = '#d8302a'; for (const [a, b] of [[-6, -36], [8, -18], [-12, -10]]) { g.beginPath(); g.arc(a, b, 6, 0, 6.29); g.fill(); } g.restore(); },
  phone(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(-.15 * s); g.strokeStyle = PLUM; g.lineWidth = 6;
    g.fillStyle = '#2c3456'; g.beginPath(); g.roundRect(-20, -46, 40, 74, 8); g.fill(); g.stroke();
    g.fillStyle = '#bfefff'; g.beginPath(); g.roundRect(-13, -38, 26, 56, 4); g.fill(); g.restore(); },
  knife(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(-.25 * s); g.strokeStyle = PLUM; g.lineWidth = 6;
    g.fillStyle = '#5a3a2a'; g.beginPath(); g.roundRect(-9, -14, 18, 50, 6); g.fill(); g.stroke();
    g.fillStyle = '#dfe4f2'; g.beginPath(); g.moveTo(-9, -14); g.lineTo(9, -14); g.lineTo(6, -96); g.quadraticCurveTo(-2, -112, -9, -100); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(3, -22); g.lineTo(2, -88); g.stroke(); g.restore(); },
  knifeB(g, x, y, s) { PROPS.knife(g, x, y, s); g.save(); g.translate(x, y); g.rotate(-.25 * s); g.fillStyle = '#c8102e';      // the knife, bloody
    g.beginPath(); g.moveTo(-8, -60); g.quadraticCurveTo(0, -48, 7, -64); g.lineTo(6, -96); g.quadraticCurveTo(-2, -112, -9, -100); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(-4, -40, 3.5, 7, 0, 0, 6.29); g.fill(); g.beginPath(); g.ellipse(3, -30, 2.5, 5, 0, 0, 6.29); g.fill(); g.restore(); },
  keys(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(.3 * s); g.strokeStyle = PLUM; g.lineWidth = 5;            // a ring with two keys and a tag
    g.beginPath(); g.arc(0, -10, 14, 0, 6.29); g.stroke(); g.fillStyle = '#e8c048';
    for (const [dx, a] of [[-6, -.4], [8, .5]]) { g.save(); g.translate(dx, 0); g.rotate(a); g.beginPath(); g.roundRect(-5, 0, 10, 44, 3); g.fill(); g.stroke(); g.fillRect(4, 26, 8, 5); g.fillRect(4, 36, 6, 5); g.restore(); }
    g.fillStyle = '#f4efe2'; g.beginPath(); g.roundRect(-30, -40, 26, 18, 3); g.fill(); g.stroke(); g.restore(); },
  bat(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(-.3 * s); g.strokeStyle = PLUM; g.lineWidth = 6;      // a wooden baseball bat, held at the grip
    g.fillStyle = '#c8945a'; g.beginPath(); g.moveTo(-6, 30); g.lineTo(6, 30); g.lineTo(15, -120); g.quadraticCurveTo(0, -140, -15, -120); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#3a2a2a'; g.beginPath(); g.roundRect(-8, 2, 16, 34, 5); g.fill(); g.stroke(); g.restore(); },
  shovel(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(.35 * s); g.strokeStyle = PLUM; g.lineWidth = 6;
    g.fillStyle = '#8a5a3a'; g.beginPath(); g.roundRect(-6, -120, 12, 190, 5); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(-18, -132, 36, 14, 6); g.fill(); g.stroke();
    g.fillStyle = '#a8aec8'; g.beginPath(); g.moveTo(-24, 66); g.lineTo(24, 66); g.lineTo(22, 130); g.quadraticCurveTo(0, 156, -22, 130); g.closePath(); g.fill(); g.stroke(); g.restore(); },
  gun(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(-.1 * s); g.scale(s, 1); g.strokeStyle = PLUM; g.lineWidth = 6; g.lineJoin = 'round';   // a plain dark pistol, muzzle outward
    g.fillStyle = '#3a3c4a'; g.beginPath(); g.moveTo(-10, -26); g.lineTo(74, -26); g.lineTo(74, -6); g.lineTo(14, -6); g.lineTo(10, 30); g.lineTo(-12, 30); g.lineTo(-8, -6); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#6a6e84'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -18); g.lineTo(66, -18); g.stroke(); g.restore(); },
  wallet(g, x, y, s) { g.save(); g.translate(x, y - 10); g.rotate(-.15 * s); g.strokeStyle = PLUM; g.lineWidth = 5; g.fillStyle = '#7a4a2a'; g.beginPath(); g.roundRect(-30, -22, 60, 40, 6); g.fill(); g.stroke(); g.strokeStyle = '#a86a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-24, -4); g.lineTo(24, -4); g.stroke(); g.restore(); },
  walletOpen(g, x, y, s) { g.save(); g.translate(x, y - 30); g.rotate(-.1 * s); g.strokeStyle = PLUM; g.lineWidth = 5;
    for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#5ab86a' : '#6ac87a'; g.beginPath(); g.roundRect(-34 + k * 4, -46 - k * 6, 64, 34, 4); g.fill(); g.stroke(); }
    g.fillStyle = '#2a7a3a'; g.font = '900 22px sans-serif'; g.textAlign = 'center'; g.fillText('$', 6, -60);
    g.fillStyle = '#7a4a2a'; g.beginPath(); g.roundRect(-40, -16, 80, 40, 6); g.fill(); g.stroke(); g.restore(); },
  paper(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(-.12 * s); g.strokeStyle = PLUM; g.lineWidth = 5;            // a sheet held up: a form with lines
    g.fillStyle = '#f4efe2'; g.beginPath(); g.roundRect(-46, -128, 92, 120, 4); g.fill(); g.stroke();
    g.fillStyle = '#2a2a3a'; g.fillRect(-34, -116, 68, 8); g.fillStyle = '#9a96a8'; for (let k = 0; k < 6; k++) g.fillRect(-34, -98 + k * 13, k % 2 ? 50 : 68, 4);
    g.fillStyle = '#c84a4a'; g.beginPath(); g.arc(26, -26, 10, 0, 6.29); g.fill(); g.restore(); },
  syringeR(g, x, y, s) { PROPS.syringe(g, x, y, s, '#e02a2a'); },
  syringeB(g, x, y, s) { PROPS.syringe(g, x, y, s, '#2a6ae0'); },
  syringe(g, x, y, s, lab) { if (typeof lab !== 'string') lab = '#2a6ae0'; g.save(); g.translate(x, y); g.rotate(-.9 * s); g.strokeStyle = PLUM; g.lineWidth = 5;   // a small syringe, needle up, a coloured label
    g.fillStyle = '#e8f4fa'; g.beginPath(); g.roundRect(-10, -60, 20, 80, 4); g.fill(); g.stroke();
    g.fillStyle = lab; g.fillRect(-9, -40, 18, 26); g.fillStyle = '#c8d4dc'; g.fillRect(-14, 18, 28, 8); g.fillRect(-4, 24, 8, 26); g.fillRect(-14, 48, 28, 6);
    g.strokeStyle = '#8a96a8'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -60); g.lineTo(0, -92); g.stroke(); g.restore(); },
  book(g, x, y, s) { g.save(); g.translate(x, y - 40); g.strokeStyle = PLUM; g.lineWidth = 6; g.lineJoin = 'round';   // an open picture book held up, a wolf on the page
    g.fillStyle = '#e8483a'; g.beginPath(); g.roundRect(-112, -84, 224, 140, 8); g.fill(); g.stroke();
    g.fillStyle = '#fbf6e8'; g.beginPath(); g.roundRect(-104, -78, 102, 126, 4); g.fill(); g.stroke(); g.beginPath(); g.roundRect(2, -78, 102, 126, 4); g.fill(); g.stroke();
    g.fillStyle = '#7a7a8a'; g.beginPath(); g.moveTo(-86, 20); g.lineTo(-74, -36); g.lineTo(-62, -14); g.lineTo(-44, -14); g.lineTo(-32, -38); g.lineTo(-22, 18); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = PLUM; g.beginPath(); g.arc(-62, -2, 4, 0, 6.29); g.arc(-42, -2, 4, 0, 6.29); g.fill();
    g.fillStyle = '#2a2a3a'; g.font = '900 34px sans-serif'; g.textAlign = 'center'; g.fillText('DOG', 53, 0); g.restore(); },
  mug(g, x, y, s) { g.save(); g.translate(x, y); g.strokeStyle = PLUM; g.lineWidth = 6; g.fillStyle = '#f4f0e8';
    g.beginPath(); g.roundRect(-24, -46, 48, 56, 6); g.fill(); g.stroke(); g.beginPath(); g.arc(28 * s, -18, 14, -1.4, 1.4); g.stroke();
    g.fillStyle = '#6a3a1a'; g.fillRect(-20, -42, 40, 8); g.restore(); },
  notebook(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(-.1 * s); g.strokeStyle = PLUM; g.lineWidth = 6;   // a thick spiral notebook
    g.fillStyle = '#2a6ab8'; g.beginPath(); g.roundRect(-52, -136, 104, 136, 6); g.fill(); g.stroke();
    g.fillStyle = '#f4efe2'; g.fillRect(-36, -116, 60, 26); g.strokeStyle = '#d8dce8'; g.lineWidth = 4; for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(-52, -122 + k * 16, 6, 0, 6.29); g.stroke(); } g.restore(); },
  flashlight(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(-1.2 * s); g.strokeStyle = PLUM; g.lineWidth = 6;
    g.fillStyle = '#3a3e58'; g.beginPath(); g.roundRect(-10, -20, 20, 60, 6); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(-15, -44, 30, 26, 6); g.fill(); g.stroke(); g.fillStyle = '#fff6d0'; g.fillRect(-11, -46, 22, 6); g.restore(); },
  mic(g, x, y, s) { g.save(); g.translate(x, y); g.rotate(.35 * s); g.strokeStyle = PLUM; g.lineWidth = 6;      // a reporter's microphone held up: handle, a red flag, the grille ball
    g.fillStyle = '#2a2a34'; g.beginPath(); g.roundRect(-9, -40, 18, 80, 6); g.fill(); g.stroke();
    g.fillStyle = '#e8302a'; g.beginPath(); g.roundRect(-16, -62, 32, 26, 4); g.fill(); g.stroke();
    g.fillStyle = '#b8bcc8'; g.beginPath(); g.arc(0, -84, 22, 0, 6.29); g.fill(); g.stroke();
    g.strokeStyle = '#8a8ea0'; g.lineWidth = 3; for (const d of [-10, 0, 10]) { g.beginPath(); g.moveTo(d, -104); g.lineTo(d, -64); g.stroke(); } g.restore(); },
};

// ---------- hats ----------
let SIDE = 0;                                          // the current card's side turn (-1..1), read by hat()
function hat(g, kind, w, h, look, lit) {
  g.strokeStyle = PLUM; g.lineWidth = OUT - 1; g.lineJoin = 'round'; g.lineCap = 'round';
  if (kind === 'sarik' || kind === 'sarik-big') {     // wrapped white turban around a red felt crown
    const big = kind === 'sarik-big', tw = w * (big ? 1.12 : .98), th = h * (big ? .66 : .46), y0 = -h * .4, cy = y0 - th * .42;
    g.fillStyle = '#c23a40'; g.beginPath(); g.ellipse(0, cy - th * .5, tw * .2, th * .26, 0, 0, 6.29); g.fill(); g.stroke();
    g.fillStyle = '#e25a56'; g.beginPath(); g.ellipse(lit * tw * .05, cy - th * .58, tw * .09, th * .09, 0, 0, 6.29); g.fill();
    const wrap = () => { g.beginPath(); g.ellipse(0, cy, tw / 2, th * .58, 0, 0, 6.29); };
    shaded(g, wrap, { cx: 0, cy, w: tw, h: th * 1.16 }, '#ffffff', look.hatShade || '#cfc8dc', { lit, blur: 16, push: .11, lift: .1 });
    g.save(); wrap(); g.clip();
    g.strokeStyle = '#6f6488'; g.lineWidth = 4.2;                             // the cloth is wound from both sides and crosses at the front (thin dark lines: drawn, not shaded)
    const n = big ? 4 : 3;
    for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
      const yy = cy + th * (.52 - k * (big ? .27 : .34));
      g.beginPath(); g.moveTo(s * tw * .56, yy - th * .34); g.quadraticCurveTo(s * tw * .3, yy - th * .3, s * tw * .03 * (k % 2 ? 1 : -1), yy); g.stroke();
    }
    g.restore();
    g.strokeStyle = PLUM; g.lineWidth = OUT - 1; wrap(); g.stroke();
  } else if (kind === 'kulah') {                       // short felt cap of a builder
    const col = look.hatColor || '#8a5a3a';
    const cap = () => { g.beginPath(); g.moveTo(-w * .44, -h * .4); g.quadraticCurveTo(-w * .4, -h * .92, 0, -h * .94); g.quadraticCurveTo(w * .4, -h * .92, w * .44, -h * .4); g.closePath(); };
    shaded(g, cap, { cx: 0, cy: -h * .67, w: w * .88, h: h * .54 }, shade(col, 1.12), shade(col, .7), { lit, blur: 12, push: .14, lift: .12 });
    g.strokeStyle = PLUM; cap(); g.stroke();
    g.fillStyle = shade(col, .62); g.beginPath(); g.roundRect(-w * .48, -h * .47, w * .96, h * .11, 12); g.fill(); g.stroke();
    g.strokeStyle = shade(col, 1.35); g.lineWidth = 3; g.setLineDash([9, 9]); g.beginPath(); g.moveTo(-w * .42, -h * .415); g.lineTo(w * .42, -h * .415); g.stroke(); g.setLineDash([]);
  } else if (kind === 'cook') {                        // a toque: puffy top, straight band
    const o = -h * .1;
    const puff = () => { g.beginPath(); g.moveTo(-w * .3, o - h * .5); g.bezierCurveTo(-w * .62, o - h * .62, -w * .46, o - h * 1.12, -w * .12, o - h * .98);
      g.bezierCurveTo(-w * .04, o - h * 1.2, w * .22, o - h * 1.18, w * .2, o - h * .98); g.bezierCurveTo(w * .5, o - h * 1.1, w * .6, o - h * .62, w * .3, o - h * .5); g.closePath(); };
    shaded(g, puff, { cx: 0, cy: o - h * .82, w: w * .96, h: h * .62 }, '#ffffff', '#d2ccdc', { lit, blur: 12, push: .12, lift: .1 });
    g.strokeStyle = PLUM; puff(); g.stroke();
    g.fillStyle = '#f6f3ee'; g.beginPath(); g.roundRect(-w * .33, o - h * .56, w * .66, h * .24, 10); g.fill(); g.stroke();
    g.strokeStyle = '#8f86a6'; g.lineWidth = 3.6; for (const x of [-.16, 0, .16]) { g.beginPath(); g.moveTo(w * x, o - h * .52); g.lineTo(w * x, o - h * .36); g.stroke(); }
  } else if (kind === 'hair' && Math.abs(SIDE) > .55) {   // the crop in profile: hair over the crown and the back of the head, a fringe at the front
    const col = look.hairColor || '#3a2630', d = SIDE < 0 ? -1 : 1;
    const cap = () => { g.beginPath(); g.moveTo(d * w * .36, -h * .36);
      g.bezierCurveTo(d * w * .3, -h * .62, -d * w * .3, -h * .7, -d * w * .52, -h * .22);
      g.bezierCurveTo(-d * w * .58, h * .02, -d * w * .52, h * .22, -d * w * .4, h * .34);
      g.quadraticCurveTo(-d * w * .24, h * .3, -d * w * .16, h * .14); g.quadraticCurveTo(-d * w * .1, -h * .06, -d * w * .02, -h * .16);
      g.lineTo(d * w * .06, -h * .3); g.lineTo(d * w * .14, -h * .24); g.lineTo(d * w * .22, -h * .36); g.lineTo(d * w * .3, -h * .28); g.closePath(); };
    shaded(g, cap, { cx: -d * w * .1, cy: -h * .2, w: w * 1.0, h: h * .9 }, shade(col, 1.3), shade(col, .72), { lit, blur: 12, push: .14, lift: .12 });
    g.strokeStyle = shade(col, 1.7); g.lineWidth = 3.4;
    for (const [x0, y0, x1, y1] of [[-.3, -.5, -.42, -.2], [-.05, -.56, -.25, -.3], [.18, -.5, .02, -.36]]) { g.beginPath(); g.moveTo(d * w * x0, h * y0); g.quadraticCurveTo(d * w * (x0 + x1) / 2 - d * w * .04, h * (y0 + y1) / 2, d * w * x1, h * y1); g.stroke(); }
    g.strokeStyle = PLUM; g.lineWidth = OUT - 1; cap(); g.stroke();
  } else if (kind === 'hair') {                        // a short messy crop: a cap of hair with a jagged fringe, sideburns to the ears
    const col = look.hairColor || '#3a2630';
    const cap = () => { g.beginPath(); g.moveTo(-w * .5, -h * .04);
      g.bezierCurveTo(-w * .57, -h * .52, -w * .25, -h * .64, 0, -h * .62); g.bezierCurveTo(w * .3, -h * .64, w * .6, -h * .5, w * .5, -h * .06);
      g.quadraticCurveTo(w * .44, -h * .3, w * .32, -h * .31); g.lineTo(w * .22, -h * .41); g.lineTo(w * .1, -h * .32); g.lineTo(-w * .04, -h * .43);
      g.lineTo(-w * .17, -h * .32); g.lineTo(-w * .3, -h * .4); g.quadraticCurveTo(-w * .44, -h * .28, -w * .5, -h * .04); g.closePath(); };
    shaded(g, cap, { cx: 0, cy: -h * .4, w: w * 1.04, h: h * .52 }, shade(col, 1.3), shade(col, .72), { lit, blur: 12, push: .14, lift: .12 });
    g.strokeStyle = shade(col, 1.7); g.lineWidth = 3.4;                       // a few strands, lighter than the ink
    for (const [x0, x1] of [[-.3, -.12], [-.08, .06], [.14, .28]]) { g.beginPath(); g.moveTo(w * x0, -h * .55); g.quadraticCurveTo(w * (x0 + x1) / 2, -h * .5, w * x1, -h * .42); g.stroke(); }
    g.strokeStyle = PLUM; g.lineWidth = OUT - 1; cap(); g.stroke();
  } else if (kind === 'long') {                        // long hair seen from the front: a mass BEHIND the head down to the shoulders
    const col = look.hairColor || '#7a3a2a';            // (look.hatBack = true; the fringe on top is the 'hair' cap, drawn after the face)
    const mass = () => { g.beginPath(); g.moveTo(-w * .5, -h * .1); g.bezierCurveTo(-w * .62, -h * .7, w * .62, -h * .7, w * .5, -h * .1);
      g.bezierCurveTo(w * .62, h * .4, w * .6, h * .78, w * .46, h * .9); g.quadraticCurveTo(0, h * .98, -w * .46, h * .9); g.bezierCurveTo(-w * .6, h * .78, -w * .62, h * .4, -w * .5, -h * .1); g.closePath(); };
    shaded(g, mass, { cx: 0, cy: h * .15, w: w * 1.2, h: h * 1.5 }, shade(col, 1.25), shade(col, .7), { lit, blur: 14, push: .12, lift: .1 });
    g.strokeStyle = PLUM; mass(); g.stroke();
  } else if (kind === 'wavy') {                        // long wavy hair (back mass, look.hatBack = true): to below the shoulders, scalloped
    const col = look.hairColor || '#5a2a2a', P = [];
    for (let i = 0; i <= 64; i++) {                       // round the outline: crown arc, wavy sides, a scalloped hem
      const u = i / 64, a = Math.PI * (1 + u);            // top half: angle PI..2PI
      if (u <= 1) P.push([Math.cos(a) * w * .6, -h * .12 + Math.sin(a) * h * .6]);
    }
    const side = s => { const Q = []; for (let k = 0; k <= 12; k++) { const v = k / 12; Q.push([s * (w * (.6 + .06 * v) + Math.sin(v * 9) * w * .035), -h * .12 + v * h * 1.12]); } return Q; };
    const R = side(1), Lf = side(-1).reverse();
    const hem = []; for (let k = 1; k < 8; k++) { const x = w * .7 - k * w * 1.4 / 8; hem.push([x * .94, h * 1.0 + (k % 2 ? h * .08 : -h * .02)]); }
    const pts = [...P, ...R, ...hem, ...Lf];
    const mass = () => { g.beginPath(); pts.forEach(([x, y], i) => { const q = pts[(i + 1) % pts.length], m = [(x + q[0]) / 2, (y + q[1]) / 2]; i ? g.quadraticCurveTo(x, y, m[0], m[1]) : g.moveTo(m[0], m[1]); }); g.closePath(); };
    shaded(g, mass, { cx: 0, cy: h * .4, w: w * 1.4, h: h * 1.7 }, shade(col, 1.25), shade(col, .68), { lit, blur: 16, push: .12, lift: .1 });
    g.strokeStyle = shade(col, 1.7); g.lineWidth = 3.4;
    for (const s of [-1, 1]) for (const o of [.5, .6]) { g.beginPath(); g.moveTo(s * w * o, h * .1); g.bezierCurveTo(s * w * (o + .06), h * .4, s * w * (o - .05), h * .6, s * w * (o + .03), h * .9); g.stroke(); }
    g.strokeStyle = PLUM; g.lineWidth = OUT - 1; mass(); g.stroke();
  } else if (kind === 'wavyFront') {                   // the front of the wavy hair: a cap with a side parting and locks down the cheeks
    const col = look.hairColor || '#5a2a2a';
    const cap = () => { g.beginPath();
      g.moveTo(-w * .53, h * .42);
      g.bezierCurveTo(-w * .62, -h * .2, -w * .45, -h * .62, -w * .02, -h * .64);
      g.bezierCurveTo(w * .45, -h * .64, w * .64, -h * .2, w * .53, h * .4);
      g.quadraticCurveTo(w * .47, h * .2, w * .43, -h * .02);                       // right lock's inner edge
      g.bezierCurveTo(w * .38, -h * .3, w * .2, -h * .4, w * .1, -h * .43);         // the parting
      g.bezierCurveTo(-w * .1, -h * .36, -w * .34, -h * .3, -w * .44, -h * .02);    // the fringe sweeps to the left
      g.quadraticCurveTo(-w * .48, h * .2, -w * .53, h * .42); g.closePath(); };
    shaded(g, cap, { cx: 0, cy: -h * .2, w: w * 1.1, h: h * 1.1 }, shade(col, 1.3), shade(col, .72), { lit, blur: 12, push: .14, lift: .12 });
    g.strokeStyle = shade(col, 1.75); g.lineWidth = 3.4;
    for (const [x0, y0, x1, y1] of [[.08, -.56, -.3, -.3], [.0, -.5, -.36, -.12], [.2, -.55, .4, -.2], [.46, .0, .5, .3], [-.48, .0, -.5, .3]]) {
      g.beginPath(); g.moveTo(w * x0, h * y0); g.quadraticCurveTo(w * (x0 + x1) / 2 + w * .04, h * (y0 + y1) / 2, w * x1, h * y1); g.stroke(); }
    g.strokeStyle = PLUM; g.lineWidth = OUT - 1; cap(); g.stroke();
  } else if (kind === 'police') {                      // a peaked police cap: navy crown, black visor, a gold badge
    const col = look.hatColor || '#2c3a6a';
    const top = () => { g.beginPath(); g.moveTo(-w * .46, -h * .42); g.quadraticCurveTo(-w * .62, -h * .86, -w * .1, -h * .9); g.quadraticCurveTo(w * .5, -h * .92, w * .56, -h * .7); g.quadraticCurveTo(w * .5, -h * .5, w * .46, -h * .42); g.closePath(); };
    shaded(g, top, { cx: 0, cy: -h * .66, w: w * 1.1, h: h * .5 }, shade(col, 1.25), shade(col, .7), { lit, blur: 12, push: .14, lift: .12 });
    g.strokeStyle = PLUM; top(); g.stroke();
    g.fillStyle = shade(col, .55); g.beginPath(); g.roundRect(-w * .47, -h * .5, w * .94, h * .1, 10); g.fill(); g.stroke();
    g.fillStyle = '#2a2436'; g.beginPath(); g.moveTo(-w * .46, -h * .41); g.quadraticCurveTo(0, -h * .3, w * .46, -h * .41); g.lineTo(w * .4, -h * .44); g.lineTo(-w * .4, -h * .44); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#f0c455'; g.beginPath(); g.moveTo(0, -h * .76); g.lineTo(w * .07, -h * .66); g.lineTo(0, -h * .56); g.lineTo(-w * .07, -h * .66); g.closePath(); g.fill(); g.lineWidth = 4; g.stroke();
  } else if (kind === 'nemes') {                       // a pharaoh's striped head-cloth: a cap, a gold brow band, lappets down to the shoulders, a cobra
    const gold = look.hatGold || '#efc24a', blue = look.hatColor || '#2e56b0';
    const stripes = (path, x0, y0, x1, y1, step) => { path(); g.save(); g.clip(); g.fillStyle = gold; g.fillRect(x0, y0, x1 - x0, y1 - y0);
      g.fillStyle = blue; for (let y = y0; y < y1; y += step * 2) g.fillRect(x0, y, x1 - x0, step); g.restore(); };
    for (const s of [-1, 1]) {
      const lap = () => { g.beginPath(); g.moveTo(s * w * .45, -h * .3); g.lineTo(s * w * .6, -h * .26); g.quadraticCurveTo(s * w * .66, h * .2, s * w * .76, h * .62);
        g.lineTo(s * w * .5, h * .72); g.quadraticCurveTo(s * w * .45, h * .3, s * w * .43, h * .02); g.closePath(); };
      stripes(lap, -w, -h * .4, w, h * .8, h * .07); g.strokeStyle = PLUM; g.lineWidth = OUT - 1; lap(); g.stroke();
    }
    const cap = () => { g.beginPath(); g.moveTo(-w * .58, -h * .2); g.bezierCurveTo(-w * .62, -h * .8, w * .62, -h * .8, w * .58, -h * .2);
      g.quadraticCurveTo(0, -h * .36, -w * .58, -h * .2); g.closePath(); };
    stripes(cap, -w, -h, w, -h * .1, h * .065); g.strokeStyle = PLUM; g.lineWidth = OUT - 1; cap(); g.stroke();
    g.fillStyle = gold; g.beginPath(); g.moveTo(-w * .58, -h * .2); g.quadraticCurveTo(0, -h * .36, w * .58, -h * .2); g.lineTo(w * .56, -h * .27);
    g.quadraticCurveTo(0, -h * .44, -w * .56, -h * .27); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke();
    g.fillStyle = gold; g.beginPath(); g.moveTo(0, -h * .58); g.quadraticCurveTo(w * .07, -h * .5, w * .03, -h * .36); g.lineTo(-w * .03, -h * .36); g.quadraticCurveTo(-w * .07, -h * .5, 0, -h * .58); g.fill(); g.lineWidth = 5; g.stroke();
    g.fillStyle = '#d8323a'; g.beginPath(); g.arc(0, -h * .47, w * .018, 0, 6.29); g.fill();
  } else if (kind === 'pschent') {                     // the double crown: the white crown of the south inside the red crown of the north
    const white = () => { g.beginPath(); g.moveTo(-w * .26, -h * .5); g.bezierCurveTo(-w * .3, -h * .9, -w * .16, -h * 1.12, -w * .06, -h * 1.3);
      g.quadraticCurveTo(0, -h * 1.42, w * .06, -h * 1.3); g.bezierCurveTo(w * .16, -h * 1.12, w * .3, -h * .9, w * .26, -h * .5); g.closePath(); };
    shaded(g, white, { cx: 0, cy: -h * .9, w: w * .6, h: h * .9 }, '#ffffff', '#d4cce0', { lit, blur: 12, push: .14, lift: .1 });
    g.strokeStyle = PLUM; g.lineWidth = OUT - 1; white(); g.stroke();
    const red = () => { g.beginPath(); g.moveTo(-w * .54, -h * .22); g.lineTo(-w * .5, -h * .7); g.lineTo(-w * .22, -h * .7); g.lineTo(-w * .2, -h * .62);
      g.quadraticCurveTo(0, -h * .56, w * .2, -h * .62); g.lineTo(w * .3, -h * .66); g.lineTo(w * .38, -h * 1.12); g.lineTo(w * .5, -h * 1.12); g.lineTo(w * .54, -h * .22);
      g.quadraticCurveTo(0, -h * .34, -w * .54, -h * .22); g.closePath(); };
    shaded(g, red, { cx: 0, cy: -h * .55, w: w * 1.1, h: h * .8 }, '#d8384a', '#8e1e34', { lit, blur: 12, push: .14, lift: .1 });
    g.strokeStyle = PLUM; red(); g.stroke();
    g.strokeStyle = '#efc24a'; g.lineWidth = 7; g.beginPath(); g.moveTo(-w * .3, -h * .6); g.bezierCurveTo(-w * .44, -h * .84, -w * .2, -h * 1.0, -w * .22, -h * .82); g.stroke();
    g.fillStyle = '#efc24a'; g.strokeStyle = PLUM; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -h * .62); g.quadraticCurveTo(w * .07, -h * .52, w * .03, -h * .38); g.lineTo(-w * .03, -h * .38); g.quadraticCurveTo(-w * .07, -h * .52, 0, -h * .62); g.fill(); g.stroke();
  } else if (kind === 'bob') {                         // an Egyptian wig, straight-cut at the jaw (look.hatBack = true; 'bobFront' adds the fringe)
    const col = look.hairColor || '#1e1a2c';
    const mass = () => { g.beginPath(); g.moveTo(-w * .6, h * .5); g.bezierCurveTo(-w * .7, -h * .2, -w * .5, -h * .72, 0, -h * .7);
      g.bezierCurveTo(w * .5, -h * .72, w * .7, -h * .2, w * .6, h * .5); g.closePath(); };
    shaded(g, mass, { cx: 0, cy: 0, w: w * 1.3, h: h * 1.3 }, shade(col, 1.5), shade(col, .8), { lit, blur: 14, push: .12, lift: .1 });
    g.strokeStyle = shade(col, 2.2); g.lineWidth = 3; for (let x = -.5; x <= .5; x += .125) { g.beginPath(); g.moveTo(w * x * .9, -h * .3); g.lineTo(w * x * 1.15, h * .48); g.stroke(); }
    g.strokeStyle = PLUM; g.lineWidth = OUT - 1; mass(); g.stroke();
  } else if (kind === 'bobFront') {
    const col = look.hairColor || '#1e1a2c';
    const cap = () => { g.beginPath(); g.moveTo(-w * .55, -h * .02); g.bezierCurveTo(-w * .6, -h * .66, w * .6, -h * .66, w * .55, -h * .02);
      g.lineTo(w * .4, -h * .04); g.lineTo(w * .4, -h * .3); g.lineTo(-w * .4, -h * .3); g.lineTo(-w * .4, -h * .04); g.closePath(); };
    shaded(g, cap, { cx: 0, cy: -h * .3, w: w * 1.1, h: h * .7 }, shade(col, 1.5), shade(col, .8), { lit, blur: 12, push: .12, lift: .1 });
    g.strokeStyle = PLUM; g.lineWidth = OUT - 1; cap(); g.stroke();
    if (look.hatColor) { g.fillStyle = look.hatColor; g.beginPath(); g.moveTo(-w * .52, -h * .32); g.quadraticCurveTo(0, -h * .5, w * .52, -h * .32); g.lineTo(w * .5, -h * .4); g.quadraticCurveTo(0, -h * .58, -w * .5, -h * .4); g.closePath(); g.fill(); g.lineWidth = 5; g.stroke();
      g.beginPath(); g.arc(0, -h * .47, w * .04, 0, 6.29); g.fillStyle = '#3ab0c8'; g.fill(); g.stroke(); }
  } else if (kind === 'wide') {                        // the wanderer's hat: a dented, slouched crown and a very wide drooping brim
    const col = look.hatColor || '#5a5f70';
    const crown = () => { g.beginPath(); g.moveTo(-w * .4, -h * .34); g.bezierCurveTo(-w * .46, -h * .78, -w * .26, -h * 1.02, -w * .02, -h * .98);
      g.quadraticCurveTo(w * .06, -h * .88, w * .14, -h * .97); g.bezierCurveTo(w * .36, -h * .96, w * .46, -h * .74, w * .4, -h * .34); g.closePath(); };
    shaded(g, crown, { cx: 0, cy: -h * .64, w: w * .86, h: h * .66 }, shade(col, 1.12), shade(col, .68), { lit, blur: 12, push: .14, lift: .12 });
    g.strokeStyle = PLUM; g.lineWidth = OUT - 1; crown(); g.stroke();
    g.fillStyle = shade(col, .55); g.beginPath(); g.roundRect(-w * .41, -h * .46, w * .82, h * .1, 6); g.fill(); g.stroke();
    const brim = () => { g.beginPath(); g.moveTo(-w * .92, -h * .2); g.bezierCurveTo(-w * .78, -h * .44, -w * .3, -h * .46, 0, -h * .45);
      g.bezierCurveTo(w * .3, -h * .46, w * .78, -h * .44, w * .92, -h * .2); g.bezierCurveTo(w * .7, -h * .3, w * .3, -h * .34, 0, -h * .33);
      g.bezierCurveTo(-w * .3, -h * .34, -w * .7, -h * .3, -w * .92, -h * .2); g.closePath(); };
    shaded(g, brim, { cx: 0, cy: -h * .36, w: w * 1.84, h: h * .26 }, shade(col, 1.02), shade(col, .62), { lit, blur: 10, push: .12, lift: .1 });
    g.strokeStyle = PLUM; g.lineWidth = OUT - 1; brim(); g.stroke();
  } else if (kind === 'fedora') {                      // a 1920s felt hat with a band and a wide brim
    const col = look.hatColor || '#c8b48a';
    const crown = () => { g.beginPath(); g.moveTo(-w * .4, -h * .36); g.bezierCurveTo(-w * .42, -h * .8, -w * .2, -h * .86, 0, -h * .74); g.bezierCurveTo(w * .2, -h * .86, w * .42, -h * .8, w * .4, -h * .36); g.closePath(); };
    shaded(g, crown, { cx: 0, cy: -h * .58, w: w * .8, h: h * .5 }, shade(col, 1.1), shade(col, .7), { lit, blur: 12, push: .14, lift: .12 });
    g.strokeStyle = PLUM; g.lineWidth = OUT - 1; crown(); g.stroke();
    g.fillStyle = shade(col, .5); g.beginPath(); g.roundRect(-w * .41, -h * .46, w * .82, h * .1, 6); g.fill(); g.stroke();
    g.fillStyle = shade(col, .95); g.beginPath(); g.ellipse(0, -h * .36, w * .66, h * .08, 0, 0, 6.29); g.fill(); g.stroke();
  } else if (kind === 'anubis' || kind === 'anubisFront') {   // a jackal mask in profile, drawn OVER the face (the embalmer, the judge)
    if (kind === 'anubis') return;
    const dir = look._dir || 1, gold = '#efc24a', blue = '#2e56b0', blk = '#2a2440';
    g.save(); g.scale(dir, 1);
    for (const s of [-1, 1]) { const lap = () => { g.beginPath(); g.moveTo(s * w * .4, -h * .1); g.lineTo(s * w * .56, -h * .06); g.lineTo(s * w * .62, h * .66); g.lineTo(s * w * .4, h * .7); g.closePath(); };
      lap(); g.save(); g.clip(); g.fillStyle = gold; g.fillRect(-w, -h, w * 2, h * 2); g.fillStyle = blue; for (let y = -h * .1; y < h * .8; y += h * .14) g.fillRect(-w, y, w * 2, h * .07); g.restore(); g.strokeStyle = PLUM; g.lineWidth = OUT - 1; lap(); g.stroke(); }
    const head = () => { g.beginPath(); g.moveTo(-w * .46, h * .36);
      g.bezierCurveTo(-w * .62, -h * .1, -w * .4, -h * .5, -w * .12, -h * .52);
      g.lineTo(-w * .2, -h * 1.12); g.lineTo(w * .06, -h * .62);                   // the back ear
      g.lineTo(w * .1, -h * 1.18); g.lineTo(w * .3, -h * .5);                       // the front ear
      g.quadraticCurveTo(w * .46, -h * .3, w * .62, -h * .16); g.lineTo(w * .98, -h * .02);   // brow ridge down the long muzzle
      g.quadraticCurveTo(w * 1.04, h * .1, w * .9, h * .14); g.lineTo(w * .52, h * .2);
      g.quadraticCurveTo(w * .3, h * .5, -w * .46, h * .36); g.closePath(); };
    shaded(g, head, { cx: w * .2, cy: -h * .2, w: w * 1.5, h: h * 1.4 }, shade(blk, 1.5), blk, { lit: lit * dir, blur: 14, push: .12, lift: .1 });
    g.strokeStyle = PLUM; g.lineWidth = OUT - 1; head(); g.stroke();
    g.strokeStyle = '#4a4070'; g.lineWidth = 4; for (const [x0, x1] of [[-.12, .02], [.12, .24]]) { g.beginPath(); g.moveTo(w * x0, -h * .6); g.lineTo(w * (x0 + x1) / 2 - w * .02, -h * .92); g.stroke(); }
    g.fillStyle = '#ffffff'; g.strokeStyle = gold; g.lineWidth = 6; g.beginPath(); g.moveTo(w * .22, -h * .2); g.quadraticCurveTo(w * .36, -h * .3, w * .5, -h * .18); g.quadraticCurveTo(w * .36, -h * .12, w * .22, -h * .2); g.fill(); g.stroke();
    g.fillStyle = PLUM; g.beginPath(); g.arc(w * .38, -h * .19, w * .035, 0, 6.29); g.fill();
    g.strokeStyle = gold; g.lineWidth = 7; g.beginPath(); g.moveTo(w * .5, -h * .18); g.lineTo(w * .62, -h * .1); g.stroke();
    g.fillStyle = gold; g.strokeStyle = PLUM; g.lineWidth = 5; g.beginPath(); g.moveTo(-w * .5, h * .32); g.quadraticCurveTo(0, h * .5, w * .46, h * .24); g.lineTo(w * .44, h * .34); g.quadraticCurveTo(0, h * .62, -w * .5, h * .44); g.closePath(); g.fill(); g.stroke();
    g.restore();
  } else if (kind === 'helm') {                        // a knight's steel helmet: a round dome, a rim band, a nose guard, a plume (look.plume)
    const col = look.hatColor || '#a8b0c4';
    if (look.plume) { const pl = () => { g.beginPath(); g.moveTo(-w * .04, -h * .9); g.bezierCurveTo(-w * .1, -h * 1.3, w * .36, -h * 1.36, w * .5, -h * 1.0); g.bezierCurveTo(w * .3, -h * 1.12, w * .14, -h * 1.0, w * .06, -h * .88); g.closePath(); };
      g.fillStyle = look.plume; pl(); g.fill(); g.strokeStyle = PLUM; g.lineWidth = OUT - 3; pl(); g.stroke(); }
    const dome = () => { g.beginPath(); g.moveTo(-w * .52, -h * .2); g.bezierCurveTo(-w * .6, -h * .96, w * .6, -h * .96, w * .52, -h * .2); g.closePath(); };
    shaded(g, dome, { cx: 0, cy: -h * .55, w: w * 1.1, h: h * .76 }, shade(col, 1.3), shade(col, .62), { lit, blur: 12, push: .14, lift: .12 });
    g.strokeStyle = PLUM; g.lineWidth = OUT - 1; dome(); g.stroke();
    g.strokeStyle = shade(col, 1.6); g.lineWidth = 6; g.beginPath(); g.moveTo(-w * .3, -h * .62); g.quadraticCurveTo(-w * .16, -h * .78, w * .02, -h * .8); g.stroke();
    g.strokeStyle = PLUM; g.lineWidth = OUT - 1;
    g.fillStyle = shade(col, .8); g.beginPath(); g.roundRect(-w * .55, -h * .3, w * 1.1, h * .12, 8); g.fill(); g.stroke();
    g.fillStyle = shade(col, .9); g.beginPath(); g.roundRect(-w * .045, -h * .22, w * .09, h * .3, 6); g.fill(); g.stroke();
    g.fillStyle = shade(col, 1.4); for (const x of [-.4, -.2, .2, .4]) { g.beginPath(); g.arc(w * x, -h * .24, w * .018, 0, 6.29); g.fill(); }
  } else if (kind === 'cap') {                         // a baseball cap from the front (look.cap = colour; drawn over any hair): crown + a curved brim
    const col = look.cap || '#d8262a';
    const top = () => { g.beginPath(); g.moveTo(-w * .5, -h * .3); g.bezierCurveTo(-w * .54, -h * .98, w * .54, -h * .98, w * .5, -h * .3); g.quadraticCurveTo(0, -h * .38, -w * .5, -h * .3); g.closePath(); };
    shaded(g, top, { cx: 0, cy: -h * .6, w: w * 1.1, h: h * .7 }, shade(col, 1.25), shade(col, .68), { lit, blur: 12, push: .14, lift: .12 });
    g.strokeStyle = PLUM; top(); g.stroke();
    g.strokeStyle = shade(col, .6); g.lineWidth = 4; g.beginPath(); g.moveTo(0, -h * .86); g.lineTo(0, -h * .35); g.stroke();
    g.fillStyle = shade(col, .78); g.strokeStyle = PLUM; g.lineWidth = 6; g.beginPath(); g.moveTo(-w * .5, -h * .32); g.quadraticCurveTo(0, -h * .12, w * .5, -h * .32); g.quadraticCurveTo(0, -h * .24, -w * .5, -h * .32); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = shade(col, 1.4); g.beginPath(); g.arc(0, -h * .9, w * .04, 0, 6.29); g.fill();
  } else if (kind === 'hood') {                        // a hood seen from the front: drawn BEHIND the head (look.hatBack = true)
    const col = look.hatColor || '#2f5f6a';
    const hood = () => { g.beginPath(); g.ellipse(0, -h * .02, w * .64, h * .66, 0, 0, 6.29); };
    shaded(g, hood, { cx: 0, cy: -h * .02, w: w * 1.28, h: h * 1.32 }, shade(col, 1.15), shade(col, .62), { lit, blur: 14, push: .14, lift: .1 });
    g.strokeStyle = PLUM; hood(); g.stroke();
  }
}

// ---------- face ----------
//   lid 0..1 how far the lid bar sits into the eye · lt lid tilt (rad, + = inner end down)
//   by brow height (× head h, from the face centre) · bt brow tilt (+ = inner end down) · bc how arched
const mixHex = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const EXPR = {
  neutral:   { eye: 'lid', lid: .30, lt: 0,    by: -.27, bt: 0,    bc: .5,  mouth: 'flat' },
  smile:     { eye: 'lid', lid: .22, lt: -.03, by: -.29, bt: -.06, bc: .9,  mouth: 'smile' },
  smug:      { eye: 'lid', lid: .47, lt: -.03, by: -.26, bt: -.04, bc: .6,  mouth: 'smirk', browUp: 1 },
  focused:   { eye: 'lid', lid: .40, lt: .10,  by: -.21, bt: .17,  bc: .3,  mouth: 'flat' },
  angry:     { eye: 'lid', lid: .38, lt: .24,  by: -.18, bt: .38,  bc: .2,  mouth: 'frown' },
  proud:     { eye: 'lid', lid: .36, lt: -.05, by: -.3,  bt: -.1,  bc: .9,  mouth: 'smile' },
  surprised: { eye: 'round', r: .108, by: -.37, bt: -.06, bc: 1.3, mouth: 'o' },
  worried:   { eye: 'round', r: .09, by: -.33, bt: -.34, bc: .4,  mouth: 'wavy' },
  laugh:     { eye: 'arc',  by: -.3,  bt: -.12, bc: 1.0, mouth: 'grin' },
  talk:      { eye: 'oval', by: -.31, bt: -.06, bc: .9, mouth: 'smile' },   // dot eyes, a smile that opens when she talks
  grin:      { eye: 'oval', by: -.33, bt: -.08, bc: 1.0, mouth: 'grin' },
  stare:     { eye: 'round', r: .1, by: -.33, bt: -.02, bc: .8, mouth: 'smile' },   // wide, unblinking, a calm smile
};
function face(g, w, h, f, L) {
  const E = EXPR[f.expr] || EXPR.neutral;
  const turn = clamp(f.look || 0, -1, 1), tv = clamp(f.lookY || 0, -1, 1);
  const sd = clamp(f.side || 0, -1, 1), as = Math.abs(sd), dS = sd < 0 ? -1 : 1;          // f.side: -1..1 turns the head to a profile
  const fx = turn * w * .1 + sd * w * .24, fy = tv * h * .045 + (L.hat ? h * .035 : 0);              // the face slides on the head
  const gx = (f.gazeX ?? turn) * w * .014, gy = (f.gazeY ?? tv) * w * .012;  // and the pupils a little more
  const lw = w * .038, ey = fy - h * .045, bk = f.blink || 0, shut = bk > .75, half = bk > .25 && !shut;   // a blink: half, shut, shut, half
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = PLUM; g.fillStyle = PLUM;
  if (L.mask) {                                                               // a robber's black eye mask: a band with two white eye holes, the eyes drawn on top
    const by = ey - w * .005, bw = w * .3, bh = w * .085;
    g.save(); g.fillStyle = L.mask === true ? '#16121c' : L.mask; g.beginPath();
    g.moveTo(fx - bw - w * .05, by - bh * .6); g.quadraticCurveTo(fx, by - bh * 1.5, fx + bw + w * .05, by - bh * .6);
    g.lineTo(fx + bw + w * .03, by + bh * .7); g.quadraticCurveTo(fx + w * .09, by + bh * 1.1, fx, by + bh * .35);
    g.quadraticCurveTo(fx - w * .09, by + bh * 1.1, fx - bw - w * .03, by + bh * .7); g.closePath(); g.fill();
    g.fillStyle = '#ffffff'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(fx + s * w * .14 + gx * .5, ey, w * .062, w * .056, 0, 0, 6.29); g.fill(); }
    g.restore(); g.strokeStyle = PLUM; g.fillStyle = PLUM;
  }
  for (const s of [-1, 1]) {
    if (as > .55 && s === -dS) continue;                                     // in profile the far eye and brow are hidden behind the head
    const far = Math.max(0, s * turn), q = (1 - .2 * far) * (1 - .3 * as);  // the eye he turns toward is squeezed
    const x = fx + s * w * (.14 - .02 * far) * (1 - .55 * as);              // eyes 0.28 head widths apart
    // brow: a tapered brush stroke
    const up = E.browUp && s === (turn < 0 ? -1 : 1) ? 1 : 0;
    const by = fy + h * (E.by - .06 * up) + (f.brow || 0) * h * -.04, bl = w * .09 * q, bt = E.bt * (up ? -.5 : 1);
    const xi = x - s * bl, xo = x + s * bl, yi = by + bt * bl * 1.1, yo = by - bt * bl * .5;
    const cxm = (xi + xo) / 2, cym = (yi + yo) / 2 - w * .024 * (E.bc + up * .8);
    const Q = t => [(1 - t) * (1 - t) * xi + 2 * t * (1 - t) * cxm + t * t * xo, (1 - t) * (1 - t) * yi + 2 * t * (1 - t) * cym + t * t * yo];
    g.strokeStyle = PLUM; g.lineWidth = lw * .75; g.beginPath(); g.moveTo(xi, yi); g.quadraticCurveTo(cxm, cym, xo, yo); g.stroke();
    g.lineWidth = lw * 1.3; g.beginPath(); for (let k = 0; k <= 6; k++) { const p = Q(.12 + k * .11); k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke();
    // eye
    if (L.oneEye === s && !f.twoEyes) {                                       // the eye he gave away: a closed, sunken lid and a scar through it
      g.save(); g.translate(x, ey - w * .02); g.lineWidth = lw * .9;
      g.fillStyle = 'rgba(120,100,150,.22)'; g.beginPath(); g.ellipse(0, w * .01, w * .085, w * .06, 0, 0, 6.29); g.fill();
      g.beginPath(); g.moveTo(-w * .07, w * .0); g.quadraticCurveTo(0, w * .035, w * .07, w * .0); g.stroke();
      g.strokeStyle = '#a8687a'; g.lineWidth = lw * .55; g.beginPath(); g.moveTo(-w * .025, -w * .09); g.lineTo(w * .02, w * .1); g.stroke();
      g.restore(); g.strokeStyle = PLUM; continue;
    }
    if (shut || E.eye === 'lid') {
      const lid = clamp((E.lid == null ? .3 : E.lid) + (f.lid || 0) + (half ? .38 : 0), 0, .95);
      const rx = w * .066 * q, ry = w * (.125 - .1 * lid), hl = w * .086 * q;      // the lid line is wider than the disc
      g.save(); g.translate(x, ey - w * .03); g.rotate(-s * (E.lt || 0));
      if (shut) { g.lineWidth = lw; g.beginPath(); g.moveTo(-hl, w * .03); g.quadraticCurveTo(0, w * .055, hl, w * .03); g.stroke(); }
      else {
        g.save(); g.beginPath(); g.rect(-rx * 3, 0, rx * 6, ry * 3); g.clip();
        g.beginPath(); g.ellipse(gx * q * 1.4, gy * .5, rx, ry, 0, 0, 6.29); g.fill(); g.restore();   // the lower half of a disc
        g.lineWidth = lw; g.beginPath(); g.moveTo(-hl, 0); g.lineTo(hl, 0); g.stroke();
      }
      g.restore();
    } else if (E.eye === 'round') {                                           // wide open: two white discs that touch
      const r = w * E.r * (1 - .1 * far), xr = fx + s * r * .98 + turn * w * .01;
      const red = clamp(f.red || 0, 0, 1);                                    // f.red 0..1: the whites turn blood red and glow
      if (red > 0) { g.save(); g.globalAlpha = red * .55; const gr = g.createRadialGradient(xr, ey, r * .6, xr, ey, r * 2.1); gr.addColorStop(0, 'rgba(255,40,40,.9)'); gr.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(xr, ey, r * 2.1, 0, 6.29); g.fill(); g.restore(); }
      g.fillStyle = red > 0 ? mixHex('#ffffff', '#e01020', red) : '#ffffff'; g.lineWidth = lw * .8; g.beginPath(); g.arc(xr, ey, r, 0, 6.29); g.fill(); g.stroke();
      g.fillStyle = red > 0 ? mixHex(PLUM, '#3a0006', red) : PLUM; g.beginPath(); g.arc(xr + gx * 1.8, ey + gy * 1.8 + w * .004, w * .03 * (1 - .35 * red), 0, 6.29); g.fill();
    } else if (E.eye === 'arc') {                                             // squeezed shut by a laugh
      g.lineWidth = lw; g.beginPath(); g.moveTo(x - w * .062 * q, ey + w * .014); g.quadraticCurveTo(x, ey - w * .07, x + w * .062 * q, ey + w * .014); g.stroke();
    } else {                                                                  // tall open ovals
      g.beginPath(); g.ellipse(x + gx, ey + gy, w * .046 * q, w * .074, 0, 0, 6.29); g.fill();
    }
  }
  if (L.glasses) {                                                            // round lenses with a pale glint, a bridge between them
    const r = w * .088;
    for (const s of [-1, 1]) {
      if (as > .55 && s === -dS) continue;
      const x = fx + s * w * .14 * (1 - .1 * Math.max(0, s * turn)) * (1 - .55 * as), y = ey - w * .012;
      g.fillStyle = 'rgba(200,225,255,.28)'; g.strokeStyle = PLUM; g.lineWidth = lw * .62;
      g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = lw * .3; g.beginPath(); g.arc(x, y, r * .7, -2.4, -1.7); g.stroke();
    }
    if (as > .55) { g.strokeStyle = PLUM; g.lineWidth = lw * .55; g.beginPath(); g.moveTo(fx + dS * w * .11, ey - w * .02); g.lineTo(fx - dS * w * .2, ey - w * .03); g.stroke(); }
    else { g.strokeStyle = PLUM; g.lineWidth = lw * .55; g.beginPath(); g.moveTo(fx - w * .052, ey - w * .02); g.quadraticCurveTo(fx, ey - w * .04, fx + w * .052, ey - w * .02); g.stroke(); }
  }
  // mouth
  const mx = fx + turn * w * .03 + sd * w * .05, my = fy + h * .2, m = clamp(f.mouth || 0, 0, 1), sg = turn < 0 ? -1 : 1;
  g.save(); g.translate(mx, my); g.scale(1 - .45 * as, 1); g.translate(-mx, -my);                 // a profile mouth is narrower
  g.strokeStyle = PLUM; g.lineWidth = lw * .95;
  const kind = E.mouth;
  if (kind === 'grin') {
    const k = .55 + .45 * Math.max(m, f.expr === 'laugh' ? .5 : .3), mw = w * .135, mh = w * .13 * k;
    const shp = () => { g.beginPath(); g.moveTo(mx - mw, my - w * .03); g.lineTo(mx + mw, my - w * .03); g.quadraticCurveTo(mx + mw * .92, my + mh, mx, my + mh); g.quadraticCurveTo(mx - mw * .92, my + mh, mx - mw, my - w * .03); g.closePath(); };
    shp(); g.fillStyle = '#5a1f2e'; g.fill();
    g.save(); shp(); g.clip();
    g.fillStyle = '#e06a74'; g.beginPath(); g.ellipse(mx, my + mh * 1.05, mw * .6, mh * .5, 0, 0, 6.29); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(mx - mw, my - w * .04, mw * 2, w * .058);
    g.lineWidth = lw * .45; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(mx + i * mw * .36, my - w * .04); g.lineTo(mx + i * mw * .36, my + w * .018); g.stroke(); }
    g.beginPath(); g.moveTo(mx - mw, my + w * .018); g.lineTo(mx + mw, my + w * .018); g.stroke();
    g.restore(); g.lineWidth = lw * .95; shp(); g.stroke();
  } else if (m > .08 || kind === 'o') {
    const k = kind === 'o' ? Math.max(.75, m) : m;
    g.fillStyle = '#5a1f2e';
    g.beginPath(); g.ellipse(mx, my + w * .012, w * (.04 + k * .022), w * (.016 + k * .05), 0, 0, 6.29); g.fill(); g.stroke();
    if (k > .45) { g.save(); g.clip(); g.fillStyle = '#e06a74'; g.beginPath(); g.ellipse(mx, my + w * (.03 + k * .05), w * .045, w * .034, 0, 0, 6.29); g.fill(); g.restore(); }
  } else {
    g.beginPath();
    if (kind === 'smile') { g.moveTo(mx - w * .075, my - w * .012); g.quadraticCurveTo(mx, my + w * .06, mx + w * .075, my - w * .012); }
    else if (kind === 'smirk') { g.moveTo(mx - sg * w * .035, my + w * .012); g.quadraticCurveTo(mx + sg * w * .04, my + w * .05, mx + sg * w * .088, my - w * .028);
      g.moveTo(mx + sg * w * .075, my - w * .046); g.lineTo(mx + sg * w * .104, my - w * .012); }
    else if (kind === 'frown') { g.moveTo(mx - w * .058, my + w * .022); g.quadraticCurveTo(mx, my - w * .036, mx + w * .058, my + w * .022); }
    else if (kind === 'wavy') { g.moveTo(mx - w * .062, my); g.quadraticCurveTo(mx - w * .03, my - w * .034, mx, my); g.quadraticCurveTo(mx + w * .03, my + w * .034, mx + w * .062, my); }
    else { g.moveTo(mx - sg * w * .052, my + w * .01); g.quadraticCurveTo(mx - sg * w * .01, my - w * .022, mx + sg * w * .052, my + w * .002); }
    g.stroke();
  }
  if (L.mustache) {                                                           // two lobes that sweep out and curl up
    const col = L.mustache === true ? (L.hair || '#2e2026') : L.mustache, y = my - h * .085;
    g.fillStyle = col; g.strokeStyle = PLUM; g.lineWidth = lw * .5;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(mx, y - w * .014);
      g.bezierCurveTo(mx + s * w * .06, y - w * .05, mx + s * w * .13, y - w * .02, mx + s * w * .158, y - w * .046);
      g.bezierCurveTo(mx + s * w * .15, y + w * .034, mx + s * w * .06, y + w * .042, mx, y + w * .016);
      g.closePath(); g.fill(); g.stroke();
    }
  }
  g.restore();
}
function beard(g, w, h, L, lit) {                                             // hugs the jaw, comes to a soft point under the chin
  const col = L.beard, len = L.beardLen ?? .8;
  const shp = () => { g.beginPath(); g.moveTo(-w * .5, -h * .04);
    g.bezierCurveTo(-w * .52, h * .34, -w * .3, h * (len - .1), 0, h * len);
    g.bezierCurveTo(w * .3, h * (len - .1), w * .52, h * .34, w * .5, -h * .04);
    g.bezierCurveTo(w * .4, h * .2, w * .2, h * .31, 0, h * .31);
    g.bezierCurveTo(-w * .2, h * .31, -w * .4, h * .2, -w * .5, -h * .04); g.closePath(); };
  shaded(g, shp, { cx: 0, cy: h * .38, w: w * 1.04, h: h * .9 }, col, shade(col, .8), { lit, blur: 12, push: .12, lift: .06 });
  g.save(); shp(); g.clip(); g.strokeStyle = shade(col, .72); g.lineWidth = 4; g.lineCap = 'round';
  for (const [x, a] of [[-.24, .12], [-.08, .04], [.1, -.05], [.26, -.13]]) { g.beginPath(); g.moveTo(w * x, h * .4); g.quadraticCurveTo(w * (x + a * .5), h * .52, w * (x * .8), h * .64); g.stroke(); }
  g.restore();
  g.strokeStyle = PLUM; g.lineWidth = OUT - 2; g.lineJoin = 'round'; shp(); g.stroke();
}

// ---------- one character card ----------
export class Toon {
  // look: { headW, headH, body:'coat'|'robe'|'sit', bodyW, cloth, clothDark, trim, sash, pattern, apron, buttons, collar,
  //         hat, hatColor, beard, beardLen, mustache, hair, height }
  constructor(look, scene) {
    this.look = look;
    this.c = document.createElement('canvas'); this.c.width = CW * RES; this.c.height = CH * RES; this.g = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const H = look.height || 1.72, px = H / (SOLE - 84);
    this.px = px;
    const geo = new THREE.PlaneGeometry(CW * px, CH * px); geo.translate(0, (CH / 2 - (CH - SOLE - TOP)) * px, 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: true, alphaTest: .02, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.layers.set(1);
    // a soft contact shadow under the feet (the real cast shadow comes from the caster below)
    // soft-edged (the outer third fades out), and castFrom() pushes it away from the light, as under the reference figures
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sx = sc.getContext('2d');
    const gr = sx.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(34,20,44,1)'); gr.addColorStop(.62, 'rgba(34,20,44,1)'); gr.addColorStop(1, 'rgba(34,20,44,0)');
    sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128);
    const sg = new THREE.PlaneGeometry(.72, .72); sg.rotateX(-Math.PI / 2);
    this.shadow = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, opacity: .36, depthWrite: false }));
    this.shadow.layers.set(1); this.shadow.renderOrder = -1;
    // The caster: the same drawing on an invisible card in the WORLD layer. It writes no colour and no depth; it only
    // exists in the shadow pass, so the key light throws the character's real silhouette on floors and walls.
    this.caster = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.tex, alphaTest: .5, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
    this.caster.castShadow = true; this.caster.userData.shadowOnly = true;
    (scene.userData.shadowOnly ||= []).push(this.caster);
    scene.add(this.mesh); scene.add(this.shadow); scene.add(this.caster);
    this.key = '';
  }
  // pitch (radians) leans the whole card toward the camera from the soles: someone bending over a desk
  place(x, y, z, cam, tint = [1, 1, 1], scale = 1, pitch = 0) {
    this.mesh.position.set(x, y, z); this.mesh.scale.setScalar(scale);
    this.mesh.rotation.order = 'YXZ'; this.mesh.rotation.x = pitch;
    this.mesh.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z);
    this.shadow.position.set(x, y + .012, z); this.shadow.scale.set(scale, 1, scale * .5); this.shadow.rotation.y = this.mesh.rotation.y;
    this.mat.color.setRGB(...tint);
    this.caster.position.copy(this.mesh.position); this.caster.scale.copy(this.mesh.scale); this.caster.rotation.copy(this.mesh.rotation);
    if (this.facing != null) {                                                // a 3D facing: the drawing turns with the camera's angle around the character
      const fx = Math.sin(this.facing), fz = Math.cos(this.facing), cx = cam.position.x - x, cz = cam.position.z - z, n = Math.hypot(cx, cz) || 1;
      const rel = Math.atan2((fx * cz - fz * cx) / n, (fx * cx + fz * cz) / n), a = Math.abs(rel), sg = rel < 0 ? -1 : 1;
      this.view = a <= Math.PI / 2 ? { side: Math.sin(rel), back: false } : a < Math.PI * .72 ? { side: sg, back: false } : { side: 0, back: true };
    } else this.view = null;
  }
  // turnTo(yaw): the world direction the character faces (radians, 0 = +z, PI/2 = +x); null = always face the camera
  turnTo(yaw) { this.facing = yaw; return this; }
  // Turn the shadow caster to face the key light (a Vector3 position, or a direction with isDir). A card seen edge-on
  // by the light would throw a sliver; facing the light it throws the whole silhouette.
  castFrom(light, isDir = false) {
    const m = this.mesh.position, dx = isDir ? -light.x : light.x - m.x, dz = isDir ? -light.z : light.z - m.z;
    this.caster.rotation.set(0, Math.atan2(dx, dz), 0);
    const n = Math.hypot(dx, dz) || 1, sc = this.mesh.scale.x;               // the contact blob: an oval lying away from the light
    this.shadow.position.set(m.x - dx / n * .15 * sc, m.y + .012, m.z - dz / n * .15 * sc);
    this.shadow.rotation.y = Math.atan2(dx, dz); this.shadow.scale.set(sc * .82, 1, sc * 1.1);
  }
  hide() { this.mesh.visible = this.shadow.visible = this.caster.visible = false; }
  show() { this.mesh.visible = this.shadow.visible = this.caster.visible = true; }
  // world position of a design-space point (dx from the centre line, y from the top; soles at y = 1000)
  toWorld(dx, y, lift = .004) {
    const s = this.px * this.mesh.scale.x, ry = this.mesh.rotation.y, pt = this.mesh.rotation.x, m = this.mesh.position;
    const lx = dx * s, ly = (SOLE - y) * s, fwd = ly * Math.sin(pt) + lift;      // fwd = toward the camera
    return new THREE.Vector3(m.x + Math.cos(ry) * lx + Math.sin(ry) * fwd, m.y + ly * Math.cos(pt), m.z - Math.sin(ry) * lx + Math.cos(ry) * fwd);
  }
  shoulder(side) { return this.toWorld(side * (this.look.bodyW || 184) * .36, this.shY ?? 356); }
  hand(side, dx = 0, dy = 0) { const h = this.hands && this.hands[side < 0 ? 'L' : 'R']; return h ? this.toWorld(h[0] - CW / 2 + dx, h[1] + dy) : null; }
  // p: { mouth, blink, expr, look, lookY, gazeX, gazeY, lid, brow, lean, bob, tilt, armL:[a,b], armR:[a,b], propL, propR, flip,
  //      sweat, soot, laughMarks,
  //      lit (-1 / 1: the side the key light is on), shade (hex of the head's shade), rim: { color, a, w } (lamp light on the lit edge),
  //      watchL, watchR (a glowing wrist clock, the value = its screen colour),
//      noArmL, noArmR (leave that arm out: it is drawn in 3D by an Arm3D so the hand can touch a 3D object) }
  draw(p = {}) {
    if (this.view) p = { ...p, side: p.side ?? this.view.side, back: p.back ?? this.view.back };
    const key = JSON.stringify(p, (k, v) => typeof v === 'number' ? Math.round(v * 40) / 40 : v);
    if (key === this.key) return; this.key = key;
    const g = this.g, L = this.look;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW * RES, CH * RES); g.setTransform(RES, 0, 0, RES, 0, TOP * RES);
    const cx = CW / 2, lit = p.lit ?? -1;
    g.translate(cx, SOLE); if (p.flip) g.scale(-1, 1); g.rotate((p.lean || 0) * D2R);
    if (p.squash) { const q = p.squash; g.scale(1 + .22 * q, 1 - .3 * q); }   // squash 0..1 = flattened, < 0 = stretched (from the soles)
    g.translate(-cx, -SOLE);
    const TC = (1 - (L.torso ?? 1)) * 342, DL = (1 - (L.legs ?? 1)) * (SOLE - 670) + TC; g.save(); g.translate(0, DL);   // L.legs < 1: shorter legs, the rest moves down
    const hw = L.headW || 276, hh = L.headH || 258;     // 3.5 heads tall
    const bob = p.bob || 0;
    const sit = L.body === 'sit', robe = L.body === 'robe' || sit;
    const bodyTop = 306 + bob, bodyBot = sit ? 820 : robe ? 965 : 648 - TC + bob * .5;
    const bw = L.bodyW || 184;
    if (L.hat === 'wavy') { g.save(); g.translate(cx, 200 + bob); g.rotate((p.tilt || 0) * D2R); hat(g, 'wavy', hw, hh, L, lit); g.restore(); }   // long hair falls BEHIND the body
    const side = clamp(p.side || 0, -1, 1), sa = Math.abs(side), sdir = side < 0 ? -1 : 1, bsx = 1 - .3 * sa; SIDE = side;
    g.save(); g.translate(cx, 0); g.scale(bsx, 1); g.translate(-cx, 0);   // seen from the side the body is narrower
    // legs
    if (!robe) for (const s0 of [-1, 1]) { const s = sa > .5 ? sdir : s0, sx0 = s0; g.save(); g.translate(0, -DL);
      g.strokeStyle = PLUM; g.lineWidth = LIMB; g.lineCap = 'round';
      // p.step (radians, a walk phase): the feet lift in turn, the knee bends outward
      const ph = p.step == null ? null : p.step + (s0 < 0 ? 0 : Math.PI), lift = ph == null ? 0 : Math.max(0, Math.sin(ph)) * 44;
      const fx = cx + sx0 * 40 + (ph == null ? 0 : Math.cos(ph) * 10 * s) + (sa > .5 ? (ph == null ? 0 : Math.cos(ph) * 30 * s) : 0), fy = SOLE - 14 - lift;
      g.beginPath(); g.moveTo(cx + sx0 * 36, bodyBot - 20 + DL);
      if (lift > 1) g.quadraticCurveTo(cx + sx0 * 36 + s * (12 + lift * .5), (bodyBot - 20 + DL + fy) / 2, fx, fy); else g.lineTo(fx, fy);
      g.stroke(); g.save(); g.translate(0, -lift);
      if (L.boots) { g.fillStyle = L.boots; g.strokeStyle = PLUM; g.lineWidth = 6; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(fx - 20, SOLE - 92); g.lineTo(fx + 20, SOLE - 92); g.lineTo(fx + 22, SOLE - 30); g.quadraticCurveTo(fx + s * 48 + (s > 0 ? 0 : 0), SOLE - 26, fx + s * 46, SOLE - 6);
        g.lineTo(fx - s * 22, SOLE - 4); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = shade(L.boots, 1.25); g.beginPath(); g.roundRect(fx - 22, SOLE - 98, 44, 14, 5); g.fill(); g.stroke(); }
      else { g.fillStyle = PLUM; g.beginPath(); g.ellipse(fx + s * 13, SOLE - 12, 27, 13, 0, 0, 6.29); g.fill(); }
      g.restore(); g.restore();
    } else if (!sit) for (const s of [-1, 1]) { g.fillStyle = PLUM; g.beginPath(); g.ellipse(cx + s * 50, SOLE - 12, 30, 14, 0, 0, 6.29); g.fill(); }
    // body: a pill (coat) or a bell (robe)
    const tw = bw * (robe ? .8 : .86), bwid = sit ? bw * 1.85 : robe ? bw * 1.3 : bw;
    const bodyPath = () => {
      g.beginPath();
      g.moveTo(cx - tw / 2, bodyTop + 26);
      g.quadraticCurveTo(cx - tw / 2, bodyTop - 8, cx, bodyTop - 8); g.quadraticCurveTo(cx + tw / 2, bodyTop - 8, cx + tw / 2, bodyTop + 26);
      g.bezierCurveTo(cx + bwid / 2, bodyTop + 130, cx + bwid / 2 + 4, bodyBot - 54, cx + bwid / 2 - 12, bodyBot - 10);
      g.quadraticCurveTo(cx, bodyBot + 14, cx - bwid / 2 + 12, bodyBot - 10);
      g.bezierCurveTo(cx - bwid / 2 - 4, bodyBot - 54, cx - bwid / 2, bodyTop + 130, cx - tw / 2, bodyTop + 26);
      g.closePath();
    };
    const prof = sa > .55 && !p.back, shX = s0 => cx + s0 * bw * .36 * (prof ? (s0 === sdir ? .25 : .55) : 1);
    let hFar = null; if (prof) { const fs = -sdir, a = fs < 0 ? (p.armL || [12, 8]) : (p.armR || [12, 8]);
      if (!(fs < 0 ? p.noArmL : p.noArmR)) hFar = limb(g, shX(fs), bodyTop + 50, a[0], a[1], 120, 112, LIMB, fs); }
    const bb = { cx, cy: (bodyTop + bodyBot) / 2, w: bwid * 1.02, h: bodyBot - bodyTop };
    const cloth = L.cloth || '#2f7a6a';
    under(g, bodyPath, lit, .8);
    shaded(g, bodyPath, bb, cloth, L.clothDark || shade(cloth, .62), { lit, blur: 18, push: .2, lift: .1 });   // the torso's gradient is strong: 1 -> 0.6
    g.save(); bodyPath(); g.clip();
    if (L.skirt) { const ky = bodyBot - (L.skirtH || 120); g.fillStyle = L.skirt; g.fillRect(cx - bwid, ky, bwid * 2, bodyBot - ky + 20);
      g.strokeStyle = shade(L.skirt, .55); g.lineWidth = 5; g.beginPath(); g.moveTo(cx - bwid, ky); g.lineTo(cx + bwid, ky); g.stroke(); }
    if (L.neckTrim) { g.lineCap = 'round';
      for (const [col, wd] of [[shade(L.neckTrim, .6), 22], [L.neckTrim, 14], ['#e8d8c8', 4]]) { g.strokeStyle = col; g.lineWidth = wd;
        g.beginPath(); g.moveTo(cx - tw * .36, bodyTop - 4); g.lineTo(cx, bodyTop + 80); g.lineTo(cx + tw * .36, bodyTop - 4); g.moveTo(cx, bodyTop + 80); g.lineTo(cx, bodyBot - (L.skirtH || 120)); g.stroke(); } }
    if (L.pattern === 'fur') {                                                // an animal hide: darker tufts, short fur strokes, a strap over one shoulder
      const fd = shade(cloth, .62), fl = shade(cloth, 1.25);
      for (let k = 0; k < 16; k++) { const x = cx - 150 + (k * 83) % 300, y = bodyTop + 40 + (k * 131) % Math.max(60, bodyBot - bodyTop - 60);
        g.fillStyle = fd; g.globalAlpha = .45; g.beginPath(); g.ellipse(x, y, 26 + (k % 3) * 8, 16 + (k % 2) * 6, k, 0, 6.29); g.fill(); }
      g.globalAlpha = .6; g.lineWidth = 4; g.lineCap = 'round';
      for (let k = 0; k < 40; k++) { const x = cx - 160 + (k * 47) % 320, y = bodyTop + 20 + (k * 89) % Math.max(60, bodyBot - bodyTop - 30);
        g.strokeStyle = k % 2 ? fd : fl; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 - (k % 3) * 6, y + 18); g.stroke(); }
      g.globalAlpha = 1; g.strokeStyle = shade(cloth, .45); g.lineWidth = 20; g.beginPath(); g.moveTo(cx - tw * .42, bodyTop + 4); g.lineTo(cx + bwid * .4, bodyTop + 230); g.stroke();
      g.strokeStyle = PLUM; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - tw * .42 - 10, bodyTop + 4); g.lineTo(cx + bwid * .4 - 10, bodyTop + 230); g.moveTo(cx - tw * .42 + 10, bodyTop - 6); g.lineTo(cx + bwid * .4 + 10, bodyTop + 220); g.stroke();
      g.fillStyle = PLUM; for (let x = cx - bwid; x < cx + bwid; x += 30) { g.beginPath(); g.moveTo(x, bodyBot + 30); g.lineTo(x + 15, bodyBot - 22); g.lineTo(x + 30, bodyBot + 30); g.fill(); }
    }
    if (L.pattern === 'stripes') { g.strokeStyle = shade(cloth, .6); g.lineWidth = 6; g.globalAlpha = .55; for (let x = cx - 160; x < cx + 160; x += 24) { g.beginPath(); g.moveTo(x, bodyTop); g.lineTo(x, bodyBot); g.stroke(); } g.globalAlpha = 1; }
    if (L.trim) {
      g.fillStyle = L.trim; g.fillRect(cx - 10, bodyTop, 20, bodyBot - bodyTop);
      g.strokeStyle = shade(L.trim, .62); g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 10, bodyTop); g.lineTo(cx - 10, bodyBot); g.moveTo(cx + 10, bodyTop); g.lineTo(cx + 10, bodyBot); g.stroke();
      g.fillStyle = L.trim; g.fillRect(cx - bwid, bodyBot - 46, bwid * 2, 14);                                  // hem band
    }
    if (L.sash) {
      const sy = bodyTop + (sit ? 150 : 176);
      g.fillStyle = L.sash; g.fillRect(cx - bwid, sy, bwid * 2, 36);
      g.strokeStyle = shade(L.sash, .6); g.lineWidth = 4; g.beginPath(); g.moveTo(cx - bwid, sy); g.lineTo(cx + bwid, sy); g.moveTo(cx - bwid, sy + 36); g.lineTo(cx + bwid, sy + 36); g.stroke();
      g.fillStyle = shade(L.sash, 1.18); g.beginPath(); g.ellipse(cx + 34, sy + 18, 17, 13, 0, 0, 6.29); g.fill(); g.stroke();       // the knot
    }
    if (L.collar !== false && !p.back) {                                                 // a V collar under the chin
      g.strokeStyle = shade(cloth, .5); g.lineWidth = 5; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(cx - tw * .34, bodyTop + 2); g.lineTo(cx, bodyTop + 64); g.lineTo(cx + tw * .34, bodyTop + 2); g.stroke();
    }
    if (L.apron) { g.fillStyle = '#f7f3ea'; g.strokeStyle = shade('#f7f3ea', .7); g.lineWidth = 4; g.beginPath(); g.roundRect(cx - bw * .34, bodyTop + 100, bw * .68, bodyBot - bodyTop - 112, 16); g.fill(); g.stroke();
      g.beginPath(); g.roundRect(cx - 26, bodyTop + 190, 52, 42, 8); g.stroke(); }
    if (L.strap) { g.strokeStyle = L.strap; g.lineWidth = 22; g.beginPath(); g.moveTo(cx - tw * .45, bodyTop - 6); g.lineTo(cx + bwid * .46, bodyBot - 90); g.stroke();
      g.strokeStyle = PLUM; g.lineWidth = 4; for (const o of [-11, 11]) { g.beginPath(); g.moveTo(cx - tw * .45 + o * .6, bodyTop - 6 - o); g.lineTo(cx + bwid * .46 + o * .6, bodyBot - 90 - o); g.stroke(); } }
    if (L.hem) { g.fillStyle = shade(cloth, .7); g.fillRect(cx - bwid, bodyBot - 34, bwid * 2, 40); g.strokeStyle = PLUM; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - bwid, bodyBot - 34); g.lineTo(cx + bwid, bodyBot - 34); g.stroke(); }
    if (L.buttons) { g.fillStyle = L.buttons; g.strokeStyle = shade(L.buttons, .55); g.lineWidth = 3; for (let y = bodyTop + 84; y < bodyBot - 50; y += 50) { g.beginPath(); g.arc(cx + 2, y, 8, 0, 6.29); g.fill(); g.stroke(); } }
    if (L.pocket && !p.back) { g.strokeStyle = shade(cloth, .55); g.lineWidth = 4; g.beginPath(); g.roundRect(cx - bw * .32, bodyTop + 200, 44, 40, 6); g.stroke(); }
    if (p.soot) { g.fillStyle = '#2a2234'; g.globalAlpha = .35 * p.soot; for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(cx - 70 + (k * 47) % 150, bodyTop + 80 + (k * 71) % 240, 24, 15, k, 0, 6.29); g.fill(); } g.globalAlpha = 1; }
    g.restore();
    rimLight(g, bodyPath, bb, p.rim, lit);
    ink(g, bodyPath);
    if (L.usekh) {                                                            // a broad Egyptian collar: gold, turquoise and lapis bands over the shoulders
      for (const [r, col] of [[tw * .66, '#efc24a'], [tw * .55, '#3aa8a0'], [tw * .44, '#2e56b0'], [tw * .33, '#efc24a']]) {
        g.fillStyle = col; g.strokeStyle = PLUM; g.lineWidth = 4; g.beginPath(); g.ellipse(cx, bodyTop - 4, r, r * .66, 0, 0, Math.PI); g.closePath(); g.fill(); g.stroke(); }
    }
    // arms (behind the head, over the body)
    const sh = bodyTop + 50;
    const aL = p.armL || [12, 8], aR = p.armR || [12, 8];
    if (L.armor && !p.back) {                                                 // a steel breastplate with a centre ridge and rivets, a fauld at the waist
      const ac = L.armor, top = bodyTop + 10, bot = bodyBot - 70, aw = bwid * .92, rx = cx + (prof ? sdir * sa * aw * .12 : 0);
      const plate = () => { g.beginPath(); g.moveTo(cx - tw * .46, top + 10); g.quadraticCurveTo(cx, top - 12, cx + tw * .46, top + 10); g.bezierCurveTo(cx + aw / 2, top + 90, cx + aw / 2, bot - 40, cx + aw * .42, bot);
        g.quadraticCurveTo(cx, bot + 26, cx - aw * .42, bot); g.bezierCurveTo(cx - aw / 2, bot - 40, cx - aw / 2, top + 90, cx - tw * .46, top + 10); g.closePath(); };
      shaded(g, plate, { cx, cy: (top + bot) / 2, w: aw, h: bot - top }, shade(ac, 1.2), shade(ac, .62), { lit, blur: 14, push: .2, lift: .12 });
      g.strokeStyle = PLUM; g.lineWidth = 6; plate(); g.stroke();
      g.strokeStyle = shade(ac, .55); g.lineWidth = 5; g.beginPath(); g.moveTo(rx, top + 6); g.lineTo(rx, bot + 8); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(rx - sdir * aw * .18, top + 80, 14, 40, .1, 0, 6.29); g.fill();
      for (let k = 0; k < 2; k++) { const y = bot + 4 + k * 34; g.fillStyle = shade(ac, .9 - k * .12); g.beginPath(); g.roundRect(cx - bwid * .48, y, bwid * .96, 34, 8); g.fill(); g.strokeStyle = PLUM; g.lineWidth = 5; g.stroke(); }
      g.fillStyle = shade(ac, .5); for (const x of [-.32, .32]) { g.beginPath(); g.arc(cx + aw * x, top + 40, 6, 0, 6.29); g.fill(); }
    }
    if (L.cowl && !p.back) cowl(g, cx, bodyTop, tw, bw, L, prof ? sdir * sa : 0, lit);   // a medieval hooded capelet over the shoulders
    const hL = p.noArmL ? null : prof && sdir > 0 ? hFar : limb(g, shX(-1), sh, aL[0], aL[1], 120, 112, LIMB, -1);
    const hR = p.noArmR ? null : prof && sdir < 0 ? hFar : limb(g, shX(1), sh, aR[0], aR[1], 120, 112, LIMB, 1);
    if (L.armor && !p.back) for (const s0 of [-1, 1]) { if (prof && s0 !== sdir) continue; const x = shX(s0), y = sh - 14;      // pauldrons over the shoulders
      g.fillStyle = shade(L.armor, 1.05); g.strokeStyle = PLUM; g.lineWidth = 6; for (let k = 2; k >= 0; k--) { g.beginPath(); g.ellipse(x + s0 * (prof ? 0 : 10), y + k * 22, 62 - k * 6, 40 - k * 4, 0, Math.PI, 0); g.closePath(); g.fillStyle = shade(L.armor, 1.1 - k * .12); g.fill(); g.stroke(); } }
    g.restore();                                                              // end of the side squeeze (props + hands below are drawn at the squeezed spot)
    const sq = h => h && [cx + (h[0] - cx) * bsx, h[1]];
    for (const [h, prop, s] of [[sq(hL), p.propL, -1], [sq(hR), p.propR, 1]]) {
      if (!h) continue;
      if (prop && PROPS[prop]) PROPS[prop](g, h[0], h[1], s, p);
      if ((s < 0 ? p.fistL : p.fistR)) fist(g, h[0], h[1], s, s < 0 ? p.fistL : p.fistR); else mitten(g, h[0], h[1], s);
      if ((s < 0 ? p.watchL : p.watchR)) watch(g, h, s < 0 ? p.watchL : p.watchR);
      if (L.wounds) { g.strokeStyle = '#c8304a'; g.lineWidth = 5; g.lineCap = 'round'; for (const [a, b] of [[-12, -8], [-4, 6], [8, -2]]) { g.beginPath(); g.moveTo(h[0] + a - 7, h[1] + b - 6); g.lineTo(h[0] + a + 7, h[1] + b + 6); g.stroke(); }
        g.fillStyle = '#8a1e30'; g.beginPath(); g.arc(h[0] + 2, h[1] + 16, 5, 0, 6.29); g.fill(); }
    }
    this.hands = { L: sq(hL), R: sq(hR) }; this.shY = sh;
    // head
    g.save(); g.translate(cx, 200 + bob); g.rotate((p.tilt || 0) * D2R);
    const asym = clamp(p.look || 0, -1, 1) * .08, hv = this.hv ||= variation(L);
    const hb = { cx: 0, cy: 0, w: hw, h: hh }, hp = () => headPath(g, hw, hh, asym, hv);
    if (L.hat && L.hatBack && L.hat !== 'wavy') hat(g, L.hat, hw, hh, L, lit);
    if (L.necklace) {                                                         // a thin gold chain and a drop (look.necklace = its colour), over long hair
      const y0 = 106 - bob * 0;
      g.strokeStyle = '#e8c050'; g.lineWidth = 4; g.beginPath(); g.moveTo(-58, y0); g.quadraticCurveTo(0, y0 + 112, 58, y0); g.stroke();
      g.fillStyle = L.necklace; g.strokeStyle = '#b08a30'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, y0 + 50); g.bezierCurveTo(24, y0 + 34, 26, y0 + 62, 0, y0 + 86); g.bezierCurveTo(-26, y0 + 62, -24, y0 + 34, 0, y0 + 50); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-7, y0 + 58, 4, 6, -.5, 0, 6.29); g.fill(); }
    under(g, hp, lit);
    shaded(g, hp, hb, '#ffffff', p.shade || L.shade || '#e6e1f4', { lit, blur: 15, push: .09, lift: .08, grow: 1.02 });   // white; a lavender crescent (x0.89) at the far edge only
    if (L.hair) {                                                             // what shows under the hat: a patch at the back of the head
      const sgn = (p.look || 0) < 0 ? 1 : -1;
      g.save(); hp(); g.clip(); g.fillStyle = L.hair; g.strokeStyle = PLUM; g.lineWidth = 8;
      g.beginPath(); g.ellipse(sgn * hw * .56, -hh * .16, hw * .25, hh * .46, sgn * .12, 0, 6.29); g.fill(); g.stroke(); g.restore();
    }
    if (sa > .2 && !p.back && !(sa > .55 && (L.hat === 'hair' || L.hat === 'long')) && (L.hairColor || L.hat === 'hair' || L.hat === 'long')) {   // turned: the back of the head is hair
      const col = L.hairColor || '#3a2630', k = Math.min(1, (sa - .2) * 1.8);
      g.save(); hp(); g.clip(); g.fillStyle = shade(col, 1.1); g.strokeStyle = PLUM; g.lineWidth = 8;
      g.beginPath(); g.ellipse(-sdir * hw * .5, -hh * .14, hw * .42 * k, hh * .5, -sdir * .15, 0, 6.29); g.fill(); g.stroke(); g.restore(); }
    rimLight(g, hp, hb, p.rim, lit);
    if (p.soot) { g.save(); hp(); g.clip(); g.fillStyle = '#3a3048'; g.globalAlpha = .4 * p.soot; g.beginPath(); g.ellipse(hw * .22, hh * .14, 30, 18, .4, 0, 6.29); g.ellipse(-hw * .3, -hh * .2, 22, 12, -.3, 0, 6.29); g.fill(); g.restore(); }
    if (p.scales) {                                                           // p.scales 0..1: red dragon scales spread up from the jaw over the head
      const k = clamp(p.scales, 0, 1); g.save(); hp(); g.clip();
      g.globalAlpha = .85 * Math.min(1, k * 1.4); const gr = g.createLinearGradient(0, hh * .6, 0, -hh * .7); gr.addColorStop(0, '#d0453a'); gr.addColorStop(Math.max(.01, k * .9), '#b83a3e'); gr.addColorStop(Math.min(1, k * .9 + .08), 'rgba(208,69,58,0)');
      g.fillStyle = gr; g.fillRect(-hw, -hh, hw * 2, hh * 2); g.globalAlpha = Math.min(1, k * 1.4);
      g.strokeStyle = '#7a2230'; g.lineWidth = 4;
      for (let r = 0; r < 9; r++) { const y = hh * .55 - r * hh * .15; if (y < hh * .6 - k * hh * 1.3) break;
        for (let c = -6; c <= 6; c++) { const x = c * hw * .12 + (r % 2) * hw * .06; g.beginPath(); g.arc(x, y, hw * .06, 0, Math.PI); g.stroke(); } }
      g.restore(); }
    ink(g, hp);
    if (L.beard && !p.back) beard(g, hw, hh, L, lit);
    if (L.hat && !L.hatBack) hat(g, L.hat, hw, hh, L, lit);
    if (L.hat === 'long') hat(g, 'hair', hw, hh, L, lit);
    if (L.hat === 'bob') hat(g, 'bobFront', hw, hh, L, lit);
    if (L.hat === 'wavy') hat(g, 'wavyFront', hw, hh, L, lit);
    if (L.cap) hat(g, 'cap', hw, hh, L, lit);
    if (L.earrings) for (const s of [-1, 1]) {                                  // gold hoops hanging under the hair
      g.strokeStyle = PLUM; g.lineWidth = 9; g.beginPath(); g.arc(s * hw * .47, hh * .3, hw * .055, 0, 6.29); g.stroke();
      g.strokeStyle = L.earrings; g.lineWidth = 5; g.beginPath(); g.arc(s * hw * .47, hh * .3, hw * .055, 0, 6.29); g.stroke(); }
    if (p.back) {                                                              // seen from behind: hair over the whole head, no face
      g.save(); hp(); g.clip(); g.fillStyle = L.hairColor || '#3a2630'; g.fillRect(-hw, -hh, hw * 2, hh * 2);
      g.strokeStyle = shade(L.hairColor || '#3a2630', 1.6); g.lineWidth = 4; for (const x of [-.25, -.05, .15, .3]) { g.beginPath(); g.moveTo(hw * x, -hh * .5); g.quadraticCurveTo(hw * (x + .06), 0, hw * (x - .02), hh * .5); g.stroke(); }
      g.restore(); ink(g, hp);
      if (L.hat && !L.hatBack && L.hat !== 'long') hat(g, L.hat, hw, hh, L, lit);
    } else {
      if (L.ears !== false && sa > .25) {                                      // turned: an ear in the middle of the head (L.ears: false hides it, as in the drop series)
        const k = Math.min(1, (sa - .25) / .3), fyh = L.hat ? hh * .035 : 0; g.save(); g.globalAlpha = k;
        const ex = -sdir * hw * .1, ey = hh * .06 + fyh; g.fillStyle = '#f2eef8'; g.strokeStyle = PLUM; g.lineWidth = 7;
        g.beginPath(); g.ellipse(ex, ey, hw * .06, hh * .085, 0, 0, 6.29); g.fill();
        g.beginPath(); g.ellipse(ex, ey, hw * .06, hh * .085, 0, sdir > 0 ? Math.PI * .35 : -Math.PI * .65, sdir > 0 ? Math.PI * 1.65 : Math.PI * .65); g.stroke();
        g.lineWidth = 5; g.beginPath(); g.arc(ex + sdir * hw * .01, ey, hw * .025, sdir > 0 ? Math.PI * .5 : -Math.PI * .5, sdir > 0 ? Math.PI * 1.5 : Math.PI * .5); g.stroke();
        g.restore(); }
      face(g, hw, hh, p, L);                                                   // after the hat: raised brows stay visible on its edge
    }
    if (L.fbeard && !p.back) {                                                // a pharaoh's false beard: a narrow plaited block under the chin
      const fx2 = clamp(p.look || 0, -1, 1) * hw * .1, bw2 = hw * .085;
      g.fillStyle = '#2e56b0'; g.strokeStyle = PLUM; g.lineWidth = 5; g.beginPath(); g.roundRect(fx2 - bw2, hh * .44, bw2 * 2, hh * .36, 6); g.fill(); g.stroke();
      g.strokeStyle = '#efc24a'; g.lineWidth = 4; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(fx2 - bw2, hh * (.44 + k * .07)); g.lineTo(fx2 + bw2, hh * (.44 + k * .07)); g.stroke(); }
    }
    if (L.hat === 'anubis') { L._dir = (p.look ?? 1) < 0 ? -1 : 1; hat(g, 'anubisFront', hw, hh, L, lit); }
    if (p.shush && !p.back) {                                                  // a finger raised to the lips (0..1: from the chest up to the mouth); use with noArmR
      const k = clamp(p.shush, 0, 1), turn = clamp(p.look || 0, -1, 1), mx = turn * hw * .13, my = (L.hat ? hh * .035 : 0) + hh * .2;
      const fy = (p.shushTo === 'eye' ? -hh * .02 : my + hh * .34) + (1 - k) * hh * .9, sx = bw * .36, sy = sh - 200 - bob;
      g.strokeStyle = PLUM; g.lineCap = 'round'; g.lineWidth = LIMB; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + 40, fy + 60, mx + 14, fy + 10); g.stroke();
      g.fillStyle = PLUM; g.beginPath(); g.arc(mx + 8, fy, 19, 0, 6.29); g.fill();
      g.lineWidth = 15; g.beginPath(); g.moveTo(mx + 2, fy - 8); g.lineTo(mx + 2, fy - 8 - hh * .3 * Math.min(1, k * 1.4)); g.stroke();
    }
    if (L.scar && !p.back) {                                                   // a scar across the left cheek, with stitch marks
      const fx = clamp(p.look || 0, -1, 1) * hw * .1, x0 = fx - hw * .3, y0 = hh * .02;
      g.strokeStyle = '#c86a7a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + hw * .12, y0 + hh * .2); g.stroke();
      g.strokeStyle = PLUM; g.lineWidth = 3.5; for (let k = 0; k < 3; k++) { const u = .2 + k * .3, cx2 = x0 + hw * .12 * u, cy2 = y0 + hh * .2 * u; g.beginPath(); g.moveTo(cx2 - 10, cy2 + 5); g.lineTo(cx2 + 10, cy2 - 5); g.stroke(); }
    }
    if (L.wounds && !p.back) {                                                 // the ear on one side torn and crusted: ragged dark-red scabs at the head's edge, blood running down
      const sd = (p.look || 0) < 0 ? 1 : -1, ex = sd * hw * .46, ey = hh * .04;
      g.save(); hp(); g.clip();
      const blob = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); for (let k = 0; k <= 12; k++) { const a = k / 12 * 6.283, rr = r * (.7 + .3 * Math.abs(Math.sin(k * 2.3 + x))); g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr * 1.3); } g.closePath(); g.fill(); };
      blob(ex, ey, hw * .1, '#6a1626'); blob(ex - sd * 8, ey - 26, hw * .05, '#9a2436'); blob(ex - sd * 4, ey + 30, hw * .06, '#8a1e30'); blob(ex - sd * 14, ey + 4, hw * .035, '#c8384a');
      g.fillStyle = '#9a2436'; for (const [dx, len] of [[-sd * 22, 70], [-sd * 36, 44]]) { g.beginPath(); g.roundRect(ex + dx - 4, ey + 20, 8, len, 4); g.fill(); g.beginPath(); g.arc(ex + dx, ey + 20 + len, 6, 0, 6.29); g.fill(); }
      g.fillStyle = '#3a0c16'; for (const [a, b, r] of [[-10, -14, 6], [6, 12, 5], [-4, 34, 4]]) { g.beginPath(); g.arc(ex + sd * a, ey + b, r, 0, 6.29); g.fill(); }
      g.restore();
      g.strokeStyle = '#8a2234'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-hw * .05, -hh * .38); g.lineTo(hw * .08, -hh * .3); g.stroke();
    }
    if (p.puff && !p.back) {                                                   // p.puff 0..1: cheeks blown up, holding the breath (use with a flat-mouth expr)
      const k = clamp(p.puff, 0, 1), fx = clamp(p.look || 0, -1, 1) * hw * .1, cy = (L.hat ? hh * .035 : 0) + hh * .17;
      g.save(); g.lineWidth = 5; g.strokeStyle = PLUM;
      for (const s of [-1, 1]) { const r = hw * (.05 + .07 * k); g.fillStyle = `rgba(255,${150 - 40 * (p.strain || 0)},${150 - 60 * (p.strain || 0)},${.55 + .3 * k})`;
        g.beginPath(); g.arc(fx + s * hw * (.2 + .02 * k), cy, r, 0, 6.29); g.fill(); g.globalAlpha = .7; g.beginPath(); g.arc(fx + s * hw * (.2 + .02 * k), cy, r, s > 0 ? -1.2 : 1.9, s > 0 ? 1.2 : 4.4); g.stroke(); g.globalAlpha = 1; }
      g.restore();
    }
    if (p.sweat) { g.globalAlpha = Math.min(1, p.sweat); g.fillStyle = '#9fd4ff'; g.strokeStyle = PLUM; g.lineWidth = 5; g.beginPath(); g.moveTo(hw * .44, -hh * .3); g.quadraticCurveTo(hw * .58, -hh * .08, hw * .47, -hh * .04); g.quadraticCurveTo(hw * .35, -hh * .08, hw * .44, -hh * .3); g.fill(); g.stroke(); g.globalAlpha = 1; }
    if (p.laughMarks) { g.strokeStyle = PLUM; g.lineWidth = 6; g.lineCap = 'round'; g.globalAlpha = p.laughMarks; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = (-40 + k * 25) * D2R; g.beginPath(); g.moveTo(s * (hw * .62 + 6), -hh * .1 + Math.sin(a) * 60); g.lineTo(s * (hw * .62 + 36), -hh * .1 + Math.sin(a) * 80); g.stroke(); } g.globalAlpha = 1; }
    g.restore(); g.restore();
    this.tex.needsUpdate = true;
  }
}

// A stick arm in 3D, for a hand that must touch something in the world (a pen on paper, a lamp, a door).
// The card draws no arm on that side (noArmL / noArmR); this tube runs from the card's shoulder to any 3D point.
// Same plum, same width as the drawn arms, on layer 1 (no world ink), so it reads as part of the 2D character.
export class Arm3D {
  constructor(scene, toon) {
    this.toon = toon; const px = toon.px;
    this.mat = new THREE.MeshBasicMaterial({ color: PLUM });
    this.tube = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); this.tube.layers.set(1); this.tube.frustumCulled = false;
    this.dot = new THREE.Mesh(new THREE.SphereGeometry(17 * px, 20, 14), this.mat); this.dot.layers.set(1);
    this.r = LIMB / 2 * px; scene.add(this.tube); scene.add(this.dot); this.hide();
  }
  // side -1 / 1, hand: Vector3 (world), sag: how far the elbow hangs out (m), tint like the card
  set(side, hand, { sag = .06, tint = [1, 1, 1] } = {}) {
    const a = this.toon.shoulder(side), mid = a.clone().lerp(hand, .5);
    mid.y -= sag; mid.x += side * sag * .8 * Math.cos(this.toon.mesh.rotation.y);
    this.tube.geometry.dispose();
    this.tube.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, hand), 14, this.r, 6, false);
    this.dot.position.copy(hand); this.mat.color.set(PLUM).multiply(new THREE.Color().setRGB(...tint));
    this.tube.visible = this.dot.visible = true;
  }
  hide() { this.tube.visible = this.dot.visible = false; }
}

// a talking-mouth value from an amplitude envelope (0..1 per frame) with the 2-3 frame flap of the style
export function flap(env, t, fps = 30) {
  const i = Math.floor(t * fps);
  const a = env[i] || 0;
  if (a < .08) return 0;
  const phase = (i % 3) / 2;                          // open-open-close rhythm on top of the loudness
  return Math.min(1, a * 1.25) * (phase < .9 ? 1 : .25);
}
// Blinks, measured on the reference: one every 0.9-2.4 s, four frames long (half, shut, shut, half), and one across
// every change of expression (swaps = the times of those changes). Returns 0, 0.5 (half) or 1 (shut).
export function blinkAt(t, seed = 1, swaps = [], fps = 30) {
  const shape = f => f < 0 || f > 3 ? 0 : (f === 0 || f === 3 ? .5 : 1);
  let v = 0;
  for (const ts of swaps) v = Math.max(v, shape(Math.round((t - ts) * fps) + 2));
  let s = seed * 7.31, start = .5 + (seed % 3) * .35;
  while (start < t + .2) { v = Math.max(v, shape(Math.floor((t - start) * fps + 1e-6))); s = (s * 9301 + 49297) % 233280; start += .9 + (s / 233280) * 1.5; }
  return v;
}
