# Vertical Short cut from the Ep. 1 frames: three segments of the long video in a band, a big title on top,
# big word captions under the band, an end card that sends viewers to the full episode.
# python3 stories/level1/short.py stories/level1   (needs out/frames from the full render and audio/mix.wav)
import json, subprocess, sys, os, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

D = sys.argv[1]
FPS, W, H = 30, 1080, 1920
SEGS = [(0.0, 10.1), (84.0, 99.5), (109.4, 115.0)]   # hook / sword snaps, time stops / skill unlocked
END = 2.6                                            # end card
FX = 6                                               # frames of white flash at each join
F = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
words = json.load(open(f'{D}/voice/words.json'))['words']

def font(n): return ImageFont.truetype(F, n)
def text(im, s, cx, y, size, fill, sw=None, anchor='ma'):
    d = ImageDraw.Draw(im); sw = sw or max(4, int(size * .12))
    d.text((cx + 6, y + 8), s, font=font(size), fill=(20, 12, 28), stroke_width=sw, stroke_fill=(20, 12, 28), anchor=anchor)
    d.text((cx, y), s, font=font(size), fill=fill, stroke_width=sw, stroke_fill=(20, 12, 28), anchor=anchor)

def frame_at(t):
    f = min(int(round(t * FPS)), 5766)
    return Image.open(f'{D}/out/frames_nc/{f:06d}.jpg').convert('RGB')

def band(src):
    a = src.crop((210, 0, 1230, 810)).resize((1080, 858), Image.LANCZOS)
    return a

def bg(src):
    b = src.resize((int(1920 * .42), int(1080 * .42))).filter(ImageFilter.GaussianBlur(10))
    b = b.resize((int(H * 1920 / 1080), H)); x = (b.width - W) // 2
    b = b.crop((x, 0, x + W, H))
    return Image.blend(b, Image.new('RGB', (W, H), (16, 12, 10)), .45)

def caption(t):
    i = max([k for k, w in enumerate(words) if w['start'] <= t] or [0])
    if t > words[i]['end'] + .5: return ''
    st = i
    while st > 0 and words[st - 1]['word'][-1] not in '.?!,' and i - st < 2: st -= 1
    g = [words[st]]
    for w in words[st + 1:]:
        if len(g) == 3 or g[-1]['word'][-1] in '.?!,': break
        g.append(w)
    if i - st >= 3: g = [words[i]]
    return ' '.join(w['word'] for w in g if w['start'] <= t + .02).upper()

BY = 600
def compose(t, nocap=False):
    src = frame_at(t); im = bg(src)
    im.paste(band(src), (0, BY)); BH = 858
    d = ImageDraw.Draw(im); d.rectangle((0, BY - 8, W, BY), fill=(255, 206, 48)); d.rectangle((0, BY + BH, W, BY + BH + 8), fill=(255, 206, 48))
    text(im, 'IN THIS TOWN,', W / 2, 170, 100, (255, 255, 255))
    text(im, 'EVERY MONSTER', W / 2, 290, 116, (255, 206, 48))
    text(im, 'DROPS LOOT…', W / 2, 420, 116, (255, 150, 40))
    c = '' if nocap else caption(t)
    if c: text(im, c, W / 2, BY + BH + 50, 84 if len(c) < 16 else 66, (255, 255, 255))
    return im

total = sum(b - a for a, b in SEGS)
out = f'{D}/out/short_v.mp4'
p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
last = None
for si, (a, b) in enumerate(SEGS):
    n = int(round((b - a) * FPS))
    for k in range(n):
        im = compose(a + k / FPS)
        if si > 0 and k < FX: im = Image.blend(im, Image.new('RGB', (W, H), 'white'), (1 - k / FX) * .85)
        p.stdin.write(im.tobytes()); last = im
        if si == len(SEGS) - 1 and k == n - 1: last_clean = compose(a + k / FPS, nocap=True)
# end card: the last frame darkens, the call to the full episode
for k in range(int(END * FPS)):
    u = min(1, k / 8)
    im = Image.blend(last_clean, Image.new('RGB', (W, H), (10, 8, 6)), .6 * u)
    s = 1 + .08 * max(0, 1 - k / 6)
    text(im, 'WHAT DROPS NEXT?', W / 2, 760, int(96 * s), (255, 206, 48))
    text(im, 'FULL EPISODE', W / 2, 920, int(120 * s), (255, 255, 255))
    text(im, 'ON MY CHANNEL', W / 2, 1060, int(104 * s), (255, 255, 255))
    text(im, '▶ EP. 1', W / 2, 1220, 90, (255, 80, 60))
    p.stdin.write(im.tobytes())
p.stdin.close(); p.wait()

# sound: the same segments of the mix, 15 ms fades at the joins, a fade-out under the end card
w = wave.open(f'{D}/audio/mix.wav'); sr, ch = w.getframerate(), w.getnchannels()
x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, ch).astype(np.float32); w.close()
parts = []
for si, (a, b) in enumerate(SEGS):
    seg = x[int(a * sr):int(b * sr)].copy(); f = int(.015 * sr); r = np.linspace(0, 1, f)[:, None]
    seg[:f] *= r; seg[-f:] *= r[::-1]
    if si == len(SEGS) - 1:
        tail = x[int(b * sr):int((b + END) * sr)].copy(); tail *= np.linspace(1, 0, len(tail))[:, None] ** 2 * .6; seg = np.concatenate([seg, tail])
    parts.append(seg)
y = np.concatenate(parts).clip(-32768, 32767).astype(np.int16)
o = wave.open(f'{D}/out/short_a.wav', 'wb'); o.setnchannels(ch); o.setsampwidth(2); o.setframerate(sr); o.writeframes(y.tobytes()); o.close()
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', out, '-i', f'{D}/out/short_a.wav', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest',
                '-movflags', '+faststart', f'{D}/out/level1_short.mp4'], check=True)
print('OK', round(total + END, 2), 's')
