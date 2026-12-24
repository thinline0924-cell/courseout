// 使い方: node tools/sweep.mjs <1コースあたり台数> → tools/sweep.json
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { buildTrack } from '../js/sim/track.js';
import { assemble, TABLES, DIALS, sanitize } from '../js/data/parts.js';
import { solo } from '../js/sim/race.js';
import { rng } from '../js/sim/car.js';
import { COURSES } from '../js/data/courses.js';
if (isMainThread) {
  const N = +process.argv[2] || 100, W = 4,  all = []; let left = W;
  for (let w = 0; w < W; w++) new Worker(new URL(import.meta.url), { workerData: { w, W, N } }).on('message', m => all.push(...m)).on('exit', () => {
    if (--left) return;
    if (!process.env.ONLY) writeFileSync('tools/sweep.json', JSON.stringify(all));
    for (const c of COURSES) { if (!all.some(x => x.c === c.id)) continue;
      const r = all.filter(x => x.c === c.id), f = r.filter(x => x.t < 1e6).sort((a, b) => a.t - b.t), q = p => f[Math.floor(p * (f.length - 1))]?.t.toFixed(2);
      const why = {}; for (const x of r) if (x.at) why[x.at] = (why[x.at] || 0) + 1;
      console.log(c.id, 'len', buildTrack(c.code).length.toFixed(1), 'finish', (f.length / r.length * 100 | 0) + '%', 'best', q(0), 'q25', q(.25), 'med', q(.5), JSON.stringify(Object.fromEntries(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 6))));
      const top = f.slice(0, Math.max(5, f.length * .1 | 0));
      const mode = k => { const h = {}; top.forEach(x => h[x.m[k]] = (h[x.m[k]] || 0) + 1); return Object.entries(h).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]).join('/'); };
      console.log('   top', ['chassis', 'motor', 'gear', 'bat', 'tire', 'comp', 'fr', 'rr', 'fth', 'rh', 'fb', 'rb', 'gap', 'damp', 'dpos'].map(k => k + ':' + mode(k)).join(' '));
    }
  });
} else {
  const { w, W, N } = workerData, out = [], only = process.env.ONLY?.split(',');
  for (const [ci, c] of COURSES.entries()) { if (only && !only.includes(c.id)) continue;
    const t = buildTrack(c.code), rnd = rng(ci * 100 + w + 1);
    for (let i = 0; i < N / W; i++) {
      const m = {}; for (const k in TABLES) m[k] = (rnd() * TABLES[k].length) | 0;
      for (const k in DIALS) { const [a, b] = DIALS[k]; m[k] = a + ((rnd() * (b - a + 1)) | 0); }
      if (m.motor === 0 || m.motor > 8) m.motor = 5; if (m.gear > 4) m.gear = 0; m.fw = 105; m.rw = 105;
      const s = sanitize(m), r = solo(t, assemble(s), Math.min(3, c.laps), i % 3, i + 1, 26);
      out.push({ c: c.id, laps: Math.min(3, c.laps), m: s, t: r.t === Infinity ? 1e9 : r.t, f: r.frac, at: r.car.why ? r.car.why + ':' + t.seq[r.car.outPiece] + '<' + (t.seq[r.car.outFrom] || '') : r.t === Infinity ? 'slow' : '' });
    }
  }
  parentPort.postMessage(out);
}
