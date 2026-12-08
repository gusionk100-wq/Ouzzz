# mix.py — Gömülü's own score and effects (horror: drones, a music-box motif, knocks, digging, breathing), numpy only.
#   python stories/gomulu/mix.py stories/gomulu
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
def drone(f, dur, amp=.1):
    n = int(round(dur * SR)); t = tt(n)
    x = sum(np.sin(2 * np.pi * f * m * t * (1 + .003 * np.sin(2 * np.pi * .13 * t * m))) / m for m in (1, 2, 3, 4.01))
    x += band(noise(dur), 60, 400) * .3
    return x * amp * np.minimum(1, np.minimum(t / 1.2, (dur - t) / .8)).clip(0)
def bell(f, dur=1.4, amp=.25):     # music-box tine
    n = int(round(dur * SR)); t = tt(n)
    return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)) * env_ad(n, .002, .5) * amp
def sub(f, dur=.3, amp=.6):
    n = int(round(dur * SR)); t = tt(n); return np.sin(2 * np.pi * f * t) * env_ad(n, .004, dur * .45) * amp
HZ = lambda m: 440 * 2 ** ((m - 69) / 12)
sec = sorted([(c['t'], c['name']) for c in cues if c['type'] == 'section'])
music = np.zeros(N)
roots = {'hook': 38, 'hospital': 41, 'funeral': 38, 'wake': 37, 'panic': 36, 'night': 38, 'dig': 37, 'knock': 36, 'beneath': 35, 'reveal': 34, 'voice': 33, 'end': 38}
for i, (t0, n) in enumerate(sec):
    t1 = sec[i + 1][0] if i + 1 < len(sec) else DUR
    r = roots[n]; put(music, t0, drone(HZ(r), t1 - t0 + .8, .08 if n not in ('panic', 'knock', 'beneath', 'reveal', 'voice') else .11))
    if n in ('panic', 'knock', 'beneath', 'voice'): put(music, t0, drone(HZ(r + 1), t1 - t0 + .8, .04))     # a minor second rubs
# the music box: a slow D-minor lullaby, out of tune, in the hook, the memory and the end
mel = [62, 65, 69, 67, 65, 64, 62, 57]
for name, det in [('hook', 1.0), ('funeral', .985), ('end', .97)]:
    t0 = next((a for a, n in sec if n == name), None)
    if t0 is None: continue
    t1 = next((a for a, n in sec if a > t0), DUR)
    k = 0; t = t0 + .2
    while t < t1 - .3: put(music, t, bell(HZ(mel[k % 8]) * det * (1 + .004 * np.sin(k)), 1.6), .9); k += 1; t += .62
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
    elif ty == 'buzz':                            # the phone vibrating on a message
        t = tt(n); x = np.sign(np.sin(2 * np.pi * 160 * t)) * band(noise(d), 100, 400) * .5 * ((t % .4) < .25)
        put(sfx, t0, band(x, 80, 1200), .35)
    elif ty == 'tape':                            # the voice message: hiss and a little hum
        x = band(noise(d), 3000, 9000) * .2 + np.sin(2 * np.pi * 60 * tt(n)) * .08
        put(sfx, t0, x * np.minimum(1, np.minimum(tt(n) / .1, (d - tt(n)) / .1)).clip(0), .3)
    elif ty == 'drone':
        put(sfx, t0, drone(55, d, .5), .4)
    elif ty == 'creak':                           # a door / a stair: a slow pitched groan
        t = tt(n); f = 180 + 120 * np.sin(2 * np.pi * .7 * t) + 40 * rng.standard_normal() 
        x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * band(noise(d), 200, 2500)
        x = band(x, 150, 2200) * np.minimum(1, np.minimum(t / .2, (d - t) / .3)).clip(0); put(sfx, t0, x, .25 * g)
    elif ty == 'steps':                           # slow heavy footsteps on wood
        k = 0
        while k * .55 < d - .1:
            put(sfx, t0 + k * .55, sub(70, .25, 1), .7); put(sfx, t0 + k * .55, band(noise(.12), 100, 900) * env_ad(int(round(.12 * SR)), .001, .03), .55); k += 1
    elif ty == 'knock':
        nb = int(round(.5 * SR)); t = tt(nb)
        x = np.sin(2 * np.pi * (95 + 60 * np.exp(-t * 40)) * t) * env_ad(nb, .0005, .08) + band(noise(.5), 150, 2500) * env_ad(nb, .0005, .02) * 1.2
        put(sfx, t0, x, 1.3)
    elif ty == 'blade':                           # the knife leaves the block: a bright scrape
        nb = int(round(.6 * SR)); t = tt(nb)
        x = band(noise(.6), 3000, 11000) * env_ad(nb, .05, .2) + np.sin(2 * np.pi * 5200 * t) * env_ad(nb, .01, .3) * .2; put(sfx, t0, x, .4)
    elif ty == 'ring':                            # a phone ring: two-tone bursts
        t = tt(n); x = (np.sin(2 * np.pi * 880 * t) + np.sin(2 * np.pi * 1320 * t)) * .5 * ((t % 1.0) < .55) * (np.sin(2 * np.pi * 20 * t) > 0)
        put(sfx, t0, band(x, 300, 4000), .3)
    elif ty == 'siren':                           # far police siren behind the call
        t = tt(n); f = 700 + 250 * np.sin(2 * np.pi * .9 * t)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, np.minimum(t / .4, (d - t) / .4)).clip(0); put(sfx, t0, band(x, 400, 2000), .12 * g)
    elif ty == 'thud':
        put(sfx, t0, sub(90, .2, 1), .7); put(sfx, t0, band(noise(.08), 800, 5000) * env_ad(int(round(.08 * SR)), .0005, .01), .7)
    elif ty == 'beep':                            # the heart monitor
        k = 0
        while k * .95 < d:
            nb = int(round(.12 * SR)); put(sfx, t0 + k * .95, np.sin(2 * np.pi * 1000 * tt(nb)) * env_ad(nb, .003, .08), .25); k += 1
    elif ty == 'flat':
        t = tt(n); put(sfx, t0, np.sin(2 * np.pi * 1000 * t) * np.minimum(1, np.minimum(t / .01, (d - t) / .4)).clip(0), .18)
    elif ty == 'breath':                          # short panicked breaths in a small box
        k = 0
        while k * .45 < d - .2:
            nb = int(round(.3 * SR)); x = band(noise(.3), 400, 3000) * np.sin(np.pi * tt(nb) / .3) ** 2; put(sfx, t0 + k * .45, x, .22 * (1 if k % 2 else .7)); k += 1
    elif ty == 'scratch':                         # nails on wood
        x = np.zeros(n)
        for _ in range(int(d * 8)):
            ts = rng.uniform(0, max(.01, d - .25)); ns = int(rng.uniform(.12, .25) * SR)
            s2 = band(noise(ns / SR), 1500, 7000) * np.abs(np.sin(2 * np.pi * rng.uniform(25, 45) * tt(ns))) * np.sin(np.pi * tt(ns) / (ns / SR))
            j = int(round(ts * SR)); x[j:j + ns] += s2[:max(0, min(ns, n - j))]
        put(sfx, t0, x, .3)
    elif ty == 'dig':                             # a shovel in earth, heard from below: muffled
        k = 0
        while k * 1.0 < d - .2:
            nb = int(round(.35 * SR)); x = band(noise(.35), 80, 700) * env_ad(nb, .01, .12); put(sfx, t0 + k * 1.0, x, .9); put(sfx, t0 + k * 1.0 + .35, sub(60, .2, .8), .5); k += 1
    elif ty == 'wind':
        x = band(noise(d), 150, 900) * (.55 + .45 * np.sin(2 * np.pi * .23 * tt(n))) * np.minimum(1, np.minimum(tt(n) / 1, (d - tt(n)) / 1)).clip(0); put(sfx, t0, x, .14)
    elif ty == 'crack':                           # boards splintering
        nb = int(round(.7 * SR)); x = band(noise(.7), 300, 6000) * env_ad(nb, .001, .08) * 1.3
        for k in range(6): put(x, .02 * k + rng.uniform(0, .02), band(noise(.04), 800, 5000) * env_ad(int(round(.04 * SR)), .0003, .01), .9)
        put(sfx, t0, x, .8); put(sfx, t0, sub(70, .3, 1), .6)
    elif ty == 'heart':
        bt = 60 / 70
        for k in range(int(d / bt) + 1):
            for dt, a in [(0, 1), (.2, .6)]: put(sfx, t0 + k * bt + dt, sub(52, .18, 1) + sub(38, .18, .6), .55 * a)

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
