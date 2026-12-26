# 宣伝映像の前奏。レースの曲と同じ調・同じ拍で、部品を組むあいだは静かに、少しずつ音を足し、青信号の手前で息を止める
# 使い方: python3 tools/promo_intro.py 書き出すフォルダー (tools/music と同じ音源と道具を使う)
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'music'))
from synth import *
s = Song(158, 12, seed=5); beat = 60 / 158; END = 36
C = {'Dm': (38, [57, 62, 65, 69]), 'Bb': (34, [58, 62, 65, 70]), 'C': (36, [55, 60, 64, 67]), 'F': (41, [57, 60, 65, 69]), 'Gm': (43, [58, 62, 67, 70]), 'Asus': (33, [57, 62, 64, 69]), 'A': (33, [57, 61, 64, 69])}
form = 'Dm Dm Bb C Dm Gm Asus'.split()
s.part('ep', 4, loose=.01); s.part('vib', 11, loose=.01); s.part('str', 48, loose=0); s.part('pz', 45, loose=.006); s.part('bs', 32, loose=.005); s.part('mu', 28, loose=.004); s.part('dr', 40, 128, loose=.005, soft=6); s.part('tm', 48, 128, loose=.004)
Ri, Kk, Lo = Loop(s), Loop(s), Loop(s)
for b, x in enumerate(form):
    r, v = C[x]; t = b * 4; last = b == 6; r1 = r + 12 if r < 38 else r
    s.add('ep', t, 3.8, v, 52 + b * 3); s.add('str', t, 3.95 if not last else 5.6, [v[0], v[2], v[3]], 40 + b * 7)
    # 8分の、つまびく音。はじめは間をあけ、あとで埋める
    if b >= 1: [s.add('pz', t + i / 2, .3, v[[0, 2, 1, 3, 2, 1, 3, 2][i]] + 12, 46 + b * 5 + (6 if i % 4 == 0 else 0)) for i in ((0, 3, 6) if b < 3 else (0, 2, 3, 5, 6) if b < 5 else range(8))]
    if b >= 2: [s.add('bs', t + q, d, r1, 66 + b * 4) for q, d in (((0, 2.6), (3, .8)) if b < 5 else ((0, .9), (1, .9), (2, .9), (3, .9)))]
    if b >= 3: s.add('dr', t, .2, 36, 58 + b * 5); s.add('dr', t + 2, .2, 37, 44 + b * 5)
    if b >= 4: [s.add('dr', t + i / 2, .1, 42, [40, 24][i % 2] + b * 3) for i in range(8)]; [s.add('mu', t + i / 2, .2, r1 + 12, 56 + b * 5) for i in range(8) if i not in (3, 7)]
# 6小節めの終わりから、ボディがはまるまでの太鼓
s.add('dr', 26, .2, 36, 88); [s.add('tm', 28 + i / 2, .2, k, 60 + i * 9) for i, k in enumerate([45, 45, 43, 41])]
for a, k, v in ((0, 'D5', 44), (2, 'A5', 40), (4, 'F5', 46), (7, 'E5', 44), (8, 'D5', 52), (11, 'F5', 50), (12, 'E5', 54), (15, 'G5', 54), (16, 'A5', 60), (19, 'F5', 56), (20, 'G5', 62), (23, 'Bb5', 62), (24, 'A5', 66)): s.add('vib', a, 2.4, k, v)
# 車ができあがる(7.5小節)。そこから信号を待つあいだは、低い音と鼓動だけ
R = {k: v.copy() for k, v in s.record().items()}; n = int(6 * beat * SR); t = np.arange(n) / SR; Lo.put(30, np.stack([sum(np.sin(2 * np.pi * hz(k) * t + p) * g for k, g, p in ((33, 1, 0), (45, .4, q), (57, .12, q * 2))) for q in (0, .6)]) * np.minimum(1, t / .05) * np.linspace(.5, 1, n) * np.minimum(1, (t[-1] - t) / .02))
[Kk.put(30 + q, lp(np.atleast_2d(kick())[0], 900), .9 if q % 2 == 0 else .6) for q in (0, .5, 2, 2.5, 4, 4.5)]
m = int(5 * beat * SR); u = rg.normal(0, 1, (2, m)); u = lp(u, 300, 11000, 1.6, 2.4) * np.linspace(0, 1, m) ** 2.6; Ri.put(31, u, .12)
hall = Reverb(.62, .5, 1., 0., 1.); G = dict(ep=-25, vib=-28, str=-29, pz=-25, bs=-21, mu=-31, dr=-24, tm=-22); dry = {k: norm(R[k], G[k]) for k in G}
dry['mu'] = fx(dry['mu'], HighpassFilter(150)); dry['str'] = wide(dry['str'], 1.3)
mix = sum(dry.values()) + fx(dry['ep'] * .3 + dry['vib'] * .5 + dry['pz'] * .35 + dry['str'] * .4 + dry['tm'] * .4 + dry['dr'] * .12, HighpassFilter(220), hall)
N = int(END * beat * SR); x = mix[:, s.n:s.n + N]; tt = np.arange(N) / SR / beat
# はじめはこもっていて、だんだん開く
o = np.zeros_like(x); z = [None, None]; B = 128
from scipy.signal import butter, sosfilt
for c in (0, 1):
    zi = np.zeros((2, 2))
    for i in range(0, N, B): f = 420 * (12000 / 420) ** min(1, tt[i] / 20); o[c, i:i + B], zi = sosfilt(butter(4, f, fs=SR, output='sos'), x[c, i:i + B], zi=zi)
o *= np.interp(tt, [0, 1.5, 8, 20, 29.6, 30.4, 36], [0, .8, .95, 1.1, 1.3, .55, .55]) * np.where(tt > 30, np.clip(1 - (tt - 30) / 3, 0, 1), 1)
o += norm(Lo.two(), -24)[:, s.n:s.n + N] + norm(Kk.two(), -20)[:, s.n:s.n + N] + Ri.two()[:, s.n:s.n + N]; o = fx(o, HighpassFilter(28), Compressor(-16, 1.8, 20, 180))
o[:, -int(.015 * SR):] *= np.linspace(1, 0, int(.015 * SR)); o = resample_poly(o, 160, 147, axis=1).astype('<f4') * 1.15; o.T.tofile(sys.argv[1] + '/intro.raw')
q = 48000 * beat * 4; print('前奏', o.shape, [round(20 * np.log10(np.sqrt((o[:, int(i * q):int((i + 1) * q)] ** 2).mean()) + 1e-9), 1) for i in range(9)], np.abs(o).max())
