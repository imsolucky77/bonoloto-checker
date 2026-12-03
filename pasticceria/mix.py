"""Paper foley + ambience from events.json, plus the score → out/mix.wav (48 kHz stereo). Run after music/score.py and events.mjs.
Every sound is synthesised with numpy (no samples): page turns, pop-up pieces, the stamp, glaze, toppings, the shop door, the awning,
the garland lights, the pin, the counter flips, a small room tone (a fire crackle under the desk lamp) and a quiet street for Carrer de Verdi."""
import os, sys, json
import numpy as np
import soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio.sfx import SR, add, noise, env_exp, t_, bp, hp, lp, norm, brown, thump, whoosh, compress, creak

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
E = json.load(open(os.path.join(HERE, 'events.json')))
DUR = E['dur']; N = int(DUR * SR)
rng = np.random.default_rng(7)
fol = np.zeros((N + SR * 3, 2), np.float32); amb = np.zeros_like(fol)
def env_ar(d, a, r): tt = t_(d); return np.minimum(1, tt / max(a, 1e-4)) * np.minimum(1, (d - tt) / max(r, 1e-4))
def tone(f, d, tau): return np.sin(2 * np.pi * f * t_(d)) * env_exp(d, tau)
def mixa(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o

def page():          # a stiff card page: a rising swish and a soft slap as it lands
    d = .55; tt = t_(d); sw = bp(noise(d), 600, 5000) * np.sin(np.pi * np.minimum(1, tt / .45)) ** 2 * .5
    sl = np.zeros(int(d * SR)); s = int(.44 * SR); c = lp(noise(.08), 1800) * env_exp(.08, .012); sl[s:s + len(c)] += c[:len(sl) - s] * .9
    return sw + sl
def pop(s=0):        # a folded piece snapping upright
    d = .16; tt = t_(d); f = 380 + 600 * np.exp(-tt / .015) + 25 * (s % 5)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .03) * .35 + bp(noise(d), 1500, 7000) * env_exp(d, .008) * .7
def boxdrop(): return mixa(thump(.8, 85), lp(noise(.2), 1200) * env_exp(.2, .03) * .5)
def stamp(): return mixa(thump(1.2, 60), bp(noise(.15), 300, 2500) * env_exp(.15, .02) * .8)   # rubber stamp on cardboard
def sparkle(d):
    x = np.zeros(int(d * SR))
    for i in range(int(d * 14)):
        s = int(rng.random() * (d - .25) * SR); c = tone(3200 + rng.random() * 4500, .25, .06); x[s:s + len(c)] += c * .25 * (1 - s / len(x)) ** .5
    return x
def glaze():         # thick icing settling: a low soft slide
    d = .7; tt = t_(d); return lp(noise(d), 700) * env_ar(d, .08, .4) * .7 + np.sin(2 * np.pi * np.cumsum(140 - 40 * tt) / SR) * env_ar(d, .05, .5) * .15
def toppings(kind):
    d = .8; x = np.zeros(int(d * SR))
    n, lo, hi, g = {'almond': (14, 1200, 5000, .8), 'pista': (26, 3000, 9000, .5), 'choc': (16, 800, 3500, .8), 'hazel': (14, 900, 4000, .9)}[kind]
    for k in range(n):
        s = int((rng.random() ** .7) * .55 * SR); dd = .03; c = bp(noise(dd), lo, hi) * env_exp(dd, .006); x[s:s + len(c)] += c * g
    return x
def hinge(): return mixa(creak(.7) * .7, lp(noise(.3), 900) * env_exp(.3, .08) * .4)
def awning():        # canvas unrolling
    d = .5; tt = t_(d); return bp(noise(d), 300, 2500) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 18 * tt))) * env_ar(d, .05, .2) * .6
def lights():        # a switch click then a soft electric shimmer
    d = .9; tt = t_(d); x = mixa(bp(noise(.02), 2000, 8000) * env_exp(.02, .003) * 1.5, np.zeros(int(d * SR)))
    return x + np.sin(2 * np.pi * 100 * tt) * .03 * env_ar(d, .1, .5) + sparkle(d) * .6
def pinfall(): d = .3; tt = t_(d); return bp(noise(d), 2000, 7000) * (tt / d) ** 2 * .3
def pinland(): return mixa(thump(.9, 110), tone(2400, .25, .05) * .35)
def flip(): return mixa(bp(noise(.06), 900, 5000) * env_exp(.06, .01), np.zeros(int(.12 * SR)) , lp(noise(.12), 1500) * env_exp(.12, .02) * .3)
def button(): return mixa(tone(1320, .4, .1) * .4, tone(1760, .4, .08) * .3, thump(.5, 140))
def sign():          # a card arriving on its strings
    d = .25; tt = t_(d); return bp(noise(d), 700, 4500) * env_exp(d, .05) * .4 + np.sin(2 * np.pi * np.cumsum(220 + 80 * np.exp(-tt / .03)) / SR) * env_exp(d, .05) * .12

def make(e):
    ty = e['type']
    if ty == 'pop': return pop(e.get('s', 0))
    if ty == 'sparkle': return sparkle(e.get('d', 1.2))
    if ty == 'toppings': return toppings(e['kind'])
    if ty == 'whoosh': return whoosh(.45)
    return {'page': page, 'boxdrop': boxdrop, 'stamp': stamp, 'glaze': glaze, 'hinge': hinge, 'awning': awning, 'lights': lights,
            'pinfall': pinfall, 'pinland': pinland, 'flip': flip, 'button': button, 'sign': sign}[ty]()
GAIN = {'page': .6, 'pop': .4, 'boxdrop': .6, 'stamp': .9, 'sparkle': .35, 'glaze': .55, 'toppings': .5, 'hinge': .5, 'awning': .5,
        'lights': .45, 'pinfall': .4, 'pinland': .6, 'flip': .45, 'button': .45, 'sign': .3, 'whoosh': .5}
for e in E['ev']:
    if e['type'] == 'amb': continue
    pan = {'page': .25, 'pop': (rng.random() - .5) * .5, 'toppings': -.15}.get(e['type'], 0)
    add(fol, np.asarray(make(e), np.float32), e['t'], GAIN[e['type']], pan)

def bed(kind, d):
    tt = t_(d)
    if kind == 'room':   # a warm quiet room: low air + a log fire crackling somewhere
        x = lp(brown(d), 250) * .35 + bp(noise(d), 300, 2000) * .03
        for i in range(int(d * 3)):
            s = int(rng.random() * (d - .1) * SR); c = bp(noise(.02), 1500, 6000) * env_exp(.02, .004); x[s:s + len(c)] += c * (.2 + rng.random() * .5)
        return x
    if kind == 'street':  # a quiet Gràcia street at dusk: distant traffic, steps, far voices murmuring
        x = lp(brown(d), 350) * .5 + bp(noise(d), 300, 1500) * .1 * (.7 + .3 * np.sin(2 * np.pi * .3 * tt))
        for i in range(int(d * 1.6)): s = int((i * .6 + .05) * SR); c = lp(noise(.05), 1400) * env_exp(.05, .012); x[s:s + len(c)] += c[:max(0, len(x) - s)] * .35
        return x
    raise KeyError(kind)
AMB_G = {'room': .35, 'street': .6}
for e in E['ev']:
    if e['type'] != 'amb': continue
    t0 = max(0, e['t'] - .2); d = min(DUR, e['t1'] + .2) - t0
    x = norm(bed(e['kind'], d)) * env_ar(d, .4, .5)
    add(amb, x.astype(np.float32), t0, AMB_G[e['kind']], 0)

score, sr = sf.read(os.path.join(OUT, 'score.wav'), dtype='float32'); assert sr == SR
mix = np.zeros((N, 2), np.float32)
mix += score[:N]; mix += fol[:N] * .5; mix += amb[:N] * .2
for c in range(2): mix[:, c] = compress(mix[:, c], thr=.45, ratio=2.5)
f = int(.5 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]
mix *= .85 / np.abs(mix).max()
sf.write(os.path.join(OUT, 'mix.wav'), mix, SR, subtype='FLOAT')
print('mix.wav', round(N / SR, 2), 's')
