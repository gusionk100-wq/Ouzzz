// dragon/creatures.js — the dragon (a drawn card, side view facing +x) and the gold.
// Same paint rules as the Toons: flat fills with soft top light, plum outline, the style's lidded eyes.
import * as THREE from 'three';
import { card, HDR, cv, tx } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';
import { rng } from '/engine/src/paint.js';

const PLUM = '#2a1a2c';
function fillShape(g, path, top, bot, y0, y1, lw = 12) {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, D(top)); gr.addColorStop(1, D(bot));
  g.fillStyle = gr; path(); g.fill(); g.strokeStyle = PLUM; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; path(); g.stroke();
}

// ------------------------------------------------------------------ THE DRAGON
// cover 0..1 (sit only): the far wing swings down over the left side, a roof over whoever stands there
// pose: 'sit' (upright, neck up) | 'curl' (lying, head low on the ground) | 'fly' (wings spread, wing = flap phase 0..1)
// expr: 'calm' | 'soft' (eyes shut, content) | 'scared' (round eye, brow up) | 'angry' · mouth 0..1 · glow 0..1 (fire in the throat)
export function dragon(w = 6) {
  const m = card(w, w * .72, 1800, (g, W, H, pose = 'sit', expr = 'calm', mouth = 0, wing = 0, glow = 0, wingUp = 0, cover = 0) => {
    const s = W / 1800; g.save(); g.scale(s, s); g.translate(900, 700);
    const red = '#d0453a', redD = '#7a2230', redL = '#ee6a4a', belly = '#f2c46a', bellyD = '#c88a3a', wingM = '#b83a3e', wingD = '#6a1e2e', horn = '#f2e6c8', lw = 14;
    const flyP = pose === 'fly', curl = pose === 'curl';
    // ---- wing (far side first when spread) ----
    const wingShape = (sx, sy, ang, spread, k) => {   // shoulder (sx, sy), ang = base angle, spread 0..1 (folded..open)
      const L = (380 + 360 * spread) * k, a = ang;
      const tip = [sx + Math.cos(a) * L, sy + Math.sin(a) * L];
      const f1 = [sx + Math.cos(a + .5 + .4 * spread) * L * .86, sy + Math.sin(a + .5 + .4 * spread) * L * .86];
      const f2 = [sx + Math.cos(a + 1.0 + .7 * spread) * L * .7, sy + Math.sin(a + 1.0 + .7 * spread) * L * .7];
      const back = [sx - 120 * k, sy + 60 * k];
      const p = () => { g.beginPath(); g.moveTo(sx, sy); g.lineTo(tip[0], tip[1]);
        g.quadraticCurveTo((tip[0] + f1[0]) / 2 + 20, (tip[1] + f1[1]) / 2 + 40, f1[0], f1[1]);
        g.quadraticCurveTo((f1[0] + f2[0]) / 2 + 20, (f1[1] + f2[1]) / 2 + 40, f2[0], f2[1]);
        g.quadraticCurveTo((f2[0] + back[0]) / 2 + 10, (f2[1] + back[1]) / 2 + 30, back[0], back[1]); g.closePath(); };
      fillShape(g, p, wingM, wingD, sy - L, sy + L * .4, lw);
      g.strokeStyle = PLUM; g.lineWidth = 9; for (const f of [f1, f2]) { g.beginPath(); g.moveTo(sx, sy); g.lineTo(f[0], f[1]); g.stroke(); }
      g.strokeStyle = D(redD); g.lineWidth = 22; g.beginPath(); g.moveTo(sx, sy); g.lineTo(tip[0], tip[1]); g.stroke();
      g.strokeStyle = PLUM; g.lineWidth = 7; g.beginPath(); g.moveTo(sx, sy); g.lineTo(tip[0], tip[1]); g.stroke();
      g.fillStyle = horn; g.beginPath(); g.arc(tip[0], tip[1], 12, 0, 6.29); g.fill(); g.stroke();
    };
    let flapA = 0; if (flyP) flapA = Math.sin(wing * 6.283);
    if (flyP) wingShape(-40, -40, -1.9 - .5 * flapA, 1, .9);
    else if (!curl && cover > 0) wingShape(-90, -60, (-2.1 + .18 - wingUp * .48) * (1 - cover) + -3.48 * cover, (.15 + wingUp * .85) * (1 - cover) + .95 * cover, .95 + .12 * cover);   // cover: the wing comes down over the left like a roof
    else if (!curl) wingShape(-90, -60, -2.1 + .9 * (1 - wingUp) * .2 - wingUp * .3, .15 + wingUp * .85, .95);
    // ---- tail ----
    const tail = curl
      ? () => { g.beginPath(); g.moveTo(-420, 300); g.bezierCurveTo(-700, 320, -760, 420, -540, 440); g.bezierCurveTo(-300, 450, 0, 450, 220, 430); g.lineTo(230, 400); g.bezierCurveTo(0, 410, -300, 410, -520, 400); g.bezierCurveTo(-660, 390, -600, 340, -420, 340); g.closePath(); }
      : flyP ? () => { g.beginPath(); g.moveTo(-300, 40); g.bezierCurveTo(-560, 80, -720, 20, -820, 120); g.lineTo(-800, 150); g.bezierCurveTo(-700, 80, -540, 140, -280, 120); g.closePath(); }
      : () => { g.beginPath(); g.moveTo(-260, 300); g.bezierCurveTo(-520, 420, -760, 400, -820, 300); g.lineTo(-790, 290); g.bezierCurveTo(-720, 360, -520, 360, -250, 240); g.closePath(); };
    fillShape(g, tail, red, redD, 0, 450, lw);
    const tip = curl ? [230, 416] : flyP ? [-812, 136] : [-806, 296];
    const spade = () => { g.beginPath(); g.moveTo(tip[0], tip[1] - 46); g.lineTo(tip[0] + (curl ? 70 : -70), tip[1]); g.lineTo(tip[0], tip[1] + 46); g.lineTo(tip[0] + (curl ? 20 : -20), tip[1]); g.closePath(); };
    fillShape(g, spade, redL, redD, tip[1] - 46, tip[1] + 46, lw - 4);
    // ---- back leg ----
    if (!flyP) { const lg = curl ? () => { g.beginPath(); g.ellipse(-260, 330, 170, 90, -.1, 0, 6.29); } : () => { g.beginPath(); g.ellipse(-170, 250, 170, 140, -.4, 0, 6.29); };
      fillShape(g, lg, red, redD, 160, 420, lw);
      const ft = curl ? [-130, 400] : [-90, 380]; const fp = () => { g.beginPath(); g.roundRect(ft[0] - 70, ft[1] - 20, 160, 50, 24); }; fillShape(g, fp, red, redD, ft[1] - 20, ft[1] + 30, lw - 2);
      g.fillStyle = horn; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(ft[0] + 50 + k * 14, ft[1] + 14); g.lineTo(ft[0] + 86 + k * 10, ft[1] + 30); g.lineTo(ft[0] + 46 + k * 14, ft[1] + 30); g.closePath(); g.fill(); g.lineWidth = 5; g.stroke(); } }
    // ---- body ----
    const body = curl ? () => { g.beginPath(); g.ellipse(-60, 300, 480, 140, 0, 0, 6.29); }
      : flyP ? () => { g.beginPath(); g.ellipse(-40, 60, 330, 140, -.06, 0, 6.29); }
      : () => { g.beginPath(); g.ellipse(-20, 140, 280, 250, -.35, 0, 6.29); };
    fillShape(g, body, redL, redD, curl ? 160 : flyP ? -80 : -110, curl ? 440 : flyP ? 200 : 390, lw);
    // belly plates
    g.save(); body(); g.clip();
    const bel = curl ? () => { g.beginPath(); g.ellipse(-40, 410, 440, 90, 0, 0, 6.29); } : flyP ? () => { g.beginPath(); g.ellipse(-20, 170, 300, 80, 0, 0, 6.29); } : () => { g.beginPath(); g.ellipse(130, 190, 150, 230, -.3, 0, 6.29); };
    fillShape(g, bel, belly, bellyD, -100, 480, 0);
    g.strokeStyle = D(bellyD); g.lineWidth = 7;
    if (!curl && !flyP) for (let k = 0; k < 7; k++) { const y = -10 + k * 58; g.beginPath(); g.moveTo(20 + k * 14, y); g.quadraticCurveTo(110 + k * 12, y + 18, 230 + k * 2, y - 10); g.stroke(); }
    else for (let k = 0; k < 9; k++) { const x = -380 + k * 90; g.beginPath(); g.moveTo(x, curl ? 340 : 110); g.quadraticCurveTo(x + 14, curl ? 400 : 170, x, curl ? 450 : 240); g.stroke(); }
    g.restore(); g.strokeStyle = PLUM; g.lineWidth = lw; body(); g.stroke();
    // spikes along the back
    g.fillStyle = D(horn);
    const spk = curl ? [...Array(7)].map((_, k) => [-440 + k * 120, 170 - Math.sin(k / 6 * Math.PI) * 14]) : flyP ? [...Array(6)].map((_, k) => [-300 + k * 100, -70 - Math.sin(k / 5 * Math.PI) * 14]) : [[-230, -10], [-170, -80], [-90, -120]];
    for (const [x, y] of spk) { g.beginPath(); g.moveTo(x - 24, y + 14); g.lineTo(x, y - 40); g.lineTo(x + 24, y + 14); g.closePath(); g.fill(); g.lineWidth = 6; g.strokeStyle = PLUM; g.stroke(); }
    // ---- wing (near side, folded) ----
    if (curl) wingShape(-160, 200, -2.9, .1, .9);
    if (flyP) wingShape(20, -30, -1.6 + .7 * flapA, 1, 1);
    // ---- front leg ----
    if (!flyP) { const fx = curl ? 300 : 210, fy = curl ? 320 : 230;
      const arm = () => { g.beginPath(); g.moveTo(fx - 50, fy - 40); g.lineTo(fx - 40, fy + 150 - (curl ? 70 : 0)); g.lineTo(fx + 50, fy + 150 - (curl ? 70 : 0)); g.lineTo(fx + 50, fy - 40); g.closePath(); };
      fillShape(g, arm, red, redD, fy - 40, fy + 150, lw);
      const fp = () => { g.beginPath(); g.roundRect(fx - 60, fy + 130 - (curl ? 70 : 0), 150, 46, 22); }; fillShape(g, fp, red, redD, fy + 130, fy + 176, lw - 2); }
    else { for (const [x, y] of [[120, 150], [-200, 160]]) { const lg = () => { g.beginPath(); g.ellipse(x, y, 70, 46, .4, 0, 6.29); }; fillShape(g, lg, red, redD, y - 46, y + 46, lw - 2); } }
    // ---- neck and head ----
    const hx = curl ? 560 : flyP ? 470 : 330, hy = curl ? 250 : flyP ? -40 : -360;
    const neck = curl ? () => { g.beginPath(); g.moveTo(300, 200); g.bezierCurveTo(400, 170, 460, 200, hx - 20, hy - 60); g.lineTo(hx - 10, hy + 70); g.bezierCurveTo(440, 330, 380, 360, 300, 380); g.closePath(); }
      : flyP ? () => { g.beginPath(); g.moveTo(200, -30); g.bezierCurveTo(300, -80, 380, -90, hx - 40, hy - 70); g.lineTo(hx - 30, hy + 60); g.bezierCurveTo(380, 60, 300, 120, 220, 140); g.closePath(); }
      : () => { g.beginPath(); g.moveTo(40, -60); g.bezierCurveTo(60, -240, 160, -360, hx - 60, hy - 70); g.lineTo(hx + 20, hy + 70); g.bezierCurveTo(230, -230, 230, -100, 230, 60); g.closePath(); };
    fillShape(g, neck, redL, redD, hy - 70, 300, lw);
    if (!curl && !flyP) { g.strokeStyle = D(bellyD); g.lineWidth = 7; for (let k = 0; k < 5; k++) { const y = -270 + k * 60; g.beginPath(); g.moveTo(170 + k * 4 - (4 - k) * 18, y); g.lineTo(240 + k * 2 - (4 - k) * 14, y + 6); g.stroke(); } }
    g.save(); g.translate(hx, hy); if (curl) g.rotate(.12);
    // horns (behind the head)
    for (const [ox, oy, l] of [[-90, -60, 1], [-50, -80, .85]]) { const hn = () => { g.beginPath(); g.moveTo(ox, oy + 10); g.quadraticCurveTo(ox - 120 * l, oy - 60 * l, ox - 210 * l, oy - 40 * l); g.quadraticCurveTo(ox - 110 * l, oy - 10, ox + 30, oy + 30); g.closePath(); }; fillShape(g, hn, horn, '#c8b898', oy - 80, oy + 30, lw - 4); }
    // the jaw opens down
    const jo = mouth * 70;
    if (mouth > .05) { g.fillStyle = D(glow > .05 ? '#ffb040' : '#5a1f2e'); g.beginPath(); g.moveTo(-20, 30); g.lineTo(220, 20); g.lineTo(210, 40 + jo); g.lineTo(-10, 70 + jo * .5); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(60 + k * 40, 24); g.lineTo(80 + k * 40, 24); g.lineTo(70 + k * 40, 52); g.closePath(); g.fill(); } }
    const jaw = () => { g.beginPath(); g.moveTo(-60, 50 + jo * .3); g.lineTo(200, 40 + jo); g.quadraticCurveTo(230, 60 + jo, 200, 80 + jo); g.lineTo(-40, 100 + jo * .4); g.closePath(); };
    fillShape(g, jaw, red, redD, 40, 110 + jo, lw);
    const hd = () => { g.beginPath(); g.moveTo(-130, 10); g.bezierCurveTo(-130, -120, -20, -140, 60, -100); g.lineTo(220, -50); g.quadraticCurveTo(270, -30, 250, 20); g.lineTo(240, 40); g.lineTo(-40, 60); g.bezierCurveTo(-110, 70, -130, 50, -130, 10); g.closePath(); };
    fillShape(g, hd, redL, red, -140, 60, lw);
    g.fillStyle = PLUM; g.beginPath(); g.ellipse(226, -22, 14, 10, .3, 0, 6.29); g.fill();
    if (glow > .05) { const gr = g.createRadialGradient(240, 30, 0, 240, 30, 160); gr.addColorStop(0, `rgba(255,200,80,${.8 * glow})`); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.beginPath(); g.arc(240, 30, 160, 0, 6.29); g.fill();
      g.fillStyle = `rgba(200,200,210,${.5 * glow})`; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(270 + k * 30, -40 - k * 40, 24 + k * 10, 0, 6.29); g.fill(); } }
    // brow ridge + eye
    const ex = 20, ey = -50, r = 34;
    g.strokeStyle = PLUM; g.lineCap = 'round';
    if (expr === 'soft') { g.lineWidth = 12; g.beginPath(); g.moveTo(ex - 36, ey); g.quadraticCurveTo(ex, ey + 20, ex + 36, ey); g.stroke(); }
    else if (expr === 'scared') { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex, ey, r * 1.1, 0, 6.29); g.fill(); g.lineWidth = 8; g.stroke();
      g.fillStyle = PLUM; g.beginPath(); g.arc(ex + 8, ey + 4, r * .42, 0, 6.29); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 14, ey - 4, 7, 0, 6.29); g.fill(); }
    else { g.fillStyle = '#ffd23a'; g.save(); g.beginPath(); g.rect(ex - 60, ey, 120, 60); g.clip(); g.beginPath(); g.ellipse(ex, ey, r, r * .78, 0, 0, 6.29); g.fill(); g.fillStyle = PLUM; g.beginPath(); g.ellipse(ex + 6, ey + 8, 8, 20, 0, 0, 6.29); g.fill(); g.restore();
      g.lineWidth = 9; g.beginPath(); g.moveTo(ex - 40, ey + (expr === 'angry' ? -6 : 0)); g.lineTo(ex + 40, ey + (expr === 'angry' ? 10 : 0)); g.stroke(); }
    g.lineWidth = 12; g.strokeStyle = PLUM; g.beginPath();
    if (expr === 'scared') { g.moveTo(ex - 40, ey - 56); g.quadraticCurveTo(ex, ey - 80, ex + 44, ey - 60); }
    else if (expr === 'angry') { g.moveTo(ex - 44, ey - 40); g.lineTo(ex + 44, ey - 16); }
    else { g.moveTo(ex - 44, ey - 34); g.quadraticCurveTo(ex, ey - 46, ex + 44, ey - 30); }
    g.stroke();
    g.restore();
    g.restore();
  }, { layer: 1 });
  m.set = (pose = 'sit', expr = 'calm', mouth = 0, wing = 0, glow = 0, wingUp = 0, cover = 0) =>
    m.paint(`${pose}${expr}${Math.round(mouth * 8)}${Math.round(wing * 24) % 24}${Math.round(glow * 6)}${Math.round(wingUp * 8)}c${Math.round(cover * 12)}`, pose, expr, mouth, wing, glow, wingUp, Math.round(cover * 12) / 12);
  return m;
}

// ------------------------------------------------------------------ the basket: a woven cradle with the swaddled baby (egg face)
export function basket(w = .7) {
  const m = card(w, w * .62, 380, (g, W, H, open = 0, cry = 0) => {
    const s = W / 380; g.save(); g.scale(s, s); g.translate(190, 140);
    const bl = () => { g.beginPath(); g.ellipse(10, 0, 120, 60, -.06, 0, 6.29); }; fillShape(g, bl, '#e8dcc4', '#b8a888', -60, 60, 8);
    const hd = () => { g.beginPath(); g.ellipse(60, -28, 54, 48, 0, 0, 6.29); }; fillShape(g, hd, '#ffffff', '#e6e1f4', -76, 20, 7);
    g.strokeStyle = PLUM; g.lineCap = 'round';
    for (const x of [46, 80]) { g.lineWidth = 5; if (open > .5) { g.fillStyle = PLUM; g.beginPath(); g.arc(x, -28, 7, 0, 6.29); g.fill(); } else { g.beginPath(); g.moveTo(x - 9, -28); g.quadraticCurveTo(x, -22, x + 9, -28); g.stroke(); } }
    if (cry > .5) { g.fillStyle = '#5a1f2e'; g.beginPath(); g.ellipse(64, -6, 10, 8, 0, 0, 6.29); g.fill(); g.lineWidth = 4; g.stroke(); }
    else { g.lineWidth = 4; g.beginPath(); g.arc(64, -10, 6, .3, Math.PI - .3); g.stroke(); }
    const bk = () => { g.beginPath(); g.moveTo(-170, -10); g.lineTo(170, -10); g.quadraticCurveTo(170, 90, 120, 100); g.lineTo(-120, 100); g.quadraticCurveTo(-170, 90, -170, -10); g.closePath(); };
    fillShape(g, bk, '#c89a5a', '#8a5a30', -10, 100, 8);
    g.strokeStyle = D('#7a4a28'); g.lineWidth = 5; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-160, 18 + k * 26); g.lineTo(160, 18 + k * 26); g.stroke(); }
    for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(-140 + k * 35, -8); g.lineTo(-136 + k * 34, 96); g.stroke(); }
    g.restore();
  }, { layer: 1 });
  m.set = (open = 0, cry = 0) => m.paint(`${open > .5 ? 1 : 0}${cry > .5 ? 1 : 0}`, open, cry);
  return m;
}

// a gold heap: a squashed dome with a coin texture; glint planes are added by the story
export function goldTex(rep = [2, 1]) {
  const [c, g] = cv(512, 512); const R = rng(17); g.fillStyle = D('#c8962a'); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 520; i++) { const x = R() * 512, y = R() * 512, r = 7 + R() * 9;
    g.fillStyle = D(['#ffd860', '#f0b830', '#e8a020', '#fff0a0'][i % 4]); g.beginPath(); g.ellipse(x, y, r, r * .7, R() * 3, 0, 6.29); g.fill();
    g.strokeStyle = D('#8a5a10'); g.lineWidth = 1.6; g.stroke(); }
  return tx(c, rep);
}
export { HDR };
