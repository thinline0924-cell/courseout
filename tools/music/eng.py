# 曲を音にする道具。楽譜 → パートごとの録音 → 音作り → まとめ → 継ぎ目のない輪
import os, subprocess, tempfile, wave
from concurrent.futures import ThreadPoolExecutor
import numpy as np, mido, pyloudnorm
from scipy.signal import butter, sosfilt, resample_poly
from pedalboard import Pedalboard, Reverb, Compressor, HighpassFilter, LowpassFilter, PeakFilter, HighShelfFilter, LowShelfFilter, Chorus, Delay, Limiter, Distortion, Gain, Phaser
SR = 44100
MS = '/usr/share/sounds/sf3/MuseScore_General_Full.sf3'; FL = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
N = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])} | {'Db': 1, 'Eb': 3, 'Gb': 6, 'Ab': 8, 'Bb': 10}
def p(s): return s if isinstance(s, (int, np.integer)) else N[s[:-1]] + 12 * (int(s[-1]) + 1)

class Song:
    def __init__(s, bpm, bars, beats=4, seed=1, swing=0.): s.bpm, s.bars, s.beats, s.swing = bpm, bars, beats, swing; s.T = {}; s.R = np.random.default_rng(seed); s.len = bars * beats * 60 / bpm; s.n = round(s.len * SR)
    def part(s, name, prog=0, bank=0, sf=MS, late=0., loose=.006, soft=6): s.T[name] = dict(prog=prog, bank=bank, sf=sf, late=late, loose=loose, soft=soft, notes=[], cc=[]); return name
    # at, dur は拍。人の手のゆらぎは、2周とも同じにする
    def add(s, t, at, dur, pitch, vel=84, bend=None, exact=False):
        T = s.T[t]; q = at % 1
        if s.swing and abs(q * 4 - round(q * 4)) < .01 and round(q * 4) % 2: at += s.swing * .25
        dt = 0 if exact else s.R.normal(0, T['loose']); v = int(np.clip(vel + s.R.normal(0, T['soft'] * .5), 8, 127))
        for i, k in enumerate(pitch if isinstance(pitch, (list, tuple)) else [pitch]): T['notes'].append((at * 60 / s.bpm + T['late'] + dt + i * T.get('strum', 0), dur * 60 / s.bpm, p(k), v, bend))
    # 旋律 [(刻み, 長さ, 高さ)...] を小節 bar から置く。unit は1拍を何個に割るか
    def line(s, t, bar, notes, unit=4, vel=92, up=0, gate=.94, acc=True):
        for a, d, k in notes: s.add(t, bar * s.beats + a / unit, d / unit * gate, p(k) + up, vel + (5 if acc and a % unit == 0 else 0) + (3 if d >= unit else 0))
    def raw(s, t):
        T = s.T[t]; f = tempfile.mktemp(); m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tk = lambda x: max(0, round(x * 1920)); E = []; ch = 9 if T['bank'] == 128 else 0
        tr.append(mido.MetaMessage('set_tempo', tempo=500000)); tr.append(mido.Message('program_change', channel=ch, program=T['prog']))
        lead = .5
        for r in range(2):
            for a, d, k, v, b in T['notes']:
                a += lead + r * s.len; E += [(tk(a), 1, mido.Message('note_on', channel=ch, note=k, velocity=v)), (tk(a + max(.03, d)), 0, mido.Message('note_off', channel=ch, note=k))]
                if b: E += [(tk(a + b[2] * i / 12), 0, mido.Message('pitchwheel', channel=ch, pitch=int(np.clip((b[0] + (b[1] - b[0]) * i / 12) * 4096, -8192, 8191)))) for i in range(13)]
            for a, c, v in T['cc']: E.append((tk(a * 60 / s.bpm + lead + r * s.len), 0, mido.Message('control_change', channel=ch, control=c, value=v)))
        at = 0
        for a, _, e in sorted(E, key=lambda e: e[:2]): tr.append(e.copy(time=a - at)); at = a
        tr.append(mido.Message('note_off', channel=ch, note=0, time=1920 * 2)); m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-g', '.6', '-R', '0', '-C', '0', '-r', str(SR), '-o', 'synth.polyphony=512', '-F', f + '.wav', T['sf'], f + '.mid'], check=True, capture_output=True)
        with wave.open(f + '.wav') as w: x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32).reshape(-1, 2).T / 32768
        for e in ('.mid', '.wav'): os.remove(f + e)
        i = round(lead * SR); o = np.zeros((2, 2 * s.n), np.float32); x = x[:, i:i + 2 * s.n]; o[:, :x.shape[1]] = x; return o
    def record(s, names=None):
        with ThreadPoolExecutor(4) as ex: return dict(zip(L := names or list(s.T), ex.map(s.raw, L)))

def norm(x, db=-20.):  # 鳴っている所の大きさをそろえる
    m = x.mean(0); w = SR // 5; e = np.sqrt((m[:len(m) // w * w].reshape(-1, w) ** 2).mean(1)); e = e[e > e.max() * .1]; return x * (10 ** (db / 20) / (np.sqrt((e ** 2).mean()) + 1e-9))
def fx(x, *L): return Pedalboard(list(L))(x.astype(np.float32), SR)
def pan(x, a):  # -1..1。片側に寄せても広がりを残す
    l, r = np.cos((a + 1) * np.pi / 4), np.sin((a + 1) * np.pi / 4); return np.stack([x[0] * l, x[1] * r]) * 1.414
def wide(x, k): m, d = x.mean(0), (x[0] - x[1]) / 2; return np.stack([m + d * k, m - d * k])
def duck(s, beats, depth=.6, rel=.28):  # キックのたびに引っこむ
    g = np.ones(s.n, np.float32); n = int(rel * SR); c = 1 - depth * np.exp(-np.linspace(0, 5, n)) * np.minimum(1, np.linspace(0, n / (SR * .004), n))
    for b in beats: i = int(b * 60 / s.bpm * SR) % s.n; j = (np.arange(n) + i) % s.n; g[j] = np.minimum(g[j], c)
    return np.tile(g, 2)

# 2周ぶんを混ぜ、2周目だけを切り出す。頭に .1 秒、尻に .3 秒の続きを足して、圧縮の遅れで継ぎ目がずれても切れない
PRE, POST = .1, .3
def limit(x, top=.84, look=.004, rel=.09):  # 先読みして、山だけをなめらかに抑える
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    n = int(look * SR); g = np.minimum(1, top / np.maximum(np.abs(x).max(0), 1e-9)); g = minimum_filter1d(g, 2 * n + 1); k = np.exp(-1 / (rel * SR)); d = 1 - g
    from scipy.signal import lfilter
    r = lfilter([1 - k], [1, -k], d); g = 1 - np.maximum(d, r); return x * uniform_filter1d(minimum_filter1d(g, n), n)
def look(name, x):  # 帯域ごとの大きさ。低い順に、つり合いを目で見る
    X = np.abs(np.fft.rfft(x.mean(0))) ** 2; f = np.fft.rfftfreq(x.shape[1], 1 / SR); E = [(30, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 15000)]; v = [10 * np.log10(X[(f >= a) & (f < b)].sum() + 1e-9) for a, b in E]; print('  ', name.ljust(6), ' '.join(f'{q - max(v):5.0f}' for q in v))
def stems(d):
    m = pyloudnorm.Meter(SR); print('  LUFS', ' '.join(f'{k}{m.integrated_loudness(x[:, x.shape[1] // 2:].T.astype(float)):.0f}' for k, x in d.items()))
def finish(s, mix, name, lufs=-16., hall=None, kbps=160, glue=2., air=1.2):
    x = fx(mix, HighpassFilter(28), LowShelfFilter(90, .5), Compressor(-18, glue, 25, 180), HighShelfFilter(7000, air)); x = np.tanh(x * 1.05) / 1.05; m = pyloudnorm.Meter(SR); y = x[:, s.n:]; x = x * 10 ** ((lufs - m.integrated_loudness(y.T)) / 20); x = limit(x); y = x[:, s.n:2 * s.n].copy()
    f = int(.03 * SR); k = np.linspace(0, 1, f); y[:, -f:] = y[:, -f:] * (1 - k) + x[:, s.n - f:s.n] * k; a, b = int(PRE * SR), int(POST * SR); save(np.concatenate([y[:, -a:], y, y[:, :b]], 1), name, kbps)
    look(name, y); print(name, f'{s.len:.2f}s', f'{m.integrated_loudness(y.T):.1f}LUFS', f'peak {20 * np.log10(np.abs(y).max()):.1f}', f'継ぎ目 {np.abs(y[:, 0] - y[:, -1]).max():.3f}'); return y
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../snd')
def save(x, name, kbps=160):
    raw = (np.clip(x, -1, 1).T * 32767).astype('<i2').tobytes(); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', str(x.shape[0]), '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-map_metadata', '-1', os.path.join(OUT, name + '.mp3')], input=raw, check=True)

# ---- 自前のシンセ。1周の長さの輪に書きこむので、余韻は頭へ回りこむ ----
class Loop:
    def __init__(s, song): s.s = song; s.b = np.zeros((2, song.n), np.float32)
    def put(s, at, x, g=1., pn=0.):
        i = int(at * 60 / s.s.bpm * SR); x = np.atleast_2d(x) * g; x = np.repeat(x, 2, 0) if len(x) == 1 else x
        if pn: x = pan(x, pn)
        j = (np.arange(x.shape[1]) + i) % s.s.n; np.add.at(s.b[0], j, x[0]); np.add.at(s.b[1], j, x[1])
    def two(s): return np.tile(s.b, (1, 2))
hz = lambda k: 440 * 2 ** ((p(k) - 69) / 12)
def adsr(n, a, d, s, r, hold): t = np.arange(n) / SR; e = np.minimum(1, t / a) * (s + (1 - s) * np.exp(-np.maximum(0, t - a) / d)); return e * np.where(t > hold, np.exp(-(t - hold) / r), 1)
def saw(ph, dt): # 折り返しの出ない、のこぎり波
    ph = ph % 1; y = 2 * ph - 1; a = ph < dt; u = np.where(a, ph / dt, 0); y = y - np.where(a, 2 * u - u * u - 1, 0); b = ph > 1 - dt; u = np.where(b, (ph - 1) / dt, 0); return y - np.where(b, u * u + 2 * u + 1, 0)
def lp(x, f0, f1=None, tau=.2, q=.8):  # しゃ断周波数が動く低域通過
    n = x.shape[-1]; t = np.arange(n) / SR; f = f0 + ((f1 or f0) - f0) * (1 - np.exp(-t / tau)); g = np.tan(np.pi * np.minimum(f, SR * .45) / SR); R = 1 / q; X = np.atleast_2d(x); o = np.empty_like(X)
    from scipy.signal import lfilter
    B = 64
    for c in range(len(X)):
        z = np.zeros(2)
        for i in range(0, n, B): h = g[i]; a0 = 1 + R * h + h * h; b = np.array([h * h, 2 * h * h, h * h]) / a0; a = np.array([1, 2 * (h * h - 1) / a0, (1 - R * h + h * h) / a0]); o[c, i:i + B], z = lfilter(b, a, X[c, i:i + B], zi=z)
    return o if x.ndim > 1 else o[0]
# 息で吹くシンセのような、つながる旋律。前の音からすべって入り、のばすと揺れる
def lead(s, notes, voices=((0, 1, 'saw'), (.06, .7, 'saw'), (-12, .35, 'sq')), cut=(1500, 5200), glide=.028, vib=.22, drive=0.):
    L = Loop(s); notes = sorted(notes); f = np.zeros(s.n); amp = np.zeros(s.n); br = np.zeros(s.n); prev = None; sp = 60 / s.bpm
    for i, (a, d, k, v) in enumerate(notes):
        i0 = int(a * sp * SR); n = min(int(d * sp * SR), s.n - i0); t = np.arange(n) / SR; near = prev and a - prev[0] < .06; st = (prev[1] - k) if near else -.5; w = np.clip((t - .22) / .3, 0, 1); f[i0:i0 + n] = k + st * np.exp(-t / (glide if near else .02)) + vib * w * np.sin(2 * np.pi * 5.3 * t); e = np.minimum(1, t / .012) if not near else .72 + .28 * np.minimum(1, t / .03); e = e * (1 - .22 * (1 - np.exp(-t / .5))) * np.minimum(1, (n - np.arange(n)) / (.018 * SR) if not (i + 1 < len(notes) and notes[i + 1][0] - a - d < .06) else 1); amp[i0:i0 + n] = e * v; br[i0:i0 + n] = np.exp(-t / .06) + .35 * w; prev = (a + d, k)
    q = np.maximum.accumulate(np.where(f > 0, np.arange(s.n), 0)); f = np.where(f > 0, f, f[q]); f[f == 0] = notes[0][2]; o = np.zeros((2, s.n)); R = np.random.default_rng(3)
    for j, (c, g, kind) in enumerate(voices): h = 440 * 2 ** ((f + c - 69) / 12) / SR; ph = np.cumsum(h) + R.random(); x = saw(ph, h) if kind == 'saw' else saw(ph, h) - saw(ph + .5, h); pn = 0 if j == 0 else (-1) ** j * .35; o += np.stack([x * (1 - pn), x * (1 + pn)]) * g
    B = 128; c = cut[0] + cut[1] * amp * (.5 + .5 * np.minimum(1, br)); from_ = lp
    n = s.n; g = np.tan(np.pi * np.minimum(c, 15000) / SR); from scipy.signal import lfilter
    for ch in (0, 1):
        z = np.zeros(2)
        for i in range(0, n, B): h = g[i]; a0 = 1 + 1.1 * h + h * h; o[ch, i:i + B], z = lfilter(np.array([h * h, 2 * h * h, h * h]) / a0, [1, 2 * (h * h - 1) / a0, (1 - 1.1 * h + h * h) / a0], o[ch, i:i + B], zi=z)
    o += sosfilt(butter(2, [2500, 7000], 'band', fs=SR, output='sos'), R.normal(0, .05, s.n)) * br; o = o * amp
    if drive: o = np.tanh(o * drive) / np.tanh(drive)
    return np.tile(o.astype(np.float32), (1, 2))
def melody(bars, unit, start=0, beats=4, up=0, vel=.9): return [((start + b) * beats + a / unit, d / unit, p(k) + up, vel * (1.05 if d >= unit else .92)) for b, L in enumerate(bars) for a, d, k in L]
# 旋律が和音とぶつかっていないか。長い音が和音の外で、和音の音の半音上なら知らせる
def lint(name, bars, unit, chords, beats=4):
    for b, L in enumerate(bars):
        for a, d, k in L:
            C = chords[b % len(chords)]; q = C[-1] if len(C) > 1 and a / unit >= beats / 2 else C[0]; T = {x % 12 for x in q[1]} | {q[0] % 12}; k = p(k) % 12
            if d / unit >= .75 and k not in T and (k - 1) % 12 in T: print('  注意', name, b + 1, a, k, sorted(T))
