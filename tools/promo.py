# promo.cjs の場面をつなぎ、曲と効果音を重ねる: python3 tools/promo.py 書き出したフォルダー 出力.mp4
import sys, json, subprocess, numpy as np
D, OUT = sys.argv[1:3]; SR = 48000; BAR = 240 / 158; SEC = 30
shots = json.loads(subprocess.check_output(['node', '-e', 'const s=require("./tools/promo-shots.cjs").shots;console.log(JSON.stringify(s.map(q=>[q.at,q.o.k])))']))
n = SEC * SR; pcm = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', 'snd/run.mp3', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-']); M = np.frombuffer(pcm, np.float32).reshape(-1, 2)
a = int(19 * BAR * SR); m = M[a:a + n].copy(); m = np.pad(m, ((0, n - len(m)), (0, 0)))
# はじめの1小節は、曲を隣の部屋から聞こえるようにこもらせ、少しずつ大きくして、2小節めの頭で開く
b = int(BAR * SR); X = np.fft.rfft(m[:b + SR], None, 0); fq = np.fft.rfftfreq(b + SR, 1 / SR); X *= (1 / (1 + (fq / 330) ** 4))[:, None]; lo = np.fft.irfft(X, b + SR, 0)[:b]; lo *= (np.linspace(0, 1, b) ** 1.6 * 1.1)[:, None]; v = int(.012 * SR); z = np.ones(b); z[-v:] = np.linspace(1, 0, v); m[:b] = lo * z[:, None] + m[:b] * (1 - z)[:, None]
# 最後の和音を1拍だけ鳴らし、残りは響きだけにする
e = int(19 * BAR * SR); h = int(.36 * SR); t = np.arange(n - e) / SR; g = np.where(t < .36, 1, np.exp(-(t - .36) / .05)); m[e:] *= g[:, None]
r = np.random.default_rng(3); L = int(1.1 * SR); ir = r.normal(0, 1, (L, 2)) * np.exp(-np.arange(L) / SR / .3)[:, None]; ir = np.cumsum(ir - ir.mean(0), 0) * .02 + ir * .4; ir /= np.sqrt((ir ** 2).sum(0)); src = m[e - 2000:e + h]; k = len(src) + L; tail = np.fft.irfft(np.fft.rfft(src, k, 0) * np.fft.rfft(ir, k, 0), k, 0) * .3; j = min(len(tail), n - e + 2000); m[e - 2000:e - 2000 + j] += tail[:j]
# 場面の音。切れ目は短くつなぎ、曲の下に置く
GAIN = dict(build=1.0, race=.95, paint=.8, town=.5, shop=.5, show=.0, card=.0); fx = np.zeros((n, 2))
for i, (at, k) in enumerate(shots):
    s = np.frombuffer(open(f'{D}/a{i}.raw', 'rb').read(), np.int16).reshape(-1, 2) / 32768; f = round(at * BAR * 60) / 60; p = int(f * SR); q = int((round(shots[i + 1][0] * BAR * 60) / 60 if i + 1 < len(shots) else SEC) * SR); w = q - p + int(.06 * SR); s = s[:w].copy(); w = len(s); u = min(w, int(.02 * SR)); s[:u] *= np.linspace(0, 1, u)[:, None]; v = int(.08 * SR); s[-v:] *= np.linspace(1, 0, v)[:, None]; w = min(w, n - p); fx[p:p + w] += s[:w] * GAIN[k]
def rms(x): return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('曲', rms(m), '音', rms(fx), [round(rms(fx[int(at * BAR * SR):int((at + 1) * BAR * SR)]), 1) for at, _ in shots])
x = m * .82 + fx; f = int(.35 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; x = np.tanh(x * 1.0 / .97) * .97; x *= 10 ** (-1.2 / 20) / np.abs(x).max(); (x * 32767).astype('<i2').tofile(f'{D}/mix.raw')
open(f'{D}/list.txt', 'w').write(''.join(f"file 'v{i}.mp4'\n" for i in range(len(shots))))
subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-i', f'{D}/list.txt', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', f'{D}/mix.raw', '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9', '-ar', str(SR), '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-maxrate', '16M', '-bufsize', '32M', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', str(SEC), OUT])
