# レース中。4つ打ちに、ひずんだギターと吹き鳴らすシンセを重ねる
from synth import *
s = Song(158, 48, seed=17); beat = 60 / 158
C = {'Dm': (38, [62, 65, 69]), 'Bb': (34, [62, 65, 70]), 'C': (36, [60, 64, 67]), 'F': (41, [60, 65, 69]), 'Gm': (43, [62, 67, 70]), 'Am': (33, [60, 64, 69]), 'A7': (33, [61, 64, 67])}
rf = 'Bb C Dm Dm Bb C F A7'.split(); names = rf + 'Dm Dm Bb C Dm Gm A7 A7'.split() + 'Gm Am Bb C Gm Am Bb A7'.split() + 'Bb C Am Dm Bb C F A7 Bb C Am Dm Gm Bb A7 Dm'.split() + rf; form = [[C[x]] for x in names]
g = lambda t: [[(int(a), int(d), n) for a, d, n in (q.split(',') for q in b.split())] for b in t.split('|')]
RF = g('0,3,F5 3,3,D5 6,2,F5 8,3,G5 11,3,F5 14,2,D5|0,3,E5 3,3,C5 6,2,E5 8,3,G5 11,3,E5 14,2,G5|0,3,A5 3,3,F5 6,2,A5 8,3,D6 11,3,C6 14,2,A5|0,6,A5 6,2,G5 8,4,F5 12,4,E5|0,3,F5 3,3,D5 6,2,F5 8,3,G5 11,3,F5 14,2,D5|0,3,E5 3,3,G5 6,2,C6 8,6,G5 14,2,A5|0,3,A5 3,3,C6 6,2,A5 8,4,F5 12,4,G5|0,6,E5 6,2,G5 8,4,A5 12,4,C#5')
V = g('0,3,D5 3,3,F5 6,2,E5|0,3,D5 3,1,C5 4,4,A4|0,3,Bb4 3,3,D5 6,2,F5|0,3,E5 3,1,D5 4,4,C5|0,3,D5 3,3,F5 6,2,A5|0,3,G5 3,1,F5 4,4,D5|0,6,E5 6,2,F5|0,4,G5 4,4,E5'); B = g('0,4,D5 4,4,G5|0,4,E5 4,4,A5|0,4,F5 4,4,Bb5|0,4,G5 4,4,C6|0,3,Bb5 3,3,A5 6,2,G5|0,3,C6 3,3,A5 6,2,E5|0,4,D5 4,4,F5|0,6,E5 6,2,A5')
K = g('0,3,D6 3,3,C6 6,2,Bb5|0,3,C6 3,3,G5 6,2,E5|0,3,E5 3,3,A5 6,2,C6|0,6,A5 6,2,F5|0,3,D5 3,3,F5 6,2,Bb5|0,3,C6 3,3,Bb5 6,2,G5|0,6,A5 6,2,C6|0,4,C#6 4,4,E6|0,3,F6 3,3,D6 6,2,Bb5|0,3,E6 3,3,C6 6,2,G5|0,3,C6 3,3,A5 6,2,E5|0,6,A5 6,2,D6|0,3,D6 3,3,Bb5 6,2,G5|0,3,F5 3,3,Bb5 6,2,D6|0,4,C#6 4,2,A5 6,2,E5|0,8,D6')
for n, m, u, i in (('RF', RF, 4, 0), ('V', V, 2, 8), ('B', B, 2, 16), ('K', K, 2, 24)): lint(n, m, u, form[i:])
s.part('g1', 30, loose=.004, soft=5); s.part('g3', 30, sf=FL, loose=.006, soft=5); s.part('mu', 28, loose=.003); s.part('str', 48, loose=0); s.part('br', 62, loose=.002); s.part('dr', 16, 128, loose=.002, soft=5)
Kk, Bs, Sw, Ar, Hh = (Loop(s) for _ in range(5)); k0, c0, h0, h1 = kick(), clap(), noise(.05, 8000, 15000, .012), noise(.22, 6500, 15000, .06); kicks = []
for b, [(r, v)] in enumerate(form):
    t = b * 4; sec = 0 if b < 8 or b >= 40 else 1 if b < 16 else 2 if b < 24 else 3; end = b % 8 == 7; r0 = r if r >= 38 else r + 12; pc = [r0, r0 + 7, r0 + 12]
    for q in range(4):
        if not (end and q == 3): Kk.put(t + q, k0, 1); kicks.append(t + q)
        Hh.put(t + q + .5, h1, .42); [Hh.put(t + q + i / 4, h0, [.3, .16, 0, .18][i], .3 if i % 2 else -.2) for i in (0, 1, 3)]
    [s.add('dr', t + q, .1, 38, 116) for q in (1, 3)]; [Hh.put(t + q, c0, .3) for q in (1, 3)]
    if b % 8 == 0: s.add('dr', t, 1, 49, 112)
    if sec == 3 and b % 2 == 0: s.add('dr', t, 1, 57, 84)
    if end: [s.add('dr', t + 2 + i / 4, .1, n, 90 + i * 4) for i, n in enumerate([38, 38, 48, 48, 45, 45, 43, 43])]
    # 裏で跳ねる、オクターブのベース
    for q in range(8): Bs.put(t + q / 2, bass(r0 if q % 2 == 0 else r0 + 12, .36 * beat, .35 + .4 * (sec in (0, 3))), .75 if q % 2 == 0 else .9)
    for q, d, u in ([(0, 3, 104), (3, 3, 102), (6, 2, 104)] if sec in (0, 3) else [(0, 7.6, 104)] if sec == 2 else [(0, 1.4, 104), (6, 1.8, 100)]): [s.add(z, t + q / 2, d / 2 * .95, pc, u) for z in ('g1', 'g3')]
    if sec == 1: [s.add('mu', t + q / 4, .13, r0 + 12, 96 if q % 4 == 0 else 78) for q in range(16) if q % 4 != 1]
    if sec in (2, 3): s.add('str', t, 3.95, [v[0] + 12, v[1] + 12, v[2]], 78)
    if sec == 3: [Sw.put(t + q / 4, sum(ssaw(n, d / 4 * beat, r=.03) for n in v + [v[0] + 12]), .3) for q, d in ((2, 1.6), (6, 1.6), (10, 1.6), (14, 1.6))]
    if sec == 2: Sw.put(t, sum(lp(ssaw(n, 3.9 * beat, .1, 5, .05), 700 + 400 * (b % 8), 1100 + 600 * (b % 8)) for n in v), .3)
    if sec: a = [v[0], v[1], v[2], v[0] + 12]; [Ar.put(t + q / 4, blip(a[(q * 3) % 4] + 12, .07, 2400 + 1800 * (sec == 3)), .34, .55 if q % 2 else -.55) for q in range(16)]
[s.line('br', o + i, m, 4, 104, up=-12, gate=.86) for o in (0, 40) for i, m in enumerate(RF)]
u = rg.normal(0, 1, (2, int(8 * beat * SR))); u = lp(u, 400, 13000, 2.4, 3) * np.linspace(0, 1, u.shape[1]) ** 2; Hh.put(88, u, .16); [Hh.put(x, noise(1.6, 3000, 14000, .45), .4) for x in (0, 96, 160)]
R = s.record(); ld = lead(s, melody(RF, 4) + melody(V + B + K, 2, 8) + melody(RF, 4, 40), ((0, 1, 'saw'), (.07, .9, 'saw'), (-.07, .9, 'saw'), (-12, .4, 'sq')), (2400, 7600), .02, .25, 1.8); sc = {0, 2, 4, 5, 7, 9, 10}
def har(k): k = p(k) - 3; return k if k % 12 in sc or k % 12 == 1 else k - 1
hm = lead(s, melody([[(a, d, har(k)) for a, d, k in m] for m in K], 2, 24), cut=(1800, 5200), vib=.2, drive=1.5); cab = lambda: [HighpassFilter(110), PeakFilter(420, -3.5, .8), PeakFilter(2700, 3, .8), LowpassFilter(7400)]; dk = duck(s, kicks, .55, .2); sf = duck(s, kicks, .22, .16); plate = Reverb(.5, .4, 1., 0., 1.)
dry = dict(kick=norm(Kk.two(), -14.5), bass=norm(Bs.two(), -17) * dk, g1=pan(fx(norm(R['g1'], -23), *cab()), -.85) * sf, g3=pan(fx(norm(R['g3'], -23), *cab()), .85) * sf, mu=fx(norm(R['mu'], -28), Distortion(10), *cab()) * .4, saw=norm(Sw.two(), -23.5) * dk, arp=norm(Ar.two(), -27) * sf, hat=norm(Hh.two(), -23.5), dr=fx(norm(R['dr'], -18), PeakFilter(200, 2), HighShelfFilter(6000, 3)), str=wide(fx(norm(R['str'], -28), HighpassFilter(320)), 1.4), br=wide(fx(norm(R['br'], -21.5), HighpassFilter(180), PeakFilter(2600, 3)), 1.2), lead=norm(ld, -20), harm=norm(hm, -26))
mix = sum(dry.values()) + fx(dry['lead'] * .22 + dry['harm'] * .3 + dry['br'] * .25 + dry['str'] * .3 + dry['dr'] * .2 + dry['saw'] * .2 + dry['arp'] * .25, HighpassFilter(320), plate) * .8 + fx(dry['lead'] * .26, HighpassFilter(500), LowpassFilter(5500), Delay(beat * .75, .32, 1.)) * .55
if __name__ == '__main__': stems(dry); finish(s, mix, 'run', -13.5, glue=2.4, air=2.5)
