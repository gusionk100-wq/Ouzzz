# mix.py — Belge's own score and effects (thriller: drones, a ticking pulse, a sub heartbeat, impacts), numpy only.
#   python stories/belge/mix.py stories/belge
# Same contract as engine/audio/mix.py: reads voice/voice.wav + audio/cues.json, writes audio/mix.wav (+ stems).
# The engine's mix is an oud and frame-drum score for an Ottoman story; this one is a dark thriller bed.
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
def drone(f, dur, amp=.1):
    n = int(round(dur * SR)); t = tt(n)
    x = sum(np.sin(2 * np.pi * f * m * t * (1 + .003 * np.sin(2 * np.pi * .13 * t * m))) / m for m in (1, 2, 3, 4.01))
    x += band(noise(dur), 60, 400) * .3
    return x * amp * np.minimum(1, np.minimum(t / 1.2, (dur - t) / .8)).clip(0)
_pl = {}
def pluck(f, dur=.5, amp=.25):     # a muted synth pluck for the ticking ostinato (cached per pitch)
    if f not in _pl:
        n = int(round(dur * SR)); t = tt(n)
        x = (((t * f) % 1) * 2 - 1) * .5 + np.sin(2 * np.pi * f * t)
        _pl[f] = band(x, 80, 2000) * env_ad(n, .003, .12)
    return _pl[f] * amp
def sub(f, dur=.3, amp=.6):
    n = int(round(dur * SR)); t = tt(n); return np.sin(2 * np.pi * f * t) * env_ad(n, .004, dur * .45) * amp
HZ = lambda m: 440 * 2 ** ((m - 69) / 12)
sec = sorted([(c['t'], c['name']) for c in cues if c['type'] == 'section'])
music = np.zeros(N)
# (root midi, intensity 0..2): 0 = drone only, 1 = + ticking pulse, 2 = + pulse + sub heartbeat
plan = {'hook': (38, 1), 'doc': (38, 1), 'call': (36, 1), 'warn': (36, 2), 'drive': (38, 1), 'station': (39, 1), 'tape': (36, 2), 'scream': (35, 2),
        'dark': (34, 0), 'order': (34, 2), 'door': (33, 2), 'follow': (33, 0), 'p2': (33, 1), 'face': (34, 2), 'cert2': (36, 1), 'versions': (38, 1),
        'lab': (38, 1), 'disaster': (36, 2), 'subject': (35, 1), 'smile': (34, 2), 'live': (33, 2), 'girl': (32, 0), 'end': (33, 0)}
for i, (t0, n) in enumerate(sec):
    t1 = sec[i + 1][0] if i + 1 < len(sec) else DUR
    r, lv = plan[n]; d = t1 - t0
    put(music, t0, drone(HZ(r), d + .8, .09 if lv < 2 else .11))
    if lv == 2: put(music, t0, drone(HZ(r + 1), d + .8, .035))           # a minor second rubs
    if lv >= 1:                                                           # the clock: an eighth-note ostinato on the minor triad
        step = 60 / 104 / 2; arp = [r + 24, r + 27, r + 31, r + 27]; k = 0; t = t0 + .05
        while t < t1 - .1: put(music, t, pluck(HZ(arp[k % 4]), .4, .16 if k % 2 == 0 else .1)); k += 1; t += step
    if lv == 2:                                                           # the heartbeat
        bt = 60 / 78; k = 0
        while t0 + k * bt < t1 - .2:
            for dt, a in [(0, 1), (.22, .55)]: put(music, t0 + k * bt + dt, sub(46, .2, 1), .5 * a)
            k += 1
# ------------------------------------------------------------------ effects
sfx = np.zeros(N)
for c in cues:
    t0, ty, d, g = c['t'], c['type'], c.get('dur', 1.0), c.get('g', 1.0)
    n = int(round(d * SR))
    if ty == 'whoosh':
        x = noise(.5); x = band(x, 300, 4000) * np.sin(np.pi * tt(len(x)) / .5) ** 2; put(sfx, t0, x, .3)
    elif ty == 'rise':
        x = band(noise(d), 300, 5000) * (tt(n) / d) ** 2 * np.minimum(1, (d - tt(n)) / .05)
        x += np.sin(2 * np.pi * np.cumsum(150 + 700 * (tt(n) / d) ** 2) / SR) * (tt(n) / d) ** 2 * .3; put(sfx, t0, x, .4 * g)
    elif ty == 'boom':
        nb = int(round(1.8 * SR)); t = tt(nb)
        x = np.sin(2 * np.pi * (36 + 40 * np.exp(-t * 7)) * t) * env_ad(nb, .002, .6) + band(noise(1.8), 50, 600) * env_ad(nb, .002, .15) * .5
        put(sfx, t0, x, .8 * g)
    elif ty == 'paper':                           # a sheet of paper: crinkly bursts
        x = np.zeros(int(.6 * SR))
        for k in range(7): put(x, rng.uniform(0, .45), band(noise(.06), 1500, 8000) * env_ad(int(.06 * SR), .002, .02), rng.uniform(.4, 1))
        put(sfx, t0, x, .35)
    elif ty == 'tick':                            # the wall clock
        for k in range(int(d) + 1):
            nb = int(.04 * SR); put(sfx, t0 + k, band(noise(.04), 2000, 7000) * env_ad(nb, .0005, .006), .5 if k % 2 else .35)
    elif ty == 'dial':                            # dialling: short DTMF beeps
        for k in range(6):
            nb = int(.08 * SR); f1, f2 = [(697, 1209), (770, 1336), (852, 1477), (941, 1336)][k % 4]
            put(sfx, t0 + k * .17, (np.sin(2 * np.pi * f1 * tt(nb)) + np.sin(2 * np.pi * f2 * tt(nb))) * env_ad(nb, .003, .06), .08)
    elif ty == 'ring':                            # a phone ring: two-tone bursts
        t = tt(n); x = (np.sin(2 * np.pi * 880 * t) + np.sin(2 * np.pi * 1320 * t)) * .5 * ((t % 1.0) < .55) * (np.sin(2 * np.pi * 20 * t) > 0)
        put(sfx, t0, band(x, 300, 4000), .25)
    elif ty == 'engine':                          # a car arriving and stopping
        t = tt(n); f = 45 + 25 * np.clip(1 - t / d, 0, 1)
        x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5 + band(noise(d), 60, 500)
        x = band(x, 40, 900) * np.minimum(1, np.minimum(t / 1.0, (d - t) / .6)).clip(0); put(sfx, t0, x, .3)
    elif ty == 'doorslam':
        put(sfx, t0, sub(80, .3, 1), .8); put(sfx, t0, band(noise(.15), 300, 3000) * env_ad(int(.15 * SR), .001, .04), .6)
    elif ty == 'siren':
        t = tt(n); f = 700 + 250 * np.sin(2 * np.pi * .9 * t)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, np.minimum(t / .4, (d - t) / .4)).clip(0); put(sfx, t0, band(x, 400, 2000), .1 * g)
    elif ty == 'tape':                            # CCTV hiss and a little hum
        x = band(noise(d), 3000, 9000) * .2 + np.sin(2 * np.pi * 60 * tt(n)) * .08
        put(sfx, t0, x * np.minimum(1, np.minimum(tt(n) / .1, (d - tt(n)) / .1)).clip(0), .3)
    elif ty == 'chair':                           # a chair scraping back and tipping
        t = tt(int(.4 * SR)); x = band(noise(.4), 400, 3000) * np.abs(np.sin(2 * np.pi * 30 * t)) * env_ad(len(t), .01, .2)
        put(sfx, t0, x, .4); put(sfx, t0 + .35, sub(90, .25, 1), .6)
    elif ty == 'powerdown':                       # the lights die: a falling hum and a clunk
        nb = int(1.2 * SR); t = tt(nb); f = 120 * np.exp(-t * 2.5) + 20
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.5); put(sfx, t0, x, .5); put(sfx, t0, sub(60, .3, 1), .7)
    elif ty == 'creak':
        t = tt(n); f = 180 + 120 * np.sin(2 * np.pi * .7 * t) + 40 * rng.standard_normal()
        x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * band(noise(d), 200, 2500)
        x = band(x, 150, 2200) * np.minimum(1, np.minimum(t / .2, (d - t) / .3)).clip(0); put(sfx, t0, x, .25 * g)
    elif ty == 'steps':
        k = 0
        while k * .55 < d - .1:
            put(sfx, t0 + k * .55, sub(70, .25, 1), .6); put(sfx, t0 + k * .55, band(noise(.12), 100, 900) * env_ad(int(round(.12 * SR)), .001, .03), .5); k += 1
    elif ty == 'knock':
        nb = int(round(.5 * SR)); t = tt(nb)
        x = np.sin(2 * np.pi * (95 + 60 * np.exp(-t * 40)) * t) * env_ad(nb, .0005, .08) + band(noise(.5), 150, 2500) * env_ad(nb, .0005, .02) * 1.2
        put(sfx, t0, x, 1.3 * g)
    elif ty == 'hum':                             # the lab: a low electric hum with a slow shimmer
        t = tt(n); x = np.sin(2 * np.pi * 50 * t) * .6 + np.sin(2 * np.pi * 100 * t) * .3 + band(noise(d), 2000, 6000) * .05 * (1 + np.sin(2 * np.pi * .3 * t))
        put(sfx, t0, x * np.minimum(1, np.minimum(t / .6, (d - t) / .6)).clip(0), .18)
    elif ty == 'alarm':                           # a slow two-note alarm
        t = tt(n); f = np.where((t % 1.2) < .6, 620, 520)
        x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.minimum(1, np.minimum(t / .2, (d - t) / .3)).clip(0); put(sfx, t0, band(x, 300, 2500), .07)
    elif ty == 'tvon':                            # a CRT switching on: a click and a whine
        nb = int(.6 * SR); t = tt(nb)
        put(sfx, t0, band(noise(.03), 1000, 6000) * env_ad(int(.03 * SR), .0005, .005), .6)
        put(sfx, t0, np.sin(2 * np.pi * 15600 / 2 * t) * env_ad(nb, .01, .3) * .05 + band(noise(.6), 2000, 8000) * env_ad(nb, .01, .15) * .3, .4)

# ------------------------------------------------------------------ mix: voice on top, music ducked under it
voice = load(story / 'voice' / 'voice.wav'); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
win = int(round(.05 * SR)); ve = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, mode='same'))
active = np.convolve((ve > .02).astype(float), np.ones(int(round(.25 * SR))) / int(round(.25 * SR)), mode='same')
duck = 1 - .45 * np.clip(active, 0, 1)
def rms(x): return np.sqrt(np.mean(x[np.abs(x) > 1e-5] ** 2)) if np.any(np.abs(x) > 1e-5) else 1
vr = rms(voice)
music *= (vr / rms(music)) * 10 ** (-17 / 20)
sfx *= (vr / max(rms(sfx), 1e-6)) * 10 ** (-11 / 20)
mix = voice + music * duck + sfx
fade = np.ones(N); fl = int(round(.3 * SR)); fade[-fl:] = np.linspace(1, 0, fl); mix *= fade
out = story / 'audio'
save(out / 'music.wav', music * duck); save(out / 'sfx.wav', sfx)
save(out / 'premix.wav', mix / max(1e-6, np.abs(mix).max()) * .7)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(out / 'premix.wav'), '-af', 'loudnorm=I=-14:TP=-2.3:LRA=11,aresample=48000', str(out / 'mix.wav')], check=True)
print('OK mix.wav', round(DUR, 2), 's')
