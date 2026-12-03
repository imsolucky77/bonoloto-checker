"""Foley + ambience from events.json, plus the score → out/mix.wav (48 kHz stereo). Run after music/score.py and events.mjs."""
import os, sys, json
import numpy as np
import soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio.sfx import SR, add, noise, env_exp, t_, bp, hp, lp, norm, brown, thump, whoosh, compress

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
E = json.load(open(os.path.join(HERE, 'events.json')))
DUR = E['dur']; N = int(DUR * SR)
rng = np.random.default_rng(5)
fol = np.zeros((N + SR * 2, 2), np.float32); amb = np.zeros_like(fol)

def env_ar(d, a, r):
    tt = t_(d); return np.minimum(1, tt / max(a, 1e-4)) * np.minimum(1, (d - tt) / max(r, 1e-4))
def metal(parts, d, v=1.):
    tt = t_(d); return sum(a * np.sin(2 * np.pi * f * tt + rng.random() * 6) * env_exp(d, tau) for f, a, tau in parts) * v

# ── foley ──
def roller():   # the riso machine: paper feed "shhk" + drum "ka-chunk"
    d = .45; tt = t_(d); sh = bp(noise(d), 1800, 7000) * np.sin(np.pi * np.minimum(1, tt / .35)) ** 2 * .5
    k = np.zeros(int(d * SR)); th = thump(.9, 62); k[:len(th)] += th[:len(k)]
    cl = metal([(1450, .5, .03), (2600, .35, .02), (520, .5, .05)], .2); s = int(.12 * SR); k[s:s + len(cl)] += cl[:len(k) - s]
    return sh + k * .8
def clang():
    x = metal([(392, 1, .9), (1043, .6, .6), (1771, .45, .45), (2618, .3, .3), (3907, .2, .2)], 1.6) * .5
    h = hp(noise(.05), 2000) * env_exp(.05, .006) * .5; x[:len(h)] += h; return x
def glow():
    d = 1.2; tt = t_(d); return (bp(noise(d), 3000, 9000) * .25 + sum(np.sin(2 * np.pi * f * tt) for f in (1976, 2349, 3136)) * .06) * np.sin(np.pi * tt / d) ** 2
def tick(): d = .06; return np.sin(2 * np.pi * 3300 * t_(d)) * env_exp(d, .008) * .6
def plunge():
    d = .9; tt = t_(d); return lp(noise(d), 900) * env_ar(d, .25, .5) * .7 + np.sin(2 * np.pi * np.cumsum(140 + 260 * tt) / SR) * env_exp(d, .2) * .4
def bud(k=0):
    d = .25; tt = t_(d); f = (170 + 200 * tt / d) * (1.25 if k else 1)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ar(d, .01, .18) * .8
def pssht():
    d = 1.4; tt = t_(d)
    burst = hp(noise(d), 2500) * (np.exp(-tt / .14) * .9 + .12 * np.exp(-tt / .7))
    click = np.sin(2 * np.pi * 2300 * tt) * env_exp(d, .004)
    fizz = np.zeros_like(tt)
    for i in range(160):
        s = int(rng.random() ** 1.5 * (d - .03) * SR); pp = np.sin(2 * np.pi * (2500 + rng.random() * 4000) * t_(.012)) * env_exp(.012, .002)
        fizz[s:s + len(pp)] += pp * .25 * (1 - s / len(fizz))
    return burst + click * .5 + fizz
def gulp(k=0):
    d = .2; tt = t_(d); f = 210 - 120 * tt / d
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * .7 + lp(noise(d), 600) * .3) * env_ar(d, .015, .12) * (1.1 if k else .9)
def slide(d=1.8):
    tt = t_(d); return bp(noise(d), 350, 1600) * env_ar(d, .3, .4) * (.6 + .4 * np.sin(2 * np.pi * 7 * tt)) * .35
def clink():
    a = metal([(2093, 1, .18), (3327, .7, .14), (5210, .5, .09), (6911, .3, .06)], .7)
    b = metal([(2350, .8, .15), (3720, .6, .12), (5800, .4, .08)], .6); out = np.zeros(int(.75 * SR)); out[:len(a)] += a; s = int(.035 * SR); out[s:s + len(b)] += b[:len(out) - s]
    return out * .55
def wave(k=0):
    d = 2.4; tt = t_(d); e = np.sin(np.pi * np.minimum(1, tt / d)) ** 1.5
    return (lp(brown(d), 900) * .8 + hp(noise(d), 2500) * .25 * np.sin(np.pi * tt / d) ** 4) * e * (.85 if k else 1)
def splash(k=0):
    d = .7; tt = t_(d); x = bp(noise(d), 700, 9000) * env_exp(d, .13)
    for i in range(30):
        s = int(rng.random() * .5 * SR); dr = np.sin(2 * np.pi * (900 + rng.random() * 1800) * t_(.02)) * env_exp(.02, .004); x[s:s + len(dr)] += dr * .3
    return x * (.8 if k else 1)

def stamp(i=0):   # a short ka-chunk per letter
    d = .22; x = np.zeros(int(d * SR)); th = thump(.8, 70 + 8 * i); x[:len(th)] += th[:len(x)]
    cl = metal([(1500 + 120 * i, .5, .025), (2700, .3, .015)], .12); x[:len(cl)] += cl; return x * .8
def wipe():
    d = .45; tt = t_(d); return bp(noise(d), 1800, 7000) * np.sin(np.pi * tt / d) ** 2 * .45
FOLEY = {'stamp': (stamp, .6), 'wipe': (wipe, .5), 'roller': (roller, .9), 'clang': (clang, .8), 'glow': (glow, .5), 'jar': (tick, .35), 'plunge': (plunge, .7), 'bud': (bud, .55),
         'pssht': (pssht, 1.0), 'gulp': (gulp, .65), 'swish': (lambda: whoosh(.35), .35), 'slide': (slide, .6), 'clink': (clink, 1.0),
         'wave': (wave, .9), 'splash': (splash, .75)}
for e in E['ev']:
    ty = e['type']
    if ty == 'amb': continue
    f, gain = FOLEY[ty]
    x = f(e['k']) if 'k' in e and ty in ('bud', 'gulp', 'wave', 'splash') else (f(e['i']) if ty == 'stamp' else f())
    pan = {'clang': .2, 'pssht': -.1, 'clink': 0, 'jar': .3 * ((e.get('i', 0) % 2) * 2 - 1)}.get(ty, 0)
    if ty == 'slide':   # four cans sliding in from four corners
        for i, p in enumerate([-.7, .7, .6, -.6]): add(fol, slide(1.8 - i * .1).astype(np.float32), e['t'] + i * .12, gain * .7, p)
        continue
    add(fol, np.asarray(x, np.float32), e['t'], gain, pan)

# ── ambience beds (with J- and L-cuts: each starts a little early / runs a little over) ──
def bed(kind, d):
    tt = t_(d)
    if kind == 'press': return (np.sin(2 * np.pi * 50 * tt) * .2 + np.sin(2 * np.pi * 100 * tt) * .1 + bp(noise(d), 400, 2000) * .08) * .4
    if kind == 'workshop':
        x = np.sin(2 * np.pi * 100 * tt) * .08 + np.sin(2 * np.pi * 150 * tt) * .04 + lp(brown(d), 300) * .3
        for i in range(int(d * 2)):
            s = int(rng.random() * (d - .1) * SR); dr = np.sin(2 * np.pi * np.cumsum(1200 + 900 * t_(.05)) / SR) * env_exp(.05, .012); x[s:s + len(dr)] += dr * .4
        return x
    if kind == 'fizz':
        x = hp(noise(d), 4000) * .03
        for i in range(int(d * 90)):
            s = int(rng.random() * (d - .02) * SR); f = 700 + rng.random() ** 2 * 3500
            pp = np.sin(2 * np.pi * np.cumsum(f * (1 + 1.5 * t_(.015) / .015)) / SR) * env_exp(.015, .003); x[s:s + len(pp)] += pp * (.1 + .25 * rng.random())
        return x
    if kind in ('sea', 'beach'):
        m = .6 + .4 * np.sin(2 * np.pi * tt / (3.2 if kind == 'sea' else 2.6)) ** 2
        return (lp(brown(d), 700) * .6 + hp(noise(d), 3000) * .05) * m * (.7 if kind == 'sea' else .9)
    if kind == 'terrace':
        x = bp(noise(d), 300, 2600) * .25
        syl = np.abs(np.sin(2 * np.pi * (4.3 + .7 * np.sin(2 * np.pi * .3 * tt)) * tt)) ** 3
        x *= .5 + .5 * syl
        for i in range(3):   # glasses and cutlery far away
            s = int(rng.random() * (d - .3) * SR); c = np.sin(2 * np.pi * (3000 + rng.random() * 2000) * t_(.2)) * env_exp(.2, .03); x[s:s + len(c)] += c * .15
        return x
    raise KeyError(kind)
LEAD = {'sea': (.15, .0), 'beach': (.45, 0), 'fizz': (0, .0), 'workshop': (0, .5), 'terrace': (0, .4), 'press': (0, .2)}
AMB_G = {'press': .35, 'workshop': .5, 'fizz': .55, 'sea': .55, 'terrace': .45, 'beach': .6}
for e in E['ev']:
    if e['type'] != 'amb': continue
    k = e['kind']; pre, post = LEAD[k]; t0 = e['t'] - pre; t1 = e['t1'] + post; d = t1 - t0
    x = norm(bed(k, d)) * env_ar(d, .15 if pre else .03, .3 if post else .05)
    if k == 'fizz':   # the silent bar keeps only a whisper of the fizz
        tt = t_(d) + t0; x *= np.where(tt > 11.0, .35, 1.0)
    add(amb, x.astype(np.float32), max(0, t0), AMB_G[k], 0)
# the band's bar of silence: the ambience thins out too, the "pssht" at 12.0 is the first loud sound after it
a = int(11.05 * SR); b = int(12.0 * SR); amb[a:b] *= .5

# ── score + mix ──
score, sr = sf.read(os.path.join(OUT, 'score.wav'), dtype='float32'); assert sr == SR
mix = np.zeros((N, 2), np.float32)
mix += score[:N] * 1.0
mix += fol[:N] * .55
mix += amb[:N] * .22
for c in range(2): mix[:, c] = compress(mix[:, c], thr=.45, ratio=2.5)
mix *= .85 / np.abs(mix).max()
sf.write(os.path.join(OUT, 'mix.wav'), mix, SR, subtype='FLOAT')
print('mix.wav', round(N / SR, 2), 's')
