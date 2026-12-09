# sayfa_kes.py - cut a whole character sheet into its parts with tools/kes.py.
#   python tools/sayfa_kes.py <sheet.jpg> <layout> <out_dir> <names: 3 views, 5 heads, 5 poses, comma separated>
# The user's sheets share one layout: three views (front, side, back) on top, five expression heads in the middle, five
# poses at the bottom, each with a caption UNDER it (or above, for the views of the armour sheets). Bands and column
# borders below are in sheet pixels of a 1728 x 2304 sheet (they scale with the sheet), chosen to leave the captions out.
import sys, subprocess, os
from PIL import Image

LAYOUTS = {
    # name: [(y0, y1, [x borders]) for views, heads, poses]   (in 1500 x 2000 units, scaled to the sheet below)
    'insan': [(185, 925, [0, 540, 965, 1500]), (1055, 1305, [0, 335, 610, 890, 1165, 1500]), (1480, 1860, [0, 330, 610, 890, 1165, 1500])],
    'zirh':  [(350, 940, [0, 540, 965, 1500]), (1045, 1270, [0, 335, 610, 890, 1165, 1500]), (1470, 1840, [0, 330, 610, 890, 1165, 1500])],
    'kanat': [(265, 920, [0, 555, 980, 1500]), (1045, 1305, [0, 335, 610, 890, 1165, 1500]), (1420, 1865, [0, 355, 625, 900, 1160, 1500])],
}
sheet, layout, out, names = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(',')
W, H = Image.open(sheet).size; kx, ky = W / 1500, H / 2000
os.makedirs(out, exist_ok=True)
boxes = []
for y0, y1, xs in LAYOUTS[layout]:
    for a, b in zip(xs, xs[1:]): boxes.append((int(a * kx), int(y0 * ky), int(b * kx), int(y1 * ky)))
assert len(boxes) == len(names) == 13, (len(boxes), len(names))
here = os.path.dirname(os.path.abspath(__file__))
for i, ((x0, y0, x1, y1), n) in enumerate(zip(boxes, names)):
    extra = (['--no-ground'] if 3 <= i < 8 else []) + ([] if layout == 'insan' else ['--pockets'])   # heads stand on no ground; armour has no skin
    subprocess.run([sys.executable, os.path.join(here, 'kes.py'), sheet, str(x0), str(y0), str(x1), str(y1), os.path.join(out, n + '.png'), *extra], check=True)
