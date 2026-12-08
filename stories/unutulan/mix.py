# mix.py — this story's own score and effects (dark sci-fi, A minor, 90 bpm), synthesized with numpy, mixed under the voice.
#   python stories/unutulan/mix.py stories/unutulan
# Same contract as engine/audio/mix.py: reads voice/voice.wav + audio/cues.json, writes audio/mix.wav (+ stems).
# The engine's mix is an oud and frame-drum score for an Ottoman story; this one is synths, pulses and impacts.
import sys, json, subprocess, pathlib
import numpy as np

SR = 48000
story = pathlib.Path(sys.argv[1])
cj = json.load(open(story / 'audio' / 'cues.json', encoding='utf-8'))
DUR = cj['DUR']; N = int(round(DUR * SR)); cues = cj['cues']
rng = np.random.default_rng(11)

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
def saw(f, n, det=(1, 1.005, .995)): t = tt(n); return sum(((t * f * d) % 1) * 2 - 1 for d in det) / len(det)

# ------------------------------------------------------------------ instruments
def pad(freqs, dur, amp=.1, lo=60, hi=1200):
    n = int(round(dur * SR)); x = sum(saw(f, n) for f in freqs); x = band(x, lo, hi) * amp
    t = tt(n); return x * np.minimum(1, np.minimum(t / 1.0, (dur - t) / .8)).clip(0)
def sub(f, dur=.3, amp=.6):
    n = int(round(dur * SR)); t = tt(n); return np.sin(2 * np.pi * f * t) * env_ad(n, .004, dur * .45) * amp
def pluck(f, dur=.5, bright=2500):
    n = int(round(dur * SR)); return band(saw(f, n, (1, 1.003)), 80, bright) * env_ad(n, .002, dur * .35)
def kick():
    n = int(round(.5 * SR)); t = tt(n); return np.sin(2 * np.pi * (45 + 90 * np.exp(-t * 28)) * t) * env_ad(n, .001, .2)
def tick():
    return band(noise(.05), 5000, 12000) * env_ad(int(round(.05 * SR)), .0005, .012)

HZ = lambda m: 440 * 2 ** ((m - 69) / 12)        # midi -> Hz
A2, C3, D3, E3, F3, G3, A3, B3, C4, E4, A1, F2, D2 = 45, 48, 50, 52, 53, 55, 57, 59, 60, 64, 33, 41, 38
sec = sorted([(c['t'], c['name']) for c in cues if c['type'] == 'section'])
def section(t):
    s = 'hook'
    for t0, n in sec:
        if t >= t0: s = n
    return s
def sect_time(name): return next((t0 for t0, n in sec if n == name), DUR)

music = np.zeros(N)
beat = 60 / 90; eighth = beat / 2
chords = {'hook': [A2, C3, E3], 'city': [F2 + 12, A2, C3], 'rec': [D3, F3, A3], 'reveal': [A2, C3, E3], 'dark': [F2 + 12, A2, C3 + 1], 'end': [A2, C3, E3]}
for i, (t0, n) in enumerate(sec):
    t1 = sec[i + 1][0] if i + 1 < len(sec) else DUR
    put(music, t0, pad([HZ(m) for m in chords[n]] + [HZ(chords[n][0] - 12)], t1 - t0 + .6, .07 if n != 'dark' else .1))
arp = [A3, C4, E4, C4, B3, C4, E4, B3]
t = 0.0; k = 0
while t < DUR - .3:
    s = section(t); b = int(round(t / eighth))
    if s in ('hook', 'reveal', 'dark', 'end'): put(music, t, sub(HZ(A1 if s != 'dark' else A1 - 4 + 4), .28, .5 if s == 'hook' else .65))
    if s in ('hook', 'reveal', 'dark') and b % 4 == 0: put(music, t, kick(), .55 if s == 'dark' else .4)
    if s in ('hook', 'reveal', 'dark', 'end'): put(music, t, tick(), .12)
    if s == 'city' and b % 4 == 0: put(music, t, pluck(HZ(arp[k % 8] - 12), 1.2, 1400), .28); k += 1
    if s == 'rec' and b % 2 == 0: put(music, t, pluck(HZ([D3, F3, A3, F3][(b // 2) % 4]), .35, 3000), .22)
    if s in ('reveal', 'dark') and b % 2 == 1: put(music, t, pluck(HZ(arp[k % 8]), .3, 3800), .2); k += 1
    t += eighth
put(music, DUR - 2.6, pad([HZ(A3), HZ(C4), HZ(E4)], 2.6, .06, 200, 3000))     # the loop back: the hook's chord, up high

# ------------------------------------------------------------------ effects
sfx = np.zeros(N)
for c in cues:
    t0, ty, d, g = c['t'], c['type'], c.get('dur', 1.0), c.get('g', 1.0)
    n = int(round(d * SR))
    if ty == 'whoosh':
        x = noise(.5); x = band(x, 300, 4000) * np.sin(np.pi * tt(len(x)) / .5) ** 2; put(sfx, t0, x, .4)
    elif ty == 'rise':
        x = band(noise(d), 300, 5000) * (tt(n) / d) ** 2 * np.minimum(1, (d - tt(n)) / .05)
        x += np.sin(2 * np.pi * np.cumsum(200 + 900 * (tt(n) / d) ** 2) / SR) * (tt(n) / d) ** 2 * .3; put(sfx, t0, x, .35 * g)
    elif ty == 'boom':
        nb = int(round(1.6 * SR)); t = tt(nb)
        x = np.sin(2 * np.pi * (38 + 40 * np.exp(-t * 7)) * t) * env_ad(nb, .002, .5) + band(noise(1.6), 50, 600) * env_ad(nb, .002, .15) * .5
        put(sfx, t0, x, .75 * g)
    elif ty == 'crack':                          # glass: sharp clicks, then a thin ring
        nb = int(round(.9 * SR)); t = tt(nb)
        x = band(noise(.9), 2500, 12000)[:nb] * env_ad(nb, .0003, .02) * 1.4
        for k in range(5): put(x, .015 * k + rng.uniform(0, .01), band(noise(.03), 3000, 12000) * env_ad(int(round(.03 * SR)), .0002, .006), .8)
        x += sum(np.sin(2 * np.pi * f * t) * env_ad(nb, .001, .25) * a for f, a in [(3150, .25), (4720, .18), (6210, .12)])
        put(sfx, t0, x, .55)
    elif ty == 'glitch':                         # digital static: chopped, bit-crushed bursts
        x = np.zeros(n)
        for _ in range(int(d * 14)):
            ts = rng.uniform(0, max(.01, d - .08)); ns = int(rng.uniform(.02, .08) * SR)
            s = np.round(band(noise(ns / SR), 400, 7000) * 4) / 4 * np.sin(2 * np.pi * rng.uniform(80, 900) * tt(ns))
            j = int(round(ts * SR)); x[j:j + ns] += s[:max(0, min(ns, n - j))]
        put(sfx, t0, x, .3)
    elif ty == 'hiss':                           # steam from the pod
        x = band(noise(d), 2500, 10000) * np.exp(-tt(n) / (d * .5)) * np.minimum(1, tt(n) / .03); put(sfx, t0, x, .35)
    elif ty == 'wind':
        x = band(noise(d), 150, 900) * (.55 + .45 * np.sin(2 * np.pi * .23 * tt(n))) * np.minimum(1, np.minimum(tt(n) / 1, (d - tt(n)) / 1)).clip(0); put(sfx, t0, x, .14)
    elif ty == 'chitter':                        # the creatures: dry clicky chatter
        x = np.zeros(n)
        for _ in range(int(d * 45)):
            ts = rng.uniform(0, d - .03); ns = int(round(.018 * SR)); f = rng.uniform(1800, 4200)
            s = np.sin(2 * np.pi * f * tt(ns)) * env_ad(ns, .0005, .004) + band(noise(.018), 2000, 8000) * env_ad(ns, .0003, .003) * .6
            j = int(round(ts * SR)); x[j:j + ns] += s[:max(0, min(ns, n - j))]
        put(sfx, t0, x * np.minimum(1, np.minimum(tt(n) / .2, (d - tt(n)) / .3)).clip(0), .3)
    elif ty == 'tape':                           # the old recording: mains hum and tape hiss
        x = (np.sin(2 * np.pi * 60 * tt(n)) * .5 + np.sin(2 * np.pi * 120 * tt(n)) * .25) * .3 + band(noise(d), 3000, 9000) * .12
        put(sfx, t0, x * np.minimum(1, np.minimum(tt(n) / .15, (d - tt(n)) / .15)).clip(0), .3)
    elif ty == 'hum':                            # the lab
        x = (np.sin(2 * np.pi * 55 * tt(n)) + .4 * np.sin(2 * np.pi * 110.4 * tt(n))) * .25 + band(noise(d), 200, 500) * .1
        put(sfx, t0, x * np.minimum(1, np.minimum(tt(n) / .3, (d - tt(n)) / .3)).clip(0), .25)
    elif ty == 'heart':                          # two thumps per beat at 66 bpm
        bt = 60 / 66
        for k in range(int(d / bt)):
            for dt, a in [(0, 1), (.2, .6)]: put(sfx, t0 + k * bt + dt, sub(52, .18, 1) + sub(38, .18, .6), .5 * a)
    elif ty == 'drain':                          # memories leaving: a falling, wavering tone with sparkles
        t = tt(n); f = 1400 * np.exp(-t / max(d, .3) * 1.4) + 220
        x = np.sin(2 * np.pi * np.cumsum(f * (1 + .02 * np.sin(2 * np.pi * 7 * t))) / SR) * .3 * np.minimum(1, np.minimum(t / .2, (d - t) / .3)).clip(0)
        for _ in range(int(d * 10)):
            ts = rng.uniform(0, d - .2); ns = int(round(.15 * SR)); put(x, ts, np.sin(2 * np.pi * rng.uniform(2000, 4000) * tt(ns)) * env_ad(ns, .002, .04), .3)
        put(sfx, t0, x, .3)

# ------------------------------------------------------------------ mix: voice on top, music ducked under it
voice = load(story / 'voice' / 'voice.wav'); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
win = int(round(.05 * SR)); ve = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, mode='same'))
active = np.convolve((ve > .02).astype(float), np.ones(int(round(.25 * SR))) / int(round(.25 * SR)), mode='same')
duck = 1 - .45 * np.clip(active, 0, 1)
def rms(x): return np.sqrt(np.mean(x[np.abs(x) > 1e-5] ** 2)) if np.any(np.abs(x) > 1e-5) else 1
vr = rms(voice)
music *= (vr / rms(music)) * 10 ** (-17 / 20)
sfx *= (vr / max(rms(sfx), 1e-6)) * 10 ** (-15 / 20)
mix = voice + music * duck + sfx
fade = np.ones(N); fl = int(round(.3 * SR)); fade[-fl:] = np.linspace(1, 0, fl); mix *= fade
out = story / 'audio'
save(out / 'music.wav', music * duck); save(out / 'sfx.wav', sfx)
save(out / 'premix.wav', mix / max(1e-6, np.abs(mix).max()) * .7)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(out / 'premix.wav'), '-af', 'loudnorm=I=-14:TP=-2.3:LRA=11,aresample=48000', str(out / 'mix.wav')], check=True)
print('OK mix.wav', round(DUR, 2), 's')
