"""Foley + ambience from out/events.json, plus the score → out/mix.wav (48 kHz stereo). Run after music/score.py and events.mjs.
All synthesised with numpy: low-battery beeps in the rain, the can dropping, the "pssht", the riso rollers, the battery charging,
cuts and cans placed on wood, the espresso steam, the tap pour, the Christmas clink, the cargo bike's freewheel and brake,
the box lid, cans popping out, the end-card stamps and the logo hit; rain, a café, a dinner table and a night street."""
import os, sys, json
import numpy as np
import soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio.sfx import SR, add, noise, env_exp, t_, bp, hp, lp, norm, brown, thump, whoosh, compress

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
E = json.load(open(os.path.join(OUT, 'events.json')))
DUR = E['dur']; N = int(DUR * SR); rng = np.random.default_rng(7)
fol = np.zeros((N + SR * 3, 2), np.float32); amb = np.zeros_like(fol)
def env_ar(d, a, r): tt = t_(d); return np.minimum(1, tt / max(a, 1e-4)) * np.minimum(1, (d - tt) / max(r, 1e-4))
def tone(f, d, tau): return np.sin(2 * np.pi * f * t_(d)) * env_exp(d, tau)
def metal(parts, d): tt = t_(d); return sum(a * np.sin(2 * np.pi * f * tt + rng.random() * 6) * env_exp(d, tau) for f, a, tau in parts)
def mixa(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
def delay(x, s): return np.concatenate([np.zeros(int(s * SR)), x])

def beep(**_): d = .16; return np.sign(np.sin(2 * np.pi * 880 * t_(d))) * env_ar(d, .005, .02) * .18 + tone(1760, d, .05) * .1
def drop(**_):   # the can whistling down then landing
    d = .9; tt = t_(d); f = 1800 * np.exp(-tt / .4) + 200
    return mixa(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ar(d, .3, .1) * .12, delay(thump(.9, 70), .82), delay(metal([(1200, .4, .05), (2900, .25, .03)], .2), .82))
def pssht(**_):
    d = 1.4; tt = t_(d); burst = hp(noise(d), 2500) * (np.exp(-tt / .14) * .9 + .12 * np.exp(-tt / .7))
    fizz = np.zeros_like(tt)
    for i in range(160):
        s = int(rng.random() ** 1.5 * (d - .03) * SR); pp = tone(2500 + rng.random() * 4000, .012, .002); fizz[s:s + len(pp)] += pp * .25 * (1 - s / len(fizz))
    return burst + tone(2300, d, .004) * .5 + fizz
def roller(**_):
    d = .45; tt = t_(d); sh = bp(noise(d), 1800, 7000) * np.sin(np.pi * np.minimum(1, tt / .35)) ** 2 * .5
    return mixa(sh, thump(.7, 62), delay(metal([(1450, .5, .03), (2600, .35, .02)], .2), .12))
def charge(i=0, **_):   # one battery bar: a rising blip, higher each time
    d = .2; tt = t_(d); f = (600 + 150 * i) * (1 + .5 * tt / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ar(d, .01, .12) * .6
def cut(**_): d = .3; tt = t_(d); return bp(noise(d), 1500, 7000) * np.sin(np.pi * tt / d) ** 2 * .35
def place(**_): return mixa(thump(.6, 140), lp(noise(.08), 2000) * env_exp(.08, .015) * .6, metal([(1900, .25, .04), (3400, .15, .02)], .15))
def pour(d=1.4, **_):
    tt = t_(d); x = bp(noise(d), 500, 3000) * env_ar(d, .1, .3) * (.7 + .3 * np.sin(2 * np.pi * 11 * tt)) * .5
    gl = np.sin(2 * np.pi * np.cumsum(300 + 500 * tt / d) / SR) * .06 * env_ar(d, .2, .3); return x + gl
def steam(d=1.8, **_): tt = t_(d); return (hp(noise(d), 2500) * .5 + bp(noise(d), 600, 1500) * .2) * env_ar(d, .15, .9) * .4
def clink(**_):
    a = metal([(2093, 1, .18), (3327, .7, .14), (5210, .5, .09), (6911, .3, .06)], .7); b = metal([(2350, .8, .15), (3720, .6, .12), (5800, .4, .08)], .6)
    return mixa(a, delay(b, .035), delay(metal([(2640, .7, .16), (4100, .5, .1)], .6), .07)) * .5
def bike(d=1.4, **_):   # freewheel ticking slowing down, tyres on asphalt
    x = lp(noise(d), 700) * env_ar(d, .3, .3) * .3; t = 0; k = 0
    while t < d - .05:
        c = tone(3800, .015, .002) * .4; s = int(t * SR); x[s:s + len(c)] += c[:len(x) - s]; t += .035 + .03 * (t / d) ** 2; k += 1
    return x
def brake(**_): d = .45; tt = t_(d); return (bp(noise(d), 2500, 4500) * .25 + np.sin(2 * np.pi * 2900 * tt) * .05) * env_ar(d, .03, .2)
def lid(**_): d = .5; return mixa(thump(.5, 110), delay(bp(noise(.3), 300, 1500) * env_exp(.3, .08) * .5, .02), delay(tone(420, .3, .08) * .3, 0))
def pop(i=0, **_): d = .15; tt = t_(d); return np.sin(2 * np.pi * np.cumsum(300 + (900 + 200 * i) * tt / d) / SR) * env_ar(d, .005, .08) * .7
def stamp(i=0, **_): return mixa(thump(.8, 70 + 8 * i), metal([(1500 + 120 * i, .5, .025), (2700, .3, .015)], .12)) * .8
def logo(**_):
    x = np.zeros(int(1.6 * SR))
    for k, f in enumerate([1568, 1976, 2349, 3136]): c = tone(f, 1.3, .35); s = int(k * .07 * SR); x[s:s + len(c)] += c[:len(x) - s] * .25
    return mixa(x, thump(.9, 55))
def sign(**_): d = .3; tt = t_(d); return bp(noise(d), 2000, 7000) * np.sin(np.pi * np.minimum(1, tt / .25)) ** 2 * .3
FX = {'beep': (beep, .45), 'drop': (drop, .7), 'pssht': (pssht, .9), 'roller': (roller, .7), 'charge': (charge, .5), 'cut': (cut, .35),
      'place': (place, .6), 'pour': (pour, .6), 'steam': (steam, .45), 'clink': (clink, .9), 'bike': (bike, .55), 'brake': (brake, .4),
      'lid': (lid, .6), 'pop': (pop, .5), 'stamp': (stamp, .55), 'logo': (logo, .6), 'sign': (sign, .3)}
PAN = {'beep': .2, 'sign': .25, 'pour': .2, 'steam': -.2, 'bike': -.3}
for e in E['ev']:
    if e['type'] == 'amb': continue
    fn, g = FX[e['type']]; kw = {k: v for k, v in e.items() if k in ('i', 'd')}
    add(fol, np.asarray(fn(**kw), np.float32), e['t'], g, PAN.get(e['type'], 0) + (.25 * (e.get('i', 0) - 1) if e['type'] == 'pop' else 0))

def bed(kind, d):
    tt = t_(d)
    if kind == 'rain':
        x = hp(noise(d), 1500) * .25 + lp(brown(d), 500) * .3
        for i in range(int(d * 40)):
            s = int(rng.random() * (d - .02) * SR); c = bp(noise(.015), 2000, 7000) * env_exp(.015, .003); x[s:s + len(c)] += c * rng.random() * .5
        return x
    if kind in ('cafe', 'dinner'):
        x = bp(noise(d), 300, 2600) * .25 * (.5 + .5 * np.abs(np.sin(2 * np.pi * (4.3 + .7 * np.sin(2 * np.pi * .3 * tt)) * tt)) ** 3)
        for i in range(int(d * (1.2 if kind == 'cafe' else 2))):
            s = int(rng.random() * (d - .3) * SR); c = tone(2500 + rng.random() * 3000, .2, .03); x[s:s + len(c)] += c * .15
        return x
    if kind == 'street':
        x = lp(brown(d), 350) * .5 + bp(noise(d), 300, 1500) * .1 * (.7 + .3 * np.sin(2 * np.pi * .3 * tt))
        return x
    raise KeyError(kind)
AMB_G = {'rain': .7, 'cafe': .35, 'dinner': .4, 'street': .45}
for e in E['ev']:
    if e['type'] != 'amb': continue
    t0 = max(0, e['t'] - .1); d = min(DUR, e['t1'] + .2) - t0
    add(amb, (norm(bed(e['kind'], d)) * env_ar(d, .05 if t0 < .1 else .3, .4)).astype(np.float32), t0, AMB_G[e['kind']], 0)

score, sr = sf.read(os.path.join(OUT, 'score.wav'), dtype='float32'); assert sr == SR
mix = np.zeros((N, 2), np.float32); mix += score[:N]; mix += fol[:N] * .55; mix += amb[:N] * .22
for c in range(2): mix[:, c] = compress(mix[:, c], thr=.45, ratio=2.5)
f = int(.5 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]
mix *= .85 / np.abs(mix).max()
sf.write(os.path.join(OUT, 'mix.wav'), mix, SR, subtype='FLOAT')
print('mix.wav', round(N / SR, 2), 's')
