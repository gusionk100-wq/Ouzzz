// items.js: white loot items in the egg-head style (thick dark outline, white fill, soft grey shade, one gloss).
// drawItem(g, name, x, y, size, o) draws an item centred at (x, y), `size` = its box in px (the drawings use -100..100).
// o: { rot, glow (0..1, a soft halo), fill, shade, line, alpha }.  ITEMS lists the names.
// tiers: the colour is the level. white < green < blue < purple < red < black (black with gold lines, the top tier).
export const TIERS = {
  white:  { name: 'COMMON',    fill: '#f7f7fa', shade: '#d4d6e0', deep: '#b4b8c8', line: '#120c20', hole: '#2a2436', glow: [255, 255, 255], gloss: .95 },
  green:  { name: 'UNCOMMON',  fill: '#7ee07a', shade: '#46b04a', deep: '#2c8034', line: '#0c200e', hole: '#123a18', glow: [120, 255, 120], gloss: .8 },
  blue:   { name: 'RARE',      fill: '#6ab8ff', shade: '#3a7ee0', deep: '#2454b0', line: '#0a1430', hole: '#0e2050', glow: [100, 180, 255], gloss: .8 },
  purple: { name: 'EPIC',      fill: '#c07aff', shade: '#8a46e0', deep: '#5e28b0', line: '#1a0a30', hole: '#2a0e50', glow: [200, 120, 255], gloss: .75 },
  red:    { name: 'MYTHIC',    fill: '#ff5a4a', shade: '#d02a2a', deep: '#901818', line: '#2a0808', hole: '#4a0c0c', glow: [255, 80, 60], gloss: .7 },
  black:  { name: 'LEGENDARY', fill: '#1c1820', shade: '#2e2834', deep: '#e8b830', line: '#f0c040', hole: '#0a080c', glow: [255, 200, 70], gloss: .35 },
};
export const ITEMS = ['helmet', 'ring', 'chest', 'sword', 'bow', 'arrow', 'boots', 'belt', 'gloves', 'shield', 'amulet', 'axe', 'stone', 'pouch', 'coin'];

export function drawItem(g, name, x, y, size = 200, o = {}) {
  const k = size / 200;
  g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(k, k); g.globalAlpha *= o.alpha ?? 1;
  if (o.glow) { const c = TIERS[o.tier || 'white'].glow.join(','), gr = g.createRadialGradient(0, 0, 10, 0, 0, 120); gr.addColorStop(0, `rgba(${c},${.6 * o.glow})`); gr.addColorStop(.5, `rgba(${c},${.25 * o.glow})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 120, 0, 6.29); g.fill(); }
  const tr = TIERS[o.tier || 'white'];
  const P = { ...tr, fill: o.fill || tr.fill, shade: o.shade || tr.shade, line: o.line || tr.line };
  g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = P.line;
  GL = P.gloss; (DRAW[name] || DRAW.ring)(g, P);
  g.restore();
}
// helpers: fill + stroke a path builder; a gloss streak
const shape = (g, P, build, fill = P.fill, lw = 7) => { g.beginPath(); build(); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.stroke(); };
let GL = .95;
const gloss = (g, x, y, w, h, rot = -.5) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = `rgba(255,255,255,${GL})`; g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, 6.29); g.fill(); g.restore(); };
const rivet = (g, P, x, y, r = 5) => { g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fillStyle = P.deep; g.fill(); g.lineWidth = 3; g.stroke(); };
const line = (g, pts, lw = 5) => { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.lineWidth = lw; g.stroke(); };

const DRAW = {
  pouch(g, P) {                                                     // a tied pouch of gold
    shape(g, P, () => { g.moveTo(-30, -50); g.quadraticCurveTo(-96, 0, -78, 60); g.quadraticCurveTo(-60, 100, 0, 100); g.quadraticCurveTo(60, 100, 78, 60); g.quadraticCurveTo(96, 0, 30, -50); g.closePath(); }, '#c8a060');
    shape(g, P, () => { g.moveTo(-34, -52); g.quadraticCurveTo(0, -40, 34, -52); g.lineTo(46, -86); g.quadraticCurveTo(0, -70, -46, -86); g.closePath(); }, '#b08a50');
    shape(g, P, () => { g.roundRect(-38, -60, 76, 16, 6); }, '#7a5a30', 5);
    shape(g, P, () => { g.arc(0, 30, 30, 0, 6.29); }, '#f0c040', 6); g.font = '900 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#8a6010'; g.fillText('G', 0, 32);
    gloss(g, -46, 10, 12, 6, -1);
  },
  coin(g, P) { shape(g, P, () => { g.arc(0, 0, 80, 0, 6.29); }, '#f0c040'); shape(g, P, () => { g.arc(0, 0, 58, 0, 6.29); }, '#e0a828', 5);
    g.font = '900 70px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#8a6010'; g.fillText('G', 0, 4); gloss(g, -34, -40, 14, 6, -.8); },
  stone(g, P) {                                                     // a healing stone: a faceted gem with a warm heart of light
    const pts = [[0, -96], [62, -54], [74, 20], [30, 92], [-36, 90], [-76, 18], [-58, -58]];
    shape(g, P, () => { pts.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); });
    shape(g, P, () => { g.moveTo(0, -60); g.lineTo(36, -30); g.lineTo(40, 18); g.lineTo(14, 52); g.lineTo(-22, 50); g.lineTo(-44, 14); g.lineTo(-34, -34); g.closePath(); }, P.shade, 5);
    for (const [a, b] of [[[0, -96], [0, -60]], [[62, -54], [36, -30]], [[74, 20], [40, 18]], [[30, 92], [14, 52]], [[-36, 90], [-22, 50]], [[-76, 18], [-44, 14]], [[-58, -58], [-34, -34]]]) line(g, [a, b], 4);
    const hg = g.createRadialGradient(0, 4, 2, 0, 4, 40); hg.addColorStop(0, 'rgba(255,240,200,.95)'); hg.addColorStop(.5, 'rgba(255,150,120,.5)'); hg.addColorStop(1, 'rgba(255,120,100,0)');
    g.fillStyle = hg; g.beginPath(); g.arc(0, 4, 40, 0, 6.29); g.fill();
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.moveTo(0, 22); g.bezierCurveTo(-26, 4, -22, -18, -8, -16); g.bezierCurveTo(-3, -15, 0, -10, 0, -6); g.bezierCurveTo(0, -10, 3, -15, 8, -16); g.bezierCurveTo(22, -18, 26, 4, 0, 22); g.fill();   // the heart
    gloss(g, -34, -46, 12, 5, -.8);
  },
  helmet(g, P) {
    shape(g, P, () => { g.moveTo(-70, 60); g.bezierCurveTo(-82, -40, -50, -88, 0, -90); g.bezierCurveTo(50, -88, 82, -40, 70, 60); g.lineTo(38, 60); g.lineTo(38, 10); g.lineTo(-38, 10); g.lineTo(-38, 60); g.closePath(); });
    shape(g, P, () => { g.moveTo(-38, 10); g.lineTo(38, 10); g.lineTo(38, 60); g.lineTo(-38, 60); g.closePath(); }, P.hole, 0);      // the face opening
    shape(g, P, () => { g.moveTo(-8, 10); g.lineTo(8, 10); g.lineTo(8, 58); g.lineTo(-8, 58); g.closePath(); }, P.shade, 5);           // nose guard
    shape(g, P, () => { g.moveTo(-72, -8); g.quadraticCurveTo(0, -24, 72, -8); g.lineTo(70, 8); g.quadraticCurveTo(0, -8, -70, 8); g.closePath(); }, P.shade, 5); // brow band
    shape(g, P, () => { g.moveTo(-6, -90); g.lineTo(-4, -112); g.quadraticCurveTo(0, -120, 4, -112); g.lineTo(6, -90); g.closePath(); }, P.shade, 5);  // crest
    for (const x of [-56, -28, 28, 56]) rivet(g, P, x, x * x * .002 - 6, 4);
    gloss(g, -40, -48, 16, 7, -.9);
  },
  ring(g, P) {
    g.beginPath(); g.ellipse(0, 22, 62, 58, 0, 0, 6.29); g.ellipse(0, 22, 40, 37, 0, 0, 6.29, true); g.fillStyle = P.fill; g.fill('evenodd'); g.lineWidth = 7;
    g.beginPath(); g.ellipse(0, 22, 62, 58, 0, 0, 6.29); g.stroke(); g.beginPath(); g.ellipse(0, 22, 40, 37, 0, 0, 6.29); g.stroke();
    g.beginPath(); g.ellipse(0, 22, 51, 48, 0, .3, 2.8); g.strokeStyle = P.shade; g.lineWidth = 6; g.stroke(); g.strokeStyle = P.line;
    shape(g, P, () => { g.moveTo(-26, -40); g.lineTo(26, -40); g.lineTo(18, -22); g.lineTo(-18, -22); g.closePath(); }, P.shade, 6);     // the setting
    shape(g, P, () => { g.moveTo(0, -92); g.lineTo(30, -66); g.lineTo(0, -38); g.lineTo(-30, -66); g.closePath(); });                   // the stone
    line(g, [[-30, -66], [30, -66]], 4); line(g, [[0, -92], [-10, -66], [0, -38]], 3); line(g, [[0, -92], [10, -66], [0, -38]], 3);
    gloss(g, -12, -74, 7, 4, -.7); gloss(g, -38, 0, 10, 5, -1.2);
  },
  chest(g, P) {
    shape(g, P, () => { g.moveTo(-40, -86); g.quadraticCurveTo(0, -70, 40, -86); g.lineTo(80, -66); g.lineTo(86, -20); g.lineTo(62, -10); g.lineTo(58, 72); g.quadraticCurveTo(0, 92, -58, 72);
      g.lineTo(-62, -10); g.lineTo(-86, -20); g.lineTo(-80, -66); g.closePath(); });
    shape(g, P, () => { g.moveTo(-40, -86); g.quadraticCurveTo(0, -50, 40, -86); g.quadraticCurveTo(0, -70, -40, -86); }, P.hole, 5);  // the neck
    shape(g, P, () => { g.moveTo(-80, -66); g.lineTo(-86, -20); g.lineTo(-62, -10); g.lineTo(-56, -58); g.closePath(); }, P.shade, 5);   // shoulder plates
    shape(g, P, () => { g.moveTo(80, -66); g.lineTo(86, -20); g.lineTo(62, -10); g.lineTo(56, -58); g.closePath(); }, P.shade, 5);
    line(g, [[0, -66], [0, 82]], 5);
    g.beginPath(); g.moveTo(-54, -2); g.quadraticCurveTo(-28, 8, -4, -6); g.moveTo(4, -6); g.quadraticCurveTo(28, 8, 54, -2); g.lineWidth = 5; g.stroke();   // pecs
    for (const y of [24, 46]) { g.beginPath(); g.moveTo(-56, y); g.quadraticCurveTo(0, y + 14, 56, y); g.lineWidth = 4; g.stroke(); }
    gloss(g, -32, -40, 14, 6, -.6);
  },
  sword(g, P) {
    g.rotate(-.75);
    shape(g, P, () => { g.moveTo(-13, 40); g.lineTo(-13, -92); g.lineTo(0, -118); g.lineTo(13, -92); g.lineTo(13, 40); g.closePath(); });   // blade
    line(g, [[0, -104], [0, 32]], 4);
    shape(g, P, () => { g.moveTo(-50, 40); g.quadraticCurveTo(0, 30, 50, 40); g.lineTo(52, 54); g.quadraticCurveTo(0, 44, -52, 54); g.closePath(); }, P.shade);   // guard
    shape(g, P, () => { g.roundRect(-9, 52, 18, 50, 6); }, P.deep);                                                                        // grip
    for (const y of [64, 76, 88]) line(g, [[-9, y], [9, y + 6]], 3);
    shape(g, P, () => { g.arc(0, 110, 13, 0, 6.29); }, P.shade);                                                                          // pommel
    gloss(g, -5, -60, 3, 20, 0);
  },
  bow(g, P) {
    g.rotate(.25);
    shape(g, P, () => { g.moveTo(-14, -110); g.bezierCurveTo(70, -80, 70, 80, -14, 110); g.lineTo(-4, 96); g.bezierCurveTo(50, 64, 50, -64, -4, -96); g.closePath(); });   // limbs
    shape(g, P, () => { g.roundRect(30, -22, 26, 44, 8); }, P.deep, 6);                                                                     // grip
    line(g, [[-10, -104], [-10, 104]], 3);                                                                                                  // string
    gloss(g, 26, -58, 5, 16, -.4);
  },
  arrow(g, P) {
    g.rotate(-.75);
    shape(g, P, () => { g.roundRect(-5, -78, 10, 168, 4); });                                                                                // shaft
    shape(g, P, () => { g.moveTo(0, -120); g.lineTo(18, -80); g.lineTo(0, -88); g.lineTo(-18, -80); g.closePath(); }, P.fill);               // head
    line(g, [[0, -112], [0, -90]], 3);
    for (const s of [-1, 1]) shape(g, P, () => { g.moveTo(s * 4, 50); g.lineTo(s * 28, 66); g.lineTo(s * 28, 100); g.lineTo(s * 4, 88); g.closePath(); }, P.shade, 5);   // fletching
    gloss(g, -6, -102, 3, 7, .4);
  },
  boots(g, P) {
    const boot = dx => {
      g.save(); g.translate(dx, 0);
      shape(g, P, () => { g.moveTo(-22, -84); g.lineTo(26, -84); g.lineTo(28, 30); g.quadraticCurveTo(70, 36, 72, 66); g.lineTo(72, 80); g.lineTo(-30, 80); g.lineTo(-30, 30); g.quadraticCurveTo(-28, -30, -22, -84); g.closePath(); });
      shape(g, P, () => { g.moveTo(-28, -90); g.lineTo(30, -90); g.lineTo(30, -66); g.lineTo(-28, -66); g.closePath(); }, P.shade, 6);   // cuff
      shape(g, P, () => { g.moveTo(-32, 70); g.lineTo(74, 70); g.lineTo(74, 86); g.lineTo(-32, 86); g.closePath(); }, P.deep, 6);           // sole
      line(g, [[-22, 0], [24, 0]], 4); line(g, [[-24, 20], [26, 20]], 4);
      gloss(g, -10, -40, 5, 16, .1); g.restore(); };
    boot(-64); boot(14);
  },
  belt(g, P) {
    shape(g, P, () => { g.moveTo(-110, -20); g.quadraticCurveTo(0, 10, 110, -20); g.lineTo(110, 18); g.quadraticCurveTo(0, 48, -110, 18); g.closePath(); });   // strap
    g.setLineDash([8, 10]); g.beginPath(); g.moveTo(-100, -10); g.quadraticCurveTo(0, 20, 100, -10); g.moveTo(-100, 8); g.quadraticCurveTo(0, 38, 100, 8); g.lineWidth = 3; g.stroke(); g.setLineDash([]);
    shape(g, P, () => { g.roundRect(-34, -22, 68, 60, 12); }, P.shade);                                                                       // buckle
    shape(g, P, () => { g.roundRect(-18, -8, 36, 32, 6); }, P.hole, 5);
    line(g, [[-18, 8], [18, 8]], 6);
    for (const x of [62, 82]) rivet(g, P, x, x > 70 ? -2 : 2, 5);
    gloss(g, -20, -12, 8, 4, -.3);
  },
  gloves(g, P) {
    const glove = s => {
      g.save(); g.scale(s, 1); g.translate(-46, 0);
      shape(g, P, () => { g.moveTo(-30, 90); g.lineTo(-34, 40); g.lineTo(-36, -30); g.quadraticCurveTo(-36, -44, -26, -44); g.lineTo(-22, -70); g.quadraticCurveTo(-12, -84, -4, -70); g.lineTo(-2, -82);
        g.quadraticCurveTo(8, -96, 16, -82); g.lineTo(18, -72); g.quadraticCurveTo(28, -84, 34, -68); g.lineTo(34, -10); g.lineTo(52, -34); g.quadraticCurveTo(66, -36, 60, -18); g.lineTo(36, 30); g.lineTo(32, 90); g.closePath(); });
      shape(g, P, () => { g.roundRect(-36, 56, 72, 36, 8); }, P.shade, 6);                                                                    // cuff
      line(g, [[-22, -40], [-20, -10]], 4); line(g, [[0, -46], [0, -10]], 4); line(g, [[18, -44], [18, -10]], 4);
      gloss(g, -20, 10, 5, 14, .2); g.restore(); };
    glove(-1); glove(1);
  },
  shield(g, P) {
    shape(g, P, () => { g.moveTo(-80, -90); g.quadraticCurveTo(0, -70, 80, -90); g.quadraticCurveTo(86, 30, 0, 110); g.quadraticCurveTo(-86, 30, -80, -90); g.closePath(); });
    shape(g, P, () => { g.moveTo(-62, -72); g.quadraticCurveTo(0, -56, 62, -72); g.quadraticCurveTo(66, 20, 0, 88); g.quadraticCurveTo(-66, 20, -62, -72); g.closePath(); }, P.fill, 4);
    shape(g, P, () => { g.moveTo(-12, -66); g.lineTo(12, -66); g.lineTo(12, -10); g.lineTo(56, -10); g.lineTo(54, 12); g.lineTo(12, 12); g.lineTo(8, 78); g.lineTo(-8, 78); g.lineTo(-12, 12); g.lineTo(-54, 12); g.lineTo(-56, -10); g.lineTo(-12, -10); g.closePath(); }, P.shade, 5);   // the cross
    for (const [x, y] of [[-66, -78], [66, -78], [-56, 40], [56, 40]]) rivet(g, P, x, y, 5);
    gloss(g, -44, -50, 14, 6, -.8);
  },
  amulet(g, P) {
    g.beginPath(); g.moveTo(-60, -100); g.quadraticCurveTo(-70, -10, 0, 6); g.quadraticCurveTo(70, -10, 60, -100); g.lineWidth = 6; g.setLineDash([2, 12]); g.lineWidth = 9; g.stroke(); g.setLineDash([]);   // the chain
    shape(g, P, () => { g.arc(0, 52, 52, 0, 6.29); });
    shape(g, P, () => { g.arc(0, 52, 34, 0, 6.29); }, P.shade, 5);
    shape(g, P, () => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 11 : 26; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, 52 + Math.sin(a) * r); } g.closePath(); }, P.fill, 4);   // a star
    shape(g, P, () => { g.roundRect(-10, -6, 20, 16, 5); }, P.shade, 5);
    gloss(g, -30, 30, 9, 4, -.8);
  },
  axe(g, P) {
    g.rotate(.55);
    shape(g, P, () => { g.roundRect(-8, -80, 16, 196, 7); }, P.shade);                                                                       // handle
    for (const y of [70, 84, 98]) line(g, [[-8, y], [8, y + 6]], 3);
    shape(g, P, () => { g.moveTo(6, -84); g.quadraticCurveTo(40, -86, 56, -110); g.quadraticCurveTo(84, -50, 56, 4); g.quadraticCurveTo(40, -24, 6, -24); g.closePath(); });   // blade
    shape(g, P, () => { g.moveTo(-6, -76); g.quadraticCurveTo(-30, -70, -40, -84); g.quadraticCurveTo(-48, -54, -40, -26); g.quadraticCurveTo(-30, -36, -6, -32); g.closePath(); }, P.fill, 6);   // back spike
    shape(g, P, () => { g.roundRect(-12, -92, 24, 74, 6); }, P.deep, 6);
    g.beginPath(); g.moveTo(54, -96); g.quadraticCurveTo(74, -50, 54, -8); g.strokeStyle = P.shade; g.lineWidth = 5; g.stroke(); g.strokeStyle = P.line;   // the edge
    gloss(g, 30, -70, 10, 5, -.4);
  },
};
