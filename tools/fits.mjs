// 規定ごとに、各コースのライバルの車を決めて js/data/fits.js に書く: node tools/fits.mjs [規定id…]
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { writeFileSync, existsSync } from 'node:fs';
import { buildTrack } from '../js/sim/track.js';
import { decode, encode } from '../js/data/parts.js';
import { COURSES } from '../js/data/courses.js';
import { RIVALS } from '../js/data/rivals.js';
import { REGS, check } from '../js/data/regs.js';
import { tame } from '../js/sim/tune.js';
const file = new URL('../js/data/fits.js', import.meta.url), ids = process.argv.slice(2);
if (isMainThread) {
  const F = existsSync(file) ? (await import(file)).FITS : {}, jobs = REGS.filter(r => r.id !== 'std' && r.id !== 'open' && (!ids.length || ids.includes(r.id))).flatMap(r => COURSES.map((_, i) => [r.id, i])), total = jobs.length; for (const [id] of jobs) F[id] = COURSES.map(() => []); const bad = []; let left = 4;
  for (let w = 0; w < 4; w++) { const k = new Worker(new URL(import.meta.url)); const next = () => { const j = jobs.shift(); if (j) k.postMessage(j); else k.terminate(); }; k.on('message', m => { F[m.id][m.i] = m.out; bad.push(...m.bad); next(); }); k.on('exit', () => { if (--left) return; writeFileSync(file, '// tools/fits.mjs が書き出す。規定ごと、コースごとの [遅い方, 速い方] の車\nexport const FITS = {\n' + Object.entries(F).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n') + '\n};\n'); console.log(total, '組。完走しきれない車:', bad.length, bad.join(' ')); }); next(); }
} else parentPort.on('message', ([id, i]) => { const r = REGS.find(q => q.id === id), c = COURSES[i], t = buildTrack(c.code), bad = [], out = RIVALS[i].map(([who, code]) => { const m = decode(code); if (!check(m, r).length) return code; const x = tame(t, m, r, c.laps); if (!x.ok) bad.push(`${id}/${c.id}/${who}`); return encode(x.m); }); parentPort.postMessage({ id, i, out, bad }); });
