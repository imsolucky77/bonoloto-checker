"""Mix: pen-tip scratching (synthesised from pen speed) + pen down / lift + room tone + narration (Kokoro em_alex, es) + solo guitar
$LIB/.venv/bin/python mix.py → out/mix.wav(48k stereo; loudness is left to mux.sh's two-pass loudnorm)"""
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio.sfx import SR, add, bp, lp, hp, compress, limit
from scipy.signal import sosfilt, butter
HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(os.path.join(HERE, 'out', 'events.json'))); ev = E['ev']
DUR = E['dur'] + 0.5
N = int(DUR * SR)
rng = np.random.default_rng(11)
get = lambda typ: [e for e in ev if e['type'] == typ]
track = get('track')[0]['data']          # [t, speed, screen_x(0..1), style, dry]

# ---------- pen-tip scratching ----------
tt = np.array([r[0] for r in track]); v = np.array([r[1] for r in track], float); px = np.array([r[2] for r in track]); dry = np.array([r[4] for r in track])
style = [r[3] for r in track]
kid = np.array([s == 'kid' for s in style], float); old = np.array([s == 'old' for s in style], float)
T = np.arange(N) / SR
V = np.interp(T, tt, v); PX = np.interp(T, tt, px); DRY = np.interp(T, tt, dry); KID = np.interp(T, tt, kid); OLD = np.interp(T, tt, old)
# envelope smoothing (pen speed → sound intensity: fast = loud, bright; slow = muffled, "wet")
def smooth(x, ms):
    n = max(1, int(SR * ms / 1000)); k = np.ones(n) / n; return np.convolve(x, k, 'same')
amp = smooth(np.clip(V / 520, 0, 1.5) ** 0.5, 30)
# paper fibre grain: small random "ticks", density follows pen speed
grain = np.zeros(N)
dens = np.clip(V / 520, 0, 2) * 90 + (V > 5) * 25            # count per second
p = dens / SR; hits = rng.random(N) < p
idx = np.nonzero(hits)[0]; grain[idx] = rng.standard_normal(len(idx)) * (0.5 + rng.random(len(idx)))
grain = bp(grain, 2500, 9000, 2)
white = rng.standard_normal(N)
hiss_hi = bp(white, 2200, 7500, 2)                          # fast: bright
hiss_lo = bp(white, 700, 2400, 2)                           # slow: muffled
bright = np.clip(V / 700, 0, 1)
scr = amp * ((0.55 + 0.45 * bright) * hiss_hi + (1 - bright) * 0.8 * hiss_lo) + amp * 1.6 * grain
# old age: the sound breaks up where the ink breaks; child: lighter, more fragmented
gate = 1 - DRY * 0.9 * (smooth((rng.random(N) < 12 / SR).astype(float), 40) > 0.004)
scr *= np.where(OLD > 0.5, 0.75 + 0.25 * gate, 1.0)
kidwob = 0.55 + 0.45 * smooth((rng.random(N) < 18 / SR).astype(float) * 40, 25).clip(0, 1)
scr *= 1 - KID * (1 - 0.7 * kidwob)
scr = lp(scr, 9000, 2)
scr *= 0.13
pan = (PX - .5) * 1.1
pen = np.stack([scr * np.sqrt(np.clip(.5 - pan / 2, 0, 1)), scr * np.sqrt(np.clip(.5 + pan / 2, 0, 1))], 1).astype(np.float32)

sfx = np.zeros((N, 2), np.float32)
sfx += pen
# pen down: a light wooden "tap" + a dull thud of paper
for e in get('tap'):
    d = int(.25 * SR); t = np.arange(d) / SR
    tick = np.sin(2 * np.pi * 2300 * t) * np.exp(-t / .004) * .5 + bp(rng.standard_normal(d), 1500, 6000) * np.exp(-t / .006) * .6
    thud = np.sin(2 * np.pi * 140 * t) * np.exp(-t / .03) * .5
    add(sfx, ((tick + thud) * .22).astype(np.float32), e['t'] - .005, 1.0, -.15)
# pen lifted at the end: a tiny paper release
for e in get('lift'):
    d = int(.12 * SR); t = np.arange(d) / SR
    add(sfx, (bp(rng.standard_normal(d), 1500, 6000) * np.exp(-t / .01) * .04).astype(np.float32), e['t'], 1.0, .1)

# room tone (very faint), also cut in the true-silence sections
room = lp(np.cumsum(rng.standard_normal(N)) * .002, 400, 2); room = room - smooth(room, 500)
room = (room / (np.abs(room).max() + 1e-9) * .004).astype(np.float32)
gate_room = np.ones(N, np.float32)
sfx += np.stack([room, room], 1) * gate_room[:, None]

# ---------- narration ----------
vo = np.zeros((N, 2), np.float32)
duck = np.zeros(N, np.float32)
VO = [{'id': e['id'], 't0': e['t']} for e in get('vo')]   # Kokoro em_alex, Spanish
for L in VO:
    y, sr = sf.read(os.path.join(HERE, 'voices', L['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = resample_poly(y, SR, sr)
    y = hp(y, 85, 2); y = lp(y, 9000, 2)
    y = compress(y / (np.abs(y).max() + 1e-9), thr=.3, ratio=3, att=.004, rel=.1)
    y = y / (np.abs(y).max() + 1e-9) * .5
    add(vo, y.astype(np.float32), L['t0'], 1.0, 0)
    a, b = int(L['t0'] * SR), int((L['t0'] + len(y) / SR) * SR); duck[max(0, a - int(.25 * SR)):min(N, b + int(.3 * SR))] = 1
duck = smooth(duck, 250)

# ---------- music ----------
mus, msr = sf.read(os.path.join(HERE, 'music', 'score.wav')); mus = mus.astype(np.float32)
m = np.zeros((N, 2), np.float32); n = min(N, len(mus)); m[:n] = mus[:n]
m *= (1 - 0.6 * duck)[:, None]                                  # duck about −5 dB under narration

sfx[:, 0] *= 1 - 0.35 * duck; sfx[:, 1] *= 1 - 0.35 * duck
mix = m * .4 + vo * 1.0 + sfx * 1.0
mix = limit(mix, .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
# per-stem level table (every 2 seconds)
def db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
for i in range(0, int(DUR), 2):
    sl = slice(i * SR, (i + 2) * SR)
    print(f'{i:2d}s  music {db(m[sl] * .4):6.1f}  vo {db(vo[sl]):6.1f}  pen {db(pen[sl]):6.1f}')
print('mix.wav', mix.shape, 'peak', np.abs(mix).max())
