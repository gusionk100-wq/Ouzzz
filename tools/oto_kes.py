# oto_kes.py - find every drawing on a sheet by itself and cut each one out with kes.py (for sheets whose layout is not
# the 3 views / 5 heads / 5 poses grid of sayfa_kes.py: group pages, creature pages).
#   python tools/oto_kes.py <sheet> <out_dir> [--min=0.045] [--pockets]
# Writes <out_dir>/NN.png in reading order (rows top to bottom, then left to right) and <out_dir>/_harita.jpg, the sheet
# with every box and its number, so the parts can be named afterwards (see stories/arkhain-seri/adlar.txt).
# Text is left out: a caption is black strokes on paper, a drawing has fill (mid tones or colour) over much of its box.
import sys, os, subprocess
import numpy as np, cv2

sheet, out = sys.argv[1], sys.argv[2]
mn = float(next((a.split('=')[1] for a in sys.argv[3:] if a.startswith('--min=')), .045))
im = cv2.imread(sheet); H, W = im.shape[:2]
b, g, r = [im[..., i].astype(int) for i in range(3)]
lum = (r * 3 + g * 6 + b) / 10; chroma = im.max(2).astype(int) - im.min(2).astype(int)
paperish = (lum > 165) & (chroma < 75)
fig = (~paperish).astype(np.uint8)
mid = ((lum > 55) & (lum < 200)) | (chroma > 70)
k = max(3, int(W / 420))
blob = cv2.dilate(fig, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
n, lab, st, _ = cv2.connectedComponentsWithStats(blob, connectivity=8)
boxes = []
for i in range(1, n):
    x, y, w, h, a = st[i]
    if h < H * mn or w < W * .03: continue
    if x < W * .02 and w < W * .02: continue                              # the page frame
    if w > W * .9 or h > H * .9: continue
    c = (lab[y:y+h, x:x+w] == i).astype(np.uint8)
    m = c.astype(bool) & fig[y:y+h, x:x+w].astype(bool)
    filled = c.copy(); ff = np.pad(1 - c, 1, constant_values=1).astype(np.uint8)        # fill what the outline encloses
    cv2.floodFill(ff, None, (0, 0), 2); filled = (ff[1:-1, 1:-1] != 2)
    colour = (m & mid[y:y+h, x:x+w]).sum() / (w * h) > .12                    # fill in mid tones or colour
    solid = filled.sum() / (w * h) > .45 and h > H * .03 and w / h < 1.6      # a closed outline: a pale face, a black shadow
    if not (colour or solid): continue                                        # a caption: thin black strokes only
    boxes.append([x, y, w, h, i])
# reading order: group into rows by vertical centre
boxes.sort(key=lambda q: q[1] + q[3] / 2)
rows, cur = [], []
for q in boxes:
    if cur and (q[1] + q[3] / 2) - (cur[-1][1] + cur[-1][3] / 2) > H * .06: rows.append(cur); cur = []
    cur.append(q)
if cur: rows.append(cur)
order = [q for row in rows for q in sorted(row, key=lambda q: q[0])]
os.makedirs(out, exist_ok=True)
here = os.path.dirname(os.path.abspath(__file__)); vis = im.copy(); pad = int(W / 120)
extra = [a for a in sys.argv[3:] if a == '--pockets']                         # creature sheets: no paper-coloured skin
for j, (x, y, w, h, i) in enumerate(order, 1):
    x0, y0, x1, y1 = max(0, x - pad), max(0, y - pad), min(W, x + w + pad), min(H, y + h + pad)
    keep = os.path.join(out, f'_keep{j:02d}.png')                             # a neighbour reaching into the box goes
    l = lab[y0:y1, x0:x1]; edge = set(np.unique(np.concatenate([l[0], l[-1], l[:, 0], l[:, -1]]))) - {0, i}
    cv2.imwrite(keep, (~np.isin(l, list(edge)) * 255).astype(np.uint8))      # only what enters from outside (not eyes)
    subprocess.run([sys.executable, os.path.join(here, 'kes.py'), sheet, str(x0), str(y0), str(x1), str(y1), os.path.join(out, f'{j:02d}.png'), '--keep=' + keep, *extra], check=True, stdout=subprocess.DEVNULL)
    os.remove(keep)
    cv2.rectangle(vis, (x0, y0), (x1, y1), (40, 40, 220), 3)
    cv2.putText(vis, str(j), (x0 + 6, y0 + int(H / 40)), cv2.FONT_HERSHEY_SIMPLEX, H / 1100, (40, 40, 220), 3)
cv2.imwrite(os.path.join(out, '_harita.jpg'), cv2.resize(vis, (W * 900 // H, 900)))
print(sheet, len(order), 'parca')
