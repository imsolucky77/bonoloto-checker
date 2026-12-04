"""Original score for "Tu marca, en movimiento" (Gregory Lopez). 120 BPM, A minor, 20 s, one bar = 2 s.
A grid of its own: a marimba ostinato in eighths under the hook; one instrument added per service
(01 kick + bass pulse + hats, 02 snare, 03 glockenspiel line, 04 full with a crash); on the end card the drums drop,
one bar of kick and vibraphone under the call to action, a final chord on 18.5 and a clean tail.
Samples: drum_kit (MuldjordKit, CC BY 4.0), electric_bass (FreePats, CC0), marimba / glockenspiel / vibraphone (VCSL, CC0),
through core/audio/sampler.py. Writes out/score.wav (48 kHz stereo float)."""
import os, sys
import numpy as np, soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, lp, hp

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'out'); os.makedirs(OUT, exist_ok=True)
S.seed(2026)
DUR = 20.0; N = int(DUR * SR); E8, E16, BAR = .25, .125, 2.0
st = {k: np.zeros((N + SR * 4, 2), np.float32) for k in ['drums', 'cym', 'bass', 'mar', 'glk', 'vib']}
def put(b, x, t, g=1., pan=0.):
    if 0 <= t < DUR: add(st[b], np.asarray(x, np.float32), t, g, pan)
def kit(v, t, vel, g=1., pan=0.): put('drums', S.hit('drum_kit', v, vel), t, g, pan)
def hat(t, vel=.45, g=.4): put('cym', S.hit('drum_kit', 'hi_hat_closed', vel), t, g, .25)

PROG = [('A', [57, 60, 64, 67]), ('F', [53, 57, 60, 64]), ('C', [55, 60, 64, 67]), ('G', [55, 59, 62, 67])]
ROOT = {'A': 33, 'F': 29, 'C': 36, 'G': 31}
chord = lambda t: PROG[int(t // BAR) % 4]
END, HIT = 16.5, 18.5

# marimba ostinato in eighths, all film long until the hit (thinner on the end card)
ORD = [0, 2, 1, 3, 2, 1, 3, 2]
for i in range(int(HIT / E8)):
    t = i * E8; name, c = chord(t); m = c[ORD[i % 8]] + 12
    if t >= END and i % 2: continue
    put('mar', S.note('marimba', m, .3, .55 + .15 * (i % 4 == 0)), t, .9, -.25 + .5 * ((i % 8) / 7))
# grid ticks under the columns growing (0.25–1.25)
for i in range(8): hat(.25 + i * E16, .25, .22)
# 01 → : kick (1, 2&, 3) + bass eighths + hats
for t0 in np.arange(2.0, END, BAR):
    for b in (0, .75, 1.0):
        tb = t0 + b
        if tb >= 3.0 - 1e-6: kit('kick_drum_left', tb, .9 if b != .75 else .65)
    for i in range(8):
        tb = t0 + i * E8
        if tb >= 3.0 - 1e-6:
            hat(tb, .55 if i % 2 else .35, .38)
            name, _ = chord(tb); put('bass', S.note('electric_bass', ROOT[name] + (12 if i in (3, 7) else 0), .22, .8), tb, 1., -.05)
    for b in (.5, 1.5):   # 02 → : snare on 2 and 4
        if t0 + b >= 6.5 - 1e-6: kit('snare_1', t0 + b, .7, .75, .05)
kit('kick_drum_left', 2.75, .7, .8)
for t in (3.0, 13.5): put('cym', S.hit('drum_kit', 'crash_left', .75), t, .5, -.2)
for i in range(4): kit('snare_1', 16.0 + i * E16 * 2 / 2 + i * E16 / 2, .45 + .1 * i, .6)   # short fill into the end card
# 03 → : an original glockenspiel line (10.5–16.5)
LINE = [(10.5, 88, .5), (11.0, 84, .25), (11.25, 86, .25), (11.5, 88, 1.0), (12.5, 91, .5), (13.0, 89, .5),
        (13.5, 88, .5), (14.0, 84, .25), (14.25, 86, .25), (14.5, 88, .5), (15.0, 91, .5), (15.5, 93, .5), (16.0, 91, .5)]
for t, m, d in LINE: put('glk', S.note('glockenspiel', m, d + .6, .6), t, .7, .3)
# end card: drums out, a bar of kick on the beat, vibraphone chords, the final chord on 18.5
for i in range(4): kit('kick_drum_left', END + .5 + i * .5, .6, .7)
put('cym', S.hit('drum_kit', 'crash_left', .8), END, .55, .2)
for t, c in [(END, [57, 60, 64, 71]), (17.5, [53, 57, 64, 67])]:
    for m in c: put('vib', S.note('vibraphone', m, 1.0, .55), t, .6, .15)
kit('kick_drum_left', HIT, 1.0, 1.0); put('cym', S.hit('drum_kit', 'crash_right', .7), HIT, .5, -.2)
put('bass', S.note('electric_bass', 33, 1.4, .9), HIT, 1.1)
for m in [57, 64, 67, 71, 76]: put('vib', S.note('vibraphone', m, 1.4, .6), HIT, .7, .1)
put('glk', S.note('glockenspiel', 93, 1.5, .5), HIT + .25, .6, .3)

cym = st['cym'].copy()
for c in range(2): cym[:, c] = lp(cym[:, c], 12000)
mix = st['drums'] * .85 + cym * .6 + st['bass'] * .8 + st['mar'] * .55 + st['glk'] * .45 + st['vib'] * .5
mix = mix[:N]
f = int(.6 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
ap = np.abs(mix).max(); mix *= .7 / ap
sf.write(os.path.join(OUT, 'score.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('score.wav', round(len(mix) / SR, 2), 's')
