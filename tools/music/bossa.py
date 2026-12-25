# 模型店。昼下がりのボサノバ
from eng import *
s = Song(138, 32, seed=31)
C = {'F': (41, [57, 60, 64, 67]), 'Gm': (43, [58, 62, 65, 69]), 'C7': (36, [58, 62, 64, 69]), 'Am': (45, [55, 60, 64, 67]), 'D7': (38, [54, 60, 63, 69]), 'Bb': (46, [57, 60, 62, 65]), 'Bbm': (46, [55, 58, 61, 65]), 'G7': (43, [53, 57, 59, 64])}
A = [['F'], ['F'], ['Gm'], ['C7'], ['Am'], ['D7'], ['Gm'], ['C7']]; A2 = A[:6] + [['Gm', 'C7'], ['F']]; B = [['Bb'], ['Bbm'], ['Am'], ['D7'], ['G7'], ['G7'], ['Gm'], ['C7']]; form = [[C[x] for x in b] for b in A + A2 + B + A2]
g = lambda t: [[(int(a), int(d), n) for a, d, n in (q.split(',') for q in b.split())] for b in t.split('|')]
m1 = g('0,3,A5 3,1,G5 4,2,E5 6,2,C5|0,5,D5 6,2,E5|0,3,F5 3,1,D5 4,2,Bb4 6,2,A4|0,5,A4 6,2,Bb4|0,3,C5 3,3,E5 6,2,G5|0,3,F#5 3,1,Eb5 4,4,C5|0,3,D5 3,3,F5 6,2,A5|0,4,G5 4,2,E5 6,2,D5'); m2 = m1[:6] + g('0,2,D5 2,2,F5 4,2,E5 6,2,D5|0,6,C5')
mb = g('0,3,D5 3,3,F5 6,2,A5|0,6,G5 6,2,F5|0,3,E5 3,3,G5 6,2,C6|0,4,A5 4,4,F#5|0,3,E5 3,1,F5 4,2,E5 6,2,D5|0,5,B4 6,2,D5|0,3,F5 3,3,D5 6,2,Bb4|0,4,A4 4,2,Bb4 6,2,E5')
lint('m1', m1, 2, form); lint('m2', m2, 2, form[8:]); lint('mb', mb, 2, form[16:])
s.part('ny', 24, loose=.007); s.part('vib', 11, loose=.009); s.part('fl', 73, loose=.01); s.part('pf', 0, loose=.009); s.part('bass', 32, loose=.006); s.part('dr', 40, 128, loose=.005); s.part('perc', 0, 128, loose=.005)
for b, ch in enumerate(form):
    t, sec = b * 4, b // 8; nx = form[(b + 1) % 32][0]; two = len(ch) == 2; at = lambda q: ch[1] if two and q >= 4 else ch[0]
    for q, d, v in ([(0, 1.6, 74), (2, .7, 58), (3, 1.7, 72), (5, .8, 60), (6, 1.4, 70)] if b % 2 == 0 else [(1, 1.6, 70), (3, .8, 60), (4, 1.6, 72), (7, 1.4, 74)]): c = (nx if q == 7 else at(q))[1]; [s.add('ny', t + q / 2 + j * .014, d / 2, n, v - j * 2) for j, n in enumerate(c)]
    for h in (0, 1): r = (ch[h] if two else ch[0])[0]; f = r if h == 0 or two else r - 5 if r > 40 else r + 7; s.add('bass', t + h * 2, 1.35, f, 90); s.add('bass', t + h * 2 + 1.5, .42, f if h == 0 else nx[0] + (1 if nx[0] < f else -1), 72)
    for q in range(8): s.add('perc', t + q / 2, .1, 70, [62, 38, 50, 42][q % 4]); s.add('dr', t + q / 2, .1, 42, [50, 34][q % 2])
    for q in ((0, 3, 6) if b % 2 == 0 else (2, 5)): s.add('dr', t + q / 2, .1, 37, 66)
    for q in (0, 3, 4, 7): s.add('dr', t + q / 2, .1, 36, 58 if q % 4 == 0 else 44)
    if b % 8 == 7: [s.add('perc', t + 2.5 + i / 4, .2, n, 48 + i * 4) for i, n in enumerate((76, 76, 77, 76, 77, 77))]
    gap = {3: [(3, 72), (4, 74), (5, 76)], 1: [(5, 76)]}.get(b % 8); top = at(0)[1]
    if sec in (1, 3) and b % 4 == 1: [s.add('pf', t + q / 2, .4, [n + 12 for n in top[1:]], 58) for q in (3, 6)]
    if b % 8 == 7 and sec != 0: [s.add('pf', t + 2 + i / 4, .5, n, 60 + i * 2) for i, n in enumerate([top[1] + 12, top[2] + 12, top[3] + 12, top[1] + 24, top[2] + 24, top[3] + 24])]
[s.line('vib', i, m, 2, 88, gate=1.15) for i, m in enumerate(m1 + m2)]; [s.line('fl', 16 + i, m, 2, 84) for i, m in enumerate(mb + m2)]; [s.line('vib', 24 + i, [(a, d, p(k) - 12) for a, d, k in m], 2, 66) for i, m in enumerate(m2)]; [s.add('vib', (16 + i) * 4, 3.6, [n + 12 for n in form[16 + i][0][1][1:3]], 56) for i in range(8)]
R = s.record(); room = Reverb(.4, .5, 1., 0., 1.); E = lambda k, db, *f: fx(norm(R[k], db), *f)
dry = dict(ny=pan(E('ny', -20.5, HighpassFilter(110), PeakFilter(250, -2), HighShelfFilter(7000, 3)), -.4), vib=pan(E('vib', -20.5, HighpassFilter(160), Chorus(4.8, .08, 6, 0, .3)), .3), fl=E('fl', -20.5, HighpassFilter(220), HighShelfFilter(6000, -2)), pf=pan(E('pf', -25, HighpassFilter(200)), .55), bass=E('bass', -16.5, Compressor(-22, 3, 10, 120), PeakFilter(90, 2), PeakFilter(700, 2)), dr=E('dr', -22, HighShelfFilter(6000, 3)), perc=pan(E('perc', -29), .5))
snd = dict(ny=.15, vib=.25, fl=.32, pf=.25, bass=.04, dr=.15, perc=.2); mix = sum(dry.values()) + fx(sum(dry[k] * v for k, v in snd.items()), HighpassFilter(260), room, LowpassFilter(9500)) * .9
if __name__ == '__main__': stems(dry); finish(s, mix, 'shop', glue=1.7)
