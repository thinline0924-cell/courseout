# メインテーマ。16分のフュージョン
from eng import *
s = Song(108, 32, seed=7, swing=.10)
C = {'Ab': (44, [60, 63, 67, 70]), 'G7': (43, [59, 65, 70, 75]), 'Cm': (48, [58, 62, 63, 67]), 'Bbm': (46, [56, 60, 61, 65]), 'Eb7': (39, [55, 60, 61, 65]), 'Fm': (41, [56, 60, 63, 67]), 'Bbs': (46, [56, 60, 63, 67]), 'Bb7': (46, [56, 60, 62, 67]), 'Eb': (39, [55, 58, 62, 65]), 'C7': (36, [58, 64, 68, 75])}
A = [['Ab'], ['G7'], ['Cm'], ['Bbm', 'Eb7'], ['Ab'], ['G7'], ['Cm'], ['Fm', 'Bb7']]; B = [['Fm'], ['Bb7'], ['Eb'], ['Eb', 'C7'], ['Fm'], ['G7'], ['Cm'], ['Bbm', 'Eb7']]
form = [[C[x] for x in b] for b in A + A + B + A]
A1 = [[(0, 3, 72), (3, 3, 75), (6, 6, 79), (12, 2, 77), (14, 2, 75)], [(0, 3, 77), (3, 3, 75), (6, 6, 71), (14, 2, 74)], [(0, 6, 75), (6, 2, 74), (8, 2, 72), (10, 6, 67)], [(2, 2, 68), (4, 2, 72), (6, 2, 73), (8, 3, 72), (11, 3, 70), (14, 2, 72)], [(0, 3, 72), (3, 3, 75), (6, 6, 79), (12, 2, 80), (14, 2, 79)], [(0, 3, 77), (3, 3, 75), (6, 4, 77), (10, 6, 80)], [(0, 8, 79), (8, 2, 77), (10, 2, 75), (12, 3, 74)], [(0, 3, 72), (3, 3, 75), (6, 4, 77), (10, 5, 79)]]
A2 = A1[:3] + [[(2, 2, 77), (4, 2, 80), (6, 4, 82), (10, 2, 80), (12, 4, 79)], [(0, 3, 84), (3, 3, 82), (6, 6, 79), (12, 2, 75), (14, 2, 77)], [(0, 3, 80), (3, 3, 77), (6, 2, 77), (8, 3, 75), (11, 5, 71)], [(0, 10, 72), (12, 2, 74), (14, 2, 75)], [(0, 6, 79), (6, 2, 77), (8, 7, 74)]]
B1 = [[(0, 12, 84), (12, 2, 82), (14, 2, 80)], [(0, 6, 79), (6, 6, 80), (12, 4, 77)], [(0, 10, 79), (10, 2, 77), (12, 2, 74), (14, 2, 77)], [(0, 6, 70), (6, 2, 74), (8, 7, 75)], [(0, 3, 80), (3, 3, 79), (6, 6, 75), (12, 4, 72)], [(0, 3, 71), (3, 3, 75), (6, 4, 77), (10, 6, 80)], [(0, 8, 79), (8, 2, 75), (10, 2, 79), (12, 4, 82)], [(0, 6, 80), (6, 2, 77), (8, 4, 79), (12, 4, 82)]]
S1 = [[(2, 1, 79), (3, 1, 82), (4, 2, 84), (6, 1, 82), (7, 1, 79), (8, 2, 75), (10, 2, 77), (12, 3, 79)], [(0, 2, 77), (2, 1, 75), (3, 1, 77), (4, 2, 80), (6, 2, 77), (8, 2, 75), (10, 1, 73), (11, 1, 71), (12, 3, 65)], [(0, 1, 67), (1, 1, 70), (2, 1, 72), (3, 1, 74), (4, 2, 75), (6, 2, 79), (8, 1, 77), (9, 1, 75), (10, 2, 74), (12, 3, 70)], [(2, 2, 77), (4, 1, 73), (5, 1, 72), (6, 2, 68), (8, 2, 72), (10, 2, 67), (12, 2, 77), (14, 2, 73)], [(0, 4, 72), (4, 1, 75), (5, 1, 79), (6, 2, 82), (8, 4, 86), (12, 2, 84), (14, 2, 82)], [(0, 3, 80), (3, 3, 77), (6, 2, 75), (8, 1, 73), (9, 1, 75), (10, 2, 77), (12, 3, 83)], [(0, 6, 84), (6, 2, 82), (8, 2, 79), (10, 1, 77), (11, 1, 78), (12, 4, 79)], []]
for n, m, c in (('A1', A1, form[:8]), ('A2', A2, form[8:16]), ('B', B1, form[16:24]), ('S', S1[:7], form[24:])): lint(n, m, 4, c)
s.part('ep', 4, sf=FL, loose=.007); s.part('solo', 4, loose=.006); s.part('gtr', 27, loose=.004); s.part('mute', 28, loose=.004); s.part('bass', 33, loose=.004, late=.004); s.part('brass', 61, loose=.004); s.part('str', 48, loose=.0); s.part('dr', 0, 128, loose=.003, soft=8); s.part('perc', 0, 128, loose=.004, soft=10)
for b, ch in enumerate(form):
    sec, k = b // 8, b % 8; two = len(ch) == 2; t = b * 4; nx = form[(b + 1) % 32][0]; at = lambda q: ch[1] if two and q >= 8 else ch[0]; last = b == 31
    # エレピ
    for q, d, v in ([(0, 5, 78), (6, 1.5, 62), (10, 4, 74), (15, 1, 58)] if k % 2 == 0 else [(0, 3, 76), (3, 2.5, 66), (8, 3, 72), (11, 1.2, 60), (14, 2, 70)]) if not last else [(0, 3, 88), (3, 3, 86), (8, 2, 92), (11, 2, 92), (14, 2, 96)]: s.add('ep', t + q / 4, d / 4, (nx if q >= 14 and not last else at(q))[1], v - (6 if sec == 3 else 0))
    # ギターのカッティング
    if sec != 3 or k > 3:
        for q, d, v in [(2, .7, 58), (4, 1.4, 78), (7, .7, 62), (10, 1.2, 74), (12, .6, 56), (13, .6, 66)]: s.add('gtr', t + q / 4, d / 4, [x + 12 if x < 62 else x for x in at(q)[1][-3:]], v)
    for q in range(16):
        if q % 4 != 0 and (q * 5 + b) % 7 < 4: r = at(q)[0] + 24; s.add('mute', t + q / 4, .14, r if q % 3 else r + 7, 52 + (q % 4 == 2) * 12)
    # ベース
    r = ch[0][0]; r = r - 12 if r > 45 else r; hop = nx[0] - (12 if nx[0] > 45 else 0)
    if last: L = [(0, 41, 2.6, 100), (3, 41, 2.6, 96), (6, 53, 1, 80), (8, 46, 2, 104), (11, 46, 2, 104), (14, 46, 1.6, 108)]
    elif two: r2 = ch[1][0] - (12 if ch[1][0] > 45 else 0); L = [(0, r, 2.6, 100), (3, r + 12, .8, 84), (5, r + 12, .6, 64), (6, r + 7, 1.6, 88), (8, r2, 2.6, 98), (11, r2 + 12, .8, 84), (13, r2 + 7, .8, 74), (14, hop + (1 if (b % 2) else -1), 1.6, 88)]
    elif k % 2 == 0: L = [(0, r, 3, 102), (3, r, .7, 70), (6, r + 12, 1, 92), (7, r + 10, .7, 74), (10, r + 7, 1.6, 90), (12, r + 12, .7, 78), (13, r + 7, .7, 66), (14, r, .9, 86), (15, hop - 1, .8, 80)]
    else: L = [(0, r, 2, 100), (2, r + 12, .6, 82), (3, r, .7, 70), (6, r + 12, 1.4, 92), (8, r, 1.4, 90), (10, r + 10, .8, 78), (11, r + 12, .8, 84), (14, hop + (2 if hop < r else -2), .9, 82), (15, hop + (1 if hop < r else -1), .9, 84)]
    for q, n, d, v in L: s.add('bass', t + q / 4, d / 4, n, v)
    # ドラム
    light = sec == 3 and k < 4
    for q, v in ([(0, 108), (7, 84), (10, 100)] if k % 2 == 0 else [(0, 108), (3, 78), (10, 98), (15, 72)]) if not last else [(0, 112), (3, 108), (8, 112), (11, 112), (14, 114)]: s.add('dr', t + q / 4, .2, 36, v)
    for q, v in [(4, 106), (12, 108)] if not last else [(4, 100), (6, 74), (7, 84)]: s.add('dr', t + q / 4, .2, 37 if light else 38, v - (14 if light else 0))
    if not light and not last:
        for q, v in [(7, 34), (9, 40), (15, 36)]: s.add('dr', t + q / 4, .1, 38, v)
    for q in range(16):
        if sec == 2:
            if q % 2 == 0 or q % 8 == 7: s.add('dr', t + q / 4, .2, 51 if q % 8 != 6 else 53, [92, 66, 80, 70][q // 2 % 4])
        elif not last: op = q == 14 and k % 2; s.add('dr', t + q / 4, .24 if op else .1, 46 if op else 42, 74 if op else [86, 46, 68, 52][q % 4] - (12 if light else 0))
    if k == 0: s.add('dr', t, 1, 49 if sec != 2 else 57, 96)
    if k == 7 and not last:
        for i, n in enumerate([38, 38, 48, 47, 45, 43]): s.add('dr', t + 2.5 + i / 4, .2, n, 78 + i * 5)
    for q in range(0, 16, 2): s.add('perc', t + q / 4, .1, 70, 60 if q % 4 else 44)
    for q, n, v in [(3, 63, 60), (6, 64, 66), (7, 64, 54), (11, 62, 58), (14, 63, 62)]:
        if sec: s.add('perc', t + q / 4, .1, n, v)
    # ブラスとストリングス
    if sec == 1 and k in (1, 3, 5, 7): [s.add('brass', t + q / 4, d / 4, [x + (12 if i < 2 else 0) for i, x in enumerate(at(q)[1])], v) for q, d, v in [(10, 1, 92), (13, 2.4, 100)]]
    if sec == 2: [s.add('brass', t + q / 4, d / 4, [x + (12 if i < 1 else 0) for i, x in enumerate(at(q)[1])], v) for q, d, v in ([(2, .8, 92), (3, 2, 98)] if k % 2 else [(13, .8, 90), (14, 1.6, 96)])]
    if last: [s.add('brass', t + q / 4, .4, [x + 12 for x in (ch[0] if q < 8 else ch[1])[1]], 108) for q in (0, 3, 8, 11, 14)]
    if sec in (1, 2) or (sec == 3 and k > 3): [s.add('str', t + i * 2, 1.98 if two else 3.98, [c[1][0], c[1][1] + 12, c[1][-1] + 0], 62) for i, c in enumerate(ch)]
s.line('solo', 24, []); [s.line('solo', 24 + i, m, vel=96) for i, m in enumerate(S1)]
R = s.record(); ld = lead(s, melody(A1 + A2 + B1, 4)); hm = lead(s, melody([[(a, d, k - (3 if k % 12 in (0, 3, 8, 10) else 4 if k % 12 in (7, 2) else 5)) for a, d, k in m if d >= 3] for m in A2[4:] + B1], 4, 12), vib=.16)
room = Reverb(.45, .5, 1., 0., 1.); plate = Reverb(.62, .45, 1., 0., 1.)
dry = dict(ep=pan(fx(norm(R['ep'], -20.5), HighpassFilter(140), PeakFilter(2200, 2, .8), Chorus(.8, .22, 7, 0, .4)), -.2), solo=pan(fx(norm(R['solo'], -22), HighpassFilter(160), PeakFilter(2600, 4, .8), Distortion(4), Chorus(1.1, .2, 6, 0, .35)), .15), gtr=pan(fx(norm(R['gtr'], -26), HighpassFilter(260), PeakFilter(3200, 3, .8), Phaser(.35, .4, 1200, .1, .3)), .6), mute=pan(fx(norm(R['mute'], -30), HighpassFilter(220), PeakFilter(1800, 3)), -.65), bass=fx(norm(R['bass'], -16), Compressor(-20, 4, 6, 90), PeakFilter(850, 4, .9), PeakFilter(85, 3), Gain(1)), brass=wide(fx(norm(R['brass'], -24.5), HighpassFilter(200), PeakFilter(3000, 2)), 1.2), str=wide(fx(norm(R['str'], -31), HighpassFilter(260), LowpassFilter(7500)), 1.4), dr=fx(norm(R['dr'], -14.5), Compressor(-16, 3, 12, 110), PeakFilter(65, 4), PeakFilter(380, -3, .8), HighShelfFilter(7000, 3), Gain(1)), perc=wide(fx(norm(R['perc'], -31), HighpassFilter(300)), 1.3), lead=norm(ld, -21.5), harm=pan(norm(hm, -28), -.35))
snd = dict(ep=.12, solo=.22, gtr=.12, mute=.08, brass=.28, str=.4, dr=.09, perc=.12, lead=.26, harm=.4); mix = sum(dry.values()) + fx(sum(dry[k] * v for k, v in snd.items()), HighpassFilter(280), plate) * .9 + fx(dry['lead'] * .3 + dry['solo'] * .25, HighpassFilter(400), LowpassFilter(5000), Delay(60 / 108 * .75, .32, 1.)) * .5
if __name__ == '__main__': stems(dry); finish(s, mix, 'main')
