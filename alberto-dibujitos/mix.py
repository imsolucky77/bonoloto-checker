"""Mix: marker on whiteboard (from every stroke and word as it is drawn), cartoon sfx (notification, pop, stamp, slide-whistle
scream, tab clicks, tic-tac, fire, magic, buzzer, ding, cash register, mariachi, crickets, sad trumpet, kiss, whoosh),
narration (Kokoro ef_dora, es) and the piano, ducked under the voice. $LIB/.venv/bin/python mix.py → out/mix.wav"""
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import sampler as SM
from core.audio.sfx import SR, bp, lp, hp, compress, limit
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'out', 'events.json'))); ev = E['ev']
DUR = E['dur'] + .5; N = int(DUR * SR); rng = np.random.default_rng(4)
get = lambda typ: [e for e in ev if e['type'] == typ]
T = lambda d: np.arange(int(d * SR)) / SR
def smooth(x, ms): n = max(1, int(SR * ms / 1000)); return np.convolve(x, np.ones(n) / n, 'same')
sfx = np.zeros((N, 2), np.float32)
def put(y, t, g=1., pan=0.):
    y = np.asarray(y, np.float32); s0 = int(t * SR); e0 = min(N, s0 + len(y))
    if s0 < 0 or s0 >= e0: return
    sfx[s0:e0, 0] += y[:e0 - s0] * g * np.sqrt(.5 - pan / 2) * 1.414; sfx[s0:e0, 1] += y[:e0 - s0] * g * np.sqrt(.5 + pan / 2) * 1.414
noise = lambda d: rng.standard_normal(int(d * SR))

# marker: intensity follows how much line/text is being drawn
dens = np.zeros(N)
for t, d, L, kind in get('scratch')[0]['data']:
    a, b = int(t * SR), int((t + d) * SR)
    if b > a and a < N: dens[a:min(N, b)] += (L / d / 2500) * (.7 if kind else 1)
dens = smooth(np.clip(dens, 0, 2) ** .5, 25)
w = rng.standard_normal(N)
squeak = 1 + .5 * np.sin(2 * np.pi * np.cumsum(5 + 3 * np.sin(np.arange(N) / SR * 1.3)) / SR)
mk = dens * (bp(w, 1500, 6500, 2) * .8 + bp(w, 400, 1200, 2) * .25) * squeak * .055
sfx += np.stack([mk, mk], 1).astype(np.float32)

def sweep(f0, f1, d, decay=None):
    tt = T(d); f = np.linspace(f0, f1, len(tt)); y = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return y * (np.exp(-tt / decay) if decay else np.sin(np.pi * tt / d))
for e in get('notif'):
    put(SM.note('glockenspiel', 'E6', .8, vel=.6), e['t'], .5, .1); put(SM.note('glockenspiel', 'B6', .8, vel=.6), e['t'] + .12, .5, .1)
for e in get('pop'): put(sweep(700, 180, .09, .03) * .5 + bp(noise(.09), 1000, 5000) * np.exp(-T(.09) / .005) * .3, e['t'], .5, .1)
for e in get('stamp'): put(np.sin(2 * np.pi * 70 * T(.3)) * np.exp(-T(.3) / .06) + lp(noise(.3), 1500) * np.exp(-T(.3) / .03) * .6, e['t'], .6)
for e in get('scream'): tt = T(.9); put(np.sin(2 * np.pi * np.cumsum(np.linspace(1900, 450, len(tt)) * (1 + .03 * np.sin(2 * np.pi * 7 * tt))) / SR) * np.minimum(1, tt / .03) * np.exp(-tt / .6) * .3, e['t'], 1, .2)
for e in get('click'): put(bp(noise(.02), 2000, 7000) * np.exp(-T(.02) / .003) * .6, e['t'], .7, .15)
for e in get('tick'):
    for i in range(4): put(bp(noise(.03), 2500 if i % 2 else 1800, 6000) * np.exp(-T(.03) / .004) * .7, e['t'] + i * .5, .7, .1)
for e in get('fire'):
    d = e['d']; tt = T(d); env = np.minimum(1, tt / .4) * np.minimum(1, (d - tt) / .4)
    cr = np.zeros(len(tt)); idx = np.nonzero(rng.random(len(tt)) < 25 / SR)[0]; cr[idx] = rng.standard_normal(len(idx)) * 3
    put((lp(noise(d), 500) * .3 + bp(cr, 1500, 6000)) * env * .12, e['t'], 1, -.1)
for e in get('magic'):
    for i, m in enumerate(['C6', 'E6', 'G6', 'C7', 'E7']): put(SM.note('glockenspiel', m, 1.0, vel=.5), e['t'] + i * .06, .35, .2)
for e in get('buzzer'): tt = T(.65); put(np.sign(np.sin(2 * np.pi * 110 * tt)) * .5 * lp(np.sign(np.sin(2 * np.pi * 116 * tt)), 3000) * np.minimum(1, (.65 - tt) / .05) * .25, e['t'], 1)
for e in get('ding'): put(SM.note('glockenspiel', 'E6', 1.5, vel=.8), e['t'], .7, .2); put(SM.note('hand_chimes', 'E6', 2, vel=.5), e['t'], .5, .2)
for e in get('register'):
    put(lp(noise(.25), 3000) * np.exp(-T(.25) / .08) * .3, e['t'], 1, .1)
    put(SM.hit('triangle', None, vel=.7), e['t'] + .15, .7, .2); put(SM.note('glockenspiel', 'A6', 1.2, vel=.7), e['t'] + .17, .6, .2)
for e in get('mariachi'):
    for i, (m, d) in enumerate([('C5', .14), ('E5', .14), ('G5', .55)]):
        t0 = e['t'] + [0, .17, .34][i]; put(SM.note('trumpet_stac' if d < .3 else 'trumpet', m, d, vel=.75), t0, .5, -.1); put(SM.note('trumpet_stac' if d < .3 else 'trumpet', {'C5': 'G4', 'E5': 'C5', 'G5': 'E5'}[m], d, vel=.6), t0, .4, .1)
for e in get('crickets'):
    d = e['d'] + .3; tt = T(d); chirp = (np.sin(2 * np.pi * 30 * tt) > .3) * ((tt * 2.2) % 1 < .35)
    put(np.sin(2 * np.pi * 4300 * tt) * chirp * np.minimum(1, tt / .2) * np.minimum(1, (d - tt) / .2) * .05, e['t'], 1, .3)
for e in get('cry'):
    for i, m in enumerate(['G4', 'F#4', 'F4', 'E4']): put(SM.note('trumpet_mute', m, .9 if i == 3 else .45, vel=.7), e['t'] + i * .45, .5, -.1)
for e in get('muac'): put(bp(noise(.05), 900, 4000) * np.exp(-T(.05) / .01) * .6, e['t'], .7); put(sweep(300, 1100, .12) * .25, e['t'] + .02, .6)
for e in get('whoosh'): d = .45; put(bp(noise(d), 300, 2500) * np.sin(np.pi * T(d) / d) ** 2 * .1, e['t'] - .1, 1)

vo = np.zeros((N, 2), np.float32); duck = np.zeros(N, np.float32)
for e in get('vo'):
    y, sr = sf.read(os.path.join(HERE, 'voices', e['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = resample_poly(y, SR, sr); y = lp(hp(y, 85, 2), 9000, 2)
    y = compress(y / (np.abs(y).max() + 1e-9), thr=.3, ratio=3, att=.004, rel=.1); y = y / (np.abs(y).max() + 1e-9) * .5
    s0 = int(e['t'] * SR); e0 = min(N, s0 + len(y)); vo[s0:e0] += np.stack([y[:e0 - s0]] * 2, 1).astype(np.float32)
    duck[max(0, s0 - int(.2 * SR)):min(N, e0 + int(.25 * SR))] = 1
duck = smooth(duck, 250)
mus, _ = sf.read(os.path.join(HERE, 'music', 'score.wav')); m = np.zeros((N, 2), np.float32); n = min(N, len(mus)); m[:n] = mus[:n]
m *= (1 - .5 * duck)[:, None]
mix = limit(m * .3 + vo + sfx * (1 - .25 * duck)[:, None], .95)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
for i in range(0, int(DUR), 10):
    sl = slice(i * SR, (i + 10) * SR); print(f'{i:2d}s music {db(m[sl] * .3):6.1f} vo {db(vo[sl]):6.1f} sfx {db(sfx[sl]):6.1f}')
