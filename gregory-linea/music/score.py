"""Solo Spanish (nylon) guitar: one melodic line that follows the pen. Notes land on the line's corners (events.json),
one phrase per stretch of the drawing: a slow, close phrase for the eyes; a walking line down the street; a rising phrase
to the studio; one hand-chime when the red reel appears; a held chord under the end card. A major. Samples: guitar_nylon
(FreePats, CC0), hand_chimes (VCSL, CC0). Run: $LIB/.venv/bin/python music/score.py → music/score.wav"""
import sys, os, json, numpy as np, soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, '..', 'out', 'events.json')))
DUR = E['dur'] + 1.0; S.seed(21)
buf = np.zeros((int(DUR * SR), 2), np.float32)
corners = next(e for e in E['ev'] if e['type'] == 'corners')['data']
segs = {e['id']: (e['t'], e['t1']) for e in E['ev'] if e['type'] == 'seg'}

SCALE = [57, 59, 61, 62, 64, 66, 68, 69, 71, 73, 74, 76, 78, 80, 81]   # A major, A3..A5
def g(t, m, v=.55, d=1.6, pan=-.1, gain=1.):
    add(buf, S.note('guitar_nylon', m, d, vel=v), t, gain, pan)

# per stretch: (scale-degree contour, base degree, min gap between notes, velocity)
PLAN = {'face': ([0, 2, 4, 2, 4, 5, 4, 2], 4, .42, .5), 'beard': ([4, 3, 2], 4, .3, .5), 'neck': ([2, 4, 6, 7], 2, .25, .52),
        'flors': ([0, 2, 4, 5, 4, 2, 1, 2, 4], 5, .2, .55), 'walk1': ([4, 2, 0], 6, .22, .52), 'cafe': ([0, 2, 4, 2, 3, 1, 2, 4], 4, .2, .55),
        'forn': ([0, 1, 2, 4, 5, 4, 2], 5, .2, .55), 'walk2': ([2, 4, 5], 6, .22, .55), 'studio': ([0, 2, 4, 5, 7, 6, 7], 6, .22, .6)}
used = []
for sid, (contour, base, gap, vel) in PLAN.items():
    t0, t1 = segs[sid]
    cs = [c['t'] for c in corners if t0 <= c['t'] < t1]
    pick = []
    for t in [t0] + cs:
        if not pick or t - pick[-1] >= gap: pick.append(t)
    for i, t in enumerate(pick):
        deg = base + contour[i % len(contour)] - (2 if (i // len(contour)) % 2 else 0)
        g(t, SCALE[min(len(SCALE) - 1, max(0, deg))], vel * (1.1 if i == 0 else 1), d=1.4 if sid in ('face', 'beard') else .9)
    used += pick
# a bass note under the start of each street row and the portrait
for t, m in [(segs['face'][0], 45), (segs['flors'][0], 50), (segs['forn'][0], 52), (segs['studio'][0], 45)]: g(t, m, .5, 2.4, -.2, .9)
# the red reel: one hand-chime (the only other colour)
red_t = segs['studio'][0] + .45 * (segs['studio'][1] - segs['studio'][0])
add(buf, S.note('hand_chimes', 'E6', 3.0, vel=.5), red_t, .8, .25)
# the pull-back and the end card: a slow arpeggiated A major chord, held
t = segs['studio'][1] + .3
for i, m in enumerate([45, 52, 57, 61, 64, 69]): g(t + i * .09, m, .5, 4.0, -.1 + .04 * i, .9)
for i, m in enumerate([69, 73, 76, 81]): g(18.8 + i * .22, m, .42, 2.6, .1, .8)
g(20.4, 45, .4, 2.5, -.2, .8); g(20.4, 64, .35, 2.5, .1, .7)
mix = S.room(buf, size=.45, mix=.2)
f = int(.8 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]
mix = mix / (np.abs(mix).max() + 1e-9) * .8
sf.write(os.path.join(HERE, 'score.wav'), mix, SR)
print('score.wav', round(len(mix) / SR, 2), 's, notes', len(used))
