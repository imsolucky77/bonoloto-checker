"""Explicador 3D — 2D overlay (chapters, labels with leader lines, meters, ingredient list, subtitles, end title) + sound mix.
python post.py FRAMES_DIR OUT.mp4      (FRAMES_DIR from render.mjs: f0000.png…, anchors.json, events.json)"""
import json, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); FR, OUT = sys.argv[1], sys.argv[2]
TL = json.load(open(os.path.join(HERE, 'timeline.json'))); T, DUR = TL['start'], TL['dur']
LINES = {d['id']: d['text'] for d in json.load(open(os.path.join(HERE, 'lines.json')))}
SHOW = {**LINES, 'H1': '¿Qué tiene una kombucha LŌV que no tenga un refresco?', 'E2': 'LŌV Ferments.'}   # on-screen spelling of the brand
ANCH = json.load(open(os.path.join(FR, 'anchors.json'))); EV = json.load(open(os.path.join(FR, 'events.json')))
FPS, SR = 30, 48000; NF = len(ANCH); LEN = NF / FPS
W, H = 1080, 1920
FONT = os.path.join(HERE, '..', 'fonts', 'InstrumentSans-VF.ttf')
_fc = {}
def font(size, wght=500):
    k = (size, wght)
    if k not in _fc:
        f = ImageFont.truetype(FONT, size)
        try: f.set_variation_by_axes([wght, 100])
        except Exception: pass
        _fc[k] = f
    return _fc[k]
def sm(a, b, t): u = min(1, max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u)
INK, CREAM, TERRA = (32, 30, 28), (250, 246, 238), (176, 84, 40)

# ---------- subtitle cards: each VO line, wrapped to at most 2 rows ----------
def wrap(txt, f, maxw):
    rows, cur = [], ''
    for w in txt.split():
        if cur and ImageDraw.Draw(Image.new('L', (1, 1))).textlength(cur + ' ' + w, font=f) > maxw: rows.append(cur); cur = w
        else: cur = (cur + ' ' + w).strip()
    return rows + [cur]
SUBS = [(T[k], T[k] + DUR[k] + .25, wrap(SHOW[k], font(50, 560), 880)) for k in LINES if k != 'E2']

CHAPTERS = [(T['T1'] - .2, T['S1'], '1', 'Té + azúcar'), (T['S1'] - .1, T['F1'], '2', 'El scoby'),
            (T['F1'] - .1, T['B1'], '3', 'Fermentación'), (T['B1'] - .1, T['E1'], '4', 'Plantas y frutas')]
LABELS = [('sugar', T['T1'] + 2.4, T['S1'] + .2, 'azúcar', (-250, -150)), ('scoby', T['S1'] + 1.2, T['S1'] + 3.6, 'scoby', (200, -170)),
          ('yeast', T['S1'] + 2.0, T['F2'] + .3, 'levaduras', (-260, -210)), ('bact', T['S1'] + 2.6, T['F3'] + .5, 'bacterias', (230, -230))]
CANS = {'baya': ('Baya', 'açaí · jengibre · pasionaria', (196, 188, 236)), 'tropical': ('Tropical', 'rooibos · mango · hibisco', (244, 104, 150)),
        'clara': ('Clara', 'lúpulo · limón · achicoria', (226, 236, 60)), 'sunny': ('Sunny', 'pera · flor de azahar', (150, 220, 110))}
DROP_T = {'baya': T['B1'] + 1.2, 'tropical': T['B1'] + 1.8, 'clara': T['B1'] + 2.4, 'sunny': T['B1'] + 3.0}

def rr(d, box, r, fill, outline=None, width=0): d.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)
def overlay(i):
    t = i / FPS; A = ANCH[i]
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    # chapter chip (top-left, below the 250 px Instagram top band)
    for a, b, n, name in CHAPTERS:
        al = sm(a, a + .35, t) * (1 - sm(b - .3, b, t))
        if al <= 0: continue
        A8 = int(255 * al); f = font(44, 620); w = d.textlength(name, font=f)
        rr(d, (60, 268, 60 + 84 + w + 34, 340), 36, (*CREAM, int(235 * al)))
        d.ellipse((68, 276, 124, 332), fill=(*TERRA, A8)); nw = d.textlength(n, font=font(36, 700)); d.text((96 - nw / 2, 281), n, font=font(36, 700), fill=(255, 255, 255, A8))
        d.text((140, 280), name, font=f, fill=(*INK, A8))
    # labels with leader lines
    for key, a, b, txt, (dx, dy) in LABELS:
        al = sm(a, a + .4, t) * (1 - sm(b - .3, b, t))
        if al <= 0: continue
        x, y = A[key]; lx, ly = int(min(max(x + dx, 200), W - 200)), int(min(max(y + dy, 380), 1300))
        A8 = int(255 * al); grow = sm(a, a + .45, t)
        ex, ey = x + (lx - x) * grow, y + (ly - y) * grow
        d.line((x, y, ex, ey), fill=(*CREAM, A8), width=5); d.ellipse((x - 11, y - 11, x + 11, y + 11), outline=(*CREAM, A8), width=5)
        f = font(46, 650); w = d.textlength(txt, font=f)
        rr(d, (lx - w / 2 - 26, ly - 38, lx + w / 2 + 26, ly + 38), 38, (*INK, int(215 * al))); d.text((lx - w / 2, ly - 30), txt, font=f, fill=(*CREAM, A8))
    # fermentation meters
    pa = sm(T['F1'] + .2, T['F1'] + .7, t) * (1 - sm(T['B1'] - .2, T['B1'] + .3, t))
    if pa > 0:
        A8 = int(255 * pa); rr(d, (60, 372, 620, 640), 30, (*CREAM, int(230 * pa)))
        diss = sm(T['F1'] + .5, T['F3'] + 2.2, t); fizz = sm(T['F1'] + .3, T['F1'] + 2.5, t); acid = sm(T['F2'] + .3, T['F3'] + 1, t)
        for j, (name, v, col, arrow) in enumerate((('Azúcar', 1 - .62 * diss, (214, 196, 160), '↓'), ('Burbujas', .08 + .82 * fizz, (120, 180, 210), '↑'), ('Ácidos', .05 + .7 * acid, TERRA, '↑'))):
            y = 398 + j * 80; d.text((88, y), name, font=font(38, 600), fill=(*INK, A8))
            rr(d, (290, y + 10, 560, y + 44), 17, (*INK, int(40 * pa))); rr(d, (290, y + 10, 290 + max(34, 270 * v), y + 44), 17, (*col, A8))
            d.text((574, y - 2), arrow, font=font(44, 700), fill=(*INK, A8))
    # ingredients list, one row per can as it lands
    la = 1 - sm(T['E1'] - .1, T['E1'] + .4, t)
    for j, k in enumerate(['baya', 'tropical', 'clara', 'sunny']):
        al = sm(DROP_T[k] + .3, DROP_T[k] + .7, t) * la
        if al <= 0: continue
        name, ing, col = CANS[k]; y = 372 + j * 78; A8 = int(255 * al); off = int(40 * (1 - sm(DROP_T[k] + .3, DROP_T[k] + .7, t)))
        f1, f2 = font(40, 680), font(36, 460); w = d.textlength(name, font=f1) + 24 + d.textlength(ing, font=f2)
        rr(d, (60 - off, y, 60 - off + 64 + w + 30, y + 64), 32, (*CREAM, int(235 * al)))
        d.ellipse((76 - off, y + 14, 112 - off, y + 50), fill=(*col, A8))
        d.text((126 - off, y + 8), name, font=f1, fill=(*INK, A8)); d.text((126 - off + d.textlength(name, font=f1) + 24, y + 13), ing, font=f2, fill=(*INK, A8))
    # end title
    ta = sm(T['E1'] + .2, T['E1'] + 1, t)
    if ta > 0:
        A8 = int(255 * ta)
        for txt, f, y in (('LŌV FERMENTS', font(96, 650), 400), ('Transformative nature', font(46, 430), 520)):
            w = d.textlength(txt, font=f); d.text(((W - w) / 2, y + 20 * (1 - ta)), txt, font=f, fill=(*INK, A8))
    # subtitles (bottom, above the 350 px Instagram bottom band)
    for a, b, rows in SUBS:
        if not (a <= t < b): continue
        al = sm(a, a + .12, t) * (1 - sm(b - .12, b, t)); f = font(50, 560); lh = 66; h = lh * len(rows) + 36; y0 = 1555 - h
        w = max(d.textlength(r, font=f) for r in rows)
        rr(d, ((W - w) / 2 - 30, y0, (W + w) / 2 + 30, y0 + h), 28, (18, 17, 16, int(200 * al)))
        for k, r in enumerate(rows):
            rw = d.textlength(r, font=f); d.text(((W - rw) / 2, y0 + 16 + k * lh), r, font=f, fill=(255, 255, 255, int(255 * al)))
    return im

# ---------- sound ----------
rng = np.random.default_rng(5); n = int(LEN * SR); mix = np.zeros((n, 2)); voice = np.zeros(n)
def put(x, t0, gain=1., pan=0.):
    i = int(t0 * SR);
    if i >= n: return
    x = x[: n - i]; mix[i:i + len(x), 0] += x * gain * (1 - pan); mix[i:i + len(x), 1] += x * gain * (1 + pan)
def read_wav(p):
    with wave.open(p) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float) / 32768; sr = w.getframerate(); ch = w.getnchannels()
    if ch == 2: a = a.reshape(-1, 2).mean(1)
    if sr != SR: a = np.interp(np.arange(int(len(a) * SR / sr)) * sr / SR, np.arange(len(a)), a)
    return a
VD = os.path.join(HERE, 'voices')
for k in LINES:
    v = read_wav(os.path.join(VD, k + '.wav')); v /= max(1e-9, np.abs(v).max()); i = int(T[k] * SR); v = v[: n - i]; voice[i:i + len(v)] += v
def env(n, a, dcy): t = np.arange(n) / SR; return (1 - np.exp(-t / a)) * np.exp(-t * dcy)
def tone(f, dur, dcy, parts=((1, 1),)):
    t = np.arange(int(dur * SR)) / SR; return sum(g * np.sin(2 * np.pi * f * m * t) for m, g in parts) * env(len(t), .002, dcy)
def noise(dur, smooth=1): x = rng.standard_normal(int(dur * SR)); return np.convolve(x, np.ones(smooth) / smooth, 'same') if smooth > 1 else x
def clink(v, pan, base=820):
    x = sum(g * np.sin(2 * np.pi * f * (1 + rng.uniform(-.04, .04)) * np.arange(int(.6 * SR)) / SR) * np.exp(-dc * np.arange(int(.6 * SR)) / SR)
            for f, g, dc in ((base, .5, 22), (base * 2.39, .35, 30), (base * 4.17, .25, 40), (base * 6.2, .15, 55)))
    t = np.arange(len(x)) / SR; x += .9 * np.sin(2 * np.pi * 95 * t) * np.exp(-28 * t) + .4 * rng.standard_normal(len(t)) * np.exp(-260 * t)
    return x * min(1, v / 4) ** 1.3 * .7
def plop(f0=420, f1=900, dur=.12, g=.5):
    t = np.arange(int(dur * SR)) / SR; f = f0 + (f1 - f0) * t / dur; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30) * g
last = {}
for e in EV:
    if e['t'] - last.get(e['obj'], -9) < .05: continue
    last[e['obj']] = e['t']
    if e['kind'] == 'can': put(clink(e['v'], 0), e['t'], 1, {'baya': -.4, 'tropical': 0, 'clara': .4, 'sunny': .25}[e['obj']])
    elif e['kind'] == 'sugar': put(tone(2600 + rng.uniform(-300, 300), .25, 35, ((1, 1), (2.7, .4))) * min(1, e['v'] / 1.2) * .25, e['t'], 1, rng.uniform(-.3, .3))
    elif e['kind'] == 'splash': put(plop(380 if e['obj'] == 'sugar' else 700, 1300 if e['obj'] == 'sugar' else 1900, .1, .35 if e['obj'] == 'sugar' else .12), e['t'], 1, rng.uniform(-.3, .3))
put(noise(.5, 30) * np.sin(np.linspace(0, np.pi, int(.5 * SR))) ** 2 * .5, T['H2'] + .3)                       # hero can whoosh up
put(plop(260, 520, .22, .6), T['S1'] + 1.5)                                                                  # scoby settles
for k in DROP_T: put(noise(.35, 24) * np.sin(np.linspace(0, np.pi, int(.35 * SR))) ** 2 * .35, DROP_T[k])       # cans falling
for j in range(int((T['B1'] + 1 - T['F1']) * 14)):                                                          # fizz: tiny bubble pops
    t0 = T['F1'] + .5 + rng.uniform(0, T['B1'] + 1 - T['F1'] - .5); dens = sm(T['F1'] + .3, T['F1'] + 2.5, t0)
    if rng.uniform() < dens: put(plop(1800, 3800, .03, .05 + .05 * rng.uniform()), t0, 1, rng.uniform(-.6, .6))
# music bed: plucked arpeggio + pad (Cmaj9 / Am9 / Fmaj7 / G6) at 96 bpm, ducked under the voice
mus = np.zeros((n, 2)); CH = [(261.63, 329.63, 392.0, 493.88, 587.33), (220.0, 261.63, 329.63, 392.0, 493.88), (174.61, 220.0, 261.63, 329.63, 440.0), (196.0, 246.94, 293.66, 329.63, 392.0)]
step = 60 / 96 / 2
for k in range(int((T['E1'] + .2) / step)):
    ch = CH[(k // 8) % 4]; f = ch[[0, 2, 4, 3, 1, 3, 4, 2][k % 8]]; i = int(k * step * SR); m = min(int(1.2 * SR), n - i)
    t = np.arange(m) / SR; x = (np.sin(2 * np.pi * f * t) + .4 * np.sin(4 * np.pi * f * t) * np.exp(-6 * t)) * np.exp(-3.2 * t) * (1 - np.exp(-400 * t)) * .05 * (1 - .25 * (k % 2))
    pan = .35 * np.sin(k * 1.3); mus[i:i + m, 0] += x * (1 - pan); mus[i:i + m, 1] += x * (1 + pan)
for c in range(int((T['E1'] + .2) / (8 * step)) + 1):
    t0 = c * 8 * step; i0 = int(t0 * SR); i1 = min(n, int((t0 + 8 * step + .4) * SR)); tt = np.arange(i1 - i0) / SR
    pad = sum(np.sin(2 * np.pi * f / 2 * tt) for f in CH[c % 4][:3]) * np.minimum(1, tt / .4) * np.minimum(1, (tt[-1] - tt) / .4) * .022; mus[i0:i1] += pad[:, None]
t0 = T['E1'] + .2; tt = np.arange(n - int(t0 * SR)) / SR
for j, f in enumerate(CH[0]):
    x = (np.sin(2 * np.pi * f * tt) + .3 * np.sin(4 * np.pi * f * tt) * np.exp(-3 * tt)) * np.exp(-.7 * tt) * (1 - np.exp(-60 * tt)) * .08
    x = np.concatenate([np.zeros(int(j * .07 * SR)), x])[: len(tt)]; mus[int(t0 * SR):, 0] += x * (1 - .15 * (j - 2)); mus[int(t0 * SR):, 1] += x * (1 + .15 * (j - 2))
venv = np.convolve(np.abs(voice) > .02, np.ones(int(.25 * SR)) / int(.25 * SR), 'same'); duck = 1 - .55 * np.clip(venv * 3, 0, 1)
mix += mus * duck[:, None] + np.stack([voice, voice], 1) * .55
mix += rng.standard_normal(mix.shape) * .001
mix *= np.minimum(1, (n - np.arange(n)) / (.5 * SR))[:, None]
mix /= max(1e-9, np.abs(mix).max()) / .89
wav = os.path.join(FR, 'mix.wav')
with wave.open(wav, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())

# ---------- composite + encode ----------
GAIN = os.environ.get('GAIN', '15')
p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', wav,
  '-af', f'acompressor=threshold=-22dB:ratio=3:attack=5:release=200,volume={GAIN}dB,alimiter=limit=0.84:level=false',
  '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
only = os.environ.get('STILLS')
for i in range(NF):
    fr = Image.open(os.path.join(FR, f'f{i:04d}.png')).convert('RGBA'); fr.alpha_composite(overlay(i)); fr = fr.convert('RGB')
    if only and i in map(int, only.split(',')): fr.save(os.path.join(FR, f'check_{i:04d}.png'))
    p.stdin.write(fr.tobytes())
p.stdin.close(); p.wait(); print('ok', OUT)
