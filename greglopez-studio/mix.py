"""Mix: out/score.wav + voice-over (voices/*.wav, Kokoro em_alex) + dry print-shop foley from out/events.json → out/mix.wav.
Foley (numpy): ruling-pen "tss" for the terracotta line, grid ticks, metal-type clack per word, numeral thunk per step,
paper slide for each page pan, block snaps, a rubber stamp, the ink wipe, a felt landing; the reel is the only thing that sings
(a sine glide while it moves). Music ducked ~10 dB under the voice."""
import os, sys, json
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
LIB = os.environ['LIB']; sys.path.insert(0, LIB)
from core.audio import sfx
from core.audio.sfx import SR, add, noise, env_exp, t_, bp, hp, lp, thump

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
E = json.load(open(os.path.join(OUT, 'events.json'))); DUR = E['dur']; N = int(DUR * SR); rng = np.random.default_rng(4)
fol = np.zeros((N + SR * 3, 2), np.float32); vo = np.zeros_like(fol)
def env_ar(d, a, r): tt = t_(d); return np.minimum(1, tt / max(a, 1e-4)) * np.minimum(1, (d - tt) / max(r, 1e-4))
def tone(f, d, tau): return np.sin(2 * np.pi * f * t_(d)) * env_exp(d, tau)
def mixa(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o

def strike(d=.5, **_): tt = t_(d); return bp(noise(d), 3000, 9000) * env_ar(d, .02, .15) * .5          # ruling pen "tss"
def tick(i=0, **_): return tone(3300 + 120 * i, .05, .006) * .5
def clack(**_):   # metal type: transient + 3.3 / 5.1 kHz resonances + wooden tray
    return mixa(hp(noise(.01), 2000) * env_exp(.01, .002), tone(3300, .12, .02) * .5, tone(5100, .1, .012) * .3, thump(.25, 180) * .5) * .7
def thunk(k=0, **_): return mixa(thump(.6, 75 + 6 * k), lp(noise(.05), 900) * env_exp(.05, .01) * .5)
def slide(**_): d = .5; tt = t_(d); return bp(noise(d), 500, 3500) * np.sin(np.pi * tt / d) ** 2 * .5
def block(k=0, **_): return mixa(thump(.5, 120), bp(noise(.03), 1500, 6000) * env_exp(.03, .006) * .8)
def stamp(**_): return mixa(thump(1.0, 60), lp(noise(.08), 1200) * env_exp(.08, .02) * .6)
def wipe(**_): d = .5; tt = t_(d); return (lp(noise(d), 1200) * .7 + bp(noise(d), 2000, 6000) * .2) * np.sin(np.pi * tt / d) ** 2
def land(**_): return thump(.9, 58)
def rise(d=.5, **_): tt = t_(d); return bp(noise(d), 800, 4000) * env_ar(d, .3, .05) * .3
def glide(d=1., f0=500, f1=900, **_):   # the reel sings while it moves
    tt = t_(d); f = f0 + (f1 - f0) * tt / d; ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + .2 * np.sin(2 * ph)) * env_ar(d, .06, .12) * .22
FX = {'strike': (strike, .5), 'tick': (tick, .35), 'clack': (clack, .5), 'thunk': (thunk, .55), 'slide': (slide, .5), 'block': (block, .5),
      'stamp': (stamp, .6), 'wipe': (wipe, .6), 'land': (land, .6), 'rise': (rise, .45), 'glide': (glide, .5)}
VO = []
for e in E['ev']:
    if e['type'] == 'voice':
        y, sr = sf.read(os.path.join(HERE, 'voices', e['id'] + '.wav'))
        if y.ndim > 1: y = y.mean(1)
        y = resample_poly(y, SR, sr); y = hp(y, 90); y = sfx.compress(y / (np.abs(y).max() + 1e-9), thr=.3, ratio=3, att=.003, rel=.1)
        add(vo, y.astype(np.float32), e['t'], 1.0, 0); VO.append((e['t'], e['t'] + len(y) / SR)); continue
    fn, gn = FX[e['type']]; kw = {k: v for k, v in e.items() if k not in ('t', 'type')}
    add(fol, np.asarray(fn(**kw), np.float32), e['t'], gn, (rng.random() - .5) * .3)

score, sr = sf.read(os.path.join(OUT, 'score.wav'), dtype='float32'); assert sr == SR
vad = np.zeros(N)
for a, b in VO: vad[max(0, int((a - .08) * SR)):min(N, int((b + .1) * SR))] = 1
k = int(.25 * SR); kern = np.ones(k) / k; vad = np.convolve(vad, kern, 'same')
duck = 1 - .68 * np.clip(vad, 0, 1)
mus = score[:N] * duck[:, None]
v = vo[:N] * .9; f = fol[:N] * .45
mix = mus * .8 + v + f
mix *= .9 / np.abs(mix).max()
sf.write(os.path.join(OUT, 'mix.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
def db(x): return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
for a, b in VO: s, e2 = int(a * SR), int(b * SR); print(f'voice {a:5.2f}  voice {db(v[s:e2]):6.1f} dB  music {db(mus[s:e2] * .8):6.1f} dB')
print('mix.wav', DUR, 's')
