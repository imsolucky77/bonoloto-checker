"""Foley + ambience from events.json, plus the score → out/mix.wav (48 kHz stereo). Run after music/score.py and events.mjs."""
import os, sys, json
import numpy as np
import soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio.sfx import SR, add, noise, env_exp, t_, bp, hp, lp, norm, brown, thump, whoosh, compress

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
E = json.load(open(os.path.join(HERE, 'events.json')))
DUR = E['dur']; N = int(DUR * SR)
rng = np.random.default_rng(9)
fol = np.zeros((N + SR * 3, 2), np.float32); amb = np.zeros_like(fol)
def env_ar(d, a, r): tt = t_(d); return np.minimum(1, tt / max(a, 1e-4)) * np.minimum(1, (d - tt) / max(r, 1e-4))
def tone(f, d, tau): return np.sin(2 * np.pi * f * t_(d)) * env_exp(d, tau)

def pull(i=0):      # squeegee across the screen: a rubbery "shhhk"
    d = .45; tt = t_(d); return bp(noise(d), 900 + 120 * i, 5000) * np.sin(np.pi * tt / d) ** 2 * .5
def sweep(): d = .4; tt = t_(d); return bp(noise(d), 700, 6000) * np.sin(np.pi * tt / d) ** 2 * .6
def frond():
    d = .45; tt = t_(d); x = bp(noise(d), 1500, 8000) * np.sin(np.pi * tt / d) ** 3
    return x * (.6 + .4 * np.abs(np.sin(2 * np.pi * 22 * tt)))
def drop(i=0):      # a berry falls into the leaves below
    d = .25; tt = t_(d); f = 520 - 300 * tt / d + 40 * i
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .05) * .6 + bp(noise(d), 2000, 6000) * env_exp(d, .02) * .3)
def swell():
    d = 1.0; tt = t_(d); b = brown(d); return (lp(b, 300) * (1 - tt) + lp(b, 1200) * tt) * (tt / d) ** 2 * .9
def stamp(k=0):
    d = .12; x = np.zeros(int(d * SR)); th = thump(.6, 90 + 4 * (k % 4)); x[:min(len(th), len(x))] += th[:len(x)]
    return x + bp(noise(d), 1200, 4000) * env_exp(d, .01) * .3
def mixa(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
def pin(): return mixa(thump(1.0, 60), tone(1800, .3, .05) * .3)
def plop(i=0):
    d = .3; tt = t_(d); f = 300 + 500 * np.exp(-tt / .03) + 30 * i
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .06) * .8 + lp(noise(d), 1500) * env_exp(d, .03) * .3
def blender(d):
    tt = t_(d); f = 110 + 60 * np.minimum(1, tt / .4)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * .3 + bp(noise(d), 400, 2500) * .5 + np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .05
    return x * env_ar(d, .15, .25) * .6
def cup():          # cup set down on the counter + ice
    d = .5; x = mixa(thump(.7, 120), np.zeros(int(d * SR)))
    for i in range(6):
        s = int((.03 + rng.random() * .2) * SR); c = tone(2500 + rng.random() * 3000, .06, .01); x[s:s + len(c)] += c * .3
    return x
def topping(i=0):
    d = .25; tt = t_(d)
    if i == 0:   # granola crunch
        x = np.zeros(int(d * SR))
        for k in range(20): s = int(rng.random() * .18 * SR); c = bp(noise(.015), 1500, 7000) * env_exp(.015, .003); x[s:s + len(c)] += c
        return x * .7
    if i == 4:   # cream drizzle
        d = .6; tt = t_(d); return lp(noise(d), 900) * env_ar(d, .05, .3) * .5
    f = [0, 260, 200, 380][i]
    return np.sin(2 * np.pi * np.cumsum(f + 200 * np.exp(-tt / .02)) / SR) * env_exp(d, .05) * .7 + lp(noise(d), 1200) * env_exp(d, .02) * .3
def door(): d = .4; tt = t_(d); return lp(noise(d), 700) * np.sin(np.pi * tt / d) ** 2 * .7
def ice():
    d = .6; x = np.zeros(int(d * SR))
    for i in range(10): s = int(rng.random() * .4 * SR); c = tone(2000 + rng.random() * 3500, .08, .015); x[s:s + len(c)] += c * .35
    return x + hp(noise(d), 3000) * env_exp(d, .05) * .1
def pop(i=0): d = .18; tt = t_(d); f = 600 + 900 * np.exp(-tt / .02) + 120 * i; return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .05) * .8
def snap(): return mixa(thump(1.0, 80) * .9, bp(noise(.08), 1500, 8000) * env_exp(.08, .01) * .6)

def make(e):
    ty = e['type']
    if ty in ('pull', 'drop', 'plop', 'topping', 'pop'): return {'pull': pull, 'drop': drop, 'plop': plop, 'topping': topping, 'pop': pop}[ty](e.get('i', 0))
    if ty == 'stamp': return stamp(e.get('k', 0))
    if ty == 'blender': return blender(e['t1'] - e['t'])
    if ty == 'whoosh': return whoosh(.45)
    return {'sweep': sweep, 'frond': frond, 'swell': swell, 'pin': pin, 'cup': cup, 'door': door, 'ice': ice, 'snap': snap}[ty]()
GAIN = {'pull': .45, 'sweep': .55, 'frond': .5, 'drop': .55, 'swell': .5, 'stamp': .35, 'pin': .6, 'plop': .6, 'blender': .45, 'cup': .6,
        'topping': .55, 'door': .5, 'ice': .5, 'whoosh': .6, 'pop': .5, 'snap': .8}
for e in E['ev']:
    if e['type'] == 'amb': continue
    pan = {'stamp': -.3 + .05 * e.get('k', 0), 'drop': .2, 'topping': -.2 + .1 * e.get('i', 0), 'pull': (-1) ** e.get('i', 0) * .2}.get(e['type'], 0)
    add(fol, np.asarray(make(e), np.float32), e['t'], GAIN[e['type']], pan)

def bed(kind, d):
    tt = t_(d)
    if kind == 'jungle':
        x = bp(noise(d), 3000, 8000) * .05 * (1 + .5 * np.sin(2 * np.pi * 9 * tt)) + lp(brown(d), 500) * .2   # insects + river
        for i in range(int(d * 2.5)):   # birds: chirps with a falling glide
            s = int(rng.random() * (d - .3) * SR); n = rng.integers(2, 5); f0 = 2500 + rng.random() * 2500
            for k in range(n):
                dd = .07; c = np.sin(2 * np.pi * np.cumsum(f0 * (1.2 - .4 * t_(dd) / dd)) / SR) * env_ar(dd, .01, .04); o = s + int(k * .1 * SR); x[o:o + len(c)] += c * .3
        return x
    if kind == 'paper': return bp(noise(d), 500, 4000) * .1 + lp(brown(d), 200) * .1
    if kind == 'shop':
        x = bp(noise(d), 250, 2500) * .2 * (.6 + .4 * np.abs(np.sin(2 * np.pi * 3.7 * tt)) ** 3)
        for i in range(int(d * .8)): s = int(rng.random() * (d - .2) * SR); c = tone(2600 + rng.random() * 2000, .15, .03); x[s:s + len(c)] += c * .12
        return x
    if kind == 'street':
        x = lp(brown(d), 400) * .4 + bp(noise(d), 300, 2000) * .12
        for i in range(int(d * 2)): s = int(i * .5 * SR); c = lp(noise(.06), 1500) * env_exp(.06, .015); x[s:s + len(c)] += c * .4   # steps on the beat
        return x
    raise KeyError(kind)
AMB_G = {'jungle': .6, 'paper': .3, 'shop': .45, 'street': .55}
for e in E['ev']:
    if e['type'] != 'amb': continue
    t0 = max(0, e['t'] - .2); d = e['t1'] + .2 - t0
    x = norm(bed(e['kind'], d)) * env_ar(d, .2, .3)
    add(amb, x.astype(np.float32), t0, AMB_G[e['kind']], 0)

score, sr = sf.read(os.path.join(OUT, 'score.wav'), dtype='float32'); assert sr == SR
mix = np.zeros((N, 2), np.float32)
mix += score[:N]; mix += fol[:N] * .5; mix += amb[:N] * .2
a, b = int(31.5 * SR), int(32.0 * SR); mix[a:b] *= .25   # the cut before the logo
for c in range(2): mix[:, c] = compress(mix[:, c], thr=.45, ratio=2.5)
f = int(.5 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]
mix *= .85 / np.abs(mix).max()
sf.write(os.path.join(OUT, 'mix.wav'), mix, SR, subtype='FLOAT')
print('mix.wav', round(N / SR, 2), 's')
