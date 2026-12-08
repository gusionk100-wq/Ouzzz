# mix.py — the channel intro's own score and effects (cheerful: plucked chords, glockenspiel, a light beat), numpy only.
#   python stories/tanitim/mix.py stories/tanitim
# Same contract as engine/audio/mix.py: reads voice/voice.wav + audio/cues.json, writes audio/mix.wav (+ stems).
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
    if 0 <= i < len(buf) and j > i: buf[i:j] += x[:j - i] * g
def noise(d): return rng.standard_normal(max(1, int(round(d * SR))))
def tt(n): return np.arange(n) / SR
HZ = lambda m: 440 * 2 ** ((m - 69) / 12)

# ------------------------------------------------------------------ instruments
def pluck(f, dur=.9, amp=.3, bright=.5):          # Karplus-Strong: a ukulele-ish string
    n = int(round(dur * SR)); p = max(2, int(round(SR / f)))
    buf = band(rng.uniform(-1, 1, p * 4), 80, 2000 + 6000 * bright)[:p].copy(); out = np.zeros(n)
    for i in range(n):
        v = buf[i % p]; out[i] = v; buf[i % p] = .5 * (v + buf[(i + 1) % p]) * .996
    return out * amp * np.minimum(1, (dur - tt(n)) / .05).clip(0)
def glock(f, dur=1.2, amp=.25):
    n = int(round(dur * SR)); t = tt(n)
    return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 8) + .2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 14)) * env_ad(n, .001, .35) * amp
def kick(amp=.8):
    n = int(round(.3 * SR)); t = tt(n); return np.sin(2 * np.pi * (50 + 90 * np.exp(-t * 30)) * t) * env_ad(n, .001, .1) * amp
def clap(amp=.4):
    n = int(round(.2 * SR)); x = band(noise(.2), 900, 6000)
    e = sum(env_ad(n, .0005, .008) * (tt(n) > k * .01) for k in range(3)) + env_ad(n, .001, .06) * .6
    return x * e * amp
def shaker(amp=.12):
    n = int(round(.08 * SR)); return band(noise(.08), 5000, 12000) * env_ad(n, .01, .02) * amp
def bass(f, dur, amp=.35):
    n = int(round(dur * SR)); t = tt(n); return (np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)) * env_ad(n, .005, dur * .6) * amp

BPM = 112; B = 60 / BPM
sec = sorted([(c['t'], c['name']) for c in cues if c['type'] == 'section'])
music = np.zeros(N)
# I - V - vi - IV in C, one chord per bar, ukulele strum on 1, 2+, 3, 4 (down-up feel)
prog = [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]]
roots = [48, 43, 45, 41]
bar = 0; t = 0.0
while t < DUR - .2:
    ch = prog[bar % 4]
    for beat, g in [(0, 1), (1.5, .7), (2, .85), (3, .7)]:
        tb = t + beat * B
        if tb >= DUR: break
        for k, m in enumerate(ch): put(music, tb + k * .012, pluck(HZ(m), .8, .16 * g, .55))
    put(music, t, bass(HZ(roots[bar % 4]), 4 * B * .95), 1)
    t += 4 * B; bar += 1
# the beat: from "Burası" on (the name), lighter while she lists the topics, a fill before the end
t_name = next(a for a, n in sec if n == 'name'); t_end = next(a for a, n in sec if n == 'end')
k = 0
while k * B < DUR - .2:
    tb = k * B
    if tb > t_name - .05:
        if k % 4 in (0, 2): put(music, tb, kick(), .9)
        if k % 4 in (1, 3): put(music, tb, clap(), .8)
    put(music, tb + B / 2, shaker(), 1); put(music, tb, shaker(.07), 1)
    k += 1
# glockenspiel hook over the intro, at the name and at the end
mel = [76, 79, 81, 79, 76, 74, 72, 74]
for t0, nb in [(0.0, 8), (t_name, 8), (t_end, 12)]:
    for i in range(nb): put(music, t0 + i * B / 2, glock(HZ(mel[i % 8])), .9)
# a little ending hit
put(music, DUR - 1.3, glock(HZ(84), 1.3, .3)); put(music, DUR - 1.3, kick(), .9)
for m in prog[0]: put(music, DUR - 1.3, pluck(HZ(m), 1.2, .2, .6))
music[int((DUR - .1) * SR):] = 0
# ------------------------------------------------------------------ effects
sfx = np.zeros(N)
for c in cues:
    t0, ty, g = c['t'], c['type'], c.get('g', 1.0)
    if ty == 'whoosh':
        x = noise(.4); x = band(x, 500, 6000) * np.sin(np.pi * tt(len(x)) / .4) ** 2; put(sfx, t0, x, .22)
    elif ty == 'pop':                             # a bubble pop
        n = int(round(.12 * SR)); tq = tt(n); x = np.sin(2 * np.pi * np.cumsum(400 + 900 * tq / .12) / SR) * env_ad(n, .001, .03); put(sfx, t0, x, .5)
    elif ty == 'sparkle':                         # a run of tiny bells upward
        for i, m in enumerate([84, 88, 91, 96, 100]): put(sfx, t0 + i * .05, glock(HZ(m), .6, .2), .7)
    elif ty == 'boing':                           # a cartoon spring
        n = int(round(.5 * SR)); tq = tt(n); f = 220 + 160 * np.sin(2 * np.pi * 9 * tq) * np.exp(-tq * 5)
        put(sfx, t0, np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(n, .003, .18), .55)
    elif ty == 'click':
        n = int(round(.04 * SR)); put(sfx, t0, band(noise(.04), 1500, 8000) * env_ad(n, .0003, .006), .9)
    elif ty == 'bell':                            # the notification bell: ding-ding
        for dt in (0, .14): put(sfx, t0 + dt, glock(HZ(93), .8, .3) + glock(HZ(100), .8, .12), .8)
    elif ty == 'confetti':                        # party popper: a crack and a fizz
        n = int(round(.9 * SR)); x = band(noise(.9), 2000, 10000) * env_ad(n, .002, .25) * .5
        put(x, 0, band(noise(.05), 500, 5000) * env_ad(int(round(.05 * SR)), .0003, .012) * 3, 1); put(sfx, t0, x, .7)

# ------------------------------------------------------------------ mix: voice on top, music ducked under it
voice = load(story / 'voice' / 'voice.wav'); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
win = int(round(.05 * SR)); ve = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, mode='same'))
active = np.convolve((ve > .02).astype(float), np.ones(int(round(.25 * SR))) / int(round(.25 * SR)), mode='same')
duck = 1 - .4 * np.clip(active, 0, 1)
def rms(x): return np.sqrt(np.mean(x[np.abs(x) > 1e-5] ** 2)) if np.any(np.abs(x) > 1e-5) else 1
vr = rms(voice)
music *= (vr / rms(music)) * 10 ** (-16 / 20)
sfx *= (vr / max(rms(sfx), 1e-6)) * 10 ** (-12 / 20)
mix = voice + music * duck + sfx
fade = np.ones(N); fl = int(round(.25 * SR)); fade[-fl:] = np.linspace(1, 0, fl); mix *= fade
out = story / 'audio'; out.mkdir(exist_ok=True)
save(out / 'music.wav', music * duck); save(out / 'sfx.wav', sfx)
save(out / 'premix.wav', mix / max(1e-6, np.abs(mix).max()) * .7)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(out / 'premix.wav'), '-af', 'loudnorm=I=-14:TP=-2.3:LRA=11,aresample=48000', str(out / 'mix.wav')], check=True)
print('OK mix.wav', round(DUR, 2), 's')
