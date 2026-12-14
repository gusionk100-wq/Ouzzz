# mix.py — Dedektif's score (cold drones, a music box at the start and the end, a ticking countdown); from yarin3's: Yarin 3's score (low drones, a music box at night) and effects; based on dusunce/deniz: adapted from otel/kat8's score (from gazete) and effects (copied from bodrum: low drones, an out-of-tune music box, heartbeats), numpy only.
#   python stories/dedektif/mix.py stories/dedektif
# Same contract as engine/audio/mix.py: reads voice/voice.wav + audio/cues.json, writes audio/mix.wav (+ stems).
# The engine's mix is an oud and frame-drum score for an Ottoman story; this one is synths, pulses and impacts.
import sys, json, subprocess, pathlib
import numpy as np

SR = 48000
story = pathlib.Path(sys.argv[1])
cj = json.load(open(story / 'audio' / 'cues.json', encoding='utf-8'))
DUR = cj['DUR']; N0 = int(round(DUR * SR)); N = N0; cues = cj['cues']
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
roots = {'hook': 33, 'badge': 31, 'timer': 32, 'one': 33, 'two': 32, 'three': 30, 'four': 31, 'five': 29, 'dark': 28, 'behind': 29, 'end': 30}
TENSE = ('five', 'dark', 'behind', 'end')
for i, (t0, n) in enumerate(sec):
    t1 = sec[i + 1][0] if i + 1 < len(sec) else DUR
    r = roots[n]; put(music, t0, drone(HZ(r), t1 - t0 + .8, .08 if n not in TENSE else .12))
    if n in TENSE: put(music, t0, drone(HZ(r + 1), t1 - t0 + .8, .04))     # a minor second rubs
# the music box: a slow D-minor lullaby, out of tune, in the hook, the memory and the end
mel = [62, 65, 69, 67, 65, 64, 62, 57]
for name, det in [('hook', 1.0), ('end', .96)]:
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
    elif ty == 'curtain':                         # heavy curtains drawn: a soft swish and rings on a rail
        x = band(noise(d), 300, 3000) * np.sin(np.pi * np.clip(tt(n) / d, 0, 1)) ** 1.5; put(sfx, t0, x, .35 * g)
        for k in range(6): put(sfx, t0 + k * d / 7, band(noise(.03), 2500, 7000) * env_ad(int(round(.03 * SR)), .001, .02), .2 * g)
    elif ty == 'fire':                            # a small fire: low roar and random crackles
        x = band(noise(d), 150, 1200) * np.minimum(1, np.minimum(tt(n) / .3, (d - tt(n)) / .4)).clip(0); put(sfx, t0, x, .25 * g)
        for k in range(int(d * 9)): put(sfx, t0 + rng.uniform(0, d), band(noise(.012), 2000, 9000) * env_ad(int(round(.012 * SR)), .0003, .004), rng.uniform(.2, .6) * g)
    elif ty == 'click':                           # a flashlight switch
        put(sfx, t0, band(noise(.02), 1500, 8000) * env_ad(int(round(.02 * SR)), .0003, .006), .9 * g)
    elif ty == 'thud':
        put(sfx, t0, sub(90, .2, 1), .7); put(sfx, t0, band(noise(.08), 800, 5000) * env_ad(int(round(.08 * SR)), .0005, .01), .7)
    elif ty == 'paper':                           # a newspaper unfolded: crisp rustles
        for k in range(7): put(sfx, t0 + k * .06 + rng.uniform(0, .04), band(noise(.07), 1500, 9000) * env_ad(int(round(.07 * SR)), .003, .04), .5 * g)
    elif ty == 'laugh':                           # distant laughter on the line: pitched bursts through a phone band
        for k in range(int(d / .2)):
            nb = int(round(.13 * SR)); t = tt(nb); f = 220 + 40 * np.sin(k)
            x = np.sign(np.sin(2 * np.pi * f * t)) * band(noise(.13), 300, 3000) * np.sin(np.pi * t / .13) ** 2
            put(sfx, t0 + k * .2, band(x, 400, 3000), .18 * g * (1 - k * .2 / d))
    elif ty == 'zip':
        t = tt(n); x = band(noise(d), 2000, 8000) * (np.sin(2 * np.pi * 60 * t) > 0) * np.sin(np.pi * t / d); put(sfx, t0, x, .3 * g)
    elif ty == 'engine':                          # a car at speed: low hum, road noise
        t = tt(n); x = np.sin(2 * np.pi * 42 * t) * .5 + np.sin(2 * np.pi * 84 * t) * .2 + band(noise(d), 60, 500) * .6
        put(sfx, t0, x * np.minimum(1, np.minimum(t / .5, (d - t) / .4)).clip(0), .3 * g)
    elif ty == 'whisper':                         # breath under the whisper
        t = tt(n); x = band(noise(d), 2500, 7000) * (.6 + .4 * np.sin(2 * np.pi * 2.3 * t)) * np.minimum(1, np.minimum(t / .2, (d - t) / .3)).clip(0); put(sfx, t0, x, .12 * g)
    elif ty == 'screech':                         # tyres: a squealing tone sliding down, plus scrape
        t = tt(n); f = 1800 - 600 * t / d
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * .5 + band(noise(d), 1500, 6000) * .6
        put(sfx, t0, x * np.minimum(1, (d - t) / .3).clip(0) * np.minimum(1, t / .03), .55 * g)
    elif ty == 'drag':                            # something heavy dragged across the floor above: low scraping groans
        k = 0.0
        while k < d - .6:
            ln = rng.uniform(.8, 1.5); nb = int(round(ln * SR)); t = tt(nb)
            x = band(noise(ln), 60, 700) * (.6 + .4 * np.sin(2 * np.pi * rng.uniform(5, 9) * t)) * np.sin(np.pi * t / ln) ** .7
            put(sfx, t0 + k, x, .7 * g); put(sfx, t0 + k + ln, sub(60, .25, 1), .5 * g); k += ln + rng.uniform(.25, .6)
    elif ty == 'wind':
        t = tt(n); x = band(noise(d), 150, 1200) * (.6 + .4 * np.sin(2 * np.pi * .23 * t)) * np.minimum(1, np.minimum(t / 1, (d - t) / 1)).clip(0); put(sfx, t0, x, .16 * g)
    elif ty == 'slam':
        nb = int(round(1.2 * SR)); t = tt(nb)
        x = np.sin(2 * np.pi * (50 + 60 * np.exp(-t * 30)) * t) * env_ad(nb, .001, .35) + band(noise(1.2), 100, 3000) * env_ad(nb, .001, .06) * 1.4
        put(sfx, t0, x, 1.3 * g)
    elif ty == 'scream':                          # a far, muffled scream: a wavering vowel through the hallway
        t = tt(n); f = 620 + 90 * np.sin(2 * np.pi * 5.5 * t) + 120 * (t / d)
        x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5 + band(noise(d), 800, 3000) * .4
        x = band(x, 500, 2600) * np.minimum(1, np.minimum(t / .08, (d - t) / .4)).clip(0); put(sfx, t0, x, .28 * g)
    elif ty == 'ping':                            # a phone notification: two bright tones
        for k, f in enumerate([1320, 1760]):
            nb = int(round(.25 * SR)); t = tt(nb); put(sfx, t0 + k * .12, np.sin(2 * np.pi * f * t) * env_ad(nb, .002, .2), .45 * g)
    elif ty == 'crush':                           # the can folds: a metallic crunch and a pop
        nb = int(round(.6 * SR)); t = tt(nb)
        x = band(noise(.6), 800, 7000) * env_ad(nb, .002, .12) * (1 + np.sign(np.sin(2 * np.pi * 37 * t))) * .7 + np.sin(2 * np.pi * (180 + 300 * np.exp(-t * 20)) * t) * env_ad(nb, .001, .15)
        put(sfx, t0, x, .9 * g); put(sfx, t0, sub(45, .5, 1), .5 * g)
    elif ty == 'sea':                             # waves on the hull, wind over the deck
        t = tt(n); x = band(noise(d), 80, 900) * (.55 + .45 * np.sin(2 * np.pi * .18 * t) ** 2) + band(noise(d), 1500, 5000) * .15
        put(sfx, t0, x * np.minimum(1, np.minimum(t / .8, (d - t) / .8)).clip(0), .2 * g)
    elif ty == 'static':                          # radio / video static
        t = tt(n); x = band(noise(d), 1200, 9000) * (.7 + .3 * (rng.random(n) > .97)) * np.minimum(1, np.minimum(t / .02, (d - t) / .08)).clip(0)
        put(sfx, t0, x, .35 * g)
    elif ty == 'splash':
        nb = int(round(1.6 * SR)); t = tt(nb); x = band(noise(1.6), 200, 4000) * env_ad(nb, .01, .45); x[:int(.8 * SR)] += sub(48, .8, .8)
        put(sfx, t0, x, .8 * g)
    elif ty == 'glass':                           # a thick window cracking
        nb = int(round(.8 * SR)); t = tt(nb)
        x = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(2300, 9), (3170, 12), (4410, 15)]) * .3 + band(noise(.8), 2000, 9000) * env_ad(nb, .001, .05)
        put(sfx, t0, x, .7 * g)
    elif ty == 'hatch':                           # a heavy hatch unlocked and swung open
        put(sfx, t0, band(noise(.1), 800, 5000) * env_ad(int(.1 * SR), .001, .03), .8 * g)
        nb = int(round(1.4 * SR)); t = tt(nb); f = 140 + 60 * np.sin(2 * np.pi * .6 * t)
        x = band(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .3 + noise(1.4) * .3, 100, 1600) * np.sin(np.pi * t / 1.4)
        put(sfx, t0 + .2, x, .5 * g); put(sfx, t0 + 1.6, sub(60, .3, 1), .6 * g)
    elif ty == 'drip':                            # water dripping on the deck
        k = 0.0
        while k < d:
            nb = int(round(.08 * SR)); t = tt(nb); f = rng.uniform(900, 1700)
            put(sfx, t0 + k, np.sin(2 * np.pi * (f + 900 * t / .08) * t) * env_ad(nb, .001, .02), .25 * g); k += rng.uniform(.18, .45)
    elif ty == 'claugh':                          # the creature laughs: low, rough "ha"s pitched down, with his voice's edge
        k = 0; tk = 0.0
        while tk < d - .1:
            ln = .17 - .01 * k; nb = int(round(ln * SR)); t = tt(nb); f0 = 150 - 6 * k + 20 * np.sin(k)
            ph = 2 * np.pi * np.cumsum(f0 * (1 - .25 * t / ln)) / SR
            x = (np.sign(np.sin(ph)) * .5 + np.sin(ph * 2) * .3) + band(noise(ln), 500, 3000) * .5
            x = band(x, 200, 2600) * np.sin(np.pi * t / ln) ** .6
            put(sfx, t0 + tk, x, .5 * g * (1 - .5 * tk / d)); put(sfx, t0 + tk, sub(55, .15, .6), .3 * g)
            tk += ln + .06 + .01 * k; k += 1
        put(sfx, t0 + d - .1, band(noise(1.0), 100, 900) * env_ad(int(SR), .3, .4), .3 * g)
    elif ty == 'murmur':                          # everyone's thoughts: many soft voice-like babbles, layered
        for k in range(int(d * 7 * g + 3)):
            ln = rng.uniform(.4, 1.3); nb = int(round(ln * SR)); t = tt(nb); f0 = rng.uniform(110, 240)
            ph = 2 * np.pi * np.cumsum(f0 * (1 + .08 * np.sin(2 * np.pi * rng.uniform(1, 3) * t))) / SR
            x = (np.sign(np.sin(ph)) * .3 + band(noise(ln), 1500, 6000) * .7)
            fc = rng.uniform(500, 1400); x = band(x, fc * .6, fc * 2.2) * (.5 + .5 * np.sin(2 * np.pi * rng.uniform(3, 6) * t + rng.uniform(0, 6))) ** 2
            put(sfx, t0 + rng.uniform(0, max(.01, d - ln * .5)), x * np.sin(np.pi * t / ln) ** .8, .13 * g * rng.uniform(.5, 1))
    elif ty == 'birds':
        for k in range(int(d * 2.2)):
            tb = t0 + rng.uniform(0, d - .4); f = rng.uniform(2800, 4200)
            for j in range(rng.integers(2, 5)):
                nb = int(round(.09 * SR)); t = tt(nb)
                put(sfx, tb + j * .12, np.sin(2 * np.pi * np.cumsum(f + 1500 * np.sin(np.pi * t / .09)) / SR) * env_ad(nb, .005, .04), .12)
    elif ty == 'crickets':
        k = 0.0
        while k < d - .3:
            for j in range(3):
                nb = int(round(.035 * SR)); t = tt(nb)
                put(sfx, t0 + k + j * .05, np.sin(2 * np.pi * 4600 * t) * np.sin(np.pi * t / .035), .06 * g)
            k += rng.uniform(.5, .9)
    elif ty == 'rain':                            # steady rain outside the door
        t = tt(n); x = band(noise(d), 1500, 8000) * .6 + band(noise(d), 200, 1200) * .3
        put(sfx, t0, x * np.minimum(1, np.minimum(t / .6, (d - t) / .6)).clip(0), .22 * g)
    elif ty == 'crash':                           # the bus hits the rail: a deep hit, metal, glass
        nb = int(round(2.2 * SR)); t = tt(nb)
        x = np.sin(2 * np.pi * (34 + 50 * np.exp(-t * 6)) * t) * env_ad(nb, .002, .7) + band(noise(2.2), 300, 5000) * env_ad(nb, .002, .35) * .9
        x += sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(1900, 7), (2700, 9), (4100, 12)]) * .25
        put(sfx, t0, x, 1.0 * g)
    elif ty == 'hum':                             # the rod's light: an electric hum with a thin unstable whine
        t = tt(n); fl = .8 + .2 * np.sin(2 * np.pi * 5.9 * t) * np.sin(2 * np.pi * 2.3 * t)
        x = (np.sin(2 * np.pi * 120 * t) * .5 + np.sin(2 * np.pi * 240 * t) * .25 + np.sin(2 * np.pi * np.cumsum(3100 + 80 * np.sin(2 * np.pi * .7 * t)) / SR) * .06) * fl
        x += band(noise(d), 2000, 6000) * .05
        put(sfx, t0, x * np.minimum(1, np.minimum(t / .3, (d - t) / .3)).clip(0), .18 * g)
    elif ty == 'shimmer':                         # the prism: glassy high partials, slowly beating
        t = tt(n); x = sum(np.sin(2 * np.pi * f * t + k) * (.6 / (k + 1)) for k, f in enumerate([1318, 1567, 1975, 2637]))
        x *= (1 + .35 * np.sin(2 * np.pi * 3.1 * t)) * env_ad(n, min(.4, d * .3), d * .4) * .25; put(sfx, t0, x, g)
    elif ty == 'cloth':                           # a hand in a coat: soft rustles
        x = band(noise(d), 300, 3000) * (np.abs(np.sin(np.linspace(0, 7, n))) ** 2) * env_ad(n, .05, d * .5) * .5; put(sfx, t0, x, g)
    elif ty == 'sting':                           # a sharp dissonant stab
        t = tt(int(SR * 1.2)); x = sum(saw(f, len(t)) for f in [HZ(70), HZ(71), HZ(76)]) / 3 * env_ad(len(t), .005, .5) * .35; put(sfx, t0, band(x, 200, 6000), g)
    elif ty == 'tick':                            # the countdown: a dry clock tick with a little metal ring
        t = tt(int(SR * .25)); x = band(noise(.25), 1800, 9000) * env_ad(len(t), .0005, .012) * .9 + np.sin(2 * np.pi * 2300 * t) * env_ad(len(t), .001, .05) * .25
        put(sfx, t0, x, g)
    elif ty == 'fluor':                           # a fluorescent tube striking: buzzing crackles
        for k in range(int(d / .05)):
            if rng.random() < .6: put(sfx, t0 + k * .05, band(noise(.04), 100, 3000) * env_ad(int(SR * .04), .001, .015) * .8 + sub(120, .04, .3), g)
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
fade = np.ones(N); fl = int(round(.4 * SR)); fade[-fl:] = np.linspace(1, 0, fl); mix *= fade
out = story / 'audio'
save(out / 'music.wav', music * duck); save(out / 'sfx.wav', sfx)
save(out / 'premix.wav', mix / max(1e-6, np.abs(mix).max()) * .7)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(out / 'premix.wav'), '-af', 'loudnorm=I=-14:TP=-2.3:LRA=11,aresample=48000', str(out / 'mix.wav')], check=True)
print('OK mix.wav', round(DUR, 2), 's')
