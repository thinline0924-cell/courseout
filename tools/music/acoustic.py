# 自宅。3拍子の、のどかなアコースティック
from eng import *
s = Song(112, 40, beats=3, seed=21)
C = {'G': (43, [50, 55, 59, 62, 67]), 'C': (48, [52, 55, 60, 62, 64]), 'D/F#': (42, [50, 57, 62, 66, 69]), 'D': (50, [57, 62, 66, 69]), 'D7': (50, [57, 60, 66, 69]), 'Ds': (50, [57, 62, 67, 69]), 'Em': (40, [52, 55, 59, 62, 67]), 'Am': (45, [52, 57, 60, 64, 67]), 'G/B': (47, [50, 55, 59, 62, 67]), 'Bm': (47, [54, 59, 62, 66, 69]), 'Cm6': (48, [51, 55, 57, 62, 67])}
A = 'G C G D/F# Em C Am D7'.split(); A2 = 'G C G D/F# Em C D7 G'.split(); B = 'Em Bm C G Am G/B C D'.split(); B2 = 'Em Bm C G Am Cm6 G/B D7'.split(); I = A2
names = I + A + A2 + B + A2; names = A + A2 + B + B2 + A2; form = [[C[x]] for x in names]
g = lambda t: [[(int(a), int(d), n) for a, d, n in (q.split(',') for q in b.split())] for b in t.split('|')]
a1 = g('0,3,D5 3,1,B4 4,2,D5|0,4,E5 4,2,G5|0,3,D5 3,1,B4 4,2,G4|0,5,A4|0,3,B4 3,1,A4 4,2,G4|0,4,G4 4,1,A4 5,1,B4|0,3,C5 3,1,B4 4,2,C5|0,4,A4 4,2,C5')
a2 = a1[:4] + g('0,3,B4 3,1,D5 4,2,G5|0,4,E5 4,2,D5|0,3,C5 3,1,B4 4,2,A4|0,5,G4')
b1 = g('0,2,B4 2,2,E5 4,2,G5|0,4,F#5 4,2,D5|0,3,E5 3,1,D5 4,2,E5|0,4,D5 4,2,B4|0,2,C5 2,2,E5 4,2,G5|0,4,D5 4,2,G5|0,3,G5 3,3,E5|0,5,D5')
b2 = g('0,2,B4 2,2,E5 4,2,G5|0,4,F#5 4,2,B5|0,3,G5 3,1,E5 4,2,C5|0,4,D5 4,2,G5|0,3,E5 3,1,D5 4,2,C5|0,4,D#5 4,2,C5|0,4,B4 4,2,D5|0,5,A4')
for n, m, i in (('a1', a1, 0), ('a2', a2, 8), ('b1', b1, 16), ('b2', b2, 24), ('a3', a2, 32)): lint(n, m, 2, form[i:i + 8], 3)
s.part('gt', 25, loose=.007, soft=8); s.part('ny', 24, loose=.009); s.part('mel', 25, loose=.008); s.part('fl', 73, loose=.01); s.part('rec', 74, loose=.01); s.part('vn', 40, loose=.012); s.part('acc', 21, loose=.01); s.part('bass', 32, loose=.008); s.part('gl', 9, loose=.01); s.part('dr', 40, 128, loose=.006, soft=8)
for b, [(r, v)] in enumerate(form):
    t, sec, k = b * 3, b // 8, b % 8; w = [v[0], v[2], v[-1], v[2], v[-2], v[1]] if b % 2 else [v[1], v[2], v[-1], v[2], v[1], v[2]]
    s.add('gt', t, 2.6, r if r >= 40 else r + 12, 88); [s.add('gt', t + i / 2, 1.3 if i < 4 else .7, n, [0, 62, 76, 64, 72, 60][i]) for i, n in enumerate(w) if i]
    if sec in (1, 3, 4): [s.add('ny', t + q + .012 * j, .8, n + 12 if n < 57 else n, 58 - j * 2) for q in (1, 2) for j, n in enumerate(v[-3:])]
    s.add('bass', t, 1.9, r if r < 48 else r - 12, 84); s.add('bass', t + 2, .8, (r + 7 if r < 45 else r - 5) if k % 2 == 0 else (form[(b + 1) % 40][0][0] - (12 if form[(b + 1) % 40][0][0] >= 48 else 0)) - 1, 66) if sec else None
    if sec: [s.add('dr', t + q, .2, n, v2) for q, n, v2 in [(0, 36, 58), (1, 38, 44), (2, 38, 50)]]; [s.add('dr', t + i / 2, .1, 70, [58, 34, 48, 34, 52, 38][i]) for i in range(6)]
    if sec in (2, 3): s.add('acc', t, 2.9, v[-3:], 50)
    if k == 7: [s.add('gl', t + i / 2, 1.2, n, 54 + i * 3) for i, n in enumerate([v[-3] + 12, v[-2] + 12, v[-1] + 12, v[-3] + 24])]
s.line('mel', 0, a1, 2, 98) if 0 else [s.line('mel', i, m, 2, 96, gate=1.1) for i, m in enumerate(a1)]
[s.line('rec', 8 + i, m, 2, 78) for i, m in enumerate(a2)]; [s.line('fl', 16 + i, m, 2, 84) for i, m in enumerate(b1 + b2)]; [s.line('fl', 32 + i, m, 2, 84) for i, m in enumerate(a2)]
th = {'G': [55, 59, 62], 'C': [55, 60, 64], 'D': [57, 62, 66], 'E': [55, 59, 64], 'A': [57, 60, 64], 'B': [54, 59, 62]}
for i in range(16): c = names[16 + i][0]; hi = min((x + o for x in th[c] for o in (0, 12) if 62 <= x + o <= 76), key=lambda x: abs(x - 68 - (i % 4))) if names[16 + i] != 'Cm6' else 67; s.add('vn', (16 + i) * 3, 2.95, hi, 62)
sol = {7, 9, 11, 0, 2, 4, 6}
def third(k): k = p(k) - 3; return k if k % 12 in sol else k - 1
for i, m in enumerate(a2): s.line('rec', 32 + i, [(a, d, third(k)) for a, d, k in m], 2, 62); s.line('mel', 32 + i, [(a, d, p(k) - 12) for a, d, k in m], 2, 74)
for i in range(4): s.line('mel', 8 + i * 2, [(2, 1, form[8 + i * 2][0][1][-1]), (3, 1, form[8 + i * 2][0][1][-2])], 2, 58)
R = s.record(); hall = Reverb(.55, .4, 1., 0., 1.); ear = lambda x, db, *f: fx(norm(x, db), *f)
dry = dict(gt=pan(ear(R['gt'], -20, HighpassFilter(75), PeakFilter(220, -2.5, .9), PeakFilter(3500, 2, .8), HighShelfFilter(9000, 3), Compressor(-22, 2.2, 15, 140)), -.35), ny=pan(ear(R['ny'], -28, HighpassFilter(180)), .5), mel=pan(ear(R['mel'], -20, HighpassFilter(120), PeakFilter(2800, 3), HighShelfFilter(9000, 2)), .25), fl=pan(ear(R['fl'], -21.5, HighpassFilter(220), HighShelfFilter(6000, -2)), .1), rec=pan(ear(R['rec'], -23.5, HighpassFilter(220), HighShelfFilter(6000, -3)), -.15), vn=pan(ear(R['vn'], -27, HighpassFilter(200), LowpassFilter(6500)), -.5), acc=pan(ear(R['acc'], -30, HighpassFilter(220), LowpassFilter(5000)), .55), bass=ear(R['bass'], -19.5, Compressor(-22, 3, 10, 120), PeakFilter(90, 2)), gl=ear(R['gl'], -31), dr=ear(R['dr'], -26, HighShelfFilter(6000, 3)))
snd = dict(gt=.16, ny=.2, mel=.24, fl=.4, rec=.4, vn=.45, acc=.35, bass=.04, gl=.6, dr=.15); mix = sum(dry.values()) + fx(sum(dry[k] * v for k, v in snd.items()), HighpassFilter(240), hall, LowpassFilter(9000)) * .9
if __name__ == '__main__': stems(dry); finish(s, mix, 'home', glue=1.6)
