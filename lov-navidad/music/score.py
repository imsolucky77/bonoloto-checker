"""Original score for "Recárgate de LŌV" (LŌV Ferments, Christmas). E minor → G major, 30 s.
Shape: a cold, sparse music-box intro over the rain (0–3.5), a riser under the falling can, the groove starts on the "pssht"
at 4.4 (bar = 2.04 s, ≈118 BPM, so the final hit lands on the end card at 24.8), sleigh bells from the Christmas table,
then a soft half-time outro under the call to action with a held chord.
Instruments: kalimba, music box, nylon guitar and upright-bass pizzicato (core/audio/pluck.py physical models), drum machine
and sleigh bells synthesised here with numpy. Writes out/score.wav (48 kHz stereo float). No samples."""
import os, sys
import numpy as np
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import pluck as P
from core.audio.sfx import SR, add, noise, env_exp, t_, bp, hp, lp

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'out'); os.makedirs(OUT, exist_ok=True)
DUR = 30.0; G0 = 4.4; END = 24.8; BAR = (END - G0) / 10; BEAT = BAR / 4; XMAS = 17.9
N = int(DUR * SR); rng = np.random.default_rng(23)
bus = {k: np.zeros((N + SR * 4, 2), np.float32) for k in ['drums', 'bass', 'gtr', 'kal', 'box', 'bells', 'fx']}
def put(b, x, t, g=1., pan=0.):
    if 0 <= t < DUR: add(bus[b], np.asarray(x, np.float32), t, g, pan)

CH = {'G': (43, [55, 59, 62, 66]), 'Em': (40, [52, 55, 59, 62]), 'C': (36, [48, 55, 59, 64]), 'D': (38, [50, 54, 57, 62]),
      'Am': (45, [57, 60, 64, 67]), 'B7': (47, [51, 54, 57, 59])}
PROG = ['G', 'Em', 'C', 'D']

def kick(v=1.):
    d = .4; tt = t_(d); f = 52 + 70 * np.exp(-tt / .035)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .07) + hp(noise(d), 3000) * env_exp(d, .003) * .15) * v
def brush(v=1.):
    d = .25; return (bp(noise(d), 900, 7000) * env_exp(d, .07) + np.sin(2 * np.pi * 190 * t_(d)) * env_exp(d, .03) * .3) * v * .55
def shaker(v=1.):
    d = .07; tt = t_(d); return hp(noise(d), 5500) * np.minimum(1, tt / .012) * np.exp(-tt / .022) * v * .5
def clave(v=1.):
    d = .12; tt = t_(d); return (np.sin(2 * np.pi * 2480 * tt) * env_exp(d, .025) + .5 * np.sin(2 * np.pi * 1650 * tt) * env_exp(d, .02)) * v * .5
def crash(v=1.): d = 2.2; return hp(noise(d), 3500) * env_exp(d, .55) * v * .45
def sleigh(v=1.):   # a shake of small jingle bells
    d = .3; x = np.zeros(int(d * SR))
    for i in range(9):
        f = 4000 + rng.random() * 4500; s = int(rng.random() * .05 * SR); c = np.sin(2 * np.pi * f * t_(.2)) * env_exp(.2, .05); x[s:s + len(c)] += c[:len(x) - s] * .2
    return (x + hp(noise(d), 7000) * env_exp(d, .04) * .2) * v

# ── 0–3.5: winter. music box over a held low E, slow and a little lonely ──
put('bass', P.pluck('upright_bass_pizz', 28, 3.0, .55), 0.05, .8)
for t, m in [(.15, 83), (.75, 79), (1.35, 76), (2.0, 78), (2.6, 74), (3.1, 71)]:
    put('box', P.pluck('music_box', m, None, .5), t, .8, .3 * np.sin(t * 2))
for t, m in [(1.0, 64), (2.3, 62)]: put('kal', P.pluck('kalimba', m, None, .4), t, .6, -.3)
# riser under the falling can (3.5 → 4.4)
d = .9; n = noise(d); tt = t_(d); out = np.zeros_like(n)
for i in range(0, len(n), 480):
    hi = min(len(n), i + 480); f = 500 + 6000 * (i / len(n)) ** 2
    out[i:hi] = bp(n[max(0, i - 2000):hi], f * .8, min(f * 1.25, 20000))[-(hi - i):]
put('fx', out * np.minimum(1, tt / .85) ** 2 * (tt < .88) * .4, 3.5)
for i in range(6): put('kal', P.pluck('kalimba', [64, 67, 71, 74, 76, 79][i], .3, .4 + .06 * i), 3.6 + i * .13, .6, -.3 + .1 * i)

# ── 4.4–24.8: the groove, 10 bars ──
HOOK = [(0, 79), (.5, 86), (1.0, 83), (1.5, 86), (2.5, 88), (3.0, 86)]
BELL_TUNE = [(0, 83), (1, 83), (2, 83, 2), (4, 83), (5, 83), (6, 83, 2), (8, 83), (9, 86), (10, 79), (11.5, 81), (12, 83, 4)]
for b in range(10):
    t0 = G0 + b * BAR; name = PROG[b % 4]; r, c = CH[name]
    for dt, iv, dd in ((0, 0, .45), (.75, 0, .2), (1.0, 7, .45), (1.5, 12, .2), (1.75, 7, .2)):
        put('bass', P.pluck('upright_bass_pizz', r + iv, dd, .85), t0 + dt * BAR / 2, 1.0, -.05)
    for k in range(4):
        tb = t0 + k * BEAT
        if k in (0, 2): put('drums', kick(1.0), tb)
        if k in (1, 3): put('drums', brush(1.0), tb, 1.0, .1)
    if b % 2 == 1: put('drums', kick(.6), t0 + 2.5 * BEAT)
    for j in range(16): put('drums', shaker(.45 + .4 * (j % 4 == 2)), t0 + j * BEAT / 4, .6, .35)
    for k in [1.25, 2.5, 3.5]: put('drums', clave(.6), t0 + k * BEAT, .5, -.35)
    for k in [.5, 1.5, 2.5, 3.0, 3.5]:
        put('gtr', P.strum('nylon_guitar', c, .22, .7, spread=.012, up=(k == 3.0)), t0 + k * BEAT, .85, -.25)
    if t0 + BAR <= XMAS + .1 and b >= 1:   # kalimba hook through the venues
        tr = 0 if b % 2 else -2
        for k, m in HOOK: put('kal', P.pluck('kalimba', m + tr, None, .55), t0 + k * BEAT, .65, .4)
    if t0 >= XMAS - BAR:   # sleigh bells on every beat, music-box carol line on top
        for k in range(8): put('bells', sleigh(.9 if k % 2 == 0 else .55), t0 + k * BEAT / 2, .7, -.3)
for i in [0, 3]: put('drums', crash(.8), G0 + i * BAR, .8, -.2)
put('drums', crash(.7), XMAS, .7, .2)
tb = G0 + 6 * BAR   # an original bell-like line from the Christmas table to the end card
for spec in BELL_TUNE:
    k, m = spec[0], spec[1]; dd = spec[2] if len(spec) > 2 else 1
    put('box', P.pluck('music_box', m + 7, None, .55), tb + k * BEAT / 2 * 1.0, .75, .25)
for i in range(4): put('drums', brush(.5 + .12 * i), END - BEAT + i * BEAT / 4, .8)

# ── 24.8: the final hit, then a half-time outro under the call to action ──
put('drums', kick(1.1), END); put('drums', crash(1.0), END, 1.0, .2)
put('bass', P.pluck('upright_bass_pizz', 31, 2.0, 1.0), END)
put('gtr', P.strum('nylon_guitar', [43, 50, 55, 59, 62, 67], 1.8, .9, spread=.018), END, 1.0, -.2)
for k in range(6): put('bells', sleigh(.8 - .1 * k), END + k * .2, .7, -.3)
for t, chn in [(26.4, 'C'), (28.0, 'G')]:
    r, c = CH[chn]; put('bass', P.pluck('upright_bass_pizz', r, 1.5, .7), t, .9)
    put('gtr', P.strum('nylon_guitar', c, 1.5, .6, spread=.03), t, .8, -.2)
    put('drums', kick(.6), t, .7)
for i, (t, m) in enumerate([(25.4, 91), (25.65, 86), (26.0, 88), (26.6, 84), (27.2, 86), (28.0, 83), (28.4, 91)]):
    put('kal', P.pluck('kalimba', m, None, .5), t, .6, .4 - .1 * i)
for k in range(5): put('bells', sleigh(.5 - .08 * k), 28.0 + k * .3, .5, .3)

def tape(x, drive=1.6): return np.tanh(x * drive) / np.tanh(drive)
drums = bus['drums'].copy()
for c in range(2): drums[:, c] = lp(tape(drums[:, c]), 11000)
gains = {'bass': .62, 'gtr': .6, 'kal': .7, 'box': .6, 'bells': .4, 'fx': .6}
mix = drums * .75
for k, g in gains.items(): mix = mix + bus[k] * g
mix = mix[:N]
f = int(.8 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
ap = np.abs(mix).max(); mix *= .7 / ap
import soundfile as sf
sf.write(os.path.join(OUT, 'score.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('score.wav', round(len(mix) / SR, 2), 's, bar', round(BAR, 3))
