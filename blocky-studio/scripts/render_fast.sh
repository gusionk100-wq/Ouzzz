#!/usr/bin/env bash
# Render a project without a GPU: no supersampling, at most 3 motion-blur samples, two halves in parallel, then join and add sound.
# usage: scripts/render_fast.sh <project> [mixed.wav]     (run build-video.ts first; writes out/<project>.mp4)
set -euo pipefail
cd "$(dirname "$0")/.."
P=$1; AUDIO=${2:-}
BR=$(find /opt/pw-browsers/chromium_headless_shell-*/ -name chrome-headless-shell -type f 2>/dev/null | head -1 || true)
mkdir -p out
N=$(python3 - "$P" <<'PY'
import json,sys
p=f"projects/{sys.argv[1]}/"; f=json.load(open(p+"final.json")); f["scale"]=1; f["maxSamples"]=3; f.pop("audio",None)
json.dump(f,open(p+"fast.json","w")); print(sum(s["frames"] for s in f["shots"]["shots"]))
PY
)
H=$((N/2))
part(){ npx remotion render src/index.ts Final "out/$P.$1.mp4" --props="projects/$P/fast.json" --frames="$2" --gl=angle --crf=16 --concurrency=1 --timeout=180000 --muted ${BR:+--browser-executable="$BR"} > "out/$P.$1.log" 2>&1; }
part 1 "0-$((H-1))" & A=$!
part 2 "$H-$((N-1))" & B=$!
wait $A; wait $B
FF=$(.venv/bin/python -c 'import imageio_ffmpeg as i; print(i.get_ffmpeg_exe())')
printf "file '%s'\nfile '%s'\n" "$P.1.mp4" "$P.2.mp4" > "out/$P.txt"
if [ -n "$AUDIO" ]; then
  "$FF" -y -v error -f concat -i "out/$P.txt" -i "$AUDIO" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart "out/$P.mp4"
else
  "$FF" -y -v error -f concat -i "out/$P.txt" -c copy -movflags +faststart "out/$P.mp4"
fi
echo "out/$P.mp4: $N frames"
