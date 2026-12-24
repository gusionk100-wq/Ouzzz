# tani_en.py — which words of a known ENGLISH script were actually spoken (the speaker may have dropped or changed some), offline.
#   python tani_en.py <voice.wav> <script.txt> <out.json> [spoken.txt]
# pocketsphinx decodes the audio with a trigram LM built from the script itself (skipping a word costs a back-off, so the
# decoder follows the script unless the audio says otherwise), in ~15 s chunks cut at pauses. The recognised words are
# matched to the script by sequence alignment; script words with no match are printed as "dropped" (check them by ear).
import sys, json, re, subprocess, math, difflib, os, tempfile
import numpy as np
from collections import Counter
from pocketsphinx import Decoder

wav, script, out = sys.argv[1], sys.argv[2], sys.argv[3]
SR = 16000
y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', wav, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                                 capture_output=True, check=True).stdout, np.int16)
words = open(script, encoding='utf-8').read().split()
PRON = {'allfather': 'AO L F AA DH ER', 'fenrir': 'F EH N R IH R', 'freki': 'F R EH K IY', 'huginn': 'HH UW G IH N',
        'jotunheim': 'Y OW T AH N HH EY M', 'mimir': 'M IY M IH R', 'muninn': 'M UW N IH N',
        "odin's": 'OW D AH N Z', 'ragnarok': 'R AE G N AH R AA K', 'sleipnir': 'S L EY P N IH R', 'tyr': 'T IH R',
        '2001': 'T UW TH AW Z AH N D W AH N', 'misala': 'M IH S AA L AH', 'kamkwamba': 'K AA M K W AA M B AH', 'malawi': 'M AH L AA W IY'}
def key(w): return w.lower().strip('"\'.,:;!?…').replace('’', "'")
toks = [key(w) for w in words]

# ---- the script's own trigram LM (ARPA)
seq = ['<s>'] + toks + ['</s>']
u, b, t = Counter(seq), Counter(zip(seq, seq[1:])), Counter(zip(seq, seq[1:], seq[2:]))
V = len(u); N = sum(u.values())
BO = -1.2                                     # log10 back-off: each skipped / off-script word costs this much
lines = ['\\data\\', f'ngram 1={len(u)}', f'ngram 2={len(b)}', f'ngram 3={len(t)}', '', '\\1-grams:']
for w, c in u.items(): lines.append(f'{math.log10(c / N):.4f} {w} {BO:.4f}')
lines += ['', '\\2-grams:']
for (w1, w2), c in b.items(): lines.append(f'{math.log10(c / u[w1] * .9):.4f} {w1} {w2} {BO:.4f}')
lines += ['', '\\3-grams:']
for (w1, w2, w3), c in t.items(): lines.append(f'{math.log10(c / b[(w1, w2)] * .9):.4f} {w1} {w2} {w3}')
lines += ['', '\\end\\', '']
lm = os.path.join(tempfile.mkdtemp(), 'script.arpa'); open(lm, 'w').write('\n'.join(lines))

d = Decoder(samprate=SR, lm=lm, loglevel='FATAL')
for w, p in PRON.items():
    try: d.add_word(w, p, True)
    except RuntimeError: pass                 # already in the dictionary

hop = SR // 100
fr = 20 * np.log10(np.sqrt(np.mean((y[:len(y) // hop * hop].astype(np.float32) / 32768).reshape(-1, hop) ** 2, 1) + 1e-12))
loud = fr > np.percentile(fr, 95) - 35
cuts, i = [0], 0
while i < len(loud):
    if not loud[i]:
        j = i
        while j < len(loud) and not loud[j]: j += 1
        if j - i >= 30 and (i + j) / 2 * hop - cuts[-1] > 12 * SR: cuts.append(int((i + j) / 2 * hop))
        i = j
    else: i += 1
cuts.append(len(y))

heard = []
for a, bb in zip(cuts, cuts[1:]):
    d.start_utt(); d.process_raw(y[a:bb].tobytes(), full_utt=True); d.end_utt()
    for s in d.seg():
        w = re.sub(r'\(\d+\)$', '', s.word)
        if w in ('<s>', '</s>', '<sil>', '[NOISE]', 'NULL') or not w: continue
        heard.append((w, s.start_frame / 100 + a / SR, (s.end_frame + 1) / 100 + a / SR))
    print(f'{a / SR:7.2f}-{bb / SR:7.2f}  {len(heard)} words so far', flush=True)

sm = difflib.SequenceMatcher(None, toks, [h[0] for h in heard], autojunk=False)
res = {}
for op, i1, i2, j1, j2 in sm.get_opcodes():
    if op == 'equal':
        for k in range(i2 - i1): res[i1 + k] = heard[j1 + k]
    else:
        print(f'  {op:8s} script[{i1}:{i2}] "{" ".join(words[i1:i2])}"  heard "{" ".join(h[0] for h in heard[j1:j2])}"'
              f'  @{heard[j1][1] if j1 < len(heard) else 0:.1f}s   ctx: {" ".join(words[max(0, i1 - 3):i1])}')
# script words the recogniser missed get times between their neighbours
outw = []
for i in range(len(words)):
    if i in res: outw.append({'word': words[i], 'start': round(res[i][1], 3), 'end': round(res[i][2], 3)}); continue
    j = i
    while j < len(words) and j not in res: j += 1
    t0 = outw[-1]['end'] if outw else 0
    t1 = res[j][1] if j < len(words) else len(y) / SR
    outw.append({'word': words[i], 'start': round(t0, 3), 'end': round(min(t1, t0 + max(.08, (t1 - t0) / (j - i + 1))), 3)})
json.dump({'words': outw, 'heard': heard, 'duration': round(len(y) / SR, 3)}, open(out, 'w'), indent=0)
