"""Original score for "Natale in Gràcia" (La Pasticceria di Gràcia): a gentle Italian-style Christmas tarantella in 6/8, D major,
with a tempo that rises from dotted quarter = 100 to 132 across the film. Usage: score.py reel|story → out/score_<edit>.wav
Shape: a soft accordion and tremolo mandolin under the gold drop; the dance starts with the knife (reel) or the first flavour (story);
tambourine from the flavours, sleigh bells for the façade and the end; a held final chord.
Instruments: mandolin (core/audio/pluck.py 'pipa' string model, tremolo for long notes), upright-bass pizzicato and music box (pluck.py),
accordion (two detuned reed voices, additive), tambourine and sleigh bells synthesised with numpy. No samples."""
import os, sys
import numpy as np
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import pluck as P
from core.audio.sfx import SR, add, noise, env_exp, t_, bp, hp

EDIT = sys.argv[1] if len(sys.argv) > 1 else 'reel'
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'out'); os.makedirs(OUT, exist_ok=True)
if EDIT == 'reel': DUR, DANCE, TAMB, BELLS, END = 30.0, 3.2, 7.0, 16.0, 22.0
else: DUR, DANCE, TAMB, BELLS, END = 15.0, 3.0, 3.0, 11.0, 11.0
N = int(DUR * SR); rng = np.random.default_rng(31)
bus = {k: np.zeros((N + SR * 4, 2), np.float32) for k in ['mand', 'acc', 'bass', 'perc', 'box']}
def put(b, x, t, g=1., pan=0.):
    if 0 <= t < DUR: add(bus[b], np.asarray(x, np.float32), t, g, pan)

# bar onsets under a rising tempo (one bar = two dotted quarters)
bars = [0.0]
while True:
    t = bars[-1]; bpm = 100 + 32 * min(1, t / (DUR - 2)); nb = t + 2 * 60 / bpm
    if nb > DUR - 1.6: break
    bars.append(nb)
FINAL = min(bars[-1] + 2 * 60 / 132, DUR - 1.3)

CH = {'D': (38, [62, 66, 69]), 'G': (43, [62, 67, 71]), 'A7': (45, [61, 64, 67]), 'Bm': (35, [62, 66, 71]), 'Em': (40, [64, 67, 71])}
PROG = ['D', 'G', 'A7', 'D', 'Bm', 'Em', 'A7', 'D']
def accordion(notes, d, v=.5):
    tt = t_(d + .08); out = np.zeros_like(tt)
    for m in notes:
        f = 440 * 2 ** ((m - 69) / 12)
        for det in (-.0025, .0025):
            ff = f * (1 + det); ph = 2 * np.pi * ff * tt + rng.random() * 6
            for k in range(1, 9):
                if ff * k > 8000: break
                out += np.sin(ph * k) * (1 / k) * (.9 if k % 2 else .5)
    e = np.minimum(1, tt / .03) * np.where(tt < d, 1, np.exp(-(tt - d) / .04)) * (1 + .05 * np.sin(2 * np.pi * 5.5 * tt))
    return bp(out * e, 180, 4800) * v / max(1, len(notes)) * .5
def tamb(v=1., shake=False):
    d = .2 if shake else .1; tt = t_(d); x = np.zeros_like(tt)
    for i in range(10):
        f = 5200 + rng.random() * 4500; s = int(rng.random() * (.04 if shake else .01) * SR)
        c = np.sin(2 * np.pi * f * t_(.08)) * env_exp(.08, .02); x[s:s + len(c)] += c[:len(x) - s] * .25
    return (x + hp(noise(d), 6000) * env_exp(d, .035) * .35) * v
def bells(v=1.):
    d = .25; x = np.zeros(int(d * SR))
    for i in range(8):
        f = 3800 + rng.random() * 5000; s = int(rng.random() * .04 * SR); c = np.sin(2 * np.pi * f * t_(.18)) * env_exp(.18, .05); x[s:s + len(c)] += c[:len(x) - s] * .2
    return x * v
def mand(m, d, v=.6):
    return P.pluck('pipa', m, d, v, trem=13) if d >= .3 else P.pluck('pipa', m, max(d, .12), v)

PAT = [[0, 1, 2, 3, 2, 1], [3, 2, 1, 2, 1, 0], [1, 2, 3, 4, 3, 2], [3, None, None, 2, 1, 0]]
for i, b0 in enumerate(bars):
    b1 = bars[i + 1] if i + 1 < len(bars) else FINAL; L = b1 - b0; e8 = L / 6
    r, c = CH[PROG[i % len(PROG)]]; arp = c + [x + 12 for x in c]
    if b0 < DANCE - .05:   # intro: held accordion, slow tremolo mandolin, music box sparkle
        put('acc', accordion([r + 12] + c, L * .95, .45), b0, .8, -.15)
        put('mand', mand(arp[[2, 4, 3, 1][i % 4]], L * .9, .45), b0, .7, .2)
        put('box', P.pluck('music_box', arp[i % 4] + 12, None, .5), b0 + e8 * 3, .6, .3)
        continue
    for k in range(6):   # oom-pah
        if k in (0, 3): put('acc', accordion([r + 12 + (7 if k == 3 else 0)], e8 * .85, .6), b0 + k * e8, .9, -.2)
        else: put('acc', accordion(c, e8 * .7, .45), b0 + k * e8, .75, -.2)
    put('bass', P.pluck('upright_bass_pizz', r, .3, .8), b0); put('bass', P.pluck('upright_bass_pizz', r + 7, .25, .7), b0 + 3 * e8, .9)
    pat = PAT[i % 4]
    for k, ix in enumerate(pat):
        if ix is None: continue
        hold = 1
        while k + hold < 6 and pat[k + hold] is None: hold += 1
        put('mand', mand(arp[ix], hold * e8 * .95, .55 + .1 * (k == 0)), b0 + k * e8, 1., .2)
    if b0 >= TAMB - .05:
        for k in range(6): put('perc', tamb(.8 if k in (0, 3) else .4, shake=k in (0, 3)), b0 + k * e8, .5 if b0 < BELLS else .7, .3)
    if b0 >= BELLS - .05:
        for k in range(6): put('perc', bells(.5), b0 + k * e8, .45, -.3)
# the final chord, held
put('acc', accordion([50, 57, 62, 66, 69], DUR - FINAL, .8), FINAL, 1.)
for m in [74, 78, 81]: put('mand', mand(m, DUR - FINAL - .05, .5), FINAL, .6, .2)
put('bass', P.pluck('upright_bass_pizz', 26, DUR - FINAL, 1.), FINAL)
for k in range(6): put('perc', bells(.55 - .07 * k), FINAL + k * .18, .5, -.3)
put('box', P.pluck('music_box', 86, None, .6), FINAL + .35, .7, .3)

gains = {'mand': .75, 'acc': .55, 'bass': .55, 'perc': .45, 'box': .55}
mix = sum(bus[k] * g for k, g in gains.items())[:N]
f = int(.5 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
mix *= .7 / np.abs(mix).max()
import soundfile as sf
sf.write(os.path.join(OUT, f'score_{EDIT}.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print(f'score_{EDIT}.wav', round(len(mix) / SR, 2), 's, bars', len(bars), 'final chord at', round(FINAL, 2))
