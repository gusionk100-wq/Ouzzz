// odin/creatures.js — drawn animal cards (ravens, wolves, Sleipnir, Fenrir), the baby bundle and the runes.
// Same paint rules as the Toons: flat fills with soft shading, plum outline, lidded half-disc eyes.
import * as THREE from 'three';
import { card, HDR } from '/stories/misir/lib.js';
import { addBlend } from '/engine/src/fx.js';
import { D } from '/engine/src/vista.js';

const PLUM = '#2a1a2c';
const shd = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
// fill a path with a vertical gradient (top lit) and stroke it in plum
function fillShape(g, path, top, bot, y0, y1, lw = 10) {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, D(top)); gr.addColorStop(1, D(bot));
  g.fillStyle = gr; path(); g.fill(); g.strokeStyle = PLUM; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; path(); g.stroke();
}
// the style's eye: the lower half of a dark disc under a lid line (open), or a curved line (shut)
function eye(g, x, y, r, { shut = false, col = PLUM, glow = null, lid = .35, round = false } = {}) {
  if (glow) { const gr = g.createRadialGradient(x, y, 0, x, y, r * 4); gr.addColorStop(0, glow); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 4, 0, 6.29); g.fill(); }
  g.strokeStyle = PLUM; g.lineCap = 'round';
  if (shut) { g.lineWidth = r * .5; g.beginPath(); g.moveTo(x - r * 1.2, y); g.quadraticCurveTo(x, y + r * .6, x + r * 1.2, y); g.stroke(); return; }
  if (round) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); g.lineWidth = r * .3; g.stroke(); g.fillStyle = PLUM; g.beginPath(); g.ellipse(x + r * .15, y, r * .28, r * .7, 0, 0, 6.29); g.fill(); return; }
  g.save(); g.beginPath(); g.rect(x - r * 2, y, r * 4, r * 3); g.clip(); g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r * .8, r * (1.2 - lid), 0, 0, 6.29); g.fill(); g.restore();
  g.lineWidth = r * .45; g.beginPath(); g.moveTo(x - r * 1.1, y); g.lineTo(x + r * 1.1, y); g.stroke();
}

// ------------------------------------------------------------------ RAVEN (side view, facing +x). pose: perch | fly (wing 0..1) | land
export function raven(w = .42) {
  const m = card(w, w, 300, (g, W, H, pose = 'perch', wing = 0, open = 0, head = 0) => {
    const s = W / 300; g.save(); g.scale(s, s); g.translate(150, 170);
    const body = '#3a3852', dark = '#24223a', lw = 7;
    // tail
    const tail = () => { g.beginPath(); g.moveTo(-40, 10); g.lineTo(-118, 34); g.lineTo(-112, 52); g.lineTo(-36, 34); g.closePath(); };
    fillShape(g, tail, '#46445e', dark, 10, 52, lw);
    if (pose !== 'perch') {                                    // the far wing, darker
      const a = (wing - .5) * 2;
      const fw = () => { g.beginPath(); g.moveTo(-10, -6); g.quadraticCurveTo(-30, -60 - 50 * a, -90, -100 * a - 20); g.lineTo(-60, -60 * a - 6); g.lineTo(-74, -50 * a + 6); g.lineTo(10, 8); g.closePath(); };
      fillShape(g, fw, dark, '#1c1a30', -100, 20, lw);
    }
    // legs
    if (pose === 'perch') { g.strokeStyle = PLUM; g.lineWidth = 7; for (const x of [-6, 14]) { g.beginPath(); g.moveTo(x, 36); g.lineTo(x + 2, 64); g.lineTo(x + 14, 68); g.stroke(); } }
    else if (pose === 'land') { g.strokeStyle = PLUM; g.lineWidth = 7; for (const x of [-4, 16]) { g.beginPath(); g.moveTo(x, 36); g.lineTo(x + 10, 70); g.stroke(); } }
    // body
    const bd = () => { g.beginPath(); g.moveTo(-50, 18); g.bezierCurveTo(-52, -26, -6, -40, 30, -34); g.bezierCurveTo(56, -30, 60, 0, 50, 22); g.bezierCurveTo(30, 46, -30, 48, -50, 18); g.closePath(); };
    fillShape(g, bd, '#52506e', body, -40, 46, lw);
    // head
    g.save(); g.translate(48, -40); g.rotate(head * .5);
    const hd = () => { g.beginPath(); g.ellipse(0, 0, 34, 30, 0, 0, 6.29); };
    fillShape(g, hd, '#5a5876', body, -30, 30, lw);
    // beak (opens when it caws)
    g.fillStyle = D('#5a5468'); g.strokeStyle = PLUM; g.lineWidth = 6; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(24, -12); g.quadraticCurveTo(62, -10 - open * 8, 80, 2 - open * 10); g.lineTo(28, 4 - open * 2); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(26, 6); g.quadraticCurveTo(54, 10 + open * 12, 70, 10 + open * 16); g.lineTo(24, 12); g.closePath(); g.fill(); g.stroke();
    // eye: white ring, dark disc (a bright bead so it reads on black feathers)
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(8, -8, 10, 0, 6.29); g.fill(); g.lineWidth = 4; g.stroke();
    g.fillStyle = PLUM; g.beginPath(); g.arc(10, -7, 5.5, 0, 6.29); g.fill();
    g.restore();
    // near wing
    if (pose === 'perch') { const nw = () => { g.beginPath(); g.moveTo(-36, -8); g.bezierCurveTo(-10, -24, 30, -18, 34, 6); g.bezierCurveTo(10, 24, -40, 34, -70, 30); g.closePath(); }; fillShape(g, nw, '#4a4866', dark, -24, 34, lw);
      g.strokeStyle = D('#6a6888'); g.lineWidth = 4; for (const y of [8, 18]) { g.beginPath(); g.moveTo(-50, y + 6); g.quadraticCurveTo(-10, y - 2, 20, y + 4); g.stroke(); } }
    else { const a = (wing - .5) * 2;
      const nw = () => { g.beginPath(); g.moveTo(-14, -10); g.quadraticCurveTo(-4, -80 * a - 40, -70, -150 * a - 10); g.lineTo(-40, -96 * a - 4); g.lineTo(-62, -80 * a + 10); g.lineTo(-30, -40 * a + 10); g.lineTo(-44, -20 * a + 20); g.lineTo(20, 12); g.closePath(); };
      fillShape(g, nw, '#55537a', dark, -150, 20, lw); }
    g.restore();
  }, { layer: 1 });
  m.set = (pose, wing = 0, open = 0, head = 0) => m.paint(`${pose}${Math.round(wing * 12)}${Math.round(open * 4)}${Math.round(head * 8)}`, pose, wing, open, head);
  return m;
}

// ------------------------------------------------------------------ WOLF (side view, facing +x). pose: stand | lie | walk(step)
export function wolf(w = 1.7, { fur = '#a8aebc', back = '#6c7286', belly = '#e2e6ee' } = {}) {
  const m = card(w, w * .62, 640, (g, W, H, pose = 'stand', step = 0, shut = 0, ear = 0) => {
    const s = W / 640; g.save(); g.scale(s, s); g.translate(320, 250);
    const lw = 10, lie = pose === 'lie';
    g.save(); if (lie) g.translate(0, 62);
    // far legs
    if (!lie) for (const [x, ph] of [[-150, .5], [120, 0]]) { const a = Math.sin((step + ph) * 6.283) * 18; const lg = () => { g.beginPath(); g.moveTo(x - 16, 30); g.lineTo(x - 14 + a, 136); g.lineTo(x + 14 + a, 136); g.lineTo(x + 18, 30); g.closePath(); }; fillShape(g, lg, shd(fur, .8), shd(fur, .6), 30, 136, lw); }
    // tail
    const tl = () => { g.beginPath(); g.moveTo(-200, -20); g.bezierCurveTo(-270, -10 + (lie ? 20 : 0), -300, 50, -296, lie ? 70 : 96); g.bezierCurveTo(-270, 80, -240, 40, -196, 16); g.closePath(); };
    fillShape(g, tl, fur, back, -30, 96, lw);
    // body
    const bd = () => { g.beginPath(); g.moveTo(-210, -10); g.bezierCurveTo(-210, -70, -100, -84, 40, -78); g.bezierCurveTo(140, -76, 190, -60, 190, -10);
      g.bezierCurveTo(194, 40, 150, lie ? 70 : 54, 80, lie ? 72 : 50); g.lineTo(-120, lie ? 74 : 52); g.bezierCurveTo(-190, 56, -214, 30, -210, -10); g.closePath(); };
    fillShape(g, bd, shd(fur, 1.06), back, -84, 60, lw);
    g.save(); bd(); g.clip(); g.fillStyle = D(belly); g.beginPath(); g.ellipse(-20, lie ? 70 : 56, 190, 36, 0, 0, 6.29); g.fill(); g.restore(); g.strokeStyle = PLUM; g.lineWidth = lw; bd(); g.stroke();
    // near legs
    if (!lie) for (const [x, ph] of [[-120, 0], [150, .5]]) { const a = Math.sin((step + ph) * 6.283) * 18; const lg = () => { g.beginPath(); g.moveTo(x - 20, 20); g.lineTo(x - 16 + a, 140); g.lineTo(x + 18 + a, 140); g.lineTo(x + 22, 20); g.closePath(); }; fillShape(g, lg, fur, shd(fur, .78), 20, 140, lw);
      g.fillStyle = D(shd(fur, .7)); g.beginPath(); g.ellipse(x + a + 4, 142, 26, 10, 0, 0, 6.29); g.fill(); g.stroke(); }
    else { const pw = () => { g.beginPath(); g.roundRect(150, 40, 130, 34, 16); }; fillShape(g, pw, fur, shd(fur, .78), 40, 74, lw); }
    // neck ruff + head
    const hx = lie ? 210 : 200, hy = lie ? 10 : -96;
    const rf = () => { g.beginPath(); g.moveTo(120, -70); g.bezierCurveTo(170, -130, hx + 30, hy - 40, hx + 40, hy + 10); g.bezierCurveTo(hx + 20, hy + 80, 200, 40, 150, 30); g.closePath(); };
    fillShape(g, rf, shd(fur, 1.08), back, hy - 40, 40, lw);
    g.save(); g.translate(hx + 40, hy);
    const hd = () => { g.beginPath(); g.moveTo(-70, -10); g.bezierCurveTo(-60, -60, -10, -70, 30, -50); g.lineTo(110, -16); g.quadraticCurveTo(128, -6, 118, 12); g.lineTo(60, 30); g.bezierCurveTo(10, 50, -60, 40, -70, -10); g.closePath(); };
    for (const [ex, ew] of [[-20, 1], [10, .9]]) { const er = () => { g.beginPath(); g.moveTo(ex - 22, -50); g.lineTo(ex - 6 - ear * 10, -110 * ew); g.lineTo(ex + 18, -46); g.closePath(); }; fillShape(g, er, shd(fur, 1.05), back, -110, -46, lw - 2); }
    fillShape(g, hd, shd(fur, 1.1), shd(fur, .82), -70, 50, lw);
    g.fillStyle = D(belly); g.beginPath(); g.moveTo(40, 14); g.lineTo(112, 10); g.lineTo(60, 30); g.closePath(); g.fill();
    g.fillStyle = PLUM; g.beginPath(); g.ellipse(118, -4, 12, 10, 0, 0, 6.29); g.fill();
    eye(g, 20, -22, 14, { shut: shut > .5, col: PLUM, lid: .4 });
    g.restore(); g.restore(); g.restore();
  }, { layer: 1 });
  m.set = (pose, step = 0, shut = 0, ear = 0) => m.paint(`${pose}${Math.round(step * 16) % 16}${shut > .5 ? 1 : 0}${Math.round(ear * 4)}`, pose, step, shut, ear);
  return m;
}

// ------------------------------------------------------------------ SLEIPNIR: a grey horse with eight legs (side view, facing +x)
export function sleipnir(w = 2.8) {
  const m = card(w, w * .82, 720, (g, W, H, step = 0, gallop = 0) => {
    const s = W / 720; g.save(); g.scale(s, s); g.translate(360, 300);
    const coat = '#c4cad6', dark = '#8890a4', mane = '#e8ecf4', lw = 10;
    const leg = (x, ph, near) => { const k = Math.sin((step + ph) * 6.283) * (gallop ? 34 : 4), kn = Math.cos((step + ph) * 6.283) * (gallop ? 24 : 2);
      const lg = () => { g.beginPath(); g.moveTo(x - 18, 40); g.lineTo(x - 14 + k * .5, 140 - Math.max(0, kn)); g.lineTo(x - 10 + k, 262 - Math.max(0, kn) * 1.4); g.lineTo(x + 16 + k, 262 - Math.max(0, kn) * 1.4); g.lineTo(x + 14 + k * .5, 140 - Math.max(0, kn)); g.lineTo(x + 20, 40); g.closePath(); };
      fillShape(g, lg, near ? coat : shd(coat, .78), near ? dark : shd(dark, .75), 40, 262, lw - 2);
      g.fillStyle = D('#4a4660'); g.beginPath(); g.roundRect(x - 14 + k, 250 - Math.max(0, kn) * 1.4, 34, 18, 4); g.fill(); g.strokeStyle = PLUM; g.lineWidth = 6; g.stroke(); };
    // far legs: 4 (two pairs), near legs: 4 — eight in all, each pair slightly offset
    for (const [x, ph] of [[-196, .55], [-160, .3], [130, .05], [166, .8]]) leg(x, ph, false);
    const tl = () => { g.beginPath(); g.moveTo(-250, -40); g.bezierCurveTo(-330, -20 - gallop * 30, -350, 60, -330, 150 - gallop * 60); g.bezierCurveTo(-300, 110, -280, 40, -240, 0); g.closePath(); };
    fillShape(g, tl, mane, '#b8c0d0', -40, 150, lw);
    const bd = () => { g.beginPath(); g.moveTo(-260, -20); g.bezierCurveTo(-270, -100, -130, -110, 20, -96); g.bezierCurveTo(140, -90, 210, -80, 230, -20);
      g.bezierCurveTo(236, 40, 200, 70, 130, 76); g.lineTo(-180, 76); g.bezierCurveTo(-250, 70, -262, 30, -260, -20); g.closePath(); };
    fillShape(g, bd, '#dce1ea', dark, -110, 80, lw);
    for (const [x, ph] of [[-176, .05], [-140, .8], [150, .55], [186, .3]]) leg(x, ph, true);
    // neck + head
    const nk = () => { g.beginPath(); g.moveTo(130, -80); g.bezierCurveTo(170, -170, 220, -230, 270, -250); g.lineTo(330, -200); g.bezierCurveTo(290, -150, 260, -60, 230, 0); g.closePath(); };
    fillShape(g, nk, '#e2e6ee', dark, -250, 0, lw);
    const hd = () => { g.beginPath(); g.moveTo(250, -270); g.bezierCurveTo(290, -300, 340, -280, 380, -210); g.quadraticCurveTo(400, -170, 372, -158); g.bezierCurveTo(340, -150, 310, -170, 290, -180); g.bezierCurveTo(260, -200, 236, -230, 250, -270); g.closePath(); };
    fillShape(g, hd, '#e6eaf2', dark, -300, -150, lw);
    const er = () => { g.beginPath(); g.moveTo(262, -268); g.lineTo(256, -320); g.lineTo(286, -282); g.closePath(); }; fillShape(g, er, coat, dark, -320, -268, lw - 2);
    g.fillStyle = PLUM; g.beginPath(); g.ellipse(372, -178, 7, 9, .4, 0, 6.29); g.fill();
    eye(g, 300, -246, 11, { lid: .35 });
    // mane
    g.fillStyle = D(mane); g.strokeStyle = PLUM; g.lineWidth = 8; g.beginPath(); g.moveTo(250, -270);
    for (let k = 0; k < 6; k++) { const u = k / 6; g.lineTo(240 - u * 110 - 30, -250 + u * 170 - 10 - gallop * 14); g.lineTo(236 - u * 110 - 10, -240 + u * 170 + 10); }
    g.lineTo(130, -80); g.lineTo(196, -160); g.closePath(); g.fill(); g.stroke();
    // a saddle cloth
    g.fillStyle = D('#7a3a4a'); g.beginPath(); g.roundRect(-70, -100, 150, 90, 16); g.fill(); g.stroke();
    g.strokeStyle = D('#d8a848'); g.lineWidth = 6; g.beginPath(); g.roundRect(-58, -88, 126, 66, 10); g.stroke();
    g.restore();
  }, { layer: 1 });
  m.set = (step, gallop = 0) => m.paint(`${Math.round(step * 24) % 24}${gallop}`, step, gallop);
  return m;
}

// ------------------------------------------------------------------ FENRIR: the giant wolf. pose: lie (head on paws) | run (leap phase)
export function fenrir(w = 9) {
  const m = card(w, w * .56, 1600, (g, W, H, pose = 'lie', eyeOpen = 0, mouth = 0, step = 0) => {
    const s = W / 1600; g.save(); g.scale(s, s); g.translate(800, 470);
    const fur = '#585e78', back = '#363a52', light = '#8a90a8', lw = 16;
    if (pose === 'lie') {
      const tl = () => { g.beginPath(); g.moveTo(-560, 120); g.bezierCurveTo(-740, 120, -760, 280, -640, 300); g.bezierCurveTo(-600, 260, -560, 200, -500, 190); g.closePath(); }; fillShape(g, tl, fur, back, 120, 300, lw);
      const bd = () => { g.beginPath(); g.moveTo(-600, 200); g.bezierCurveTo(-640, -60, -300, -200, 40, -190); g.bezierCurveTo(300, -180, 440, -120, 470, 40); g.bezierCurveTo(480, 200, 420, 280, 300, 290); g.lineTo(-500, 300); g.bezierCurveTo(-580, 290, -600, 250, -600, 200); g.closePath(); };
      fillShape(g, bd, '#666c88', back, -200, 300, lw);
      g.strokeStyle = D('#4a4e68'); g.lineWidth = 7; for (let k = 0; k < 9; k++) { const x = -480 + k * 100; g.beginPath(); g.moveTo(x, -120 + Math.abs(k - 4) * 14); g.quadraticCurveTo(x + 30, -60, x + 10, 0); g.stroke(); }
      const pw = () => { g.beginPath(); g.roundRect(250, 210, 360, 90, 40); }; fillShape(g, pw, fur, back, 210, 300, lw);
      g.strokeStyle = PLUM; g.lineWidth = 8; for (const x of [540, 570]) { g.beginPath(); g.moveTo(x, 250); g.lineTo(x, 300); g.stroke(); }
    } else {
      const k = Math.sin(step * 6.283), k2 = Math.cos(step * 6.283);
      g.save(); g.translate(0, -k * 40);
      const lg = (x, a, col) => { const p = () => { g.beginPath(); g.moveTo(x - 40, 60); g.lineTo(x - 30 + a, 300); g.lineTo(x + 40 + a, 300); g.lineTo(x + 40, 60); g.closePath(); }; fillShape(g, p, col, back, 60, 300, lw); };
      lg(-380, -110 * k2, shd(fur, .8)); lg(300, 120 * k2, shd(fur, .8));
      const tl = () => { g.beginPath(); g.moveTo(-500, -60); g.bezierCurveTo(-700, -160, -780, -100, -760, -40); g.bezierCurveTo(-680, -60, -600, 0, -500, 20); g.closePath(); }; fillShape(g, tl, fur, back, -160, 20, lw);
      const bd = () => { g.beginPath(); g.moveTo(-540, 0); g.bezierCurveTo(-560, -160, -300, -220, 40, -210); g.bezierCurveTo(300, -200, 430, -160, 460, -40); g.bezierCurveTo(470, 60, 400, 120, 300, 120); g.lineTo(-420, 110); g.bezierCurveTo(-520, 100, -540, 60, -540, 0); g.closePath(); };
      fillShape(g, bd, '#666c88', back, -220, 120, lw);
      lg(-300, 120 * k2, fur); lg(380, -110 * k2, fur);
      g.restore();
    }
    // the head (big, in front, turned a little to us)
    const hx = pose === 'lie' ? 470 : 480, hy = pose === 'lie' ? 120 : -170;
    g.save(); g.translate(hx, hy);
    const rf = () => { g.beginPath(); g.moveTo(-260, -40); g.bezierCurveTo(-220, -220, -60, -250, 40, -200); g.lineTo(-40, 200); g.bezierCurveTo(-160, 200, -260, 120, -260, -40); g.closePath(); }; fillShape(g, rf, '#6e7490', back, -250, 200, lw);
    for (const ex of [-120, -20]) { const er = () => { g.beginPath(); g.moveTo(ex - 50, -150); g.lineTo(ex - 10, -330); g.lineTo(ex + 50, -150); g.closePath(); }; fillShape(g, er, '#6e7490', back, -330, -150, lw - 4); }
    const jaw = () => { g.beginPath(); g.moveTo(-60, 60); g.lineTo(300, 70 + mouth * 40); g.quadraticCurveTo(330, 90 + mouth * 120, 280, 110 + mouth * 150); g.lineTo(-40, 140); g.closePath(); };
    if (mouth > .05) { g.fillStyle = D('#5a1f2e'); g.beginPath(); g.moveTo(0, 40); g.lineTo(320, 40); g.lineTo(300, 90 + mouth * 140); g.lineTo(-20, 130); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(60 + k * 42, 44); g.lineTo(78 + k * 42, 44); g.lineTo(69 + k * 42, 80); g.closePath(); g.fill(); g.beginPath(); g.moveTo(50 + k * 40, 98 + mouth * 130); g.lineTo(68 + k * 40, 98 + mouth * 130); g.lineTo(59 + k * 40, 66 + mouth * 120); g.closePath(); g.fill(); } }
    fillShape(g, jaw, '#7a809a', back, 60, 160, lw);
    const hd = () => { g.beginPath(); g.moveTo(-200, -20); g.bezierCurveTo(-190, -170, -40, -200, 60, -150); g.lineTo(320, -40); g.quadraticCurveTo(360, -10, 330, 30); g.lineTo(320, 50); g.lineTo(-40, 70); g.bezierCurveTo(-160, 80, -200, 40, -200, -20); g.closePath(); };
    fillShape(g, hd, '#7e84a0', shd(fur, .9), -200, 70, lw);
    g.fillStyle = D(light); g.beginPath(); g.moveTo(120, 20); g.lineTo(320, 0); g.lineTo(310, 40); g.lineTo(100, 60); g.closePath(); g.fill();
    g.fillStyle = PLUM; g.beginPath(); g.ellipse(334, -12, 30, 24, 0, 0, 6.29); g.fill();
    // the eye: shut, or open, yellow and glowing
    const ex = -30, ey = -70;
    if (eyeOpen < .1) { g.strokeStyle = PLUM; g.lineWidth = 12; g.beginPath(); g.moveTo(ex - 44, ey); g.quadraticCurveTo(ex, ey + 22, ex + 44, ey); g.stroke(); }
    else { const r = 40;
      const gr = g.createRadialGradient(ex, ey, 0, ex, ey, r * 3.5); gr.addColorStop(0, 'rgba(255,214,70,.85)'); gr.addColorStop(1, 'rgba(255,200,40,0)'); g.globalAlpha = eyeOpen; g.fillStyle = gr; g.beginPath(); g.arc(ex, ey, r * 3.5, 0, 6.29); g.fill();
      g.save(); g.beginPath(); g.ellipse(ex, ey, r * 1.15, r * eyeOpen * .9, 0, 0, 6.29); g.clip();
      g.fillStyle = '#ffd23a'; g.fillRect(ex - r * 2, ey - r * 2, r * 4, r * 4); g.fillStyle = PLUM; g.beginPath(); g.ellipse(ex + 6, ey, r * .22, r * .8, 0, 0, 6.29); g.fill(); g.restore();
      g.strokeStyle = PLUM; g.lineWidth = 11; g.beginPath(); g.ellipse(ex, ey, r * 1.15, r * eyeOpen * .9, 0, 0, 6.29); g.stroke(); g.globalAlpha = 1; }
    g.restore(); g.restore();
  }, { layer: 1 });
  m.set = (pose, eyeOpen = 0, mouth = 0, step = 0) => m.paint(`${pose}${Math.round(eyeOpen * 10)}${Math.round(mouth * 10)}${Math.round(step * 16) % 16}`, pose, eyeOpen, mouth, step);
  return m;
}

// ------------------------------------------------------------------ the baby: a swaddled bundle with a tiny egg face
export function baby(w = .5) {
  const m = card(w, w * .7, 320, (g, W, H, open = 0) => {
    const s = W / 320; g.save(); g.scale(s, s); g.translate(160, 116);
    const bl = () => { g.beginPath(); g.ellipse(-10, 20, 140, 72, -.08, 0, 6.29); }; fillShape(g, bl, '#e8dcc4', '#b8a888', -60, 90, 9);
    g.strokeStyle = D('#a89878'); g.lineWidth = 5; for (const x of [-70, -30, 10]) { g.beginPath(); g.moveTo(x, -40); g.quadraticCurveTo(x + 20, 20, x - 4, 80); g.stroke(); }
    const hd = () => { g.beginPath(); g.ellipse(80, -6, 62, 56, 0, 0, 6.29); }; fillShape(g, hd, '#ffffff', '#e6e1f4', -60, 50, 8);
    const hood = () => { g.beginPath(); g.arc(80, -6, 72, Math.PI * .55, Math.PI * 1.75); g.arc(80, -6, 60, Math.PI * 1.75, Math.PI * .55, true); g.closePath(); }; fillShape(g, hood, '#d8c8a8', '#a89878', -80, 60, 7);
    for (const x of [66, 104]) eye(g, x, -6, 9, { shut: open < .5, lid: .3 });
    g.strokeStyle = PLUM; g.lineWidth = 5; g.beginPath(); g.arc(86, 22, 7, .2, Math.PI - .2); g.stroke();
    g.restore();
  }, { layer: 1 });
  m.set = (open = 0) => m.paint(open > .5 ? 1 : 0, open);
  return m;
}

// ------------------------------------------------------------------ RUNES: the Elder Futhark as line strokes in a unit cell (x -.5..5, y -1..1)
export const FUTHARK = [
  ['ᚠ', 'F', [[[0, -1], [0, 1]], [[0, -.35], [.42, -.85]], [[0, .1], [.42, -.4]]]],
  ['ᚢ', 'U', [[[-.35, 1], [-.35, -1], [.35, -.45], [.35, 1]]]],
  ['ᚦ', 'TH', [[[-.3, -1], [-.3, 1]], [[-.3, -.5], [.3, 0], [-.3, .5]]]],
  ['ᚨ', 'A', [[[-.2, -1], [-.2, 1]], [[-.2, -.95], [.35, -.45]], [[-.2, -.45], [.35, .05]]]],
  ['ᚱ', 'R', [[[-.3, -1], [-.3, 1]], [[-.3, -1], [.3, -.55], [-.3, -.1], [.32, 1]]]],
  ['ᚲ', 'K', [[[.3, -.6], [-.25, -.1], [.3, .4]]]],
  ['ᚷ', 'G', [[[-.4, -.9], [.4, .9]], [[.4, -.9], [-.4, .9]]]],
  ['ᚹ', 'W', [[[-.3, -1], [-.3, 1]], [[-.3, -1], [.3, -.6], [-.3, -.2]]]],
  ['ᚺ', 'H', [[[-.35, -1], [-.35, 1]], [[.35, -1], [.35, 1]], [[-.35, -.35], [.35, .15]]]],
  ['ᚾ', 'N', [[[0, -1], [0, 1]], [[-.32, -.3], [.32, .15]]]],
  ['ᛁ', 'I', [[[0, -1], [0, 1]]]],
  ['ᛃ', 'J', [[[-.05, -.8], [-.38, -.4], [-.05, 0]], [[.05, 0], [.38, .4], [.05, .8]]]],
  ['ᛇ', 'EI', [[[0, -1], [0, 1]], [[0, -1], [.32, -.7]], [[0, 1], [-.32, .7]]]],
  ['ᛈ', 'P', [[[-.3, -1], [-.3, 1]], [[-.3, -.95], [.25, -.55], [.32, -.9]], [[-.3, .95], [.25, .55], [.32, .9]]]],
  ['ᛉ', 'Z', [[[0, -1], [0, 1]], [[0, -.3], [-.4, -.9]], [[0, -.3], [.4, -.9]]]],
  ['ᛊ', 'S', [[[-.28, -1], [.22, -.45], [-.22, .45], [.28, 1]]]],
  ['ᛏ', 'T', [[[0, -1], [0, 1]], [[-.4, -.5], [0, -1], [.4, -.5]]]],
  ['ᛒ', 'B', [[[-.3, -1], [-.3, 1]], [[-.3, -1], [.3, -.5], [-.3, 0], [.3, .5], [-.3, 1]]]],
  ['ᛖ', 'E', [[[-.35, 1], [-.35, -1], [0, -.4], [.35, -1], [.35, 1]]]],
  ['ᛗ', 'M', [[[-.35, 1], [-.35, -1]], [[.35, 1], [.35, -1]], [[-.35, -1], [.35, -.2]], [[.35, -1], [-.35, -.2]]]],
  ['ᛚ', 'L', [[[-.2, -1], [-.2, 1]], [[-.2, -1], [.32, -.5]]]],
  ['ᛜ', 'NG', [[[0, -.6], [.35, 0], [0, .6], [-.35, 0], [0, -.6]]]],
  ['ᛞ', 'D', [[[-.4, -1], [-.4, 1], [.4, -1], [.4, 1], [-.4, -1]]]],
  ['ᛟ', 'O', [[[-.4, 1], [.3, 0], [0, -.55], [-.3, 0], [.4, 1]]]],
];
export const EYE_RUNE = [[[0, -1], [0, 1]], [[-.4, 0], [-.2, -.25], [.2, -.25], [.4, 0], [.2, .25], [-.2, .25], [-.4, 0]], [[0, -.12], [.08, 0], [0, .12], [-.08, 0], [0, -.12]]];
export const runeStrokes = l => l === 'EYE' ? EYE_RUNE : FUTHARK.find(r => r[1] === l)[2];
// draw one rune: letter (Latin key) or the strokes themselves, centred at (x, y), cell height 2s
export function drawRune(g, l, x, y, s, { col = '#9fe0ff', w = .16, glowCol = null } = {}) {
  const st = Array.isArray(l) ? l : runeStrokes(l);
  g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineJoin = 'round';
  const pass = (lw, c) => { g.strokeStyle = c; g.lineWidth = lw; for (const p of st) { g.beginPath(); p.forEach(([a, b], k) => k ? g.lineTo(a * s, b * s) : g.moveTo(a * s, b * s)); g.stroke(); } };
  if (glowCol) { g.filter = `blur(${s * .12}px)`; pass(s * w * 2.6, glowCol); g.filter = 'none'; }
  pass(s * w, col); g.restore();
}
// a glowing rune sprite in the world (additive, layer 1): .set(a) fades it
export function runeGlow(letter, size = .5, color = '#8fdcff') {
  const m = card(size, size, 256, (g, W, H) => {
    drawRune(g, letter, W / 2, H / 2, W * .36, { col: 'rgba(170,235,255,1)', w: .14, glowCol: 'rgba(90,190,255,.9)' });
  }, { add: true, gain: 1.6 });
  m.material.opacity = 0; m.material.transparent = true;
  m.set = a => { m.visible = a > .01; m.material.opacity = Math.min(1, a); };
  m.letter = letter; return m;
}
// a carved rune: dark grooves with a pale cut edge (on wood or stone), as a flat card
export function runeCarve(letter, size = .4, { col = '#3a2a2a', edge = '#e8d8b8' } = {}) {
  return card(size, size, 256, (g, W, H) => {
    drawRune(g, letter, W / 2 + 3, H / 2 + 3, W * .36, { col: edge, w: .13 });
    drawRune(g, letter, W / 2, H / 2, W * .36, { col, w: .11 });
  }, { layer: 1 });
}
// the rune chart: 24 runes with their letters, on old parchment (a canvas; used on the cabin wall and full-screen)
export function chartCanvas(Wd = 1600, Hd = 900) {
  const c = document.createElement('canvas'); c.width = Wd; c.height = Hd; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, Hd); gr.addColorStop(0, D('#efe0bc')); gr.addColorStop(1, D('#d8c090')); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd);
  for (let i = 0; i < 400; i++) { g.globalAlpha = .05; g.fillStyle = D('#8a6a3a'); g.beginPath(); g.ellipse(Math.random() * Wd, Math.random() * Hd, 20 + Math.random() * 60, 10 + Math.random() * 30, 0, 0, 6.29); g.fill(); } g.globalAlpha = 1;
  g.strokeStyle = D('#6a4a2a'); g.lineWidth = Wd * .008; g.strokeRect(Wd * .02, Hd * .03, Wd * .96, Hd * .94);
  g.fillStyle = D('#4a2a1a'); g.font = `900 ${Hd * .07}px "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('THE RUNES', Wd / 2, Hd * .12);
  const cols = 8, cw = Wd * .9 / cols, rh = Hd * .26;
  FUTHARK.forEach(([, l], i) => {
    const cx = Wd * .05 + cw * (i % cols + .5), cy = Hd * .32 + rh * Math.floor(i / cols);
    drawRune(g, l, cx, cy - rh * .1, rh * .26, { col: D('#3a1a10'), w: .14 });
    g.fillStyle = D('#8a3a1a'); g.font = `900 ${rh * .2}px "Arial Black", sans-serif`; g.fillText(l, cx, cy + rh * .3);
  });
  return c;
}
export { HDR, addBlend };
