# 操作音を1本にまとめた物(ui)と、街の環境音(town)
from eng import *
import json
rg = np.random.default_rng(12); T_ = lambda d: np.arange(int(d * SR)) / SR; P = lambda k: 440 * 2 ** ((k - 69) / 12)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
def mode(d, L, bend=0): t = T_(d); return sum(a * np.sin(2 * np.pi * f * (t + bend * .004 * (1 - np.exp(-t / .004)))) * np.exp(-t / k) for f, k, a in L) * np.minimum(1, t / .0006)
def nz(d, lo, hi, k, at=.0008): t = T_(d); return bp(rg.normal(0, 1, len(t)), lo, hi) * np.exp(-t / k) * np.minimum(1, t / at)
def sweep(d, f0, f1, peak=.4):  # 風を切る音
    x = rg.normal(0, 1, int(d * SR)); u = np.linspace(0, 1, len(x)); y = lp(lp(x, f0, f1, d * .4, 2.2), 9000); y -= lp(y, f0 * .5, f1 * .5, d * .4); return y * np.sin(np.pi * u ** (np.log(.5) / np.log(peak))) ** 2
def mix(d, *L):
    o = np.zeros((2, int(d * SR)))
    for a, x, g, pn in L: x = x[..., :max(0, o.shape[1] - int(a * SR))]; i = int(a * SR); o[0, i:i + x.shape[-1]] += x * g * np.cos((pn + 1) * np.pi / 4) * 1.414; o[1, i:i + x.shape[-1]] += x * g * np.sin((pn + 1) * np.pi / 4) * 1.414
    return o
# 木の小さな鍵盤。皮のばちで打った丸い音
def wood(k, d=.35, soft=1.): f = P(k); return mode(d, [(f, .075 * soft, 1), (f * 3.93, .016, .34), (f * 9.1, .005, .16)], .12) + nz(d, 1200, 5200, .0025) * .10
def bar(k, d=1., br=1.): f = P(k); t = T_(d); return mode(d, [(f, .30, 1), (f * 2.0, .12, .10), (f * 3.98, .09, .26 * br), (f * 10.1, .02, .10 * br)]) + nz(d, 2500, 9000, .002) * .07
def tok(f=520, k=1.): return mode(.12, [(f, .016 * k, 1), (f * 1.62, .010, .55), (f * 2.71, .006, .32), (f * 5.2, .0025, .2)], .3) + nz(.12, 900, 4200, .0028) * .5
def thud(f=92): t = T_(.2); return np.sin(2 * np.pi * (f * t + 2.2 * (1 - np.exp(-t / .012)))) * np.exp(-t / .045) * np.minimum(1, t / .001)
room = lambda x, w=.16, s=.3: x + fx(x * w, HighpassFilter(350), Reverb(s, .45, 1., 0., 1.), LowpassFilter(8500))
U = {}
for i, f in enumerate((505, 540, 575)): U[f'tap{i}'] = room(mix(.22, (0, tok(f), .62, 0), (0, thud(150), .28, 0), (.042, tok(f * 1.5, .6), .12, .1)), .1)
U['tab'] = room(mix(.3, (0, sweep(.09, 1800, 5200), .10, -.2), (.03, tok(760, .8), .42, .1), (.03, wood(79, .25, .6), .22, 0)), .12)
U['ok'] = room(mix(.95, (0, tok(560), .4, 0), (0, thud(130), .3, 0), (.012, bar(75, .8), .36, -.15), (.085, bar(82, .85), .42, .15)), .24, .42)
U['go'] = room(mix(1.5, (0, thud(74), .8, 0), (0, tok(430), .5, 0), (.01, sweep(.45, 500, 5200, .7), .16, 0), *[(.02 + i * .062, bar(k, 1.2, 1.2), .27 + i * .035, (-1) ** i * .3) for i, k in enumerate((70, 75, 79, 82))], (.27, bar(94, 1.1), .10, .4)), .3, .55)
U['back'] = room(mix(.5, (0, tok(420), .42, 0), (.01, wood(75, .3), .42, .12), (.075, wood(68, .4, 1.2), .5, -.12), (.075, thud(105), .22, 0)), .14)
U['no'] = room(mix(.4, (0, thud(118), .5, 0), (0, wood(56, .2, .5), .5, 0), (.095, thud(110), .5, 0), (.095, wood(55, .25, .5), .5, 0)), .08)
U['open'] = room(mix(.4, (0, sweep(.16, 900, 4600, .6), .2, -.15), (.09, tok(640), .34, .1), (.095, wood(82, .3, .7), .18, .1)), .14)
U['tog'] = room(mix(.25, (0, tok(880, .7), .44, 0), (.05, tok(1180, .6), .30, 0), (0, thud(170), .2, 0)), .1)
U['spot'] = room(mix(1.2, (0, tok(600), .4, 0), (.01, bar(82, 1.), .34, -.1), (.09, bar(87, 1.), .34, .1), (.05, sweep(.6, 380, 3400, .55), .22, 0)), .3, .5)
# 買い物。引き出しが開き、小さな鈴が2つ。高い金属音は出さない
def ring(k, d=1.1): f = P(k); return mode(d, [(f, .34, 1), (f * 1.003, .30, .5), (f * 2.01, .14, .22), (f * 2.76, .06, .10)]) + nz(d, 1500, 5000, .002) * .05
U['buy'] = room(mix(1.2, (0, tok(470), .5, 0), (0, thud(104), .5, 0), (.05, tok(700, .8), .22, .1), (.075, ring(83), .30, -.2), (.155, ring(88), .40, .2), (.165, bar(76, .8), .12, 0)), .26, .45)
# 袋を手に取る。やわらかいフィルムの、低くこもった擦れ
def film(d, n, seed, lo=500, hi=2600):
    r = np.random.default_rng(seed); t = T_(d); e = sum(np.exp(-((t - c) / w) ** 2) * g for c, w, g in zip(r.uniform(.12, .88, n) * d, r.uniform(.03, .07, n), r.uniform(.4, 1, n))); return lp(bp(r.normal(0, 1, len(t)), lo, hi), 2600) * e * np.sin(np.pi * t / d) ** .5
U['bag'] = room(mix(.55, (0, film(.5, 5, 5), .5, -.15), (.03, film(.45, 4, 8, 900, 3400), .2, .2), (0, thud(140), .12, 0)), .1)
# 封を切る。1本につながった、すっと上がる音
t = T_(.42); tear = lp(bp(np.random.default_rng(6).normal(0, 1, len(t)), 700, 6000), 1500, 5200, .16, .9) * np.minimum(1, t / .03) * np.minimum(1, (.42 - t) / .1) * (1 + .22 * np.sin(2 * np.pi * np.cumsum(70 + 60 * t / .42) / SR))
U['rip'] = room(mix(.6, (0, tear, .5, -.1), (.36, tok(520, .7), .25, .1)), .12)
# 電車。車輪が継ぎ目を越える、2つずつの音
D = 11.; t = T_(D); e = np.exp(-((t - 5.5) / 2.2) ** 2); hum = sum(np.sin(2 * np.pi * f * t + 3 * np.sin(t * .7)) * a for f, a in ((92, .5), (138, .3), (277, .12), (415, .06))); y = (bp(rg.normal(0, 1, len(t)), 90, 900) * .55 + bp(rg.normal(0, 1, len(t)), 1500, 5000) * .10 + hum * .10) * e; L = [(0, y, .5, 0)]
for c in range(6):
    for w in (0, .13, .62, .75): a = 1.3 + c * 1.45 + w; g = np.exp(-((a - 5.5) / 2.4) ** 2); L.append((a, mode(.3, [(88, .06, 1), (171, .04, .7), (330, .02, .4), (640, .01, .25)]) + nz(.3, 300, 2600, .012) * .8, .42 * g, -.5 + a / 11))
for i in range(18): L.append((.1 + i * .42, mode(.4, [(716, .13, 1), (1432, .06, .3), (2210, .04, .25)]), .055 * min(1, i / 3, (18 - i) / 4), .5))
U['train'] = room(mix(D, *L), .3, .7)
# 頭の目印(.1秒)から数えた位置を書いておくと、圧縮で先頭がずれても合わせられる
lv = dict(tap0=-23, tap1=-23, tap2=-23, tab=-23, ok=-20, go=-17.5, back=-21, no=-21, open=-23, tog=-23, spot=-20, buy=-19, bag=-31, rip=-26, train=-21); O = [np.zeros((2, int(.5 * SR)))]; O[0][:, int(.1 * SR):int(.1 * SR) + 24] = .9; pos, M = .4, {}
for k, x in U.items(): w = np.sqrt(np.convolve((x ** 2).mean(0), np.ones(2205) / 2205, 'same').max()); x = limit(x * 10 ** (lv[k] / 20) / w * 2.2, .8); f = int(.02 * SR); x[:, -f:] *= np.linspace(1, 0, f); M[k] = [round(pos, 4), round(x.shape[1] / SR, 3)]; O.append(x); O.append(np.zeros((2, int(.06 * SR)))); pos += x.shape[1] / SR + int(.06 * SR) / SR
if __name__ == '__main__':
    save(np.concatenate(O, 1), 'ui', 128); open(os.path.join(OUT, '../js/data/ui-sound.js'), 'w').write('// tools/music/sfx.py が書く。[目印からの秒, 長さ]\nexport const UI = ' + json.dumps(M) + ';\n'); print(M)
    # 街。50秒で1周
    s = Song(60, 48, beats=1); B = Loop(s); n = s.n; tt = np.arange(n) / SR; lf = lambda a: 1 + sum(a / k * np.sin(2 * np.pi * k * tt / s.len + rg.random() * 6.28) for k in (1, 2, 3, 5))
    def hiss(lo, hi): X = np.fft.rfft(rg.normal(0, 1, n)); f = np.fft.rfftfreq(n, 1 / SR); X *= 1 / np.sqrt(1 + (f / lo) ** -4 + (f / hi) ** 4 + 1e-9) if 0 else (f > 1) / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 4) / np.sqrt(1 + (f / hi) ** 4); return np.fft.irfft(X, n)
    B.b += np.stack([hiss(70, 330) * lf(.22), hiss(70, 330) * lf(.22)]) * .20 + np.stack([hiss(500, 2600) * lf(.3), hiss(500, 2600) * lf(.3)]) * .018
    for i in range(13):  # 通りすぎる車
        d = rg.uniform(3, 5.2); u = T_(d); c = d * .48; e = 1 / (1 + ((u - c) / (d * .11)) ** 2) - .045; e = np.maximum(e, 0); dp = 1 - .035 * np.tanh((u - c) / .35); f = rg.uniform(58, 86); x = bp(rg.normal(0, 1, len(u)), 180, 1500) * .5 + sum(np.sin(2 * np.pi * np.cumsum(f * m * dp) / SR) * a for m, a in ((1, .16), (2, .12), (3, .06))); w = np.tanh((u - c) / .8) * rg.choice([-1, 1]) * .7; x = x * e * rg.uniform(.10, .2); B.put(i * 3.7 + rg.uniform(0, 1.6), np.stack([x * np.sqrt((1 - w) / 2), x * np.sqrt((1 + w) / 2)]))
    def chirp(f0, f1, d, am=0): u = T_(d); f = f0 + (f1 - f0) * (u / d) ** .8; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * u / d) ** .8 * (1 + am * np.sin(2 * np.pi * 95 * u)) * .5
    V = Loop(s)
    for at in np.sort(rg.uniform(0, 48, 15)):  # すずめ
        pn = rg.uniform(-.8, .8); g = rg.uniform(.03, .075); q = at
        for _ in range(rg.integers(2, 7)): a = rg.uniform(3500, 4600); V.put(q, chirp(a, a + rg.uniform(700, 1900), rg.uniform(.04, .085), .3), g, pn); V.put(q + .06, chirp(a + 1300, a - 200, .05), g * .7, pn); q += rg.uniform(.13, .34)
    for at, pn, g in ((6.2, -.6, .045), (22.5, .55, .035), (37.4, -.3, .04)):  # しじゅうから
        for i in range(5): V.put(at + i * .42, chirp(6500, 6300, .1), g, pn); V.put(at + i * .42 + .13, chirp(4400, 4250, .17), g * 1.2, pn)
    for i in range(4): V.put(14 + i * 1.5, mode(.3, [(1175, .13, 1), (2350, .03, .12)]), .026, .5); V.put(14.28 + i * 1.5, mode(.45, [(932, .19, 1), (1864, .04, .1)]), .026, .5)  # 横断歩道のかっこう
    for q in (31., 31.14, 31.5, 31.64): V.put(q, mode(1., [(2620, .22, 1), (3960, .16, .5), (5480, .1, .3)]), .02, -.55)  # 自転車のベル
    x = B.two() + V.two() * .8 + fx(V.two() * .7, HighpassFilter(500), Reverb(.75, .5, 1., 0., 1.)); finish(s, x * .5, 'town', -27, kbps=96, glue=1.2, air=0)
