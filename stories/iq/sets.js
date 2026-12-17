// iq/sets.js — "What If You Were Born With 1000 IQ?" (16:9 long video). Seven small sets side by side, only the one the camera
// is in is visible (with its own lights): HOSP (x 0, the nursery), CLINIC (x 100, scanner + the doctor's desk + mailbox),
// HOUSE (x 200, living room: window, TV, bookshelf, crib, desk, table, front door), SCHOOL (x 300), OUT (x 400, a hill with a kite,
// the road, the glass Institute in the mountains), INST (x 500, your white room + lab benches + the machine) and LOW (x 600,
// the lowest floor: the missile, the reversed water machine, server racks, prototypes).
import * as THREE from 'three';
import { HDR, cv, tx, flat, painted, box, cyl, plane, shadows, keySpot, pointKey, card, skyDome } from '/stories/misir/lib.js';
import { glow } from '/engine/src/fx.js';
import { D } from '/engine/src/vista.js';
import { rng, woodTex } from '/engine/src/paint.js';

export const X = { hosp: 0, clin: 100, house: 200, sch: 300, out: 400, inst: 500, low: 600 };
export const SETS = {};
export const P = {};                                   // movable parts, by set
const F = '"Arial Black", "DejaVu Sans", sans-serif';
export const emis = (r, g, b) => new THREE.MeshBasicMaterial({ color: HDR(r, g, b) });

export function screenCard(w, h, pw, draw, { gain = 1.1, layer = 0 } = {}) {
  const [c, g] = cv(pw, Math.round(pw * h / w)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, color: HDR(gain, gain, gain), side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.layers.set(layer); mesh.userData.noShadow = true;
  let key = null;
  mesh.paint = (k, ...a) => { if (k === key) return; key = k; draw(g, c.width, c.height, ...a); t.needsUpdate = true; };
  return mesh;
}
function stripeTex(a, b, rep = [1, 1], wd = 26) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, wd, 256); return tx(c, rep); }
function tileFloor(a, b, rep) { const [c, g] = cv(256, 256); g.fillStyle = D(a); g.fillRect(0, 0, 256, 256); g.fillStyle = D(b); g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); return tx(c, rep); }
const room = (g, cx, w, d, h, wallM, floorM, ceilM) => {
  plane(w, d, floorM, cx, 0, 0, g, { rx: -Math.PI / 2 });
  plane(w, h, wallM(w, h), cx, h / 2, -d / 2, g);
  plane(d, h, wallM(d, h), cx - w / 2, h / 2, 0, g, { ry: Math.PI / 2 });
  plane(d, h, wallM(d, h), cx + w / 2, h / 2, 0, g, { ry: -Math.PI / 2 });
  plane(w, h, wallM(w, h), cx, h / 2, d / 2, g, { ry: Math.PI });
  plane(w, d, ceilM, cx, h, 0, g, { rx: Math.PI / 2 });
};
function windowOn(g, x, y, z, ry, w, h, tex, fr = '#f4f0e8') {
  const v = plane(w, h, new THREE.MeshBasicMaterial({ map: tex }), x, y, z, g, { ry }); v.userData.noShadow = true;
  const m = flat(fr), s = Math.sin(ry), c = Math.cos(ry), off = .02;
  const bar = (bw, bh, dx, dy) => { const b = box(bw, bh, .05, m, x + c * dx + s * off, y + dy, z - s * dx + c * off, g); b.rotation.y = ry; };
  bar(w + .1, .06, 0, h / 2); bar(w + .1, .06, 0, -h / 2); bar(.06, h, -w / 2, 0); bar(.06, h, w / 2, 0); bar(.04, h, 0, 0);
  return v;
}
function newSet(scene, name) { const g = new THREE.Group(), L = new THREE.Group(); scene.add(g, L); SETS[name] = { g, L }; P[name] = {}; return SETS[name]; }
const viewTex = (draw, w = 512, h = 384) => { const [c, g] = cv(w, h); draw(g, w, h); return tx(c); };

// ------------------------------------------------------------------ drawn screens
export function eggFace(g, x, y, r, { skin = '#f2c8a8', hair = '#3a2a22', cloth = '#5a9ad8', long = false } = {}) {
  g.fillStyle = D(cloth); g.beginPath(); g.ellipse(x, y + r * 1.55, r * 1.05, r * .7, 0, Math.PI, 0); g.fill(); g.fillRect(x - r * 1.05, y + r * 1.55, r * 2.1, r * .6);
  if (long) { g.fillStyle = D(hair); g.beginPath(); g.ellipse(x, y + r * .25, r * 1.08, r * 1.25, 0, 0, 6.29); g.fill(); }
  g.fillStyle = D(skin); g.beginPath(); g.ellipse(x, y, r * .86, r * 1.0, 0, 0, 6.29); g.fill();
  g.fillStyle = D(hair); g.beginPath(); g.ellipse(x, y - r * .62, r * .9, r * .5, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(x - r * .2, y - r * .62, r * .7, r * .3, .3, 0, Math.PI); g.fill();
  g.fillStyle = '#2a1a2c'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * r * .3, y + r * .05, r * .09, r * .13, 0, 0, 6.29); g.fill(); }
  g.strokeStyle = '#2a1a2c'; g.lineWidth = r * .07; g.beginPath(); g.arc(x, y + r * .36, r * .2, .3, Math.PI - .3); g.stroke();
}
export function drawMonitor(g, w, h, t, mode = 'baby') {
  g.fillStyle = D('#06120e'); g.fillRect(0, 0, w, h);
  const col = mode === 'calm' ? '#7affb0' : '#3aff8a';
  g.strokeStyle = D(col); g.lineWidth = 4; g.beginPath();
  for (let x = 0; x < w; x += 3) { const u = (x / w * 3 + t * .9) % 1, b = u > .4 && u < .48 ? Math.sin((u - .4) / .08 * Math.PI * 2) * (u < .44 ? 1 : -.4) : 0; const y = h * .32 - b * h * .2; x ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
  g.font = `900 ${h * .2}px ${F}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillStyle = D(col); g.fillText('♥ ' + (mode === 'baby' ? 142 + Math.round(Math.sin(t * 1.3) * 3) : 74 + Math.round(Math.sin(t) * 2)), w * .05, h * .72);
  g.fillStyle = D('#7ad8ff'); g.fillText('O₂ ' + (mode === 'baby' ? 98 : 99) + '%', w * .52, h * .72);
}
// the nursery chart: four beds, a dose each; the next bed's says 10 mg (mode 'fix': crossed out, 1 mg)
export function drawChart(g, w, h, mode = '') {
  g.fillStyle = D('#f8f8f2'); g.fillRect(0, 0, w, h); g.strokeStyle = D('#2a6a8a'); g.lineWidth = w * .02; g.strokeRect(0, 0, w, h);
  g.fillStyle = D('#2a6a8a'); g.fillRect(0, 0, w, h * .16); g.fillStyle = '#fff'; g.font = `900 ${h * .1}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NURSERY · DOSES', w / 2, h * .085);
  const rows = [['BED 1', '2 mg'], ['BED 2', '1 mg'], ['BED 3', '10 mg'], ['BED 4', '2 mg']];
  rows.forEach(([a, b], i) => { const y = h * (.3 + i * .18); g.fillStyle = D('#2a2a3a'); g.font = `700 ${h * .09}px ${F}`; g.textAlign = 'left'; g.fillText(a, w * .08, y);
    g.textAlign = 'right'; g.fillStyle = D(i === 2 ? '#c82a2a' : '#2a2a3a'); g.fillText(b, w * .9, y);
    if (i === 2 && mode === 'fix') { g.strokeStyle = D('#c82a2a'); g.lineWidth = h * .02; g.beginPath(); g.moveTo(w * .6, y); g.lineTo(w * .92, y); g.stroke(); g.fillStyle = D('#1a6a2a'); g.font = `900 ${h * .1}px "Comic Sans MS", sans-serif`; g.fillText('1 mg ✓', w * .9, y + h * .1); }
    g.strokeStyle = D('#c8ccd8'); g.lineWidth = 2; g.beginPath(); g.moveTo(w * .06, y + h * .08); g.lineTo(w * .94, y + h * .08); g.stroke(); });
}
// the living-room TV: languages / cartoon / news / you on the news
export function drawTV(g, w, h, mode, t = 0) {
  g.fillStyle = D('#0c1430'); g.fillRect(0, 0, w, h);
  const bar = (text, sub, col = '#d82a2a') => {
    g.fillStyle = D(col); g.fillRect(0, h * .72, w, h * .14); g.fillStyle = '#fff'; g.font = `900 ${h * .08}px ${F}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(text, w * .03, h * .79);
    g.fillStyle = D('#f4f0e8'); g.fillRect(0, h * .86, w, h * .1); g.fillStyle = D('#1a1a2a'); g.font = `700 ${h * .055}px ${F}`; g.fillText(sub, w * .03, h * .91);
  };
  if (mode === 'lang') {
    const words = ['HOLA!', 'BONJOUR!', 'MERHABA!', 'CIAO!', 'HALLO!', 'こんにちは'], k = Math.floor(t * .9) % words.length;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D('#ffd84a')); gr.addColorStop(1, D('#ff9a3a')); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = D('#ffffff'); for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(w * (.1 + i * .17), h * (.15 + (i % 2) * .1), h * .05, 0, 6.29); g.fill(); }
    eggFace(g, w * .26, h * .55, h * .16, { hair: '#6a3a1a', cloth: '#3a8ad8' });
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(w * .45, h * .25, w * .5, h * .3, h * .06); g.fill();
    g.fillStyle = D('#2a2a5a'); g.font = `900 ${h * .11}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(words[k], w * .7, h * .4);
  } else if (mode === 'news' || mode === 'you' || mode === 'calm') {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, D('#1a3a8a')); gr.addColorStop(1, D('#0a1a4a')); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = D('#3a6ad8', .5); g.lineWidth = 2; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(w * .78, h * .35, h * (.1 + k * .06), 0, 6.29); g.stroke(); }
    if (mode === 'you') { g.fillStyle = D('#f4f0e8'); g.fillRect(w * .56, h * .1, w * .36, h * .5); eggFace(g, w * .74, h * .3, h * .1, { hair: '#2a1a14', cloth: '#f0a020' });
      g.fillStyle = D('#ffd23a'); g.font = `900 ${h * .06}px ${F}`; g.textAlign = 'center'; g.fillText('AGE 10', w * .74, h * .53); }
    eggFace(g, w * .25, h * .44, h * .15, { hair: '#5a3a2a', cloth: '#2a3a5a' });
    if (mode === 'you') bar('THE CHILD WHO FIXED THE FUTURE', 'CLEAN WATER · NEW CURE · 4-SECOND BATTERY', '#e8a020');
    else if (mode === 'calm') bar('WEATHER', 'SUNNY · 24°', '#2a8ad8');
    else bar('MARKETS TODAY', 'STOCKS UP 0.4% · RATES STEADY', '#2a6ad8');
    g.fillStyle = D('#e82a2a'); g.beginPath(); g.arc(w * .055, h * .08, h * .025, 0, 6.29); g.fill(); g.fillStyle = '#fff'; g.font = `900 ${h * .05}px ${F}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('LIVE', w * .085, h * .083);
  } else { g.fillStyle = D('#06080e'); g.fillRect(0, 0, w, h); }
}
// the test paper: rows of sums; 'full' (all answered), 'erase' (k of them rubbed out), 'C' (graded), 'F' (a failed test, years later)
export function drawTest(g, w, h, mode, k = 0) {
  g.fillStyle = D('#fbfaf4'); g.fillRect(0, 0, w, h);
  g.fillStyle = D('#2a2a3a'); g.font = `900 ${h * .06}px ${F}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(mode === 'F' ? 'MATH QUIZ' : 'MATH TEST', w * .08, h * .07);
  g.fillStyle = D('#8a8a9a'); g.font = `700 ${h * .035}px ${F}`; g.fillText('NAME: ________', w * .5, h * .07);
  const Q = mode === 'F' ? ['7 × 8 =', '45 ÷ 5 =', '12 × 12 =', '81 − 19 ='] : ['3 + 4 =', '9 − 2 =', '6 + 7 =', '5 × 2 =', '8 + 8 =', '10 − 3 =', '4 + 9 =', '2 × 6 ='];
  const A = mode === 'F' ? ['54', '7', '124', '72'] : ['7', '7', '13', '10', '16', '7', '13', '12'];
  const n = Q.length, rowH = h * .8 / n;
  for (let i = 0; i < n; i++) { const y = h * .17 + i * rowH; g.fillStyle = D('#2a2a3a'); g.font = `700 ${rowH * .42}px ${F}`; g.fillText(Q[i], w * .1, y + rowH * .4);
    const gone = mode !== 'full' && mode !== 'F' && i % 2 === 1 && (mode !== 'erase' || i < k * n);
    if (gone) { g.fillStyle = D('#d8d4c8', .6); g.beginPath(); g.ellipse(w * .62, y + rowH * .4, w * .1, rowH * .2, 0, 0, 6.29); g.fill(); }
    else { g.fillStyle = D('#2a4aa8'); g.font = `700 ${rowH * .5}px "Comic Sans MS", sans-serif`; g.fillText(A[i], w * .55, y + rowH * .42); }
    if (mode === 'F') { g.strokeStyle = D('#d82a2a'); g.lineWidth = w * .012; g.beginPath(); g.moveTo(w * .78, y + rowH * .2); g.lineTo(w * .88, y + rowH * .6); g.moveTo(w * .88, y + rowH * .2); g.lineTo(w * .78, y + rowH * .6); g.stroke(); }
  }
  if (mode === 'C' || mode === 'F') { g.strokeStyle = D('#d82a2a'); g.lineWidth = w * .015; g.beginPath(); g.arc(w * .82, h * .1, w * .09, 0, 6.29); g.stroke();
    g.fillStyle = D('#d82a2a'); g.font = `900 ${w * .12}px "Comic Sans MS", sans-serif`; g.textAlign = 'center'; g.fillText(mode, w * .82, h * .105); }
}
// the notebook on the desk: open, pages of cramped notes; 'tally' = counting her symptoms; 'cure' = the treatment, circled
export function drawNotes(g, w, h, mode, k = 1) {
  g.fillStyle = D('#f8f4e6'); g.fillRect(0, 0, w, h); g.fillStyle = D('#d8d0b8'); g.fillRect(w / 2 - w * .01, 0, w * .02, h);
  g.strokeStyle = D('#b8c8e0'); g.lineWidth = 2; for (let y = h * .1; y < h; y += h * .06) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  const R = rng(mode === 'tally' ? 3 : 7); g.fillStyle = D('#2a3a7a');
  if (mode === 'tally') {
    g.font = `700 ${h * .05}px "Comic Sans MS", sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle';
    const lab = ['TIRED', 'FORGETS', 'SHAKING', 'PALE', 'HEADACHE', 'DIZZY'];
    lab.forEach((s, i) => { const y = h * (.16 + i * .12); g.fillText(s, w * .05, y); const n = Math.floor(k * (6 + i * 2));
      for (let j = 0; j < n; j++) { const gx = w * .27 + Math.floor(j / 5) * w * .07 + (j % 5) * w * .011; if (j % 5 === 4) { g.strokeStyle = D('#2a3a7a'); g.lineWidth = 3; g.beginPath(); g.moveTo(gx - w * .05, y + h * .02); g.lineTo(gx + w * .005, y - h * .02); g.stroke(); } else g.fillRect(gx, y - h * .025, 3, h * .05); } });
    if (k > .95) { g.fillStyle = D('#c82a2a'); g.font = `900 ${h * .07}px "Comic Sans MS", sans-serif`; g.textAlign = 'center'; g.fillText('≈ 6 MONTHS', w * .75, h * .88); }
    return;
  }
  for (let p = 0; p < 2; p++) for (let i = 0; i < 14; i++) { const y = h * (.12 + i * .06); let x = w * (.04 + p * .5);
    while (x < w * (.46 + p * .5)) { const ww = w * (.02 + R() * .06); if (i / 14 < k || p === 0) g.fillRect(x, y - h * .008, ww, h * .016); x += ww + w * .012; } }
  if (mode === 'cure' && k > .9) { g.strokeStyle = D('#c82a2a'); g.lineWidth = w * .008; g.beginPath(); g.ellipse(w * .75, h * .5, w * .2, h * .12, -.05, 0, 6.29); g.stroke();
    g.fillStyle = D('#c82a2a'); g.font = `900 ${h * .07}px "Comic Sans MS", sans-serif`; g.textAlign = 'center'; g.fillText('THIS ONE!', w * .75, h * .7); }
}
// a formula card (floating thoughts): glowing chalk-like math
const FORM = ['E = mc²', '∫ e^x dx', 'Σ 1/n²', 'π²/6', 'x² + y² = r²', 'iℏ ∂ψ/∂t', '∇·B = 0', 'e^{iπ} + 1 = 0', 'H₂O ← air', 'F = ma', 'λ = h/p', 'Li⁺ + e⁻'];
export function formulaCard(i, w = .7) {
  const s = FORM[i % FORM.length];
  const m = card(w, w * .32, 420, (g, W, H, a = 1) => { g.font = `700 ${H * .5}px "DejaVu Serif", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(120,220,255,1)'; g.shadowBlur = H * .25; g.fillStyle = `rgba(200,245,255,${a})`; g.fillText(s, W / 2, H / 2); g.fillText(s, W / 2, H / 2); }, { add: true, layer: 1, gain: 1.4 });
  return m;
}
// the babies: a swaddled bundle, the egg face looks out; state: eyes 0/1, mouth 'calm'|'cry'|'scream'|'smile', look -1..1
export function babyCard(col = '#bcd8f0', w = .46) {
  const PL = '#2a1a2c';
  const m = card(w, w * .9, 320, (g, W, H, eyes = 0, mouth = 'calm', look = 0, blush = 0) => {
    const s = W / 320; g.save(); g.scale(s, s); g.translate(160, 150);
    g.lineJoin = 'round'; g.strokeStyle = PL; g.lineWidth = 7;
    g.fillStyle = D(col); g.beginPath(); g.ellipse(0, 70, 118, 92, 0, 0, 6.29); g.fill(); g.stroke();
    g.strokeStyle = D('#ffffff', .5); g.lineWidth = 5; for (const x of [-50, 0, 50]) { g.beginPath(); g.moveTo(x - 20, 10); g.quadraticCurveTo(x + 10, 70, x - 10, 140); g.stroke(); }
    g.strokeStyle = PL; g.lineWidth = 7; g.fillStyle = D('#ffffff'); g.beginPath(); g.ellipse(0, -30, 92, 84, 0, 0, 6.29); g.fill(); g.stroke();
    g.fillStyle = D(col); g.beginPath(); g.arc(0, -30, 102, Math.PI * .92, Math.PI * 2.08); g.arc(0, -30, 88, Math.PI * 2.08, Math.PI * .92, true); g.closePath(); g.fill(); g.stroke();
    const fx = look * 26;
    if (blush) { g.fillStyle = 'rgba(255,120,130,.35)'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(fx + sx * 48, 0, 18, 10, 0, 0, 6.29); g.fill(); } }
    for (const sx of [-1, 1]) { const ex = fx + sx * 32, ey = -26;
      if (eyes > .5) { g.fillStyle = PL; g.beginPath(); g.ellipse(ex + look * 5, ey, 11, mouth === 'scream' ? 9 : 14, 0, 0, 6.29); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + look * 5 - 4, ey - 5, 4, 0, 6.29); g.fill(); }
      else { g.lineWidth = 6; g.beginPath(); mouth === 'scream' || mouth === 'cry' ? (g.moveTo(ex - 13, ey - 6), g.lineTo(ex, ey + 2), g.lineTo(ex + 13, ey - 6)) : g.arc(ex, ey - 4, 12, .3, Math.PI - .3); g.stroke(); }
      if (mouth === 'scream' || mouth === 'cry') { g.lineWidth = 5; g.beginPath(); g.moveTo(ex - sx * 4 - 12, ey - 26); g.lineTo(ex - sx * 4 + 12, ey - 20 - sx * 6); g.stroke(); }
    }
    g.fillStyle = PL; g.lineWidth = 6;
    if (mouth === 'scream') { g.beginPath(); g.ellipse(fx, 22, 26, 30, 0, 0, 6.29); g.fill(); g.fillStyle = '#e86a7a'; g.beginPath(); g.ellipse(fx, 36, 14, 10, 0, 0, 6.29); g.fill(); }
    else if (mouth === 'cry') { g.beginPath(); g.ellipse(fx, 18, 16, 14, 0, 0, 6.29); g.fill(); g.fillStyle = D('#8ad0ff'); for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(fx + sx * 46, -2, 6, 10, 0, 0, 6.29); g.fill(); } }
    else if (mouth === 'smile') { g.beginPath(); g.arc(fx, 6, 14, .2, Math.PI - .2); g.stroke(); }
    else { g.beginPath(); g.arc(fx, 14, 8, .4, Math.PI - .4); g.stroke(); }
    g.restore();
  }, { layer: 1 });
  m.set = (eyes, mouth = 'calm', look = 0, blush = 0) => m.paint([eyes > .5 ? 1 : 0, mouth, Math.round(look * 8), blush].join(), eyes, mouth, look, blush);
  return m;
}
// a syringe (3D, small): a barrel, a label band, a plunger, a needle
export function syringe(lab) {
  const g = new THREE.Group();
  const glass = new THREE.MeshLambertMaterial({ color: '#e8f4fa', transparent: true, opacity: .9 });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .1, 12), glass); g.add(b);
  const l = new THREE.Mesh(new THREE.CylinderGeometry(.0128, .0128, .035, 12), emis(...(lab === 'red' ? [1.2, .15, .12] : [.15, .45, 1.3]))); l.position.y = .005; g.add(l);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .05, 6), flat('#c8d4dc')); p.position.y = -.07; g.add(p);
  const pp = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .006, 12), flat('#c8d4dc')); pp.position.y = -.095; g.add(pp);
  const n = new THREE.Mesh(new THREE.CylinderGeometry(.0012, .0012, .045, 4), flat('#a8b0bc')); n.position.y = .072; g.add(n);
  g.traverse(o => { if (o.isMesh) o.userData.noShadow = true; });
  return g;
}
function bassinet(g, x, z, col) {
  for (const sx of [-.26, .26]) for (const sz of [-.18, .18]) box(.03, .6, .03, flat('#c8ccd4'), x + sx, .3, z + sz, g);
  box(.6, .05, .42, flat('#d8dce4'), x, .6, z, g);
  const tub = box(.58, .26, .4, new THREE.MeshLambertMaterial({ color: '#e8f4f8', transparent: true, opacity: .55 }), x, .76, z, g); tub.userData.noShadow = true;
  box(.5, .06, .34, flat('#ffffff'), x, .66, z, g);
  box(.2, .1, .02, flat(col), x, .8, z + .205, g);                   // the name tag
}

// ------------------------------------------------------------------ HOSP (x 0): the nursery
export const HB = [[-2.1, -1.5, '#f0c8d8'], [-.7, -1.5, '#bcd8f0'], [.7, -1.5, '#f0e0a0'], [2.1, -1.5, '#c8e8c0']];   // bed 1..4: you = bed 2, the smallest = bed 3
export const CHART = [-.05, 1.65, -2.97], MON = [-.7, 1.5, -2.2], CART = [2.3, 0, .1];
function buildHosp(scene) {
  const { g, L } = newSet(scene, 'hosp'), x0 = X.hosp, p = P.hosp;
  room(g, x0, 7, 6, 3, (w, h) => painted(stripeTex('#cfeee2', '#c2e4d8', [w / 1.4, 1], 18)), painted(tileFloor('#e8ecf0', '#dde2e8', [7, 6])), flat('#f4f6f8'));
  for (const xx of [-2, 0, 2]) for (const zz of [-1.5, 1]) { const l = box(1.1, .04, .5, emis(1.5, 1.5, 1.45), x0 + xx, 2.98, zz, g); l.userData.noShadow = true; }
  for (const [x, z, c] of HB) bassinet(g, x0 + x, z, c);
  p.chart = screenCard(1.0, .74, 600, drawChart, { gain: 1.0 }); p.chart.position.set(x0 + CHART[0], CHART[1], CHART[2]); g.add(p.chart);
  cyl(.02, .02, 1.5, flat('#a8b0bc'), x0 + MON[0] - .28, .75, MON[2], g); box(.46, .32, .05, flat('#2a2e38'), x0 + MON[0], MON[1], MON[2] - .03, g);
  p.mon = screenCard(.42, .28, 300, drawMonitor, { gain: 1.2 }); p.mon.position.set(x0 + MON[0], MON[1], MON[2] + .001); g.add(p.mon);
  // the cart with the day's syringes (blue labels), a tray
  box(.7, .04, .45, flat('#d8dce4'), x0 + CART[0], .82, CART[2], g); box(.7, .04, .45, flat('#d8dce4'), x0 + CART[0], .35, CART[2], g);
  for (const sx of [-.32, .32]) for (const sz of [-.2, .2]) cyl(.015, .015, .84, flat('#a8b0bc'), x0 + CART[0] + sx, .42, CART[2] + sz, g, 8);
  p.used = []; for (let k = 0; k < 5; k++) { const s = syringe('blue'); s.rotation.z = Math.PI / 2; s.rotation.y = .1 * k; s.position.set(x0 + CART[0] - .2 + k * .1, .86, CART[2] - .05 + (k % 2) * .08); g.add(s); p.used.push(s); }
  p.red = syringe('red'); scene.add(p.red); p.red2 = syringe('blue'); scene.add(p.red2);
  p.shards = []; for (let k = 0; k < 7; k++) { const s = new THREE.Mesh(new THREE.TetrahedronGeometry(.012 + k % 3 * .006), new THREE.MeshLambertMaterial({ color: k < 2 ? '#e02a2a' : '#e8f4fa', transparent: true, opacity: .9 })); s.visible = false; g.add(s); p.shards.push(s); }
  // a door on the right wall, a window onto the corridor, a clock
  box(.06, 2.1, 1.0, flat('#a8c8d8'), x0 + 3.48, 1.05, 1.4, g);
  windowOn(g, x0 - 3.48, 1.7, -.2, Math.PI / 2, 1.6, .9, viewTex((c, w, h) => { c.fillStyle = D('#dfe8ee'); c.fillRect(0, 0, w, h); c.fillStyle = D('#c8d8e0'); c.fillRect(0, h * .7, w, h * .3); }));
  const L1 = new THREE.PointLight('#f4fbff', 6, 14, 1); L1.position.set(x0, 2.7, -.5); L1.castShadow = true; L1.shadow.mapSize.set(1024, 1024); L1.shadow.bias = -.002; L1.shadow.normalBias = .04;
  L.add(L1, new THREE.HemisphereLight('#f4fff8', '#b8c8c0', 1.0));
  shadows(g);
}
// ------------------------------------------------------------------ CLINIC (x 100): the scanner (left), the doctor's desk (right), a mailbox by the door
export const DESK = [1.4, -1.3], SCAN = [-1.6, -1.3], MAILB = [2.55, 1.25];
function buildClinic(scene) {
  const { g, L } = newSet(scene, 'clin'), x0 = X.clin, p = P.clin;
  room(g, x0, 6.4, 5.6, 3, (w, h) => painted(stripeTex('#e8eef4', '#dde6ee', [w / 1.6, 1])), painted(tileFloor('#e0e4ea', '#d4d8e0', [6, 5])), flat('#f4f6f8'));
  for (const xx of [-1.6, 1.6]) { const l = box(1.1, .04, .5, emis(2, 2, 2), x0 + xx, 2.98, -.5, g); l.userData.noShadow = true; }
  // the scanner: a ring and a bed
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .2, 16, 40), flat('#eef0f4')); ring.position.set(x0 + SCAN[0], 1.0, SCAN[1] - .3); g.add(ring);
  const glowR = new THREE.Mesh(new THREE.TorusGeometry(.43, .02, 8, 40), emis(.4, 1.1, 1.6)); glowR.position.set(x0 + SCAN[0], 1.0, SCAN[1] - .18); g.add(glowR); p.ring = glowR;
  box(.56, .08, 1.8, flat('#f4f4f8'), x0 + SCAN[0], .72, SCAN[1] + .5, g); box(.4, .7, 1.2, flat('#c8ccd8'), x0 + SCAN[0], .35, SCAN[1] + .6, g);
  // the desk, a chair, a lamp, a bin, x-rays on the wall
  box(1.5, .06, .75, flat('#8a6a50'), x0 + DESK[0], .76, DESK[1], g); box(1.4, .72, .05, flat('#7a5a40'), x0 + DESK[0], .38, DESK[1] - .35, g);
  box(.5, .05, .5, flat('#2a3a5a'), x0 + DESK[0], .48, DESK[1] - .75, g); box(.5, .6, .06, flat('#2a3a5a'), x0 + DESK[0], .8, DESK[1] - 1.0, g);
  p.bin = cyl(.14, .12, .34, flat('#6a7a8a'), x0 + DESK[0] + .95, .17, DESK[1] + .1, g, 16);
  for (let k = 0; k < 3; k++) { const xr = screenCard(.42, .5, 200, (c, w, h) => { c.fillStyle = '#0a0e18'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(220,235,255,.85)'; c.lineWidth = 8; c.beginPath(); c.ellipse(w / 2, h * .38, w * .28, h * .26, 0, 0, 6.29); c.stroke(); c.beginPath(); c.moveTo(w / 2, h * .64); c.lineTo(w / 2, h * .95); c.stroke(); }, { gain: 1.3 });
    xr.paint(1); xr.position.set(x0 + .7 + k * .5, 1.75, -2.78); g.add(xr); }
  // the notebook on the desk (flat, its cover), papers
  p.note = box(.22, .03, .3, flat('#2a6ab8'), x0 + DESK[0] - .2, .805, DESK[1] + .15, g);
  p.noteOpen = screenCard(.44, .3, 400, (c, w, h) => drawNotes(c, w, h, 'cure', 1), { gain: 1.05 }); p.noteOpen.paint(1); p.noteOpen.rotation.x = -Math.PI / 2; p.noteOpen.position.set(x0 + DESK[0] - .2, .81, DESK[1] + .15); g.add(p.noteOpen);
  // the door and the mailbox
  box(.06, 2.1, 1.0, flat('#7a8aa8'), x0 + 3.18, 1.05, 1.3, g);
  box(.3, .4, .16, flat('#c83a3a'), x0 + MAILB[0], 1.05, MAILB[1], g).rotation.y = -Math.PI / 2; box(.2, .025, .02, flat('#2a1a1a'), x0 + MAILB[0] - .085, 1.15, MAILB[1], g).rotation.y = -Math.PI / 2;
  box(.06, 1.4, .06, flat('#5a5a6a'), x0 + MAILB[0], .5, MAILB[1], g);
  // chairs by the wall (waiting area)
  for (const k of [0, 1, 2]) { box(.45, .05, .45, flat('#5a8ab8'), x0 - 1.2 + k * .55, .46, 2.3, g); box(.45, .5, .05, flat('#5a8ab8'), x0 - 1.2 + k * .55, .72, 2.52, g); }
  const L1 = new THREE.PointLight('#f4f8ff', 5.5, 14, 1); L1.position.set(x0, 2.7, 0); L1.castShadow = true; L1.shadow.mapSize.set(1024, 1024); L1.shadow.bias = -.002; L1.shadow.normalBias = .04;
  L.add(L1, new THREE.HemisphereLight('#f4f8ff', '#b8bcc8', .9));
  shadows(g);
}
// ------------------------------------------------------------------ HOUSE (x 200)
export const HWIN = [-1.7, 1.55, -2.72], HTV = [.1, 1.12, -2.7], SHELF = [1.75, -2.55], HDESK = [3.0, .5], CRIB = [-2.65, -1.75], TABLE = [1.6, 1.3], SOFA = [-2.75, .0], HDOOR = [-3.47, 1.9];
function houseView(mode) {
  return viewTex((c, w, h) => {
    const night = mode === 'night', gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, D(night ? '#0a1030' : '#8ac8f0')); gr.addColorStop(1, D(night ? '#24306a' : '#e0f0ff')); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    if (night) { const R = rng(2); c.fillStyle = '#fff'; for (let k = 0; k < 40; k++) c.fillRect(R() * w, R() * h * .5, 2, 2); c.fillStyle = D('#f0f2ff'); c.beginPath(); c.arc(w * .72, h * .2, 22, 0, 6.29); c.fill(); }
    c.fillStyle = D(night ? '#1a2240' : '#6a9a5a'); c.fillRect(0, h * .68, w, h * .32);
    c.fillStyle = D(night ? '#2a2a3a' : '#8a8a92'); c.fillRect(0, h * .8, w, h * .12);
    for (let k = 0; k < 3; k++) { const hx = w * (.08 + k * .33); c.fillStyle = D(night ? '#2a3050' : ['#e8b880', '#c8d8e8', '#e8a8a0'][k]); c.fillRect(hx, h * .42, w * .22, h * .28);
      c.fillStyle = D(night ? '#1a1e34' : '#8a4a3a'); c.beginPath(); c.moveTo(hx - 8, h * .42); c.lineTo(hx + w * .11, h * .3); c.lineTo(hx + w * .22 + 8, h * .42); c.fill();
      c.fillStyle = D(night ? '#ffd070' : '#9ad0f0'); c.fillRect(hx + w * .03, h * .5, w * .05, h * .07); c.fillRect(hx + w * .13, h * .5, w * .05, h * .07); }
    if (mode === 'cars') for (const cx of [.18, .55]) { const x = w * cx, y = h * .86;
      c.fillStyle = D('#14141c'); c.beginPath(); c.roundRect(x, y - h * .09, w * .3, h * .09, 8); c.fill(); c.beginPath(); c.roundRect(x + w * .06, y - h * .15, w * .17, h * .08, 10); c.fill();
      c.fillStyle = D('#3a4a6a'); c.fillRect(x + w * .08, y - h * .135, w * .06, h * .05); c.fillRect(x + w * .155, y - h * .135, w * .06, h * .05);
      c.fillStyle = D('#0a0a0e'); for (const wx of [.06, .24]) { c.beginPath(); c.arc(x + w * wx, y, h * .03, 0, 6.29); c.fill(); } }
  });
}
function buildHouse(scene) {
  const { g, L } = newSet(scene, 'house'), x0 = X.house, p = P.house;
  room(g, x0, 7, 5.5, 2.8, (w, h) => painted(stripeTex('#f0dcc0', '#e8d2b4', [w / 1.4, 1])), painted(woodTex({ base: '#a87a50', plank: 64, rep: [4, 4] })), flat('#f4ece0'));
  p.views = { day: houseView('day'), night: houseView('night'), cars: houseView('cars') };
  p.win = windowOn(g, x0 + HWIN[0], HWIN[1], HWIN[2], 0, 1.4, 1.2, p.views.day);
  plane(2.2, 1.6, flat('#c8a8d8'), x0 - .3, .005, -.6, g, { rx: -Math.PI / 2 });      // the rug
  // TV on a low cabinet against the back wall
  box(1.3, .55, .45, flat('#6a4a3a'), x0 + HTV[0], .275, -2.5, g); box(1.0, .6, .06, flat('#1a1a22'), x0 + HTV[0], HTV[1], HTV[2] - .04, g);
  p.tv = screenCard(.92, .52, 640, drawTV, { gain: .95 }); p.tv.position.set(x0 + HTV[0], HTV[1], HTV[2] + .001); g.add(p.tv);
  // the bookshelf: rows of books; p.books hide as you read them, the stacks by the desk grow
  box(1.7, 2.3, .04, flat('#7a5236'), x0 + SHELF[0], 1.15, SHELF[1] - .17, g);
  for (const sx of [-.83, .83]) box(.04, 2.3, .38, flat('#7a5236'), x0 + SHELF[0] + sx, 1.15, SHELF[1], g);
  box(1.7, .04, .38, flat('#7a5236'), x0 + SHELF[0], 2.28, SHELF[1], g);
  p.books = []; const R = rng(9), BC = ['#c83a3a', '#3a6ab8', '#e8b83a', '#3a9a5a', '#8a4ab8', '#e87a3a', '#2a4a6a', '#d8d0c0'];
  for (let r = 0; r < 5; r++) { box(1.6, .03, .34, flat('#5a3a26'), x0 + SHELF[0], .2 + r * .44, SHELF[1] + .03, g); let bx = -.74;
    while (bx < .72) { const bw = .04 + R() * .04, bh = .26 + R() * .1; const b = box(bw, bh, .26, flat(BC[(R() * 8) | 0]), x0 + SHELF[0] + bx + bw / 2, .2 + r * .44 + bh / 2 + .015, SHELF[1] + .06, g); p.books.push(b); bx += bw + .006; } }
  p.stacks = []; for (let s = 0; s < 5; s++) { const st = []; for (let k = 0; k < 9; k++) { const b = box(.3 + R() * .06, .06, .22, flat(BC[(R() * 8) | 0]), x0 + 2.0 + s * .26 - .4, .03 + k * .062, .1 + (s % 2) * .5 - .4, g); b.rotation.y = R() * .4 - .2; st.push(b); } p.stacks.push(st); }
  // the desk on the right with a lamp, an open book / notebook (screenCard lying flat)
  box(.7, .05, 1.3, flat('#8a6a4a'), x0 + HDESK[0], .74, HDESK[1], g); for (const sz of [-.55, .55]) box(.6, .72, .05, flat('#7a5a3a'), x0 + HDESK[0], .36, HDESK[1] + sz, g);
  cyl(.08, .1, .04, flat('#2a2a2a'), x0 + HDESK[0] + .15, .78, HDESK[1] - .45, g, 12); cyl(.012, .012, .4, flat('#2a2a2a'), x0 + HDESK[0] + .15, .98, HDESK[1] - .45, g, 6);
  p.lampHead = cyl(.06, .12, .14, emis(1.1, .9, .55), x0 + HDESK[0] + .05, 1.16, HDESK[1] - .45, g, 14);
  p.notes = screenCard(.5, .34, 420, drawNotes, { gain: 1.0 }); p.notes.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); p.notes.position.set(x0 + HDESK[0] - .05, .772, HDESK[1] + .1); g.add(p.notes);
  box(.45, .05, .45, flat('#3a5a8a'), x0 + HDESK[0] - .7, .46, HDESK[1], g);                   // the desk chair (seat), you sit/stand at it
  // crib in the back-left corner
  for (const sx of [-.35, .35]) for (const sz of [-.6, .6]) box(.04, .9, .04, flat('#f0f0f4'), x0 + CRIB[0] + sx, .45, CRIB[1] + sz, g);
  box(.7, .06, 1.2, flat('#ffffff'), x0 + CRIB[0], .35, CRIB[1], g);
  for (let k = 0; k < 9; k++) { box(.02, .5, .02, flat('#f0f0f4'), x0 + CRIB[0] + .35, .62, CRIB[1] - .55 + k * .14, g); box(.02, .5, .02, flat('#f0f0f4'), x0 + CRIB[0] - .35, .62, CRIB[1] - .55 + k * .14, g); }
  box(.04, .04, 1.24, flat('#f0f0f4'), x0 + CRIB[0] + .35, .88, CRIB[1], g); box(.04, .04, 1.24, flat('#f0f0f4'), x0 + CRIB[0] - .35, .88, CRIB[1], g);
  // sofa along the left wall (faces +x), a blanket for the sick days
  box(.85, .42, 2.0, flat('#5a7aa8'), x0 + SOFA[0], .21, SOFA[1], g); box(.25, .45, 2.0, flat('#4a6a98'), x0 + SOFA[0] - .32, .65, SOFA[1], g);
  for (const sz of [-1, 1]) box(.85, .28, .2, flat('#4a6a98'), x0 + SOFA[0], .55, SOFA[1] + sz * .95, g);
  p.blanket = box(.75, .12, 1.4, flat('#e8a848'), x0 + SOFA[0] + .05, .5, SOFA[1] + .2, g);
  // the table with two chairs, a cereal bowl, a cake (first birthday), a chess board (years later)
  box(1.1, .05, .8, flat('#c89a6a'), x0 + TABLE[0], .74, TABLE[1], g); for (const sx of [-.48, .48]) for (const sz of [-.34, .34]) box(.05, .72, .05, flat('#a87a4a'), x0 + TABLE[0] + sx, .36, TABLE[1] + sz, g);
  for (const sx of [-1, 1]) { box(.42, .05, .42, flat('#a87a4a'), x0 + TABLE[0] + sx * .75, .45, TABLE[1], g); box(.05, .5, .42, flat('#a87a4a'), x0 + TABLE[0] + sx * .95, .7, TABLE[1], g); }
  p.bowl = cyl(.09, .06, .07, flat('#f4f0e8'), x0 + TABLE[0] - .2, .8, TABLE[1] + .1, g, 16);
  p.cake = new THREE.Group(); g.add(p.cake); cyl(.16, .16, .14, flat('#f8d8e0'), x0 + TABLE[0] + .15, .84, TABLE[1], p.cake, 24); cyl(.17, .17, .03, flat('#f4a8c0'), x0 + TABLE[0] + .15, .92, TABLE[1], p.cake, 24);
  cyl(.008, .008, .07, flat('#5ab0e8'), x0 + TABLE[0] + .15, .97, TABLE[1], p.cake, 6); p.flame = glow(scene, [x0 + TABLE[0] + .15, 1.02, TABLE[1]], '#ffc070', .12, .9);
  p.chess = new THREE.Group(); g.add(p.chess);
  { const [c, cg] = cv(256, 256); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { cg.fillStyle = (i + j) % 2 ? '#3a2a1a' : '#f0e0c0'; cg.fillRect(i * 32, j * 32, 32, 32); }
    plane(.4, .4, painted(tx(c)), x0 + TABLE[0], .768, TABLE[1], p.chess, { rx: -Math.PI / 2 });
    const R2 = rng(4); for (let k = 0; k < 10; k++) cyl(.012, .018, .05, flat(k < 5 ? '#f8f4ec' : '#2a2a2a'), x0 + TABLE[0] - .17 + R2() * .34, .795, TABLE[1] - .17 + R2() * .34, p.chess, 10); }
  // the front door on the left wall, near the front
  p.doorPivot = new THREE.Group(); p.doorPivot.position.set(x0 + HDOOR[0] + .03, 0, HDOOR[1] - .5); g.add(p.doorPivot);
  box(.06, 2.1, 1.0, flat('#7a4a2a'), 0, 1.05, .5, p.doorPivot); const knob = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), flat('#e8c048')); knob.position.set(.05, 1.0, .88); p.doorPivot.add(knob);
  p.doorOut = plane(1.0, 2.1, new THREE.MeshBasicMaterial({ color: HDR(1.6, 1.6, 1.5) }), x0 + HDOOR[0] - .02, 1.05, HDOR(1), g, { ry: Math.PI / 2 });
  // toys: blocks on the rug (p.blocks: a tower that falls)
  p.blocks = []; const BK = ['#e84a4a', '#4a8ae8', '#f0c83a', '#4ab86a', '#e88a3a', '#9a5ad8'];
  for (let k = 0; k < 6; k++) { const b = box(.09, .09, .09, flat(BK[k]), 0, 0, 0, g); p.blocks.push(b); }
  // lights: a ceiling lamp, the desk lamp (night), the window (day)
  p.ceil = new THREE.PointLight('#fff0d8', 5, 13, 1); p.ceil.position.set(x0, 2.6, 0); p.ceil.castShadow = true; p.ceil.shadow.mapSize.set(1024, 1024); p.ceil.shadow.bias = -.002; p.ceil.shadow.normalBias = .04;
  p.desk = new THREE.PointLight('#ffc880', 0, 6, 1.3); p.desk.position.set(x0 + HDESK[0] - .05, 1.1, HDESK[1] - .4);
  p.tvL = new THREE.PointLight('#7aa8ff', 0, 6, 1.2); p.tvL.position.set(x0 + HTV[0], 1.1, -2.0);
  p.hemi = new THREE.HemisphereLight('#fff4e8', '#a88a6a', .8);
  L.add(p.ceil, p.desk, p.tvL, p.hemi);
  shadows(g);
}
function HDOR(k) { return HDOOR[1]; }
// ------------------------------------------------------------------ SCHOOL (x 300)
export const SEAT = { you: [0, .3], ellie: [-.9, .3], k1: [.9, .3], k2: [-.45, 1.5], k3: [.45, 1.5] }, STEA = [-1.3, -1.9];
function buildSchool(scene) {
  const { g, L } = newSet(scene, 'sch'), x0 = X.sch, p = P.sch;
  room(g, x0, 5.8, 5.4, 3, (w, h) => painted(stripeTex('#e8e0c0', '#ddd4b0', [w / 1.6, 1])), painted(woodTex({ base: '#b08a5a', plank: 48, rep: [4, 4] })), flat('#f0ece4'));
  const board = screenCard(3.0, 1.1, 900, (c, w, h) => { c.fillStyle = D('#2a5a44'); c.fillRect(0, 0, w, h); c.strokeStyle = D('#8a6a4a'); c.lineWidth = 20; c.strokeRect(0, 0, w, h);
    c.fillStyle = '#e8f0e8'; c.font = '700 84px "Comic Sans MS", "DejaVu Sans", sans-serif'; c.fillText('MATH TEST', 60, 120); c.font = '600 52px "DejaVu Sans", sans-serif'; c.fillText('No talking. 40 minutes.', 60, 220);
    c.font = '700 70px "Comic Sans MS", sans-serif'; c.fillText('3 + 4 = ?', 560, 130); }, { gain: 1.0 });
  board.paint(0); board.position.set(x0 + .4, 1.6, -2.67); g.add(board);
  windowOn(g, x0 - 2.88, 1.7, -.4, Math.PI / 2, 1.5, 1.1, viewTex((c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D('#8ac4f0')); gr.addColorStop(1, D('#e8f4ff')); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = D('#6aa070'); for (let k = -20; k < w + 40; k += 60) { c.beginPath(); c.arc(k, h, 55, 0, 6.29); c.fill(); } }));
  p.papers = {};
  for (const [n, [x, z]] of Object.entries(SEAT)) { box(.7, .05, .5, flat('#c8a070'), x0 + x, .72, z - .42, g); for (const sx of [-.3, .3]) box(.04, .7, .04, flat('#6a6a72'), x0 + x + sx, .35, z - .42, g); box(.7, .4, .03, flat('#b89060'), x0 + x, .5, z - .66, g);
    const pp = screenCard(.24, .32, 300, drawTest, { gain: 1.0 }); pp.rotation.set(-Math.PI / 2, 0, 0); pp.position.set(x0 + x - .05, .749, z - .42); g.add(pp); p.papers[n] = pp; pp.paint('full', 'full'); }
  p.ellieChair = new THREE.Group(); p.ellieChair.position.set(x0 + SEAT.ellie[0], 0, SEAT.ellie[1] + .05); g.add(p.ellieChair);
  box(.4, .04, .4, flat('#5a6a8a'), 0, .44, 0, p.ellieChair); box(.4, .45, .04, flat('#5a6a8a'), 0, .68, .2, p.ellieChair); for (const sx of [-.17, .17]) for (const sz of [-.17, .17]) box(.03, .44, .03, flat('#4a4a52'), sx, .22, sz, p.ellieChair);
  box(1.2, .8, .6, flat('#8a5a3a'), x0 + 1.6, .4, -2.0, g);
  L.add(pointKey('#fff4e0', 5, [x0, 2.8, 1.2], { far: 12 }));
  const f = new THREE.PointLight('#d8e8ff', 4, 9, 1); f.position.set(x0 - 1.8, 2, -.5); L.add(f);
  L.add(new THREE.HemisphereLight('#fff8f0', '#a89070', .55));
  shadows(g);
}
// ------------------------------------------------------------------ OUT (x 400): a hill with a kite (front), the road and the glass Institute (back, z -30)
export const INSTB = [0, -34], ROADZ = -22;
function buildOut(scene) {
  const { g, L } = newSet(scene, 'out'), x0 = X.out, p = P.out;
  const [c, cg] = cv(512, 512); cg.fillStyle = D('#7ab85a'); cg.fillRect(0, 0, 512, 512); const R = rng(3); for (let k = 0; k < 1400; k++) { cg.fillStyle = D(R() < .5 ? '#6aa84a' : '#8ac86a', .7); cg.fillRect(R() * 512, R() * 512, 2, 5); }
  plane(140, 140, painted(tx(c, [40, 40])), x0, 0, -20, g, { rx: -Math.PI / 2 });
  const sky = skyDome(66, [[0, '#4a8ad8'], [.5, '#8ac0f0'], [.85, '#d8ecff'], [1, '#f0f6ff']], {}); sky.position.set(x0, -3, -10); g.add(sky);
  // mountains (cones), snow caps
  for (const [mx, mz, r, h] of [[-30, -58, 16, 22], [-8, -62, 20, 30], [18, -60, 18, 26], [40, -55, 15, 18], [-50, -50, 14, 16]]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), flat('#7a8aa8')); m.position.set(x0 + mx, h / 2 - .5, mz); g.add(m);
    const s = new THREE.Mesh(new THREE.ConeGeometry(r * .36, h * .33, 7), flat('#f4f8ff')); s.position.set(x0 + mx, h - h * .165 - .5 + .25, mz); p.snow = (p.snow || []).concat(s, m); g.add(s); }
  // the road
  plane(140, 3, flat('#5a5a62'), x0, .01, ROADZ, g, { rx: -Math.PI / 2 });
  for (let k = -30; k < 30; k++) plane(1.2, .12, flat('#f0f0e8'), x0 + k * 2.4, .02, ROADZ, g, { rx: -Math.PI / 2 });
  // the glass Institute: a long low block of glass and steel
  p.inst = new THREE.Group(); g.add(p.inst); const ib = [x0 + INSTB[0], INSTB[1]];
  const glass = new THREE.MeshPhongMaterial({ color: '#9ad0f0', emissive: '#2a4a6a', specular: '#ffffff', shininess: 80 });
  box(18, 5, 7, glass, ib[0], 2.5, ib[1], p.inst); box(8, 4, 6, glass, ib[0] + 4, 7, ib[1] - .5, p.inst);
  for (let k = -8; k <= 8; k += 1.2) box(.12, 5.1, 7.1, flat('#e8ecf0'), ib[0] + k, 2.55, ib[1], p.inst);
  box(18.2, .3, 7.2, flat('#e8ecf0'), ib[0], 5.1, ib[1], p.inst);
  const sign = screenCard(6, .8, 900, (c2, w, h) => { c2.fillStyle = '#f4f8fc'; c2.fillRect(0, 0, w, h); c2.fillStyle = '#2a4a7a'; c2.font = `900 ${h * .55}px ${F}`; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText('HALCYON INSTITUTE', w / 2, h / 2 + 4); }, { gain: 1.1 });
  sign.paint(1); sign.position.set(ib[0], 4.4, ib[1] + 3.56); p.inst.add(sign);
  // two black cars (they move along the road / park)
  p.cars = []; for (let k = 0; k < 2; k++) { const car = new THREE.Group(); g.add(car);
    box(1.9, .55, .9, flat('#16161e'), 0, .45, 0, car); box(1.0, .42, .82, flat('#16161e'), -.1, .9, 0, car);
    box(.96, .34, .84, new THREE.MeshPhongMaterial({ color: '#2a3a5a', shininess: 90 }), -.1, .9, 0, car);
    for (const sx of [-.62, .62]) for (const sz of [-.46, .46]) { const w = cyl(.2, .2, .12, flat('#0a0a0e'), sx, .2, sz, car, 14); w.rotation.x = Math.PI / 2; }
    p.cars.push(car); }
  // trees, the hill in front (where the kite flies)
  const tree = (x, z, s) => { cyl(.12 * s, .16 * s, 1.4 * s, flat('#7a5a3a'), x0 + x, .7 * s, z, g, 8); const c2 = new THREE.Mesh(new THREE.SphereGeometry(1 * s, 12, 10), flat('#4a9a4a')); c2.position.set(x0 + x, 1.9 * s, z); g.add(c2); };
  for (const [tx_, tz, s] of [[-6, -4, 1.3], [8, -3, 1.5], [-11, -12, 1.8], [12, -14, 1.6], [-7, -16, 1.2], [8, -17, 1.4], [-16, -26, 2], [16, -28, 2]]) tree(tx_, tz, s);
  // the kite: a card on a string (the string is a thin line from the hand)
  p.kite = card(.9, 1.1, 256, (c2, w, h) => { c2.strokeStyle = '#2a1a2c'; c2.lineWidth = 8; c2.lineJoin = 'round';
    const k = () => { c2.beginPath(); c2.moveTo(w / 2, 10); c2.lineTo(w - 14, h * .38); c2.lineTo(w / 2, h * .8); c2.lineTo(14, h * .38); c2.closePath(); };
    c2.fillStyle = '#e84a4a'; k(); c2.fill(); c2.fillStyle = '#f0c83a'; c2.beginPath(); c2.moveTo(w / 2, 10); c2.lineTo(w - 14, h * .38); c2.lineTo(w / 2, h * .38); c2.closePath(); c2.fill(); c2.beginPath(); c2.moveTo(w / 2, h * .8); c2.lineTo(14, h * .38); c2.lineTo(w / 2, h * .38); c2.closePath(); c2.fill(); k(); c2.stroke();
    c2.beginPath(); c2.moveTo(w / 2, h * .8); c2.quadraticCurveTo(w * .3, h * .9, w * .55, h); c2.stroke(); }, { layer: 1 });
  scene.add(p.kite);
  const sg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]); p.string = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: '#f4f4f4' })); p.string.layers.set(1); scene.add(p.string);
  // the bike: two wheels, a frame, handlebars
  p.bike = new THREE.Group(); g.add(p.bike); const BM = flat('#e84a4a');
  for (const sx of [-.42, .42]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.26, .025, 8, 24), flat('#1a1a1e')); w.position.set(sx, .28, 0); p.bike.add(w); }
  const bar = (x1, y1, x2, y2) => { const l = Math.hypot(x2 - x1, y2 - y1), m = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, l, 6), BM); m.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0); m.rotation.z = Math.atan2(x1 - x2, y2 - y1); p.bike.add(m); };
  bar(-.42, .28, 0, .3); bar(0, .3, .42, .28); bar(0, .3, -.1, .62); bar(-.1, .62, .32, .6); bar(.32, .6, .42, .28); bar(.32, .6, .36, .8);
  const hb = box(.04, .04, .4, flat('#1a1a1e'), .36, .8, 0, p.bike);
  const sun = new THREE.DirectionalLight('#fff4e0', 2.2); sun.position.set(x0 + 10, 20, 12); sun.target.position.set(x0, 0, -5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 60 }); sun.shadow.bias = -.0006;
  L.add(sun, sun.target, new THREE.HemisphereLight('#d8ecff', '#6a8a4a', 1.0));
  shadows(g);
}
// ------------------------------------------------------------------ INST (x 500): your white room (bed, desk with letters, the window onto the mountains),
// the lab benches (battery / water machine / cure) and, in Chapter 6, the machine (a chair, a helmet ring, a console with a red button)
export const IWIN = [0, 1.6, -2.98], BENCH = [1.9, .4], MACH = [-1.5, -1.2], IBED = [2.5, -1.9], IDESK = [-2.4, 1.0], WALLTV = [3.46, 1.6, .2];
function buildInst(scene) {
  const { g, L } = newSet(scene, 'inst'), x0 = X.inst, p = P.inst;
  room(g, x0, 7, 6, 3, () => flat('#f2f4f8'), painted(tileFloor('#e8ecf2', '#dfe4ec', [7, 6])), flat('#f8f9fb'));
  for (const xx of [-2, 0, 2]) { const l = box(1.4, .04, .3, emis(2, 2.05, 2.1), x0 + xx, 2.98, 0, g); l.userData.noShadow = true; }
  // the big window: mountains
  p.view = viewTex((c, w, h, night) => {}, 4, 4);
  const mk = night => viewTex((c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, D(night ? '#0a1030' : '#6aa8e8')); gr.addColorStop(1, D(night ? '#2a3a6a' : '#d8ecff')); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    if (night) { const R = rng(4); c.fillStyle = '#fff'; for (let k = 0; k < 50; k++) c.fillRect(R() * w, R() * h * .5, 2, 2); }
    for (const [mx, mh, col] of [[.15, .45, night ? '#1a2040' : '#7a8ab0'], [.45, .6, night ? '#20284a' : '#8a9ac0'], [.8, .5, night ? '#1a2040' : '#7a8ab0']]) { c.fillStyle = D(col); c.beginPath(); c.moveTo(w * (mx - .3), h); c.lineTo(w * mx, h * (1 - mh)); c.lineTo(w * (mx + .3), h); c.fill();
      c.fillStyle = D(night ? '#c8d0e8' : '#ffffff'); c.beginPath(); c.moveTo(w * (mx - .06), h * (1 - mh + .1)); c.lineTo(w * mx, h * (1 - mh)); c.lineTo(w * (mx + .06), h * (1 - mh + .1)); c.fill(); }
    c.fillStyle = D(night ? '#101830' : '#5a8a5a'); c.fillRect(0, h * .85, w, h * .15); }, 768, 384);
  p.views = { day: mk(false), night: mk(true) };
  p.win = windowOn(g, x0 + IWIN[0], IWIN[1], IWIN[2], 0, 3.0, 1.5, p.views.day, '#d8dce4');
  // the door (no handle inside, a red keypad light)
  box(1.0, 2.1, .06, flat('#d8dce4'), x0 - 3.0, 1.05, 2.97, g).rotation.y = 0; box(.1, .14, .03, flat('#2a2a2a'), x0 - 2.35, 1.2, 2.95, g);
  p.keypad = box(.04, .04, .02, emis(2, .2, .1), x0 - 2.35, 1.24, 2.93, g);
  // bed (back right), desk with Ellie's letters (front left)
  box(1.0, .4, 2.0, flat('#c8d0e0'), x0 + IBED[0], .2, IBED[1] + .6, g); box(.95, .12, 1.9, flat('#ffffff'), x0 + IBED[0], .46, IBED[1] + .6, g); box(.6, .12, .3, flat('#ffffff'), x0 + IBED[0], .56, IBED[1] - .2, g);
  box(1.2, .05, .7, flat('#e8ecf0'), x0 + IDESK[0], .74, IDESK[1], g); for (const sx of [-.55, .55]) box(.05, .72, .65, flat('#c8ccd8'), x0 + IDESK[0] + sx, .36, IDESK[1], g);
  p.letters = []; for (let k = 0; k < 6; k++) { const l = box(.16, .004, .11, flat(k % 2 ? '#fbf4e0' : '#f4ecf8'), x0 + IDESK[0] - .3 + k * .1, .77 + k * .004, IDESK[1] + .05 - (k % 3) * .06, g); l.rotation.y = k * .3; p.letters.push(l); }
  // lab benches with the three inventions
  box(1.6, .06, .7, flat('#e8ecf0'), x0 + BENCH[0], .9, BENCH[1], g); box(1.5, .86, .6, flat('#c8d0dc'), x0 + BENCH[0], .43, BENCH[1], g);
  p.battery = new THREE.Group(); p.battery.position.set(x0 + BENCH[0] - .5, .93, BENCH[1]); g.add(p.battery);
  cyl(.09, .09, .3, flat('#2a2e38'), 0, .15, 0, p.battery, 18); p.batGlow = cyl(.092, .092, .12, emis(.3, 1.6, 2.0), 0, .15, 0, p.battery, 18); cyl(.04, .04, .04, flat('#c8ccd8'), 0, .32, 0, p.battery, 12);
  p.water = new THREE.Group(); p.water.position.set(x0 + BENCH[0] + .05, .93, BENCH[1]); g.add(p.water);
  box(.3, .3, .3, flat('#d8e8f4'), 0, .15, 0, p.water); const fun = new THREE.Mesh(new THREE.ConeGeometry(.16, .2, 16, 1, true), flat('#a8c8e0', { side: THREE.DoubleSide })); fun.position.y = .42; fun.rotation.x = Math.PI; p.water.add(fun);
  cyl(.05, .045, .12, new THREE.MeshLambertMaterial({ color: '#c8ecff', transparent: true, opacity: .6 }), .25, .06, 0, p.water, 14); p.waterIn = cyl(.042, .04, .08, emis(.4, .9, 1.4), .25, .04, 0, p.water, 14);
  p.cure = new THREE.Group(); p.cure.position.set(x0 + BENCH[0] + .55, .93, BENCH[1]); g.add(p.cure);
  for (let k = 0; k < 3; k++) { cyl(.025, .025, .14, new THREE.MeshLambertMaterial({ color: '#e8f8f0', transparent: true, opacity: .55 }), k * .07 - .07, .07, 0, p.cure, 10); cyl(.022, .022, .08, emis(.5, 1.8, .7), k * .07 - .07, .045, 0, p.cure, 10); }
  // the news screen on the right wall
  p.wtv = screenCard(1.3, .74, 640, drawTV, { gain: .95 }); p.wtv.rotation.y = -Math.PI / 2; p.wtv.position.set(x0 + WALLTV[0], WALLTV[1], WALLTV[2]); g.add(p.wtv);
  box(.04, .8, 1.38, flat('#1a1a22'), x0 + WALLTV[0] + .03, WALLTV[1], WALLTV[2], g);
  // the machine (built in Chapter 6): parts appear in order (p.mParts), the button glows
  p.mach = new THREE.Group(); p.mach.position.set(x0 + MACH[0], 0, MACH[1]); g.add(p.mach); p.mParts = [];
  const part = (fn) => { const grp = new THREE.Group(); p.mach.add(grp); fn(grp); p.mParts.push(grp); return grp; };
  part(q => { box(.6, .08, .6, flat('#3a4a6a'), 0, .45, 0, q); box(.6, .7, .08, flat('#3a4a6a'), 0, .85, -.28, q); for (const sx of [-.25, .25]) for (const sz of [-.25, .25]) box(.05, .44, .05, flat('#2a2a32'), sx, .22, sz, q); });
  part(q => { cyl(.03, .03, 1.5, flat('#a8b0bc'), .38, .75, -.3, q, 8); const arm = box(.5, .04, .04, flat('#a8b0bc'), .15, 1.5, -.3, q); });
  part(q => { const ring = new THREE.Mesh(new THREE.TorusGeometry(.2, .04, 10, 30), flat('#d8dce4')); ring.rotation.x = Math.PI / 2; ring.position.set(0, 1.42, -.1); q.add(ring);
    p.ringGlow = new THREE.Mesh(new THREE.TorusGeometry(.2, .012, 8, 30), emis(.4, 1.4, 2.0)); p.ringGlow.rotation.x = Math.PI / 2; p.ringGlow.position.set(0, 1.39, -.1); q.add(p.ringGlow); });
  part(q => { for (let k = 0; k < 5; k++) { const c2 = new THREE.Mesh(new THREE.TorusGeometry(.4 + k * .05, .012, 6, 20, Math.PI * .6), flat(['#e84a4a', '#4a8ae8', '#f0c83a', '#4ab86a', '#2a2a2a'][k])); c2.position.set(.5, .1, -.1); c2.rotation.set(Math.PI / 2, 0, k * .3); q.add(c2); } });
  part(q => { box(.5, .8, .4, flat('#5a6a8a'), .95, .4, .2, q); box(.52, .06, .42, flat('#4a5a7a'), .95, .82, .2, q);
    p.button = cyl(.07, .08, .05, emis(1.8, .15, .1), .95, .87, .25, q, 20); cyl(.1, .1, .02, flat('#d8d8d8'), .95, .85, .25, q, 20);
    for (let k = 0; k < 4; k++) box(.05, .02, .02, emis(...(k % 2 ? [.2, 1.6, .5] : [1.6, 1.2, .2])), .8 + k * .1, .855, .08, q); });
  // light
  p.key = new THREE.PointLight('#f4f8ff', 6, 14, 1); p.key.position.set(x0, 2.7, .3); p.key.castShadow = true; p.key.shadow.mapSize.set(1024, 1024); p.key.shadow.bias = -.002; p.key.shadow.normalBias = .04;
  p.hemi = new THREE.HemisphereLight('#f4f8ff', '#c0c4d0', 1.0);
  p.lamp = new THREE.PointLight('#ffc880', 0, 5, 1.3); p.lamp.position.set(x0 + IDESK[0], 1.2, IDESK[1]);
  L.add(p.key, p.hemi, p.lamp);
  shadows(g);
}
// ------------------------------------------------------------------ LOW (x 600): the lowest floor
export const MISS = [0, -1.2], RWATER = [3.4, -2.2], SERV = -4.4, PROTO = [-2.2, 1.6];
function buildLow(scene) {
  const { g, L } = newSet(scene, 'low'), x0 = X.low, p = P.low;
  room(g, x0, 11, 9, 4.2, (w, h) => painted(stripeTex('#3a3e4a', '#34384a', [w / 2, 1], 8)), painted(tileFloor('#2a2c34', '#25272e', [8, 6])), flat('#1e2028'));
  // the missile on a cradle: white body, a red nose, fins; a hatch window shows the battery glowing inside
  const mm = new THREE.Group(); mm.position.set(x0 + MISS[0], 1.0, MISS[1]); mm.rotation.z = Math.PI / 2; g.add(mm); p.missile = mm;
  cyl(.42, .42, 4.4, flat('#e8ecf0'), 0, 0, 0, mm, 28); const nose = new THREE.Mesh(new THREE.ConeGeometry(.42, 1.1, 28), flat('#c83a3a')); nose.position.y = -2.75; nose.rotation.z = Math.PI; mm.add(nose);
  for (let k = 0; k < 4; k++) { const f = box(.04, .7, .6, flat('#c83a3a'), 0, 1.9, 0, mm); f.rotation.y = k * Math.PI / 2; f.position.x = Math.cos(k * Math.PI / 2) * .5; f.position.z = Math.sin(k * Math.PI / 2) * .5; }
  for (const yy of [-1.0, 1.2]) cyl(.44, .44, .08, flat('#3a3e4a'), 0, yy, 0, mm, 28);
  p.hatch = box(.5, .5, .06, emis(.25, 1.5, 2.0), x0 + MISS[0] + .2, 1.05, MISS[1] + .41, g); p.hatchG = glow(scene, [x0 + MISS[0] + .2, 1.05, MISS[1] + .6], '#5ad8ff', .55, .5);
  for (const sx of [-1.4, 1.4]) { box(.3, .6, 1.0, flat('#4a4e5a'), x0 + sx, .3, MISS[1], g); }
  // the reversed water machine: a tall tank, fans, red lights
  box(1.6, 3.2, 1.4, flat('#5a6070'), x0 + RWATER[0], 1.6, RWATER[1], g); p.fans = [];
  for (let k = 0; k < 2; k++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, .05, 6), flat('#2a2e38')); f.rotation.x = Math.PI / 2; f.position.set(x0 + RWATER[0], 2.4 - k * 1.1, RWATER[1] + .73); g.add(f); p.fans.push(f); }
  p.rlights = []; for (let k = 0; k < 4; k++) p.rlights.push(box(.08, .08, .02, emis(2.2, .2, .1), x0 + RWATER[0] - .6 + k * .4, 3.0, RWATER[1] + .71, g));
  // server racks along the left wall: LED strips (p.leds: green -> red when wiped)
  p.leds = []; for (let k = 0; k < 6; k++) { const z = -3.6 + k * 1.1; box(.8, 2.4, .9, flat('#1a1c22'), x0 + SERV, 1.2, z, g);
    for (let r = 0; r < 8; r++) { const l = box(.02, .04, .6, emis(.3, 1.6, .5), x0 + SERV + .41, .4 + r * .26, z, g); p.leds.push(l); } }
  // the prototype bench (melts: the shapes sink and glow orange)
  box(1.8, .06, .8, flat('#5a5e6a'), x0 + PROTO[0], .9, PROTO[1], g); box(1.7, .86, .7, flat('#3a3e4a'), x0 + PROTO[0], .43, PROTO[1], g);
  p.protos = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(k % 2 ? new THREE.CylinderGeometry(.1, .1, .3, 16) : new THREE.BoxGeometry(.24, .24, .24), new THREE.MeshLambertMaterial({ color: '#c8ccd8', emissive: '#000000' }));
    m.position.set(x0 + PROTO[0] - .6 + k * .4, 1.08, PROTO[1]); g.add(m); p.protos.push(m); }
  p.melt = glow(scene, [x0 + PROTO[0], 1.1, PROTO[1] + .2], '#ff8a2a', 1.6, 0);
  // red emergency lights, a dim blue fill
  p.red = new THREE.PointLight('#ff3a2a', 4, 14, 1.2); p.red.position.set(x0, 3.8, 1);
  p.fill = new THREE.PointLight('#6a8ad8', 5, 16, 1); p.fill.position.set(x0 - 2, 3, 3);
  p.hatchL = new THREE.PointLight('#5ad8ff', 2.5, 5, 1.5); p.hatchL.position.set(x0 + MISS[0] + .2, 1.1, MISS[1] + 1.0);
  p.meltL = new THREE.PointLight('#ff8a2a', 0, 5, 1.5); p.meltL.position.set(x0 + PROTO[0], 1.6, PROTO[1] + .6);
  const top = new THREE.PointLight('#c8d4ff', 7, 18, 1); top.position.set(x0 + 1.5, 3.9, .5);
  const tankL = new THREE.PointLight('#ffb0a0', 3, 7, 1.2); tankL.position.set(x0 + RWATER[0] - 1.2, 2.6, RWATER[1] + 2.2);
  for (const lx of [-3, 0, 3]) box(1.6, .04, .3, emis(1.3, 1.4, 1.6), x0 + lx, 4.17, .5, g);
  L.add(p.red, p.fill, p.hatchL, p.meltL, top, tankL, new THREE.HemisphereLight('#6a7aaa', '#33333c', 1.2));
  shadows(g);
}

export function buildAll(scene) { buildHosp(scene); buildClinic(scene); buildHouse(scene); buildSchool(scene); buildOut(scene); buildInst(scene); buildLow(scene); }
export function whereIs(x) { return x < 50 ? 'hosp' : x < 150 ? 'clin' : x < 250 ? 'house' : x < 350 ? 'sch' : x < 450 ? 'out' : x < 550 ? 'inst' : 'low'; }
