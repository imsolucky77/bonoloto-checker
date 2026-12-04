"""Soft documentary piano, low: arpeggiated Am – F – C – G at 76 bpm, resting during the crickets before the punchline,
one last C major chord under the close. Samples: piano (CC0, via the Lemo-Opuscar sampler).
Run: $LIB/.venv/bin/python music/score.py → music/score.wav"""
import sys, os, json, numpy as np, soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, '..', 'out', 'events.json'))); ev = E['ev']
DUR = E['dur'] + 1.0; S.seed(3)
buf = np.zeros((int(DUR * SR), 2), np.float32)
vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
cr = next(e for e in ev if e['type'] == 'crickets')
REST0, REST1 = cr['t'] - .3, vo['S8'] - .2
BEAT = 60 / 76; BAR = 4 * BEAT
CH = [(45, [57, 60, 64, 69]), (41, [57, 60, 65, 69]), (48, [55, 60, 64, 67]), (43, [55, 59, 62, 67])]
p = lambda t, m, v, d, pan=0, g=1.: add(buf, S.note('piano', m, d, vel=v), t, g, pan)
t, k = 1.6, 0
while t < REST0 - .5:
    root, ch = CH[k % 4]
    p(t, root, .32, BAR, -.2)
    for i, n in enumerate([0, 1, 2, 3, 2, 1, 2, 3]):
        tt = t + i * BEAT / 2
        if tt < REST0: p(tt, ch[n], .22 + (.05 if i % 4 == 0 else 0), BEAT * 1.6, .15 - .05 * (i % 3))
    if k % 2 == 1 and t + BAR * .75 < REST0: p(t + BAR * .75, ch[3] + 12, .2, BEAT * 2, .25)
    t += BAR; k += 1
for i, m in enumerate([36, 48, 55, 60, 64, 67, 72]): p(REST1 + i * .12, m, .35, 5.0, -.15 + .05 * i)
mix = S.room(buf, size=.5, mix=.25)
f = int(1.5 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]
mix = mix / (np.abs(mix).max() + 1e-9) * .8
sf.write(os.path.join(HERE, 'score.wav'), mix, SR)
print('score.wav', round(len(mix) / SR, 2), 's')
