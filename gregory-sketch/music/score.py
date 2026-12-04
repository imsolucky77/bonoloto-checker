"""Solo nylon guitar, walking tempo (one beat = one of Gregory's steps, 136 bpm), D major, fingerpicked D – Bm – G – A.
A marimba note when a shop takes its colour, a glockenspiel tick when its reel starts, one hand-chime for the studio, a soft
upward run for the drop to the second street, a held chord under the end card. Samples: guitar_nylon (FreePats, CC0),
electric_bass (FreePats, CC0), marimba / glockenspiel / hand_chimes (VCSL, CC0). Run: $LIB/.venv/bin/python music/score.py"""
import sys, os, json, numpy as np, soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, '..', 'out', 'events.json'))); ev = E['ev']
DUR = E['dur'] + 1.0; S.seed(7)
buf = np.zeros((int(DUR * SR), 2), np.float32)
BEAT = 60 / 136; BAR = 4 * BEAT; T0 = 2.4                      # the groove starts with his first step
g = lambda t, m, v=.5, d=1.2, pan=-.1, gain=1.: add(buf, S.note('guitar_nylon', m, d, vel=v), t, gain, pan)
CH = [(50, [62, 66, 69, 74]), (47, [62, 66, 71, 74]), (43, [62, 67, 71, 74]), (45, [61, 64, 69, 73])]   # D, Bm, G, A
# intro: a slow rolled D chord while he is drawn
for i, m in enumerate([50, 57, 62, 66, 69]): g(.35 + i * .11, m, .42, 3.0, -.15 + .06 * i, .9)
END = 19.6
bar = 0; t = T0
while t < END - .2:
    root, ch = CH[bar % 4]
    if not (10.35 <= t < 11.3):                                   # the drop between the streets: the pattern rests
        g(t, root, .52, BAR * .9, -.2)
        pat = [0, 2, 1, 3, 2, 1, 3, 2]
        for k, p in enumerate(pat):
            tt = t + k * BEAT / 2
            if tt >= END - .2 or (10.35 <= tt < 11.3): continue
            g(tt, ch[p], .36 + (.08 if k % 2 == 0 else 0), .9, .1 - .05 * (k % 3))
        add(buf, S.note('electric_bass', root - 12, BAR * .8, vel=.35), t, .5, 0)
    bar += 1; t += BAR
# the drop: an upward run
for i, m in enumerate([62, 64, 66, 69, 71, 74, 78]): g(10.4 + i * .1, m, .45, .8, -.2 + .07 * i)
for e in ev:
    if e['type'] == 'bloom' and e.get('id') != 'greg':
        add(buf, S.note('marimba', {'flors': 'A5', 'cafe': 'F#5', 'forn': 'B5', 'studio': 'D6'}[e['id']], 1.2, vel=.5), e['t'], .7, .2)
    if e['type'] == 'reel':
        add(buf, S.note('glockenspiel', 'D6' if e['id'] != 'studio' else 'A6', 1.0, vel=.35), e['t'], .45, .3)
        if e['id'] == 'studio': add(buf, S.note('hand_chimes', 'D6', 3.0, vel=.5), e['t'] + .1, .7, .25)
# the end card: held D major (add9), one bass note
for i, m in enumerate([38, 50, 57, 62, 64, 66, 69]): g(END + i * .1, m, .5, 5.0, -.15 + .05 * i, .9)
add(buf, S.note('glockenspiel', 'F#6', 1.5, vel=.3), 20.45, .4, .25)
mix = S.room(buf, size=.4, mix=.18)
f = int(1.2 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]
mix = mix / (np.abs(mix).max() + 1e-9) * .8
sf.write(os.path.join(HERE, 'score.wav'), mix, SR)
print('score.wav', round(len(mix) / SR, 2), 's')
