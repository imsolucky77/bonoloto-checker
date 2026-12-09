"""Playful acoustic bed for the paper film: ukulele strums, pizzicato bass, marimba motif and shaker, C – Am – F – G at 104 bpm,
a final strummed C under the title. $LIB/.venv/bin/python music/score.py → music/score.wav"""
import sys, os, json, numpy as np, soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, '..', 'out', 'events.json'))); ev = E['ev']
DUR = E['dur'] + 1.0; S.seed(5)
buf = np.zeros((int(DUR * SR), 2), np.float32)
vo = {e['id']: e['t'] for e in ev if e['type'] == 'vo'}
END = vo['L13'] + .3
BEAT = 60 / 104; BAR = 4 * BEAT
CH = [('C3', ['C4', 'E4', 'G4', 'C5']), ('A2', ['A3', 'C4', 'E4', 'A4']), ('F2', ['F3', 'A3', 'C4', 'F4']), ('G2', ['G3', 'B3', 'D4', 'G4'])]
MOT = [['E5', 'G5', 'C6', 'G5'], ['E5', 'A5', 'C6', 'A5'], ['F5', 'A5', 'C6', 'A5'], ['D5', 'G5', 'B5', 'G5']]
def strum(t, notes, v, down=True, g=.5):
    for i, m in enumerate(notes if down else notes[::-1]): add(buf, S.note('ukulele', m, BEAT * 1.5, vel=v), t + i * .012, g, .25 - .1 * i)
t, k = .4, 0
while t < END - .2:
    bass, ch = CH[k % 4]
    add(buf, S.note('cellos_pizz', bass, BEAT * 1.2, vel=.7), t, .55, -.2); add(buf, S.note('cellos_pizz', bass, BEAT * 1.2, vel=.55), t + 2 * BEAT, .5, -.2)
    for b, (d, v) in enumerate([(True, .6), (True, .45), (False, .4), (True, .5), (False, .38), (True, .45), (False, .4), (True, .42)]):
        tt = t + b * BEAT / 2
        if b in (0, 3, 5, 6) and tt < END: strum(tt, ch, v, d, .32)
    for b in range(8):
        tt = t + b * BEAT / 2
        if tt < END: add(buf, S.hit('shaker', None, vel=.35 + .15 * (b % 2 == 0)), tt, .25, .3)
    if k % 2 == 1:
        for i, m in enumerate(MOT[k % 4]): add(buf, S.note('marimba', m, BEAT, vel=.5), t + i * BEAT * .5 + BEAT * 2, .3, .15)
    t += BAR; k += 1
for i, m in enumerate(['C3', 'G3', 'C4', 'E4', 'G4', 'C5']): add(buf, S.note('ukulele' if i > 1 else 'cellos_pizz', m, 3.0, vel=.6), END + i * .03, .45, -.1 + .05 * i)
for i, m in enumerate(['C6', 'E6', 'G6']): add(buf, S.note('glockenspiel', m, 2.0, vel=.45), END + .15 + i * .08, .3, .2)
mix = S.room(buf, size=.35, mix=.18)
f = int(1.2 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]
mix = mix / (np.abs(mix).max() + 1e-9) * .8
sf.write(os.path.join(HERE, 'score.wav'), mix, SR); print('score ok', round(len(mix) / SR, 1))
