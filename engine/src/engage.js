// engage.js: the standard engagement overlays for every Short (see CLAUDE.md, "Standard for every video").
//   import { drawBadge, drawCta, drawPoll, drawPart2 } from '/engine/src/engage.js';
// All draw on the 2D overlay canvas (g) of overlay(g, t, ctx); sizes follow the short side like the captions.
// Captions sit at 70 % height, so these live in the top third.

const FONT = '"Segoe UI Black", "Arial Black", sans-serif';
const k = (W, H) => Math.min(W, H) / 1080;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const pop = u => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2);   // ease-out with a small overshoot

function pill(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function heart(g, x, y, r, fill) {
  g.save(); g.translate(x, y); g.beginPath(); g.moveTo(0, r * .35);
  g.bezierCurveTo(-r * 1.1, -r * .45, -r * .55, -r * 1.15, 0, -r * .5);
  g.bezierCurveTo(r * .55, -r * 1.15, r * 1.1, -r * .45, 0, r * .35); g.closePath(); g.fillStyle = fill; g.fill(); g.restore();
}

// The series badge, on every frame (so a loop's first and last frames still match). e.g. 'WHAT IF #7'.
export function drawBadge(g, W, H, text, { x = .045, y = .045, color = '#ffd23a' } = {}) {
  const s = k(W, H); g.save(); g.font = `900 ${46 * s}px ${FONT}`;
  const tw = g.measureText(text).width, ph = 74 * s, pw = tw + 48 * s, px = W * x, py = H * y;
  pill(g, px, py, pw, ph, ph / 2); g.fillStyle = 'rgba(12,10,20,.78)'; g.fill();
  g.lineWidth = 4 * s; g.strokeStyle = color; g.stroke();
  g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(text, px + 22 * s, py + ph / 2 + 2 * s); g.restore();
}

// The small call at ~70 % of the video, at peak curiosity: pops in at t0 for dur seconds. e.g. '❤️ if you'd turn it off'.
// heart: true draws a red heart in front of the text (do not put an emoji in the text then).
export function drawCta(g, t, t0, W, H, text, { dur = 1.8, y = .25, heart: withHeart = true } = {}) {
  const u = (t - t0) / dur; if (u < 0 || u > 1) return;
  const s = k(W, H), a = clamp(u * 8) * clamp((1 - u) * 6), sc = pop(clamp(u * 5));
  g.save(); g.globalAlpha = a; g.translate(W / 2, H * y); g.scale(sc, sc);
  g.font = `900 ${50 * s}px ${FONT}`; const tw = g.measureText(text).width, hw = withHeart ? 64 * s : 0;
  const pw = tw + hw + 70 * s, ph = 96 * s;
  pill(g, -pw / 2, -ph / 2, pw, ph, ph / 2); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 7 * s; g.strokeStyle = '#14101c'; g.stroke();
  const x0 = -pw / 2 + 35 * s;
  if (withHeart) heart(g, x0 + 24 * s, 4 * s, 30 * s * (1 + .12 * Math.sin(u * 30)), '#ff2e4d');
  g.fillStyle = '#14101c'; g.textBaseline = 'middle'; g.fillText(text, x0 + hw, 3 * s); g.restore();
}

// Small white icons for poll buttons: icons: ['door', 'phone'] (others: 'rod' (a flashlight rod), 'prism' (a glowing glass prism), 'yes', 'no').
const ICON = {
  door(g, x, y, r, s) { g.save(); g.translate(x, y); g.fillStyle = '#fff'; g.fillRect(-r * .55, -r, r * 1.1, r * 2); g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(-r * .38, -r * .8, r * .76, r * .6); g.fillRect(-r * .38, -r * .05, r * .76, r * .75); g.fillStyle = '#14101c'; g.beginPath(); g.arc(r * .32, r * .1, r * .1, 0, 7); g.fill(); g.restore(); },
  phone(g, x, y, r, s) { g.save(); g.translate(x, y); pill(g, -r * .55, -r, r * 1.1, r * 2, r * .22); g.fillStyle = '#fff'; g.fill(); g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(-r * .4, -r * .78, r * .8, r * 1.35); g.fillStyle = '#14101c'; g.beginPath(); g.arc(0, r * .78, r * .1, 0, 7); g.fill(); g.restore(); },
  rod(g, x, y, r, s) { g.save(); g.translate(x, y); g.rotate(-.7); g.fillStyle = '#fff'; g.fillRect(-r * .12, -r * .2, r * .24, r * 1.2);
    g.fillRect(-r * .26, -r * .55, r * .52, r * .38); g.globalAlpha = .55; g.beginPath(); g.moveTo(-r * .26, -r * .55); g.lineTo(-r * .7, -r * 1.25); g.lineTo(r * .7, -r * 1.25); g.lineTo(r * .26, -r * .55); g.fill(); g.restore(); },
  prism(g, x, y, r, s) { g.save(); g.translate(x, y); g.globalAlpha = .4; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r * 1.15, 0, 7); g.fill(); g.globalAlpha = 1;
    g.beginPath(); g.moveTo(0, -r * .95); g.lineTo(r * .85, r * .7); g.lineTo(-r * .85, r * .7); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.moveTo(0, -r * .95); g.lineTo(r * .85, r * .7); g.lineTo(r * .1, r * .7); g.closePath(); g.fill(); g.restore(); },
  dragon(g, x, y, r, s) { g.save(); g.translate(x, y); g.fillStyle = '#fff';            // a dragon head in profile, facing right
    g.beginPath(); g.moveTo(-r * .8, r * .9); g.quadraticCurveTo(-r * .9, -r * .2, -r * .3, -r * .55); g.lineTo(-r * .55, -r * 1.1); g.lineTo(-r * .05, -r * .62);
    g.quadraticCurveTo(r * .5, -r * .55, r * 1.0, -r * .2); g.lineTo(r * 1.0, r * .12); g.lineTo(r * .1, r * .2); g.quadraticCurveTo(-r * .1, r * .5, -r * .2, r * .9); g.closePath(); g.fill();
    g.fillStyle = '#14101c'; g.beginPath(); g.arc(r * .05, -r * .25, r * .12, 0, 7); g.fill(); g.restore(); },
  shield(g, x, y, r, s) { g.save(); g.translate(x, y); g.fillStyle = '#fff';            // a knight's shield with a cross
    g.beginPath(); g.moveTo(-r * .8, -r * .9); g.lineTo(r * .8, -r * .9); g.lineTo(r * .8, -r * .1); g.quadraticCurveTo(r * .7, r * .7, 0, r * 1.05); g.quadraticCurveTo(-r * .7, r * .7, -r * .8, -r * .1); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-r * .12, -r * .75, r * .24, r * 1.5); g.fillRect(-r * .6, -r * .35, r * 1.2, r * .24); g.restore(); },
  fire(g, x, y, r, s) { g.save(); g.translate(x, y); g.fillStyle = '#fff';               // a flame
    g.beginPath(); g.moveTo(0, -r * 1.05); g.bezierCurveTo(r * .9, -r * .3, r * .85, r * .9, 0, r * .95); g.bezierCurveTo(-r * .85, r * .9, -r * .9, -r * .1, -r * .35, -r * .5);
    g.quadraticCurveTo(-r * .2, -r * .05, 0, -r * 1.05); g.fill(); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.moveTo(0, -r * .1); g.bezierCurveTo(r * .45, r * .3, r * .35, r * .8, 0, r * .8); g.bezierCurveTo(-r * .35, r * .8, -r * .4, r * .35, 0, -r * .1); g.fill(); g.restore(); },
  run(g, x, y, r, s) { g.save(); g.translate(x, y); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = r * .26; g.lineCap = 'round'; g.lineJoin = 'round';   // a running figure
    g.beginPath(); g.arc(r * .3, -r * .78, r * .24, 0, 7); g.fill();
    g.beginPath(); g.moveTo(r * .15, -r * .45); g.lineTo(-r * .15, r * .2); g.lineTo(r * .3, r * .5); g.lineTo(r * .2, r * .95); g.moveTo(-r * .15, r * .2); g.lineTo(-r * .55, r * .55); g.lineTo(-r * .85, r * .5);
    g.moveTo(r * .1, -r * .35); g.lineTo(r * .6, -r * .05); g.lineTo(r * .85, -r * .3); g.moveTo(r * .05, -r * .3); g.lineTo(-r * .45, -r * .2); g.lineTo(-r * .7, r * .1); g.stroke(); g.restore(); },
  swirl(g, x, y, r, s) { g.save(); g.translate(x, y); g.strokeStyle = '#fff'; g.lineCap = 'round';          // a teleport swirl
    for (let k = 0; k < 3; k++) { g.lineWidth = r * (.22 - k * .05); g.beginPath();
      for (let a = 0; a < 5.2; a += .1) { const rr = r * (.15 + a / 5.2 * .85), aa = a + k * 2.09; a < .05 ? g.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr) : g.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
      g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r * .18, 0, 7); g.fill(); g.restore(); },
  yes(g, x, y, r, s) { g.save(); g.strokeStyle = '#fff'; g.lineWidth = r * .32; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r * .6, y); g.lineTo(x - r * .1, y + r * .5); g.lineTo(x + r * .7, y - r * .6); g.stroke(); g.restore(); },
  no(g, x, y, r, s) { g.save(); g.strokeStyle = '#fff'; g.lineWidth = r * .32; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r * .55, y - r * .55); g.lineTo(x + r * .55, y + r * .55); g.moveTo(x + r * .55, y - r * .55); g.lineTo(x - r * .55, y + r * .55); g.stroke(); g.restore(); },
};

// The comment question: a card with two answers, shown from t0 to t1. In a LOOP video end it >= .3 s before DUR
// so the last frame still equals the first. e.g. drawPoll(g, t, a, b, W, H, 'Would you want this power?').
export function drawPoll(g, t, t0, t1, W, H, question, { a = 'YES', b = 'NO', y = .2, icons = null, colors = ['#2ecc71', '#ff4757'], hi = [0, 0], arrow = false } = {}) {
  if (t < t0 || t > t1) return;
  const s = k(W, H), al = clamp((t - t0) * 6) * clamp((t1 - t) * 6), sc = pop(clamp((t - t0) * 3.5));
  g.save(); g.globalAlpha = al; g.translate(W / 2, H * y); g.scale(sc, sc);
  const cw = 900 * s, ch = 300 * s;
  pill(g, -cw / 2, -ch / 2, cw, ch, 44 * s); g.fillStyle = 'rgba(255,255,255,.97)'; g.fill(); g.lineWidth = 8 * s; g.strokeStyle = '#14101c'; g.stroke();
  g.fillStyle = '#14101c'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = 54; g.font = `900 ${fs * s}px ${FONT}`;
  while (g.measureText(question).width > cw - 80 * s && fs > 30) { fs -= 2; g.font = `900 ${fs * s}px ${FONT}`; }
  g.fillText(question, 0, -ch / 2 + 80 * s);
  const bw = 360 * s, bh = 100 * s, by = ch / 2 - bh - 34 * s;
  [[a, colors[0], -bw / 2 - 25 * s], [b, colors[1], bw / 2 + 25 * s]].forEach(([txt, col, cx], i) => {
    const wob = (1 + .04 * Math.sin((t - t0) * 7 + i * 2)) * (1 + .14 * hi[i]);
    g.save(); g.translate(cx, by + bh / 2); g.scale(wob, wob);
    if (hi[i] > 0) { g.save(); g.shadowColor = '#ffffff'; g.shadowBlur = 40 * s * hi[i]; pill(g, -bw / 2, -bh / 2, bw, bh, bh / 2); g.fillStyle = col; g.fill(); g.restore(); }
    pill(g, -bw / 2, -bh / 2, bw, bh, bh / 2); g.fillStyle = col; g.fill(); g.lineWidth = 6 * s; g.strokeStyle = '#14101c'; g.stroke();
    const ic = icons && ICON[icons[i]]; g.fillStyle = '#fff'; g.font = `900 ${50 * s}px ${FONT}`;
    if (ic) { const tw = g.measureText(txt).width; ic(g, -tw / 2 - 12 * s, 0, 34 * s, s); g.fillStyle = '#fff'; g.fillText(txt, 26 * s, 3 * s); } else g.fillText(txt, 0, 3 * s);
    g.restore();
  });
  g.font = `900 ${40 * s}px ${FONT}`; g.fillStyle = '#ffffff'; g.lineWidth = 7 * s; g.strokeStyle = '#14101c';
  g.strokeText('COMMENT BELOW', 0, ch / 2 + 44 * s); g.fillText('COMMENT BELOW', 0, ch / 2 + 44 * s);
  if (arrow) { const ay = ch / 2 + 110 * s + 16 * s * Math.sin(t * 9);   // a bouncing arrow down to the comments
    g.beginPath(); g.moveTo(-50 * s, ay - 34 * s); g.lineTo(50 * s, ay - 34 * s); g.lineTo(0, ay + 34 * s); g.closePath(); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 6 * s; g.stroke(); }
  g.restore();
}

// The Part-2 ending (for the follower videos, not the loops): a big card from t0 to the end.
export function drawPart2(g, t, t0, W, H, { text = 'FOLLOW FOR PART 2', y = .3, sub = null } = {}) {
  if (t < t0) return;
  const s = k(W, H), u = t - t0, sc = pop(clamp(u * 3));
  g.save(); g.globalAlpha = clamp(u * 6); g.translate(W / 2, H * y); g.scale(sc, sc);
  g.font = `900 ${76 * s}px ${FONT}`; const tw = g.measureText(text).width, pw = tw + 90 * s, ph = 140 * s;
  pill(g, -pw / 2, -ph / 2, pw, ph, 34 * s); g.fillStyle = '#ff2e2e'; g.fill(); g.lineWidth = 9 * s; g.strokeStyle = '#14101c'; g.stroke();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 4 * s);
  const ay = ph / 2 + 90 * s + 14 * s * Math.sin(u * 8);                // a bouncing arrow toward the follow button
  g.beginPath(); g.moveTo(-55 * s, ay - 40 * s); g.lineTo(55 * s, ay - 40 * s); g.lineTo(0, ay + 40 * s); g.closePath();
  g.fillStyle = '#fff'; g.fill(); g.lineWidth = 6 * s; g.stroke();
  if (sub) { g.font = `900 ${54 * s}px ${FONT}`; g.lineWidth = 10 * s; g.strokeStyle = '#14101c'; g.strokeText(sub, 0, ay + 90 * s); g.fillStyle = '#fff'; g.fillText(sub, 0, ay + 90 * s); }
  g.restore();
}
