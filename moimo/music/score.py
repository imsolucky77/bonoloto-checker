"""Original score for Moimo, "Del Amazonas a tu mano". 120 BPM, D major (1 bar = 2 s), 36 s.
Shape: dawn in the selva (nylon-guitar arpeggios, shaker) → the map: upright bass and one kalimba "stamp" per route
dash → the shop: cajón groove, guitar chops, a kalimba hook, one hit per topping → the street: an urban drum kit
(kick, snare, hats) and a rounder bass → three hits for the tags, a cut at 31.5 → one final chord on the logo snap, tail.
Instruments: nylon guitar, upright-bass pizzicato and kalimba from core/audio/pluck.py (physical models); cajón, shaker and
drum kit synthesised with numpy. Writes out/score.wav (48 kHz stereo float)."""
import os, sys
import numpy as np
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import pluck as P
from core.audio.sfx import SR, add, noise, env_exp, t_, bp, hp, lp

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'out'); os.makedirs(OUT, exist_ok=True)
DUR = 36.0; BEAT = .5; BAR = 2.0; N = int(DUR * SR)
rng = np.random.default_rng(11)
bus = {k: np.zeros((N + SR * 4, 2), np.float32) for k in ['drums', 'bass', 'gtr', 'kal', 'fx']}
CH = {'D': [38, [50, 54, 57, 62]], 'Bm': [35, [47, 54, 59, 62]], 'G': [43, [55, 59, 62, 67]], 'A': [45, [52, 57, 61, 64]],
      'Em': [40, [52, 55, 59, 64]]}
BARS = ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G', 'A', 'D', 'Bm', 'G', 'A', 'Bm', 'G', 'D', 'A', 'D', 'D']
chord = lambda t: BARS[min(int(t // BAR), len(BARS) - 1)]
def put(b, x, t, gain=1., pan=0.): add(bus[b], np.asarray(x, np.float32), t, gain, pan)

# ── percussion ──
def shaker(v=1.):
    d = .08; tt = t_(d); return hp(noise(d), 5500) * np.minimum(1, tt / .015) * np.exp(-tt / .025) * v * .5
def cajon_low(v=1.):
    d = .35; tt = t_(d); f = 75 + 60 * np.exp(-tt / .02)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .08) + lp(noise(d), 900) * env_exp(d, .02) * .3) * v
def cajon_slap(v=1.):
    d = .22; tt = t_(d); return (bp(noise(d), 1500, 6500) * env_exp(d, .05) + np.sin(2 * np.pi * 240 * tt) * env_exp(d, .03) * .4) * v * .7
def kick(v=1.):
    d = .45; tt = t_(d); f = 48 + 90 * np.exp(-tt / .03)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .11) + hp(noise(d), 3000) * env_exp(d, .003) * .2) * v
def snare(v=1.):
    d = .3; tt = t_(d); return (bp(noise(d), 1800, 9000) * env_exp(d, .07) * .8 + np.sin(2 * np.pi * 200 * tt) * env_exp(d, .04) * .5) * v * .8
def hat(v=1., op=False):
    d = .25 if op else .06; return hp(noise(d), 7500) * env_exp(d, .08 if op else .014) * v * .4
def crash(v=1.):
    d = 2.6; return hp(noise(d), 3500) * env_exp(d, .6) * v * .4
def clave(v=1.):
    d = .12; tt = t_(d); return (np.sin(2 * np.pi * 2480 * tt) * env_exp(d, .025) + .5 * np.sin(2 * np.pi * 1650 * tt) * env_exp(d, .02)) * v * .5

def bassbar(t0, pat, vel=.85, oct_=0):
    r = CH[chord(t0)][0] + oct_
    for dt, iv, d in pat: put('bass', P.pluck('upright_bass_pizz', r + iv, d, vel), t0 + dt, 1.0, -.05)

# ── 0–8: selva. One guitar note per printed layer (0, .5, 1, 1.5, 2), then flowing arpeggios ──
for i, t in enumerate([0, .5, 1.0, 1.5, 2.0]):
    c = CH['D'][1]; put('gtr', P.pluck('nylon_guitar', [50, 57, 62, 66, 69][i], 2.5, .7), t, 1.0, -.3 + .15 * i)
for t0 in np.arange(2.0, 7.5, 2.0):
    c = CH[chord(t0)][1]; seq = [c[0], c[2], c[3] + 12 - 12, c[1] + 12, c[3], c[2] + 12, c[1] + 12, c[3]]
    for k, m in enumerate(seq):
        if t0 + k * .25 < 7.5: put('gtr', P.pluck('nylon_guitar', m, 1.4, .55 + .1 * (k % 4 == 0)), t0 + k * .25, .9, -.25 + .07 * k)
for i in range(int((7.5 - 2.0) / .25)):
    put('drums', shaker(.4 + .3 * (i % 2 == 0)), 2.0 + i * .25, .55, .35)
for i, t in enumerate([5.0, 5.5, 6.0]):   # the three falling berries
    put('kal', P.pluck('kalimba', [81, 78, 74][i], None, .7), t, .9, .3 - .3 * i)
for t, m in [(4.0, 38), (6.0, 35)]: put('bass', P.pluck('upright_bass_pizz', m, 1.6, .6), t, .8)
# 7.0–7.95: the berry swells; a soft rising kalimba run, then near-silence before the map
for i in range(8): put('kal', P.pluck('kalimba', [69, 73, 76, 81, 85, 88, 93, 97][i], .3, .35 + .04 * i), 7.0 + i * .0625, .5, -.3 + .08 * i)

# ── 8–13: the map. Bass enters; one kalimba stamp per route dash (8.5 + k·0.25) ──
for t0 in [8.0, 10.0]:
    bassbar(t0, ((0, 0, .45), (1.0, 7, .45), (1.5, 12, .2)), .8)
    c = CH[chord(t0)][1]
    for k in [0, 1.5]: put('gtr', P.strum('nylon_guitar', c, 1.0, .55, spread=.03), t0 + k * BEAT * 2, .7, -.2)
for k in range(12):
    c = CH[chord(8.5 + k * .25)][1]; put('kal', P.pluck('kalimba', c[k % 4] + 24, None, .55 + .02 * k), 8.5 + k * .25, .75, -.4 + .07 * k)
for i in range(16): put('drums', shaker(.35 + .3 * (i % 2 == 0)), 8.0 + i * .25, .5, .35)
put('bass', P.pluck('upright_bass_pizz', 43, 1.0, .9), 12.0); put('gtr', P.strum('nylon_guitar', CH['G'][1] + [71], 1.4, .8, spread=.02), 12.0, 1.0)   # Barcelona
put('kal', P.pluck('kalimba', 86, None, .8), 12.0, .9, .3)

# ── 13–23: the shop and the bowl. Cajón groove, guitar chops, kalimba hook ──
HOOK = [(0, 78), (.5, 81), (1.0, 83), (1.5, 81), (2.5, 78), (3.0, 76)]
for t0 in np.arange(13.0, 23.0, 2.0):
    tb0 = np.floor(t0 / 2) * 2   # keep the bar grid: groove from 13 starts mid-bar
for t0 in np.arange(12.0, 24.0, 2.0):
    for k in range(4):
        tb = t0 + k * BEAT
        if tb < 13.0 or tb >= 23.0: continue
        put('drums', cajon_low(.9) if k in (0, 2) else cajon_slap(.85), tb, 1.0, 0 if k in (0, 2) else .15)
        if k == 3: put('drums', cajon_low(.5), tb + .25, .8)
    for j in range(16):
        tb = t0 + j * .125
        if 13.0 <= tb < 23.0: put('drums', shaker(.3 + .35 * (j % 4 == 2)), tb, .5, .35)
    if t0 >= 14.0 and t0 < 23.0:
        bassbar(t0, ((0, 0, .45), (.75, 0, .2), (1.0, 7, .45), (1.5, 12, .2), (1.75, 7, .2)), .85)
        c = CH[chord(t0)][1]
        for k in [.5, 1.5, 2.5, 3.0, 3.5]: put('gtr', P.strum('nylon_guitar', c, .22, .7, spread=.012, up=(k == 3.0)), t0 + k * BEAT, .8, -.25)
    if 14.0 <= t0 < 18.0:
        for k, m in HOOK: put('kal', P.pluck('kalimba', m, None, .55), t0 + k * BEAT, .6, .4)
put('bass', P.pluck('upright_bass_pizz', 40, .9, .8), 13.0)
put('drums', crash(.6), 13.0, .6, -.2); put('drums', crash(.5), 18.0, .5, .2)
for i, t in enumerate([19.0, 19.5, 20.0, 20.5, 21.0]):   # one bright note per topping
    put('kal', P.pluck('kalimba', [86, 88, 90, 93, 95][i], None, .75), t, .8, -.3 + .15 * i)
for i in range(4): put('drums', cajon_slap(.5 + .12 * i), 22.5 + i * .125, .8)   # fill out of the shop

# ── 23–29: the street. Urban kit, rounder bass (an octave of slides), guitar answers ──
for t0 in [22.0, 24.0, 26.0, 28.0]:
    for j in range(8):
        tb = t0 + j * .25
        if tb < 23.0 or tb >= 29.0: continue
        if j in (0, 3, 4): put('drums', kick(1.0 if j != 3 else .7), tb)
        if j in (2, 6): put('drums', snare(1.0), tb, 1.0, .05)
        put('drums', hat(.55 + .3 * (j % 2 == 0), op=(j == 7)), tb, .7, .3)
    if t0 >= 24.0:
        bassbar(t0, ((0, 0, .7), (.75, 0, .2), (1.0, 12, .3), (1.25, 10, .2), (1.5, 7, .45)), .95)
        c = CH[chord(t0)][1]
        for k in [1, 3]: put('gtr', P.strum('nylon_guitar', [m + 12 for m in c[1:]], .3, .65, spread=.01), t0 + k * BEAT, .7, .3)
bassbar(22.0, ((1.0, 0, .45), (1.5, 7, .45)), .9)
put('drums', crash(.9), 23.0, .8, -.2)
for k, m in [(0, 74), (.5, 78), (1.0, 81), (2.0, 83), (2.5, 81), (3.0, 78), (3.5, 76)]:
    put('kal', P.pluck('kalimba', m, None, .6), 26.0 + k * BEAT, .55, .45)   # the hook again as the cup is raised
put('kal', P.pluck('kalimba', 86, None, .8), 25.5, .7, .3)
# 28.5–29: the cup fills the screen: a fast snare roll
for i in range(8): put('drums', snare(.35 + .08 * i), 28.5 + i * .0625, .7)

# ── 29–32: three hits for the tags, then the cut at 31.5 ──
for i, t in enumerate([29.0, 29.25, 30.0]):
    put('drums', kick(1.0), t); put('drums', clave(.8), t, .7, .3 * (i - 1))
    put('bass', P.pluck('upright_bass_pizz', [38, 42, 45][i], .45, .9), t)
    put('gtr', P.strum('nylon_guitar', CH['D'][1], .4, .8, spread=.012), t, .85, -.2)
for j in range(6): put('drums', hat(.5), 30.5 + j * .166, .6, .3)

# ── 32: the logo snaps into register: final hit + chord, tail to 36 ──
put('drums', kick(1.1), 32.0); put('drums', crash(1.0), 32.0, .9, .2); put('drums', snare(.6), 32.4, .6)
put('bass', P.pluck('upright_bass_pizz', 26, 2.5, 1.0), 32.0, 1.1)
put('gtr', P.strum('nylon_guitar', [38, 45, 50, 54, 57, 62], 3.5, .9, spread=.02), 32.0, 1.1, -.2)
for i, m in enumerate([86, 90, 93, 98]): put('kal', P.pluck('kalimba', m, None, .5), 32.5 + i * .25, .6, .4 - .25 * i)
put('gtr', P.pluck('nylon_guitar', 74, 2.5, .6), 33.5, .7, .3)

# ── cuts: near-silence 7.75–8.0 (berry → ocean) and silence 31.5–32.0 ──
def cut(a, b, keep=0.):
    for k, x in bus.items():
        i, j = int(a * SR), int(b * SR); f = int(.03 * SR)
        x[i:i + f] *= np.linspace(1, keep, f)[:, None]; x[i + f:j] *= keep
cut(7.8, 8.0, .15); cut(31.5, 32.0, 0.)

def tape(x, drive=1.6): return np.tanh(x * drive) / np.tanh(drive)
drums = bus['drums'].copy()
for c in range(2): drums[:, c] = lp(tape(drums[:, c]), 12000)
gains = {'drums': .75, 'bass': .6, 'gtr': .75, 'kal': .65, 'fx': .5}
mix = drums * gains['drums']
for k in ['bass', 'gtr', 'kal', 'fx']: mix = mix + bus[k] * gains[k]
# the final tail fades over the last half-second
mix = mix[:N]; f = int(.6 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
ap = np.abs(mix).max(); mix *= .7 / ap
import soundfile as sf
sf.write(os.path.join(OUT, 'score.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('score.wav', round(len(mix) / SR, 2), 's')
