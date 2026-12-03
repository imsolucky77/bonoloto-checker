"""Original score for "La vida dentro de la lata". 120 BPM, G major, 1 bar = 2 s, 25 s.
Shape: bubbling intro → groove in the workshop → half-time breakdown and riser in the macro → one silent bar (11–12)
→ the drop on the "pssht" at 12.0 → whistled tune at the table → one final band hit at 24.0, tail to 25.
Instruments: kalimba and nylon guitar / upright-bass pizzicato (core/audio/pluck.py, physical models), whistle and a small
drum machine synthesised here with numpy, drums through tape saturation. Writes out/score.wav (48 kHz stereo float)."""
import os, sys
import numpy as np
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import pluck as P
from core.audio.sfx import SR, add, noise, env_exp, t_, bp, hp, lp, norm

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'out'); os.makedirs(OUT, exist_ok=True)
DUR = 25.0; BEAT = .5; BAR = 2.0
N = int(DUR * SR)
rng = np.random.default_rng(3)
bus = {k: np.zeros((N + SR * 3, 2), np.float32) for k in ['drums', 'bass', 'gtr', 'kal', 'whistle', 'fx']}

CH = {'G': [43, [55, 59, 62, 66]], 'Em': [40, [52, 55, 59, 62]], 'C': [36, [48, 55, 59, 64]], 'D': [38, [50, 54, 57, 62]]}
BARS = ['G', 'Em', 'C', 'D', 'G', 'Em', 'G', 'Em', 'C', 'D', 'G', 'C', 'G']   # bar b covers [2b, 2b+2)
chord = lambda t: BARS[min(int(t // BAR), len(BARS) - 1)]

# ── drum machine ──
def kick(v=1.):
    d = .4; tt = t_(d); f = 52 + 70 * np.exp(-tt / .035)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .07) + hp(noise(d), 3000) * env_exp(d, .003) * .15) * v
def brush(v=1.):
    d = .25; return (bp(noise(d), 900, 7000) * env_exp(d, .07) + np.sin(2 * np.pi * 190 * t_(d)) * env_exp(d, .03) * .3) * v * .55
def shaker(v=1.):
    d = .07; tt = t_(d); e = np.minimum(1, tt / .012) * np.exp(-tt / .022)
    return hp(noise(d), 5500) * e * v * .5
def clave(v=1.):
    d = .12; tt = t_(d)
    return (np.sin(2 * np.pi * 2480 * tt) * env_exp(d, .025) + .5 * np.sin(2 * np.pi * 1650 * tt) * env_exp(d, .02)) * v * .5
def crash(v=1.):
    d = 2.2; return hp(noise(d), 3500) * env_exp(d, .55) * v * .45
def hat(v=1.):
    d = .05; return hp(noise(d), 8000) * env_exp(d, .012) * v * .35

# ── whistle ──
def whistle(m, d, v=.8, slide_from=None):
    n = int((d + .15) * SR); tt = np.arange(n) / SR
    f0 = 440 * 2 ** ((m - 69) / 12)
    semis = np.zeros(n)
    if slide_from is not None: semis += (slide_from - m) * np.exp(-tt / .05)
    semis += .22 * np.sin(2 * np.pi * 5.6 * tt) * np.minimum(1, tt / .25)
    f = f0 * 2 ** (semis / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    e = np.minimum(1, tt / .03) * np.where(tt < d, 1, np.exp(-(tt - d) / .05))
    breath = bp(rng.standard_normal(n), f0 * .9, min(f0 * 1.6, 20000)) * .05
    return ((np.sin(ph) + .08 * np.sin(2 * ph)) * .5 + breath) * e * v

def put(b, x, t, gain=1., pan=0.):
    add(bus[b], np.asarray(x, np.float32), t, gain, pan)

# ── 0–3: bubbles. kalimba arpeggio rising in 8ths, clave ──
for i in range(12):
    t = i * .25; c = CH[chord(t)][1]
    m = c[i % 4] + 12 + 12 * (i // 8)
    put('kal', P.pluck('kalimba', m, None, .6 + .03 * i), t, 1.6, (-.4 + .07 * i))
for b0 in [0.0, 2.0]:
    for k in [0, 1.25, 2.5]:
        if b0 + k * BEAT < 3: put('drums', clave(.9), b0 + k * BEAT, 1.2, .3)

put('bass', P.pluck('upright_bass_pizz', 43, 1.4, .8), 0.5, .9)
put('bass', P.pluck('upright_bass_pizz', 40, .9, .8), 2.0, .9)
# ── 3–7: workshop groove ──
def bassbar(t0, pat=((0, 0, .45), (.75, 0, .2), (1.0, 7, .45), (1.5, 12, .2), (1.75, 7, .2)), vel=.85):
    r = CH[chord(t0)][0]
    for dt, iv, d in pat:
        put('bass', P.pluck('upright_bass_pizz', r + iv, d, vel), t0 + dt, 1.0, -.05)
bassbar(4.0); bassbar(6.0)
put('bass', P.pluck('upright_bass_pizz', CH['Em'][0], .45, .85), 3.0, 1.0, -.05)
put('bass', P.pluck('upright_bass_pizz', CH['Em'][0] + 7, .2, .7), 3.5, 1.0, -.05)
for i in range(16):
    t = 3.0 + i * .25; put('drums', shaker(.55 + .35 * (i % 2 == 0)), t, .7, .35)
for t in [3.0, 4.0, 5.0, 6.0]: put('drums', kick(.7), t, .8)
for t in [4.0, 6.0]: put('drums', clave(.7), t + .75, .6, .3)
for i, m in enumerate([74, 79, 83, 86]):   # one kalimba note per row of jars lighting up
    put('kal', P.pluck('kalimba', m, None, .8), 5.0 + i * .5, 1.0, -.3 + i * .2)

# ── 7–11: half-time breakdown, riser into the silent bar ──
for t0, d in [(7.0, 1.0), (8.0, 2.0), (10.0, 1.0)]:
    put('bass', P.pluck('upright_bass_pizz', CH[chord(t0)][0], d, .75), t0, 1.0)
put('drums', kick(.6), 8.0); put('drums', brush(.6), 9.0, .8); put('drums', kick(.5), 10.0); put('drums', brush(.5), 10.5, .7)
for i, (t, m) in enumerate([(7.25, 86), (7.75, 83), (8.5, 91), (9.25, 88), (9.75, 86), (10.25, 90)]):
    put('kal', P.pluck('kalimba', m, None, .5), t, .8, .5 * (-1) ** i)
for i in range(8):   # rising kalimba 16ths
    t = 10.5 + i * .0625; c = CH['Em'][1]
    put('kal', P.pluck('kalimba', c[i % 4] + 24, .3, .4 + .05 * i), t, .55, -.3 + .08 * i)
d = 1.0; n = noise(d); tt = t_(d); out = np.zeros_like(n)
for i in range(0, len(n), 480):
    hi = min(len(n), i + 480); f = 500 + 5000 * (i / len(n)) ** 2
    out[i:hi] = bp(n[max(0, i - 2000):hi], f * .8, min(f * 1.25, 20000))[-(hi - i):]
put('fx', out * np.minimum(1, tt / .9) ** 2 * (tt < .98) * .35, 10.0)

# ── 12–24: the drop ──
for t0 in np.arange(12.0, 24.0, 2.0):
    bassbar(t0, vel=.95)
    for k in range(4):
        tb = t0 + k * BEAT
        if k in (0, 2): put('drums', kick(1.0), tb)
        if k in (1, 3): put('drums', brush(1.0), tb, 1.0, .1)
        if k == 2 and t0 % 4 == 2: put('drums', kick(.7), tb - .25)
    for j in range(16):
        put('drums', shaker(.45 + .4 * (j % 4 == 2)), t0 + j * .125, .6, .35)
    for k in [1.25, 2.5, 3.5]: put('drums', clave(.7), t0 + k * BEAT, .55, -.35)
    c = CH[chord(t0)][1]
    for k in [0.5, 1.5, 2.5, 3.0, 3.5]:   # guitar chops on the off-beats
        put('gtr', P.strum('nylon_guitar', c, .22, .75, spread=.012, up=(k == 3.0)), t0 + k * BEAT, .9, -.25)
    if t0 < 16:   # kalimba hook while the runner drinks
        for k, m in [(0, 79), (.5, 86), (1.0, 83), (1.5, 86), (2.5, 88), (3.0, 86)]:
            put('kal', P.pluck('kalimba', m, None, .6), t0 + k * BEAT, .7, .4)
for t in [12.0, 18.0]: put('drums', crash(.9), t, .8, -.2)
for i in range(4): put('drums', brush(.5 + .12 * i), 23.5 + i * .125, .8)   # fill into the hit

# whistled tune from the table to the end
TUNE = [(16.0, 76, .45), (16.5, 79, .45), (17.0, 81, .22), (17.25, 79, .22), (17.5, 76, .7),
        (18.5, 81, .45), (19.0, 83, .45), (19.5, 81, .45),
        (20.0, 83, .7), (20.75, 86, .22), (21.0, 83, .45), (21.5, 79, .95),
        (22.5, 76, .22), (22.75, 79, .22), (23.0, 81, .45), (23.5, 83, .45), (24.0, 79, .9)]
prev = None
for t, m, dd in TUNE:
    put('whistle', whistle(m, dd, .8, slide_from=prev if prev and abs(prev - m) <= 3 else None), t, 1.0, .15); prev = m

# ── 24.0: the final hit, then the tail ──
put('drums', kick(1.1), 24.0); put('drums', crash(1.0), 24.0, 1.0, .2)
put('bass', P.pluck('upright_bass_pizz', 31, 1.0, 1.0), 24.0)
put('gtr', P.strum('nylon_guitar', [43, 50, 55, 59, 62, 67], .9, .9, spread=.018), 24.0, 1.1, -.2)
for i, m in enumerate([91, 95, 98]): put('kal', P.pluck('kalimba', m, None, .5), 24.25 + i * .12, .6, .4 - .3 * i)

# ── the silent bar: nothing of the score sounds in 11.0–12.0 ──
a, b = int(11.0 * SR), int(12.0 * SR)
for k, x in bus.items():
    if k == 'fx': continue
    fade = int(.04 * SR); x[a:a + fade] *= np.linspace(1, 0, fade)[:, None]; x[a + fade:b] = 0

# ── bus processing and stems ──
def tape(x, drive=1.7): return np.tanh(x * drive) / np.tanh(drive)
drums = bus['drums'].copy()
for c in range(2): drums[:, c] = lp(tape(drums[:, c]), 11000)
gains = {'drums': .8, 'bass': .65, 'gtr': .65, 'kal': .7, 'whistle': .55, 'fx': .6}
mix = drums * gains['drums']
for k in ['bass', 'gtr', 'kal', 'whistle', 'fx']: mix = mix + bus[k] * gains[k]
mix = mix[:N]
ap = np.abs(mix).max(); mix *= .7 / ap
import soundfile as sf
sf.write(os.path.join(OUT, 'score.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('score.wav', round(len(mix) / SR, 2), 's, peak normalised from', round(float(ap), 3))
