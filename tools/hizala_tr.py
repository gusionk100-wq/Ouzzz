# hizala_tr.py — offline word timings for a (Turkish) voice take, without Whisper.
#   python hizala_tr.py <voice.wav> <script.txt> <out.json>
# The pauses in the audio (>= 0.12 s) are matched to the script's word boundaries (punctuation preferred) by a
# monotonic DP; between two anchored pauses the words share the speech time by their syllable (vowel) counts.
# Accuracy is about a syllable or two: enough for captions and camera cues; lips use zarf.py anyway.
import sys, json, re, subprocess
import numpy as np

wav, script, out = sys.argv[1], sys.argv[2], sys.argv[3]
SR = 24000
y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', wav, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                                 capture_output=True, check=True).stdout, np.float32)
hop = SR // 100
fr = np.sqrt(np.mean(y[:len(y) // hop * hop].reshape(-1, hop) ** 2, 1) + 1e-12)
db = 20 * np.log10(fr)
q = db < np.percentile(db, 95) - 35
loud = np.where(~q)[0]
t0, t1 = loud[0] / 100, (loud[-1] + 1) / 100
gaps, i = [], 0
while i < len(q):
    if q[i]:
        j = i
        while j < len(q) and q[j]: j += 1
        if j - i >= 12 and i / 100 > t0 and j / 100 < t1: gaps.append((i / 100, j / 100))
        i = j
    else: i += 1

words = open(script, encoding='utf-8').read().split()
syl = [max(1, len(re.findall(r'[aeıioöuüâîûAEIİOÖUÜ]', w))) for w in words]
punct = [2 if re.search(r'[.!?]["”]?$', w) else 1 if re.search(r'[,;:]["”]?$', w) else 0 for w in words]

def spread(i0, i1, s, e):
    """words i0..i1-1 spoken from s to e, the pauses inside [s, e] removed from their time"""
    inner = [(a, b) for a, b in gaps if a > s and b < e]
    speech = (e - s) - sum(b - a for a, b in inner)
    tot = sum(syl[i0:i1]); res = []
    def real(x):   # speech-time offset -> real time
        t = s
        for a, b in inner:
            if t + x <= a: return t + x
            x -= a - t; t = b
        return t + x
    acc = 0
    for k in range(i0, i1):
        a = acc / tot * speech; acc += syl[k]; b = acc / tot * speech
        res.append([real(a), real(b)])
    return res

# syllable nuclei: local loudness peaks (>= 80 ms apart, 4 dB above the dips around them)
w7 = np.hanning(7); env = np.convolve(fr, w7 / w7.sum(), 'same'); edb = 20 * np.log10(env + 1e-9)
peaks = []
for k in range(4, len(edb) - 4):
    if edb[k] == edb[k - 4:k + 5].max() and edb[k] > edb.max() - 30 and \
       edb[k] - min(edb[max(0, k - 12):k].min(), edb[k:k + 12].min()) > 4 and (not peaks or k - peaks[-1] >= 8):
        peaks.append(k)
peaks = np.array(peaks) / 100
npk = lambda a, b: int(((peaks >= a) & (peaks < b)).sum())
cs = np.concatenate([[0], np.cumsum(syl)])
bonus = lambda w: 1.5 if punct[w] == 2 else .8 if punct[w] == 1 else -.4
# DP over (pause g used, word w before it): the words between two used pauses should hold about as many
# syllables as the audio between them has loudness peaks; punctuation preferred; a pause may be skipped.
G, N = len(gaps), len(words)
INF = 1e18
D = {(-1, -1): (0.0, None)}            # (-1,-1) = the start of the take
order = [(-1, -1)] + [(g, w) for g in range(G) for w in range(N - 1)]
for g in range(G):
    for w in range(N - 1):
        bestv, arg = INF, None
        for (pg, pw), (pc, _) in D.items():
            if pg >= g or pw >= w: continue
            a = t0 if pg < 0 else gaps[pg][1]
            v = pc + abs((cs[w + 1] - cs[pw + 1]) - npk(a, gaps[g][0])) * .5 - bonus(w) + 1.5 * (g - pg - 1)
            if v < bestv: bestv, arg = v, (pg, pw)
        if arg: D[(g, w)] = (bestv, arg)
endv, endk = INF, None
for (pg, pw), (pc, _) in D.items():
    a = t0 if pg < 0 else gaps[pg][1]
    v = pc + abs((cs[N] - cs[pw + 1]) - npk(a, t1)) * .5 + 1.5 * (G - pg - 1)
    if v < endv: endv, endk = v, (pg, pw)
pairs, k = [], endk
while k and k != (-1, -1):
    pairs.append((k[1], gaps[k[0]])); k = D[k][1]
pairs.sort()
times, start, wi = [], t0, 0
for w, (a, b) in pairs:
    times += spread(wi, w + 1, start, a); wi, start = w + 1, b
times += spread(wi, len(words), start, t1)
res = [{'word': w, 'start': round(s, 3), 'end': round(e, 3)} for w, (s, e) in zip(words, times)]
json.dump({'words': res, 'duration': round(len(y) / SR, 3)}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'{len(words)} words, {len(gaps)} pauses, {len(pairs)} anchored')
for w, (a, b) in pairs: print(f'  pause {a:.2f}-{b:.2f} after "{words[w]}"')
