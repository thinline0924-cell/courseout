# レース。速いロック寄りのフュージョン
from eng import *
s = Song(172, 48, seed=5)
C = {'Em': (40, [64, 67, 71]), 'C': (36, [64, 67, 72]), 'D': (38, [62, 66, 69]), 'Bm': (35, [62, 66, 71]), 'B7': (35, [63, 66, 69]), 'Bs': (35, [64, 66, 69]), 'Am': (33, [64, 69, 72]), 'G': (43, [62, 67, 71]), 'F': (41, [65, 69, 72])}
names = 'Em Em C C D D Bm B7 Em Em C C Am D Bs B7'.split() + 'C D Em G C D Bs B7'.split() + 'C D Bm Em C D G B7 C D Bm Em C D Am B7'.split() + 'Em Em C D Em Em F B7'.split(); form = [[C[x]] for x in names]
g = lambda t: [[(int(a), int(d), n) for a, d, n in (q.split(',') for q in b.split())] for b in t.split('|')]
A = g('0,3,E5 3,3,G5 6,2,F#5|0,3,E5 3,1,D5 4,4,B4|0,3,C5 3,3,E5 6,2,D5|0,3,C5 3,1,B4 4,4,G4|0,3,A4 3,3,D5 6,2,E5|0,3,F#5 3,1,E5 4,4,D5|0,6,B4 6,2,D5|0,4,D#5 4,4,F#5|0,3,E5 3,3,G5 6,2,A5|0,3,B5 3,1,A5 4,4,G5|0,3,E5 3,3,G5 6,2,F#5|0,3,E5 3,1,D5 4,4,C5|0,3,C5 3,3,E5 6,2,D5|0,3,F#5 3,3,A5 6,2,F#5|0,8,E5|0,4,D#5 4,2,F#5 6,2,A5')
B = g('0,4,G5 4,4,E5|0,4,A5 4,4,F#5|0,6,B5 6,2,A5|0,4,G5 4,4,D5|0,3,E5 3,3,G5 6,2,C6|0,3,A5 3,3,F#5 6,2,A5|0,8,B5|0,2,A5 2,2,F#5 4,4,D#5')
K = g('0,3,E5 3,3,G5 6,2,B5|0,3,A5 3,3,F#5 6,2,D5|0,3,F#5 3,3,A5 6,2,F#5|0,6,G5 6,2,F#5|0,3,E5 3,3,G5 6,2,C6|0,3,D6 3,3,C6 6,2,A5|0,8,B5|0,4,A5 4,4,F#5|0,3,E5 3,3,G5 6,2,B5|0,3,A5 3,3,F#5 6,2,D5|0,3,F#5 3,3,A5 6,2,F#5|0,4,G5 4,2,F#5 6,2,G5|0,3,E5 3,3,G5 6,2,C6|0,3,D6 3,3,C6 6,2,A5|0,3,C6 3,3,B5 6,2,A5|0,4,B5 4,4,D#5')
for n, m, i in (('A', A, 0), ('B', B, 16), ('K', K, 24)): lint(n, m, 2, form[i:])
for t, pr in (('g1', 30), ('g2', 29), ('mu', 28)): s.part(t, pr, loose=.004, soft=5)
s.part('g3', 30, sf=FL, loose=.006); s.part('bass', 34, loose=.003); s.part('str', 48, loose=0); s.part('brass', 61, loose=.003); s.part('dr', 16, 128, loose=.0025, soft=6)
riff = g('0,1,E3 1,1,G3 2,1,A3 3,1,A#3 4,1,A3 5,1,G3 6,2,E3|0,1,E3 1,1,G3 2,1,A3 3,1,B3 4,1,D4 5,1,B3 6,2,A3'); L = Loop(s)
def pluck(k, d=.16, c=3600): n = int(d * 2.2 * SR); h = hz(k) / SR; ph = np.arange(n) * h; x = (saw(ph, h) + saw(ph * 1.006 + .3, h)) * .5; return lp(x, c, 500, .05, 1.4) * adsr(n, .002, .08, .25, .03, d)
for b, [(r, v)] in enumerate(form):
    t, sec = b * 4, 0 if b < 16 else 1 if b < 24 else 2 if b < 40 else 3; k = b % 8; nx = form[(b + 1) % 48][0][0]; end = b in (15, 23, 39, 47); g0 = r + 12 if r < 40 else r; pc = [g0, g0 + 7, g0 + 12]
    # ギター。刻みと、のばし
    if sec == 3 and b % 8 not in (2, 3, 6, 7): [s.line(q, b, riff[b % 2], 2, 104, gate=.9) for q in ('g1', 'g3')]; s.line('bass', b, riff[b % 2], 2, 108, up=-12)
    else:
        for q, d, v2 in [(0, 1.4, 104), (3, .9, 98), (6, 1.8, 102)] if sec == 0 else [(0, 3.9 / 2 * 2 - .1, 106)] if sec == 1 else [(0, 2.8, 106), (3, 2.8, 104), (6, 1.8, 106)]: [s.add(z, t + q / 2, d / 2, pc, v2) for z in ('g1', 'g3')]
        if sec == 0: [s.add('mu', t + q / 2, .2, [g0, g0 + 7], 84 if q % 2 else 96) for q in (1, 2, 4, 5, 7)]
        for q in range(8): s.add('bass', t + q / 2, .46, (nx - (1 if nx > r else -1)) if q == 7 and nx != r and b % 2 else r + (12 if q in (3, 6) and sec == 2 else 0), 108 if q % 2 == 0 else 92)
    # ドラム
    kick = {0: [0, 3, 5], 1: [0, 1, 4, 5], 2: [0, 3, 5, 7], 3: [0, 3, 6]}[sec]; [s.add('dr', t + q / 2, .1, 36, 116 if q == 0 else 104) for q in kick]
    if not end:
        [s.add('dr', t + q, .1, 38, 118) for q in (1, 3)]; [s.add('dr', t + q / 4, .1, 38, 38) for q in ((7, 9) if b % 2 else (7,))]
        for q in range(8): n = 42 if sec == 0 else 46 if sec == 1 and q % 2 == 0 else 42 if sec == 1 else 51 if sec == 2 else 43; s.add('dr', t + q / 2, .1, n, (96 if q % 2 == 0 else 70) - (22 if n == 46 else 0) - (10 if n == 43 else 0))
    else: [s.add('dr', t + i / 4, .1, n, 84 + i * 2.4) for i, n in enumerate([38, 38, 50, 50, 38, 38, 48, 48, 47, 47, 45, 45, 38, 38, 43, 43])]
    if b in (0, 16, 24, 32, 40) or (sec == 2 and k == 4): s.add('dr', t, 1, 49 if b % 16 else 57, 112)
    if sec: s.add('str', t, 3.95, [v[0], v[1] + 12, v[2]], 78 if sec == 2 else 64)
    if sec == 2: [s.add('brass', t + q / 2, .3, [x + (12 if i == 0 else 0) for i, x in enumerate(v)], 100) for q in ((1, 2) if b % 2 else (7,))]
    if sec in (0, 2, 3): ar = [v[0] + 12, v[1] + 12, v[2] + 12, v[1] + 12, v[0] + 24, v[2] + 12, v[1] + 12, v[2]]; [L.put(t + q / 4, pluck(ar[q % 8] + (12 if ar[q % 8] < 72 else 0), .07, 2600 + 2200 * (sec == 2) + 900 * np.sin(b / 8 * 6.283)), .5 + .2 * (q % 4 == 0), .55 if q % 2 else -.55) for q in range(16)]
R = s.record(); mel = melody(A, 2) + melody(B, 2, 16) + melody(K, 2, 24); fill = melody(g('0,2,E5 2,1,G5 3,1,A5 4,2,B5 6,2,A5|0,1,G5 1,1,A5 2,1,G5 3,1,E5 4,4,D5'), 2, 42) + melody(g('0,2,C6 2,1,B5 3,1,A5 4,2,F5 6,2,A5|0,2,B5 2,2,F#5 4,2,D#5 6,2,B4'), 2, 46)
ld = lead(s, mel + fill, ((0, 1, 'saw'), (.05, .8, 'saw'), (-.05, .7, 'saw'), (-12, .3, 'sq')), (2200, 7000), .022, .28, 2.2); up = {'F#': 3}
def har(k): k = p(k) - 3; return k if k % 12 in {4, 6, 7, 9, 11, 0, 2} else k - 1
hm = lead(s, melody([[(a, d, har(k)) for a, d, k in m] for m in K], 2, 24), cut=(1800, 5200), vib=.2, drive=1.6)
cab = lambda: [HighpassFilter(95), PeakFilter(420, -3.5, .8), PeakFilter(2600, 3, .8), LowpassFilter(7200)]; plate = Reverb(.5, .4, 1., 0., 1.)
kd = duck(s, [t for t in range(0, 192, 2)], .25, .16); dry = dict(g1=pan(fx(norm(R['g1'], -22.5), *cab()), -.85), g3=pan(fx(norm(R['g3'], -22.5), *cab()), .85), mu=fx(norm(R['mu'], -28), Distortion(12), *cab()) * .4, bass=fx(norm(R['bass'], -15.5), Distortion(5), Compressor(-20, 5, 4, 70), PeakFilter(75, 3), PeakFilter(900, 3), LowpassFilter(5500)) * .72, str=wide(fx(norm(R['str'], -29), HighpassFilter(300)), 1.4), brass=fx(norm(R['brass'], -26), HighpassFilter(250), PeakFilter(3000, 2)), dr=fx(norm(R['dr'], -13.5), Compressor(-14, 3.5, 10, 80), PeakFilter(62, 4), PeakFilter(400, -3.5, .8), PeakFilter(4500, 2), HighShelfFilter(8000, 3)), arp=norm(L.two(), -30), lead=norm(ld, -20), harm=norm(hm, -26.5))
snd = dict(g1=.05, g3=.05, mu=.05, bass=0, str=.35, brass=.25, dr=.09, arp=.35, lead=.24, harm=.3); mix = sum(dry.values()) * kd * .5 + sum(dry.values()) * .5 + fx(sum(dry[k] * v for k, v in snd.items()), HighpassFilter(300), plate) * .8 + fx((dry['lead'] + dry['harm']) * .28, HighpassFilter(500), LowpassFilter(5000), Delay(60 / 172 * 1.5, .3, 1.)) * .5
if __name__ == '__main__': stems(dry); finish(s, mix, 'race', -15, glue=2.4)
