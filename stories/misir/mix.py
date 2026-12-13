# mix.py — the Egypt long video: an oud / frame-drum / ney-like score in Hicaz, section by section, and all effects
# (crowds, chariot, arrows, gongs, water, sand, the roar of Ammit). numpy only, same contract as engine/audio/mix.py.
#   python stories/misir/mix.py stories/misir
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

HZ = lambda m: 440 * 2 ** ((m - 69) / 12)
# Hicaz on D: D Eb F# G A Bb C D
SC = [62, 63, 66, 67, 69, 70, 72, 74]
sec = sorted([(c['t'], c['name']) for c in cues if c['type'] == 'section'])
# per section: (tempo bpm, oud density 0..2, drum pattern, pad root midi, pad amp, ney)
STY = {'intro': (84, 1, 'soft', 38, .07, True), 'crown': (84, 1, 'slow', 38, .08, False), 'job': (96, 2, 'walk', 38, .06, False),
       'tomb': (96, 1, 'work', 36, .07, False), 'river': (100, 2, 'walk', 38, .06, True), 'queen': (84, 1, 'soft', 41, .07, True),
       'war': (132, 2, 'war', 38, .09, False), 'plot': (70, 0, 'none', 37, .11, False), 'end': (76, 1, 'slow', 36, .08, True),
       'scale': (66, 0, 'heart', 37, .12, False), 'boy': (80, 1, 'soft', 38, .08, True), 'outro': (88, 2, 'walk', 38, .07, False)}
music = np.zeros(N)
for i, (t0, name) in enumerate(sec):
    t1 = sec[i + 1][0] if i + 1 < len(sec) else DUR
    bpm, dens, pat, root, pa, hasney = STY[name]; beat = 60 / bpm
    put(music, t0, pad(HZ(root), t1 - t0 + 1.2, pa))
    if name in ('plot', 'scale'): put(music, t0, pad(HZ(root + 1), t1 - t0 + 1.2, pa * .5))
    b = 0; t = t0; k = i * 3
    srng = np.random.default_rng(100 + i)
    while t < t1 - .05:
        if dens and (b % 2 == 0 or dens == 2):
            step = srng.choice([-1, 1, 1, 2, -2]); k = int(np.clip(k + step, 0, 7))
            if not (dens == 1 and b % 4 == 2): put(music, t, pluck(HZ(SC[k] - (12 if name in ('war', 'tomb') else 0)), 1.0, .6), .3 if b % 4 == 0 else .2)
        if pat == 'soft' and b % 4 == 0: put(music, t, drum('dum'), .3)
        elif pat == 'slow':
            if b % 4 == 0: put(music, t, drum('dum'), .45)
            if b % 4 == 3: put(music, t, drum('tek'), .2)
        elif pat in ('walk', 'work'):
            if b % 4 in (0, 3 if pat == 'walk' else 2): put(music, t, drum('dum'), .45)
            if b % 2 == 1: put(music, t, drum('tek'), .28)
        elif pat == 'war':
            if b % 2 == 0: put(music, t, drum('dum'), .6)
            put(music, t + beat / 2, drum('tek'), .3); put(music, t, drum('tek'), .2)
        elif pat == 'heart' and b % 2 == 0:
            put(music, t, drum('dum'), .45); put(music, t + .22, drum('dum'), .3)
        b += 1; t += beat
    if hasney:
        tn = t0 + 1.0; j = 4
        while tn < t1 - 3:
            j = int(np.clip(j + srng.choice([-1, 1, -2, 2]), 2, 7)); d = srng.choice([1.6, 2.4, 3.2])
            put(music, tn, ney(HZ(SC[j]), d, .1)); tn += d + srng.choice([.6, 1.4, 2.2])
# final resolve
for f in (62, 69, 74, 78): put(music, DUR - 2.2, pluck(HZ(f), 2.0, .3), .3)

# ------------------------------------------------------------------ effects
sfx = np.zeros(N)
def crowd(d, cheer=False):
    x = np.zeros(int(d * SR))
    for _ in range(int(d * 30)):
        f = rng.uniform(140, 420); ln = rng.uniform(.2, .7); n = int(ln * SR); t = tt(n)
        v = np.sin(2 * np.pi * f * (1 + (.25 if cheer else .05) * t / ln) * t) * np.sin(np.pi * t / ln) ** 2
        j = int(rng.uniform(0, max(.01, d - ln)) * SR); x[j:j + n] += v[:len(x) - j]
    x = band(x + band(noise(d), 300, 2500) * .6, 120, 3000)
    return fade(x, .4, .6)
for c in cues:
    t0, ty, d, g = c['t'], c['type'], c.get('dur', 1.0), c.get('g', 1.0)
    n = int(round(d * SR))
    if ty == 'whoosh':
        x = noise(.45); x = band(x, 300, 3500) * np.sin(np.pi * tt(len(x)) / .45) ** 2; put(sfx, t0, x, .3)
    elif ty == 'rise':
        x = band(noise(d), 250, 2600) * (tt(n) / d) ** 1.7 * np.clip((d - tt(n)) / .06, 0, 1); put(sfx, t0, x, .22 * g)
    elif ty in ('lock', 'ping'):
        nb = int(.8 * SR); t = tt(nb)
        x = sum(np.sin(2 * np.pi * f * t) * env_ad(nb, .0005, dc) * a for f, dc, a in [(880, .25, .8), (1760, .15, .4), (2640, .1, .3)])
        if ty == 'lock': x = x * .4 + np.sin(2 * np.pi * 150 * t) * env_ad(nb, .001, .05)
        put(sfx, t0, x, .35 * g)
    elif ty == 'gong':
        nb = int(3.5 * SR); t = tt(nb)
        x = sum(np.sin(2 * np.pi * f * t * (1 + .002 * np.sin(2 * np.pi * 3 * t))) * env_ad(nb, .003, dc) * a for f, dc, a in [(110, 1.4, 1), (164, 1.0, .6), (231, .8, .5), (347, .6, .35), (529, .4, .25)])
        put(sfx, t0, x, .45 * g)
    elif ty == 'wind':
        x = band(noise(d), 200, 1400); x *= (.55 + .45 * np.sin(2 * np.pi * .7 * tt(len(x)))); put(sfx, t0, fade(x, .6, .6), .2 * g)
    elif ty == 'boom':
        nb = int(1.4 * SR); t = tt(nb)
        x = np.sin(2 * np.pi * (48 + 30 * np.exp(-t * 8)) * t) * env_ad(nb, .003, .4) + band(noise(1.4), 60, 400) * env_ad(nb, .002, .12) * .4
        put(sfx, t0, x, .7 * g)
    elif ty in ('scrape', 'rubble', 'pick', 'cloth', 'sand', 'coins', 'pen'):
        if ty == 'pick':
            nb = int(.3 * SR); x = band(noise(.3), 1500, 6000) * env_ad(nb, .0005, .02) + np.sin(2 * np.pi * 2100 * tt(nb)) * env_ad(nb, .001, .05) * .4; put(sfx, t0, x, .25 * g); continue
        if ty == 'coins':
            for _ in range(14):
                nb = int(.3 * SR); f = rng.uniform(2500, 5000); put(sfx, t0 + rng.uniform(0, .9), np.sin(2 * np.pi * f * tt(nb)) * env_ad(nb, .0005, .06), .18)
            continue
        dd = {'scrape': 1.2, 'rubble': 1.6, 'cloth': d, 'sand': d, 'pen': .8}[ty]
        lo, hi, gg = {'scrape': (1800, 5000, .22), 'rubble': (80, 1200, .5), 'cloth': (600, 4000, .15), 'sand': (2500, 9000, .15), 'pen': (2500, 9000, .1)}[ty]
        x = band(noise(dd), lo, hi)
        if ty == 'rubble':
            for _ in range(18): j = int(rng.uniform(0, dd - .1) * SR); x[j:j + 2000] += rng.standard_normal(2000) * np.exp(-np.arange(2000) / 300) * 2
        x *= (.5 + .5 * np.abs(np.sin(2 * np.pi * (2.5 if ty != 'sand' else .8) * tt(len(x)))))
        put(sfx, t0, fade(x, .1, .3), gg * g)
    elif ty == 'shimmer':
        nb = int(2.4 * SR); t = tt(nb)
        x = sum(np.sin(2 * np.pi * f * t) * env_ad(nb, .01 + i * .06, .9) for i, f in enumerate([1174.7, 1480, 1760, 2349.3])) / 4
        put(sfx, t0, x, .2)
    elif ty == 'crowd': put(sfx, t0, crowd(d, g > .7), .35 * g)
    elif ty == 'drone': put(sfx, t0, pad(55, d, .5), .35 * g)
    elif ty == 'splash':
        x = band(noise(.8), 500, 6000) * env_ad(int(.8 * SR), .005, .18); put(sfx, t0, x, .3)
    elif ty == 'water':
        x = band(noise(d), 150, 1600) * (.6 + .4 * np.sin(2 * np.pi * .35 * tt(n))); put(sfx, t0, fade(x, .8, 1.0), .25 * g)
    elif ty == 'night':
        x = np.zeros(n)
        for _ in range(int(d * 3)):           # crickets
            j = int(rng.uniform(0, max(.1, d - .3)) * SR); nb = int(.25 * SR); t = tt(nb)
            x[j:j + nb] += (np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 30 * t) > 0) * np.sin(np.pi * t / .25))[:n - j]
        put(sfx, t0, fade(x + band(noise(d), 100, 600) * .3, 1, 1), .06)
    elif ty == 'steps':
        for k in range(int(d / .32)):
            nb = int(.12 * SR); put(sfx, t0 + k * .32, band(noise(.12), 200, 2500) * env_ad(nb, .002, .03), .35 * g)
    elif ty in ('march', 'gallop'):
        per = .5 if ty == 'march' else .19
        for k in range(int(d / per)):
            nb = int(.15 * SR); t = tt(nb); s = band(noise(.15), 80, 1200) * env_ad(nb, .002, .04) + np.sin(2 * np.pi * 90 * t) * env_ad(nb, .002, .05) * .6
            put(sfx, t0 + k * per + (per * .4 if ty == 'gallop' and k % 2 else 0), s, .4 if ty == 'march' else .5)
        if ty == 'gallop': put(sfx, t0, fade(band(noise(d), 100, 900), .5, .5), .12)
    elif ty == 'horse':
        nb = int(1.0 * SR); t = tt(nb); f = 600 + 300 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 2)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(nb, .05, .35) + band(noise(1.0), 800, 3000) * env_ad(nb, .05, .3) * .5
        put(sfx, t0, x, .25)
    elif ty == 'arrow':
        nb = int(.35 * SR); t = tt(nb); x = band(noise(.35), 2000, 7000) * np.sin(np.pi * t / .35) ** 2; x[-3000:] += np.sin(2 * np.pi * 180 * tt(3000)) * np.exp(-tt(3000) * 60)
        put(sfx, t0, x, .35)
    elif ty == 'stab':
        nb = int(.5 * SR); x = band(noise(.5), 300, 3000) * env_ad(nb, .002, .06) + np.sin(2 * np.pi * 80 * tt(nb)) * env_ad(nb, .002, .1); put(sfx, t0, x, .5)
    elif ty == 'beep':
        for k in range(int(d / .8)):
            nb = int(.08 * SR); put(sfx, t0 + k * .8, np.sin(2 * np.pi * 1320 * tt(nb)) * np.sin(np.pi * tt(nb) / .08), .12)
        put(sfx, t0, fade(band(noise(d), 60, 300), .5, .5), .15)
    elif ty == 'sting':
        nb = int(1.6 * SR); t = tt(nb); x = sum(np.sin(2 * np.pi * f * t) for f in (311, 330, 622)) / 3 * env_ad(nb, .005, .6); put(sfx, t0, x, .35)
    elif ty == 'squelch':
        nb = int(.6 * SR); t = tt(nb); x = band(noise(.6), 200, 1500) * env_ad(nb, .01, .15) * (1 + np.sin(2 * np.pi * 14 * t)); put(sfx, t0, x, .25)
    elif ty == 'heart':
        for k in range(int(d / .8)):
            for o, a in ((0, .6), (.2, .4)):
                nb = int(.25 * SR); put(sfx, t0 + k * .8 + o, np.sin(2 * np.pi * 55 * tt(nb)) * env_ad(nb, .005, .07), a)
    elif ty == 'roar':
        nb = int(2.0 * SR); t = tt(nb); f = 90 + 30 * np.sin(2 * np.pi * 7 * t)
        x = (np.sin(2 * np.pi * np.cumsum(f) / SR) * .6 + band(noise(2.0), 100, 1500)) * env_ad(nb, .08, .7); put(sfx, t0, x, .7)

# ------------------------------------------------------------------ mix: voice on top, music ducked under it
voice = load(story / 'voice' / 'voice.wav'); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
win = int(.05 * SR); ve = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, mode='same'))
active = np.convolve((ve > .02).astype(float), np.ones(int(.25 * SR)) / int(.25 * SR), mode='same')
duck = 1 - .45 * np.clip(active, 0, 1)
def rms(x): return np.sqrt(np.mean(x[np.abs(x) > 1e-5] ** 2)) if np.any(np.abs(x) > 1e-5) else 1
vr = rms(voice)
music *= (vr / rms(music)) * 10 ** (-18 / 20)
sfx *= (vr / max(rms(sfx), 1e-6)) * 10 ** (-15 / 20)
mix = voice + music * duck + sfx
fl = int(1.0 * SR); mix[-fl:] *= np.linspace(1, 0, fl)
out = story / 'audio'
save(out / 'music.wav', music * duck); save(out / 'sfx.wav', sfx)
save(out / 'premix.wav', mix / max(1e-6, np.abs(mix).max()) * .7)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(out / 'premix.wav'), '-af', 'loudnorm=I=-14:TP=-2.3:LRA=11,aresample=48000', str(out / 'mix.wav')], check=True)
print('OK mix.wav', round(DUR, 2), 's')
