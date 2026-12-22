# hizala_en.py — offline word timings for an ENGLISH voice file whose script is known (no Whisper, no download).
#   python hizala_en.py <voice.wav> <script.txt> <out.json>
# pocketsphinx (its en-us model ships inside the pip wheel) force-aligns the script onto the audio,
# sentence by sentence (sentences are split at the long pauses), so one slip cannot drag the rest.
# Same output as kelime_saat.py: {"words":[{"word","start","end"}], "duration"} with the script's spelling.
import sys, json, re, subprocess
import numpy as np
from pocketsphinx import Decoder

wav, script, out = sys.argv[1], sys.argv[2], sys.argv[3]
SR = 16000
y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', wav, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                                 capture_output=True, check=True).stdout, np.int16)
dur = len(y) / SR
words = open(script, encoding='utf-8').read().split()

NUM = {'ninety-nine': 'ninety nine', 'uno': 'oo no', '14': 'fourteen', 'ninety-eight': 'ninety eight', 'forty-one': 'forty one', 'halcyon': 'hal see on', '3': 'three', 'cavemen': 'cave men', '500': 'five hundred', '9:43': 'nine forty three', 'am': 'a m', '47': 'forty seven', '48': 'forty eight', '2': 'two', '8th': 'eighth', '2:40': 'two forty', '8': 'eight', 'seven-story': 'seven story', 'thats': "that's", '8:14': 'eight fourteen', '9': 'nine', 'pm': 'p m', 'peephole': 'peep hole', '1': 'one', '1922': 'nineteen twenty two', '2012': 'twenty twelve', 'embalmers': 'embalm ers', 'god-king': 'god king', 'half-sister': 'half sister', 'kadesh': 'cadet', "ma'at": 'ma at', 'nine-year-old': 'nine year old', 'pentawer': 'pent a war', 'tiye': 'tea yay', 'tutankhamun': 'tut tan car moon', "tutankhamun's": 'tut tan car moons'}
def say(w):                       # script word -> dictionary words
    w = w.lower().strip('"\'.,:;!?…').replace('…', '').replace('’', "'")
    w = re.sub(r"\.+$", '', w)
    return NUM.get(w, w).split()

def align(lo, hi, ws):            # align script words ws onto samples lo..hi, return [(s,e)] per word
    d = Decoder(samprate=SR, bestpath=False, loglevel='FATAL')
    toks = [t for w in ws for t in say(w)]
    d.set_align_text(' '.join(toks))
    d.start_utt(); d.process_raw(y[lo:hi].tobytes(), full_utt=True); d.end_utt()
    segs = [(s.word, s.start_frame / 100 + lo / SR, (s.end_frame + 1) / 100 + lo / SR) for s in d.seg()
            if s.word not in ('<s>', '</s>', '<sil>', '[NOISE]')]
    segs = [(re.sub(r'\(\d+\)$', '', w), s, e) for w, s, e in segs]
    res, k = [], 0
    for w in ws:
        n = len(say(w))
        part = segs[k:k + n]; k += n
        res.append((part[0][1], part[-1][2]) if len(part) == n else None)
    return res

# speech islands: 10 ms frames, silence 35 dB under the loud level, pauses >= .25 s split sentences
hop = SR // 100
fr = np.sqrt(np.mean((y[:len(y) // hop * hop].astype(np.float32) / 32768).reshape(-1, hop) ** 2, 1) + 1e-12)
loud = 20 * np.log10(fr) > np.percentile(20 * np.log10(fr), 95) - 35
pauses, i = [], 0
while i < len(loud):
    if not loud[i]:
        j = i
        while j < len(loud) and not loud[j]: j += 1
        if j - i >= 25 and i > 0 and j < len(loud): pauses.append(((i + j) / 2) * hop)
        i = j
    else: i += 1

# group the script into sentences, match each sentence end to a pause greedily by duration share
sents, cur = [], []
for w in words:
    cur.append(w)
    if re.search(r'[.?!:"…]$', w): sents.append(cur); cur = []
if cur: sents.append(cur)

times = [None] * len(words)
try:                              # one pass over the whole file first
    whole = align(0, len(y), words)
    if all(whole): times = whole
except Exception as ex: print('whole-file align failed:', ex)
if not all(times):                # fall back: sentence by sentence between pauses
    print('falling back to per-sentence alignment')
    bounds = [0] + [int(p) for p in pauses] + [len(y)]
    # pick, for each sentence end, the pause closest to where whole-word share predicts it
    total = sum(len(s) for s in sents); acc, cuts = 0, [0]
    for s in sents[:-1]:
        acc += len(s); guess = acc / total * len(y)
        cuts.append(min((b for b in bounds if b > cuts[-1]), key=lambda b: abs(b - guess)))
    cuts.append(len(y)); idx = 0
    for si, s in enumerate(sents):
        try: r = align(cuts[si], cuts[si + 1], s)
        except Exception as ex: print('sentence', si, 'failed:', ' '.join(s)[:50]); r = [None] * len(s)
        for k, t in enumerate(r): times[idx + k] = t
        idx += len(s)

for i, t in enumerate(times):     # fill any hole by interpolation
    if t is None:
        prev = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), 0.0)
        nxt = next((times[j][0] for j in range(i + 1, len(times)) if times[j]), prev + .3)
        times[i] = (prev, nxt)
res = [{'word': w, 'start': round(s, 3), 'end': round(e, 3)} for w, (s, e) in zip(words, times)]
json.dump({'words': res, 'duration': round(dur, 3)}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('OK', len(res), 'words', res[-1]['end'], 's of', round(dur, 2), '| %.2f words/s' % (len(res) / dur))
