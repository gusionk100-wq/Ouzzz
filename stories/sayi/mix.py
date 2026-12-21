# mix.py — "What If You Were the Only Man Left on Earth?": the gecmis_uzun score engine plus a fast "chase" section
# style and a helicopter effect. numpy only.
#   python stories/sonerkek_uzun/mix.py stories/sonerkek_uzun
import sys, json, subprocess, pathlib
import numpy as np

SR = 48000
story = pathlib.Path(sys.argv[1])
cj = json.load(open(story / 'audio' / 'cues.json', encoding='utf-8'))
DUR = cj['DUR']; N = int(round(DUR * SR)); cues = cj['cues']
rng = np.random.default_rng(5)

def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def save(p, x):
    x = np.clip(x, -1, 1); st = np.stack([x, x], 1)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', str(p)], input=st.astype(np.float32).tobytes(), check=True)
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    m = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4); return np.fft.irfft(X * m, len(x))
def env_ad(n, a, d):
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / max(d, 1e-4))
def put(buf, t, x, g=1.0):
    i = int(round(t * SR)); j = min(len(buf), i + len(x))
    if 0 <= i < len(buf) and j > i: buf[i:j] += x[:j - i] * g
def noise(d): return rng.standard_normal(max(1, int(round(d * SR))))
def tt(n): return np.arange(n) / SR
def fade(x, a=.05, b=.1):
    t = tt(len(x)); d = len(x) / SR; return x * np.clip(np.minimum(t / a, (d - t) / b), 0, 1)

# ------------------------------------------------------------------ instruments
_pl = {}
def pluck(freq, dur=1.0, bright=.5):           # Karplus-Strong oud string (vectorised by periods, cached)
    key = (round(freq, 1), dur, bright)
    if key in _pl: return _pl[key]
    n = int(dur * SR); p = max(2, int(SR / freq)); buf = rng.uniform(-1, 1, p); out = []
    k = .5 * (.994 + bright * .004)
    while sum(len(o) for o in out) < n:
        out.append(buf.copy()); buf = k * (buf + np.roll(buf, -1))
    x = np.concatenate(out)[:n] * env_ad(n, .002, dur * .5); x = band(x, 90, 5000); _pl[key] = x; return x
def drum(kind='dum'):
    n = int(.4 * SR); t = tt(n)
    if kind == 'dum': return np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 30)) * t) * env_ad(n, .001, .16) * .9
    return band(rng.standard_normal(n), 1500, 6000) * env_ad(n, .0005, .03) * .5 + np.sin(2 * np.pi * 330 * t) * env_ad(n, .001, .04) * .2
def pad(freq, dur, amp=.08):
    n = int(dur * SR); t = tt(n)
    x = sum(((t * freq * d) % 1 * 2 - 1) for d in (1, 1.004, .997, 2.002, 1.5))
    x = band(x, 40, 900) * amp
    return x * np.clip(np.minimum(t / 1.2, (dur - t) / 1.0), 0, 1)
def ney(freq, dur, amp=.12):                    # breathy flute: sine + air, slow vibrato
    n = int(dur * SR); t = tt(n); vib = 1 + .006 * np.sin(2 * np.pi * 5 * t) * np.minimum(1, t / .4)
    x = np.sin(2 * np.pi * freq * np.cumsum(vib) / SR) + .2 * np.sin(4 * np.pi * freq * np.cumsum(vib) / SR)
    x += band(noise(dur), freq * .8, freq * 3) * .25
    return x * amp * np.clip(np.minimum(t / .25, (dur - t) / .4), 0, 1)


def saw(f, n, det=(1, 1.004, .996)):
    t = tt(n); return sum(((t * f * d) % 1 * 2 - 1) for d in det) / len(det)
def bowed(freq, dur, amp=.1):                   # tagelharpa-like bowed string: detuned saw, bow noise, slow swell
    n = int(dur * SR); t = tt(n); vib = 1 + .004 * np.sin(2 * np.pi * 4.6 * t)
    ph = np.cumsum(freq * vib) / SR; x = ((ph % 1) * 2 - 1) + .6 * (((ph * 1.003) % 1) * 2 - 1)
    x = band(x + band(noise(dur), freq, freq * 6) * .3, 80, 2600)
    return x * amp * np.clip(np.minimum(t / .5, (dur - t) / .7), 0, 1)
def horn(freq, dur, amp=.12):                   # a distant lur / horn call
    n = int(dur * SR); t = tt(n); ph = np.cumsum(freq * (1 + .003 * np.sin(2 * np.pi * 3 * t))) / SR
    x = sum(np.sin(2 * np.pi * ph * h) / h ** 1.3 for h in range(1, 7)); x = band(x, 60, 1800)
    return x * amp * np.clip(np.minimum(t / .35, (dur - t) / .8), 0, 1)
def choir(freq, dur, amp=.06):                  # an "ah" pad: saw through two formants
    n = int(dur * SR); x = saw(freq, n, (1, 1.006, .994, 2.003))
    x = band(x, 600, 1000) * .8 + band(x, 1100, 1300) * .5 + band(x, 90, 400) * .4
    t = tt(n); return x * amp * np.clip(np.minimum(t / 1.5, (dur - t) / 1.5), 0, 1)
def harp(freq, dur=1.6): return pluck(freq, dur, .8)
def fdrum(kind='dum'):                          # frame drum: deep skin, or a rim tap
    n = int(.6 * SR); t = tt(n)
    if kind == 'dum': return np.sin(2 * np.pi * (58 + 40 * np.exp(-t * 25)) * t) * env_ad(n, .002, .22) + band(noise(.6), 80, 500) * env_ad(n, .001, .05) * .3
    return band(noise(.6), 900, 4000) * env_ad(n, .0005, .025) * .5

HZ = lambda m: 440 * 2 ** ((m - 69) / 12)
AEO = [50, 52, 53, 55, 57, 58, 60, 62]          # D aeolian
MAJ = [50, 52, 54, 55, 57, 59, 61, 62]          # D major (the new green world)
sec = sorted([(c['t'], c['name']) for c in cues if c['type'] == 'section'])
# per section: bpm, harp density, drum pattern, drone root, drone amp, bowed melody, choir, horn at start
STY = {'fun': (112, 2, 'walk', 43, .05, False, False, False), 'big': (124, 2, 'war', 43, .06, False, False, False),
       'tense': (84, 1, 'heart', 38, .07, False, False, False), 'end': (80, 1, 'soft', 43, .06, True, True, False),
       'hook': (84, 1, 'heart', 38, .08, False, True, False), 'class': (90, 1, 'soft', 41, .06, False, False, False),
       'beach': (90, 2, 'walk', 43, .06, True, False, False), 'class2': (90, 1, 'soft', 41, .06, False, False, False),
       'night': (110, 2, 'walk', 38, .07, False, False, False), 'news': (70, 0, 'heart', 36, .09, False, True, False),
       'boy': (60, 0, 'heart', 35, .09, False, True, False), 'flash': (60, 0, 'none', 33, .1, False, True, False),
       'choice': (64, 1, 'heart', 33, .09, False, True, False), 'warm': (92, 2, 'soft', 43, .06, True, False, False), 'chase': (132, 2, 'war', 38, .07, False, False, False)}
music = np.zeros(N)
for i, (t0, name) in enumerate(sec):
    t1 = sec[i + 1][0] if i + 1 < len(sec) else DUR
    bpm, dens, pat, root, pa, bow, cho, hrn = STY[name]; beat = 60 / bpm; SC = MAJ if name in ('beach', 'warm', 'fun', 'big', 'end') else AEO
    put(music, max(0, t0 - .3), pad(HZ(root), t1 - t0 + 1.5, pa)); put(music, max(0, t0 - .3), pad(HZ(root + 7), t1 - t0 + 1.5, pa * .35))
    if cho: put(music, t0, choir(HZ(root + 24 + (4 if name == 'green' else 3)), t1 - t0 + 1, .05)); put(music, t0, choir(HZ(root + 19), t1 - t0 + 1, .04))
    if hrn: put(music, t0 + .2, horn(HZ(root + 12), 2.6, .1)); put(music, t0 + 2.4, horn(HZ(root + 19), 2.0, .07))
    srng = np.random.default_rng(200 + i); b = 0; t = t0; k = 3
    while t < t1 - .05:
        if dens and (b % 2 == 0 or dens == 2) and srng.random() < (.8 if dens == 2 else .6):
            k = int(np.clip(k + srng.choice([-1, 1, 1, 2, -2]), 0, 7)); put(music, t, harp(HZ(SC[k] + 12), 1.6), .22 if b % 4 == 0 else .14)
        if pat == 'soft' and b % 4 == 0: put(music, t, fdrum('dum'), .3)
        elif pat == 'slow' and b % 4 == 0: put(music, t, fdrum('dum'), .45)
        elif pat == 'walk':
            if b % 4 in (0, 3): put(music, t, fdrum('dum'), .42)
            if b % 2 == 1: put(music, t, fdrum('tap'), .22)
        elif pat == 'war':
            if b % 2 == 0: put(music, t, fdrum('dum'), .6)
            put(music, t + beat / 2, fdrum('tap'), .25)
        elif pat == 'heart' and b % 2 == 0: put(music, t, fdrum('dum'), .35); put(music, t + .22, fdrum('dum'), .22)
        b += 1; t += beat
    if bow:
        tn = t0 + 1.2; j = 4
        while tn < t1 - 3:
            j = int(np.clip(j + srng.choice([-1, 1, -2, 2]), 1, 7)); d = srng.choice([2.0, 3.0, 4.0])
            put(music, tn, bowed(HZ(SC[j]), d, .08)); tn += d + srng.choice([.8, 1.6, 2.6])
for f in (50, 57, 62, 66): put(music, DUR - 3.0, harp(HZ(f + 12), 2.8), .25)

# ------------------------------------------------------------------ effects (kept low: they add feeling, they don't shout)
sfx = np.zeros(N)
def click(nb, f, dc): return np.sin(2 * np.pi * f * tt(nb)) * env_ad(nb, .0005, dc)
voice_raw = None
for c in cues:
    t0, ty, d, g = c['t'], c['type'], c.get('dur', 1.0), c.get('g', 1.0)
    n = max(1, int(round(d * SR)))
    if ty in ('section',): continue
    if ty == 'whoosh':
        x = band(noise(.45), 300, 3500) * np.sin(np.pi * tt(int(.45 * SR)) / .45) ** 2; put(sfx, t0, x, .22)
    elif ty == 'wind':
        x = band(noise(d), 180, 1200) * (.55 + .45 * np.sin(2 * np.pi * .3 * tt(n) + rng.uniform(0, 6))); put(sfx, t0, fade(x, 1.0, 1.0), .16 * g)
    elif ty == 'knock':
        nb = int(.35 * SR); x = np.sin(2 * np.pi * (110 + 60 * np.exp(-tt(nb) * 40)) * tt(nb)) * env_ad(nb, .001, .07) + band(noise(.35), 300, 2500) * env_ad(nb, .0005, .02) * .6
        put(sfx, t0, x, .6)
    elif ty == 'creak':
        nb = int(1.1 * SR); t = tt(nb); f = 180 + 90 * np.sin(2 * np.pi * .8 * t); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (np.sin(2 * np.pi * 23 * t) > .2)
        put(sfx, t0, band(x, 300, 2500) * np.sin(np.pi * t / 1.1), .07 * g)
    elif ty == 'caw':
        for o in (0, .38):
            nb = int(.3 * SR); t = tt(nb); f = 750 - 250 * t / .3; x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5 + band(noise(.3), 900, 3500) * .6
            put(sfx, t0 + o, band(x, 500, 3500) * np.sin(np.pi * t / .3) ** .6, .1 * g)
    elif ty == 'thunder':
        nb = int(3.5 * SR); x = band(noise(3.5), 30, 260) * env_ad(nb, .05, 1.0); put(sfx, t0, x, .5)
    elif ty == 'heart':
        for k in range(int(d / .85)):
            for o, a in ((0, .5), (.22, .32)):
                nb = int(.25 * SR); put(sfx, t0 + k * .85 + o, np.sin(2 * np.pi * 52 * tt(nb)) * env_ad(nb, .005, .07), a)
    elif ty == 'shimmer':
        nb = int(2.6 * SR); t = tt(nb); x = sum(np.sin(2 * np.pi * f * t) * env_ad(nb, .02 + i * .07, 1.0) for i, f in enumerate([1174.7, 1396.9, 1760, 2349.3])) / 4
        put(sfx, t0, x, .13)
    elif ty == 'fire':
        x = band(noise(d), 200, 2000) * .3
        for _ in range(int(d * 5)): j = int(rng.uniform(0, max(.05, d - .05)) * SR); x[j:j + 600] += rng.standard_normal(min(600, len(x) - j)) * np.exp(-np.arange(min(600, len(x) - j)) / 90)
        put(sfx, t0, fade(band(x, 150, 5000), 1.0, 1.0), .08 * g)
    elif ty == 'whistle':
        nb = int(1.2 * SR); t = tt(nb); f = 1500 + 500 * np.sin(np.pi * t / 1.2); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 1.2) + band(noise(1.2), 1200, 3000) * .15
        put(sfx, t0, x, .12)
    elif ty == 'flap':
        for k in range(int(d / .16)):
            nb = int(.12 * SR); put(sfx, t0 + k * .16, band(noise(.12), 200, 1800) * np.sin(np.pi * tt(nb) / .12), .1)
    elif ty == 'whisper':
        x = band(noise(d), 2500, 8000) * (.4 + .6 * np.abs(np.sin(2 * np.pi * 3.3 * tt(n)))) ; put(sfx, t0, fade(x, .2, .3), .07)
    elif ty == 'shatter':
        for _ in range(16): nb = int(.4 * SR); put(sfx, t0 + rng.uniform(0, .25), click(nb, rng.uniform(2500, 6000), .05), .1)
        put(sfx, t0, band(noise(.3), 2000, 8000) * env_ad(int(.3 * SR), .001, .06), .3)
    elif ty == 'scratch':
        x = band(noise(d), 1500, 5000) * (np.sin(2 * np.pi * 2.2 * tt(n)) > .3); put(sfx, t0, fade(x, .1, .3), .07)
    elif ty == 'growl':
        nb = int(1.8 * SR); t = tt(nb); x = (saw(70 + 8 * np.sin(2 * np.pi * 3 * t[0]), nb) * .5 + band(noise(1.8), 60, 500)) * np.sin(np.pi * t / 1.8) * (1 + .4 * np.sin(2 * np.pi * 13 * t))
        put(sfx, t0, band(x, 50, 700), .22 * g)
    elif ty == 'howl':
        nb = int(3.0 * SR); t = tt(nb); f = 420 + 220 * np.sin(np.pi * np.minimum(t / 2.0, 1)) - 120 * np.maximum(0, t - 2)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(f) / SR); put(sfx, t0, x * np.sin(np.pi * t / 3.0) ** .7, .1)
    elif ty == 'lock':
        nb = int(.5 * SR); put(sfx, t0, click(nb, 1400, .03) * .5 + np.sin(2 * np.pi * 160 * tt(nb)) * env_ad(nb, .001, .05) + band(noise(.5), 800, 3000) * env_ad(nb, .001, .02) * .5, .3)
    elif ty == 'tick':
        for k in range(int(c.get('n', 3))): nb = int(.15 * SR); put(sfx, t0 + k * 1.0 - .0, click(nb, 1800, .02) + click(nb, 900, .03) * .5, .2)
    elif ty == 'paws':
        for k in range(int(d / .22)): nb = int(.08 * SR); put(sfx, t0 + k * .22 + rng.uniform(0, .05), band(noise(.08), 150, 1500) * env_ad(nb, .002, .02), .12)
    elif ty == 'steps':
        for k in range(int(d / .4)): nb = int(.14 * SR); put(sfx, t0 + k * .4, band(noise(.14), 150, 2000) * env_ad(nb, .002, .035), .25)
    elif ty == 'drone': put(sfx, t0, pad(55, d, .5), .25 * g)
    elif ty == 'drip':
        for k in range(int(d / 2.3)):
            nb = int(.3 * SR); t = tt(nb); put(sfx, t0 + k * 2.3 + rng.uniform(0, 1), np.sin(2 * np.pi * (900 + 700 * np.exp(-t * 40)) * t) * env_ad(nb, .001, .05), .06)
    elif ty == 'bubble':
        for k in range(7): nb = int(.15 * SR); t = tt(nb); put(sfx, t0 + k * .11, np.sin(2 * np.pi * (300 + 500 * t / .15 + k * 40) * t) * env_ad(nb, .002, .04), .12)
    elif ty in ('chalk', 'carve'):
        x = band(noise(d), 1800 if ty == 'chalk' else 600, 7000 if ty == 'chalk' else 3500) * (np.abs(np.sin(2 * np.pi * (4 if ty == 'chalk' else 2) * tt(n))) > .4); put(sfx, t0, fade(x, .05, .2), .06)
    elif ty == 'bell':
        nb = int(2.0 * SR); t = tt(nb); x = sum(np.sin(2 * np.pi * f * t) * env_ad(nb, .002, dc) * a for f, dc, a in [(1318.5, .9, 1), (3290, .3, .3), (1975.5, .6, .4)])
        put(sfx, t0, x, .06 * g)
    elif ty == 'sting':
        nb = int(2.0 * SR); t = tt(nb); x = sum(np.sin(2 * np.pi * f * t) for f in (293.7, 311.1, 587.3)) / 3 * env_ad(nb, .01, .8); put(sfx, t0, x, .22)
    elif ty == 'neigh':
        nb = int(1.2 * SR); t = tt(nb); f = 700 + 350 * np.sin(2 * np.pi * 10 * t) * np.exp(-t * 2) - 200 * t
        put(sfx, t0, (np.sin(2 * np.pi * np.cumsum(f) / SR) + band(noise(1.2), 800, 3000) * .5) * env_ad(nb, .05, .4), .13)
    elif ty == 'gallop':
        per = .19
        for k in range(int(d / per)):
            nb = int(.15 * SR); s = band(noise(.15), 80, 1200) * env_ad(nb, .002, .04) + np.sin(2 * np.pi * 85 * tt(nb)) * env_ad(nb, .002, .05) * .6
            put(sfx, t0 + k * per + (per * .4 if k % 2 else 0), s, .3)
    elif ty == 'laugh':
        for k in range(5):
            nb = int(.18 * SR); t = tt(nb); put(sfx, t0 + k * .2, band(saw(110 - k * 4, nb), 150, 1400) * np.sin(np.pi * t / .18), .15)
    elif ty == 'giants':
        x = np.zeros(int(2.5 * SR))
        for _ in range(40):
            f = rng.uniform(70, 160); ln = rng.uniform(.3, .8); nb = int(ln * SR); t = tt(nb); j = int(rng.uniform(0, 1.6) * SR)
            x[j:j + nb] += saw(f, nb) * np.sin(np.pi * t / ln) ** 2
        put(sfx, t0, fade(band(x, 80, 900), .3, .6), .1 * g)
    elif ty == 'fall':
        nb = int(1.2 * SR); t = tt(nb); put(sfx, t0, band(noise(1.2), 200, 3000) * (t / 1.2) ** 2 * np.clip((1.2 - t) / .05, 0, 1), .15)
    elif ty == 'cave':
        x = band(noise(d), 40, 220) + pad(41, d, 1.0) * .3; put(sfx, t0, fade(x, 1.5, 1.5), .1)
        for k in range(int(d / 3.1)):
            nb = int(.5 * SR); t = tt(nb); put(sfx, t0 + 1 + k * 3.1 + rng.uniform(0, 1.5), np.sin(2 * np.pi * (700 + 500 * np.exp(-t * 30)) * t) * env_ad(nb, .001, .12), .05)
    elif ty == 'breath':
        for k in range(int(d / 2.4)):
            nb = int(2.0 * SR); t = tt(nb); put(sfx, t0 + k * 2.4, band(noise(2.0), 60, 500) * np.sin(np.pi * t / 2.0) ** 2, .35)
    elif ty == 'snap':
        nb = int(.6 * SR); put(sfx, t0, band(noise(.6), 500, 6000) * env_ad(nb, .0005, .04) + np.sin(2 * np.pi * 90 * tt(nb)) * env_ad(nb, .001, .1), .5)
    elif ty == 'voice':                         # Fenrir: a low growl that follows the narrator's loudness
        if voice_raw is None: voice_raw = load(story / 'voice' / 'voice.wav')
        a, b = int(c['t0'] * SR), int(c['t1'] * SR); seg = voice_raw[a:b]
        w = int(.03 * SR); e = np.sqrt(np.convolve(seg ** 2, np.ones(w) / w, mode='same')); e /= max(e.max(), 1e-6)
        x = (saw(62, len(seg)) * .6 + band(noise(len(seg) / SR), 50, 400)) * (1 + .5 * np.sin(2 * np.pi * 17 * tt(len(seg))))
        put(sfx, c['t0'], band(x, 40, 500) * e, .3)
    elif ty == 'chain':
        for _ in range(10): nb = int(.5 * SR); put(sfx, t0 + rng.uniform(0, .5), click(nb, rng.uniform(1500, 3800), .12), .12)
    elif ty == 'boom':
        nb = int(2.0 * SR); t = tt(nb); x = np.sin(2 * np.pi * (45 + 30 * np.exp(-t * 8)) * t) * env_ad(nb, .003, .6) + band(noise(2.0), 40, 300) * env_ad(nb, .002, .3) * .5
        put(sfx, t0, x, .5 * g)
    elif ty == 'battle':
        x = band(noise(d), 100, 1500) * .5
        for _ in range(int(d * 1.2)):
            nb = int(.4 * SR); j = rng.uniform(0, max(.1, d - .4)); put(x, j, click(nb, rng.uniform(1800, 3200), .1) * .8)
        put(sfx, t0, fade(x, 1.5, 2.0), .07)
    elif ty == 'roar':
        nb = int(2.4 * SR); t = tt(nb); f = 85 + 25 * np.sin(2 * np.pi * 6 * t)
        put(sfx, t0, (np.sin(2 * np.pi * np.cumsum(f) / SR) * .6 + band(noise(2.4), 80, 1200)) * env_ad(nb, .1, .9), .4)
    elif ty == 'cloth':
        put(sfx, t0, fade(band(noise(d), 600, 4000) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 2.5 * tt(n)))), .1, .3), .08)
    elif ty == 'birds':
        for _ in range(int(d * 1.5)):
            nb = int(.18 * SR); t = tt(nb); f0 = rng.uniform(2800, 4500); put(sfx, t0 + rng.uniform(0, max(.1, d - .3)), np.sin(2 * np.pi * (f0 + 800 * np.sin(2 * np.pi * 18 * t)) * t) * np.sin(np.pi * t / .18), .025)
    elif ty == 'wings':
        for k in range(int(d * 2.2)):
            nb = int(.42 * SR); x = band(noise(.42), 80, 900) * np.sin(np.pi * tt(nb) / .42) ** 3; put(sfx, t0 + k / 2.2, x, .35 * g)
    elif ty == 'cry':
        nb = int(d * SR); t = tt(nb); f = 430 + 60 * np.sin(2 * np.pi * 3.2 * t); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (np.sin(2 * np.pi * 1.6 * t) > -.3)
        put(sfx, t0, band(x, 300, 2500) * fade(np.ones(nb), .1, .3), .08 * g)
    elif ty == 'crowd':
        x = band(noise(d), 250, 1800) * (.6 + .4 * np.sin(2 * np.pi * 4.3 * tt(n))); put(sfx, t0, fade(x, .3, .6), .1 * g)
    elif ty == 'purr':
        t = tt(n); x = band(noise(d), 40, 300) * (.5 + .5 * np.sin(2 * np.pi * 22 * t)) * (.6 + .4 * np.sin(2 * np.pi * .5 * t)); put(sfx, t0, fade(x, .3, .5), .2 * g)
    elif ty == 'sizzle':
        x = band(noise(d), 2500, 9000) * (.6 + .4 * rng.random(n)); put(sfx, t0, fade(x, .1, .4), .05 * g)
    elif ty == 'ignite':
        nb = int(1.0 * SR); x = band(noise(1.0), 120, 3000) * env_ad(nb, .02, .45); put(sfx, t0, x, .4 * g)
    elif ty == 'march':
        for k in range(int(d * 2.4)):
            nb = int(.25 * SR); x = band(noise(.25), 60, 500) * env_ad(nb, .002, .06) + click(nb, 2600, .02) * .3; put(sfx, t0 + k / 2.4, x, .3 * g)
    elif ty == 'shout':
        nb = int(d * SR); t = tt(nb); x = (saw(140, nb) * .4 + saw(190, nb) * .3 + band(noise(d), 300, 2000)) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 2.2 * t)))
        put(sfx, t0, band(x, 150, 2200) * fade(np.ones(nb), .1, .4), .12 * g)
    elif ty == 'trumpet':                       # the mammoth: a rising brassy call
        nb = int(1.6 * SR); t = tt(nb); f = 260 + 340 * np.sin(np.pi * np.minimum(t / 1.1, 1) * .5) - 120 * np.maximum(0, t - 1.1)
        ph = np.cumsum(f) / SR; x = sum(np.sin(2 * np.pi * ph * h) / h for h in range(1, 6)) * (1 + .3 * np.sin(2 * np.pi * 28 * t))
        put(sfx, t0, band(x, 150, 2600) * env_ad(nb, .12, .8) * np.clip((1.6 - t) / .2, 0, 1), .3 * g)
        put(sfx, t0, band(noise(1.6), 40, 160) * env_ad(nb, .2, .6), .15 * g)
    elif ty == 'snow':
        for k in range(int(d / .45)): nb = int(.16 * SR); put(sfx, t0 + k * .45, band(noise(.16), 900, 5000) * env_ad(nb, .01, .05) * (rng.random(nb) > .5), .22 * g)
    elif ty == 'beep':
        for o in (0, .16): nb = int(.12 * SR); put(sfx, t0 + o, np.sin(2 * np.pi * 1760 * tt(nb)) * np.clip(np.minimum(tt(nb) / .005, (.12 - tt(nb)) / .01), 0, 1), .14 * g)
    elif ty == 'buzz':
        t = tt(n); x = np.sin(2 * np.pi * 150 * t) * (np.sin(2 * np.pi * 2.2 * t) > 0) + band(noise(d), 100, 400) * .3; put(sfx, t0, fade(x, .02, .05), .22 * g)
    elif ty == 'spears':
        for k in range(6): nb = int(.25 * SR); put(sfx, t0 + k * .06 + rng.uniform(0, .03), band(noise(.25), 300, 2500) * env_ad(nb, .001, .05) + np.sin(2 * np.pi * rng.uniform(180, 260) * tt(nb)) * env_ad(nb, .001, .06) * .5, .25)
        put(sfx, t0 + .1, band(saw(130, int(.8 * SR)) + band(noise(.8), 200, 1500), 120, 1800) * env_ad(int(.8 * SR), .05, .3), .12)
    elif ty == 'flash':
        nb = int(.15 * SR); put(sfx, t0, click(nb, 3000, .01) + click(nb, 1200, .02) * .6, .35)
        nb = int(1.2 * SR); t = tt(nb); put(sfx, t0, np.sin(2 * np.pi * np.cumsum(400 + 1600 * t / 1.2) / SR) * env_ad(nb, .01, .5) * .4 + band(noise(1.2), 2000, 8000) * env_ad(nb, .005, .3) * .5, .18)
    elif ty == 'thud':
        for k in range(int(c.get('n', 8))):
            nb = int(.35 * SR); t = tt(nb); put(sfx, t0 + k * .05 + rng.uniform(0, .05), np.sin(2 * np.pi * (70 + 40 * np.exp(-t * 30)) * t) * env_ad(nb, .002, .09) + band(noise(.35), 100, 900) * env_ad(nb, .001, .03) * .5, .22)
    elif ty == 'choirhit':
        for f in (293.7, 370, 440): put(sfx, t0, choir(f, 2.4, .5), .5)
    elif ty == 'glint':
        nb = int(1.4 * SR); t = tt(nb); x = sum(np.sin(2 * np.pi * f * t) * env_ad(nb, .003, .5) for f in (2637, 3520, 4186)) / 3; put(sfx, t0, x, .12)
    elif ty == 'click':
        nb = int(.15 * SR); put(sfx, t0, click(nb, 2200, .015), .3)
    elif ty == 'charge':                        # the teleport winding up: a rising shimmer and a low swell
        t = tt(n); f = 300 + 900 * (t / d) ** 2; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * .4 + np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * .25
        x = x * (.6 + .4 * np.sin(2 * np.pi * 9 * t)) + band(noise(d), 60, 200) * .5; put(sfx, t0, fade(x * (t / d + .1), .2, .05), .13 * g)
    elif ty in ('tpout', 'tpin'):               # a whump + a reversed/forward zap
        nb = int(.7 * SR); t = tt(nb); f = 1800 * np.exp(-t * 6) + 120 if ty == 'tpout' else 200 + 1600 * (1 - np.exp(-t * 6))
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(nb, .005, .25) + band(noise(.7), 800, 6000) * env_ad(nb, .002, .12) * .6
        x += np.sin(2 * np.pi * (50 + 60 * np.exp(-t * 20)) * t) * env_ad(nb, .002, .2) * .9; put(sfx, t0 - .03, x, .26 * g)
    elif ty == 'tv':                            # TV murmur: band-passed noise with a syllable rhythm
        t = tt(n); x = band(noise(d), 300, 2500) * (.4 + .6 * (np.sin(2 * np.pi * 3.3 * t + np.sin(2 * np.pi * .7 * t) * 3) > .2)); put(sfx, t0, fade(x, .2, .3), .05 * g)
    elif ty == 'splash':                        # a body / car hitting water: low whump + white water spray
        nb = int(1.4 * SR); t = tt(nb)
        x = np.sin(2 * np.pi * (55 + 70 * np.exp(-t * 18)) * t) * env_ad(nb, .002, .25) + band(noise(1.4), 400, 7000) * env_ad(nb, .01, .45) * .8
        x += band(noise(1.4), 150, 1200) * env_ad(nb, .05, .7) * .4; put(sfx, t0, x, .32 * g)
    elif ty == 'uw':                            # muffled underwater ambience: low rumble + slow swell, a few far bubbles
        t = tt(n); x = band(noise(d), 30, 260) * (.7 + .3 * np.sin(2 * np.pi * .23 * t)) + np.sin(2 * np.pi * 47 * t) * .15
        put(sfx, t0, fade(x, .4, .6), .16 * g)
    elif ty == 'crash':                         # metal: a heavy hit, scrape and rattling debris
        nb = int(1.8 * SR); t = tt(nb)
        x = np.sin(2 * np.pi * (60 + 50 * np.exp(-t * 20)) * t) * env_ad(nb, .001, .3) + band(noise(1.8), 300, 5000) * env_ad(nb, .001, .5) * .9
        x += sum(np.sin(2 * np.pi * f * t) * env_ad(nb, .001, .6) for f in (523, 811, 1307)) * .12; put(sfx, t0, x, .38 * g)
        for k in range(7): nb2 = int(.12 * SR); put(sfx, t0 + .25 + k * .09 + rng.uniform(0, .05), band(noise(.12), 1500, 6000) * env_ad(nb2, .001, .03), .12)
    elif ty == 'cough':                         # two short wet coughs
        for o in (0, .32):
            nb = int(.26 * SR); x = band(noise(.26), 250, 1800) * env_ad(nb, .005, .1) + np.sin(2 * np.pi * 160 * tt(nb)) * env_ad(nb, .005, .07) * .4
            put(sfx, t0 + o, x, .22 * g)
    elif ty == 'lullaby':                       # a music box: "goodnight, little moon"
        mel = [74, 76, 78, 81, 78, 76, 74, 71, 74, 76, 74, 69, 71, 74, 78, 76]
        step = .42; n = int(d / step)
        for k in range(n):
            f = 440 * 2 ** ((mel[k % len(mel)] - 69) / 12); nb = int(1.2 * SR); tt_ = tt(nb)
            x = (np.sin(2 * np.pi * f * tt_) + .3 * np.sin(2 * np.pi * 2 * f * tt_) + .15 * np.sin(2 * np.pi * 3.01 * f * tt_)) * np.exp(-tt_ * 4.5)
            put(sfx, t0 + k * step, x, .05 * g)
    elif ty == 'paper':                         # a sheet of paper unfolded
        put(sfx, t0, fade(band(noise(.45), 1500, 8000) * (np.abs(np.sin(2 * np.pi * 9 * tt(int(.45 * SR)))) ** 2), .02, .1), .08 * g)
    elif ty == 'rain':                          # steady rain: hiss + soft drops
        x = band(noise(d), 1500, 9000) * .6 + band(noise(d), 300, 1500) * .3
        for k in range(int(d * 14)): nb = int(.03 * SR); put(sfx, t0 + rng.uniform(0, d), band(noise(.03), 2000, 7000) * env_ad(nb, .001, .01), .05)
        put(sfx, t0, fade(x, .4, .8), .07 * g)
    elif ty == 'roomtone':
        x = band(noise(d), 100, 900) + band(noise(d), 1500, 4000) * .2; put(sfx, t0, fade(x, .2, .3), .05 * g)
    elif ty == 'waves':
        t = tt(n); x = band(noise(d), 200, 3000) * (.35 + .65 * np.sin(np.pi * ((t / 3.2) % 1)) ** 2); put(sfx, t0, fade(x, .3, .4), .16 * g)
    elif ty == 'gulls':
        for k in range(3):
            nb = int(.5 * SR); t = tt(nb); f = 1400 + 500 * np.sin(np.pi * t / .5) - 300 * t
            put(sfx, t0 + k * .55 + rng.uniform(0, .1), np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(nb, .03, .2) * (1 + .3 * np.sin(2 * np.pi * 30 * t)), .05)
    elif ty == 'pin':
        nb = int(.12 * SR); put(sfx, t0, click(nb, 2600, .01) + click(nb, 900, .02) * .5, .14 * g)
    elif ty == 'newsjingle':
        for k, f in enumerate((587.3, 784, 880, 1174.7)):
            nb = int(.5 * SR); t = tt(nb); put(sfx, t0 + k * .12, (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * env_ad(nb, .005, .2), .1)
    elif ty == 'chalk':
        x = band(noise(d), 1800, 7000) * (np.abs(np.sin(2 * np.pi * 4 * tt(n))) > .4); put(sfx, t0, fade(x, .05, .2), .05)
    elif ty == 'glass':                         # a glass hits the floor: bright tinkles + a thud
        nb = int(.9 * SR); t = tt(nb); x = band(noise(.9), 2500, 9000) * env_ad(nb, .001, .12)
        for k in range(7):
            f = rng.uniform(2800, 6500); m = int(.4 * SR); put(sfx, t0 + rng.uniform(0, .25), np.sin(2 * np.pi * f * tt(m)) * env_ad(m, .001, .08), .15)
        x += np.sin(2 * np.pi * (90 + 60 * np.exp(-t * 25)) * t) * env_ad(nb, .002, .06) * .6; put(sfx, t0, x, .3 * g)
    elif ty == 'horn':                          # a truck horn: two detuned buzzy tones
        nb = int(.9 * SR); t = tt(nb); x = sum(np.tanh(3 * np.sin(2 * np.pi * f * t)) for f in (311, 392, 394)) / 3
        put(sfx, t0, band(x, 200, 3000) * env_ad(nb, .02, .1) * (t < .8), .2 * g)
    elif ty == 'engine':                        # a diesel rumble that swells as it nears
        t = tt(n); f = 38 + 6 * np.sin(2 * np.pi * .4 * t); x = np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * .6 + band(noise(d), 60, 400) * .6
        put(sfx, t0, fade(x * (.3 + .7 * (t / d)), .3, .4), .2 * g)
    elif ty == 'heli':                          # helicopter: rotor chops over a turbine whine, swelling in
        t = tt(n); ch = (.5 + .5 * np.sign(np.sin(2 * np.pi * 11 * t))) * np.exp(-((t * 11) % 1) * 6)
        x = band(noise(d), 80, 700) * ch * 1.2 + np.sin(2 * np.pi * 2400 * t) * .04 + band(noise(d), 1500, 4000) * .08
        put(sfx, t0, fade(x * np.minimum(1, t / 1.5), .3, .8), .22 * g)
    elif ty == 'skid':                          # tyres: a squealing band of noise
        nb = int(1.1 * SR); t = tt(nb); x = band(noise(1.1), 1800, 3200) * (.7 + .3 * np.sin(2 * np.pi * 23 * t)) + np.sin(2 * np.pi * (1500 - 300 * t) * t) * .3
        put(sfx, t0, fade(x, .03, .4), .2 * g)
    elif ty == 'snap':                          # a finger snap: a sharp click with a short body
        nb = int(.12 * SR); t = tt(nb); x = band(noise(.12), 1500, 7000) * env_ad(nb, .0005, .018) + np.sin(2 * np.pi * 1800 * t) * env_ad(nb, .0005, .012) * .5; put(sfx, t0, x, .5 * g)
    elif ty == 'snapfail':                      # fingers rubbing, no click
        nb = int(.25 * SR); x = band(noise(.25), 800, 3000) * env_ad(nb, .02, .1); put(sfx, t0, x, .12 * g)
    elif ty == 'pop':                           # the cartoon POP: a cork pop + a rising boing
        nb = int(.08 * SR); x = band(noise(.08), 600, 6000) * env_ad(nb, .0005, .015) * 1.2; put(sfx, t0, x, .5 * g)
        nb = int(.6 * SR); t = tt(nb); f = 180 + 520 * (1 - np.exp(-t * 7)); w = np.sin(2 * np.pi * np.cumsum(f * (1 + .06 * np.sin(2 * np.pi * 14 * t))) / SR)
        put(sfx, t0 + .02, w * env_ad(nb, .005, .25), .35 * g)
    elif ty == 'bonk':                          # a head on the ceiling: a hollow knock
        nb = int(.4 * SR); t = tt(nb); x = np.sin(2 * np.pi * (220 + 80 * np.exp(-t * 40)) * t) * env_ad(nb, .001, .09) + band(noise(.4), 300, 2000) * env_ad(nb, .0005, .02)
        put(sfx, t0, x, .5 * g)
    elif ty == 'ding':                          # "Easy." a bright ding
        nb = int(1.2 * SR); t = tt(nb); put(sfx, t0, (np.sin(2 * np.pi * 1760 * t) + .4 * np.sin(2 * np.pi * 2640 * t)) * env_ad(nb, .002, .4), .14 * g)
    elif ty == 'zip':                           # lips zipped
        nb = int(.35 * SR); t = tt(nb); x = band(noise(.35), 2000, 8000) * (np.sin(2 * np.pi * 60 * t) > 0) * np.sin(np.pi * t / .35); put(sfx, t0, x, .12 * g)
    elif ty == 'sparkle':                       # the new haircut
        for i, fr in enumerate((2093, 2637, 3136, 4186)):
            nb = int(.5 * SR); put(sfx, t0 + i * .06, np.sin(2 * np.pi * fr * tt(nb)) * env_ad(nb, .002, .15), .07 * g)
    elif ty == 'freeze':                        # the world stops: a falling whoosh into a glassy ring
        nb = int(1.6 * SR); t = tt(nb); f = 900 * np.exp(-t * 4) + 120
        x = band(noise(1.6), 200, 4000) * env_ad(nb, .01, .35) * .6 + np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(nb, .01, .4) * .5
        x += sum(np.sin(2 * np.pi * fr * t) for fr in (1318, 1976, 2637)) / 3 * env_ad(nb, .05, .9) * .25; put(sfx, t0, x, .24 * g)
    elif ty == 'unfreeze':                      # the world runs again: a rising whoosh
        nb = int(.9 * SR); t = tt(nb); f = 150 + 1400 * (t / .9) ** 2
        x = band(noise(.9), 300, 5000) * np.sin(np.pi * t / .9) ** 2 * .7 + np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .9) * .3; put(sfx, t0 - .3, x, .22 * g)
    elif ty == 'traffic':                       # street bed: tyre hiss, distant engines
        t = tt(n); x = band(noise(d), 80, 600) * (.7 + .3 * np.sin(2 * np.pi * .23 * t)) + band(noise(d), 1500, 5000) * .15; put(sfx, t0, fade(x, .15, .25), .09 * g)
    elif ty == 'chatter':                       # people: murmur with syllable rhythm
        t = tt(n); x = band(noise(d), 250, 2200) * (.35 + .65 * (np.sin(2 * np.pi * 4.1 * t + np.sin(2 * np.pi * .9 * t) * 4) > .1)); put(sfx, t0, fade(x, .3, .4), .05 * g)
    elif ty == 'flap':                          # wings taking off
        for k in range(6):
            nb = int(.09 * SR); put(sfx, t0 + k * .11, band(noise(.09), 300, 2500) * env_ad(nb, .005, .05), .22 * (1 - k * .12))
    elif ty == 'chime':                         # a warm bell for the laugh
        for i, fr in enumerate((784, 988, 1175)):
            nb = int(1.6 * SR); t = tt(nb); put(sfx, t0 + i * .09, np.sin(2 * np.pi * fr * t) * env_ad(nb, .003, .6), .08)
    elif ty == 'inhale':                        # a big breath in: rising airy noise
        nb = int(.6 * SR); t = tt(nb); x = band(noise(.6), 700, 5000) * (t / .6) ** 1.5 * np.clip((.6 - t) / .05, 0, 1); put(sfx, t0, x, .18 * g)
    elif ty == 'exhale':                        # the breath let out: a falling whoosh
        nb = int(.7 * SR); t = tt(nb); x = band(noise(.7), 300, 3000) * env_ad(nb, .02, .25); put(sfx, t0, x, .2 * g)
    elif ty == 'scream':                        # a short cartoon scream
        nb = int(.8 * SR); t = tt(nb); f = 900 + 250 * np.sin(2 * np.pi * 6 * t)
        x = np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * t / .8) ** .5; put(sfx, t0, band(x, 400, 4000), .07 * g)
    elif ty == 'gasp':
        nb = int(.35 * SR); put(sfx, t0, band(noise(.35), 900, 4000) * env_ad(nb, .03, .1), .12 * g)
    elif ty == 'street':
        t = tt(n); x = band(noise(d), 80, 600) * .6 + band(noise(d), 250, 2200) * .3 * (np.sin(2 * np.pi * 3.7 * t) > .2); put(sfx, t0, fade(x, .1, .3), .07 * g)
    elif ty == 'lobby':
        t = tt(n); x = band(noise(d), 250, 2000) * (.4 + .6 * (np.sin(2 * np.pi * 4.3 * t + np.sin(2 * np.pi * .8 * t) * 3) > .1)); put(sfx, t0, fade(x, .2, .3), .05 * g)
    elif ty == 'hum':                           # fluorescent light hum in the store
        t = tt(n); x = np.sin(2 * np.pi * 120 * t) * .5 + np.sin(2 * np.pi * 240 * t) * .25 + band(noise(d), 100, 500) * .3; put(sfx, t0, fade(x, .3, .5), .035 * g)
    elif ty == 'bell':                          # the shop door bell
        for i, fr in enumerate((1568, 1319)):
            nb = int(1.0 * SR); t = tt(nb); put(sfx, t0 + i * .12, np.sin(2 * np.pi * fr * t) * env_ad(nb, .002, .3), .12 * g)
    elif ty == 'alarmbeep':                     # the silent alarm: three soft high beeps
        for k in range(3):
            nb = int(.1 * SR); put(sfx, t0 + k * .2, np.sin(2 * np.pi * 2400 * tt(nb)) * env_ad(nb, .003, .05), .08 * g)
    elif ty == 'siren':                         # a police siren outside: wailing tone
        t = tt(n); f = 750 + 350 * np.sin(2 * np.pi * .7 * t); x = np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
        put(sfx, t0, fade(band(x, 400, 3000), .8, 1.0), .07 * g)
    else: print('unknown cue', ty)

# ------------------------------------------------------------------ mix: voice on top, music ducked under it
voice = load(story / 'voice' / 'voice.wav'); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
win = int(.05 * SR); ve = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, mode='same'))
active = np.convolve((ve > .02).astype(float), np.ones(int(.25 * SR)) / int(.25 * SR), mode='same')
duck = 1 - .45 * np.clip(active, 0, 1)
def rms(x): return np.sqrt(np.mean(x[np.abs(x) > 1e-5] ** 2)) if np.any(np.abs(x) > 1e-5) else 1
vr = rms(voice)
music *= (vr / rms(music)) * 10 ** (-18 / 20)
sfx *= (vr / max(rms(sfx), 1e-6)) * 10 ** (-19 / 20)
mix = voice + music * duck + sfx
fl = int(1.0 * SR); mix[-fl:] *= np.linspace(1, 0, fl)
out = story / 'audio'
save(out / 'music.wav', music * duck); save(out / 'sfx.wav', sfx)
save(out / 'premix.wav', mix / max(1e-6, np.abs(mix).max()) * .7)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(out / 'premix.wav'), '-af', 'loudnorm=I=-14:TP=-2.3:LRA=11,aresample=48000', str(out / 'mix.wav')], check=True)
print('OK mix.wav', round(DUR, 2), 's')
