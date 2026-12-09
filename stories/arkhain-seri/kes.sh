#!/bin/sh
# Cut every pose used by the series out of the reference sheets (referans/arkhain). Run from the repo root:
#   sh stories/arkhain-seri/kes.sh
# Boxes are in sheet pixels (1728 x 2304 sheets). Output: stories/arkhain-seri/kadro/<character>/<pose>.png
R=referans/arkhain; O=stories/arkhain-seri/kadro/arkhain; K="python3 tools/kes.py"
$K $R/0_insan.jpg       180 215  540 1100 $O/insan_on.png
$K $R/0_insan.jpg       700 215 1030 1100 $O/insan_yan.png
$K $R/1_ilk_kabuk.jpg   150 400  570 1075 $O/s1_on.png
$K $R/1_ilk_kabuk.jpg   670 400 1060 1075 $O/s1_yan.png
