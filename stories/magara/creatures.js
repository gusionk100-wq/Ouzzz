// magara/creatures.js — the mammoth (a drawn card, side view facing +x) and the phone (a 3D slab with a drawn screen).
// Same paint rules as the Toons: flat fills with soft top light, plum outline.
import * as THREE from 'three';
import { card, HDR, cv } from '/stories/misir/lib.js';
import { D } from '/engine/src/vista.js';

const PLUM = '#2a1a2c';
function fillShape(g, path, top, bot, y0, y1, lw = 12) {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, D(top)); gr.addColorStop(1, D(bot));
  g.fillStyle = gr; path(); g.fill(); g.strokeStyle = PLUM; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; path(); g.stroke();
}

// ------------------------------------------------------------------ THE MAMMOTH
// w metres wide; paint(key, phase) — phase 0..1 is the walk cycle. Canvas 1600 x 1200, the feet at y 1150.
export function mammoth(w = 5) {
  const m = card(w, w * .75, 1600, (g, W, H, ph = 0) => {
    const s = W / 1600; g.save(); g.scale(s, s);
    const fur = '#8a5a3a', furD = '#4e2e22', furL = '#b07a4a', lw = 13, a = ph * 6.283;
    const leg = (hx, hy, off, far) => {                   // a thick column swinging about the hip
      const sw = Math.sin(a + off) * .2, lift = Math.max(0, Math.sin(a + off + 1.57)) * 26;
      g.save(); g.translate(hx, hy); g.rotate(sw);
      const p = () => { g.beginPath(); g.moveTo(-62, 0); g.lineTo(-58, 400 - lift); g.quadraticCurveTo(0, 424 - lift, 58, 400 - lift); g.lineTo(62, 0); g.closePath(); };
      fillShape(g, p, far ? furD : fur, far ? '#2e1a16' : furD, 0, 420, lw);
      g.fillStyle = D(far ? '#4a3a34' : '#7a6a5a'); g.beginPath(); g.ellipse(0, 396 - lift, 58, 18, 0, 0, 6.29); g.fill(); g.stroke();
      g.restore();
    };
    // far legs, then the body
    leg(520, 720, Math.PI, true); leg(1060, 720, 0, true);
    const body = () => { g.beginPath(); g.moveTo(330, 760); g.bezierCurveTo(250, 520, 420, 300, 700, 300); g.bezierCurveTo(900, 290, 1080, 250, 1180, 360);
      g.bezierCurveTo(1260, 460, 1240, 700, 1180, 790);
      for (let x = 1180; x > 330; x -= 40) g.lineTo(x - 20, 820 + (x % 80 ? 26 : 6)); g.closePath(); };
    fillShape(g, body, furL, furD, 280, 840, lw);
    g.strokeStyle = D(furD); g.lineWidth = 6; g.globalAlpha = .55;            // shaggy strokes
    for (let k = 0; k < 46; k++) { const x = 380 + (k * 97) % 800, y = 360 + (k * 53) % 400; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 10, y + 40, x + 4, y + 70); g.stroke(); }
    g.globalAlpha = 1;
    leg(430, 730, 0, false); leg(980, 740, Math.PI, false);
    // the head: a high dome, the small ear, the trunk, the tusks
    const head = () => { g.beginPath(); g.moveTo(1120, 330); g.bezierCurveTo(1140, 170, 1330, 130, 1400, 260); g.bezierCurveTo(1440, 340, 1430, 470, 1390, 540);
      g.lineTo(1250, 620); g.bezierCurveTo(1180, 560, 1150, 460, 1120, 330); g.closePath(); };
    fillShape(g, head, furL, fur, 150, 620, lw);
    const tr = Math.sin(a) * 20;
    const trunk = () => { g.beginPath(); g.moveTo(1360, 520); g.bezierCurveTo(1430, 640, 1440, 820, 1400 + tr, 980); g.quadraticCurveTo(1380 + tr, 1030, 1340 + tr, 1000);
      g.lineTo(1356 + tr, 990); g.bezierCurveTo(1380, 840, 1360, 680, 1290, 590); g.closePath(); };
    fillShape(g, trunk, fur, furD, 520, 1000, lw);
    g.strokeStyle = D(furD); g.lineWidth = 5; for (let y = 640; y < 960; y += 44) { g.beginPath(); g.moveTo(1336 + (y - 600) * .12, y); g.lineTo(1392 + (y - 600) * .1, y + 6); g.stroke(); }
    for (const [dx, sc, col] of [[-30, .9, '#d8ccb0'], [0, 1, '#f4ecd8']]) {      // two tusks, the far one darker
      const tusk = () => { g.beginPath(); g.moveTo(1300 + dx, 600); g.bezierCurveTo(1380 + dx, 760 * sc + 40, 1560 + dx, 760 * sc, 1560 + dx, 560 * sc + 60);
        g.bezierCurveTo(1530 + dx, 690 * sc, 1400 + dx, 720 * sc, 1330 + dx, 570); g.closePath(); };
      fillShape(g, tusk, col, '#c8b890', 560, 800, 10);
    }
    fillShape(g, () => { g.beginPath(); g.ellipse(1190, 380, 56, 76, -.3, 0, 6.29); }, fur, furD, 300, 460, 10);
    g.fillStyle = D(PLUM); g.beginPath(); g.arc(1330, 360, 15, 0, Math.PI); g.fill();
    g.strokeStyle = PLUM; g.lineWidth = 7; g.beginPath(); g.moveTo(1308, 356); g.lineTo(1352, 352); g.stroke();
    g.restore();
  });
  m.geometry.translate(0, w * .75 / 2, 0);          // origin at the feet
  return m;
}

// ------------------------------------------------------------------ THE PHONE
// a slab with an orange case; screen modes: 'off' | 'lock' (11:11) | 'nosig' | 'bat' (3 %) | 'light' | 'old' (lock screen, cracked)
function screen(g, W, H, mode = 'off', k = 0) {
  g.fillStyle = '#05050a'; g.fillRect(0, 0, W, H);
  if (mode === 'off') return;
  if (mode === 'light') { const gr = g.createRadialGradient(W / 2, H * .45, 0, W / 2, H * .45, H * .6); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#cfe6ff'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#2a3a5a'; g.beginPath(); g.roundRect(W * .38, H * .36, W * .24, H * .3, 14); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(W / 2, H * .45, W * .06, 0, 6.29); g.fill(); return; }
  // wallpaper: a dusk gradient with hills
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3a2a8a'); gr.addColorStop(.55, '#e0608a'); gr.addColorStop(1, '#ffb05a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = '#5a2a6a'; g.beginPath(); g.moveTo(0, H * .82); g.quadraticCurveTo(W * .3, H * .7, W * .6, H * .8); g.quadraticCurveTo(W * .8, H * .74, W, H * .78); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  // status bar: bars (crossed out), battery
  const sb = H * .035; g.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i++) { g.globalAlpha = .35; g.fillRect(W * .08 + i * W * .045, sb + H * .02 - i * H * .005, W * .03, H * .008 + i * H * .005); } g.globalAlpha = 1;
  g.strokeStyle = '#ff4a4a'; g.lineWidth = W * .015; g.beginPath(); g.moveTo(W * .07, sb + H * .028); g.lineTo(W * .25, sb + H * .002); g.stroke();
  g.strokeStyle = '#ffffff'; g.lineWidth = W * .01; g.strokeRect(W * .74, sb, W * .16, H * .026); g.fillStyle = '#ff3a3a'; g.fillRect(W * .755, sb + H * .005, W * .012, H * .016);
  if (mode === 'photo') {                                 // magara2: the old phone's lock photo: you, laughing, at school
    g.fillStyle = '#c8d8e8'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#4a7ac8' : '#5a8ad8'; g.fillRect(i * W * .26 - W * .05, H * .18, W * .24, H * .62); g.fillStyle = '#2a4a8a'; for (let k = 0; k < 4; k++) g.fillRect(i * W * .26 + W * .02, H * .22 + k * H * .025, W * .1, H * .006); }
    g.fillStyle = '#b8a890'; g.fillRect(0, H * .8, W, H * .2);
    const cx = W * .5, cy = H * .52, r = W * .28;
    g.fillStyle = '#3a7ae0'; g.beginPath(); g.ellipse(cx, cy + r * 1.75, r * 1.05, r * .75, 0, Math.PI, 0); g.fill(); g.fillRect(cx - r * 1.05, cy + r * 1.75, r * 2.1, H);
    g.fillStyle = '#fbf6ee'; g.beginPath(); g.ellipse(cx, cy, r * .86, r, 0, 0, 6.29); g.fill(); g.strokeStyle = '#2a1a2c'; g.lineWidth = W * .012; g.stroke();
    g.fillStyle = '#4a2e22'; g.beginPath(); g.ellipse(cx, cy - r * .62, r * .92, r * .52, 0, Math.PI, 0); g.fill();
    g.strokeStyle = '#2a1a2c'; g.lineWidth = W * .022; g.lineCap = 'round'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(cx + sx * r * .3, cy + r * .08, r * .13, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    g.fillStyle = '#8a2a3a'; g.beginPath(); g.moveTo(cx - r * .32, cy + r * .35); g.quadraticCurveTo(cx, cy + r * .95, cx + r * .32, cy + r * .35); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, W, H);
  }
  if (mode === 'lock' || mode === 'old' || mode === 'photo') {
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${W * .3}px Inter, Arial, sans-serif`; g.fillText('11:11', W / 2, H * .24);
    g.font = `600 ${W * .07}px Inter, Arial, sans-serif`; g.fillText('No Service', W / 2, H * .34);
  }
  if (mode === 'nosig') {
    g.fillStyle = 'rgba(10,10,30,.55)'; g.fillRect(0, H * .3, W, H * .3);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${W * .15}px Inter, Arial, sans-serif`; g.fillText('NO', W / 2, H * .4); g.fillText('SIGNAL', W / 2, H * .5);
  }
  if (mode === 'bat' || mode === 'bat2' || mode === 'bat1') {
    g.fillStyle = 'rgba(10,10,30,.6)'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#ffffff'; g.lineWidth = W * .035; g.beginPath(); g.roundRect(W * .2, H * .36, W * .54, H * .16, 16); g.stroke(); g.fillStyle = '#ffffff'; g.fillRect(W * .75, H * .41, W * .05, H * .06);
    g.fillStyle = k > .5 ? '#ff2a2a' : '#c81a1a'; g.fillRect(W * .23, H * .38, W * .05, H * .12);
    g.fillStyle = '#ff4a4a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${W * .22}px Inter, Arial, sans-serif`; g.fillText(mode === 'bat' ? '3%' : mode[3] + '%', W / 2, H * .64);
  }
  if (mode === 'old' || mode === 'photo') {                                   // cracks from the lower left corner
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = W * .012; g.lineCap = 'round';
    for (const pts of [[[.1, .9], [.35, .7], [.5, .72], [.8, .5]], [[.35, .7], [.3, .45], [.42, .3], [.4, .1]], [[.5, .72], [.7, .85], [.95, .82]], [[.3, .45], [.08, .38]]]) {
      g.beginPath(); g.moveTo(pts[0][0] * W, pts[0][1] * H); for (const [x, y] of pts.slice(1)) g.lineTo(x * W, y * H); g.stroke(); }
  }
}
export function phone3D(caseColor = '#ff7a2a') {
  const grp = new THREE.Group();
  const caseM = new THREE.MeshBasicMaterial({ color: HDR(1, .45, .16) }); caseM.color.set(caseColor);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(.078, .158, .013), caseM); grp.add(slab);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(.084, .164, .009), new THREE.MeshBasicMaterial({ color: '#1a1020' })); edge.position.z = -.001; grp.add(edge);
  const [c, g] = cv(264, 540); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sm = new THREE.MeshBasicMaterial({ map: t, color: HDR(1.25, 1.25, 1.25) });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.068, .14), sm); scr.position.z = .0068; grp.add(scr);
  // the back: two camera lenses
  for (const dy of [.052, .03]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .004, 16), new THREE.MeshBasicMaterial({ color: '#202030' })); l.rotation.x = Math.PI / 2; l.position.set(-.022, dy, -.008); grp.add(l); }
  let key = null;
  grp.mode = (mode, k = 0, gain = 1.25) => { const kk = mode + Math.round(k * 2); if (kk !== key) { key = kk; screen(g, c.width, c.height, mode, k); t.needsUpdate = true; } sm.color.setRGB(gain, gain, gain); };
  grp.mode('off');
  grp.traverse(o => { if (o.isMesh) { o.layers.set(1); o.userData.noShadow = true; } });
  return grp;
}
