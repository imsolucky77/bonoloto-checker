"""Original score for "Il libro di Natale" (La Pasticceria di Gràcia): a Christmas tarantella, 6/8, dotted quarter = 120
(1 bar = 1.0 s, 1 eighth = 1/6 s), 42.5 s. Page turns fall on bar lines or on the second dotted-quarter beat.
Shape: a sad D-minor accordion under the grey box, a dull thud + cymbal on the stamp (1.0) → a breath → D major tutti with sleigh
bells on the reveal (4.0) → the full tarantella through the four flavours (one mandolin plink per topping) → music box + accordion
for Luca → tambourine reprise for Carrer de Verdi → final theme, final chord at 41.0, tail.
Instruments: mandolin (core/audio/pluck.py 'pipa' string model, tremolo for long notes), upright-bass pizzicato and music box
(pluck.py), accordion (two detuned reed voices, additive), tambourine, sleigh bells, thud and cymbal synthesised with numpy.
Writes out/score.wav (48 kHz stereo float)."""
import os, sys
import numpy as np
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import pluck as P
from core.audio.sfx import SR, add, noise, env_exp, t_, bp, hp, lp

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'out'); os.makedirs(OUT, exist_ok=True)
DUR = 42.5; BAR = 1.0; E8 = BAR / 6; N = int(DUR * SR)
rng = np.random.default_rng(21)
bus = {k: np.zeros((N + SR * 4, 2), np.float32) for k in ['mand', 'acc', 'bass', 'perc', 'box', 'fx']}
def put(b, x, t, g=1., pan=0.):
    if t < DUR: add(bus[b], np.asarray(x, np.float32), t, g, pan)

CH = {'D': (38, [62, 66, 69]), 'G': (43, [62, 67, 71]), 'A7': (45, [61, 64, 67]), 'Bm': (35, [62, 66, 71]), 'Em': (40, [64, 67, 71]),
      'Dm': (38, [62, 65, 69]), 'Gm': (43, [62, 67, 70]), 'A': (45, [61, 64, 69])}
BARS = (['Dm', 'Dm', 'Gm', 'A7'] + ['D', 'G', 'A7', 'D'] + ['D', 'G', 'A7', 'D', 'D', 'G', 'A7'] + ['D', 'G', 'D', 'A7']
        + ['Bm', 'Em', 'A7', 'D'] + ['D', 'G', 'A7', 'D'] + ['Bm', 'G', 'D', 'A'] + ['D', 'G', 'A7', 'D', 'G', 'A7', 'D'] + ['G', 'A7', 'D', 'D', 'D'])
chord = lambda b: CH[BARS[min(b, len(BARS) - 1)]]
TURN = [4.0, 8.0, 14.5, 19.0, 23.0, 27.0, 31.0, 37.5]

# ── instruments ──
def accordion(notes, d, v=.5, bright=1.):
    tt = t_(d + .08); out = np.zeros_like(tt)
    for m in notes:
        f = 440 * 2 ** ((m - 69) / 12)
        for det in (-.0025, .0025):   # musette: two reeds a few cents apart
            ff = f * (1 + det); ph = 2 * np.pi * ff * tt + rng.random() * 6
            for k in range(1, 10):
                if ff * k > 9000: break
                out += np.sin(ph * k) * (1 / k) * (.9 if k % 2 else .55 * bright)
    e = np.minimum(1, tt / .025) * np.where(tt < d, 1, np.exp(-(tt - d) / .03)) * (1 + .05 * np.sin(2 * np.pi * 5.5 * tt))
    return bp(out * e, 180, 5200) * v / max(1, len(notes)) * .5
def tamb(v=1., shake=False):
    d = .22 if shake else .12; tt = t_(d); x = np.zeros_like(tt)
    for i in range(12):
        f = 5200 + rng.random() * 4500; s = int(rng.random() * (.05 if shake else .012) * SR)
        c = np.sin(2 * np.pi * f * t_(.09)) * env_exp(.09, .025); x[s:s + len(c)] += c[:len(x) - s] * .25
    x += hp(noise(d), 6000) * env_exp(d, .04) * .4
    if not shake: x += np.sin(2 * np.pi * 180 * tt) * env_exp(d, .02) * .5   # the skin
    return x * v
def bells(v=1.):
    d = .25; tt = t_(d); x = np.zeros_like(tt)
    for i in range(8):
        f = 3800 + rng.random() * 5000; s = int(rng.random() * .04 * SR); c = np.sin(2 * np.pi * f * t_(.18)) * env_exp(.18, .05); x[s:s + len(c)] += c[:len(x) - s] * .2
    return x * v
def thud(v=1.):
    d = .6; tt = t_(d); f = 45 + 80 * np.exp(-tt / .04)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .16) + lp(noise(d), 400) * env_exp(d, .05) * .4) * v
def cymbal(v=1.):
    d = 2.4; return (hp(noise(d), 3000) * env_exp(d, .55) + bp(noise(d), 600, 3000) * env_exp(d, .08) * .4) * v * .45
def mand(m, d, v=.7):
    if d >= .3: return P.pluck('pipa', m, d, v, trem=13)
    return P.pluck('pipa', m, max(d, .12), v)

# ── 0–4: the grey box. Sad accordion, slow tremolo mandolin, thud + cymbal on the stamp ──
for b in range(4):
    r, c = chord(b); put('acc', accordion([r + 12] + c[:2], .95, .6), b, 1., -.15)
for t, m, d in [(.0, 77, .9), (1.5, 76, .45), (2.0, 74, .9), (3.0, 73, .6)]: put('mand', mand(m, d, .55), t, .8, .2)
put('bass', P.pluck('upright_bass_pizz', 38, .8, .7), 0.0)
put('fx', thud(1.1), 1.0); put('fx', cymbal(.9), 1.0, 1., .2); put('bass', P.pluck('upright_bass_pizz', 26, 1.0, 1.), 1.0)
put('bass', P.pluck('upright_bass_pizz', 31, .8, .7), 2.0); put('bass', P.pluck('upright_bass_pizz', 33, .6, .7), 3.0)

# ── the tarantella from 4.0 ──
PAT = [[0, 1, 2, 3, 2, 1], [3, 2, 1, 2, 1, 0], [1, 2, 3, 4, 3, 2], [3, None, None, 2, 1, 0]]
LUCA = range(27, 31); STREET = range(31, 38)
def tarantella_bar(b, phrase_i, dense=1.):
    r, c = chord(b); t0 = b * BAR; arp = c + [x + 12 for x in c]
    luca = b in LUCA
    # accordion oom-pah: bass on eighths 0 and 3, chord stabs on 1, 2, 4, 5
    for k in range(6):
        if k in (0, 3): put('acc', accordion([r + 12 + (7 if k == 3 else 0)], .14, .7), t0 + k * E8, 1., -.2)
        elif not luca or k in (1, 4): put('acc', accordion(c, .11, .55), t0 + k * E8, .9 if not luca else .5, -.2)
    put('bass', P.pluck('upright_bass_pizz', r, .3, .8), t0, 1.); put('bass', P.pluck('upright_bass_pizz', r + 7, .25, .7), t0 + 3 * E8, .9)
    # melody: mandolin running eighths (music box for Luca)
    pat = PAT[phrase_i % 4]
    for k, ix in enumerate(pat):
        if ix is None: continue
        hold = 1
        while k + hold < 6 and pat[k + hold] is None: hold += 1
        m = arp[ix]
        if luca:
            if k % 2 == 0: put('box', P.pluck('music_box', m + 12, None, .6), t0 + k * E8, .9, .25)
        else: put('mand', mand(m, hold * E8 * .95, .62 + .1 * (k == 0)), t0 + k * E8, dense, .2)
    # percussion
    if not luca:
        for k in range(6): put('perc', tamb(.9 if k in (0, 3) else .45, shake=k in (0, 3)), t0 + k * E8, .8 if b in STREET else .55, .3)
        if b < 8 or b >= 37: [put('perc', bells(.6), t0 + k * E8, .5, -.3) for k in range(6)]
for i, b in enumerate(range(4, 41)): tarantella_bar(b, i)
put('fx', thud(.9), 4.0); put('fx', cymbal(1.0), 4.0, 1., -.2)   # the reveal
for i in range(12): put('perc', bells(.8), 4.0 + i * E8 / 2, .6, -.3)
put('fx', cymbal(.5), TURN[6], .7, .2)   # the street
# one bright mandolin plink per topping rain (3 notes), on each flavour page
for T, tp in zip(TURN[1:5], [2.0, 1.2, 1.2, 1.2]):
    for k, m in enumerate([86, 90, 93]): put('mand', mand(m, .12, .7), T + tp + k * E8, .7, -.3 + .3 * k)
# ── 41.0: the final chord, tremolo mandolin, held to the end ──
put('fx', thud(1.0), 41.0); put('fx', cymbal(.8), 41.0, 1., .2)
put('acc', accordion([50, 57, 62, 66, 69], 1.45, .9), 41.0, 1.1)
for m in [74, 78, 81]: put('mand', mand(m, 1.4, .6), 41.0, .6, .2)
put('bass', P.pluck('upright_bass_pizz', 26, 1.4, 1.), 41.0)
for i in range(6): put('perc', bells(.6 - .08 * i), 41.0 + i * E8, .5, -.3)

# ── breaths: 3.75–4.0 (before the reveal), 30.8–31.0 (before the wide shot) ──
def cut(a, b, keep=.08):
    for k, x in bus.items():
        if k == 'fx': continue
        i, j = int(a * SR), int(b * SR); f = int(.025 * SR); x[i:i + f] *= np.linspace(1, keep, f)[:, None]; x[i + f:j] *= keep
cut(3.75, 4.0); cut(30.82, 31.0, .2)

gains = {'mand': .75, 'acc': .55, 'bass': .55, 'perc': .5, 'box': .6, 'fx': .8}
mix = sum(bus[k] * g for k, g in gains.items())[:N]
f = int(.6 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
ap = np.abs(mix).max(); mix *= .7 / ap
import soundfile as sf
sf.write(os.path.join(OUT, 'score.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('score.wav', round(len(mix) / SR, 2), 's, bars', len(BARS))
