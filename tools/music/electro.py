# オンライン。電子音だけの曲
from eng import *
from scipy.signal import lfilter
s = Song(126, 32, seed=9)
C = {'F#m': (30, [57, 61, 64, 68]), 'D': (38, [57, 61, 64, 66]), 'A': (33, [57, 59, 61, 64]), 'E': (28, [56, 59, 64, 66]), 'Bm': (35, [57, 59, 62, 66]), 'C#m': (37, [56, 59, 61, 64])}
P = 'F#m D A E F#m D Bm C#m'.split(); names = P * 2 + 'D E C#m F#m D E F#m C#m'.split() + P; form = [[C[x]] for x in names]
g = lambda t: [[(int(a), int(d), n) for a, d, n in (q.split(',') for q in b.split())] if b else [] for b in t.split('|')]
M = g('0,3,C#5 3,3,E5 6,4,F#5 12,2,E5 14,2,C#5|0,3,A4 3,3,C#5 6,6,E5 14,2,D5|0,3,C#5 3,3,B4 6,4,A4 12,4,E5|0,8,B4 10,2,G#4 12,4,B4|0,3,C#5 3,3,E5 6,4,F#5 12,2,G#5 14,2,A5|0,3,F#5 3,3,E5 6,6,C#5 14,2,D5|0,6,D5 6,2,C#5 8,4,B4 12,4,F#5|0,8,E5 10,2,G#4 12,4,B4')
M2 = g('0,3,F#5 3,3,A5 6,4,C#6 12,2,B5 14,2,A5|0,3,F#5 3,3,E5 6,6,A5 14,2,B5|0,3,C#6 3,3,B5 6,4,A5 12,4,E5|0,8,B5 8,4,G#5 12,4,E5|0,3,F#5 3,3,A5 6,4,C#6 12,2,E6 14,2,C#6|0,3,A5 3,3,F#5 6,6,E5 14,2,F#5|0,6,D6 6,2,C#6 8,4,B5 12,4,A5|0,8,G#5 8,4,E5 12,4,G#5')
lint('M', M, 4, form); lint('M2', M2, 4, form)
rg = np.random.default_rng(4); K, B_, S_, A_, D_, H_ = (Loop(s) for _ in range(6)); beat = 60 / 126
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
k0, c0, h0, h1, rd = kick(), clap(), noise(.06, 7500, 15000, .014), noise(.3, 6500, 15000, .075), noise(.2, 4000, 12000, .03); kicks = []
for b, [(r, v)] in enumerate(form):
    t, sec, k = b * 4, b // 8, b % 8; full = sec in (1, 3)
    if sec != 2 or k > 5:
        for q in range(4 if not (b in (15, 31)) else 3): K.put(t + q, k0, 1); kicks.append(t + q)
    if sec == 2 and k == 7: [D_.put(t + 2 + i / 8, c0, .12 + .05 * i) for i in range(16)]
    elif sec != 2: [D_.put(t + q, c0, .8) for q in (1, 3)]
    elif k > 1: D_.put(t + 2, c0, .7)
    for q in range(16):
        if sec != 2: H_.put(t + q / 4, h0, [.45, .2, .3, .26][q % 4] * (1 if sec else .7), .25 if q % 2 else -.15)
        if q % 4 == 2 and (full or sec == 0 and k > 3): H_.put(t + q / 4, h1, .34)
        if q in (3, 6, 11, 14) and sec: H_.put(t + q / 4, rd, .2, -.5 if q % 2 else .5)
        if sec != 2 and q % 4: B_.put(t + q / 4, bass(r + (24 if r < 32 else 12) * (1 if q % 8 == 7 else 0) + (12 if r < 31 else 0), .2 * beat, .3 + .7 * full), .8)
        ar = [v[0], v[2], v[3], v[1] + 12, v[2], v[0] + 12, v[3], v[1]]; op = [1500 + 1500 * k / 7, 3800, 1200 + 3600 * k / 7, 4200][sec]; A_.put(t + q / 4, blip(ar[(q * 3 + b % 2) % 8] + 12, .1, op), .34 if q % 4 else .44, .5 * np.sin(q * 1.9))
    if sec == 2: B_.put(t, bass(r + (12 if r < 31 else 0), 3.8 * beat, .1), .6)
    ch = v + [v[0] + 12]
    if full: [S_.put(t + q / 4, sum(ssaw(n, d / 4 * beat, r=.03) for n in ch), .32) for q, d in ((0, 2.5), (3, 2.5), (6, 3.5), (10, 1.6), (12, 3.4))]
    elif sec == 2: S_.put(t, sum(lp(ssaw(n, 3.9 * beat, .1, 5, .12), 700 + 500 * k, 900 + 700 * k, 1.) for n in ch), .34)
    else: S_.put(t, sum(lp(ssaw(n, 3.9 * beat, .1, 5, .12), 600, 1300, .8) for n in ch), .2)
n = int(8 * beat * SR); x = rg.normal(0, 1, (2, n)); x = lp(x, 300, 14000, 3.2, 3) * np.linspace(0, 1, n) ** 2.2; D_.put(88, x, .3); [D_.put(t, noise(1.8, 3000, 14000, .5), .4) for t in (32, 96)]
ld = lead(s, melody(M, 4, 8) + melody(M2, 4, 24), ((0, 1, 'sq'), (.05, .6, 'saw'), (12, .22, 'saw')), (1800, 6500), .035, .18); vx = lead(s, melody([[(a, d, k) for a, d, k in m if d >= 6] for m in g('0,14,F#5|0,14,G#5|0,14,E5|0,14,C#5|0,14,F#5|0,14,B5|0,14,A5|0,14,G#5')], 4, 16), ((0, 1, 'saw'), (.09, .8, 'saw'), (-.09, .8, 'saw')), (900, 2600), .09, .25)
dk = duck(s, kicks, .72, .3); soft = duck(s, kicks, .35, .22); plate = Reverb(.72, .35, 1., 0., 1.); ech = lambda x, m: fx(x * m, HighpassFilter(450), LowpassFilter(6000), Delay(beat * .75, .42, 1.))
dry = dict(kick=norm(K.two(), -13.5), bass=norm(B_.two(), -17.5) * dk, saw=fx(norm(S_.two(), -21), PeakFilter(600, -2, .7), HighShelfFilter(4500, 4)) * dk, arp=norm(A_.two(), -25) * soft, clap=norm(D_.two(), -24.5), hat=norm(H_.two(), -26.5), lead=norm(ld, -21.5) * (.4 + .6 * soft), pad=norm(vx, -24) * soft)
mix = sum(dry.values()) + fx(dry['saw'] * .2 + dry['arp'] * .3 + dry['clap'] * .25 + dry['lead'] * .22 + dry['pad'] * .5, HighpassFilter(320), plate) * dk + ech(dry['arp'], .5) * dk + ech(dry['lead'], .25) * dk
if __name__ == '__main__': stems(dry); finish(s, mix, 'net', glue=2.2, air=5.)
