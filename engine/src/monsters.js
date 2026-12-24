// monsters.js: flat monster cards for the drop series, drawn on a 2D canvas in the egg-head style.
// goblin(g, o): drawn with its feet at (0, 0), about 560 px tall, facing LEFT (flip with g.scale(-1, 1)).
//   o: { pose: 'idle' | 'attack' | 'laugh' | 'hurt', t (s, for idle motion), look (-1..1), color, cloth }
// nameplate(g, x, y, s, { level, name, hp (0..1), color }): the floating level tag + HP bar above a head.
const INK = '#1a1410';
export function goblin(g, o = {}) {
  const t = o.t || 0, pose = o.pose || 'idle', skin = o.color || '#7aa04a', dark = '#55782e', cloth = o.cloth || '#7a5a3a';
  const hurt = pose === 'hurt', laugh = pose === 'laugh', atk = pose === 'attack';
  const bob = Math.sin(t * 5) * 6 + (laugh ? Math.abs(Math.sin(t * 18)) * -10 : 0);
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 9;
  const S = hurt ? '#ffffff' : skin, Dk = hurt ? '#e8e8e8' : dark;
  // legs: short, bent
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 34, -110); g.quadraticCurveTo(s * 50, -60, s * 38, -14); g.lineWidth = 22; g.stroke(); g.lineWidth = 9;
    g.fillStyle = Dk; g.beginPath(); g.ellipse(s * 38 - 18, -10, 34, 14, 0, 0, 6.29); g.fill(); g.stroke(); }
  g.translate(0, bob + 55);
  // back arm
  g.beginPath(); g.moveTo(40, -300); g.quadraticCurveTo(80, -230, 66, -180); g.lineWidth = 20; g.stroke(); g.lineWidth = 9;
  // body: a hunched pear with a ragged tunic
  g.fillStyle = S; g.beginPath(); g.moveTo(-70, -170); g.bezierCurveTo(-90, -280, -40, -340, 10, -340); g.bezierCurveTo(70, -340, 96, -270, 76, -170); g.quadraticCurveTo(0, -140, -70, -170); g.fill(); g.stroke();
  g.fillStyle = hurt ? '#f0f0f0' : cloth; g.beginPath(); g.moveTo(-76, -230); g.quadraticCurveTo(0, -250, 84, -228); g.lineTo(80, -170);
  for (let i = 0; i <= 6; i++) g.lineTo(80 - i * 26, -160 + (i % 2) * 22); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-74, -224); g.lineTo(84, -222); g.lineWidth = 6; g.stroke(); g.lineWidth = 9;
  // head: big, round, leaning forward (left)
  g.save(); g.translate(-30, -400); g.rotate(-.08 + (laugh ? Math.sin(t * 18) * .05 : 0));
  for (const s of [1, -1]) {                                                    // ears: long and pointed
    g.fillStyle = S; g.beginPath(); g.moveTo(s * 70, -30); g.quadraticCurveTo(s * 170, -70, s * 196, -96 + (s > 0 ? 0 : 6)); g.quadraticCurveTo(s * 150, -6, s * 76, 20); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = hurt ? '#fff' : '#d88a8a'; g.beginPath(); g.moveTo(s * 86, -18); g.quadraticCurveTo(s * 150, -50, s * 170, -74); g.quadraticCurveTo(s * 130, -14, s * 86, 8); g.closePath(); g.fill(); }
  g.fillStyle = S; g.beginPath(); g.ellipse(0, 0, 96, 88, 0, 0, 6.29); g.fill(); g.stroke();
  g.fillStyle = Dk; g.beginPath(); g.ellipse(18, -40, 40, 18, -.3, 0, 6.29); g.globalAlpha = .35; g.fill(); g.globalAlpha = 1;   // a bump on the head
  // eyes: yellow with slit pupils, angry brows
  const lk = (o.look ?? -1) * 8;
  for (const [x, r] of [[-52, 24], [6, 26]]) { g.fillStyle = hurt ? '#fff' : '#ffd23a'; g.beginPath(); g.ellipse(x, -6, r, r * .9, 0, 0, 6.29); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.ellipse(x + lk, -4, 6, r * .62, 0, 0, 6.29); g.fill(); }
  g.lineWidth = 11; g.beginPath(); g.moveTo(-82, -40); g.lineTo(-30, -26); g.moveTo(-14, -30); g.lineTo(36, -44); g.stroke(); g.lineWidth = 9;
  // nose: a hooked goblin nose pointing left
  g.fillStyle = S; g.beginPath(); g.moveTo(-28, 18); g.quadraticCurveTo(-104, 18, -98, 42); g.quadraticCurveTo(-68, 46, -36, 38); g.closePath(); g.fill(); g.stroke();
  // mouth: a wide grin with teeth (open when laughing / attacking)
  const open = laugh ? 22 + Math.abs(Math.sin(t * 18)) * 12 : atk ? 24 : 6;
  g.fillStyle = '#3a0c10'; g.beginPath(); g.moveTo(-70, 56); g.quadraticCurveTo(-6, 62 + open, 54, 44); g.quadraticCurveTo(-6, 54, -70, 56); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#f4f0d8'; for (let i = 0; i < 5; i++) { const x = -60 + i * 22; g.beginPath(); g.moveTo(x, 56); g.lineTo(x + 8, 56 + 12 + (i % 2) * 6); g.lineTo(x + 16, 55); g.fill(); }
  g.restore();
  // front arm with the knife
  const aa = atk ? -1.9 : laugh ? -.6 : -.3 + Math.sin(t * 3) * .06;
  g.save(); g.translate(-40, -290); g.rotate(aa);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 110); g.lineWidth = 20; g.stroke(); g.lineWidth = 9;
  g.fillStyle = S; g.beginPath(); g.arc(0, 118, 20, 0, 6.29); g.fill(); g.stroke();
  g.save(); g.translate(0, 118); g.rotate(-1.3);                                  // the knife, blade forward
  g.fillStyle = '#6a4a2e'; g.beginPath(); g.roundRect(-8, -18, 16, 36, 4); g.fill(); g.stroke();
  g.fillStyle = '#d8dce4'; g.beginPath(); g.moveTo(-10, -18); g.lineTo(-4, -110); g.quadraticCurveTo(14, -80, 12, -18); g.closePath(); g.fill(); g.stroke();
  g.restore(); g.restore();
  g.restore();
}
export function nameplate(g, x, y, s, o = {}) {
  const lvl = o.level ?? 1, name = o.name || '', hp = o.hp ?? 1, col = o.color || '#e84a3a';
  g.save(); g.translate(x, y); g.scale(s, s);
  g.font = '900 34px "Arial Black", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const label = name ? `Lv.${lvl}  ${name}` : `Lv.${lvl}`, w = g.measureText(label).width + 40;
  g.fillStyle = 'rgba(18,14,24,.82)'; g.beginPath(); g.roundRect(-w / 2, -66, w, 46, 14); g.fill();
  g.fillStyle = col; g.fillText(label, 0, -42);
  g.fillStyle = 'rgba(18,14,24,.85)'; g.beginPath(); g.roundRect(-80, -12, 160, 22, 8); g.fill();
  g.fillStyle = hp > .5 ? '#5ad84a' : hp > .25 ? '#f0c03a' : '#e8402a'; g.beginPath(); g.roundRect(-76, -8, 152 * Math.max(0, hp), 14, 6); g.fill();
  g.restore();
}
