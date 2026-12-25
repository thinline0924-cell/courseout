# 勝ったとき、負けたときの短い曲
from eng import *
def cut(s, mix, name, sec, lufs):
    x = mix[:, :int(sec * SR)]; f = int(.7 * SR); x[:, -f:] *= np.linspace(1, 0, f) ** 2; x = fx(x, HighpassFilter(30), Compressor(-18, 2, 20, 150), HighShelfFilter(8000, 1.5)); x = limit(x * 10 ** ((lufs - pyloudnorm.Meter(SR).integrated_loudness(x.T.astype(float))) / 20)); look(name, x); save(np.concatenate([np.zeros((2, int(.05 * SR))), x], 1), name)
def win():
    s = Song(126, 5, seed=3)
    for n, a, b in (('br', 61, 0), ('tp', 56, 0), ('ep', 4, 0), ('bass', 33, 0), ('st', 48, 0), ('gl', 9, 0), ('dr', 0, 128)): s.part(n, a, b, loose=.003)
    H = [(0, 1.3, 32, [60, 63, 67, 72]), (.75, .4, 32, [60, 63, 67, 72]), (1.5, 1.3, 34, [62, 65, 70, 74]), (2.25, .4, 34, [62, 65, 70, 74]), (2.75, .3, 34, [62, 65, 70, 77]), (3, .3, 34, [62, 65, 70, 77]), (3.25, .3, 34, [62, 65, 70, 77]), (4, 6, 39, [58, 62, 67, 70, 77])]
    for t, d, r, v in H: s.add('br', t, d * .8, v, 104); s.add('ep', t, d, v[:4], 84); s.add('bass', t, d * .9, r, 104); s.add('st', t, d, [x + 12 for x in v[1:4]], 70); s.add('dr', t, .2, 36, 112); s.add('dr', t, .6, 49 if t in (0, 4) else 38, 104)
    for a, d, k in [(0, .75, 79), (.75, .5, 82), (1.5, .75, 84), (2.25, .5, 82), (2.75, .25, 84), (3, .25, 86), (3.25, .5, 87), (4, 3, 91)]: s.add('tp', a, d * .9, k - 12, 104)
    for i, n in enumerate([75, 79, 82, 86, 87, 91, 94, 98]): s.add('gl', 4 + i / 8, 2, n, 76)
    for i in range(6): s.add('dr', 3.25 + i / 8, .1, [38, 50, 48, 47, 45, 43][i], 80 + i * 5)
    R = s.record(); d = dict(br=norm(R['br'], -19), tp=norm(R['tp'], -20), ep=norm(R['ep'], -24), bass=norm(R['bass'], -18), st=norm(R['st'], -26), gl=norm(R['gl'], -27), dr=norm(R['dr'], -17)); cut(s, sum(d.values()) + fx(d['br'] * .3 + d['tp'] * .4 + d['gl'] * .5 + d['st'] * .3 + d['dr'] * .1, HighpassFilter(300), Reverb(.6, .4, 1., 0., 1.)), 'win', 5.2, -15)
def lose():
    s = Song(84, 4, seed=4)
    for n, a, b in (('ep', 4, 0), ('bass', 32, 0), ('gt', 26, 0), ('dr', 40, 128)): s.part(n, a, b, loose=.008)
    for t, d, r, v in [(0, 1.8, 41, [56, 60, 63, 67]), (2, 1.8, 46, [56, 60, 62, 67]), (4, 4, 39, [55, 58, 62, 65])]: [s.add('ep', t + i * .03, d, n, 72 - i * 3) for i, n in enumerate(v)]; s.add('bass', t, d, r, 80); s.add('dr', t, .5, 36, 56)
    for a, d, k in [(0, .5, 72), (.5, .5, 75), (1, 1, 74), (2, .5, 72), (2.5, .5, 67), (3, 1, 68), (4, 3, 67)]: s.add('gt', a, d, k, 80)
    s.add('dr', 3.5, .2, 38, 44); s.add('dr', 4, 1, 51, 52); R = s.record(); d = dict(ep=fx(norm(R['ep'], -20), Chorus(.8, .2, 7, 0, .4)), bass=norm(R['bass'], -20), gt=norm(R['gt'], -20), dr=norm(R['dr'], -28)); cut(s, sum(d.values()) + fx(d['ep'] * .3 + d['gt'] * .4, HighpassFilter(300), Reverb(.6, .4, 1., 0., 1.)), 'lose', 5.4, -18)
if __name__ == '__main__': win(); lose()
