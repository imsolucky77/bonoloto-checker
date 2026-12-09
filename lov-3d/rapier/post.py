"""Post: end title overlay + sound built from the physics impacts recorded by the render (events.json).
python post.py FRAMES_DIR OUT.mp4"""
import json, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); FR, OUT = sys.argv[1], sys.argv[2]
FPS, N, SR = 30, 270, 48000; DUR = N / FPS

# ---------- end title (inside the Instagram safe zone: top 250 px and bottom 350 px stay clear) ----------
FONT = os.path.join(HERE, '..', 'fonts', 'InstrumentSans-VF.ttf')
def font(size, wght):
    f = ImageFont.truetype(FONT, size)
    try: f.set_variation_by_axes([wght, 100])
    except Exception: pass
    return f
title = Image.new('RGBA', (1080, 1920), (0, 0, 0, 0)); d = ImageDraw.Draw(title)
for txt, f, y in (('LŌV FERMENTS', font(88, 640), 478), ('Transformative nature', font(42, 430), 584)):
    w = d.textlength(txt, font=f); d.text(((1080 - w) / 2, y), txt, font=f, fill=(32, 30, 28, 255))
title.save(os.path.join(FR, 'title.png'))

# ---------- sound ----------
rng = np.random.default_rng(3); t_all = np.arange(int(DUR * SR)) / SR; mix = np.zeros((len(t_all), 2))
def clink(v, pan):
    """aluminium can hitting concrete: inharmonic ringing partials + a soft thud + a short noise tick"""
    n = int(.6 * SR); t = np.arange(n) / SR; a = min(1, v / 4)
    s = np.zeros(n)
    for f, g, dec in ((820, .5, 22), (1960, .35, 30), (3420, .25, 40), (5100, .15, 55), (7300, .08, 70)):
        f *= 1 + rng.uniform(-.04, .04); s += g * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-dec * t)
    s += .9 * np.sin(2 * np.pi * 95 * t) * np.exp(-28 * t)                    # body thud
    s += .5 * rng.standard_normal(n) * np.exp(-260 * t)                       # tick
    s *= a ** 1.3
    return np.stack([s * (1 - pan) ** .5, s * (1 + pan) ** .5], 1) * .7
PAN = {'baya': -.45, 'clara': .45, 'sunny': .3, 'tropical': 0}
last = {}
for e in json.load(open(os.path.join(FR, 'events.json'))):
    if e['t'] - last.get(e['can'], -1) < .035: continue                       # merge sub-step duplicates
    last[e['can']] = e['t']; i = int(e['t'] * SR); c = clink(e['v'], PAN[e['can']])[: len(mix) - i]; mix[i:i + len(c)] += c
def whoosh(t0, pan):                                                         # air as each can falls into frame
    n = int(.35 * SR); env = np.sin(np.linspace(0, np.pi, n)) ** 2; s = rng.standard_normal(n) * env * .05
    s = np.convolve(s, np.ones(24) / 24, 'same'); i = int(t0 * SR); mix[i:i + n] += np.stack([s * (1 - pan), s * (1 + pan)], 1)
for k, t0 in (('baya', .5), ('clara', 1.15), ('sunny', 1.8), ('tropical', 2.5)): whoosh(t0, PAN[k])
# soft bell chord under the title (Cmaj9 voicing)
t0 = 6.3; tt = t_all[int(t0 * SR):] - 0; tt = tt - tt[0]
for j, f in enumerate((261.63, 329.63, 392.0, 493.88, 587.33)):
    tone = (np.sin(2 * np.pi * f * tt) + .3 * np.sin(2 * np.pi * 2 * f * tt) * np.exp(-3 * tt)) * np.exp(-.9 * tt) * (1 - np.exp(-60 * tt)) * .09
    tone = np.roll(np.pad(tone, (0, 0)), int(j * .07 * SR)); tone[: int(j * .07 * SR)] = 0
    mix[int(t0 * SR):, 0] += tone * (1 - .15 * (j - 2)); mix[int(t0 * SR):, 1] += tone * (1 + .15 * (j - 2))
mix += rng.standard_normal(mix.shape) * .0015                                 # room tone
fade = np.minimum(1, (len(mix) - np.arange(len(mix))) / (.4 * SR))[:, None]; mix *= fade
mix /= max(1e-9, np.abs(mix).max()) / .89
wav = os.path.join(FR, 'mix.wav')
with wave.open(wav, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())

# ---------- encode: frames + title fade-in at 6.2 s + loudness -14 LUFS ----------
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', os.path.join(FR, 'f%04d.png'), '-loop', '1', '-framerate', str(FPS), '-i', os.path.join(FR, 'title.png'), '-i', wav,
  '-filter_complex', "[1:v]format=rgba,fade=in:st=6.2:d=0.8:alpha=1[t];[0:v][t]overlay=0:0:shortest=1,format=yuv420p[v];[2:a]volume=4dB,alimiter=limit=0.84:level=false[a]",
  '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', str(DUR), '-movflags', '+faststart', OUT], check=True)
print('ok', OUT)
