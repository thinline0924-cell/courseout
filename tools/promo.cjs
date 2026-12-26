// 宣伝映像(30秒)を作る: node tools/promo.cjs 出力フォルダー [場面の番号,…] (サーバーは 8123 番。ffmpeg を使う)
// 場面ごとに v<番号>.mp4 と a<番号>.raw(16bit 48kHz ステレオ)を書く。つなぐのは promo.py
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), { shots, BAR, SEC } = require('./promo-shots.cjs');
const dir = process.argv[2], only = process.argv[3] ? process.argv[3].split(',').map(Number) : shots.map((_, i) => i), FPS = 60, f0 = i => Math.round(shots[i].at * BAR * FPS), N = i => (i + 1 < shots.length ? f0(i + 1) : SEC * FPS) - f0(i); fs.mkdirSync(dir, { recursive: true });
(async () => {
  const todo = [...only].sort((a, b) => N(b) - N(a)); await Promise.all([...Array(4)].map(async () => { // 重い場面から4つずつ
    for (let i; (i = todo.shift()) !== undefined;) {
      const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), open = async wh => { const p = await b.newPage(); p.on('pageerror', e => console.log(i, 'PE', e.message)); p.on('console', m => m.type() === 'error' && console.log(i, 'ERR', m.text())); await p.goto('http://127.0.0.1:' + (process.env.PORT || 8123) + '/tools/promo.html?' + wh); await p.waitForFunction(() => window.ok); return p; };
      const t0 = Date.now(), q = await open('w=320&h=180'); fs.writeFileSync(`${dir}/a${i}.raw`, Buffer.from(await q.evaluate(([o, s]) => sound(o, s), [shots[i].o, N(i) / FPS + .6]), 'base64')); await q.close(); if (process.env.AUDIO) { await b.close(); continue; }
      const p = await open('w=1920&h=1080'), ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-r', FPS, `${dir}/v${i}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
      await p.evaluate(o => setup(o), shots[i].o); for (let k = 0; k < N(i); k++) { const u = await p.evaluate(() => step(1 / 60, 1, .95)); if (!ff.stdin.write(Buffer.from(u.slice(23), 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); if (k === 9) console.log(i, '1コマ', ((Date.now() - t0) / 1000).toFixed(0), 's で10コマ'); }
      ff.stdin.end(); await new Promise(r => ff.once('close', r)); await b.close(); console.log(i, N(i), 'コマ', ((Date.now() - t0) / 1000).toFixed(0), 's');
    }
  }));
})();
