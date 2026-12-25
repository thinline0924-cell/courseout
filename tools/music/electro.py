# オンライン。電子音だけの曲
from eng import *
from synth import *
s = Song(126, 32, seed=9)
C = {'F#m': (30, [57, 61, 64, 68]), 'D': (38, [57, 61, 64, 66]), 'A': (33, [57, 59, 61, 64]), 'E': (28, [56, 59, 64, 66]), 'Bm': (35, [57, 59, 62, 66]), 'C#m': (37, [56, 59, 61, 64])}
P = 'F#m D A E F#m D Bm C#m'.split(); names = P * 2 + 'D E C#m F#m D E F#m C#m'.split() + P; form = [[C[x]] for x in names]
g = lambda t: [[(int(a), int(d), n) for a, d, n in (q.split(',') for q in b.split())] if b else [] for b in t.split('|')]
M = g('0,3,C#5 3,3,E5 6,4,F#5 12,2,E5 14,2,C#5|0,3,A4 3,3,C#5 6,6,E5 14,2,D5|0,3,C#5 3,3,B4 6,4,A4 12,4,E5|0,8,B4 10,2,G#4 12,4,B4|0,3,C#5 3,3,E5 6,4,F#5 12,2,G#5 14,2,A5|0,3,F#5 3,3,E5 6,6,C#5 14,2,D5|0,6,D5 6,2,C#5 8,4,B4 12,4,F#5|0,8,E5 10,2,G#4 12,4,B4')
M2 = g('0,3,F#5 3,3,A5 6,4,C#6 12,2,B5 14,2,A5|0,3,F#5 3,3,E5 6,6,A5 14,2,B5|0,3,C#6 3,3,B5 6,4,A5 12,4,E5|0,8,B5 8,4,G#5 12,4,E5|0,3,F#5 3,3,A5 6,4,C#6 12,2,E6 14,2,C#6|0,3,A5 3,3,F#5 6,6,E5 14,2,F#5|0,6,D6 6,2,C#6 8,4,B5 12,4,A5|0,8,G#5 8,4,E5 12,4,G#5')
lint('M', M, 4, form); lint('M2', M2, 4, form)
K, B_, S_, A_, D_, H_ = (Loop(s) for _ in range(6)); beat = 60 / 126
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
