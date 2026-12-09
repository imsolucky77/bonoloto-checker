"""Mix: narration (Kokoro ef_dora, es), the ukulele bed ducked under the voice, and paper sfx: rustle as each piece lands,
pops, pour, plops, bites, bubbles, a sour squeak, calendar pages, dings and sheet whooshes. $LIB/.venv/bin/python mix.py → out/mix.wav"""
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import sampler as SM
from core.audio.sfx import SR, bp, lp, hp, compress, limit
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'out', 'events.json'))); ev = E['ev']
DUR = E['dur'] + .3; N = int(DUR * SR); rng = np.random.default_rng(9)
get = lambda typ: [e for e in ev if e['type'] == typ]
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal(int(d * SR))
sfx = np.zeros((N, 2), np.float32)
def put(y, t, g=1., pan=0.):
    y = np.asarray(y, np.float32); s0 = int(t * SR); e0 = min(N, s0 + len(y))
    if s0 < 0 or s0 >= e0: return
    sfx[s0:e0, 0] += y[:e0 - s0] * g * np.sqrt(.5 - pan / 2) * 1.414; sfx[s0:e0, 1] += y[:e0 - s0] * g * np.sqrt(.5 + pan / 2) * 1.414
def sweep(f0, f1, d, decay):
    tt = T(d); f = np.linspace(f0, f1, len(tt)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / decay)
def rustle(d=.22):            # paper: crinkly band-passed noise with a few crackles
    tt = T(d); x = bp(noise(d), 1800, 7500) * np.minimum(1, tt / .01) * np.exp(-tt / (d * .35))
    cr = np.zeros(len(tt)); idx = rng.integers(0, len(tt), 9); cr[idx] = rng.uniform(-1, 1, 9) * 2.5; return x * .5 + bp(cr, 2500, 9000) * .4
for e in get('paper'): put(rustle(), e['t'], .55, rng.uniform(-.3, .3))
for e in get('pop'): put(sweep(820, 260, .09, .03) * .5 + rustle(.09) * .3, e['t'], .45 * e.get('g', 1), rng.uniform(-.4, .4))
for e in get('thud'): put(np.sin(2 * np.pi * 85 * T(.25)) * np.exp(-T(.25) / .05) + lp(noise(.25), 900) * np.exp(-T(.25) / .02) * .5, e['t'], .55)
for e in get('slide'): tt = T(.45); put(bp(noise(.45), 900, 5000) * np.sin(np.pi * tt / .45) ** 2 * .45, e['t'], .6)
for e in get('whoosh'): tt = T(.5); put(bp(noise(.5), 500, 4000) * np.sin(np.pi * tt / .5) ** 2 * .35 + rustle(.5) * .25, e['t'], .7, .3)
for e in get('pour'):
    d = e['d']; tt = T(d); env = np.minimum(1, tt / .2) * np.minimum(1, (d - tt) / .3)
    gl = np.zeros(len(tt)); idx = np.nonzero(rng.random(len(tt)) < 60 / SR)[0]
    for i in idx: n = min(len(tt) - i, 1200); f = rng.uniform(500, 1400); gl[i:i + n] += np.sin(2 * np.pi * np.cumsum(np.linspace(f, f * 1.6, n)) / SR) * np.exp(-np.arange(n) / 250) * .4
    put((bp(noise(d), 600, 3500) * .35 + gl) * env * .5, e['t'], 1, -.15)
for e in get('plop'): put(sweep(300, 900, .12, .04), e['t'], .5, rng.uniform(-.2, .2))
for e in get('bite'): put(lp(noise(.12), 2500) * np.exp(-T(.12) / .02) * .8 + rustle(.12) * .5, e['t'], .7, .2)
for e in get('bubble'): put(sweep(500 + rng.uniform(0, 600), 1800 + rng.uniform(0, 900), .07, .02), e['t'], .35, rng.uniform(-.5, .5))
for e in get('sour'): tt = T(.5); put(np.sin(2 * np.pi * np.cumsum(np.linspace(1300, 900, len(tt)) * (1 + .05 * np.sin(2 * np.pi * 14 * tt))) / SR) * np.exp(-tt / .25) * .25, e['t'], 1, -.2)
for e in get('boing'): tt = T(.5); put(np.sin(2 * np.pi * np.cumsum(220 + 160 * np.sin(2 * np.pi * 9 * tt) * np.exp(-tt / .15)) / SR) * np.exp(-tt / .18) * .5, e['t'], .6, .3)
for e in get('page'): put(rustle(.15), e['t'], .5, .4)
for e in get('ding'): put(SM.note('glockenspiel', 'E6', 1.5, vel=.7), e['t'], .5, .1); put(SM.note('hand_chimes', 'C6', 1.6, vel=.45), e['t'] + .02, .4, -.1)
# voice
vox = np.zeros(N, np.float32)
for e in get('vo'):
    y, sr = sf.read(os.path.join(HERE, 'voices', e['id'] + '.wav'), dtype='float32')
    if y.ndim > 1: y = y.mean(1)
    if sr != SR: y = resample_poly(y, SR, sr).astype(np.float32)
    s0 = int(e['t'] * SR); vox[s0:s0 + len(y)] += y[:N - s0]
vox = compress(hp(vox, 90), .25, 3)
mus, sr = sf.read(os.path.join(HERE, 'music', 'score.wav'), dtype='float32')
mus = np.pad(mus, ((0, max(0, N - len(mus))), (0, 0)))[:N]
env = np.convolve(np.abs(vox) > .02, np.ones(int(.3 * SR)) / int(.3 * SR), 'same')
duck = 1 - .6 * np.clip(env * 3, 0, 1)
mix = np.stack([vox, vox], 1) * 1.0 + mus * duck[:, None] * .5 + sfx * .8
mix = mix * (.9 / (np.abs(mix).max() + 1e-9)); mix = np.stack([limit(mix[:, 0]), limit(mix[:, 1])], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix, SR); print('mix ok')
