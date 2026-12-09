# mix.py — Arkhain Part 1: a dark medieval score (D minor, slow), ambiences per place and the effects from the cues.
#   node render.mjs arkhain-01 --cues   then   python stories/arkhain-01/mix.py stories/arkhain-01
# Same contract as engine/audio/mix.py: reads voice/voice.wav + audio/cues.json, writes audio/mix.wav (+ stems).
# Score: low drones and bowed-string pads; a plucked lute over the home scenes; taiko-like drums in the change and the
# fight; a wordless choir at the transformation; ambiences: crackling fire (hook, house), drips (mine), night wind
# and crickets (forest). The voice gets an echo on "Use my power."
import sys, json, subprocess, pathlib
import numpy as np

SR = 48000
story = pathlib.Path(sys.argv[1])
cj = json.load(open(story / 'audio' / 'cues.json', encoding='utf-8'))
DUR = cj['DUR']; N = int(round(DUR * SR)); cues = cj['cues']
rng = np.random.default_rng(7)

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
    if i < 0: x = x[-i:]; i = 0
    if j > i: buf[i:j] += x[:j - i] * g
def noise(d): return rng.standard_normal(max(1, int(round(d * SR))))
def tt(n): return np.arange(n) / SR
def saw(f, n, det=(1, 1.004, .996)): t = tt(n); return sum(((t * f * d) % 1) * 2 - 1 for d in det) / len(det)
def fadeio(n, a, b): t = tt(n); d = n / SR; return np.minimum(1, np.minimum(t / max(a, 1e-3), (d - t) / max(b, 1e-3))).clip(0)
HZ = lambda m: 440 * 2 ** ((m - 69) / 12)

# ------------------------------------------------------------------ instruments
def strings(notes, dur, amp=.1, lo=80, hi=1500, att=1.6):        # bowed pad: detuned saws, slow swell, a little vibrato
    n = int(round(dur * SR)); t = tt(n); x = np.zeros(n)
    for m in notes:
        f = HZ(m) * (1 + .003 * np.sin(2 * np.pi * 5.2 * t + m)); ph = np.cumsum(f) / SR
        x += sum(((ph * d) % 1) * 2 - 1 for d in (1, 1.005, .995)) / 3
    return band(x, lo, hi) * amp * fadeio(n, att, 1.2)
def drone(m, dur, amp=.12):
    n = int(round(dur * SR)); t = tt(n); f = HZ(m)
    x = np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.003 * t) + .25 * np.sin(2 * np.pi * f * 3 * t)
    return x * amp * (.85 + .15 * np.sin(2 * np.pi * .1 * t)) * fadeio(n, 2, 2)
def choir(notes, dur, amp=.08):                                   # "aah": harmonic stacks through two vowel formants
    n = int(round(dur * SR)); t = tt(n); x = np.zeros(n)
    for m in notes:
        for v in (1, 1.006, .994):
            f = HZ(m) * v * (1 + .004 * np.sin(2 * np.pi * 5.5 * t + v * 9)); ph = 2 * np.pi * np.cumsum(f) / SR
            for h in range(1, 12): x += np.sin(ph * h) / h
    x = band(x, 600, 1300) + .6 * band(x, 200, 900)
    return x / max(1e-6, np.abs(x).max()) * amp * fadeio(n, 1.5, 1.5)
def lute(m, dur=1.4, amp=.25):                                    # plucked: a bright attack that darkens
    n = int(round(dur * SR)); t = tt(n); f = HZ(m)
    x = sum(np.sin(2 * np.pi * f * h * t) * np.exp(-t * (2.5 + h * 1.6)) / h for h in range(1, 8))
    return x * env_ad(n, .002, dur) * amp
def drum(f0=55, d=.9, amp=.8):                                    # big frame/taiko drum
    n = int(round(d * SR)); t = tt(n)
    x = np.sin(2 * np.pi * (f0 + 70 * np.exp(-t * 30)) * t) * env_ad(n, .002, d * .35) + band(noise(d), 80, 900)[:n] * env_ad(n, .001, .05) * .5
    return x * amp
def sub(f, d=.3, amp=.6):
    n = int(round(d * SR)); return np.sin(2 * np.pi * f * tt(n)) * env_ad(n, .004, d * .45) * amp

D2, F2, A2, Bb2, C3, D3, E3, F3, G3, A3, Bb3, C4, D4, E4, F4, A4 = 38, 41, 45, 46, 48, 50, 52, 53, 55, 57, 58, 60, 62, 64, 65, 69
sec = sorted([(c['t'], c['name']) for c in cues if c['type'] == 'section'])
def span(i): return sec[i][0], (sec[i + 1][0] if i + 1 < len(sec) else DUR)
def section(t):
    s = 'hook'
    for t0, n in sec:
        if t >= t0: s = n
    return s

music = np.zeros(N)
CH = {'hook': [D3, F3, A3], 'home': [D3, F3, A3, C4], 'mine': [D3, F3, Bb3], 'shard': [D3, E3 + 1, A3], 'pain': [D3, F3, Bb3],
      'wake': [D3, F3, A3], 'road': [D3, F3, A3], 'threat': [D3, E3 + 1, Bb3], 'change': [D3, F3, Bb3], 'fight': [D3, F3, A3],
      'silence': [D3, F3, A3], 'return': [Bb2 + 12, D4, F4], 'house': [F3, A3, C4], 'night': [D3, F3, A3], 'end': [D3, F3, Bb3]}
for i, (t0, n) in enumerate(sec):
    a, b = span(i); d = b - a + 1.2
    put(music, a, drone(D2, d, .1 if n not in ('home', 'house', 'return') else .05))
    put(music, a, strings(CH[n], d, .07 if n not in ('fight', 'change') else .1))
    if n in ('change', 'end', 'hook'): put(music, a, choir([D4, F4, A4] if n != 'end' else [D4, F4, A4 - 1], d, .07 if n != 'hook' else .05))
# the lute over home and house: a slow D minor figure
fig = [D3, A3, D4, F4, E4, D4, A3, F3]
for name, gain in (('home', .2), ('house', .16), ('return', .12)):
    for i, (t0, n) in enumerate(sec):
        if n != name: continue
        a, b = span(i); t = a + .4; k = 0
        while t < b - .4: put(music, t, lute(fig[k % 8] + (0 if name != 'house' else 3)), gain); t += .43; k += 1
# drums: a heartbeat-like pulse in the threat, a building roll in the change, a driving pattern in the fight
for i, (t0, n) in enumerate(sec):
    a, b = span(i)
    if n == 'threat':
        t = a
        while t < b: put(music, t, drum(48, .8, .5)); t += 1.2
    if n == 'change':
        t = a; k = 0
        while t < b:
            prog = (t - a) / (b - a); put(music, t, drum(50, .7, .35 + .5 * prog)); t += max(.18, .9 - prog * .75); k += 1
    if n == 'fight':
        bt = 60 / 96; t = a; k = 0
        while t < b - .2:
            pat = [1, 0, .5, 0, .8, .4, .5, 0][k % 8]
            if pat: put(music, t, drum(55 if k % 4 == 0 else 70, .6, .7 * pat))
            if k % 2 == 1: put(music, t, band(noise(.05), 3000, 9000) * env_ad(int(.05 * SR), .001, .015), .15)
            t += bt / 2; k += 1
    if n == 'hook':
        for tk in (a + .05, a + 1.2, a + 2.4): put(music, tk, drum(45, 1.2, .8))
put(music, sec[-1][0], drone(D2 - 12 + 12, DUR - sec[-1][0], .08))

# ------------------------------------------------------------------ ambiences
amb = np.zeros(N)
def crackle(d, dens=30):
    n = int(round(d * SR)); x = band(noise(d), 200, 1200)[:n] * .15
    for _ in range(int(d * dens)):
        ts = rng.uniform(0, d - .02); ns = int(.012 * SR); put(x, ts, band(noise(.012), 1500, 8000)[:ns] * env_ad(ns, .0003, .003), rng.uniform(.3, 1))
    return x * fadeio(n, .4, .4)
def drips(d):
    n = int(round(d * SR)); x = band(noise(d), 100, 400)[:n] * .1
    for _ in range(int(d * 1.2)):
        ts = rng.uniform(0, d - .3); ns = int(.25 * SR); f = rng.uniform(900, 1600)
        put(x, ts, np.sin(2 * np.pi * (f + 500 * np.exp(-tt(ns) * 40)) * tt(ns)) * env_ad(ns, .001, .05), .5)
    return x * fadeio(n, .5, .5)
def night(d):
    n = int(round(d * SR)); t = tt(n)
    x = band(noise(d), 120, 700)[:n] * (.6 + .4 * np.sin(2 * np.pi * .13 * t)) * .5
    cr = np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 28 * t) > .3) * ((t * .9) % 1 < .5) * .05
    return (x + cr) * fadeio(n, .8, .8)
for i, (t0, n) in enumerate(sec):
    a, b = span(i); d = b - a + .3
    if n in ('hook',): put(amb, a, crackle(d, 60), 1.2)
    if n in ('house', 'night', 'end'): put(amb, a, crackle(d, 18), .7)
    if n in ('mine', 'shard', 'pain', 'wake'): put(amb, a, drips(d), 1)
    if n in ('road', 'threat', 'change', 'fight', 'silence', 'return'): put(amb, a, night(d), 1 if n != 'fight' else .6)

# ------------------------------------------------------------------ effects
sfx = np.zeros(N); echo = []
for c in cues:
    t0, ty, d, g = c['t'], c['type'], c.get('dur', 1.0), c.get('g', 1.0)
    n = int(round(d * SR))
    if ty == 'boom':
        nb = int(round(1.8 * SR)); t = tt(nb)
        x = np.sin(2 * np.pi * (34 + 45 * np.exp(-t * 6)) * t) * env_ad(nb, .002, .6) + band(noise(1.8), 40, 700)[:nb] * env_ad(nb, .002, .2) * .6
        put(sfx, t0, x, .9 * g)
    elif ty == 'pick':                                            # iron on rock: a clack and a short ring
        nb = int(.4 * SR); t = tt(nb)
        x = band(noise(.4), 1500, 9000)[:nb] * env_ad(nb, .0005, .015) * 1.2 + sum(np.sin(2 * np.pi * f * t) * env_ad(nb, .001, .07) * a for f, a in [(2300, .3), (3550, .2)])
        x += band(noise(.4), 100, 800)[:nb] * env_ad(nb, .001, .05) * .6; put(sfx, t0, x, .45)
    elif ty == 'hit':                                             # a punch on a body: thud and slap
        nb = int(.5 * SR); t = tt(nb)
        x = np.sin(2 * np.pi * (60 + 120 * np.exp(-t * 40)) * t) * env_ad(nb, .001, .12) + band(noise(.5), 600, 4000)[:nb] * env_ad(nb, .0005, .02) * .8
        put(sfx, t0, x, .8)
    elif ty == 'thud':
        nb = int(.6 * SR); t = tt(nb)
        x = np.sin(2 * np.pi * (45 + 60 * np.exp(-t * 25)) * t) * env_ad(nb, .002, .15) + band(noise(.6), 100, 1500)[:nb] * env_ad(nb, .002, .08) * .7
        put(sfx, t0, x, .7)
    elif ty == 'slash':                                           # a blade through air
        nb = int(.35 * SR); t = tt(nb); x = band(noise(.35), 1500, 9000)[:nb] * np.sin(np.pi * t / .35) ** 3
        put(sfx, t0, x, .6)
    elif ty == 'whoosh':
        nb = int(.45 * SR); x = band(noise(.45), 250, 3000)[:nb] * np.sin(np.pi * tt(nb) / .45) ** 2; put(sfx, t0, x, .35 * g)
    elif ty == 'shimmer':                                         # the shard: a thin glassy chord that breathes
        t = tt(n); x = sum(np.sin(2 * np.pi * f * t + np.sin(2 * np.pi * 3 * t)) * a for f, a in [(880, .3), (1318, .2), (1760, .15), (2637, .1)])
        put(sfx, t0, x * (.6 + .4 * np.sin(2 * np.pi * 1.5 * t)) * fadeio(n, .6, .8), .25)
    elif ty == 'sink':                                            # it enters his chest: a reversed swell, then a low blow
        nb = int(1.2 * SR); t = tt(nb); sw = band(noise(1.2), 300, 6000)[:nb] * (t / 1.2) ** 3
        put(sfx, t0 - 1.1, sw, .5); put(sfx, t0, sub(40, 1.2, 1), .9); put(sfx, t0, band(noise(.6), 50, 400) * env_ad(int(round(.6 * SR)), .002, .15), .6)
    elif ty == 'growl':                                           # goblins: rough, low, gurgling
        t = tt(n); f = 85 + 25 * np.sin(2 * np.pi * 1.7 * t) + 10 * rng.standard_normal(n).cumsum() / np.sqrt(n)
        ph = np.cumsum(f) / SR; x = ((ph % 1) * 2 - 1) * (.6 + .4 * np.abs(np.sin(2 * np.pi * 9 * t)))
        x = band(x + band(noise(d), 200, 2000)[:n] * .4, 70, 1800); put(sfx, t0, x * fadeio(n, .1, .3), .35 * g)
    elif ty == 'roar':                                            # the armoured roar: deep growl + distorted noise
        t = tt(n); f = 70 + 30 * np.sin(2 * np.pi * .6 * t); ph = np.cumsum(f) / SR
        x = np.tanh(3 * (((ph % 1) * 2 - 1) + band(noise(d), 100, 2500)[:n] * .8)); x = band(x, 50, 3000)
        put(sfx, t0, x * fadeio(n, .08, .6), .7 * g)
    elif ty == 'rustle':
        x = band(noise(d), 1500, 7000)[:n] * np.abs(np.sin(2 * np.pi * 3.3 * tt(n))) ** 2; put(sfx, t0, x * fadeio(n, .2, .4), .25)
    elif ty == 'rumble':                                          # the change: a rising low rumble and creaks
        t = tt(n); x = band(noise(d), 25, 160)[:n] * (t / d) ** 1.5 * 2
        x += np.sin(2 * np.pi * np.cumsum(40 + 60 * (t / d) ** 2) / SR) * (t / d) ** 2 * .5; put(sfx, t0, x * fadeio(n, .5, .2), .7)
    elif ty == 'door':                                            # a wooden door creaks open
        nb = int(1.1 * SR); t = tt(nb); f = 260 + 160 * np.sin(np.pi * t / 1.1)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (np.sin(2 * np.pi * 31 * t) > 0) * .4 + band(noise(1.1), 400, 2500)[:nb] * .1
        put(sfx, t0, x * fadeio(nb, .05, .3), .35)
    elif ty == 'heart':
        bt = .86
        for k in range(int(d / bt)):
            for dt, a in [(0, 1), (.22, .6)]: put(sfx, t0 + k * bt + dt, sub(50, .2, 1) + sub(36, .2, .6), .6 * a * g)
    elif ty == 'echo': echo.append((t0, d))

# ------------------------------------------------------------------ mix: voice on top, music ducked under it
voice = load(story / 'voice' / 'voice.wav'); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
for t0, d in echo:                                                # "Use my power.": the voice from deep inside his mind
    i, j = int(t0 * SR), int((t0 + d) * SR); seg = voice[i:j].copy(); tail = np.zeros(len(seg) + int(2.5 * SR)); tail[:len(seg)] += seg
    for k, (dl, a) in enumerate([(.13, .55), (.27, .4), (.42, .3), (.6, .2), (.82, .12)]):
        o = int(dl * SR); tail[o:o + len(seg)] += band(seg, 150, 2500 - k * 300) * a
    sub_oct = band(seg, 60, 300) * .5; tail[:len(seg)] += sub_oct
    voice[i:i + len(tail)] = (voice[i:i + len(tail)] * 0 + tail[:len(voice[i:i + len(tail)])])
win = int(round(.05 * SR)); ve = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, mode='same'))
active = np.convolve((ve > .02).astype(float), np.ones(int(round(.25 * SR))) / int(round(.25 * SR)), mode='same')
duck = 1 - .5 * np.clip(active, 0, 1)
def rms(x): return np.sqrt(np.mean(x[np.abs(x) > 1e-5] ** 2)) if np.any(np.abs(x) > 1e-5) else 1
vr = rms(voice)
music *= (vr / rms(music)) * 10 ** (-17 / 20)
amb *= (vr / rms(amb)) * 10 ** (-25 / 20)
h1 = int(next(t for t, n in sec if n == 'home') * SR); amb[:h1] *= np.linspace(.3, .45, h1)   # the opening's fire: quieter (user)
sfx *= (vr / max(rms(sfx), 1e-6)) * 10 ** (-12 / 20)
mix = voice + music * duck + amb * (1 - .3 * np.clip(active, 0, 1)) + sfx
fade = np.ones(N); fl = int(round(1.5 * SR)); fade[-fl:] = np.linspace(1, 0, fl); mix *= fade
out = story / 'audio'
save(out / 'music.wav', music * duck); save(out / 'sfx.wav', sfx); save(out / 'amb.wav', amb)
save(out / 'premix.wav', mix / max(1e-6, np.abs(mix).max()) * .7)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(out / 'premix.wav'), '-af', 'loudnorm=I=-14:TP=-2.3:LRA=11,aresample=48000', str(out / 'mix.wav')], check=True)
print('OK mix.wav', round(DUR, 2), 's')
