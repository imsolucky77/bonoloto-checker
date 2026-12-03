"""Foley + ambience from out/events_<edit>.json, plus the score → out/mix_<edit>.wav (48 kHz stereo). Usage: mix.py reel|story
Every sound is synthesised with numpy: the gold drop, the brush painting on paper, the knife in the soft crumb, the toppings,
the pen note, the garland, the shop-door bell, the mist; a warm room and a quiet Gràcia street."""
import os, sys, json
import numpy as np
import soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio.sfx import SR, add, noise, env_exp, t_, bp, hp, lp, norm, brown, thump, compress

EDIT = sys.argv[1] if len(sys.argv) > 1 else 'reel'
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
E = json.load(open(os.path.join(OUT, f'events_{EDIT}.json')))
DUR = E['dur']; N = int(DUR * SR); rng = np.random.default_rng(11)
fol = np.zeros((N + SR * 4, 2), np.float32); amb = np.zeros_like(fol)
def env_ar(d, a, r): tt = t_(d); return np.minimum(1, tt / max(a, 1e-4)) * np.minimum(1, (d - tt) / max(r, 1e-4))
def tone(f, d, tau): return np.sin(2 * np.pi * f * t_(d)) * env_exp(d, tau)
def mixa(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o

def drop():   # a wet drop landing on paper
    d = .35; tt = t_(d); f = 900 * np.exp(-tt / .05) + 300
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .04) * .6 + lp(noise(d), 1200) * env_exp(d, .03) * .4
def paint(d):   # the brush on cotton paper: band-passed noise, light tremolo, a panned sweep
    tt = t_(d); return bp(noise(d), 1200, 6000) * (.6 + .4 * np.abs(np.sin(2 * np.pi * 9 * tt))) * env_ar(d, .08, .25) * .5
def knife():   # a long knife through soft crumb: a dull, airy cut, no crunch
    d = .5; tt = t_(d); return (bp(noise(d), 400, 2500) * .6 + lp(noise(d), 300) * .4) * env_ar(d, .05, .2)
def crumb(): d = .6; tt = t_(d); return lp(noise(d), 900) * env_ar(d, .1, .35) * .5   # the halves part
def steam(d): return hp(noise(d), 3000) * env_ar(d, .6, 1.0) * .12
def wipe(): d = .45; tt = t_(d); return bp(noise(d), 700, 5000) * np.sin(np.pi * tt / d) ** 2 * .6
def toppings(kind):
    d = 1.0; x = np.zeros(int(d * SR))
    n, lo, hi, g = {'classico': (14, 1200, 5000, .7), 'pista': (40, 3000, 9000, .4), 'choc': (18, 800, 3500, .7), 'avel': (22, 900, 4000, .7)}[kind]
    for k in range(n):
        s = int((rng.random() ** .7) * .7 * SR); c = bp(noise(.03), lo, hi) * env_exp(.03, .006); x[s:s + len(c)] += c * g
    return x
def pen(): d = .35; tt = t_(d); return bp(noise(d), 2500, 8000) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 14 * tt))) * env_ar(d, .02, .1) * .5
def lights():
    d = 1.2; x = mixa(bp(noise(.02), 2000, 8000) * env_exp(.02, .003) * 1.2, np.zeros(int(d * SR)))
    for i in range(12): s = int(i * .07 * SR); c = tone(2600 + 180 * i, .25, .06); x[s:s + len(c)] += c * .2
    return x
def bell():   # the shop-door bell: two small brass bells on a spring
    d = 1.6; x = np.zeros(int(d * SR))
    for k, (f, s) in enumerate([(2350, 0), (3120, .06), (2350, .2), (3120, .27), (2350, .45)]):
        c = (tone(f, 1.0, .35) + tone(f * 2.76, 1.0, .12) * .4) * (.9 ** k); i = int(s * SR); x[i:i + len(c)] += c[:len(x) - i] * .5
    return x
def door(): d = .5; tt = t_(d); return mixa(lp(noise(d), 600) * np.sin(np.pi * tt / d) ** 2 * .6, thump(.3, 120))
def mist(): d = 1.0; tt = t_(d); b = brown(d); return (lp(b, 400) * (1 - tt) + lp(b, 1500) * tt) * np.sin(np.pi * tt / d) * .8
def chime():
    x = np.zeros(int(1.5 * SR))
    for k, f in enumerate([1568, 1976, 2349, 3136]): c = tone(f, 1.2, .3); i = int(k * .09 * SR); x[i:i + len(c)] += c[:len(x) - i] * .3
    return x

def make(e):
    ty = e['type']
    if ty in ('paint', 'steam'): return {'paint': paint, 'steam': steam}[ty](e.get('d', 1.0))
    if ty == 'toppings': return toppings(e['kind'])
    return {'drop': drop, 'knife': knife, 'crumb': crumb, 'wipe': wipe, 'pen': pen, 'lights': lights, 'bell': bell, 'door': door, 'mist': mist, 'chime': chime}[ty]()
GAIN = {'drop': .7, 'paint': .35, 'knife': .6, 'crumb': .45, 'steam': .5, 'wipe': .5, 'toppings': .5, 'pen': .45, 'lights': .4, 'bell': .55, 'door': .45, 'mist': .5, 'chime': .35}
for e in E['ev']:
    if e['type'] == 'amb': continue
    pan = {'paint': (rng.random() - .5) * .6, 'wipe': .3, 'pen': .3, 'bell': .15}.get(e['type'], 0)
    add(fol, np.asarray(make(e), np.float32), e['t'], GAIN[e['type']], pan)

def bed(kind, d):
    if kind == 'room':
        x = lp(brown(d), 250) * .35 + bp(noise(d), 300, 2000) * .03
        for i in range(int(d * 3)): s = int(rng.random() * (d - .1) * SR); c = bp(noise(.02), 1500, 6000) * env_exp(.02, .004); x[s:s + len(c)] += c * (.2 + rng.random() * .5)
        return x
    if kind == 'street':
        tt = t_(d); x = lp(brown(d), 350) * .5 + bp(noise(d), 300, 1500) * .1 * (.7 + .3 * np.sin(2 * np.pi * .3 * tt))
        for i in range(int(d * 1.6)): s = int((i * .6 + .05) * SR); c = lp(noise(.05), 1400) * env_exp(.05, .012); x[s:s + len(c)] += c[:max(0, len(x) - s)] * .35
        return x
AMB_G = {'room': .3, 'street': .6}
for e in E['ev']:
    if e['type'] != 'amb': continue
    t0 = max(0, e['t'] - .2); d = min(DUR, e['t1'] + .2) - t0
    add(amb, (norm(bed(e['kind'], d)) * env_ar(d, .4, .5)).astype(np.float32), t0, AMB_G[e['kind']], 0)

score, sr = sf.read(os.path.join(OUT, f'score_{EDIT}.wav'), dtype='float32'); assert sr == SR
mix = np.zeros((N, 2), np.float32); mix += score[:N]; mix += fol[:N] * .5; mix += amb[:N] * .2
for c in range(2): mix[:, c] = compress(mix[:, c], thr=.45, ratio=2.5)
f = int(.4 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]
mix *= .85 / np.abs(mix).max()
sf.write(os.path.join(OUT, f'mix_{EDIT}.wav'), mix, SR, subtype='FLOAT')
print(f'mix_{EDIT}.wav', round(N / SR, 2), 's')
