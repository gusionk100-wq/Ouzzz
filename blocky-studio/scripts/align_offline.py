"""Offline replacement for align.py (no model download): word timings from pocketsphinx via the repo's tools/hizala_en.py.
usage: python align_offline.py <narration.wav> <script.txt> <words.json>      same output format as align.py"""
import json, os, subprocess, sys, tempfile
import imageio_ffmpeg
wav, script, out = sys.argv[1:4]
tool = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools", "hizala_en.py")
with tempfile.TemporaryDirectory() as d:
    os.symlink(imageio_ffmpeg.get_ffmpeg_exe(), os.path.join(d, "ffmpeg"))  # hizala_en.py calls plain "ffmpeg"
    tmp = os.path.join(d, "w.json")
    subprocess.run([sys.executable, tool, wav, script, tmp], check=True, env={**os.environ, "PATH": d + os.pathsep + os.environ["PATH"]})
    r = json.load(open(tmp, encoding="utf-8"))
words = [{"w": w["word"], "t": w["start"], "end": w["end"]} for w in r["words"]]
json.dump({"speech_end": words[-1]["end"], "words": words}, open(out, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
