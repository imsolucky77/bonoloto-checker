"""Mix: pen-on-paper (from the baked strokes), footsteps on the pavement, wet-wash swells where colour arrives, a small pop
when a reel starts, handwriting scratch, a whoosh for the drop, faint street air + narration (Kokoro em_alex, es) + guitar.
$LIB/.venv/bin/python mix.py → out/mix.wav (loudness is left to mux.sh)"""
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio.sfx import SR, add, bp, lp, hp, compress, limit
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'out', 'events.json'))); ev = E['ev']
DUR = E['dur'] + .5; N = int(DUR * SR); rng = np.random.default_rng(5)
get = lambda typ: [e for e in ev if e['type'] == typ]
def smooth(x, ms): n = max(1, int(SR * ms / 1000)); return np.convolve(x, np.ones(n) / n, 'same')
st = lambda y, pan=0: np.stack([y * np.sqrt(.5 - pan / 2), y * np.sqrt(.5 + pan / 2)], 1).astype(np.float32)
sfx = np.zeros((N, 2), np.float32)
def add(buf, x, t, gain=1, pan=0):   # stereo-aware placement
    if x.ndim == 1: x = st(x, pan)
    s0 = int(t * SR); e0 = min(len(buf), s0 + len(x))
    if s0 < e0: buf[s0:e0] += x[:e0 - s0] * gain

# pen: intensity = how much line is being drawn at each moment
dens = np.zeros(N)
for t, du, L, k in get('strokes')[0]['data']:
    a, b = int(t * SR), int((t + du) * SR)
    if b > a and a < N: dens[a:min(N, b)] += L / du / 4000
dens = smooth(np.clip(dens, 0, 2.5) ** .6, 40)
w = rng.standard_normal(N)
grain = np.zeros(N); hits = rng.random(N) < dens * 120 / SR; grain[hits] = rng.standard_normal(hits.sum())
pen = dens * (bp(w, 2000, 7000, 2) * .7 + bp(grain, 2500, 9000, 2) * 2.2) * .1
sfx += st(lp(pen, 9000, 2), -.05)
# handwriting (signs, end card)
for e in get('write'):
    d = int(e['d'] * SR); tt = np.arange(d) / SR
    env = (.6 + .4 * np.sin(tt * 2 * np.pi * 7) ** 2) * np.minimum(1, tt / .03) * np.minimum(1, (e['d'] - tt) / .08)
    add(sfx, st(bp(rng.standard_normal(d), 1800, 7000, 2) * env * .05), e['t'], 1, .05)
# footsteps: soft heel + scuff on stone
for e in get('step'):
    d = int(.18 * SR); tt = np.arange(d) / SR
    y = np.sin(2 * np.pi * 95 * tt) * np.exp(-tt / .022) * .5 + bp(rng.standard_normal(d), 900, 4000, 2) * np.exp(-tt / .03) * .35
    add(sfx, st(y * .16 * (.85 + .3 * rng.random()), e['pan'] * .6), e['t'], 1)
# colour arriving: a wet swell (water on paper)
for e in get('bloom') + get('pageBloom'):
    big = e['type'] == 'pageBloom'; L = 1.8 if big else .9; d = int(L * SR); tt = np.arange(d) / SR
    env = np.sin(np.pi * np.clip(tt / L, 0, 1)) ** 1.5
    y = bp(rng.standard_normal(d), 300, 2500, 2) * env * (.07 if big else .05) + bp(rng.standard_normal(d), 3000, 8000, 2) * env ** 3 * .02
    add(sfx, st(y, .1), e['t'], 1)
# a reel starts: tiny pop
for e in get('reel'):
    d = int(.1 * SR); tt = np.arange(d) / SR
    add(sfx, st(np.sin(2 * np.pi * (900 - 3000 * tt) * tt) * np.exp(-tt / .015) * .12, .2), e['t'], 1)
# the drop to the second street: a soft whoosh
for e in get('swoop'):
    d = int(1.3 * SR); tt = np.arange(d) / SR; env = np.sin(np.pi * tt / 1.3) ** 2
    add(sfx, st(lp(rng.standard_normal(d), 900, 2) * env * .09, 0), e['t'], 1)
# underline: one quick pen stroke
for e in get('underline'):
    d = int(.4 * SR); tt = np.arange(d) / SR
    add(sfx, st(bp(rng.standard_normal(d), 1500, 6000, 2) * np.sin(np.pi * tt / .4) * .08, .1), e['t'], 1)
# street air: very faint
air = lp(rng.standard_normal(N), 500, 2); air = air / np.abs(air).max() * .012
sfx += st(air, 0)

vo = np.zeros((N, 2), np.float32); duck = np.zeros(N, np.float32)
for e in get('vo'):
    y, sr = sf.read(os.path.join(HERE, 'voices', e['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = resample_poly(y, SR, sr); y = lp(hp(y, 85, 2), 9000, 2)
    y = compress(y / (np.abs(y).max() + 1e-9), thr=.3, ratio=3, att=.004, rel=.1); y = y / (np.abs(y).max() + 1e-9) * .5
    add(vo, y.astype(np.float32), e['t'], 1, 0)
    a, b = int(e['t'] * SR), int((e['t'] + len(y) / SR) * SR); duck[max(0, a - int(.25 * SR)):min(N, b + int(.3 * SR))] = 1
duck = smooth(duck, 250)
mus, _ = sf.read(os.path.join(HERE, 'music', 'score.wav')); m = np.zeros((N, 2), np.float32); n = min(N, len(mus)); m[:n] = mus[:n]
m *= (1 - .6 * duck)[:, None]; sfx *= (1 - .3 * duck)[:, None]
mix = limit(m * .38 + vo + sfx, .95)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
for i in range(0, int(DUR), 3):
    sl = slice(i * SR, (i + 3) * SR); print(f'{i:2d}s music {db(m[sl] * .38):6.1f} vo {db(vo[sl]):6.1f} sfx {db(sfx[sl]):6.1f}')
