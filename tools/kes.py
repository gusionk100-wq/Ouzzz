# kes.py - cut one drawing out of a character sheet (parchment background -> transparent PNG).
#   python tools/kes.py sheet.jpg x0 y0 x1 y1 out.png [--pocket=x,y ...] [--erase=x0,y0,x1,y1 ...] [--keep=mask.png]   (x,y in box pixels: a closed gap to clear too)
# Box in sheet pixels. Background = parchment-coloured regions that touch the box edge. The ink outline stops the fill,
# so faces and hands (the same cream as the paper) stay. A closed gap (arm against body) is cleared only with --pocket.
# The pencil hatching under the feet (a drawn ground shadow) is removed: we cast real shadows.
import sys
import numpy as np, cv2

src, x0, y0, x1, y1, out = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6]
pockets = [tuple(map(int, a.split('=')[1].split(','))) for a in sys.argv[7:] if a.startswith('--pocket=')]
im = cv2.imread(src, cv2.IMREAD_COLOR)[y0:y1, x0:x1].copy()
# --erase=x0,y0,x1,y1 (sheet pixels): paint a neighbouring figure that sits inside the box with paper first
for a in sys.argv[7:]:
    if a.startswith('--erase='):
        ex0, ey0, ex1, ey1 = map(int, a.split('=')[1].split(','))
        im[max(0, ey0 - y0):max(0, ey1 - y0), max(0, ex0 - x0):max(0, ex1 - x0)] = (200, 225, 238)
# --keep=mask.png (box-sized): where the mask is black, paint paper (oto_kes: another drawing reaching into the box)
for a in sys.argv[7:]:
    if a.startswith('--keep='):
        im[cv2.imread(a.split('=', 1)[1], cv2.IMREAD_GRAYSCALE) < 128] = (200, 225, 238)
b, g, r = [im[..., i].astype(int) for i in range(3)]
lum = (r * 3 + g * 6 + b) / 10
paper = (lum > 150) & (r - b > 8) & (r - g < 34) & (r - g > 2)           # beige and the pale halo round a figure; not red flame
ink = lum < 105
# 1) parchment connected to the border, with the ink as a wall
free = (paper & ~cv2.dilate(ink.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)).astype(np.uint8)
n, lab = cv2.connectedComponents(free, connectivity=4)
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(edge))
# 2) the gap between the legs, closed off by the ground hatching: big paper pockets that reach the bottom of the box
H = lab.shape[0]
for k in range(1, n):
    if k in edge: continue
    yy = np.nonzero((lab == k).any(1))[0]
    if yy.max() > H * .88 and yy.min() > H * .45 and (lab == k).sum() > 1500: bg |= lab == k
# 2b) closed gaps that are the sheet's own parchment (between an arm and the body): same beige as the open paper round
# the figure and flat. A face or a white robe is whiter (r-b near 0) or shaded, so it stays. --keep-gaps turns this off.
if '--keep-gaps' not in sys.argv and bg.sum() > 500:
    ref = np.array([np.median(c[bg]) for c in (r, g, b)])
    for k in range(1, n):
        if k in edge: continue
        m = lab == k
        if m.sum() < 120 or bg[m].any(): continue
        mc = np.array([r[m].mean(), g[m].mean(), b[m].mean()])
        if not (np.abs(mc - ref).max() < 12 and (mc[0] - mc[2]) > (ref[0] - ref[2]) - 6 and lum[m].std() < 14): continue
        f = np.pad(m, 1).astype(np.uint8); cv2.floodFill(f, None, (0, 0), 2)
        if ((f[1:-1, 1:-1] == 0).sum()) > m.sum() * .01: continue          # something drawn inside (eyes, a mouth): a face
        bg |= m
# --pockets: every closed paper gap goes (armour sheets: no skin there), but not a white-hot glow core inside red
if '--pockets' in sys.argv:
    for k in range(1, n):
        if k in edge: continue
        m = lab == k
        if m.sum() < 250: continue
        ring = cv2.dilate(m.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool) & ~m
        if (r[ring] - g[ring]).mean() > 38: continue
        bg |= m
# and closed gaps named on the command line
for (px, py) in pockets:
    if lab[py, px]: bg |= lab == lab[py, px]
# 3) the parchment fringe around the ink (anti-aliasing): pale pixels next to background
bg = cv2.dilate(bg.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & (paper | (lum > 140) & ~ink) | bg
alpha = np.where(bg, 0, 255).astype(np.uint8)
# keep only the biggest solid piece (and anything touching it): drops stray specks and the sheet's captions
n2, lab2, st, _ = cv2.connectedComponentsWithStats((alpha > 0).astype(np.uint8), connectivity=8)
if n2 > 1:
    keep = np.zeros_like(alpha, bool)
    big = st[1:, cv2.CC_STAT_AREA].max()
    for k in range(1, n2):
        w, h = st[k, cv2.CC_STAT_WIDTH], st[k, cv2.CC_STAT_HEIGHT]
        if min(w, h) < 14 and max(w, h) > 8 * min(w, h): continue           # a ruled line of the sheet's frame
        if st[k, cv2.CC_STAT_AREA] > big * .02: keep |= lab2 == k
    alpha[~keep] = 0
ground = '--no-ground' not in sys.argv
# 4) ground hatching (full figures only): in the bottom eighth of the figure keep only solid parts (boots), not thin pencil strokes
ys = np.nonzero(alpha.max(1))[0]; gy = int(ys.max() - (ys.max() - ys.min()) * .12) if ground else alpha.shape[0]
pale = ((lum > 135) & (r - g < 40)).astype(np.uint8)                         # paper and pale halo, not a red flame
pale[:gy] = 0
pn, plab, pst, _ = cv2.connectedComponentsWithStats(pale, connectivity=4)
small = np.isin(plab, [k for k in range(1, pn) if pst[k, cv2.CC_STAT_AREA] < 700])  # slivers between strokes; a white robe stays
zone = alpha[gy:].copy(); zone[small[gy:]] = 0
alpha[gy:] = zone
solid = cv2.morphologyEx(alpha, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
alpha[gy:] = np.minimum(alpha[gy:], cv2.dilate(solid, np.ones((3, 3), np.uint8))[gy:])
alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
ys, xs = np.nonzero(alpha > 8)
pad = 6
ya, yb, xa, xb = max(0, ys.min() - pad), ys.max() + pad, max(0, xs.min() - pad), xs.max() + pad
rgba = np.dstack([im, alpha])[ya:yb, xa:xb]
cv2.imwrite(out, rgba)
print(out, rgba.shape[1], 'x', rgba.shape[0])
