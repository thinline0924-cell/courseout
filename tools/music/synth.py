# 電子ドラムと、のこぎり波の音色
from eng import *
rg = np.random.default_rng(4)
def tone(n): return np.arange(n) / SR
def kick(): t = tone(int(.34 * SR)); f = 47 + 170 * np.exp(-t / .016) + 60 * np.exp(-t / .055); return np.tanh(1.7 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-np.maximum(0, t - .06) / .085) * np.minimum(1, (.34 - t) / .02) + rg.normal(0, .25, len(t)) * np.exp(-t / .002)
def noise(d, lo, hi, tau): n = int(d * SR); return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), rg.normal(0, 1, (2, n)), axis=1) * np.exp(-tone(n) / tau)
def clap(): x = noise(.32, 900, 6500, .07); t = tone(x.shape[1]); e = sum(np.where((t >= a) & (t < a + .012), np.exp(-(t - a) / .004), 0) for a in (0, .011, .022)) + (t > .03) * np.exp(-(t - .03) / .055); return x * e / np.exp(-t / .07) * np.exp(-t / .2)
def ssaw(k, d, det=.13, v=7, r=.05):
    n = int((d + r * 5) * SR); o = np.zeros((2, n)); t = np.arange(n)
    for i in range(v): c = (i / (v - 1) * 2 - 1) if v > 1 else 0; h = hz(k) * 2 ** (c * det / 12) / SR; x = saw(t * h + rg.random(), h); o += np.stack([x * (1 - .8 * c), x * (1 + .8 * c)])
    return o * adsr(n, .006, .3, .75, r, d) / v
def bass(k, d, open_): n = int((d + .06) * SR); h = hz(k) / SR; t = np.arange(n); x = saw(t * h, h) * .6 + (saw(t * h * 1.004 + .2, h) - saw(t * h * 1.004 + .7, h)) * .35; return np.tanh(lp(x, 900 + 2600 * open_, 180, .06, 1.8) * 1.6) * .7 * adsr(n, .003, .15, .6, .015, d) + np.sin(2 * np.pi * t * h) * .5 * adsr(n, .004, .3, .8, .015, d)
def blip(k, d, c): n = int((d + .25) * SR); h = hz(k) / SR; t = np.arange(n); m = np.sin(2 * np.pi * t * h * 2) * 1.6 * np.exp(-t / SR / .05); x = np.sin(2 * np.pi * t * h + m) + .35 * saw(t * h, h); return lp(x, c, 700, .09, 1.1) * adsr(n, .002, .1, .3, .06, d)
